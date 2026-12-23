const ORIGIN_MAX_AGE_MS = 2500;
const STACK_WINDOW_MS = 900;
const STACK_STEP_PX = 24;
const POPUP_Z_INDEX = 660;

let origin = null;
let lastPopup = { at: 0, level: 0 };

const reducedMotion = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const parseScore = (text) => {
  const value = parseInt(String(text).replace(/[^\d-]/g, ""), 10);
  return Number.isNaN(value) ? 0 : value;
};

export const markScoreOrigin = function (container, countryBoundary) {
  try {
    const containerRect = container.getBoundingClientRect();
    const rect = countryBoundary.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
    origin = {
      container,
      x: clamp(
        rect.left + rect.width / 2 - containerRect.left,
        30,
        containerRect.width - 30,
      ),
      y: clamp(
        rect.top + rect.height / 2 - containerRect.top,
        60,
        containerRect.height - 20,
      ),
      at: performance.now(),
    };
  } catch (err) {}
};

const popupPosition = function (scoreElement) {
  const now = performance.now();
  if (
    origin &&
    origin.container.isConnected &&
    now - origin.at < ORIGIN_MAX_AGE_MS
  ) {
    return { container: origin.container, x: origin.x, y: origin.y };
  }
  const container = scoreElement.closest(".leaflet-container");
  if (!container) return null;
  const containerRect = container.getBoundingClientRect();
  const rect = scoreElement.getBoundingClientRect();
  if (!rect.width) return null;
  const onLeft = rect.left - containerRect.left < containerRect.width / 2;
  return {
    container,
    x: (onLeft ? rect.right + 34 : rect.left - 34) - containerRect.left,
    y: rect.top + rect.height / 2 - containerRect.top + 16,
    zIndex: 1001,
  };
};

const showPopup = function (scoreElement, delta) {
  const position = popupPosition(scoreElement);
  if (!position) return;
  const now = performance.now();
  const level = now - lastPopup.at < STACK_WINDOW_MS ? lastPopup.level + 1 : 0;
  lastPopup = { at: now, level };

  const positive = delta > 0;
  const popup = document.createElement("div");
  popup.textContent = `${positive ? "+" : "−"}${Math.abs(delta)}`;
  popup.style.cssText =
    `position:absolute; left:${position.x}px; top:${position.y - level * STACK_STEP_PX}px; ` +
    `z-index:${position.zIndex || POPUP_Z_INDEX}; pointer-events:none; opacity:0; white-space:nowrap; ` +
    "margin:-14px 0 0 -30px; width:60px; text-align:center; " +
    "font-family:Poppins, Inter, sans-serif; font-weight:700; font-size:1.25rem; line-height:28px; " +
    `color:${positive ? "#16a34a" : "#dc2626"}; ` +
    "text-shadow:0 0 3px #fff, 0 0 3px #fff, 0 0 6px #fff, 0 1px 3px rgba(15,23,42,0.45);";
  position.container.appendChild(popup);

  if (typeof popup.animate !== "function") {
    popup.style.opacity = "1";
    setTimeout(() => popup.remove(), 1200);
    return;
  }
  const still = reducedMotion();
  const keyframes = still
    ? [
        { opacity: 0 },
        { opacity: 1, offset: 0.15 },
        { opacity: 1, offset: 0.75 },
        { opacity: 0 },
      ]
    : [
        { opacity: 0, transform: "translateY(6px) scale(0.5)" },
        { opacity: 1, transform: "translateY(-8px) scale(1.25)", offset: 0.18 },
        { opacity: 1, transform: "translateY(-16px) scale(1)", offset: 0.32 },
        { opacity: 1, transform: "translateY(-36px) scale(1)", offset: 0.75 },
        { opacity: 0, transform: "translateY(-52px) scale(0.9)" },
      ];
  const animation = popup.animate(keyframes, {
    duration: 1500,
    easing: "ease-out",
    fill: "both",
  });
  animation.onfinish = () => popup.remove();
  animation.oncancel = () => popup.remove();

  if (!still) {
    scoreElement.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(1.22)", offset: 0.3 },
        { transform: "scale(1)" },
      ],
      { duration: 450, easing: "ease-out" },
    );
  }
};

export const watchScoreField = function (scoreElement) {
  if (typeof MutationObserver !== "function") return;
  let previous = parseScore(scoreElement.textContent);
  new MutationObserver(() => {
    const current = parseScore(scoreElement.textContent);
    const delta = current - previous;
    previous = current;
    if (!delta) return;
    try {
      showPopup(scoreElement, delta);
    } catch (err) {}
  }).observe(scoreElement, {
    childList: true,
    characterData: true,
    subtree: true,
  });
};
