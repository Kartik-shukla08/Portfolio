/* ==========================================================================
   Game 1: Chibi Jump — 1-Bit Runner starring Kartik's full-body pixel sprite
   - Uses /chibi-runner.png (4 transparent frames dynamically tinted to --ink):
       0: Run Stride A  |  1: Run Stride B  |  2: Mid-Air Jump  |  3: Oops Crash
   - Crisp custom-drawn programming language & dev-tool icon obstacles:
       Python, TypeScript, JavaScript, Docker Whale, Git Branch, C++
   - 1-bit sneaker dust puffs, speed-coupled stride cadence, saved high score
   ========================================================================== */

import { readLivePalette } from "../theme-palette";

export interface ArcadeGameHandle {
  destroy: () => void;
  onThemeChange: () => void;
}

export interface ArcadeCallbacks {
  setScore: (score: string, best: string) => void;
  setHint: (hint: string) => void;
  blip?: (freq: number, dur?: number) => void;
}

const BEST_KEY = "kartik-arcade-jump-best";
const W = 540;
const H = 220;
const GROUND_Y = 186;
const PLAYER_X = 52;
const PLAYER_SIZE = 58;
const TILE = 160;

type ObstacleKind = "python" | "ts" | "js" | "docker" | "git" | "cpp";

interface ObstacleSpec {
  kind: ObstacleKind;
  name: string;
  w: number;
  h: number;
}

const OBSTACLE_SPECS: ObstacleSpec[] = [
  { kind: "python", name: "Python",     w: 32, h: 32 },
  { kind: "ts",     name: "TypeScript", w: 30, h: 30 },
  { kind: "js",     name: "JavaScript", w: 30, h: 30 },
  { kind: "docker", name: "Docker",     w: 44, h: 30 },
  { kind: "git",    name: "Git conflict", w: 32, h: 32 },
  { kind: "cpp",    name: "C++",        w: 34, h: 36 },
];

interface Obstacle extends ObstacleSpec {
  x: number;
  passed: boolean;
}

interface DustPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
}

function hexToRgb(hex: string): [number, number, number] {
  const c = hex.trim().replace("#", "");
  if (c.length === 6) {
    return [
      parseInt(c.slice(0, 2), 16),
      parseInt(c.slice(2, 4), 16),
      parseInt(c.slice(4, 6), 16),
    ];
  }
  return [28, 27, 25];
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function mountJumpGame(
  host: HTMLElement,
  cb: ArcadeCallbacks
): ArcadeGameHandle {
  const canvas = document.createElement("canvas");
  canvas.className = "arcade-canvas";
  canvas.width = W;
  canvas.height = H;
  canvas.setAttribute("aria-label", "Chibi Jump game canvas");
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

  // Load 4-frame full-body runner strip: 0=RunA, 1=RunB, 2=Jump, 3=Oops
  const tintedFrames: HTMLCanvasElement[] = [];
  let rawStrip: HTMLImageElement | null = null;

  function buildTintedSprites(): void {
    if (!rawStrip) return;
    const [r, g, b] = hexToRgb(palette.ink);
    tintedFrames.length = 0;
    for (let f = 0; f < 4; f++) {
      const off = document.createElement("canvas");
      off.width = TILE;
      off.height = TILE;
      const octx = off.getContext("2d", { willReadFrequently: true });
      if (!octx) continue;
      octx.drawImage(rawStrip, f * TILE, 0, TILE, TILE, 0, 0, TILE, TILE);
      const imgData = octx.getImageData(0, 0, TILE, TILE);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] > 0) {
          d[i] = r;
          d[i + 1] = g;
          d[i + 2] = b;
        }
      }
      octx.putImageData(imgData, 0, 0);
      tintedFrames.push(off);
    }
  }

  const stripImg = new Image();
  stripImg.onload = () => {
    rawStrip = stripImg;
    buildTintedSprites();
  };
  stripImg.src = "/chibi-runner.png";

  let state: "ready" | "running" | "over" = "ready";
  let score = 0;
  let py = 0;
  let vy = 0;
  let wasAirborne = false;
  let speed = 250;
  let spawnIn = 0.65;
  let strideAccum = 0;
  let strideFrame: 0 | 1 = 0;
  let obstacles: Obstacle[] = [];
  let dust: DustPuff[] = [];
  let groundScroll = 0;
  let rafId = 0;
  let lastT = performance.now();

  cb.setScore("000", String(best).padStart(3, "0"));
  cb.setHint("Space / Up / tap to hurdle language & stack icons");

  function spawnDust(count: number, burstUp = false): void {
    for (let i = 0; i < count; i++) {
      const maxLife = 0.24 + Math.random() * 0.16;
      dust.push({
        x: PLAYER_X + 18 + Math.random() * 14,
        y: GROUND_Y - 2 - Math.random() * 3,
        vx: -speed * (0.22 + Math.random() * 0.25),
        vy: burstUp ? -(22 + Math.random() * 44) : -(6 + Math.random() * 18),
        size: Math.random() > 0.5 ? 2.5 : 2,
        life: maxLife,
        maxLife,
      });
    }
  }

  function resetAndStart(): void {
    state = "running";
    score = 0;
    py = 0;
    vy = 0;
    wasAirborne = false;
    speed = 255;
    spawnIn = 0.55;
    strideAccum = 0;
    strideFrame = 0;
    obstacles = [];
    dust = [];
    cb.setScore("000", String(best).padStart(3, "0"));
    cb.setHint("Space / Up / tap to jump");
    jump();
  }

  function jump(): void {
    if (state === "ready" || state === "over") {
      resetAndStart();
      return;
    }
    if (py <= 2) {
      vy = 545;
      wasAirborne = true;
      spawnDust(5, true);
      cb.blip?.(520, 0.055);
    }
  }

  function onKeyDown(e: KeyboardEvent): void {
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
      e.preventDefault();
      jump();
    }
  }

  function onPointerDown(e: PointerEvent): void {
    e.preventDefault();
    jump();
  }

  window.addEventListener("keydown", onKeyDown);
  canvas.addEventListener("pointerdown", onPointerDown);

  function spawnObstacle(): void {
    const spec = OBSTACLE_SPECS[Math.floor(Math.random() * OBSTACLE_SPECS.length)];
    obstacles.push({ ...spec, x: W + 24, passed: false });
  }

  function update(dt: number): void {
    // Always animate lingering dust puffs even right after crash
    for (let i = dust.length - 1; i >= 0; i--) {
      const p = dust[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) dust.splice(i, 1);
    }

    if (state !== "running") return;

    speed = Math.min(465, speed + dt * 9.5);
    groundScroll = (groundScroll + speed * dt) % 24;

    // Speed-coupled 2-frame alternating stride cycle (switches faster as speed climbs)
    if (py <= 1) {
      strideAccum += dt * (speed / 28);
      if (strideAccum >= 1) {
        strideAccum -= 1;
        strideFrame = strideFrame === 0 ? 1 : 0;
        if (Math.random() > 0.45) spawnDust(1, false);
      }
    }

    // Jump physics
    py += vy * dt;
    vy -= 1540 * dt;
    if (py <= 0) {
      if (wasAirborne) {
        spawnDust(4, true);
        wasAirborne = false;
      }
      py = 0;
      vy = 0;
    }

    // Score
    score += dt * 14;
    const intScore = Math.floor(score);
    if (intScore > best) {
      best = intScore;
    }
    cb.setScore(
      String(intScore).padStart(3, "0"),
      String(best).padStart(3, "0")
    );

    // Spawn obstacles
    spawnIn -= dt;
    if (spawnIn <= 0) {
      spawnObstacle();
      const minGap = Math.max(0.76, 1.38 - (speed - 255) / 540);
      spawnIn = minGap + Math.random() * 0.65;
    }

    // Forgiving hitbox tuned to Kartik's sneakers & torso
    const pLeft = PLAYER_X + 16;
    const pRight = PLAYER_X + PLAYER_SIZE - 15;
    const pBottom = GROUND_Y - py;
    const pTop = pBottom - PLAYER_SIZE + 12;

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const ob = obstacles[i];
      ob.x -= speed * dt;

      if (!ob.passed && ob.x + ob.w < pLeft) {
        ob.passed = true;
        cb.blip?.(740, 0.035);
      }

      const oLeft = ob.x + 4;
      const oRight = ob.x + ob.w - 4;
      const oTop = GROUND_Y - ob.h + 4;
      const oBottom = GROUND_Y;

      if (pRight > oLeft && pLeft < oRight && pBottom > oTop && pTop < oBottom) {
        state = "over";
        spawnDust(6, true);
        cb.blip?.(170, 0.14);
        try {
          window.localStorage.setItem(BEST_KEY, String(best));
        } catch {
          // ignore
        }
        cb.setHint(`Tripped on ${ob.name} — press Space or tap to retry`);
        break;
      }

      if (ob.x + ob.w < -30) {
        obstacles.splice(i, 1);
      }
    }
  }

  /* ------------------------------------------------------------------------
     Custom-Drawn Iconic Programming Language & Dev-Tool Obstacles
     ------------------------------------------------------------------------ */
  function drawObstacle(ob: Obstacle): void {
    const x = Math.round(ob.x);
    const y = GROUND_Y - ob.h;
    const { w, h } = ob;

    ctx.save();

    if (ob.kind === "ts" || ob.kind === "js") {
      // Classic square TS / JS mark
      const isTs = ob.kind === "ts";
      const color = isTs ? palette.teal : palette.ochre;
      roundedRectPath(ctx, x, y, w, h, 3);
      ctx.fillStyle = color;
      ctx.fill();

      ctx.font = '600 13px "IBM Plex Mono", monospace';
      ctx.fillStyle = palette.paper;
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      ctx.fillText(isTs ? "TS" : "JS", x + w - 3.5, y + h - 3);
    } else if (ob.kind === "python") {
      // Iconic dual interlocking Python snakes
      // Upper-left teal snake
      roundedRectPath(ctx, x + 7, y + 1, 17, 13, 5);
      ctx.fillStyle = palette.teal;
      ctx.fill();
      roundedRectPath(ctx, x + 1, y + 9, 13, 15, 5);
      ctx.fill();
      // Lower-right ochre snake
      roundedRectPath(ctx, x + 8, y + 18, 17, 13, 5);
      ctx.fillStyle = palette.ochre;
      ctx.fill();
      roundedRectPath(ctx, x + 18, y + 8, 13, 15, 5);
      ctx.fill();
      // Crisp separator notch & eyes
      ctx.strokeStyle = palette.paper;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + 8, y + 16);
      ctx.lineTo(x + 24, y + 16);
      ctx.stroke();
      ctx.fillStyle = palette.paper;
      ctx.beginPath();
      ctx.arc(x + 12, y + 6, 1.5, 0, Math.PI * 2);
      ctx.arc(x + 20, y + 26, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (ob.kind === "docker") {
      // 1-Bit Docker whale carrying stacked container cubes
      ctx.fillStyle = palette.teal;
      // Container blocks on top
      const bx = x + 9;
      const by = y + 3;
      const cs = 5.5;
      const gap = 1.5;
      const boxes: [number, number][] = [
        [0, 1], [1, 1], [2, 1], [3, 1],
        [1, 0], [2, 0],
      ];
      for (const [cx, cy] of boxes) {
        ctx.fillRect(bx + cx * (cs + gap), by + cy * (cs + gap), cs, cs);
      }
      // Whale hull facing left (swimming toward runner!)
      ctx.beginPath();
      ctx.moveTo(x + 3, y + 17);
      ctx.lineTo(x + 33, y + 17);
      ctx.quadraticCurveTo(x + 36, y + 12, x + 42, y + 12);
      ctx.quadraticCurveTo(x + 41, y + 18, x + 36, y + 21);
      ctx.quadraticCurveTo(x + 33, y + 30, x + 17, y + 30);
      ctx.quadraticCurveTo(x + 3, y + 30, x + 3, y + 17);
      ctx.closePath();
      ctx.fill();
      // Whale eye
      ctx.fillStyle = palette.paper;
      ctx.beginPath();
      ctx.arc(x + 10, y + 22, 1.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (ob.kind === "git") {
      // Classic rotated Git diamond with branching commit nodes
      const cx = x + w / 2;
      const cy = y + h / 2;
      const r = 14;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      roundedRectPath(ctx, -r * 0.78, -r * 0.78, r * 1.56, r * 1.56, 3);
      ctx.fillStyle = palette.accent;
      ctx.fill();
      ctx.restore();

      // Branch lines & commit dots inside diamond
      ctx.strokeStyle = palette.paper;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cx, y + 8);
      ctx.lineTo(cx, y + h - 8);
      ctx.moveTo(cx, cy - 2);
      ctx.lineTo(cx + 6, cy + 4);
      ctx.stroke();

      ctx.fillStyle = palette.paper;
      for (const [dx, dy] of [[cx, y + 9], [cx, y + h - 9], [cx + 6, cy + 4]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Crisp C++ hexagon badge
      const cx = x + w / 2;
      const cy = y + h / 2;
      const rx = w / 2 - 1;
      const ry = h / 2 - 1;
      ctx.beginPath();
      ctx.moveTo(cx, cy - ry);
      ctx.lineTo(cx + rx, cy - ry * 0.48);
      ctx.lineTo(cx + rx, cy + ry * 0.48);
      ctx.lineTo(cx, cy + ry);
      ctx.lineTo(cx - rx, cy + ry * 0.48);
      ctx.lineTo(cx - rx, cy - ry * 0.48);
      ctx.closePath();
      ctx.fillStyle = palette.paper;
      ctx.fill();
      ctx.strokeStyle = palette.ink;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.font = '600 10.5px "IBM Plex Mono", monospace';
      ctx.fillStyle = palette.ink;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("C++", cx, cy + 0.5);
    }

    ctx.restore();
  }

  function draw(): void {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = palette.paper;
    ctx.fillRect(0, 0, W, H);

    // Subtle ground baseline + scrolling 1-bit pebbles
    ctx.strokeStyle = palette.ruleStrong;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y + 0.5);
    ctx.lineTo(W, GROUND_Y + 0.5);
    ctx.stroke();

    ctx.fillStyle = palette.ruleStrong;
    for (let gx = -groundScroll; gx < W; gx += 24) {
      ctx.fillRect(Math.round(gx), GROUND_Y + 5, 4, 1);
      ctx.fillRect(Math.round(gx + 13), GROUND_Y + 9, 2, 1);
    }

    // 1-bit dust puffs
    for (const p of dust) {
      ctx.globalAlpha = Math.max(0.15, p.life / p.maxLife) * 0.7;
      ctx.fillStyle = palette.muted;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // Programming language & dev-tool obstacles
    for (const ob of obstacles) {
      drawObstacle(ob);
    }

    // Choose runner sprite frame:
    //  - Crash: frame 3 (Oops!)
    //  - Airborne: frame 2 (Joyful mid-air leap!)
    //  - Running: alternate frame 0 <-> frame 1
    //  - Ready: frame 0
    let frameIdx = 0;
    if (state === "over") {
      frameIdx = 3;
    } else if (py > 2) {
      frameIdx = 2;
    } else if (state === "running") {
      frameIdx = strideFrame;
    }

    // Subtle 1.5px spring bounce on stride B for crisp tactile feel
    const strideLift = state === "running" && py === 0 && strideFrame === 1 ? 2 : 0;
    const drawY = Math.round(GROUND_Y - PLAYER_SIZE - py - strideLift + 3);
    const sprite = tintedFrames[frameIdx];

    ctx.imageSmoothingEnabled = false;
    if (sprite) {
      ctx.drawImage(sprite, PLAYER_X, drawY, PLAYER_SIZE, PLAYER_SIZE);
    } else {
      ctx.strokeStyle = palette.ink;
      ctx.strokeRect(PLAYER_X + 8, drawY + 6, PLAYER_SIZE - 16, PLAYER_SIZE - 10);
    }

    if (state === "ready" || state === "over") {
      ctx.font = '400 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = palette.muted;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        state === "ready" ? "PRESS SPACE OR TAP TO RUN" : "OOPS! · SPACE / TAP TO RETRY",
        W / 2,
        56
      );
    }
  }

  function loop(now: number): void {
    const dt = Math.min(0.04, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    update(dt);
    draw();
    rafId = window.requestAnimationFrame(loop);
  }

  rafId = window.requestAnimationFrame(loop);

  return {
    onThemeChange() {
      palette = readLivePalette();
      buildTintedSprites();
    },
    destroy() {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", onKeyDown);
      canvas.removeEventListener("pointerdown", onPointerDown);
    },
  };
}
