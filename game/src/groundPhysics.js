// What is solid: the height of whatever you stand on (land, road, bridge, dock) and what you bump into.
import { WORLD_HALF } from './gameSettings.js';
import { DOCKS } from './harbourTown.js';
import { clamp } from './noiseField.js';

const BUCKET = 16;

export class GroundPhysics {
  constructor(terrain, roads) {
    this.terrain = terrain;
    this.roads = roads;
    this.bridges = null;
    this.buckets = new Map();
  }

  landHeight(x, z) { return Math.max(this.terrain.heightAt(x, z), this.roads.surfaceHeight(x, z)); }

  /** The surface under a body whose feet are at y; decks overhead do not count. */
  surfaceAt(x, z, y = Infinity) {
    let height = this.landHeight(x, z);
    const bridge = this.bridges ? this.bridges.heightAt(x, z) : -Infinity;
    if (y > bridge - 1.6) height = Math.max(height, bridge);
    for (const dock of DOCKS) {
      if (Math.abs(x - dock.x) < dock.halfWidth && Math.abs(z - dock.z) < dock.halfDepth && y > dock.y - 1.6) height = Math.max(height, dock.y);
    }
    return height;
  }

  addObstacles(obstacles) {
    for (const obstacle of obstacles) {
      const reach = obstacle.radius + 2;
      for (let bx = Math.floor((obstacle.x - reach) / BUCKET); bx <= Math.floor((obstacle.x + reach) / BUCKET); bx += 1) {
        for (let bz = Math.floor((obstacle.z - reach) / BUCKET); bz <= Math.floor((obstacle.z + reach) / BUCKET); bz += 1) {
          const key = `${bx},${bz}`;
          if (!this.buckets.has(key)) this.buckets.set(key, []);
          this.buckets.get(key).push(obstacle);
        }
      }
    }
  }

  /** Slide a body out of trees, walls and the edge of the chart. Returns true when it was touching something. */
  pushOut(position, radius) {
    let touched = false;
    for (const obstacle of this.buckets.get(`${Math.floor(position.x / BUCKET)},${Math.floor(position.z / BUCKET)}`) ?? []) {
      const dx = position.x - obstacle.x, dz = position.z - obstacle.z, away = Math.hypot(dx, dz) || 0.01, need = obstacle.radius + radius;
      if (away >= need) continue;
      position.x += (dx / away) * (need - away);
      position.z += (dz / away) * (need - away);
      touched = true;
    }
    const edge = WORLD_HALF - 14;
    position.x = clamp(position.x, -edge, edge);
    position.z = clamp(position.z, -edge, edge);
    return touched;
  }
}
