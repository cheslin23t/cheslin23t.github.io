// Measure the callback immediately after a draw, never the gap between ticks.
// Slow frames lower the budget quickly. Recovery needs sustained headroom.
export const tiers = [
  { name: "Economy", ratio: .85, pixels: 300000 },
  { name: "Balanced", ratio: 1.35, pixels: 850000 },
  { name: "High", ratio: 2, pixels: 2200000 },
];

export function qualityController(limited) {
  let level = limited ? 0 : 1;
  let slow = 0, fast = 0;
  return {
    get level() { return level; },
    sample(ms) {
      if (ms <= 0) return;
      slow = ms > 38 ? slow + 1 : Math.max(0, slow - 1);
      fast = ms < 21 ? fast + 1 : Math.max(0, fast - 4);
      if (slow >= 5 || fast >= 90) {
        level = Math.max(0, Math.min(tiers.length - 1, level + (slow >= 5 ? -1 : 1)));
        slow = fast = 0;
      }
    },
  };
}

export function pixelRatio(level, width, height, deviceRatio) {
  const tier = tiers[level];
  return Math.min(tier.ratio, Math.sqrt(tier.pixels / Math.max(1, width * height)),
    level === 2 ? Math.max(1.5, deviceRatio) : deviceRatio);
}
