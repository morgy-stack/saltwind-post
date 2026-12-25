// The bare shape of the land before any road is cut: shores, hills, cliffs, the volcano cone and the shoal.
import { ISLANDS, LEVEL_PADS, SEA_STACKS, SHOAL_LINE, VOLCANO } from './islandLayout.js';
import { layeredNoise, mix, smoothstep } from './noiseField.js';

const SEA_FLOOR = -13;

/** Metres inland from the island's wobbly shoreline (negative out at sea). */
export function shoreDistance(island, x, z) {
  const dx = (x - island.x) / island.rx, dz = (z - island.z) / island.rz;
  const reach = Math.hypot(dx, dz) || 0.001;
  const bend = layeredNoise((dx / reach) * 1.7 + island.x * 0.01 + 40, (dz / reach) * 1.7 + island.z * 0.01 + 40);
  return (1 + (bend - 0.5) * 2 * island.wobble * 1.6 - reach) * Math.min(island.rx, island.rz);
}

export function islandAt(x, z) {
  let best = ISLANDS[0], bestInland = -Infinity;
  for (const island of ISLANDS) {
    const inland = shoreDistance(island, x, z);
    if (inland > bestInland) { best = island; bestInland = inland; }
  }
  return { island: best, inland: bestInland };
}

function islandHeight(island, x, z) {
  const inland = shoreDistance(island, x, z);
  if (inland < -60) return SEA_FLOOR;
  if (inland < 0) return Math.max(SEA_FLOOR, inland * 0.24);
  const roll = (layeredNoise(x * 0.016 + 7, z * 0.016) - 0.42) * 2 * island.hills;
  const beach = Math.min(inland * 0.12, 1.7);
  // Gull Head's north side is a sheer cliff; its south side is a gentle ramp down to the causeway.
  const cliff = island.id === 'gull' ? mix(1, 0.34, smoothstep(-20, 70, z - island.z)) : 1;
  return beach + (island.base * cliff + roll) * smoothstep(8, 8 + island.shore, inland);
}

function volcanoHeight(x, z) {
  const away = Math.hypot(x - VOLCANO.x, z - VOLCANO.z);
  if (away > VOLCANO.radius) return 0;
  const gully = (layeredNoise(Math.atan2(z - VOLCANO.z, x - VOLCANO.x) * 3 + 9, away * 0.02) - 0.5) * 12 * smoothstep(VOLCANO.radius, 60, away);
  const cone = VOLCANO.height * Math.pow(1 - away / VOLCANO.radius, 1.42) + gully * smoothstep(12, 34, away);
  const rim = VOLCANO.height * Math.pow(1 - VOLCANO.craterRadius / VOLCANO.radius, 1.42);
  return away < VOLCANO.craterRadius ? rim - 13 * (1 - Math.pow(away / VOLCANO.craterRadius, 2)) : cone;
}

function distanceToLine(points, x, z) {
  let best = Infinity;
  for (let index = 1; index < points.length; index += 1) {
    const [ax, az] = points[index - 1], [bx, bz] = points[index];
    const dx = bx - ax, dz = bz - az;
    const along = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * along, z - az - dz * along));
  }
  return best;
}

export function naturalHeight(x, z) {
  let height = SEA_FLOOR;
  for (const island of ISLANDS) {
    if (Math.abs(x - island.x) > island.rx * 1.7 + 60 || Math.abs(z - island.z) > island.rz * 1.7 + 60) continue;
    height = Math.max(height, islandHeight(island, x, z));
  }
  height += volcanoHeight(x, z);
  const shoal = distanceToLine(SHOAL_LINE, x, z);
  if (shoal < 40) height = Math.max(height, -0.45 - Math.max(0, shoal - 9) * 0.3 + (layeredNoise(x * 0.06, z * 0.06) - 0.55) * 1.3);
  for (const stack of SEA_STACKS) {
    const away = Math.hypot(x - stack.x, z - stack.z);
    if (away < stack.radius * 2) height = Math.max(height, mix(stack.height, SEA_FLOOR, smoothstep(stack.radius * 0.8, stack.radius * 1.7, away)));
  }
  for (const pad of LEVEL_PADS) {
    const away = Math.hypot(x - pad.x, z - pad.z);
    if (away < pad.radius * 2) height = mix(pad.height, height, smoothstep(pad.radius, pad.radius * 1.75, away));
  }
  return height;
}
