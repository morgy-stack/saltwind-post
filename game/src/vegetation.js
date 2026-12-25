// Trees, bushes, flowers, rocks and wind-blown grass, scattered by island and drawn as instanced batches.
import * as THREE from '../vendor/three.module.min.js';
import { WORLD_HALF, GRID, CELL } from './gameSettings.js';
import { LEVEL_PADS, VOLCANO } from './islandLayout.js';
import { islandAt } from './islandShapes.js';
import { MeshKit } from './meshKit.js';
import { makeRandom, valueNoise } from './noiseField.js';

export const windTime = { value: 0 };

/** Lambert material whose upper vertices lean and flutter with the wind. */
function windyMaterial(strength) {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = windTime;
    shader.vertexShader = `uniform float windTime;\n${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      float gust = sin(windTime * 2.1 + instanceMatrix[3].x * .09 + instanceMatrix[3].z * .06) + .4 * sin(windTime * 5.3 + instanceMatrix[3].z);
      transformed.x += (gust + .8) * position.y * position.y * ${strength.toFixed(4)};`);
  };
  // Each strength is its own program; without a key three.js would share the first one compiled.
  material.customProgramCacheKey = () => `windy-${strength}`;
  return material;
}

const pine = () => new MeshKit().tube(0.35, 0.55, 3, 5, '#7a4d2b', 0, 1.4, 0).tube(0.4, 3, 4.6, 7, '#2c7d4b', 0, 4.4, 0).tube(0.2, 2.4, 4, 7, '#36925a', 0, 7, 0).tube(0, 1.6, 3.4, 7, '#4cab68', 0, 9.4, 0).geometry();
const roundTree = () => new MeshKit().tube(0.35, 0.6, 4, 5, '#8a5a34', 0, 1.8, 0).ball(2.7, '#5cb544', 0, 5.4, 0, { sy: 0.9 }).ball(1.9, '#7ccb4e', 1.5, 6.6, 0.4).ball(1.8, '#4aa23f', -1.5, 4.9, 0.8).geometry();
const blossomTree = () => new MeshKit().tube(0.3, 0.5, 3.6, 5, '#7a4d3b', 0, 1.6, 0).ball(2.4, '#ff9fb6', 0, 4.8, 0, { sy: 0.85 }).ball(1.7, '#ffc2cf', 1.4, 5.7, 0.3).ball(1.5, '#f77f9e', -1.3, 4.6, 0.7).geometry();
const cypress = () => new MeshKit().tube(0.3, 0.4, 1.6, 5, '#7a4d2b', 0, 0.8, 0).ball(1.5, '#4d8f3f', 0, 5, 0, { sy: 3 }).geometry();
const heather = () => new MeshKit().ball(0.9, '#b45fc9', 0, 0.4, 0, { sy: 0.7 }, 0).ball(0.6, '#d98ae0', 0.7, 0.4, 0.3, { sy: 0.8 }, 0).ball(0.5, '#6fa84a', -0.6, 0.25, 0.3, {}, 0).geometry();
const boulder = (color) => () => new MeshKit().ball(1.3, color, 0, 0.5, 0, { sy: 0.8, ry: 1 }, 0).ball(0.7, color, 1.2, 0.2, 0.5, { ry: 2 }, 0).geometry();
const fern = () => { const kit = new MeshKit(); for (let leaf = 0; leaf < 6; leaf += 1) kit.box(0.4, 0.06, 1.8, leaf % 2 ? '#3d9a45' : '#56b552', Math.sin(leaf) * 0.8, 0.6, Math.cos(leaf) * 0.8, { ry: leaf, rx: -0.6 }); return kit.geometry(); };
const flower = (petal) => () => { const kit = new MeshKit(); for (const [x, z, h] of [[0, 0, 0.9], [0.5, 0.3, 0.65], [-0.4, 0.4, 0.75]]) kit.box(0.07, h, 0.07, '#4f9a3a', x, h / 2, z).ball(0.24, petal, x, h, z, { sy: 0.6 }, 0); return kit.geometry(); };

function grassTuft() {
  const positions = [], colors = [], low = new THREE.Color('#6dae3a'), high = new THREE.Color('#d2ea72');
  for (let blade = 0; blade < 6; blade += 1) {
    const angle = blade * 1.05, bx = Math.cos(angle) * 0.24, bz = Math.sin(angle) * 0.24, tall = 0.75 + (blade % 3) * 0.24;
    const wx = -Math.sin(angle) * 0.11, wz = Math.cos(angle) * 0.11;
    positions.push(bx - wx, 0, bz - wz, bx + wx, 0, bz + wz, bx * 2.4, tall, bz * 2.4);
    for (const shade of [low, low, high]) colors.push(shade.r, shade.g, shade.b);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

const SPECIES = {
  pine: { build: pine, sway: 0.0016, solid: 0.9, tall: true }, round: { build: roundTree, sway: 0.004, solid: 0.9, tall: true },
  blossom: { build: blossomTree, sway: 0.005, solid: 0.8, tall: true }, cypress: { build: cypress, sway: 0.003, solid: 0.8, tall: true },
  heather: { build: heather, sway: 0.03 }, rock: { build: boulder('#b7aa98'), sway: 0 }, basalt: { build: boulder('#6b4a58'), sway: 0 },
  fern: { build: fern, sway: 0.05 }, poppy: { build: flower('#ff5236'), sway: 0.12 }, daisy: { build: flower('#fffdf0'), sway: 0.12 }, grass: { build: grassTuft, sway: 0.16 },
};
/** What grows where: species and its share of the scatter. */
const MIX = {
  harbour: [['round', 0.05], ['blossom', 0.05], ['poppy', 0.1], ['daisy', 0.1], ['rock', 0.015], ['grass', 0.6]],
  ember: [['cypress', 0.05], ['round', 0.025], ['basalt', 0.05], ['poppy', 0.07], ['daisy', 0.06], ['grass', 0.55]],
  gull: [['heather', 0.3], ['rock', 0.03], ['daisy', 0.05], ['grass', 0.45]],
  barley: [['round', 0.025], ['cypress', 0.02], ['poppy', 0.09], ['daisy', 0.05], ['grass', 0.5]],
  hollow: [['pine', 0.2], ['round', 0.09], ['fern', 0.2], ['rock', 0.02], ['daisy', 0.04], ['grass', 0.3]],
  kiln: [['cypress', 0.08], ['rock', 0.05], ['heather', 0.06], ['poppy', 0.05], ['grass', 0.35]],
};

function growthAllowed(terrain, roads, x, z, tall) {
  const height = terrain.heightAt(x, z);
  if (height < 2.3 || terrain.slopeAt(x, z).steepness > 0.55) return false;
  // The harbour's north shore is open heath, so the first ride out sees every landmark at once.
  if (tall && z < 278 && z > 170 && x > -150 && x < 118) return false;
  const cell = Math.round((z + WORLD_HALF) / CELL) * GRID + Math.round((x + WORLD_HALF) / CELL);
  if (roads.roadDistance[cell] < (tall ? 11 : 6.6) || roads.pathDistance[cell] < (tall ? 6 : 3)) return false;
  if (Math.hypot(x - VOLCANO.x, z - VOLCANO.z) < VOLCANO.radius - (tall ? 6 : 24)) return false;
  return !LEVEL_PADS.some((pad) => Math.hypot(x - pad.x, z - pad.z) < pad.radius + (tall ? 5 : -4));
}

export function plantVegetation(terrain, roads) {
  const random = makeRandom(20261224), batches = new Map(), obstacles = [];
  for (let attempt = 0; attempt < 46000; attempt += 1) {
    const x = (random() * 2 - 1) * (WORLD_HALF - 60), z = (random() * 2 - 1) * (WORLD_HALF - 60);
    const { island, inland } = islandAt(x, z);
    let roll = random();
    const size = 0.75 + random() * 0.65, turn = random() * 6.28;
    if (inland < 6) continue;
    const kind = (MIX[island.id].find(([, share]) => (roll -= share) < 0) ?? [])[0];
    if (!kind || !growthAllowed(terrain, roads, x, z, SPECIES[kind].tall)) continue;
    if (SPECIES[kind].tall && island.id !== 'hollow' && valueNoise(x * 0.03, z * 0.03) < 0.42) continue;
    const key = `${kind}:${x < 0 ? 'w' : 'e'}${z < -200 ? 'n' : z < 130 ? 'm' : 's'}`;
    if (!batches.has(key)) batches.set(key, []);
    const scale = kind === 'grass' ? size * 1.35 : size;
    batches.get(key).push({ x, z, y: terrain.heightAt(x, z) - 0.08, size: scale, turn });
    if (SPECIES[kind].solid) obstacles.push({ x, z, radius: SPECIES[kind].solid });
  }
  return { group: buildBatches(batches), obstacles };
}

function buildBatches(batches) {
  const group = new THREE.Group(), placer = new THREE.Object3D(), shade = new THREE.Color(), models = new Map();
  for (const [key, plants] of batches) {
    const kind = key.split(':')[0];
    if (!models.has(kind)) models.set(kind, { geometry: SPECIES[kind].build(), material: windyMaterial(SPECIES[kind].sway) });
    const { geometry, material } = models.get(kind), batch = new THREE.InstancedMesh(geometry, material, plants.length);
    plants.forEach((plant, index) => {
      placer.position.set(plant.x, plant.y, plant.z);
      placer.rotation.y = plant.turn;
      placer.scale.setScalar(plant.size);
      placer.updateMatrix();
      batch.setMatrixAt(index, placer.matrix);
      batch.setColorAt(index, shade.setScalar(0.88 + ((index * 13) % 10) * 0.026));
    });
    batch.castShadow = Boolean(SPECIES[kind].tall);
    batch.receiveShadow = kind !== 'grass';
    group.add(batch);
  }
  return group;
}
