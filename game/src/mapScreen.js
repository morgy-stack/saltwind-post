// The full-screen chart (M): the isles, your round, both route options, a legend and fast travel.
import { HAMLETS, ISLANDS, LANDMARKS, PLACES, STAMP_STONES, UPDRAFTS, findPlace } from './islandLayout.js';
import { drawLabel } from './mapPainter.js';
import { STAMP_TOTAL } from './discoveryLog.js';
import { formatClock, formatDistance } from './hud.js';

const CENTRE = { x: 4, z: -10 };

export class MapScreen {
  constructor(root, painter, onTravel) {
    this.root = root;
    this.painter = painter;
    this.canvas = root.querySelector('canvas');
    this.panel = root.querySelector('.map-panel');
    this.canvas.addEventListener('click', (event) => {
      const box = this.canvas.getBoundingClientRect(), x = (event.clientX - box.left) * (this.canvas.width / box.width), y = (event.clientY - box.top) * (this.canvas.height / box.height);
      const place = PLACES.find((entry) => { const [px, py] = this.at(entry.x, entry.z); return Math.hypot(px - x, py - y) < 34 * this.density; });
      if (place) onTravel(place);
    });
  }

  show(state) {
    this.root.hidden = false;
    this.density = Math.min(2, devicePixelRatio || 1);
    const box = this.canvas.getBoundingClientRect();
    this.canvas.width = box.width * this.density;
    this.canvas.height = box.height * this.density;
    this.paintChart(state);
    this.fillPanel(state);
  }

  hide() { this.root.hidden = true; }

  paintChart({ traveller, discovery, route, alternative, job }) {
    const pen = this.canvas.getContext('2d'), { width, height } = this.canvas, unit = Math.min(width / 1000, height / 935);
    this.at = this.painter.draw(pen, { width, height, cx: CENTRE.x, cz: CENTRE.z, scale: unit, fog: discovery, route, alternative, lineScale: unit * 1.25 });
    drawGrid(pen, width, height, unit * 100);
    for (const column of UPDRAFTS) if (column.x !== 25 && discovery.isExplored(column.x, column.z)) drawUpdraft(pen, ...this.at(column.x, column.z), 15 * unit);
    this.painter.drawPlaces(pen, this.at, discovery, { size: 74 * unit, labels: 21 * unit });
    for (const island of ISLANDS) {
      if (!discovery.isExplored(island.x, island.z)) continue;
      const offset = { harbour: [75, -12], ember: [0, 88], gull: [62, 68], barley: [46, 42], hollow: [10, -78], kiln: [46, 84] }[island.id], [x, y] = this.at(island.x + offset[0], island.z + offset[1]);
      pen.save(); pen.globalAlpha = 0.78; pen.letterSpacing = `${3 * unit}px`; drawLabel(pen, island.name.toUpperCase(), x, y, 14 * unit, false); pen.restore();
    }
    for (const plan of [alternative, route]) if (plan) this.tagRoute(pen, plan, unit);
    if (job) this.painter.drawGoal(pen, ...this.at(findPlace(job.to).stop.x, findPlace(job.to).stop.z), 22 * unit);
    this.painter.drawTraveller(pen, ...this.at(traveller.x, traveller.z), traveller.yaw, 19 * unit);
    drawCompassRose(pen, 74 * unit, height - 80 * unit, 48 * unit);
  }

  /** A little time tag riding on the middle of each route. */
  tagRoute(pen, plan, unit) {
    const middle = plan.points[Math.floor(plan.points.length * (plan.mode === 'road' ? 0.8 : 0.62))], [x, y] = this.at(middle.x, middle.z), text = `${plan.mode === 'road' ? 'Road' : 'Foot'} ${formatClock(plan.seconds)}`;
    pen.font = `900 ${19 * unit}px "Trebuchet MS", sans-serif`;
    const wide = pen.measureText(text).width + 22 * unit;
    pen.fillStyle = plan.mode === 'road' ? '#d3135f' : '#17304f';
    pen.strokeStyle = '#ffffff'; pen.lineWidth = 4 * unit;
    pen.beginPath(); pen.roundRect(x - wide / 2, y - 15 * unit, wide, 30 * unit, 9 * unit); pen.stroke(); pen.fill();
    pen.fillStyle = '#ffffff'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.fillText(text, x, y + unit);
  }

  fillPanel({ discovery, route, alternative, job, coins }) {
    const found = LANDMARKS.filter((entry) => discovery.isFound(entry.id)).length, stones = STAMP_STONES.filter((entry) => discovery.isFound(entry.id)).length;
    const option = (plan, chosen) => (plan ? `<div class="option ${plan.mode} ${chosen ? 'chosen' : ''}"><i></i><div><b>${plan.name}</b><span>${plan.via}</span></div><strong>${formatDistance(plan.length)}<small>${formatClock(plan.seconds)}</small></strong></div>` : '');
    this.panel.innerHTML = `<h1>Saltwind Isles</h1>
      ${job ? `<div class="map-task"><em>Deliver</em><b>${job.item}</b><span>to ${job.recipient}, ${findPlace(job.to).name}</span></div>${option(route, true)}${option(alternative, false)}<p class="tip"><kbd>R</kbd> swap route</p>` : '<div class="map-task"><em>No parcel yet</em><b>Find a red post box</b><span>They stand at every landmark.</span></div>'}
      <div class="tallies"><div><b>${found}/${LANDMARKS.length}</b>landmarks</div><div><b>${stones}/${STAMP_STONES.length}</b>stones</div><div><b>${coins}</b>coins</div></div>
      <ul class="legend"><li><i class="k-you"></i>You</li><li><i class="k-road"></i>Road</li><li><i class="k-path"></i>Foot path</li><li><i class="k-bridge"></i>Rope bridge</li><li><i class="k-shoal"></i>Shoal (wade)</li><li><i class="k-fog"></i>Unexplored</li><li><i class="k-air"></i>Updraft (kite)</li></ul>
      <p class="tip">Click a found landmark to travel there. <kbd>M</kbd> close</p>`;
    this.panel.dataset.stamps = `${discovery.stamps}/${STAMP_TOTAL}/${HAMLETS.length}`;
  }
}

function drawGrid(pen, width, height, step) {
  pen.strokeStyle = 'rgba(255,255,255,.13)'; pen.lineWidth = 1.5; pen.beginPath();
  for (let x = (width / 2) % step; x < width; x += step) { pen.moveTo(x, 0); pen.lineTo(x, height); }
  for (let y = (height / 2) % step; y < height; y += step) { pen.moveTo(0, y); pen.lineTo(width, y); }
  pen.stroke();
}

function drawUpdraft(pen, x, y, size) {
  pen.strokeStyle = '#17304f'; pen.lineWidth = size * 0.5;
  for (const pass of [0, 1]) {
    pen.beginPath();
    for (let turn = 0; turn < 14; turn += 0.3) pen.lineTo(x + Math.cos(turn) * turn * size * 0.075, y + Math.sin(turn) * turn * size * 0.06);
    pen.stroke();
    if (!pass) { pen.strokeStyle = '#ffffff'; pen.lineWidth = size * 0.22; }
  }
}

function drawCompassRose(pen, x, y, size) {
  pen.save(); pen.translate(x, y);
  for (let point = 0; point < 8; point += 1) {
    const reach = point % 2 ? size * 0.5 : size;
    for (const side of [-1, 1]) { pen.fillStyle = side > 0 ? '#17304f' : '#fff6df'; pen.beginPath(); pen.moveTo(0, 0); pen.lineTo(side * size * 0.16, -size * 0.2); pen.lineTo(0, -reach); pen.fill(); }
    pen.rotate(Math.PI / 4);
  }
  drawLabel(pen, 'N', 0, -size * 1.22, size * 0.46);
  pen.restore();
}
