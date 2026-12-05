// STARLANTERN — Deep Survey: shared tuning for the sector, the ship and the mission.
export const VIEW = { width: 1280, height: 720 };
export const SECTOR_RADIUS = 4600;
export const HOME = { x: 0, y: 0 };
export const MISSION = {
  worldsToChart: 12,
  startFuel: 100,
  startHull: 100,
  startCredits: 140,
  scanRadius: 980,
  scanCooldown: 2.4,
  landRange: 190,
  landMaxSpeed: 95,
};
export const SHIP_TUNING = {
  thrust: 260,
  boostThrust: 430,
  reverseThrust: 150,
  turnRate: 3.4,
  drag: 0.12,
  maxSpeed: 430,
  fuelPerSecond: 1.55,
  boostFuelPerSecond: 4.6,
  brakeFuelPerSecond: 0.7,
};
export const COLORS = {
  ink: '#eaf6ff',
  dim: '#9db8cc',
  faint: '#5f7d92',
  cyan: '#57e6d9',
  amber: '#ffc65c',
  coral: '#ff7a6b',
  green: '#8fe388',
  violet: '#b79cff',
  panel: 'rgba(7, 18, 32, 0.82)',
  panelEdge: 'rgba(120, 220, 235, 0.38)',
};
export const FONT = {
  title: '700 64px "Trebuchet MS", Verdana, sans-serif',
  heading: '700 25px "Trebuchet MS", Verdana, sans-serif',
  big: '700 30px "Trebuchet MS", Verdana, sans-serif',
  body: '600 16px "Trebuchet MS", Verdana, sans-serif',
  small: '600 13px "Trebuchet MS", Verdana, sans-serif',
  tiny: '600 11px "Trebuchet MS", Verdana, sans-serif',
  mono: '700 15px "Courier New", monospace',
};
export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}
export function lerp(a, b, t) {
  return a + (b - a) * t;
}
export function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}
export function formatClock(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const rest = String(total % 60).padStart(2, '0');
  return minutes + ':' + rest;
}
export function formatDistance(units) {
  if (units < 1000) return Math.round(units) + ' km';
  return (units / 1000).toFixed(2) + 'k km';
}
