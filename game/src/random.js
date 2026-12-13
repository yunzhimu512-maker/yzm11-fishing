// A small seeded random source, so the screenshot scenes and the game's world are reproducible
// from a seed (Math.random alone would make the shot frames drift run to run).

/** Mulberry32: a tiny 32-bit PRNG. Returns a function yielding floats in [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A hash of a string to a 32-bit seed, stable across runs. */
export function seedFromString(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Pick a random integer in [min, max]. */
export function intBetween(rand, min, max) {
  return min + Math.floor(rand() * (max - min + 1));
}

/** Pick a random float in [min, max). */
export function floatBetween(rand, min, max) {
  return min + rand() * (max - min);
}

/** Pick one element of an array. */
export function pick(rand, list) {
  return list[Math.floor(rand() * list.length)];
}

/** Weighted pick: items are [value, weight] pairs; weights need not sum to 1. */
export function pickWeighted(rand, items) {
  let total = 0;
  for (const item of items) total += item[1];
  let roll = rand() * total;
  for (const item of items) {
    roll -= item[1];
    if (roll <= 0) return item[0];
  }
  return items[items.length - 1][0];
}
