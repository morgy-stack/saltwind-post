// What you have found: landmarks, stamp stones, and which parts of the chart are still under cloud.
import { WORLD_HALF } from './gameSettings.js';
import { HAMLETS, LANDMARKS, PLACES, STAMP_STONES } from './islandLayout.js';

export const FOG_CELLS = 40;
const FOG_SIZE = (WORLD_HALF * 2) / FOG_CELLS;
export const STAMP_TOTAL = LANDMARKS.length + STAMP_STONES.length;

export class DiscoveryLog {
  constructor() {
    this.found = new Set();
    this.explored = new Uint8Array(FOG_CELLS * FOG_CELLS);
  }

  get stamps() { return [...LANDMARKS, ...STAMP_STONES].filter((entry) => this.found.has(entry.id)).length; }
  isFound(id) { return this.found.has(id); }

  revealAround(x, z, radius) {
    for (let row = 0; row < FOG_CELLS; row += 1) {
      for (let column = 0; column < FOG_CELLS; column += 1) {
        const cx = (column + 0.5) * FOG_SIZE - WORLD_HALF, cz = (row + 0.5) * FOG_SIZE - WORLD_HALF;
        if (Math.hypot(cx - x, cz - z) < radius) this.explored[row * FOG_CELLS + column] = 1;
      }
    }
  }

  isExplored(x, z) {
    const column = Math.floor((x + WORLD_HALF) / FOG_SIZE), row = Math.floor((z + WORLD_HALF) / FOG_SIZE);
    return this.explored[row * FOG_CELLS + column] === 1;
  }

  /** Look around: lifts the cloud nearby and returns anything found for the first time. */
  lookAround(position, isWithinReach = true) {
    this.revealAround(position.x, position.z, 78);
    const landmark = PLACES.find((place) => !this.found.has(place.id) && Math.hypot(place.stop.x - position.x, place.stop.z - position.z) < (place.sight ?? (place.id === 'ember' ? 24 : 45)));
    if (landmark) { this.markFound(landmark.id); return { ...landmark, type: HAMLETS.includes(landmark) ? 'address' : 'landmark' }; }
    const stone = STAMP_STONES.find((entry) => !this.found.has(entry.id) && Math.hypot(entry.x - position.x, entry.z - position.z) < 4.5 && isWithinReach);
    if (stone) { this.markFound(stone.id); return { ...stone, type: 'stone' }; }
    return null;
  }

  markFound(id) {
    this.found.add(id);
    const place = PLACES.find((entry) => entry.id === id);
    if (place) this.revealAround(place.x, place.z, 125);
  }
}
