/* ==========================================================================
   Kartik Shukla — Custom Editorial Topic Cursor for Writing & Notes
   - Replaces OS cursor inside #writing rows on fine desktop pointers only
   - 4 topic-specific architectural line-art SVG icons (zero boxes, zero shadows)
   - Paper-knockout under-stroke keeps icons razor-legible over any text
   - Snappy 2nd-order spring tracking + subtle velocity tilt; stops RAF at rest
   ========================================================================== */

const TOPIC_ICONS: Record<string, string> = {
  // Live bidirectional audio waveform (Eve S2S Voice AI)
  "voice-ai-latency": `
    <svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <g stroke="var(--paper)" stroke-width="5">
        <line x1="6" y1="13" x2="6" y2="19"/>
        <line x1="11" y1="9" x2="11" y2="23"/>
        <line x1="16" y1="5" x2="16" y2="27"/>
        <line x1="21" y1="9" x2="21" y2="23"/>
        <line x1="26" y1="13" x2="26" y2="19"/>
      </g>
      <g stroke-width="2.1">
        <line class="tc-bar tc-bar-1" x1="6" y1="13" x2="6" y2="19" stroke="var(--ink)"/>
        <line class="tc-bar tc-bar-2" x1="11" y1="9" x2="11" y2="23" stroke="var(--accent)"/>
        <line class="tc-bar tc-bar-3" x1="16" y1="5" x2="16" y2="27" stroke="var(--accent)"/>
        <line class="tc-bar tc-bar-2" x1="21" y1="9" x2="21" y2="23" stroke="var(--accent)"/>
        <line class="tc-bar tc-bar-1" x1="26" y1="13" x2="26" y2="19" stroke="var(--ink)"/>
      </g>
    </svg>
  `,
  // Client-side AES-GCM padlock (MindScribe Local AI)
  "local-first-webgpu": `
    <svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <g stroke="var(--paper)" stroke-width="5">
        <path d="M11 14v-3.5a5 5 0 0 1 10 0V14"/>
        <rect x="7" y="14" width="18" height="13" rx="2"/>
        <circle cx="16" cy="20" r="1.5"/>
        <line x1="16" y1="21.5" x2="16" y2="24"/>
      </g>
      <path d="M11 14v-3.5a5 5 0 0 1 10 0V14" stroke="var(--teal)" stroke-width="2.1"/>
      <rect x="7" y="14" width="18" height="13" rx="2" fill="var(--paper)" stroke="var(--ink)" stroke-width="2"/>
      <circle cx="16" cy="20" r="1.4" fill="var(--teal)"/>
      <line x1="16" y1="21.2" x2="16" y2="23.8" stroke="var(--teal)" stroke-width="1.9"/>
    </svg>
  `,
  // Rotating edge proxy failover nodes (FocusFlow)
  "edge-audio-failover": `
    <svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <g stroke="var(--paper)" stroke-width="5">
        <line x1="8" y1="16" x2="23" y2="8"/>
        <line x1="8" y1="16" x2="23" y2="24"/>
        <circle cx="7.5" cy="16" r="3"/>
        <circle cx="24" cy="8" r="2.8"/>
        <circle cx="24" cy="24" r="2.8"/>
      </g>
      <line x1="10" y1="14.8" x2="21.5" y2="9" stroke="var(--teal)" stroke-width="1.9"/>
      <line x1="10" y1="17.2" x2="21.5" y2="23" stroke="var(--ochre)" stroke-width="1.7" stroke-dasharray="2.5 2.5"/>
      <circle cx="7.5" cy="16" r="2.8" fill="var(--paper)" stroke="var(--ink)" stroke-width="2"/>
      <circle cx="24" cy="8" r="2.6" fill="var(--teal)" stroke="var(--teal)" stroke-width="1.6"/>
      <circle cx="24" cy="24" r="2.6" fill="var(--paper)" stroke="var(--ochre)" stroke-width="1.9"/>
    </svg>
  `,
  // Idempotent retry-loop with verified check (Robokwik Webhooks)
  "idempotent-webhooks": `
    <svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <g stroke="var(--paper)" stroke-width="5">
        <path d="M25.5 16a9.5 9.5 0 1 1-2.5-6.5"/>
        <polyline points="23 5.5 23.5 10 19 10"/>
        <polyline points="12 16.5 15 19.5 20.5 13.5"/>
      </g>
      <path d="M25.5 16a9.5 9.5 0 1 1-2.5-6.5" stroke="var(--ink)" stroke-width="1.9"/>
      <polyline points="23 5.5 23.5 10 19 10" stroke="var(--ink)" stroke-width="1.9"/>
      <polyline points="12 16.5 15 19.5 20.5 13.5" stroke="var(--teal)" stroke-width="2.2"/>
    </svg>
  `,
};

export function initTopicCursor(): void {
  const reducedMotion = Boolean(
    window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const finePointer = Boolean(
    window.matchMedia &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches
  );

  const rows = Array.from(
    document.querySelectorAll<HTMLElement>("[data-topic-icon]")
  );
  if (!rows.length || !finePointer || reducedMotion) return;

  // Enable custom cursor suppression only once JS is active on a fine pointer
  const lists = new Set<HTMLElement>();
  rows.forEach((row) => {
    const parent = row.closest<HTMLElement>(".writing-list");
    if (parent) lists.add(parent);
  });
  lists.forEach((list) => list.classList.add("has-topic-cursor"));

  const cursorEl = document.createElement("div");
  cursorEl.className = "topic-cursor";
  cursorEl.setAttribute("aria-hidden", "true");
  document.body.appendChild(cursorEl);

  const state = {
    visible: false,
    activeTopic: "",
    x: 0,
    y: 0,
    tx: 0,
    ty: 0,
    vx: 0,
    vy: 0,
    rot: 0,
    raf: 0,
  };

  // Snappy spring so pointer precision stays immediate while retaining organic tilt
  const STIFF = 520;
  const DAMP = 36;
  const HALF = 15;
  let lastT = 0;

  function step(now: number): void {
    const dt = Math.min(0.032, (now - lastT) / 1000 || 0.016);
    lastT = now;

    const ax = (state.tx - state.x) * STIFF - state.vx * DAMP;
    const ay = (state.ty - state.y) * STIFF - state.vy * DAMP;
    state.vx += ax * dt;
    state.vy += ay * dt;
    state.x += state.vx * dt;
    state.y += state.vy * dt;

    const targetRot = Math.max(-6, Math.min(6, state.vx * 0.008));
    state.rot += (targetRot - state.rot) * 0.24;

    cursorEl.style.transform = `translate3d(${(state.x - HALF).toFixed(1)}px, ${(state.y - HALF).toFixed(1)}px, 0) rotate(${state.rot.toFixed(2)}deg)`;

    const settled =
      Math.abs(state.tx - state.x) < 0.15 &&
      Math.abs(state.ty - state.y) < 0.15 &&
      Math.abs(state.vx) < 0.2 &&
      Math.abs(state.vy) < 0.2 &&
      Math.abs(state.rot) < 0.05;

    if (settled && !state.visible) {
      state.raf = 0;
      return;
    }
    if (settled) {
      state.x = state.tx;
      state.y = state.ty;
      state.vx = 0;
      state.vy = 0;
      state.rot = 0;
      cursorEl.style.transform = `translate3d(${(state.x - HALF).toFixed(1)}px, ${(state.y - HALF).toFixed(1)}px, 0)`;
      state.raf = 0;
      return;
    }
    state.raf = window.requestAnimationFrame(step);
  }

  function wake(): void {
    if (!state.raf) {
      lastT = performance.now();
      state.raf = window.requestAnimationFrame(step);
    }
  }

  function setTopic(topic: string): void {
    if (!topic || topic === state.activeTopic) return;
    const svg = TOPIC_ICONS[topic];
    if (!svg) return;
    state.activeTopic = topic;
    cursorEl.dataset.topic = topic;
    cursorEl.innerHTML = svg;
  }

  rows.forEach((row) => {
    row.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      const topic = row.getAttribute("data-topic-icon") || "";
      setTopic(topic);
      state.tx = e.clientX;
      state.ty = e.clientY;
      if (!state.visible) {
        state.x = e.clientX;
        state.y = e.clientY;
        state.vx = 0;
        state.vy = 0;
        state.rot = 0;
      }
      state.visible = true;
      cursorEl.classList.add("is-visible");
      wake();
    });

    row.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      state.tx = e.clientX;
      state.ty = e.clientY;
      wake();
    });

    row.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse") return;
      state.visible = false;
      cursorEl.classList.remove("is-visible");
    });
  });

  window.addEventListener("blur", () => {
    state.visible = false;
    cursorEl.classList.remove("is-visible");
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initTopicCursor);
} else {
  initTopicCursor();
}
