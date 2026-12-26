// The heads-up display: task card, compass of landmarks, coins and stamps, speed, stamina, prompts and toasts.
import { LANDMARKS, findPlace } from './islandLayout.js';
import { JOB_KINDS } from './deliveryJobs.js';
import { STAMP_TOTAL } from './discoveryLog.js';
import { drawPlaceIcon } from './mapIcons.js';
import { INK } from './gameSettings.js';

export const formatDistance = (metres) => (metres >= 995 ? `${(metres / 1000).toFixed(1)} km` : `${Math.max(0, Math.round(metres / 10) * 10)} m`);
export function formatClock(seconds) {
  const left = Math.max(0, Math.round(seconds));
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
}

const TRAVEL_NAMES = { foot: 'On foot', scooter: 'Post scooter', boat: 'Mail boat', kite: 'Letter kite' };

export class Hud {
  constructor(root) {
    this.root = root;
    this.parts = Object.fromEntries([...root.querySelectorAll('[data-hud]')].map((element) => [element.dataset.hud, element]));
    this.compassPen = this.parts.compass.getContext('2d');
    this.toastLeft = 0;
  }

  setVisible(visible) { this.root.hidden = !visible; }

  write(name, text) { if (this.parts[name].textContent !== text) this.parts[name].textContent = text; }

  showTask(job, route, waiting) {
    this.parts.task.classList.toggle('empty', !job);
    this.write('taskKind', job ? `${JOB_KINDS[job.kind].label} delivery${waiting > 1 ? `  (${waiting} in satchel, Tab)` : ''}` : 'Your round');
    this.write('taskItem', job ? job.item : 'Collect some post');
    this.write('taskTo', job ? `to ${job.recipient} at ${findPlace(job.to).name}` : 'Open any red post box with T');
    this.write('taskDistance', job && route ? formatDistance(route.length) : '');
    this.write('taskClock', job ? (job.remaining > 0 ? formatClock(job.remaining) : 'Late') : '');
    this.parts.taskClock.classList.toggle('hurry', Boolean(job && job.remaining < 25));
    this.parts.taskBar.style.width = job ? `${Math.max(0, (job.remaining / job.seconds) * 100)}%` : '0';
    this.write('taskRoute', job && route ? `${route.name}: ${route.via || 'just ahead'}` : '');
    this.write('taskCondition', job?.kind === 'fragile' ? `Condition ${Math.round(job.condition * 100)}%` : '');
  }

  showPurse(coins, stamps) {
    this.write('coins', String(coins));
    this.write('stamps', `${stamps}/${STAMP_TOTAL}`);
  }

  showTravel(travel, speed, stamina, roadName) {
    this.write('travel', TRAVEL_NAMES[travel]);
    this.write('speed', String(Math.round(Math.abs(speed) * 3.6)));
    this.write('surface', roadName);
    this.parts.stamina.style.width = `${travel === 'foot' ? stamina * 100 : Math.min(100, Math.abs(speed) * 4)}%`;
    this.parts.stamina.classList.toggle('speeding', travel !== 'foot');
  }

  showPrompt(text) {
    this.parts.prompt.hidden = !text || this.toastLeft > 0;
    if (text && this.parts.prompt.dataset.text !== text) { this.parts.prompt.dataset.text = text; this.parts.prompt.innerHTML = text.replace(/\[(.+?)\]/g, '<kbd>$1</kbd>'); }
  }

  /** A ribbon of bearings: every landmark in view, with its distance, so the horizon always means something. */
  drawCompass(position, yaw, discovery, goalId) {
    const pen = this.compassPen, { width, height } = this.parts.compass, spread = 1.75;
    pen.clearRect(0, 0, width, height);
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    const place = (bearing) => { const gap = Math.atan2(Math.sin(yaw - bearing), Math.cos(yaw - bearing)); return Math.abs(gap) < spread / 2 ? width / 2 + (gap / spread) * width : null; };
    ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'].forEach((name, index) => {
      const x = place((index * Math.PI) / 4);
      if (x === null) return;
      pen.fillStyle = 'rgba(255,255,255,.9)';
      pen.font = `900 ${name.length > 1 ? 22 : 32}px "Trebuchet MS", sans-serif`;
      pen.fillText(name, x, 22);
    });
    for (const landmark of [...LANDMARKS].sort((a, b) => (a.id === goalId) - (b.id === goalId))) {
      const dx = landmark.x - position.x, dz = landmark.z - position.z, x = place(Math.atan2(dx, dz)), away = Math.hypot(dx, dz);
      const isGoal = landmark.id === goalId;
      if (x === null || away < (isGoal ? 25 : 90)) continue;
      if (isGoal) { pen.fillStyle = INK.route; pen.beginPath(); pen.arc(x, 68, 35, 0, 7); pen.fill(); }
      pen.globalAlpha = discovery.isFound(landmark.id) || isGoal ? 1 : 0.75;
      drawPlaceIcon(pen, landmark.id, x, 68, 54);
      pen.globalAlpha = 1;
      pen.font = '900 22px "Trebuchet MS", sans-serif';
      pen.strokeStyle = INK.navy; pen.lineWidth = 6; pen.lineJoin = 'round';
      pen.strokeText(formatDistance(away), x, 114);
      pen.fillStyle = isGoal ? '#ffd9ea' : '#ffffff';
      pen.fillText(formatDistance(away), x, 114);
    }
  }

  toast(title, detail, iconId = null, seconds = 5) {
    this.write('toastTitle', title);
    this.write('toastDetail', detail);
    const icon = this.parts.toastIcon, pen = icon.getContext('2d');
    icon.hidden = !iconId;
    pen.clearRect(0, 0, icon.width, icon.height);
    if (iconId) drawPlaceIcon(pen, iconId, icon.width / 2, icon.height / 2 + 6, icon.width * 0.84);
    this.parts.toast.hidden = false;
    this.parts.prompt.hidden = true;
    this.toastLeft = seconds;
  }

  update(dt) {
    if (this.toastLeft > 0 && (this.toastLeft -= dt) <= 0) this.parts.toast.hidden = true;
  }
}
