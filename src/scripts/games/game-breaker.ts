/* ==========================================================================
   Game 3: 1-Bit Pill Breaker (Breakout / Arkanoid)
   - Bouncing pixel ball shattering sleek capsule/pill tiles on warm paper/night
   - Top terracotta row takes 2 hits; teal & ink rows shatter in 1 hit
   - Mouse/touch glide + Arrow/A/D keys; Space to launch; localStorage high score
   ========================================================================== */

import { readLivePalette } from "../theme-palette";
import type { ArcadeCallbacks, ArcadeGameHandle } from "./game-jump";

const BEST_KEY = "kartik-arcade-breaker-best";
const W = 540;
const H = 260;
const PADDLE_W = 84;
const PADDLE_H = 8;
const PADDLE_Y = H - 22;
const BALL_R = 4.5;

interface PillBrick {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  tone: "accent" | "teal" | "ink";
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export function mountBreakerGame(
  host: HTMLElement,
  cb: ArcadeCallbacks
): ArcadeGameHandle {
  const canvas = document.createElement("canvas");
  canvas.className = "arcade-canvas arcade-canvas--tall";
  canvas.width = W;
  canvas.height = H;
  canvas.setAttribute("aria-label", "1-Bit Brick Breaker game canvas");
  host.innerHTML = "";
  host.appendChild(canvas);

  const ctx = canvas.getContext("2d")!;
  let palette = readLivePalette();

  let best = 0;
  try {
    best = Number(window.localStorage.getItem(BEST_KEY) || "0") || 0;
  } catch {
    best = 0;
  }

  let score = 0;
  let lives = 3;
  let level = 1;
  let state: "serve" | "playing" | "over" = "serve";

  let paddleX = (W - PADDLE_W) / 2;
  let ballX = W / 2;
  let ballY = PADDLE_Y - BALL_R - 2;
  let vx = 0;
  let vy = 0;

  let bricks: PillBrick[] = [];
  let sparks: Spark[] = [];
  const keys = { left: false, right: false };
  let rafId = 0;
  let lastT = performance.now();

  function buildBricks(): void {
    bricks = [];
    const cols = 8;
    const rows = 4;
    const padX = 24;
    const gapX = 8;
    const gapY = 8;
    const bw = Math.floor((W - padX * 2 - gapX * (cols - 1)) / cols);
    const bh = 13;
    const startY = 26;

    for (let r = 0; r < rows; r++) {
      const tone: PillBrick["tone"] =
        r === 0 ? "accent" : r === 1 ? "teal" : "ink";
      const hp = r === 0 ? 2 : 1;
      for (let c = 0; c < cols; c++) {
        bricks.push({
          x: padX + c * (bw + gapX),
          y: startY + r * (bh + gapY),
          w: bw,
          h: bh,
          hp,
          maxHp: hp,
          tone,
        });
      }
    }
  }

  function syncHud(): void {
    if (score > best) {
      best = score;
      try {
        window.localStorage.setItem(BEST_KEY, String(best));
      } catch {
        // ignore
      }
    }
    cb.setScore(
      `${score} · ${"♥".repeat(Math.max(0, lives))}`,
      String(best)
    );
  }

  function launchBall(): void {
    if (state === "over") {
      score = 0;
      lives = 3;
      level = 1;
      buildBricks();
    }
    state = "playing";
    const speed = 235 + (level - 1) * 28;
    const angle = (-Math.PI / 2) + (Math.random() * 0.5 - 0.25);
    vx = Math.cos(angle) * speed;
    vy = Math.sin(angle) * speed;
    cb.blip?.(560, 0.05);
    cb.setHint("Move mouse, touch, or use ← / → keys");
    syncHud();
  }

  function spawnSparks(x: number, y: number, color: string): void {
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 90;
      sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.28 + Math.random() * 0.16,
        color,
      });
    }
  }

  function movePaddleToClientX(clientX: number): void {
    const rect = canvas.getBoundingClientRect();
    const scaleX = W / rect.width;
    const lx = (clientX - rect.left) * scaleX;
    paddleX = Math.max(8, Math.min(W - PADDLE_W - 8, lx - PADDLE_W / 2));
  }

  function onPointerMove(e: PointerEvent): void {
    movePaddleToClientX(e.clientX);
  }

  function onPointerDown(e: PointerEvent): void {
    movePaddleToClientX(e.clientX);
    if (state !== "playing") {
      launchBall();
    }
  }

  function onKeyDown(e: KeyboardEvent): void {
    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = true;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = true;
    if (e.code === "Space" && state !== "playing") {
      e.preventDefault();
      launchBall();
    }
  }

  function onKeyUp(e: KeyboardEvent): void {
    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = false;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = false;
  }

  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  buildBricks();
  syncHud();
  cb.setHint("Click or press Space to launch · mouse / ← → to steer");

  function drawPill(x: number, y: number, w: number, h: number): void {
    const r = h / 2;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(x + r, y + h);
    ctx.arc(x + r, y + r, r, Math.PI / 2, (Math.PI * 3) / 2);
    ctx.closePath();
  }

  function update(dt: number): void {
    const keySpeed = 380;
    if (keys.left) paddleX = Math.max(8, paddleX - keySpeed * dt);
    if (keys.right) paddleX = Math.min(W - PADDLE_W - 8, paddleX + keySpeed * dt);

    // Update tiny 1-bit debris sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.life <= 0) sparks.splice(i, 1);
    }

    if (state === "serve") {
      ballX = paddleX + PADDLE_W / 2;
      ballY = PADDLE_Y - BALL_R - 2;
      return;
    }

    if (state !== "playing") return;

    ballX += vx * dt;
    ballY += vy * dt;

    // Wall bounces
    if (ballX - BALL_R <= 0) {
      ballX = BALL_R;
      vx = Math.abs(vx);
      cb.blip?.(340, 0.025);
    } else if (ballX + BALL_R >= W) {
      ballX = W - BALL_R;
      vx = -Math.abs(vx);
      cb.blip?.(340, 0.025);
    }
    if (ballY - BALL_R <= 0) {
      ballY = BALL_R;
      vy = Math.abs(vy);
      cb.blip?.(390, 0.025);
    }

    // Paddle bounce with angle reflection
    if (
      vy > 0 &&
      ballY + BALL_R >= PADDLE_Y &&
      ballY - BALL_R <= PADDLE_Y + PADDLE_H &&
      ballX + BALL_R >= paddleX &&
      ballX - BALL_R <= paddleX + PADDLE_W
    ) {
      const hitPos = (ballX - (paddleX + PADDLE_W / 2)) / (PADDLE_W / 2); // -1..1
      const clamped = Math.max(-0.92, Math.min(0.92, hitPos));
      const speed = Math.min(410, Math.hypot(vx, vy) * 1.015);
      const angle = clamped * (Math.PI * 0.36) - Math.PI / 2;
      vx = Math.cos(angle) * speed;
      vy = Math.sin(angle) * speed;
      ballY = PADDLE_Y - BALL_R - 0.5;
      cb.blip?.(480, 0.04);
    }

    // Brick collisions
    for (let i = bricks.length - 1; i >= 0; i--) {
      const b = bricks[i];
      const closestX = Math.max(b.x, Math.min(ballX, b.x + b.w));
      const closestY = Math.max(b.y, Math.min(ballY, b.y + b.h));
      const dx = ballX - closestX;
      const dy = ballY - closestY;
      if (dx * dx + dy * dy <= BALL_R * BALL_R) {
        if (Math.abs(dx) > Math.abs(dy)) {
          vx = -vx;
        } else {
          vy = -vy;
        }
        b.hp -= 1;
        const toneColor =
          b.tone === "accent"
            ? palette.accent
            : b.tone === "teal"
              ? palette.teal
              : palette.ink;
        spawnSparks(closestX, closestY, toneColor);

        if (b.hp <= 0) {
          score += b.maxHp === 2 ? 20 : 10;
          bricks.splice(i, 1);
          cb.blip?.(720, 0.04);
        } else {
          score += 5;
          cb.blip?.(520, 0.03);
        }
        syncHud();
        break;
      }
    }

    // Level cleared!
    if (bricks.length === 0) {
      level += 1;
      score += 50;
      buildBricks();
      state = "serve";
      cb.blip?.(880, 0.09);
      cb.setHint(`Stage ${level} — click or press Space to launch`);
      syncHud();
      return;
    }

    // Ball lost
    if (ballY - BALL_R > H) {
      lives -= 1;
      cb.blip?.(170, 0.13);
      if (lives <= 0) {
        state = "over";
        cb.setHint("Game over — click or press Space to play again");
      } else {
        state = "serve";
        cb.setHint(`${lives} ${lives === 1 ? "life" : "lives"} left — click or Space to launch`);
      }
      syncHud();
    }
  }

  function draw(): void {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = palette.paper;
    ctx.fillRect(0, 0, W, H);

    // Draw sleek capsule/pill bricks
    for (const b of bricks) {
      const color =
        b.tone === "accent"
          ? palette.accent
          : b.tone === "teal"
            ? palette.teal
            : palette.ink;

      drawPill(b.x, b.y, b.w, b.h);
      if (b.hp === 2) {
        ctx.fillStyle = color;
        ctx.fill();
      } else {
        ctx.fillStyle = palette.paper;
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }

    // Sparks
    for (const s of sparks) {
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), 2.5, 2.5);
    }

    // Paddle (sleek pill bar)
    drawPill(paddleX, PADDLE_Y, PADDLE_W, PADDLE_H);
    ctx.fillStyle = palette.ink;
    ctx.fill();

    // Crisp ball
    ctx.beginPath();
    ctx.fillStyle = palette.accent;
    ctx.arc(ballX, ballY, BALL_R, 0, Math.PI * 2);
    ctx.fill();

    if (state === "over") {
      ctx.font = '400 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = palette.muted;
      ctx.textAlign = "center";
      ctx.fillText("GAME OVER · CLICK OR PRESS SPACE", W / 2, H / 2 + 24);
    }
  }

  function loop(now: number): void {
    const dt = Math.min(0.035, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    update(dt);
    draw();
    rafId = window.requestAnimationFrame(loop);
  }

  rafId = window.requestAnimationFrame(loop);

  return {
    onThemeChange() {
      palette = readLivePalette();
    },
    destroy() {
      window.cancelAnimationFrame(rafId);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    },
  };
}
