// World rendering: nebula parallax, star layers, living planets, stations and the ship.
// Everything is drawn with canvas shapes; there are no image files in the game.
import { COLORS, FONT, VIEW, clamp } from './config.js';
import { WORLD_TYPES } from './galaxy.js';
import { seededFor } from './random.js';

export function worldToScreen(state, x, y) {
  return {
    x: VIEW.width / 2 + (x - state.camera.x) * state.camera.zoom,
    y: VIEW.height / 2 + (y - state.camera.y) * state.camera.zoom,
  };
}

function drawNebulae(ctx, state) {
  for (const nebula of state.galaxy.nebulae) {
    const parallax = 0.32;
    const sx = VIEW.width / 2 + (nebula.x - state.camera.x * parallax) * state.camera.zoom * 0.72;
    const sy = VIEW.height / 2 + (nebula.y - state.camera.y * parallax) * state.camera.zoom * 0.72;
    const radius = nebula.radius * state.camera.zoom * 0.72;
    if (sx < -radius || sx > VIEW.width + radius || sy < -radius || sy > VIEW.height + radius) continue;
    const random = seededFor(nebula.seed, 'nebula');
    for (let blob = 0; blob < 6; blob += 1) {
      const bx = sx + random.range(-0.45, 0.45) * radius;
      const by = sy + random.range(-0.32, 0.32) * radius;
      const br = radius * random.range(0.35, 0.62);
      const gradient = ctx.createRadialGradient(bx, by, 0, bx, by, br);
      const c = nebula.color;
      gradient.addColorStop(0, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + nebula.alpha + ')');
      gradient.addColorStop(0.6, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + nebula.alpha * 0.38 + ')');
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawStarLayer(ctx, state, parallax, count, size, alpha, salt) {
  const random = seededFor(state.seed, salt);
  const spanX = VIEW.width + 240;
  const spanY = VIEW.height + 240;
  for (let i = 0; i < count; i += 1) {
    const baseX = random.next() * spanX;
    const baseY = random.next() * spanY;
    const tint = random.next();
    const twinkle = 0.72 + 0.28 * Math.sin(state.time * (1 + tint * 2) + i * 1.7);
    let sx = (baseX - state.camera.x * parallax) % spanX;
    let sy = (baseY - state.camera.y * parallax) % spanY;
    if (sx < 0) sx += spanX;
    if (sy < 0) sy += spanY;
    sx -= 120;
    sy -= 120;
    ctx.globalAlpha = alpha * twinkle;
    ctx.fillStyle = tint > 0.82 ? '#ffe3b3' : tint > 0.62 ? '#bfe9ff' : '#ffffff';
    const r = size * (0.6 + tint * 0.8);
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    if (tint > 0.94) {
      ctx.globalAlpha = alpha * 0.5 * twinkle;
      ctx.fillRect(sx - r * 5, sy - 0.7, r * 10, 1.4);
      ctx.fillRect(sx - 0.7, sy - r * 5, 1.4, r * 10);
    }
  }
  ctx.globalAlpha = 1;
}

export function drawSpaceBackground(ctx, state) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, '#070b1e');
  gradient.addColorStop(0.55, '#04060f');
  gradient.addColorStop(1, '#0a0718');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawNebulae(ctx, state);
  drawStarLayer(ctx, state, 0.05, 150, 1.1, 0.55, 'stars-far');
  drawStarLayer(ctx, state, 0.14, 110, 1.6, 0.8, 'stars-mid');
  drawStarLayer(ctx, state, 0.3, 55, 2.3, 0.95, 'stars-near');
}

function planetSurface(ctx, body, sx, sy, radius) {
  const type = WORLD_TYPES[body.kind];
  const palette = type.palette;
  const random = seededFor(body.seed, 'surface');
  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, radius, 0, Math.PI * 2);
  ctx.clip();
  const base = ctx.createRadialGradient(sx - radius * 0.45, sy - radius * 0.5, radius * 0.1, sx, sy, radius * 1.25);
  base.addColorStop(0, palette[0]);
  base.addColorStop(0.42, palette[1]);
  base.addColorStop(0.78, palette[2]);
  base.addColorStop(1, palette[3]);
  ctx.fillStyle = base;
  ctx.fillRect(sx - radius, sy - radius, radius * 2, radius * 2);
  if (body.kind === 'gas') {
    for (let band = 0; band < 9; band += 1) {
      const by = sy - radius + (band / 9) * radius * 2 + Math.sin(stateSpin(body) + band) * 3;
      ctx.fillStyle = band % 2 ? 'rgba(255,240,214,0.34)' : 'rgba(120,70,110,0.30)';
      ctx.beginPath();
      ctx.ellipse(sx, by, radius, radius * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,122,90,0.75)';
    ctx.beginPath();
    ctx.ellipse(sx + radius * 0.34, sy + radius * 0.28, radius * 0.3, radius * 0.16, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,210,170,0.8)';
    ctx.beginPath();
    ctx.ellipse(sx + radius * 0.34, sy + radius * 0.28, radius * 0.17, radius * 0.08, -0.15, 0, Math.PI * 2);
    ctx.fill();
  } else if (body.kind === 'ocean' || body.kind === 'verdant') {
    for (let blob = 0; blob < 15; blob += 1) {
      const angle = random.range(0, Math.PI * 2);
      const dist = random.range(0, radius * 0.78);
      const bx = sx + Math.cos(angle) * dist;
      const by = sy + Math.sin(angle) * dist * 0.9;
      const br = radius * random.range(0.12, 0.34);
      ctx.fillStyle = body.kind === 'verdant'
        ? (blob % 3 ? 'rgba(24,110,62,0.72)' : 'rgba(214,190,110,0.65)')
        : (blob % 3 ? 'rgba(46,160,110,0.78)' : 'rgba(224,205,150,0.72)');
      ctx.beginPath();
      ctx.ellipse(bx, by, br, br * random.range(0.45, 0.8), random.range(0, 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.ellipse(sx, sy - radius * 0.92, radius * 0.42, radius * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (body.kind === 'desert' || body.kind === 'volcanic' || body.kind === 'ice' || body.kind === 'crystal') {
    for (let mark = 0; mark < 22; mark += 1) {
      const angle = random.range(0, Math.PI * 2);
      const dist = random.range(0, radius * 0.85);
      const bx = sx + Math.cos(angle) * dist;
      const by = sy + Math.sin(angle) * dist;
      const br = radius * random.range(0.05, 0.2);
      if (body.kind === 'volcanic' && mark % 3 === 0) {
        ctx.strokeStyle = 'rgba(255,150,60,0.95)';
        ctx.lineWidth = Math.max(1.4, radius * 0.022);
        ctx.beginPath();
        ctx.moveTo(bx - br, by);
        ctx.lineTo(bx - br * 0.2, by + br * 0.5);
        ctx.lineTo(bx + br * 0.5, by - br * 0.3);
        ctx.lineTo(bx + br, by + br * 0.4);
        ctx.stroke();
      } else if (body.kind === 'crystal') {
        ctx.fillStyle = mark % 2 ? 'rgba(255,220,255,0.75)' : 'rgba(90,50,170,0.65)';
        ctx.beginPath();
        ctx.moveTo(bx, by - br * 1.5);
        ctx.lineTo(bx + br * 0.55, by + br);
        ctx.lineTo(bx - br * 0.55, by + br);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = body.kind === 'ice' ? 'rgba(255,255,255,0.55)' : 'rgba(90,45,18,0.38)';
        ctx.beginPath();
        ctx.ellipse(bx, by, br, br * 0.55, random.range(0, 3), 0, Math.PI * 2);
        ctx.fill();
        if (body.kind !== 'ice') {
          ctx.strokeStyle = 'rgba(255,230,190,0.35)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }
    }
    if (body.kind === 'ice') {
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath();
      ctx.ellipse(sx, sy - radius * 0.9, radius * 0.5, radius * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(sx, sy + radius * 0.92, radius * 0.44, radius * 0.17, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Cloud wisps drift over every living world.
  const cloudRandom = seededFor(body.seed, 'clouds');
  ctx.fillStyle = 'rgba(255,255,255,0.30)';
  for (let cloud = 0; cloud < 8; cloud += 1) {
    const cx = sx + cloudRandom.range(-0.75, 0.75) * radius;
    const cy = sy + cloudRandom.range(-0.75, 0.75) * radius;
    ctx.beginPath();
    ctx.ellipse(cx, cy, radius * cloudRandom.range(0.22, 0.42), radius * 0.07, cloudRandom.range(-0.25, 0.25), 0, Math.PI * 2);
    ctx.fill();
  }
  // Terminator: night falls on the far side from the sector sun.
  const shade = ctx.createLinearGradient(sx - radius, sy - radius * 0.4, sx + radius, sy + radius * 0.5);
  shade.addColorStop(0, 'rgba(0,0,10,0)');
  shade.addColorStop(0.62, 'rgba(0,0,16,0.08)');
  shade.addColorStop(1, 'rgba(0,0,18,0.62)');
  ctx.fillStyle = shade;
  ctx.fillRect(sx - radius, sy - radius, radius * 2, radius * 2);
  ctx.restore();
}

let spinClock = 0;
function stateSpin(body) {
  return spinClock * body.spin * 10;
}
export function advanceRenderClock(seconds) {
  spinClock = seconds;
}

function drawRings(ctx, body, sx, sy, radius, front) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(body.ringTilt);
  const bands = [
    [1.38, 'rgba(255,226,180,0.55)', 0.1],
    [1.58, 'rgba(210,180,220,0.42)', 0.14],
    [1.84, 'rgba(255,240,210,0.30)', 0.08],
    [2.05, 'rgba(160,200,230,0.20)', 0.06],
  ];
  for (const [scale, color, width] of bands) {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, radius * width);
    ctx.beginPath();
    if (front) ctx.ellipse(0, 0, radius * scale, radius * scale * 0.34, 0, 0.08 * Math.PI, 0.92 * Math.PI);
    else ctx.ellipse(0, 0, radius * scale, radius * scale * 0.34, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStation(ctx, state, body, sx, sy, radius) {
  const time = state.time;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(Math.sin(time * 0.12 + body.seed) * 0.06);
  if (body.ringed) {
    ctx.strokeStyle = 'rgba(140,225,240,0.75)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.45, radius * 0.52, -0.24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,198,92,0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.45, radius * 0.52, -0.24, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Docking arms and habitat spokes.
  ctx.strokeStyle = '#9fc6d8';
  ctx.lineWidth = 6;
  for (let arm = 0; arm < 4; arm += 1) {
    const angle = arm * Math.PI / 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle) * radius * 1.05, Math.sin(angle) * radius * 1.05);
    ctx.stroke();
    ctx.fillStyle = '#d9eef7';
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * radius * 1.08, Math.sin(angle) * radius * 1.08, radius * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  const core = ctx.createRadialGradient(-radius * 0.25, -radius * 0.3, 2, 0, 0, radius * 0.72);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.55, '#a8c9d9');
  core.addColorStop(1, '#3d5a6e');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#57e6d9';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.24, 0, Math.PI * 2);
  ctx.fill();
  // Lit windows blink in a slow harbour rhythm.
  const random = seededFor(body.seed, 'windows');
  for (let i = 0; i < 26; i += 1) {
    const angle = random.range(0, Math.PI * 2);
    const dist = random.range(radius * 0.3, radius * 0.58);
    ctx.globalAlpha = 0.55 + 0.45 * Math.sin(time * 2 + i * 2.3);
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(Math.cos(angle) * dist - 1.6, Math.sin(angle) * dist - 1.6, 3.2, 3.2);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawDerelict(ctx, state, body, sx, sy, radius) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(0.7 + Math.sin(state.time * 0.05 + body.seed) * 0.03);
  ctx.fillStyle = '#5d6a70';
  ctx.beginPath();
  ctx.moveTo(-radius * 1.25, radius * 0.34);
  ctx.lineTo(-radius * 0.4, -radius * 0.42);
  ctx.lineTo(radius * 0.95, -radius * 0.3);
  ctx.lineTo(radius * 1.3, radius * 0.22);
  ctx.lineTo(radius * 0.25, radius * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#39454b';
  ctx.fillRect(-radius * 0.75, -radius * 0.12, radius * 1.15, radius * 0.34);
  ctx.strokeStyle = 'rgba(255,198,92,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(radius * 0.4, -radius * 0.3);
  ctx.lineTo(radius * 0.75, -radius * 0.95);
  ctx.stroke();
  if (Math.sin(state.time * 2.6 + body.seed) > 0.55) {
    ctx.fillStyle = '#ffc65c';
    ctx.beginPath();
    ctx.arc(radius * 0.75, -radius * 0.98, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#20282d';
  ctx.beginPath();
  ctx.arc(-radius * 0.15, radius * 0.02, radius * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawAnomaly(ctx, state, body, sx, sy, radius) {
  const pulse = 1 + Math.sin(state.time * 2.2 + body.seed) * 0.12;
  for (let ring = 3; ring >= 1; ring -= 1) {
    ctx.strokeStyle = 'rgba(255,122,217,' + (0.16 + ring * 0.1) + ')';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(sx, sy, radius * ring * 0.62 * pulse, radius * ring * 0.42 * pulse, state.time * 0.25 * ring, 0, Math.PI * 2);
    ctx.stroke();
  }
  const core = ctx.createRadialGradient(sx, sy, 0, sx, sy, radius * 0.75);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.35, '#ff9ae6');
  core.addColorStop(1, 'rgba(90,20,160,0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(sx, sy, radius * 0.75, 0, Math.PI * 2);
  ctx.fill();
}

function drawBeacon(ctx, state, body, sx, sy, radius) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(state.time * 0.35 + body.seed);
  ctx.fillStyle = '#c9a24e';
  for (let arm = 0; arm < 3; arm += 1) {
    ctx.rotate(Math.PI * 2 / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(radius * 0.95, -radius * 0.2);
    ctx.lineTo(radius * 1.1, radius * 0.22);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, radius * 1.5);
  glow.addColorStop(0, 'rgba(255,220,130,0.95)');
  glow.addColorStop(1, 'rgba(255,198,92,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, radius * 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(sx, sy, radius * 0.34, 0, Math.PI * 2);
  ctx.fill();
}

export function drawBody(ctx, state, body) {
  const pos = worldToScreen(state, body.x, body.y);
  const radius = body.radius * state.camera.zoom;
  const margin = radius * 2.6 + 90;
  if (pos.x < -margin || pos.x > VIEW.width + margin || pos.y < -margin || pos.y > VIEW.height + margin) return;
  const known = body.scanned || body.isHome;
  if (!known && Math.hypot(body.x - state.ship.x, body.y - state.ship.y) > 1250) return;
  const type = WORLD_TYPES[body.kind];
  // Atmosphere halo.
  if (!['derelict', 'beacon'].includes(body.kind)) {
    const halo = ctx.createRadialGradient(pos.x, pos.y, radius * 0.85, pos.x, pos.y, radius * 1.5);
    halo.addColorStop(0, type.atmosphere + '55');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Orbit guide for the nearest charted worlds.
  if (known && body.gravity) {
    ctx.strokeStyle = 'rgba(140,210,235,0.13)';
    ctx.setLineDash([5, 9]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius + 52 * state.camera.zoom, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (body.ringed && body.kind !== 'station') drawRings(ctx, body, pos.x, pos.y, radius, false);
  if (body.kind === 'station') drawStation(ctx, state, body, pos.x, pos.y, radius);
  else if (body.kind === 'derelict') drawDerelict(ctx, state, body, pos.x, pos.y, radius);
  else if (body.kind === 'anomaly') drawAnomaly(ctx, state, body, pos.x, pos.y, radius);
  else if (body.kind === 'beacon') drawBeacon(ctx, state, body, pos.x, pos.y, radius);
  else planetSurface(ctx, body, pos.x, pos.y, radius);
  if (body.ringed && body.kind !== 'station') drawRings(ctx, body, pos.x, pos.y, radius, true);
  // Moons on slow orbits.
  for (let moon = 0; moon < body.moons; moon += 1) {
    const angle = body.moonPhase + state.time * (0.11 + moon * 0.05) + moon * 2.4;
    const orbit = radius * (1.55 + moon * 0.55);
    const mx = pos.x + Math.cos(angle) * orbit;
    const my = pos.y + Math.sin(angle) * orbit * 0.62;
    const mr = Math.max(3, radius * (0.14 - moon * 0.03));
    const moonGrad = ctx.createRadialGradient(mx - mr * 0.4, my - mr * 0.4, 1, mx, my, mr * 1.2);
    moonGrad.addColorStop(0, '#f4f7fa');
    moonGrad.addColorStop(1, '#77879a');
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!known) {
    ctx.fillStyle = 'rgba(4,10,22,0.45)';
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawBodyLabels(ctx, state) {
  ctx.textAlign = 'center';
  for (const body of state.galaxy.bodies) {
    const dist = Math.hypot(body.x - state.ship.x, body.y - state.ship.y);
    if (!body.scanned && !body.isHome && dist > 1250) continue;
    const pos = worldToScreen(state, body.x, body.y);
    const radius = body.radius * state.camera.zoom;
    if (pos.x < -80 || pos.x > VIEW.width + 80 || pos.y < -60 || pos.y > VIEW.height + 80) continue;
    const labelY = pos.y - radius - 26;
    ctx.font = FONT.body;
    const name = body.scanned || body.isHome ? body.name : 'Unknown signal';
    const width = ctx.measureText(name).width + 22;
    ctx.fillStyle = 'rgba(5,14,28,0.72)';
    ctx.beginPath();
    ctx.roundRect(pos.x - width / 2, labelY - 17, width, 25, 7);
    ctx.fill();
    ctx.strokeStyle = body.charted ? 'rgba(143,227,136,0.65)' : 'rgba(120,220,235,0.4)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = body.charted ? COLORS.green : COLORS.ink;
    ctx.fillText((body.charted && !body.isHome ? '✓ ' : '') + name, pos.x, labelY + 1);
    if (body.scanned && !body.isHome) {
      ctx.font = FONT.tiny;
      ctx.fillStyle = COLORS.dim;
      const detail = WORLD_TYPES[body.kind].label + ' · samples ' + body.sampleValue + (body.hazard ? ' · ' + body.hazard : '');
      ctx.fillText(detail, pos.x, labelY + 22);
    }
  }
  ctx.textAlign = 'left';
}

export function drawAsteroids(ctx, state) {
  for (const field of state.galaxy.asteroidFields) {
    const centre = worldToScreen(state, field.x, field.y);
    if (centre.x < -520 || centre.x > VIEW.width + 520 || centre.y < -520 || centre.y > VIEW.height + 520) continue;
    ctx.fillStyle = 'rgba(150,130,110,0.05)';
    ctx.beginPath();
    ctx.arc(centre.x, centre.y, field.radius * state.camera.zoom, 0, Math.PI * 2);
    ctx.fill();
    for (const rock of field.rocks) {
      const pos = worldToScreen(state, field.x + rock.dx, field.y + rock.dy);
      const radius = rock.radius * state.camera.zoom;
      if (pos.x < -60 || pos.x > VIEW.width + 60 || pos.y < -60 || pos.y > VIEW.height + 60) continue;
      const random = seededFor(rock.seed, 'rock');
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(state.time * rock.spin + rock.seed);
      ctx.beginPath();
      const points = 8;
      for (let i = 0; i < points; i += 1) {
        const angle = (i / points) * Math.PI * 2;
        const rr = radius * random.range(0.68, 1.08);
        if (i === 0) ctx.moveTo(Math.cos(angle) * rr, Math.sin(angle) * rr);
        else ctx.lineTo(Math.cos(angle) * rr, Math.sin(angle) * rr);
      }
      ctx.closePath();
      const grad = ctx.createLinearGradient(-radius, -radius, radius, radius);
      grad.addColorStop(0, '#9a8b7a');
      grad.addColorStop(0.55, '#5d5348');
      grad.addColorStop(1, '#2c2721');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(230,210,180,0.35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.arc(radius * 0.2, radius * 0.1, radius * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

export function drawShipAndEffects(ctx, state) {
  const ship = state.ship;
  // Route trail: where the survey has already been.
  if (ship.trail.length > 2) {
    ctx.strokeStyle = 'rgba(87,230,217,0.34)';
    ctx.lineWidth = 2;
    ctx.setLineDash([2, 7]);
    ctx.beginPath();
    for (let i = 0; i < ship.trail.length; i += 4) {
      const pos = worldToScreen(state, ship.trail[i].x, ship.trail[i].y);
      if (i === 0) ctx.moveTo(pos.x, pos.y);
      else ctx.lineTo(pos.x, pos.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Waypoint course line.
  if (state.waypoint) {
    const from = worldToScreen(state, ship.x, ship.y);
    const to = worldToScreen(state, state.waypoint.x, state.waypoint.y);
    ctx.strokeStyle = 'rgba(255,198,92,0.65)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = COLORS.amber;
    ctx.beginPath();
    ctx.arc(to.x, to.y, 16 + Math.sin(state.time * 4) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Exhaust particles.
  for (const particle of ship.particles) {
    const pos = worldToScreen(state, particle.x, particle.y);
    const alpha = clamp(particle.life / particle.maxLife, 0, 1);
    ctx.fillStyle = 'rgba(' + particle.hue + ',' + alpha * 0.75 + ')';
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, particle.size * state.camera.zoom * (1.6 - alpha * 0.6), 0, Math.PI * 2);
    ctx.fill();
  }
  // Scan pulse: an expanding ring that answers with names.
  if (ship.scanPulse >= 0) {
    const pos = worldToScreen(state, ship.x, ship.y);
    const radius = ship.scanPulse * 980 * state.camera.zoom;
    ctx.strokeStyle = 'rgba(87,230,217,' + (0.85 * (1 - ship.scanPulse)) + ')';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(87,230,217,' + (0.35 * (1 - ship.scanPulse)) + ')';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, Math.max(0, radius - 18), 0, Math.PI * 2);
    ctx.stroke();
  }
  const pos = worldToScreen(state, ship.x, ship.y);
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(ship.angle);
  const scale = state.camera.zoom;
  ctx.scale(scale, scale);
  // Engine flame first, so the hull sits over it.
  if (ship.thrusting) {
    const flame = (ship.boosting ? 58 : 38) + Math.sin(state.time * 42) * 8;
    const flameGrad = ctx.createLinearGradient(-18, 0, -18 - flame, 0);
    flameGrad.addColorStop(0, 'rgba(255,255,255,0.98)');
    flameGrad.addColorStop(0.3, 'rgba(120,235,255,0.9)');
    flameGrad.addColorStop(0.7, 'rgba(255,170,70,0.65)');
    flameGrad.addColorStop(1, 'rgba(255,110,60,0)');
    ctx.fillStyle = flameGrad;
    ctx.beginPath();
    ctx.moveTo(-17, -7);
    ctx.lineTo(-18 - flame, 0);
    ctx.lineTo(-17, 7);
    ctx.closePath();
    ctx.fill();
  }
  // Swept wings with amber tips.
  ctx.fillStyle = '#2d5a78';
  ctx.beginPath();
  ctx.moveTo(6, -6);
  ctx.lineTo(-20, -30);
  ctx.lineTo(-27, -30);
  ctx.lineTo(-14, -4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, 6);
  ctx.lineTo(-20, 30);
  ctx.lineTo(-27, 30);
  ctx.lineTo(-14, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.amber;
  ctx.fillRect(-29, -32, 7, 5);
  ctx.fillRect(-29, 27, 7, 5);
  // Hull: a long survey needle with a lantern nose.
  const hullGrad = ctx.createLinearGradient(0, -13, 0, 13);
  hullGrad.addColorStop(0, '#f4fbff');
  hullGrad.addColorStop(0.5, '#a9cddd');
  hullGrad.addColorStop(1, '#4d718c');
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(34, 0);
  ctx.lineTo(12, -11);
  ctx.lineTo(-18, -9);
  ctx.lineTo(-23, -4);
  ctx.lineTo(-23, 4);
  ctx.lineTo(-18, 9);
  ctx.lineTo(12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,30,48,0.65)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#174b66';
  ctx.beginPath();
  ctx.ellipse(13, 0, 11, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#aef3ff';
  ctx.beginPath();
  ctx.ellipse(16, -2, 6, 3.2, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.cyan;
  ctx.fillRect(-8, -2.2, 15, 4.4);
  // Nose lantern glow.
  const lantern = ctx.createRadialGradient(36, 0, 0, 36, 0, 26);
  lantern.addColorStop(0, 'rgba(255,240,190,0.95)');
  lantern.addColorStop(1, 'rgba(255,198,92,0)');
  ctx.fillStyle = lantern;
  ctx.beginPath();
  ctx.arc(36, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(34, 0, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Velocity vector: drift you can read.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 28) {
    ctx.strokeStyle = 'rgba(234,246,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    ctx.lineTo(pos.x + ship.vx * 0.42 * state.camera.zoom, pos.y + ship.vy * 0.42 * state.camera.zoom);
    ctx.stroke();
  }
}

export function drawVignette(ctx) {
  const gradient = ctx.createRadialGradient(640, 360, 330, 640, 360, 780);
  gradient.addColorStop(0, 'rgba(0,0,0,0)');
  gradient.addColorStop(1, 'rgba(0,0,8,0.5)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}
