/* ==========================================================================
   Kartik Shukla — Lazy-Loaded Editorial Arcade <dialog> Controller
   - Imported dynamically ONLY when a user clicks one of the 3 game icons
   - Zero-card native <dialog> matching live paper / night theme tokens
   - Optional subtle 1-bit Web Audio blips ONLY when lofi sound is active
   ========================================================================== */

import type { ArcadeCallbacks, ArcadeGameHandle } from "./games/game-jump";

export type ArcadeGameId = "jump" | "latency" | "breaker";

const GAMES: { id: ArcadeGameId; label: string }[] = [
  { id: "jump", label: "Chibi Jump" },
  { id: "latency", label: "Beat Eve (380 ms)" },
  { id: "breaker", label: "Pill Breaker" },
];

let dialogEl: HTMLDialogElement | null = null;
let stageEl: HTMLElement | null = null;
let scoreEl: HTMLElement | null = null;
let bestEl: HTMLElement | null = null;
let hintEl: HTMLElement | null = null;
let tabButtons: HTMLButtonElement[] = [];

let activeHandle: ArcadeGameHandle | null = null;
let activeId: ArcadeGameId | null = null;
let mountSeq = 0;
let blipCtx: AudioContext | null = null;

function playBlip(freq: number, dur = 0.045): void {
  // Respect muted browsers: only play gentle retro blips if lofi audio is already on
  if (!window.KartikSite?.isLofiPlaying()) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!blipCtx) blipCtx = new AudioCtx();
    if (blipCtx.state === "suspended") {
      blipCtx.resume().catch(() => {});
    }
    const now = blipCtx.currentTime;
    const osc = blipCtx.createOscillator();
    const gain = blipCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(blipCtx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  } catch {
    // Ignore audio context limits
  }
}

function teardownCurrent(): void {
  if (activeHandle) {
    activeHandle.destroy();
    activeHandle = null;
  }
  activeId = null;
}

function ensureDialog(): HTMLDialogElement {
  if (dialogEl) return dialogEl;

  const dlg = document.createElement("dialog");
  dlg.className = "arcade-dialog";
  dlg.setAttribute("aria-label", "Mini games");
  dlg.innerHTML = `
    <div class="arcade-shell">
      <div class="arcade-head">
        <div class="arcade-tabs" role="tablist" aria-label="Choose mini game">
          ${GAMES.map(
            (g) =>
              `<button type="button" role="tab" class="arcade-tab" data-arcade-tab="${g.id}" aria-selected="false">${g.label}</button>`
          ).join("")}
        </div>
        <button type="button" class="arcade-close" data-arcade-close aria-label="Close mini game">esc ×</button>
      </div>
      <div class="arcade-stats">
        <span>score: <strong id="arcade-score">0</strong></span>
        <span>best: <strong id="arcade-best">0</strong></span>
      </div>
      <div id="arcade-stage" class="arcade-stage"></div>
      <p id="arcade-hint" class="arcade-hint"></p>
    </div>
  `;

  document.body.appendChild(dlg);
  dialogEl = dlg;
  stageEl = dlg.querySelector("#arcade-stage");
  scoreEl = dlg.querySelector("#arcade-score");
  bestEl = dlg.querySelector("#arcade-best");
  hintEl = dlg.querySelector("#arcade-hint");
  tabButtons = Array.from(dlg.querySelectorAll<HTMLButtonElement>("[data-arcade-tab]"));

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.arcadeTab as ArcadeGameId | undefined;
      if (id) void selectGame(id);
    });
  });

  dlg.querySelector("[data-arcade-close]")?.addEventListener("click", () => {
    dlg.close();
  });

  // Click backdrop outside shell closes cleanly
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg) dlg.close();
  });

  dlg.addEventListener("close", () => {
    teardownCurrent();
  });

  window.addEventListener("kartik:themechange", () => {
    activeHandle?.onThemeChange();
  });

  return dlg;
}

async function selectGame(id: ArcadeGameId): Promise<void> {
  if (!stageEl) return;
  if (id === activeId && activeHandle) return;

  teardownCurrent();
  const seq = ++mountSeq;
  activeId = id;

  tabButtons.forEach((btn) => {
    const active = btn.dataset.arcadeTab === id;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
  });

  stageEl.innerHTML = `<p class="arcade-loading">Loading…</p>`;

  const callbacks: ArcadeCallbacks = {
    setScore(score, best) {
      if (scoreEl) scoreEl.textContent = score;
      if (bestEl) bestEl.textContent = best;
    },
    setHint(hint) {
      if (hintEl) hintEl.textContent = hint;
    },
    blip: playBlip,
  };

  if (id === "jump") {
    const mod = await import("./games/game-jump");
    if (seq !== mountSeq || !dialogEl?.open || !stageEl) return;
    activeHandle = mod.mountJumpGame(stageEl, callbacks);
  } else if (id === "latency") {
    const mod = await import("./games/game-latency");
    if (seq !== mountSeq || !dialogEl?.open || !stageEl) return;
    activeHandle = mod.mountLatencyGame(stageEl, callbacks);
  } else {
    const mod = await import("./games/game-breaker");
    if (seq !== mountSeq || !dialogEl?.open || !stageEl) return;
    activeHandle = mod.mountBreakerGame(stageEl, callbacks);
  }
}

export async function openArcade(id: ArcadeGameId): Promise<void> {
  const dlg = ensureDialog();
  if (!dlg.open) {
    dlg.showModal();
  }
  await selectGame(id);
}
