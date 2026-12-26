// The rules of the round: ties travel, jobs, routes, discovery and the paper screens together.
import { findPlace, PLACES } from './islandLayout.js';
import { CourierUpgrades } from './courierUpgrades.js';
import { DeliveryJobs, RECIPIENTS } from './deliveryJobs.js';
import { DiscoveryLog, STAMP_TOTAL } from './discoveryLog.js';
import { formatDistance } from './hud.js';
import { RoutePlanner } from './routePlanner.js';
import { RouteRibbon } from './routeRibbon.js';
import { LandmarkTags } from './landmarkTags.js';
import { TravelModes } from './travelModes.js';
import { restoreRound, saveRound } from './saveState.js';
import { SECONDS_PER_HOUR } from './gameSettings.js';

const HOME = { x: -46, z: 330, yaw: 2.7 };
const FAST_TRAVEL_PRICE = 5;

export class CourierGame {
  constructor({ world, controls, cameraRig, hud, mapScreen, minimap, screens, audio }) {
    Object.assign(this, { world, controls, cameraRig, hud, mapScreen, minimap, screens, audio });
    this.planner = new RoutePlanner(world.roads);
    this.jobs = new DeliveryJobs(this.planner);
    this.discovery = new DiscoveryLog();
    this.upgrades = new CourierUpgrades();
    this.travel = new TravelModes(world);
    this.routeRibbon = new RouteRibbon(world.physics);
    world.scene.add(this.routeRibbon.group);
    this.tags = new LandmarkTags(document.getElementById('tags'), world.ground);
    this.mode = 'title';
    this.preferShortcut = false;
    this.time = 0;
    this.replanIn = 0;
    this.saveIn = 10;
    this.goHome();
  }

  goHome() {
    const { player, scooter, boat } = this.world;
    player.placeAt(HOME.x, HOME.z, HOME.yaw);
    scooter.placeAt(-40.5, 324, Math.PI);
    boat.placeAt(-22, 437, 1.2);
    this.cameraRig.snapTo(player.position, HOME.yaw);
    this.discovery.markFound('post');
  }

  /** Leave the title: carry on a kept round, or begin a new one with the first parcel already in hand. */
  begin(saved) {
    this.audio.wake();
    if (saved) {
      restoreRound(saved, { ...this, sky: this.world.sky });
      this.travel.jumpTo(saved.at[0], saved.at[1], 0);
      this.cameraRig.snapTo(this.world.player.position, 0);
    } else {
      this.jobs.accept(this.jobs.offersAt('post')[0]);
      this.hud.toast('Good morning, Wren!', 'Mira needs her seeds. Follow the pink route.', 'windmill', 7);
    }
    this.upgrades.applyTo({ ...this.world, jobs: this.jobs });
    this.mode = 'play';
    this.hud.setVisible(true);
    this.replan();
  }

  replan() {
    const job = this.jobs.current;
    this.route = this.alternative = null;
    if (job) {
      const from = this.travel.position, road = this.planner.plan(from, job.to, 'road'), shortcut = this.planner.plan(from, job.to, 'shortcut');
      const wantsShortcut = this.preferShortcut && shortcut;
      this.route = wantsShortcut ? shortcut : road ?? shortcut;
      this.alternative = wantsShortcut ? road : shortcut;
      if (this.alternative && this.alternative.via === this.route.via && Math.abs(this.alternative.length - this.route.length) < 25) this.alternative = null;
    }
    this.routeRibbon.show(this.route, job && findPlace(job.to));
    this.world.scooter.showParcels(this.jobs.active.length + 1);
    this.replanIn = 0.7;
  }

  chartState() {
    const { position, yaw } = this.travel;
    return { traveller: { x: position.x, z: position.z, yaw }, discovery: this.discovery, route: this.route, alternative: this.alternative, job: this.jobs.current, coins: this.jobs.coins };
  }

  nearbyPlace(reach = 9) {
    if (this.travel.mode === 'kite') return null;
    const { x, z } = this.travel.position;
    return PLACES.find((place) => Math.hypot(place.stop.x - x, place.stop.z - z) < reach) ?? null;
  }

  update(dt) {
    this.time += dt;
    if (this.mode === 'play') this.updateRound(dt);
    this.handleKeys();
    this.hud.update(dt);
  }

  updateRound(dt) {
    const { sky, dust, scooter } = this.world, { controls, travel } = this;
    controls.applyOrbitKeys(dt);
    travel.update(dt, controls, this.cameraRig.yaw, this.time);
    this.cameraRig.update(dt, controls, { position: travel.position, yaw: travel.yaw, speed: travel.speed, travel: travel.mode });
    sky.setHour(sky.hour + dt / SECONDS_PER_HOUR);
    this.jobs.update(dt, travel.mode === 'scooter' && Math.abs(travel.speed) > 2);
    this.kickUpDust(dt, dust);
    if (travel.mode === 'scooter' && scooter.bump > 5) {
      this.audio.knock();
      if (this.jobs.knock(this.upgrades.softenKnock(scooter.bump))) this.hud.toast('Careful!', 'That fragile parcel felt that one.', null, 2.5);
    }
    this.checkDiscovery();
    this.checkArrival();
    if (this.mode !== 'play') return;
    if ((this.replanIn -= dt) <= 0) this.replan();
    if ((this.saveIn -= dt) <= 0) { saveRound({ ...this, sky, player: this.world.player }); this.saveIn = 10; }
    this.refreshHud();
    this.audio.update({ travel: travel.mode, speed: travel.speed, shoreCloseness: Math.max(0, 1 - Math.abs(travel.position.y) / 9) });
  }

  kickUpDust(dt, dust) {
    if (this.travel.mode === 'kite') return;
    const { travel } = this, { position, yaw, speed } = travel;
    if (travel.mode === 'foot') {
      if (!this.world.player.footfall) return;
      const wet = position.y < 0;
      this.audio.footstep(wet);
      dust.puff(position.x, position.y + 0.15, position.z, wet ? 0.4 : 0.24, wet ? '#eafcff' : '#f0dcae');
      return;
    }
    this.dustDue = (this.dustDue ?? 0) + dt * Math.abs(speed) * 0.9;
    if (this.dustDue < 1) return;
    this.dustDue = 0;
    const back = travel.mode === 'boat' ? 2.6 : 1.7;
    dust.puff(position.x - Math.sin(yaw) * back + (Math.random() - 0.5), Math.max(0.1, position.y + 0.25), position.z - Math.cos(yaw) * back + (Math.random() - 0.5), 0.35 + Math.abs(speed) * 0.018, travel.mode === 'boat' ? '#f4ffff' : '#f3dfb4');
  }

  checkDiscovery() {
    const found = this.discovery.lookAround(this.travel.position, this.travel.mode !== 'kite');
    if (!found) return;
    this.audio.discoveryChime();
    if (found.type === 'landmark') { this.jobs.coins += 15; this.hud.toast(`Landmark found: ${found.name}`, 'Fast travel unlocked. New stamp, +15 coins.', found.id, 6); }
    else if (found.type === 'stone') { this.jobs.coins += 20; this.hud.toast(`Stamp stone: ${found.name}`, `Stamp ${this.discovery.stamps} of ${STAMP_TOTAL}. +20 coins.`, 'stone', 6); }
    else this.hud.toast(found.name, 'New address on the chart.', 'house', 4);
  }

  checkArrival() {
    const job = this.jobs.jobFor(this.travel.position);
    if (job && this.travel.mode !== 'kite' && Math.abs(this.travel.speed) < 9) this.deliver(job);
  }

  deliver(job) {
    const result = this.jobs.complete(job);
    this.audio.deliveryChime();
    const next = this.jobs.active.length ? null : this.jobs.offersAt(job.to)[0];
    this.mode = 'paper';
    this.travel.vehicle && (this.travel.vehicle.speed = 0);
    this.frameHandover(job.to);
    this.hud.setVisible(false);
    this.replan();
    this.screens.showReceipt({ result, discovery: this.discovery, coins: this.jobs.coins, next, onAccept: () => { this.jobs.accept(next); this.closePaper(); this.hud.toast('New job', `${next.item} for ${next.recipient}, ${formatDistance(next.length)}`, next.to); }, onClose: () => this.closePaper() });
  }

  /** Turn the camera so the courier, the recipient and the landmark behind them share the open half of the frame. */
  frameHandover(placeId) {
    const place = findPlace(placeId), { position } = this.travel, camera = this.cameraRig;
    camera.focus.copy(position);
    camera.yaw = Math.atan2(place.x - position.x, place.z - position.z);
    camera.pitch = 0.05;
    camera.distance = 12.5;
    camera.camera.fov = 68;
    camera.place(2);
    // Tip the view up toward the landmark's crown.
    camera.camera.lookAt(position.x, position.y + (place.lookUp ?? 3.4) * 0.8, position.z);
    this.shiftView(0.2);
  }

  shiftView(amount) {
    const { camera } = this.cameraRig, width = 1000 * camera.aspect;
    if (amount) camera.setViewOffset(width, 1000, width * amount, 0, width, 1000);
    else camera.clearViewOffset();
  }

  openPostBox(place) {
    const offers = this.jobs.offersAt(place.id);
    this.mode = 'paper';
    this.audio.hornCall();
    this.screens.showPostBox({
      place, offers, jobs: this.jobs, upgrades: this.upgrades, onClose: () => this.closePaper(),
      onAccept: (index) => { if (this.jobs.accept(offers[index])) { this.audio.click(); this.replan(); this.openPostBox(place); } },
      onBuy: (id) => { if (this.upgrades.buy(id, this.jobs)) { this.audio.discoveryChime(); this.upgrades.applyTo({ ...this.world, jobs: this.jobs }); this.openPostBox(place); } },
    });
  }

  closePaper() {
    this.screens.close();
    this.shiftView(0);
    this.mode = 'play';
    this.hud.setVisible(true);
    this.audio.click();
    this.replan();
  }

  toggleMap() {
    if (this.mode === 'map') { this.mapScreen.hide(); this.mode = 'play'; this.hud.setVisible(true); } else if (this.mode === 'play') { this.replan(); this.mode = 'map'; this.hud.setVisible(false); this.mapScreen.show(this.chartState()); }
    this.audio.click();
  }

  fastTravel(place) {
    if (!this.discovery.isFound(place.id) || this.mode !== 'map') return;
    if (this.jobs.coins < FAST_TRAVEL_PRICE) { this.toggleMap(); this.hud.toast('Not enough coins', `The post coach costs ${FAST_TRAVEL_PRICE}.`); return; }
    this.jobs.coins -= FAST_TRAVEL_PRICE;
    for (const job of this.jobs.active) job.remaining -= 45;
    this.world.sky.setHour(this.world.sky.hour + 1);
    const yaw = Math.atan2(place.x - place.stop.x, place.z - place.stop.z);
    this.travel.jumpTo(place.stop.x + 3.5, place.stop.z + 3.5, yaw);
    this.cameraRig.snapTo(this.travel.position, yaw);
    this.toggleMap();
    this.hud.toast(place.name, 'The post coach dropped you off. An hour has passed.', place.id);
    this.replan();
  }

  handleKeys() {
    const { controls } = this;
    if (controls.wasPressed('KeyN')) this.hud.toast(this.audio.toggleMute() ? 'Sound off' : 'Sound on', '', null, 1.5);
    if (this.mode === 'paper') {
      const index = ['Digit1', 'Digit2', 'Digit3'].findIndex((code) => controls.wasPressed(code));
      if (index >= 0) this.screens.root.querySelector(`[data-job="${index}"]`)?.click();
      else if (controls.wasPressed('Enter') && this.screens.root.querySelector('[data-next]')) this.screens.root.querySelector('[data-next]').click();
      else if (controls.wasPressed('Escape', 'KeyT', 'KeyB', 'Enter')) this.closePaper();
      return;
    }
    if (controls.wasPressed('KeyM') || (this.mode === 'map' && controls.wasPressed('Escape'))) this.toggleMap();
    else if (controls.wasPressed('Escape', 'KeyP') && (this.mode === 'play' || this.mode === 'paused')) this.togglePause();
    if (this.mode === 'map' && controls.wasPressed('KeyR')) { this.swapRoute(); this.mapScreen.show(this.chartState()); }
    if (this.mode !== 'play') return;
    if (controls.wasPressed('KeyF') && this.travel.toggle()) this.audio.click();
    if (controls.wasPressed('KeyG')) this.toggleKite();
    if (controls.wasPressed('KeyR')) this.swapRoute();
    if (controls.wasPressed('Tab')) { this.jobs.trackNext(); this.replan(); }
    if (controls.wasPressed('KeyH') && this.travel.mode === 'foot') this.whistle();
    if (controls.wasPressed('KeyB')) { this.mode = 'paper'; this.screens.showStampBook({ discovery: this.discovery, onClose: () => this.closePaper() }); }
    const place = this.nearbyPlace();
    if (place && controls.wasPressed('KeyT')) this.openPostBox(place);
  }

  toggleKite() {
    if (this.travel.mode === 'kite') this.travel.foldKite();
    else if (!this.travel.launchKite()) return;
    this.audio.click();
    if (this.travel.mode === 'kite' && !this.hasFlown) this.hud.toast('Letter kite open', 'W dives, S floats. Rings of rising air lift you.', null, 5);
    this.hasFlown = true;
  }

  whistle() {
    const away = this.travel.callScooter();
    this.audio.hornCall();
    if (away < 8) this.hud.toast('Your scooter is right here', 'Press F to climb on.', null, 3);
    else this.hud.toast('Scooter called', `Waiting on the road, ${formatDistance(away)} away.`, null, 3);
  }

  swapRoute() {
    this.preferShortcut = !this.preferShortcut;
    this.replan();
    this.audio.click();
    if (this.route && this.mode === 'play') this.hud.toast(this.route.name, `${this.route.via}, ${formatDistance(this.route.length)}`, null, 3);
  }

  togglePause() {
    this.mode = this.mode === 'paused' ? 'play' : 'paused';
    document.getElementById('pause').hidden = this.mode !== 'paused';
  }

  refreshHud() {
    const { travel, jobs, hud } = this, { position } = travel, near = this.nearbyPlace(), vehicle = travel.mode === 'foot' ? travel.nearbyVehicle() : null;
    hud.showTask(jobs.current, this.route, jobs.active.length);
    hud.showPurse(jobs.coins, this.discovery.stamps);
    hud.showTravel(travel.mode, travel.speed, this.world.player.stamina, this.describeGround());
    this.tags.update(this.cameraRig.camera, position, this.discovery, jobs.current?.to, Number(hud.root.style.zoom) || 1);
    hud.drawCompass(position, this.cameraRig.yaw, this.discovery, jobs.current?.to);
    hud.showPrompt(near ? `[T] Open post box${near && RECIPIENTS[near.id] ? `, say hello to ${RECIPIENTS[near.id].name}` : ''}` : vehicle ? `[F] ${vehicle === 'boat' ? 'Board the mail boat' : 'Ride the scooter'}` : '');
    this.minimap.draw(this.chartState());
  }

  describeGround() {
    const { mode, position } = this.travel, { kite } = this.world;
    if (mode === 'kite') return `${kite.inUpdraft ? 'Rising' : 'Gliding'}, ${Math.round(kite.height)} m up`;
    if (mode === 'boat') return this.world.boat.windHelp() > 1.05 ? 'Wind behind you' : this.world.boat.windHelp() < 0.85 ? 'Into the wind' : 'Wind abeam';
    if (this.world.bridges.heightAt(position.x, position.z) > position.y - 1.5) return 'Rope bridge';
    if (position.y < -0.3) return this.world.player.isSwimming ? 'Swimming' : 'Wading';
    if (this.world.terrain.isPaved(position.x, position.z)) return 'Town square';
    const near = this.world.roads.nearestRoad(position.x, position.z);
    return near && near.distance < 5.2 ? 'Smooth road' : mode === 'scooter' ? 'Rough ground' : 'Open country';
  }
}
