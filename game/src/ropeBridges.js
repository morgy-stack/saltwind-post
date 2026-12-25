// Swaying rope bridges for walkers: sagging planks, handrails, and the height of the deck underfoot.
import * as THREE from '../vendor/three.module.min.js';
import { ROPE_BRIDGES } from './islandLayout.js';
import { MeshKit } from './meshKit.js';

const HALF_WIDTH = 1.9;

export class RopeBridges {
  constructor(ground) {
    this.spans = ROPE_BRIDGES.map(({ id, from, to }) => {
      const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
      return { id, from, to, length, startY: ground(...from) + 0.25, endY: ground(...to) + 0.25, dx: (to[0] - from[0]) / length, dz: (to[1] - from[1]) / length };
    });
  }

  deckHeight(span, along) {
    const t = along / span.length;
    return span.startY + (span.endY - span.startY) * t - Math.sin(t * Math.PI) * span.length * 0.045;
  }

  /** Deck height under a point, or -Infinity when no bridge is there. */
  heightAt(x, z) {
    for (const span of this.spans) {
      const rx = x - span.from[0], rz = z - span.from[1];
      const along = rx * span.dx + rz * span.dz, side = Math.abs(rz * span.dx - rx * span.dz);
      if (along > -1 && along < span.length + 1 && side < HALF_WIDTH) return this.deckHeight(span, Math.min(span.length, Math.max(0, along)));
    }
    return -Infinity;
  }

  buildMeshes() {
    const kit = new MeshKit();
    for (const span of this.spans) this.addSpan(kit, span);
    const group = new THREE.Group();
    group.add(kit.mesh());
    return group;
  }

  addSpan(kit, span) {
    const heading = Math.atan2(span.dx, span.dz);
    const point = (along, side) => [span.from[0] + span.dx * along - span.dz * side, span.from[1] + span.dz * along + span.dx * side];
    for (let along = 0.5, plank = 0; along < span.length; along += 1.15, plank += 1) {
      const [x, z] = point(along, 0);
      kit.box(HALF_WIDTH * 2, 0.2, 0.9, ['#d9a868', '#c48f52', '#e4b97c'][plank % 3], x, this.deckHeight(span, along) - 0.12, z, { ry: heading, rz: ((plank * 37) % 7 - 3) * 0.012 });
    }
    const step = 3.4;
    for (const side of [-HALF_WIDTH, HALF_WIDTH]) {
      for (let along = 0; along < span.length - 0.1; along += step) {
        const next = Math.min(span.length, along + step), [ax, az] = point(along, side), [bx, bz] = point(next, side);
        const ay = this.deckHeight(span, along), by = this.deckHeight(span, next), reach = Math.hypot(bx - ax, by - ay, bz - az);
        kit.box(0.12, 0.12, reach, '#fff0c4', (ax + bx) / 2, (ay + by) / 2 + 1.6, (az + bz) / 2, { ry: heading, rx: -Math.asin((by - ay) / reach) });
        kit.box(0.1, 1.6, 0.1, '#c9a56a', ax, ay + 0.8, az);
      }
      for (const end of [0, span.length]) {
        const [x, z] = point(end, side * 1.12);
        kit.tube(0.35, 0.5, 5, 7, '#8a4b24', x, this.deckHeight(span, end) + 1.3, z).box(0.9, 0.5, 0.9, '#f0482e', x, this.deckHeight(span, end) + 3.9, z);
      }
    }
  }
}
