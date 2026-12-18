import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pixelRatio, qualityController, tiers } from "../render-quality.mjs";

const budget = qualityController(true);
assert.equal(budget.level, 0);
assert.equal(qualityController(false).level, 1);
function sample(count, ms) {
  for (let i = 0; i < count; i++) budget.sample(ms);
}
sample(89, 16);
assert.equal(budget.level, 0);
sample(1, 16);
assert.equal(budget.level, 1);
sample(90, 16);
assert.equal(budget.level, 2);
sample(4, 60);
assert.equal(budget.level, tiers.length - 1);
sample(1, 60);
assert.equal(budget.level, 1);
sample(10, 60);
assert.equal(budget.level, 0);
for (const [width, height] of [[320,240], [800,400], [3840,2160]]) {
  tiers.forEach(({pixels}, i) => {
    const scale = pixelRatio(i, width, height, 3);
    assert.ok(scale > 0 && scale ** 2 * width * height <= pixels + .001);
  });
}

const capture = JSON.parse(await readFile(new URL("../data/recording.json", import.meta.url)));
const {frames} = capture;
const milestones = [
  [423, 3, 0x3c4b, 0, 0], [441, 3, 0x3c49, 0, 0],
  [443, 3, 0x48c1, 0, 0], [463, 3, 0x48c1, 0, 8],
  [465, 3, 0x48c1, 0, 72], [483, 3, 0x48c1, 0, 0],
  [497, 3, 0x48c1, 225, 0], [509, 3, 0x48c1, 225, 225],
  [569, 4, 0x48c1, 225, 225], [587, 4, 0, 225, 225],
  [627, 4, 0, 96, 225], [631, 4, 0, 0, 225],
];
for (const [i, [tick, ...expected]] of milestones.entries()) {
  for (let t = tick; t < (milestones[i+1]?.[0] ?? 651); t++) {
    const {pc, word, alu, registers} = frames[t];
    assert.deepEqual([pc, word, alu, registers[2]], expected, 'tick ' + t);
  }
}
for (const bank of capture.registerSnapshot.banks) {
  assert.equal(bank[2][5] & 1, 0);
  assert.equal(bank[2][4] & 1, 1);
}
console.log("Verified adaptive quality, addition trace milestones and both R3 bank examples.");
