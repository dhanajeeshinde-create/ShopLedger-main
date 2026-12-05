const test = require('node:test');
const assert = require('node:assert/strict');

const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

function orderDb() {
  return {
    orders: [
      { id: 1, date: '15/03/2022' },
      { id: 2, date: '30/01/2022' },
      { id: 3, date: '28/12/2021' }
    ]
  };
}

function settlementDb() {
  return {
    customers: [{
      id: 7,
      name: 'Meera',
      openingBalance: 450,
      totalBilled: 1982.01,
      totalSettled: 1200
    }],
    nextSettlementId: 1,
    settlements: []
  };
}

test('orders.list sorts DD/MM/YYYY dates newest first by calendar date', function () {
  const result = orders.list(orderDb(), {});
  assert.deepEqual(result.map(function (order) { return order.id; }), [1, 2, 3]);
});

test('orders.list applies inclusive YYYY-MM-DD filters to DD/MM/YYYY dates', function () {
  const db = orderDb();
  assert.deepEqual(
    orders.list(db, { from: '2022-01-01' }).map(function (order) { return order.id; }),
    [1, 2]
  );
  assert.deepEqual(
    orders.list(db, { to: '2022-03-01' }).map(function (order) { return order.id; }),
    [2, 3]
  );
  assert.deepEqual(
    orders.list(db, { from: '2022-01-01', to: '2022-03-01' }).map(function (order) { return order.id; }),
    [2]
  );
});

test('CURRENT BEHAVIOUR: dates.normalizeDateKey reformats three-part hyphenated strings and otherwise preserves trimmed input', function () {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '15/03/2022');
  assert.equal(dates.normalizeDateKey(' 15/03/2022 '), '15/03/2022');
  assert.equal(dates.normalizeDateKey('2022-3'), '2022-3');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('CURRENT BEHAVIOUR: numeric settlement amount updates Meera balance to 732.01', function () {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 7, 500, 'cash', 'paid');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('string settlement amount is converted before updating totalSettled and balance', function () {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 7, '500', 'cash', 'paid');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: zero and negative settlement amounts are rejected without changing the customer', function () {
  for (const amount of [0, -10]) {
    const db = settlementDb();
    const result = ledger.recordSettlement(db, 7, amount, 'cash', 'paid');
    assert.equal(result.ok, false);
    assert.equal(result.error, 'Settlement amount must be greater than zero');
    assert.equal(db.customers[0].totalSettled, 1200);
    assert.equal(db.customers[0].balance, undefined);
    assert.equal(db.settlements.length, 0);
  }
});

test('non-numeric settlement amount is rejected without changing the customer', function () {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 7, 'not-a-number', 'cash', 'paid');
  assert.equal(result.ok, false);
  assert.equal(result.error, 'Settlement amount must be a valid number greater than zero');
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.settlements.length, 0);
});
