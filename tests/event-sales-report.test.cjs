const test = require('node:test');
const assert = require('node:assert/strict');
const { summarizeTicketSales } = require('../server/event-sales-report.cjs');

test('ticket financial totals include settled sales and keep pending payments separate', () => {
  const report = summarizeTicketSales([
    { type: 'ticket_sale', settlementStatus: 'completed', grossAmount: 120, feeAmount: 3.36, amount: 116.64, quantity: 1 },
    { type: 'ticket_sale', status: 'settled', grossAmount: 240, feeAmount: 6.72, amount: 233.28, quantity: 2 },
    { type: 'ticket_sale', status: 'pending', grossAmount: 100, feeAmount: 2.8, amount: 97.2, quantity: 1 },
    { type: 'bank_withdrawal', status: 'completed', grossAmount: 50, amount: 50 },
  ]);
  assert.deepEqual(report, { gross: 360, charges: 10.08, hostNet: 349.92, quantity: 3, sales: 2, pending: 1, limited: false });
});
