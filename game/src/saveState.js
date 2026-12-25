// Remembers the round between visits in the browser's own storage.
const KEY = 'saltwind-post-save-1';

export function loadRound() {
  try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
}

export function saveRound({ jobs, discovery, upgrades, sky, player }) {
  try {
    localStorage.setItem(KEY, JSON.stringify({
      coins: jobs.coins, delivered: jobs.delivered, active: jobs.active, levels: upgrades.levels, hour: sky.hour,
      found: [...discovery.found], explored: [...discovery.explored].join(''), at: [player.position.x, player.position.z],
    }));
  } catch { /* Private windows may refuse storage; the round simply is not kept. */ }
}

export function restoreRound(saved, { jobs, discovery, upgrades, sky }) {
  jobs.coins = saved.coins;
  jobs.delivered = saved.delivered;
  jobs.active = saved.active;
  Object.assign(upgrades.levels, saved.levels);
  saved.found.forEach((id) => discovery.markFound(id));
  discovery.explored.set([...saved.explored].map(Number));
  sky.setHour(saved.hour);
}

export function forgetRound() {
  try { localStorage.removeItem(KEY); } catch { /* nothing kept */ }
}
