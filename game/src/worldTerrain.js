// The ground: a height grid with roads cut into it, coloured island by island, drawn as faceted chunks.
import * as THREE from '../vendor/three.module.min.js';
import { CELL, GRID, ROAD_HALF_WIDTH, WORLD_HALF } from './gameSettings.js';
import { VOLCANO } from './islandLayout.js';
import { islandAt, naturalHeight } from './islandShapes.js';
import { clamp, layeredNoise, mix, smoothstep, valueNoise } from './noiseField.js';

const CHUNK_CELLS = 28;
/** The paved market square in Harbour Town. */
export const TOWN_SQUARE = { x: -40, z: 344, radius: 27 };
const PALETTE = {
  harbour: ['#8fce4a', '#6fb83f', '#a9d95a'], ember: ['#a5c84e', '#86b042', '#c2cf5e'], gull: ['#a9cf6a', '#c58fd0', '#8fbd5c'],
  barley: ['#c9d44c', '#9cc944', '#e3d25a'], hollow: ['#3f9a4c', '#2f8446', '#5cb052'], kiln: ['#d8a65a', '#c98a4a', '#e6bd6c'],
};
const ROCK = { harbour: '#b59a7c', ember: '#7d5a62', gull: '#efe6d6', barley: '#c2a277', hollow: '#8c8f86', kiln: '#cf7448' };

export class WorldTerrain {
  constructor(roads) {
    this.roads = roads;
    this.heights = new Float32Array(GRID * GRID);
    for (let row = 0; row < GRID; row += 1) {
      for (let column = 0; column < GRID; column += 1) {
        const cell = row * GRID + column;
        const natural = naturalHeight(column * CELL - WORLD_HALF, row * CELL - WORLD_HALF);
        const cut = 1 - smoothstep(ROAD_HALF_WIDTH + 2.5, ROAD_HALF_WIDTH + 13, roads.roadDistance[cell]);
        this.heights[cell] = mix(natural, roads.roadHeight[cell] - 0.3, cut);
      }
    }
  }

  /** Exact height of the drawn triangle under a point. */
  heightAt(x, z) {
    const gx = clamp((x + WORLD_HALF) / CELL, 0, GRID - 1.001), gz = clamp((z + WORLD_HALF) / CELL, 0, GRID - 1.001);
    const column = Math.floor(gx), row = Math.floor(gz), fx = gx - column, fz = gz - row;
    const cell = row * GRID + column;
    const a = this.heights[cell], b = this.heights[cell + 1], c = this.heights[cell + GRID], d = this.heights[cell + GRID + 1];
    return fx + fz < 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
  }

  slopeAt(x, z) {
    const dx = this.heightAt(x + 2, z) - this.heightAt(x - 2, z), dz = this.heightAt(x, z + 2) - this.heightAt(x, z - 2);
    return { x: dx / 4, z: dz / 4, steepness: Math.hypot(dx, dz) / 4 };
  }

  isPaved(x, z) { return Math.hypot(x - TOWN_SQUARE.x, z - TOWN_SQUARE.z) < TOWN_SQUARE.radius; }

  /** The natural colour of the ground, shared by the 3D land and the painted map so the two always match. */
  colorAt(x, z, height, steepness, target) {
    const { island, inland } = islandAt(x, z);
    const [main, patch, light] = PALETTE[island.id];
    const blotch = valueNoise(x * 0.035 + 3, z * 0.035), fine = valueNoise(x * 0.21, z * 0.21);
    if (height < 0.2) return target.set('#e8d39a').multiplyScalar(clamp(1 + height * 0.05, 0.4, 1));
    target.set(blotch > 0.62 ? patch : blotch < 0.3 ? light : main);
    if (island.id === 'barley' && height > 5) tintFields(target, x, z);
    if (this.isPaved(x, z)) target.set(['#e9d3a8', '#dcc094', '#f1dfba'][Math.floor(valueNoise(x * 0.9, z * 0.9) * 3)]);
    const crater = Math.hypot(x - VOLCANO.x, z - VOLCANO.z);
    if (crater < VOLCANO.radius) {
      const up = smoothstep(15, 55, height + (blotch - 0.5) * 22);
      target.lerp(scratch.set(height > 88 + fine * 16 ? '#5a3550' : fine > 0.55 ? '#a4576a' : '#8a4860'), up);
      if (crater < VOLCANO.craterRadius - 5) target.set(fine > 0.45 ? '#ffb02e' : '#ff6a1f');
    }
    if (height < 2.1 && inland < 26) target.set(fine > 0.5 ? '#f7e3ae' : '#efd596');
    const bareRock = smoothstep(0.62, 0.95, steepness);
    if (bareRock > 0 && crater > VOLCANO.craterRadius) target.lerp(scratch.set(crater < VOLCANO.radius ? '#7a4458' : ROCK[island.id]), bareRock);
    return target.multiplyScalar(0.94 + fine * 0.12);
  }

  buildMesh() {
    const group = new THREE.Group();
    const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    for (let row = 0; row < GRID - 1; row += CHUNK_CELLS) {
      for (let column = 0; column < GRID - 1; column += CHUNK_CELLS) {
        const geometry = this.buildChunk(column, row);
        if (!geometry) continue;
        const mesh = new THREE.Mesh(geometry, material);
        mesh.receiveShadow = true;
        mesh.castShadow = true;
        group.add(mesh);
      }
    }
    return group;
  }

  buildChunk(startColumn, startRow) {
    const positions = [], colors = [], color = new THREE.Color();
    const pushFace = (cells) => {
      const corners = cells.map(([c, r]) => [c * CELL - WORLD_HALF, this.heights[r * GRID + c], r * CELL - WORLD_HALF]);
      const [p, q, s] = corners;
      const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = s[0] - p[0], vy = s[1] - p[1], vz = s[2] - p[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const steepness = Math.hypot(nx, nz) / Math.max(0.001, Math.abs(ny));
      this.colorAt((p[0] + q[0] + s[0]) / 3, (p[2] + q[2] + s[2]) / 3, (p[1] + q[1] + s[1]) / 3, steepness, color);
      for (const corner of corners) { positions.push(...corner); colors.push(color.r, color.g, color.b); }
    };
    for (let r = startRow; r < Math.min(GRID - 1, startRow + CHUNK_CELLS); r += 1) {
      for (let c = startColumn; c < Math.min(GRID - 1, startColumn + CHUNK_CELLS); c += 1) {
        const top = Math.max(this.heights[r * GRID + c], this.heights[r * GRID + c + 1], this.heights[(r + 1) * GRID + c], this.heights[(r + 1) * GRID + c + 1]);
        if (top < -4) continue;
        pushFace([[c, r], [c, r + 1], [c + 1, r]]);
        pushFace([[c + 1, r], [c, r + 1], [c + 1, r + 1]]);
      }
    }
    if (!positions.length) return null;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    return geometry;
  }

  /** The height grid as a small texture, so the sea shader knows where the shallows are. */
  buildDepthTexture() {
    const data = new Uint8Array(GRID * GRID);
    this.heights.forEach((height, index) => { data[index] = clamp((height + 13) / 16, 0, 1) * 255; });
    const texture = new THREE.DataTexture(data, GRID, GRID, THREE.RedFormat);
    texture.magFilter = texture.minFilter = THREE.LinearFilter;
    texture.unpackAlignment = 1;
    texture.needsUpdate = true;
    return texture;
  }
}

const scratch = new THREE.Color();

/** Barley Isle's patchwork: striped crops in slightly crooked plots. */
function tintFields(target, x, z) {
  const u = x * 0.94 + z * 0.34, v = z * 0.94 - x * 0.34;
  const plot = valueNoise(Math.floor(u / 34) * 7.3, Math.floor(v / 26) * 5.1);
  if (plot < 0.4 || layeredNoise(x * 0.02, z * 0.02) < 0.34) return;
  const stripe = Math.floor((plot > 0.7 ? u : v) / 4) % 2 === 0;
  target.set(plot > 0.62 ? (stripe ? '#ffd23f' : '#f0b52d') : stripe ? '#b7d84a' : '#8fbf3c');
}
