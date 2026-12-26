// Harbour Town and the outlying cottages: houses, market stalls, the quay, lamps, fences and post boxes.
import * as THREE from '../vendor/three.module.min.js';
import { HAMLETS, LANDMARKS } from './islandLayout.js';
import { MeshKit, glowSprite } from './meshKit.js';
import { makeRandom } from './noiseField.js';

const WALLS = ['#ffe9c7', '#ffd0a6', '#bfe6dd', '#f9f4e6', '#f7b9a0', '#cfe0f4'];
const ROOFS = ['#d9472f', '#2f7f98', '#e08a2c', '#8c4a6e', '#3a9a7a'];
/** Walkable planks over the water: centre, half sizes and height. */
export const DOCKS = [{ x: -40, z: 412, halfWidth: 3.2, halfDepth: 32, y: 2.4 }, { x: -24, z: 430, halfWidth: 14, halfDepth: 2.6, y: 2.4 }];

const LAMPS = [[-47, 330], [-33, 330], [-46, 312], [-31, 300], [-47, 350], [-32, 346], [-45, 378], [-35, 378]];
const TOWN_HOUSES = [
  [-84, 340, 1.5], [-78, 362, 0.9], [-58, 372, 0.2], [-14, 372, -0.3], [4, 354, -1], [-24, 306, 2.9],
  [2, 306, 3.4], [-88, 304, 1.2], [18, 344, -1.6], [-66, 292, 2.8], [30, 316, 3.3], [-12, 288, 3.6],
];

function addHouse(kit, x, y, z, turn, random, size = 1) {
  const wide = (8 + random() * 3) * size, deep = 7 * size, tall = (5 + Math.floor(random() * 2) * 2.6) * size;
  const wall = WALLS[Math.floor(random() * WALLS.length)], roof = ROOFS[Math.floor(random() * ROOFS.length)];
  const cos = Math.cos(turn), sin = Math.sin(turn);
  const put = (method, sizes, color, lx, ly, lz) => kit[method](...sizes, color, x + lx * cos + lz * sin, y + ly, z - lx * sin + lz * cos, { ry: turn });
  put('box', [wide + 0.6, 1.6, deep + 0.6], '#9c8a78', 0, 0.2, 0);
  put('box', [wide, tall, deep], wall, 0, tall / 2 + 0.8, 0);
  put('gable', [wide + 1.4, 4 * size, deep + 1.8], roof, 0, tall + 0.7, 0);
  put('box', [1.2, 3.4, 1.2], '#9b5a45', wide * 0.28, tall + 3.6, -1);
  put('box', [1.7, 3, 0.3], roof, 0, 2.3, deep / 2 + 0.1);
  for (const side of [-1, 1]) {
    for (let floor = 0; floor < (tall > 6 ? 2 : 1); floor += 1) {
      kit.lights.box(1.5, 1.6, 0.3, '#ffdc7a', x + side * wide * 0.3 * cos + (deep / 2 + 0.1) * sin, y + 3 + floor * 2.8, z - side * wide * 0.3 * sin + (deep / 2 + 0.1) * cos, { ry: turn });
      put('box', [1.9, 0.4, 0.7], '#ff8fa8', side * wide * 0.3, 2 + floor * 2.8, deep / 2 + 0.3);
    }
  }
}

/** Strings of coloured lanterns criss-crossing the square from lamp to lamp. */
function hangLanterns(kit, lights, ground) {
  for (const [a, b] of [[0, 1], [2, 1], [0, 5], [4, 5], [4, 6], [6, 7], [5, 7]]) {
    const [ax, az] = LAMPS[a], [bx, bz] = LAMPS[b], ay = ground(ax, az) + 4.9, by = ground(bx, bz) + 4.9, count = Math.round(Math.hypot(bx - ax, bz - az) / 1.7);
    for (let bulb = 1; bulb < count; bulb += 1) {
      const t = bulb / count, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = ay + (by - ay) * t - Math.sin(t * Math.PI) * 1.1;
      lights.ball(0.24, ['#ffd23f', '#ff7a4c', '#7fe0d0', '#ffffff'][bulb % 4], x, y - 0.25, z);
      kit.box(0.05, 0.05, 1.75, '#4a3220', x, y + 0.1, z, { ry: Math.atan2(bx - ax, bz - az) });
    }
  }
}

function addStall(kit, x, y, z, turn, stripe) {
  const cos = Math.cos(turn), sin = Math.sin(turn);
  const at = (lx, lz) => [x + lx * cos + lz * sin, z - lx * sin + lz * cos];
  for (const [lx, lz] of [[-2, -1.2], [2, -1.2], [-2, 1.2], [2, 1.2]]) { const [px, pz] = at(lx, lz); kit.box(0.2, 3.2, 0.2, '#8a5a34', px, y + 1.6, pz); }
  kit.box(4.4, 1.1, 2, '#b98650', x, y + 0.7, z, { ry: turn });
  for (let band = 0; band < 5; band += 1) { const [px, pz] = at(-2 + band, 0); kit.box(1, 0.2, 3.4, band % 2 ? '#ffffff' : stripe, px, y + 3.3, pz, { ry: turn, rx: 0.16 }); }
  for (let fruit = 0; fruit < 8; fruit += 1) { const [px, pz] = at(-1.6 + fruit * 0.45, (fruit % 2) * 0.6 - 0.3); kit.ball(0.32, ['#ff5a3c', '#ffc531', '#7ac74a'][fruit % 3], px, y + 1.45, pz, {}, 0); }
}

function addLampPost(kit, x, y, z) {
  kit.lights.box(0.8, 1, 0.8, '#ffe27a', x, y + 5, z);
  kit.tube(0.14, 0.2, 4.6, 6, '#17304f', x, y + 2.3, z).tube(0.1, 0.8, 0.6, 4, '#17304f', x, y + 5.8, z, { ry: Math.PI / 4 });
}

export function buildPostBox(kit, x, y, z) {
  kit.tube(0.7, 0.75, 2.2, 10, '#f0482e', x, y + 1.1, z).ball(0.74, '#ff6a4c', x, y + 2.2, z, { sy: 0.6 }).box(0.8, 0.16, 1.5, '#17304f', x, y + 1.75, z).box(1.7, 0.3, 1.7, '#17304f', x, y + 0.15, z);
}

export function buildSettlements(ground) {
  const kit = new MeshKit(), lights = kit.lights = new MeshKit(), random = makeRandom(1234), obstacles = [];
  for (const [x, z, turn] of TOWN_HOUSES) { addHouse(kit, x, ground(x, z), z, turn, random); obstacles.push({ x, z, radius: 5.4 }); }
  for (const hamlet of HAMLETS) {
    const turn = Math.atan2(hamlet.stop.x - hamlet.x, hamlet.stop.z - hamlet.z);
    addHouse(kit, hamlet.x, ground(hamlet.x, hamlet.z), hamlet.z, turn, random, 1.15);
    obstacles.push({ x: hamlet.x, z: hamlet.z, radius: 6 });
  }
  addFarmyard(kit, ground, obstacles);
  addHotSprings(kit, ground);
  for (const [x, z, turn, stripe] of [[-30, 352, 0.3, '#f0482e'], [-50, 354, -0.2, '#13a89e'], [-22, 340, -1.2, '#ffc531']]) {
    addStall(kit, x, ground(x, z), z, turn, stripe);
    obstacles.push({ x, z, radius: 2.6 });
  }
  for (const [x, z] of LAMPS) addLampPost(kit, x, ground(x, z), z);
  addQuay(kit);
  for (const place of [...LANDMARKS, ...HAMLETS]) buildPostBox(kit, place.stop.x + 2.4, ground(place.stop.x + 2.4, place.stop.z + 1), place.stop.z + 1);
  hangLanterns(kit, lights, ground);
  const group = new THREE.Group(), shine = new THREE.MeshBasicMaterial({ vertexColors: true }), glows = LAMPS.map(([x, z]) => { const glow = glowSprite('#ffb04a', 7, 0); glow.position.set(x, ground(x, z) + 5, z); return glow; });
  group.add(kit.mesh(), lights.mesh({ shadow: false, material: shine }), ...glows);
  /** Windows, lamps and lantern strings brighten as the sun goes down. */
  const lightLamps = (dusk) => { shine.color.setScalar(0.82 + dusk * 0.5); for (const glow of glows) glow.material.opacity = dusk * 0.42; };
  return { group, obstacles, lightLamps };
}

function addFarmyard(kit, ground, obstacles) {
  const y = ground(394, -112);
  kit.box(13, 8, 9, '#c9402c', 396, y + 4, -110, { ry: 0.3 }).gable(14.5, 5, 10.5, '#fff2d2', 396, y + 8, -110, { ry: 0.3 }).tube(2.8, 2.8, 13, 10, '#e9dcc0', 406, y + 6, -118).ball(2.9, '#c9402c', 406, y + 12.6, -118);
  obstacles.push({ x: 396, z: -110, radius: 7 }, { x: 406, z: -118, radius: 3.2 });
  for (let bale = 0; bale < 7; bale += 1) kit.tube(1.6, 1.6, 2.2, 10, '#f3c74a', 350 + bale * 6, ground(350 + bale * 6, -140 - (bale % 3) * 6) + 1.4, -140 - (bale % 3) * 6, { rz: Math.PI / 2, ry: bale });
}

function addHotSprings(kit, ground) {
  for (const [x, z, size] of [[-70, 62, 5], [-62, 54, 3.6], [-74, 72, 3]]) {
    const y = ground(x, z);
    kit.tube(size + 0.8, size + 1.2, 1, 10, '#b98a78', x, y + 0.2, z).tube(size, size, 0.4, 10, '#58e0d2', x, y + 0.65, z);
  }
}

function addQuay(kit) {
  for (const dock of DOCKS) {
    const alongZ = dock.halfDepth > dock.halfWidth, length = Math.max(dock.halfDepth, dock.halfWidth) * 2;
    for (let plank = 0; plank < length / 1.3; plank += 1) {
      const offset = -length / 2 + plank * 1.3 + 0.6, color = ['#c99a62', '#b98650', '#d6aa72'][plank % 3];
      kit.box(alongZ ? dock.halfWidth * 2 : 1.15, 0.35, alongZ ? 1.15 : dock.halfDepth * 2, color, dock.x + (alongZ ? 0 : offset), dock.y - 0.18, dock.z + (alongZ ? offset : 0));
      if (plank % 7 === 0) for (const side of [-1, 1]) kit.tube(0.35, 0.35, 7, 6, '#7a4d2b', dock.x + (alongZ ? side * dock.halfWidth : offset), 0.2, dock.z + (alongZ ? offset : side * dock.halfDepth));
    }
  }
  for (const [x, z] of [[-42, 420], [-41.5, 398], [-14, 431]]) kit.box(1.5, 1.4, 1.5, '#d6aa72', x, 3.1, z, { ry: x }).box(1.6, 0.25, 1.6, '#8a5a34', x, 3.1, z, { ry: x });
}
