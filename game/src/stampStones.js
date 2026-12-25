// The ten hidden stamp stones: standing stones with a carved, glowing stamp that dims once you have collected it.
import * as THREE from '../vendor/three.module.min.js';
import { STAMP_STONES } from './islandLayout.js';
import { MeshKit, glowSprite } from './meshKit.js';

export class StampStones {
  constructor(ground) {
    this.group = new THREE.Group();
    this.stones = STAMP_STONES.map((entry) => {
      const stone = new THREE.Group(), y = ground(entry.x, entry.z);
      stone.position.set(entry.x, y, entry.z);
      stone.add(new MeshKit().tube(0.9, 1.35, 3.4, 6, '#8d93a8', 0, 1.6, 0).ball(0.95, '#a8aec2', 0, 3.3, 0, { sy: 0.6 }).ball(0.8, '#6fae3f', 1, 0.2, 0.6, { sy: 0.5 }).mesh());
      const stamp = new MeshKit().box(1.5, 1.8, 0.12, '#fff6df', 0, 0, 0).box(1.15, 1.4, 0.16, '#13a89e', 0, 0, 0).ball(0.32, '#ffc531', 0, 0.2, 0.05, { sz: 0.3 }).mesh();
      stamp.position.y = 5;
      const glow = glowSprite('#7dfff0', 7, 0.7);
      glow.position.y = 5;
      stone.add(stamp, glow);
      this.group.add(stone);
      return { id: entry.id, stamp, glow };
    });
  }

  update(time, discovery) {
    for (const { id, stamp, glow } of this.stones) {
      const waiting = !discovery.isFound(id);
      stamp.visible = glow.visible = waiting;
      stamp.rotation.y = time * 1.3;
      stamp.position.y = 5 + Math.sin(time * 2) * 0.25;
    }
  }
}
