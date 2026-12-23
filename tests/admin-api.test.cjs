const { test } = require("node:test"),
  assert = require("node:assert/strict");
const { handleAdmin, patchFor } = require("../server/admin-api.cjs"),
  { fingerprint } = require("../server/admin-policy.cjs");
const { nameMatchScore } = require("../server/name-search.cjs");

test("name matching accepts partial and close spellings", () => {
  assert.equal(nameMatchScore("reg", ["Regina Jabati"]), 1);
  assert.equal(nameMatchScore("jabati", ["Regina Jabati"]), 2);
  assert.equal(nameMatchScore("regna", ["Regina Jabati"]), 3);
  assert.equal(nameMatchScore("regna", ["Ibrahim Sesay"]), null);
});

test("customer name search finds partial and similar names across saved name fields", async () => {
  const db = database({
    "adminRoleAssignments/operator": { active: true, roles: ["analyst"] },
    "users/regina": { displayName: "Regina Jabati", username: "queenr", phone: "+23277000001" },
    "users/ibrahim": { name: "Ibrahim Sesay", username: "ibs" },
  });
  for (const search of ["reg", "jabati", "regna"]) {
    const result = await request(db, "records?resource=users&searchField=displayName&search=" + search);
    assert.equal(result.status, 200);
    assert.deepEqual(result.body.rows.map(row => row.id), ["regina"]);
    assert.equal(result.body.searchMode, "similar names");
  }
  const exact = await request(db, "records?resource=users&searchField=id&search=reg");
  assert.equal(exact.body.rows.length, 0);
});
const value = (data, key, id) =>
  key === "__name__" ? id : key.split(".").reduce((v, k) => v?.[k], data);
const normalize = (v) =>
  v?.toDate ? v.toDate().getTime() : v instanceof Date ? v.getTime() : v;
const compare = (a, b) =>
  normalize(a) < normalize(b) ? -1 : normalize(a) > normalize(b) ? 1 : 0;
function database(initial) {
  const docs = new Map(Object.entries(initial)),
    reads = [],
    commits = [];
  let auto = 0;
  const snapshot = (path, data) => ({
    id: path.split("/").pop(),
    exists: data !== undefined,
    data: () => data,
  });
  const doc = (path) => ({
    path,
    id: path.split("/").pop(),
    get: async () => snapshot(path, docs.get(path)),
    update: async (patch) => {
      docs.set(path, { ...docs.get(path), ...patch });
    },
  });
  function query(
    collection,
    filters = [],
    orders = [],
    anchor = null,
    cap = null,
    fields = null,
  ) {
    const clone = (f = filters, o = orders, a = anchor, c = cap, p = fields) =>
      query(collection, f, o, a, c, p);
    return {
      path: collection,
      doc: (id) => doc(collection + "/" + (id || "auto-" + ++auto)),
      where: (k, op, v) => clone([...filters, [k, op, v]]),
      orderBy: (k, dir = "asc") => clone(filters, [...orders, [k, dir]]),
      startAfter: (...values) => clone(filters, orders, values),
      limit: (size) => clone(filters, orders, anchor, size),
      select: (...selection) => clone(filters, orders, anchor, cap, selection),
      count: () => ({
        get: async () => {
          reads.push({ kind: "count", collection, filters, cap: 0, orders });
          const count = [...docs].filter(
            ([path, data]) =>
              path.startsWith(collection + "/") &&
              !path.slice(collection.length + 1).includes("/") &&
              filters.every(([k, op, v]) => {
                const raw = value(data, k, path.split("/").pop());
                if (op === "==") return raw === v;
                const actual = normalize(raw),
                  desired = normalize(v);
                return (
                  typeof actual === typeof desired &&
                  (op === ">=" ? actual >= desired : actual < desired)
                );
              }),
          ).length;
          return { data: () => ({ count }) };
        },
      }),
      get: async () => {
        reads.push({ collection, cap, filters, orders });
        let rows = [...docs.entries()]
          .filter(
            ([path]) =>
              path.startsWith(collection + "/") &&
              path.slice(collection.length + 1).indexOf("/") === -1,
          )
          .map(([path, data]) => ({ path, id: path.split("/").pop(), data }));
        rows = rows.filter((row) =>
          filters.every(([k, op, v]) => {
            const raw = value(row.data, k, row.id);
            if (op === "==") return raw === v;
            if (op === "!=") return raw !== v;
            const actual = normalize(raw),
              desired = normalize(v);
            if (typeof actual !== typeof desired) return false;
            return op === ">=" ? actual >= desired : actual < desired;
          }),
        );
        const cmp = (a, b) => {
          for (const [k, dir] of orders) {
            const result =
              compare(value(a.data, k, a.id), value(b.data, k, b.id)) *
              (dir === "desc" ? -1 : 1);
            if (result) return result;
          }
          return 0;
        };
        rows.sort(cmp);
        if (anchor) {
          const fake = { id: anchor[anchor.length - 1], data: {} };
          orders.forEach(([k], index) => {
            if (k !== "__name__") fake.data[k] = anchor[index];
          });
          rows = rows.filter((row) => cmp(row, fake) > 0);
        }
        if (cap != null) rows = rows.slice(0, cap);
        return {
          docs: rows.map((row) =>
            snapshot(
              row.path,
              fields
                ? Object.fromEntries(
                    fields
                      .filter((key) => row.data[key] !== undefined)
                      .map((key) => [key, row.data[key]]),
                  )
                : row.data,
            ),
          ),
        };
      },
      aggregate: (spec) => ({
        get: async () => ({
          data: () =>
            Object.fromEntries(
              Object.entries(spec).map(([key, field]) => [
                key,
                [...docs]
                  .filter(
                    ([path]) =>
                      path.startsWith(collection + "/") &&
                      !path.slice(collection.length + 1).includes("/"),
                  )
                  .reduce(
                    (sum, [, data]) =>
                      sum + (typeof data[field] === "number" ? data[field] : 0),
                    0,
                  ),
              ]),
            ),
        }),
      }),
    };
  }
  return {
    docs,
    reads,
    commits,
    doc,
    collection: (path) => query(path),
    runTransaction: async (callback) => {
      const pending = [];
      const tx = {
        get: async (ref) => snapshot(ref.path, docs.get(ref.path)),
        update: (ref, patch) =>
          pending.push({ kind: "update", path: ref.path, data: patch }),
        create: (ref, data) =>
          pending.push({ kind: "create", path: ref.path, data }),
        set: (ref, data) =>
          pending.push({ kind: "set", path: ref.path, data }),
      };
      const result = await callback(tx);
      for (const op of pending)
        if (op.kind === "create" && docs.has(op.path))
          throw new Error("Already exists");
      for (const op of pending) {
        if (op.kind === "create" || op.kind === "set") docs.set(op.path, op.data);
        else {
          const data = { ...docs.get(op.path) };
          for (const [key, v] of Object.entries(op.data)) {
            const parts = key.split(".");
            if (parts.length === 1) data[key] = v;
            else data[parts[0]] = { ...data[parts[0]], [parts[1]]: v };
          }
          docs.set(op.path, data);
        }
      }
      commits.push(pending);
      return result;
    },
  };
}
const services = (db) => ({
  db,
  auth: {
    verifyIdToken: async () => ({
      uid: "operator",
      hubpasAdminActive: true,
      hubpasAdminRoles:
        db.docs.get("adminRoleAssignments/operator")?.roles || [],
    }),
  },
  FieldPath: { documentId: () => "__name__" },
  FieldValue: { serverTimestamp: () => "server-time" },
  AggregateField: { sum: (field) => field },
  config: { firebaseProjectId: "dmap-50136" },
});
async function request(db, path, method = "GET", body, overrides = {}) {
  const res = {
    writeHead(status, headers) {
      this.status = status;
      this.headers = headers;
    },
    end(raw) {
      this.body = JSON.parse(raw);
    },
  };
  await handleAdmin(
    {
      url: "/api/admin/" + path,
      method,
      headers: { authorization: "Bearer valid" },
      body,
    },
    res,
    { ...services(db), ...overrides },
  );
  return res;
}
test("Monime list follows opaque cursors past SLE pages and distinguishes incomplete reads", async () => {
  const db = database({ "adminRoleAssignments/operator": { active: true, roles: ["finance"] } });
  const sle = Array.from({ length: 50 }, (_, i) => ({ id: "fac-" + i, currency: "SLE" }));
  const usd = { id: "fac-usd", currency: "USD", balance: { available: { currency: "USD", value: 1234 } } };
  const providerGet = async (path, { after }) => {
    assert.equal(path, "/financial-accounts?withBalance=true");
    if (!after) return { items: sle, next: "a+b/c==" };
    assert.equal(after, "a+b/c==");
    return { items: [sle[49], usd, { ...usd, id: "fac-bad", currency: "SLE" }] };
  };
  const result = await request(db, "accounts", "GET", undefined, { providerGet });
  assert.equal(result.body.complete, true);
  assert.equal(result.body.accounts.length, 52);
  assert.equal(result.body.accounts[50].availableMinor, 1234);
  assert.equal(result.body.accounts[51].availableMinor, null);
  const partial = await request(db, "accounts?retry=1", "GET", undefined, {
    providerGet: async (_, { after }) => {
      if (after) throw new Error("timeout");
      return { items: sle, next: "more" };
    },
  });
  assert.equal(partial.body.complete, false);
  assert.equal(partial.body.accounts.length, 50);
});

test("user USD balances require the customer's app reference, matching currency and financial access", async () => {
  const reference = "hubpas-usd-" + require("node:crypto").createHash("sha256").update("target").digest("hex").slice(0, 48);
  const role = { active: true, roles: ["finance"] };
  const db = database({
    "adminRoleAssignments/operator": role, "users/target": { walletBalance: 5 },
    "wallet/target/currencies/USD": { accountId: "fac-target", currency: "USD", reference },
  });
  let calls = 0;
  const read = () => request(db, "user-summary?id=target", "GET", undefined, {
    providerGet: async path => {
      calls++;
      assert.equal(path, "/financial-accounts/fac-target?withBalance=true");
      return { id: "fac-target", reference, currency: "USD", metadata: { secret: "private" },
        balance: { available: { currency: "USD", value: 0 } } };
    },
  });
  const result = await read();
  assert.equal(result.body.usdWallet.availableMinor, 0);
  assert.equal(result.body.usdWallet.metadata, undefined);
  assert.equal(result.body.profile.data.walletBalance, 5);
  for (const denied of ["treasury", "wallet"]) {
    role.deniedResources = [denied];
    assert.equal((await read()).body.usdWallet, undefined);
  }
  assert.equal(calls, 1);
  role.deniedResources = [];
  db.docs.get("wallet/target/currencies/USD").reference = "another-user";
  require("../server/read-cache.cjs").storeFor({ db }).clear();
  assert.deepEqual((await read()).body.usdWallet, { unavailable: true });
  assert.equal(calls, 1);
});

test("server pagination combines ISO/timestamp dates and returns bounded non-overlapping pages", async () => {
  const initial = {
    "adminRoleAssignments/operator": { active: true, roles: ["analyst"] },
  };
  for (let i = 0; i < 60; i++)
    initial["users/u-" + String(i).padStart(3, "0")] = {
      displayName: "User " + i,
      createdAt:
        i % 2
          ? "2026-10-" + String((i % 28) + 1).padStart(2, "0") + "T12:00:00Z"
          : {
              toDate: () =>
                new Date(
                  "2026-10-" +
                    String((i % 28) + 1).padStart(2, "0") +
                    "T12:00:00Z",
                ),
            },
      onboardingCompletedAt:
        i % 2
          ? "2026-10-" + String((i % 28) + 1).padStart(2, "0") + "T12:00:00Z"
          : {
              toDate: () =>
                new Date(
                  "2026-10-" +
                    String((i % 28) + 1).padStart(2, "0") +
                    "T12:00:00Z",
                ),
            },
      walletPinHash: "must-not-leak",
    };
  initial["users/u-undated"] = { displayName: "Legacy user" };
  initial["users/u-onboarded-only"] = {
    name: "New customer",
    onboardingCompletedAt: { toDate: () => new Date("2026-10-11T16:35:40Z") },
  };
  const db = database(initial),
    base = "records?resource=users&from=2026-10-01&to=2026-10-31&pageSize=25";
  const first = await request(db, base);
  assert.equal(first.status, 200);
  assert.equal(first.body.rows.length, 25);
  assert.ok(first.body.cursor);
  assert.ok(db.reads.every((read) => read.cap === 26));
  assert.ok(db.reads.every((read) => read.orders.at(-1)[1] === "desc"));
  assert.ok(!JSON.stringify(first.body).includes("must-not-leak"));
  const second = await request(
    db,
    base + "&cursor=" + encodeURIComponent(first.body.cursor),
  );
  assert.equal(second.status, 200);
  assert.equal(second.body.rows.length, 25);
  assert.equal(
    new Set([...first.body.rows, ...second.body.rows].map((row) => row.id))
      .size,
    50,
  );
  const third = await request(
    db,
    base + "&cursor=" + encodeURIComponent(second.body.cursor),
  );
  assert.equal(third.body.rows.length, 11);
  assert.equal(third.body.cursor, null);
  const mismatch = await request(
    db,
    "records?resource=users&from=2026-09-01&to=2026-09-30&cursor=" +
      encodeURIComponent(first.body.cursor),
  );
  assert.equal(mismatch.status, 400);
  for (const sort of ["newest", "oldest"]) {
    const allTime = "records?resource=users&sort=" + sort + "&pageSize=25";
    const pages = [];
    let cursor = null;
    do {
      const response = await request(
        db,
        allTime + (cursor ? "&cursor=" + encodeURIComponent(cursor) : ""),
      );
      assert.equal(response.status, 200);
      pages.push(...response.body.rows);
      cursor = response.body.cursor;
    } while (cursor);
    assert.equal(pages.length, 62);
    assert.equal(new Set(pages.map((row) => row.id)).size, 62);
    assert.ok(pages.some((row) => row.id === "u-undated"));
    assert.ok(pages.some((row) => row.id === "u-onboarded-only"));
  }
  const idOrder = await request(db, "records?resource=users&sort=id&pageSize=50");
  assert.equal(idOrder.status, 200);
  assert.deepEqual(
    idOrder.body.rows.map((row) => row.id),
    [...idOrder.body.rows.map((row) => row.id)].sort(),
  );
  const idWithDates = await request(
    db,
    "records?resource=users&sort=id&from=2026-10-01&to=2026-10-31",
  );
  assert.equal(idWithDates.status, 400);
  const undated = await request(db, "records?resource=users&sort=id&searchField=id&search=u-undated");
  assert.equal(undated.body.rows[0].id, "u-undated");
  const onboardedOnly = await request(db, "records?resource=users&from=2026-10-11&to=2026-10-11");
  assert.ok(onboardedOnly.body.rows.some((row) => row.id === "u-onboarded-only"));
  assert.ok(!onboardedOnly.body.rows.some((row) => row.id === "u-undated"));
});
test("Ultra applications are counted and approval unlocks payment without granting the plan", async () => {
  const previous = process.env.ULTRA_REVIEWS_ENABLED;
  const previousGeneral = process.env.ADMIN_ACTIONS_ENABLED;
  process.env.ULTRA_REVIEWS_ENABLED = "true";
  process.env.ADMIN_ACTIONS_ENABLED = "false";
  try {
    const uid = "applicant12345";
    const db = database({
      "adminRoleAssignments/operator": { active: true, roles: ["super_admin"] },
      ["users/" + uid]: { displayName: "Applicant", userPlan: "free" },
      ["ultraAccessRequests/" + uid]: { userId: uid, displayName: "Applicant", email: "applicant@example.com", requestedPeriod: "yearly", status: "pending", createdAt: "2026-11-21T10:00:00Z" },
    });
    assert.equal((await request(db, "ultra-pending")).body.count, 1);
    const session = await request(db, "session");
    assert.ok(session.body.actions.includes("ultra.approveRequest"));
    assert.ok(!session.body.actions.includes("user.grantPlan"));
    const list = await request(db, "records?resource=ultraAccessRequests");
    assert.equal(list.body.rows[0].data.status, "pending");
    const detail = await request(db, "record?resource=ultraAccessRequests&id=" + uid);
    const body = { action: "ultra.approveRequest", id: uid, reason: "Business approved after review", correlationId: "ultra-approval-123", expectedVersion: detail.body.version };
    assert.equal((await request(db, "actions", "POST", body)).status, 200);
    assert.equal(db.docs.get("ultraAccessRequests/" + uid).status, "approved");
    assert.equal(db.docs.get("users/" + uid).userPlan, "free");
    assert.equal((await request(db, "ultra-pending")).body.count, 0);
    assert.ok([...db.docs].some(([path, record]) => path.startsWith("users/" + uid + "/notifications/") && record.title === "Ultra request approved"));
    assert.equal((await request(db, "actions", "POST", { ...body, correlationId: "ultra-again-123" })).status, 409);
  } finally {
    if (previous === undefined) delete process.env.ULTRA_REVIEWS_ENABLED;
    else process.env.ULTRA_REVIEWS_ENABLED = previous;
    if (previousGeneral === undefined) delete process.env.ADMIN_ACTIONS_ENABLED;
    else process.env.ADMIN_ACTIONS_ENABLED = previousGeneral;
  }
});
test("free trial grants accept 1–12 calendar months and reject invalid periods", () => {
  const start = Date.now();
  const one = patchFor("user.grantPlan", { plan: "pro", durationMonths: 1 }, {});
  const two = patchFor("user.grantPlan", { plan: "business", durationMonths: 2 }, {});
  assert.equal(one["subscription.grantKind"], "free_trial");
  assert.equal(one["subscription.trialMonths"], 1);
  assert.equal(two["subscription.trialMonths"], 2);
  assert.equal(one["subscription.status"], "active");
  assert.ok(Date.parse(one["subscription.expiresAt"]) > start);
  assert.ok(Date.parse(two["subscription.expiresAt"]) > Date.parse(one["subscription.expiresAt"]));
  for (const durationMonths of [0, 13, 1.5, "2", undefined])
    assert.throws(() => patchFor("user.grantPlan", { plan: "pro", durationMonths }, {}), /trial period/);
});
test("dedicated free trial switch exposes only the plan grant to super admins", async () => {
  const previousActions = process.env.ADMIN_ACTIONS_ENABLED;
  const previousGrants = process.env.ADMIN_PLAN_GRANTS_ENABLED;
  process.env.ADMIN_ACTIONS_ENABLED = "false";
  process.env.ADMIN_PLAN_GRANTS_ENABLED = "true";
  try {
    const db = database({
      "adminRoleAssignments/operator": { active: true, roles: ["super_admin"] },
      "users/trial-user": { userPlan: "free", displayName: "Trial user" },
    });
    const session = await request(db, "session");
    assert.ok(session.body.actions.includes("user.grantPlan"));
    assert.ok(!session.body.actions.includes("event.unpublish"));
    const result = await request(db, "actions", "POST", {
      action: "user.grantPlan", id: "trial-user", plan: "pro", durationMonths: 2,
      reason: "Promotional trial for organizer", correlationId: "trial-user-2-months",
    });
    assert.equal(result.status, 200);
    const account = db.docs.get("users/trial-user");
    assert.equal(account.userPlan, "pro");
    assert.equal(account.subscription.trialMonths, 2);
    assert.equal(account.subscription.grantKind, "free_trial");
    assert.equal([...db.docs].filter(([path]) => path.startsWith("adminAuditLogs/")).length, 1);
  } finally {
    if (previousActions === undefined) delete process.env.ADMIN_ACTIONS_ENABLED;
    else process.env.ADMIN_ACTIONS_ENABLED = previousActions;
    if (previousGrants === undefined) delete process.env.ADMIN_PLAN_GRANTS_ENABLED;
    else process.env.ADMIN_PLAN_GRANTS_ENABLED = previousGrants;
  }
});
test("a role-authorised moderation change and its audit are atomic and idempotent", async () => {
  const previous = process.env.ADMIN_ACTIONS_ENABLED;
  process.env.ADMIN_ACTIONS_ENABLED = "true";
  try {
    const db = database({
      "adminRoleAssignments/operator": { active: true, roles: ["operations"] },
      "events/event-1": {
        title: "Published event",
        status: "published",
        dateTime: "2026-10-20",
      },
    });
    const detail = await request(db, "record?resource=events&id=event-1");
    assert.equal(detail.status, 200);
    const cached = await request(db, "records?resource=events");
    assert.equal(cached.body.rows[0].data.status, "published");
    const body = {
      action: "event.unpublish",
      id: "event-1",
      reason: "Organizer requested review",
      correlationId: "correlation-1",
      expectedVersion: detail.body.version,
    };
    const first = await request(db, "actions", "POST", body);
    assert.equal(first.status, 200);
    assert.equal(db.docs.get("events/event-1").status, "draft");
    const refreshed = await request(db, "records?resource=events");
    assert.equal(refreshed.body.rows[0].data.status, "draft");
    assert.equal(db.commits.length, 1);
    assert.equal(db.commits[0].length, 3);
    const audit = [...db.docs].find(([path]) =>
      path.startsWith("adminAuditLogs/"),
    )[1];
    assert.equal(audit.actor, "operator");
    assert.equal(audit.before.status, "published");
    assert.equal(audit.after.status, "draft");
    assert.equal(audit.reason, body.reason);
    assert.equal(audit.correlationId, body.correlationId);
    const again = await request(db, "actions", "POST", body);
    assert.equal(again.status, 200);
    assert.equal(again.body.auditId, first.body.auditId);
    assert.equal(db.commits[1].length, 0);
    const reused = await request(db, "actions", "POST", {
      ...body,
      reason: "A different purpose",
    });
    assert.equal(reused.status, 409);
    const illegal = await request(db, "actions", "POST", {
      ...body,
      action: "wallet.balance",
    });
    assert.equal(illegal.status, 400);
  } finally {
    if (previous === undefined) delete process.env.ADMIN_ACTIONS_ENABLED;
    else process.env.ADMIN_ACTIONS_ENABLED = previous;
  }
});
test("stale reviewed version and mutations disabled at rollout cannot alter data", async () => {
  const previous = process.env.ADMIN_ACTIONS_ENABLED;
  const db = database({
    "adminRoleAssignments/operator": { active: true, roles: ["operations"] },
    "events/e": { status: "published" },
  });
  const body = {
    action: "event.unpublish",
    id: "e",
    reason: "Review reason",
    correlationId: "c",
    expectedVersion: "wrong",
  };
  try {
    delete process.env.ADMIN_ACTIONS_ENABLED;
    assert.equal((await request(db, "actions", "POST", body)).status, 503);
    process.env.ADMIN_ACTIONS_ENABLED = "true";
    assert.equal((await request(db, "actions", "POST", body)).status, 409);
    assert.equal(db.docs.get("events/e").status, "published");
    assert.equal(db.commits.length, 0);
  } finally {
    if (previous === undefined) delete process.env.ADMIN_ACTIONS_ENABLED;
    else process.env.ADMIN_ACTIONS_ENABLED = previous;
  }
});

test("provider reconciliation keeps principal and fee legs separate and timeout unknown without writes", async () => {
  const db = database({
    "adminRoleAssignments/operator": { active: true, roles: ["finance"] },
    "walletTransactions/op": {
      status: "pending",
      monime: { payout: { id: "pay-1" }, platformFeeTransfer: { id: "itr-1" } },
    },
  });
  const calls = [];
  const result = await request(db, "reconcile?id=op", "GET", undefined, {
    providerGet: async (path) => {
      calls.push(path);
      if (path.includes("itr-1")) throw new Error("Timeout");
      return { status: "pending", amount: { currency: "SLE", value: 5500 } };
    },
  });
  assert.equal(result.status, 200);
  assert.deepEqual(calls.sort(), [
    "/internal-transfers/itr-1",
    "/payouts/pay-1",
  ]);
  assert.equal(result.body.providerChecks[0].status, "pending");
  assert.equal(result.body.providerChecks[1].status, "unknown");
  assert.match(result.body.providerChecks[1].error, /not proof of failure/);
  assert.equal(db.commits.length, 0);
  assert.equal(db.docs.get("walletTransactions/op").status, "pending");
});

test("dashboard roles, granular restrictions and stale claims are enforced by the API", async () => {
  const db = database({
    "adminRoleAssignments/operator": {
      active: true,
      roles: ["super_admin"],
      accessVersion: 3,
      deniedResources: ["events", "users"],
      deniedActions: ["venue.approve"],
    },
  });
  const auth = {
    verifyIdToken: async () => ({
      uid: "operator",
      hubpasAdminActive: true,
      hubpasAdminRoles: ["super_admin"],
      hubpasAdminVersion: 3,
      hubpasAdminDeniedResources: ["treasury"],
    }),
  };
  const session = await request(db, "session", "GET", undefined, { auth });
  assert.equal(session.status, 200);
  assert.ok(!session.body.resources.includes("events"));
  assert.ok(!session.body.resources.includes("users"));
  for (const path of [
    "records?resource=events",
    "treasury",
    "accounts",
    "account?id=fac-one",
    "events-insights",
  ])
    assert.equal(
      (await request(db, path, "GET", undefined, { auth })).status,
      403,
    );
  const overview = await request(db, "overview", "GET", undefined, { auth });
  assert.equal(overview.body.customerLiabilities, null);
  assert.equal(
    overview.body.cards.find((card) => card.label === "New registrations")
      .value,
    undefined,
  );
  assert.equal(
    (
      await request(
        db,
        "actions",
        "POST",
        { action: "venue.approve" },
        { auth },
      )
    ).status,
    403,
  );
  const stale = {
    verifyIdToken: async () => ({
      uid: "operator",
      hubpasAdminActive: true,
      hubpasAdminRoles: ["super_admin"],
      hubpasAdminVersion: 2,
    }),
  };
  assert.equal(
    (await request(db, "session", "GET", undefined, { auth: stale })).status,
    403,
  );
});

test("owner access provisioning preserves unrelated claims, audits, revokes sessions and is idempotent", async () => {
  const { setAccess } = require("../server/dashboard-access.cjs");
  const previous = process.env.ADMIN_ACCESS_MANAGEMENT_ENABLED;
  process.env.ADMIN_ACCESS_MANAGEMENT_ENABLED = "true";
  const db = database({
    "adminRoleAssignments/operator": { active: true, roles: ["super_admin"] },
  });
  let claims = { existingAppFlag: true },
    changes = 0,
    revocations = 0;
  const svc = {
    ...services(db),
    auth: {
      getUser: async () => ({ disabled: false, customClaims: claims }),
      setCustomUserClaims: async (uid, value) => {
        assert.equal(db.docs.get("adminRoleAssignments/target").active, false);
        claims = value;
        changes++;
      },
      revokeRefreshTokens: async () => revocations++,
    },
  };
  const body = {
    id: "target",
    active: true,
    roles: ["operations"],
    deniedResources: ["users", "treasury"],
    deniedActions: ["event.unpublish"],
    reason: "Event staff with restricted management scope",
    expectedVersion: 0,
    correlationId: "grant-1",
  };
  const actor = { uid: "operator", roles: ["super_admin"] };
  try {
    const result = await setAccess(body, actor, svc);
    assert.equal(result.version, 1);
    assert.equal(claims.existingAppFlag, true);
    assert.deepEqual(claims.hubpasAdminDeniedResources, ["treasury", "users"]);
    assert.equal(claims.hubpasAdminVersion, 1);
    assert.equal(revocations, 1);
    const doc = db.docs.get("adminRoleAssignments/target");
    assert.equal(doc.active, true);
    assert.equal(doc.status, "confirmed");
    assert.ok(
      [...db.docs.values()].some(
        (v) =>
          v.action === "dashboard.access.update" &&
          v.status === "confirmed" &&
          v.before &&
          v.after,
      ),
    );
    assert.deepEqual(await setAccess(body, actor, svc), result);
    assert.equal(changes, 1);
    await assert.rejects(
      () =>
        setAccess(
          { ...body, id: "operator", correlationId: "self" },
          actor,
          svc,
        ),
      (e) => e.status === 409,
    );
    await assert.rejects(
      () => setAccess(body, { uid: "staff", roles: ["operations"] }, svc),
      (e) => e.status === 403,
    );
  } finally {
    if (previous === undefined)
      delete process.env.ADMIN_ACCESS_MANAGEMENT_ENABLED;
    else process.env.ADMIN_ACCESS_MANAGEMENT_ENABLED = previous;
  }
});

test("an interrupted access grant fails closed and can never turn pending assignment into dashboard access", async () => {
  const { setAccess } = require("../server/dashboard-access.cjs");
  const previous = process.env.ADMIN_ACCESS_MANAGEMENT_ENABLED;
  process.env.ADMIN_ACCESS_MANAGEMENT_ENABLED = "true";
  const db = database({
    "adminRoleAssignments/operator": { active: true, roles: ["super_admin"] },
  });
  const svc = {
    ...services(db),
    auth: {
      getUser: async () => ({ customClaims: {} }),
      setCustomUserClaims: async () => {
        throw new Error("Auth unavailable");
      },
    },
  };
  try {
    await assert.rejects(
      () =>
        setAccess(
          {
            id: "target",
            active: true,
            roles: ["finance"],
            deniedResources: [],
            deniedActions: [],
            expectedVersion: 0,
            reason: "Finance team access grant",
            correlationId: "failed-grant",
          },
          { uid: "operator", roles: ["super_admin"] },
          svc,
        ),
      (e) => e.status === 503,
    );
    assert.equal(db.docs.get("adminRoleAssignments/target").active, false);
    assert.equal(
      db.docs.get("adminMutationRequests/access-operator-failed-grant").status,
      "needs_reconciliation",
    );
  } finally {
    if (previous === undefined)
      delete process.env.ADMIN_ACCESS_MANAGEMENT_ENABLED;
    else process.env.ADMIN_ACCESS_MANAGEMENT_ENABLED = previous;
  }
});

test("overview wallet liabilities aggregate each numeric field separately and exclude the platform mirror", async () => {
  const db = database({
    "adminRoleAssignments/operator": { active: true, roles: ["super_admin"] },
    "users/hubpas": { walletBalance: 500, walletHeldBalance: 300 },
    "users/a": { walletBalance: 100, walletHeldBalance: 5 },
    "users/b": { walletBalance: 40, walletHeldBalance: 7 },
    "users/c": { walletBalance: 7 },
    "users/d": { walletBalance: "1000" },
  });
  const res = await request(db, "overview");
  assert.equal(res.status, 200);
  assert.equal(res.body.customerLiabilities.walletBalanceMajor, 147);
  assert.equal(res.body.customerLiabilities.heldBalanceMajor, 12);
  assert.equal(res.body.errors.length, 0);
  const { safeMessage } = require("../server/admin-api.cjs");
  assert.equal(
    safeMessage({ code: 3, message: "The query requires an index." }),
    "Required database index is unavailable.",
  );
});

test("user finance page shows current ledger balances and only that user period activity", async () => {
  const db = database({
    "adminRoleAssignments/operator": { active: true, roles: ["finance"] },
    "users/target": {
      displayName: "Customer",
      walletBalance: 200,
      walletHeldBalance: 10,
      email: "target@example.com",
    },
    "users/other": { walletBalance: 900 },
    "walletTransactions/one": {
      userId: "target",
      status: "completed",
      type: "topup",
      netAmount: 50,
      timestamp: "2026-10-10T12:00:00Z",
    },
    "walletTransactions/two": {
      userId: "other",
      status: "completed",
      type: "topup",
      netAmount: 900,
      timestamp: "2026-10-10T12:00:00Z",
    },
    "walletTransactions/old": {
      userId: "target",
      status: "completed",
      type: "topup",
      netAmount: 75,
      timestamp: "2026-09-10T12:00:00Z",
    },
    "tickets/one": { userId: "target", createdAt: "2026-10-10T12:00:00Z" },
    "tickets/other": { userId: "other", createdAt: "2026-10-10T12:00:00Z" },
  });
  const res = await request(
    db,
    "user-summary?id=target&from=2026-10-01&to=2026-10-31",
  );
  assert.equal(res.status, 200);
  assert.equal(res.body.profile.data.walletBalance, 200);
  assert.equal(res.body.profile.data.walletHeldBalance, 10);
  assert.equal(res.body.finance.funding, 50);
  assert.equal(res.body.transactions.length, 1);
  assert.equal(res.body.tickets.count, 1);
  assert.ok(
    !db.reads.some(
      (read) => read.collection === "tickets" && read.kind !== "count",
    ),
  );
  assert.ok(
    db.reads
      .filter(
        (read) =>
          read.collection === "walletTransactions" && read.kind !== "count",
      )
      .every((read) => read.cap === 51),
  );
  assert.ok(
    db.reads
      .filter((read) =>
        ["walletTransactions", "tickets"].includes(read.collection),
      )
      .every((read) =>
        read.filters.some(
          ([key, op, value]) =>
            key === "userId" && op === "==" && value === "target",
        ),
      ),
  );
  db.docs.get("adminRoleAssignments/operator").deniedResources = ["wallet"];
  const blocked = await request(db, "user-summary?id=target");
  assert.equal(blocked.body.financialAccess, false);
  assert.equal(blocked.body.profile.data.walletBalance, undefined);
  assert.equal(blocked.body.profile.data.walletHeldBalance, undefined);
});

test("customer detail joins Auth contact and private address only for account staff", async () => {
  const db = database({
    "adminRoleAssignments/operator": { active: true, roles: ["super_admin"] },
    "users/target": {
      name: "Customer",
      location: "Western Area Urban",
      phone: "+23212345952",
      backupEmail: "backup@example.com",
    },
    "users/target/private/address": {
      streetAddress: "12 Main Street",
      region: "Western Area",
      city: "Freetown",
      country: "Sierra Leone",
      postalCode: "001",
      secretToken: "never-expose",
    },
  });
  const auth = {
    ...services(db).auth,
    getUser: async () => ({
      email: "customer@example.com",
      disabled: false,
      metadata: {
        creationTime: "2026-01-02T00:00:00.000Z",
        lastSignInTime: "2026-10-30T10:00:00.000Z",
      },
    }),
  };
  const owner = await request(db, "user-summary?id=target", "GET", undefined, { auth });
  assert.equal(owner.status, 200);
  assert.equal(owner.body.profileDetails.email, "customer@example.com");
  assert.equal(owner.body.profileDetails.streetAddress, "12 Main Street");
  assert.equal(owner.body.profileDetails.region, "Western Area");
  assert.equal(owner.body.profileDetails.joinedAt, "2026-01-02T00:00:00.000Z");
  assert.equal(owner.body.profileDetails.lastSignInAt, "2026-10-30T10:00:00.000Z");
  assert.ok(!JSON.stringify(owner.body).includes("never-expose"));
  db.docs.get("adminRoleAssignments/operator").roles = ["analyst"];
  const analyst = await request(db, "user-summary?id=target", "GET", undefined, { auth });
  assert.equal(analyst.status, 200);
  assert.equal(analyst.body.profileDetails.email, "c***@example.com");
  assert.equal(analyst.body.profileDetails.streetAddress, null);
  assert.equal(analyst.body.profileDetails.contactAccess, false);
});

test("cached lists still enforce current permissions and token revocation on every request", async () => {
  const db = database({
    "adminRoleAssignments/operator": { active: true, roles: ["finance"] },
    "users/a": { displayName: "Customer" },
  });
  const first = await request(db, "records?resource=users");
  assert.equal(first.status, 200);
  const readCount = db.reads.length;
  const repeat = await request(db, "records?resource=users");
  assert.equal(repeat.status, 200);
  assert.equal(db.reads.length, readCount);
  db.docs.get("adminRoleAssignments/operator").deniedResources = ["users"];
  assert.equal((await request(db, "records?resource=users")).status, 403);
  const denied = await request(db, "records?resource=users", "GET", undefined, {
    auth: {
      verifyIdToken: async () => {
        throw Object.assign(Error("revoked"), {
          code: "auth/id-token-revoked",
        });
      },
    },
  });
  assert.notEqual(denied.status, 200);
});

test("USD overview and records share UTC dates, net funding, one transfer and the USD leg of exchanges", async () => {
  const createdAt = new Date("2026-12-23T00:00:00Z");
  const paid = { currency: "USD", status: "paid", createdAt };
  const role = { active: true, roles: ["finance"] };
  const db = database({
    "adminRoleAssignments/operator": role,
    "usdWalletOrders/top": { ...paid, kind: "topup", recipientId: "alice", accountId: "fac-a",
      amountMinor: 520, creditMinor: 500, feeMinor: 20, accessToken: "private" },
    "usdWalletOrders/link": { ...paid, kind: "payment_link", status: "payment_failed", amountMinor: 900, accountId: "fac-a" },
    "usdWalletOrders/next": { ...paid, createdAt: new Date("2026-12-24T00:00:00Z"), amountMinor: 999 },
    "usdWalletOrders/old": { ...paid, createdAt: new Date("2026-12-22T23:59:59Z"), amountMinor: 999 },
    "usdWalletTransfers/send": { currency: "USD", firstAttemptAt: createdAt, fromUid: "alice", toUid: "bob",
      fromAccount: "fac-a", toAccount: "fac-b", status: "paid", amountMinor: 250 },
    "usdWithdrawals/fx": { createdAt, uid: "bob", action: "sle_to_usd", source: "SLE", destination: "USD",
      debitMinor: 2600, receiveMinor: 100, usd: "fac-b", status: "paid" },
    "usdWithdrawals/bank": { createdAt, uid: "bob", action: "usd_bank", source: "USD", debitMinor: 400,
      bank: { accountNumber: "private" }, usd: "fac-b", status: "pending" },
  });
  const period = "?from=2026-12-23&to=2026-12-23";
  const { usd } = (await request(db, "overview" + period)).body;
  assert.equal(usd.count, 5);
  assert.equal(usd.volumeMinor, 850);
  assert.equal(usd.paid, 3);
  assert.equal(usd.failed, 1);
  assert.equal(usd.pending, 1);
  assert.equal(usd.byAccount["fac-a"].volumeMinor, 750);
  assert.equal(usd.byAccount["fac-b"].volumeMinor, 350);
  const list = (await request(db, "usd-transactions" + period)).body;
  assert.equal(list.rows.length, 5);
  assert.equal(list.summary.volumeMinor, 850);
  assert.doesNotMatch(JSON.stringify(list), /private|fac-a|fac-b/);
  const matches = await request(db, "usd-transactions" + period + "&searchField=userId&search=bob&status=paid");
  assert.deepEqual(matches.body.rows.map(r => r.id).sort(), ["fx", "send"]);
  role.deniedResources = ["walletTransactions"];
  assert.equal((await request(db, "usd-transactions" + period)).status, 403);
  assert.equal((await request(db, "overview" + period)).body.usd, undefined);
});

test("overview uses aggregate counts instead of loading operational collections", async () => {
  const db = database({
    "adminRoleAssignments/operator": { active: true, roles: ["finance"] },
  });
  const result = await request(db, "overview?from=2026-10-01&to=2026-10-31");
  assert.equal(result.status, 200);
  assert.ok(
    db.reads
      .filter((read) =>
        ["events", "tickets", "venueBookings", "skillBookings"].includes(
          read.collection,
        ),
      )
      .every((read) => read.kind === "count"),
  );
  assert.ok(
    db.reads
      .filter(
        (read) =>
          read.collection === "walletTransactions" && read.kind !== "count",
      )
      .every((read) => read.cap === 101),
  );
});

test("resource insights count users exactly, group city and location fields, and enforce roles", async () => {
  const db = database({
    "adminRoleAssignments/operator": { active: true, roles: ["finance"] },
    "users/one": { onboardingCompletedAt: new Date("2026-10-10T12:00:00Z"), city: "Freetown", userPlan: "basic", verified: true },
    "users/two": { onboardingCompletedAt: new Date("2026-10-11T12:00:00Z"), location: "Bo", userPlan: "pro", subscription: { status: "expired", plan: "pro" }, verified: false },
  });
  const result = await request(db, "resource-insights?resource=users&from=2026-10-01&to=2026-10-31");
  assert.equal(result.status, 200);
  assert.equal(result.body.total, 2);
  assert.equal(result.body.verifiedTotal, 1);
  assert.equal(result.body.sampleSize, 2);
  assert.deepEqual(
    result.body.facets.find((facet) => facet.label === "Location").values.map((entry) => entry.label).sort(),
    ["Bo", "Freetown"],
  );
  assert.deepEqual(
    result.body.facets.find((facet) => facet.label === "Account type").values.map((entry) => [entry.label, entry.count]).sort(),
    [["Business", 0], ["Free", 1], ["Pro", 1]],
  );
  assert.equal(
    (await request(db, "resource-insights?resource=moderationCases")).status,
    403,
  );
});
