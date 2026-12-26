// Reproducible scenes behind ?shot=glide|map|town|deliver|cover|foot: each one sets up the real game at a fixed moment.
import { poseGliding } from './personModel.js';
import { DiscoveryLog } from './discoveryLog.js';

const SHOT_TIME = 41.3;
/** The cover and the map show the same moment of one round, so they share its finds. */
const FOUND_SO_FAR = ['post', 'lighthouse', 'ember', 'arch', 'windmill', 'shoal', 'baths', 'heather', 'southcliff', 'sandbar', 'stack'];

function beginAt(game, { hour, found, coins, delivered = 3, partial = false }) {
  localStorage.clear();
  game.begin(null);
  game.discovery = new DiscoveryLog();
  found.forEach((id) => game.discovery.markFound(id));
  if (!partial) game.discovery.explored.fill(1);
  game.jobs.coins = coins;
  game.jobs.delivered = delivered;
  game.time = SHOT_TIME;
  game.world.sky.setHour(hour);
  game.hud.toastLeft = 0;
  game.hud.parts.toast.hidden = true;
}

function trackJob(game, from, to, kind, share) {
  const job = game.jobs.createJob(from, to, kind);
  job.remaining = Math.round(job.seconds * share);
  game.jobs.active = [job];
  game.jobs.tracked = 0;
  return job;
}

function rideAt(game, x, z, yaw, speed, steer) {
  const { scooter } = game.world;
  scooter.placeAt(x, z, yaw);
  game.travel.board('scooter');
  Object.assign(scooter, { speed, steer });
  scooter.syncMesh(SHOT_TIME, 0.016);
  for (let puff = 0; puff < 9; puff += 1) {
    game.world.dust.puff(x - Math.sin(yaw) * (2 + puff * 0.9) + (puff % 3 - 1) * 0.5, scooter.position.y + 0.3 + puff * 0.06, z - Math.cos(yaw) * (2 + puff * 0.9), 0.16 + puff * 0.025, '#fbeed0');
    game.world.dust.update(0.03);
  }
}

function aimCamera(game, { yaw, pitch, distance, height, fov, focus = game.travel.position }) {
  const rig = game.cameraRig;
  rig.focus.set(focus.x, focus.y, focus.z);
  Object.assign(rig, { yaw, pitch, distance });
  rig.camera.fov = fov;
  rig.place(height);
}

function flyAt(game, x, y, z, yaw, steer) {
  const { player, kite } = game.world;
  player.position.set(x, y - 1.6, z);
  player.yaw = yaw;
  game.travel.launchKite();
  Object.assign(kite, { speed: 16.4, steer });
  kite.syncMesh(SHOT_TIME);
  player.position.copy(kite.position);
  poseGliding(player.person, SHOT_TIME, steer);
}

const SCENES = {
  glide(game) {
    beginAt(game, { hour: 16.3, found: FOUND_SO_FAR, coins: 185 });
    trackJob(game, 'post', 'windmill', 'standard', 0.72);
    flyAt(game, -56, 74, 392, 2.8, 0.3);
    game.replan();
    const { x, y, z } = game.travel.position;
    aimCamera(game, { yaw: 2.95, pitch: 0.15, distance: 12.3, height: 2.1, fov: 66, focus: { x: x - 8, y, z: z - 1.6 } });
  },
  town(game) {
    beginAt(game, { hour: 18.35, found: FOUND_SO_FAR, coins: 185 });
    trackJob(game, 'post', 'lighthouse', 'express', 0.93);
    rideAt(game, -38.5, 356, 3.02, 9, 0.1);
    game.replan();
    const { x, y, z } = game.travel.position;
    aimCamera(game, { yaw: 3.3, pitch: 0.13, distance: 8, height: 2.7, fov: 64, focus: { x: x + 0.6, y, z } });
  },
  cover(game) {
    beginAt(game, { hour: 16.3, found: FOUND_SO_FAR, coins: 185 });
    trackJob(game, 'post', 'windmill', 'standard', 0.72);
    rideAt(game, -28.1, 243.6, 2.72, 16.4, -0.25);
    game.replan();
    const { x, y, z } = game.travel.position;
    aimCamera(game, { yaw: 2.98, pitch: 0.17, distance: 7.6, height: 2.7, fov: 66, focus: { x: x + 1.7, y, z: z + 0.3 } });
  },
  map(game) {
    beginAt(game, { hour: 15, found: FOUND_SO_FAR, coins: 185, partial: true });
    for (const [x, z] of [[-40, 240], [10, 100], [60, 60], [130, -50], [-60, -190], [-110, -280], [100, 290], [160, 230], [210, -90], [300, 60], [320, -40], [-90, 0], [-20, -130], [90, -130], [-230, -290], [-280, -210], [-240, 200], [230, 110], [-150, -60]]) game.discovery.revealAround(x, z, 92);
    trackJob(game, 'post', 'oak', 'express', 0.7);
    for (const [x, z] of [[-40, 420], [30, 370]]) game.discovery.revealAround(x, z, 80);
    game.world.player.placeAt(-96, 312, -2);
    game.toggleMap();
  },
  foot(game) {
    beginAt(game, { hour: 16.6, found: ['post', 'lighthouse', 'windmill', 'ember', 'camp', 'shoal', 'sandbar', 'southcliff'], coins: 240 });
    trackJob(game, 'post', 'oak', 'express', 0.4);
    const { player } = game.world;
    player.placeAt(-310.7, -159.6, -0.385);
    player.velocity.set(-2.6, 0, 6.5);
    player.stride = 1.1;
    player.syncMesh(SHOT_TIME);
    game.preferShortcut = true;
    game.replan();
    aimCamera(game, { yaw: -0.3, pitch: 0.2, distance: 6.6, height: 2.7, fov: 62 });
    game.checkDiscovery();
  },
  deliver(game) {
    beginAt(game, { hour: 16.4, found: ['post', 'lighthouse', 'windmill', 'ember', 'arch', 'shoal', 'sandbar', 'southcliff', 'kilntip', 'ashcove'], coins: 212 });
    const job = trackJob(game, 'post', 'windmill', 'standard', 0.46);
    job.onWheels = true;
    rideAt(game, 290, -144, 2.4, 0, 0);
    game.travel.leave();
    game.world.player.placeAt(284.4, -144.6, 2.7);
    game.deliver(job);
  },
};

/** Stage a scene; the caller then draws one frame of it and stops. */
export function stageShot(game, name) {
  (SCENES[name] ?? SCENES.cover)(game);
  if (game.mode === 'play') game.refreshHud();
}
