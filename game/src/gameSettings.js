// Shared constants: the size of the world, how fast things move, and the inks used across HUD and maps.
export const WORLD_HALF = 560;
export const CELL = 4;
export const GRID = (WORLD_HALF * 2) / CELL + 1;
export const ROAD_HALF_WIDTH = 4.2;
export const PATH_HALF_WIDTH = 1.5;
export const CAUSEWAY_HEIGHT = 2.6;

export const WALK = { walk: 4.4, run: 9.2, wade: 5, swim: 2.2, jump: 8.4, gravity: 24, stamina: 9 };
export const SCOOTER = { topSpeed: 17.5, offRoadSpeed: 8.5, accel: 9, brake: 20, turn: 1.9 };
export const BOAT = { topSpeed: 15, accel: 4, turn: 1.1 };

export const INK = {
  navy: '#17304f', cream: '#fff6df', red: '#f0482e', gold: '#ffc531',
  route: '#ff2f86', teal: '#13a89e', sea: '#1f9fc4',
};
/** Real seconds in one game hour. */
export const SECONDS_PER_HOUR = 42;
