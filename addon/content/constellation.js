/* Taxonomy Constellation for Zotero 7+ — Stay-Open Interactive Workspace Controller (MIT) */
/* global window, document, ResizeObserver, DOMParser, Zotero, AporiaPipelineGuideZotero */
"use strict";

window.TaxonomyConstellationUI = (function () {
  const NS = "http://www.w3.org/1999/xhtml";
  const SVG_NS = "http://www.w3.org/2000/svg";

  let io = null;
  let api = null;
  let Core = null;

  function detectInitialConstellationTheme() {
    try {
      if (typeof AporiaPipelineGuideZotero !== "undefined" && typeof AporiaPipelineGuideZotero.detectTheme === "function" && typeof document !== "undefined") {
        return AporiaPipelineGuideZotero.detectTheme(document);
      }
      if (typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) {
        return "light";
      }
    } catch (_) {}
    return "dark";
  }

  const state = {
    theme: detectInitialConstellationTheme(), // respects Zotero theme, OLED #05070a dark default
    mode: "unified", // "objective" | "epoche" | "unified"
    uvPinned: false,
    uvShiftHeld: false,
    corpus: null,
    offlineGraph: null,
    activeProfiles: [],
    layout: null,
    trackA: null,
    trackB: null,
    reviewer2Ai: null,
    isDemo: false,
    currentScope: null,
    recursive: true,
    clusterFilter: "",
    slotFilter: "",
    selectedClusters: null, // null = All On, Set (size 0 = Blank Canvas / All Off, size > 0 = subset)
    selectedSlots: null, // null = All On, Set (size 0 = Blank Canvas / All Off, size > 0 = subset)
    clustersExpanded: false,
    searchQuery: "",
    yearBounds: [2015, 2026],
    yearMax: 2026,
    stanceFilter: "all", // "all" | "supporting" | "contrasting" | "methodological-reuse" | "gap-resolution" | "swanson-bridge"
    timelinePlaying: false,
    timelineTimer: null,
    ghostNodes: [],
    snowballResult: null,
    selectedGhostId: null,
    edgeFilters: {
      swanson: true,
      manual: true,
      gap: true,
      friction: true,
      drift: true,
      mavericks: true,
    },
    selectedSourceId: null,
    selectedEdgeId: null,
    lastDetailKind: null,
    drawerMode: "overview", // "overview" | "edge" | "node" | "serendipity" | "reviewer2" | "drift"
    serendipityRoll: null,
    serendipitySeed: 1,
    serendipityVisited: [],
    zoom: 1,
    panX: 0,
    panY: 0,
    isPanning: false,
    dragNodeId: null,
    dragStart: null,
    sparkleTaps: [],
    healthClicks: 0,
    healthTimer: null,
  };

  let rootEl = null;
  let brandLogoHostEl = null;
  let brandPillEl = null;
  let bannerSvgHostEl = null;
  let headerEl = null;
  let scopeSelectEl = null;
  let scopeMenuEl = null;
  let scopePickerWrapEl = null;
  let scopeSelectValue = "demo";
  let onDocClickCloseScope = null;
  let recursiveCheckEl = null;
  let btnTrackA = null;
  let btnTrackB = null;
  let btnUnified = null;
  let uvBtn = null;
  let uvStateEl = null;
  let unwatchZoteroTheme = null;
  let unbindBodyResizer = null;
  let healthBadgeEl = null;
  let libPillEl = null;
  let groupBannerEl = null;
  let milestoneBannerEl = null;
  let clusterPillsEl = null;
  let slotPillsEl = null;
  let edgePillsEl = null;
  let yearLabelEl = null;
  let yearInputEl = null;
  let playTimelineBtn = null;
  let searchInputEl = null;
  let stageEl = null;
  let canvasEl = null;
  let uvBannerEl = null;
  let canvasStatusEl = null;
  let legendBarEl = null;
  let drawerEl = null;
  let toastEl = null;
  let toastTimer = null;
  let modalEl = null;
  let resizeObserver = null;
  let unsubSuite = null;
  let scopeEntries = [];
  let pendingFocusSourceId = null;
  let pendingFocusQuery = null;

  // ── Pure DOM Helpers ───────────────────────────────────────────────────────

  function h(tag, attrs = {}, text = "") {
    const el = document.createElementNS(NS, tag);
    if (attrs && typeof attrs === "object") {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === undefined || v === null || v === false) continue;
        if (k === "cls" || k === "class") el.className = String(v);
        else if (k === "style" && typeof v === "object") {
          for (const [sk, sv] of Object.entries(v)) el.style[sk] = sv;
        } else {
          el.setAttribute(k, String(v));
        }
      }
    }
    if (text !== "" && text !== undefined && text !== null) {
      el.textContent = String(text);
    }
    return el;
  }

  function clearEl(el) {
    while (el && el.firstChild) el.removeChild(el.firstChild);
  }

  function appendDot(parent, hex) {
    const norm = Core.validHex(hex, "#64748B");
    const isWhite = norm === "#FFFFFF" || Core.relativeLuminance(norm) > 0.88;
    const dot = h("span", { cls: `tct-swatch-dot${isWhite ? " is-white" : ""}` });
    dot.style.setProperty("--tct-dot-color", norm);
    parent.appendChild(dot);
    return dot;
  }

  function showToast(msg, ms = 3600) {
    if (!toastEl) return;
    toastEl.textContent = String(msg || "");
    toastEl.classList.remove("is-hidden");
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl?.classList?.add("is-hidden");
    }, ms);
  }

  function copyToClipboard(text) {
    try {
      const ch = io.Components.classes["@mozilla.org/widget/clipboardhelper;1"].getService(
        io.Components.interfaces.nsIClipboardHelper
      );
      ch.copyString(String(text || ""));
      return true;
    } catch (_) {
      return false;
    }
  }

  function isUvActive() {
    return state.uvPinned || state.uvShiftHeld;
  }

  function getPgz() {
    const z =
      (io && io.Zotero) ||
      (typeof window !== "undefined" && window.opener && window.opener.Zotero) ||
      (typeof Zotero !== "undefined" ? Zotero : null);
    return (
      (typeof AporiaPipelineGuideZotero !== "undefined" && AporiaPipelineGuideZotero) ||
      (typeof window !== "undefined" && window.AporiaPipelineGuideZotero) ||
      (z && z.AporiaPipelineGuideZotero) ||
      null
    );
  }

  function closeModal() {
    const pgz = getPgz();
    if (pgz && typeof pgz.closeZoteroAvionicsPopovers === "function") {
      pgz.closeZoteroAvionicsPopovers();
    }
    if (modalEl && modalEl.parentNode) modalEl.parentNode.removeChild(modalEl);
    modalEl = null;
  }

  function stripLeadingEmoji(rawTitle) {
    return String(rawTitle || "")
      .replace(/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F\u200D]+\s*/u, "")
      .trim();
  }

  function truncateClusterLabelWords(rawLabel, maxChars = 34) {
    const clean = String(rawLabel || "").replace(/\s+/g, " ").trim();
    if (clean.length <= maxChars) return clean;
    const cut = clean.slice(0, maxChars);
    const lastSpace = cut.lastIndexOf(" ");
    const base = lastSpace >= Math.floor(maxChars * 0.55) ? cut.slice(0, lastSpace) : cut;
    return base.replace(/[,;:/\-–—\s]+$/, "") + "…";
  }

  function renderConstellationLogoBentoSVG(theme, w = 56, hPx = 34) {
    const isLight = theme === "light";
    const bg = isLight ? "#f8fafc" : "#0b101b";
    const stroke = isLight ? "#cbd5e1" : "#24324a";
    const cell = isLight ? "#ffffff" : "#111827";
    const edge = isLight ? "#64748b" : "#94a3b8";
    const gid = `tct-logo-hub-${isLight ? "light" : "dark"}-${w}`;
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 46" width="${w}" height="${hPx}" role="img" aria-label="Taxonomy Constellation logo">`,
      `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#818cf8"/><stop offset="1" stop-color="#4338ca"/></linearGradient></defs>`,
      `<rect x="0.5" y="0.5" width="75" height="45" rx="10" fill="${bg}" stroke="${stroke}" stroke-width="1"/>`,
      `<rect x="5" y="5" width="28" height="36" rx="7" fill="url(#${gid})"/>`,
      `<line x1="12.5" y1="28" x2="19" y2="14" stroke="#ffffff" stroke-width="1.35" stroke-opacity="0.72"/>`,
      `<line x1="19" y1="14" x2="26" y2="23.5" stroke="#ffffff" stroke-width="1.35" stroke-opacity="0.72"/>`,
      `<line x1="12.5" y1="28" x2="26" y2="23.5" stroke="#ffffff" stroke-width="1.2" stroke-opacity="0.48" stroke-dasharray="2.2 1.6"/>`,
      `<line x1="12.5" y1="28" x2="20" y2="32.5" stroke="#ffffff" stroke-width="1.2" stroke-opacity="0.6"/>`,
      `<line x1="20" y1="32.5" x2="26" y2="23.5" stroke="#ffffff" stroke-width="1.2" stroke-opacity="0.6"/>`,
      `<circle cx="19" cy="14" r="2.7" fill="#ffffff"/>`,
      `<circle cx="12.5" cy="28" r="2.2" fill="#ffffff" opacity="0.9"/>`,
      `<circle cx="26" cy="23.5" r="2.4" fill="#ffffff" opacity="0.95"/>`,
      `<circle cx="20" cy="32.5" r="1.8" fill="#ffffff" opacity="0.8"/>`,
      `<path d="M33 17 C36.5 17 36.5 14 40 14 M33 29 C36.5 29 36.5 34.5 40 34.5" fill="none" stroke="#818cf8" stroke-width="1.25" stroke-linecap="round" opacity="0.82"/>`,
      `<circle cx="36.2" cy="23" r="1.4" fill="#818cf8"/>`,
      `<rect x="40" y="5" width="31" height="20" rx="4.5" fill="${cell}" stroke="#818cf8" stroke-opacity="0.55"/>`,
      `<line x1="47.5" y1="12" x2="56" y2="18.5" stroke="${edge}" stroke-width="1" stroke-opacity="0.65"/>`,
      `<line x1="56" y1="18.5" x2="64" y2="11" stroke="${edge}" stroke-width="1" stroke-opacity="0.65"/>`,
      `<line x1="47.5" y1="12" x2="64" y2="11" stroke="#818cf8" stroke-width="0.9" stroke-opacity="0.55"/>`,
      `<circle cx="47.5" cy="12" r="2.5" fill="#818cf8"/>`,
      `<circle cx="56" cy="18.5" r="2.7" fill="#38bdf8"/>`,
      `<circle cx="64" cy="11" r="2.3" fill="#34d399"/>`,
      `<rect x="40" y="28" width="31" height="13" rx="4.5" fill="${cell}" stroke="#38bdf8" stroke-opacity="0.5"/>`,
      `<line x1="47.5" y1="34.5" x2="63.5" y2="34.5" stroke="${edge}" stroke-width="1.2" stroke-dasharray="2 1.6" stroke-opacity="0.8"/>`,
      `<circle cx="47.5" cy="34.5" r="2.6" fill="#818cf8"/>`,
      `<circle cx="55.5" cy="34.5" r="2.9" fill="#fbbf24"/>`,
      `<circle cx="63.5" cy="34.5" r="2.6" fill="#34d399"/>`,
      `</svg>`,
    ].join("");
  }

  function mountConstellationLogoBento(host, theme, w = 56, hPx = 34) {
    if (!host) return;
    clearEl(host);
    if (typeof DOMParser === "function") {
      try {
        const parsed = new DOMParser().parseFromString(renderConstellationLogoBentoSVG(theme, w, hPx), "image/svg+xml");
        const svgRoot = parsed && parsed.documentElement;
        if (svgRoot && svgRoot.nodeName && svgRoot.nodeName.toLowerCase() === "svg") {
          host.appendChild(document.importNode(svgRoot, true));
          return;
        }
      } catch (_) {}
    }
    host.appendChild(
      h("img", {
        src: "chrome://taxonomy-constellation/content/icons/logo-bento.svg",
        width: String(w),
        height: String(hPx),
        alt: "Taxonomy Constellation",
      })
    );
  }

  function openModal(title, builderFn) {
    closeModal();
    const pgz = getPgz();
    const cleanTitle = stripLeadingEmoji(title) || "Taxonomy Constellation";
    const backdrop = h("div", { cls: "tct-modal-backdrop" });
    const card = h("div", { cls: "tct-modal-card" });
    const head = h("div", { cls: "tct-modal-head aa-uhead is-modal" });
    head.setAttribute("data-aa-tone", "constellation");
    head.setAttribute("data-aa-theme", state.theme);

    const headLeft = h("div", { cls: "tct-modal-head-left aa-uhead-left" });
    const modalLogoHost = h("span", { cls: "tct-logo-graphic aa-uhead-bento" });
    mountConstellationLogoBento(modalLogoHost, state.theme, 76, 46);
    headLeft.appendChild(modalLogoHost);
    const titleEl = h("h3", { cls: "tct-modal-title aa-zws-title aa-uhead-title" }, cleanTitle);
    headLeft.appendChild(titleEl);
    if (pgz && typeof pgz.stackWorkspaceTitleAndStagePill === "function") {
      pgz.stackWorkspaceTitleAndStagePill(document, titleEl, "l3", {
        tone: "constellation",
        theme: state.theme,
        compact: true,
      });
    } else if (pgz && typeof pgz.appendStagePill === "function") {
      pgz.appendStagePill(document, headLeft, "l3", { micro: true });
    }
    head.appendChild(headLeft);

    const headRight = h("div", { cls: "tct-modal-head-right aa-uhead-right" });
    if (pgz && typeof pgz.createBetaBadge === "function") {
      headRight.appendChild(
        pgz.createBetaBadge(document, {
          compact: true,
          stageId: "l3",
          sourcePluginId: "zotero-taxonomy-constellation@asstrole",
          sourcePluginName: cleanTitle,
        })
      );
    }
    if (pgz && typeof pgz.createCaptureCartButton === "function") {
      headRight.appendChild(
        pgz.createCaptureCartButton(document, {
          compact: true,
          stageId: "l3",
          sourcePluginId: "zotero-taxonomy-constellation@asstrole",
          sourcePluginName: cleanTitle,
        })
      );
    }
    if (pgz && typeof pgz.createDoctorIconButton === "function") {
      headRight.appendChild(
        pgz.createDoctorIconButton(document, {
          compact: true,
          skipCart: true,
          stageId: "l3",
          sourcePluginId: "zotero-taxonomy-constellation@asstrole",
          sourcePluginName: cleanTitle,
        })
      );
    }
    if (
      !/Guide/i.test(String(title || "")) &&
      pgz &&
      typeof pgz.createGuideIconButton === "function" &&
      typeof pgz.openStudioGuideDialog === "function"
    ) {
      const defaultTab = /Export|Mural|Base/i.test(String(title || ""))
        ? "exports"
        : /Snowball|Reviewer|Tag/i.test(String(title || ""))
        ? "snowball"
        : /Dialectical|Pair|Toulmin/i.test(String(title || ""))
        ? "dialectical"
        : /AI|Epoch/i.test(String(title || ""))
        ? "tracks"
        : "nodes";
      headRight.appendChild(
        pgz.createGuideIconButton(document, {
          compact: true,
          title: `Open Taxonomy Constellation Visual Guide (${cleanTitle})`,
          onClick: () => {
            pgz.openStudioGuideDialog(document, "taxonomy-constellation", {
              initialTab: defaultTab,
            });
          },
        })
      );
    }
    const openCcOrGuide = () => {
      closeModal();
      if (api && typeof api.openCommandCenter === "function") api.openCommandCenter("objectives", window);
    };

    const aaSeal = h("button", {
      type: "button",
      cls: "tct-aa-corner-seal",
      title: "Aporia Atelier · Click to open Command Center or Guide",
    });
    aaSeal.appendChild(
      h("img", {
        src: "chrome://taxonomy-constellation/content/icons/aporia-atelier.svg",
        width: "20",
        height: "20",
        alt: "",
      })
    );
    aaSeal.addEventListener("click", openCcOrGuide);
    headRight.appendChild(aaSeal);

    const closeBtn = h(
      "button",
      {
        cls: "aa-zpipe-close tct-modal-close-btn",
        type: "button",
        title: "Close dialog (Esc)",
        "aria-label": `Close ${cleanTitle} (Esc)`,
      },
      "×"
    );
    closeBtn.addEventListener("click", closeModal);
    headRight.appendChild(closeBtn);
    head.appendChild(headRight);
    card.appendChild(head);
    builderFn(card);
    backdrop.appendChild(card);
    backdrop.addEventListener("click", (ev) => {
      if (ev.target === backdrop) closeModal();
    });
    rootEl.appendChild(backdrop);
    modalEl = backdrop;
  }

  // ── Lifecycle ──────────────────────────────────────────────────────────────

  function renderInitFallback(title, detail) {
    try {
      const host = rootEl || document.getElementById("tct-root");
      if (!host) return;
      clearEl(host);
      const wrap = h("div", {
        style: {
          padding: "28px",
          maxWidth: "640px",
          margin: "48px auto",
          background: "#0d111a",
          border: "1px solid #2b3448",
          borderRadius: "12px",
          color: "#e6edf3",
          fontFamily: "system-ui, sans-serif",
        },
      });
      wrap.appendChild(h("h2", { style: { margin: "0 0 10px 0", fontSize: "17px" } }, String(title || "")));
      wrap.appendChild(
        h(
          "p",
          { style: { margin: "0 0 14px 0", color: "#9aa6bc", lineHeight: "1.5" } },
          detail || "Restart Zotero or reinstall Taxonomy Constellation via Tools → Plugins."
        )
      );
      const closeBtn = h(
        "button",
        { type: "button", cls: "tct-btn is-primary" },
        "Close Window"
      );
      closeBtn.addEventListener("click", () => window.close());
      wrap.appendChild(closeBtn);
      host.appendChild(wrap);
    } catch (_) {}
  }

  function init() {
    try {
      io = (window.arguments && window.arguments[0]) || {};
      const fallbackZotero = io.Zotero || window.opener?.Zotero || null;
      api = io.api || fallbackZotero?.TaxonomyConstellation?.api || null;
      Core = io.ConstellationCore || api?.ConstellationCore || null;
      rootEl = document.getElementById("tct-root");
      if (!rootEl) return;
      if (!api || !Core) {
        renderInitFallback(
          "Taxonomy Constellation could not attach to Zotero runtime",
          "The plugin was reloaded, uninstalled, or updated while Zotero was running. Close this window and restart Zotero (or reinstall via Tools → Plugins)."
        );
        return;
      }

      const rawThemePref = String(api.getPref("canvas.theme", "auto") || "auto");
      if (rawThemePref.startsWith("user:")) {
        api.setPref("canvas.theme", "auto");
      }
      const pgZot = (typeof AporiaPipelineGuideZotero !== "undefined" && AporiaPipelineGuideZotero) || fallbackZotero?.AporiaPipelineGuideZotero || null;
      const liveTheme =
        pgZot && typeof pgZot.detectTheme === "function"
          ? pgZot.detectTheme(document)
          : detectInitialConstellationTheme();
      state.theme = liveTheme;
      state._userToggledTheme = false;
      state.recursive = api.getPref("recursiveSubcollections", true) !== false;
      applyTheme(state.theme, { persistUserToggle: false });
      if (pgZot && typeof pgZot.bindZoteroThemeWatcher === "function") {
        unwatchZoteroTheme = pgZot.bindZoteroThemeWatcher(
          document,
          (nextTheme) => {
            if (!state._userToggledTheme && (nextTheme === "light" || nextTheme === "dark") && nextTheme !== state.theme) {
              applyTheme(nextTheme, { persistUserToggle: false });
              drawCanvas();
              renderDrawer();
            }
          },
          null,
          { persistent: true }
        );
      } else {
        try {
          if (window.matchMedia) {
            const mq = window.matchMedia("(prefers-color-scheme: light)");
            const onMq = () => {
              if (!state._userToggledTheme) {
                state.theme = detectInitialConstellationTheme();
                applyTheme(state.theme, { persistUserToggle: false });
                renderAll();
              }
            };
            if (typeof mq.addEventListener === "function") mq.addEventListener("change", onMq);
          }
        } catch (_) {}
      }

      buildShell();
      populateScopePicker();
      bindGlobalKeys();

      unsubSuite = api.onSuiteChange((reason) => {
        state.activeProfiles = state.isDemo && state.activeProfiles.length
          ? state.activeProfiles
          : api.getActiveResearchObjectives();
        if (reason === "palette-applied" || reason === "palette-synced" || reason === "discipline-pack-applied") {
          if (state.currentScope && !state.isDemo) {
            loadScope(state.currentScope, { silent: true });
            return;
          }
        }
        renderAll();
      });

      if (io.initialFocusSourceId) pendingFocusSourceId = String(io.initialFocusSourceId);
      if (io.initialFocusQuery) pendingFocusQuery = io.initialFocusQuery;
      const initial = io.initialScope || { kind: "demo" };
      loadScope(initial);
    } catch (e) {
      io?.Zotero?.logError?.(e);
      renderInitFallback(
        "Taxonomy Constellation failed to initialize",
        `${e && e.message ? e.message : String(e)}. Close this window and restart Zotero.`
      );
    }
  }

  function stopTimelinePlayback() {
    if (state.timelineTimer) {
      window.clearInterval(state.timelineTimer);
      state.timelineTimer = null;
    }
    state.timelinePlaying = false;
    if (playTimelineBtn) {
      playTimelineBtn.textContent = "▶";
      playTimelineBtn.classList.remove("is-active");
    }
  }

  function cleanup() {
    stopTimelinePlayback();
    try {
      if (typeof unsubSuite === "function") unsubSuite();
    } catch (_) {}
    unsubSuite = null;
    try {
      if (typeof unwatchZoteroTheme === "function") unwatchZoteroTheme();
    } catch (_) {}
    unwatchZoteroTheme = null;
    try {
      if (typeof unbindBodyResizer === "function") unbindBodyResizer();
    } catch (_) {}
    unbindBodyResizer = null;
    try {
      if (resizeObserver) resizeObserver.disconnect();
    } catch (_) {}
    resizeObserver = null;
    window.removeEventListener("keydown", onWindowKeyDown);
    window.removeEventListener("keyup", onWindowKeyUp);
    window.removeEventListener("blur", onWindowBlur);
    if (onDocClickCloseScope) {
      document.removeEventListener("click", onDocClickCloseScope);
      onDocClickCloseScope = null;
    }
  }

  function renderBentoBannerGraphic() {
    if (!bannerSvgHostEl || !Core || typeof Core.renderConstellationBentoBannerSVG !== "function") return;
    clearEl(bannerSvgHostEl);
    if (typeof DOMParser !== "function") return;
    try {
      const parsed = new DOMParser().parseFromString(
        Core.renderConstellationBentoBannerSVG({ theme: state.theme }),
        "image/svg+xml"
      );
      const svgRoot = parsed && parsed.documentElement;
      if (svgRoot && svgRoot.nodeName && svgRoot.nodeName.toLowerCase() === "svg") {
        bannerSvgHostEl.appendChild(document.importNode(svgRoot, true));
      }
    } catch (_) {}
  }

  function closeScopeMenu() {
    if (scopeMenuEl) scopeMenuEl.classList.add("is-hidden");
    if (scopeSelectEl) scopeSelectEl.setAttribute("aria-expanded", "false");
  }

  function applyTheme(theme, { persistUserToggle = false } = {}) {
    state.theme = theme === "light" ? "light" : "dark";
    if (rootEl) rootEl.setAttribute("data-theme", state.theme);
    const winEl = document.documentElement;
    if (winEl) {
      winEl.setAttribute("data-theme", state.theme);
      winEl.style.background = state.theme === "dark" ? "#05070a" : "#f7f6f1";
      winEl.style.colorScheme = state.theme;
    }
    mountConstellationLogoBento(brandLogoHostEl, state.theme, 76, 46);
    renderBentoBannerGraphic();
    if (persistUserToggle) {
      api?.setPref?.("canvas.theme", `user:${state.theme}`);
    }
  }

  // ── Keyboard Shortcuts (Shift UV Blacklight, Alt+Shift+E Atelier, Escape) ──

  function onWindowKeyDown(ev) {
    if (ev.key === "Escape") {
      if (ev.defaultPrevented || document.querySelector(".aa-zavio-popover")) {
        return;
      }
      if (scopeMenuEl && !scopeMenuEl.classList.contains("is-hidden")) {
        closeScopeMenu();
        return;
      }
      if (modalEl) {
        closeModal();
        return;
      }
    }
    if (ev.altKey && ev.shiftKey && !ev.ctrlKey && !ev.metaKey && String(ev.key || "").toUpperCase() === "E") {
      api.unlockAtelierThemes({ win: window, silent: false });
      triggerHeaderShimmer();
      showToast("✨ Epoché! 4 Atelier Collector Mural Themes unlocked across suite!");
      return;
    }
    if (ev.key === "Shift" && !state.uvShiftHeld) {
      state.uvShiftHeld = true;
      updateUvUi();
      drawCanvas();
    }
  }

  function onWindowKeyUp(ev) {
    if (ev.key === "Shift" && state.uvShiftHeld) {
      state.uvShiftHeld = false;
      updateUvUi();
      drawCanvas();
    }
  }

  function onWindowBlur() {
    if (state.uvShiftHeld) {
      state.uvShiftHeld = false;
      updateUvUi();
      drawCanvas();
    }
  }

  function bindGlobalKeys() {
    window.addEventListener("keydown", onWindowKeyDown);
    window.addEventListener("keyup", onWindowKeyUp);
    window.addEventListener("blur", onWindowBlur);
  }

  function triggerHeaderShimmer() {
    if (!headerEl) return;
    headerEl.classList.remove("is-prismatic-shimmer");
    void headerEl.offsetWidth;
    headerEl.classList.add("is-prismatic-shimmer");
  }

  function recordSparkleTap() {
    const now = Date.now();
    state.sparkleTaps = state.sparkleTaps.filter((t) => now - t < 2400);
    state.sparkleTaps.push(now);
    if (state.sparkleTaps.length >= 5) {
      state.sparkleTaps = [];
      api.unlockAtelierThemes({ win: window, silent: false });
      triggerHeaderShimmer();
      showToast("✨ Epoché! 4 Atelier Collector Mural Themes unlocked (Cyanotype · Parchment · Bauhaus · Synthwave)");
    } else {
      const rem = 5 - state.sparkleTaps.length;
      showToast(
        api.isAtelierUnlocked()
          ? `✨ Atelier Studio active (${rem} more for shimmer)`
          : `✨ Atelier Studio (${rem} more quick tap${rem === 1 ? "" : "s"} or Alt+Shift+E)`
      );
    }
  }

  // ── UI Shell Construction ──────────────────────────────────────────────────

  function buildShell() {
    clearEl(rootEl);

    // 0. Suite-Unified Brand + Action Header (cursor-aligned swap with Aporia Atelier Command Center)
    const pgz = typeof AporiaPipelineGuideZotero !== "undefined" ? AporiaPipelineGuideZotero : null;
    if (pgz && typeof pgz.recordZoteroWorkspaceNav === "function") {
      pgz.recordZoteroWorkspaceNav(document, "constellation", () => {
        if (api && typeof api.openConstellationWindow === "function") api.openConstellationWindow({ parentWin: window });
      });
    }
    if (pgz && typeof pgz.bindF4DoctorShortcut === "function") {
      pgz.bindF4DoctorShortcut(document, {
        stageId: "l3",
        sourcePluginId: "zotero-taxonomy-constellation@asstrole",
        sourcePluginName: "Taxonomy Constellation (Zotero)",
      });
    }

    const brandBar = h("div", { cls: "tct-brand-bar" });
    const brandTop = h("div", { cls: "tct-brand-top" });
    const brandLeft = h("div", { cls: "tct-brand-left aa-uhead is-workspace" });
    brandLeft.setAttribute("data-aa-tone", "constellation");
    brandLogoHostEl = h("span", { cls: "tct-logo-graphic aa-uhead-bento" });
    mountConstellationLogoBento(brandLogoHostEl, state.theme, 76, 46);
    brandLeft.appendChild(brandLogoHostEl);
    const titleEl = h("h2", { cls: "tct-brand-title aa-zws-title aa-uhead-title" }, "Taxonomy Constellation");
    brandLeft.appendChild(titleEl);
    if (pgz && typeof pgz.stackWorkspaceTitleAndStagePill === "function") {
      pgz.stackWorkspaceTitleAndStagePill(document, titleEl, "l3", {
        tone: "constellation",
        selfTarget: "taxonomy-constellation",
        showWorkspaceRow: true,
      });
    } else if (pgz && typeof pgz.appendStagePill === "function") {
      pgz.appendStagePill(document, brandLeft, "l3");
    }
    brandTop.appendChild(brandLeft);

    const brandRight = h("div", { cls: "tct-brand-right" });
    brandPillEl = h("span", { cls: "tct-brand-pill" }, "Loading corpus…");
    const sparkleBtn = h("button", { id: "tct-sparkle-btn", cls: "tct-btn is-sm", type: "button", title: "Atelier Studio (rapid-click 5× or press Alt+Shift+E to unlock 4 Collector Mural Themes)" }, "✨");
    sparkleBtn.addEventListener("click", recordSparkleTap);

    const atlasToggleBtn = h("button", { cls: "tct-btn is-sm", type: "button", title: "Toggle Constellation Atlas overview banner" }, "ℹ");

    if (pgz && typeof pgz.createBetaBadge === "function") {
      brandRight.appendChild(pgz.createBetaBadge(document, {
        stageId: "l3",
        sourcePluginId: "zotero-taxonomy-constellation@asstrole",
        sourcePluginName: "Taxonomy Constellation (Zotero)",
      }));
    }
    if (pgz && typeof pgz.createCaptureCartButton === "function") {
      brandRight.appendChild(pgz.createCaptureCartButton(document));
    }
    if (pgz && typeof pgz.createDoctorIconButton === "function") {
      brandRight.appendChild(pgz.createDoctorIconButton(document, {
        compact: true,
        stageId: "l3",
        sourcePluginId: "zotero-taxonomy-constellation@asstrole",
        sourcePluginName: "Taxonomy Constellation (Zotero)",
      }));
    }
    const guideBtn = (pgz && pgz.createGuideIconButton)
      ? pgz.createGuideIconButton(document, {
          id: "tct-guide-btn",
          title: "Open 60-Second How to Read Your Constellation Guide",
          onClick: openConstellationGuideModal,
        })
      : h("button", { id: "tct-guide-btn", cls: "aa-guide-icon-btn", type: "button", title: "Open 60-Second How to Read Your Constellation Guide" }, "?");
    if (!pgz || !pgz.createGuideIconButton) {
      guideBtn.addEventListener("click", openConstellationGuideModal);
    }
    brandRight.appendChild(guideBtn);

    const openTopCc = () => {
      if (api && typeof api.openCommandCenter === "function") api.openCommandCenter("objectives", window);
      else openConstellationGuideModal();
    };
    const aaTopSeal = h("button", {
      type: "button",
      cls: "tct-aa-corner-seal",
      title: "Aporia Atelier · Scholarly Research Suite — Click to open Command Center or Guide",
    });
    aaTopSeal.appendChild(
      h("img", {
        src: "chrome://taxonomy-constellation/content/icons/aporia-atelier.svg",
        width: "22",
        height: "22",
        alt: "",
      })
    );
    aaTopSeal.addEventListener("click", openTopCc);
    brandRight.appendChild(aaTopSeal);
    brandTop.appendChild(brandRight);
    brandBar.appendChild(brandTop);

    // 1. Primary Action Bar — single flowing row
    headerEl = h("div", { cls: "tct-header" });
    const leftGrp = headerEl;

    const ccBtn = h(
      "button",
      { id: "tct-cc-btn", cls: "tct-btn tct-btn-cc-swap", type: "button", title: "Open Zotero Aporia Atelier Command Center (cursor-aligned swap)" },
      "🎛️ Command Center"
    );
    ccBtn.addEventListener("click", () => api.openCommandCenter("objectives", window));
    leftGrp.appendChild(ccBtn);

    const matrixBtn = h(
      "button",
      { id: "tct-matrix-btn", cls: "tct-btn tct-matrix-btn", type: "button", title: "Open companion Synthesis Matrix 5-lens corpus table for active scope" },
      "⊞ Matrix"
    );
    matrixBtn.addEventListener("click", () => {
      if (api && typeof api.openSynthesisMatrixWindow === "function") {
        api.openSynthesisMatrixWindow({ scope: state.currentScope, parentWin: window });
      }
    });
    leftGrp.appendChild(matrixBtn);

    // Opaque Custom Scope Picker Dropdown (eliminates Gecko/Wayland transparent native <select> popup glitch)
    scopePickerWrapEl = h("div", { cls: "tct-scope-picker" });
    scopeSelectEl = h(
      "button",
      {
        id: "tct-scope-select",
        cls: "tct-select tct-scope-trigger",
        type: "button",
        "aria-haspopup": "listbox",
        "aria-expanded": "false",
        title: "Choose Zotero corpus scope",
      },
      "🧪 60-Second CC-BY Demo Corpus (8 Papers)"
    );
    Object.defineProperty(scopeSelectEl, "value", {
      configurable: true,
      get: () => scopeSelectValue,
      set: (val) => {
        scopeSelectValue = String(val || "demo");
        const found = scopeEntries.find((e) => e.id === scopeSelectValue);
        if (found) updateScopeTriggerLabel(found.label);
      },
    });
    scopeMenuEl = h("div", { id: "tct-scope-menu", cls: "tct-scope-menu is-hidden", role: "listbox" });
    scopeSelectEl.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const opening = scopeMenuEl.classList.contains("is-hidden");
      if (opening) {
        populateScopePicker(scopeSelectValue);
        scopeMenuEl.classList.remove("is-hidden");
        scopeSelectEl.setAttribute("aria-expanded", "true");
      } else {
        closeScopeMenu();
      }
    });
    scopePickerWrapEl.appendChild(scopeSelectEl);
    scopePickerWrapEl.appendChild(scopeMenuEl);
    leftGrp.appendChild(scopePickerWrapEl);

    if (onDocClickCloseScope) document.removeEventListener("click", onDocClickCloseScope);
    onDocClickCloseScope = (ev) => {
      if (scopePickerWrapEl && !scopePickerWrapEl.contains(ev.target)) {
        closeScopeMenu();
      }
    };
    document.addEventListener("click", onDocClickCloseScope);

    recursiveCheckEl =
      pgz && typeof pgz.createZoteroAvionicsRocker === "function"
        ? pgz.createZoteroAvionicsRocker(document, {
            id: "tct-recursive-cb",
            compact: true,
            label: "Subcollections",
            value: Boolean(state.recursive),
            title: "Include subcollections when harvesting a Zotero Collection",
            onChange: (isOn) => {
              state.recursive = Boolean(isOn);
              api.setPref("recursiveSubcollections", state.recursive);
              if (state.currentScope && state.currentScope.kind === "collection") {
                loadScope(Object.assign({}, state.currentScope, { recursive: state.recursive }));
              }
            },
          })
        : null;
    if (recursiveCheckEl) {
      leftGrp.appendChild(recursiveCheckEl);
    }

    const reBtn = h("button", { id: "tct-reanalyze-btn", cls: "tct-btn", type: "button", title: "Re-harvest and re-analyze active scope offline" }, "🔄 Re-Analyze");
    reBtn.addEventListener("click", () => {
      populateScopePicker(scopeSelectValue);
      if (state.currentScope) loadScope(Object.assign({}, state.currentScope, { recursive: state.recursive }));
    });
    leftGrp.appendChild(reBtn);

    // Dual-Track + Unified Switcher
    const seg = h("div", { cls: "tct-segmented" });
    btnTrackA = h("button", { id: "tct-track-a", cls: "tct-seg-btn", type: "button", title: "Track A: Objective-Guided alignment against armed Research Objectives" }, "🎯 Track A");
    btnTrackB = h("button", { id: "tct-track-b", cls: "tct-seg-btn", type: "button", title: "Track B: Epoché (Objective-Free Blind Spots & Uncited Lines)" }, "🔭 Epoché");
    btnUnified = h("button", { id: "tct-track-unified", cls: "tct-seg-btn is-active", type: "button", title: "Unified view showing both Track A objectives and Track B blind spots" }, "🌌 Unified");
    btnTrackA.addEventListener("click", () => setMode("objective"));
    btnTrackB.addEventListener("click", () => setMode("epoche"));
    btnUnified.addEventListener("click", () => setMode("unified"));
    seg.appendChild(btnTrackA);
    seg.appendChild(btnTrackB);
    seg.appendChild(btnUnified);
    leftGrp.appendChild(seg);

    uvBtn = h("button", { id: "tct-uv-btn", cls: "tct-btn tct-uv-rocker", type: "button", "aria-pressed": "false", title: "UV Blacklight Rocker (or hold Shift): dims routine citations so Swanson bridges, Gap→Finding arcs & Friction glow" });
    uvBtn.appendChild(h("span", { cls: "tct-rocker-led" }));
    uvBtn.appendChild(h("span", {}, "UV"));
    uvStateEl = h("span", { cls: "tct-rocker-state" }, "OFF");
    uvBtn.appendChild(uvStateEl);
    uvBtn.addEventListener("click", () => {
      state.uvPinned = !state.uvPinned;
      updateUvUi();
      drawCanvas();
    });
    leftGrp.appendChild(uvBtn);

    const rightGrp = headerEl;

    const diceBtn = h("button", { id: "tct-dice-btn", cls: "tct-btn", type: "button", title: "Serendipity Dice: forced cross-cluster collision with 1-click Zotero hypothesis note logging" }, "🎲 Serendipity Dice");
    diceBtn.addEventListener("click", triggerSerendipityDice);
    rightGrp.appendChild(diceBtn);

    const dialBtn = h("button", { id: "tct-dialectical-btn", cls: "tct-btn", type: "button", title: "Compose a Dual-Paper Dialectical Pair synthesis note with bidirectional Zotero dc:relation & Gold manual-link" }, "⚖️ Dialectical Pair");
    dialBtn.addEventListener("click", openDialecticalPairModal);
    rightGrp.appendChild(dialBtn);

    const snowBtn = h("button", { id: "tct-snowball-btn", cls: "tct-btn", type: "button", title: "OpenAlex citation snowballing, Missing Pillars, Ghost Nodes & PRISMA 2020 TARCiS log (offline Demo Preview or opt-in bare DOI)" }, "❄️ Snowball");
    snowBtn.addEventListener("click", openSnowballModal);
    rightGrp.appendChild(snowBtn);

    const tagTreeBtn = h("button", { id: "tct-tagtree-btn", cls: "tct-btn", type: "button", title: "Open Nested Tag Tree Explorer to filter parent/child tags across your corpus" }, "🌳 Tag Tree");
    tagTreeBtn.addEventListener("click", () => {
      try {
        const z =
          (io && io.Zotero) ||
          (typeof window !== "undefined" && window.opener && window.opener.Zotero) ||
          (typeof Zotero !== "undefined" ? Zotero : null);
        const openTT = z && z.TaxonomyNotetaker && z.TaxonomyNotetaker.api && z.TaxonomyNotetaker.api.openTagTreeWindow;
        if (typeof openTT === "function") {
          openTT(window);
          return;
        }
      } catch (_) {}
      // Standalone Tag Hierarchy fallback when Taxonomy Note-Taker is not installed (B2-W1-QL-04)
      openModal("🌳 Corpus Nested Tag Hierarchy", (card) => {
        const sources = (state.corpus && Array.isArray(state.corpus.sources)) ? state.corpus.sources : [];
        const tagMap = new Map();
        for (const s of sources) {
          for (const rawTag of (s && Array.isArray(s.tags) ? s.tags : [])) {
            const clean = String(rawTag || "").replace(/^#/, "").trim();
            if (!clean) continue;
            const parts = clean.split(/\/|::/).map((p) => p.trim()).filter(Boolean);
            let cur = "";
            for (const p of parts) {
              cur = cur ? `${cur}/${p}` : p;
              if (!tagMap.has(cur)) tagMap.set(cur, new Set());
              tagMap.get(cur).add(s.sourceId || s.citekey || s.title);
            }
          }
        }
        const entries = [...tagMap.entries()].sort((a, b) => a[0].localeCompare(b[0]));
        card.appendChild(
          h(
            "div",
            { cls: "tct-muted" },
            entries.length
              ? `${entries.length} tag branch(es) across ${sources.length} active corpus item(s). Click any branch to filter the Constellation search bar (install Taxonomy Note-Taker for full library subtree renaming).`
              : "No Zotero tags found on the active corpus items yet."
          )
        );
        const listWrap = h("div", { style: { display: "flex", flexDirection: "column", gap: "4px", maxHeight: "340px", overflowY: "auto", marginTop: "8px" } });
        for (const [path, srcSet] of entries) {
          const depth = path.split("/").length - 1;
          const rowBtn = h(
            "button",
            {
              type: "button",
              cls: "tct-btn",
              style: { textAlign: "left", justifyContent: "space-between", display: "flex", marginLeft: `${depth * 14}px` },
            },
            `#${path} (${srcSet.size})`
          );
          rowBtn.addEventListener("click", () => {
            if (searchInputEl) {
              searchInputEl.value = path.split("/").pop() || path;
              state.searchQuery = String(searchInputEl.value || "").trim().toLowerCase();
              drawCanvas();
              if (state.drawerMode === "overview") renderDrawer();
            }
            closeModal();
          });
          listWrap.appendChild(rowBtn);
        }
        card.appendChild(listWrap);
      });
    });
    rightGrp.appendChild(tagTreeBtn);

    const rev2Btn = h("button", { id: "tct-rev2-btn", cls: "tct-btn", type: "button", title: "Devil's Advocate (Reviewer #2): deterministic 7-metric audit + optional hostile referee AI Q&A" }, "🦉 Devil's");
    rev2Btn.addEventListener("click", () => {
      state.drawerMode = "reviewer2";
      renderEdgeTypePills();
      renderDrawer();
    });
    rightGrp.appendChild(rev2Btn);

    const aiBtn = h("button", { id: "tct-ai-btn", cls: "tct-btn", type: "button", title: "Optional grounded AI synthesis (Gemini / Claude / Local Ollama)" }, "✨ AI Synthesis");
    aiBtn.addEventListener("click", openConfirmAiModal);
    rightGrp.appendChild(aiBtn);

    const presetsBtn = h("button", { id: "tct-presets-btn", cls: "tct-btn", type: "button", title: "Browse 5 Curated Discipline Methodology Presets" }, "📚 Presets");
    presetsBtn.addEventListener("click", openDisciplinePresetsModal);
    rightGrp.appendChild(presetsBtn);

    const expBtn = h("button", { id: "tct-export-btn", cls: "tct-btn is-primary", type: "button", title: "Export Panoramic SVG/PDF Mural, OLED Advisor Brief, Zotero Note, CSV, Markdown, or Excalidraw" }, "📦 Export…");
    expBtn.addEventListener("click", openExportModal);
    rightGrp.appendChild(expBtn);

    healthBadgeEl = h("span", { id: "tct-health-badge", cls: "tct-pill is-good", title: "Corpus health (triple-click for Reviewer #2)" }, "✅ Ready");
    healthBadgeEl.style.cursor = "pointer";
    healthBadgeEl.addEventListener("click", () => {
      state.healthClicks++;
      if (state.healthTimer) window.clearTimeout(state.healthTimer);
      state.healthTimer = window.setTimeout(() => { state.healthClicks = 0; }, 650);
      if (state.healthClicks >= 3) {
        state.healthClicks = 0;
        state.drawerMode = "reviewer2";
        renderEdgeTypePills();
        renderDrawer();
      }
    });
    rightGrp.appendChild(healthBadgeEl);

    // 👥 Group Capability Pill (Personal RW / Group Editable / Notes-Only / Read-Only)
    libPillEl = h("span", { id: "tct-lib-pill", cls: "tct-pill is-good", title: "Zotero library permissions for the active scope" }, "👥 Personal RW");
    rightGrp.appendChild(libPillEl);
    rightGrp.appendChild(brandPillEl);
    rightGrp.appendChild(sparkleBtn);
    rightGrp.appendChild(atlasToggleBtn);

    brandBar.appendChild(headerEl);
    rootEl.appendChild(brandBar);

    // 1a. Bespoke Suite Bento Banner (collapsed by default to maximize graph canvas; toggle via ℹ)
    const banner = h("div", { cls: "tct-page-banner is-collapsed" });
    atlasToggleBtn.addEventListener("click", () => {
      banner.classList.toggle("is-collapsed");
    });
    bannerSvgHostEl = h("div", { cls: "tct-page-banner-graphic" });
    renderBentoBannerGraphic();
    const bannerCopy = h("div", { cls: "tct-page-banner-copy" });
    const bannerTitleRow = h("div", { cls: "tct-page-banner-title-row" });
    bannerTitleRow.appendChild(h("span", { cls: "tct-page-banner-kicker" }, "EPISTEMIC GRAPH & SWANSON DISCOVERY"));
    bannerTitleRow.appendChild(h("h3", { cls: "tct-page-banner-title" }, "Cross-Corpus Constellation Atlas"));
    bannerCopy.appendChild(bannerTitleRow);
    bannerCopy.appendChild(
      h(
        "div",
        { cls: "tct-page-banner-desc" },
        "Explore Louvain clusters, uncited Swanson A-B-C structural bridges, Gap→Finding arcs, Dialectical Friction, and Reviewer #2 audits — 100% offline."
      )
    );
    banner.appendChild(bannerSvgHostEl);
    banner.appendChild(bannerCopy);
    rootEl.appendChild(banner);

    // 1b. Pinned Lab Standard banner: "📌 Lab Standard vX.Y available [Sync]"
    groupBannerEl = h("div", { id: "tct-group-banner", cls: "tct-group-banner is-hidden", role: "status" });
    rootEl.appendChild(groupBannerEl);

    // 2. Swanson Milestone Shimmer Banner
    milestoneBannerEl = h("div", { id: "tct-milestone-banner", cls: "tct-milestone-banner is-hidden" });
    rootEl.appendChild(milestoneBannerEl);

    // 3. Visually Differentiated Filter Rail (right-aligned color-matched CLUSTERS / DISCOVERY / SLOTS labels on same row as pills)
    const rail = h("div", { cls: "tct-filter-rail" });
    const row1 = h("div", { cls: "tct-filter-row" });

    const clusterSec = h("div", { cls: "tct-filter-section is-clusters" });
    clusterPillsEl = h("div", { id: "tct-cluster-pills", cls: "tct-pills-wrap" });
    clusterSec.appendChild(clusterPillsEl);
    clusterSec.appendChild(h("span", { cls: "tct-filter-kicker" }, "CLUSTERS"));

    const edgeSec = h("div", { cls: "tct-filter-section is-discovery" });
    edgePillsEl = h("div", { id: "tct-edge-pills", cls: "tct-pills-wrap" });
    edgeSec.appendChild(edgePillsEl);
    edgeSec.appendChild(h("span", { cls: "tct-filter-kicker" }, "DISCOVERY"));

    const slotSec = h("div", { cls: "tct-filter-section is-slots" });
    slotPillsEl = h("div", { id: "tct-slot-pills", cls: "tct-pills-wrap" });
    slotSec.appendChild(slotPillsEl);
    slotSec.appendChild(h("span", { cls: "tct-filter-kicker" }, "SLOTS"));

    row1.appendChild(clusterSec);
    row1.appendChild(edgeSec);
    row1.appendChild(slotSec);

    const rightControls = h("div", { cls: "tct-row tct-filter-right" });
    const scrub = h("div", { cls: "tct-scrubber-wrap" });
    playTimelineBtn = h("button", { id: "tct-play-timeline-btn", cls: "tct-chip tct-play-btn", type: "button", title: "Play / pause Paradigm-Shift Timeline year scrubber" }, "▶");
    playTimelineBtn.addEventListener("click", () => {
      if (state.timelinePlaying) {
        stopTimelinePlayback();
        return;
      }
      const years = [...new Set(((state.corpus && state.corpus.sources) || []).map((s) => Number(s.year)).filter((y) => Number.isFinite(y) && y > 1800 && y < 2200))].sort((a, b) => a - b);
      if (!years.length) return;
      state.timelinePlaying = true;
      playTimelineBtn.textContent = "⏸";
      playTimelineBtn.classList.add("is-active");
      let idx = 0;
      const step = () => {
        if (!state.timelinePlaying) return;
        const yr = years[idx];
        state.yearMax = yr;
        if (yearInputEl) yearInputEl.value = String(yr);
        if (yearLabelEl) yearLabelEl.textContent = `≤ ${yr}`;
        drawCanvas();
        idx = (idx + 1) % years.length;
      };
      step();
      state.timelineTimer = window.setInterval(step, 750);
    });
    yearLabelEl = h("span", { id: "tct-year-label" }, "Year: All");
    yearInputEl = h("input", { id: "tct-year-input", type: "range", cls: "tct-scrubber-input", title: "Filter papers published on or before selected year" });
    yearInputEl.addEventListener("input", () => {
      stopTimelinePlayback();
      state.yearMax = Number(yearInputEl.value);
      yearLabelEl.textContent = `≤ ${state.yearMax}`;
      drawCanvas();
    });
    scrub.appendChild(playTimelineBtn);
    scrub.appendChild(yearLabelEl);
    scrub.appendChild(yearInputEl);
    const timelinePopBtn = h(
      "button",
      {
        id: "tct-timeline-lightbox-btn",
        cls: "tct-btn is-sm tct-timeline-popout-btn",
        type: "button",
        title: "Pop out interactive Paradigm-Shift Timeline Chart Lightbox (Zoom, Pan, .svg, 2× .png & Share Kit)",
      },
      "⤢"
    );
    timelinePopBtn.addEventListener("click", () => {
      if (!state.corpus || !state.offlineGraph) return;
      const zPgz = typeof AporiaPipelineGuideZotero !== "undefined" ? AporiaPipelineGuideZotero : null;
      if (zPgz && typeof zPgz.openZoteroChartLightbox === "function") {
        zPgz.openZoteroChartLightbox(document, {
          title: `Paradigm-Shift Timeline — ${state.corpus.scopeLabel || "Constellation"}`,
          fileNameBase: "Constellation_Paradigm_Timeline",
          stageId: "l3",
          collection: state.corpus.scopeLabel || "Taxonomy Constellation",
          getSvgForTheme: (th) => Core.renderParadigmTimelineSVG(state.corpus, state.offlineGraph, { theme: th }),
        });
      }
    });
    scrub.appendChild(timelinePopBtn);
    rightControls.appendChild(scrub);

    searchInputEl = h("input", { id: "tct-search-input", type: "search", cls: "tct-input tct-search-input", placeholder: "Search quotes, authors, concepts…" });
    searchInputEl.addEventListener("input", () => {
      state.searchQuery = String(searchInputEl.value || "").trim().toLowerCase();
      drawCanvas();
      if (state.drawerMode === "overview") renderDrawer();
    });
    rightControls.appendChild(searchInputEl);
    row1.appendChild(rightControls);
    rail.appendChild(row1);
    rootEl.appendChild(rail);

    // 4. Split-Pane Body: Interactive Canvas + Dual-Quote Provenance Drawer
    const body = h("div", { cls: "tct-body" });
    const canvasPane = h("div", { cls: "tct-canvas-pane" });
    stageEl = h("div", { cls: "tct-canvas-stage" });
    canvasEl = h("canvas", { id: "tct-canvas", cls: "tct-canvas" });
    uvBannerEl = h("div", { id: "tct-uv-banner", cls: "tct-uv-banner is-hidden" }, "🔦 UV Blacklight Active: Uncited Swanson Bridges, Gap→Finding & Friction Illuminated");
    canvasStatusEl = h("div", { id: "tct-canvas-status", cls: "tct-canvas-status" }, "Click any glowing arc or paper ring · Hold Shift for UV Blacklight");

    const zoomBar = h("div", { cls: "tct-canvas-zoom" });
    const zIn = h("button", { cls: "tct-btn is-sm", type: "button", title: "Zoom in" }, "+");
    const zOut = h("button", { cls: "tct-btn is-sm", type: "button", title: "Zoom out" }, "−");
    const zFit = h("button", { cls: "tct-btn is-sm", type: "button", title: "Fit graph" }, "Fit");
    zIn.addEventListener("click", () => { state.zoom = Math.min(3.5, state.zoom * 1.2); drawCanvas(); });
    zOut.addEventListener("click", () => { state.zoom = Math.max(0.35, state.zoom / 1.2); drawCanvas(); });
    zFit.addEventListener("click", () => { state.zoom = 1; state.panX = 0; state.panY = 0; drawCanvas(); });
    zoomBar.appendChild(zIn);
    zoomBar.appendChild(zOut);
    zoomBar.appendChild(zFit);

    stageEl.appendChild(canvasEl);
    stageEl.appendChild(uvBannerEl);
    stageEl.appendChild(canvasStatusEl);
    stageEl.appendChild(zoomBar);
    canvasPane.appendChild(stageEl);

    legendBarEl = h("div", { id: "tct-legend-bar", cls: "tct-legend-bar" });
    canvasPane.appendChild(legendBarEl);

    const resizerEl = h("div", {
      id: "tct-body-resizer",
      cls: "tct-body-resizer",
      role: "separator",
      "aria-orientation": "vertical",
      "aria-label": "Drag to resize graph canvas and provenance drawer (double-click to reset)",
      title: "Drag to resize graph & provenance drawer · Double-click to reset",
    });
    drawerEl = h("div", { id: "tct-drawer", cls: "tct-drawer" });

    body.appendChild(canvasPane);
    body.appendChild(resizerEl);
    body.appendChild(drawerEl);
    rootEl.appendChild(body);
    bindBodyResizer(body, resizerEl);

    toastEl = h("div", { id: "tct-toast", cls: "tct-status-toast is-hidden" });
    rootEl.appendChild(toastEl);

    bindCanvasEvents();
    if (typeof ResizeObserver === "function") {
      resizeObserver = new ResizeObserver(() => drawCanvas());
      resizeObserver.observe(stageEl);
    }
  }

  function bindBodyResizer(bodyNode, resizerNode) {
    if (!bodyNode || !resizerNode) return;
    if (typeof unbindBodyResizer === "function") {
      unbindBodyResizer();
      unbindBodyResizer = null;
    }
    let drag = null;
    const endResize = (ev) => {
      if (!drag || (ev && ev.pointerId !== undefined && drag.id !== undefined && ev.pointerId !== drag.id)) return;
      if (drag.id !== undefined && typeof resizerNode.releasePointerCapture === "function") {
        try { resizerNode.releasePointerCapture(drag.id); } catch (_) {}
      }
      resizerNode.classList.remove("is-dragging");
      bodyNode.classList.remove("is-resizing-split");
      drag = null;
      scheduleDrawCanvas();
    };
    const onMove = (ev) => {
      if (!drag) return;
      const bRect = bodyNode.getBoundingClientRect();
      if (!bRect || bRect.width < 520) return;
      const minDrawer = 290;
      const maxDrawer = Math.max(minDrawer + 40, Math.round(bRect.width * 0.62));
      const desired = Math.round(bRect.right - ev.clientX);
      const clamped = Math.max(minDrawer, Math.min(maxDrawer, desired));
      bodyNode.classList.add("has-custom-split");
      bodyNode.style.setProperty("--tct-drawer-w", `${clamped}px`);
      scheduleDrawCanvas();
    };
    const onDown = (ev) => {
      if (ev.button !== undefined && ev.button !== 0) return;
      ev.preventDefault();
      drag = { id: ev.pointerId };
      resizerNode.classList.add("is-dragging");
      bodyNode.classList.add("is-resizing-split");
      if (ev.pointerId !== undefined && typeof resizerNode.setPointerCapture === "function") {
        try { resizerNode.setPointerCapture(ev.pointerId); } catch (_) {}
      }
    };
    const onDbl = () => {
      bodyNode.classList.remove("has-custom-split");
      bodyNode.style.removeProperty("--tct-drawer-w");
      scheduleDrawCanvas();
    };
    if (typeof resizerNode.addEventListener === "function") {
      resizerNode.addEventListener("pointerdown", onDown);
      resizerNode.addEventListener("pointermove", onMove);
      resizerNode.addEventListener("pointerup", endResize);
      resizerNode.addEventListener("pointercancel", endResize);
      resizerNode.addEventListener("dblclick", onDbl);
    }
    if (typeof window.addEventListener === "function") {
      window.addEventListener("blur", endResize);
    }
    unbindBodyResizer = () => {
      endResize();
      if (typeof resizerNode.removeEventListener === "function") {
        resizerNode.removeEventListener("pointerdown", onDown);
        resizerNode.removeEventListener("pointermove", onMove);
        resizerNode.removeEventListener("pointerup", endResize);
        resizerNode.removeEventListener("pointercancel", endResize);
        resizerNode.removeEventListener("dblclick", onDbl);
      }
      if (typeof window.removeEventListener === "function") {
        window.removeEventListener("blur", endResize);
      }
    };
  }

  function updateScopeTriggerLabel(labelText) {
    if (!scopeSelectEl) return;
    clearEl(scopeSelectEl);
    scopeSelectEl.appendChild(h("span", { cls: "tct-scope-trigger-text" }, String(labelText || "Choose scope…")));
    scopeSelectEl.appendChild(h("span", { cls: "tct-scope-caret" }, "▾"));
  }

  function populateScopePicker(preserveValue = "") {
    if (!scopeSelectEl || !scopeMenuEl) return;
    clearEl(scopeMenuEl);
    scopeEntries = [];

    const addEntry = (id, label, scope) => {
      scopeEntries.push({ id, label, scope });
      const isSelected = (preserveValue || scopeSelectValue) === id;
      const itemBtn = h(
        "button",
        {
          type: "button",
          role: "option",
          "aria-selected": isSelected ? "true" : "false",
          cls: `tct-scope-option${isSelected ? " is-selected" : ""}`,
        },
        label
      );
      itemBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        scopeSelectValue = id;
        updateScopeTriggerLabel(label);
        closeScopeMenu();
        const sc = Object.assign({}, scope);
        if (sc.kind === "collection") sc.recursive = state.recursive;
        loadScope(sc);
      });
      scopeMenuEl.appendChild(itemBtn);
    };

    addEntry("demo", "🧪 60-Second CC-BY Demo Corpus (8 Papers)", { kind: "demo" });
    addEntry("selected", "☑️ Currently Selected Zotero Items", { kind: "selected" });
    addEntry("library", "🌍 Active Library Subset (Coded Works)", { kind: "library" });

    const cols = api.listCollections() || [];
    for (const c of cols) {
      addEntry(`col:${c.id}`, `📁 Collection: ${c.name}`, { kind: "collection", collectionID: c.id, recursive: state.recursive });
    }
    const searches = api.listSavedSearches() || [];
    for (const s of searches) {
      addEntry(`search:${s.id}`, `🔎 Saved Search: ${s.name}`, { kind: "saved-search", searchID: s.id });
    }
    // Async hydration fallback when Zotero 10+ plural APIs return Promises
    if ((!cols.length && typeof api.listCollectionsAsync === "function") || (!searches.length && typeof api.listSavedSearchesAsync === "function")) {
      Promise.all([
        !cols.length && typeof api.listCollectionsAsync === "function" ? api.listCollectionsAsync() : Promise.resolve([]),
        !searches.length && typeof api.listSavedSearchesAsync === "function" ? api.listSavedSearchesAsync() : Promise.resolve([]),
      ])
        .then(([asyncCols, asyncSearches]) => {
          let appended = false;
          for (const c of Array.isArray(asyncCols) ? asyncCols : []) {
            if (!scopeEntries.some((e) => e.id === `col:${c.id}`)) {
              addEntry(`col:${c.id}`, `📁 Collection: ${c.name}`, { kind: "collection", collectionID: c.id, recursive: state.recursive });
              appended = true;
            }
          }
          for (const s of Array.isArray(asyncSearches) ? asyncSearches : []) {
            if (!scopeEntries.some((e) => e.id === `search:${s.id}`)) {
              addEntry(`search:${s.id}`, `🔎 Saved Search: ${s.name}`, { kind: "saved-search", searchID: s.id });
              appended = true;
            }
          }
          if (appended) {
            const match = scopeEntries.find((e) => e.id === (preserveValue || scopeSelectValue));
            if (match) {
              scopeSelectValue = match.id;
              updateScopeTriggerLabel(match.label);
            }
          }
        })
        .catch(() => {});
    }

    const activeId =
      preserveValue && scopeEntries.some((e) => e.id === preserveValue)
        ? preserveValue
        : scopeEntries.some((e) => e.id === scopeSelectValue)
        ? scopeSelectValue
        : "demo";
    scopeSelectValue = activeId;
    const activeEntry = scopeEntries.find((e) => e.id === activeId);
    if (activeEntry) updateScopeTriggerLabel(activeEntry.label);
  }

  function syncScopeDropdownSelection(scope) {
    if (!scopeSelectEl || !scope) return;
    let targetId = scopeSelectValue;
    if (scope.kind === "demo") targetId = "demo";
    else if (scope.kind === "items" || scope.kind === "selected") targetId = "selected";
    else if (scope.kind === "library") targetId = "library";
    else if (scope.kind === "collection") {
      const cid = scope.collection?.id ?? scope.collectionID;
      targetId = `col:${cid}`;
      if (!scopeEntries.some((e) => e.id === targetId)) populateScopePicker(targetId);
    } else if (scope.kind === "saved-search") {
      const sid = scope.search?.id ?? scope.searchID;
      targetId = `search:${sid}`;
    }
    const found = scopeEntries.find((e) => e.id === targetId);
    if (found) {
      scopeSelectValue = found.id;
      updateScopeTriggerLabel(found.label);
    }
  }

  // ── Shared Group Library Pill & Lab Standard Banner (v1.1.0) ──────────────

  function updateLibraryCapsUi(caps) {
    if (!libPillEl) return;
    const c = caps || (typeof api.inspectZoteroLibraryCapabilities === "function" ? api.inspectZoteroLibraryCapabilities() : null);
    if (!c) return;
    state.libraryCaps = c;
    libPillEl.textContent = `👥 ${c.badgeLabel}`;
    libPillEl.className = `tct-pill ${c.mode === "group_readonly" || c.mode === "library_readonly" ? "is-warn" : "is-good"}`;
    libPillEl.title = c.isGroup
      ? `${c.libraryName}: ${c.canWriteNotes ? "notes allowed" : "read-only (exploration and local export only)"}${c.canWriteNotes && !c.canAttachFiles ? "; file attachments disabled, exports use a file picker" : ""}`
      : "Personal library: full read/write";
    refreshGroupBanner(c).catch((e) => io?.Zotero?.logError?.(e));
  }

  async function refreshGroupBanner(caps) {
    if (!groupBannerEl) return;
    clearEl(groupBannerEl);
    groupBannerEl.classList.add("is-hidden");
    if (!caps || !caps.isGroup || typeof api.getGroupStandardStatus !== "function") return;
    const st = await api.getGroupStandardStatus(caps.libraryID);
    if (!st || !st.hasStandard || st.inSync) return;
    const label = h("span", { cls: "tct-group-banner-label" }, `${st.bannerLabel} · ${st.paletteDriftCount} palette slot(s) differ from ${st.packName}`);
    const syncBtn = h("button", { cls: "tct-btn is-sm is-primary", type: "button", title: "Apply the pinned lab palette locally and across the suite" }, "Sync");
    syncBtn.addEventListener("click", async () => {
      const res = await api.syncPaletteFromGroupStandard(caps.libraryID);
      showToast(res.synced ? `📌 Synced Lab Standard v${res.version}` : res.reason, 3500);
      if (res.synced && state.currentScope) loadScope(state.currentScope, { silent: true });
      else refreshGroupBanner(caps);
    });
    const closeBtn = h("button", { cls: "tct-btn is-sm", type: "button", title: "Dismiss" }, "✕");
    closeBtn.addEventListener("click", () => groupBannerEl.classList.add("is-hidden"));
    groupBannerEl.appendChild(label);
    groupBannerEl.appendChild(syncBtn);
    groupBannerEl.appendChild(closeBtn);
    groupBannerEl.classList.remove("is-hidden");
  }

  // ── Scope Loading & Offline Analysis ───────────────────────────────────────

  async function loadScope(scope, { silent = false } = {}) {
    try {
      state.currentScope = scope;
      syncScopeDropdownSelection(scope);
      if (canvasStatusEl) canvasStatusEl.textContent = "Harvesting Zotero corpus & running offline discovery…";

      const bundle = await api.harvestScope(scope);
      state.corpus = bundle.corpus;
      state.offlineGraph = bundle.offlineGraph;
      state.activeProfiles = bundle.activeProfiles || [];
      state.isDemo = Boolean(bundle.isDemo);
      state.trackA = null;
      state.trackB = null;
      state.reviewer2Ai = null;
      state.selectedEdgeId = null;
      state.selectedSourceId = null;
      state.lastDetailKind = null;
      state.serendipityRoll = null;
      state.serendipityVisited = [];
      state.clusterFilter = "";
      state.slotFilter = "";
      state.selectedClusters = null;
      state.selectedSlots = null;
      state.clustersExpanded = false;
      state.drawerMode = "overview";
      state.zoom = 1;
      state.panX = 0;
      state.panY = 0;

      const yrs = (state.corpus.sources || []).map((s) => s.year).filter((y) => Number.isInteger(y));
      const minY = yrs.length ? Math.min(...yrs) : 2020;
      const maxY = yrs.length ? Math.max(...yrs) : new Date().getFullYear();
      state.yearBounds = [minY, maxY];
      state.yearMax = maxY;

      state.layout = Core.computeConstellationLayout(state.corpus, state.offlineGraph, { width: 960, height: 600 });
      if (api && typeof api.cacheConstellationBundle === "function") {
        api.cacheConstellationBundle({
          corpus: state.corpus,
          offlineGraph: state.offlineGraph,
          isDemo: state.isDemo,
          scope: state.currentScope,
        });
      }
      renderAll();
      updateLibraryCapsUi(bundle.libraryCaps || null);

      if (pendingFocusSourceId || pendingFocusQuery) {
        let targetId = pendingFocusSourceId;
        if (targetId && !(state.corpus.sources || []).some((s) => s && s.sourceId === targetId)) {
          targetId = null;
        }
        if (!targetId && pendingFocusQuery && api && typeof api.matchSourceInCorpus === "function") {
          const hit = api.matchSourceInCorpus(state.corpus, pendingFocusQuery);
          if (hit) targetId = hit.sourceId;
        }
        pendingFocusSourceId = null;
        pendingFocusQuery = null;
        if (targetId) focusSource(targetId);
      }

      if (!state.isDemo && (state.offlineGraph?.swansonBridges || []).length > 0) {
        const aphorism = api.checkAndRecordSwansonMilestone();
        if (aphorism) {
          triggerMilestoneBannerShimmer(aphorism);
          api.playStudioFocusChime({ win: window });
        }
      }

      if (!silent) {
        showToast(
          `Constellation ready: ${state.corpus.sources.length} works · ${state.corpus.atoms.length} verbatim atoms · ${state.offlineGraph.communities.length} clusters`
        );
      }
      return bundle;
    } catch (e) {
      io?.Zotero?.logError?.(e);
      showToast(`Harvest error: ${e.message || e}`, 5000);
      return null;
    }
  }

  function triggerMilestoneBannerShimmer(aphorismText) {
    if (!milestoneBannerEl || !aphorismText) return;
    clearEl(milestoneBannerEl);
    milestoneBannerEl.classList.remove("is-hidden");

    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 360 40");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("class", "tct-milestone-svg");
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", "M 12 30 L 76 10 L 152 26 L 234 9 L 310 24 L 348 12");
    path.setAttribute("class", "tct-milestone-path");
    svg.appendChild(path);
    for (const [cx, cy] of [[12, 30], [76, 10], [152, 26], [234, 9], [310, 24], [348, 12]]) {
      const c = document.createElementNS(SVG_NS, "circle");
      c.setAttribute("cx", String(cx));
      c.setAttribute("cy", String(cy));
      c.setAttribute("r", "2.4");
      c.setAttribute("class", "tct-milestone-star");
      svg.appendChild(c);
    }
    milestoneBannerEl.appendChild(svg);

    milestoneBannerEl.appendChild(h("span", { cls: "tct-milestone-text" }, `✦ ${aphorismText}`));
    const dis = h("button", { cls: "tct-btn is-sm", type: "button" }, "×");
    dis.style.position = "relative";
    dis.style.zIndex = "2";
    dis.addEventListener("click", () => milestoneBannerEl.classList.add("is-hidden"));
    milestoneBannerEl.appendChild(dis);
  }

  function setMode(mode) {
    state.mode = mode === "objective" || mode === "epoche" ? mode : "unified";
    btnTrackA?.classList?.toggle("is-active", state.mode === "objective");
    btnTrackB?.classList?.toggle("is-active", state.mode === "epoche");
    btnUnified?.classList?.toggle("is-active", state.mode === "unified");
    drawCanvas();
    renderDrawer();
  }

  function updateUvUi() {
    const active = isUvActive();
    uvBtn?.classList?.toggle("is-uv-on", active);
    if (uvBtn && typeof uvBtn.setAttribute === "function") {
      uvBtn.setAttribute("aria-pressed", active ? "true" : "false");
    }
    if (uvStateEl) uvStateEl.textContent = active ? "ON" : "OFF";
    uvBannerEl?.classList?.toggle("is-hidden", !active);
  }

  // ── Filter Rail Rendering ──────────────────────────────────────────────────

  function renderAll() {
    const c = state.corpus;
    const g = state.offlineGraph;
    if (!c || !g) return;

    if (brandPillEl) {
      const clusters = Array.isArray(g.communities) ? g.communities.length : 0;
      const modeTag = state.mode === "epoche" ? "Epoché" : state.mode === "objective" ? "Track A" : "Unified";
      const demoTag = state.isDemo ? " · Starter Demo" : "";
      brandPillEl.textContent = `${c.sources.length} work${c.sources.length === 1 ? "" : "s"} · ${c.atoms.length} atom${c.atoms.length === 1 ? "" : "s"} · ${clusters} cluster${clusters === 1 ? "" : "s"} · ${modeTag}${demoTag}`;
    }

    if (healthBadgeEl) {
      const r2 = g.reviewer2;
      healthBadgeEl.className = `tct-pill ${r2?.fatalCount ? "is-fatal" : r2?.vulnerableCount ? "is-warn" : "is-good"}`;
      healthBadgeEl.textContent = r2?.fatalCount
        ? `⚠ ${r2.fatalCount} FATAL`
        : `${c.sources.length} WORKS · ${c.atoms.length} ATOMS`;
    }

    if (yearInputEl) {
      yearInputEl.min = String(state.yearBounds[0]);
      yearInputEl.max = String(state.yearBounds[1]);
      yearInputEl.value = String(state.yearMax);
    }
    if (yearLabelEl) yearLabelEl.textContent = `≤ ${state.yearMax}`;
    if (canvasStatusEl) {
      const arcCnt = (g.discoveryEdges || []).length;
      canvasStatusEl.textContent = `${c.sources.length} works · ${(g.communities || []).length} clusters · ${arcCnt} discovery arc${arcCnt === 1 ? "" : "s"} — Click any arc or ring · Hold Shift for UV`;
    }

    renderClusterPills();
    renderEdgeTypePills();
    renderSlotPills();
    renderLegendBar();
    updateUvUi();
    drawCanvas();
    renderDrawer();
  }

  function renderClusterPills() {
    if (!clusterPillsEl || !state.offlineGraph) return;
    clearEl(clusterPillsEl);
    const palette = ["#38BDF8", "#34D399", "#C084FC", "#FBBF24", "#FB7185", "#2DD4BF"];
    const comms = state.offlineGraph.communities || [];
    const sel = state.selectedClusters;
    const isAllOn = sel === null;
    const isAllOff = sel !== null && sel.size === 0;

    const allBtn = h(
      "button",
      {
        cls: `tct-chip tct-chip-master${isAllOn ? " is-active" : isAllOff ? " is-blank-off" : ""}`,
        type: "button",
        title: isAllOn ? "All clusters visible — click to clear to a blank canvas" : "Click to restore all clusters on canvas",
      },
      isAllOff ? "All ○" : "All"
    );
    allBtn.addEventListener("click", () => {
      state.selectedClusters = isAllOn ? new Set() : null;
      state.clusterFilter = "";
      renderClusterPills();
      drawCanvas();
    });
    clusterPillsEl.appendChild(allBtn);

    const maxInline = 4;
    const visibleComms = state.clustersExpanded ? comms : comms.slice(0, maxInline);
    visibleComms.forEach((comm, idx) => {
      const cnt = (comm.memberSourceIds || comm.memberIds || []).length;
      const isOn = sel === null ? true : sel.has(comm.clusterId);
      const btn = h("button", {
        cls: `tct-chip${sel !== null && isOn ? " is-active" : !isOn ? " is-edge-off" : ""}`,
        type: "button",
        title: `Click to toggle cluster "${comm.label}" (${cnt} work${cnt === 1 ? "" : "s"})`,
      });
      appendDot(btn, palette[idx % palette.length]);
      const rawLbl = String(comm.label || comm.clusterId);
      const shortLbl = rawLbl.length > 20 ? `${rawLbl.slice(0, 19)}…` : rawLbl;
      btn.appendChild(document.createTextNode(`${shortLbl} (${cnt})`));
      btn.addEventListener("click", () => {
        if (state.selectedClusters === null) {
          state.selectedClusters = new Set([comm.clusterId]);
        } else {
          const next = new Set(state.selectedClusters);
          if (next.has(comm.clusterId)) next.delete(comm.clusterId);
          else next.add(comm.clusterId);
          state.selectedClusters = next.size >= comms.length ? null : next;
        }
        state.clusterFilter = state.selectedClusters && state.selectedClusters.size === 1 ? [...state.selectedClusters][0] : "";
        renderClusterPills();
        drawCanvas();
      });
      clusterPillsEl.appendChild(btn);
    });

    if (comms.length > maxInline) {
      const moreBtn = h(
        "button",
        { cls: "tct-chip tct-chip-more", type: "button" },
        state.clustersExpanded ? "▴ Less" : `+${comms.length - maxInline} more ▾`
      );
      moreBtn.addEventListener("click", () => {
        state.clustersExpanded = !state.clustersExpanded;
        renderClusterPills();
      });
      clusterPillsEl.appendChild(moreBtn);
    }
  }

  function renderEdgeTypePills() {
    if (!edgePillsEl || !state.offlineGraph) return;
    clearEl(edgePillsEl);
    const g = state.offlineGraph;
    const defs = [
      { key: "swanson", hex: "#FFD400", label: `Swanson (${(g.swansonBridges || []).length})` },
      { key: "manual", hex: "#F59E0B", label: `Manual (${(g.manualLinkEdges || []).length})` },
      { key: "gap", hex: "#E56EEE", label: `Gap→Finding (${(g.gapMatches || []).filter((x) => x.status !== "persistent-open-frontier").length})` },
      { key: "friction", hex: "#F19837", label: `Friction (${(g.frictionCandidates || []).length})` },
      { key: "drift", hex: "#2EA8E5", label: `Drift (${(g.chronologicalDrift?.eras || []).length} eras)` },
      { key: "mavericks", hex: "#A855F7", label: `Mavericks (${(g.mavericks || []).length})` },
    ];
    for (const d of defs) {
      const on = d.key === "drift" ? state.drawerMode === "drift" : Boolean(state.edgeFilters[d.key]);
      const btn = h("button", {
        cls: `tct-chip${on ? " is-active" : d.key === "drift" ? "" : " is-edge-off"}`,
        type: "button",
        title: d.key === "drift" ? "Toggle Chronological Paradigm Drift drawer" : `Toggle ${d.label} visibility on canvas`,
      });
      appendDot(btn, d.hex);
      btn.appendChild(document.createTextNode(d.label));
      btn.addEventListener("click", () => {
        if (d.key === "drift") {
          state.drawerMode = state.drawerMode === "drift" ? "overview" : "drift";
          renderEdgeTypePills();
          renderDrawer();
          return;
        }
        state.edgeFilters[d.key] = !state.edgeFilters[d.key];
        renderEdgeTypePills();
        drawCanvas();
      });
      edgePillsEl.appendChild(btn);
    }
  }

  function renderSlotPills() {
    if (!slotPillsEl || !state.corpus) return;
    clearEl(slotPillsEl);
    const slots = (state.corpus.taxonomy && state.corpus.taxonomy.slots) || Core.DEFAULT_SLOTS;
    const visibleSlots = slots.filter((sl) => {
      const cnt = (state.corpus.atoms || []).filter((a) => String(a.slotNum) === String(sl.num)).length;
      return cnt > 0 || sl.enabled !== false;
    });
    const sel = state.selectedSlots;
    const isAllOn = sel === null;
    const isAllOff = sel !== null && sel.size === 0;

    const allBtn = h(
      "button",
      {
        cls: `tct-chip tct-chip-master${isAllOn ? " is-active" : isAllOff ? " is-blank-off" : ""}`,
        type: "button",
        title: isAllOn ? "All color slots visible — click to clear to a blank canvas" : "Click to restore all color slots on canvas",
      },
      isAllOff ? "All ○" : "All"
    );
    allBtn.addEventListener("click", () => {
      state.selectedSlots = isAllOn ? new Set() : null;
      state.slotFilter = "";
      renderSlotPills();
      drawCanvas();
    });
    slotPillsEl.appendChild(allBtn);

    for (const sl of visibleSlots) {
      const numStr = String(sl.num);
      const cnt = (state.corpus.atoms || []).filter((a) => String(a.slotNum) === numStr).length;
      const isOn = sel === null ? true : sel.has(numStr);
      const btn = h("button", {
        cls: `tct-chip tct-slot-pill${sel !== null && isOn ? " is-active" : !isOn ? " is-edge-off" : ""}`,
        type: "button",
        title: `Slot ${sl.num} · ${sl.name}: ${sl.label || sl.name} (${cnt}) — Click to toggle`,
      });
      appendDot(btn, sl.hex);
      btn.appendChild(document.createTextNode(String(cnt)));
      btn.addEventListener("click", () => {
        if (state.selectedSlots === null) {
          state.selectedSlots = new Set([numStr]);
        } else {
          const next = new Set(state.selectedSlots);
          if (next.has(numStr)) next.delete(numStr);
          else next.add(numStr);
          state.selectedSlots = next.size >= visibleSlots.length ? null : next;
        }
        state.slotFilter = state.selectedSlots && state.selectedSlots.size === 1 ? [...state.selectedSlots][0] : "";
        renderSlotPills();
        drawCanvas();
      });
      slotPillsEl.appendChild(btn);
    }
  }

  function renderLegendBar() {
    if (!legendBarEl || !state.offlineGraph) return;
    clearEl(legendBarEl);
    const left = h("div", { cls: "tct-legend-items" });
    for (const [hex, lbl] of [
      ["#5FB236", "Converges"],
      ["#F19837", "Dialectical Friction"],
      ["#E56EEE", "Gap→Finding"],
      ["#FFD400", "Swanson A→B→C"],
      ["#A855F7", "Maverick Orbit"],
    ]) {
      const item = h("span", { cls: "tct-legend-item" });
      appendDot(item, hex);
      item.appendChild(document.createTextNode(lbl));
      left.appendChild(item);
    }
    legendBarEl.appendChild(left);
    legendBarEl.appendChild(
      h("span", {}, `${state.offlineGraph.communities.length} Clusters · Q=${state.offlineGraph.modularity} · 100% Offline Discovery · Hold Shift for UV`)
    );
  }

  // ── Canvas Pan/Zoom Rendering & Hit-Testing ────────────────────────────────

  function getVisibleEdges() {
    const g = state.offlineGraph;
    if (!g) return [];
    return (g.discoveryEdges || []).filter((e) => {
      if (state.mode !== "unified" && Array.isArray(e.tracks) && !e.tracks.includes(state.mode)) return false;
      if (e.kind === "swanson-abc" && !state.edgeFilters.swanson) return false;
      if (e.kind === "manual-link" && !state.edgeFilters.manual) return false;
      if ((e.kind === "gap-resolved" || e.kind === "gap-partial") && !state.edgeFilters.gap) return false;
      if ((e.kind === "contradicts" || e.kind === "friction") && !state.edgeFilters.friction) return false;
      if (state.stanceFilter && state.stanceFilter !== "all" && typeof Core.classifyEdgeStance === "function") {
        const st = Core.classifyEdgeStance(e);
        if (st && st.stance !== state.stanceFilter) return false;
      }
      return true;
    });
  }

  function getCanvasMetrics() {
    const rect = canvasEl?.getBoundingClientRect ? canvasEl.getBoundingClientRect() : { width: 960, height: 600 };
    const cssW = Math.max(320, Math.round(rect.width || 960));
    const cssH = Math.max(240, Math.round(rect.height || 600));
    const layout = state.layout || { width: 960, height: 600, nodes: [], clusters: [] };
    const fitScale = Math.min(cssW / layout.width, cssH / layout.height) * 0.94;
    const scale = fitScale * state.zoom;
    const offX = cssW / 2 - (layout.width / 2) * scale + state.panX;
    const offY = cssH / 2 - (layout.height / 2) * scale + state.panY;
    return { cssW, cssH, scale, offX, offY };
  }

  function worldToScreen(wx, wy, m) {
    return [wx * m.scale + m.offX, wy * m.scale + m.offY];
  }

  function screenToWorld(sx, sy, m) {
    return [(sx - m.offX) / m.scale, (sy - m.offY) / m.scale];
  }

  function sourceMatchesFilter(s) {
    if (!s) return false;
    if (state.yearMax != null && s.year != null && s.year > state.yearMax) return false;
    if (state.selectedClusters !== null) {
      if (state.selectedClusters.size === 0) return false;
      const cid = state.offlineGraph?.nodeToCluster?.[s.sourceId];
      if (!state.selectedClusters.has(cid)) return false;
    } else if (state.clusterFilter && state.offlineGraph?.nodeToCluster?.[s.sourceId] !== state.clusterFilter) {
      return false;
    }
    if (state.selectedSlots !== null) {
      if (state.selectedSlots.size === 0) return false;
      const hasAny = [...state.selectedSlots].some((sn) => ((s.slotCounts && s.slotCounts[sn]) || 0) > 0);
      if (!hasAny) return false;
    } else if (state.slotFilter && !((s.slotCounts && s.slotCounts[state.slotFilter]) > 0)) {
      return false;
    }
    if (state.searchQuery) {
      const q = state.searchQuery;
      const hay = `${s.displayAuthorYear} ${s.title} ${s.citekey || ""}`.toLowerCase();
      if (!hay.includes(q)) {
        const hasAtomHit = (state.corpus?.atoms || []).some(
          (a) => a.sourceId === s.sourceId && String(a.verbatimQuote || "").toLowerCase().includes(q)
        );
        if (!hasAtomHit) return false;
      }
    }
    return true;
  }

  let drawRafId = 0;
  function scheduleDrawCanvas() {
    if (drawRafId) return;
    const raf = typeof requestAnimationFrame === "function" ? requestAnimationFrame : (fn) => setTimeout(fn, 16);
    drawRafId = raf(() => {
      drawRafId = 0;
      drawCanvas();
    });
  }

  function drawCanvas() {
    if (!canvasEl || typeof canvasEl.getContext !== "function" || !state.corpus || !state.layout) return;
    const ctx = canvasEl.getContext("2d");
    if (!ctx) return;

    const m = getCanvasMetrics();
    const dpr = window.devicePixelRatio || 1;
    const targetW = Math.round(m.cssW * dpr);
    const targetH = Math.round(m.cssH * dpr);
    if (canvasEl.width !== targetW || canvasEl.height !== targetH) {
      canvasEl.width = targetW;
      canvasEl.height = targetH;
    } else if (typeof ctx.clearRect === "function") {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, targetW, targetH);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = state.theme === "dark";
    const bg = isDark ? "#05070a" : "#f7f6f1";
    const cardFill = isDark ? "#111724" : "#ffffff";
    const fgText = isDark ? "#e2e8f0" : "#0f172a";
    const mutedText = isDark ? "#8c98ad" : "#475569";
    const uv = isUvActive();

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, m.cssW, m.cssH);

    if (uv) {
      const grad = ctx.createRadialGradient(m.cssW / 2, m.cssH / 2, 30, m.cssW / 2, m.cssH / 2, Math.max(m.cssW, m.cssH) * 0.72);
      grad.addColorStop(0, isDark ? "rgba(124, 58, 237, 0.20)" : "rgba(124, 58, 237, 0.10)");
      grad.addColorStop(1, "rgba(124, 58, 237, 0.01)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, m.cssW, m.cssH);
    }

    const { corpus, layout } = state;
    const slots = (corpus.taxonomy && corpus.taxonomy.slots) || Core.DEFAULT_SLOTS;
    const srcById = new Map((corpus.sources || []).map((s) => [s.sourceId, s]));
    const nodeById = new Map((layout.nodes || []).map((n) => [n.sourceId, n]));
    const clusterColors = ["#38BDF8", "#34D399", "#C084FC", "#FBBF24", "#FB7185", "#2DD4BF"];

    if (!layout.nodes.length) {
      ctx.fillStyle = mutedText;
      ctx.font = "600 14px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("No coded passages harvested in this scope yet. Try the 60-Second Demo Corpus or select papers with PDF highlights.", m.cssW / 2, m.cssH / 2);
      return;
    }

    const objHitSet = new Set();
    if (state.mode !== "epoche") {
      for (const a of corpus.atoms || []) {
        if (a.objectiveLinks && a.objectiveLinks.length) objHitSet.add(a.sourceId);
      }
      for (const cell of state.trackA?.evidenceMatrix || []) objHitSet.add(cell.sourceId);
    }

    // 1. Cluster Aura Hulls
    for (const c of layout.clusters || []) {
      const [sx, sy] = worldToScreen(c.x, c.y, m);
      const col = clusterColors[c.index % clusterColors.length];
      const dimmed =
        state.selectedClusters !== null
          ? !state.selectedClusters.has(c.clusterId)
          : Boolean(state.clusterFilter && state.clusterFilter !== c.clusterId);
      ctx.save();
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(38, c.radius * m.scale), 0, Math.PI * 2);
      ctx.fillStyle = isDark ? "rgba(46, 168, 229, 0.04)" : "rgba(37, 99, 235, 0.04)";
      ctx.fill();
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = col;
      ctx.globalAlpha = dimmed ? 0.08 : uv ? 0.12 : 0.28;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.globalAlpha = dimmed ? 0.18 : uv ? 0.34 : 0.78;
      ctx.fillStyle = mutedText;
      ctx.font = "600 11px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(truncateClusterLabelWords(c.label, 34), sx, sy - Math.max(38, c.radius * m.scale) - 6);
      ctx.restore();
    }

    // 2. Curved Discovery Edges (stroke arcs first, then collision-guarded midpoint pills)
    const edges = getVisibleEdges();
    const pendingPills = [];
    for (const e of edges) {
      const nA = nodeById.get(e.sourceA);
      const nB = nodeById.get(e.sourceB);
      if (!nA || !nB) continue;
      const visA = sourceMatchesFilter(srcById.get(e.sourceA));
      const visB = sourceMatchesFilter(srcById.get(e.sourceB));
      const gram = Core.EDGE_VISUAL_GRAMMAR[e.kind] || Core.EDGE_VISUAL_GRAMMAR.converges;
      const selected = state.selectedEdgeId === e.edgeId;

      const [x1, y1] = worldToScreen(nA.x, nA.y, m);
      const [x2, y2] = worldToScreen(nB.x, nB.y, m);
      const lift = e.kind === "manual-link" ? -42 : e.kind === "swanson-abc" ? -36 : e.kind === "gap-resolved" || e.kind === "gap-partial" ? 28 : e.kind === "contradicts" || e.kind === "friction" ? -22 : 8;
      const cx = (x1 + x2) / 2;
      const cy = (y1 + y2) / 2 + lift * m.scale;

      let alpha = gram.alpha;
      if (uv) alpha = e.isInvisible ? 1.0 : 0.05;
      if (!visA || !visB) alpha *= 0.18;
      if (selected) alpha = 1.0;

      ctx.save();
      ctx.globalAlpha = alpha;
      if (gram.colorTo) {
        const lg = ctx.createLinearGradient(x1, y1, x2, y2);
        lg.addColorStop(0, gram.color);
        lg.addColorStop(1, gram.colorTo);
        ctx.strokeStyle = lg;
      } else {
        ctx.strokeStyle = gram.color;
      }
      ctx.lineWidth = (selected ? gram.width + 1.8 : gram.width) * Math.max(0.8, Math.min(1.4, m.scale));
      ctx.setLineDash(gram.dash || []);
      if ((uv && e.isInvisible) || e.kind === "swanson-abc" || e.kind === "manual-link" || selected) {
        ctx.shadowColor = gram.color;
        ctx.shadowBlur = uv ? 14 : 7;
      }
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.stroke();
      ctx.restore();

      if ((uv && e.isInvisible) || selected || e.kind === "swanson-abc" || e.kind === "manual-link") {
        const mx = 0.25 * x1 + 0.5 * cx + 0.25 * x2;
        const my = 0.25 * y1 + 0.5 * cy + 0.25 * y2;
        const pillLabel = e.pivotB ? String(e.pivotB).slice(0, 22) : gram.badge;
        if (pillLabel) {
          pendingPills.push({
            mx,
            my,
            pillLabel,
            color: gram.color,
            alpha,
            selected,
            score: Number(e.score) || 0,
          });
        }
      }
    }

    // 2a. Draw collision-guarded midpoint pills (selected edge always wins)
    const placedPillBoxes = [];
    if (pendingPills.length) {
      pendingPills.sort((a, b) => (b.selected ? 1 : 0) - (a.selected ? 1 : 0) || b.score - a.score);
      ctx.save();
      ctx.font = "700 10.5px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const p of pendingPills) {
        const tw = ctx.measureText(p.pillLabel).width + 12;
        const th = 18;
        const bx = p.mx - tw / 2;
        const by = p.my - th / 2;
        const padX = 5;
        const padY = 4;
        const collides =
          !p.selected &&
          placedPillBoxes.some(
            (b) =>
              bx - padX < b.x + b.w &&
              bx + tw + padX > b.x &&
              by - padY < b.y + b.h &&
              by + th + padY > b.y
          );
        if (collides) continue;
        placedPillBoxes.push({ x: bx, y: by, w: tw, h: th });
        ctx.globalAlpha = p.alpha;
        ctx.shadowBlur = 0;
        ctx.setLineDash([]);
        ctx.fillStyle = isDark ? "#0c1018" : "#ffffff";
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.selected ? 1.8 : 1.2;
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") ctx.roundRect(bx, by, tw, th, 9);
        else ctx.rect(bx, by, tw, th);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isDark ? "#f8fafc" : "#0f172a";
        ctx.fillText(p.pillLabel, p.mx, p.my);
      }
      ctx.restore();
    }

    // 2b. Serendipity Forced Collision Arc
    if (state.serendipityRoll) {
      const nA = nodeById.get(state.serendipityRoll.sourceA);
      const nB = nodeById.get(state.serendipityRoll.sourceB);
      if (nA && nB) {
        const [x1, y1] = worldToScreen(nA.x, nA.y, m);
        const [x2, y2] = worldToScreen(nB.x, nB.y, m);
        ctx.save();
        ctx.strokeStyle = "#C084FC";
        ctx.lineWidth = 3.2;
        ctx.setLineDash([8, 5]);
        ctx.shadowColor = "#A855F7";
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 - 44, x2, y2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 3. Multi-Ring Paper Nodes (with screen-space label collision separation)
    const placedLabels = [];
    for (const c of layout.clusters || []) {
      const [csx, csy] = worldToScreen(c.x, c.y, m);
      if (!Number.isFinite(csx) || !Number.isFinite(csy)) continue;
      const clusterHeading = truncateClusterLabelWords(c.label, 34);
      const hw = (ctx.measureText(clusterHeading).width || 80) / 2;
      const hy = csy - Math.max(38, c.radius * m.scale) - 6;
      placedLabels.push([csx - hw - 4, hy - 12, csx + hw + 4, hy + 4]);
    }
    for (const pb of placedPillBoxes) {
      placedLabels.push([pb.x - 2, pb.y - 2, pb.x + pb.w + 2, pb.y + pb.h + 2]);
    }
    const nodeCircleBoxes = layout.nodes.map((nd) => {
      const [nx, ny] = worldToScreen(nd.x, nd.y, m);
      const nr = (nd.rIn * Math.max(0.75, Math.min(1.35, m.scale))) + 8;
      return { id: nd.sourceId, box: [nx - nr, ny - nr, nx + nr, ny + nr] };
    });
    const labelPlacementById = new Map();
    const forceShowAll = layout.nodes.length <= 28;
    const sortedForLabels = layout.nodes.slice().sort((a, b) => {
      const pA = (state.selectedSourceId === a.sourceId ? 10000 : 0) + (a.isMaverick ? 2000 : 0) + (a.isBroker ? 1000 : 0) + ((srcById.get(a.sourceId)?.totalAtoms) || 0);
      const pB = (state.selectedSourceId === b.sourceId ? 10000 : 0) + (b.isMaverick ? 2000 : 0) + (b.isBroker ? 1000 : 0) + ((srcById.get(b.sourceId)?.totalAtoms) || 0);
      return pB - pA;
    });
    ctx.save();
    ctx.font = "600 11.5px Inter, sans-serif";
    const overlapArea = (a, b) => {
      const ox = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]));
      const oy = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
      return ox * oy;
    };
    for (const ln of sortedForLabels) {
      const ls = srcById.get(ln.sourceId);
      if (!ls) continue;
      const [lx, ly] = worldToScreen(ln.x, ln.y, m);
      const lrIn = ln.rIn * Math.max(0.75, Math.min(1.35, m.scale));
      const tw = ctx.measureText(String(ln.label || "")).width;
      const alwaysShow = forceShowAll || state.selectedSourceId === ln.sourceId || state.hoveredSourceId === ln.sourceId;
      const sideX = lrIn + tw / 2 + 12;
      const diagX = Math.round(tw * 0.42 + lrIn * 0.7);
      const candidates = [
        { dx: 0, dy: lrIn + 12, leader: false },
        { dx: 0, dy: -(lrIn + 24), leader: false },
        { dx: -diagX, dy: lrIn + 14, leader: false },
        { dx: diagX, dy: lrIn + 14, leader: false },
        { dx: -diagX, dy: -(lrIn + 24), leader: false },
        { dx: diagX, dy: -(lrIn + 24), leader: false },
        { dx: -sideX, dy: -7, leader: true },
        { dx: sideX, dy: -7, leader: true },
        { dx: 0, dy: lrIn + 30, leader: true },
        { dx: 0, dy: -(lrIn + 40), leader: true },
        { dx: -diagX, dy: lrIn + 32, leader: true },
        { dx: diagX, dy: lrIn + 32, leader: true },
        { dx: 0, dy: lrIn + 48, leader: true },
        { dx: 0, dy: -(lrIn + 56), leader: true },
      ];
      let chosen = null;
      let bestFallback = null;
      let bestPenalty = Infinity;
      for (let ci = 0; ci < candidates.length; ci++) {
        const cand = candidates[ci];
        const cxLbl = Math.max(tw / 2 + 6, Math.min(m.cssW - tw / 2 - 6, lx + cand.dx));
        const cyLbl = Math.max(6, Math.min(m.cssH - 18, ly + cand.dy));
        const rect = [cxLbl - tw / 2 - 4, cyLbl - 2, cxLbl + tw / 2 + 4, cyLbl + 15];
        let lblOverlap = 0;
        for (const r of placedLabels) lblOverlap += overlapArea(rect, r);
        let nodeOverlap = 0;
        for (const nb of nodeCircleBoxes) {
          if (nb.id !== ln.sourceId) nodeOverlap += overlapArea(rect, nb.box);
        }
        if (lblOverlap === 0 && nodeOverlap === 0) {
          chosen = { x: cxLbl, y: cyLbl, tw, rect, leader: cand.leader };
          break;
        }
        const penalty = lblOverlap * 4 + nodeOverlap * 6 + ci * 12;
        if (penalty < bestPenalty) {
          bestPenalty = penalty;
          bestFallback = { x: cxLbl, y: cyLbl, tw, rect, leader: cand.leader };
        }
      }
      if (!chosen && alwaysShow && bestFallback) {
        chosen = bestFallback;
      }
      if (chosen) {
        labelPlacementById.set(ln.sourceId, chosen);
        placedLabels.push(chosen.rect);
      }
    }
    ctx.restore();

    for (const n of layout.nodes) {
      const s = srcById.get(n.sourceId);
      if (!s) continue;
      const [sx, sy] = worldToScreen(n.x, n.y, m);
      const rIn = n.rIn * Math.max(0.75, Math.min(1.35, m.scale));
      const passes = sourceMatchesFilter(s);
      const objMatched = state.mode !== "objective" || objHitSet.size === 0 || objHitSet.has(s.sourceId);
      const isSelected = state.selectedSourceId === s.sourceId;

      ctx.save();
      ctx.globalAlpha = !passes ? 0.14 : !objMatched ? 0.45 : 1.0;

      if (state.mode !== "epoche" && objHitSet.has(s.sourceId)) {
        const profCol = (state.activeProfiles[0] && state.activeProfiles[0].color) || "#FFD400";
        ctx.beginPath();
        ctx.arc(sx, sy, rIn + 10.5, 0, Math.PI * 2);
        ctx.strokeStyle = profCol;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      if (n.isMaverick && state.edgeFilters.mavericks) {
        ctx.beginPath();
        ctx.setLineDash([3, 3]);
        ctx.arc(sx, sy, rIn + 12.5, 0, Math.PI * 2);
        ctx.strokeStyle = "#A855F7";
        ctx.lineWidth = 1.9;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      const tot = Math.max(1, s.totalAtoms || 0);
      const nonZeroSlots = slots.filter((sl) => (s.slotCounts && s.slotCounts[sl.num]) > 0);
      const gapRad = nonZeroSlots.length >= 2 ? 0.035 : 0;
      let startAng = -Math.PI / 2;
      const rRing = rIn + 5;
      for (const sl of nonZeroSlots) {
        const share = (s.slotCounts[sl.num] || 0) / tot;
        const sweep = Math.max(0.06, share * Math.PI * 2 - gapRad);
        ctx.beginPath();
        ctx.arc(sx, sy, rRing, startAng, startAng + sweep);
        ctx.strokeStyle = sl.hex;
        ctx.lineWidth = 5;
        ctx.stroke();
        if (!isDark && sl.hex === "#FFFFFF") {
          ctx.beginPath();
          ctx.arc(sx, sy, rRing + 2.5, startAng, startAng + sweep);
          ctx.strokeStyle = "#64748B";
          ctx.lineWidth = 0.75;
          ctx.stroke();
        }
        startAng += share * Math.PI * 2;
      }

      ctx.beginPath();
      ctx.arc(sx, sy, rIn, 0, Math.PI * 2);
      ctx.fillStyle = cardFill;
      ctx.fill();
      ctx.strokeStyle = isSelected ? "#38BDF8" : isDark ? "#334155" : "#94A3B8";
      ctx.lineWidth = isSelected ? 2.6 : 1.3;
      ctx.stroke();

      ctx.fillStyle = fgText;
      ctx.font = "700 11px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const glyph = n.isBroker ? "★" : s.methodProfile?.isMetaOrReview ? "⚖" : String(s.totalAtoms || 0);
      ctx.fillText(glyph, sx, sy);

      const placedLbl = labelPlacementById.get(n.sourceId);
      if (placedLbl) {
        if (placedLbl.leader && typeof ctx.lineTo === "function") {
          ctx.save();
          ctx.strokeStyle = mutedText;
          ctx.globalAlpha = 0.48;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(sx, placedLbl.y < sy ? sy - rIn - 6 : sy + rIn + 6);
          ctx.lineTo(placedLbl.x, placedLbl.y < sy ? placedLbl.y + 13 : placedLbl.y - 1);
          ctx.stroke();
          ctx.restore();
        }
        const bw = (placedLbl.tw || ctx.measureText(n.label).width) + 8;
        ctx.save();
        ctx.fillStyle = isDark ? "rgba(7, 10, 19, 0.82)" : "rgba(248, 250, 252, 0.88)";
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") ctx.roundRect(placedLbl.x - bw / 2, placedLbl.y - 1.5, bw, 15, 4);
        else ctx.rect(placedLbl.x - bw / 2, placedLbl.y - 1.5, bw, 15);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = fgText;
        ctx.font = "600 11.5px Inter, sans-serif";
        ctx.textBaseline = "top";
        ctx.fillText(n.label, placedLbl.x, placedLbl.y);
      }
      ctx.restore();
    }

    // 4. Wave 9 Dashed Cyan Ghost Nodes (Missing Pillar Candidates from Snowballing)
    const ghosts = Array.isArray(state.ghostNodes) ? state.ghostNodes : [];
    for (let gi = 0; gi < ghosts.length; gi++) {
      const gn = ghosts[gi];
      const [gx, gy] = worldToScreen(gn.x, gn.y, m);
      const gr = Math.max(14, 18 * Math.max(0.8, m.scale));
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? "rgba(34, 211, 238, 0.12)" : "rgba(8, 145, 178, 0.1)";
      ctx.fill();
      ctx.strokeStyle = state.selectedGhostId === gn.id ? "#ffffff" : "#22d3ee";
      ctx.lineWidth = state.selectedGhostId === gn.id ? 2.4 : 1.6;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#22d3ee";
      ctx.font = "700 10px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("?", gx, gy);
      ctx.font = "600 10.5px Inter, sans-serif";
      ctx.textBaseline = "top";
      ctx.fillStyle = isDark ? "#a5f3fc" : "#0e7490";
      ctx.fillText(String(gn.label || gn.title || "Ghost").slice(0, 26), gx, gy + gr + 4);
      ctx.restore();
    }
  }

  function hitTestCanvas(clientX, clientY) {
    if (!canvasEl || !state.layout) return null;
    const rect = canvasEl.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const m = getCanvasMetrics();

    const ghosts = Array.isArray(state.ghostNodes) ? state.ghostNodes : [];
    for (let gi = ghosts.length - 1; gi >= 0; gi--) {
      const gn = ghosts[gi];
      const [gx, gy] = worldToScreen(gn.x, gn.y, m);
      if (Math.hypot(sx - gx, sy - gy) <= 22 * Math.max(0.8, m.scale)) {
        return { kind: "ghost", ghost: gn };
      }
    }

    for (let i = state.layout.nodes.length - 1; i >= 0; i--) {
      const n = state.layout.nodes[i];
      const [nx, ny] = worldToScreen(n.x, n.y, m);
      if (Math.hypot(sx - nx, sy - ny) <= n.outerR * Math.max(0.8, m.scale) + 5) {
        return { kind: "node", node: n };
      }
    }

    const nodeById = new Map(state.layout.nodes.map((n) => [n.sourceId, n]));
    const edges = getVisibleEdges();
    let bestEdge = null;
    let bestDist = 11;
    for (const e of edges) {
      if (isUvActive() && !e.isInvisible) continue;
      const nA = nodeById.get(e.sourceA);
      const nB = nodeById.get(e.sourceB);
      if (!nA || !nB) continue;
      const [x1, y1] = worldToScreen(nA.x, nA.y, m);
      const [x2, y2] = worldToScreen(nB.x, nB.y, m);
      const lift = e.kind === "manual-link" ? -42 : e.kind === "swanson-abc" ? -36 : e.kind === "gap-resolved" || e.kind === "gap-partial" ? 28 : e.kind === "contradicts" || e.kind === "friction" ? -22 : 8;
      const cx = (x1 + x2) / 2;
      const cy = (y1 + y2) / 2 + lift * m.scale;

      for (let step = 1; step <= 16; step++) {
        const t = step / 17;
        const bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * cx + t * t * x2;
        const by = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * cy + t * t * y2;
        const d = Math.hypot(sx - bx, sy - by);
        if (d < bestDist) {
          bestDist = d;
          bestEdge = e;
        }
      }
    }
    if (bestEdge) return { kind: "edge", edge: bestEdge };
    return null;
  }

  function bindCanvasEvents() {
    if (!canvasEl) return;
    let moved = false;

    canvasEl.addEventListener("mousedown", (ev) => {
      moved = false;
      const hit = hitTestCanvas(ev.clientX, ev.clientY);
      state.dragStart = { x: ev.clientX, y: ev.clientY, panX: state.panX, panY: state.panY };
      if (hit && hit.kind === "node") {
        state.dragNodeId = hit.node.sourceId;
      } else {
        state.isPanning = true;
      }
      canvasEl.classList.add("is-dragging");
    });

    canvasEl.addEventListener("mousemove", (ev) => {
      if (state.dragNodeId && state.layout) {
        const m = getCanvasMetrics();
        const rect = canvasEl.getBoundingClientRect();
        const [wx, wy] = screenToWorld(ev.clientX - rect.left, ev.clientY - rect.top, m);
        const node = state.layout.nodes.find((n) => n.sourceId === state.dragNodeId);
        if (node) {
          node.x = wx;
          node.y = wy;
          moved = true;
          drawCanvas();
        }
      } else if (state.isPanning && state.dragStart) {
        const dx = ev.clientX - state.dragStart.x;
        const dy = ev.clientY - state.dragStart.y;
        if (Math.hypot(dx, dy) > 3) moved = true;
        state.panX = state.dragStart.panX + dx;
        state.panY = state.dragStart.panY + dy;
        scheduleDrawCanvas();
      } else {
        const hit = hitTestCanvas(ev.clientX, ev.clientY);
        if (canvasStatusEl) {
          const nextStatus = hit
            ? hit.kind === "node"
              ? `Work: ${hit.node.label} (click to inspect coded passages & open PDF)`
              : hit.kind === "ghost"
              ? `Citation Snowball Candidate: ${hit.ghost.title || hit.ghost.label || "Discovered paper"} (click to inspect)`
              : `Discovery Arc: ${hit.edge?.title || "Discovery Edge"} (click for Dual-Quote Provenance)`
            : "Click any glowing arc or paper ring · Hold Shift for UV Blacklight";
          if (canvasStatusEl.textContent !== nextStatus) canvasStatusEl.textContent = nextStatus;
        }
      }
    });

    const endDrag = (ev) => {
      canvasEl.classList.remove("is-dragging");
      const wasMoved = moved;
      state.dragNodeId = null;
      state.isPanning = false;
      state.dragStart = null;
      if (!wasMoved && ev && ev.type === "mouseup") {
        const hit = hitTestCanvas(ev.clientX, ev.clientY);
        if (hit && hit.kind === "ghost") {
          state.selectedGhostId = hit.ghost.id;
          state.selectedSourceId = null;
          state.selectedEdgeId = null;
          state.drawerMode = "ghost";
        } else if (hit && hit.kind === "node") {
          state.selectedGhostId = null;
          state.selectedSourceId = hit.node.sourceId;
          state.selectedEdgeId = null;
          state.drawerMode = "node";
        } else if (hit && hit.kind === "edge") {
          state.selectedEdgeId = hit.edge.edgeId;
          state.selectedSourceId = null;
          state.drawerMode = "edge";
        } else {
          state.selectedEdgeId = null;
          state.selectedSourceId = null;
          state.drawerMode = "overview";
        }
        drawCanvas();
        renderDrawer();
      }
    };

    canvasEl.addEventListener("mouseup", endDrag);
    canvasEl.addEventListener("mouseleave", endDrag);
    canvasEl.addEventListener("wheel", (ev) => {
      ev.preventDefault();
      const factor = ev.deltaY < 0 ? 1.12 : 0.89;
      state.zoom = Math.max(0.35, Math.min(3.5, state.zoom * factor));
      drawCanvas();
    }, { passive: false });
  }

  // ── Dual-Quote Provenance Drawer ───────────────────────────────────────────

  function formatCleanZoteroMethodAndPageMeta(mp, rawPageLabel) {
    const parts = [];
    if (mp && typeof mp === "object") {
      const dm = Core.formatStudyDesignMeta ? Core.formatStudyDesignMeta(mp.designClass) : null;
      const cleanDesign = dm && !dm.isEmpty
        ? dm.label
        : (mp.designClass && !/^(?:unknown|unclassified|unspecified|none|null)$/i.test(String(mp.designClass).trim())
            ? String(mp.designClass).trim()
            : "");
      if (cleanDesign) {
        parts.push(`${cleanDesign}${mp.sampleN ? ` (N=${mp.sampleN})` : ""}`);
      } else if (mp.sampleN) {
        parts.push(`N=${mp.sampleN}`);
      }
    }
    const cleanPg = Core.normalizeExtractedPageLabel
      ? Core.normalizeExtractedPageLabel(rawPageLabel)
      : String(rawPageLabel || "").trim();
    if (cleanPg) {
      parts.push(`p. ${cleanPg}`);
    }
    return parts.join(" · ");
  }

  function formatCleanZoteroPaperHeaderMeta(mp, sm) {
    const parts = [];
    if (mp && typeof mp === "object") {
      const rawPar = String(mp.paradigm || "").trim();
      const dm = Core.formatStudyDesignMeta ? Core.formatStudyDesignMeta(mp.designClass) : null;
      const cleanPar = rawPar && !/^(?:unknown|unclassified|unspecified|none|null)$/i.test(rawPar)
        ? rawPar
        : (dm && !dm.isEmpty && dm.paradigm ? dm.paradigm : "");
      const cleanDesign = dm && !dm.isEmpty
        ? dm.fullLabel || dm.label
        : (mp.designClass && !/^(?:unknown|unclassified|unspecified|none|null)$/i.test(String(mp.designClass).trim())
            ? String(mp.designClass).trim()
            : "");
      if (cleanPar && cleanDesign && cleanPar.toLowerCase() !== cleanDesign.toLowerCase()) {
        parts.push(cleanPar);
        parts.push(`${cleanDesign}${mp.sampleN ? ` (N=${mp.sampleN})` : ""}`);
      } else if (cleanDesign) {
        parts.push(`${cleanDesign}${mp.sampleN ? ` (N=${mp.sampleN})` : ""}`);
      } else if (cleanPar) {
        parts.push(`${cleanPar}${mp.sampleN ? ` (N=${mp.sampleN})` : ""}`);
      } else if (mp.sampleN) {
        parts.push(`N=${mp.sampleN}`);
      }
    }
    if (sm && typeof sm === "object") {
      parts.push(`Betweenness ${sm.betweenness || 0}`);
      parts.push(`Maverick ${sm.maverickScore || 0}`);
    }
    return parts.join(" · ");
  }

  function renderQuoteCard(parent, atom, source) {
    const card = h("div", { cls: "tct-card tct-quote-card" });
    card.style.setProperty("--tct-slot-border", atom.slotHex || "#2ea8e5");

    const meta = h("div", { cls: "tct-quote-meta" });
    const left = h("span", { cls: "tct-legend-item" });
    appendDot(left, atom.slotHex);
    left.appendChild(h("strong", {}, `${atom.slotName} · ${source ? source.displayAuthorYear : atom.citekey || "Source"}`));
    meta.appendChild(left);
    const mp = source && source.methodProfile;
    const cleanPg = Core.normalizeExtractedPageLabel
      ? Core.normalizeExtractedPageLabel(atom.pageLabel)
      : String(atom.pageLabel || "").trim();
    const rightMetaTxt = formatCleanZoteroMethodAndPageMeta(mp, cleanPg);
    if (rightMetaTxt) {
      meta.appendChild(h("span", {}, rightMetaTxt));
    }
    card.appendChild(meta);

    const qEl = h("div", { cls: "tct-quote-text" });
    const q = String(atom.verbatimQuote || "");
    const sub = String(atom.anchorSubphrase || "");
    const idx = sub ? q.indexOf(sub) : -1;
    if (idx >= 0) {
      qEl.appendChild(document.createTextNode(`"${q.slice(0, idx)}`));
      const hi = h("span", { cls: "tct-anchor-hl" }, sub);
      hi.style.setProperty("--tct-slot-border", atom.slotHex || "#ffd400");
      qEl.appendChild(hi);
      qEl.appendChild(document.createTextNode(`${q.slice(idx + sub.length)}"`));
    } else {
      qEl.textContent = `"${q}"`;
    }
    card.appendChild(qEl);

    if (atom.userComment || atom.aiRationale) {
      card.appendChild(
        h("div", { cls: "tct-muted" }, [atom.userComment ? `Note: ${atom.userComment}` : "", atom.aiRationale ? `[AI] ${atom.aiRationale}` : ""].filter(Boolean).join(" · "))
      );
    }

    if (atom.qualifyingAtomIds?.length && state.corpus) {
      const cavAtom = state.corpus.atoms.find((a) => a.atomId === atom.qualifyingAtomIds[0]);
      if (cavAtom) {
        const cav = h("div", { cls: "tct-caveat-box" });
        cav.appendChild(h("strong", {}, `⚠️ Author Caveat Attached (p. ${cavAtom.pageLabel || "?"}): `));
        cav.appendChild(document.createTextNode(`"${cavAtom.verbatimQuote}"`));
        card.appendChild(cav);
      }
    }

    const actions = h("div", { cls: "tct-card-actions" });
    const pgz = typeof AporiaPipelineGuideZotero !== "undefined" ? AporiaPipelineGuideZotero : null;
    if (atom.locator?.zoteroAttachmentKey || atom.backlinks?.zoteroPdfUri) {
      const openPdfBtn = h(
        "button",
        {
          cls: "tct-btn is-sm is-primary",
          type: "button",
          title: atom.backlinks?.zoteroPdfUri || "Open highlighted PDF page in Zotero Reader Tab",
        },
        `📄 Open PDF${cleanPg ? ` (p. ${cleanPg})` : ""}`
      );
      const triggerPdfOpen = async (inWin) => {
        const ok = await api.openAtomInZoteroReader(atom, source, { openInWindow: inWin });
        if (!ok && state.isDemo) {
          showToast("Demo passage — harvest your own Zotero collection to open real PDF pages!");
        }
      };
      openPdfBtn.addEventListener("click", () => void triggerPdfOpen(false));
      actions.appendChild(openPdfBtn);
      if (pgz && typeof pgz.pairZoteroButtonWithPopout === "function") {
        pgz.pairZoteroButtonWithPopout(document, openPdfBtn, {
          winTip: `Open PDF${cleanPg ? ` (p. ${cleanPg})` : ""} in a standalone Zotero Reader window`,
          onNewWindowOpen: () => void triggerPdfOpen(true),
        });
      }
    }
    if (!state.isDemo && api && typeof api.hasSourceNoteInZotero === "function" && api.hasSourceNoteInZotero(source, atom)) {
      const openNoteBtn = h(
        "button",
        { cls: "tct-btn is-sm", type: "button", title: "Open Zotero Child Note in main pane" },
        "📝 Open Note"
      );
      openNoteBtn.addEventListener("click", () => void api.openSourceNoteInZotero(source, atom, { openInWindow: false }));
      actions.appendChild(openNoteBtn);
      if (pgz && typeof pgz.pairZoteroButtonWithPopout === "function") {
        pgz.pairZoteroButtonWithPopout(document, openNoteBtn, {
          winTip: "Open Zotero Note in a standalone Note Editor window",
          onNewWindowOpen: () => void api.openSourceNoteInZotero(source, atom, { openInWindow: true }),
        });
      }
    }
    if (source?.zotero?.parentKey) {
      const selBtn = h("button", { cls: "tct-btn is-sm", type: "button" }, "📚 Select Item");
      selBtn.addEventListener("click", () => api.selectSourceInZotero(source));
      actions.appendChild(selBtn);
    }
    if (actions.childNodes.length) card.appendChild(actions);

    parent.appendChild(card);
  }

  function isZoteroConstellationDeliverableStaged(deliverableId) {
    const pgz = typeof AporiaPipelineGuideZotero !== "undefined" ? AporiaPipelineGuideZotero : null;
    if (!deliverableId || !pgz || typeof pgz.getZoteroShareKitCartStore !== "function") return false;
    try {
      const z = (io && io.Zotero) || (window.opener && window.opener.Zotero) || null;
      const store = pgz.getZoteroShareKitCartStore(z || window);
      const items = (store && Array.isArray(store.items) && store.items) || [];
      return items.some((it) => it && it.id === deliverableId);
    } catch (_) {
      return false;
    }
  }

  function syncZoteroConstellationShareBtn(btn, deliverableId, unloadedTip) {
    if (!btn) return;
    const staged = isZoteroConstellationDeliverableStaged(deliverableId);
    btn.classList.add("aa-share-toggle-btn");
    btn.classList.toggle("is-loaded-toggle", staged);
    btn.setAttribute("aria-pressed", staged ? "true" : "false");
    btn.textContent = staged ? "✓ Share Kit" : "🎁 + Share Kit";
    btn.setAttribute(
      "title",
      staged
        ? "Loaded in Colleague Share Kit (🛒 Mode 1) — Click again to unload (Shift+Click to open drawer)"
        : `${unloadedTip} (Shift+Click to open drawer)`
    );
  }

  async function toggleZoteroConstellationMarkdown({ id, title, fileName, content, btn, openDrawer = false, unloadedTip = "" }) {
    const pgz = typeof AporiaPipelineGuideZotero !== "undefined" ? AporiaPipelineGuideZotero : null;
    if (!pgz || typeof pgz.stageZoteroShareKitAssets !== "function") {
      showToast("Share Kit Cart runtime unavailable.", 4000);
      return;
    }
    if (isZoteroConstellationDeliverableStaged(id)) {
      if (openDrawer && typeof pgz.openZoteroCaptureCartDrawer === "function") {
        pgz.openZoteroCaptureCartDrawer(document, { compartment: "share", stageId: "l3" });
        return;
      }
      if (typeof pgz.unstageZoteroShareKitAssets === "function") {
        pgz.unstageZoteroShareKitAssets(window, [id]);
      }
      syncZoteroConstellationShareBtn(btn, id, unloadedTip);
      showToast(`Unloaded ${fileName} from 🛒 Colleague Share Kit.`);
      return;
    }
    const z = (io && io.Zotero) || (window.opener && window.opener.Zotero) || null;
    const irb = typeof pgz.loadZoteroIrbShieldSync === "function" ? pgz.loadZoteroIrbShieldSync(z) : null;
    if (irb && irb.error) {
      showToast(`⛔ IRB Shield Fail-Closed Block: ${irb.error}`, 5000);
      return;
    }
    await pgz.stageZoteroShareKitAssets(
      window,
      [
        {
          id,
          title,
          fileName,
          ext: ".md",
          stageId: "l3",
          sourceLabel: "Taxonomy Constellation",
          content: String(content || ""),
          tags: ["#constellation-synthesis"],
        },
      ],
      { stageId: "l3", sourceLabel: "Taxonomy Constellation", openCartDrawer: Boolean(openDrawer), doc: document }
    );
    syncZoteroConstellationShareBtn(btn, id, unloadedTip);
    showToast(`🎁 Staged ${fileName} in 🛒 Colleague Share Kit!`);
  }

  function resolveZoteroActiveDetailTabMeta() {
    const pref = state.drawerMode;
    const order = [pref, state.lastDetailKind, "node", "edge", "serendipity", "ghost"];
    for (const kind of order) {
      if (kind === "edge" && state.selectedEdgeId) {
        return { id: "edge", label: "⚡ Arc", clear: () => { state.selectedEdgeId = null; if (state.lastDetailKind === "edge") state.lastDetailKind = null; } };
      }
      if (kind === "node" && state.selectedSourceId) {
        return { id: "node", label: "📄 Paper", clear: () => { state.selectedSourceId = null; if (state.lastDetailKind === "node") state.lastDetailKind = null; } };
      }
      if (kind === "serendipity" && state.serendipityRoll) {
        return { id: "serendipity", label: "🎲 Dice", clear: () => { state.serendipityRoll = null; if (state.lastDetailKind === "serendipity") state.lastDetailKind = null; } };
      }
      if (kind === "ghost" && state.selectedGhostId) {
        return { id: "ghost", label: "👻 Pillar", clear: () => { state.selectedGhostId = null; if (state.lastDetailKind === "ghost") state.lastDetailKind = null; } };
      }
    }
    return null;
  }

  function renderDrawerMasterTabs() {
    if (!drawerEl) return;
    const mode = state.drawerMode || "overview";
    if (mode === "edge" || mode === "node" || mode === "serendipity" || mode === "ghost") {
      state.lastDetailKind = mode;
    }
    const tabBar = h("div", { cls: "tct-drawer-tabs", role: "tablist" });
    const baseTabs = [
      { id: "overview", label: "⊞ Overview", tip: "Epistemic Readiness Annunciator, Toulmin Stance Map & Top Discovery Arcs" },
      { id: "reviewer2", label: "🦉 Reviewer #2", tip: "Deterministic 7-Metric Methodological Audit & Hostile Referee Defense" },
      { id: "drift", label: "⏳ Drift", tip: "Chronological Paradigm Drift across publication eras" },
    ];
    for (const tb of baseTabs) {
      const btn = h(
        "button",
        {
          type: "button",
          role: "tab",
          "aria-selected": mode === tb.id ? "true" : "false",
          cls: `tct-drawer-tab${mode === tb.id ? " is-active" : ""}`,
          title: tb.tip,
        },
        tb.label
      );
      btn.addEventListener("click", () => {
        state.drawerMode = tb.id;
        renderEdgeTypePills();
        renderDrawer();
      });
      tabBar.appendChild(btn);
    }
    const detailMeta = resolveZoteroActiveDetailTabMeta();
    if (detailMeta) {
      const isDetailActive = mode === detailMeta.id;
      const wrap = h("div", { cls: `tct-drawer-tab is-detail${isDetailActive ? " is-active" : ""}` });
      const lblBtn = h(
        "button",
        {
          type: "button",
          role: "tab",
          "aria-selected": isDetailActive ? "true" : "false",
          cls: "tct-drawer-tab-lbl-btn",
        },
        detailMeta.label
      );
      lblBtn.addEventListener("click", () => {
        state.drawerMode = detailMeta.id;
        state.lastDetailKind = detailMeta.id;
        renderEdgeTypePills();
        renderDrawer();
      });
      wrap.appendChild(lblBtn);
      const xBtn = h("button", { type: "button", cls: "tct-drawer-tab-x", title: "Close detail tab and return to Corpus Overview" }, "×");
      xBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        detailMeta.clear();
        if (state.drawerMode === detailMeta.id) {
          state.drawerMode = "overview";
        }
        renderEdgeTypePills();
        drawCanvas();
        renderDrawer();
      });
      wrap.appendChild(xBtn);
      tabBar.appendChild(wrap);
    }
    drawerEl.appendChild(tabBar);
  }

  function renderDrawer() {
    if (!drawerEl || !state.corpus || !state.offlineGraph) return;
    clearEl(drawerEl);
    renderDrawerMasterTabs();

    const { corpus, offlineGraph } = state;
    const srcById = new Map((corpus.sources || []).map((s) => [s.sourceId, s]));
    const atomById = new Map((corpus.atoms || []).map((a) => [a.atomId, a]));

    // MODE 0: WAVE 9 GHOST NODE INSPECTOR
    if (state.drawerMode === "ghost" && state.selectedGhostId) {
      const gn = (state.ghostNodes || []).find((x) => x.id === state.selectedGhostId);
      if (gn) {
        const head = h("div", { cls: "tct-drawer-head" });
        head.appendChild(h("h3", { cls: "tct-drawer-title" }, gn.title || "Missing Pillar Candidate"));
        head.appendChild(h("span", { cls: "tct-pill" }, "GHOST NODE"));
        drawerEl.appendChild(head);
        drawerEl.appendChild(h("div", { cls: "tct-muted" }, [gn.authors, gn.year, gn.citedByCount ? `${gn.citedByCount} cites` : ""].filter(Boolean).join(" · ")));
        if (gn.doi) {
          drawerEl.appendChild(h("div", { cls: "tct-muted" }, `DOI: ${gn.doi}`));
        }
        const acts = h("div", { cls: "tct-row" });
        if (gn.doi) {
          const cpBtn = h("button", { cls: "tct-btn is-sm", type: "button" }, "Copy DOI");
          cpBtn.addEventListener("click", () => {
            copyToClipboard(gn.doi);
            showToast(`Copied DOI: ${gn.doi}`);
          });
          acts.appendChild(cpBtn);
        }
        const backBtn = h("button", { cls: "tct-btn is-sm", type: "button" }, "← Overview");
        backBtn.addEventListener("click", () => {
          state.selectedGhostId = null;
          state.drawerMode = "overview";
          renderDrawer();
        });
        acts.appendChild(backBtn);
        drawerEl.appendChild(acts);
        return;
      }
    }

    // MODE 1: EDGE INSPECTOR
    if (state.drawerMode === "edge" && state.selectedEdgeId) {
      const edge = (offlineGraph.discoveryEdges || []).find((e) => e.edgeId === state.selectedEdgeId);
      if (edge) {
        const head = h("div", { cls: "tct-drawer-head" });
        head.appendChild(h("h3", { cls: "tct-drawer-title" }, edge.title));
        head.appendChild(h("span", { cls: "tct-pill" }, edge.isInvisible ? "INVISIBLE ARC" : "CITED"));
        if (typeof Core.classifyEdgeStance === "function") {
          const st = Core.classifyEdgeStance(edge);
          const sPill = h("span", { cls: "tct-pill" }, st.label);
          sPill.style.borderColor = st.color;
          head.appendChild(sPill);
        }
        drawerEl.appendChild(head);

        const chips = h("div", { cls: "tct-row" });
        if (edge.parity?.badge) chips.appendChild(h("span", { cls: "tct-pill is-warn" }, edge.parity.badge));
        if (edge.temporal?.badge) chips.appendChild(h("span", { cls: "tct-pill is-warn" }, edge.temporal.badge));
        if (edge.jingleWarning) chips.appendChild(h("span", { cls: "tct-pill is-warn" }, `⚠️ Polysemy Check ("${edge.pivotB}")`));
        if (chips.childNodes.length) drawerEl.appendChild(chips);

        const strip = h("div", { cls: "tct-contrast-strip" });
        strip.appendChild(h("strong", {}, "Why Flat Embeddings Miss This: "));
        strip.appendChild(
          document.createTextNode(
            edge.kind === "manual-link"
              ? `Human-curated cross-PDF annotation link (${edge.relation || "Related"}) verified across exact highlight anchors.`
              : edge.kind === "contradicts" || edge.kind === "friction"
              ? "Cosine similarity groups both papers under shared topic words without detecting opposite epistemic polarity or comparing Slot 6 Methods."
              : edge.kind === "swanson-abc"
              ? `Zero shared citations between clusters — offline Louvain + Swanson A→B→C uncovers shared pivot "${edge.pivotB}" bridging "${edge.constructA}" and "${edge.constructC}".`
              : edge.kind === "gap-resolved" || edge.kind === "gap-partial"
              ? "Pairs an earlier Slot 7 Knowledge Gap against a newer Slot 4 Empirical Finding while enforcing temporal DAG order."
              : edge.summary || ""
          )
        );
        drawerEl.appendChild(strip);

        const atomA = edge.atomIdA ? atomById.get(edge.atomIdA) : null;
        const atomB = edge.atomIdB ? atomById.get(edge.atomIdB) : null;
        const srcA = srcById.get(edge.sourceA);
        const srcB = srcById.get(edge.sourceB);
        if (atomA) renderQuoteCard(drawerEl, atomA, srcA);
        if (atomB) renderQuoteCard(drawerEl, atomB, srcB);

        if (srcA && srcB) {
          const det = h("details", { cls: "tct-card" });
          if (edge.kind === "contradicts" || edge.kind === "friction") det.open = true;
          const sum = h("summary", {});
          appendDot(sum, "#9956BE");
          sum.appendChild(document.createTextNode(" Slot 6 Methodological Parity Check"));
          det.appendChild(sum);
          det.appendChild(
            h("div", { cls: "tct-muted" }, `${srcA.displayAuthorYear}: ${formatCleanZoteroPaperHeaderMeta(srcA.methodProfile, null) || "Method profile unspecified"}`)
          );
          det.appendChild(
            h("div", { cls: "tct-muted" }, `${srcB.displayAuthorYear}: ${formatCleanZoteroPaperHeaderMeta(srcB.methodProfile, null) || "Method profile unspecified"}`)
          );
          drawerEl.appendChild(det);
        }

        const bar = h("div", { cls: "tct-card-actions" });
        const copyBtn = h("button", { cls: "tct-btn is-sm is-primary", type: "button" }, "📋 Copy Dual-Quote Pair");
        copyBtn.addEventListener("click", () => {
          copyToClipboard(Core.formatDialecticalPairCalloutMD(edge, corpus));
          showToast("Copied dual-quote APA dialectical pair to clipboard.");
        });
        bar.appendChild(copyBtn);

        const safeSlug = String(edge.edgeId || "pair").replace(/[^a-zA-Z0-9_-]+/g, "_");
        const pairId = `ext_constellation_pair_${safeSlug}`;
        const pairTip = "Stage Dual-Quote Dialectical Pair (.md) in Colleague Share Kit (🛒 Mode 1)";
        const sharePairBtn = h("button", { cls: "tct-btn is-sm tct-share-kit-btn aa-share-toggle-btn", type: "button" });
        syncZoteroConstellationShareBtn(sharePairBtn, pairId, pairTip);
        sharePairBtn.addEventListener("click", (ev) => {
          void toggleZoteroConstellationMarkdown({
            id: pairId,
            title: `Dialectical Pair — ${edge.title || safeSlug}`,
            fileName: `Dialectical_Pair_${safeSlug}.md`,
            content: Core.formatDialecticalPairCalloutMD(edge, corpus),
            btn: sharePairBtn,
            openDrawer: Boolean(ev && ev.shiftKey),
            unloadedTip: pairTip,
          });
        });
        bar.appendChild(sharePairBtn);

        if (srcA?.zotero?.parentKey && srcB?.zotero?.parentKey && !state.isDemo) {
          const relBtn = h("button", { cls: "tct-btn is-sm", type: "button" }, "🔗 Link Zotero dc:relation");
          relBtn.addEventListener("click", async () => {
            try {
              await api.linkZoteroDcRelation(srcA, srcB);
              showToast(`Linked ${srcA.displayAuthorYear} ↔ ${srcB.displayAuthorYear} in Zotero!`);
            } catch (e) {
              showToast(e.message || String(e));
            }
          });
          bar.appendChild(relBtn);
        }

        if (api.getObsidianVaultName && api.getObsidianVaultName()) {
          const obsA = h("button", { cls: "tct-btn is-sm", type: "button", title: `Open ${srcA.displayAuthorYear} in Obsidian` }, "🟣 Open A in Obsidian");
          obsA.addEventListener("click", () => {
            if (!api.openSourceInObsidian(srcA)) showToast("Could not launch Obsidian URI.");
          });
          bar.appendChild(obsA);
          const obsB = h("button", { cls: "tct-btn is-sm", type: "button", title: `Open ${srcB.displayAuthorYear} in Obsidian` }, "🟣 Open B in Obsidian");
          obsB.addEventListener("click", () => {
            if (!api.openSourceInObsidian(srcB)) showToast("Could not launch Obsidian URI.");
          });
          bar.appendChild(obsB);
        }

        drawerEl.appendChild(bar);
        return;
      }
    }

    // MODE 2: PAPER NODE INSPECTOR
    if (state.drawerMode === "node" && state.selectedSourceId) {
      const s = srcById.get(state.selectedSourceId);
      if (s) {
        const sm = offlineGraph.sourceMetrics?.[s.sourceId] || {};
        const head = h("div", { cls: "tct-drawer-head" });
        head.appendChild(h("h3", { cls: "tct-drawer-title" }, s.displayAuthorYear));
        if (sm.isMaverick) head.appendChild(h("span", { cls: "tct-pill is-warn" }, "★ MAVERICK"));
        else if (sm.isBroker) head.appendChild(h("span", { cls: "tct-pill is-good" }, "★ BROKER"));
        drawerEl.appendChild(head);

        const info = h("div", { cls: "tct-card" });
        info.appendChild(h("strong", {}, s.title));
        info.appendChild(
          h("div", { cls: "tct-muted" }, formatCleanZoteroPaperHeaderMeta(s.methodProfile, sm))
        );
        if (s.mergedVariantIds?.length) {
          info.appendChild(h("span", { cls: "tct-pill" }, `📄 +${s.mergedVariantIds.length} Preprint/Variant Merged`));
        }
        const myAtoms = (corpus.atoms || []).filter((a) => a.sourceId === s.sourceId);
        const acts = h("div", { cls: "tct-card-actions" });
        const pgz = typeof AporiaPipelineGuideZotero !== "undefined" ? AporiaPipelineGuideZotero : null;
        if (!state.isDemo && s.zotero?.parentKey) {
          const firstPdfAtom = myAtoms.find((a) => a && (a.locator?.zoteroAttachmentKey || a.backlinks?.zoteroPdfUri)) || { locator: {}, backlinks: {} };
          const hdrPdfBtn = h("button", { cls: "tct-btn is-sm is-primary", type: "button", title: "Open PDF in Zotero Reader Tab" }, "📄 Open PDF");
          hdrPdfBtn.addEventListener("click", () => void api.openAtomInZoteroReader(firstPdfAtom, s, { openInWindow: false }));
          acts.appendChild(hdrPdfBtn);
          if (pgz && typeof pgz.pairZoteroButtonWithPopout === "function") {
            pgz.pairZoteroButtonWithPopout(document, hdrPdfBtn, {
              winTip: "Open PDF in a standalone Zotero Reader window",
              onNewWindowOpen: () => void api.openAtomInZoteroReader(firstPdfAtom, s, { openInWindow: true }),
            });
          }
          if (api && typeof api.hasSourceNoteInZotero === "function" && api.hasSourceNoteInZotero(s, null)) {
            const hdrNoteBtn = h("button", { cls: "tct-btn is-sm", type: "button", title: "Open Zotero Note in main pane" }, "📝 Open Note");
            hdrNoteBtn.addEventListener("click", () => void api.openSourceNoteInZotero(s, null, { openInWindow: false }));
            acts.appendChild(hdrNoteBtn);
            if (pgz && typeof pgz.pairZoteroButtonWithPopout === "function") {
              pgz.pairZoteroButtonWithPopout(document, hdrNoteBtn, {
                winTip: "Open Zotero Note in a standalone Note Editor window",
                onNewWindowOpen: () => void api.openSourceNoteInZotero(s, null, { openInWindow: true }),
              });
            }
          }
          const selBtn = h("button", { cls: "tct-btn is-sm", type: "button" }, "📚 Select in Zotero");
          selBtn.addEventListener("click", () => api.selectSourceInZotero(s));
          acts.appendChild(selBtn);
        }
        if (api.getObsidianVaultName && api.getObsidianVaultName()) {
          const obsBtn = h("button", { cls: "tct-btn is-sm", type: "button", title: `Open ${s.displayAuthorYear} note in Obsidian` }, "🟣 Open in Obsidian");
          obsBtn.addEventListener("click", () => {
            if (!api.openSourceInObsidian(s)) showToast("Could not launch Obsidian URI.");
          });
          acts.appendChild(obsBtn);
        }
        info.appendChild(acts);
        drawerEl.appendChild(info);

        if (myAtoms.length) {
          drawerEl.appendChild(h("div", { cls: "tct-engraved-head" }, `CODED VERBATIM PASSAGES (${myAtoms.length})`));
        }
        for (const a of myAtoms) renderQuoteCard(drawerEl, a, s);
        return;
      }
    }

    // MODE 3: SERENDIPITY DICE
    if (state.drawerMode === "serendipity" && state.serendipityRoll) {
      const roll = state.serendipityRoll;
      const head = h("div", { cls: "tct-drawer-head" });
      head.appendChild(h("h3", { cls: "tct-drawer-title" }, `🎲 ${roll.promptTitle}`));
      head.appendChild(h("span", { cls: "tct-pill" }, roll.crossCluster ? "CROSS-CLUSTER" : "UNCITED PAIR"));
      drawerEl.appendChild(head);

      const box = h("div", { cls: "tct-contrast-strip" });
      box.appendChild(h("strong", {}, "Forced-Collision Prompt: "));
      box.appendChild(document.createTextNode(roll.provocation));
      drawerEl.appendChild(box);

      const atomA = atomById.get(roll.atomIdA);
      const atomB = atomById.get(roll.atomIdB);
      if (atomA) renderQuoteCard(drawerEl, atomA, srcById.get(roll.sourceA));
      if (atomB) renderQuoteCard(drawerEl, atomB, srcById.get(roll.sourceB));

      const acts = h("div", { cls: "tct-card-actions" });
      const logBtn = h("button", { id: "tct-log-hypothesis-btn", cls: "tct-btn is-sm is-primary", type: "button" }, "📝 Log Hypothesis Note to Zotero");
      logBtn.addEventListener("click", async () => {
        try {
          await api.saveSerendipityHypothesisAsZoteroNote(roll, corpus);
          showToast("Logged Serendipity Hypothesis Note to Zotero!");
        } catch (e) {
          showToast(`Failed to save note: ${e.message || e}`);
        }
      });
      acts.appendChild(logBtn);

      const rollBtn = h("button", { cls: "tct-btn is-sm", type: "button" }, "🎲 Roll Another Pair");
      rollBtn.addEventListener("click", triggerSerendipityDice);
      acts.appendChild(rollBtn);

      drawerEl.appendChild(acts);
      return;
    }

    // MODE 4: REVIEWER #2
    if (state.drawerMode === "reviewer2") {
      const rev2 = offlineGraph.reviewer2 || Core.runReviewer2DeterministicAudit(corpus, offlineGraph);
      const head = h("div", { cls: "tct-drawer-head" });
      head.appendChild(h("h3", { cls: "tct-drawer-title" }, "🦉 Reviewer #2 Methodological Audit"));
      head.appendChild(
        h("span", { cls: `tct-pill ${rev2.fatalCount ? "is-fatal" : rev2.vulnerableCount ? "is-warn" : "is-good"}` }, String(rev2.overallStatus || "healthy").toUpperCase())
      );
      drawerEl.appendChild(head);

      for (const m of rev2.metrics || []) {
        const card = h("div", { cls: "tct-card" });
        const row = h("div", { cls: "tct-quote-meta" });
        const hex = m.severity === "fatal" ? "#FF6666" : m.severity === "vulnerable" ? "#F19837" : "#5FB236";
        const left = h("span", { cls: "tct-legend-item" });
        appendDot(left, hex);
        left.appendChild(h("strong", {}, m.name));
        row.appendChild(left);
        row.appendChild(h("span", { cls: `tct-pill ${m.severity === "fatal" ? "is-fatal" : m.severity === "vulnerable" ? "is-warn" : "is-good"}` }, `${String(m.severity).toUpperCase()} · ${m.value}`));
        card.appendChild(row);
        card.appendChild(h("div", { cls: "tct-quote-text" }, m.commentary));
        drawerEl.appendChild(card);
      }

      const acts = h("div", { cls: "tct-card-actions" });
      const aiRefBtn = h("button", { cls: "tct-btn is-sm is-primary", type: "button" }, "🔥 Hostile Referee AI Q&A");
      aiRefBtn.addEventListener("click", openConfirmReviewer2AiModal);
      acts.appendChild(aiRefBtn);

      const safeScope = String(corpus.scopeLabel || "Corpus").replace(/[^a-zA-Z0-9_-]+/g, "_");
      const revId = `ext_constellation_rev2_${safeScope}`;
      const revTip = "Stage Synthesis & Reviewer #2 Audit (.md) in Colleague Share Kit (🛒 Mode 1)";
      const shareRefBtn = h("button", { cls: "tct-btn is-sm tct-share-kit-btn aa-share-toggle-btn", type: "button" });
      syncZoteroConstellationShareBtn(shareRefBtn, revId, revTip);
      shareRefBtn.addEventListener("click", (ev) => {
        void toggleZoteroConstellationMarkdown({
          id: revId,
          title: `Constellation & Reviewer #2 Audit (${corpus.scopeLabel || "Corpus"})`,
          fileName: `Constellation_Referee_Audit_${safeScope}.md`,
          content: Core.formatSynthesisReportMD(state),
          btn: shareRefBtn,
          openDrawer: Boolean(ev && ev.shiftKey),
          unloadedTip: revTip,
        });
      });
      acts.appendChild(shareRefBtn);

      const saveNoteBtn = h("button", { cls: "tct-btn is-sm", type: "button" }, "📝 Save Audit to Zotero Note");
      saveNoteBtn.addEventListener("click", async () => {
        await api.saveSynthesisReportAsZoteroNote(state);
        showToast("Saved Synthesis & Reviewer #2 Audit Note to Zotero!");
      });
      acts.appendChild(saveNoteBtn);

      drawerEl.appendChild(acts);

      if (state.reviewer2Ai?.questions?.length) {
        drawerEl.appendChild(h("div", { cls: "tct-engraved-head" }, `HOSTILE REFEREE VERDICT · ${state.reviewer2Ai.overallVerdict || "Rigorous Critique"}`));
        for (const q of state.reviewer2Ai.questions) {
          const qCard = h("div", { cls: "tct-card" });
          qCard.appendChild(h("strong", {}, q.question));
          qCard.appendChild(h("div", { cls: "tct-muted" }, `Fortification: ${q.fortificationAction || ""}`));
          drawerEl.appendChild(qCard);
        }
      }
      return;
    }

    // MODE 5: CHRONOLOGICAL DRIFT
    if (state.drawerMode === "drift") {
      const drift = offlineGraph.chronologicalDrift || { eras: [] };
      const head = h("div", { cls: "tct-drawer-head" });
      head.appendChild(h("h3", { cls: "tct-drawer-title" }, "⏳ Chronological Paradigm Drift"));
      head.appendChild(h("span", { cls: "tct-pill" }, `${(drift.eras || []).length} ERA${(drift.eras || []).length === 1 ? "" : "S"}`));
      drawerEl.appendChild(head);

      if (!(drift.eras || []).length) {
        const emptyDrift = h("div", { cls: "tct-card" });
        emptyDrift.appendChild(h("strong", {}, "No multi-era publication drift detected yet"));
        emptyDrift.appendChild(
          h(
            "div",
            { cls: "tct-muted" },
            "Chronological Paradigm Drift compares recurring concepts across distinct publication eras (requires coded works spanning multiple publication years with shared constructs). Click ⤢ on the year scrubber to inspect the Paradigm-Shift Timeline."
          )
        );
        drawerEl.appendChild(emptyDrift);
      }

      for (const era of drift.eras || []) {
        const card = h("div", { cls: "tct-card" });
        const meta = h("div", { cls: "tct-quote-meta" });
        meta.appendChild(h("strong", {}, `${era.label} (${era.minYear}–${era.maxYear})`));
        meta.appendChild(h("span", { cls: "tct-pill" }, `${era.sourceCount} WORKS`));
        card.appendChild(meta);
        card.appendChild(h("div", { cls: "tct-muted" }, `Top constructs: ${(era.topConcepts || []).join(", ") || "—"}`));
        drawerEl.appendChild(card);
      }
      if (drift.emergingConcepts?.length || drift.decliningConcepts?.length) {
        drawerEl.appendChild(h("div", { cls: "tct-engraved-head" }, "CONSTRUCT TRAJECTORY"));
        const chCard = h("div", { cls: "tct-card" });
        if (drift.emergingConcepts?.length) chCard.appendChild(h("div", { cls: "tct-muted" }, `↗ Emerging: ${drift.emergingConcepts.join(", ")}`));
        if (drift.decliningConcepts?.length) chCard.appendChild(h("div", { cls: "tct-muted" }, `↘ Declining: ${drift.decliningConcepts.join(", ")}`));
        drawerEl.appendChild(chCard);
      }
      return;
    }

    // MODE 6: DEFAULT OVERVIEW
    const head = h("div", { cls: "tct-drawer-head" });
    head.appendChild(
      h(
        "h3",
        { cls: "tct-drawer-title" },
        state.mode === "objective"
          ? "🎯 Track A: Objective-Guided"
          : state.mode === "epoche"
          ? "🔭 Track B: Epoché Blind Spots"
          : "🌌 Unified Epistemic Overview"
      )
    );
    head.appendChild(h("span", { cls: "tct-pill" }, `${corpus.sources.length} WORKS`));
    drawerEl.appendChild(head);

    if (!corpus.sources.length) {
      const empty = h("div", { cls: "tct-empty-state" });
      empty.appendChild(h("strong", {}, "No coded highlights found in this Zotero scope."));
      empty.appendChild(h("div", {}, "Select papers containing PDF highlights or colored notes, or explore the bundled 8-paper CC-BY Starter Demo Corpus."));
      const demoBtn = h("button", { cls: "tct-btn is-primary", type: "button" }, "🧪 Load 60-Second Demo Corpus");
      demoBtn.addEventListener("click", () => loadScope({ kind: "demo" }));
      empty.appendChild(demoBtn);
      drawerEl.appendChild(empty);
      return;
    }

    const resolvedGaps = (offlineGraph.gapMatches || []).filter((g) => g.status === "resolved").length;
    const partialGaps = (offlineGraph.gapMatches || []).filter((g) => g.status === "partially-resolved").length;
    const openGaps = (offlineGraph.gapMatches || []).filter((g) => g.status === "persistent-open-frontier").length;
    const r2 = offlineGraph.reviewer2 || { fatalCount: 0, vulnerableCount: 0 };
    const lampGrid = h("div", { cls: "tct-annunciator-grid" });
    const toggleStanceLamp = (targetStance) => {
      state.stanceFilter = (state.stanceFilter || "all") === targetStance ? "all" : targetStance;
      drawCanvas();
      renderDrawer();
    };
    const lamps = [
      {
        kicker: "SWANSON BRIDGES",
        val: `${(offlineGraph.swansonBridges || []).length} A–B–C arc${(offlineGraph.swansonBridges || []).length === 1 ? "" : "s"}`,
        tone: (offlineGraph.swansonBridges || []).length > 0 ? "gold" : "slate",
        active: state.stanceFilter === "swanson-bridge",
        tip: "Uncited cross-cluster Swanson A–B–C bridges — Click to filter canvas arcs",
        onClick: () => toggleStanceLamp("swanson-bridge"),
      },
      {
        kicker: "KNOWLEDGE GAPS",
        val: `${openGaps} open · ${resolvedGaps + partialGaps} linked`,
        tone: openGaps + resolvedGaps + partialGaps > 0 ? "fuchsia" : "slate",
        active: state.stanceFilter === "gap-resolution",
        tip: `${resolvedGaps} resolved · ${partialGaps} partial · ${openGaps} open frontiers — Click to filter Gap→Finding arcs`,
        onClick: () => toggleStanceLamp("gap-resolution"),
      },
      {
        kicker: "DIALECTICAL FRICTION",
        val: `${(offlineGraph.frictionCandidates || []).length} clash${(offlineGraph.frictionCandidates || []).length === 1 ? "" : "es"}`,
        tone: (offlineGraph.frictionCandidates || []).length > 0 ? "amber" : "slate",
        active: state.stanceFilter === "contrasting",
        tip: "Empirical / theoretical friction pairs — Click to filter contrasting arcs",
        onClick: () => toggleStanceLamp("contrasting"),
      },
      {
        kicker: "MAVERICKS & AUDIT",
        val: `${(offlineGraph.mavericks || []).length} mav · ${r2.fatalCount ? `${r2.fatalCount} fatal` : "healthy"}`,
        tone: r2.fatalCount > 0 ? "crimson" : (offlineGraph.mavericks || []).length > 0 ? "violet" : "emerald",
        active: false,
        tip: "Open Reviewer #2 7-metric deterministic methodological stress test",
        onClick: () => {
          state.drawerMode = "reviewer2";
          renderEdgeTypePills();
          renderDrawer();
        },
      },
    ];
    for (const lp of lamps) {
      const lBtn = h("button", {
        type: "button",
        cls: `tct-annunciator-lamp is-tone-${lp.tone}${lp.active ? " is-active" : ""}`,
        "aria-pressed": lp.active ? "true" : "false",
        title: lp.tip,
      });
      const lTop = h("div", { cls: "tct-annunciator-top" });
      lTop.appendChild(h("span", { cls: "tct-annunciator-led" }));
      lTop.appendChild(h("span", { cls: "tct-annunciator-kicker" }, lp.kicker));
      lBtn.appendChild(lTop);
      lBtn.appendChild(h("div", { cls: "tct-annunciator-val" }, lp.val));
      lBtn.addEventListener("click", lp.onClick);
      lampGrid.appendChild(lBtn);
    }
    drawerEl.appendChild(lampGrid);

    if (state.mode !== "epoche" && state.activeProfiles.length) {
      const sat = (state.trackA && state.trackA.lensSaturation) || Core.computeLensSaturationScorecard(corpus, state.activeProfiles, []);
      if (sat.length) {
        drawerEl.appendChild(h("div", { cls: "tct-engraved-head" }, "ARMED TRACK A LENS SATURATION"));
        const scCard = h("div", { cls: "tct-card" });
        for (const sr of sat) {
          const r = h("div", { cls: "tct-quote-meta" });
          const l = h("span", { cls: "tct-legend-item" });
          appendDot(l, sr.profileColor);
          l.appendChild(document.createTextNode(`${sr.lensName} (${sr.distinctWorkCount} works)`));
          r.appendChild(l);
          r.appendChild(h("span", { cls: "tct-pill" }, sr.status));
          scCard.appendChild(r);
        }
        if (sat.every((sr) => (sr.distinctWorkCount || 0) === 0)) {
          scCard.appendChild(
            h(
              "div",
              { cls: "tct-muted" },
              "Tip: Run Pass 2 Objective Synthesis in Taxonomy Triage or click ✨ AI Synthesis above to populate lens coverage."
            )
          );
        }
        drawerEl.appendChild(scCard);
      }
    }

    // Wave 9: Collapsible Toulmin & Stance Map overview card
    if (typeof Core.buildToulminArgumentMap === "function") {
      const tm = Core.buildToulminArgumentMap(corpus, offlineGraph);
      const tDetails = h("details", { cls: "tct-card tct-toulmin-card" });
      tDetails.open = true;
      tDetails.appendChild(
        h("summary", { cls: "tct-toulmin-summary" }, `⚖️ Toulmin & Stance Map (${tm.claims.length}C · ${tm.warrants.length}W · ${tm.rebuttals.length}R · ${tm.gaps.length}G)`)
      );
      const stTrack = h("div", { cls: "aa-edge-track is-amber tct-toulmin-track" });
      const stRow = h("div", { cls: "aa-edge-track-items tct-row tct-toulmin-pills" });
      const stances = [
        ["all", "All Edges"],
        ["supporting", "Supporting"],
        ["contrasting", "Contrasting"],
        ["methodological-reuse", "Methods"],
        ["gap-resolution", "Gap"],
        ["swanson-bridge", "Swanson"],
      ];
      for (const [sid, sLabel] of stances) {
        const sb = h("button", { cls: `tct-chip${state.stanceFilter === sid ? " is-active" : ""}`, type: "button" }, sLabel);
        sb.addEventListener("click", () => {
          state.stanceFilter = sid;
          drawCanvas();
          renderDrawer();
        });
        stRow.appendChild(sb);
      }
      stTrack.appendChild(stRow);
      stTrack.appendChild(h("span", { cls: "aa-edge-track-kicker" }, "STANCE"));
      tDetails.appendChild(stTrack);
      drawerEl.appendChild(tDetails);
    }

    if (api && typeof api.openSynthesisMatrixWindow === "function") {
      const matRow = h("div", { cls: "tct-card-actions" });
      const openMatBtn = h("button", { cls: "tct-btn is-sm tct-matrix-btn", type: "button" }, "⊞ Open Synthesis Matrix");
      openMatBtn.addEventListener("click", () => api.openSynthesisMatrixWindow({ scope: state.currentScope, parentWin: window }));
      matRow.appendChild(openMatBtn);
      drawerEl.appendChild(matRow);
    }

    const topEdges = getVisibleEdges().filter((e) => e.kind !== "direct-citation").slice(0, 10);
    if (topEdges.length) {
      drawerEl.appendChild(h("div", { cls: "tct-engraved-head" }, `DUAL-QUOTE DISCOVERY ARCS (${topEdges.length})`));
      for (const e of topEdges) {
        const row = h("div", { cls: "tct-clickable-row" });
        const gram = Core.EDGE_VISUAL_GRAMMAR[e.kind] || Core.EDGE_VISUAL_GRAMMAR.converges;
        const tRow = h("div", { cls: "tct-legend-item" });
        appendDot(tRow, gram.color);
        tRow.appendChild(h("strong", {}, e.title));
        row.appendChild(tRow);
        row.appendChild(h("div", { cls: "tct-muted" }, e.summary || ""));
        row.addEventListener("click", () => {
          state.selectedEdgeId = e.edgeId;
          state.selectedSourceId = null;
          state.drawerMode = "edge";
          drawCanvas();
          renderDrawer();
        });
        drawerEl.appendChild(row);
      }
    }
  }

  // ── Signature Actions: Serendipity Dice, Optional AI, Export, Presets ──────

  function triggerSerendipityDice() {
    if (!state.corpus || !state.offlineGraph) return;
    state.serendipitySeed++;
    const roll = Core.rollSerendipityCollision(state.corpus, state.offlineGraph, {
      seed: state.serendipitySeed * 1337,
      visitedPairs: state.serendipityVisited,
    });
    if (!roll) {
      showToast("Need at least 2 unlinked papers to roll Serendipity Dice.");
      return;
    }
    state.serendipityRoll = roll;
    state.serendipityVisited.push(roll.pairKey);
    if (state.serendipityVisited.length > 20) state.serendipityVisited.shift();
    state.drawerMode = "serendipity";
    drawCanvas();
    renderDrawer();
  }

  function openConfirmAiModal() {
    if (!state.corpus || !state.offlineGraph) return;
    const cfg = api.getLlmConfig();
    if (!Core.isLocalLLM(cfg) && !cfg.apiKey) {
      showToast("Configure a BYOK API key or Local Ollama in Preferences (or inherit from Taxonomy Triage).", 4800);
      return;
    }
    const trackMode = state.mode === "epoche" ? "epoche" : "objective";
    const endpoint =
      cfg.provider === "openai"
        ? cfg.baseURL
        : cfg.provider === "anthropic"
        ? "https://api.anthropic.com"
        : "https://generativelanguage.googleapis.com";

    openModal("✨ Confirm Optional Grounded AI Synthesis", (card) => {
      card.appendChild(
        h("div", { cls: "tct-muted" }, `Provider: ${cfg.provider} (${cfg.model}) · Endpoint: ${endpoint}${cfg.source === "taxonomy-triage" ? " (Inherited from Taxonomy Triage)" : ""}`)
      );
      card.appendChild(
        h("div", { cls: "tct-contrast-strip" }, trackMode === "epoche"
          ? "Track B Epoché Firewall Active: all Research Objectives are stripped before transmission. Any insight referencing fewer than 2 verified verbatim atomIds across distinct works is automatically dropped."
          : `Track A Objective-Guided Synthesis: grounds evidence matrix against ${state.activeProfiles.length} armed Research Objective(s). Every citation is strictly verified against verbatim Zotero atomIds.`)
      );
      const acts = h("div", { cls: "tct-card-actions" });
      const runBtn = h("button", { cls: "tct-btn is-primary", type: "button" }, "✨ Run Grounded AI Synthesis");
      runBtn.addEventListener("click", async () => {
        closeModal();
        showToast("Running grounded AI synthesis…", 8000);
        try {
          const out = await api.runOptionalAiSynthesis({
            corpus: state.corpus,
            offlineGraph: state.offlineGraph,
            mode: trackMode,
            activeProfiles: state.activeProfiles,
          });
          if (out.track === "epoche") {
            state.trackB = out.result;
            showToast(`Track B verified: ${out.result.emergentBridgeHypotheses.length} bridges, ${out.result.dialecticalTensions.length} tensions.`);
          } else {
            state.trackA = out.result;
            showToast(`Track A verified: ${out.result.evidenceMatrix.length} matrix cells, ${out.result.contradictions.length} clashes.`);
          }
          renderAll();
          api.playStudioFocusChime({ win: window });
        } catch (e) {
          showToast(`AI synthesis failed: ${e.message || e}`, 5000);
        }
      });
      acts.appendChild(runBtn);
      card.appendChild(acts);
    });
  }

  function openConfirmReviewer2AiModal() {
    if (!state.corpus || !state.offlineGraph) return;
    const cfg = api.getLlmConfig();
    if (!Core.isLocalLLM(cfg) && !cfg.apiKey) {
      showToast("Configure a BYOK API key or Local Ollama in Preferences to run Hostile Referee AI Q&A.", 4800);
      return;
    }
    openModal("🔥 Confirm Reviewer #2 Hostile Referee AI Q&A", (card) => {
      card.appendChild(h("div", { cls: "tct-muted" }, `Provider: ${cfg.provider} (${cfg.model}) · Generates adversarial defense questions grounded strictly in verbatim passages from this corpus.`));
      const acts = h("div", { cls: "tct-card-actions" });
      const runBtn = h("button", { cls: "tct-btn is-primary", type: "button" }, "🔥 Generate Referee Questions");
      runBtn.addEventListener("click", async () => {
        closeModal();
        showToast("Generating grounded Reviewer #2 defense questions…", 8000);
        try {
          state.reviewer2Ai = await api.runReviewer2AiSynthesis({
            corpus: state.corpus,
            offlineGraph: state.offlineGraph,
          });
          state.drawerMode = "reviewer2";
          renderDrawer();
          api.playStudioFocusChime({ win: window });
          showToast(`Reviewer #2 generated ${state.reviewer2Ai.questions.length} verified defense questions.`);
        } catch (e) {
          showToast(`Reviewer #2 AI failed: ${e.message || e}`, 5000);
        }
      });
      acts.appendChild(runBtn);
      card.appendChild(acts);
    });
  }

  function placeGhostNodesFromSnowball(sr) {
    const cands = (sr && Array.isArray(sr.candidates)) ? sr.candidates.slice(0, 8) : [];
    const layout = state.layout || { width: 960, height: 600 };
    const cx = layout.width / 2;
    const cy = layout.height / 2;
    const rx = Math.max(200, layout.width * 0.42);
    const ry = Math.max(150, layout.height * 0.40);
    state.ghostNodes = cands.map((c, idx) => {
      const ang = (idx / Math.max(1, cands.length)) * Math.PI * 2 - Math.PI / 2;
      return Object.assign({}, c, {
        id: c.id || c.doi || `ghost-${idx}`,
        label: String(c.authors || c.title || "Missing Pillar").split(",")[0] + (c.year ? ` (${c.year})` : ""),
        x: cx + Math.cos(ang) * rx,
        y: cy + Math.sin(ang) * ry,
      });
    });
    drawCanvas();
  }

  function openSnowballModal() {
    if (!state.corpus) return;
    openModal("❄️ Citation Snowballing & Missing Pillars", (card) => {
      card.appendChild(h("div", { cls: "tct-muted" }, "100% opt-in: nothing leaves your machine unless you click Run OpenAlex Lookup (sends bare DOIs only). Use Demo Preview to test Ghost Nodes offline."));
      const statusEl = h("div", { cls: "tct-muted" }, state.snowballResult ? `${state.snowballResult.candidates.length} candidate pillar(s) plotted as dashed cyan Ghost Nodes.` : "No snowball run yet.");
      const row = h("div", { cls: "tct-row" });

      const demoBtn = h("button", { cls: "tct-btn is-primary", type: "button" }, "Demo Preview (Offline)");
      demoBtn.addEventListener("click", () => {
        if (typeof Core.buildDemoSnowballResult !== "function") return;
        const sr = Core.buildDemoSnowballResult(state.corpus);
        state.snowballResult = sr;
        placeGhostNodesFromSnowball(sr);
        statusEl.textContent = `Offline Demo Preview loaded: ${sr.candidates.length} dashed cyan Ghost Node(s) plotted on canvas.`;
      });
      row.appendChild(demoBtn);

      const liveBtn = h("button", { cls: "tct-btn", type: "button" }, "Run OpenAlex Lookup (Opt-In)");
      liveBtn.addEventListener("click", async () => {
        const zHost = window.opener && window.opener.Zotero ? window.opener.Zotero : null;
        if (!zHost || !zHost.HTTP || typeof Core.extractSeedWorksForSnowball !== "function") {
          statusEl.textContent = "Zotero HTTP unavailable — use Demo Preview.";
          return;
        }
        const seeds = Core.extractSeedWorksForSnowball(state.corpus).filter((s) => s.doi).slice(0, 6);
        if (!seeds.length) {
          statusEl.textContent = "No seed works with DOIs found in current corpus.";
          return;
        }
        liveBtn.disabled = true;
        statusEl.textContent = `Querying OpenAlex for ${seeds.length} bare DOI(s)…`;
        const fetched = [];
        try {
          for (const seed of seeds) {
            const urls = Core.buildOpenAlexSnowballUrls(seed.doi, { perPage: 10 });
            for (const key of ["backwardUrl", "forwardUrl"]) {
              if (!urls[key]) continue;
              try {
                const xhr = await zHost.HTTP.request("GET", urls[key], { responseType: "json", headers: { Accept: "application/json" } });
                const arr = (xhr && xhr.response && Array.isArray(xhr.response.results)) ? xhr.response.results : [];
                for (const w of arr) {
                  fetched.push({
                    id: w.id || w.doi,
                    title: w.display_name || w.title || "",
                    authors: (w.authorships || []).slice(0, 2).map((a) => a.author && a.author.display_name).filter(Boolean).join(", "),
                    year: w.publication_year || "",
                    doi: String(w.doi || "").replace(/^https?:\/\/doi\.org\//i, ""),
                    citedByCount: w.cited_by_count || 0,
                    oaPdfUrl: (w.open_access && w.open_access.oa_url) || "",
                    direction: key === "backwardUrl" ? "backward" : "forward",
                    seedId: seed.sourceId,
                  });
                }
              } catch (_) {}
            }
          }
          const sr = Core.computeMissingPillarCandidates(seeds, fetched);
          state.snowballResult = sr;
          placeGhostNodesFromSnowball(sr);
          statusEl.textContent = `OpenAlex complete: ${sr.candidates.length} Ghost Node(s) plotted.`;
        } finally {
          liveBtn.disabled = false;
        }
      });
      row.appendChild(liveBtn);

      const exportBtn = h("button", { cls: "tct-btn", type: "button" }, "📋 Export PRISMA TARCiS Log (.md)");
      exportBtn.addEventListener("click", async () => {
        if (!state.snowballResult) {
          statusEl.textContent = "Run Demo Preview or OpenAlex Lookup first.";
          return;
        }
        await api.exportViaPicker("prisma-tarcis-md", state, { win: window });
      });
      row.appendChild(exportBtn);

      const clearBtn = h("button", { cls: "tct-btn", type: "button" }, "Clear Ghosts");
      clearBtn.addEventListener("click", () => {
        state.ghostNodes = [];
        state.snowballResult = null;
        state.selectedGhostId = null;
        drawCanvas();
        statusEl.textContent = "Cleared Ghost Nodes.";
      });
      row.appendChild(clearBtn);

      card.appendChild(row);
      card.appendChild(statusEl);
    });
  }

  function openConstellationGuideModal(initialTabId = "nodes") {
    if (typeof AporiaPipelineGuideZotero !== "undefined" && typeof AporiaPipelineGuideZotero.openStudioGuideDialog === "function") {
      AporiaPipelineGuideZotero.openStudioGuideDialog(document, "taxonomy-constellation", {
        initialTab: initialTabId || "nodes",
        actions: [
          {
            label: "⚖️ Dialectical Pair Composer",
            accent: true,
            closeOnClick: true,
            onClick: () => openDialecticalPairModal(),
          },
        ],
      });
      return;
    }
    openModal("How to Read Your Constellation — 60-Second Guide", (card) => {
      card.appendChild(
        h(
          "div",
          { cls: "tct-muted" },
          "Taxonomy Constellation (Layer 3) maps coded Zotero PDF highlights and child notes into a 100% offline epistemic discovery graph."
        )
      );
      const recipes = [
        [
          "1. Track A vs. Track B (Epoché) & UV Blacklight",
          "Switch between Objective-Guided Track A, Objective-Free Track B (Epoché blind-spot discovery), and Unified view. Click UV Blacklight (or hold Shift) to dim routine citations so Swanson A-B-C bridges, Gap→Finding arcs, and Friction glow.",
        ],
        [
          "2. Dual-Paper Dialectical Pair Composer",
          "Click Dialectical Pair (or inspect any Friction / Swanson arc) to pair Paper A + Quote A against Paper B + Quote B, assign stance (Supports / Contradicts / Extends / Methodological Critique), and save a Zotero synthesis note + bidirectional dc:relation.",
        ],
        [
          "3. OpenAlex Snowballing & Reviewer #2",
          "Use Snowball to preview Missing Pillars offline or via opt-in bare-DOI lookup, and open Reviewer #2 for a deterministic 7-metric methodological audit.",
        ],
        [
          "4. Zero-Overlap 5-Zone Panoramic Murals",
          "Click Export to generate pure-vector SVG or PDF 1.4 Panoramic Synthesis Murals, standalone OLED HTML Advisor Briefs, or Zotero synthesis notes with clickable zotero://open-pdf/ deep links.",
        ],
      ];
      for (const [rt, rb] of recipes) {
        const box = h("div", { cls: "tct-card" });
        box.appendChild(h("strong", {}, rt));
        box.appendChild(h("div", { cls: "tct-muted" }, rb));
        card.appendChild(box);
      }
    });
  }

  function openDialecticalPairModal() {
    const sources = (state.corpus && Array.isArray(state.corpus.sources) ? state.corpus.sources : []).slice();
    const atoms = (state.corpus && Array.isArray(state.corpus.atoms) ? state.corpus.atoms : []).slice();
    if (sources.length < 2) {
      showToast("Load a corpus with at least 2 papers to compose a Dialectical Pair.");
      return;
    }

    let defaultA = sources[0].sourceId;
    let defaultB = sources[1].sourceId;
    let defaultStance = "Contradicts";
    if (state.selectedEdgeId && state.offlineGraph) {
      const ed = (state.offlineGraph.discoveryEdges || []).find((x) => x.edgeId === state.selectedEdgeId);
      if (ed && ed.sourceA && ed.sourceB) {
        defaultA = ed.sourceA;
        defaultB = ed.sourceB;
        if (ed.kind === "gap-resolved" || ed.kind === "gap-partial") defaultStance = "Extends";
        else if (ed.kind === "converges") defaultStance = "Supports";
      }
    }

    openModal("Dual-Paper Dialectical Pair Composer", (card) => {
      const pgz = getPgz();
      const taxSlots = (state.corpus && state.corpus.taxonomy && state.corpus.taxonomy.slots) || Core.DEFAULT_SLOTS || [];
      const slotHexMap = new Map(taxSlots.map((sl) => [String(sl.num), sl.hex]));

      card.appendChild(
        h(
          "div",
          { cls: "tct-muted" },
          "Pair two coded works into a provenance-verifiable Zotero dialectical synthesis note, link bidirectional dc:relation, and record a Gold manual-link edge."
        )
      );

      const buildAtomOptions = (srcId) => {
        const list = atoms.filter((a) => a.sourceId === srcId);
        if (!list.length) {
          return [{ value: "", label: "(No coded passage — cite work as a whole)" }];
        }
        return list.map((a) => {
          const pLbl = a.pageLabel ? `p. ${a.pageLabel}` : "unpaged";
          return {
            value: a.atomId,
            label: `[Slot ${a.slotNum} · ${pLbl}] "${String(a.verbatimQuote || "").slice(0, 82)}"`,
            swatchHex: slotHexMap.get(String(a.slotNum)) || "",
            badge: pLbl,
          };
        });
      };

      const mkPaperPicker = (labelTxt, initialSrcId) => {
        const wrap = h("div", { cls: "tct-card" });
        wrap.appendChild(h("strong", {}, labelTxt));
        const initAtomOpts = buildAtomOptions(initialSrcId);
        let atomSel = null;
        const srcSel = pgz.createZoteroAvionicsSelect(wrap, {
          cls: "tct-avio-full",
          heading: labelTxt,
          ariaLabel: labelTxt,
          searchable: true,
          searchPlaceholder: "Filter corpus papers…",
          options: sources.map((s) => ({
            value: s.sourceId,
            label: `${s.displayAuthorYear || s.citekey || s.sourceId} — ${(s.title || "").slice(0, 68)}`,
          })),
          value: initialSrcId,
          onChange: (nextSrcId) => {
            if (!atomSel) return;
            const nextAtoms = buildAtomOptions(nextSrcId);
            atomSel.setAvionicsOptions(nextAtoms, nextAtoms[0] ? nextAtoms[0].value : "");
          },
        });
        atomSel = pgz.createZoteroAvionicsSelect(wrap, {
          cls: "tct-avio-full",
          heading: `${labelTxt} · Verbatim Passage`,
          ariaLabel: `${labelTxt} · Verbatim Passage`,
          searchable: true,
          searchPlaceholder: "Filter coded passages…",
          options: initAtomOpts,
          value: initAtomOpts[0] ? initAtomOpts[0].value : "",
        });
        return { wrap, srcSel, atomSel };
      };

      const pickA = mkPaperPicker("Thesis / Source A", defaultA);
      const pickB = mkPaperPicker("Antithesis / Source B", defaultB);
      card.appendChild(pickA.wrap);
      card.appendChild(pickB.wrap);

      const stanceRow = h("div", { cls: "tct-row", style: { marginTop: "6px" } });
      stanceRow.appendChild(h("strong", {}, "Dialectical Stance:"));
      const stanceSel = pgz.createZoteroAvionicsSelect(stanceRow, {
        heading: "Dialectical Stance",
        ariaLabel: "Dialectical Stance",
        options: ["Contradicts", "Supports", "Extends", "Methodological Critique"].map((st) => ({
          value: st,
          label: st,
        })),
        value: defaultStance,
      });

      const relCb = pgz.createZoteroAvionicsRocker(document, {
        compact: true,
        label: "Link Zotero dc:relation",
        value: true,
        title: "Link bidirectional Zotero dc:relation between Source A and Source B",
      });
      stanceRow.appendChild(relCb);

      const zHost = (io && io.Zotero) || (window.opener && window.opener.Zotero) || (typeof Zotero !== "undefined" ? Zotero : null);
      const loomRocker = pgz.createZoteroAvionicsRocker(document, {
        compact: true,
        label: "Stage into Evidence Loom",
        value: Boolean(zHost && zHost.EvidenceLoom),
        title: "Also stage this Dialectical Pair into L3.5 · Evidence Loom Cart when active",
      });
      stanceRow.appendChild(loomRocker);
      card.appendChild(stanceRow);

      const memoTa = h("textarea", {
        cls: "tct-input",
        rows: "3",
        placeholder: "Write your dialectical synthesis claim explaining how Source A and Source B interact…",
        style: { width: "100%", marginTop: "6px", boxSizing: "border-box" },
      });
      card.appendChild(memoTa);

      const actRow = h("div", { cls: "tct-row", style: { marginTop: "8px", justifyContent: "flex-end" } });
      const saveBtn = h("button", { cls: "tct-btn is-primary", type: "button" }, "Save Dialectical Pair Note to Zotero");
      saveBtn.addEventListener("click", async () => {
        const srcA = sources.find((s) => s.sourceId === pickA.srcSel.value);
        const srcB = sources.find((s) => s.sourceId === pickB.srcSel.value);
        if (!srcA || !srcB || srcA.sourceId === srcB.sourceId) {
          showToast("Choose two distinct sources for a Dialectical Pair.");
          return;
        }
        const atomA = atoms.find((a) => a.atomId === pickA.atomSel.value) || null;
        const atomB = atoms.find((a) => a.atomId === pickB.atomSel.value) || null;
        if (api && typeof api.saveDialecticalPairAsZoteroNote === "function") {
          await api.saveDialecticalPairAsZoteroNote({
            sourceA: srcA,
            sourceB: srcB,
            atomA,
            atomB,
            stance: stanceSel.value || "Contradicts",
            synthesis: memoTa.value.trim(),
            linkDcRelation: Boolean(relCb && relCb.checked),
          });
          if (loomRocker && loomRocker.checked && zHost && zHost.EvidenceLoom) {
            try {
              const stageFn =
                (zHost.EvidenceLoom.api && (zHost.EvidenceLoom.api.stageDialecticalPair || zHost.EvidenceLoom.api.stageCards)) ||
                zHost.EvidenceLoom.stageDialecticalPair ||
                zHost.EvidenceLoom.stageCards;
              if (typeof stageFn === "function") {
                const pairCards = [
                  atomA && {
                    citekey: srcA.citekey || srcA.sourceId,
                    workTitle: srcA.title || "",
                    quote: atomA.verbatimQuote || "",
                    pageLabel: atomA.pageLabel || "",
                    slotNum: atomA.slotNum || 4,
                    stance: "supporting",
                  },
                  atomB && {
                    citekey: srcB.citekey || srcB.sourceId,
                    workTitle: srcB.title || "",
                    quote: atomB.verbatimQuote || "",
                    pageLabel: atomB.pageLabel || "",
                    slotNum: atomB.slotNum || 4,
                    stance: (stanceSel.value || "Contradicts") === "Supports" ? "supporting" : "contrasting",
                  },
                ].filter(Boolean);
                if (pairCards.length) await stageFn.call(zHost.EvidenceLoom.api || zHost.EvidenceLoom, pairCards);
              }
            } catch (_) {}
          }
          closeModal();
          showToast("Saved Dialectical Pair Note & linked sources in Zotero!");
        }
      });
      actRow.appendChild(saveBtn);
      card.appendChild(actRow);
    });
  }

  function openExportModal() {
    if (!state.corpus || !state.offlineGraph) return;
    const savedMuralTheme = String(api.getPref("mural.theme", "") || "");
    let chosenTheme =
      savedMuralTheme && savedMuralTheme !== "dark" && savedMuralTheme !== "light"
        ? savedMuralTheme
        : state.theme === "light"
        ? "light"
        : savedMuralTheme || "dark";

    openModal("📦 Export Taxonomy Constellation", (card) => {
      const pgz = getPgz();
      card.appendChild(h("div", { cls: "tct-muted" }, "100% offline local exports · Zero external CDNs · True-color circular dots everywhere."));

      const themeRow = h("div", { cls: "tct-row" });
      themeRow.appendChild(h("strong", {}, "Panoramic Mural Theme:"));
      pgz.createZoteroAvionicsSelect(themeRow, {
        heading: "Panoramic Mural Theme",
        ariaLabel: "Panoramic Mural Theme",
        options: api.getMuralThemeOptions(chosenTheme).map(([val, lbl]) => ({ value: val, label: lbl })),
        value: chosenTheme,
        onChange: (val) => {
          chosenTheme = val || "dark";
          api.setPref("mural.theme", chosenTheme);
        },
      });
      card.appendChild(themeRow);

      const addRow = (title, desc, fn, shareKind = "") => {
        const row = h("div", { cls: "tct-clickable-row" });
        const topLine = h("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px" } });
        topLine.appendChild(h("strong", {}, title));
        if (shareKind && pgz && typeof pgz.bindZoteroShareKitToggle === "function") {
          let stagedNoteKey = "";
          const deterministicKey = `ext_constellation_${shareKind}`;
          const skBtn = h("button", {
            type: "button",
            cls: "tct-btn is-sm tct-share-kit-btn",
          });
          pgz.bindZoteroShareKitToggle(document, skBtn, {
            itemKey: shareKind === "zotero-note" ? undefined : deterministicKey,
            matchItem:
              shareKind === "zotero-note"
                ? (it) =>
                    Boolean(
                      it &&
                        ((stagedNoteKey && (it.id === stagedNoteKey || it.key === stagedNoteKey)) ||
                          (String(it.sourcePluginId || "").includes("taxonomy-constellation") &&
                            /^zitem_\d+$/.test(String(it.id || ""))))
                    )
                : (it) =>
                    Boolean(
                      it &&
                        (it.id === deterministicKey ||
                          it.key === deterministicKey ||
                          String(it.id || "").startsWith(`${deterministicKey}_`))
                    ),
            sourcePluginId: "zotero-taxonomy-constellation@asstrole",
            sourcePluginName: "Taxonomy Constellation",
            stageId: "l3",
            tipIdle: "Stage privacy-scrubbed export into Colleague Share Kit",
            tipLoaded: "Staged in Colleague Share Kit — click again to unload",
            buildAssets: async () => {
              if (shareKind === "zotero-note") {
                const note = await api.saveSynthesisReportAsZoteroNote(state);
                if (note && note.id) {
                  stagedNoteKey = `zitem_${note.id}`;
                  showToast("🎁 Saved Synthesis Note & staged in 🛒 Colleague Share Kit!");
                  return [stagedNoteKey];
                }
                return [];
              }
              const payload = api.generateExportPayload(shareKind, state, { theme: chosenTheme });
              if (!payload || payload.isBinary || typeof payload.content !== "string") return [];
              const extMatch = /(\.[a-z0-9.]+)$/i.exec(payload.fileName || "");
              showToast(`🎁 Staged ${payload.fileName} in 🛒 Colleague Share Kit!`);
              return [
                {
                  id: deterministicKey,
                  key: deterministicKey,
                  title: `Constellation Export — ${payload.fileName}`,
                  fileName: payload.fileName,
                  ext: extMatch ? extMatch[1] : ".md",
                  stageId: "l3",
                  sourceLabel: "Taxonomy Constellation",
                  content: payload.content,
                  tags: ["#constellation-report"],
                },
              ];
            },
          });
          topLine.appendChild(skBtn);
        }
        row.appendChild(topLine);
        row.appendChild(h("div", { cls: "tct-muted" }, desc));
        row.addEventListener("click", async () => {
          closeModal();
          try {
            await fn();
          } catch (e) {
            showToast(`Export error: ${e.message || e}`, 5000);
          }
        });
        card.appendChild(row);
      };

      addRow(
        "📐 Panoramic Corpus Synthesis Mural (.svg)",
        "5-Zone pure-vector mural with zero-overlap layout, true-color circular dots & clickable zotero://open-pdf/ links.",
        () => api.exportViaPicker("svg", state, { theme: chosenTheme, win: window }),
        "svg"
      );
      addRow(
        "🖨️ Panoramic Corpus Synthesis Mural (.pdf)",
        "Pure-JS vector PDF 1.4 with clickable /URI hotspots opening directly in Zotero or any PDF viewer.",
        () => api.exportViaPicker("pdf", state, { theme: chosenTheme, win: window })
      );
      addRow(
        "🌐 Standalone Interactive OLED Advisor Brief (.html)",
        "Self-contained OLED #05070a interactive HTML report with Dark/Light/Print modes — share with advisors without Zotero.",
        () => api.exportViaPicker("html", state, { win: window }),
        "html"
      );
      addRow(
        "📝 Save Corpus Synthesis Report as Zotero Standalone Note",
        `Saves rich HTML synthesis report with clickable zotero://open-pdf/ citations into "${api.getPref("reportCollection", "🌌 Constellation Reports")}".`,
        async () => {
          await api.saveSynthesisReportAsZoteroNote(state);
          showToast("Saved Corpus Synthesis Report Note to Zotero!");
        },
        "zotero-note"
      );
      addRow(
        "📊 Corpus Evidence Matrix (.csv)",
        "UTF-8 BOM spreadsheet of all works, communities, methods, betweenness, Maverick scores & slot counts.",
        () => api.exportViaPicker("csv", state, { win: window }),
        "csv"
      );
      addRow(
        "📅 Paradigm-Shift Timeline (.svg)",
        "Standalone horizontal swimlane timeline mapping corpus clusters, citation bridges, and era evolution.",
        () => api.exportViaPicker("paradigm-timeline-svg", state, { theme: chosenTheme, win: window }),
        "paradigm-timeline-svg"
      );
      addRow(
        "🗂️ Obsidian Living Base (.base)",
        "3-view Obsidian Bases YAML (All Sources, Open Knowledge Gaps & Mavericks, Methodological Breakdown) ready for your vault.",
        () => api.exportViaPicker("obsidian-base", state, { win: window }),
        "obsidian-base"
      );
      addRow(
        "📝 Literature Synthesis Scaffold (.md)",
        "Publication-ready Markdown literature review outline with grouped verified quotes & zotero:// links.",
        () => api.exportViaPicker("scaffold", state, { win: window }),
        "scaffold"
      );
      addRow(
        "📄 Full Constellation Synthesis Report (.md)",
        "Complete Markdown report covering clusters, Swanson bridges, gaps, friction, drift & Reviewer #2.",
        () => api.exportViaPicker("report-md", state, { win: window }),
        "report-md"
      );
      addRow(
        "🎨 Hybrid Obsidian Excalidraw Mural (.excalidraw.md)",
        "Editable 5-zone Excalidraw canvas with Element Links & manual-edit hash guard for hybrid Zotero+Obsidian workflows.",
        () => api.exportViaPicker("excalidraw", state, { theme: chosenTheme, win: window }),
        "excalidraw"
      );
    });
  }

  function openDisciplinePresetsModal() {
    const packs = Core.getBuiltinDisciplinePacks();
    openModal("📚 Curated Discipline Methodology Presets", (card) => {
      card.appendChild(h("div", { cls: "tct-muted" }, "Zero-PII 9-slot semantic palettes + 2 pre-primed Research Objectives syncing across Zotero Note-Taker, Taxonomy Triage & Constellation."));
      for (const pack of packs) {
        const pCard = h("div", { cls: "tct-card" });
        const head = h("div", { cls: "tct-quote-meta" });
        head.appendChild(h("strong", {}, `${pack.icon || "📚"} ${pack.title}`));
        head.appendChild(h("span", { cls: "tct-pill" }, `${(pack.slots || []).length} slots · ${(pack.objectives || []).length} objectives`));
        pCard.appendChild(head);
        if (pack.summary) pCard.appendChild(h("div", { cls: "tct-muted" }, pack.summary));

        const dots = h("div", { cls: "tct-pills-wrap" });
        for (const s of pack.slots || []) {
          const chip = h("span", { cls: "tct-pill" });
          appendDot(chip, s.hex);
          chip.appendChild(document.createTextNode(`${s.num}. ${s.name}`));
          dots.appendChild(chip);
        }
        pCard.appendChild(dots);

        const acts = h("div", { cls: "tct-card-actions" });
        const run = (scope) => {
          api.applyDisciplinePack(pack.id, scope);
          closeModal();
          showToast(`Imported ${pack.title} (${scope}) and synced across suite!`);
          if (state.currentScope && !state.isDemo) loadScope(state.currentScope, { silent: true });
        };
        const b1 = h("button", { cls: "tct-btn is-sm is-stage-outline", type: "button" }, "Import Full Pack");
        b1.addEventListener("click", () => run("both"));
        const b2 = h("button", { cls: "tct-btn is-sm", type: "button" }, "Objectives Only");
        b2.addEventListener("click", () => run("objectives"));
        const b3 = h("button", { cls: "tct-btn is-sm", type: "button" }, "Taxonomy Only");
        b3.addEventListener("click", () => run("palette"));
        acts.appendChild(b1);
        acts.appendChild(b2);
        acts.appendChild(b3);
        pCard.appendChild(acts);
        card.appendChild(pCard);
      }
    });
  }

  function focusSource(sourceId) {
    if (!sourceId || !state.corpus || !state.layout) return false;
    const src = (state.corpus.sources || []).find((s) => s && s.sourceId === sourceId);
    if (!src) return false;
    state.selectedSourceId = src.sourceId;
    state.selectedEdgeId = null;
    state.drawerMode = "node";
    const node = (state.layout.nodes || []).find((n) => n && n.sourceId === src.sourceId);
    if (node) {
      state.zoom = Math.max(1.15, Math.min(2.2, state.zoom || 1.25));
      const m = getCanvasMetrics();
      const layout = state.layout || { width: 960, height: 600 };
      state.panX = Math.round((layout.width / 2 - node.x) * m.scale);
      state.panY = Math.round((layout.height / 2 - node.y) * m.scale);
    }
    drawCanvas();
    renderDrawer();
    return true;
  }

  function queueFocus(query = null, sourceId = null) {
    pendingFocusSourceId = sourceId ? String(sourceId) : null;
    pendingFocusQuery = query || null;
  }

  return {
    init,
    cleanup,
    loadScope,
    setMode,
    focusSource,
    queueFocus,
    getState: () => state,
  };
})();
