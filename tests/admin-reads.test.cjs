const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { JSDOM } = require("../server/node_modules/jsdom");
test("authenticated user navigation fetches one summary and only the requested activity page", async () => {
  const dom = new JSDOM(
    fs.readFileSync(
      require("node:path").join(__dirname, "../admin.html"),
      "utf8",
    ),
    { url: "http://127.0.0.1:8080/admin.html" },
  );
  global.document = dom.window.document;
  global.location = dom.window.location;
  global.__HUBPAS_TEST__ = true;
  const user = { uid: "staff", getIdToken: async () => "test" };
  const sdk = [
    { initializeApp: () => ({}) },
    {
      getAuth: () => ({}),
      onAuthStateChanged: (_a, callback) => callback(user),
      signInWithEmailAndPassword: async () => ({ user }),
      signOut: async () => {},
    },
  ];
  const calls = [];
  let pause = false, pauseOverview = false, releaseOverview;
  const app = await (
    await import("../admin-console.mjs")
  ).mountDashboard({
    authLoader: async () => sdk,
    fetcher: async (url, options) => {
      const parsed = new URL(url, "http://localhost");
      const path = parsed.pathname.split("/").pop();
      calls.push({ path, params: parsed.searchParams });
      if (pauseOverview && path === "overview")
        await new Promise((resolve) => { releaseOverview = resolve; });
      if (pause && path === "record")
        return new Promise((resolve, reject) =>
          options.signal.addEventListener(
            "abort",
            () =>
              reject(Object.assign(Error("cancelled"), { name: "AbortError" })),
            { once: true },
          ),
        );
      const profile = {
        id: "customer",
        data: { displayName: "Customer", walletBalance: 25 },
        version: "reviewed",
      };
      const usdWallet = { id: "fac-dollar", name: "Dollar wallet", currency: "USD", availableMinor: 1234 };
      const usd = { count: 3, paid: 1, failed: 2, pending: 0, review: 0, volumeMinor: 981 };
      if (path === "usd-transactions")
        return { ok: true, json: async () => ({ summary: usd, cursor: null, rows: [{
          id: "order-one", people: { userId: { name: "Customer" } },
          data: { type: "topup", usdAmountMinor: 981, usdFeeMinor: 19, usdChargedMinor: 1000, status: "paid" }
        }] }) };
      if (path === "accounts")
        return { ok: true, json: async () => ({ accounts: [usdWallet], complete: true }) };
      const result =
        path === "session"
          ? {
              uid: "staff",
              roles: ["finance"],
              resources: ["users", "walletTransactions", "tickets"],
              actions: [],
              version: "test",
            }
          : path === "records"
            ? {
                rows:
                  parsed.searchParams.get("resource") === "users"
                    ? [profile]
                    : [],
                cursor: null,
              }
            : path === "user-summary"
              ? {
                  profile,
                  financialAccess: true,
                  usdWallet,
                  authStatus: "Active",
                  finance: {
                    transactionCount: 0,
                    funding: 0,
                    withdrawalPrincipal: 0,
                  },
                  transactions: [],
                  tickets: { count: 0 },
                  errors: [],
                  limited: false,
                }
              : path === "resource-insights"
                ? { total: 0, sampleSize: 0, exact: true, facets: [], daily: [], errors: [] }
              : { cards: [], errors: [], coverage: "test", asOf: "test", usd: { ...usd, byAccount: { "fac-dollar": usd } } };
      return { ok: true, json: async () => result };
    },
  });
  try {
    await document
      .getElementById("login-form")
      .onsubmit({ preventDefault() {} });
    await new Promise(setImmediate);
    assert.match(document.getElementById("usd-overview").textContent, /Dollar wallet.*\$12\.34/);
    assert.match(document.getElementById("usd-overview").textContent, /\$9\.81 confirmed.*1 paid \/ 3 attempts/);
    assert.match(document.querySelector(".overview-kpis").textContent, /USD transactions3.*USD confirmed volume\$9\.81/);
    const dates = calls.find(call => call.path === "overview").params;
    await document.getElementById("open-usd-transactions").onclick();
    const query = calls.find(call => call.path === "usd-transactions").params;
    assert.equal(query.get("from"), dates.get("from"));
    assert.equal(query.get("to"), dates.get("to"));
    assert.match(document.getElementById("table").textContent, /Wallet funding.*\$9\.81.*\$0\.19/);
    document.querySelector("[data-open]").click();
    assert.match(document.getElementById("detail-fields").textContent, /\$10\.00/);
    document.getElementById("close-detail").click();
    document.getElementById("record-status").value = "paid";
    await app.loadRecords();
    assert.equal(calls.at(-1).params.get("status"), "paid");
    await app.openModule("users");
    calls.length = 0;
    document.querySelector("[data-open]").click();
    await new Promise(setImmediate);
    assert.deepEqual(
      calls.map((call) => call.path),
      ["user-summary"],
    );
    assert.equal(document.getElementById("detail-page").hidden, false);
    assert.match(document.getElementById("user-profile-view").textContent, /USD account.*\$12\.34.*fac-dollar/);
    calls.length = 0;
    document.getElementById("profile-all-transactions").click();
    await new Promise(setImmediate);
    assert.deepEqual(calls.map((call) => call.path).sort(), ["records", "resource-insights"]);
    const recordCall = calls.find((call) => call.path === "records");
    assert.equal(recordCall.params.get("resource"), "walletTransactions");
    assert.equal(recordCall.params.get("search"), "customer");
    assert.equal(calls.find((call) => call.path === "resource-insights").params.get("search"), null);
    calls.length = 0;
    await Promise.all([app.api("health"), app.api("health")]);
    assert.equal(calls.length, 1);
    pause = true;
    const obsolete = app.api(
      "record",
      new URLSearchParams({ resource: "users", id: "customer" }),
    );
    const rejected = assert.rejects(obsolete, { name: "AbortError" });
    await new Promise(setImmediate);
    await app.openModule("users");
    await rejected;
    calls.length = 0;
    pauseOverview = true;
    const opening = app.openModule("overview");
    await new Promise(setImmediate);
    assert.deepEqual(calls.map((call) => call.path).sort(), ["overview", "treasury"]);
    releaseOverview();
    await opening;
  } finally {
    dom.window.close();
    delete global.document;
    delete global.location;
  }
});
