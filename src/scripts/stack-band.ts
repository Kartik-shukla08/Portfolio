export function initStackBand(): void {
  const hint = document.getElementById("stack-proof-hint");
  const defaultHint = hint?.dataset.defaultHint ?? "10 core · hover below";
  const coreGrid = document.getElementById("stack-core-grid");
  const drawerZone = document.getElementById("stack-drawer-zone");
  const drawer = document.getElementById("stack-drawer");

  if (!coreGrid || !drawerZone || !drawer) return;

  const coreItems = Array.from(
    coreGrid.querySelectorAll<HTMLElement>("[data-stack-icon]")
  );
  const catButtons = Array.from(
    drawerZone.querySelectorAll<HTMLButtonElement>("[data-stack-cat]")
  );
  const panels = Array.from(
    drawer.querySelectorAll<HTMLElement>("[data-stack-panel]")
  );

  let activeCat: string | null = null;
  let pinnedCat: string | null = null;
  let closeTimer: number | null = null;

  const setHint = (text: string, active: boolean) => {
    if (!hint) return;
    hint.textContent = text;
    hint.classList.toggle("is-active", active);
  };

  const applySpotlight = (iconsCsv: string | null) => {
    if (!iconsCsv) {
      coreGrid.classList.remove("is-filtering");
      coreItems.forEach((el) => el.classList.remove("is-spotlight"));
      return;
    }
    const set = new Set(iconsCsv.split(",").filter(Boolean));
    coreGrid.classList.add("is-filtering");
    coreItems.forEach((el) => {
      const id = el.dataset.stackIcon ?? "";
      el.classList.toggle("is-spotlight", set.has(id));
    });
  };

  const openCategory = (catId: string, btn: HTMLButtonElement) => {
    if (closeTimer !== null) {
      window.clearTimeout(closeTimer);
      closeTimer = null;
    }

    activeCat = catId;

    catButtons.forEach((b) => {
      const isMatch = b.dataset.stackCat === catId;
      b.classList.toggle("is-active", isMatch);
      b.setAttribute("aria-expanded", String(isMatch));
    });

    panels.forEach((p) => {
      p.hidden = p.dataset.stackPanel !== catId;
    });

    drawer.classList.add("is-open");

    const iconsCsv = catId === "all" ? null : (btn.dataset.stackIcons ?? null);
    applySpotlight(iconsCsv);

    const catHint = btn.dataset.stackHint;
    if (catHint) setHint(catHint, true);
  };

  const closeDrawer = () => {
    if (closeTimer !== null) {
      window.clearTimeout(closeTimer);
      closeTimer = null;
    }
    activeCat = null;
    pinnedCat = null;

    catButtons.forEach((b) => {
      b.classList.remove("is-active", "is-pinned");
      b.setAttribute("aria-expanded", "false");
    });

    drawer.classList.remove("is-open");
    applySpotlight(null);
    setHint(defaultHint, false);
  };

  const scheduleClose = () => {
    if (pinnedCat !== null) return;
    if (closeTimer !== null) window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(() => {
      closeTimer = null;
      if (pinnedCat === null) closeDrawer();
    }, 150);
  };

  // Core icon hover -> proof whisper in aside
  coreItems.forEach((item) => {
    item.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "touch") return;
      const proof = item.dataset.stackProof;
      if (proof) setHint(proof, true);
    });
    item.addEventListener("pointerleave", () => {
      if (activeCat) {
        const activeBtn = catButtons.find(
          (b) => b.dataset.stackCat === activeCat
        );
        if (activeBtn?.dataset.stackHint) {
          setHint(activeBtn.dataset.stackHint, true);
          return;
        }
      }
      setHint(defaultHint, false);
    });
    item.addEventListener("focus", () => {
      if (!item.matches(":focus-visible")) return;
      const proof = item.dataset.stackProof;
      if (proof) setHint(proof, true);
    });
    item.addEventListener("blur", () => {
      setHint(defaultHint, false);
    });
  });

  // Category strip: smooth hover-to-expand on desktop, tap/click-to-pin on touch & desktop
  catButtons.forEach((btn) => {
    const catId = btn.dataset.stackCat;
    if (!catId) return;

    btn.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "touch") return;
      if (pinnedCat !== null && pinnedCat !== catId) {
        // Hovering another tab smoothly hands off without requiring an extra click
        pinnedCat = null;
        catButtons.forEach((b) => b.classList.remove("is-pinned"));
      }
      openCategory(catId, btn);
    });

    btn.addEventListener("focus", () => {
      if (!btn.matches(":focus-visible")) return;
      openCategory(catId, btn);
    });

    btn.addEventListener("click", () => {
      if (pinnedCat === catId) {
        closeDrawer();
      } else {
        pinnedCat = catId;
        catButtons.forEach((b) =>
          b.classList.toggle("is-pinned", b.dataset.stackCat === catId)
        );
        openCategory(catId, btn);
      }
    });
  });

  drawerZone.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "touch") return;
    if (closeTimer !== null) {
      window.clearTimeout(closeTimer);
      closeTimer = null;
    }
  });

  drawerZone.addEventListener("pointerleave", (e) => {
    if (e.pointerType === "touch") return;
    scheduleClose();
  });

  drawerZone.addEventListener("focusout", (e) => {
    const next = e.relatedTarget as Node | null;
    if (next && drawerZone.contains(next)) return;
    if (pinnedCat === null) closeDrawer();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && activeCat !== null) {
      closeDrawer();
    }
  });
}

initStackBand();
