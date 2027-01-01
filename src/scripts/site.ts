/* ==========================================================================
   Kartik Shukla — Shared Editorial Site Script (Zero Dependencies)
   1. Dual Editorial Theme (paper <-> night) + window.KartikSite Palette API
   2. Zero-MP3 Generative Web Audio Lo-Fi Rhodes & Pink-Noise Rain Engine
   3. Click-to-Copy Email, Print CV, and Real Parse-Time Footnote
   ========================================================================== */

import {
  FALLBACK_PALETTES,
  getActiveTheme,
  type EditorialPalette,
  type ThemeName,
} from "./theme-palette";

const THEME_STORAGE_KEY = "kartik-theme";
const DEFAULT_EMAIL = "kartiksshukla04@gmail.com";

export function bootKartikSite(): void {
  if (typeof window === "undefined" || window.__kartikSiteBooted) return;
  window.__kartikSiteBooted = true;

  /* ------------------------------------------------------------------------
     1. THEME ENGINE & PUBLIC PALETTE API
     ------------------------------------------------------------------------ */

  function readStoredTheme(): ThemeName | null {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "paper" || saved === "night") return saved;
    } catch {
      // Storage unavailable (private/sandboxed context)
    }
    return null;
  }

  function writeStoredTheme(theme: ThemeName): void {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Storage unavailable
    }
  }

  function getTheme(): ThemeName {
    return getActiveTheme();
  }

  function getPalette(): EditorialPalette {
    const theme = getTheme();
    const fb = FALLBACK_PALETTES[theme];
    const styles = window.getComputedStyle(document.documentElement);
    const read = (varName: string, fallback: string) => {
      const val = styles.getPropertyValue(varName).trim();
      return val || fallback;
    };

    return {
      paper: read("--paper", fb.paper),
      ink: read("--ink", fb.ink),
      inkSoft: read("--ink-soft", fb.inkSoft),
      muted: read("--muted", fb.muted),
      rule: read("--rule", fb.rule),
      ruleStrong: read("--rule-strong", fb.ruleStrong),
      accent: read("--accent", fb.accent),
      teal: read("--teal", fb.teal),
      ochre: read("--ochre", fb.ochre),
    };
  }

  function updateThemeMeta(theme: ThemeName): void {
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "theme-color");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", theme === "night" ? "#161513" : "#faf8f4");
  }

  function renderThemeButton(btn: HTMLElement, theme: ThemeName): void {
    const isNight = theme === "night";
    btn.setAttribute("aria-pressed", String(isNight));
    btn.setAttribute(
      "aria-label",
      isNight ? "Switch to paper theme" : "Switch to night theme"
    );

    let paperSpan = btn.querySelector<HTMLSpanElement>('[data-opt="paper"]');
    let nightSpan = btn.querySelector<HTMLSpanElement>('[data-opt="night"]');

    if (!paperSpan || !nightSpan) {
      btn.textContent = "";
      paperSpan = document.createElement("span");
      paperSpan.className = "theme-opt";
      paperSpan.dataset.opt = "paper";
      paperSpan.textContent = "paper";

      const sep = document.createElement("span");
      sep.className = "theme-sep";
      sep.setAttribute("aria-hidden", "true");
      sep.textContent = " / ";

      nightSpan = document.createElement("span");
      nightSpan.className = "theme-opt";
      nightSpan.dataset.opt = "night";
      nightSpan.textContent = "night";

      btn.appendChild(paperSpan);
      btn.appendChild(sep);
      btn.appendChild(nightSpan);
    }

    paperSpan.classList.toggle("is-active", !isNight);
    nightSpan.classList.toggle("is-active", isNight);
  }

  function syncThemeButtons(theme: ThemeName): void {
    document.querySelectorAll<HTMLElement>("[data-theme-toggle]").forEach((btn) => {
      renderThemeButton(btn, theme);
    });
  }

  function applyTheme(
    nextTheme: ThemeName,
    options?: { persist?: boolean; emit?: boolean }
  ): ThemeName {
    const theme: ThemeName = nextTheme === "night" ? "night" : "paper";
    const opts = options ?? {};
    document.documentElement.dataset.theme = theme;
    updateThemeMeta(theme);

    if (opts.persist !== false) {
      writeStoredTheme(theme);
    }

    syncThemeButtons(theme);

    if (opts.emit !== false) {
      window.dispatchEvent(
        new CustomEvent("kartik:themechange", {
          detail: { theme, palette: getPalette() },
        })
      );
    }

    return theme;
  }

  let activeThemeTransition: ViewTransition | null = null;
  let themeTransitionSeq = 0;

  function prefersReducedMotion(): boolean {
    return Boolean(
      window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function resolveOrigin(
    event: Event | undefined,
    nextTheme: ThemeName
  ): { x: number; y: number } {
    if (
      event &&
      "clientX" in event &&
      "clientY" in event &&
      typeof (event as MouseEvent).clientX === "number" &&
      typeof (event as MouseEvent).clientY === "number" &&
      ((event as MouseEvent).detail > 0 ||
        (event as MouseEvent).clientX !== 0 ||
        (event as MouseEvent).clientY !== 0)
    ) {
      return {
        x: (event as MouseEvent).clientX,
        y: (event as MouseEvent).clientY,
      };
    }

    const trigger = event?.currentTarget as HTMLElement | null;
    const targetEl =
      trigger?.querySelector<HTMLElement>(`[data-opt="${nextTheme}"]`) ??
      trigger ??
      document.querySelector<HTMLElement>("[data-theme-toggle]");

    if (targetEl?.getBoundingClientRect) {
      const rect = targetEl.getBoundingClientRect();
      if (rect.width > 0 || rect.height > 0) {
        return {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        };
      }
    }

    return { x: window.innerWidth - 48, y: window.innerHeight - 28 };
  }

  function toggleTheme(event?: Event): ThemeName {
    const nextTheme: ThemeName = getTheme() === "night" ? "paper" : "night";

    if (
      typeof document.startViewTransition !== "function" ||
      prefersReducedMotion()
    ) {
      return applyTheme(nextTheme, { persist: true, emit: true });
    }

    const origin = resolveOrigin(event, nextTheme);
    const endRadius = Math.hypot(
      Math.max(origin.x, window.innerWidth - origin.x),
      Math.max(origin.y, window.innerHeight - origin.y)
    );

    if (
      activeThemeTransition &&
      typeof activeThemeTransition.skipTransition === "function"
    ) {
      try {
        activeThemeTransition.skipTransition();
      } catch {
        // Ignore if previous transition already settled
      }
    }

    const seq = ++themeTransitionSeq;
    const root = document.documentElement;
    root.classList.add("is-theme-transitioning");

    let transition: ViewTransition;
    try {
      transition = document.startViewTransition(() => {
        applyTheme(nextTheme, { persist: true, emit: true });
      });
    } catch {
      root.classList.remove("is-theme-transitioning");
      return applyTheme(nextTheme, { persist: true, emit: true });
    }

    activeThemeTransition = transition;

    transition.ready
      .then(() => {
        if (seq !== themeTransitionSeq) return;
        root.animate(
          {
            clipPath: [
              `circle(0px at ${origin.x}px ${origin.y}px)`,
              `circle(${endRadius}px at ${origin.x}px ${origin.y}px)`,
            ],
          },
          {
            duration: 560,
            easing: "cubic-bezier(0.32, 0.72, 0, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      })
      .catch(() => {
        // Transition skipped or aborted cleanly
      });

    transition.finished
      .catch(() => {})
      .finally(() => {
        if (seq === themeTransitionSeq) {
          root.classList.remove("is-theme-transitioning");
          activeThemeTransition = null;
        }
      });

    return nextTheme;
  }

  // Apply initial theme synchronously before essay scripts evaluate
  (() => {
    const currentAttr = document.documentElement.dataset.theme;
    const initial: ThemeName =
      currentAttr === "paper" || currentAttr === "night"
        ? currentAttr
        : readStoredTheme() || "paper";
    document.documentElement.dataset.theme = initial;
    updateThemeMeta(initial);
  })();

  /* ------------------------------------------------------------------------
     2. ZERO-MP3 GENERATIVE WEB AUDIO LO-FI ENGINE
        4-bar Rhodes jazz progression: Fmaj7 -> Em7 -> Dm9 -> Cmaj7 (~72 BPM)
        + soft 580 Hz low-pass pink-noise rain
     ------------------------------------------------------------------------ */

  const CHORDS: number[][] = [
    [174.61, 220.0, 261.63, 329.63], // Fmaj7: F3, A3, C4, E4
    [164.81, 196.0, 246.94, 293.66], // Em7:   E3, G3, B3, D4
    [146.83, 174.61, 261.63, 329.63], // Dm9:   D3, F3, C4, E4
    [130.81, 196.0, 246.94, 329.63], // Cmaj7: C3, G3, B3, E4
  ];

  const CHORD_INTERVAL_MS = 3333; // ~72 BPM (4 beats per chord)
  const MASTER_TARGET_GAIN = 0.16;
  const RAIN_GAIN = 0.018;

  const lofi: {
    playing: boolean;
    sessionId: number;
    ctx: AudioContext | null;
    masterGain: GainNode | null;
    chordBus: GainNode | null;
    rainLPF: BiquadFilterNode | null;
    rainBuffer: AudioBuffer | null;
    rainSource: AudioBufferSourceNode | null;
    rainGain: GainNode | null;
    chordIndex: number;
    chordTimer: number | null;
    stopTimer: number | null;
  } = {
    playing: false,
    sessionId: 0,
    ctx: null,
    masterGain: null,
    chordBus: null,
    rainLPF: null,
    rainBuffer: null,
    rainSource: null,
    rainGain: null,
    chordIndex: 0,
    chordTimer: null,
    stopTimer: null,
  };

  function createWarmSaturationCurve(drive: number): Float32Array<ArrayBuffer> {
    const samples = 1024;
    const curve = new Float32Array(new ArrayBuffer(samples * 4));
    const norm = Math.tanh(drive);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / (samples - 1) - 1;
      curve[i] = Math.tanh(drive * x) / norm;
    }
    return curve;
  }

  function createPinkNoiseBuffer(
    ctx: AudioContext,
    durationSec: number
  ): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Paul Kellet pink-noise approximation
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;

    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
      b6 = white * 0.115926;
    }

    // Seamless cross-fade at loop edges to prevent any loop click
    const fadeSamples = Math.min(2048, Math.floor(length * 0.05));
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const tailIdx = length - fadeSamples + i;
      data[tailIdx] = data[tailIdx] * (1 - t) + data[i] * t;
    }

    return buffer;
  }

  function ensureAudioGraph(): boolean {
    if (lofi.ctx) return true;

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    const ctx = new AudioCtx();

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.connect(ctx.destination);

    // Rhodes chord bus -> 950 Hz low-pass -> warm soft saturation -> master + echo
    const chordBus = ctx.createGain();
    chordBus.gain.setValueAtTime(0.85, ctx.currentTime);

    const chordLPF = ctx.createBiquadFilter();
    chordLPF.type = "lowpass";
    chordLPF.frequency.setValueAtTime(950, ctx.currentTime);
    chordLPF.Q.setValueAtTime(0.65, ctx.currentTime);

    const warmShaper = ctx.createWaveShaper();
    warmShaper.curve = createWarmSaturationCurve(1.35);
    warmShaper.oversample = "2x";

    chordBus.connect(chordLPF);
    chordLPF.connect(warmShaper);
    warmShaper.connect(masterGain);

    // Subtle warm tape-style delay echo
    const delayNode = ctx.createDelay(1.0);
    delayNode.delayTime.setValueAtTime(0.415, ctx.currentTime);

    const delayLPF = ctx.createBiquadFilter();
    delayLPF.type = "lowpass";
    delayLPF.frequency.setValueAtTime(640, ctx.currentTime);

    const delayFeedback = ctx.createGain();
    delayFeedback.gain.setValueAtTime(0.24, ctx.currentTime);

    const delayWet = ctx.createGain();
    delayWet.gain.setValueAtTime(0.2, ctx.currentTime);

    warmShaper.connect(delayNode);
    delayNode.connect(delayLPF);
    delayLPF.connect(delayFeedback);
    delayFeedback.connect(delayNode);
    delayLPF.connect(delayWet);
    delayWet.connect(masterGain);

    // Pink-noise rain chain (filtered at ~580 Hz, ultra-quiet gain ~0.018)
    const rainLPF = ctx.createBiquadFilter();
    rainLPF.type = "lowpass";
    rainLPF.frequency.setValueAtTime(580, ctx.currentTime);
    rainLPF.Q.setValueAtTime(0.5, ctx.currentTime);

    const rainHPF = ctx.createBiquadFilter();
    rainHPF.type = "highpass";
    rainHPF.frequency.setValueAtTime(90, ctx.currentTime);

    const rainGain = ctx.createGain();
    rainGain.gain.setValueAtTime(RAIN_GAIN, ctx.currentTime);

    rainLPF.connect(rainHPF);
    rainHPF.connect(rainGain);
    rainGain.connect(masterGain);

    lofi.ctx = ctx;
    lofi.masterGain = masterGain;
    lofi.chordBus = chordBus;
    lofi.rainLPF = rainLPF;
    lofi.rainGain = rainGain;
    lofi.rainBuffer = createPinkNoiseBuffer(ctx, 4.0);

    return true;
  }

  function startRainLoop(): void {
    if (!lofi.ctx || !lofi.rainBuffer || !lofi.rainLPF || lofi.rainSource) return;
    const src = lofi.ctx.createBufferSource();
    src.buffer = lofi.rainBuffer;
    src.loop = true;
    src.connect(lofi.rainLPF);
    src.start(lofi.ctx.currentTime);
    lofi.rainSource = src;
  }

  function stopRainLoop(): void {
    if (!lofi.rainSource) return;
    try {
      lofi.rainSource.stop();
      lofi.rainSource.disconnect();
    } catch {
      // Already stopped
    }
    lofi.rainSource = null;
  }

  function playRhodesChord(freqs: number[]): void {
    if (!lofi.ctx || !lofi.chordBus || !lofi.playing) return;

    const ctx = lofi.ctx;
    const chordBus = lofi.chordBus;
    const baseTime = ctx.currentTime + 0.04;
    const holdDur = CHORD_INTERVAL_MS / 1000;

    freqs.forEach((freq, idx) => {
      const tStart = baseTime + idx * 0.022;
      const tAttack = tStart + 0.095;
      const tDecay = tStart + 1.65;
      const tEnd = tStart + holdDur + 0.55;

      const oscSine = ctx.createOscillator();
      oscSine.type = "sine";
      oscSine.frequency.setValueAtTime(freq, tStart);
      oscSine.detune.setValueAtTime(-3 + (idx % 2) * 2, tStart);

      const oscTri = ctx.createOscillator();
      oscTri.type = "triangle";
      oscTri.frequency.setValueAtTime(freq, tStart);
      oscTri.detune.setValueAtTime(3 - (idx % 2) * 2, tStart);

      const sineGain = ctx.createGain();
      const triGain = ctx.createGain();
      const voiceGain = ctx.createGain();

      sineGain.gain.setValueAtTime(0.155, tStart);
      triGain.gain.setValueAtTime(0.052, tStart);

      voiceGain.gain.setValueAtTime(0.0001, tStart);
      voiceGain.gain.linearRampToValueAtTime(1.0, tAttack);
      voiceGain.gain.exponentialRampToValueAtTime(0.54, tDecay);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, tEnd);

      oscSine.connect(sineGain);
      oscTri.connect(triGain);
      sineGain.connect(voiceGain);
      triGain.connect(voiceGain);
      voiceGain.connect(chordBus);

      oscSine.start(tStart);
      oscTri.start(tStart);
      oscSine.stop(tEnd + 0.04);
      oscTri.stop(tEnd + 0.04);

      oscSine.onended = () => {
        oscSine.onended = null;
        try {
          oscSine.disconnect();
          oscTri.disconnect();
          sineGain.disconnect();
          triGain.disconnect();
          voiceGain.disconnect();
        } catch {
          // Already disconnected
        }
      };
    });
  }

  function triggerNextChord(): void {
    if (!lofi.playing) return;
    const chord = CHORDS[lofi.chordIndex % CHORDS.length];
    lofi.chordIndex = (lofi.chordIndex + 1) % CHORDS.length;
    playRhodesChord(chord);
  }

  function syncLofiButtons(): void {
    document
      .querySelectorAll<HTMLButtonElement>("[data-lofi-toggle]")
      .forEach((btn) => {
        btn.setAttribute("aria-pressed", String(lofi.playing));
        btn.textContent = lofi.playing ? "lofi: on" : "lofi: off";
        btn.setAttribute(
          "aria-label",
          lofi.playing
            ? "Turn off ambient lofi audio"
            : "Play quiet ambient lofi audio"
        );
      });
  }

  function startLofi(): void {
    if (!ensureAudioGraph() || !lofi.ctx || !lofi.masterGain) {
      document
        .querySelectorAll<HTMLButtonElement>("[data-lofi-toggle]")
        .forEach((btn) => {
          btn.textContent = "lofi: unavailable";
          btn.disabled = true;
        });
      return;
    }

    if (lofi.stopTimer !== null) {
      window.clearTimeout(lofi.stopTimer);
      lofi.stopTimer = null;
    }

    if (lofi.chordTimer !== null) {
      window.clearInterval(lofi.chordTimer);
      lofi.chordTimer = null;
    }

    lofi.playing = true;
    const mySession = ++lofi.sessionId;
    syncLofiButtons();

    const ctx = lofi.ctx;
    const masterGain = lofi.masterGain;

    const begin = () => {
      if (!lofi.playing || mySession !== lofi.sessionId) return;
      if (lofi.chordTimer !== null) {
        window.clearInterval(lofi.chordTimer);
        lofi.chordTimer = null;
      }

      const now = ctx.currentTime;
      const gainParam = masterGain.gain;
      const currentVal = Math.max(0.0001, gainParam.value);

      gainParam.cancelScheduledValues(now);
      gainParam.setValueAtTime(currentVal, now);
      gainParam.exponentialRampToValueAtTime(MASTER_TARGET_GAIN, now + 1.2);

      startRainLoop();
      triggerNextChord();
      lofi.chordTimer = window.setInterval(triggerNextChord, CHORD_INTERVAL_MS);
    };

    if (ctx.state === "suspended") {
      ctx
        .resume()
        .then(begin)
        .catch(() => {
          if (mySession !== lofi.sessionId) return;
          lofi.playing = false;
          syncLofiButtons();
        });
    } else {
      begin();
    }
  }

  function stopLofi(): void {
    lofi.playing = false;
    const mySession = ++lofi.sessionId;
    syncLofiButtons();

    if (lofi.chordTimer !== null) {
      window.clearInterval(lofi.chordTimer);
      lofi.chordTimer = null;
    }

    if (lofi.stopTimer !== null) {
      window.clearTimeout(lofi.stopTimer);
      lofi.stopTimer = null;
    }

    if (!lofi.ctx || !lofi.masterGain) return;

    const ctx = lofi.ctx;
    const now = ctx.currentTime;
    const gainParam = lofi.masterGain.gain;
    const currentVal = Math.max(0.0001, gainParam.value);

    gainParam.cancelScheduledValues(now);
    gainParam.setValueAtTime(currentVal, now);
    gainParam.exponentialRampToValueAtTime(0.0001, now + 0.45);

    lofi.stopTimer = window.setTimeout(() => {
      lofi.stopTimer = null;
      if (lofi.playing || mySession !== lofi.sessionId) return;
      stopRainLoop();
      if (lofi.ctx && lofi.ctx.state === "running") {
        lofi.ctx.suspend().catch(() => {});
      }
    }, 480);
  }

  function toggleLofi(): void {
    if (lofi.playing) {
      stopLofi();
    } else {
      startLofi();
    }
    window.dispatchEvent(
      new CustomEvent("kartik:lofichange", {
        detail: { playing: lofi.playing },
      })
    );
  }

  /* ------------------------------------------------------------------------
     3. CLICK-TO-COPY EMAIL, PRINT CV & PARSE-TIME FOOTNOTE
     ------------------------------------------------------------------------ */

  function fallbackCopyText(text: string): boolean {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const execCopy = Reflect.get(document, "execCommand") as
        | ((commandId: string) => boolean)
        | undefined;
      const ok = typeof execCopy === "function" ? execCopy.call(document, "copy") : false;
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }

  function bindCopyEmail(): void {
    document
      .querySelectorAll<HTMLElement>("[data-copy-email]")
      .forEach((el) => {
        let resetTimer: number | null = null;
        const usesSprite = el.hasAttribute("data-copy-sprite");
        const liveEl = el.querySelector<HTMLElement>("[data-copy-live]");
        let originalText = el.textContent ?? "";

        el.addEventListener("click", (event) => {
          const email =
            el.dataset.copyEmail?.trim() ||
            el.dataset.email?.trim() ||
            DEFAULT_EMAIL;

          const showCopied = () => {
            if (resetTimer !== null) {
              window.clearTimeout(resetTimer);
            }

            if (usesSprite) {
              // Restart the pop-up animation cleanly even on rapid repeat clicks
              el.classList.remove("is-copy-pop");
              void el.offsetWidth;
              el.classList.add("is-copy-pop");
              if (liveEl) {
                liveEl.textContent = `Copied ${email}`;
              }
              window.dispatchEvent(
                new CustomEvent("kartik:emailcopied", { detail: { email } })
              );
              resetTimer = window.setTimeout(() => {
                el.classList.remove("is-copy-pop");
                if (liveEl) liveEl.textContent = "";
                resetTimer = null;
              }, 1820);
              return;
            }

            if (resetTimer === null) {
              originalText = el.textContent ?? "";
            }
            el.textContent = "copied " + email;
            window.dispatchEvent(
              new CustomEvent("kartik:emailcopied", { detail: { email } })
            );
            resetTimer = window.setTimeout(() => {
              el.textContent = originalText;
              resetTimer = null;
            }, 1800);
          };

          event.preventDefault();
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard
              .writeText(email)
              .then(showCopied)
              .catch(() => {
                if (fallbackCopyText(email)) {
                  showCopied();
                } else {
                  window.location.href = "mailto:" + email;
                }
              });
          } else if (fallbackCopyText(email)) {
            showCopied();
          } else {
            window.location.href = "mailto:" + email;
          }
        });
      });
  }

  function bindPrintCv(): void {
    document.querySelectorAll<HTMLElement>("[data-print-cv]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.print();
      });
    });
  }

  function bindPerfFootnote(): void {
    const footnote = document.getElementById("perf-footnote");
    if (!footnote) return;

    function renderPerf(): void {
      if (!footnote) return;
      try {
        const entries = performance.getEntriesByType(
          "navigation"
        ) as PerformanceNavigationTiming[];
        const nav = entries && entries[0];
        if (!nav) return;

        const rawMs = nav.domInteractive - nav.responseStart;
        if (Number.isFinite(rawMs) && rawMs > 0 && rawMs < 15000) {
          const parseMs = Math.max(1, Math.round(rawMs));
          footnote.textContent = ` · Parsed in ${parseMs} ms`;
        }
      } catch {
        // Navigation Timing API unavailable
      }
    }

    if (document.readyState === "complete") {
      window.setTimeout(renderPerf, 0);
    } else {
      window.addEventListener("load", () => {
        window.setTimeout(renderPerf, 0);
      });
    }
  }

  function initDom(): void {
    const currentTheme = getTheme();
    syncThemeButtons(currentTheme);
    syncLofiButtons();

    document
      .querySelectorAll<HTMLElement>("[data-theme-toggle]")
      .forEach((btn) => {
        btn.addEventListener("click", toggleTheme);
      });

    document
      .querySelectorAll<HTMLElement>("[data-lofi-toggle]")
      .forEach((btn) => {
        btn.addEventListener("click", toggleLofi);
      });

    bindCopyEmail();
    bindPrintCv();
    bindPerfFootnote();
  }

  window.addEventListener("pagehide", () => {
    if (lofi.chordTimer !== null) {
      window.clearInterval(lofi.chordTimer);
      lofi.chordTimer = null;
    }
    if (lofi.stopTimer !== null) {
      window.clearTimeout(lofi.stopTimer);
      lofi.stopTimer = null;
    }
  });

  // Expose public API immediately for essay Canvas demos
  window.KartikSite = {
    getPalette,
    getTheme,
    setTheme: applyTheme,
    toggleTheme,
    isLofiPlaying: () => lofi.playing,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initDom);
  } else {
    initDom();
  }
}

bootKartikSite();
