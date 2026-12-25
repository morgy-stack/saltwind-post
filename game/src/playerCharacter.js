// Wren Alder on foot: weighty running, jumping, wading, swimming, stamina and footfalls.
import * as THREE from '../vendor/three.module.min.js';
import { WALK } from './gameSettings.js';
import { clamp, ease, turnToward } from './noiseField.js';
import { buildPerson, poseWalking } from './personModel.js';

export class PlayerCharacter {
  constructor(physics) {
    this.physics = physics;
    this.person = buildPerson({ coat: '#f0482e', hair: '#5a2f22', hat: 'cap', satchel: true, scarf: '#ffc531' });
    this.mesh = this.person.group;
    this.position = new THREE.Vector3();
    this.velocity = new THREE.Vector3();
    this.yaw = 0;
    this.stride = 0;
    this.stamina = 1;
    this.staminaSize = 1;
    this.onGround = true;
    this.footfall = false;
  }

  placeAt(x, z, yaw = this.yaw) {
    this.position.set(x, Math.max(-0.9, this.physics.surfaceAt(x, z)), z);
    this.velocity.set(0, 0, 0);
    this.yaw = yaw;
    this.syncMesh(0);
  }

  get speed() { return Math.hypot(this.velocity.x, this.velocity.z); }
  get isSwimming() { return this.position.y < -0.8; }

  update(dt, controls, cameraYaw, time) {
    const { forward, side } = controls.moveAxes();
    const pushing = Math.hypot(forward, side) > 0.1;
    const ground = this.physics.surfaceAt(this.position.x, this.position.z, this.position.y + 0.3);
    const inWater = ground < -0.25 && this.position.y < 0;
    const sprinting = pushing && controls.isDown('ShiftLeft', 'ShiftRight') && this.stamina > 0.02 && !inWater;
    this.stamina = clamp(this.stamina + (sprinting ? -dt / (WALK.stamina * this.staminaSize) : dt / 5), 0, 1);
    let topSpeed = this.isSwimming ? WALK.swim : inWater ? WALK.wade : sprinting ? WALK.run : WALK.walk + 1.2;
    let wishX = 0, wishZ = 0;
    if (pushing) {
      const heading = cameraYaw + Math.atan2(-side, forward);
      wishX = Math.sin(heading);
      wishZ = Math.cos(heading);
      const slope = this.physics.terrain.slopeAt(this.position.x, this.position.z);
      const climb = this.onGround ? slope.x * wishX + slope.z * wishZ : 0;
      topSpeed *= clamp(1 - Math.max(0, climb) * 0.62, 0.22, 1.1);
      this.yaw = turnToward(this.yaw, heading, 1 - Math.exp(-11 * dt));
    }
    const grip = this.onGround ? (pushing ? 8 : 11) : 2;
    this.velocity.x = ease(this.velocity.x, wishX * topSpeed, grip, dt);
    this.velocity.z = ease(this.velocity.z, wishZ * topSpeed, grip, dt);
    if (this.onGround && !this.isSwimming && controls.wasPressed('Space')) {
      this.velocity.y = WALK.jump;
      this.onGround = false;
    }
    this.moveBody(dt);
    const before = Math.sin(this.stride);
    this.stride += this.speed * dt * 1.55;
    this.footfall = this.onGround && this.speed > 1 && Math.sign(before) !== Math.sign(Math.sin(this.stride));
    this.syncMesh(time);
  }

  moveBody(dt) {
    const fromY = this.position.y, fromX = this.position.x, fromZ = this.position.z;
    this.position.x += this.velocity.x * dt;
    this.position.z += this.velocity.z * dt;
    this.physics.pushOut(this.position, 0.6);
    const surface = Math.max(-1.05, this.physics.surfaceAt(this.position.x, this.position.z, fromY + 0.3));
    // A wall taller than a big step stops you; jump, or find the path around.
    if (surface > fromY + 1.1 && this.onGround) { this.position.x = fromX; this.position.z = fromZ; this.velocity.x *= 0.2; this.velocity.z *= 0.2; return; }
    this.velocity.y -= WALK.gravity * dt;
    this.position.y += this.velocity.y * dt;
    const stick = this.onGround ? 0.55 : 0;
    if (this.position.y <= surface + stick && this.velocity.y <= 0) {
      this.position.y = this.onGround ? ease(fromY, surface, 26, dt) : surface;
      if (this.position.y < surface) this.position.y = surface;
      this.velocity.y = 0;
      this.onGround = true;
    } else this.onGround = false;
  }

  syncMesh(time) {
    this.mesh.position.copy(this.position);
    this.mesh.rotation.set(0, this.yaw, 0);
    poseWalking(this.person, this.stride, clamp(this.speed / WALK.run, 0, 1), time);
    if (!this.onGround) { this.person.legs[0].rotation.x = -0.7; this.person.legs[1].rotation.x = 0.5; this.person.arms[0].rotation.z = -1.1; this.person.arms[1].rotation.z = 1.1; }
  }
}
