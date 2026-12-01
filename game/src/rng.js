// Deterministic random numbers (mulberry32) so the screenshot scenes and
// every replayed run come out the same from the same seed.
export function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick a number in [low, high) from a seeded stream.
export function randomRange(random, low, high) {
  return low + random() * (high - low);
}

// Pick one entry of an array from a seeded stream.
export function randomChoice(random, entries) {
  return entries[Math.floor(random() * entries.length)];
}
