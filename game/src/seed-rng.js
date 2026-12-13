// seed-rng.js — deterministic randomness for LANTERNFALL runs.
// Every run is fully described by its seed string: the map, the encounters,
// the card rewards and every shuffle draw from named streams derived from it,
// so the same seed always replays the same lighthouse.

/** Hash a seed string (or number) into a 32-bit integer (xmur3-style). */
export function hashSeed(seed) {
  const text = String(seed);
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}

/**
 * A mulberry32 stream. Streams are cheap value objects: fork(name) derives an
 * independent child stream so map generation can never perturb combat draws.
 */
export class Rng {
  constructor(seed) {
    this.state = hashSeed(seed) || 0x9e3779b9;
    this.root = String(seed);
  }

  /** Next float in [0, 1). */
  next() {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Integer in [min, max], both ends inclusive. */
  int(min, max) {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  /** True with probability p. */
  chance(p) {
    return this.next() < p;
  }

  /** One element of a non-empty array. */
  pick(list) {
    return list[Math.floor(this.next() * list.length)];
  }

  /** Weighted pick: entries are [value, weight] pairs. */
  weighted(pairs) {
    let total = 0;
    for (const [, w] of pairs) total += w;
    let roll = this.next() * total;
    for (const [value, w] of pairs) {
      roll -= w;
      if (roll < 0) return value;
    }
    return pairs[pairs.length - 1][0];
  }

  /** In-place Fisher–Yates shuffle; returns the same array. */
  shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  /** A shuffled copy, leaving the input untouched. */
  shuffled(list) {
    return this.shuffle(list.slice());
  }

  /** n distinct elements drawn without replacement. */
  sample(list, n) {
    return this.shuffled(list).slice(0, Math.min(n, list.length));
  }

  /** Independent child stream named by `label`, seeded from this root. */
  fork(label) {
    return new Rng(`${this.root}::${label}`);
  }
}

/** A short, human-shareable seed like "TIDE-4821" for a fresh run. */
export function freshSeedWord(rng) {
  const words = ['TIDE', 'LAMP', 'GULL', 'BRINE', 'EMBER', 'FOG', 'REEF', 'WICK'];
  return `${rng.pick(words)}-${rng.int(1000, 9999)}`;
}

/** Clamp a number into [lo, hi]. */
export function clamp(value, lo, hi) {
  return value < lo ? lo : value > hi ? hi : value;
}
