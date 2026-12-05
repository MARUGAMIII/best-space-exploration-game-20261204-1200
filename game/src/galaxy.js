// Procedural sector generation: named worlds, stations, derelicts, anomalies and hazards.
// Further from Lantern Anchorage the worlds are richer, stranger and harder on the hull.
import { HOME, SECTOR_RADIUS } from './config.js';
import { makeRandom, seededFor } from './random.js';

export const WORLD_TYPES = {
  verdant: { label: 'Verdant world', palette: ['#b8f2c8', '#3fae6a', '#166b4a', '#0a3d33'], atmosphere: '#7dffb0' },
  ocean: { label: 'Ocean world', palette: ['#c9f4ff', '#35a7d9', '#14608f', '#082f52'], atmosphere: '#6fd8ff' },
  desert: { label: 'Desert world', palette: ['#ffe3a3', '#e0a24e', '#9c5a24', '#4f2a12'], atmosphere: '#ffd28a' },
  ice: { label: 'Ice world', palette: ['#ffffff', '#bfe9ff', '#6fa8cf', '#2c4d75'], atmosphere: '#dff6ff' },
  volcanic: { label: 'Volcanic world', palette: ['#ffd2a1', '#e2603a', '#7e2418', '#2b0d0d'], atmosphere: '#ff9a5c' },
  crystal: { label: 'Crystal world', palette: ['#f3d9ff', '#a678e8', '#5d3a9e', '#241243'], atmosphere: '#d9a8ff' },
  gas: { label: 'Ringed gas giant', palette: ['#ffe9c9', '#e8b07d', '#a86a8f', '#46315e'], atmosphere: '#ffcf9e' },
  station: { label: 'Waystation', palette: ['#eaf6ff', '#8fb8cc', '#46657a', '#16283a'], atmosphere: '#57e6d9' },
  derelict: { label: 'Silent derelict', palette: ['#d8dee2', '#7d8a91', '#3d484e', '#141a1e'], atmosphere: '#ffc65c' },
  anomaly: { label: 'Signal anomaly', palette: ['#ffe6fb', '#ff7ad9', '#8a2be2', '#1d0533'], atmosphere: '#ff7ad9' },
  beacon: { label: 'Survey beacon', palette: ['#fff6c9', '#ffc65c', '#b97a1e', '#4a2f08'], atmosphere: '#ffc65c' },
};

const NAME_HEADS = ['Vel', 'Ora', 'Kesh', 'Mira', 'Tal', 'Ivo', 'Senn', 'Aurel', 'Noct', 'Pell', 'Yara', 'Ost', 'Lume', 'Brin', 'Caro', 'Eska', 'Fen', 'Gal', 'Hessa', 'Ilya', 'Juno', 'Kova', 'Lir', 'Moss', 'Nara', 'Ond', 'Pira', 'Quill', 'Rhea', 'Solm', 'Tess', 'Ulma', 'Vey', 'Wren', 'Xan', 'Ysol', 'Zev', 'Anka', 'Bora', 'Cinder', 'Dusk', 'Ember', 'Fable', 'Gloam', 'Halo', 'Iris', 'Jasper', 'Kite'];
const NAME_TAILS = ['ara', 'une', 'eth', 'ora', 'is', 'une', 'aris', 'ova', 'ek', 'ia', 'on', 'essa', 'ur', 'a', 'ine', 'os', 'ath', 'ena', 'il', 'or'];
const NAME_SUFFIX = ['', '', '', ' Prime', ' Minor', ' Reach', ' Hollow', ' Deep', ' Verge', ' Fall'];

function inventName(random, used) {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    const name = random.pick(NAME_HEADS) + random.pick(NAME_TAILS) + random.pick(NAME_SUFFIX);
    if (!used.has(name)) {
      used.add(name);
      return name;
    }
  }
  const fallback = 'World ' + (used.size + 1);
  used.add(fallback);
  return fallback;
}

function placeBody(random, placed, minDistance, maxDistance, clearance) {
  for (let attempt = 0; attempt < 240; attempt += 1) {
    const angle = random.range(0, Math.PI * 2);
    const radius = Math.sqrt(random.range(minDistance * minDistance, maxDistance * maxDistance));
    const x = HOME.x + Math.cos(angle) * radius;
    const y = HOME.y + Math.sin(angle) * radius;
    let clear = true;
    for (const other of placed) {
      if (Math.hypot(other.x - x, other.y - y) < clearance + other.radius) { clear = false; break; }
    }
    if (clear) return { x, y, homeDistance: radius };
  }
  const angle = random.range(0, Math.PI * 2);
  return { x: Math.cos(angle) * maxDistance, y: Math.sin(angle) * maxDistance, homeDistance: maxDistance };
}

function makeBody(random, usedNames, placed, kind, minDistance, maxDistance) {
  const spot = placeBody(random, placed, minDistance, maxDistance, 520);
  const tier = Math.min(3, Math.floor(spot.homeDistance / 1250));
  const isPlanet = !['station', 'derelict', 'anomaly', 'beacon'].includes(kind);
  const radius = kind === 'gas' ? random.range(120, 168)
    : isPlanet ? random.range(58, 104)
    : kind === 'station' ? 54
    : kind === 'derelict' ? 42
    : 34;
  const body = {
    id: placed.length,
    kind,
    name: kind === 'station' ? inventName(random, usedNames) + ' Waystation' : inventName(random, usedNames),
    x: spot.x,
    y: spot.y,
    homeDistance: spot.homeDistance,
    tier,
    radius,
    seed: random.int(1, 999999),
    ringed: kind === 'gas' || (isPlanet && random.chance(0.22)),
    ringTilt: random.range(-0.42, -0.14),
    moons: isPlanet ? random.int(0, 2) : 0,
    moonPhase: random.range(0, Math.PI * 2),
    spin: random.range(0.008, 0.03) * random.sign(),
    gravity: kind === 'gas' ? 26000 : isPlanet ? 9000 + radius * 55 : 0,
    sampleValue: Math.round((isPlanet ? 3 : 2) + tier * 2 + random.range(0, 4)),
    creditValue: Math.round(35 + tier * 55 + random.range(0, 70)),
    hazard: tier >= 2 && random.chance(0.45) ? random.pick(['radiation', 'storm', 'thin ice', 'acid rain']) : null,
    scanned: false,
    visited: false,
    charted: false,
    signal: kind === 'anomaly' || kind === 'derelict',
  };
  placed.push(body);
  return body;
}

export function generateGalaxy(seed) {
  const random = makeRandom(seed);
  const usedNames = new Set(['Lantern Anchorage']);
  const bodies = [];
  const home = {
    id: -1, kind: 'station', name: 'Lantern Anchorage', x: HOME.x, y: HOME.y,
    homeDistance: 0, tier: 0, radius: 66, seed: 7, ringed: true, ringTilt: -0.24,
    moons: 0, moonPhase: 0, spin: 0.01, gravity: 0, sampleValue: 0, creditValue: 0,
    hazard: null, scanned: true, visited: true, charted: true, signal: false, isHome: true,
  };
  bodies.push(home);
  // A generous inner ring so the first minutes always reward a short hop.
  const innerKinds = ['verdant', 'ocean', 'desert', 'ice', 'gas', 'crystal', 'volcanic', 'beacon'];
  for (const kind of innerKinds) makeBody(random, usedNames, bodies, kind, 720, 1750);
  const planetKinds = ['verdant', 'ocean', 'desert', 'ice', 'volcanic', 'crystal', 'gas'];
  for (let i = 0; i < 22; i += 1) {
    makeBody(random, usedNames, bodies, random.pick(planetKinds), 1500, 3300);
  }
  for (let i = 0; i < 9; i += 1) {
    makeBody(random, usedNames, bodies, random.pick(planetKinds), 3000, SECTOR_RADIUS - 350);
  }
  for (let i = 0; i < 4; i += 1) makeBody(random, usedNames, bodies, 'station', 1300, 3600);
  for (let i = 0; i < 4; i += 1) makeBody(random, usedNames, bodies, 'derelict', 1100, 4000);
  for (let i = 0; i < 3; i += 1) makeBody(random, usedNames, bodies, 'anomaly', 1900, 4200);
  for (let i = 0; i < 3; i += 1) makeBody(random, usedNames, bodies, 'beacon', 900, 3000);
  const asteroidFields = [];
  for (let i = 0; i < 7; i += 1) {
    const spot = placeBody(random, bodies, 900, 3900, 700);
    const rocks = [];
    const rockRandom = seededFor(seed, 'rocks' + i);
    for (let r = 0; r < 26; r += 1) {
      rocks.push({
        dx: rockRandom.range(-300, 300), dy: rockRandom.range(-210, 210),
        radius: rockRandom.range(9, 30), seed: rockRandom.int(1, 9999),
        spin: rockRandom.range(-0.5, 0.5),
      });
    }
    asteroidFields.push({ x: spot.x, y: spot.y, radius: 330, rocks, seed: i });
  }
  const nebulae = [];
  const nebulaRandom = seededFor(seed, 'nebulae');
  const nebulaHues = [[86, 60, 180], [20, 130, 160], [190, 70, 130], [40, 90, 200], [150, 60, 60]];
  for (let i = 0; i < 16; i += 1) {
    nebulae.push({
      x: nebulaRandom.range(-SECTOR_RADIUS, SECTOR_RADIUS),
      y: nebulaRandom.range(-SECTOR_RADIUS, SECTOR_RADIUS),
      radius: nebulaRandom.range(700, 1500),
      color: nebulaHues[i % nebulaHues.length],
      alpha: nebulaRandom.range(0.1, 0.22),
      seed: nebulaRandom.int(1, 99999),
    });
  }
  return { bodies, home, asteroidFields, nebulae, seed };
}

export function nearestBody(bodies, x, y, filter) {
  let best = null;
  let bestDistance = Infinity;
  for (const body of bodies) {
    if (filter && !filter(body)) continue;
    const d = Math.hypot(body.x - x, body.y - y) - body.radius;
    if (d < bestDistance) { bestDistance = d; best = body; }
  }
  return { body: best, surfaceDistance: bestDistance };
}

export function chartableCount(bodies) {
  return bodies.filter((body) => !body.isHome).length;
}
