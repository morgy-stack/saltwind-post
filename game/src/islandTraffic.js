// Life in motion: pony carts trotting the roads, a fishing fleet under sail, and striped balloons on the wind.
import * as THREE from '../vendor/three.module.min.js';
import { MeshKit } from './meshKit.js';
import { makeRandom } from './noiseField.js';
import { buildPerson, poseRiding } from './personModel.js';

const CART_ROADS = [['Coast Road', 0.25], ['Coast Road', 0.72], ['Ember Ring', 0.1], ['Ember Ring', 0.62], ['Hollow Causeway', 0.4], ['Gull Causeway', 0.55], ['Barley Causeway', 0.3]];
/** Centre and size of each boat's lap around open water. */
const SAIL_LAPS = [[-150, 170, 34], [120, 390, 60], [-60, 470, 70], [170, 60, 22], [-250, -190, 30], [120, -300, 70], [30, -440, 60], [450, 60, 60], [-440, 220, 60], [90, 175, 20], [-230, 330, 42], [240, 330, 50]];
const BALLOONS = [[-250, 105, -160, '#f0482e', '#fff6df'], [175, 92, 40, '#ffc531', '#13a89e'], [120, 135, -330, '#7a4fb0', '#ffd9ea'], [-120, 118, 160, '#2f7fb8', '#fff6df'], [400, 120, -20, '#ff7fa0', '#fff6df']];

function buildCart(color) {
  const cart = new THREE.Group(), kit = new MeshKit(), flat = { rz: Math.PI / 2 };
  kit.box(1.7, 0.7, 2.3, color, 0, 1.15, -1.1).box(1.9, 0.16, 2.5, '#fff6df', 0, 1.52, -1.1).box(1.5, 0.3, 0.5, '#8a5a34', 0, 1.6, -0.2);
  for (const side of [-1, 1]) kit.tube(0.75, 0.75, 0.16, 12, '#7a4422', side * 1, 0.75, -1.2, flat).tube(0.5, 0.5, 0.18, 12, '#ffc531', side * 1, 0.75, -1.2, flat).box(0.1, 0.1, 2.2, '#8a5a34', side * 0.6, 1.05, 1);
  for (const [x, z] of [[-0.4, -1.6], [0.4, -1.4], [0, -0.9]]) kit.ball(0.42, ['#ffb03a', '#d9a066', '#7ac74a'][Math.round(x * 2 + 1)] ?? '#ffb03a', x, 1.75, z);
  // The pony.
  kit.box(0.72, 0.8, 1.6, '#b98650', 0, 1.35, 1.9).box(0.4, 0.95, 0.45, '#b98650', 0, 1.95, 2.6, { rx: 0.5 }).box(0.4, 0.42, 0.8, '#c99a62', 0, 2.35, 3).box(0.16, 0.95, 0.5, '#5a341c', 0, 2.1, 2.35, { rx: 0.5 }).box(0.16, 0.8, 0.2, '#5a341c', 0, 1.3, 1.02);
  for (const [x, z] of [[-0.25, 1.3], [0.25, 1.3], [-0.25, 2.5], [0.25, 2.5]]) kit.box(0.2, 1, 0.22, '#8a5a34', x, 0.5, z);
  const driver = buildPerson({ coat: '#2f7f98', hair: '#5a2f22', hat: 'straw' });
  driver.group.position.set(0, 0.85, -0.3);
  poseRiding(driver, 0, 0, 0);
  cart.add(kit.mesh(), driver.group);
  return cart;
}

function buildFishingBoat(sailColor) {
  const sail = (points) => { const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3)); return geometry; };
  const kit = new MeshKit().box(2.6, 1.1, 5.4, '#fff6df', 0, 0.45, -0.4).box(2.8, 0.3, 5.6, '#2f6f9e', 0, 1.05, -0.4).tube(0.02, 1.84, 2.8, 4, '#fff6df', 0, 0.45, 3.5, { rx: Math.PI / 2, sz: 0.42 }).tube(0.12, 0.16, 9.4, 6, '#8a5a34', 0, 5.5, 0.8);
  kit.add(sail([0, 1.9, 0.6, 0, 9.8, 0.7, 0, 1.9, -4.4]), sailColor).add(sail([0, 2, 1, 0, 9.2, 0.9, 0, 1.6, 4.2]), '#fffaf0');
  const boat = kit.mesh({ material: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }) });
  boat.scale.setScalar(1.25);
  return boat;
}

function buildBalloon(first, second) {
  const kit = new MeshKit(), gores = 12;
  for (let gore = 0; gore < gores; gore += 1) {
    const from = (gore / gores) * Math.PI * 2;
    kit.add(new THREE.SphereGeometry(8, 2, 9, from, (Math.PI * 2) / gores, 0, 2.35), gore % 2 ? first : second, 0, 0, 0, { sy: 1.12 });
  }
  kit.tube(5.6, 2, 5, 12, first, 0, -8.6, 0).box(2.5, 1.9, 2.5, '#b98650', 0, -14.6, 0).box(2.8, 0.3, 2.8, '#7a4422', 0, -13.6, 0);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kit.box(0.09, 3.2, 0.09, '#5a341c', x * 1.4, -12.4, z * 1.4);
  return kit.mesh({ shadow: false });
}

export class IslandTraffic {
  constructor(roads) {
    this.group = new THREE.Group();
    const random = makeRandom(64), colors = ['#c9402c', '#13a89e', '#7a4fb0', '#e08a2c'];
    this.carts = CART_ROADS.map(([road, start], index) => this.keep({ mesh: buildCart(colors[index % 4]), line: roads.ways.find((way) => way.id === road), at: start, pace: 3.2 + random() }));
    this.boats = SAIL_LAPS.map(([x, z, reach], index) => this.keep({ mesh: buildFishingBoat(['#f0482e', '#ffc531', '#13a89e', '#ff8fa8'][index % 4]), x, z, reach, phase: random() * 6.28 }));
    this.balloons = BALLOONS.map(([x, y, z, first, second]) => this.keep({ mesh: buildBalloon(first, second), x, y, z, phase: random() * 6.28 }));
  }

  keep(traveller) { this.group.add(traveller.mesh); return traveller; }

  update(time) {
    for (const cart of this.carts) this.driveCart(cart, time);
    for (const boat of this.boats) {
      const angle = boat.phase + (time * 3.4) / boat.reach;
      boat.mesh.position.set(boat.x + Math.cos(angle) * boat.reach, Math.sin(time * 1.3 + boat.phase) * 0.14, boat.z + Math.sin(angle) * boat.reach * 0.6);
      boat.mesh.rotation.set(0, Math.atan2(-Math.sin(angle), Math.cos(angle) * 0.6), 0.1 + Math.sin(time * 1.1 + boat.phase) * 0.04);
    }
    for (const balloon of this.balloons) {
      balloon.mesh.position.set(balloon.x + Math.sin(time * 0.03 + balloon.phase) * 26, balloon.y + Math.sin(time * 0.25 + balloon.phase) * 4, balloon.z + Math.cos(time * 0.024 + balloon.phase) * 26);
      balloon.mesh.rotation.y = time * 0.05 + balloon.phase;
    }
  }

  /** Trot to the end of the road and back again, keeping to the right. */
  driveCart(cart, time) {
    const { samples, closed } = cart.line, last = samples.length - 1, length = last * 3;
    const trip = (cart.at * length + time * cart.pace) % (closed ? length : length * 2), isBack = trip > length, along = (isBack ? length * 2 - trip : trip) / 3;
    const index = Math.min(last - 1, Math.floor(along)), from = samples[index], to = samples[index + 1], part = along - index;
    const heading = Math.atan2(to.x - from.x, to.z - from.z) + (isBack ? Math.PI : 0);
    cart.mesh.position.set(from.x + (to.x - from.x) * part - Math.cos(heading) * 2.1, from.y + (to.y - from.y) * part + Math.abs(Math.sin(time * 9 + cart.at * 9)) * 0.05, from.z + (to.z - from.z) * part + Math.sin(heading) * 2.1);
    cart.mesh.rotation.y = heading;
  }
}
