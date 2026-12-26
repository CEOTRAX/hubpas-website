const { fail, safeId, fingerprint } = require("./admin-policy.cjs");

function canManageCharges(actor) {
  return process.env.ADMIN_EVENT_ACTIONS_ENABLED === "true" &&
    actor.roles.includes("super_admin") &&
    !["events", "platformPricing", "users"].some(key => actor.deniedResources?.includes(key)) &&
    !["event.manage", "event.charges", "pricing.update"].some(key => actor.deniedActions?.includes(key));
}

const validRate = value => Number.isInteger(value) && value >= 0 && value <= 10000;

// Describe the fallback without copying plan prices into an event. The app
// resolves subscription eligibility and channel pricing at checkout time.
function feeState(id, hostId, current, general, account) {
  const custom = current?.hostId === hostId ? current : null;
  const [source, fallbackBps] = [
    ["Event-wide rate", general?.rateBps],
    ["Host ticket rate", account?.rates?.ticket],
    ["Host event rate", account?.rates?.event],
  ].find(([, value]) => validRate(value)) || ["Host subscription", null];
  const state = {
    ticketRateBps: validRate(custom?.ticketRateBps) ? custom.ticketRateBps : null,
    tableRateBps: validRate(custom?.tableRateBps) ? custom.tableRateBps : null,
    source, fallbackBps,
  };
  return { ...state, revision: fingerprint({ id, hostId, ...state, lastChange: current?.requestId }) };
}

async function eventCharges(id, actor, services, change) {
  if (!canManageCharges(actor)) fail(403, "Ticket charges require owner access and pricing permission.");
  if (!safeId(id) || id === "." || id === "..") fail(400, "Choose a valid event.");
  const { db, FieldValue } = services;
  const event = db.doc("events/" + id);
  const target = db.doc("eventTicketFeeOverrides/" + id);
  const general = db.doc("eventFeeOverrides/" + id);
  let request, requestHash, reason;
  if (change !== undefined) {
    if (!change || [change.ticketRateBps, change.tableRateBps].some(rate => rate !== null && !validRate(rate)))
      fail(400, "Choose a percentage from 0 to 100 with up to two decimal places.");
    reason = typeof change.reason === "string" ? change.reason.trim() : "";
    if (typeof change.requestId !== "string" || !/^[a-zA-Z0-9-]{12,100}$/.test(change.requestId) || reason.length < 10 || reason.length > 500)
      fail(400, "A reason of 10–500 characters and a request ID are required.");
    request = db.doc("adminEventRequests/" + change.requestId);
    requestHash = fingerprint({ action: "event.charges", id, ticketRateBps: change.ticketRateBps,
      tableRateBps: change.tableRateBps, revision: change.revision, reason });
  }
  return db.runTransaction(async tx => {
    if (request) {
      const previous = await tx.get(request);
      if (previous.exists) {
        if (previous.data().actor !== actor.uid || previous.data().requestHash !== requestHash)
          fail(409, "Request ID already used.");
        return previous.data().result;
      }
    }
    const snap = await tx.get(event);
    if (!snap.exists) fail(404, "Event not found.");
    const hostId = snap.data().hostId;
    if (!safeId(hostId) || [".", ".."].includes(hostId)) fail(409, "This event needs a host account.");
    const [current, allSales, account] = await Promise.all([
      tx.get(target), tx.get(general), tx.get(db.doc("userFeeOverrides/" + hostId)),
    ]);
    const state = value => feeState(id, hostId, value, allSales.data(), account.data());
    const before = state(current.data());
    if (!request) return before;
    if (before.revision !== change.revision)
      fail(409, "The event host or charges changed. Reload charges before saving.");
    if (before.ticketRateBps === change.ticketRateBps && before.tableRateBps === change.tableRateBps) return before;
    const at = FieldValue.serverTimestamp();
    const next = { hostId, ticketRateBps: change.ticketRateBps, tableRateBps: change.tableRateBps,
      requestId: change.requestId, updatedAt: at, updatedBy: actor.uid };
    const result = state(next);
    tx.set(target, next);
    tx.create(db.collection("adminAuditLogs").doc(), {
      action: "event.charges", eventId: id, target: target.path, actor: actor.uid, adminUid: actor.uid,
      roles: actor.roles, before, after: result, at, reason, requestId: change.requestId,
    });
    tx.create(request, { actor: actor.uid, requestHash, result, at });
    return result;
  });
}

module.exports = { eventCharges, canManageCharges };
