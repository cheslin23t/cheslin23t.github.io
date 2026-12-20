import test from 'node:test';
import assert from 'node:assert/strict';
import { vase, binarySTL } from '../static/desk/vase.mjs';

for (const [height, twist] of [
  [60, -120],
  [60, 120],
  [100, 55],
  [140, 120],
  [140, 0],
]) {
  test('STL is closed and oriented at ' + height + ' mm, ' + twist + '°', () => {
    const data = new DataView(binarySTL(vase(height, twist)));
    const count = data.getUint32(80, true);
    assert.equal(data.byteLength, 84 + count * 50);
    const edges = new Set();
    const vertex = new Map();
    let min = Infinity,
      max = -Infinity,
      volume = 0;
    for (let i = 0; i < count; i++) {
      const x = 84 + i * 50;
      const v = j => [0, 1, 2].map(k => data.getFloat32(x + j * 12 + 4 * k, true));
      const [n, a, b, c] = [0, 1, 2, 3].map(v);
      assert.ok(Math.abs(1 - Math.hypot(...n)) < 1e-5);
      const ids = [a, b, c].map(p => {
        min = Math.min(min, p[2]);
        max = Math.max(max, p[2]);
        const key = p.join(',');
        if (!vertex.has(key)) vertex.set(key, vertex.size);
        return vertex.get(key);
      });
      const u = b.map((p, j) => p - a[j]),
        w = c.map((p, j) => p - a[j]);
      const cross = [0, 1, 2].map(j => u[(j + 1) % 3] * w[(j + 2) % 3] - u[(j + 2) % 3] * w[(j + 1) % 3]);
      const dot = vec => cross.reduce((sum, val, j) => sum + val * vec[j], 0);
      assert.ok(dot(n) > 0);
      volume += dot(a) / 6;
      ids.forEach((id, j) => {
        const other = ids[(j + 1) % 3];
        const edge = id + '-' + other;
        assert.ok(!edges.has(edge));
        edges.add(edge);
      });
    }
    assert.equal(min, 0);
    assert.equal(max, height);
    assert.ok(volume > 0);
    assert.equal(vertex.size - edges.size / 2 + count, 2);
    for (const edge of edges) assert.ok(edges.has(edge.split('-').reverse().join('-')));
  });
}
import { sectionAt } from '../static/desk/vase.mjs';
test('layer planes cross the solid base and the hollow body, including exact ring heights', () => {
  for (const [h, t] of [
    [60, 120],
    [100, 0],
    [140, -120],
  ]) {
    const mesh = vase(h, t);
    assert.throws(() => sectionAt(mesh, 0));
    assert.throws(() => sectionAt(mesh, h));
    for (const z of [0.1, 2.9, 3, 3.1, 3 + (h - 3) / 2, h - 0.1]) {
      const { loops, span, area } = sectionAt(mesh, z);
      assert.equal(loops.length, z < 3 ? 1 : 2);
      assert.ok(loops.every(points => points.length >= 180));
      assert.ok(span > 30 && span < 80);
      assert.ok(z < 3 ? area > 1600 : area > 230 && area < 640);
    }
  }
});
