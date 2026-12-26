// The post scooter: a three-wheeled delivery trike with momentum, lean, dust and a parcel box up front.
import * as THREE from '../vendor/three.module.min.js';
import { SCOOTER } from './gameSettings.js';
import { MeshKit } from './meshKit.js';
import { clamp, ease } from './noiseField.js';

function buildWheel(radius, width) {
  const kit = new MeshKit(), flat = { rz: Math.PI / 2 };
  kit.tube(radius, radius, width, 14, '#26303c', 0, 0, 0, flat).tube(radius * 0.62, radius * 0.62, width + 0.05, 10, '#ffc531', 0, 0, 0, flat).tube(radius * 0.22, radius * 0.22, width + 0.12, 8, '#fff6df', 0, 0, 0, flat);
  return kit.mesh();
}

function buildBody() {
  const mint = '#19b5a5', deep = '#0d8d86', cream = '#fff6df', brass = '#ffc531', kit = new MeshKit();
  kit.box(0.8, 0.22, 2.1, deep, 0, 0.62, -0.3).box(0.74, 0.62, 1.05, mint, 0, 0.98, -0.95).ball(0.62, mint, 0, 0.86, -1.32, { sy: 0.85, sx: 0.72 }).box(0.62, 0.2, 1.05, '#7a4422', 0, 1.36, -0.82);
  kit.box(0.3, 0.2, 0.1, '#ff3b30', 0, 1.0, -1.93).box(0.52, 0.3, 0.06, cream, 0, 0.7, -1.92).box(0.4, 0.06, 0.08, '#17304f', 0, 0.7, -1.94);
  // Cargo box between the two front wheels, with the envelope badge on each side.
  kit.box(1.62, 0.95, 1.3, mint, 0, 1.12, 1.15).box(1.74, 0.14, 1.42, cream, 0, 1.6, 1.15).box(1.74, 0.14, 1.42, deep, 0, 0.68, 1.15);
  for (const side of [-1, 1]) kit.box(0.06, 0.52, 0.86, '#ffffff', side * 0.83, 1.14, 1.15).box(0.08, 0.07, 0.54, '#f0482e', side * 0.85, 1.24, 0.94, { rx: 0.55 }).box(0.08, 0.07, 0.54, '#f0482e', side * 0.85, 1.24, 1.36, { rx: -0.55 });
  kit.box(0.6, 0.44, 0.06, '#ffffff', 0, 1.2, 1.82).ball(0.2, '#fff3b0', -0.58, 1.12, 1.82).ball(0.2, '#fff3b0', 0.58, 1.12, 1.82);
  kit.box(0.16, 1.1, 0.16, deep, 0, 1.25, 0.32, { rx: -0.25 }).box(1.36, 0.1, 0.1, brass, 0, 1.86, 0.24).box(0.28, 0.13, 0.15, '#26303c', -0.7, 1.86, 0.2).box(0.28, 0.13, 0.15, '#26303c', 0.7, 1.86, 0.2);
  kit.tube(0.035, 0.045, 1.7, 5, brass, -0.74, 2.4, 1.7);
  return kit.mesh();
}

export class ScooterVehicle {
  constructor(physics) {
    this.physics = physics;
    this.mesh = new THREE.Group();
    this.body = new THREE.Group();
    this.body.add(buildBody());
    this.wheels = [[-1.02, 0.52, 1.15, 0.52], [1.02, 0.52, 1.15, 0.52], [0, 0.5, -1.2, 0.5]].map(([x, y, z, radius]) => {
      const wheel = buildWheel(radius, 0.26);
      wheel.position.set(x, y, z);
      this.body.add(wheel);
      return wheel;
    });
    this.flag = new MeshKit().box(0.05, 0.42, 0.75, '#f0482e', 0, 0, -0.38).box(0.07, 0.14, 0.75, '#fff6df', 0, 0, -0.38).mesh();
    this.flag.position.set(-0.74, 3.0, 1.7);
    this.parcels = new THREE.Group();
    this.body.add(this.flag, this.parcels);
    this.mesh.add(this.body);
    this.position = this.mesh.position;
    Object.assign(this, { yaw: 0, speed: 0, steer: 0, fall: 0, lean: 0, pitch: 0, boost: 1, onRoad: true, bump: 0 });
    this.showParcels(2);
  }

  placeAt(x, z, yaw) {
    this.position.set(x, this.physics.landHeight(x, z), z);
    this.yaw = yaw;
    this.speed = 0;
    this.syncMesh(0, 0);
  }

  /** Stack this many parcels in the box, so you can see your round. */
  showParcels(count) {
    this.parcels.clear();
    const kit = new MeshKit(), looks = [['#d9a066', -0.36, 0.95, 0.62, 0.6], ['#ff9fb0', 0.4, 1.35, 0.5, 0.75], ['#9fd6ff', 0.35, 0.8, 0.45, 0.42], ['#ffe08a', -0.3, 1.45, 0.42, 0.4]];
    for (const [color, x, z, size, tall] of looks.slice(0, count)) {
      kit.box(size, tall, size, color, x, 1.66 + tall / 2, z, { ry: x }).box(size + 0.03, tall + 0.03, 0.11, '#f0482e', x, 1.66 + tall / 2, z, { ry: x }).box(0.11, tall + 0.03, size + 0.03, '#f0482e', x, 1.66 + tall / 2, z, { ry: x });
    }
    if (count) this.parcels.add(kit.mesh());
  }

  update(dt, controls, time) {
    const { forward, side } = controls.moveAxes();
    const near = this.physics.roads.nearestRoad(this.position.x, this.position.z);
    this.onRoad = Boolean(near && near.distance < 5.2) || this.physics.terrain.isPaved(this.position.x, this.position.z);
    const slope = this.physics.terrain.slopeAt(this.position.x, this.position.z), dirX = Math.sin(this.yaw), dirZ = Math.cos(this.yaw);
    const climb = slope.x * dirX + slope.z * dirZ;
    const topSpeed = (this.onRoad ? SCOOTER.topSpeed * this.boost : SCOOTER.offRoadSpeed) * clamp(1 - climb * 0.7, 0.25, 1.25);
    if (controls.isDown('Space')) this.speed = ease(this.speed, 0, 3.2, dt);
    else if (forward > 0) this.speed += (this.speed < topSpeed ? SCOOTER.accel * (1 - 0.6 * Math.max(0, this.speed / topSpeed)) : -7) * dt;
    else if (forward < 0) this.speed = Math.max(-5, this.speed - (this.speed > 0 ? SCOOTER.brake : 6) * dt);
    else this.speed = ease(this.speed, 0, 0.55, dt);
    if (this.speed > topSpeed) this.speed = ease(this.speed, topSpeed, 1.6, dt);
    this.steer = ease(this.steer, side, 6, dt);
    const bite = clamp(Math.abs(this.speed) / 6, 0, 1) * (1 - 0.35 * clamp(this.speed / 26, 0, 1));
    this.yaw -= this.steer * SCOOTER.turn * bite * Math.sign(this.speed || 1) * dt;
    this.roll(dt);
    this.syncMesh(time, dt);
  }

  roll(dt) {
    const from = this.position.clone();
    this.bump = 0;
    this.position.x += Math.sin(this.yaw) * this.speed * dt;
    this.position.z += Math.cos(this.yaw) * this.speed * dt;
    if (this.physics.pushOut(this.position, 1.3)) { this.bump = Math.abs(this.speed); this.speed *= 0.55; }
    const land = this.physics.landHeight(this.position.x, this.position.z);
    if (land < -0.35 || land > from.y + 1.7) { this.bump = Math.max(this.bump, Math.abs(this.speed) * 0.6); this.position.copy(from); this.speed *= -0.3; return; }
    this.fall -= 24 * dt;
    this.position.y += this.fall * dt;
    if (this.position.y <= land + 0.12) {
      if (this.fall < -9) this.bump = Math.max(this.bump, -this.fall);
      this.position.y = Math.max(land, ease(from.y, land, 18, dt));
      this.fall = Math.max(0, ((land - from.y) / Math.max(dt, 0.001)) * 0.35);
      this.fall = Math.min(this.fall, 5);
    }
  }

  syncMesh(time, dt) {
    const ahead = this.physics.landHeight(this.position.x + Math.sin(this.yaw) * 1.6, this.position.z + Math.cos(this.yaw) * 1.6);
    const behind = this.physics.landHeight(this.position.x - Math.sin(this.yaw) * 1.6, this.position.z - Math.cos(this.yaw) * 1.6);
    this.pitch = dt ? ease(this.pitch, Math.atan2(behind - ahead, 3.2), 9, dt) : Math.atan2(behind - ahead, 3.2);
    this.lean = this.steer * clamp(this.speed / 18, 0, 1) * 0.3;
    this.mesh.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    this.body.rotation.z = this.lean;
    this.body.position.y = Math.sin(time * 27) * 0.012 * Math.min(1, Math.abs(this.speed) / 4 + 0.3);
    this.flag.rotation.y = Math.sin(time * 8) * 0.3;
    this.wheels.forEach((wheel, index) => {
      wheel.rotation.x += (this.speed / 0.52) * dt;
      if (index < 2) { wheel.rotation.order = 'YXZ'; wheel.rotation.y = -this.steer * 0.4; }
    });
  }
}
