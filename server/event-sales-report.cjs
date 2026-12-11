const COMPLETE = new Set(["completed", "succeeded", "settled"]);

function summarizeTicketSales(rows, limited = false) {
  const result = { gross: 0, charges: 0, hostNet: 0, quantity: 0, sales: 0, pending: 0, limited };
  for (const row of rows) {
    if (row.type !== "ticket_sale") continue;
    if (!COMPLETE.has(String(row.settlementStatus || row.status || "").toLowerCase())) {
      result.pending++;
      continue;
    }
    result.sales++;
    result.gross += Number(row.grossAmount) || 0;
    result.charges += Number(row.feeAmount) || 0;
    result.hostNet += Number(row.amount) || 0;
    result.quantity += Number(row.quantity) || 0;
  }
  for (const field of ["gross", "charges", "hostNet"]) result[field] = Math.round(result[field] * 100) / 100;
  return result;
}

async function loadTicketSales(db, eventId, FieldPath) {
  const rows = [];
  let lastId;
  let limited = false;
  for (let page = 0; page < 20; page++) {
    let query = db.collection("walletTransactions").where("eventId", "==", eventId)
      .orderBy(FieldPath.documentId()).limit(501)
      .select("type", "amount", "grossAmount", "feeAmount", "quantity", "status", "settlementStatus");
    if (lastId) query = query.startAfter(lastId);
    const snapshot = await query.get();
    for (const doc of snapshot.docs.slice(0, 500)) rows.push(doc.data());
    if (snapshot.docs.length <= 500) return summarizeTicketSales(rows);
    lastId = snapshot.docs[499].id;
    limited = true;
  }
  return summarizeTicketSales(rows, limited);
}

module.exports = { summarizeTicketSales, loadTicketSales };
