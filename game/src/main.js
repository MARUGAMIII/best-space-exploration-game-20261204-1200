// STARLANTERN — Deep Survey: game state, mission flow and the main loop.
// Chart twelve worlds in a seeded sector and bring the chart home to Lantern Anchorage.
import { MISSION, VIEW, clamp } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { generateGalaxy, nearestBody } from './galaxy.js';
import { createShip, shipSpeed, startScan, updateShip } from './ship.js';
import { applyLandingChoice, discoveryFor, landingChoices } from './discoveries.js';
import {
  advanceRenderClock, drawAsteroids, drawBody, drawBodyLabels, drawShipAndEffects,
  drawSpaceBackground, drawVignette, worldToScreen,
} from './render.js';
import {
  MUTE_BUTTON, PAUSE_BUTTON, RESTART_BUTTON, START_BUTTON, drawDiscoveryLog, drawEndScreen,
  drawLandingCard, drawMinimap, drawObjectivePanel, drawPauseScreen, drawPromptAndHints,
  drawResourceRail, drawStarChart, drawTitleScreen, landingChoiceRect, pointInRect,
} from './hud.js';
import { stageShot } from './shots.js';
import { makeRandom } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const statusLine = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seed = params.get('seed') || 'lantern-1';
const shotName = params.get('shot');

function loadBestScore() {
  try {
    return Number(window.localStorage.getItem('starlantern-best') || 0) || 0;
  } catch (error) {
    return 0;
  }
}
function saveBestScore(score) {
  try {
    window.localStorage.setItem('starlantern-best', String(Math.round(score)));
  } catch (error) {
    // A private window may refuse storage; the survey still flies.
  }
}

function createState() {
  const galaxy = generateGalaxy(seed);
  return {
    seed,
    random: makeRandom(seed + ':flight'),
    galaxy,
    ship: createShip(),
    camera: { x: 0, y: 120, zoom: 0.92, targetZoom: 0.92 },
    input: createInput(canvas),
    audio: createAudio(),
    screen: 'title',
    paused: false,
    chartOpen: false,
    landing: null,
    fuel: MISSION.startFuel,
    hull: MISSION.startHull,
    samples: 0,
    credits: MISSION.startCredits,
    pendingCredits: 0,
    score: 0,
    chartedCount: 0,
    elapsed: 0,
    time: 0,
    log: [],
    waypoint: null,
    nearest: null,
    prompt: '',
    warning: '',
    warningTimer: 0,
    shake: 0,
    won: false,
    endTitle: '',
    endText: '',
    bestScore: loadBestScore(),
    shotMode: false,
    furthestTier: 0,
    visits: {},
  };
}

let state = createState();

function addLog(text, icon, tone) {
  state.log.push({ text, icon: icon || '✦', tone: tone || 'good' });
  if (state.log.length > 60) state.log.shift();
  statusLine.textContent = text;
}

function chartBody(body) {
  if (body.isHome || body.charted) return false;
  body.charted = true;
  body.scanned = true;
  state.chartedCount += 1;
  state.pendingCredits += body.creditValue;
  state.score += 150 + body.creditValue * 2 + body.tier * 90;
  return true;
}

function beginSurvey() {
  const audio = state.audio;
  const input = state.input;
  const bestScore = state.bestScore;
  state = createState();
  state.audio = audio;
  state.input = input;
  state.bestScore = bestScore;
  state.screen = 'play';
  state.ship.x = 0;
  state.ship.y = 300;
  state.ship.angle = -Math.PI / 2;
  state.camera.x = 0;
  state.camera.y = 150;
  addLog('Undocked from Lantern Anchorage. Twelve worlds to chart.', '✦', 'gold');
  addLog('Press Space to scan: the ping names what it finds.', '◎', 'good');
  state.audio.unlock();
  state.audio.dock();
}

function openLanding(body) {
  const visitNumber = (state.visits[body.id] || 0) + 1;
  state.visits[body.id] = visitNumber;
  body.visited = true;
  const firstChart = chartBody(body);
  const finding = discoveryFor(body, visitNumber);
  if (body.isHome && state.chartedCount >= MISSION.worldsToChart) {
    finishSurvey(true);
    return;
  }
  let note;
  if (body.isHome) {
    note = 'Home dock. Chart ' + (MISSION.worldsToChart - state.chartedCount) + ' more worlds, then return here to deliver the survey.';
  } else if (firstChart) {
    note = 'First charting: +' + body.creditValue + ' credits held for delivery. Samples here are worth ' + body.sampleValue + ' ◆. Choose one action, then lift off.';
  } else {
    note = 'Already charted. One action, then lift off. Samples here: ' + body.sampleValue + ' ◆.';
  }
  state.landing = { body, finding, choices: landingChoices(body, state), note };
  state.ship.vx *= 0.2;
  state.ship.vy *= 0.2;
  if (firstChart) {
    addLog('Charted ' + body.name + ' — ' + finding.title.toLowerCase() + ' (' + state.chartedCount + '/' + MISSION.worldsToChart + ').', '✦', 'gold');
    state.audio.discoveryChord();
  } else {
    addLog((body.kind === 'station' ? 'Docked at ' : 'Landed on ') + body.name + '.', '⬢', 'good');
    state.audio.dock();
  }
  if (state.waypoint === body) state.waypoint = null;
}

function chooseLanding(index) {
  const landing = state.landing;
  if (!landing || index < 0 || index >= landing.choices.length) return;
  const choice = landing.choices[index];
  const line = applyLandingChoice(choice.id, landing.body, state);
  addLog(line, choice.id === 'sample' ? '◆' : '✦', line.includes('Not enough') ? 'bad' : 'good');
  state.audio.collect();
  if (landing.body.kind === 'station' && choice.id !== 'leave') {
    landing.choices = landingChoices(landing.body, state);
    landing.note = 'Dock services ready. Fuel ' + Math.round(state.fuel) + ' · hull ' + Math.round(state.hull) + ' · samples ◆ ' + state.samples + '.';
    return;
  }
  state.landing = null;
  if (state.chartedCount >= MISSION.worldsToChart) {
    state.warning = 'Chart complete — return to Lantern Anchorage and dock (E).';
    state.warningTimer = 4;
    state.waypoint = state.galaxy.home;
  }
}

function finishSurvey(won, title, text) {
  state.screen = 'end';
  state.won = won;
  state.landing = null;
  state.chartOpen = false;
  if (won) {
    const bonus = Math.round(state.fuel * 6 + state.hull * 5 + state.samples * 40 + state.pendingCredits);
    state.credits += state.pendingCredits;
    state.score += bonus;
    state.endTitle = 'SURVEY COMPLETE';
    state.endText = 'The chart of twelve worlds is home, with ◆ ' + state.samples + ' samples in the hold and a log worth reading aloud. Delivery bonus +' + bonus + '.';
    addLog('Survey delivered at Lantern Anchorage. Bonus +' + bonus + '.', '✦', 'gold');
    state.audio.fanfare();
  } else {
    state.endTitle = title || 'STRANDED';
    state.endText = text || 'The lantern goes dark.';
    state.audio.warning();
  }
  if (state.score > state.bestScore) {
    state.bestScore = Math.round(state.score);
    saveBestScore(state.bestScore);
  }
}

function handleScan() {
  const found = startScan(state);
  if (found.length === 0) {
    if (state.ship.scanCooldown <= 0.1) addLog('Scan answered: nothing new within 980 km.', '◎', 'good');
    return;
  }
  state.score += found.length * 30;
  const names = found.slice(0, 3).map((body) => body.name).join(', ');
  addLog('Scan found ' + found.length + (found.length === 1 ? ' world: ' : ' worlds: ') + names + (found.length > 3 ? '…' : '.'), '◎', 'gold');
  if (!state.waypoint) state.waypoint = found[0];
}

function updatePrompt() {
  state.prompt = '';
  const near = state.nearest;
  if (!near || !near.body || state.landing || state.chartOpen) return;
  const body = near.body;
  if (near.surfaceDistance <= MISSION.landRange) {
    const speed = shipSpeed(state.ship);
    if (speed <= MISSION.landMaxSpeed) {
      state.prompt = 'E — ' + (body.kind === 'station' ? 'Dock at ' : 'Land on ') + (body.scanned ? body.name : 'the unknown signal');
    } else {
      state.prompt = 'Too fast to land on ' + (body.scanned ? body.name : 'that signal') + ' — brake with X (speed ' + Math.round(speed) + ')';
    }
  }
}

function tryLand() {
  const near = state.nearest;
  if (!near || !near.body) return;
  if (near.surfaceDistance > MISSION.landRange) {
    state.warning = 'Nothing in landing range. Fly closer, then press E.';
    state.warningTimer = 2.2;
    return;
  }
  if (shipSpeed(state.ship) > MISSION.landMaxSpeed) {
    state.warning = 'Too fast to land — brake with X first.';
    state.warningTimer = 2.2;
    state.audio.warning();
    return;
  }
  openLanding(near.body);
}

function chartClickWaypoint() {
  const cx = 520;
  const cy = 398;
  const scale = 252 / 4600;
  let best = null;
  let bestDistance = 26;
  for (const body of state.galaxy.bodies) {
    if (!body.scanned && !body.isHome) continue;
    const d = Math.hypot(cx + body.x * scale - state.input.mouseX, cy + body.y * scale - state.input.mouseY);
    if (d < bestDistance) { bestDistance = d; best = body; }
  }
  if (best) {
    state.waypoint = best;
    addLog('Waypoint set: ' + best.name + '.', '➤', 'gold');
    state.audio.collect();
  }
}

function worldClickWaypoint() {
  const worldX = state.camera.x + (state.input.mouseX - VIEW.width / 2) / state.camera.zoom;
  const worldY = state.camera.y + (state.input.mouseY - VIEW.height / 2) / state.camera.zoom;
  for (const body of state.galaxy.bodies) {
    if (!body.scanned && !body.isHome) continue;
    if (Math.hypot(body.x - worldX, body.y - worldY) <= body.radius + 46) {
      state.waypoint = body;
      addLog('Waypoint set: ' + body.name + '.', '➤', 'gold');
      return true;
    }
  }
  return false;
}

function updatePlay(dt) {
  const input = state.input;
  if (input.hit('0')) {
    const muted = state.audio.toggleMute();
    state.warning = muted ? 'Sound muted.' : 'Sound on.';
    state.warningTimer = 1.6;
  }
  if (input.clicked && pointInRect(input.mouseX, input.mouseY, MUTE_BUTTON)) state.audio.toggleMute();
  if (input.hit('p', 'escape') || (input.clicked && pointInRect(input.mouseX, input.mouseY, PAUSE_BUTTON))) {
    if (state.chartOpen && input.hit('escape')) state.chartOpen = false;
    else state.paused = !state.paused;
  }
  if (state.paused) return;
  if (input.hit('r')) { beginSurvey(); return; }
  if (input.hit('m', 'tab')) state.chartOpen = !state.chartOpen;
  if (state.chartOpen) {
    if (input.clicked) chartClickWaypoint();
    return;
  }
  if (state.landing) {
    for (let i = 0; i < state.landing.choices.length; i += 1) {
      if (input.hit(String(i + 1))) chooseLanding(i);
      if (input.clicked && pointInRect(input.mouseX, input.mouseY, landingChoiceRect(i))) chooseLanding(i);
    }
    if (input.hit('escape')) state.landing = null;
    return;
  }
  if (input.wheelDelta !== 0) {
    state.camera.targetZoom = clamp(state.camera.targetZoom - input.wheelDelta * 0.09, 0.52, 1.45);
  }
  if (input.clicked) worldClickWaypoint();
  if (input.hit(' ', 'f')) handleScan();
  if (input.hit('e', 'enter')) tryLand();
  if (input.hit('c')) state.waypoint = null;
  state.elapsed += dt;
  updateShip(state, input, dt);
  state.nearest = nearestBody(state.galaxy.bodies, state.ship.x, state.ship.y);
  // Hazard weather close to a dangerous world worries the hull.
  const near = state.nearest;
  if (near.body && near.body.hazard && near.surfaceDistance < 130) {
    state.hull = Math.max(0, state.hull - dt * (1.2 + near.body.tier));
    if (state.warningTimer <= 0) {
      state.warning = near.body.hazard + ' around ' + near.body.name + ' is worrying the hull.';
      state.warningTimer = 2.4;
    }
  }
  const tier = Math.min(3, Math.floor(Math.hypot(state.ship.x, state.ship.y) / 1250));
  if (tier > state.furthestTier) {
    state.furthestTier = tier;
    const names = ['the inner reach', 'the middle dark', 'the far verge', 'the edge of the chart'];
    addLog('Crossed into ' + names[tier] + ' — richer worlds, longer way home.', '➤', 'gold');
    state.score += 100 * tier;
  }
  if (state.fuel <= 18 && state.warningTimer <= 0) {
    state.warning = 'Fuel low (' + Math.round(state.fuel) + '). Ice worlds, derelicts and waystations refill you.';
    state.warningTimer = 3.2;
  }
  updatePrompt();
  if (state.hull <= 0) {
    finishSurvey(false, 'HULL BREACHED', 'The Pale Lantern breaks up with ' + state.chartedCount + ' worlds charted. The log, at least, was beautiful.');
  } else if (state.fuel <= 0 && shipSpeed(state.ship) < 18) {
    finishSurvey(false, 'STRANDED', 'The tank is dry and the drift has stopped, ' + state.chartedCount + ' worlds charted. Somewhere out there, the lantern still blinks.');
  }
}

function updateCamera(dt) {
  if (state.shotMode) return;
  const lead = 0.55;
  const targetX = state.ship.x + state.ship.vx * lead;
  const targetY = state.ship.y + state.ship.vy * lead;
  const blend = 1 - Math.exp(-dt * 3.2);
  state.camera.x += (targetX - state.camera.x) * blend;
  state.camera.y += (targetY - state.camera.y) * blend;
  state.camera.zoom += (state.camera.targetZoom - state.camera.zoom) * (1 - Math.exp(-dt * 5));
}

function draw() {
  advanceRenderClock(state.time);
  ctx.save();
  if (state.shake > 0.2) {
    ctx.translate((state.random.next() - 0.5) * state.shake, (state.random.next() - 0.5) * state.shake);
  }
  drawSpaceBackground(ctx, state);
  drawAsteroids(ctx, state);
  const sorted = [...state.galaxy.bodies].sort((a, b) => b.radius - a.radius);
  for (const body of sorted) drawBody(ctx, state, body);
  if (state.screen === 'play' && !state.chartOpen) drawBodyLabels(ctx, state);
  drawShipAndEffects(ctx, state);
  ctx.restore();
  drawVignette(ctx);
  if (state.screen === 'title') {
    drawTitleScreen(ctx, state);
    return;
  }
  if (state.chartOpen) drawStarChart(ctx, state);
  if (state.screen === 'end') drawEndScreen(ctx, state);
  drawResourceRail(ctx, state);
  if (!state.chartOpen && !state.landing && state.screen === 'play') drawObjectivePanel(ctx, state);
  if (!state.chartOpen) drawDiscoveryLog(ctx, state);
  if (!state.chartOpen && !state.landing && state.screen === 'play') drawMinimap(ctx, state);
  if (state.screen === 'play' && !state.chartOpen) drawPromptAndHints(ctx, state);
  if (state.landing) drawLandingCard(ctx, state);
  if (state.paused) drawPauseScreen(ctx, state);
}

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  state.time += dt;
  if (state.warningTimer > 0) state.warningTimer -= dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 26);
  if (!state.shotMode) {
    if (state.screen === 'title') {
      state.ship.angle = -Math.PI / 2 + Math.sin(state.time * 0.4) * 0.12;
      state.ship.thrusting = true;
      state.camera.x = 430 + Math.sin(state.time * 0.08) * 36;
      state.camera.y = 255 + Math.cos(state.time * 0.06) * 26;
      if (state.input.hit('enter', ' ') || (state.input.clicked && pointInRect(state.input.mouseX, state.input.mouseY, START_BUTTON))) {
        beginSurvey();
      }
    } else if (state.screen === 'play') {
      updatePlay(dt);
    } else if (state.screen === 'end') {
      if (state.input.hit('r', 'enter') || (state.input.clicked && pointInRect(state.input.mouseX, state.input.mouseY, RESTART_BUTTON))) {
        beginSurvey();
      }
    }
    updateCamera(dt);
    if (!state.nearest) state.nearest = nearestBody(state.galaxy.bodies, state.ship.x, state.ship.y);
  }
  draw();
  state.input.endFrame();
  window.requestAnimationFrame(frame);
}

if (shotName) {
  state = stageShot(shotName, state, {
    beginSurvey, openLanding, chartBody, addLog, getState: () => state,
  });
}
window.requestAnimationFrame(frame);
