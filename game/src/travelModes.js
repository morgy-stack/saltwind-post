// Getting about: on foot, on the scooter, in the boat or under the letter kite, and everything about changing between them.
import { poseGliding, poseRiding } from './personModel.js';

const REACH = 5.5;

export class TravelModes {
  constructor(world) {
    this.world = world;
    this.mode = 'foot';
  }

  get vehicle() { return this.mode === 'scooter' ? this.world.scooter : this.mode === 'boat' ? this.world.boat : this.mode === 'kite' ? this.world.kite : null; }
  get position() { return this.vehicle?.position ?? this.world.player.position; }
  get yaw() { return this.vehicle?.yaw ?? this.world.player.yaw; }
  get speed() { return this.vehicle?.speed ?? this.world.player.speed; }

  /** The vehicle within reach, if any. */
  nearbyVehicle() {
    const { player, scooter, boat } = this.world, near = (vehicle, reach) => Math.hypot(vehicle.position.x - player.position.x, vehicle.position.z - player.position.z) < reach;
    return near(scooter, REACH) ? 'scooter' : near(boat, REACH + 3) ? 'boat' : null;
  }

  board(mode) {
    this.mode = mode;
    const { player } = this.world, seat = mode === 'scooter' ? this.world.scooter.body : this.world.boat.mesh;
    seat.add(player.mesh);
    player.mesh.position.set(0, mode === 'scooter' ? 0.72 : 0.45, mode === 'scooter' ? -0.72 : -1.35);
    player.mesh.rotation.set(0, 0, 0);
    poseRiding(player.person, 0, 0, 0);
  }

  /** Open the letter kite: a running leap from a cliff, or a hop into rising air. */
  launchKite() {
    const { player, kite } = this.world;
    if (this.mode !== 'foot' || player.isSwimming) return false;
    kite.launch(player.position, player.yaw, player.speed);
    this.mode = 'kite';
    kite.mesh.add(player.mesh);
    player.mesh.position.set(0, 0, 0);
    player.mesh.rotation.set(0, 0, 0);
    poseGliding(player.person, 0, 0);
    return true;
  }

  /** Let go of the kite; high up, Wren simply drops. */
  foldKite() {
    const { player, kite, scene } = this.world, { yaw, speed } = kite;
    this.mode = 'foot';
    scene.add(player.mesh);
    player.position.copy(kite.position);
    player.velocity.set(Math.sin(yaw) * speed * 0.5, 0, Math.cos(yaw) * speed * 0.5);
    player.yaw = yaw;
    player.onGround = false;
    kite.fold();
    player.syncMesh(0);
    return true;
  }

  /** Step off to the side; from a boat, only where there is something to stand on. */
  leave() {
    const { player, physics, scene } = this.world, { x, z, y } = this.position, yaw = this.yaw;
    const spots = (this.mode === 'boat' ? [4, 7, 10] : [2.2]).flatMap((reach) => [1, -1, 0, 2].map((side) => ({ x: x + Math.cos(yaw + (side * Math.PI) / 2 - Math.PI / 2) * reach, z: z - Math.sin(yaw + (side * Math.PI) / 2 - Math.PI / 2) * reach })));
    const spot = this.mode === 'boat' ? spots.find((entry) => physics.surfaceAt(entry.x, entry.z, 3) > -0.4) : spots[0];
    if (!spot) return false;
    this.vehicle.speed = 0;
    this.mode = 'foot';
    scene.add(player.mesh);
    player.position.set(spot.x, Math.max(y, physics.surfaceAt(spot.x, spot.z, y + 3)), spot.z);
    player.velocity.set(0, 0, 0);
    player.yaw = yaw;
    player.syncMesh(0);
    return true;
  }

  toggle() {
    if (this.mode === 'kite') return this.foldKite();
    if (this.mode !== 'foot') return this.leave();
    const near = this.nearbyVehicle();
    if (near) this.board(near);
    return Boolean(near);
  }

  /** Whistle, and the scooter is waiting on the nearest road. One already within reach stays put (distance 0). */
  callScooter() {
    const { roads, scooter, player } = this.world;
    if (this.nearbyVehicle() === 'scooter') return 0;
    const { point, next } = roads.closestRoadPoint(player.position.x, player.position.z);
    scooter.placeAt(point.x, point.z, Math.atan2(next.x - point.x, next.z - point.z));
    return Math.hypot(point.x - player.position.x, point.z - player.position.z);
  }

  jumpTo(x, z, yaw) {
    if (this.mode !== 'foot') { const { scene, player } = this.world; this.mode = 'foot'; this.world.kite.fold(); scene.add(player.mesh); }
    this.world.player.placeAt(x, z, yaw);
    this.callScooter();
  }

  update(dt, controls, cameraYaw, time) {
    const { player } = this.world;
    if (this.mode === 'foot') { player.update(dt, controls, cameraYaw, time); return; }
    this.vehicle.update(dt, controls, time);
    player.position.copy(this.vehicle.position);
    if (this.mode === 'kite') {
      poseGliding(player.person, time, this.vehicle.steer);
      if (this.vehicle.landed) this.foldKite();
      return;
    }
    poseRiding(player.person, time, Math.min(1, Math.abs(this.speed) / 20), this.vehicle.steer);
  }
}
