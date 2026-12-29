let seed = null;
const streams = new Map();

const hash = function (text) {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
};

const mulberry32 = function (state) {
  return function () {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const setRandomSeed = function (value) {
  seed = value === null || value === undefined ? null : String(value);
  streams.clear();
};

export const random = function (stream = "main") {
  if (seed === null) return Math.random();
  let next = streams.get(stream);
  if (!next) {
    next = mulberry32(hash(`${seed}:${stream}`));
    streams.set(stream, next);
  }
  return next();
};

export const shuffle = function (array, stream = "main") {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(random(stream) * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
};
