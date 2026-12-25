// The round chart in the corner: always centred on you, with the route and nearby landmarks.
import { LANDMARKS, findPlace } from './islandLayout.js';
import { INK } from './gameSettings.js';
import { drawLabel } from './mapPainter.js';
import { drawPlaceIcon } from './mapIcons.js';

const SIZE = 460, RANGE = 270;

export class Minimap {
  constructor(canvas, painter) {
    this.canvas = canvas;
    this.painter = painter;
    canvas.width = canvas.height = SIZE;
  }

  draw({ traveller, discovery, route, job }) {
    const pen = this.canvas.getContext('2d'), half = SIZE / 2, scale = half / RANGE;
    pen.clearRect(0, 0, SIZE, SIZE);
    pen.save();
    pen.beginPath(); pen.arc(half, half, half - 12, 0, 7); pen.clip();
    const at = this.painter.draw(pen, { width: SIZE, height: SIZE, cx: traveller.x, cz: traveller.z, scale, route, lineScale: 1.7 });
    for (const place of LANDMARKS) {
      const [x, y] = at(place.x, place.z);
      if (Math.hypot(x - half, y - half) < half - 40) drawPlaceIcon(pen, place.id, x, y, discovery.isFound(place.id) ? 74 : 60);
    }
    pen.restore();
    pen.strokeStyle = INK.navy; pen.lineWidth = 20; pen.beginPath(); pen.arc(half, half, half - 14, 0, 7); pen.stroke();
    pen.strokeStyle = INK.cream; pen.lineWidth = 9; pen.beginPath(); pen.arc(half, half, half - 14, 0, 7); pen.stroke();
    if (job) {
      const { stop } = findPlace(job.to), [x, y] = at(stop.x, stop.z), away = Math.hypot(x - half, y - half), hold = Math.min(1, (half - 44) / away);
      this.painter.drawGoal(pen, half + (x - half) * hold, half + (y - half) * hold + 14, 25);
    }
    this.painter.drawTraveller(pen, half, half, traveller.yaw, 25);
    drawLabel(pen, 'N', half, 22, 34);
  }
}
