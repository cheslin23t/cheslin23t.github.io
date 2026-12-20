// Reproducible teaching splits. Each nonempty day in the source has two
// photographs, taken from opposite sides. No model is trained or scored.
export function partition(samples, byFruit, fraction, seed) {
  const photoCount = samples.reduce((count, [, , days]) => count + 2 * days.replaceAll('-', '').length, 0);
  const total = byFruit ? samples.length : photoCount;
  if (!(fraction > 0 && fraction < 1)) throw new RangeError('Choose a fraction between zero and one.');
  const indices = Array.from({ length: total }, (_, i) => i);
  const test = new Uint8Array(total);
  const amount = Math.round(total * fraction);
  // Sample without replacement. Reuse the ordering for all ratios at a given seed.
  for (let i = 0; i < amount; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const pick = i + Math.floor((seed / 4294967296) * (total - i));
    test[indices[pick]] = 1;
    indices[pick] = indices[i];
  }
  let position = 0,
    testCount = 0,
    repeated = 0,
    overlap = 0;
  const results = samples.map(([number, group, days], i) => {
    let held = 0,
      count = 0;
    const pairs = Array.from(days, stage => {
      if (stage === '-') return null;
      const pair = byFruit ? [test[i], test[i]] : [test[position], test[position + 1]];
      position += 2;
      count += 2;
      held += pair[0] + pair[1];
      return { stage: Number(stage), pair };
    });
    const set = held === 0 ? 'train' : held === count ? 'test' : 'mixed';
    if (set === 'mixed') {
      repeated += held;
      overlap++;
    }
    testCount += held;
    return { number, group, pairs, count, held, set };
  });
  return { results, testCount, photoCount, overlap, repeated };
}
