// The Pintail, a little mail boat: slow to start, quick with the wind behind her, and useless on dry land.
import * as THREE from '../vendor/three.module.min.js';
import { BOAT } from './gameSettings.js';
import { MeshKit } from './meshKit.js';
import { clamp, ease } from './noiseField.js';

export const WIND = { x: 0.8, z: -0.6 };

function buildHull() {
  const kit = new MeshKit();
  kit.box(2.3, 0.9, 4.2, '#f0482e', 0, 0.35, -0.3).tube(0.02, 1.63, 2.4, 4, '#f0482e', 0, 0.35, 2.95, { rx: Math.PI / 2, ry: 0, rz: 0, sz: 0.4 }).box(2.55, 0.2, 4.4, '#fff6df', 0, 0.85, -0.3).box(1.8, 0.1, 3.8, '#b98650', 0, 0.97, -0.3);
  kit.box(1.8, 0.3, 0.6, '#8a5a34', 0, 1.15, -1.4).tube(0.1, 0.14, 7.4, 6, '#8a5a34', 0, 4.4, 0.7).box(0.12, 0.12, 3.6, '#8a5a34', 0, 1.9, -1).box(0.7, 0.5, 0.7, '#d9a066', 0.5, 1.25, 1.2).box(0.12, 1.2, 0.5, '#8a5a34', 0, 0.4, -2.6);
  return kit.mesh();
}

function buildSail() {
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 5.8, 0, 0, 0, -3.5, 0, 0.2, 0.3, 0, 5.4, 0.2, 0, 0.1, 2.5], 3));
  const kit = new MeshKit().add(shape, '#fffaf0').box(0.08, 0.9, 1.5, '#f0482e', 0, 1.6, -1.05).box(0.1, 0.62, 1.2, '#ffffff', 0, 1.6, -1.05);
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true });
  return kit.mesh({ material });
}

export class SailBoat {
  constructor(physics) {
    this.physics = physics;
    this.mesh = new THREE.Group();
    this.sail = buildSail();
    this.sail.position.set(0, 2.1, 0.7);
    this.mesh.add(buildHull(), this.sail);
    this.position = this.mesh.position;
    Object.assign(this, { yaw: 0, speed: 0, steer: 0 });
  }

  placeAt(x, z, yaw) { this.position.set(x, 0, z); this.yaw = yaw; this.speed = 0; this.syncMesh(0); }

  /** How well the wind serves this heading: 0.65 beating into it to 1.25 running with it. */
  windHelp() { return 0.95 + 0.3 * (Math.sin(this.yaw) * WIND.x + Math.cos(this.yaw) * WIND.z); }

  update(dt, controls, time) {
    const { forward, side } = controls.moveAxes();
    const want = forward > 0 ? BOAT.topSpeed * this.windHelp() : forward < 0 ? -2.5 : 0;
    this.speed = ease(this.speed, want, forward ? 0.55 : 0.35, dt);
    this.steer = ease(this.steer, side, 3, dt);
    this.yaw -= this.steer * BOAT.turn * clamp(Math.abs(this.speed) / 5 + 0.15, 0, 1) * dt;
    const x = this.position.x + Math.sin(this.yaw) * this.speed * dt, z = this.position.z + Math.cos(this.yaw) * this.speed * dt;
    if (this.physics.landHeight(x, z) > -0.35) this.speed *= -0.25;
    else { this.position.x = x; this.position.z = z; this.physics.pushOut(this.position, 1.6); }
    this.syncMesh(time);
  }

  syncMesh(time) {
    this.position.y = Math.sin(time * 1.4) * 0.12 - 0.1;
    this.mesh.rotation.set(Math.sin(time * 1.1) * 0.03 - this.speed * 0.006, this.yaw, Math.sin(time * 1.7) * 0.04 + this.steer * 0.12, 'YXZ');
    this.sail.rotation.y = 0.45 + Math.sin(time * 2.4) * 0.05;
  }
}
