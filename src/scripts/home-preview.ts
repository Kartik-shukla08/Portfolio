/* ==========================================================================
   Kartik Shukla — Static-Left / Gliding-Right (Desktop) &
   Fixed-Height Vertical Gliding Preview Stage (Phone <= 820px)
   - Desktop (> 820px):
       Left column stays motionless (0px shift); right confined stage
       glides Top (0px) / Middle (98px) / Bottom (196px) on hover.
   - Phone (<= 820px):
       Fixed 492px vertical stage (0px page shift); tapping any project
       opens the shared gliding plate Top (0px) / Mid (64px) / Bottom (128px)
       while folding the other two rows into clean 64px touch bookends.
   ========================================================================== */

export function initHomePreview(): void {
  const reducedMotion = Boolean(
    window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const finePointer = Boolean(
    window.matchMedia &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches
  );

  const showcase = document.getElementById("work-showcase");
  const navItems = Array.from(
    document.querySelectorAll<HTMLLIElement>("[data-work-item]")
  );
  const triggers = Array.from(
    document.querySelectorAll<HTMLButtonElement>("[data-work-index]")
  );
  const details = Array.from(
    document.querySelectorAll<HTMLElement>("[data-work-detail]")
  );
  const slides = Array.from(
    document.querySelectorAll<HTMLElement>("[data-work-slide]")
  );
  const frameEl = document.getElementById("work-stage-frame");
  const idleLayer = showcase?.querySelector<HTMLElement>(".work-idle-layer");

  // Phone-only fixed-height vertical gliding plate elements
  const mobileGlide = document.getElementById("work-mobile-glide");
  const mobileSlides = Array.from(
    document.querySelectorAll<HTMLElement>("[data-mobile-slide]")
  );
  const mNum = document.getElementById("m-stage-num");
  const mTitle = document.getElementById("m-stage-title");
  const mDesc = document.getElementById("m-stage-desc");
  const mLink = document.getElementById(
    "m-stage-link"
  ) as HTMLAnchorElement | null;
  const mRepo = document.getElementById(
    "m-stage-repo"
  ) as HTMLAnchorElement | null;
  const mPrivate = document.getElementById("m-stage-private");
  const mClose = document.getElementById(
    "m-stage-close"
  ) as HTMLButtonElement | null;

  if (
    showcase &&
    navItems.length &&
    triggers.length &&
    slides.length &&
    frameEl
  ) {
    let activeIdx = -1;
    let leaveTimer: number | undefined;

    function isMobileLayout(): boolean {
      return Boolean(
        window.matchMedia && window.matchMedia("(max-width: 820px)").matches
      );
    }

    function getDesktopGlideY(idx: number): string {
      if (idx === 1) return "var(--img-y-mid)";
      if (idx === 2) return "var(--img-y-bot)";
      return "0px";
    }

    function getMobileGlideY(idx: number): string {
      if (idx === 1) return "var(--m-row-fold)";
      if (idx === 2) return "calc(var(--m-row-fold) * 2)";
      return "0px";
    }

    function positionPlate(
      el: HTMLElement | null,
      prop: string,
      value: string,
      snap: boolean
    ): void {
      if (!el) return;
      if (snap) {
        el.classList.add("is-snapping");
        el.style.setProperty(prop, value);
        void el.offsetWidth;
        el.classList.remove("is-snapping");
      } else {
        el.style.setProperty(prop, value);
      }
    }

    function updateSlideDeck(
      deck: HTMLElement[],
      idx: number,
      prevIdx: number,
      movingUp: boolean
    ): void {
      deck.forEach((slide, i) => {
        slide.classList.remove("is-leaving", "from-bottom");
        if (i === prevIdx) {
          slide.classList.remove("is-active");
          slide.classList.add("is-leaving");
        } else if (i === idx) {
          if (movingUp) {
            slide.classList.add("from-bottom");
            void slide.offsetWidth;
          }
          slide.classList.add("is-active");
        } else {
          slide.classList.remove("is-active");
        }
      });
    }

    function syncTabbing(): void {
      if (!frameEl) return;
      const isOpen = activeIdx !== -1;
      const mobile = isMobileLayout();

      frameEl.setAttribute("aria-hidden", String(!isOpen || mobile));
      if (idleLayer) {
        idleLayer.setAttribute("aria-hidden", String(isOpen || mobile));
      }

      slides.forEach((slide, i) => {
        const a = slide.querySelector<HTMLAnchorElement>("a");
        if (a) a.tabIndex = isOpen && !mobile && i === activeIdx ? 0 : -1;
      });

      details.forEach((layer, i) => {
        const active = isOpen && !mobile && i === activeIdx;
        layer.setAttribute("aria-hidden", String(!active));
        layer.querySelectorAll<HTMLAnchorElement>("a").forEach((a) => {
          a.tabIndex = active ? 0 : -1;
        });
      });

      if (mobileGlide) {
        const mOpen = isOpen && mobile;
        mobileGlide.setAttribute("aria-hidden", String(!mOpen));
        if (mLink) mLink.tabIndex = mOpen ? 0 : -1;
        if (mClose) mClose.tabIndex = mOpen ? 0 : -1;
        if (mRepo) mRepo.tabIndex = mOpen && !mRepo.hidden ? 0 : -1;
        mobileSlides.forEach((slide, i) => {
          const a = slide.querySelector<HTMLAnchorElement>("a");
          if (a) a.tabIndex = mOpen && i === activeIdx ? 0 : -1;
        });
      }
    }

    function setActive(idx: number): void {
      window.clearTimeout(leaveTimer);
      if (idx === activeIdx || !showcase || !frameEl) return;

      const prevIdx = activeIdx;
      const comingFromIdle = prevIdx === -1 && idx !== -1;
      const movingUp = prevIdx !== -1 && idx !== -1 && idx < prevIdx;
      activeIdx = idx;

      if (idx !== -1) {
        positionPlate(
          frameEl,
          "--glide-y",
          getDesktopGlideY(idx),
          comingFromIdle
        );
        if (mobileGlide) {
          mobileGlide.classList.toggle("is-instant-slide", comingFromIdle);
        }
        positionPlate(
          mobileGlide,
          "--m-glide-y",
          getMobileGlideY(idx),
          comingFromIdle
        );
      }

      showcase.setAttribute("data-active", idx === -1 ? "idle" : String(idx));

      navItems.forEach((item, i) => {
        item.classList.toggle("is-active", i === idx);
      });

      triggers.forEach((btn, i) => {
        btn.setAttribute("aria-expanded", String(i === idx));
      });

      details.forEach((layer, i) => {
        layer.classList.toggle("is-active", i === idx);
      });

      if (idx !== -1) {
        updateSlideDeck(slides, idx, prevIdx, movingUp);
        updateSlideDeck(mobileSlides, idx, prevIdx, movingUp);

        const btn = triggers[idx];
        const repoUrl = btn.getAttribute("data-work-repo") || "";
        const isPrivate = btn.getAttribute("data-work-private") === "true";

        if (mNum) mNum.textContent = btn.getAttribute("data-work-num") || "";
        if (mTitle) {
          mTitle.textContent = btn.getAttribute("data-work-title") || "";
        }
        if (mDesc) mDesc.textContent = btn.getAttribute("data-work-desc") || "";
        if (mLink) {
          mLink.setAttribute("href", btn.getAttribute("data-work-href") || "#");
          mLink.textContent = btn.getAttribute("data-work-cta") || "Read note →";
        }
        if (mRepo) {
          if (repoUrl) {
            mRepo.setAttribute("href", repoUrl);
            mRepo.hidden = false;
          } else {
            mRepo.hidden = true;
          }
        }
        if (mPrivate) {
          mPrivate.hidden = !isPrivate || Boolean(repoUrl);
        }
      }

      syncTabbing();
    }

    function scheduleIdle(): void {
      window.clearTimeout(leaveTimer);
      leaveTimer = window.setTimeout(() => {
        setActive(-1);
      }, 240);
    }

    navItems.forEach((item, idx) => {
      item.addEventListener("pointerenter", (e) => {
        if (e.pointerType === "mouse" && finePointer && !isMobileLayout()) {
          setActive(idx);
        }
      });
    });

    triggers.forEach((btn, idx) => {
      btn.addEventListener("focus", () => {
        if (!isMobileLayout()) setActive(idx);
      });

      btn.addEventListener("click", () => {
        if (isMobileLayout() || !finePointer) {
          setActive(activeIdx === idx ? -1 : idx);
        } else {
          const href = btn.getAttribute("data-work-href");
          if (href) window.location.href = href;
        }
      });
    });

    if (mClose) {
      mClose.addEventListener("click", () => {
        setActive(-1);
      });
    }

    document.addEventListener("click", (e) => {
      if (
        isMobileLayout() &&
        activeIdx !== -1 &&
        !showcase.contains(e.target as Node | null)
      ) {
        setActive(-1);
      }
    });

    window.addEventListener("resize", syncTabbing);

    showcase.addEventListener("pointerenter", () => {
      window.clearTimeout(leaveTimer);
    });

    showcase.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "mouse" && finePointer && !isMobileLayout()) {
        scheduleIdle();
      }
    });

    showcase.addEventListener("focusout", (e) => {
      if (
        !isMobileLayout() &&
        !showcase.contains(e.relatedTarget as Node | null)
      ) {
        scheduleIdle();
      }
    });

    // Subtle 2nd-order damped-spring pointer parallax inside desktop gliding frame
    if (finePointer && !reducedMotion) {
      const spring = {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        tx: 0,
        ty: 0,
        raf: 0,
      };

      const STIFFNESS = 140;
      const DAMPING = 22;
      let lastTime = 0;

      function tick(now: number): void {
        const dt = Math.min(0.032, (now - lastTime) / 1000 || 0.016);
        lastTime = now;

        const ax = (spring.tx - spring.x) * STIFFNESS - spring.vx * DAMPING;
        const ay = (spring.ty - spring.y) * STIFFNESS - spring.vy * DAMPING;
        spring.vx += ax * dt;
        spring.vy += ay * dt;
        spring.x += spring.vx * dt;
        spring.y += spring.vy * dt;

        const activeImg =
          activeIdx >= 0
            ? slides[activeIdx]?.querySelector<HTMLImageElement>("img")
            : null;
        if (activeImg) {
          activeImg.style.setProperty("--px", spring.x.toFixed(2) + "px");
          activeImg.style.setProperty("--py", spring.y.toFixed(2) + "px");
        }

        const settled =
          Math.abs(spring.tx - spring.x) < 0.04 &&
          Math.abs(spring.ty - spring.y) < 0.04 &&
          Math.abs(spring.vx) < 0.04 &&
          Math.abs(spring.vy) < 0.04;

        if (settled) {
          spring.x = spring.tx;
          spring.y = spring.ty;
          spring.vx = 0;
          spring.vy = 0;
          spring.raf = 0;
          return;
        }
        spring.raf = window.requestAnimationFrame(tick);
      }

      function wake(): void {
        if (!spring.raf) {
          lastTime = performance.now();
          spring.raf = window.requestAnimationFrame(tick);
        }
      }

      frameEl.addEventListener("pointermove", (e) => {
        if (activeIdx < 0 || isMobileLayout()) return;
        const rect = frameEl.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        spring.tx = -nx * 10;
        spring.ty = -ny * 7;
        wake();
      });

      frameEl.addEventListener("pointerleave", () => {
        spring.tx = 0;
        spring.ty = 0;
        wake();
      });
    }
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initHomePreview);
} else {
  initHomePreview();
}
