// Starts Saltwind Post: builds the isles, wires the screens together and runs the frame loop.
import * as THREE from '../vendor/three.module.min.js';
import { CourierGame } from './courierGame.js';
import { MapScreen } from './mapScreen.js';
import { Minimap } from './minimap.js';
import { OpenWorld } from './openWorld.js';
import { CameraRig } from './cameraRig.js';
import { InputControls } from './inputControls.js';
import { Hud } from './hud.js';
import { MapPainter } from './mapPainter.js';
import { OfficeScreens } from './officeScreens.js';
import { AudioSynth } from './audioSynth.js';
import { forgetRound, loadRound } from './saveState.js';
import { stageShot } from './shotScenes.js';

const element = (id) => document.getElementById(id);
const canvas = element('world');

function createRenderer() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  return renderer;
}

function createGame({ silent }) {
  const world = new OpenWorld(), painter = new MapPainter(world.terrain, world.roads);
  let game;
  const mapScreen = new MapScreen(element('map'), painter, (place) => game.fastTravel(place));
  game = new CourierGame({ world, controls: new InputControls(canvas), cameraRig: new CameraRig(world.physics), hud: new Hud(element('hud')), mapScreen, minimap: new Minimap(element('minimap'), painter), screens: new OfficeScreens(element('paper')), audio: new AudioSynth({ silent }) });
  return game;
}

function fitWindow(renderer, game) {
  renderer.setSize(innerWidth, innerHeight, false);
  game.cameraRig.resize(innerWidth, innerHeight);
  // The display is laid out for 1280 by 720; smaller windows shrink it whole, so its parts never collide.
  element('hud').style.zoom = Math.min(1, innerWidth / 1280, innerHeight / 720);
}

function drawFrame(renderer, game, dt) {
  const { world, cameraRig, travel } = game;
  world.updateAmbience(dt, game.time, travel.position, cameraRig.camera.position, game.discovery);
  game.routeRibbon.update(game.time);
  renderer.render(world.scene, cameraRig.camera);
}

/** Behind the title the camera drifts around the harbour with the peak in view. */
function driftTitleCamera(game) {
  const { camera } = game.cameraRig, turn = Math.sin(game.time * 0.05) * 0.35;
  camera.position.set(-40 + Math.sin(turn) * 120, 34, 452);
  camera.lookAt(0, 34, 60);
}

/** Drop the drawing resolution when frames run long, so movement stays smooth on modest machines. */
function createPaceKeeper(renderer) {
  let slow = 0, ratio = renderer.getPixelRatio();
  return (dt) => {
    slow = dt > 0.03 ? slow + dt : Math.max(0, slow - dt * 2);
    if (slow < 2.5 || ratio <= 0.65) return;
    ratio = Math.max(0.65, ratio * 0.8);
    renderer.setPixelRatio(ratio);
    slow = 0;
  };
}

function showTitle(game) {
  const saved = loadRound(), start = (round) => { element('title').hidden = true; game.begin(round); };
  element('continue').hidden = !saved;
  element('continue').addEventListener('click', () => start(saved));
  element('start').addEventListener('click', () => { forgetRound(); start(null); });
  element('resume').addEventListener('click', () => game.togglePause());
  (saved ? element('continue') : element('start')).focus();
}

function runLoop(renderer, game) {
  const keepPace = createPaceKeeper(renderer);
  let last = performance.now();
  const frame = (now) => {
    const elapsed = (now - last) / 1000, dt = Math.min(0.05, elapsed);
    last = now;
    game.update(dt);
    if (game.mode === 'title') driftTitleCamera(game);
    if (game.mode !== 'map') drawFrame(renderer, game, dt);
    keepPace(elapsed);
    game.controls.endFrame();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

function boot() {
  const shot = new URLSearchParams(location.search).get('shot'), renderer = createRenderer(), game = createGame({ silent: Boolean(shot) });
  fitWindow(renderer, game);
  addEventListener('resize', () => { fitWindow(renderer, game); if (game.mode === 'play') game.refreshHud(); if (game.mode === 'map') game.mapScreen.show(game.chartState()); if (shot) drawFrame(renderer, game, 0); });
  element('loading').remove();
  window.saltwind = game;
  if (shot) {
    element('title').hidden = true;
    document.body.classList.add('still');
    stageShot(game, shot);
    drawFrame(renderer, game, 0);
    document.title = 'shot ready';
    return;
  }
  showTitle(game);
  runLoop(renderer, game);
}

// Let the loading card paint before the isles are raised from the sea; a still has no card to wait for.
if (new URLSearchParams(location.search).has('shot')) boot();
else setTimeout(boot, 60);
