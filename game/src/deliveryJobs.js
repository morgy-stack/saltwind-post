// The post round: who wants what, how long you have, what it pays, and what a safe, quick arrival is worth.
import { PLACES, findPlace } from './islandLayout.js';
import { clamp, makeRandom } from './noiseField.js';

export const RECIPIENTS = {
  post: { name: 'Odette', line: 'Back so soon? The kettle is still warm.' },
  lighthouse: { name: 'Tobin', line: 'News from below! The lamp feels brighter already.' },
  windmill: { name: 'Mira', line: 'You beat the wind here! These go in the ground today.' },
  arch: { name: 'Sable', line: 'Not a chip on it. You ride like a potter.' },
  oak: { name: 'Old Fenn', line: 'The oak heard you coming long before I did.' },
  ember: { name: 'Dr Penrow', line: 'Mind the crater! Oh, my new thermometer. Splendid.' },
  farm: { name: 'Juniper', line: 'The sheep have been watching the road all morning.' },
  baths: { name: 'Pell', line: 'Dip your feet, courier. You have earned it.' },
  heather: { name: 'Ines', line: 'I could smell the sea on this envelope.' },
  shoal: { name: 'Marlow', line: 'Dry! You brought it over dry!' },
  camp: { name: 'Rook', line: 'Post, all the way out here? You are a wonder.' },
};

const GOODS = {
  windmill: 'Seed parcel', lighthouse: 'Lamp oil', oak: 'Beeswax candles', arch: 'Blue glaze', ember: 'Glass thermometer', farm: 'Sheep bells', baths: 'Clean towels', heather: 'Love letter', shoal: 'Tide tables', camp: 'Marmalade', post: 'Reply letters',
};
/** Each kind of job rewards a different way of travelling. */
export const JOB_KINDS = {
  standard: { label: 'Standard', pay: 1, hint: 'Any route you like.' },
  express: { label: 'Express', pay: 1.6, hint: 'Tight clock. Look for a shortcut.' },
  fragile: { label: 'Fragile', pay: 1.45, hint: 'Bumps cost you. Keep to smooth roads.' },
};

export class DeliveryJobs {
  constructor(planner) {
    this.planner = planner;
    this.active = [];
    this.tracked = 0;
    this.capacity = 2;
    this.delivered = 0;
    this.coins = 0;
  }

  get current() { return this.active[this.tracked] ?? null; }

  createJob(fromId, toId, kind) {
    const from = findPlace(fromId), road = this.planner.plan(from.stop, toId, 'road'), shortcut = this.planner.plan(from.stop, toId, 'shortcut');
    const best = Math.min(road?.seconds ?? Infinity, shortcut?.seconds ?? Infinity), length = (road ?? shortcut).length;
    const seconds = Math.round((kind === 'express' ? best * 1.25 + 25 : best * 1.9 + 50) / 5) * 5;
    return { kind, from: fromId, to: toId, item: GOODS[toId], recipient: RECIPIENTS[toId].name, length, seconds, remaining: seconds, condition: 1, onWheels: false, pay: Math.round((14 + length * 0.028) * JOB_KINDS[kind].pay) };
  }

  /** Three different letters waiting at a post box; the choice changes after every delivery. */
  offersAt(placeId) {
    const random = makeRandom(this.delivered * 97 + PLACES.findIndex((place) => place.id === placeId) * 13 + 5);
    const busy = new Set(this.active.map((job) => job.to)), choices = PLACES.filter((place) => place.id !== placeId && !busy.has(place.id));
    const firstRound = this.delivered === 0 && placeId === 'post' && !busy.has('windmill');
    return ['standard', 'express', 'fragile'].map((kind, index) => {
      const pick = choices.splice(Math.floor(random() * choices.length), 1)[0];
      return this.createJob(placeId, firstRound && index === 0 ? 'windmill' : pick.id, kind);
    }).filter((job, index, all) => all.findIndex((other) => other.to === job.to) === index);
  }

  accept(job) {
    if (this.active.length >= this.capacity) return false;
    this.active.push(job);
    this.tracked = this.active.length - 1;
    return true;
  }

  trackNext() { if (this.active.length) this.tracked = (this.tracked + 1) % this.active.length; }

  update(dt, isRiding) {
    for (const job of this.active) {
      job.remaining -= dt;
      job.onWheels ||= isRiding;
    }
  }

  /** Knocks only matter to fragile parcels. Returns true when something was hurt. */
  knock(force) {
    let hurt = false;
    for (const job of this.active) {
      if (job.kind !== 'fragile' || force < 6) continue;
      job.condition = clamp(job.condition - force * 0.012, 0.2, 1);
      hurt = true;
    }
    return hurt;
  }

  jobFor(position, reach = 6.5) {
    return this.active.find((job) => { const { stop } = findPlace(job.to); return Math.hypot(stop.x - position.x, stop.z - position.z) < reach; }) ?? null;
  }

  /** Hand it over: work out fee, on-time bonus, speed tip and condition, and pay the courier. */
  complete(job) {
    const onTime = job.remaining > 0, fee = Math.round(job.pay * job.condition);
    const bonus = onTime ? Math.round(job.pay * 0.4) : 0, tip = onTime ? Math.round(job.pay * 0.6 * clamp(job.remaining / job.seconds, 0, 1)) : 0;
    // Leave the scooter behind for the whole trip and the islanders pay extra for the effort.
    const walker = job.onWheels ? 0 : Math.round(job.pay * 0.35);
    this.active.splice(this.active.indexOf(job), 1);
    this.tracked = 0;
    this.delivered += 1;
    this.coins += fee + bonus + tip + walker;
    return { job, onTime, fee, bonus, tip, walker, total: fee + bonus + tip + walker, used: job.seconds - job.remaining };
  }
}
