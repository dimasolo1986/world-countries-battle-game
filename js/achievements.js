import { localization } from "./localization/ua.js";
import * as model from "./model.js";

const translate = (key) => localization[model.worldCountries.language][key];

export const ACHIEVEMENTS = [
  { id: "first_win", icon: "🥇", n: 1, total: (s) => s.wins >= 1 },
  {
    id: "sharp_eye",
    icon: "🦅",
    game: (g) => g.won && g.hintsUsed === 0,
  },
  {
    id: "trap_dodger",
    icon: "🛡️",
    game: (g) => g.won && g.trapsHit === 0,
  },
  { id: "high_scorer", icon: "🚀", n: 350, total: (s, n) => s.bestScore >= n },
  { id: "on_fire", icon: "🔥", n: 3, total: (s, n) => s.bestWinStreak >= n },
  { id: "dedicated", icon: "📅", n: 7, total: (s, n) => s.bestDayStreak >= n },
  {
    id: "friend_beater",
    icon: "🤝",
    n: 10,
    total: (s, n) => s.byMode.friend.wins >= n,
  },
  { id: "veteran", icon: "🎖️", n: 50, total: (s, n) => s.games >= n },
];

const text = (achievement, part) =>
  (translate(`ach.${achievement.id}.${part}`) || "").replace(
    "{n}",
    achievement.n,
  );

export const achievementName = (achievement) => text(achievement, "name");

export const dayKey = function (date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};

const previousDayKey = function () {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return dayKey(date);
};

export const updateStreaks = function (stats, won) {
  const today = dayKey();
  if (stats.lastPlayedDay !== today) {
    stats.dayStreak =
      stats.lastPlayedDay === previousDayKey() ? stats.dayStreak + 1 : 1;
    stats.lastPlayedDay = today;
  } else if (!stats.dayStreak) {
    stats.dayStreak = 1;
  }
  stats.bestDayStreak = Math.max(stats.bestDayStreak, stats.dayStreak);
  stats.winStreak = won ? stats.winStreak + 1 : 0;
  stats.bestWinStreak = Math.max(stats.bestWinStreak, stats.winStreak);
};

export const currentDayStreak = function (stats) {
  const alive =
    stats.lastPlayedDay === dayKey() ||
    stats.lastPlayedDay === previousDayKey();
  return alive ? stats.dayStreak : 0;
};

export const unlockAchievements = function (stats, game = null) {
  const unlocked = [];
  ACHIEVEMENTS.forEach((achievement) => {
    if (stats.achievements[achievement.id]) return;
    const earned = achievement.total
      ? achievement.total(stats, achievement.n)
      : game
        ? achievement.game(game)
        : false;
    if (!earned) return;
    stats.achievements[achievement.id] = Date.now();
    unlocked.push(achievement);
  });
  return unlocked;
};

export const renderAchievements = function (stats, body) {
  const earned = ACHIEVEMENTS.filter(
    (achievement) => stats.achievements[achievement.id],
  ).length;
  const heading = document.createElement("div");
  heading.className = "stats-heading";
  heading.textContent = `🏅 ${translate("Achievements")}: ${earned} / ${ACHIEVEMENTS.length}`;
  body.appendChild(heading);
  const list = document.createElement("div");
  list.className = "ach-list";
  ACHIEVEMENTS.forEach((achievement) => {
    const item = document.createElement("div");
    item.className = "ach-item";
    if (!stats.achievements[achievement.id]) item.classList.add("ach-locked");
    const icon = document.createElement("span");
    icon.className = "ach-icon";
    icon.textContent = achievement.icon;
    const label = document.createElement("div");
    label.className = "ach-text";
    const name = document.createElement("div");
    name.className = "ach-name";
    name.textContent = text(achievement, "name");
    const description = document.createElement("div");
    description.className = "ach-desc";
    description.textContent = text(achievement, "desc");
    label.append(name, description);
    item.append(icon, label);
    list.appendChild(item);
  });
  body.appendChild(list);
};

const TOAST_VISIBLE_MS = 4500;
const TOAST_START_DELAY_MS = 1200;

export const showAchievementToasts = function (achievements) {
  if (!achievements.length) return;
  let stack = document.getElementById("ach-toast-stack");
  if (!stack) {
    stack = document.createElement("div");
    stack.id = "ach-toast-stack";
    document.body.appendChild(stack);
  }
  achievements.forEach((achievement, index) => {
    setTimeout(
      () => {
        const toast = document.createElement("div");
        toast.className = "ach-toast";
        const icon = document.createElement("span");
        icon.className = "ach-toast-icon";
        icon.textContent = achievement.icon;
        const label = document.createElement("div");
        const title = document.createElement("div");
        title.className = "ach-toast-title";
        title.textContent = translate("Achievement unlocked");
        const name = document.createElement("div");
        name.className = "ach-toast-name";
        name.textContent = text(achievement, "name");
        label.append(title, name);
        toast.append(icon, label);
        toast.addEventListener("click", () => toast.remove());
        stack.appendChild(toast);
        setTimeout(
          () => toast.classList.add("ach-toast-hide"),
          TOAST_VISIBLE_MS,
        );
        setTimeout(() => toast.remove(), TOAST_VISIBLE_MS + 400);
      },
      TOAST_START_DELAY_MS + index * 700,
    );
  });
  if (window.gtag) gtag("event", "achievement_unlocked");
};
