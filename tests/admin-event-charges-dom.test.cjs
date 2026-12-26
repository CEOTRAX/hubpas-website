const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { JSDOM } = require("../server/node_modules/jsdom");

test("owner can waive ticket charges and reset tables separately in event management", async t => {
  const dom = new JSDOM(fs.readFileSync(require.resolve("../admin.html"), "utf8"), {
    url: "http://localhost/admin.html",
  });
  global.__HUBPAS_TEST__ = true;
  global.window = dom.window;
  global.document = window.document;
  global.location = window.location;
  window.HTMLElement.prototype.scrollIntoView = () => {};
  let confirmation;
  window.confirm = message => { confirmation = message; return true; };
  t.after(() => {
    dom.window.close();
    delete global.window;
    delete global.document;
    delete global.location;
    delete global.__HUBPAS_TEST__;
  });
  const user = { uid: "owner", getIdToken: async () => "test" };
  const event = { id: "e1", data: { title: "Jazz night", hostId: "host-one" } };
  let rates = { ticketRateBps: null, tableRateBps: 175, fallbackBps: null, source: "Host subscription", revision: "one" };
  const changes = [];
  const app = await (await import("../admin-console.mjs")).mountDashboard({
    authLoader: async () => [{ initializeApp: () => ({}) }, {
      getAuth: () => ({}), onAuthStateChanged: (_, callback) => callback(user),
      signInWithEmailAndPassword: async () => ({ user }), signOut: async () => {},
    }],
    fetcher: async (url, options) => {
      const path = new URL(url, location.href).pathname.split("/").pop();
      if (path === "event-charges" && options.method === "POST") {
        const body = JSON.parse(options.body);
        changes.push(body);
        rates = { ...rates, ...body, revision: "two" };
      }
      const responses = {
        session: { roles: ["super_admin"], resources: ["events"], actions: [], canManageCharges: true },
        "events-insights": { rows: [] },
        "event-management": { rows: [event] },
        "event-management-detail": { ...event, boosts: [], going: [], rsvps: [], audit: [] },
        "event-charges": rates,
      };
      return { ok: true, json: async () => responses[path] || { cards: [], errors: [], rows: [] } };
    },
  });
  const tick = () => new Promise(setImmediate);
  const find = selector => document.querySelector(selector);
  await find("#login-form").onsubmit({ preventDefault() {} });
  await tick();
  await app.openModule("events");
  await tick();
  find("[data-manage-event]").click();
  await tick();
  const tab = find('[data-event-tab="charges"]');
  assert.ok(tab, find("#event-management-detail").textContent);
  tab.click();
  await tick();
  const form = find(".event-charge-form");
  assert.equal(form.elements.tableRateBps.value, "1.75");
  assert.equal(form.elements.ticketRateBps.value, "");
  form.elements.reason.value = "New event agreement";
  const setTicket = value => {
    form.elements.ticketRateBps.value = value;
    form.elements.ticketRateBps.dispatchEvent(new window.Event("input", { bubbles: true }));
  };
  setTicket("1.001");
  assert.equal(form.querySelector("[type=submit]").disabled, true);
  setTicket("0");
  find('[aria-label="Reset table charge to default"]').click();
  form.querySelector("[type=submit]").click();
  await tick();
  assert.match(confirmation, /Jazz night.*\nTickets · 0%\nTables · Host subscription/);
  assert.equal(changes.length, 1);
  assert.equal(changes[0].id, "e1");
  assert.equal(changes[0].revision, "one");
  assert.equal(changes[0].ticketRateBps, 0);
  assert.equal(changes[0].tableRateBps, null);
  assert.match(find(".event-charge-form").textContent, /Charges saved/);
});
