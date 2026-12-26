// The camera: orbits behind Wren, drifts back when riding, widens with speed and never dips underground.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, ease, turnToward } from './noiseField.js';

const FRAMING = { foot: { distance: 8.6, height: 2.5, fov: 56 }, scooter: { distance: 10.4, height: 3, fov: 58 }, boat: { distance: 16, height: 4.6, fov: 58 }, kite: { distance: 15, height: 3.4, fov: 64 } };

export class CameraRig {
  constructor(physics) {
    this.physics = physics;
    this.camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.3, 6000);
    this.yaw = 0;
    this.pitch = 0.16;
    this.zoom = 1;
    this.distance = 9;
    this.idle = 0;
    this.focus = new THREE.Vector3();
  }

  snapTo(target, yaw) {
    this.yaw = yaw;
    this.pitch = 0.16;
    this.focus.copy(target);
  }

  update(dt, controls, { position, yaw, speed, travel }) {
    const look = controls.takeLook();
    this.zoom = clamp(this.zoom * (1 + look.zoom * 0.0012), 0.55, 2.1);
    this.yaw -= look.x * 0.0046;
    this.pitch = clamp(this.pitch + look.y * 0.0036, -0.22, 1.15);
    this.idle = look.x || look.y ? 0 : this.idle + dt;
    // On wheels or under sail the camera swings back behind you once you stop steering it.
    if (travel !== 'foot' && this.idle > 0.9 && Math.abs(speed) > 2) this.yaw = turnToward(this.yaw, yaw, 1 - Math.exp(-2.3 * dt));
    const frame = FRAMING[travel];
    this.distance = ease(this.distance, frame.distance * this.zoom * (1 + Math.abs(speed) * 0.007), 4, dt);
    this.focus.x = ease(this.focus.x, position.x, 16, dt);
    this.focus.z = ease(this.focus.z, position.z, 16, dt);
    this.focus.y = ease(this.focus.y, position.y, 9, dt);
    this.camera.fov = ease(this.camera.fov, frame.fov + clamp(Math.abs(speed) - 6, 0, 24) * 0.62, 3, dt);
    this.place(frame.height);
  }

  place(height) {
    const flat = Math.cos(this.pitch) * this.distance;
    const x = this.focus.x - Math.sin(this.yaw) * flat, z = this.focus.z - Math.cos(this.yaw) * flat;
    const y = this.focus.y + height + Math.sin(this.pitch) * this.distance;
    this.camera.position.set(x, Math.max(y, this.physics.landHeight(x, z) + 1.1, 0.9), z);
    this.camera.lookAt(this.focus.x, this.focus.y + height, this.focus.z);
    this.camera.updateProjectionMatrix();
  }

  resize(width, height) {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }
}
