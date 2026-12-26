// The letter kite: a flying envelope Wren hangs from to glide between islands. Dive for speed, flare to float,
// and circle in an updraft to climb.
import * as THREE from '../vendor/three.module.min.js';
import { MeshKit } from './meshKit.js';
import { clamp, ease } from './noiseField.js';

const GLIDE = { cruise: 15, dive: 23, flare: 10, sink: 1.35, diveSink: 6, flareSink: 0.95, turn: 1.15, ceiling: 170 };

/** The sail's size, height above Wren's feet, and backward tilt. */
const SAIL = { wide: 5.6, tall: 3.3, height: 4.7, tilt: 0.4 };

function buildEnvelopeSail() {
  const kit = new MeshKit(), wide = SAIL.wide, tall = SAIL.tall;
  kit.box(wide, tall, 0.16, '#fffaf0', 0, 0, 0);
  // Air-mail stripes all the way round the edge.
  for (let stripe = 0; stripe < 14; stripe += 1) {
    const x = -wide / 2 + (stripe + 0.5) * (wide / 14), color = ['#f0482e', '#ffffff', '#2f7fb8'][stripe % 3];
    for (const y of [-tall / 2, tall / 2]) kit.box(wide / 14, 0.5, 0.24, color, x, y, 0);
  }
  for (let stripe = 0; stripe < 8; stripe += 1) for (const x of [-wide / 2, wide / 2]) kit.box(0.5, tall / 8, 0.24, ['#f0482e', '#ffffff', '#2f7fb8'][stripe % 3], x, -tall / 2 + (stripe + 0.5) * (tall / 8), 0);
  // The flap, sealed with a big red button of wax.
  for (const side of [-1, 1]) kit.box(2.95, 0.2, 0.3, '#d8b47a', side * 1.28, 0.7, -0.06, { rz: side * 0.5 });
  kit.tube(0.56, 0.56, 0.4, 12, '#f0482e', 0, 0.02, -0.12, { rx: Math.PI / 2 }).tube(0.32, 0.32, 0.46, 12, '#ff7a5c', 0, 0.02, -0.14, { rx: Math.PI / 2 });
  return kit.mesh();
}

function buildLines() {
  const points = [];
  for (const x of [-SAIL.wide / 2, SAIL.wide / 2]) for (const y of [-SAIL.tall / 2, SAIL.tall / 2]) points.push(x, SAIL.height + y * Math.cos(SAIL.tilt), y * Math.sin(SAIL.tilt) + 0.12, Math.sign(x) * 0.86, 2.5, 0.35);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  return new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: '#5a341c' }));
}

export class LetterKite {
  constructor(physics, updrafts) {
    this.physics = physics;
    this.updrafts = updrafts;
    this.mesh = new THREE.Group();
    this.sail = buildEnvelopeSail();
    this.sail.position.set(0, SAIL.height, 0);
    this.sail.rotation.x = SAIL.tilt;
    this.tails = [-1, 1].map((side) => this.buildTail(side));
    this.mesh.add(this.sail, buildLines(), ...this.tails.flat().filter((link) => link.isFirst).map((link) => link.pivot));
    this.position = this.mesh.position;
    this.mesh.visible = false;
    Object.assign(this, { yaw: 0, speed: 0, steer: 0, climb: 0, landed: false, inUpdraft: false });
  }

  buildTail(side) {
    const links = [];
    for (let index = 0; index < 6; index += 1) {
      const pivot = new THREE.Group();
      pivot.position.set(index ? 0 : side * (SAIL.wide / 2 - 0.2), index ? 0 : SAIL.height - 1.7, index ? -0.62 : -0.7);
      pivot.add(new MeshKit().box(0.36, 0.06, 0.64, index % 2 ? '#ffc531' : '#f0482e', 0, 0, -0.36).mesh());
      if (index) links[index - 1].pivot.add(pivot);
      links.push({ pivot, isFirst: index === 0 });
    }
    return links;
  }

  launch(position, yaw, speed) {
    this.position.copy(position);
    this.position.y += 1.6;
    Object.assign(this, { yaw, speed: Math.max(9, speed), steer: 0, climb: 5.5, landed: false });
    this.mesh.visible = true;
    this.syncMesh(0);
  }

  fold() { this.mesh.visible = false; this.speed = 0; }

  get height() { return this.position.y - Math.max(0, this.physics.landHeight(this.position.x, this.position.z)); }

  update(dt, controls, time) {
    const { forward, side } = controls.moveAxes();
    const wantSpeed = forward > 0 ? GLIDE.dive : forward < 0 ? GLIDE.flare : GLIDE.cruise, sink = forward > 0 ? GLIDE.diveSink : forward < 0 ? GLIDE.flareSink : GLIDE.sink;
    const lift = this.position.y < GLIDE.ceiling ? this.updrafts.liftAt(this.position.x, this.position.z) : 0;
    this.inUpdraft = lift > 1;
    this.speed = ease(this.speed, wantSpeed, 0.9, dt);
    this.climb = ease(this.climb, lift - sink, 1.7, dt);
    this.steer = ease(this.steer, side, 3.5, dt);
    this.yaw -= this.steer * GLIDE.turn * dt;
    this.position.x += Math.sin(this.yaw) * this.speed * dt;
    this.position.z += Math.cos(this.yaw) * this.speed * dt;
    this.position.y += this.climb * dt;
    if (this.height < 24) this.physics.pushOut(this.position, 1.5);
    const surface = this.physics.surfaceAt(this.position.x, this.position.z, this.position.y + 1);
    this.landed = this.position.y <= Math.max(-0.6, surface) + 0.15 && this.climb < 2;
    this.syncMesh(time);
  }

  syncMesh(time) {
    const dive = clamp((this.speed - GLIDE.cruise) / 10, -0.5, 1);
    this.mesh.rotation.set(dive * 0.3, this.yaw, this.steer * 0.42, 'YXZ');
    this.sail.position.y = SAIL.height + Math.sin(time * 2.6) * 0.07;
    this.tails.forEach((links, side) => links.forEach(({ pivot }, index) => pivot.rotation.set(Math.sin(time * 5 - index * 0.9 + side) * 0.2 - 0.05, Math.sin(time * 3.4 - index * 0.7 + side * 2) * 0.2, 0)));
  }
}
