/* Aporia Atelier — Native Zotero Desktop Synthesis Matrix Window Controller (Layer 3)
 * Pure DOM construction (createElementNS XHTML + DOMParser SVG).
 * Zero markup string assignment, zero network calls, 2-way Zotero #tier/#prisma/#stance tag parity.
 */
/* global window, document, DOMParser, Zotero, AporiaPipelineGuideCore, AporiaPipelineGuideZotero */
"use strict";

(function () {
  const XHTML = "http://www.w3.org/1999/xhtml";
  const SVG_NS = "http://www.w3.org/2000/svg";

  function h(tag, attrs = {}, ...children) {
    const el = document.createElementNS(XHTML, tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "cls") el.className = v;
      else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
      else if (k === "checked") el.checked = Boolean(v);
      else if (k === "disabled") el.disabled = Boolean(v);
      else el.setAttribute(k, String(v));
    }
    for (const ch of children) {
      if (ch == null || ch === false) continue;
      el.appendChild(typeof ch === "string" ? document.createTextNode(ch) : ch);
    }
    return el;
  }

  function sEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      el.setAttribute(k, String(v));
    }
    return el;
  }

  function clearEl(el) {
    if (!el) return;
    while (el.firstChild) el.removeChild(el.firstChild);
  }

  function appendDot(parent, hex) {
    const dot = h("span", { cls: "tct-dot" });
    dot.style.backgroundColor = hex || "#94a3b8";
    parent.appendChild(dot);
    return dot;
  }

  function isNearWhiteHex(hex) {
    const s = String(hex || "").trim().replace(/^#/, "");
    const full = s.length === 3 ? s[0] + s[0] + s[1] + s[1] + s[2] + s[2] : s;
    if (!/^[0-9a-f]{6}$/i.test(full)) return false;
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    return r >= 235 && g >= 235 && b >= 235;
  }

  function appendSafeSvg(host, svgMarkup) {
    if (!host || !svgMarkup || typeof DOMParser !== "function") return;
    try {
      const parsed = new DOMParser().parseFromString(svgMarkup, "image/svg+xml");
      const root = parsed && parsed.documentElement;
      if (root && root.nodeName && root.nodeName.toLowerCase() === "svg") {
        host.appendChild(document.importNode(root, true));
      }
    } catch (_) {}
  }

  let _matBentoGradSeq = 0;

  function mountMatrixBentoLogo(hostEl, theme = "dark", width = 76, height = 46) {
    if (!hostEl) return;
    clearEl(hostEl);
    const isLight = theme === "light";
    const bgFill = isLight ? "#F8FAFC" : "#0B101B";
    const bgStroke = isLight ? "#CBD5E1" : "#24324A";
    const cardFill = isLight ? "#FFFFFF" : "#111827";
    const cardStroke = isLight ? "#CBD5E1" : "#1F2937";
    const gid = `tct-mat-bento-${isLight ? "light" : "dark"}-${++_matBentoGradSeq}`;
    const sw = ["#FFD400", "#5FB236", "#2EA8E5", "#A28AE5", "#E56EEE"]
      .map((hex, idx) => `<rect x="${(44.5 + idx * 5.0).toFixed(1)}" y="29.5" width="3.8" height="7" rx="1.2" fill="${hex}"/>`)
      .join("");
    const markup = [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 46" width="${width}" height="${height}" role="img" aria-label="Synthesis Matrix">`,
      `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8B5CF6"/><stop offset="1" stop-color="#4C1D95"/></linearGradient></defs>`,
      `<rect x="0.5" y="0.5" width="75" height="45" rx="10" fill="${bgFill}" stroke="${bgStroke}" stroke-width="1.1"/>`,
      `<rect x="5" y="5" width="31" height="36" rx="7" fill="url(#${gid})"/>`,
      `<rect x="9.5" y="10" width="22" height="26" rx="3.5" fill="none" stroke="#EDE9FE" stroke-width="1.3"/>`,
      `<line x1="9.5" y1="18.6" x2="31.5" y2="18.6" stroke="#DDD6FE" stroke-width="1.15"/>`,
      `<line x1="9.5" y1="27.3" x2="31.5" y2="27.3" stroke="#DDD6FE" stroke-width="1.15"/>`,
      `<line x1="18" y1="10" x2="18" y2="36" stroke="#DDD6FE" stroke-width="1.15"/>`,
      `<circle cx="22.2" cy="14.3" r="1.9" fill="#FDE047"/>`,
      `<circle cx="27.2" cy="23" r="1.9" fill="#34D399"/>`,
      `<circle cx="22.2" cy="31.6" r="1.9" fill="#F472B6"/>`,
      `<rect x="41" y="5" width="30" height="16.5" rx="5" fill="${cardFill}" stroke="${cardStroke}" stroke-width="1"/>`,
      `<path d="M 46 17.5 A 9.5 9.5 0 0 1 66 17.5" fill="none" stroke="${isLight ? "#CBD5E1" : "#334155"}" stroke-width="2.4" stroke-linecap="round"/>`,
      `<path d="M 46 17.5 A 9.5 9.5 0 0 1 62.5 10.5" fill="none" stroke="#A78BFA" stroke-width="2.4" stroke-linecap="round"/>`,
      `<rect x="41" y="24.5" width="30" height="16.5" rx="5" fill="${cardFill}" stroke="${cardStroke}" stroke-width="1"/>`,
      sw,
      `</svg>`,
    ].join("");
    appendSafeSvg(hostEl, markup);
  }

  const VIEW_PRESETS = [
    { id: "interactive", label: "Synthesis Matrix (Interactive)", sub: "9-Slot Chromatic Matrix + Inspector Drawer", columnMode: "slots", rowFilter: "all", sortMode: "default" },
    { id: "dossier", label: "All Corpus Sources", sub: "Cluster, Study Design, Sample N, Gaps, Mavericks & L4 Audit", columnMode: "properties", rowFilter: "all", sortMode: "default" },
    { id: "gaps", label: "Open Knowledge Gaps & Mavericks", sub: "Frontier Signal, Slot-7 Gaps & Verbatim Gap Excerpts", columnMode: "gaps", rowFilter: "gaps_mavericks", sortMode: "gaps" },
    { id: "methodology", label: "Methodological Breakdown", sub: "Study Design Distribution, Sample N, Methods (S6) & Cautions", columnMode: "methodology", rowFilter: "all", sortMode: "design" },
  ];

  const SORT_OPTIONS = [
    ["default", "↑↓ Sort: Corpus Order", "Preserve active Zotero collection or selection order"],
    ["coded", "↑↓ Sort: Coded Passages", "Highest taxonomy-coded passage density first"],
    ["gaps", "↑↓ Sort: Open Gaps & Mavericks", "Unresolved Slot-7 knowledge gaps and structural mavericks first"],
    ["design", "↑↓ Sort: Study Design & Sample N", "Group by methodological design paradigm and sample size"],
    ["year_desc", "↑↓ Sort: Year (Newest → Oldest)", "Reverse-chronological publication order"],
    ["year_asc", "↑↓ Sort: Year (Oldest → Newest)", "Chronological lineage order"],
    ["title", "↑↓ Sort: Source Title (A → Z)", "Alphabetical by work title"],
  ];

  let io = null;
  let api = null;
  let Core = null;
  let rootEl = null;
  let brandLogoHostEl = null;
  let lcdHostEl = null;
  let scrollHostEl = null;
  let toastEl = null;
  let themeBtn = null;
  let scopePickerWrapEl = null;
  let scopeSelectEl = null;
  let scopeMenuEl = null;
  let viewsWrapEl = null;
  let viewsBtnEl = null;
  let viewsMenuEl = null;
  let exportWrapEl = null;
  let exportMenuEl = null;
  let sortWrapEl = null;
  let sortBtnEl = null;
  let sortMenuEl = null;
  let recursiveRockerEl = null;
  let searchInputEl = null;

  let unsubSuite = null;
  let unwatchZotTheme = null;
  let unsubCart = null;
  let onDocClickMenus = null;
  let scopeEntries = [];
  let scopeSelectValue = "demo";

  const state = {
    theme: "dark",
    _userToggledTheme: false,
    recursive: true,
    currentScope: { kind: "demo" },
    isDemo: true,
    libraryCaps: null,
    corpus: null,
    offlineGraph: null,
    activeProfiles: [],
    taxonomy: null,
    viewPresetId: "interactive",
    columnMode: "slots",
    rowFilter: "all",
    sortMode: "default",
    compactRows: false,
    searchQuery: "",
    fieldOverrides: {},
    selectedCell: null,
    inspectorTabs: [],
    harvestError: "",
  };

  function showToast(msg, ms = 3200) {
    if (!toastEl) return;
    toastEl.textContent = String(msg || "");
    toastEl.classList.remove("is-hidden");
    if (toastEl._t) window.clearTimeout(toastEl._t);
    toastEl._t = window.setTimeout(() => toastEl.classList.add("is-hidden"), ms);
  }

  function getPgz() {
    return (
      (typeof AporiaPipelineGuideZotero !== "undefined" && AporiaPipelineGuideZotero) ||
      (io && io.Zotero && io.Zotero.AporiaPipelineGuideZotero) ||
      (typeof Zotero !== "undefined" && Zotero.AporiaPipelineGuideZotero) ||
      null
    );
  }

  function getPgCore() {
    return (
      (typeof AporiaPipelineGuideCore !== "undefined" && AporiaPipelineGuideCore) ||
      (io && io.Zotero && io.Zotero.AporiaPipelineGuideCore) ||
      null
    );
  }

  function closeFloatingMenus() {
    if (scopeMenuEl) scopeMenuEl.classList.add("is-hidden");
    if (scopeSelectEl) scopeSelectEl.setAttribute("aria-expanded", "false");
    if (viewsMenuEl) viewsMenuEl.classList.add("is-hidden");
    if (exportMenuEl) exportMenuEl.classList.add("is-hidden");
    if (sortMenuEl) sortMenuEl.classList.add("is-hidden");
    if (sortBtnEl) sortBtnEl.setAttribute("aria-expanded", "false");
  }

  function updateSortButtonLabel() {
    if (!sortBtnEl) return;
    const hit = SORT_OPTIONS.find(([val]) => val === state.sortMode) || SORT_OPTIONS[0];
    sortBtnEl.textContent = `${hit[1]} ⌄`;
  }

  function renderSortMenu() {
    if (!sortMenuEl) return;
    clearEl(sortMenuEl);
    for (const [val, lbl, sub] of SORT_OPTIONS) {
      const isAct = state.sortMode === val;
      const item = h("button", { type: "button", cls: `tct-zmat-pop-item${isAct ? " is-active" : ""}` });
      item.appendChild(h("span", { cls: "tct-zmat-pop-title" }, lbl));
      item.appendChild(h("span", { cls: "tct-zmat-pop-sub" }, sub));
      item.addEventListener("click", (ev) => {
        ev.stopPropagation();
        state.sortMode = val;
        updateSortButtonLabel();
        closeFloatingMenus();
        renderMatrixBody();
      });
      sortMenuEl.appendChild(item);
    }
  }

  function syncRecursiveRockerUi() {
    if (!recursiveRockerEl) return;
    const on = Boolean(state.recursive);
    recursiveRockerEl.classList.toggle("is-on", on);
    recursiveRockerEl.setAttribute("aria-pressed", on ? "true" : "false");
    const stEl = recursiveRockerEl.querySelector(".tct-bases-rocker-state");
    if (stEl) stEl.textContent = on ? "ON" : "OFF";
  }

  function applyTheme(nextTheme) {
    state.theme = nextTheme === "light" ? "light" : "dark";
    if (rootEl) rootEl.setAttribute("data-theme", state.theme);
    const docEl = document.documentElement;
    if (docEl) {
      docEl.setAttribute("data-theme", state.theme);
      docEl.setAttribute("data-aa-theme", state.theme);
      docEl.style.background = state.theme === "dark" ? "#05070a" : "#f7f6f1";
      docEl.style.colorScheme = state.theme;
    }
    if (themeBtn) {
      themeBtn.textContent = state.theme === "dark" ? "☀️ Light" : "🌙 Dark";
    }
    mountMatrixBentoLogo(brandLogoHostEl, state.theme, 76, 46);
  }

  function getShareDeliverableId() {
    const scopeSlug = String((state.corpus && state.corpus.scopeLabel) || "zotero-corpus")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "corpus";
    return `zot-l3-matrix::${scopeSlug}::${state.columnMode || "slots"}`;
  }

  function isShareDeliverableStaged(delivId) {
    const pgz = getPgz();
    if (!pgz || typeof pgz.getZoteroShareKitCartStore !== "function") return false;
    try {
      const st = pgz.getZoteroShareKitCartStore(window);
      const items = (st && Array.isArray(st.items)) ? st.items : [];
      return items.some((it) => it && String(it.id || "") === String(delivId));
    } catch (_) {
      return false;
    }
  }

  function buildShell() {
    clearEl(rootEl);
    const pgz = getPgz();

    if (pgz && typeof pgz.recordZoteroWorkspaceNav === "function") {
      pgz.recordZoteroWorkspaceNav(document, "synthesis-matrix", () => {
        if (api && typeof api.openSynthesisMatrixWindow === "function") {
          api.openSynthesisMatrixWindow({ parentWin: window });
        }
      });
    }
    if (pgz && typeof pgz.bindF4DoctorShortcut === "function") {
      pgz.bindF4DoctorShortcut(document, {
        stageId: "l3",
        sourcePluginId: "zotero-taxonomy-constellation@asstrole",
        sourcePluginName: "Synthesis Matrix — Taxonomy Constellation (Zotero)",
      });
    }

    // 1. Unified Workspace Brand Header
    const brandBar = h("div", { cls: "tct-brand-bar" });
    const brandTop = h("div", { cls: "tct-brand-top" });
    const brandLeft = h("div", { cls: "tct-brand-left aa-uhead is-workspace" });
    brandLeft.setAttribute("data-aa-tone", "constellation");

    brandLogoHostEl = h("span", { cls: "tct-logo-graphic aa-uhead-bento" });
    mountMatrixBentoLogo(brandLogoHostEl, state.theme, 76, 46);
    brandLeft.appendChild(brandLogoHostEl);

    const titleEl = h("h2", { cls: "tct-brand-title aa-zws-title aa-uhead-title" }, "Synthesis Matrix");
    brandLeft.appendChild(titleEl);

    let titleStack = null;
    if (pgz && typeof pgz.stackWorkspaceTitleAndStagePill === "function") {
      titleStack = pgz.stackWorkspaceTitleAndStagePill(document, titleEl, "l3", {
        tone: "constellation",
        microLabel: "MATRIX",
        selfTarget: "synthesis-matrix",
        showWorkspaceRow: true,
      });
    }
    lcdHostEl = h("div", { cls: "tct-bases-uhead-telemetry-row" });
    (titleStack || brandLeft).appendChild(lcdHostEl);
    brandTop.appendChild(brandLeft);

    const brandRight = h("div", { cls: "tct-brand-right" });
    themeBtn = h(
      "button",
      { id: "tct-matrix-theme-btn", cls: "tct-btn is-sm", type: "button", title: "Toggle Dark Slate and Light Paper surface" },
      state.theme === "dark" ? "☀️ Light" : "🌙 Dark"
    );
    themeBtn.addEventListener("click", () => {
      state._userToggledTheme = true;
      applyTheme(state.theme === "dark" ? "light" : "dark");
      renderMatrixBody();
    });
    brandRight.appendChild(themeBtn);

    if (pgz && typeof pgz.createBetaBadge === "function") {
      brandRight.appendChild(
        pgz.createBetaBadge(document, {
          stageId: "l3",
          sourcePluginId: "zotero-taxonomy-constellation@asstrole",
          sourcePluginName: "Synthesis Matrix (Zotero)",
        })
      );
    }
    if (pgz && typeof pgz.createCaptureCartButton === "function") {
      brandRight.appendChild(pgz.createCaptureCartButton(document));
    }
    if (pgz && typeof pgz.createDoctorIconButton === "function") {
      brandRight.appendChild(
        pgz.createDoctorIconButton(document, {
          compact: true,
          skipCart: true,
          stageId: "l3",
          sourcePluginId: "zotero-taxonomy-constellation@asstrole",
          sourcePluginName: "Synthesis Matrix (Zotero)",
        })
      );
    }
    if (pgz && typeof pgz.createGuideIconButton === "function") {
      brandRight.appendChild(
        pgz.createGuideIconButton(document, {
          id: "tct-matrix-guide-btn",
          title: "Open 4-Tab Synthesis Matrix Visual Studio Guide",
          onClick: () => {
            if (typeof pgz.openStudioGuideDialog === "function") {
              pgz.openStudioGuideDialog(document, "synthesis-matrix", {
                actions: [
                  {
                    label: "🌌 Constellation Graph Guide",
                    closeOnClick: true,
                    onClick: () => pgz.openStudioGuideDialog(document, "taxonomy-constellation"),
                  },
                ],
              });
            }
          },
        })
      );
    }
    const aaTopSeal = h("button", {
      type: "button",
      cls: "tct-aa-corner-seal",
      title: "Aporia Atelier — Click for L0 → L5 Suite & Active Study menu · Shift+Click for Command Center",
    });
    aaTopSeal.appendChild(
      h("img", {
        src: "chrome://taxonomy-constellation/content/icons/aporia-atelier.svg",
        width: "22",
        height: "22",
        alt: "",
      })
    );
    brandRight.appendChild(aaTopSeal);
    brandTop.appendChild(brandRight);
    brandBar.appendChild(brandTop);
    rootEl.appendChild(brandBar);

    // 2. Top Console Bar (Views ⌄ · Scope Picker · Subcollections · Refresh · Sort · Search)
    const consoleBar = h("div", { cls: "tct-zmat-console-bar" });
    const cLeft = h("div", { cls: "tct-zmat-console-left" });

    viewsWrapEl = h("div", { cls: "tct-zmat-views-wrap" });
    viewsBtnEl = h(
      "button",
      { id: "tct-matrix-views-btn", cls: "tct-zmat-views-btn", type: "button", title: "Switch between the 4 curated Synthesis Matrix view presets" },
      "⊞ Synthesis Matrix (Interactive) ⌄"
    );
    viewsMenuEl = h("div", { id: "tct-matrix-views-menu", cls: "tct-zmat-pop-menu is-hidden", role: "menu" });
    viewsBtnEl.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const willOpen = viewsMenuEl.classList.contains("is-hidden");
      closeFloatingMenus();
      if (willOpen) {
        renderViewsMenu();
        viewsMenuEl.classList.remove("is-hidden");
      }
    });
    viewsWrapEl.append(viewsBtnEl, viewsMenuEl);
    cLeft.appendChild(viewsWrapEl);

    scopePickerWrapEl = h("div", { cls: "tct-scope-picker" });
    scopeSelectEl = h(
      "button",
      {
        id: "tct-matrix-scope-select",
        cls: "tct-select tct-scope-trigger",
        type: "button",
        "aria-haspopup": "listbox",
        "aria-expanded": "false",
        title: "Choose Zotero corpus scope (Demo, Selected Items, Personal/Shared Group Collections, Saved Searches, or Library)",
      }
    );
    updateScopeTriggerLabel("Harvesting Zotero scope…");
    scopeMenuEl = h("div", { id: "tct-matrix-scope-menu", cls: "tct-scope-menu is-hidden", role: "listbox" });
    scopeSelectEl.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const willOpen = scopeMenuEl.classList.contains("is-hidden");
      closeFloatingMenus();
      if (willOpen) {
        populateScopePicker(scopeSelectValue);
        scopeMenuEl.classList.remove("is-hidden");
        scopeSelectEl.setAttribute("aria-expanded", "true");
      }
    });
    scopePickerWrapEl.append(scopeSelectEl, scopeMenuEl);
    cLeft.appendChild(scopePickerWrapEl);

    recursiveRockerEl = h("button", {
      id: "tct-matrix-recursive-cb",
      type: "button",
      cls: `tct-bases-rocker${state.recursive ? " is-on" : ""}`,
      "aria-pressed": state.recursive ? "true" : "false",
      title: "Include subcollections when harvesting a Zotero Collection",
    });
    recursiveRockerEl.appendChild(h("span", { cls: "tct-bases-rocker-led" }));
    recursiveRockerEl.appendChild(h("span", {}, "Subcollections"));
    recursiveRockerEl.appendChild(h("span", { cls: "tct-bases-rocker-state" }, state.recursive ? "ON" : "OFF"));
    recursiveRockerEl.addEventListener("click", () => {
      state.recursive = !state.recursive;
      syncRecursiveRockerUi();
      api.setPref("recursiveSubcollections", state.recursive);
      if (state.currentScope && state.currentScope.kind === "collection") {
        void loadScope(Object.assign({}, state.currentScope, { recursive: state.recursive }));
      }
    });
    cLeft.appendChild(recursiveRockerEl);

    const refreshBtn = h(
      "button",
      { id: "tct-matrix-refresh-btn", cls: "tct-bases-act-btn", type: "button", title: "Re-harvest active Zotero scope offline" },
      "🔄 Refresh"
    );
    refreshBtn.addEventListener("click", () => {
      populateScopePicker(scopeSelectValue);
      if (state.currentScope) {
        void loadScope(Object.assign({}, state.currentScope, { recursive: state.recursive }));
      }
    });
    cLeft.appendChild(refreshBtn);

    const cRight = h("div", { cls: "tct-zmat-console-right" });
    sortWrapEl = h("div", { cls: "tct-zmat-sort-wrap" });
    sortBtnEl = h(
      "button",
      {
        id: "tct-matrix-sort",
        cls: "tct-zmat-sort-btn",
        type: "button",
        "aria-haspopup": "menu",
        "aria-expanded": "false",
        title: "Sort Synthesis Matrix rows",
      }
    );
    updateSortButtonLabel();
    sortMenuEl = h("div", { id: "tct-matrix-sort-menu", cls: "tct-zmat-pop-menu is-hidden", role: "menu" });
    sortBtnEl.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const willOpen = sortMenuEl.classList.contains("is-hidden");
      closeFloatingMenus();
      if (willOpen) {
        renderSortMenu();
        sortMenuEl.classList.remove("is-hidden");
        sortBtnEl.setAttribute("aria-expanded", "true");
      }
    });
    sortWrapEl.append(sortBtnEl, sortMenuEl);
    cRight.appendChild(sortWrapEl);

    searchInputEl = h("input", {
      id: "tct-matrix-search",
      type: "search",
      cls: "tct-zmat-search",
      placeholder: "Filter titles, @keys, tags…",
    });
    searchInputEl.addEventListener("input", () => {
      state.searchQuery = String(searchInputEl.value || "").trim().toLowerCase();
      renderMatrixBody();
    });
    cRight.appendChild(searchInputEl);

    consoleBar.append(cLeft, cRight);
    scrollHostEl = h("div", { id: "tct-matrix-scroll", cls: "tct-matrix-scroll" });
    rootEl.append(consoleBar, scrollHostEl);

    toastEl = h("div", { id: "tct-matrix-toast", cls: "tct-status-toast is-hidden" });
    rootEl.appendChild(toastEl);

    if (onDocClickMenus) document.removeEventListener("click", onDocClickMenus);
    onDocClickMenus = (ev) => {
      const t = ev && ev.target;
      if (scopePickerWrapEl && scopePickerWrapEl.contains(t)) return;
      if (viewsWrapEl && viewsWrapEl.contains(t)) return;
      if (exportWrapEl && exportWrapEl.contains(t)) return;
      if (sortWrapEl && sortWrapEl.contains(t)) return;
      closeFloatingMenus();
    };
    document.addEventListener("click", onDocClickMenus);
  }

  function renderViewsMenu() {
    if (!viewsMenuEl) return;
    clearEl(viewsMenuEl);
    for (const vp of VIEW_PRESETS) {
      const isAct = state.viewPresetId === vp.id;
      const item = h("button", { type: "button", cls: `tct-zmat-pop-item${isAct ? " is-active" : ""}` });
      item.appendChild(h("span", { cls: "tct-zmat-pop-title" }, `⊞ ${vp.label}`));
      item.appendChild(h("span", { cls: "tct-zmat-pop-sub" }, vp.sub));
      item.addEventListener("click", (ev) => {
        ev.stopPropagation();
        state.viewPresetId = vp.id;
        state.columnMode = vp.columnMode;
        state.rowFilter = vp.rowFilter;
        state.sortMode = vp.sortMode;
        updateSortButtonLabel();
        closeFloatingMenus();
        renderMatrixBody();
      });
      viewsMenuEl.appendChild(item);
    }
  }

  function updateScopeTriggerLabel(labelText) {
    if (!scopeSelectEl) return;
    clearEl(scopeSelectEl);
    scopeSelectEl.appendChild(h("span", { cls: "tct-scope-trigger-text" }, String(labelText || "Choose scope…")));
    scopeSelectEl.appendChild(h("span", { cls: "tct-scope-caret" }, "▾"));
  }

  function populateScopePicker(preserveValue = "") {
    if (!scopeSelectEl || !scopeMenuEl || !api) return;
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
        closeFloatingMenus();
        const sc = Object.assign({}, scope);
        if (sc.kind === "collection") sc.recursive = state.recursive;
        void loadScope(sc);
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
    if ((!cols.length && typeof api.listCollectionsAsync === "function") || (!searches.length && typeof api.listSavedSearchesAsync === "function")) {
      Promise.all([
        !cols.length && typeof api.listCollectionsAsync === "function" ? api.listCollectionsAsync() : Promise.resolve([]),
        !searches.length && typeof api.listSavedSearchesAsync === "function" ? api.listSavedSearchesAsync() : Promise.resolve([]),
      ])
        .then(([asyncCols, asyncSearches]) => {
          for (const c of Array.isArray(asyncCols) ? asyncCols : []) {
            if (!scopeEntries.some((e) => e.id === `col:${c.id}`)) {
              addEntry(`col:${c.id}`, `📁 Collection: ${c.name}`, { kind: "collection", collectionID: c.id, recursive: state.recursive });
            }
          }
          for (const s of Array.isArray(asyncSearches) ? asyncSearches : []) {
            if (!scopeEntries.some((e) => e.id === `search:${s.id}`)) {
              addEntry(`search:${s.id}`, `🔎 Saved Search: ${s.name}`, { kind: "saved-search", searchID: s.id });
            }
          }
        })
        .catch(() => {});
    }
  }

  async function loadScope(scopeReq) {
    if (!api || !Core) return;
    const req = scopeReq && typeof scopeReq === "object" ? scopeReq : { kind: "demo" };
    state.currentScope = req;
    state.harvestError = "";
    try {
      const bundle = await api.harvestScope(req);
      state.isDemo = Boolean(bundle && bundle.isDemo);
      state.corpus = bundle.corpus;
      state.offlineGraph = bundle.offlineGraph;
      state.activeProfiles = Array.isArray(bundle.activeProfiles) ? bundle.activeProfiles : api.getActiveResearchObjectives();
      state.taxonomy = bundle.taxonomy || api.resolveTaxonomy();
      const firstLibId =
        !state.isDemo &&
        state.corpus &&
        Array.isArray(state.corpus.sources) &&
        state.corpus.sources[0] &&
        state.corpus.sources[0].zotero &&
        Number(state.corpus.sources[0].zotero.libraryId);
      state.libraryCaps = typeof api.inspectZoteroLibraryCapabilities === "function"
        ? api.inspectZoteroLibraryCapabilities(firstLibId || null)
        : null;
      state.selectedCell = null;
      state.inspectorTabs = [];
      if (state.isDemo) {
        scopeSelectValue = "demo";
        updateScopeTriggerLabel("🧪 60-Second CC-BY Demo Corpus (8 Papers)");
      } else if (req.kind === "collection" && (req.collectionID != null || (req.collection && req.collection.id != null))) {
        const cid = req.collectionID != null ? req.collectionID : req.collection.id;
        scopeSelectValue = `col:${cid}`;
        updateScopeTriggerLabel(`📂 ${(state.corpus && state.corpus.scopeLabel) || "Collection"}`);
      } else if (state.corpus && state.corpus.scopeLabel) {
        updateScopeTriggerLabel(`📂 ${state.corpus.scopeLabel}`);
      }
      if (typeof api.cacheConstellationBundle === "function") {
        api.cacheConstellationBundle(bundle);
      }
      renderMatrixBody();
    } catch (err) {
      const errMsg = String((err && err.message) || err || "Unknown harvest error");
      state.harvestError = errMsg;
      if (!state.corpus) {
        const fallbackScopeName =
          (req && req.collection && req.collection.name) ||
          (req && req.label) ||
          (req && req.kind) ||
          "Scope";
        updateScopeTriggerLabel(`⚠️ ${fallbackScopeName}`);
      }
      showToast(`Could not harvest scope: ${errMsg}`, 4500);
      renderMatrixBody();
    }
  }

  function selectOrToggleInspectorCell(tabSpec) {
    if (!tabSpec || !tabSpec.filePath || !tabSpec.colKey) return;
    const tabId = `${tabSpec.filePath}::${tabSpec.colKey}`;
    const curId = state.selectedCell ? `${state.selectedCell.filePath}::${state.selectedCell.colKey}` : "";
    const existingIdx = state.inspectorTabs.findIndex((t) => `${t.filePath}::${t.colKey}` === tabId);
    if (curId === tabId && existingIdx >= 0) {
      state.inspectorTabs.splice(existingIdx, 1);
      state.selectedCell = state.inspectorTabs.length ? state.inspectorTabs[state.inspectorTabs.length - 1] : null;
      return;
    }
    if (existingIdx >= 0) {
      state.inspectorTabs[existingIdx] = tabSpec;
      state.selectedCell = state.inspectorTabs[existingIdx];
      return;
    }
    state.inspectorTabs.push(tabSpec);
    if (state.inspectorTabs.length > 6) state.inspectorTabs.shift();
    state.selectedCell = tabSpec;
  }

  function findSourceById(sourceId) {
    if (!sourceId || !state.corpus || !Array.isArray(state.corpus.sources)) return null;
    return state.corpus.sources.find((s) => s && s.sourceId === sourceId) || null;
  }

  async function handleCycleField(row, fieldKey, currentVal) {
    const pgCore = getPgCore();
    const propMap = pgCore && typeof pgCore.getActiveFrontmatterPropertyMap === "function"
      ? pgCore.getActiveFrontmatterPropertyMap()
      : null;
    const src = findSourceById(row.sourceId);
    const nextVal = Core.nextMatrixFieldCycleValue(fieldKey, currentVal, { propertyMap: propMap });
    const normKind = fieldKey === "prisma_status"
      ? "prismaStatus"
      : String(fieldKey).toLowerCase().includes("stance")
      ? "stance"
      : "readingTier";

    if (!state.isDemo && src && typeof api.cycleSourceMatrixFieldTag === "function") {
      try {
        const res = await api.cycleSourceMatrixFieldTag(src, fieldKey, currentVal);
        if (res && res.persisted) {
          if (state.fieldOverrides[row.sourceId]) {
            delete state.fieldOverrides[row.sourceId][normKind];
          }
          showToast(
            res.tag
              ? `Saved Zotero tag ${res.tag} on ${src.displayAuthorYear || row.title}`
              : `Cleared ${normKind} tag on ${src.displayAuthorYear || row.title}`
          );
          renderMatrixBody();
          return;
        }
      } catch (_) {}
    }

    if (!state.fieldOverrides[row.sourceId]) state.fieldOverrides[row.sourceId] = {};
    state.fieldOverrides[row.sourceId][normKind] = nextVal;
    const tagPreview = Core.matrixFieldValueToZoteroTag(fieldKey, nextVal, { propertyMap: propMap });
    showToast(
      state.isDemo
        ? `Demo preview: ${row.displayAuthorYear || row.title} → ${nextVal || "Unset"}${tagPreview ? ` (${tagPreview})` : ""}`
        : `Updated in session (read-only library): ${nextVal || "Unset"}`
    );
    renderMatrixBody();
  }

  function renderLcdHeaderStrip(summary) {
    if (!lcdHostEl) return;
    clearEl(lcdHostEl);
    const strip = h("div", { cls: "tct-bases-lcd-strip" });
    const mkLcd = (val, lbl, cls = "", tip = "") => {
      const cell = h("span", { cls: `tct-bases-lcd-cell${cls ? ` ${cls}` : ""}`, title: tip });
      cell.appendChild(h("span", { cls: "tct-bases-stat-val" }, String(val)));
      cell.appendChild(h("span", { cls: "tct-bases-stat-lbl" }, lbl));
      strip.appendChild(cell);
    };
    mkLcd(summary.totalPapers || 0, summary.totalPapers === 1 ? "SOURCE" : "SOURCES", "", "Zotero works in active scope");
    mkLcd(summary.totalCoded || 0, "CODED", "is-violet", "Total taxonomy-coded verbatim highlights & note passages");
    mkLcd(`${summary.codedSourcesCount || 0}/${summary.totalPapers || 0}`, "ACTIVE", (summary.codedSourcesCount || 0) > 0 ? "is-cyan" : "", "Sources containing at least 1 taxonomy-coded passage");
    if ((summary.clusterCount || 0) > 0) {
      mkLcd(summary.clusterCount, summary.clusterCount === 1 ? "CLUSTER" : "CLUSTERS", "", "Louvain thematic clusters detected offline");
    }
    if ((summary.retractedCount || 0) > 0) {
      mkLcd(summary.retractedCount, "RETRACTED", "tct-bases-shield-bad", "Layer 4 Citation Provenance: Retracted source warning");
    } else if ((summary.passCount || 0) > 0) {
      mkLcd(summary.passCount, "L4 VERIFIED", "is-emerald", "Layer 4 Citation Provenance: Verified sources");
    }
    const modeBadge = state.isDemo
      ? "DEMO CORPUS"
      : (state.libraryCaps && state.libraryCaps.badgeLabel)
      ? String(state.libraryCaps.badgeLabel).replace(/^[^\w]+/, "").trim().toUpperCase()
      : "PERSONAL RW";
    mkLcd(modeBadge, "", state.isDemo ? "" : "is-emerald", state.isDemo ? "Viewing 8-paper CC-BY Starter Demo Corpus" : "Zotero library capability status");
    lcdHostEl.appendChild(strip);
  }

  function renderMatrixBody() {
    if (!scrollHostEl || !Core) return;
    clearEl(scrollHostEl);
    rootEl.classList.toggle("is-compact", Boolean(state.compactRows));

    const activePreset = VIEW_PRESETS.find((v) => v.id === state.viewPresetId) || VIEW_PRESETS[0];
    if (viewsBtnEl) {
      viewsBtnEl.textContent = `⊞ ${activePreset.label} ⌄`;
    }

    if (!state.corpus) {
      const emptyCard = h("div", { cls: "tct-bases-empty-card" });
      emptyCard.appendChild(
        h(
          "span",
          { cls: "tct-bases-empty-txt" },
          state.harvestError
            ? `Could not harvest Zotero scope (${state.harvestError}). Choose another collection above or load the 8-Paper Starter Demo Corpus.`
            : "Harvesting Zotero corpus…"
        )
      );
      if (state.harvestError) {
        const demoBtn = h("button", { type: "button", cls: "tct-bases-act-btn is-violet" }, "🧪 Load 8-Paper Demo Corpus");
        demoBtn.addEventListener("click", () => void loadScope({ kind: "demo" }));
        emptyCard.appendChild(demoBtn);
      }
      scrollHostEl.appendChild(emptyCard);
      return;
    }

    const pgCore = getPgCore();
    const propMap = pgCore && typeof pgCore.getActiveFrontmatterPropertyMap === "function"
      ? pgCore.getActiveFrontmatterPropertyMap()
      : null;
    const slots = (state.taxonomy && Array.isArray(state.taxonomy.slots) && state.taxonomy.slots.length)
      ? state.taxonomy.slots
      : Core.DEFAULT_SLOTS;
    const auditByKey = typeof api.getCitationProvenanceAuditMap === "function" ? api.getCitationProvenanceAuditMap() : {};

    const rawRows = Core.buildSynthesisMatrixRowsFromCorpus(state.corpus, state.offlineGraph, {
      propertyMap: propMap,
      fieldOverrides: state.fieldOverrides,
      auditByKey,
      searchQuery: state.searchQuery,
    });

    let model = Core.buildBasesSynthesisMatrixModel(rawRows, {
      columnMode: state.columnMode,
      rowFilter: state.rowFilter,
      sortMode: state.sortMode,
      slots,
      objectives: state.activeProfiles,
      propertyMap: propMap,
    });
    let emptyPresetFallback = false;
    if (!model.rows.length && rawRows.length > 0 && state.rowFilter === "gaps_mavericks" && state.viewPresetId === "gaps") {
      emptyPresetFallback = true;
      model = Core.buildBasesSynthesisMatrixModel(rawRows, {
        columnMode: state.columnMode,
        rowFilter: "all",
        sortMode: state.sortMode,
        slots,
        objectives: state.activeProfiles,
        propertyMap: propMap,
      });
    }

    const s = model.summary;
    const codedSourcesCount = s.codedSourcesCount || 0;
    const scopeLabel = (state.corpus && state.corpus.scopeLabel) || "Zotero Synthesis Matrix";
    renderLcdHeaderStrip(s);

    // 1. Avionics Synthesis Readiness Telemetry Deck
    if (rawRows.length > 0) {
      const deck = h("div", { cls: "tct-bases-telemetry-deck" });
      const deckMain = h("div", { cls: "tct-bases-telemetry-main" });
      const gaugeWell = h("div", {
        cls: "tct-bases-gauge-well",
        title: `Synthesis Coverage: ${codedSourcesCount} of ${s.totalPapers} sources contain coded passages (${s.totalCoded} total passages)`,
      });
      if (typeof Core.renderSynthesisMatrixReadinessGaugeSVG === "function") {
        appendSafeSvg(gaugeWell, Core.renderSynthesisMatrixReadinessGaugeSVG(s, { theme: state.theme }));
      }
      deckMain.appendChild(gaugeWell);

      const lampGrid = h("div", { cls: "tct-bases-annunciator-grid" });
      const toggleRowFilter = (targetFilter, targetMode = "") => {
        if (targetMode && state.columnMode !== targetMode) {
          state.columnMode = targetMode;
          state.rowFilter = targetFilter;
        } else {
          state.rowFilter = state.rowFilter === targetFilter ? "all" : targetFilter;
        }
        renderMatrixBody();
      };

      const lamps = [
        {
          id: "coded",
          kicker: "CORPUS SOURCES",
          val: `${codedSourcesCount} / ${s.totalPapers} Coded`,
          tone: codedSourcesCount === s.totalPapers && s.totalPapers > 0 ? "emerald" : "cyan",
          active: state.rowFilter === "coded",
          tip: `Filter to ${codedSourcesCount} coded sources (hide ${s.uncodedNotesCount} uncoded items)`,
          onClick: () => toggleRowFilter("coded"),
        },
        {
          id: "passages",
          kicker: "CODED PASSAGES",
          val: `${s.totalCoded} Verbatim`,
          tone: "violet",
          active: state.columnMode === "slots" && state.rowFilter === "all",
          tip: "Switch to 9-Slot Chromatic Matrix across all sources",
          onClick: () => {
            state.columnMode = "slots";
            state.rowFilter = "all";
            renderMatrixBody();
          },
        },
        {
          id: "clusters",
          kicker: "THEMATIC CLUSTERS",
          val: s.clusterCount > 0 ? `${s.clusterCount} Louvain` : "0 Clusters",
          tone: s.clusterCount > 0 ? "cyan" : "slate",
          active: state.columnMode === "properties",
          tip: "Inspect Louvain thematic clusters, study designs, sample sizes & mavericks",
          onClick: () => {
            state.columnMode = "properties";
            renderMatrixBody();
          },
        },
        {
          id: "frontiers",
          kicker: "GAPS & MAVERICKS",
          val: `${s.frontierCount} Frontier${s.frontierCount === 1 ? "" : "s"} · ${s.maverickCount} Mav`,
          tone: s.frontierCount > 0 ? "fuchsia" : "slate",
          active: state.columnMode === "gaps" || state.rowFilter === "gaps_mavericks",
          tip: "Switch to Open Knowledge Gaps & Mavericks frontier lens",
          onClick: () => toggleRowFilter("gaps_mavericks", "gaps"),
        },
        {
          id: "stance",
          kicker: "EPISTEMIC STANCE",
          val: `${s.supportingCount} Sup · ${s.contrastingCount} Con`,
          tone: s.contrastingCount > 0 ? "amber" : s.supportingCount > 0 ? "emerald" : "slate",
          active: state.rowFilter === "stance",
          tip: "Filter to sources with an assigned Supporting / Contrasting / Methodological stance (#stance/*)",
          onClick: () => toggleRowFilter("stance"),
        },
        {
          id: "audit",
          kicker: "L4 PROVENANCE",
          val: s.retractedCount > 0 ? `${s.retractedCount} Retracted` : s.warnCount > 0 ? `${s.warnCount} Review` : `${s.passCount} Verified`,
          tone: s.retractedCount > 0 ? "crimson" : s.warnCount > 0 ? "amber" : s.passCount > 0 ? "emerald" : "slate",
          active: state.rowFilter === "audited",
          tip: "Filter to sources audited by Layer 4 Citation Provenance",
          onClick: () => toggleRowFilter("audited"),
        },
      ];

      for (const lp of lamps) {
        const btn = h("button", {
          type: "button",
          cls: `tct-bases-lamp is-tone-${lp.tone}${lp.active ? " is-active" : ""}`,
          "aria-pressed": lp.active ? "true" : "false",
          title: lp.tip,
        });
        const top = h("div", { cls: "tct-bases-lamp-top" });
        top.appendChild(h("span", { cls: "tct-bases-lamp-led" }));
        top.appendChild(h("span", { cls: "tct-bases-lamp-kicker" }, lp.kicker));
        btn.appendChild(top);
        btn.appendChild(h("div", { cls: "tct-bases-lamp-val" }, lp.val));
        btn.addEventListener("click", lp.onClick);
        lampGrid.appendChild(btn);
      }
      deckMain.appendChild(lampGrid);
      deck.appendChild(deckMain);

      const isNearWhiteHex = (hx) => {
        const clean = String(hx || "").replace(/^#/, "");
        if (clean.length !== 6) return false;
        const r = parseInt(clean.slice(0, 2), 16);
        const g = parseInt(clean.slice(2, 4), 16);
        const b = parseInt(clean.slice(4, 6), 16);
        return r >= 235 && g >= 235 && b >= 235;
      };

      if (s.totalCoded > 0) {
        const specRow = h("div", { cls: "tct-bases-spectrum-row" });
        const bar = h("div", { cls: "tct-bases-spectrum-bar" });
        const chips = h("div", { cls: "tct-bases-spectrum-chips" });
        for (const sl of slots) {
          const sk = String(sl.num);
          const cnt = Number((s.slotTotals && s.slotTotals[sk]) || 0);
          if (cnt <= 0) continue;
          const hex = Core.validHex(sl.hex, "#a78bfa");
          const seg = h("span", {
            cls: `tct-bases-spectrum-seg${isNearWhiteHex(hex) ? " is-near-white" : ""}`,
            title: `S${sk} · ${sl.name}: ${cnt} passage${cnt === 1 ? "" : "s"}`,
          });
          seg.style.setProperty("--tct-seg-grow", String(cnt));
          seg.style.setProperty("--tct-seg-color", hex);
          bar.appendChild(seg);

          const filterKey = `slot:${sk}`;
          const isChipAct = state.rowFilter === filterKey;
          const chip = h("button", {
            type: "button",
            cls: `tct-bases-slot-filter-chip${isChipAct ? " is-active" : ""}`,
            title: `S${sk} · ${sl.name} (${cnt} passages) — Click to ${isChipAct ? "clear slot filter" : "filter sources with this slot"}`,
          });
          chip.style.setProperty("--tct-chip-accent", hex);
          appendDot(chip, hex);
          chip.appendChild(h("span", {}, `S${sk}`));
          chip.appendChild(h("span", { cls: "tct-bases-slot-filter-cnt" }, String(cnt)));
          chip.addEventListener("click", () => {
            state.rowFilter = isChipAct ? "all" : filterKey;
            renderMatrixBody();
          });
          chips.appendChild(chip);
        }
        specRow.append(bar, chips);
        deck.appendChild(specRow);
      }
      scrollHostEl.appendChild(deck);
    }

    // 2. De-Pilled Matrix Lens & Action Deck
    const lensBar = h("div", { cls: "tct-bases-lens-bar" });
    const lensLeft = h("div", { cls: "tct-bases-lens-left" });
    lensLeft.appendChild(h("span", { cls: "tct-bases-engraved-kicker" }, "MATRIX LENS"));

    const modeTabs = h("div", { cls: "tct-bases-underline-tabs", role: "tablist" });
    for (const [mId, mLbl, mTip] of [
      ["slots", "9 Slots", "9-Slot Chromatic Matrix — passages grouped across your 9 taxonomy slots"],
      ["objectives", `Objectives (${state.activeProfiles.length})`, "Active Research Objectives — keyword & lens coverage per paper"],
      ["properties", "Synthesis Dossier", "All Corpus Sources — thematic clusters, study designs, sample N, gaps & L4 audit"],
      ["gaps", "Gaps & Mavericks", "Frontier Lens — Slot-7 open knowledge gaps, structural mavericks & dissenting stances"],
      ["methodology", "Methodology", "Methodological Breakdown — study design classes, sample sizes, Methods (S6) & cautions"],
    ]) {
      const isAct = model.columnMode === mId;
      const b = h(
        "button",
        {
          type: "button",
          role: "tab",
          "aria-selected": isAct ? "true" : "false",
          cls: `tct-bases-tab-btn${isAct ? " is-active" : ""}`,
          title: mTip,
        },
        mLbl
      );
      b.addEventListener("click", () => {
        state.columnMode = mId;
        if (mId === "gaps" && state.rowFilter === "all") state.rowFilter = "gaps_mavericks";
        else if (mId !== "gaps" && state.rowFilter === "gaps_mavericks") state.rowFilter = "all";
        renderMatrixBody();
      });
      modeTabs.appendChild(b);
    }
    lensLeft.appendChild(modeTabs);

    if (s.uncodedNotesCount > 0 && codedSourcesCount > 0) {
      const codedOnlyOn = state.rowFilter === "coded";
      const rocker = h("button", {
        type: "button",
        cls: `tct-bases-rocker${codedOnlyOn ? " is-on" : ""}`,
        "aria-pressed": codedOnlyOn ? "true" : "false",
        title: codedOnlyOn
          ? `Showing ${codedSourcesCount} coded works (hiding ${s.uncodedNotesCount} uncoded items) — Click to show all ${s.totalPapers}`
          : `Hide ${s.uncodedNotesCount} uncoded items and focus on ${codedSourcesCount} coded works`,
      });
      rocker.appendChild(h("span", { cls: "tct-bases-rocker-led" }));
      rocker.appendChild(h("span", {}, `Coded (${codedSourcesCount})`));
      rocker.appendChild(h("span", { cls: "tct-bases-rocker-state" }, codedOnlyOn ? "ON" : "OFF"));
      rocker.addEventListener("click", () => {
        state.rowFilter = codedOnlyOn ? "all" : "coded";
        renderMatrixBody();
      });
      lensLeft.appendChild(rocker);
    }
    lensBar.appendChild(lensLeft);

    const acts = h("div", { cls: "tct-bases-actions" });
    const denseBtn = h(
      "button",
      {
        type: "button",
        cls: `tct-bases-icon-btn${state.compactRows ? " is-active" : ""}`,
        title: state.compactRows ? "Switch to comfortable row spacing" : "Switch to compact row spacing",
      },
      "≡"
    );
    denseBtn.addEventListener("click", () => {
      state.compactRows = !state.compactRows;
      renderMatrixBody();
    });
    acts.appendChild(denseBtn);

    // 2-Way Latched Emerald Mode-1 Colleague Share Kit Toggle
    const delivId = getShareDeliverableId();
    const stagedNow = isShareDeliverableStaged(delivId);
    const shareBtn = h(
      "button",
      {
        id: "tct-matrix-share-btn",
        type: "button",
        cls: `tct-bases-act-btn aa-share-toggle-btn${stagedNow ? " is-loaded-toggle" : ""}`,
        "aria-pressed": stagedNow ? "true" : "false",
        title: stagedNow
          ? "Loaded in Colleague Share Kit (Mode 1) — Click again to unload from cart"
          : "Stage IRB-scrubbed Synthesis Matrix (.md) into Colleague Share Kit (Mode 1)",
      },
      stagedNow ? "✓ Share Kit" : "🎁 + Share Kit"
    );
    shareBtn.addEventListener("click", (ev) => {
      const pgz = getPgz();
      if (!pgz) return;
      if (isShareDeliverableStaged(delivId)) {
        if (ev && ev.shiftKey && typeof pgz.openZoteroCaptureCartDrawer === "function") {
          pgz.openZoteroCaptureCartDrawer(document, { compartment: "share", stageId: "l3" });
          return;
        }
        if (typeof pgz.unstageZoteroShareKitAssets === "function") {
          pgz.unstageZoteroShareKitAssets(window, [delivId]);
        }
        showToast("Unloaded Synthesis Matrix table from Colleague Share Kit.");
        renderMatrixBody();
        return;
      }
      const mdOut = Core.formatSynthesisMatrixShareMarkdown(model, { scopeLabel });
      const slugMode = String(model.columnMode || "slots").replace(/[^a-z0-9_-]+/gi, "-");
      const safeBase = String(scopeLabel || "Synthesis_Matrix").replace(/[^a-zA-Z0-9_-]+/g, "_");
      if (typeof pgz.stageZoteroShareKitAssets === "function") {
        const res = pgz.stageZoteroShareKitAssets(
          window,
          [
            {
              id: delivId,
              title: `${scopeLabel} (${model.columnMode})`,
              fileName: `${safeBase}_${slugMode}.md`,
              ext: ".md",
              stageId: "l3",
              collection: "L3 Synthesis Matrix",
              content: mdOut,
            },
          ],
          { openCartDrawer: Boolean(ev && ev.shiftKey), doc: document }
        );
        if (res && res.ok) {
          showToast("🎁 Staged Synthesis Matrix (.md) into Colleague Share Kit!");
        }
      }
      renderMatrixBody();
    });
    acts.appendChild(shareBtn);

    const openConBtn = h(
      "button",
      {
        id: "tct-matrix-open-constellation-btn",
        type: "button",
        cls: "tct-bases-act-btn is-violet",
        title: "Open interactive Taxonomy Constellation graph for this exact Zotero scope",
      },
      "✨ Constellation"
    );
    openConBtn.addEventListener("click", () => {
      if (api && typeof api.openConstellationWindow === "function") {
        api.openConstellationWindow({ scope: state.currentScope, parentWin: window });
      }
    });
    acts.appendChild(openConBtn);

    const saveNoteBtn = h(
      "button",
      {
        id: "tct-matrix-save-note-btn",
        type: "button",
        cls: "tct-bases-act-btn",
        title: "Save this Synthesis Matrix view as a formatted Zotero standalone report note",
      },
      "📝 Zotero Note"
    );
    saveNoteBtn.addEventListener("click", async () => {
      if (!api || typeof api.saveSynthesisMatrixAsZoteroNote !== "function") return;
      try {
        await api.saveSynthesisMatrixAsZoteroNote(model, { scopeLabel, win: window });
        showToast("Saved Synthesis Matrix Note to Zotero!");
      } catch (err) {
        showToast(`Could not save Zotero note: ${(err && err.message) || err}`);
      }
    });
    acts.appendChild(saveNoteBtn);

    exportWrapEl = h("div", { cls: "tct-zmat-export-wrap" });
    const expBtn = h(
      "button",
      {
        id: "tct-matrix-export-btn",
        type: "button",
        cls: "tct-bases-act-btn",
        title: "Export Synthesis Matrix as Markdown (.md), Spreadsheet (.csv), or Obsidian Base (.base)",
      },
      "💾 Export ▾"
    );
    exportMenuEl = h("div", { cls: "tct-zmat-pop-menu is-hidden", role: "menu" });
    for (const [eKind, eTitle, eSub] of [
      ["matrix-md", "📄 Synthesis Matrix (.md)", "Active lens table with telemetry & citations"],
      ["matrix-csv", "📊 Full Corpus Matrix (.csv)", "UTF-8 BOM spreadsheet for R, SPSS, Excel & Python"],
      ["obsidian-base", "🟣 Obsidian Base (.base)", "4-view Synthesis_Matrix.base YAML for Obsidian Desktop"],
    ]) {
      const ei = h("button", { type: "button", cls: "tct-zmat-pop-item" });
      ei.appendChild(h("span", { cls: "tct-zmat-pop-title" }, eTitle));
      ei.appendChild(h("span", { cls: "tct-zmat-pop-sub" }, eSub));
      ei.addEventListener("click", async (ev) => {
        ev.stopPropagation();
        closeFloatingMenus();
        if (api && typeof api.exportSynthesisMatrixViaPicker === "function") {
          const saved = await api.exportSynthesisMatrixViaPicker(eKind, {
            model,
            corpus: state.corpus,
            offlineGraph: state.offlineGraph,
            activeProfiles: state.activeProfiles,
            scopeLabel,
            win: window,
          });
          if (saved) showToast(`Saved ${saved}`);
        }
      });
      exportMenuEl.appendChild(ei);
    }
    expBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const willOpen = exportMenuEl.classList.contains("is-hidden");
      closeFloatingMenus();
      if (willOpen) exportMenuEl.classList.remove("is-hidden");
    });
    exportWrapEl.append(expBtn, exportMenuEl);
    acts.appendChild(exportWrapEl);

    lensBar.appendChild(acts);
    scrollHostEl.appendChild(lensBar);

    // 3. Methodological Distribution Strip (in Methodology lens)
    if (model.columnMode === "methodology" && s.designCounts && Object.keys(s.designCounts).length > 0) {
      const mStrip = h("div", { cls: "tct-bases-method-strip" });
      mStrip.appendChild(h("span", { cls: "tct-bases-engraved-kicker" }, "STUDY DESIGNS"));
      const mChips = h("div", { cls: "tct-bases-method-chips" });
      const ordered = Object.entries(s.designCounts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      for (const [dKey, dCnt] of ordered) {
        const dMeta = Core.formatStudyDesignMeta(dKey === "unclassified" ? "" : dKey);
        const tok = `design:${dKey}`;
        const isAct = state.rowFilter === tok;
        const db = h(
          "button",
          {
            type: "button",
            cls: `tct-bases-design-chip${isAct ? " is-active" : ""}`,
            title: `${dMeta.fullLabel}: ${dCnt} source${dCnt === 1 ? "" : "s"} — Click to ${isAct ? "show all designs" : "filter"}`,
          },
          `${dMeta.label} (${dCnt})`
        );
        db.addEventListener("click", () => {
          state.rowFilter = isAct ? "all" : tok;
          renderMatrixBody();
        });
        mChips.appendChild(db);
      }
      mStrip.appendChild(mChips);
      scrollHostEl.appendChild(mStrip);
    }

    if (emptyPresetFallback) {
      scrollHostEl.appendChild(
        h(
          "div",
          { cls: "tct-bases-empty-card" },
          h("span", { cls: "tct-bases-empty-txt" }, "0 unresolved Slot-7 Knowledge Gaps or structural Mavericks detected in this scope — showing all sources below.")
        )
      );
    }

    if (!model.rows.length) {
      const emptyCard = h("div", { cls: "tct-bases-empty-card" });
      emptyCard.appendChild(
        h(
          "span",
          { cls: "tct-bases-empty-txt" },
          rawRows.length > 0
            ? `No sources match active filter (${state.rowFilter}).`
            : state.searchQuery
            ? `No sources match search "${state.searchQuery}".`
            : "No coded items found in this Zotero scope. Select items with PDF highlights or load the 8-Paper Starter Demo Corpus."
        )
      );
      if (rawRows.length > 0 && state.rowFilter !== "all") {
        const rst = h("button", { type: "button", cls: "tct-bases-act-btn is-violet" }, `Show All ${rawRows.length} Sources`);
        rst.addEventListener("click", () => {
          state.rowFilter = "all";
          renderMatrixBody();
        });
        emptyCard.appendChild(rst);
      } else if (!state.isDemo && !state.searchQuery) {
        const demoBtn = h("button", { type: "button", cls: "tct-bases-act-btn is-violet" }, "🧪 Load 8-Paper Demo Corpus");
        demoBtn.addEventListener("click", () => void loadScope({ kind: "demo" }));
        emptyCard.appendChild(demoBtn);
      }
      scrollHostEl.appendChild(emptyCard);
      return;
    }

    // 4. Synthesis Matrix Table
    const tableWrap = h("div", { cls: "tct-bases-table-wrap" });
    const table = h("table", { cls: "tct-bases-table" });
    const thead = h("thead");
    const htr = h("tr");
    htr.appendChild(h("th", { cls: "tct-bases-col-paper" }, "Paper / Source"));
    htr.appendChild(h("th", { cls: "tct-bases-col-cycle", title: "Reading Tier (#tier/full-read, #tier/targeted-skim, #tier/parked) — Click any cell to cycle" }, "Tier"));
    htr.appendChild(h("th", { cls: "tct-bases-col-cycle", title: "PRISMA Screening Status (#prisma/included, #prisma/screening, #prisma/excluded) — Click any cell to cycle" }, "PRISMA"));
    htr.appendChild(h("th", { cls: "tct-bases-col-cycle", title: "Epistemic Stance (#stance/supporting, #stance/contrasting, #stance/methodological, #stance/neutral) — Click any cell to cycle" }, "Stance"));

    for (const col of model.columns) {
      const isWide = col.kind === "gap_excerpt";
      const th = h("th", { cls: `tct-bases-col-dyn${isWide ? " is-wide-excerpt" : ""}`, title: `${col.label} — ${col.fullLabel}` });
      const chip = h("span", { cls: `tct-bases-th-chip${col.hex ? " has-swatch" : ""}` });
      if (col.hex) {
        const cHex = Core.validHex(col.hex, "#a78bfa");
        chip.style.setProperty("--tct-col-accent", cHex);
        appendDot(chip, cHex);
      }
      chip.appendChild(h("span", { cls: "tct-bases-th-lbl" }, col.label));
      th.appendChild(chip);
      htr.appendChild(th);
    }
    thead.appendChild(htr);
    table.appendChild(thead);

    const tbody = h("tbody");
    const maxHeat = Math.max(1, Number(s.maxCellCount || 1));
    const tierCycleKey = (pgCore && pgCore.resolveFrontmatterKey && pgCore.resolveFrontmatterKey("readingTier")) || "reading_tier";
    const stanceCycleKey = (pgCore && pgCore.resolveFrontmatterKey && pgCore.resolveFrontmatterKey("stance")) || "stance";

    for (const row of model.rows) {
      const src = findSourceById(row.sourceId);
      const isRowSelected = Boolean(state.selectedCell && state.selectedCell.filePath === row.filePath);
      const trCls = [
        isRowSelected ? "is-selected-row" : "",
        row.isMaverick ? "is-maverick-row" : "",
        !row.isLiteratureOrCoded ? "is-uncoded-row" : "",
      ].filter(Boolean).join(" ");
      const tr = h("tr", { cls: trCls });

      const ptd = h("td", { cls: "tct-bases-col-paper" });
      const pRow = h("div", { cls: "tct-bases-paper-row" });
      if (row.isMaverick) {
        pRow.appendChild(h("span", { cls: "tct-bases-mav-mini", title: "Structural Maverick Outlier — cross-cluster bridge / non-consensus profile" }, "★"));
      }
      const titleBtn = h(
        "button",
        {
          type: "button",
          cls: "tct-bases-paper-link",
          title: state.isDemo
            ? `${row.title} (Demo work — click to focus in Constellation)`
            : `${row.title}\nClick to select in Zotero library`,
        },
        row.title
      );
      titleBtn.addEventListener("click", () => {
        if (!state.isDemo && src && api && typeof api.selectSourceInZotero === "function") {
          void api.selectSourceInZotero(src);
        } else if (api && typeof api.openConstellationWindow === "function") {
          api.openConstellationWindow({ scope: state.currentScope, focusSourceId: row.sourceId, parentWin: window });
        }
      });
      pRow.appendChild(titleBtn);

      if (row.auditHealth) {
        const av = String(row.auditHealth).toLowerCase();
        const sCls = av === "retracted" ? "tct-bases-shield-bad" : (av === "pass" || av === "healthy") ? "tct-bases-shield-ok" : "tct-bases-shield-warn";
        const sTxt = av === "retracted" ? "!" : (av === "pass" || av === "healthy") ? "✓" : "!";
        pRow.appendChild(h("span", { cls: `tct-bases-shield-dot ${sCls}`, title: `Layer 4 Citation Provenance: ${row.auditHealth}` }, sTxt));
      }

      const graphJumpBtn = h(
        "button",
        {
          type: "button",
          cls: "tct-bases-popout-btn",
          title: "Focus this source inside the Constellation Graph window",
          "aria-label": `Focus ${row.title} in Constellation`,
        },
        "✨"
      );
      graphJumpBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (api && typeof api.openConstellationWindow === "function") {
          api.openConstellationWindow({ scope: state.currentScope, focusSourceId: row.sourceId, parentWin: window });
        }
      });
      pRow.appendChild(graphJumpBtn);
      ptd.appendChild(pRow);

      const subRow = h("div", { cls: "tct-bases-paper-sub" });
      if (row.year) subRow.appendChild(h("span", { cls: "tct-bases-year" }, String(row.year)));
      if (row.citekey) subRow.appendChild(h("span", { cls: "tct-bases-citekey" }, `@${String(row.citekey).replace(/^@/, "")}`));
      if (Array.isArray(row.slotSpectrum) && row.slotSpectrum.length > 0) {
        const spark = h("span", {
          cls: "tct-bases-row-sparkbar",
          title: row.slotSpectrum.map((sg) => `S${sg.slotNum} ${sg.label}: ${sg.count}`).join(" · "),
        });
        for (const sg of row.slotSpectrum) {
          const sgHex = Core.validHex(sg.hex, "#a78bfa");
          const seg = h("span", { cls: `tct-bases-row-sparkseg${isNearWhiteHex(sgHex) ? " is-near-white" : ""}` });
          seg.style.setProperty("--tct-seg-grow", String(sg.count));
          seg.style.setProperty("--tct-seg-color", sgHex);
          spark.appendChild(seg);
        }
        subRow.appendChild(spark);
      }
      if (row.totalCoded > 0) {
        subRow.appendChild(h("span", { cls: "tct-bases-row-total" }, `${row.totalCoded} highlight${row.totalCoded === 1 ? "" : "s"}`));
      } else {
        subRow.appendChild(h("span", { cls: "tct-bases-uncoded-tag" }, "uncoded"));
      }
      ptd.appendChild(subRow);
      tr.appendChild(ptd);

      const makeCycleTd = (fieldKey, fieldTitle, rawVal) => {
        const td = h("td", { cls: "tct-bases-col-cycle" });
        const meta = Core.resolveMatrixFieldDisplayMeta(fieldKey, rawVal, { propertyMap: propMap });
        const tagHint = Core.matrixFieldValueToZoteroTag(fieldKey, rawVal || "1_Full_Read", { propertyMap: propMap }).split("/")[0] + "/*";
        const btn = h(
          "button",
          {
            type: "button",
            cls: `tct-bases-cycle-pill${rawVal ? " is-set" : ""}`,
            "data-cycle-tone": meta.tone,
            title: `${fieldTitle}: ${rawVal || "Unset"} — Click to cycle (${tagHint} Zotero tag, 2-way synced with Obsidian)`,
          },
          meta.label
        );
        btn.addEventListener("click", () => {
          void handleCycleField(row, fieldKey, rawVal);
        });
        td.appendChild(btn);
        tr.appendChild(td);
      };
      makeCycleTd(tierCycleKey, "Reading Tier", row.readingTier);
      makeCycleTd("prisma_status", "PRISMA Status", row.prismaStatus);
      makeCycleTd(stanceCycleKey, "Epistemic Stance", row.stance);

      const renderCountBtn = (td, col, cell, accentOverride = "") => {
        const isSel = Boolean(state.selectedCell && state.selectedCell.filePath === row.filePath && state.selectedCell.colKey === col.key);
        const accentHex = Core.validHex(accentOverride || col.hex || "#a78bfa", "#a78bfa");
        const heatPct = Math.min(100, Math.max(20, Math.round((cell.count / maxHeat) * 100)));
        const btn = h("button", {
          type: "button",
          cls: `tct-bases-dot-btn${isSel ? " is-active" : ""}`,
          title: `${col.fullLabel}: ${cell.count} passage${cell.count === 1 ? "" : "s"} — Click to inspect verbatim text & jump to PDF page`,
        });
        btn.style.setProperty("--tct-cell-accent", accentHex);
        btn.style.setProperty("--tct-cell-heat", `${heatPct}%`);
        appendDot(btn, accentHex);
        btn.appendChild(h("span", {}, String(cell.count)));
        btn.appendChild(h("span", { cls: "tct-bases-dot-bar" }));
        btn.addEventListener("click", () => {
          selectOrToggleInspectorCell({
            sourceId: row.sourceId,
            filePath: row.filePath,
            title: row.title,
            colKey: col.key,
            colLabel: col.fullLabel,
            shortLabel: col.label,
            hex: accentHex,
            quotes: cell.quotes || [],
          });
          renderMatrixBody();
        });
        td.appendChild(btn);
      };

      const renderAuditBadge = (td, rawAudit) => {
        const av = String(rawAudit || "").toLowerCase();
        if (!av) {
          td.appendChild(h("span", { cls: "tct-bases-empty-dot" }, "·"));
          return;
        }
        const tone = av === "retracted" ? "crimson" : (av === "pass" || av === "healthy") ? "emerald" : "amber";
        const lbl = av === "retracted" ? "Retracted" : (av === "pass" || av === "healthy") ? "Verified" : "Review";
        td.appendChild(h("span", { cls: `tct-bases-prop-badge is-tone-${tone}`, title: `Layer 4 Citation Provenance: ${av}` }, lbl));
      };

      for (const col of model.columns) {
        const isWide = col.kind === "gap_excerpt";
        const td = h("td", { cls: `tct-bases-col-dyn${isWide ? " is-wide-excerpt" : ""}` });
        const cell = row.cells[col.key] || {};

        if (col.kind === "gap_signal") {
          const badges = Array.isArray(cell.badges) ? cell.badges : [];
          if (!badges.length) {
            td.appendChild(h("span", { cls: "tct-bases-empty-dot" }, "·"));
          } else {
            const stack = h("div", { cls: "tct-bases-signal-stack" });
            for (const bg of badges) {
              stack.appendChild(
                h("span", { cls: `tct-bases-prop-badge is-tone-${bg.tone || "violet"}` }, bg.icon === "star" ? `★ ${bg.label}` : bg.label)
              );
            }
            td.appendChild(stack);
          }
        } else if (col.kind === "gap_excerpt") {
          if (cell.excerpt) {
            const isSel = Boolean(state.selectedCell && state.selectedCell.filePath === row.filePath && state.selectedCell.colKey === col.key);
            const exBtn = h("button", {
              type: "button",
              cls: `tct-bases-excerpt-btn${isSel ? " is-active" : ""}`,
              title: `${cell.isTensionFallback ? "Slot 2/3 Caution/Tension" : "Slot 7 Open Knowledge Gap"} — Click to inspect all (${(cell.quotes || []).length}) passage(s)`,
            });
            const preview = cell.excerpt.length > 135 ? `${cell.excerpt.slice(0, 134)}…` : cell.excerpt;
            exBtn.appendChild(h("span", { cls: "tct-bases-excerpt-quote" }, `“${preview}”`));
            if (cell.pageLabel) exBtn.appendChild(h("span", { cls: "tct-bases-quote-pg" }, `p. ${cell.pageLabel}`));
            exBtn.addEventListener("click", () => {
              selectOrToggleInspectorCell({
                sourceId: row.sourceId,
                filePath: row.filePath,
                title: row.title,
                colKey: col.key,
                colLabel: col.fullLabel,
                shortLabel: "Gaps",
                hex: col.hex || "#E56EEE",
                quotes: cell.quotes || [],
              });
              renderMatrixBody();
            });
            td.appendChild(exBtn);
          } else {
            td.appendChild(h("span", { cls: "tct-bases-empty-dot" }, "·"));
          }
        } else if (col.kind === "prop_cluster" || (col.kind === "prop" && cell.propKind === "cluster")) {
          if (cell.value) {
            td.appendChild(h("span", { cls: "tct-bases-prop-badge is-tone-violet", title: `Thematic Cluster: ${cell.value}` }, cell.value));
          } else {
            td.appendChild(h("span", { cls: "tct-bases-empty-dot" }, "·"));
          }
        } else if (col.kind === "prop_design" || (col.kind === "prop" && cell.propKind === "studyDesign")) {
          const disp = cell.displayLabel || cell.value;
          if (disp) {
            td.appendChild(h("span", { cls: `tct-bases-prop-badge is-tone-${cell.tone || "violet"}`, title: cell.fullLabel || disp }, disp));
          } else {
            td.appendChild(h("span", { cls: "tct-bases-empty-dot" }, "·"));
          }
        } else if (col.kind === "prop_sample" || (col.kind === "prop" && cell.propKind === "sampleN")) {
          if (cell.value) {
            td.appendChild(h("span", { cls: "tct-bases-lcd-sample", title: `Sample size: ${cell.value}` }, /^n\s*=/i.test(cell.value) ? cell.value : `N=${cell.value}`));
          } else {
            td.appendChild(h("span", { cls: "tct-bases-empty-dot" }, "·"));
          }
        } else if (col.kind === "prop_audit" || (col.kind === "prop" && cell.propKind === "auditStatus")) {
          renderAuditBadge(td, cell.value);
        } else if (col.kind === "prop" && cell.propKind === "openGaps") {
          if (Number(cell.count || 0) > 0) renderCountBtn(td, col, cell, col.hex || "#E56EEE");
          else td.appendChild(h("span", { cls: "tct-bases-empty-dot" }, "·"));
        } else if (col.kind === "prop" && cell.propKind === "maverick") {
          if (cell.isMaverick) td.appendChild(h("span", { cls: "tct-bases-prop-badge is-tone-amber" }, "★ Maverick"));
          else td.appendChild(h("span", { cls: "tct-bases-empty-dot" }, "·"));
        } else if (cell.count > 0) {
          renderCountBtn(td, col, cell);
        } else {
          td.appendChild(h("span", { cls: "tct-bases-empty-dot" }, "·"));
        }
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    tableWrap.appendChild(table);
    scrollHostEl.appendChild(tableWrap);

    // 5. Multi-Tab Verbatim Passage Inspector Drawer
    if (state.selectedCell) {
      const selSrc = findSourceById(state.selectedCell.sourceId);
      const drw = h("div", { cls: "tct-bases-quote-drawer" });
      drw.style.setProperty("--tct-drawer-accent", Core.validHex(state.selectedCell.hex || "#a78bfa", "#a78bfa"));

      if (state.inspectorTabs.length > 1) {
        const tabRow = h("div", { cls: "tct-bases-inspector-tabs" });
        for (let ti = 0; ti < state.inspectorTabs.length; ti++) {
          const tab = state.inspectorTabs[ti];
          const isAct = tab.filePath === state.selectedCell.filePath && tab.colKey === state.selectedCell.colKey;
          const pill = h("div", { cls: `tct-bases-insp-tab${isAct ? " is-active" : ""}` });
          pill.style.setProperty("--tct-tab-accent", Core.validHex(tab.hex || "#a78bfa", "#a78bfa"));
          const tBtn = h("button", { type: "button", cls: "tct-bases-insp-tab-btn" });
          appendDot(tBtn, tab.hex);
          const shortTitle = tab.title.length > 22 ? `${tab.title.slice(0, 21)}…` : tab.title;
          tBtn.appendChild(h("span", {}, `${shortTitle} · ${tab.shortLabel || tab.colLabel} (${(tab.quotes || []).length})`));
          tBtn.addEventListener("click", () => {
            state.selectedCell = tab;
            renderMatrixBody();
          });
          const txBtn = h("button", { type: "button", cls: "tct-bases-insp-tab-x", title: "Close comparison tab" }, "×");
          txBtn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            state.inspectorTabs.splice(ti, 1);
            if (isAct) {
              state.selectedCell = state.inspectorTabs.length ? state.inspectorTabs[state.inspectorTabs.length - 1] : null;
            }
            renderMatrixBody();
          });
          pill.append(tBtn, txBtn);
          tabRow.appendChild(pill);
        }
        drw.appendChild(tabRow);
      }

      const dh = h("div", { cls: "tct-bases-drawer-head" });
      const dTitle = h("div", { cls: "tct-bases-drawer-title" });
      appendDot(dTitle, state.selectedCell.hex);
      dTitle.appendChild(h("strong", {}, state.selectedCell.title));
      dTitle.appendChild(h("span", { cls: "tct-bases-kicker" }, state.selectedCell.colLabel));
      dTitle.appendChild(
        h("span", { cls: "tct-bases-lcd-cell is-violet" }, `${state.selectedCell.quotes.length} passage${state.selectedCell.quotes.length === 1 ? "" : "s"}`)
      );
      dh.appendChild(dTitle);

      const dActs = h("div", { cls: "tct-bases-actions" });
      const pgz = getPgz();
      if (!state.isDemo && selSrc && api && typeof api.hasSourceNoteInZotero === "function" && api.hasSourceNoteInZotero(selSrc, null)) {
        const noteBtn = h("button", { type: "button", cls: "tct-bases-act-btn", title: "Open Zotero Child Note in main pane" }, "📝 Open Note");
        noteBtn.addEventListener("click", () => void api.openSourceNoteInZotero(selSrc, null, { openInWindow: false }));
        dActs.appendChild(noteBtn);
        if (pgz && typeof pgz.pairZoteroButtonWithPopout === "function") {
          pgz.pairZoteroButtonWithPopout(document, noteBtn, {
            winTip: "Open Zotero Note in a standalone Note Editor window",
            onNewWindowOpen: () => void api.openSourceNoteInZotero(selSrc, null, { openInWindow: true }),
          });
        }
      }
      if (!state.isDemo && selSrc && selSrc.zotero && selSrc.zotero.parentKey) {
        const selZotBtn = h("button", { type: "button", cls: "tct-bases-act-btn", title: "Select this item in Zotero main pane" }, "📚 Select in Zotero");
        selZotBtn.addEventListener("click", () => void api.selectSourceInZotero(selSrc));
        dActs.appendChild(selZotBtn);
      }
      if (selSrc && api && typeof api.getObsidianVaultName === "function" && api.getObsidianVaultName()) {
        const obsBtn = h("button", { type: "button", cls: "tct-bases-act-btn", title: "Open literature note in Obsidian Desktop" }, "🟣 Open in Obsidian");
        obsBtn.addEventListener("click", () => {
          if (!api.openSourceInObsidian(selSrc)) showToast("Could not launch Obsidian URI.");
        });
        dActs.appendChild(obsBtn);
      }
      const focusGraphBtn = h("button", { type: "button", cls: "tct-bases-act-btn is-violet", title: "Inspect this node in Constellation Graph" }, "✨ View Node");
      focusGraphBtn.addEventListener("click", () => {
        if (api && typeof api.openConstellationWindow === "function") {
          api.openConstellationWindow({ scope: state.currentScope, focusSourceId: state.selectedCell.sourceId, parentWin: window });
        }
      });
      dActs.appendChild(focusGraphBtn);

      const closeDrwBtn = h("button", { type: "button", cls: "tct-bases-icon-btn", title: "Close passage inspector" }, "×");
      closeDrwBtn.addEventListener("click", () => {
        state.inspectorTabs = [];
        state.selectedCell = null;
        renderMatrixBody();
      });
      dActs.appendChild(closeDrwBtn);
      dh.appendChild(dActs);
      drw.appendChild(dh);

      if (!state.selectedCell.quotes.length) {
        drw.appendChild(h("div", { cls: "tct-bases-empty-txt" }, "Matched via source metadata or objective keywords."));
      } else {
        const qList = h("div", { cls: "tct-bases-quote-list" });
        for (const q of state.selectedCell.quotes.slice(0, 16)) {
          const qc = h("div", { cls: "tct-bases-quote-card" });
          qc.appendChild(h("span", { cls: "tct-bases-quote-txt" }, `“${q.text}”`));
          const right = h("div", { cls: "tct-bases-quote-right" });
          if (q.pageLabel && !(q.zoteroAttachmentKey || q.zoteroPdfUri)) {
            right.appendChild(h("span", { cls: "tct-bases-quote-pg" }, `p. ${q.pageLabel}`));
          }
          if (q.zoteroAttachmentKey || q.zoteroPdfUri) {
            const pdfBtn = h(
              "button",
              {
                type: "button",
                cls: "tct-bases-pdf-btn",
                title: "Open highlighted PDF page directly in Zotero Reader Tab",
              },
              `📄 PDF${q.pageLabel ? ` p. ${q.pageLabel}` : ""} ↗`
            );
            const triggerMatrixPdf = async (inWin) => {
              const atomStub = {
                pageLabel: q.pageLabel || "",
                locator: {
                  zoteroAttachmentKey: q.zoteroAttachmentKey || "",
                  zoteroAnnotationKey: q.zoteroAnnotationKey || "",
                  pageLabel: q.pageLabel || "",
                },
                backlinks: {
                  zoteroPdfUri: q.zoteroPdfUri || "",
                },
              };
              const ok = await api.openAtomInZoteroReader(atomStub, selSrc, { openInWindow: inWin });
              if (!ok && state.isDemo) {
                showToast("Demo passage — switch scope to a Zotero Collection to open real PDF pages!");
              }
            };
            pdfBtn.addEventListener("click", () => void triggerMatrixPdf(false));
            right.appendChild(pdfBtn);
            if (!state.isDemo && pgz && typeof pgz.pairZoteroButtonWithPopout === "function") {
              pgz.pairZoteroButtonWithPopout(document, pdfBtn, {
                winTip: `Open PDF${q.pageLabel ? ` p. ${q.pageLabel}` : ""} in a standalone Zotero Reader window`,
                onNewWindowOpen: () => void triggerMatrixPdf(true),
              });
            }
          }
          qc.appendChild(right);
          qList.appendChild(qc);
        }
        drw.appendChild(qList);
      }
      scrollHostEl.appendChild(drw);
    }
  }

  function init() {
    try {
      io = (window.arguments && window.arguments[0]) || {};
      const fallbackZ = io.Zotero || (window.opener && window.opener.Zotero) || (typeof Zotero !== "undefined" ? Zotero : null);
      api = io.api || (fallbackZ && fallbackZ.TaxonomyConstellation && fallbackZ.TaxonomyConstellation.api) || null;
      Core = io.ConstellationCore || (api && api.ConstellationCore) || null;
      rootEl = document.getElementById("tct-matrix-root");
      if (!rootEl || !api || !Core) return;

      const pgz = getPgz();
      const detected = pgz && typeof pgz.detectTheme === "function" ? pgz.detectTheme(document) : "dark";
      state.recursive = api.getPref("recursiveSubcollections", true) !== false;
      if (io.initialColumnMode) state.columnMode = String(io.initialColumnMode);
      if (io.initialRowFilter) state.rowFilter = String(io.initialRowFilter);
      applyTheme(detected);

      buildShell();
      populateScopePicker();

      if (pgz && typeof pgz.bindZoteroThemeWatcher === "function") {
        unwatchZotTheme = pgz.bindZoteroThemeWatcher(
          document,
          (nextTheme) => {
            if (!state._userToggledTheme) {
              applyTheme(nextTheme);
              renderMatrixBody();
            }
          },
          null,
          { persistent: true }
        );
      }

      if (pgz && typeof pgz.getZoteroCaptureCartStore === "function") {
        try {
          const cartSt = pgz.getZoteroCaptureCartStore(window);
          if (cartSt && cartSt.listeners && typeof cartSt.listeners.add === "function") {
            const onCart = () => renderMatrixBody();
            onCart._win = window;
            cartSt.listeners.add(onCart);
            unsubCart = () => {
              try { cartSt.listeners.delete(onCart); } catch (_) {}
            };
          }
        } catch (_) {}
      }

      unsubSuite = api.onSuiteChange((reason) => {
        state.activeProfiles = state.isDemo && state.activeProfiles.length
          ? state.activeProfiles
          : api.getActiveResearchObjectives();
        state.taxonomy = api.resolveTaxonomy();
        if (reason === "palette-applied" || reason === "palette-synced" || reason === "discipline-pack-applied") {
          if (state.currentScope && !state.isDemo) {
            void loadScope(state.currentScope);
            return;
          }
        }
        renderMatrixBody();
      });

      const initialScope = io.initialScope || { kind: "demo" };
      void loadScope(initialScope);
    } catch (e) {
      if (io && io.Zotero && typeof io.Zotero.logError === "function") io.Zotero.logError(e);
    }
  }

  function applyLaunchOptions(opts = {}) {
    let changed = false;
    if (opts.columnMode && opts.columnMode !== state.columnMode) {
      state.columnMode = String(opts.columnMode);
      changed = true;
    }
    if (opts.rowFilter && opts.rowFilter !== state.rowFilter) {
      state.rowFilter = String(opts.rowFilter);
      changed = true;
    }
    if (opts.scope) {
      void loadScope(opts.scope);
      return;
    }
    if (changed) renderMatrixBody();
  }

  function cleanup() {
    try {
      if (typeof unsubSuite === "function") unsubSuite();
    } catch (_) {}
    unsubSuite = null;
    try {
      if (typeof unwatchZotTheme === "function") unwatchZotTheme();
    } catch (_) {}
    unwatchZotTheme = null;
    try {
      if (typeof unsubCart === "function") unsubCart();
    } catch (_) {}
    unsubCart = null;
    if (onDocClickMenus) {
      document.removeEventListener("click", onDocClickMenus);
      onDocClickMenus = null;
    }
  }

  window.TaxonomySynthesisMatrixUI = {
    init,
    cleanup,
    loadScope,
    applyLaunchOptions,
    getState: () => state,
  };
})();
