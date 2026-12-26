// Plays the real game in headless Chrome: keyboard events drive Wren along the route, and each scenario checks
// what a player would see. Usage: node tools/playtest.mjs <port>  (needs playwright-core; CHROME names the browser)
import { createRequire } from 'node:module';
const { chromium } = createRequire(`${process.env.PLAYWRIGHT_DIR ?? process.cwd()}/`)('playwright-core');
const url = `http://localhost:${process.argv[2] ?? 8080}/`;
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const failures = [];
const check = (name, passed, detail = '') => { console.log(`${passed ? 'ok  ' : 'FAIL'} ${name} ${detail}`); if (!passed) failures.push(name); };

/** Runs in the page: follow the route with W/A/D/Shift until `until` holds, stepping the rules at 30 Hz. */
function installPilot() {
  const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code }));
  window.hold = (code, down) => key(down ? 'keydown' : 'keyup', code);
  window.steerTo = (x, z) => {
    const g = window.saltwind, p = g.travel.position, want = Math.atan2(x - p.x, z - p.z);
    if (g.travel.mode === 'foot') { g.cameraRig.yaw = want; hold('KeyW', true); hold('ShiftLeft', true); return; }
    const gap = Math.atan2(Math.sin(want - g.travel.yaw), Math.cos(want - g.travel.yaw));
    hold('KeyW', Math.abs(gap) < 0.6 || g.travel.speed < 5); hold('KeyA', gap > 0.08); hold('KeyD', gap < -0.08);
  };
  window.pilot = (seconds, stop) => {
    const g = window.saltwind;
    let t = 0;
    for (; t < seconds && !stop(g); t += 1 / 30) {
      // The rules run every step; the canvases only need painting now and then.
      if (Math.round(t * 30) % 15 === 0) delete g.refreshHud; else g.refreshHud = () => {};
      const pts = g.route?.points, p = g.travel.position;
      if (pts) { const ahead = pts.find((q, i) => i && Math.hypot(q.x - p.x, q.z - p.z) > (g.travel.mode === 'foot' ? 5 : 10)) ?? pts[pts.length - 1]; steerTo(ahead.x, ahead.z); }
      g.update(1 / 30); g.controls.endFrame();
    }
    delete g.refreshHud;
    for (const code of ['KeyW', 'KeyA', 'KeyD', 'ShiftLeft']) hold(code, false);
    return { t: Math.round(t), mode: g.mode, x: Math.round(g.travel.position.x), z: Math.round(g.travel.position.z), y: +g.travel.position.y.toFixed(1), coins: g.jobs.coins };
  };
  window.stand = (place) => { const g = window.saltwind; g.travel.jumpTo(place.x, place.z, 0); g.replan(); };
}

async function play(name, scenario) {
  const began = Date.now();
  const page = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage(), errors = [], outside = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('request', (request) => { if (!request.url().startsWith(url) && !request.url().startsWith('data:')) outside.push(request.url()); });
  await page.goto(url);
  await page.waitForFunction(() => window.saltwind, null, { timeout: 60000 });
  await page.evaluate(installPilot);
  await page.click('#start');
  await page.waitForFunction(() => window.saltwind.mode === 'play');
  try { await scenario(page); } catch (error) { check(`${name} ran`, false, error.message); }
  check(`${name}: no console errors`, !errors.length, errors.join(' | '));
  check(`${name}: nothing loaded from outside`, !outside.length, outside.join(' '));
  await page.context().close();
  console.log(`     ${name} took ${((Date.now() - began) / 1000).toFixed(1)} s`);
}

const press = async (page, key, wait) => { await page.keyboard.press(key); if (wait) await page.waitForFunction(wait, null, { timeout: 15000 }); };

await Promise.all([
  play('scooter round', async (page) => {
    await page.evaluate(() => { const { scooter } = window.saltwind.world; window.saltwind.world.player.placeAt(scooter.position.x - 2.5, scooter.position.z, 0); });
    await press(page, 'f', () => window.saltwind.travel.mode === 'scooter');
    const ride = await page.evaluate(() => pilot(150, (g) => g.mode === 'paper'));
    check('scooter delivery to the windmill', ride.mode === 'paper', JSON.stringify(ride));
    check('receipt shows', await page.locator('.receipt h2').innerText() === 'Delivered!');
    await press(page, 'Enter', () => window.saltwind.mode === 'play' && window.saltwind.jobs.current);
    const next = await page.evaluate(() => pilot(240, (g) => g.mode === 'paper'));
    check('second delivery from the receipt', next.mode === 'paper', JSON.stringify(next));
    await press(page, 'Escape', () => window.saltwind.mode === 'play');
  }),
  play('shoal walk', async (page) => {
    const shoal = await page.evaluate(() => { const g = saltwind; g.jobs.active = [g.jobs.createJob('shoal', 'oak', 'standard')]; stand({ x: -146, z: 282 }); hold('KeyR', true); g.update(0.01); g.controls.endFrame(); hold('KeyR', false); return { via: g.route.via, ...pilot(150, (game) => game.mode === 'paper') }; });
    check('foot shortcut over the shoal', shoal.mode === 'paper' && /Shoal/.test(shoal.via), JSON.stringify(shoal));
  }),
  play('rope bridges', async (page) => {
    const bridge = await page.evaluate(() => { const g = saltwind; g.preferShortcut = true; g.jobs.active = [g.jobs.createJob('heather', 'oak', 'express')]; stand({ x: -206, z: -342 }); let low = 99; const out = pilot(150, (game) => { if (game.route?.points.length && game.travel.position.z > -290 && game.travel.position.z < -135) low = Math.min(low, game.travel.position.y); return game.mode === 'paper'; }); return { low, remaining: Math.round(g.jobs.delivered), ...out }; });
    check('rope bridges hold, Heather Cottage to the oak', bridge.mode === 'paper' && bridge.low > 4, JSON.stringify(bridge));
  }),
  play('volcano climb', async (page) => {
    const peak = await page.evaluate(() => { const g = saltwind; g.jobs.active = [g.jobs.createJob('post', 'ember', 'standard')]; stand({ x: 60, z: 80 }); return pilot(200, (game) => game.mode === 'paper'); });
    check('Rim Trail reaches Ember Peak', peak.mode === 'paper', JSON.stringify(peak));
  }),
  play('window sizes', async (page) => {
    const toasts = [['Good morning, Wren!', 'Mira needs her seeds. Follow the pink route.', 'windmill'], ['Landmark found: Gullwatch Lighthouse', 'Fast travel unlocked. New stamp, +15 coins.', 'lighthouse'], ['Gullwatch Lighthouse', 'The post coach dropped you off. An hour has passed.', 'lighthouse'], ['Road route', 'Hollow Causeway + Harbour Road, 1.2 km', null]];
    for (const [width, height] of [[960, 540], [1280, 720], [1366, 768], [1920, 1080]]) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction((wide) => innerWidth === wide && document.getElementById('world').width >= wide * 0.5, width);
      const collisions = await page.evaluate((list) => list.flatMap(([title, detail, icon]) => {
        saltwind.hud.toast(title, detail, icon, 60);
        const toast = document.querySelector('.toast'), box = toast.getBoundingClientRect(), text = toast.querySelector('div');
        for (const animation of toast.getAnimations()) animation.finish();
        const at = toast.getBoundingClientRect(), hits = ['.travel', '.chart', '.task', '.purse', '.compass'].filter((name) => { const other = document.querySelector(name).getBoundingClientRect(); return at.left < other.right && at.right > other.left && at.top < other.bottom && at.bottom > other.top; });
        if (at.left < 0 || at.right > innerWidth || text.scrollWidth > text.clientWidth + 1 || !box.width) hits.push('cut off');
        return hits.map((name) => `${title} / ${name}`);
      }), toasts);
      check(`toasts keep clear at ${width}x${height}`, !collisions.length, collisions.join(', '));
    }
    const beside = await page.evaluate(() => { const g = saltwind, { scooter, player } = g.world; player.placeAt(scooter.position.x - 2.5, scooter.position.z, 0); g.whistle(); const near = document.querySelector('.toast').innerText; player.placeAt(-70, 230, 0); g.whistle(); return { near, far: document.querySelector('.toast').innerText }; });
    check('whistle wording near and far', /right here/.test(beside.near) && /[1-9]\d* m away/.test(beside.far), JSON.stringify(beside));
    await page.setViewportSize({ width: 960, height: 540 });
    if (process.env.PLAYTEST_SHOTS) { await page.evaluate(() => saltwind.hud.toast('Good morning, Wren!', 'Mira needs her seeds. Follow the pink route.', 'windmill', 60)); await page.waitForTimeout(900); await page.screenshot({ path: `${process.env.PLAYTEST_SHOTS}/small.png` }); }
  }),
  play('letter kite', async (page) => {
    await page.evaluate(() => { const g = saltwind; g.jobs.active = [g.jobs.createJob('ember', 'windmill', 'standard')]; stand({ x: -92, z: 262 }); });
    await press(page, 'g', () => window.saltwind.travel.mode === 'kite');
    const flight = await page.evaluate(() => {
      const g = saltwind, run = (seconds, act) => { for (let t = 0; t < seconds && g.travel.mode === 'kite'; t += 1 / 30) { act(); g.update(1 / 30); g.controls.endFrame(); } };
      let top = 0;
      hold('KeyA', true); hold('KeyS', true); run(25, () => { top = Math.max(top, g.world.kite.height); }); hold('KeyA', false); hold('KeyS', false);
      const from = { ...g.travel.position };
      const early = g.mode;
      run(90, () => { const { position, yaw } = g.travel, want = Math.atan2(285 - position.x, -146 - position.z), gap = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)); hold('KeyA', gap > 0.05); hold('KeyD', gap < -0.05); hold('KeyW', Math.hypot(285 - position.x, -146 - position.z) < 180); });
      hold('KeyW', false); hold('KeyA', false); hold('KeyD', false);
      return { top: Math.round(top), early, far: Math.round(Math.hypot(g.travel.position.x - from.x, g.travel.position.z - from.z)), mode: g.travel.mode, scene: g.world.player.mesh.parent === g.world.scene };
    });
    check('updraft lifts the kite', flight.top > 60, JSON.stringify(flight));
    check('kite glides far, lands and hands control back', flight.far > 250 && flight.mode === 'foot' && flight.scene);
    const drop = await page.evaluate(() => { const g = saltwind; g.travel.launchKite(); for (let i = 0; i < 20; i += 1) g.update(1 / 30); const jobs = g.jobs.active.length; g.travel.toggle(); const falling = g.travel.mode; for (let i = 0; i < 90; i += 1) g.update(1 / 30); return { jobs, falling, ground: g.world.player.onGround || g.world.player.isSwimming }; });
    check('folding in mid-air drops Wren safely', drop.falling === 'foot' && drop.ground, JSON.stringify(drop));
  }),
  play('screens and boat', async (page) => {
    await press(page, 'm', () => window.saltwind.mode === 'map');
    check('map opens', await page.locator('.map-panel h1').isVisible());
    await press(page, 'm', () => window.saltwind.mode === 'play');
    await page.evaluate(() => stand({ x: -52, z: 328 }));
    await press(page, 't', () => window.saltwind.mode === 'paper');
    await press(page, '2', () => window.saltwind.jobs.active.length === 2);
    check('second job accepted at the post box', true);
    await page.evaluate(() => { window.saltwind.jobs.coins = 200; window.saltwind.closePaper(); });
    await press(page, 't', () => window.saltwind.mode === 'paper');
    await page.click('[data-ware="engine"]');
    check('engine upgrade bought', await page.evaluate(() => saltwind.world.scooter.boost > 1.1 && saltwind.jobs.coins === 140));
    await press(page, 'Escape', () => window.saltwind.mode === 'play');
    await press(page, 'b', () => window.saltwind.mode === 'paper');
    check('stamp book opens', await page.locator('.stamp-book canvas').count() === 16);
    await press(page, 'b', () => window.saltwind.mode === 'play');
    const boat = await page.evaluate(() => { const g = saltwind; g.world.player.placeAt(-22, 431, 0); g.travel.toggle(); const sail = g.travel.mode, from = { ...g.travel.position }; hold('KeyW', true); for (let i = 0; i < 300; i += 1) { g.update(1 / 30); g.controls.endFrame(); } hold('KeyW', false); return { sail, moved: Math.round(Math.hypot(g.travel.position.x - from.x, g.travel.position.z - from.z)) }; });
    check('mail boat sails', boat.sail === 'boat' && boat.moved > 50, JSON.stringify(boat));
    const travel = await page.evaluate(() => { const g = saltwind; g.discovery.markFound('lighthouse'); g.toggleMap(); g.fastTravel({ id: 'lighthouse', name: 'x', x: -170, z: -396, stop: { x: -158, z: -380 } }); return { mode: g.mode, z: g.travel.position.z }; });
    check('fast travel lands at the lighthouse', travel.mode === 'play' && travel.z < -360, JSON.stringify(travel));
    await press(page, 'Escape', () => window.saltwind.mode === 'paused');
    await press(page, 'Escape', () => window.saltwind.mode === 'play');
    await page.evaluate(() => { const g = saltwind; g.saveIn = 0; g.update(0.01); });
    await page.reload();
    await page.waitForFunction(() => window.saltwind);
    await page.click('#continue');
    check('the round is kept after a reload', await page.evaluate(() => saltwind.discovery.isFound('lighthouse') && saltwind.jobs.active.length === 2));
  }),
]);
await browser.close();
console.log(failures.length ? `${failures.length} failed` : 'all passed');
process.exitCode = failures.length ? 1 : 0;
