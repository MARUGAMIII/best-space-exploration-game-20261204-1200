// Interface drawn in the fiction of a survey ship: resource rail, objective, discovery
// log, minimap, star chart, landing card, title, pause and end screens.
import { COLORS, FONT, MISSION, VIEW, clamp, formatClock, formatDistance } from './config.js';
import { WORLD_TYPES } from './galaxy.js';
import { shipSpeed } from './ship.js';

export const START_BUTTON = { x: 490, y: 548, width: 300, height: 62 };
export const RESTART_BUTTON = { x: 652, y: 578, width: 300, height: 56 };
export const MUTE_BUTTON = { x: 1172, y: 12, width: 44, height: 40 };
export const PAUSE_BUTTON = { x: 1120, y: 12, width: 44, height: 40 };

export function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;
}

export function landingChoiceRect(index) {
  return { x: 792, y: 392 + index * 58, width: 396, height: 50 };
}

function panel(ctx, x, y, width, height, radius) {
  ctx.fillStyle = COLORS.panel;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius || 14);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = 'rgba(87,230,217,0.9)';
  ctx.fillRect(x + 14, y, 42, 3);
}

function resourceBar(ctx, x, y, width, label, value, max, color) {
  ctx.font = FONT.tiny;
  ctx.fillStyle = COLORS.dim;
  ctx.fillText(label, x, y);
  ctx.font = FONT.big;
  ctx.fillStyle = value <= max * 0.22 ? COLORS.coral : COLORS.ink;
  ctx.fillText(String(Math.round(value)), x + ctx.measureText(label).width + 10, y + 5);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(x, y + 10, width, 9, 5);
  ctx.fill();
  ctx.fillStyle = value <= max * 0.22 ? COLORS.coral : color;
  ctx.beginPath();
  ctx.roundRect(x, y + 10, width * clamp(value / max, 0, 1), 9, 5);
  ctx.fill();
}

export function drawResourceRail(ctx, state) {
  panel(ctx, 12, 10, VIEW.width - 24, 66, 14);
  ctx.font = '700 19px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.ink;
  ctx.fillText('✦ STARLANTERN', 28, 38);
  ctx.font = FONT.tiny;
  ctx.fillStyle = COLORS.cyan;
  ctx.fillText('SSV PALE LANTERN · DEEP SURVEY', 28, 58);
  resourceBar(ctx, 238, 32, 150, 'FUEL', state.fuel, 120, COLORS.amber);
  resourceBar(ctx, 424, 32, 150, 'HULL', state.hull, 100, COLORS.green);
  ctx.font = FONT.tiny;
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('SAMPLES', 610, 32);
  ctx.fillText('CREDITS', 716, 32);
  ctx.fillText('CHARTED', 832, 32);
  ctx.fillText('TIME', 952, 32);
  ctx.font = FONT.big;
  ctx.fillStyle = COLORS.violet;
  ctx.fillText('◆ ' + state.samples, 610, 64);
  ctx.fillStyle = COLORS.amber;
  ctx.fillText('◉ ' + Math.round(state.credits), 716, 64);
  ctx.fillStyle = COLORS.green;
  ctx.fillText(state.chartedCount + ' / ' + MISSION.worldsToChart, 832, 64);
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(formatClock(state.elapsed), 952, 64);
  // Pause and mute buttons.
  for (const [rect, glyph] of [[PAUSE_BUTTON, state.paused ? '▶' : '❚❚'], [MUTE_BUTTON, state.audio.isMuted() ? '✕' : '♪']]) {
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.width, rect.height, 9);
    ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.stroke();
    ctx.font = FONT.body;
    ctx.fillStyle = COLORS.ink;
    ctx.textAlign = 'center';
    ctx.fillText(glyph, rect.x + rect.width / 2, rect.y + 27);
    ctx.textAlign = 'left';
  }
  ctx.font = FONT.tiny;
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('SCORE ' + Math.round(state.score), 1032, 64);
}

export function drawObjectivePanel(ctx, state) {
  panel(ctx, 16, 88, 318, 118, 14);
  ctx.font = FONT.tiny;
  ctx.fillStyle = COLORS.cyan;
  ctx.fillText('◈ SURVEY OBJECTIVE', 32, 112);
  ctx.font = FONT.body;
  ctx.fillStyle = COLORS.ink;
  if (state.chartedCount >= MISSION.worldsToChart) {
    ctx.fillText('Chart complete. Bring it home', 32, 138);
    ctx.fillText('to Lantern Anchorage and dock.', 32, 160);
  } else {
    ctx.fillText('Chart ' + MISSION.worldsToChart + ' worlds, then return', 32, 138);
    ctx.fillText('home. Further worlds pay more.', 32, 160);
  }
  ctx.font = FONT.small;
  ctx.fillStyle = COLORS.amber;
  const target = state.waypoint;
  if (target) {
    const d = Math.hypot(target.x - state.ship.x, target.y - state.ship.y);
    ctx.fillText('➤ ' + target.name + ' · ' + formatDistance(d), 32, 188);
  } else if (state.nearest && state.nearest.body) {
    const body = state.nearest.body;
    ctx.fillText('Nearest: ' + (body.scanned ? body.name : 'unknown signal') + ' · ' + formatDistance(Math.max(0, state.nearest.surfaceDistance)), 32, 188);
  }
}

export function drawDiscoveryLog(ctx, state) {
  const x = 16;
  const y = 448;
  const width = 402;
  const height = 196;
  panel(ctx, x, y, width, height, 14);
  ctx.font = FONT.tiny;
  ctx.fillStyle = COLORS.cyan;
  ctx.fillText('✎ DISCOVERY LOG', x + 16, y + 24);
  ctx.fillStyle = COLORS.dim;
  ctx.textAlign = 'right';
  ctx.fillText(state.log.length + ' entries', x + width - 16, y + 24);
  ctx.textAlign = 'left';
  const entries = state.log.slice(-5);
  ctx.font = FONT.small;
  entries.forEach((entry, index) => {
    const ly = y + 52 + index * 29;
    ctx.fillStyle = entry.tone === 'bad' ? COLORS.coral : entry.tone === 'gold' ? COLORS.amber : COLORS.green;
    ctx.fillText(entry.icon || '✦', x + 16, ly);
    ctx.fillStyle = COLORS.ink;
    wrapText(ctx, entry.text, x + 38, ly, width - 54, 16, 1);
  });
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = String(text).split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines += 1;
      if (lines >= maxLines) return lines;
      line = word;
    } else {
      line = trial;
    }
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
  return lines + 1;
}

export function drawMinimap(ctx, state) {
  const x = 1024;
  const y = 448;
  const size = 240;
  panel(ctx, x, y, size, 196, 14);
  ctx.font = FONT.tiny;
  ctx.fillStyle = COLORS.cyan;
  ctx.fillText('✦ STAR CHART · M', x + 16, y + 24);
  const cx = x + size / 2;
  const cy = y + 112;
  const scale = 78 / 4600;
  ctx.strokeStyle = 'rgba(120,220,235,0.22)';
  for (const ring of [1500, 3000, 4600]) {
    ctx.beginPath();
    ctx.arc(cx, cy, ring * scale, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Fuel range: how far the tank can still take you.
  ctx.strokeStyle = 'rgba(255,198,92,0.55)';
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.arc(cx + state.ship.x * scale, cy + state.ship.y * scale, state.fuel * 34 * scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const body of state.galaxy.bodies) {
    if (!body.scanned && !body.isHome) continue;
    const bx = cx + body.x * scale;
    const by = cy + body.y * scale;
    ctx.fillStyle = body.isHome ? COLORS.amber : body.charted ? COLORS.green : WORLD_TYPES[body.kind].atmosphere;
    ctx.beginPath();
    ctx.arc(bx, by, body.isHome ? 5 : body.kind === 'gas' ? 4.4 : 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ship marker with heading.
  const sx = cx + state.ship.x * scale;
  const sy = cy + state.ship.y * scale;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(state.ship.angle);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(-6, -5);
  ctx.lineTo(-6, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.font = FONT.tiny;
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('amber ring = fuel range', x + 16, y + 184);
}

export function drawPromptAndHints(ctx, state) {
  if (state.prompt) {
    ctx.font = '700 19px "Trebuchet MS", Verdana, sans-serif';
    const width = ctx.measureText(state.prompt).width + 44;
    const x = (VIEW.width - width) / 2;
    panel(ctx, x, 606, width, 44, 12);
    ctx.fillStyle = COLORS.ink;
    ctx.textAlign = 'center';
    ctx.fillText(state.prompt, VIEW.width / 2, 635);
    ctx.textAlign = 'left';
  }
  if (state.warningTimer > 0 && state.warning) {
    ctx.font = '700 18px "Trebuchet MS", Verdana, sans-serif';
    const width = ctx.measureText(state.warning).width + 44;
    const x = (VIEW.width - width) / 2;
    ctx.fillStyle = 'rgba(80,18,14,0.88)';
    ctx.beginPath();
    ctx.roundRect(x, 88, width, 42, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,122,107,0.7)';
    ctx.stroke();
    ctx.fillStyle = '#ffe2dc';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ ' + state.warning, VIEW.width / 2, 116);
    ctx.textAlign = 'left';
  }
  ctx.font = FONT.small;
  ctx.fillStyle = 'rgba(234,246,255,0.82)';
  ctx.textAlign = 'center';
  const speed = Math.round(shipSpeed(state.ship));
  ctx.fillText('W thrust · A/D turn · Shift boost · X brake · Space scan · E land · M chart · click world = waypoint · speed ' + speed, VIEW.width / 2, 700);
  ctx.textAlign = 'left';
}

export function drawStarChart(ctx, state) {
  ctx.fillStyle = 'rgba(3,7,18,0.88)';
  ctx.fillRect(0, 76, VIEW.width, VIEW.height - 76);
  panel(ctx, 36, 92, 1208, 596, 18);
  ctx.font = FONT.heading;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText('✦ STAR CHART — LANTERN SECTOR', 64, 132);
  ctx.font = FONT.small;
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('Click a world to set a waypoint · M or Esc to close · dashed amber ring is your fuel range', 64, 156);
  const cx = 520;
  const cy = 398;
  const scale = 252 / 4600;
  const rings = [[1500, 'inner reach'], [3000, 'middle dark'], [4600, 'the verge']];
  for (const [ring, label] of rings) {
    ctx.strokeStyle = 'rgba(120,220,235,0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, ring * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = FONT.tiny;
    ctx.fillStyle = COLORS.faint;
    ctx.fillText(label, cx + ring * scale * 0.72, cy - ring * scale * 0.72);
  }
  // Flown route.
  ctx.strokeStyle = 'rgba(87,230,217,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  state.ship.trail.forEach((point, index) => {
    const px = cx + point.x * scale;
    const py = cy + point.y * scale;
    if (index === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,198,92,0.7)';
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.arc(cx + state.ship.x * scale, cy + state.ship.y * scale, state.fuel * 34 * scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (state.waypoint) {
    ctx.strokeStyle = 'rgba(255,198,92,0.85)';
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.moveTo(cx + state.ship.x * scale, cy + state.ship.y * scale);
    ctx.lineTo(cx + state.waypoint.x * scale, cy + state.waypoint.y * scale);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const body of state.galaxy.bodies) {
    const bx = cx + body.x * scale;
    const by = cy + body.y * scale;
    if (!body.scanned && !body.isHome) {
      ctx.fillStyle = 'rgba(157,184,204,0.4)';
      ctx.font = FONT.small;
      ctx.textAlign = 'center';
      ctx.fillText('?', bx, by + 4);
      ctx.textAlign = 'left';
      continue;
    }
    ctx.fillStyle = body.isHome ? COLORS.amber : body.charted ? COLORS.green : WORLD_TYPES[body.kind].atmosphere;
    ctx.beginPath();
    ctx.arc(bx, by, body.isHome ? 8 : body.kind === 'gas' ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();
    if (body.charted && !body.isHome) {
      ctx.strokeStyle = 'rgba(143,227,136,0.8)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(bx, by, 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (body.charted || body.isHome || body === state.waypoint) {
      ctx.font = FONT.tiny;
      ctx.fillStyle = COLORS.ink;
      ctx.textAlign = 'center';
      ctx.fillText(body.name, bx, by - 13);
      ctx.textAlign = 'left';
    }
  }
  const sx = cx + state.ship.x * scale;
  const sy = cy + state.ship.y * scale;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(state.ship.angle);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(13, 0);
  ctx.lineTo(-9, -8);
  ctx.lineTo(-9, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Right-hand survey summary keeps resources and the log on the chart too.
  const rx = 852;
  ctx.font = FONT.tiny;
  ctx.fillStyle = COLORS.cyan;
  ctx.fillText('SURVEY SUMMARY', rx, 196);
  ctx.font = FONT.body;
  ctx.fillStyle = COLORS.ink;
  const scanned = state.galaxy.bodies.filter((body) => body.scanned && !body.isHome).length;
  const lines = [
    'Charted worlds   ' + state.chartedCount + ' / ' + MISSION.worldsToChart,
    'Scanned worlds   ' + scanned,
    'Samples aboard   ◆ ' + state.samples,
    'Credits          ◉ ' + Math.round(state.credits),
    'Fuel / hull      ' + Math.round(state.fuel) + ' / ' + Math.round(state.hull),
    'Score            ' + Math.round(state.score),
  ];
  lines.forEach((line, index) => ctx.fillText(line, rx, 228 + index * 30));
  ctx.font = FONT.tiny;
  ctx.fillStyle = COLORS.cyan;
  ctx.fillText('LATEST DISCOVERIES', rx, 438);
  ctx.font = FONT.small;
  state.log.slice(-5).forEach((entry, index) => {
    ctx.fillStyle = entry.tone === 'bad' ? COLORS.coral : COLORS.ink;
    wrapText(ctx, (entry.icon || '✦') + ' ' + entry.text, rx, 464 + index * 38, 360, 17, 2);
  });
}

export function drawLandingCard(ctx, state) {
  const landing = state.landing;
  if (!landing) return;
  const body = landing.body;
  panel(ctx, 756, 92, 468, 556, 18);
  ctx.font = FONT.tiny;
  ctx.fillStyle = COLORS.cyan;
  ctx.fillText(body.kind === 'station' ? '⬢ DOCKED' : '⬢ LANDED — DISCOVERY', 788, 126);
  ctx.font = '700 36px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(body.name, 788, 166);
  ctx.font = FONT.body;
  ctx.fillStyle = WORLD_TYPES[body.kind].atmosphere;
  ctx.fillText(WORLD_TYPES[body.kind].label + (body.hazard ? ' · hazard: ' + body.hazard : '') + ' · tier ' + (body.tier + 1), 788, 194);
  ctx.font = FONT.heading;
  ctx.fillStyle = COLORS.amber;
  ctx.fillText('✦ ' + landing.finding.title, 788, 238);
  ctx.font = FONT.body;
  ctx.fillStyle = COLORS.ink;
  wrapText(ctx, landing.finding.text, 788, 268, 396, 24, 3);
  ctx.font = FONT.small;
  ctx.fillStyle = COLORS.dim;
  wrapText(ctx, landing.note, 788, 344, 396, 20, 2);
  landing.choices.forEach((choice, index) => {
    const rect = landingChoiceRect(index);
    const hovered = pointInRect(state.input.mouseX, state.input.mouseY, rect);
    ctx.fillStyle = hovered ? 'rgba(87,230,217,0.28)' : 'rgba(255,255,255,0.07)';
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.width, rect.height, 11);
    ctx.fill();
    ctx.strokeStyle = hovered ? COLORS.cyan : COLORS.panelEdge;
    ctx.lineWidth = hovered ? 2.2 : 1.3;
    ctx.stroke();
    ctx.font = FONT.tiny;
    ctx.fillStyle = COLORS.cyan;
    ctx.fillText(String(index + 1), rect.x + 16, rect.y + 31);
    ctx.font = '700 17px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(choice.label, rect.x + 42, rect.y + 24);
    ctx.font = FONT.small;
    ctx.fillStyle = COLORS.dim;
    ctx.fillText(choice.detail, rect.x + 42, rect.y + 43);
  });
}

export function drawTitleScreen(ctx, state) {
  ctx.fillStyle = 'rgba(3,7,18,0.42)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = FONT.tiny;
  ctx.fillStyle = COLORS.cyan;
  ctx.fillText('✦  A SURVEY SHIP, A DARK SECTOR, TWELVE WORLDS TO CHART  ✦', 640, 104);
  ctx.font = FONT.title;
  ctx.fillStyle = COLORS.ink;
  ctx.shadowColor = 'rgba(87,230,217,0.65)';
  ctx.shadowBlur = 26;
  ctx.fillText('STARLANTERN', 640, 172);
  ctx.shadowBlur = 0;
  ctx.font = '700 28px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.amber;
  ctx.fillText('— DEEP SURVEY —', 640, 212);
  panel(ctx, 330, 244, 620, 264, 18);
  ctx.font = FONT.body;
  ctx.fillStyle = COLORS.ink;
  const briefing = [
    'Pilot the SSV Pale Lantern beyond Lantern Anchorage.',
    'Scan unknown worlds, land for samples, and mind the tank:',
    'fuel makes every route a decision, and the rich worlds',
    'are the far ones. Chart 12 worlds, then bring the chart',
    'home — if the hull and the fuel hold out.',
  ];
  briefing.forEach((line, index) => ctx.fillText(line, 640, 292 + index * 27));
  ctx.font = FONT.small;
  ctx.fillStyle = COLORS.cyan;
  ctx.fillText('W thrust · A/D turn · Shift boost · X brake · Space scan · E land · M chart', 640, 452);
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('Mouse: hold to fly toward the cursor · click a world for a waypoint · wheel zooms', 640, 478);
  const hovered = pointInRect(state.input.mouseX, state.input.mouseY, START_BUTTON);
  ctx.fillStyle = hovered ? '#8ff5ea' : COLORS.cyan;
  ctx.beginPath();
  ctx.roundRect(START_BUTTON.x, START_BUTTON.y, START_BUTTON.width, START_BUTTON.height, 14);
  ctx.fill();
  ctx.font = '700 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#06222b';
  ctx.fillText('▶  BEGIN THE SURVEY', 640, START_BUTTON.y + 40);
  if (state.bestScore > 0) {
    ctx.font = FONT.small;
    ctx.fillStyle = COLORS.amber;
    ctx.fillText('Best survey score: ' + state.bestScore, 640, 646);
  }
  ctx.textAlign = 'left';
}

export function drawPauseScreen(ctx, state) {
  ctx.fillStyle = 'rgba(3,7,18,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 440, 228, 400, 240, 18);
  ctx.textAlign = 'center';
  ctx.font = FONT.heading;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText('❚❚ SURVEY PAUSED', 640, 292);
  ctx.font = FONT.body;
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('Fuel ' + Math.round(state.fuel) + ' · Hull ' + Math.round(state.hull) + ' · Charted ' + state.chartedCount + ' / ' + MISSION.worldsToChart, 640, 336);
  ctx.fillText('P or Esc to resume · R to restart', 640, 376);
  ctx.fillText(state.audio.isMuted() ? 'Sound off — press 0 to unmute' : 'Press 0 to mute', 640, 410);
  ctx.textAlign = 'left';
}

export function drawEndScreen(ctx, state) {
  ctx.fillStyle = 'rgba(3,7,18,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 452, 96, 700, 548, 20);
  ctx.textAlign = 'center';
  ctx.font = FONT.tiny;
  ctx.fillStyle = COLORS.cyan;
  ctx.fillText(state.won ? '✦ CHART DELIVERED TO LANTERN ANCHORAGE ✦' : '✦ THE SURVEY ENDS IN THE DARK ✦', 802, 140);
  ctx.font = '700 48px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = state.won ? COLORS.green : COLORS.coral;
  ctx.fillText(state.won ? 'SURVEY COMPLETE' : state.endTitle, 802, 192);
  ctx.font = FONT.body;
  ctx.fillStyle = COLORS.ink;
  wrapTextCentered(ctx, state.endText, 802, 226, 600, 25);
  const stats = [
    ['Worlds charted', state.chartedCount + ' / ' + MISSION.worldsToChart],
    ['Discoveries logged', String(state.log.length)],
    ['Samples delivered', '◆ ' + state.samples],
    ['Credits', '◉ ' + Math.round(state.credits)],
    ['Fuel / hull left', Math.round(state.fuel) + ' / ' + Math.round(state.hull)],
    ['Survey time', formatClock(state.elapsed)],
  ];
  stats.forEach(([label, value], index) => {
    const col = index % 3;
    const row = Math.floor(index / 3);
    const x = 582 + col * 220;
    const y = 330 + row * 78;
    ctx.font = FONT.tiny;
    ctx.fillStyle = COLORS.dim;
    ctx.fillText(label.toUpperCase(), x, y);
    ctx.font = FONT.big;
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(value, x, y + 34);
  });
  ctx.font = FONT.tiny;
  ctx.fillStyle = COLORS.cyan;
  ctx.fillText('FINAL SCORE', 802, 500);
  ctx.font = '700 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.amber;
  ctx.fillText(String(Math.round(state.score)), 802, 546);
  const hovered = pointInRect(state.input.mouseX, state.input.mouseY, RESTART_BUTTON);
  ctx.fillStyle = hovered ? '#8ff5ea' : COLORS.cyan;
  ctx.beginPath();
  ctx.roundRect(RESTART_BUTTON.x, RESTART_BUTTON.y, RESTART_BUTTON.width, RESTART_BUTTON.height, 14);
  ctx.fill();
  ctx.font = '700 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#06222b';
  ctx.fillText('↻  NEW SURVEY (R)', 802, RESTART_BUTTON.y + 37);
  ctx.textAlign = 'left';
}

function wrapTextCentered(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = String(text).split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, cx, y + lines * lineHeight);
      lines += 1;
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) ctx.fillText(line, cx, y + lines * lineHeight);
}
