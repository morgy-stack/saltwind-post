// Paints the chart of the isles from the very same terrain, roads and route the 3D world uses.
import * as THREE from '../vendor/three.module.min.js';
import { INK, WORLD_HALF } from './gameSettings.js';
import { DOCKS } from './harbourTown.js';
import { HAMLETS, LANDMARKS, ROPE_BRIDGES, STAMP_STONES } from './islandLayout.js';
import { FOG_CELLS } from './discoveryLog.js';
import { drawPlaceIcon } from './mapIcons.js';
import { clamp, valueNoise } from './noiseField.js';

const BASE = 860;
const DEPTHS = [[-0.7, '#a6efe0'], [-3, '#74dcd6'], [-7, '#49c3d2'], [-99, '#2fa9ca']];

export class MapPainter {
  constructor(terrain, roads) {
    this.terrain = terrain;
    this.roads = roads;
    this.base = this.paintLand();
    this.fogPuffs = this.findFogPuffs();
  }

  paintLand() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = BASE;
    const pen = canvas.getContext('2d'), image = pen.createImageData(BASE, BASE), step = (WORLD_HALF * 2) / BASE;
    const color = new THREE.Color(), out = { r: 0, g: 0, b: 0 }, bands = DEPTHS.map(([depth, hex]) => [depth, new THREE.Color(hex).getRGB({}, THREE.SRGBColorSpace)]);
    for (let py = 0; py < BASE; py += 1) {
      for (let px = 0; px < BASE; px += 1) {
        const x = (px + 0.5) * step - WORLD_HALF, z = (py + 0.5) * step - WORLD_HALF, height = this.terrain.heightAt(x, z), at = (py * BASE + px) * 4;
        let paint;
        if (height < 0) paint = bands.find(([depth]) => height > depth)[1];
        else {
          const east = this.terrain.heightAt(x + 3, z), south = this.terrain.heightAt(x, z + 3), slope = Math.hypot(east - height, south - height) / 3;
          this.terrain.colorAt(x, z, height, slope, color);
          color.multiplyScalar(clamp(1 + (east - height + south - height) * 0.1, 0.62, 1.25)).getRGB(out, THREE.SRGBColorSpace);
          paint = height < 0.5 ? { r: 0.35, g: 0.33, b: 0.3 } : out;
        }
        image.data[at] = paint.r * 255; image.data[at + 1] = paint.g * 255; image.data[at + 2] = paint.b * 255; image.data[at + 3] = 255;
      }
    }
    pen.putImageData(image, 0, 0);
    return canvas;
  }

  /** Cloud puffs over every patch of land, each lifted when its patch has been explored. */
  findFogPuffs() {
    const puffs = [], size = (WORLD_HALF * 2) / FOG_CELLS;
    for (let row = 0; row < FOG_CELLS; row += 1) {
      for (let column = 0; column < FOG_CELLS; column += 1) {
        const x = (column + 0.5) * size - WORLD_HALF, z = (row + 0.5) * size - WORLD_HALF;
        const nearLand = [[0, 0], [size, 0], [-size, 0], [0, size], [0, -size]].some(([dx, dz]) => this.terrain.heightAt(x + dx, z + dz) > 0.3);
        if (nearLand) puffs.push({ cell: row * FOG_CELLS + column, x: x + (valueNoise(row * 3.1, column * 1.7) - 0.5) * 16, z: z + (valueNoise(row * 1.3, column * 2.9) - 0.5) * 16, size: size * (0.8 + valueNoise(row * 2.3, column * 5.1) * 0.35) });
      }
    }
    return puffs;
  }

  /** Draw the chart so that world point (cx, cz) sits at the middle of a width by height box. */
  draw(pen, view) {
    const { width, height, cx, cz, scale } = view;
    const at = (x, z) => [width / 2 + (x - cx) * scale, height / 2 + (z - cz) * scale];
    pen.fillStyle = DEPTHS[3][1];
    pen.fillRect(0, 0, width, height);
    const [left, top] = at(-WORLD_HALF, -WORLD_HALF);
    pen.drawImage(this.base, left, top, WORLD_HALF * 2 * scale, WORLD_HALF * 2 * scale);
    if (view.fog) this.drawWaves(pen, at, scale);
    this.drawWays(pen, at, view.lineScale ?? 1);
    if (view.fog) this.drawFog(pen, at, scale, view.fog);
    if (view.alternative) this.drawRoute(pen, at, view.alternative, view.lineScale ?? 1, true);
    if (view.route) this.drawRoute(pen, at, view.route, view.lineScale ?? 1, false);
    return at;
  }

  /** Inked wavelets scattered over the open sea. */
  drawWaves(pen, at, scale) {
    pen.strokeStyle = 'rgba(255,255,255,.5)'; pen.lineWidth = 2.6 * scale; pen.lineCap = 'round';
    for (let row = -11; row <= 11; row += 1) {
      for (let column = -13; column <= 13; column += 1) {
        const x = column * 50 + (row % 2) * 25 + valueNoise(column * 3.3, row * 2.1) * 26, z = row * 46 + valueNoise(row * 1.9, column * 4.7) * 24;
        if (Math.abs(x) < WORLD_HALF && this.terrain.heightAt(x, z) > -11 || valueNoise(row * 5.3, column * 7.7) < 0.45) continue;
        const [px, py] = at(x, z), w = 8 * scale;
        pen.beginPath(); pen.moveTo(px - w * 2, py); pen.quadraticCurveTo(px - w, py - w, px, py); pen.quadraticCurveTo(px + w, py - w, px + w * 2, py); pen.stroke();
      }
    }
  }

  drawWays(pen, at, lineScale) {
    const trace = (points) => { pen.beginPath(); points.forEach((point, index) => { const [x, y] = at(point.x, point.z); index ? pen.lineTo(x, y) : pen.moveTo(x, y); }); };
    const stroke = (color, width, dash = []) => { pen.strokeStyle = color; pen.lineWidth = width * lineScale; pen.setLineDash(dash.map((part) => part * lineScale)); pen.stroke(); };
    pen.lineCap = pen.lineJoin = 'round';
    for (const way of this.roads.ways) if (way.kind !== 'road') { trace(way.samples); stroke(way.kind === 'shoal' ? '#ffffff' : '#7a4422', 2.6, [2, 7]); }
    for (const bridge of ROPE_BRIDGES) { trace([bridge.from, bridge.to].map(([x, z]) => ({ x, z }))); stroke('#7a4422', 6); stroke('#ffe3b0', 3.4, [3, 5]); }
    for (const dock of DOCKS) { trace([{ x: dock.x - (dock.halfWidth > 5 ? dock.halfWidth : 0), z: dock.z - (dock.halfDepth > 5 ? dock.halfDepth : 0) }, { x: dock.x + (dock.halfWidth > 5 ? dock.halfWidth : 0), z: dock.z + (dock.halfDepth > 5 ? dock.halfDepth : 0) }]); stroke('#7a4422', 4); }
    const roads = this.roads.ways.filter((way) => way.kind === 'road');
    for (const way of roads) { trace(way.samples); stroke('#7a4a2a', 7.5); }
    for (const way of roads) { trace(way.samples); stroke('#fff0c9', 4.6); }
    pen.setLineDash([]);
  }

  drawFog(pen, at, scale, discovery) {
    const isHidden = (cell) => !discovery.explored[cell];
    // A lone puff with clear chart on every side reads as clutter, so only real banks of cloud are drawn.
    const hidden = this.fogPuffs.filter(({ cell }) => isHidden(cell) && [1, -1, FOG_CELLS, -FOG_CELLS].filter((step) => isHidden(cell + step)).length > 1);
    for (const [color, grow, lift] of [['#8fb7cc', 1.12, 5], ['#dfeef4', 1.05, 1], ['#f8fcfd', 0.86, -3]]) {
      pen.fillStyle = color;
      for (const puff of hidden) { const [x, y] = at(puff.x, puff.z); pen.beginPath(); pen.arc(x, y + lift * Math.min(1, scale), puff.size * scale * grow, 0, 7); pen.fill(); }
    }
  }

  drawRoute(pen, at, route, lineScale, isAlternative) {
    pen.beginPath();
    route.points.forEach((point, index) => { const [x, y] = at(point.x, point.z); index ? pen.lineTo(x, y) : pen.moveTo(x, y); });
    pen.lineCap = pen.lineJoin = 'round';
    if (isAlternative) {
      pen.setLineDash([1, 11 * lineScale]);
      pen.strokeStyle = INK.navy; pen.lineWidth = 8.5 * lineScale; pen.stroke();
      pen.strokeStyle = INK.gold; pen.lineWidth = 5.5 * lineScale; pen.stroke();
      pen.setLineDash([]);
      return;
    }
    pen.strokeStyle = '#ffffff'; pen.lineWidth = 12 * lineScale; pen.stroke();
    pen.strokeStyle = INK.route; pen.lineWidth = 7.5 * lineScale; pen.stroke();
  }

  /** Landmark pictures; unfound ones show as a question mark above the cloud. */
  drawPlaces(pen, at, discovery, { size, labels, found = (id) => discovery.isFound(id) }) {
    for (const stone of STAMP_STONES) if (found(stone.id)) drawPlaceIcon(pen, 'stone', ...at(stone.x, stone.z), size * 0.42);
    for (const place of [...HAMLETS, ...LANDMARKS]) {
      const big = LANDMARKS.includes(place), [x, y] = at(place.x, place.z), icon = big ? size : size * 0.52;
      if (found(place.id)) drawPlaceIcon(pen, big ? place.id : 'house', x, y - icon * 0.12, icon);
      else if (big) drawUnknown(pen, x, y, size * 0.36);
      if (labels && (found(place.id) || big)) drawLabel(pen, found(place.id) ? (big ? place.name.replace('The ', '') : place.name) : 'Unknown landmark', x, y + icon * (big ? 0.55 : 0.62), big ? labels : labels * 0.76, found(place.id));
    }
  }

  drawTraveller(pen, x, y, yaw, size) {
    pen.save();
    pen.translate(x, y);
    pen.fillStyle = 'rgba(255,255,255,.45)'; pen.beginPath(); pen.arc(0, 0, size * 1.25, 0, 7); pen.fill();
    pen.rotate(Math.PI - yaw);
    pen.beginPath(); pen.moveTo(0, -size); pen.lineTo(size * 0.74, size * 0.8); pen.lineTo(0, size * 0.4); pen.lineTo(-size * 0.74, size * 0.8); pen.closePath();
    pen.fillStyle = INK.red; pen.strokeStyle = '#ffffff'; pen.lineWidth = size * 0.26; pen.lineJoin = 'round'; pen.stroke(); pen.fill();
    pen.restore();
  }

  drawGoal(pen, x, y, size) {
    pen.save();
    pen.translate(x, y);
    pen.beginPath(); pen.moveTo(0, 0); pen.bezierCurveTo(-size * 0.3, -size * 0.6, -size * 0.75, -size * 0.8, -size * 0.75, -size * 1.4); pen.arc(0, -size * 1.4, size * 0.75, Math.PI, 0); pen.bezierCurveTo(size * 0.75, -size * 0.8, size * 0.3, -size * 0.6, 0, 0); pen.closePath();
    pen.fillStyle = INK.route; pen.strokeStyle = '#ffffff'; pen.lineWidth = size * 0.2; pen.stroke(); pen.fill();
    pen.fillStyle = '#ffffff'; pen.fillRect(-size * 0.42, -size * 1.68, size * 0.84, size * 0.58);
    pen.strokeStyle = INK.route; pen.lineWidth = size * 0.11; pen.beginPath(); pen.moveTo(-size * 0.42, -size * 1.68); pen.lineTo(0, -size * 1.34); pen.lineTo(size * 0.42, -size * 1.68); pen.stroke();
    pen.restore();
  }
}

function drawUnknown(pen, x, y, size) {
  pen.fillStyle = INK.navy; pen.beginPath(); pen.arc(x, y, size, 0, 7); pen.fill();
  pen.strokeStyle = '#ffffff'; pen.lineWidth = size * 0.16; pen.stroke();
  pen.fillStyle = INK.gold; pen.font = `900 ${size * 1.5}px "Trebuchet MS", sans-serif`; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.fillText('?', x, y + size * 0.08);
}

export function drawLabel(pen, text, x, y, size, strong = true) {
  pen.font = `900 ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.lineJoin = 'round';
  pen.strokeStyle = strong ? '#fffaf0' : INK.navy; pen.lineWidth = size * 0.36; pen.strokeText(text, x, y);
  pen.fillStyle = strong ? INK.navy : '#ffffff'; pen.fillText(text, x, y);
}
