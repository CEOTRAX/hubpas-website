const { fail, fingerprint, safeId } = require("./admin-policy.cjs");
const { storeFor } = require("./read-cache.cjs");
const { enrichRecords } = require("./record-identities.cjs");

// The app also writes wallet activity mirrors. Use the originating record once,
// including for transfers with separate sender and recipient rows.
const sources = [
  ["usdWalletOrders", "createdAt", "kind recipientId accountId currency amountMinor creditMinor feeMinor"],
  ["usdWalletTransfers", "firstAttemptAt", "fromUid toUid fromAccount toAccount currency amountMinor feeMinor"],
  ["usdWithdrawals", "createdAt", "action uid usd source destination debitMinor receiveMinor feeMinor"],
];
const limit = 2000;
const cents = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
const stats = () => ({ count: 0, paid: 0, failed: 0, pending: 0, review: 0, volumeMinor: 0 });

function normalize(doc, collection, dateField) {
  const d = doc.data();
  const date = d[dateField]?.toDate?.() ?? d[dateField];
  const timestamp = new Date(date).toISOString();
  let type, userId, counterpartyUserId, amount, accounts;
  if (collection === "usdWithdrawals") {
    if (d.source !== "USD" && d.destination !== "USD") return null;
    type = d.action;
    userId = d.uid;
    amount = d.source === "USD" ? d.debitMinor : d.receiveMinor;
    accounts = [d.usd];
  } else if (d.currency !== "USD") return null;
  else if (collection === "usdWalletTransfers") {
    type = "usd_transfer";
    userId = d.fromUid;
    counterpartyUserId = d.toUid;
    amount = d.amountMinor;
    accounts = [d.fromAccount, d.toAccount];
  } else {
    type = d.kind;
    userId = d.recipientId;
    amount = d.creditMinor ?? d.amountMinor;
    accounts = [d.accountId];
  }
  return {
    id: doc.id, accounts: [...new Set(accounts.filter(id => typeof id === "string" && /^fac-[\w-]+$/.test(id)))],
    data: {
      userId: safeId(userId) ? userId : undefined,
      counterpartyUserId: safeId(counterpartyUserId) ? counterpartyUserId : undefined,
      currency: "USD", timestamp, type, status: d.status || "unknown",
      usdAmountMinor: cents(amount), usdFeeMinor: cents(d.feeMinor),
      ...(d.creditMinor != null ? { usdChargedMinor: cents(d.amountMinor) } : {}),
    },
  };
}

function tally(target, data) {
  target.count++;
  if (data.status === "paid") {
    target.paid++;
    const total = target.volumeMinor + data.usdAmountMinor;
    if (data.usdAmountMinor == null || !Number.isSafeInteger(total))
      fail(503, "A confirmed USD amount could not be verified.");
    target.volumeMinor = total;
  } else if (data.status === "payment_failed") target.failed++;
  else if (["pending", "creating"].includes(data.status)) target.pending++;
  else target.review++;
}

async function usdPeriod(params, range, services) {
  const key = "usd:" + (range ? range.start.toISOString() + "/" + range.end.toISOString() : "all");
  return storeFor(services).get(key, 30000, async () => {
    const batches = await Promise.all(sources.map(async ([collection, dateField, fields]) => {
      let query = services.db.collection(collection);
      if (range) query = query.where(dateField, ">=", range.start).where(dateField, "<", range.end);
      const snapshot = await query.orderBy(dateField, "desc")
        .select(dateField, "status", ...fields.split(" ")).limit(limit + 1).get();
      if (snapshot.docs.length > limit)
        fail(400, "Over 2,000 USD records in a source. Select a shorter period for accurate totals.");
      return snapshot.docs.map(doc => normalize(doc, collection, dateField)).filter(Boolean);
    }));
    const rows = batches.flat();
    const summary = stats(), byAccount = Object.create(null);
    for (const { data, accounts } of rows) {
      tally(summary, data);
      for (const id of accounts) tally(byAccount[id] ??= stats(), data);
    }
    return { rows, summary, byAccount };
  }, { fresh: params.get("fresh") === "1" });
}

async function usdPage(params, range, actor, services, codec) {
  const { rows, summary } = await usdPeriod(params, range, services);
  const status = params.get("status"), search = params.get("search"), field = params.get("searchField");
  const sort = params.get("sort") || "newest";
  const scope = fingerprint(["usd", actor.uid, range, sort, status, search, field]);
  const cursor = params.get("cursor") ? codec.decode(params.get("cursor")) : null;
  if (cursor && cursor.scope !== scope) fail(400, "Page does not match the current USD filters.");
  const filtered = rows.filter(({ id, data }) =>
    (!status || status === "all" || data.status === status) &&
    (!search || (field === "userId" ? [data.userId, data.counterpartyUserId].includes(search) : id === search)));
  const compare = (a, b) => (sort === "id" ? 0 : a.data.timestamp.localeCompare(b.data.timestamp))
    || a.id.localeCompare(b.id);
  filtered.sort((a, b) => sort === "newest" ? compare(b, a) : compare(a, b));
  const start = cursor?.offset || 0, end = start + 25;
  const page = filtered.slice(start, end).map(({ id, data }) => ({ id, data }));
  return {
    summary,
    rows: await enrichRecords(page, "usdTransactions", actor, services),
    cursor: filtered.length > end ? codec.encode({ scope, offset: end, expires: Date.now() + 900000 }) : null,
  };
}

module.exports = { usdPeriod, usdPage };
