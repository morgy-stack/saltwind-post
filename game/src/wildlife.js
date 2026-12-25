// Seagulls wheeling over the headlands, and a flock of round sheep on Barley Isle.
import * as THREE from '../vendor/three.module.min.js';
import { MeshKit } from './meshKit.js';
import { makeRandom } from './noiseField.js';

const GULL_HAUNTS = [[-40, 400, 26], [-10, 170, 26], [-170, -380, 66], [-285, -214, 40], [240, 180, 48], [-250, 170, 24]];

function buildGull() {
  const gull = new THREE.Group();
  gull.add(new MeshKit().ball(0.3, '#ffffff', 0, 0, 0, { sz: 2.3 }).ball(0.22, '#ffffff', 0, 0.12, 0.75).box(0.1, 0.09, 0.3, '#ffb02e', 0, 0.1, 1).mesh({ shadow: false }));
  const wings = [-1, 1].map((side) => {
    const wing = new THREE.Group();
    wing.add(new MeshKit().box(1.3, 0.07, 0.55, '#f2f6fa', side * 0.7, 0, 0).box(0.8, 0.06, 0.4, '#5c6b80', side * 1.6, 0, -0.06).mesh({ shadow: false }));
    gull.add(wing);
    return wing;
  });
  gull.scale.setScalar(1.35);
  return { gull, wings };
}

function buildSheep() {
  const kit = new MeshKit().ball(0.95, '#fffaf0', 0, 1.15, 0, { sz: 1.3, sy: 0.9 }).ball(0.4, '#3a3440', 0, 1.35, 1.35).ball(0.42, '#fffaf0', 0, 1.7, 1.15);
  for (const [x, z] of [[-0.45, -0.6], [0.45, -0.6], [-0.45, 0.6], [0.45, 0.6]]) kit.tube(0.11, 0.11, 0.8, 5, '#3a3440', x, 0.4, z);
  return kit.mesh();
}

export class Wildlife {
  constructor(ground) {
    this.group = new THREE.Group();
    const random = makeRandom(31);
    this.gulls = GULL_HAUNTS.flatMap(([x, z, height]) => Array.from({ length: 5 }, () => {
      const bird = { ...buildGull(), x, z, height: height + random() * 14, radius: 16 + random() * 30, phase: random() * 6.28, pace: 0.16 + random() * 0.14 };
      this.group.add(bird.gull);
      return bird;
    }));
    this.sheep = Array.from({ length: 12 }, () => {
      const x = 340 + random() * 40, z = -196 + random() * 44, body = buildSheep();
      body.position.set(x, ground(x, z), z);
      body.rotation.y = random() * 6.28;
      this.group.add(body);
      return { body, home: body.position.y, phase: random() * 20 };
    });
  }

  update(time) {
    for (const bird of this.gulls) {
      const angle = bird.phase + time * bird.pace;
      bird.gull.position.set(bird.x + Math.cos(angle) * bird.radius, bird.height + Math.sin(time * 0.5 + bird.phase) * 2.5, bird.z + Math.sin(angle) * bird.radius);
      bird.gull.rotation.set(0, -angle, 0.35);
      const flap = Math.sin(time * 6 + bird.phase * 3) * (Math.sin(time * 0.6 + bird.phase) > 0 ? 0.55 : 0.12);
      bird.wings[0].rotation.z = -flap - 0.12;
      bird.wings[1].rotation.z = flap + 0.12;
    }
    for (const { body, home, phase } of this.sheep) body.position.y = home + Math.max(0, Math.sin(time * 1.6 + phase) - 0.92) * 5;
  }
}
