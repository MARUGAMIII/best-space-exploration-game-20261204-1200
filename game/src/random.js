// Deterministic seeded randomness: the same seed always charts the same sector.
export function hashSeed(text) {
  let hash = 2166136261;
  const value = String(text);
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
export function makeRandom(seed) {
  let state = (typeof seed === 'number' ? seed : hashSeed(seed)) >>> 0;
  if (state === 0) state = 2654435769;
  function next() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  }
  return {
    next,
    range(low, high) { return low + next() * (high - low); },
    int(low, high) { return low + Math.floor(next() * (high - low + 1)); },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    chance(probability) { return next() < probability; },
    sign() { return next() < 0.5 ? -1 : 1; },
  };
}
export function seededFor(seed, salt) {
  return makeRandom(hashSeed(String(seed) + ':' + String(salt)));
}
