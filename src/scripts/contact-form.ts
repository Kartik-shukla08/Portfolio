/* ==========================================================================
   Kartik Shukla — Editorial Contact Form + 1-Bit Bayer Chibi
   - Renders /chibi-contact.png (320x160: frame 0 = contacting, frame 1 = thumbs-up)
   - Dynamically tints pixels to live CSS --ink token (paper charcoal / night cream)
   - 4x4 ordered Bayer pixel-dissolve transition (~360ms) into thumbs-up ONLY after
     strict client validation AND confirmed 200 { ok: true } from POST /api/contact
   ========================================================================== */

import { readLivePalette } from "./theme-palette";

const TILE = 160;
const DISSOLVE_MS = 360;
const THUMBS_UP_HOLD_MS = 5000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return [28, 27, 25];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function getInkRgb(): [number, number, number] {
  return hexToRgb(readLivePalette().ink);
}

interface ContactChibiController {
  setState: (state: "idle" | "sent") => void;
}

function initContactChibi(): ContactChibiController {
  const canvas = document.getElementById(
    "contact-chibi-canvas"
  ) as HTMLCanvasElement | null;
  const caption = document.getElementById("contact-chibi-caption");

  if (!canvas) {
    return { setState: () => {} };
  }

  const ctx = canvas.getContext("2d", { willReadFrequently: false });
  if (!ctx) {
    return { setState: () => {} };
  }

  const reducedMotion = Boolean(
    window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  const frameAlphas: Uint8Array[] = [];
  const outImage = ctx.createImageData(TILE, TILE);
  const outData = outImage.data;

  let currentFrame = 0; // 0 = contacting, 1 = thumbs-up
  let fromFrame = 0;
  let inkRgb: [number, number, number] = getInkRgb();
  let animStart = 0;
  let rafId = 0;
  let revertTimer: number | null = null;
  let loaded = false;
  let desiredFrame = 0;

  function clearRevertTimer(): void {
    if (revertTimer !== null) {
      window.clearTimeout(revertTimer);
      revertTimer = null;
    }
  }

  function renderSolid(frameIdx: number): void {
    if (!ctx) return;
    const alphaBuf = frameAlphas[frameIdx];
    if (!alphaBuf) return;
    const [r, g, b] = inkRgb;
    for (let i = 0, p = 0; i < alphaBuf.length; i++, p += 4) {
      outData[p] = r;
      outData[p + 1] = g;
      outData[p + 2] = b;
      outData[p + 3] = alphaBuf[i];
    }
    ctx.putImageData(outImage, 0, 0);
  }

  function renderDissolve(t: number): void {
    if (!ctx) return;
    const fromBuf = frameAlphas[fromFrame];
    const toBuf = frameAlphas[currentFrame];
    if (!fromBuf || !toBuf) return;
    const [r, g, b] = inkRgb;
    const threshold = t * 16;

    for (let y = 0; y < TILE; y++) {
      const bayerRow = BAYER_4X4[y & 3];
      const rowOffset = y * TILE;
      for (let x = 0; x < TILE; x++) {
        const idx = rowOffset + x;
        const useNew = threshold > bayerRow[x & 3];
        const p = idx << 2;
        outData[p] = r;
        outData[p + 1] = g;
        outData[p + 2] = b;
        outData[p + 3] = useNew ? toBuf[idx] : fromBuf[idx];
      }
    }
    ctx.putImageData(outImage, 0, 0);
  }

  function stepAnimation(now: number): void {
    const elapsed = now - animStart;
    const rawT = Math.min(1, elapsed / DISSOLVE_MS);
    const eased = 1 - Math.pow(1 - rawT, 2);

    if (rawT < 1) {
      renderDissolve(eased);
      rafId = window.requestAnimationFrame(stepAnimation);
    } else {
      rafId = 0;
      renderSolid(currentFrame);
    }
  }

  function transitionTo(targetFrame: number): void {
    desiredFrame = targetFrame;
    if (caption) {
      caption.textContent =
        targetFrame === 1 ? "got it · thanks!" : "drop a note anytime";
    }
    canvas?.setAttribute(
      "aria-label",
      targetFrame === 1
        ? "Pixel-art Kartik grinning with a big thumbs up"
        : "Pixel-art Kartik on a call with a message bubble, ready to hear from you"
    );

    if (!loaded || targetFrame === currentFrame) return;

    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }

    fromFrame = currentFrame;
    currentFrame = targetFrame;

    if (reducedMotion) {
      renderSolid(currentFrame);
      return;
    }

    animStart = performance.now();
    rafId = window.requestAnimationFrame(stepAnimation);
  }

  // Re-tint live when paper <-> night theme changes
  window.addEventListener("kartik:themechange", () => {
    inkRgb = getInkRgb();
    if (!loaded) return;
    if (!rafId) {
      renderSolid(currentFrame);
    }
  });

  // Load 2-frame sprite sheet lazily as the user approaches #contact
  let startedLoad = false;
  function loadSprite(): void {
    if (startedLoad) return;
    startedLoad = true;

    const sheet = new Image();
    sheet.decoding = "async";
    sheet.src = "/chibi-contact.png";
    sheet.onload = () => {
      const off = document.createElement("canvas");
      off.width = TILE * 2;
      off.height = TILE;
      const offCtx = off.getContext("2d", { willReadFrequently: true });
      if (!offCtx) return;
      offCtx.drawImage(sheet, 0, 0);

      for (let f = 0; f < 2; f++) {
        const imgData = offCtx.getImageData(f * TILE, 0, TILE, TILE).data;
        const alpha = new Uint8Array(TILE * TILE);
        for (let i = 0, p = 3; i < alpha.length; i++, p += 4) {
          alpha[i] = imgData[p];
        }
        frameAlphas.push(alpha);
      }

      loaded = true;
      inkRgb = getInkRgb();
      currentFrame = desiredFrame;
      renderSolid(currentFrame);
    };
  }

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          loadSprite();
        }
      },
      { rootMargin: "260px 0px" }
    );
    io.observe(canvas);
  } else {
    loadSprite();
  }

  window.addEventListener("pagehide", () => {
    clearRevertTimer();
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  });

  return {
    setState: (state) => {
      loadSprite();
      clearRevertTimer();
      if (state === "sent") {
        transitionTo(1);
        revertTimer = window.setTimeout(() => {
          revertTimer = null;
          transitionTo(0);
        }, THUMBS_UP_HOLD_MS);
      } else {
        transitionTo(0);
      }
    },
  };
}

export function initContactForm(): void {
  const form = document.getElementById("contact-form") as HTMLFormElement | null;
  if (!form) return;

  const chibi = initContactChibi();

  const nameInput = document.getElementById("contact-name") as HTMLInputElement | null;
  const emailInput = document.getElementById("contact-email") as HTMLInputElement | null;
  const messageInput = document.getElementById("contact-message") as HTMLTextAreaElement | null;
  const hpInput = document.getElementById("contact-website") as HTMLInputElement | null;

  const errName = document.getElementById("err-contact-name");
  const errEmail = document.getElementById("err-contact-email");
  const errMessage = document.getElementById("err-contact-message");

  const submitBtn = document.getElementById("contact-submit") as HTMLButtonElement | null;
  const submitLabel = submitBtn?.querySelector<HTMLElement>(".contact-submit-label");
  const resetBtn = document.getElementById("contact-reset") as HTMLButtonElement | null;
  const statusEl = document.getElementById("contact-status");

  let formLoadedAt = Date.now();
  let submitting = false;

  function setFieldError(
    input: HTMLInputElement | HTMLTextAreaElement | null,
    errEl: HTMLElement | null,
    msg: string
  ): void {
    if (errEl) errEl.textContent = msg;
    if (input) {
      if (msg) {
        input.setAttribute("aria-invalid", "true");
      } else {
        input.removeAttribute("aria-invalid");
      }
    }
  }

  function setStatus(
    text: string,
    tone: "idle" | "pending" | "success" | "error"
  ): void {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.dataset.tone = tone;
  }

  function autoResizeTextarea(): void {
    if (!messageInput) return;
    messageInput.style.height = "auto";
    messageInput.style.height = `${Math.min(280, Math.max(82, messageInput.scrollHeight))}px`;
  }

  function clearErrorsOnInput(): void {
    nameInput?.addEventListener("input", () => {
      if (nameInput.getAttribute("aria-invalid")) {
        setFieldError(nameInput, errName, "");
      }
    });
    emailInput?.addEventListener("input", () => {
      if (emailInput.getAttribute("aria-invalid")) {
        setFieldError(emailInput, errEmail, "");
      }
    });
    messageInput?.addEventListener("input", () => {
      autoResizeTextarea();
      if (messageInput.getAttribute("aria-invalid")) {
        setFieldError(messageInput, errMessage, "");
      }
    });
  }

  clearErrorsOnInput();

  resetBtn?.addEventListener("click", () => {
    form.reset();
    if (messageInput) messageInput.style.height = "";
    setFieldError(nameInput, errName, "");
    setFieldError(emailInput, errEmail, "");
    setFieldError(messageInput, errMessage, "");
    setStatus("", "idle");
    if (resetBtn) resetBtn.hidden = true;
    if (submitBtn) {
      submitBtn.hidden = false;
      submitBtn.disabled = false;
    }
    if (submitLabel) submitLabel.textContent = "Send message";
    formLoadedAt = Date.now();
    chibi.setState("idle");
    nameInput?.focus();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submitting) return;

    const name = (nameInput?.value ?? "").trim();
    const email = (emailInput?.value ?? "").trim();
    const message = (messageInput?.value ?? "").trim();
    const website = (hpInput?.value ?? "").trim();

    let firstInvalid: HTMLInputElement | HTMLTextAreaElement | null = null;

    if (name.length < 2) {
      setFieldError(nameInput, errName, "Please enter your name.");
      firstInvalid ??= nameInput;
    } else if (name.length > 80) {
      setFieldError(nameInput, errName, "Name must be 80 characters or fewer.");
      firstInvalid ??= nameInput;
    } else {
      setFieldError(nameInput, errName, "");
    }

    if (!email || !EMAIL_RE.test(email) || email.length > 120) {
      setFieldError(emailInput, errEmail, "Please enter a valid email address.");
      firstInvalid ??= emailInput;
    } else {
      setFieldError(emailInput, errEmail, "");
    }

    if (message.length < 10) {
      setFieldError(
        messageInput,
        errMessage,
        "Please write at least a short sentence (10+ characters)."
      );
      firstInvalid ??= messageInput;
    } else if (message.length > 2000) {
      setFieldError(
        messageInput,
        errMessage,
        "Message must be 2,000 characters or fewer."
      );
      firstInvalid ??= messageInput;
    } else {
      setFieldError(messageInput, errMessage, "");
    }

    if (firstInvalid) {
      setStatus("Check the highlighted fields above.", "error");
      firstInvalid.focus();
      return;
    }

    submitting = true;
    if (submitBtn) submitBtn.disabled = true;
    if (submitLabel) submitLabel.textContent = "Sending…";
    setStatus("Sending note…", "pending");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          message,
          website,
          elapsedMs: Date.now() - formLoadedAt,
        }),
      });

      let data: {
        ok?: boolean;
        error?: string;
        mode?: string;
        reply?: string | null;
      } = {};
      try {
        data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          mode?: string;
          reply?: string | null;
        };
      } catch {
        data = {};
      }

      if (!res.ok || !data.ok) {
        throw new Error(
          data.error ||
            "Couldn’t deliver right now. Please email kartiksshukla04@gmail.com directly."
        );
      }

      form.reset();
      if (messageInput) messageInput.style.height = "";
      chibi.setState("sent");

      if (submitBtn) submitBtn.hidden = true;
      if (resetBtn) resetBtn.hidden = false;

      const dynamicReply =
        typeof data.reply === "string" && data.reply.trim()
          ? data.reply.trim()
          : null;

      if (dynamicReply) {
        setStatus(dynamicReply, "success");
      } else if (data.mode === "dev-preview") {
        setStatus(
          "Sent (local preview; add CONTACT_SCRIPT_URL to save to Google Sheets & Gmail).",
          "success"
        );
      } else {
        setStatus("Sent! Thanks, I’ll get back to you soon.", "success");
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Couldn’t send right now. Please email kartiksshukla04@gmail.com directly.";
      setStatus(msg, "error");
      if (submitBtn) submitBtn.disabled = false;
      if (submitLabel) submitLabel.textContent = "Send message";
    } finally {
      submitting = false;
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initContactForm, { once: true });
} else {
  initContactForm();
}
