'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var inventory = require('../lib/inventory');
var orders = require('../lib/orders');

test('inventory.check permits buying the last sellable unit', function () {
  var products = [{ id: 1, name: 'Tea', stock: 1, reserved: 0 }];

  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: inventory.check rejects an over-quantity but accepts zero', function () {
  var products = [{ id: 1, name: 'Tea', stock: 1, reserved: 0 }];

  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 2 }]), {
    ok: false,
    msg: 'Tea is out of stock (1 sellable available)'
  });
  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 0 }]), { ok: true });
});

test('inventory.check permits the one unreserved unit and rejects more', function () {
  var products = [{ id: 1, name: 'Tea', stock: 4, reserved: 3 }];

  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 2 }]), {
    ok: false,
    msg: 'Tea is out of stock (1 sellable available)'
  });
});

test('cancelling a pending order restores physical stock once and leaves reserved unchanged', function () {
  var product = { id: 1, sku: 'TEA-1', name: 'Tea', hsn: '0902', price: 10, stock: 4, reserved: 1 };
  var item = {
    id: product.id,
    sku: product.sku,
    name: product.name,
    hsn: product.hsn,
    price: product.price,
    qty: 2
  };
  var db = {
    products: [product],
    orders: [{ id: 1001, status: 'pending', paymentMode: 'cash', items: [item], total: 20 }]
  };

  var before = { stock: product.stock, reserved: product.reserved };
  inventory.reserve(db.products, db.orders[0].items);
  var afterReserve = { stock: product.stock, reserved: product.reserved };

  assert.deepEqual(orders.cancel(db, 1001, 'Customer cancelled').ok, true);
  var afterCancel = { stock: product.stock, reserved: product.reserved };

  assert.deepEqual({ before: before, afterReserve: afterReserve, afterCancel: afterCancel }, {
    before: { stock: 4, reserved: 1 },
    afterReserve: { stock: 2, reserved: 1 },
    afterCancel: { stock: 4, reserved: 1 }
  });
  assert.equal(db.orders[0].status, 'cancelled');
  assert.deepEqual(orders.cancel(db, 1001).ok, false);
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, afterCancel);
});

test('inventory.check permits exactly the sellable quantity and cancellation restores it once', function () {
  var product = { id: 2, sku: 'OIL-1', name: 'Oil', hsn: '1512', price: 20, stock: 1, reserved: 0 };
  var item = {
    id: product.id,
    sku: product.sku,
    name: product.name,
    hsn: product.hsn,
    price: product.price,
    qty: 1
  };
  var db = {
    products: [product],
    orders: [{ id: 2001, status: 'pending', paymentMode: 'cash', items: [item], total: 20 }]
  };

  assert.deepEqual(inventory.check(db.products, [item]), { ok: true });
  assert.equal(inventory.check(db.products, [{ id: product.id, qty: 2 }]).ok, false);
  var before = { stock: product.stock, reserved: product.reserved };
  inventory.reserve(db.products, [item]);
  var afterReserve = { stock: product.stock, reserved: product.reserved };

  assert.equal(orders.cancel(db, 2001, 'Customer cancelled').ok, true);
  var afterCancel = { stock: product.stock, reserved: product.reserved };
  assert.deepEqual({ before: before, afterReserve: afterReserve, afterCancel: afterCancel }, {
    before: { stock: 1, reserved: 0 },
    afterReserve: { stock: 0, reserved: 0 },
    afterCancel: { stock: 1, reserved: 0 }
  });

  assert.equal(orders.cancel(db, 2001).ok, false);
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, afterCancel);
});
