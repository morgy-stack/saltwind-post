// The islanders: one at every address who waves as you come near, and townsfolk pottering about the square.
import * as THREE from '../vendor/three.module.min.js';
import { PLACES } from './islandLayout.js';
import { makeRandom, turnToward } from './noiseField.js';
import { buildPerson, poseWalking, poseWaving } from './personModel.js';

const LOOKS = {
  post: { coat: '#2f6f9e', hair: '#d9d9e2', hat: null }, lighthouse: { coat: '#ffc531', hair: '#f4f1ea', hat: 'wool', beard: true },
  windmill: { coat: '#7a4fb0', hair: '#c9622a', hat: 'straw' }, arch: { coat: '#c8603a', hair: '#26303c', hat: null }, oak: { coat: '#3f7d4a', hair: '#e8e4d8', hat: 'straw', beard: true },
  ember: { coat: '#fff6df', hair: '#8d3f58', hat: null }, farm: { coat: '#e08a2c', hair: '#5a2f22', hat: 'straw' }, baths: { coat: '#58c8c0', hair: '#26303c', hat: null },
  heather: { coat: '#b45fc9', hair: '#f0c06a', hat: 'wool' }, shoal: { coat: '#2f7f98', hair: '#a06a3a', hat: 'wool' }, camp: { coat: '#8a5a34', hair: '#26303c', hat: null, beard: true },
};

export class NpcVillagers {
  constructor(ground) {
    this.ground = ground;
    this.group = new THREE.Group();
    this.keepers = PLACES.map((place) => {
      const person = buildPerson(LOOKS[place.id]), x = place.stop.x + 1.2, z = place.stop.z - 2.2;
      person.group.position.set(x, ground(x, z), z);
      this.group.add(person.group);
      return { id: place.id, person, yaw: Math.atan2(place.stop.x - x, place.stop.z - z) };
    });
    const random = makeRandom(77), coats = ['#2f7f98', '#ffb03a', '#8c4a6e', '#5aa650', '#e88fa0'];
    this.strollers = coats.map((coat, index) => {
      const person = buildPerson({ coat, hair: ['#26303c', '#c9622a', '#f0c06a', '#5a2f22', '#d9d9e2'][index], hat: [null, 'straw', 'wool'][index % 3] });
      this.group.add(person.group);
      return { person, x: -40, z: 341, radius: 8 + index * 2.6, phase: random() * 6, pace: (random() > 0.5 ? 1 : -1) * 1.7 };
    });
  }

  keeperOf(placeId) { return this.keepers.find((keeper) => keeper.id === placeId); }

  update(dt, time, visitor) {
    for (const keeper of this.keepers) {
      const { position } = keeper.person.group, away = Math.hypot(visitor.x - position.x, visitor.z - position.z);
      if (away > 130) continue;
      if (away < 30) keeper.yaw = turnToward(keeper.yaw, Math.atan2(visitor.x - position.x, visitor.z - position.z), 1 - Math.exp(-4 * dt));
      keeper.person.group.rotation.y = keeper.yaw;
      poseWalking(keeper.person, 0, 0, time + position.x);
      if (away < 22) poseWaving(keeper.person, time);
    }
    if (Math.hypot(visitor.x + 40, visitor.z - 341) > 150) return;
    for (const stroller of this.strollers) {
      stroller.phase += (stroller.pace / stroller.radius) * dt;
      const x = stroller.x + Math.cos(stroller.phase) * stroller.radius * 0.8, z = stroller.z + Math.sin(stroller.phase) * stroller.radius;
      stroller.person.group.position.set(x, this.ground(x, z), z);
      stroller.person.group.rotation.y = Math.atan2(-Math.sin(stroller.phase) * 0.8 * stroller.pace, Math.cos(stroller.phase) * stroller.pace);
      poseWalking(stroller.person, time * 5 + stroller.radius, 0.3, time);
    }
  }
}
