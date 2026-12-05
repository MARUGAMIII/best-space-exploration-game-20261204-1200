// What a landing finds: every world answers with a named discovery, a choice and a cost.
// The log these write is the heart of the survey, so each entry says what changed.
import { seededFor } from './random.js';

const FINDINGS = {
  verdant: [
    ['Glassleaf forests', 'Trees ring like bells when the wind crosses the canopy.'],
    ['Singing wetlands', 'Frogs the size of thumbs harmonise at dusk.'],
    ['Amber orchards', 'Fruit that keeps for a year and tastes of honey and smoke.'],
  ],
  ocean: [
    ['Lantern reefs', 'Coral towers lit from inside by slow, patient animals.'],
    ['A warm current', 'It carries seeds between continents like a postal route.'],
    ['Singing shallows', 'The tide hums a note the hull answers.'],
  ],
  desert: [
    ['Mirror dunes', 'Sand polished to glass by an ancient, brief sun.'],
    ['Buried aqueducts', 'Someone farmed here, carefully, then left in a hurry.'],
    ['Salt cathedrals', 'White spires that chime in the noon heat.'],
  ],
  ice: [
    ['Blue crevasses', 'Glacier light deep enough to read by.'],
    ['Frozen geysers', 'Plumes caught mid-leap, full of clean volatiles.'],
    ['A buried sea', 'Dark water under the ice, warm and moving.'],
  ],
  volcanic: [
    ['Obsidian rivers', 'Black glass still ticking as it cools.'],
    ['Sulphur gardens', 'Yellow crystals growing in perfect spirals.'],
    ['The slow eruption', 'A mountain exhaling on a century-long breath.'],
  ],
  crystal: [
    ['Resonant spires', 'Strike one and the whole valley answers in harmony.'],
    ['Prism caverns', 'Daylight split into slow rainbows underground.'],
    ['Memory quartz', 'Crystals that hold a charge shaped like a pattern.'],
  ],
  gas: [
    ['The great storm eye', 'A hurricane older than the Anchorage, calm at its heart.'],
    ['Ring shepherds', 'Moonlets herding ice into braided lanes.'],
    ['Aurora curtains', 'Green fire rippling over the cloud tops.'],
  ],
  station: [
    ['A warm dock', 'Coffee, spare seals, and news from two sectors over.'],
    ['The harbourmaster', 'She trades charts and remembers every ship by its dents.'],
  ],
  derelict: [
    ['A silent hold', 'Cargo netted, manifest open, crew long gone.'],
    ['The last log', 'One calm entry, then static. The fuel cache is intact.'],
  ],
  anomaly: [
    ['A repeating signal', 'Seven notes, then a pause shaped like a question.'],
    ['Folded light', 'Stars doubled along a seam in the dark.'],
  ],
  beacon: [
    ['Survey beacon', 'Its old ping still marks a safe lane through the rocks.'],
  ],
};

export function discoveryFor(body, visitNumber) {
  const random = seededFor(body.seed, 'finding' + visitNumber);
  const options = FINDINGS[body.kind] || FINDINGS.beacon;
  const picked = options[Math.floor(random.next() * options.length)];
  return { title: picked[0], text: picked[1] };
}

// The choices offered on the landing card. Each one moves real resources.
export function landingChoices(body, state) {
  const choices = [];
  if (body.kind === 'station') {
    choices.push({ id: 'refuel', label: 'Refuel +45', detail: 'Costs 60 credits', cost: 60 });
    choices.push({ id: 'repair', label: 'Repair hull +40', detail: 'Costs 55 credits', cost: 55 });
    if (state.samples > 0) {
      choices.push({ id: 'sell', label: 'Sell samples', detail: state.samples + ' samples for ' + state.samples * 18 + ' credits' });
    }
    choices.push({ id: 'leave', label: 'Undock', detail: 'Back into the dark' });
    return choices;
  }
  choices.push({
    id: 'sample',
    label: 'Collect samples +' + body.sampleValue,
    detail: body.hazard ? 'Risk: ' + body.hazard + ' may scar the hull' : 'A careful hour on the surface',
  });
  if (body.kind === 'ice' || body.kind === 'ocean') {
    choices.push({ id: 'scoop', label: 'Scoop volatiles +22 fuel', detail: 'Slow, cold, worth it' });
  }
  if (body.kind === 'derelict') {
    choices.push({ id: 'salvage', label: 'Salvage fuel cache +30', detail: 'And whatever the manifest hid' });
  }
  if (body.kind === 'anomaly') {
    choices.push({ id: 'listen', label: 'Listen to the signal', detail: 'Charts nearby worlds, strains the hull' });
  }
  if (body.kind === 'beacon') {
    choices.push({ id: 'ping', label: 'Wake the beacon', detail: 'Reveals every world within 1.6k km' });
  }
  choices.push({ id: 'chart', label: 'Chart and lift off', detail: '+' + body.creditValue + ' credits on delivery' });
  return choices;
}

// Apply a landing choice; returns the log line it earns.
export function applyLandingChoice(choiceId, body, state) {
  if (choiceId === 'sample') {
    state.samples += body.sampleValue;
    state.score += body.sampleValue * 25;
    if (body.hazard && state.random.chance(0.55)) {
      const damage = 6 + body.tier * 4;
      state.hull = Math.max(1, state.hull - damage);
      return 'Samples secured on ' + body.name + '; ' + body.hazard + ' scarred the hull (-' + damage + ').';
    }
    return 'Collected ' + body.sampleValue + ' samples on ' + body.name + '.';
  }
  if (choiceId === 'scoop') {
    state.fuel = Math.min(120, state.fuel + 22);
    return 'Scooped volatiles on ' + body.name + ': fuel +22.';
  }
  if (choiceId === 'salvage') {
    state.fuel = Math.min(120, state.fuel + 30);
    state.credits += 45;
    return 'Salvaged the derelict ' + body.name + ': fuel +30, credits +45.';
  }
  if (choiceId === 'listen') {
    let revealed = 0;
    for (const other of state.galaxy.bodies) {
      if (!other.scanned && Math.hypot(other.x - body.x, other.y - body.y) < 1900) {
        other.scanned = true;
        revealed += 1;
      }
    }
    state.hull = Math.max(1, state.hull - 8);
    state.score += 120;
    return 'The signal at ' + body.name + ' charted ' + revealed + ' nearby worlds; hull -8.';
  }
  if (choiceId === 'ping') {
    let revealed = 0;
    for (const other of state.galaxy.bodies) {
      if (!other.scanned && Math.hypot(other.x - body.x, other.y - body.y) < 1600) {
        other.scanned = true;
        revealed += 1;
      }
    }
    return 'Beacon ' + body.name + ' woke and revealed ' + revealed + ' worlds.';
  }
  if (choiceId === 'refuel') {
    if (state.credits < 60) return 'Not enough credits to refuel at ' + body.name + '.';
    state.credits -= 60;
    state.fuel = Math.min(120, state.fuel + 45);
    return 'Refuelled at ' + body.name + ': fuel +45.';
  }
  if (choiceId === 'repair') {
    if (state.credits < 55) return 'Not enough credits for repairs at ' + body.name + '.';
    state.credits -= 55;
    state.hull = Math.min(100, state.hull + 40);
    return 'Hull repaired at ' + body.name + ': +40.';
  }
  if (choiceId === 'sell') {
    const earned = state.samples * 18;
    state.credits += earned;
    state.samples = 0;
    return 'Sold every sample at ' + body.name + ' for ' + earned + ' credits.';
  }
  if (choiceId === 'chart') {
    return 'Charted ' + body.name + ' and lifted off clean.';
  }
  return 'Undocked from ' + body.name + '.';
}
