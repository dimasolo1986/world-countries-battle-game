import { localization } from "./localization/ua.js";
import * as model from "./model.js";

const SIZE = 1080;
const SITE = "www.countriesguesser.com";
const SITE_URL = "https://www.countriesguesser.com";
const FONT = "Cambria, Georgia, 'Times New Roman', serif";
const FILE_NAME = "countries-guesser-result.jpg";
const FILE_TYPE = "image/jpeg";

let cardBlobPromise = null;
let cardData = null;

const t = (key) => localization[model.worldCountries.language][key] || key;

const loadImage = (src) =>
  new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

const roundRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

const fitText = (ctx, text, maxWidth, size, weight = "bold") => {
  let fontSize = size;
  do {
    ctx.font = `${weight} ${fontSize}px ${FONT}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    fontSize -= 2;
  } while (fontSize > 18);
  return fontSize;
};

const drawFlags = (ctx, flags, top, bottom) => {
  if (!flags.length) return;
  const areaWidth = SIZE - 160;
  const areaHeight = bottom - top;
  const ratio = 0.68;
  const gap = 14;
  let width = 150;
  let perRow = 1;
  for (; width >= 30; width -= 2) {
    perRow = Math.max(1, Math.floor((areaWidth + gap) / (width + gap)));
    const rows = Math.ceil(flags.length / perRow);
    if (rows * (width * ratio + gap) - gap <= areaHeight) break;
  }
  const height = width * ratio;
  const rows = Math.ceil(flags.length / perRow);
  let y = top + (areaHeight - (rows * (height + gap) - gap)) / 2;
  for (let row = 0; row < rows; row++) {
    const rowFlags = flags.slice(row * perRow, (row + 1) * perRow);
    const rowWidth = rowFlags.length * (width + gap) - gap;
    let x = (SIZE - rowWidth) / 2;
    rowFlags.forEach((flag) => {
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 3;
      roundRect(ctx, x, y, width, height, 6);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.restore();
      ctx.save();
      roundRect(ctx, x, y, width, height, 6);
      ctx.clip();
      ctx.drawImage(flag, x, y, width, height);
      ctx.restore();
      x += width + gap;
    });
    y += height + gap;
  }
};

const renderCard = async function (data) {
  const flags = (await Promise.all(data.flagUrls.map(loadImage))).filter(
    Boolean,
  );
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  const accent = data.won ? "#34d399" : "#f87171";

  const background = ctx.createLinearGradient(0, 0, SIZE, SIZE);
  background.addColorStop(0, "#0f2747");
  background.addColorStop(1, "#1e5aa8");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.07)";
  ctx.lineWidth = 2;
  for (let radius = 160; radius < 1500; radius += 130) {
    ctx.beginPath();
    ctx.arc(SIZE, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = accent;
  ctx.lineWidth = 10;
  roundRect(ctx, 25, 25, SIZE - 50, SIZE - 50, 36);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = "#ffffff";
  fitText(
    ctx,
    "🌍 " + t("World Country Alliances Guesser Game"),
    SIZE - 160,
    46,
  );
  ctx.fillText(
    "🌍 " + t("World Country Alliances Guesser Game"),
    SIZE / 2,
    110,
  );

  ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
  const mode = data.daily
    ? `📅 ${t("Daily challenge")}`
    : data.mode === "friend"
      ? t("Play With A Friend Mode")
      : t("Play With An AI");
  fitText(ctx, mode, SIZE - 200, 32, "normal");
  ctx.fillText(mode, SIZE / 2, 170);

  ctx.fillStyle = accent;
  const heading = data.won
    ? "👏 " + t("Congratulations! You won the game!")
    : "💔 " + t("Sorry, You lost the game...");
  fitText(ctx, heading, SIZE - 160, 54);
  ctx.fillText(heading, SIZE / 2, 265);

  ctx.fillStyle = "#ffffff";
  ctx.font = `bold 210px ${FONT}`;
  ctx.fillText(String(data.score), SIZE / 2, 430);
  ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
  ctx.font = `normal 40px ${FONT}`;
  ctx.fillText(`🏅 ${t("Score")}, ${t("Points")}`, SIZE / 2, 555);

  const chips = [
    `🌍 ${data.guessed} / ${data.total}`,
    `💣 ${t("Traps hit")}: ${data.trapsHit}`,
    `💡 ${t("Hints used")}: ${data.hintsUsed}`,
  ];
  let chipFont = 32;
  const chipPadding = 22;
  const chipGap = 16;
  let widths = [];
  for (; chipFont >= 18; chipFont -= 2) {
    ctx.font = `bold ${chipFont}px ${FONT}`;
    widths = chips.map((chip) => ctx.measureText(chip).width + chipPadding * 2);
    const total = widths.reduce((sum, w) => sum + w, 0) + chipGap * 2;
    if (total <= SIZE - 120) break;
  }
  let chipX =
    (SIZE - (widths.reduce((sum, w) => sum + w, 0) + chipGap * 2)) / 2;
  chips.forEach((chip, index) => {
    roundRect(ctx, chipX, 615, widths[index], 64, 32);
    ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(chip, chipX + widths[index] / 2, 648);
    chipX += widths[index] + chipGap;
  });

  const badges = (data.newAchievements || [])
    .slice(0, 3)
    .map((item) => ({ label: `${item.icon} ${item.name}`, gold: true }));
  if (data.achievements) {
    badges.push({
      label: `🏅 ${t("Achievements")}: ${data.achievements.earned} / ${data.achievements.total}`,
      gold: false,
    });
  }
  if (badges.length) {
    let badgeFont = 28;
    let badgeWidths = [];
    const rowWidth = () =>
      badgeWidths.reduce((sum, w) => sum + w, 0) +
      chipGap * (badges.length - 1);
    for (; badgeFont >= 16; badgeFont -= 2) {
      ctx.font = `bold ${badgeFont}px ${FONT}`;
      badgeWidths = badges.map(
        (badge) => ctx.measureText(badge.label).width + chipPadding * 2,
      );
      if (rowWidth() <= SIZE - 120) break;
    }
    let badgeX = (SIZE - rowWidth()) / 2;
    badges.forEach((badge, index) => {
      roundRect(ctx, badgeX, 695, badgeWidths[index], 54, 27);
      ctx.fillStyle = badge.gold ? "#f59e0b" : "rgba(255, 255, 255, 0.14)";
      ctx.fill();
      ctx.fillStyle = badge.gold ? "#12213b" : "#ffffff";
      ctx.fillText(badge.label, badgeX + badgeWidths[index] / 2, 723);
      badgeX += badgeWidths[index] + chipGap;
    });
  }

  drawFlags(ctx, flags, badges.length ? 775 : 715, 945);

  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillText(`${SITE}  •  ${data.date}`, SIZE / 2, 1000);

  return new Promise((resolve) => canvas.toBlob(resolve, FILE_TYPE, 0.92));
};

export const setResultCardData = function (data) {
  cardData = {
    ...data,
    date: new Date().toLocaleDateString(),
  };
  cardBlobPromise = renderCard(cardData).catch(() => null);
};

const downloadCard = function (blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = FILE_NAME;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};

export const shareResultCard = async function () {
  if (!cardBlobPromise || !cardData) return;
  const blob = await cardBlobPromise;
  if (!blob) return;
  const file = new File([blob], FILE_NAME, { type: FILE_TYPE });
  const content = {
    files: [file],
    title: t("World Country Alliances Guesser Game"),
    text: `${t("World Country Alliances Guesser Game")} | ${t("Score")}: ${cardData.score} ${t("Points")} | ${SITE_URL}`,
  };
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share(content);
      if (window.gtag) gtag("event", "share_result_card");
    } catch (error) {
      if (error && error.name !== "AbortError") downloadCard(blob);
    }
    return;
  }
  downloadCard(blob);
  if (window.gtag) gtag("event", "download_result_card");
};
