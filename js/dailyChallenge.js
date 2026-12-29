const STORAGE_KEY = "dailyChallenge";

export const DAILY_SETTINGS = {
  onlyIndependentCountries: true,
  hintsType: "All Hints",
  hitTime: 60,
  bonusCountries: 10,
  difficulty: "normal",
};

export const dailyKey = () => new Date().toISOString().slice(0, 10);

export const getDailyAttempt = function () {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (stored && stored.day === dailyKey()) return stored;
  } catch {
    // unreadable value: treat as not played
  }
  return null;
};

const save = function (attempt) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(attempt));
  } catch {
    // storage blocked: the attempt cannot be remembered, the game still works
  }
};

export const markDailyStarted = function (day) {
  save({ day, finished: false });
};

export const markDailyFinished = function (day, score, won) {
  save({ day, finished: true, score, won });
};
