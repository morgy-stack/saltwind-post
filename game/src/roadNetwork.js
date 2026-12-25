// Roads, foot paths and causeways: turns the chart's control points into smooth lines with heights,
// draws them as ribbons, and answers "how far am I from the nearest road?".
import * as THREE from '../vendor/three.module.min.js';
import { CAUSEWAY_HEIGHT, CELL, GRID, PATH_HALF_WIDTH, ROAD_HALF_WIDTH, WORLD_HALF } from './gameSettings.js';
import { WAYS } from './islandLayout.js';
import { naturalHeight } from './islandShapes.js';

const SPACING = 3;

/** Average the land around a point, so every road through a junction agrees on its height. */
function roadbedHeight(x, z) {
  let total = Math.max(CAUSEWAY_HEIGHT, naturalHeight(x, z)), count = 1;
  for (let ring = 1; ring <= 2; ring += 1) {
    for (let spoke = 0; spoke < 8; spoke += 1) {
      const angle = (spoke / 8) * Math.PI * 2;
      total += Math.max(CAUSEWAY_HEIGHT, naturalHeight(x + Math.cos(angle) * ring * 9, z + Math.sin(angle) * ring * 9));
      count += 1;
    }
  }
  return total / count;
}

function sampleWay(way) {
  const curve = new THREE.CatmullRomCurve3(way.points.map(([x, z]) => new THREE.Vector3(x, 0, z)), Boolean(way.closed), 'centripetal');
  const count = Math.max(2, Math.round(curve.getLength() / SPACING));
  const points = curve.getSpacedPoints(count);
  for (const point of points) point.y = way.kind === 'road' ? roadbedHeight(point.x, point.z) : naturalHeight(point.x, point.z);
  return points;
}

export class RoadNetwork {
  constructor() {
    this.ways = WAYS.map((way) => ({ ...way, samples: sampleWay(way) }));
    this.roadDistance = new Float32Array(GRID * GRID).fill(99);
    this.roadHeight = new Float32Array(GRID * GRID);
    this.pathDistance = new Float32Array(GRID * GRID).fill(99);
    this.buckets = new Map();
    for (const way of this.ways) this.rasterise(way);
  }

  /** Stamp a way's distance and height onto the terrain grid, and file its road samples for lookups. */
  rasterise(way) {
    const reach = 5;
    const distances = way.kind === 'road' ? this.roadDistance : this.pathDistance;
    for (const point of way.samples) {
      const column = Math.round((point.x + WORLD_HALF) / CELL), row = Math.round((point.z + WORLD_HALF) / CELL);
      for (let r = row - reach; r <= row + reach; r += 1) {
        for (let c = column - reach; c <= column + reach; c += 1) {
          const cell = r * GRID + c;
          const away = Math.hypot(c * CELL - WORLD_HALF - point.x, r * CELL - WORLD_HALF - point.z);
          if (away < distances[cell]) {
            distances[cell] = away;
            if (way.kind === 'road') this.roadHeight[cell] = point.y;
          }
        }
      }
      if (way.kind !== 'road') continue;
      const key = `${Math.floor(point.x / 12)},${Math.floor(point.z / 12)}`;
      if (!this.buckets.has(key)) this.buckets.set(key, []);
      this.buckets.get(key).push(point);
    }
  }

  /** Nearest road point within about 12 m, or null. */
  nearestRoad(x, z) {
    let best = null, bestAway = 144;
    const bx = Math.floor(x / 12), bz = Math.floor(z / 12);
    for (let dz = -1; dz <= 1; dz += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        for (const point of this.buckets.get(`${bx + dx},${bz + dz}`) ?? []) {
          const away = (point.x - x) ** 2 + (point.z - z) ** 2;
          if (away < bestAway) { bestAway = away; best = point; }
        }
      }
    }
    return best ? { point: best, distance: Math.sqrt(bestAway) } : null;
  }

  /** Height of the road surface here, or -Infinity off the road. */
  surfaceHeight(x, z) {
    const near = this.nearestRoad(x, z);
    return near && near.distance < ROAD_HALF_WIDTH + 0.6 ? near.point.y : -Infinity;
  }

  /** The closest road sample anywhere, for parking a scooter that was left behind. */
  closestRoadPoint(x, z) {
    let best = null, bestAway = Infinity;
    for (const way of this.ways) {
      if (way.kind !== 'road') continue;
      way.samples.forEach((point, index) => {
        const away = Math.hypot(point.x - x, point.z - z);
        if (away < bestAway) { bestAway = away; best = { point, next: way.samples[index + 1] ?? way.samples[index - 1] }; }
      });
    }
    return best;
  }

  buildRibbons(heightAt) {
    const group = new THREE.Group();
    for (const way of this.ways) {
      if (way.kind === 'shoal') continue;
      const isRoad = way.kind === 'road';
      const lift = isRoad ? 0 : 0.14;
      const height = (x, z, y) => (isRoad ? y : heightAt(x, z)) + lift;
      group.add(isRoad ? roadRibbon(way.samples, height) : ribbon(way.samples, [[-PATH_HALF_WIDTH, PATH_HALF_WIDTH, '#d9b98a']], height));
    }
    return group;
  }
}

function roadRibbon(samples, height) {
  const w = ROAD_HALF_WIDTH;
  return ribbon(samples, [[-w - 0.7, -w + 0.25, '#b98f5e'], [-w + 0.25, -0.16, '#f0d6a2'], [-0.16, 0.16, '#fff4d4'], [0.16, w - 0.25, '#f0d6a2'], [w - 0.25, w + 0.7, '#b98f5e']], height);
}

/** A strip mesh along a line; each band is [left, right, colour]. */
export function ribbon(samples, bands, height) {
  const positions = [], colors = [], tint = new THREE.Color();
  const sides = samples.map((point, index) => {
    const before = samples[Math.max(0, index - 1)], after = samples[Math.min(samples.length - 1, index + 1)];
    const length = Math.hypot(after.x - before.x, after.z - before.z) || 1;
    return [-(after.z - before.z) / length, (after.x - before.x) / length];
  });
  const corner = (index, offset) => {
    const x = samples[index].x + sides[index][0] * offset, z = samples[index].z + sides[index][1] * offset;
    return [x, height(x, z, samples[index].y), z];
  };
  for (let index = 1; index < samples.length; index += 1) {
    for (const [left, right, color] of bands) {
      const isDash = right - left < 0.5;
      const isGap = isDash && index % 3 === 0;
      tint.set(isGap ? bands[1][2] : color).multiplyScalar(isDash && !isGap ? 1 : 0.96 + ((index * 7) % 5) * 0.016);
      const a = corner(index - 1, left), b = corner(index - 1, right), c = corner(index, left), d = corner(index, right);
      positions.push(...a, ...b, ...c, ...b, ...d, ...c);
      for (let vertex = 0; vertex < 6; vertex += 1) colors.push(tint.r, tint.g, tint.b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  mesh.receiveShadow = true;
  return mesh;
}
