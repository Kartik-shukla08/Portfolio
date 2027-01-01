/* ==========================================================================
   Kartik Shukla — Experience / Education Editorial Tab Switcher
   - Zero-card accessible tablist with smooth height easing & row stagger
   - Keyboard navigation (Arrow keys / Home / End) & #education hash support
   - Full prefers-reduced-motion support
   ========================================================================== */

export function initExperienceTabs(): void {
  const root = document.getElementById("experience");
  if (!root) return;

  const tabs = Array.from(
    root.querySelectorAll<HTMLButtonElement>("[data-exp-tab]")
  );
  const panels = Array.from(
    root.querySelectorAll<HTMLElement>("[data-exp-panel]")
  );
  const stage = root.querySelector<HTMLElement>("[data-exp-stage]");
  const countHint = document.getElementById("exp-count-hint");

  if (!tabs.length || !panels.length || !stage) return;

  const reducedMotion = Boolean(
    window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  let activeName = "experience";
  let heightTimer: number | null = null;

  function setTab(nextName: string, options?: { animate?: boolean }): void {
    const targetPanel = panels.find((p) => p.dataset.expPanel === nextName);
    if (!targetPanel || nextName === activeName) return;

    const shouldAnimate = (options?.animate ?? true) && !reducedMotion;
    const prevHeight = stage ? stage.offsetHeight : 0;

    activeName = nextName;

    tabs.forEach((btn) => {
      const isSelected = btn.dataset.expTab === nextName;
      btn.classList.toggle("is-active", isSelected);
      btn.setAttribute("aria-selected", String(isSelected));
      btn.tabIndex = isSelected ? 0 : -1;
    });

    if (countHint) {
      countHint.textContent =
        nextName === "education" ? "degree · HSC · SSC" : "3 engineering roles";
    }

    panels.forEach((panel) => {
      const isTarget = panel.dataset.expPanel === nextName;
      panel.classList.toggle("is-active", isTarget);
      panel.hidden = !isTarget;
      if (isTarget && shouldAnimate) {
        panel.classList.remove("is-entering");
        void panel.offsetWidth;
        panel.classList.add("is-entering");
      } else {
        panel.classList.remove("is-entering");
      }
    });

    if (shouldAnimate && stage) {
      if (heightTimer !== null) window.clearTimeout(heightTimer);
      const nextHeight = targetPanel.offsetHeight;
      stage.style.height = prevHeight + "px";
      void stage.offsetHeight;
      stage.style.height = nextHeight + "px";
      heightTimer = window.setTimeout(() => {
        stage.style.height = "";
        heightTimer = null;
      }, 340);
    } else if (stage) {
      stage.style.height = "";
    }
  }

  tabs.forEach((btn, idx) => {
    btn.addEventListener("click", () => {
      const name = btn.dataset.expTab;
      if (name) setTab(name);
    });

    btn.addEventListener("keydown", (e) => {
      if (
        e.key === "ArrowRight" ||
        e.key === "ArrowDown" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowUp"
      ) {
        e.preventDefault();
        const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
        const nextBtn = tabs[(idx + dir + tabs.length) % tabs.length];
        nextBtn.focus();
        const name = nextBtn.dataset.expTab;
        if (name) setTab(name);
      } else if (e.key === "Home") {
        e.preventDefault();
        tabs[0].focus();
        const name = tabs[0].dataset.expTab;
        if (name) setTab(name);
      } else if (e.key === "End") {
        e.preventDefault();
        const last = tabs[tabs.length - 1];
        last.focus();
        const name = last.dataset.expTab;
        if (name) setTab(name);
      }
    });
  });

  if (window.location.hash === "#education") {
    setTab("education", { animate: false });
  }

  window.addEventListener("hashchange", () => {
    if (window.location.hash === "#education") setTab("education");
    if (window.location.hash === "#experience") setTab("experience");
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initExperienceTabs);
} else {
  initExperienceTabs();
}
