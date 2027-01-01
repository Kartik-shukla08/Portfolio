/* ==========================================================================
   Game 2: Beat Eve (380 ms) — 5-Round Human Reaction Latency Test
   - Compares your p50 millisecond reflex against Eve S2S (~380 ms)
     and a traditional cascaded voice pipeline (~1,860 ms)
   - Catches early clicks honestly; supports click, tap, or Spacebar
   ========================================================================== */

import { readLivePalette } from "../theme-palette";
import type { ArcadeCallbacks, ArcadeGameHandle } from "./game-jump";

const BEST_KEY = "kartik-arcade-latency-best";
const W = 540;
const H = 220;
const TOTAL_ROUNDS = 5;
const EVE_MS = 380;

type Phase = "intro" | "waiting" | "go" | "early" | "result" | "summary";

export function mountLatencyGame(
  host: HTMLElement,
  cb: ArcadeCallbacks
): ArcadeGameHandle {
  const canvas = document.createElement("canvas");
  canvas.className = "arcade-canvas";
  canvas.width = W;
  canvas.height = H;
  canvas.setAttribute("aria-label", "Beat Eve reaction latency test canvas");
  host.innerHTML = "";
  host.appendChild(canvas);

  const ctx = canvas.getContext("2d")!;
  let palette = readLivePalette();

  let bestMs = 0;
  try {
    bestMs = Number(window.localStorage.getItem(BEST_KEY) || "0") || 0;
  } catch {
    bestMs = 0;
  }

  let phase: Phase = "intro";
  let rounds: number[] = [];
  let goAt = 0;
  let lastMs = 0;
  let waitTimer: number | null = null;

  function fmtBest(): string {
    return bestMs > 0 ? `${bestMs} ms` : "—";
  }

  function median(nums: number[]): number {
    const s = [...nums].sort((a, b) => a - b);
    const mid = Math.floor(s.length / 2);
    return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
  }

  function clearWait(): void {
    if (waitTimer !== null) {
      window.clearTimeout(waitTimer);
      waitTimer = null;
    }
  }

  function startRound(): void {
    clearWait();
    phase = "waiting";
    cb.setScore(`round ${rounds.length + 1}/${TOTAL_ROUNDS}`, fmtBest());
    cb.setHint("Wait for the terracotta signal — don’t jump early");
    draw();

    const delay = 1100 + Math.random() * 1900;
    waitTimer = window.setTimeout(() => {
      waitTimer = null;
      phase = "go";
      goAt = performance.now();
      cb.blip?.(660, 0.045);
      draw();
    }, delay);
  }

  function handleAction(): void {
    if (phase === "intro" || phase === "summary") {
      rounds = [];
      startRound();
      return;
    }

    if (phase === "waiting") {
      clearWait();
      phase = "early";
      cb.blip?.(180, 0.11);
      cb.setHint("False start — click or press Space to retry this round");
      draw();
      return;
    }

    if (phase === "early" || phase === "result") {
      if (rounds.length >= TOTAL_ROUNDS) {
        phase = "summary";
        draw();
      } else {
        startRound();
      }
      return;
    }

    if (phase === "go") {
      lastMs = Math.max(1, Math.round(performance.now() - goAt));
      rounds.push(lastMs);
      cb.blip?.(lastMs <= EVE_MS ? 780 : 420, 0.05);

      if (bestMs === 0 || lastMs < bestMs) {
        bestMs = lastMs;
        try {
          window.localStorage.setItem(BEST_KEY, String(bestMs));
        } catch {
          // ignore
        }
      }

      if (rounds.length >= TOTAL_ROUNDS) {
        const med = median(rounds);
        phase = "summary";
        cb.setScore(`p50 ${med} ms`, fmtBest());
        cb.setHint(
          med <= EVE_MS
            ? `Faster than Eve’s ${EVE_MS} ms turnaround — click or Space to play again`
            : `Eve edged you out (${EVE_MS} ms) — click or Space for a rematch`
        );
      } else {
        phase = "result";
        cb.setScore(`${lastMs} ms`, fmtBest());
        cb.setHint(`Round ${rounds.length}/${TOTAL_ROUNDS} logged — click or Space for next`);
      }
      draw();
    }
  }

  function onKeyDown(e: KeyboardEvent): void {
    if (e.code === "Space" || e.code === "Enter") {
      e.preventDefault();
      handleAction();
    }
  }

  function onPointerDown(e: PointerEvent): void {
    e.preventDefault();
    handleAction();
  }

  window.addEventListener("keydown", onKeyDown);
  canvas.addEventListener("pointerdown", onPointerDown);

  function draw(): void {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = palette.paper;
    ctx.fillRect(0, 0, W, H);

    // Subtle hairline crosshair
    ctx.strokeStyle = palette.rule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(W / 2, 16);
    ctx.lineTo(W / 2, H - 16);
    ctx.moveTo(24, H / 2);
    ctx.lineTo(W - 24, H / 2);
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    if (phase === "intro") {
      ctx.font = '500 22px "Newsreader", Georgia, serif';
      ctx.fillStyle = palette.ink;
      ctx.fillText("Can you beat Eve’s 380 ms?", W / 2, 82);

      ctx.font = '400 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = palette.muted;
      ctx.fillText("5 rounds · click or press Space when the signal fires", W / 2, 118);

      ctx.fillStyle = palette.accent;
      ctx.fillText("[ CLICK OR PRESS SPACE TO BEGIN ]", W / 2, 158);
      return;
    }

    if (phase === "waiting") {
      // Quiet steady ring
      ctx.beginPath();
      ctx.strokeStyle = palette.ruleStrong;
      ctx.lineWidth = 1.5;
      ctx.arc(W / 2, H / 2, 26, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = '400 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = palette.muted;
      ctx.fillText("LISTENING… WAIT FOR SIGNAL", W / 2, H / 2 + 54);
      return;
    }

    if (phase === "go") {
      // Crisp terracotta target pulse
      ctx.fillStyle = palette.accent;
      ctx.fillRect(0, 0, W, 4);
      ctx.fillRect(0, H - 4, W, 4);

      ctx.beginPath();
      ctx.fillStyle = palette.accent;
      ctx.arc(W / 2, H / 2 - 6, 30, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = '500 13px "IBM Plex Mono", monospace';
      ctx.fillStyle = palette.paper;
      ctx.fillText("NOW!", W / 2, H / 2 - 5);

      ctx.font = '400 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = palette.accent;
      ctx.fillText("TAP OR HIT SPACE", W / 2, H / 2 + 52);
      return;
    }

    if (phase === "early") {
      ctx.font = '500 20px "Newsreader", Georgia, serif';
      ctx.fillStyle = palette.accent;
      ctx.fillText("Too early — barge-in false start.", W / 2, 96);
      ctx.font = '400 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = palette.muted;
      ctx.fillText("Click or press Space to retry round", W / 2, 134);
      return;
    }

    if (phase === "result") {
      const faster = lastMs <= EVE_MS;
      ctx.font = '500 32px "IBM Plex Mono", monospace';
      ctx.fillStyle = faster ? palette.teal : palette.accent;
      ctx.fillText(`${lastMs} ms`, W / 2, 86);

      ctx.font = '400 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = palette.inkSoft;
      ctx.fillText(
        faster
          ? `${EVE_MS - lastMs} ms faster than Eve S2S (${EVE_MS} ms)`
          : `${lastMs - EVE_MS} ms behind Eve S2S (${EVE_MS} ms)`,
        W / 2,
        124
      );
      ctx.fillStyle = palette.muted;
      ctx.fillText("Click or Space for next round", W / 2, 162);
      return;
    }

    // Summary comparison chart
    const med = median(rounds);
    const bars = [
      { label: `You (p50)`, val: med, color: med <= EVE_MS ? palette.teal : palette.accent },
      { label: `Eve S2S`, val: EVE_MS, color: palette.ink },
      { label: `Cascaded AI`, val: 1860, color: palette.ruleStrong },
    ];
    const maxVal = Math.max(1860, med);
    const leftX = 122;
    const barMaxW = 310;

    ctx.font = '500 12px "IBM Plex Mono", monospace';
    ctx.fillStyle = palette.ink;
    ctx.textAlign = "left";
    ctx.fillText(
      `5-ROUND SUMMARY · p50: ${med} ms · best: ${Math.min(...rounds)} ms`,
      28,
      36
    );

    bars.forEach((b, i) => {
      const y = 76 + i * 38;
      const bw = Math.max(10, Math.round((b.val / maxVal) * barMaxW));

      ctx.font = '400 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = palette.muted;
      ctx.textAlign = "right";
      ctx.fillText(b.label, leftX - 14, y + 6);

      ctx.fillStyle = b.color;
      ctx.fillRect(leftX, y, bw, 11);

      ctx.fillStyle = palette.ink;
      ctx.textAlign = "left";
      ctx.fillText(`${b.val} ms`, leftX + bw + 10, y + 6);
    });

    ctx.font = '400 10.5px "IBM Plex Mono", monospace';
    ctx.fillStyle = palette.muted;
    ctx.textAlign = "center";
    ctx.fillText("CLICK OR PRESS SPACE FOR ANOTHER 5 ROUNDS", W / 2, 198);
  }

  cb.setScore(`0/${TOTAL_ROUNDS}`, fmtBest());
  cb.setHint("Click or press Space to test your reflexes against Eve (380 ms)");
  draw();

  return {
    onThemeChange() {
      palette = readLivePalette();
      draw();
    },
    destroy() {
      clearWait();
      window.removeEventListener("keydown", onKeyDown);
      canvas.removeEventListener("pointerdown", onPointerDown);
    },
  };
}
