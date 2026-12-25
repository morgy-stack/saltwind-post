// Paper screens: the post box (jobs and upgrades), the delivery receipt, and the stamp book.
import { HAMLETS, LANDMARKS, STAMP_STONES, findPlace } from './islandLayout.js';
import { JOB_KINDS, RECIPIENTS } from './deliveryJobs.js';
import { STAMP_TOTAL } from './discoveryLog.js';
import { drawStamp } from './mapIcons.js';
import { formatClock, formatDistance } from './hud.js';
import { UPGRADES } from './courierUpgrades.js';

const STAMPED = [...LANDMARKS, ...STAMP_STONES];
const stampStrip = () => STAMPED.map((entry) => `<canvas width="96" height="112" data-stamp="${entry.id}" title="${entry.name}"></canvas>`).join('');

function paintStamps(root, discovery) {
  for (const canvas of root.querySelectorAll('[data-stamp]')) drawStamp(canvas, STAMPED.find((entry) => entry.id === canvas.dataset.stamp), discovery.isFound(canvas.dataset.stamp));
}

export class OfficeScreens {
  constructor(root) { this.root = root; }

  close() { this.root.hidden = true; this.root.innerHTML = ''; }

  open(kind, html) {
    this.root.hidden = false;
    this.root.className = `screen ${kind}`;
    this.root.innerHTML = html;
  }

  onPress(selector, action) { for (const button of this.root.querySelectorAll(selector)) button.addEventListener('click', () => action(button.dataset)); }

  showPostBox({ place, offers, jobs, upgrades, onAccept, onBuy, onClose }) {
    const full = jobs.active.length >= jobs.capacity;
    const ticket = (job, index) => `<button class="ticket ${job.kind}" data-job="${index}" ${full ? 'disabled' : ''}><kbd>${index + 1}</kbd><em>${JOB_KINDS[job.kind].label}</em><b>${job.item}</b><span>to ${job.recipient}, ${findPlace(job.to).name}</span><p>${JOB_KINDS[job.kind].hint}</p><strong>${formatDistance(job.length)}</strong><strong>${formatClock(job.seconds)}</strong><strong class="pay">${job.pay} coins</strong></button>`;
    const shelf = UPGRADES.map((upgrade) => {
      const level = upgrades.levelOf(upgrade.id), price = upgrades.priceOf(upgrade.id);
      return `<button class="ware" data-ware="${upgrade.id}" ${price === null || price > jobs.coins ? 'disabled' : ''}><b>${upgrade.name}</b><span>${upgrade.detail}</span><i>${'●'.repeat(level)}${'○'.repeat(upgrade.prices.length - level)}</i><strong>${price === null ? 'Best there is' : `${price} coins`}</strong></button>`;
    }).join('');
    this.open('post-box', `<div class="sheet"><header><h2>${place.name}</h2><p>Satchel ${jobs.active.length}/${jobs.capacity} &nbsp; ${jobs.coins} coins</p></header>
      <h3>${full ? 'Your satchel is full. Deliver something first.' : 'Letters waiting'}</h3><div class="tickets">${offers.map(ticket).join('')}</div><h3>Courier's shelf</h3><div class="wares">${shelf}</div><button class="close" data-close>Close <kbd>T</kbd></button></div>`);
    this.onPress('[data-job]', ({ job }) => onAccept(Number(job)));
    this.onPress('[data-ware]', ({ ware }) => onBuy(ware));
    this.onPress('[data-close]', onClose);
  }

  showReceipt({ result, discovery, coins, next, onAccept, onClose }) {
    const { job } = result, place = findPlace(job.to), who = RECIPIENTS[job.to];
    const row = (label, value, detail) => `<li class="${value ? '' : 'none'}"><span>${label}<small>${detail}</small></span><b>+${value}</b></li>`;
    this.open('receipt', `<div class="sheet"><div class="postmark ${result.onTime ? '' : 'late'}">${result.onTime ? 'On time' : 'Late'}</div><h2>Delivered!</h2><p class="who"><b>${job.item}</b> to ${who.name} at ${place.name}</p><blockquote>“${who.line}”</blockquote>
      <ul class="sums">${row('Delivery fee', result.fee, job.kind === 'fragile' ? `arrived ${Math.round(job.condition * 100)}% whole` : JOB_KINDS[job.kind].label)}${row('On-time bonus', result.bonus, `${formatClock(result.used)} of ${formatClock(job.seconds)}`)}${row('Speed tip', result.tip, 'time to spare')}${result.walker ? row('Walker’s bonus', result.walker, 'no wheels used') : ''}</ul>
      <div class="total"><span>Purse ${coins}</span><b>+${result.total} coins</b></div>
      <div class="book-strip"><h3>Stamp book <b>${discovery.stamps}/${STAMP_TOTAL}</b></h3><div class="strip">${stampStrip()}</div></div>
      ${next ? `<button class="next" data-next><span><em>Next job</em><b>${next.item}</b> to ${findPlace(next.to).name}</span><strong>${next.pay} coins</strong><kbd>Enter</kbd></button>` : ''}<button class="close" data-close>Ride on <kbd>Esc</kbd></button></div>`);
    paintStamps(this.root, discovery);
    this.onPress('[data-next]', onAccept);
    this.onPress('[data-close]', onClose);
  }

  showStampBook({ discovery, onClose }) {
    const page = (title, entries, clue) => `<h3>${title}</h3><div class="stamps">${entries.map((entry) => `<figure><canvas width="96" height="112" data-stamp="${entry.id}"></canvas><figcaption>${discovery.isFound(entry.id) ? entry.short ?? entry.name : clue}</figcaption></figure>`).join('')}</div>`;
    const addresses = HAMLETS.filter((entry) => discovery.isFound(entry.id)).length;
    this.open('stamp-book', `<div class="sheet"><header><h2>Stamp book</h2><p>${discovery.stamps} of ${STAMP_TOTAL} stamps &nbsp; ${addresses} of ${HAMLETS.length} addresses</p></header>${page('Great landmarks', LANDMARKS, 'Not found')}${page('Stamp stones', STAMP_STONES, 'Look for a teal glow')}<button class="close" data-close>Close <kbd>B</kbd></button></div>`);
    paintStamps(this.root, discovery);
    this.onPress('[data-close]', onClose);
  }
}
