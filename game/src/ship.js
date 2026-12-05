// Ship physics: thrust, drift, braking, gravity wells, asteroid scrapes and fuel burn.
import { MISSION, SHIP_TUNING, clamp } from './config.js';

export function createShip() {
  return {
    x: 0, y: 260, vx: 0, vy: 0, angle: -Math.PI / 2,
    thrusting: false, boosting: false, braking: false,
    trail: [], particles: [], scanPulse: -1, scanCooldown: 0,
    scrapeCooldown: 0, gravityPull: 0,
  };
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

function spawnExhaust(state, strength) {
  const ship = state.ship;
  const back = ship.angle + Math.PI;
  for (let i = 0; i < 3; i += 1) {
    const spread = (state.random.next() - 0.5) * 0.5;
    const speed = 130 + state.random.next() * 150 * strength;
    ship.particles.push({
      x: ship.x + Math.cos(back) * 20,
      y: ship.y + Math.sin(back) * 20,
      vx: ship.vx * 0.35 + Math.cos(back + spread) * speed,
      vy: ship.vy * 0.35 + Math.sin(back + spread) * speed,
      life: 0.55 + state.random.next() * 0.5,
      maxLife: 1.05,
      size: 2 + state.random.next() * 4 * strength,
      hue: state.random.chance(0.25) ? '255,198,92' : '110,230,255',
    });
  }
  if (ship.particles.length > 420) ship.particles.splice(0, ship.particles.length - 420);
}

export function updateShip(state, input, dt) {
  const ship = state.ship;
  const hasFuel = state.fuel > 0;
  ship.thrusting = false;
  ship.boosting = false;
  ship.braking = false;
  if (input.down('a', 'arrowleft')) ship.angle -= SHIP_TUNING.turnRate * dt;
  if (input.down('d', 'arrowright')) ship.angle += SHIP_TUNING.turnRate * dt;
  let thrustX = 0;
  let thrustY = 0;
  let burn = 0;
  if (hasFuel && input.down('w', 'arrowup')) {
    const boost = input.down('shift');
    const power = boost ? SHIP_TUNING.boostThrust : SHIP_TUNING.thrust;
    thrustX += Math.cos(ship.angle) * power;
    thrustY += Math.sin(ship.angle) * power;
    burn += boost ? SHIP_TUNING.boostFuelPerSecond : SHIP_TUNING.fuelPerSecond;
    ship.thrusting = true;
    ship.boosting = boost;
  }
  if (hasFuel && input.mouseDown && state.screen === 'play' && !state.chartOpen && !state.landing) {
    const worldMouseX = state.camera.x + (input.mouseX - 640) / state.camera.zoom;
    const worldMouseY = state.camera.y + (input.mouseY - 360) / state.camera.zoom;
    const wanted = Math.atan2(worldMouseY - ship.y, worldMouseX - ship.x);
    let turn = wanted - ship.angle;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    ship.angle += clamp(turn, -SHIP_TUNING.turnRate * dt, SHIP_TUNING.turnRate * dt);
    thrustX += Math.cos(ship.angle) * SHIP_TUNING.thrust;
    thrustY += Math.sin(ship.angle) * SHIP_TUNING.thrust;
    burn += SHIP_TUNING.fuelPerSecond;
    ship.thrusting = true;
  }
  if (hasFuel && input.down('s', 'arrowdown')) {
    thrustX -= Math.cos(ship.angle) * SHIP_TUNING.reverseThrust;
    thrustY -= Math.sin(ship.angle) * SHIP_TUNING.reverseThrust;
    burn += SHIP_TUNING.brakeFuelPerSecond;
    ship.braking = true;
  }
  if (hasFuel && input.down('x')) {
    const speed = shipSpeed(ship);
    if (speed > 4) {
      const brake = Math.min(speed, 190 * dt);
      ship.vx -= (ship.vx / speed) * brake;
      ship.vy -= (ship.vy / speed) * brake;
      burn += SHIP_TUNING.brakeFuelPerSecond;
      ship.braking = true;
    }
  }
  ship.vx += thrustX * dt;
  ship.vy += thrustY * dt;
  // Gravity: gentle, readable wells that bend a route without trapping the ship.
  ship.gravityPull = 0;
  for (const body of state.galaxy.bodies) {
    if (!body.gravity) continue;
    const dx = body.x - ship.x;
    const dy = body.y - ship.y;
    const distSq = dx * dx + dy * dy;
    const reach = body.radius * 6.5;
    if (distSq > reach * reach || distSq < 1) continue;
    const dist = Math.sqrt(distSq);
    const pull = Math.min(95, body.gravity / Math.max(distSq, body.radius * body.radius * 0.8));
    ship.vx += (dx / dist) * pull * dt;
    ship.vy += (dy / dist) * pull * dt;
    ship.gravityPull = Math.max(ship.gravityPull, pull);
  }
  const drag = Math.exp(-SHIP_TUNING.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = shipSpeed(ship);
  if (speed > SHIP_TUNING.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP_TUNING.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP_TUNING.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  const homeDistance = Math.hypot(ship.x, ship.y);
  if (homeDistance > 5000) {
    ship.x *= 5000 / homeDistance;
    ship.y *= 5000 / homeDistance;
    state.warning = 'Edge of the charted sector — turn back.';
    state.warningTimer = 2.5;
  }
  if (burn > 0) state.fuel = Math.max(0, state.fuel - burn * dt);
  if (ship.thrusting) spawnExhaust(state, ship.boosting ? 1.6 : 1);
  for (const particle of ship.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.96;
    particle.vy *= 0.96;
    particle.life -= dt;
  }
  ship.particles = ship.particles.filter((particle) => particle.life > 0);
  ship.trail.push({ x: ship.x, y: ship.y });
  if (ship.trail.length > 900) ship.trail.shift();
  if (ship.scanCooldown > 0) ship.scanCooldown -= dt;
  if (ship.scanPulse >= 0) {
    ship.scanPulse += dt / 1.15;
    if (ship.scanPulse > 1) ship.scanPulse = -1;
  }
  if (ship.scrapeCooldown > 0) ship.scrapeCooldown -= dt;
  // Asteroid scrapes: slow down in the fields or pay in hull.
  for (const field of state.galaxy.asteroidFields) {
    if (Math.hypot(field.x - ship.x, field.y - ship.y) > field.radius + 80) continue;
    for (const rock of field.rocks) {
      const rx = field.x + rock.dx;
      const ry = field.y + rock.dy;
      if (Math.hypot(rx - ship.x, ry - ship.y) < rock.radius + 13 && ship.scrapeCooldown <= 0) {
        const impact = shipSpeed(ship);
        if (impact > 70) {
          const damage = Math.round(clamp((impact - 60) / 9, 3, 16));
          state.hull = Math.max(0, state.hull - damage);
          state.warning = 'Asteroid scrape! Hull -' + damage + '. Slow down in the rocks.';
          state.warningTimer = 3;
          state.audio.thud();
          state.shake = Math.min(14, damage);
          ship.vx *= 0.55;
          ship.vy *= 0.55;
          ship.scrapeCooldown = 1.1;
          state.log.push({ icon: '!', text: 'Scraped an asteroid field; hull -' + damage + '.', tone: 'bad' });
        }
      }
    }
  }
  return burn;
}

export function startScan(state) {
  const ship = state.ship;
  if (ship.scanCooldown > 0 || state.fuel <= 0) return [];
  ship.scanPulse = 0;
  ship.scanCooldown = MISSION.scanCooldown;
  state.fuel = Math.max(0, state.fuel - 0.6);
  const found = [];
  for (const body of state.galaxy.bodies) {
    if (body.isHome) continue;
    const d = Math.hypot(body.x - ship.x, body.y - ship.y);
    if (d <= MISSION.scanRadius && !body.scanned) {
      body.scanned = true;
      found.push(body);
    }
  }
  state.audio.scanPing();
  return found;
}
