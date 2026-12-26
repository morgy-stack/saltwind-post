// Chunky low-poly people with swinging limbs, shared by Wren Alder and every islander.
import * as THREE from '../vendor/three.module.min.js';
import { MeshKit } from './meshKit.js';

function limb(kit, x, y) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, 0);
  pivot.add(kit.mesh());
  return pivot;
}

export function buildPerson({ coat, trim = '#fff6df', trousers = '#274a6d', hair, hat = null, skin = '#f2b98c', satchel = false, beard = false, scarf = null }) {
  const group = new THREE.Group(), hips = new THREE.Group();
  hips.position.y = 0.86;
  group.add(hips);
  const torso = new MeshKit();
  torso.tube(0.42, 0.66, 1.0, 8, coat, 0, 0.46, 0).tube(0.67, 0.7, 0.13, 8, trim, 0, -0.02, 0).tube(0.3, 0.44, 0.16, 8, trim, 0, 0.98, 0);
  for (const y of [0.25, 0.5, 0.75]) torso.ball(0.05, '#ffc531', 0, y, 0.6 - y * 0.17, {}, 0);
  if (satchel) {
    torso.box(0.1, 1.24, 0.05, '#7a4422', 0.04, 0.45, -0.55, { rz: 0.72, rx: 0.12 }).box(0.1, 1.24, 0.05, '#7a4422', 0.04, 0.45, 0.55, { rz: 0.72, rx: -0.12 });
    torso.box(0.34, 0.6, 0.78, '#9b5a2c', -0.68, 0.0, -0.06).box(0.38, 0.32, 0.82, '#b87038', -0.69, 0.18, -0.06).box(0.06, 0.18, 0.18, '#ffc531', -0.9, 0.05, -0.06);
    torso.box(0.1, 0.32, 0.46, '#ffffff', -0.62, 0.42, -0.14, { rx: 0.15 }).box(0.1, 0.3, 0.4, '#ffe9b8', -0.7, 0.42, 0.06, { rx: -0.2 });
  }
  hips.add(torso.mesh());
  const head = new THREE.Group();
  head.position.y = 1.16;
  const face = new MeshKit();
  face.ball(0.45, skin, 0, 0.34, 0, { sy: 0.95 }, 2).ball(0.09, skin, 0, 0.29, 0.45, {}, 0);
  face.ball(0.49, hair, 0, 0.4, -0.1, { sy: 0.92 }).ball(0.2, hair, 0, 0.12, -0.42);
  for (const side of [-1, 1]) face.ball(0.065, '#17304f', side * 0.17, 0.37, 0.4, { sy: 1.4 }, 1).ball(0.08, '#f58e78', side * 0.27, 0.24, 0.35, { sy: 0.6 }, 0);
  if (beard) face.ball(0.3, hair, 0, 0.1, 0.27, { sy: 1.1 });
  if (hat === 'cap') face.tube(0.44, 0.52, 0.27, 9, coat, 0, 0.75, -0.04).tube(0.53, 0.53, 0.09, 9, '#17304f', 0, 0.62, -0.04).box(0.66, 0.07, 0.42, '#17304f', 0, 0.61, 0.5, { rx: 0.14 }).box(0.24, 0.17, 0.05, '#ffffff', 0, 0.77, 0.45);
  if (hat === 'straw') face.tube(0.85, 0.9, 0.07, 12, '#f3cf6a', 0, 0.63, 0).tube(0.36, 0.46, 0.34, 10, '#f3cf6a', 0, 0.8, 0).tube(0.47, 0.47, 0.1, 10, '#f0482e', 0, 0.7, 0);
  if (hat === 'wool') face.tube(0.24, 0.5, 0.42, 9, '#13a89e', 0, 0.78, 0).ball(0.15, '#ffffff', 0, 1.04, 0);
  head.add(face.mesh());
  hips.add(head);
  const armKit = () => new MeshKit().tube(0.16, 0.19, 0.74, 6, coat, 0, -0.34, 0).tube(0.2, 0.2, 0.11, 6, trim, 0, -0.68, 0).ball(0.16, skin, 0, -0.81, 0);
  const legKit = () => new MeshKit().tube(0.21, 0.19, 0.6, 6, trousers, 0, -0.28, 0).box(0.34, 0.27, 0.56, '#5a341c', 0, -0.72, 0.08);
  const arms = [limb(armKit(), -0.52, 0.84), limb(armKit(), 0.52, 0.84)], legs = [limb(legKit(), -0.25, 0), limb(legKit(), 0.25, 0)];
  hips.add(...arms, ...legs);
  const tails = scarf ? addScarf(hips, scarf) : [];
  return { group, hips, head, arms, legs, tails };
}

function addScarf(hips, color) {
  hips.add(new MeshKit().tube(0.4, 0.43, 0.22, 9, color, 0, 1.08, 0).mesh());
  const tails = [];
  let parent = hips;
  for (let link = 0; link < 4; link += 1) {
    const pivot = new THREE.Group();
    pivot.position.set(link ? 0 : 0.18, link ? 0 : 1.1, link ? -0.36 : -0.34);
    pivot.add(new MeshKit().box(0.27, 0.07, 0.38, link % 2 ? '#fff6df' : color, 0, 0, -0.19).mesh());
    parent.add(pivot);
    tails.push(pivot);
    parent = pivot;
  }
  return tails;
}

/** Walk cycle: stride is the phase in radians, vigour 0 (still) to 1 (sprinting). */
export function poseWalking(person, stride, vigour, time) {
  const swing = Math.sin(stride) * (0.25 + vigour * 0.85) * Math.min(1, vigour * 4);
  person.legs[0].rotation.x = swing;
  person.legs[1].rotation.x = -swing;
  person.arms[0].rotation.set(-swing * 0.9, 0, -0.16 - vigour * 0.1);
  person.arms[1].rotation.set(swing * 0.9, 0, 0.16 + vigour * 0.1);
  person.hips.position.y = 0.86 + Math.abs(Math.cos(stride)) * 0.13 * vigour + Math.sin(time * 2.2) * 0.012;
  person.hips.rotation.set(vigour * 0.2, Math.sin(stride) * 0.09 * vigour, 0);
  person.head.rotation.set(-vigour * 0.12, Math.sin(time * 0.6) * 0.14 * (1 - vigour), 0);
  flutterScarf(person, time, vigour);
}

export function poseRiding(person, time, speed, steer) {
  for (const leg of person.legs) leg.rotation.x = -1.25;
  person.arms[0].rotation.set(-1.15, 0, -0.12);
  person.arms[1].rotation.set(-1.15, 0, 0.12);
  person.hips.rotation.set(0.1 + speed * 0.12, 0, steer * 0.12);
  person.head.rotation.set(-0.1, steer * 0.35, 0);
  flutterScarf(person, time, 0.45 + speed);
}

/** Hanging from the kite's handles, legs trailing in the wind. */
export function poseGliding(person, time, steer) {
  person.arms[0].rotation.set(0, 0, -2.72);
  person.arms[1].rotation.set(0, 0, 2.72);
  person.legs.forEach((leg, side) => { leg.rotation.x = 0.62 + Math.sin(time * 2.6 + side * 2) * 0.16; });
  person.hips.rotation.set(0.42, 0, steer * 0.2);
  person.head.rotation.set(-0.3, -steer * 0.3, 0);
  flutterScarf(person, time, 1.1);
}

export function poseWaving(person, time) {
  person.arms[1].rotation.set(0, 0, 2.5 + Math.sin(time * 7) * 0.35);
}

function flutterScarf(person, time, gust) {
  person.tails.forEach((tail, index) => { tail.rotation.set(-0.7 + Math.min(1, gust) * 0.72 - (index ? 0.55 - gust * 0.5 : 0) + Math.sin(time * 9 - index) * 0.16 * gust, Math.sin(time * 6 - index * 0.9) * 0.22, 0); });
}
