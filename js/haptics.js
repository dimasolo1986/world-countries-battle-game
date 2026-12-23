import { isSoundEnabled } from "./sfx.js";

const PATTERNS = {
  hit: 40,
  bonus: [30, 40, 30],
  trap: [120, 60, 120],
  alliance: [40, 50, 40, 50, 90],
};

export const vibrate = function (effect) {
  const pattern = PATTERNS[effect];
  if (!pattern || typeof navigator.vibrate !== "function") return;
  if (!isSoundEnabled()) return;
  try {
    navigator.vibrate(pattern);
  } catch (err) {}
};
