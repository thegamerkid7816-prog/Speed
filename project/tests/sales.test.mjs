import test from 'node:test';
import assert from 'node:assert/strict';
import { getSeries } from '../src/sales.ts';

const now = Date.parse('2026-12-29T18:00:00Z'); // Dec 30 in Bandung
const paid = {orderDay:'2026-12-28',saleDay:'2026-12-30',status:'Dikirim',paymentStatus:'Dibayar',total:55000};
const orders = [paid,{...paid,total:65000},{...paid,paymentStatus:'Menunggu'},{...paid,status:'Dibatalkan'}];

test('sales use payment day, excluding pending and cancelled orders', () => {
  const series = getSeries(orders,7,'sales',now);
  assert.deepEqual(series.at(-1),{day:'2026-12-30',value:120000});
  assert.ok(series.slice(0,-1).every(point => point.value === 0));
});
test('count orders on creation day and include days with no activity', () => {
  for (const days of [7,14,30]) {
    const series = getSeries(orders,days,'orders',now);
    assert.equal(series.length,days);
    assert.equal(series.at(-3).value,3);
    assert.equal(series.at(-1).value,0);
    assert.ok(getSeries([],days,'sales',now).every(point => !point.value));
  }
});
