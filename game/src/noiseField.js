// Repeatable randomness: a seeded generator and smooth value noise, so the isles are the same on every visit.
export function makeRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function latticeValue(ix, iz) {
  let hash = Math.imul(ix, 374761393) + Math.imul(iz, 668265263);
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}

export function valueNoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const near = latticeValue(ix, iz) * (1 - u) + latticeValue(ix + 1, iz) * u;
  const far = latticeValue(ix, iz + 1) * (1 - u) + latticeValue(ix + 1, iz + 1) * u;
  return near * (1 - v) + far * v;
}

/** Three octaves of value noise, 0 to 1. */
export function layeredNoise(x, z) {
  return valueNoise(x, z) * 0.57 + valueNoise(x * 2.1 + 17, z * 2.1 - 9) * 0.29 + valueNoise(x * 4.3 - 31, z * 4.3 + 5) * 0.14;
}

export const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
export const mix = (a, b, t) => a + (b - a) * t;
export function smoothstep(low, high, value) {
  const t = clamp((value - low) / (high - low), 0, 1);
  return t * t * (3 - 2 * t);
}
/** Frame-rate independent easing toward a target. */
export const ease = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));
export function turnToward(angle, target, amount) {
  const gap = Math.atan2(Math.sin(target - angle), Math.cos(target - angle));
  return angle + gap * amount;
}
