// What coins are for: a quicker scooter, a bigger satchel, better boots and a softer parcel box.
export const UPGRADES = [
  { id: 'engine', name: 'Tuned engine', detail: 'Faster scooter on roads', prices: [60, 120, 220] },
  { id: 'satchel', name: 'Bigger satchel', detail: 'Carry one more job', prices: [80, 180] },
  { id: 'boots', name: 'Springy boots', detail: 'Sprint for longer', prices: [45, 110] },
  { id: 'padding', name: 'Wool padding', detail: 'Fragile post takes less harm', prices: [70, 150] },
];

export class CourierUpgrades {
  constructor() { this.levels = { engine: 0, satchel: 0, boots: 0, padding: 0 }; }

  levelOf(id) { return this.levels[id]; }
  priceOf(id) { return UPGRADES.find((upgrade) => upgrade.id === id).prices[this.levels[id]] ?? null; }

  buy(id, jobs) {
    const price = this.priceOf(id);
    if (price === null || price > jobs.coins) return false;
    jobs.coins -= price;
    this.levels[id] += 1;
    return true;
  }

  /** Fit everything bought so far. */
  applyTo({ scooter, player, jobs }) {
    scooter.boost = 1 + this.levels.engine * 0.14;
    player.staminaSize = 1 + this.levels.boots * 0.6;
    jobs.capacity = 2 + this.levels.satchel;
  }

  softenKnock(force) { return force * (1 - this.levels.padding * 0.3); }
}
