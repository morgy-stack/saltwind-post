// Hand-drawn little pictures of each place, used on the chart, the minimap, the compass and the stamps.
import { INK } from './gameSettings.js';

const shape = (pen, color, points) => {
  pen.fillStyle = color;
  pen.beginPath();
  points.forEach(([x, y], index) => (index ? pen.lineTo(x, y) : pen.moveTo(x, y)));
  pen.closePath();
  pen.fill();
  pen.stroke();
};
const disc = (pen, color, x, y, radius) => { pen.fillStyle = color; pen.beginPath(); pen.arc(x, y, radius, 0, 7); pen.fill(); pen.stroke(); };

const PICTURES = {
  post(pen) {
    shape(pen, '#fff6df', [[-30, 28], [-30, -8], [30, -8], [30, 28]]);
    shape(pen, INK.red, [[-37, -6], [0, -36], [37, -6]]);
    shape(pen, '#ffffff', [[-17, 2], [17, 2], [17, 22], [-17, 22]]);
    pen.beginPath(); pen.moveTo(-17, 2); pen.lineTo(0, 14); pen.lineTo(17, 2); pen.stroke();
  },
  lighthouse(pen) {
    shape(pen, '#ffe27a', [[4, -30], [44, -44], [44, -16]]);
    shape(pen, '#ffffff', [[-15, 36], [-9, -20], [9, -20], [15, 36]]);
    shape(pen, INK.red, [[-14, 24], [-12, 10], [12, 10], [14, 24]]);
    shape(pen, INK.red, [[-11, -2], [-9.5, -14], [9.5, -14], [11, -2]]);
    shape(pen, '#ffc531', [[-8, -20], [-8, -33], [8, -33], [8, -20]]);
    shape(pen, INK.red, [[-12, -32], [0, -46], [12, -32]]);
  },
  windmill(pen) {
    shape(pen, '#fff2d2', [[-17, 36], [-10, -8], [10, -8], [17, 36]]);
    disc(pen, '#f0a92a', 0, -10, 12);
    pen.save(); pen.translate(0, -10); pen.rotate(0.45);
    for (let arm = 0; arm < 4; arm += 1) { shape(pen, arm % 2 ? '#ffffff' : '#ff8a3c', [[-2, -4], [-2, -38], [11, -38], [11, -9]]); pen.rotate(Math.PI / 2); }
    pen.restore(); disc(pen, INK.navy, 0, -10, 3);
  },
  arch(pen) {
    pen.fillStyle = '#e0703f'; pen.beginPath(); pen.moveTo(-36, 34); pen.lineTo(-36, 2); pen.bezierCurveTo(-34, -46, 34, -46, 36, 2); pen.lineTo(36, 34); pen.lineTo(17, 34); pen.lineTo(17, 6);
    pen.bezierCurveTo(16, -17, -16, -17, -17, 6); pen.lineTo(-17, 34); pen.closePath(); pen.fill(); pen.stroke();
  },
  oak(pen) {
    shape(pen, '#8a5a34', [[-13, 38], [-8, 4], [8, 4], [13, 38]]);
    for (const [x, y, r] of [[-20, -4, 17], [20, -4, 17], [0, -20, 21], [0, 0, 15]]) disc(pen, '#4fae3e', x, y, r);
    disc(pen, '#ffcf5a', 0, 26, 6);
  },
  ember(pen) {
    disc(pen, '#fff1ea', 8, -38, 9); disc(pen, '#fff1ea', 20, -46, 7);
    shape(pen, '#8a4860', [[-42, 36], [-12, -24], [12, -24], [42, 36]]);
    shape(pen, '#ff7a2a', [[-12, -24], [12, -24], [9, -6], [3, -14], [-2, 6], [-7, -10]]);
  },
  house(pen) {
    shape(pen, '#ffe9c7', [[-20, 26], [-20, -4], [20, -4], [20, 26]]);
    shape(pen, '#2f7f98', [[-27, -2], [0, -28], [27, -2]]);
  },
  stone(pen) {
    shape(pen, '#8d93a8', [[-16, 28], [-12, -24], [0, -32], [12, -24], [16, 28]]);
    shape(pen, '#7dfff0', [[-7, -14], [7, -14], [7, 4], [-7, 4]]);
  },
};

export function drawPlaceIcon(pen, id, x, y, size) {
  const picture = PICTURES[id] ?? PICTURES.house;
  pen.save();
  pen.translate(x, y);
  pen.scale(size / 84, size / 84);
  pen.lineWidth = 4.5;
  pen.lineJoin = 'round';
  pen.strokeStyle = INK.navy;
  picture(pen);
  pen.restore();
}

/** A perforated postage stamp; unfound ones are just a dotted outline. */
export function drawStamp(canvas, entry, found) {
  const pen = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
  pen.clearRect(0, 0, w, h);
  if (!found) {
    pen.strokeStyle = 'rgba(23,48,79,.38)'; pen.lineWidth = 3; pen.setLineDash([7, 6]); pen.strokeRect(5, 5, w - 10, h - 10); pen.setLineDash([]);
    pen.fillStyle = 'rgba(23,48,79,.3)'; pen.font = `900 ${h * 0.4}px "Trebuchet MS", sans-serif`; pen.textAlign = 'center'; pen.fillText('?', w / 2, h * 0.64);
    return;
  }
  pen.fillStyle = '#ffffff'; pen.fillRect(4, 4, w - 8, h - 8);
  pen.globalCompositeOperation = 'destination-out';
  for (let step = 0; step <= 8; step += 1) for (const [x, y] of [[4 + ((w - 8) * step) / 8, 4], [4 + ((w - 8) * step) / 8, h - 4], [4, 4 + ((h - 8) * step) / 8], [w - 4, 4 + ((h - 8) * step) / 8]]) { pen.beginPath(); pen.arc(x, y, w * 0.032, 0, 7); pen.fill(); }
  pen.globalCompositeOperation = 'source-over';
  const sky = pen.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#59b8e8'); sky.addColorStop(0.62, '#ffe3a8'); sky.addColorStop(0.63, entry.color ?? '#3a9a8a'); sky.addColorStop(1, entry.color ?? '#2a7f86');
  pen.fillStyle = sky; pen.fillRect(w * 0.12, h * 0.1, w * 0.76, h * 0.8);
  drawPlaceIcon(pen, entry.color ? entry.id : 'stone', w / 2, h * 0.5, w * 0.66);
}
