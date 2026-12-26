import test from 'node:test';
import assert from 'node:assert/strict';
import { PrintQueue } from '../projects/printed/queue.mjs';

test('approved submissions keep their ID, price and preference and start unpaid', () => {
  const queue = new PrintQueue();
  const [original, custom] = queue.pending;
  assert.equal(queue.active.length, 0);
  queue.review(original.id, 'approve');
  const [print] = queue.active;
  assert.deepEqual(print, {
    id: original.id,
    printName: original.thingiverseUrl,
    linkTo3DPrint: 'https://thingiverse.com/thing:' + original.thingiverseUrl,
    printCost: original.budget,
    payment: original.payment,
    accepted: true,
    printed: false,
    paid: false,
    delivered: false,
  });
  queue.review(custom.id, 'approve');
  assert.equal(queue.active[0].linkTo3DPrint, null);
  assert.equal(queue.active[0].printName, custom.modelDetails);
  assert.equal(queue.pending.length, 0);
  queue.hide(print.id);
  assert.equal(queue.active.length, 1);
  assert.equal(queue.prints.length, 2);
  assert.equal(print.accepted, false);
});

test('denials never generate prints and duplicate decisions do nothing', () => {
  const queue = new PrintQueue();
  const [a, b] = queue.pending;
  queue.review(a.id, 'deny');
  queue.review(a.id, 'approve');
  queue.review(b.id, 'approve');
  queue.review(b.id, 'approve');
  queue.review(b.id, 'deny');
  assert.deepEqual(queue.active.map(print => print.id), [b.id]);
  assert.equal(a.denied, true);
  assert.equal(b.denied, false);
  queue.hide(b.id);
  queue.review(b.id, 'approve');
  assert.equal(queue.active.length, 0);
});

test('sample transfer excludes contact details and rejects malformed drafts', () => {
  const queue = new PrintQueue();
  const input = { thingiverseUrl: '1234', budget: 15, payment: 'Cash', client: 'Sample', email: 'example', phone: '123' };
  for (const patch of [{ budget: 3.5 }, { budget: -1 }, { payment: 'unknown' }, { thingiverseUrl: 'not numeric' },
    { modelDetails: '   ', modelSize: '12 cm' }, { modelDetails: 'Part' }]) {
    assert.equal(queue.submit({ ...input, ...patch }), null);
  }
  const request = queue.submit(input);
  for (const field of ['client', 'email', 'phone']) assert.equal(field in request, false);
  assert.equal(queue.pending.length, 3);
  assert.equal(new Set(queue.pending.map(s => s.id)).size, 3);
});
