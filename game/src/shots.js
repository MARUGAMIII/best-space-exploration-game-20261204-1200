// Staged screenshot scenes behind ?shot=cover|chart|discovery|end&seed=1.
// Each scene sets up a real mid-survey moment with the game's own rules and state,
// then freezes the camera so the same seed always renders the same frame.
import { nearestBody } from './galaxy.js';

function sortedByHomeDistance(state) {
  return state.galaxy.bodies
    .filter((body) => !body.isHome)
    .sort((a, b) => a.homeDistance - b.homeDistance);
}

function chartNearestWorlds(state, helpers, count) {
  const worlds = sortedByHomeDistance(state);
  for (let i = 0; i < Math.min(count, worlds.length); i += 1) {
    worlds[i].scanned = true;
    worlds[i].visited = true;
    helpers.chartBody(worlds[i]);
  }
  return worlds;
}

function scanAround(state, x, y, radius) {
  for (const body of state.galaxy.bodies) {
    if (Math.hypot(body.x - x, body.y - y) < radius) body.scanned = true;
  }
}

function seedExhaust(state, count) {
  const ship = state.ship;
  const back = ship.angle + Math.PI;
  for (let i = 0; i < count; i += 1) {
    const along = i * 7 + state.random.next() * 9;
    const spread = (state.random.next() - 0.5) * (8 + i * 1.1);
    ship.particles.push({
      x: ship.x + Math.cos(back) * (22 + along) + Math.cos(back + Math.PI / 2) * spread,
      y: ship.y + Math.sin(back) * (22 + along) + Math.sin(back + Math.PI / 2) * spread,
      vx: Math.cos(back) * 90,
      vy: Math.sin(back) * 90,
      life: 0.35 + state.random.next() * 0.6,
      maxLife: 1,
      size: 2.4 + state.random.next() * 4.2,
      hue: state.random.chance(0.3) ? '255,198,92' : '110,230,255',
    });
  }
}

function buildRouteTrail(state, worlds) {
  const points = [{ x: 0, y: 300 }];
  for (const world of worlds) points.push({ x: world.x, y: world.y });
  points.push({ x: state.ship.x, y: state.ship.y });
  const trail = [];
  for (let leg = 0; leg < points.length - 1; leg += 1) {
    const from = points[leg];
    const to = points[leg + 1];
    const steps = 46;
    for (let step = 0; step < steps; step += 1) {
      const t = step / steps;
      const bend = Math.sin(t * Math.PI) * 130;
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const length = Math.hypot(dx, dy) || 1;
      trail.push({
        x: from.x + dx * t + (-dy / length) * bend,
        y: from.y + dy * t + (dx / length) * bend,
      });
    }
  }
  state.ship.trail = trail;
}

function setMidSurveyResources(state, values) {
  state.fuel = values.fuel;
  state.hull = values.hull;
  state.samples = values.samples;
  state.credits = values.credits;
  state.elapsed = values.elapsed;
  state.score = values.score;
}

export function stageShot(name, initialState, helpers) {
  helpers.beginSurvey();
  const state = helpers.getState();
  state.shotMode = true;
  state.time = 42.5;
  state.log = [];
  const worlds = sortedByHomeDistance(state);
  if (name === 'chart') {
    const charted = chartNearestWorlds(state, helpers, 8);
    scanAround(state, 0, 0, 3400);
    const anchor = charted[7];
    state.ship.x = anchor.x + 330;
    state.ship.y = anchor.y + 210;
    state.ship.angle = -0.7;
    state.ship.vx = 120;
    state.ship.vy = -70;
    buildRouteTrail(state, charted.slice(0, 8));
    state.waypoint = worlds.find((body) => body.scanned && !body.charted && body.kind === 'gas') || worlds[12];
    setMidSurveyResources(state, { fuel: 57, hull: 81, samples: 23, credits: 418, elapsed: 754, score: 4860 });
    helpers.addLog('Charted ' + charted[6].name + ' — lantern reefs below the hull (7/12).', '✦', 'gold');
    helpers.addLog('Collected 6 samples; the hold smells of rain.', '◆', 'good');
    helpers.addLog('Scan found ' + state.waypoint.name + ', a ringed giant worth the burn.', '◎', 'gold');
    helpers.addLog('Charted ' + charted[7].name + ' (8/12). Four worlds to go.', '✦', 'gold');
    helpers.addLog('Waypoint set: ' + state.waypoint.name + '. Fuel range ring looks honest.', '➤', 'good');
    state.chartOpen = true;
    state.camera.x = state.ship.x;
    state.camera.y = state.ship.y;
    state.nearest = nearestBody(state.galaxy.bodies, state.ship.x, state.ship.y);
    return state;
  }
  if (name === 'discovery') {
    const charted = chartNearestWorlds(state, helpers, 5);
    const target = worlds.find((body) => (body.kind === 'verdant' || body.kind === 'ocean') && !body.charted)
      || worlds[6];
    scanAround(state, target.x, target.y, 1500);
    state.ship.x = target.x + target.radius + 118;
    state.ship.y = target.y + target.radius * 0.72;
    state.ship.angle = Math.atan2(target.y - state.ship.y, target.x - state.ship.x);
    state.ship.vx = -18;
    state.ship.vy = -9;
    buildRouteTrail(state, charted.slice(0, 5));
    setMidSurveyResources(state, { fuel: 63, hull: 88, samples: 14, credits: 302, elapsed: 583, score: 3420 });
    helpers.addLog('Scan found ' + target.name + ' and two neighbours.', '◎', 'gold');
    helpers.addLog('Slowed to landing speed; gravity is gentle here.', '➤', 'good');
    helpers.openLanding(target);
    helpers.addLog('Samples here: ◆ ' + target.sampleValue + '. The log is filling nicely.', '◆', 'good');
    state.camera.zoom = 1.22;
    state.camera.targetZoom = 1.22;
    state.camera.x = target.x + 252;
    state.camera.y = target.y + 34;
    state.prompt = '';
    state.nearest = nearestBody(state.galaxy.bodies, state.ship.x, state.ship.y);
    return state;
  }
  if (name === 'end') {
    const charted = chartNearestWorlds(state, helpers, 12);
    scanAround(state, 0, 0, 4600);
    state.ship.x = 210;
    state.ship.y = 330;
    state.ship.angle = -2.25;
    state.ship.thrusting = true;
    buildRouteTrail(state, charted.slice(0, 12));
    seedExhaust(state, 26);
    setMidSurveyResources(state, { fuel: 34, hull: 76, samples: 31, credits: 690, elapsed: 1094, score: 8940 });
    helpers.addLog('Charted ' + charted[11].name + ' — the twelfth world (12/12).', '✦', 'gold');
    helpers.addLog('Burned for home on a third of a tank. It held.', '➤', 'good');
    helpers.addLog('Samples aboard: ◆ 31, every one named in the log.', '◆', 'good');
    helpers.addLog('Survey delivered at Lantern Anchorage.', '✦', 'gold');
    state.screen = 'end';
    state.won = true;
    state.endTitle = 'SURVEY COMPLETE';
    state.endText = 'The chart of twelve worlds is home, with ◆ 31 samples in the hold and a log worth reading aloud. Delivery bonus +1,486.';
    state.camera.zoom = 0.95;
    state.camera.targetZoom = 0.95;
    state.camera.x = 40;
    state.camera.y = 120;
    state.nearest = nearestBody(state.galaxy.bodies, state.ship.x, state.ship.y);
    return state;
  }
  // Cover: the best single frame — ship under thrust, scan ring open, a ringed giant ahead.
  const giant = worlds.find((body) => body.kind === 'gas') || worlds[4];
  const charted = [];
  for (const world of worlds) {
    if (charted.length >= 7) break;
    if (world === giant) continue;
    world.scanned = true;
    world.visited = true;
    helpers.chartBody(world);
    charted.push(world);
  }
  giant.scanned = true;
  scanAround(state, giant.x, giant.y, 1900);
  state.ship.x = giant.x - giant.radius - 300;
  state.ship.y = giant.y + giant.radius + 150;
  state.ship.angle = Math.atan2(giant.y - state.ship.y, giant.x - state.ship.x) + 0.16;
  state.ship.vx = Math.cos(state.ship.angle) * 185;
  state.ship.vy = Math.sin(state.ship.angle) * 185;
  state.ship.thrusting = true;
  state.ship.boosting = true;
  state.ship.scanPulse = 0.52;
  buildRouteTrail(state, charted.slice(0, 7));
  seedExhaust(state, 42);
  state.waypoint = giant;
  setMidSurveyResources(state, { fuel: 68, hull: 84, samples: 17, credits: 326, elapsed: 642, score: 4150 });
  helpers.addLog('Charted ' + charted[5].name + ' — glassleaf forests ringing (6/12).', '✦', 'gold');
  helpers.addLog('Collected 5 samples; sold none yet. The hold is rich.', '◆', 'good');
  helpers.addLog('Scan found ' + giant.name + ', a ringed giant with two moons.', '◎', 'gold');
  helpers.addLog('Charted ' + charted[6].name + ' (7/12). Further worlds pay more.', '✦', 'gold');
  helpers.addLog('Course set for ' + giant.name + ' — mind the gravity well.', '➤', 'good');
  state.camera.zoom = 0.9;
  state.camera.targetZoom = 0.9;
  state.camera.x = state.ship.x + 185;
  state.camera.y = state.ship.y - 165;
  state.prompt = 'Space scan · E land when slow · ' + giant.name + ' ahead';
  state.nearest = nearestBody(state.galaxy.bodies, state.ship.x, state.ship.y);
  return state;
}
