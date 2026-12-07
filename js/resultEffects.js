const CONFETTI_COLORS = ["#5b8def", "#8b5cf6", "#f97316", "#10b981", "#facc15"];

const OVERLAY_Z_INDEX = 1056;

const rand = (min, max) => min + Math.random() * (max - min);

function prefersReducedMotion() {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

let activeOverlay = null;

function removeOverlay() {
  if (activeOverlay) {
    activeOverlay.remove();
    activeOverlay = null;
  }
}

function createOverlay() {
  removeOverlay();
  const overlay = document.createElement("div");
  overlay.style.cssText =
    "position:fixed;top:0;left:0;right:0;bottom:0;overflow:hidden;" +
    `pointer-events:none;z-index:${OVERLAY_Z_INDEX};`;
  document.body.appendChild(overlay);
  activeOverlay = overlay;
  return overlay;
}

function makeRunner(overlay) {
  let pending = 0;
  return function run(el, keyframes, options) {
    overlay.appendChild(el);
    pending++;
    const anim = el.animate(keyframes, { fill: "forwards", ...options });
    const done = () => {
      el.remove();
      if (--pending === 0 && activeOverlay === overlay) removeOverlay();
    };
    anim.onfinish = done;
    anim.oncancel = done;
  };
}

function confettiBurst(run, count, delay) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  for (let i = 0; i < count; i++) {
    const fromLeft = i % 2 === 0;
    const size = rand(6, 11);
    const el = document.createElement("div");
    el.style.cssText =
      `position:absolute;top:-12px;${fromLeft ? "left:0" : "right:0"};` +
      `width:${size}px;height:${i % 3 === 0 ? size : size * 0.5}px;` +
      `background:${CONFETTI_COLORS[i % CONFETTI_COLORS.length]};` +
      `border-radius:${i % 4 === 0 ? "50%" : "1px"};will-change:transform,opacity;`;
    const dir = fromLeft ? 1 : -1;
    const endX = dir * rand(w * 0.1, w * 0.6);
    const midX = endX * 0.5 + rand(-30, 30);
    const fall = h + 40;
    const spin = rand(360, 1080) * (Math.random() < 0.5 ? -1 : 1);
    run(
      el,
      [
        { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
        {
          transform: `translate(${midX}px,${fall * 0.35}px) rotate(${spin * 0.4}deg)`,
          opacity: 1,
          offset: 0.4,
        },
        {
          transform: `translate(${endX}px,${fall}px) rotate(${spin}deg)`,
          opacity: 0.8,
        },
      ],
      {
        duration: rand(2500, 3500),
        delay: delay + rand(0, 400),
        easing: "cubic-bezier(.2,.6,.4,1)",
      },
    );
  }
}

function playWin(overlay) {
  const run = makeRunner(overlay);
  const glow = document.createElement("div");
  glow.style.cssText =
    "position:absolute;top:0;left:0;right:0;bottom:0;" +
    "background:radial-gradient(circle at 50% 40%,rgba(250,204,21,.35),rgba(250,204,21,0) 65%);";
  run(glow, [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], {
    duration: 1600,
  });
  confettiBurst(run, 40, 0);
  confettiBurst(run, 24, 700);
}

function playLose(overlay) {
  const run = makeRunner(overlay);
  const h = window.innerHeight;
  const w = window.innerWidth;
  const vignette = document.createElement("div");
  vignette.style.cssText =
    "position:absolute;top:0;left:0;right:0;bottom:0;" +
    "background:radial-gradient(circle at 50% 50%,rgba(30,41,59,0) 40%,rgba(30,41,59,.55) 100%);";
  run(
    vignette,
    [
      { opacity: 0 },
      { opacity: 1, offset: 0.25 },
      { opacity: 1, offset: 0.7 },
      { opacity: 0 },
    ],
    { duration: 3200 },
  );
  for (let i = 0; i < 26; i++) {
    const len = rand(14, 28);
    const el = document.createElement("div");
    el.style.cssText =
      `position:absolute;top:-30px;left:${rand(0, w)}px;width:2px;height:${len}px;` +
      "background:linear-gradient(rgba(148,163,184,0),rgba(148,163,184,.7));" +
      "border-radius:1px;will-change:transform,opacity;";
    run(
      el,
      [
        { transform: "translate(0,0)", opacity: 0 },
        { opacity: 1, offset: 0.1 },
        { transform: `translate(-18px,${h + 60}px)`, opacity: 0.6 },
      ],
      { duration: rand(1800, 2800), delay: rand(0, 900), easing: "linear" },
    );
  }
  const dialog = document.querySelector("#gameResultModal .modal-dialog");
  if (dialog && typeof dialog.animate === "function") {
    dialog.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(-4px)" },
        { transform: "translateX(4px)" },
        { transform: "translateX(-3px)" },
        { transform: "translateX(0)" },
      ],
      { duration: 400, delay: 150 },
    );
  }
}

export function playResultEffect(playerOneWon) {
  try {
    if (prefersReducedMotion()) return;
    if (typeof document.body.animate !== "function") return;

    let started = false;
    const modal = document.getElementById("gameResultModal");
    const start = () => {
      if (started) return;
      started = true;
      clearTimeout(fallback);
      const overlay = createOverlay();
      if (playerOneWon) playWin(overlay);
      else playLose(overlay);
    };
    const fallback = setTimeout(start, 500);
    if (modal) {
      modal.addEventListener("shown.bs.modal", start, { once: true });
      modal.addEventListener("hidden.bs.modal", removeOverlay, { once: true });
    }
  } catch {
    removeOverlay();
  }
}
