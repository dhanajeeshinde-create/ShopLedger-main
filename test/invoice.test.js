const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

// Model checkout snapshots, which usually carry HSN and omit gstRate.
const cases = [
  {
    name: '#1001 uses the 5% and 12% HSN slabs',
    items: [{ price: 150, qty: 2, hsn: '0713' }, { price: 310, qty: 1, hsn: '0405' }],
    coupon: '',
    invoice: [610, 0, 52.2, 26.1, 26.1, 662.2, [[5, 15], [12, 37.2]]],
    checkout: [610, 0, 52.2, 26.1, 26.1, 662.2, [[5, 15], [12, 37.2]]]
  },
  {
    name: '#1002 takes SAVE10 before GST',
    items: [{ price: 640, qty: 1, hsn: '1006' }, { price: 190, qty: 2, hsn: '1512' }],
    coupon: 'SAVE10',
    invoice: [1020, 102, 45.9, 22.95, 22.95, 963.9, [[5, 28.8], [5, 17.1]]],
    checkout: [1020, 102, 45.9, 22.95, 22.95, 963.9, [[5, 28.8], [5, 17.1]]]
  },
  {
    name: '#1004 applies the ₹150 SAVE10 cap on ₹2,240',
    items: [{ price: 560, qty: 2, hsn: '1006' }, { price: 1120, qty: 1, hsn: '0405' }],
    coupon: 'SAVE10',
    invoice: [2240, 150, 177.65, 88.83, 88.82, 2267.65, [[5, 52.25], [12, 125.4]]],
    checkout: [2240, 150, 177.65, 88.83, 88.82, 2267.65, [[5, 52.25], [12, 125.4]]]
  },
  {
    name: '#1008 matches checkout on 18% items without a coupon',
    items: [{ price: 140, qty: 2, hsn: '0902' }, { price: 120, qty: 1, hsn: '0901', gstRate: 18 }],
    coupon: '',
    invoice: [400, 0, 72, 36, 36, 472, [[18, 50.4], [18, 21.6]]],
    checkout: [400, 0, 72, 36, 36, 472, [[18, 50.4], [18, 21.6]]]
  }
];

function figures(result, lineTaxes) {
  return [
    result.subtotal, result.discount, result.tax, result.cgst, result.sgst, result.total,
    lineTaxes
  ];
}

for (const scenario of cases) {
  test('CURRENT BEHAVIOUR: ' + scenario.name, () => {
    const printed = invoice.computeInvoiceFigures(scenario);
    const checkout = pricing.computeTotals(scenario.items, scenario.coupon);

    assert.deepEqual(
      figures(printed, printed.rows.map(row => [row.gstPercent, row.lineTax])),
      scenario.invoice
    );
    assert.deepEqual(
      figures(checkout, checkout.lines.map(line => [line.gstPercent, line.tax])),
      scenario.checkout
    );
  });
}

test('printable invoice uses the capped checkout discount before line GST', () => {
  const order = {
    id: 1004,
    items: [
      { name: 'Rice', price: 560, qty: 2, hsn: '1006' },
      { name: 'Ghee', price: 1120, qty: 1, hsn: '0405' }
    ],
    coupon: 'SAVE10'
  };
  const checkout = pricing.computeTotals(order.items, order.coupon);
  const html = invoice.render({ ...order, total: checkout.total });

  assert.match(html, /<td class="r">5%<\/td><td class="r">₹52\.25<\/td>/);
  assert.match(html, /<td class="r">12%<\/td><td class="r">₹125\.40<\/td>/);
  assert.match(html, /-₹150\.00/);
  assert.match(html, /₹177\.65/);
  assert.match(html, /₹2267\.65/);
  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);
});
