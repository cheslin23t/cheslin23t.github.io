import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { partition } from '../static/desk/partition.mjs';
import { openings, showSlot, invitation } from '../static/desk/hours.mjs';

const records = JSON.parse(readFileSync(new URL('../static/desk/hass.json', import.meta.url)));
test('the full dataset retains original IDs, paired views and gaps', () => {
  assert.deepEqual(
    records.map(r => r[0]),
    Array.from({ length: 478 }, (_, i) => i + 1),
  );
  assert.ok(records.every(([, g, v]) => ['T10', 'T20', 'Tam'].includes(g) && /^[-1-5]+$/.test(v)));
  assert.equal(records.filter(([, g, v]) => v.includes('-')).length, 6);
  const sample = partition(records, false, 0.2, 27);
  assert.equal(sample.photoCount, 14710);
  assert.equal(sample.testCount, 2942);
  assert.equal(sample.repeated, 2942);
  assert.equal(sample.overlap, 460);
  assert.ok(sample.results.some(f => f.pairs.some(v => v && v.pair[0] !== v.pair[1])));
});
test('grouped splits never distribute a fruit across both sets', () => {
  for (const ratio of [0.1, 0.2, 0.3, 0.4])
    for (const seed of [1, 27, 28, 650]) {
      const { results, repeated, overlap } = partition(records, true, ratio, seed);
      assert.equal(results.filter(f => f.set === 'test').length, Math.round(478 * ratio));
      assert.equal(overlap, 0);
      assert.equal(repeated, 0);
      for (const item of results) assert.ok(item.held === item.count || item.held === 0);
    }
});

const zone = 'America/New_York';
for (const [name, start, length, morning] of [
  ['spring forward', '2026-03-08T05:00Z', 23, '2026-03-08T13:00:00.000Z'],
  ['fall back', '2026-11-01T04:00Z', 25, '2026-11-01T14:00:00.000Z'],
]) {
  test('public opening hours stay fixed across ' + name, () => {
    const day = { start: Date.parse(start), end: Date.parse(start) + length * 3600000, busy: [] };
    const week = { timeZone: zone, days: [null, day] };
    const { slots } = openings(week, 30, 0)[0];
    assert.equal(slots.length, 16);
    assert.equal(new Date(slots[0].from).toISOString(), morning);
    assert.equal(showSlot(slots[0], zone).start, '9:00 AM');
    assert.equal(new Date(slots[15].to).getTime(), Date.parse(morning) + 8 * 3600000);
    day.busy.push({ from: slots[1].from, to: slots[3].to });
    assert.deepEqual(openings(week, 30, 0)[0].slots, [slots[0], ...slots.slice(4)]);
    assert.equal(openings(week, 60, 0)[0].slots[0].from, slots[4].from);
    assert.equal(openings(week, 45, slots[4].from)[0].slots[0].from, slots[5].from);
    assert.equal(openings(week, 15, slots[15].to)[0].slots.length, 0);
    const request = new URL(invitation(slots.at(-1), zone, 'Asia/Tokyo'));
    assert.equal(request.protocol, 'mailto:');
    assert.equal(request.pathname, 'colin@ches.dev');
    assert.match(request.searchParams.get('body'), /Asia\/Tokyo/);
    assert.notEqual(showSlot(slots.at(-1), 'Asia/Tokyo').day, showSlot(slots.at(-1), zone).day);
    day.busy = [{ from: day.start, to: day.end }];
    assert.equal(openings(week, 30, 0)[0].slots.length, 0);
  });
}
