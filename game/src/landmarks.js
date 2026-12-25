// The six great landmarks, each a silhouette you can name from across the water.
// Every builder returns { group, obstacles, animate? }.
import * as THREE from '../vendor/three.module.min.js';
import { VOLCANO, findPlace } from './islandLayout.js';
import { MeshKit, glowSprite } from './meshKit.js';
import { makeRandom } from './noiseField.js';
import { ribbon } from './roadNetwork.js';

function placeAt(place, y) {
  const group = new THREE.Group();
  group.position.set(place.x, y, place.z);
  group.rotation.y = place.facing ?? 0;
  return group;
}

export function buildPostOffice(ground) {
  const place = findPlace('post'), group = placeAt(place, ground(place.x, place.z));
  const kit = new MeshKit();
  kit.box(17, 1, 12, '#a08a76', 0, 0.3, 0).box(16, 8, 11, '#fff0cf', 0, 4.6, 0).gable(18, 5.5, 13, '#e4492f', 0, 8.5, 0);
  kit.box(6, 17, 6, '#fff0cf', -6.5, 8.5, 2.6).box(6.8, 0.8, 6.8, '#c23a24', -6.5, 17, 2.6).tube(0.1, 4.9, 7, 4, '#e4492f', -6.5, 20.8, 2.6, { ry: Math.PI / 4 });
  kit.tube(1.9, 1.9, 0.3, 16, '#ffffff', -6.5, 13.6, 5.7, { rx: Math.PI / 2 }).box(0.25, 1.4, 0.2, '#17304f', -6.5, 14.1, 5.95).box(1, 0.25, 0.2, '#17304f', -6, 13.6, 5.95);
  kit.box(2.6, 4, 0.4, '#17627a', 1.4, 2.8, 5.6);
  for (const x of [-2, 5]) kit.box(2.2, 2.2, 0.4, '#7fd4ea', x, 4, 5.6).box(2.7, 0.35, 0.8, '#ffffff', x, 2.7, 5.8);
  for (const x of [0, 3.4, 6.4]) kit.box(1.7, 1.9, 0.4, '#7fd4ea', x, 7, 5.6);
  // The great envelope over the door.
  kit.box(6.4, 3.8, 0.5, '#ffffff', 2.6, 11, 5.9).box(4, 0.35, 0.6, '#e4492f', 1.2, 11.6, 6, { rz: -0.62 }).box(4, 0.35, 0.6, '#e4492f', 4, 11.6, 6, { rz: 0.62 });
  for (let stripe = 0; stripe < 8; stripe += 1) kit.box(1.4, 0.2, 2.8, stripe % 2 ? '#ffffff' : '#e4492f', -2.1 + stripe * 1.4, 5.6, 6.7, { rx: 0.35 });
  kit.tube(0.75, 0.75, 2.4, 10, '#e4492f', 9.8, 1.6, 7).ball(0.78, '#ff6a4c', 9.8, 2.8, 7);
  group.add(kit.mesh());
  return { group, obstacles: [{ x: place.x, z: place.z, radius: 9 }] };
}

export function buildLighthouse(ground) {
  const place = findPlace('lighthouse'), group = placeAt(place, ground(place.x, place.z));
  const kit = new MeshKit(), bands = 7, tall = 56;
  kit.tube(12, 13, 2.4, 14, '#cfc3ad', 0, 0.8, 0);
  for (let band = 0; band < bands; band += 1) {
    const low = 8.6 - band * 0.56;
    kit.tube(low - 0.56, low, tall / bands, 14, band % 2 ? '#fffaf0' : '#e8322c', 0, 2 + (band + 0.5) * (tall / bands), 0);
  }
  kit.tube(6.8, 5.4, 1.6, 14, '#17304f', 0, tall + 2.6, 0).tube(3.5, 3.5, 6.4, 10, '#ffe27a', 0, tall + 6.4, 0);
  for (let post = 0; post < 8; post += 1) {
    const angle = (post / 8) * Math.PI * 2;
    kit.box(0.4, 6.6, 0.4, '#17304f', Math.cos(angle) * 3.7, tall + 6.4, Math.sin(angle) * 3.7).box(0.3, 2, 0.3, '#ffffff', Math.cos(angle) * 6.4, tall + 4.2, Math.sin(angle) * 6.4);
  }
  kit.ring(6.4, 0.18, '#ffffff', 0, tall + 5.1, 0, { rx: Math.PI / 2 }).tube(0.4, 5, 4.4, 14, '#e8322c', 0, tall + 11.6, 0).ball(0.9, '#ffc531', 0, tall + 14.2, 0);
  kit.box(2.6, 4.2, 1.2, '#17627a', 0, 4, 8.4);
  for (const y of [18, 32, 45]) kit.box(1.5, 2.4, 1, '#7fd4ea', 0, y, 8.1 - y * 0.062);
  kit.box(10, 5, 7, '#fffaf0', 15, 2.3, 3).gable(11.5, 4, 8.6, '#2f6f9e', 15, 4.8, 3).box(1.8, 3, 0.3, '#e8322c', 14, 1.6, 6.6);
  group.add(kit.mesh());
  const lamp = new THREE.Group();
  lamp.position.y = tall + 6.4;
  const beam = new THREE.MeshBasicMaterial({ color: '#fff0a8', transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  for (const side of [-1, 1]) {
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 17, 170, 14, 1, true), beam);
    cone.rotation.z = side * Math.PI / 2;
    cone.position.x = side * 86;
    lamp.add(cone);
  }
  const glow = glowSprite('#ffe9a0', 30, 0.75);
  glow.position.y = tall + 6.4;
  group.add(lamp, glow);
  group.scale.setScalar(1.3);
  return {
    group, obstacles: [{ x: place.x, z: place.z, radius: 13 }, { x: place.x + 19, z: place.z + 4, radius: 7.5 }],
    animate(time, dusk) { lamp.rotation.y = time * 0.5; beam.opacity = dusk * 0.24; glow.material.opacity = 0.25 + dusk * 0.7; },
  };
}

export function buildWindmill(ground) {
  const place = findPlace('windmill'), group = placeAt(place, ground(place.x, place.z));
  const kit = new MeshKit();
  kit.tube(12, 12.6, 3, 8, '#b08a5e', 0, 1, 0).tube(5.6, 9, 32, 8, '#fff2d2', 0, 18, 0);
  for (const y of [8, 19, 30]) kit.tube(8.9 - y * 0.1, 9.1 - y * 0.1, 0.9, 8, '#d08b1f', 0, y, 0);
  kit.ball(6.9, '#f0a92a', 0, 34.5, 0, { sy: 0.85 }).tube(0.2, 0.7, 5, 6, '#b46f12', 0, 42, 0).tube(1.1, 1.1, 6, 8, '#b46f12', 0, 34, 7, { rx: Math.PI / 2 });
  kit.box(3.4, 5.4, 1.8, '#8a4b24', 0, 5, 8.5).box(4.2, 0.5, 2.2, '#d08b1f', 0, 7.8, 8.6);
  for (const y of [14, 24]) kit.box(1.9, 2.6, 0.9, '#5fb9cf', 0, y, 8.9 - y * 0.1);
  for (const x of [-9, -12.5, 11]) kit.ball(1.9, '#d9b45c', x, 1.6, 10, { sy: 0.9 });
  group.add(kit.mesh());
  const sails = new MeshKit();
  sails.tube(1.7, 1.7, 1.4, 10, '#b46f12', 0, 0, 0.2, { rx: Math.PI / 2 });
  for (let arm = 0; arm < 4; arm += 1) {
    const turn = (arm / 4) * Math.PI * 2, along = (r, side = 0) => [Math.sin(turn) * r + Math.cos(turn) * side, Math.cos(turn) * r - Math.sin(turn) * side];
    const spar = along(13), cloth = along(15.5, 2.5);
    sails.box(0.8, 26, 0.6, '#8a4b24', spar[0], spar[1], 0, { rz: -turn }).box(5, 19, 0.25, arm % 2 ? '#fff8e6' : '#ff8a3c', cloth[0], cloth[1], 0.1, { rz: -turn });
    for (let slat = 0; slat < 5; slat += 1) {
      const at = along(7.5 + slat * 4, 2.6);
      sails.box(5.6, 0.45, 0.5, '#8a4b24', at[0], at[1], 0.2, { rz: -turn });
    }
  }
  const wheel = sails.mesh();
  wheel.position.set(0, 34, 10.4);
  group.add(wheel);
  group.scale.setScalar(1.2);
  return { group, obstacles: [{ x: place.x, z: place.z, radius: 15 }], animate(time) { wheel.rotation.z = -time * 0.55 - 0.4; } };
}

export function buildKilnArch(ground) {
  const place = findPlace('arch'), group = placeAt(place, ground(place.x, place.z) - 1);
  const acrossRoad = -1.086, random = makeRandom(41), kit = new MeshKit();
  group.rotation.y = acrossRoad;
  const stones = 19, shades = ['#d4683c', '#c25a34', '#e07d4a', '#b9502f'];
  for (let stone = 0; stone < stones; stone += 1) {
    const angle = (stone / (stones - 1)) * Math.PI;
    const thick = 7.4 + random() * 1.8;
    kit.box(thick, 6.6, 10 + random() * 2, shades[stone % 4], Math.cos(angle) * 17, 1 + Math.sin(angle) * 31, 0, { rz: angle, ry: (random() - 0.5) * 0.12 });
  }
  for (const side of [-1, 1]) kit.box(11, 9, 14, '#a9482b', side * 17.5, 1.5, 0).box(8.5, 1.4, 12.4, '#f3b36a', side * 17, 8, 0);
  // Three old kiln chimneys on the crown, and moss where the rain settles.
  for (const [x, tall] of [[-6, 10], [0, 14], [6, 8.5]]) kit.tube(1.6, 2.5, tall, 8, '#8f3d28', x, 34 + tall / 2, 0).tube(2.2, 2, 1.4, 8, '#ffb45e', x, 34 + tall, 0);
  for (let patch = 0; patch < 9; patch += 1) kit.ball(1.6 + random() * 1.4, '#6fae3f', -12 + patch * 3, 34.6 - Math.abs(patch - 4) * 1.7, (random() - 0.5) * 6, { sy: 0.4 });
  for (let flag = -4; flag <= 4; flag += 1) kit.box(1.4, 2, 0.15, ['#ffc531', '#13a89e', '#fff6df'][(flag + 6) % 3], flag * 2.6, 20.5 + flag * flag * 0.18, 5.6);
  group.add(kit.mesh());
  const across = (offset) => ({ x: place.x + Math.cos(acrossRoad) * offset, z: place.z - Math.sin(acrossRoad) * offset, radius: 6.2 });
  return { group, obstacles: [across(17), across(-17)] };
}

export function buildHollowOak(ground) {
  const place = findPlace('oak'), group = placeAt(place, ground(place.x, place.z));
  const random = makeRandom(7), kit = new MeshKit();
  kit.tube(5.4, 8.4, 26, 9, '#8a5a34', 0, 12, 0);
  for (let root = 0; root < 9; root += 1) {
    const angle = (root / 9) * Math.PI * 2 + 0.2;
    kit.tube(0.5, 2.6, 13, 5, '#7a4d2b', Math.cos(angle) * 9, 1.6, Math.sin(angle) * 9, { ry: -angle, rz: 1.12 });
  }
  for (let branch = 0; branch < 7; branch += 1) {
    const angle = (branch / 7) * Math.PI * 2;
    kit.tube(1, 2.4, 20, 6, '#8a5a34', Math.cos(angle) * 8, 27, Math.sin(angle) * 8, { ry: -angle, rz: -0.95 });
  }
  const greens = ['#4fae3e', '#3b9440', '#78c747', '#2f8040'];
  for (let clump = 0; clump < 17; clump += 1) {
    const angle = clump * 2.4, reach = clump < 10 ? 18 : clump < 15 ? 10 : 2;
    kit.ball(8.6 + random() * 3.4, greens[clump % 4], Math.cos(angle) * reach, 32 + (clump < 10 ? random() * 5 : clump < 15 ? 9 : 15), Math.sin(angle) * reach, { ry: angle, sy: 0.78 });
  }
  // The hollow itself: a lit doorway big enough to walk up to, facing the path.
  const doorAngle = 1.2, dx = Math.sin(doorAngle), dz = Math.cos(doorAngle);
  kit.tube(3.4, 3.4, 0.8, 12, '#5a341c', dx * 7.6, 5.4, dz * 7.6, { ry: doorAngle, rx: Math.PI / 2 - 0.12, sz: 1.6 });
  kit.tube(2.6, 2.6, 0.9, 12, '#ffcf5a', dx * 7.8, 5.2, dz * 7.8, { ry: doorAngle, rx: Math.PI / 2 - 0.12, sz: 1.6 });
  kit.box(9, 0.6, 7, '#b98650', 8, 17, 6).box(5, 4, 4, '#e8c58a', 8.5, 19, 6).gable(6.6, 3, 5.6, '#e4492f', 8.5, 21, 6);
  const colors = ['#ffd23f', '#ff7a4c', '#ffffff'];
  for (let lantern = 0; lantern < 14; lantern += 1) {
    const angle = lantern * 1.9, reach = 10 + (lantern % 4) * 3, drop = 3 + random() * 5;
    kit.box(0.12, drop, 0.12, '#4a3220', Math.cos(angle) * reach, 27 - drop / 2, Math.sin(angle) * reach).ball(0.85, colors[lantern % 3], Math.cos(angle) * reach, 27 - drop, Math.sin(angle) * reach);
  }
  group.add(kit.mesh());
  const glow = glowSprite('#ffc04d', 15, 0.7);
  glow.position.set(dx * 9.6, 5.2, dz * 9.6);
  group.add(glow);
  return { group, obstacles: [{ x: place.x, z: place.z, radius: 9 }], animate(time) { glow.material.opacity = 0.6 + Math.sin(time * 2) * 0.08; } };
}

export function buildEmberPeak(ground) {
  const group = new THREE.Group(), random = makeRandom(99);
  // Rivers of cooling lava, laid over the cone.
  for (const heading of [1.25, 1.95, 2.75, 4.1, 5.6]) {
    const rill = [];
    for (let away = 15; away < 58 + random() * 20; away += 2.5) {
      const angle = heading + Math.sin(away * 0.11 + heading) * 0.13;
      const x = VOLCANO.x + Math.cos(angle) * away, z = VOLCANO.z + Math.sin(angle) * away;
      rill.push(new THREE.Vector3(x, ground(x, z), z));
    }
    const strip = ribbon(rill, [[-1.9, -0.8, '#ff5a1f'], [-0.8, 0.8, '#ffc93a'], [0.8, 1.9, '#ff5a1f']], (x, z) => ground(x, z) + 0.5);
    strip.material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    group.add(strip);
  }
  const hut = new MeshKit(), hx = 52, hz = -14, hy = ground(hx, hz);
  hut.tube(4, 4.6, 7, 8, '#fff0cf', hx, hy + 2, hz).ball(4.1, '#13a89e', hx, hy + 5.6, hz, { sy: 0.9 }).tube(0.6, 0.9, 7, 6, '#ffc531', hx + 2.6, hy + 9, hz + 1.4, { rz: -0.8 });
  group.add(hut.mesh());
  const puffs = [], cloud = new THREE.MeshLambertMaterial({ color: '#fff1ea', flatShading: true, transparent: true, opacity: 0.9 });
  const rim = ground(VOLCANO.x, VOLCANO.z);
  for (let index = 0; index < 12; index += 1) {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), cloud);
    puffs.push(puff);
    group.add(puff);
  }
  const glow = glowSprite('#ff7a2a', 60, 0.6);
  glow.position.set(VOLCANO.x, rim + 12, VOLCANO.z);
  group.add(glow);
  return {
    group, obstacles: [{ x: hx, z: hz, radius: 4.8 }],
    animate(time) {
      puffs.forEach((puff, index) => {
        const life = (time * 0.035 + index / puffs.length) % 1;
        puff.position.set(VOLCANO.x + life * life * 62 + Math.sin(index * 5) * 3, rim + 14 + life * 74, VOLCANO.z - life * 18 + Math.cos(index * 3) * 3);
        puff.scale.setScalar((4 + life * 15) * Math.min(1, (1 - life) * 3));
        puff.rotation.set(index, time * 0.1 + index, 0);
      });
    },
  };
}

export function buildAllLandmarks(ground) {
  return [buildPostOffice, buildLighthouse, buildWindmill, buildKilnArch, buildHollowOak, buildEmberPeak].map((build) => build(ground));
}
