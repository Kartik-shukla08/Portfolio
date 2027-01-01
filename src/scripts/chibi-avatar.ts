/* ==========================================================================
   Kartik Shukla — 1-Bit Chibi Avatar with 4x4 Ordered Bayer Dither Dissolve
   - Loads a single 1440x160 transparent 9-frame sprite strip (/chibi-strip.png)
   - Dynamically tints pixels to live CSS --ink token (paper charcoal / night cream)
   - 4x4 ordered Bayer matrix pixel dissolve (~340ms), 100% interruptible
   - Calm 5s rotational shuffle (pauses on hover, hidden tab, or reduced motion)
   - Reacts to night theme, Web Audio lofi toggle, and click-to-copy email
   - Live Mumbai IST clock via Intl.DateTimeFormat
   ========================================================================== */

import { readLivePalette } from "./theme-palette";
import type { ArcadeGameId } from "./arcade-modal";

interface ChibiPose {
  id: string;
  frame: number; // 0..8 index inside /chibi-strip.png
  label: string;
  alt: string;
}

const POSES: ChibiPose[] = [
  { id: "coding",   frame: 1, label: "coding",         alt: "Pixel-art Kartik coding on a laptop" },
  { id: "coffee",   frame: 8, label: "coffee break",   alt: "Pixel-art Kartik sipping hot coffee" },
  { id: "shades",   frame: 5, label: "shipping",       alt: "Pixel-art Kartik adjusting sunglasses" },
  { id: "thinking", frame: 2, label: "debugging",      alt: "Pixel-art Kartik thinking through a problem" },
  { id: "lifting",  frame: 3, label: "lifting",        alt: "Pixel-art Kartik lifting a dumbbell" },
  { id: "wink",     frame: 0, label: "hey there",      alt: "Pixel-art Kartik winking" },
  { id: "sheepish", frame: 4, label: "oops",           alt: "Pixel-art Kartik grinning sheepishly" },
  { id: "heart",    frame: 7, label: "grateful",       alt: "Pixel-art Kartik making heart hands" },
  { id: "sleepy",   frame: 6, label: "night owl",      alt: "Pixel-art Kartik yawning sleepily" },
];

const TILE = 160;
const DISSOLVE_MS = 340;
const ROTATE_INTERVAL_MS = 5000;

// Classic 4x4 Bayer ordered dithering threshold matrix (normalized 0..15)
const BAYER_4X4 = [
  [0,  8,  2, 10],
  [12, 4, 14,  6],
  [3, 11,  1,  9],
  [15, 7, 13,  5],
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace("#", "");
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return [28, 27, 25];
}

function getInkRgb(): [number, number, number] {
  const palette = readLivePalette();
  return hexToRgb(palette.ink);
}

export function initChibiAvatar(): void {
  const canvas = document.getElementById("chibi-canvas") as HTMLCanvasElement | null;
  const trigger = document.getElementById("chibi-trigger") as HTMLButtonElement | null;
  const clockEl = document.getElementById("mumbai-clock");

  // 1. Live Mumbai IST clock
  if (clockEl) {
    const formatter = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const updateClock = () => {
      clockEl.textContent = formatter.format(new Date()) + " IST";
    };
    updateClock();
    const clockTimer = window.setInterval(updateClock, 30000);
    window.addEventListener("pagehide", () => window.clearInterval(clockTimer), { once: true });
  }

  // 2. Lazy-load mini-game overlay ONLY when an icon is actually clicked,
  //    plus an instant zero-shift whisper label on hover / keyboard focus
  const gameHint = document.getElementById("chibi-game-hint");
  const showGameHint = (btn: HTMLButtonElement) => {
    if (!gameHint) return;
    const label = btn.dataset.arcadeLabel;
    if (!label) return;
    gameHint.textContent = label;
    gameHint.dataset.align = btn.dataset.arcadeAlign || "left";
    gameHint.classList.add("is-visible");
  };
  const hideGameHint = () => {
    gameHint?.classList.remove("is-visible");
  };

  document
    .querySelectorAll<HTMLButtonElement>("[data-arcade-game]")
    .forEach((btn) => {
      btn.addEventListener("pointerenter", (e) => {
        if (e.pointerType === "touch") return;
        showGameHint(btn);
      });
      btn.addEventListener("pointerleave", hideGameHint);
      btn.addEventListener("focus", () => {
        if (btn.matches(":focus-visible")) showGameHint(btn);
      });
      btn.addEventListener("blur", hideGameHint);
      btn.addEventListener("click", () => {
        hideGameHint();
        const id = btn.dataset.arcadeGame as ArcadeGameId | undefined;
        if (!id) return;
        void import("./arcade-modal").then(({ openArcade }) => openArcade(id));
      });
    });

  if (!canvas || !trigger) return;
  const ctx = canvas.getContext("2d", { willReadFrequently: false });
  if (!ctx) return;

  const reducedMotion = Boolean(
    window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  // Extract alpha bitmaps for all 9 frames (160x160 each)
  const frameAlphas: Uint8Array[] = [];
  const outImage = ctx.createImageData(TILE, TILE);
  const outData = outImage.data;

  let currentPoseIdx = 0; // starts on "coding"
  let fromPoseIdx = 0;
  let inkRgb: [number, number, number] = getInkRgb();
  let animStart = 0;
  let rafId = 0;
  let isHovered = false;
  let tempRevertTimer: number | null = null;
  let rotateTimer: number | null = null;
  let loaded = false;

  function updateMeta(poseIdx: number): void {
    const pose = POSES[poseIdx];
    trigger?.setAttribute("aria-label", `${pose.alt}. Click to cycle pose.`);
  }

  function renderSolid(poseIdx: number): void {
    if (!loaded || !ctx) return;
    const alpha = frameAlphas[POSES[poseIdx].frame];
    if (!alpha) return;
    const [r, g, b] = inkRgb;
    for (let i = 0, p = 0; i < alpha.length; i++, p += 4) {
      outData[p] = r;
      outData[p + 1] = g;
      outData[p + 2] = b;
      outData[p + 3] = alpha[i];
    }
    ctx.putImageData(outImage, 0, 0);
  }

  function renderBayer(fromIdx: number, toIdx: number, progress: number): void {
    if (!loaded || !ctx) return;
    const alphaA = frameAlphas[POSES[fromIdx].frame];
    const alphaB = frameAlphas[POSES[toIdx].frame];
    if (!alphaA || !alphaB) return;
    const [r, g, b] = inkRgb;

    // 2x2 pixel Bayer cells give crisp, unmistakably retro pixel dissolve
    for (let y = 0; y < TILE; y++) {
      const bayerRow = BAYER_4X4[(y >> 1) & 3];
      const rowOffset = y * TILE;
      for (let x = 0; x < TILE; x++) {
        const threshold = (bayerRow[(x >> 1) & 3] + 0.5) / 16;
        const i = rowOffset + x;
        const p = i << 2;
        outData[p] = r;
        outData[p + 1] = g;
        outData[p + 2] = b;
        outData[p + 3] = progress >= threshold ? alphaB[i] : alphaA[i];
      }
    }
    ctx.putImageData(outImage, 0, 0);
  }

  function stepAnimation(now: number): void {
    const raw = (now - animStart) / DISSOLVE_MS;
    const progress = Math.min(1, Math.max(0, raw));
    if (progress >= 1) {
      renderSolid(currentPoseIdx);
      rafId = 0;
      return;
    }
    renderBayer(fromPoseIdx, currentPoseIdx, progress);
    rafId = window.requestAnimationFrame(stepAnimation);
  }

  function transitionTo(nextIdx: number): void {
    const bounded = ((nextIdx % POSES.length) + POSES.length) % POSES.length;
    if (bounded === currentPoseIdx) return;

    fromPoseIdx = currentPoseIdx;
    currentPoseIdx = bounded;
    updateMeta(currentPoseIdx);

    if (!loaded) return;

    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }

    if (reducedMotion || fromPoseIdx === currentPoseIdx) {
      renderSolid(currentPoseIdx);
      return;
    }

    animStart = performance.now();
    rafId = window.requestAnimationFrame(stepAnimation);
  }

  function findPoseIndex(id: string): number {
    const idx = POSES.findIndex((p) => p.id === id);
    return idx >= 0 ? idx : 0;
  }

  function startRotation(): void {
    if (reducedMotion) return;
    if (rotateTimer !== null) window.clearInterval(rotateTimer);
    rotateTimer = window.setInterval(() => {
      if (document.hidden || isHovered || !loaded || tempRevertTimer !== null) return;
      transitionTo(currentPoseIdx + 1);
    }, ROTATE_INTERVAL_MS);
  }

  function resetRotationTimer(): void {
    if (rotateTimer !== null) {
      window.clearInterval(rotateTimer);
      rotateTimer = null;
    }
    startRotation();
  }

  // Click to cycle immediately
  trigger.addEventListener("click", () => {
    if (tempRevertTimer !== null) {
      window.clearTimeout(tempRevertTimer);
      tempRevertTimer = null;
    }
    transitionTo(currentPoseIdx + 1);
    resetRotationTimer();
  });

  trigger.addEventListener("pointerenter", () => {
    isHovered = true;
  });

  trigger.addEventListener("pointerleave", () => {
    isHovered = false;
  });

  // React to paper / night theme change: re-tint ink immediately + match mood
  window.addEventListener("kartik:themechange", (e: Event) => {
    const detail = (e as CustomEvent<{ theme?: string }>).detail;
    inkRgb = getInkRgb();
    const isNight = detail?.theme === "night" || document.documentElement.dataset.theme === "night";
    const targetId = isNight
      ? "sleepy"
      : window.KartikSite?.isLofiPlaying()
        ? "coffee"
        : "coding";
    const targetIdx = findPoseIndex(targetId);
    if (targetIdx === currentPoseIdx) {
      renderSolid(currentPoseIdx);
    } else {
      transitionTo(targetIdx);
    }
    resetRotationTimer();
  });

  // React to Web Audio lofi toggle
  window.addEventListener("kartik:lofichange", (e: Event) => {
    const playing = Boolean((e as CustomEvent<{ playing?: boolean }>).detail?.playing);
    if (playing) {
      transitionTo(findPoseIndex("coffee"));
    } else {
      const isNight = document.documentElement.dataset.theme === "night";
      transitionTo(findPoseIndex(isNight ? "sleepy" : "coding"));
    }
    resetRotationTimer();
  });

  // React to click-to-copy email
  window.addEventListener("kartik:emailcopied", () => {
    const prevIdx = currentPoseIdx;
    transitionTo(findPoseIndex("wink"));
    if (tempRevertTimer !== null) window.clearTimeout(tempRevertTimer);
    tempRevertTimer = window.setTimeout(() => {
      tempRevertTimer = null;
      transitionTo(prevIdx);
    }, 3200);
  });

  window.addEventListener("pagehide", () => {
    if (rafId) window.cancelAnimationFrame(rafId);
    if (rotateTimer !== null) window.clearInterval(rotateTimer);
    if (tempRevertTimer !== null) window.clearTimeout(tempRevertTimer);
  });

  // Load sprite strip once and extract all 9 alpha masks
  const img = new Image();
  img.decoding = "async";
  img.onload = () => {
    const off = document.createElement("canvas");
    off.width = TILE * 9;
    off.height = TILE;
    const octx = off.getContext("2d", { willReadFrequently: true });
    if (!octx) return;
    octx.drawImage(img, 0, 0);

    for (let f = 0; f < 9; f++) {
      const data = octx.getImageData(f * TILE, 0, TILE, TILE).data;
      const mask = new Uint8Array(TILE * TILE);
      for (let i = 0; i < mask.length; i++) {
        mask[i] = data[(i << 2) + 3];
      }
      frameAlphas.push(mask);
    }

    loaded = true;
    inkRgb = getInkRgb();
    // Respect initial night mode on first paint
    const initialNight = document.documentElement.dataset.theme === "night";
    currentPoseIdx = initialNight ? findPoseIndex("sleepy") : 0;
    fromPoseIdx = currentPoseIdx;
    updateMeta(currentPoseIdx);
    renderSolid(currentPoseIdx);
    startRotation();
  };
  img.src = "/chibi-strip.png";
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initChibiAvatar);
} else {
  initChibiAvatar();
}
