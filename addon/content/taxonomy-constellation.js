/* Taxonomy Constellation for Zotero 7+ — Core Runtime & Suite Integration (MIT) */
/* global Zotero, Services, Components, IOUtils, rootURI, addonID, addonVersion, ConstellationCore, VisualBookCore, ZoteroHarvester */
"use strict";

(function () {
  const PREF = "extensions.taxonomy-constellation.";
  const TPT_PREF = "extensions.taxonomy-triage.";
  const TNT_PREF = "extensions.taxonomy-notetaker.";

  const MENU_CLASS = "tct-injected-menu";
  const TOOLS_OPEN_ID = "tct-tools-open-constellation";
  const TOOLS_MATRIX_ID = "tct-tools-open-matrix";
  const TOOLS_DEMO_ID = "tct-tools-demo-constellation";
  const TOOLS_PREFS_ID = "tct-tools-settings-constellation";
  const ITEM_SEP_ID = "tct-item-sep";
  const ITEM_OPEN_ID = "tct-item-explore-constellation";
  const COL_SEP_ID = "tct-col-sep";
  const COL_OPEN_ID = "tct-col-explore-constellation";

  let alive = false;
  let prefPaneID = null;
  let constellationWin = null;
  let synthesisMatrixWin = null;
  let lastConstellationBundle = null;
  const menuListeners = [];
  const registeredMenuIds = [];
  let usingMenuManager = false;
  const winKeyListeners = [];
  const uiChangeListeners = new Set();
  let unsubTriageCC = null;
  let unsubSuiteRegistry = null;

  function log(msg) {
    Zotero.debug(`[Taxonomy Constellation] ${msg}`);
  }

  function logError(e) {
    Zotero.logError(e);
  }

  function isDead(win) {
    try {
      return !win || win.closed || Components.utils.isDeadWrapper(win);
    } catch (_) {
      return true;
    }
  }

  function getPref(key, fallback) {
    try {
      const v = Zotero.Prefs.get(PREF + key, true);
      return v === undefined ? fallback : v;
    } catch (_) {
      return fallback;
    }
  }

  function setPref(key, val) {
    Zotero.Prefs.set(PREF + key, val, true);
  }

  function hasUserPref(fullKey) {
    try {
      return Services.prefs.prefHasUserValue(fullKey);
    } catch (_) {
      return false;
    }
  }

  function sanitizeFileName(name) {
    return String(name || "Constellation_Export")
      .replace(/[<>:"/\\|?*\x00-\x1F]+/g, "_")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 96) || "Constellation_Export";
  }

  function showProgressNote(headline, lines = [], { icon = "chrome://zotero/skin/tick.png", closeMs = 4200 } = {}) {
    try {
      const pw = new Zotero.ProgressWindow({ closeOnClick: true });
      pw.changeHeadline(String(headline || "Taxonomy Constellation"));
      if (lines.length) {
        const ip = new pw.ItemProgress(icon, lines.join(" · "));
        ip.setProgress(100);
      }
      pw.show();
      pw.startCloseTimer(closeMs);
    } catch (_) {
      log(`${headline}: ${lines.join(" | ")}`);
    }
  }

  function onSuiteChange(fn) {
    if (typeof fn !== "function") return () => {};
    uiChangeListeners.add(fn);
    return () => uiChangeListeners.delete(fn);
  }

  function notifyUiListeners(reason = "updated") {
    for (const fn of [...uiChangeListeners]) {
      try {
        if (
          typeof Components !== "undefined" &&
          Components.utils &&
          typeof Components.utils.isDeadWrapper === "function" &&
          Components.utils.isDeadWrapper(fn)
        ) {
          uiChangeListeners.delete(fn);
          continue;
        }
        fn(reason);
      } catch (e) {
        if (/dead object/i.test(String((e && e.message) || e || ""))) {
          uiChangeListeners.delete(fn);
        }
      }
    }
  }

  // ── 1. Palette Inheritance & Synchronization (Note-Taker -> Triage -> Own) ──

  function hasCustomSlotsInPrefix(prefix) {
    for (let i = 1; i <= 9; i++) {
      for (const f of ["hex", "name", "label"]) {
        if (hasUserPref(`${prefix}color.${i}.${f}`)) return true;
      }
    }
    return false;
  }

  function readSlotListFromPrefix(prefix) {
    const out = [];
    for (let i = 1; i <= 9; i++) {
      const num = String(i);
      const def = ConstellationCore.DEFAULT_SLOTS[i - 1];
      const hex = ConstellationCore.validHex(Zotero.Prefs.get(`${prefix}color.${num}.hex`, true), def.hex);
      const name = String(Zotero.Prefs.get(`${prefix}color.${num}.name`, true) ?? def.name);
      const label = String(Zotero.Prefs.get(`${prefix}color.${num}.label`, true) ?? def.label);
      out.push({
        num,
        id: def.id,
        dot: "●",
        emoji: "●",
        hex,
        name: name || def.name,
        label,
        mark: def.mark,
        enabled: true,
      });
    }
    return out;
  }

  function normalizeSlotsArray(slots) {
    const map = new Map();
    const arr = Array.isArray(slots) ? slots : [];
    for (const s of arr) {
      if (!s || !/^[1-9]$/.test(String(s.num || ""))) continue;
      map.set(String(s.num), s);
    }
    return ConstellationCore.DEFAULT_SLOTS.map((def) => {
      const inc = map.get(def.num);
      return {
        num: def.num,
        id: def.id,
        dot: "●",
        emoji: "●",
        hex: ConstellationCore.validHex(inc?.hex, def.hex),
        name: String(inc?.name || def.name).trim() || def.name,
        label: String(inc?.label ?? def.label),
        mark: def.mark,
        enabled: inc?.enabled !== false,
      };
    });
  }

  function resolveTaxonomy() {
    const mode = String(getPref("palette.source", "auto") || "auto");
    if (mode === "auto") {
      if (Zotero.TaxonomyNotetaker || hasCustomSlotsInPrefix(TNT_PREF)) {
        return { source: "taxonomy-notetaker", slots: readSlotListFromPrefix(TNT_PREF) };
      }
      if (Zotero.TaxonomyTriage?.api?.resolveTaxonomy) {
        try {
          const tRes = Zotero.TaxonomyTriage.api.resolveTaxonomy();
          if (tRes && Array.isArray(tRes.slots) && tRes.slots.length) {
            return {
              source: tRes.source === "taxonomy-notetaker" ? "taxonomy-notetaker" : "taxonomy-triage",
              slots: normalizeSlotsArray(tRes.slots),
            };
          }
        } catch (_) {}
      }
      if (hasCustomSlotsInPrefix(TPT_PREF)) {
        return { source: "taxonomy-triage", slots: readSlotListFromPrefix(TPT_PREF) };
      }
    }
    return {
      source: hasCustomSlotsInPrefix(PREF) ? "own" : "built-in",
      slots: readSlotListFromPrefix(PREF),
    };
  }

  function applyPaletteLocally(slots) {
    const norm = normalizeSlotsArray(slots);
    for (const s of norm) {
      setPref(`color.${s.num}.hex`, s.hex);
      setPref(`color.${s.num}.name`, s.name);
      setPref(`color.${s.num}.label`, s.label || "");
    }
    notifyUiListeners("palette-applied");
    return resolveTaxonomy();
  }

  function syncPaletteAcrossSuite() {
    const tax = resolveTaxonomy();
    const norm = normalizeSlotsArray(tax.slots);
    let synced = 0;
    applyPaletteLocally(norm);
    if (Zotero.TaxonomyTriage?.api?.broadcastPaletteToSuite) {
      try {
        const res = Zotero.TaxonomyTriage.api.broadcastPaletteToSuite(norm);
        synced = res?.synced || 1;
      } catch (_) {}
    } else {
      for (const prefix of [TPT_PREF, TNT_PREF]) {
        try {
          for (const s of norm) {
            Zotero.Prefs.set(`${prefix}color.${s.num}.hex`, s.hex, true);
            Zotero.Prefs.set(`${prefix}color.${s.num}.name`, s.name, true);
            Zotero.Prefs.set(`${prefix}color.${s.num}.label`, s.label || "", true);
          }
          synced++;
        } catch (_) {}
      }
    }
    notifyUiListeners("palette-synced");
    return { synced, slots: norm };
  }

  function applyDisciplinePack(packId, scope = "both") {
    const pack = ConstellationCore.getDisciplinePackById(packId);
    if (!pack) return null;
    if (scope === "both" || scope === "palette") {
      applyPaletteLocally(pack.slots);
      setPref("palette.source", "own");
      syncPaletteAcrossSuite();
    }
    if (scope === "both" || scope === "objectives") {
      const profiles = (pack.objectives || pack.profiles || []).map((p, idx) =>
        ZoteroHarvester.normalizeResearchObjective(p, idx)
      ).filter(Boolean);
      if (Zotero.TaxonomyTriage?.api?.setResearchProfiles && Zotero.TaxonomyTriage?.api?.getResearchProfiles) {
        try {
          const existing = Zotero.TaxonomyTriage.api.getResearchProfiles() || [];
          const byId = new Map(existing.map((p) => [p.id, p]));
          for (const p of profiles) byId.set(p.id, p);
          Zotero.TaxonomyTriage.api.setResearchProfiles([...byId.values()]);
        } catch (_) {
          setStandaloneObjectives(profiles);
        }
      } else {
        setStandaloneObjectives(profiles);
      }
    }
    notifyUiListeners("discipline-pack-applied");
    return pack;
  }

  // ── 2. Track A Research Objectives Inheritance + Standalone Fallback ────────

  function getStandaloneObjectives() {
    try {
      const raw = JSON.parse(String(getPref("objectives.json", "[]") || "[]"));
      return Array.isArray(raw)
        ? raw.map((p, i) => ZoteroHarvester.normalizeResearchObjective(p, i)).filter(Boolean)
        : [];
    } catch (_) {
      return [];
    }
  }

  function setStandaloneObjectives(list) {
    const clean = (Array.isArray(list) ? list : [])
      .map((p, i) => ZoteroHarvester.normalizeResearchObjective(p, i))
      .filter(Boolean);
    setPref("objectives.json", JSON.stringify(clean));
    notifyUiListeners("objectives-updated");
    return clean;
  }

  function getActiveResearchObjectives() {
    // 1. Live Taxonomy Triage / Command Center profiles (strictly respecting enabledInConstellation !== false)
    if (Zotero.TaxonomyTriage?.api?.getResearchProfiles) {
      try {
        const triageProfs = Zotero.TaxonomyTriage.api.getResearchProfiles();
        const armed = ZoteroHarvester.filterArmedConstellationObjectives(triageProfs);
        if (armed.length) return armed;
      } catch (_) {}
    }
    // 2. Fallback to Triage prefs JSON even if Triage is temporarily disabled
    try {
      const tRaw = String(Zotero.Prefs.get(`${TPT_PREF}objectives.json`, true) || "[]");
      const parsed = JSON.parse(tRaw);
      const armed = ZoteroHarvester.filterArmedConstellationObjectives(parsed);
      if (armed.length) return armed;
    } catch (_) {}
    // 3. Standalone Constellation objectives
    return ZoteroHarvester.filterArmedConstellationObjectives(getStandaloneObjectives());
  }

  function detectWrongObjectivesBinaryOrExt(filePath, headBytes) {
    const lower = String(filePath || "").trim().toLowerCase();
    if (lower.endsWith(".qdpx")) {
      return "Selected file is a REFI-QDA project archive (.qdpx), not a Research Objectives (.json / .md) file. Open .qdpx archives in Command Center → Share & Diff or Taxonomy Triage.";
    }
    if (lower.endsWith(".docx") || lower.endsWith(".odt")) {
      return "Selected file is a word-processor manuscript (.docx/.odt), not a Research Objectives (.json / .md) file. Audit manuscripts in Citation Provenance Auditor.";
    }
    if (lower.endsWith(".zip")) {
      return "Selected file is a ZIP archive (.zip), not a Research Objectives (.json / .md) file. Open Colleague Share Kit .zip archives in Command Center → Share & Diff.";
    }
    if (lower.endsWith(".pdf")) {
      return "Selected file is a PDF document (.pdf), not a Research Objectives (.json / .md) file. Choose an Objectives .json or Methodology Pack .md file.";
    }
    if (headBytes && headBytes.length >= 4) {
      if (headBytes[0] === 0x50 && headBytes[1] === 0x4b && (headBytes[2] === 0x03 || headBytes[2] === 0x05 || headBytes[2] === 0x07)) {
        return "Selected file is a binary ZIP archive (.zip / .qdpx / .docx), not a Research Objectives (.json / .md) file. Open Share Kit .zip or .qdpx archives in Command Center → Share & Diff.";
      }
      if (headBytes.length >= 5 && headBytes[0] === 0x25 && headBytes[1] === 0x50 && headBytes[2] === 0x44 && headBytes[3] === 0x46 && headBytes[4] === 0x2d) {
        return "Selected file is a PDF document (.pdf), not a Research Objectives (.json / .md) file. Choose an Objectives .json or Methodology Pack .md file.";
      }
      for (let i = 0; i < headBytes.length; i++) {
        if (headBytes[i] === 0x00) {
          return "Selected file is binary data, not a UTF-8 Research Objectives (.json / .md) file.";
        }
      }
    }
    return "";
  }

  function initFilePickerSafe(fp, w, title, mode) {
    try {
      fp.init((w && w.browsingContext) || w, title, mode);
    } catch (_) {
      fp.init(w, title, mode);
    }
  }

  async function importStandaloneObjectivesViaPicker(win = null) {
    const w = win || Zotero.getMainWindow?.();
    if (!w) return null;
    const fp = Components.classes["@mozilla.org/filepicker;1"].createInstance(Components.interfaces.nsIFilePicker);
    initFilePickerSafe(fp, w, "Import Research Objectives or Methodology Pack (.json / .md)", fp.modeOpen);
    fp.appendFilter("Objectives & Methodology Packs (*.json; *.md; *.txt)", "*.json; *.md; *.txt");
    fp.appendFilters(fp.filterAll);
    const rv = await new Promise((resolve) => fp.open(resolve));
    if (rv !== fp.returnOK || !fp.file?.path) return null;
    const pickedPath = fp.file.path;
    const extErr = detectWrongObjectivesBinaryOrExt(pickedPath, null);
    if (extErr) {
      return { count: 0, objectives: [], error: extErr, path: pickedPath };
    }
    try {
      if (typeof IOUtils.read === "function") {
        const headBytes = await IOUtils.read(pickedPath, { maxBytes: 16 });
        const magicErr = detectWrongObjectivesBinaryOrExt(pickedPath, headBytes);
        if (magicErr) {
          return { count: 0, objectives: [], error: magicErr, path: pickedPath };
        }
      }
    } catch (_) {}
    let text = "";
    try {
      text = await IOUtils.readUTF8(pickedPath);
    } catch (_) {
      return {
        count: 0,
        objectives: [],
        error: "Selected file could not be read as UTF-8 text. Choose a Research Objectives (.json) or Methodology Pack (.md) file.",
        path: pickedPath,
      };
    }
    const trimmed = String(text || "").trim();
    if (/<!--\s*AA_CHRONICLE_|^aa_chronicle_schema\s*:/im.test(trimmed)) {
      return {
        count: 0,
        objectives: [],
        error: "Selected file is a Study Chronicle (.md), not a Research Objectives pack. Open Study Chronicles in Command Center → Study Chronicle.",
        path: pickedPath,
      };
    }
    if (/"ao-blueprint-pack-v1"/.test(trimmed)) {
      return {
        count: 0,
        objectives: [],
        error: "Selected file is an Atelier Organon Blueprint Pack (.json), not a Research Objectives file. Import blueprints in Atelier Organon → Blueprint Studio.",
        path: pickedPath,
      };
    }
    const imported = ZoteroHarvester.parseStandaloneObjectivesPayload(text);
    if (!imported.length) {
      if (/"tpt-palette-v1"|"slots"\s*:/.test(trimmed)) {
        return {
          count: 0,
          objectives: [],
          error: "Selected file contains a 9-Slot Taxonomy Palette without Research Objectives. Import palettes in Taxonomy Constellation Preferences → Color Palette or Command Center → Palettes.",
          path: pickedPath,
        };
      }
      return { count: 0, objectives: [], path: pickedPath };
    }
    const existing = getStandaloneObjectives();
    const byId = new Map(existing.map((p) => [p.id, p]));
    for (const p of imported) byId.set(p.id, p);
    const next = setStandaloneObjectives([...byId.values()]);
    return { count: imported.length, objectives: next, path: pickedPath };
  }

  // ── 3. Atelier Collector Themes, Swanson Milestone & Studio Focus Chime ────

  function isAtelierUnlocked() {
    try {
      if (getPref("atelier.unlocked", false)) return true;
      if (Zotero.Prefs.get(`${TPT_PREF}atelier.unlocked`, true)) return true;
      if (Zotero.Prefs.get(`${TNT_PREF}atelier.unlocked`, true)) return true;
      if (Zotero.TaxonomyTriage?.api?.isAtelierUnlocked?.()) return true;
    } catch (_) {}
    return false;
  }

  function isAtelierThemesVisible(currentTheme = "") {
    const cur = String(currentTheme || "").toLowerCase();
    const atelierIds = ConstellationCore.ATELIER_THEME_IDS || ["cyanotype", "parchment", "bauhaus", "synthwave"];
    if (atelierIds.includes(cur)) return true;
    let show = true;
    try {
      if (hasUserPref(`${PREF}atelier.showThemes`)) {
        show = Boolean(getPref("atelier.showThemes", true));
      } else if (hasUserPref(`${TPT_PREF}atelier.showThemes`)) {
        show = Boolean(Zotero.Prefs.get(`${TPT_PREF}atelier.showThemes`, true));
      } else if (hasUserPref(`${TNT_PREF}atelier.showThemes`)) {
        show = Boolean(Zotero.Prefs.get(`${TNT_PREF}atelier.showThemes`, true));
      }
    } catch (_) {}
    return isAtelierUnlocked() && show !== false;
  }

  function setShowAtelierThemes(show) {
    const flag = Boolean(show);
    setPref("atelier.showThemes", flag);
    for (const pfx of [TPT_PREF, TNT_PREF]) {
      try {
        Zotero.Prefs.set(`${pfx}atelier.showThemes`, flag, true);
      } catch (_) {}
    }
    if (!flag) {
      const cur = String(getPref("mural.theme", "dark") || "dark").toLowerCase();
      if ((ConstellationCore.ATELIER_THEME_IDS || []).includes(cur)) {
        setPref("mural.theme", "dark");
      }
    }
    notifyUiListeners("atelier-visibility-changed");
    return flag;
  }

  function unlockAtelierThemes({ win = null, silent = false } = {}) {
    const wasUnlocked = isAtelierUnlocked();
    setPref("atelier.unlocked", true);
    setPref("atelier.showThemes", true);
    for (const pfx of [TPT_PREF, TNT_PREF]) {
      try {
        Zotero.Prefs.set(`${pfx}atelier.unlocked`, true, true);
        Zotero.Prefs.set(`${pfx}atelier.showThemes`, true, true);
      } catch (_) {}
    }
    if (!silent) {
      showProgressNote("✨ Epoché! Atelier Collector Mural Themes", [
        wasUnlocked
          ? "4 Atelier Collector Mural Themes active (Cyanotype · Parchment · Bauhaus · Synthwave)."
          : "Unlocked 4 museum-grade Atelier Collector Mural Themes across Aporia Atelier!",
      ]);
    }
    notifyUiListeners("atelier-unlocked");
    void win;
    return true;
  }

  function getMuralThemeOptions(currentTheme = "") {
    const opts = [
      ["dark", "Dark OLED Canvas (#05070a)"],
      ["light", "Light Archival Paper"],
    ];
    if (isAtelierThemesVisible(currentTheme)) {
      opts.push(
        ["cyanotype", "📐 1890s Blueprint Cyanotype"],
        ["parchment", "📜 Illuminated Manuscript Parchment"],
        ["bauhaus", "🟥 Swiss Bauhaus Grid"],
        ["synthwave", "🌃 Obsidian Synthwave"]
      );
    }
    return opts;
  }

  function isFocusChimeEnabled() {
    if (hasUserPref(`${PREF}focusChime`)) return Boolean(getPref("focusChime", false));
    try {
      if (Zotero.TaxonomyTriage?.api?.getFocusChimeEnabled?.()) return true;
      if (Zotero.Prefs.get(`${TPT_PREF}batch.focusChime`, true)) return true;
    } catch (_) {}
    return Boolean(getPref("focusChime", false));
  }

  function setFocusChimeEnabled(on) {
    const flag = Boolean(on);
    setPref("focusChime", flag);
    notifyUiListeners("chime-changed");
    return flag;
  }

  function playStudioFocusChime({ win = null, force = false } = {}) {
    if (!force && !isFocusChimeEnabled()) return false;
    try {
      const w = win || (!isDead(constellationWin) ? constellationWin : null) || Zotero.getMainWindow();
      const Ctx = w && (w.AudioContext || w.webkitAudioContext);
      if (typeof Ctx !== "function") return false;
      const ctx = new Ctx();
      if (ctx.state === "suspended" && typeof ctx.resume === "function") {
        ctx.resume().catch(() => {});
      }
      const now = ctx.currentTime;
      const playRhodesDyad = (freqs, startOffset, durationSec, peakGain) => {
        const t0 = now + startOffset;
        const master = ctx.createGain();
        master.gain.setValueAtTime(0.0001, t0);
        master.gain.linearRampToValueAtTime(peakGain, t0 + 0.018);
        master.gain.exponentialRampToValueAtTime(0.0008, t0 + durationSec);
        master.connect(ctx.destination);
        for (const f of freqs) {
          const osc = ctx.createOscillator();
          osc.type = "sine";
          osc.frequency.setValueAtTime(f, t0);
          const bodyGain = ctx.createGain();
          bodyGain.gain.setValueAtTime(0.5, t0);
          osc.connect(bodyGain);
          bodyGain.connect(master);
          osc.start(t0);
          osc.stop(t0 + durationSec + 0.04);

          const tine = ctx.createOscillator();
          tine.type = "triangle";
          tine.frequency.setValueAtTime(f * 3, t0);
          const tineGain = ctx.createGain();
          tineGain.gain.setValueAtTime(0.045, t0);
          tineGain.gain.exponentialRampToValueAtTime(0.0004, t0 + 0.095);
          tine.connect(tineGain);
          tineGain.connect(master);
          tine.start(t0);
          tine.stop(t0 + 0.12);
        }
      };
      playRhodesDyad([523.25, 783.99], 0.0, 1.05, 0.11);
      playRhodesDyad([659.25, 880.0], 0.21, 1.35, 0.12);
      if (w && typeof w.setTimeout === "function") {
        w.setTimeout(() => {
          try {
            if (typeof ctx.close === "function") ctx.close();
          } catch (_) {}
        }, 1800);
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function checkAndRecordSwansonMilestone() {
    if (getPref("milestone.enabled", true) === false) return null;
    if (getPref("milestone.swansonShown", false)) return null;
    setPref("milestone.swansonShown", true);
    const list = ConstellationCore.SWANSON_MILESTONE_APHORISMS || [
      "First Swanson A→B→C structural bridge uncovered — Don Swanson (1986): undiscovered public knowledge often hides between mutually uncited literatures.",
    ];
    return list[0];
  }

  // ── 4. BYOK / Local LLM Inheritance & Zotero.HTTP Adapter ──────────────────

  function getLlmConfig() {
    const mode = String(getPref("llm.source", "inherit") || "inherit");
    const canInherit =
      mode === "inherit" &&
      (Boolean(Zotero.TaxonomyTriage) ||
        hasUserPref(`${TPT_PREF}provider`) ||
        hasUserPref(`${TPT_PREF}gemini.apiKey`) ||
        hasUserPref(`${TPT_PREF}anthropic.apiKey`) ||
        hasUserPref(`${TPT_PREF}openai.baseURL`));

    const pfx = canInherit ? TPT_PREF : PREF;
    const provider = String(Zotero.Prefs.get(`${pfx}provider`, true) || "gemini").toLowerCase();
    if (provider === "anthropic") {
      return {
        source: canInherit ? "taxonomy-triage" : "own",
        provider: "anthropic",
        apiKey: String(Zotero.Prefs.get(`${pfx}anthropic.apiKey`, true) || "").trim(),
        model: String(Zotero.Prefs.get(`${pfx}anthropic.model`, true) || "claude-sonnet-5-5").trim(),
      };
    }
    if (provider === "openai") {
      return {
        source: canInherit ? "taxonomy-triage" : "own",
        provider: "openai",
        baseURL: String(Zotero.Prefs.get(`${pfx}openai.baseURL`, true) || "http://localhost:11434/v1").trim(),
        apiKey: String(Zotero.Prefs.get(`${pfx}openai.apiKey`, true) || "").trim(),
        model: String(Zotero.Prefs.get(`${pfx}openai.model`, true) || "qwen2.5:7b").trim(),
        jsonMode: Zotero.Prefs.get(`${pfx}openai.jsonMode`, true) !== false,
      };
    }
    return {
      source: canInherit ? "taxonomy-triage" : "own",
      provider: "gemini",
      apiKey: String(Zotero.Prefs.get(`${pfx}gemini.apiKey`, true) || "").trim(),
      model: String(Zotero.Prefs.get(`${pfx}gemini.model`, true) || "gemini-3.8-flash").trim(),
    };
  }

  async function httpZotero({ url, method = "GET", headers = {}, body = undefined, responseType = "text" }) {
    const xhr = await Zotero.HTTP.request(method, url, {
      headers,
      body,
      responseType: responseType === "arraybuffer" ? "arraybuffer" : "text",
      successCodes: false,
      timeout: 180000,
    });
    const text = responseType === "arraybuffer" ? "" : String(xhr.responseText || "");
    let json = null;
    if (text) {
      try {
        json = JSON.parse(text);
      } catch (_) {
        json = null;
      }
    }
    return {
      status: xhr.status,
      text,
      json,
      arrayBuffer: responseType === "arraybuffer" ? xhr.response : null,
      headers: {
        get: (name) => (typeof xhr.getResponseHeader === "function" ? xhr.getResponseHeader(name) : ""),
      },
    };
  }

  async function loadConstellationIrbScrubberFailClosed() {
    let configuredKeyPath = "";
    try {
      configuredKeyPath = String(Zotero.Prefs.get(`${TPT_PREF}irb.keyPath`, true) || "").trim();
    } catch (_) {}
    if (!configuredKeyPath) {
      return { active: false, scrubText: (s) => String(s == null ? "" : s) };
    }
    let parsedKey = null;
    try {
      if (typeof IOUtils === "undefined" || !(await IOUtils.exists(configuredKeyPath))) {
        throw new Error(`Configured IRB key file not found: ${configuredKeyPath}`);
      }
      parsedKey = JSON.parse(await IOUtils.readUTF8(configuredKeyPath));
    } catch (err) {
      throw new Error(`IRB Shield fail-closed: cannot load IRB key (${(err && err.message) || err}). Aborting cloud AI synthesis.`);
    }
    const irbMod =
      (typeof AporiaIrbShieldCore !== "undefined" && AporiaIrbShieldCore) ||
      (typeof globalThis !== "undefined" && globalThis.AporiaIrbShieldCore) ||
      null;
    if (!parsedKey || typeof parsedKey !== "object" || Array.isArray(parsedKey)) {
      throw new Error("IRB Shield fail-closed: invalid pseudonyms.json root schema.");
    }
    const store = irbMod && typeof irbMod.normalizePseudonymStore === "function"
      ? irbMod.normalizePseudonymStore(parsedKey)
      : null;
    const rawEntries = Array.isArray(parsedKey.entries)
      ? parsedKey.entries
      : Array.isArray(parsedKey.participants)
      ? parsedKey.participants
      : Array.isArray(parsedKey.pseudonyms)
      ? parsedKey.pseudonyms
      : (store && Array.isArray(store.entries) ? store.entries : []);
    const pairs = [];
    for (const e of rawEntries) {
      if (!e || e.enabled === false) continue;
      const pseudo = String(e.pseudonym || e.token || e.code || "").trim();
      if (!pseudo) continue;
      const names = [e.real, e.original, e.realName, ...(Array.isArray(e.aliases) ? e.aliases : [])]
        .map((x) => String(x || "").normalize("NFC").trim())
        .filter((x) => x.length >= 2);
      for (const nm of names) pairs.push({ nm, pseudo });
    }
    pairs.sort((a, b) => b.nm.length - a.nm.length);
    const escRx = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const scrubText = (txt) => {
      if (typeof txt !== "string" || !txt) return txt == null ? "" : String(txt);
      let out = txt.normalize("NFC");
      if (irbMod && typeof irbMod.scrubTextWithShield === "function" && store) {
        const res = irbMod.scrubTextWithShield(out, store, { isExternal: true });
        out = typeof res === "string" ? res : String((res && res.text) != null ? res.text : out);
      }
      for (const { nm, pseudo } of pairs) {
        const pat = nm.split(/[\s_]+/).map(escRx).join("[\\s_]+");
        out = out.replace(new RegExp(pat, "gi"), () => pseudo);
      }
      const low = out.toLowerCase();
      for (const { nm } of pairs) {
        if (low.includes(nm.toLowerCase())) {
          throw new Error("IRB Shield fail-closed: unredacted participant identifier remained in outbound cloud synthesis prompt.");
        }
      }
      return out;
    };
    return { active: true, scrubText };
  }

  async function scrubConstellationPromptIfCloud(cfg, promptObj) {
    if (ConstellationCore.isLocalLLM(cfg)) return promptObj;
    const shield = await loadConstellationIrbScrubberFailClosed();
    if (!shield.active || !promptObj || typeof promptObj !== "object") return promptObj;
    return Object.assign({}, promptObj, {
      system: typeof promptObj.system === "string" ? shield.scrubText(promptObj.system) : promptObj.system,
      user: typeof promptObj.user === "string" ? shield.scrubText(promptObj.user) : promptObj.user,
    });
  }

  async function runOptionalAiSynthesis({ corpus, offlineGraph, mode = "objective", activeProfiles = [], llmOverride = null } = {}) {
    const cfg = getLlmConfig();
    if (!llmOverride && !ConstellationCore.isLocalLLM(cfg) && !cfg.apiKey) {
      throw new Error("Configure a BYOK API key or Local Ollama endpoint in Preferences (or inherit from Taxonomy Triage).");
    }
    const isEpoche = mode === "epoche";
    const promptObj = isEpoche
      ? ConstellationCore.buildTrackBEpochePrompt({
          corpus: ConstellationCore.stripObjectivesForEpoche(corpus),
          offlineGraph,
          llmConfig: cfg,
        })
      : ConstellationCore.buildTrackASynthesisPrompt({
          corpus,
          offlineGraph,
          activeProfiles,
          llmConfig: cfg,
        });
    const safePrompt = await scrubConstellationPromptIfCloud(cfg, promptObj);
    const raw = llmOverride ? await llmOverride(cfg, safePrompt) : await ConstellationCore.callLLM(cfg, safePrompt, httpZotero);
    if (isEpoche) {
      return { track: "epoche", result: ConstellationCore.verifyTrackBResponse(raw, corpus, offlineGraph) };
    }
    return { track: "objective", result: ConstellationCore.verifyTrackAResponse(raw, corpus, activeProfiles, offlineGraph) };
  }

  async function runReviewer2AiSynthesis({ corpus, offlineGraph, llmOverride = null } = {}) {
    const cfg = getLlmConfig();
    if (!llmOverride && !ConstellationCore.isLocalLLM(cfg) && !cfg.apiKey) {
      throw new Error("Configure a BYOK API key or Local Ollama endpoint in Preferences to run Hostile Referee AI Q&A.");
    }
    const promptObj = ConstellationCore.buildReviewer2Prompt({ corpus, offlineGraph, llmConfig: cfg });
    const safePrompt = await scrubConstellationPromptIfCloud(cfg, promptObj);
    const raw = llmOverride ? await llmOverride(cfg, safePrompt) : await ConstellationCore.callLLM(cfg, safePrompt, httpZotero);
    return ConstellationCore.verifyReviewer2Response(raw, corpus);
  }

  function getObsidianVaultName() {
    const own = String(getPref("obsidian.vault", "") || "").trim();
    if (own) return own;
    try {
      const tpt = String(Zotero.Prefs.get(`${TPT_PREF}obsidian.vault`, true) || "").trim();
      if (tpt) return tpt;
      const tnt = String(Zotero.Prefs.get(`${TNT_PREF}obsidian.vault`, true) || "").trim();
      if (tnt) return tnt;
    } catch (_) {}
    return "";
  }

  // ── 5. Suite Health Strip & Zotero.ResearcherSuiteRegistry ──────────────────

  function getSuiteHealthStatus() {
    const lsActive = Boolean(Zotero.LibrarySentinel);
    const ntActive = Boolean(Zotero.TaxonomyNotetaker);
    const qsActive = Boolean(Zotero.QualitativeStudio);
    const tptActive = Boolean(Zotero.TaxonomyTriage);
    const elActive = Boolean(Zotero.EvidenceLoom);
    const cpActive = Boolean(Zotero.CitationProvenance);
    const aoActive = Boolean(Zotero.AtelierOrganon);
    const cfg = getLlmConfig();
    const providerSummary =
      cfg.provider === "anthropic"
        ? `Anthropic Claude (${cfg.model})`
        : cfg.provider === "openai"
        ? `${ConstellationCore.isLocalLLM(cfg) ? "Local LLM" : "OpenAI-Compatible"} (${cfg.model})`
        : `Google Gemini (${cfg.model})`;
    return {
      companions: [
        {
          id: "sentinel",
          label: "Library Sentinel",
          active: lsActive,
          version: Zotero.LibrarySentinel?.version || "",
          tooltip: lsActive
            ? "L0 · Zotero Library Sentinel active (APA 7 casing, preprint reconciliation & metadata hygiene)"
            : "Optional L0 companion for offline Zotero metadata, DOI & attachment hygiene",
        },
        {
          id: "notetaker",
          label: "Note-Taker",
          active: ntActive,
          version: Zotero.TaxonomyNotetaker?.version || "",
          tooltip: ntActive
            ? "L1 · Zotero Taxonomy Note-Taker active (live 9-slot palette & Summary Cards)"
            : "Optional L1 companion for Alt+1..9 note coding & Zing selection bar",
        },
        {
          id: "qualitative-studio",
          label: "Qualitative Studio",
          active: qsActive,
          version: Zotero.QualitativeStudio?.version || "",
          tooltip: qsActive
            ? "L1.5 · Zotero Qualitative Studio active (CAQDAS codebook, transcript waveform coder & local IRB Shield)"
            : "Optional L1.5 companion for empirical coding, inter-coder agreement & local IRB Shield",
        },
        {
          id: "triage",
          label: "Taxonomy Triage",
          active: tptActive,
          version: Zotero.TaxonomyTriage?.version || "",
          tooltip: tptActive
            ? "L2 · Zotero Taxonomy Triage active (Command Center, armed Track A Objectives & shared BYOK credentials)"
            : "Optional L2 companion for AI PDF & Note triage, Visual Books & Aporia Atelier Command Center",
        },
        {
          id: "constellation",
          label: "Constellation",
          active: true,
          version: addonVersion,
          tooltip: "L3 · Zotero Taxonomy Constellation active (cross-corpus discovery, Synthesis Matrix & panoramic murals)",
        },
        {
          id: "evidence-loom",
          label: "Evidence Loom",
          active: elActive,
          version: Zotero.EvidenceLoom?.version || "",
          tooltip: elActive
            ? "L3.5 · Zotero Evidence Loom active (evidence cart weaving, N_eff meters & OOXML/LaTeX/Typst compiler)"
            : "Optional L3.5 companion for manuscript evidence weaving, readiness meters & R&R rebuttal matrix",
        },
        {
          id: "citation-provenance",
          label: "Citation Provenance",
          active: cpActive,
          version: Zotero.CitationProvenance?.version || "",
          tooltip: cpActive
            ? "L4 · Zotero Citation Provenance active (verbatim quote, page locator & retraction integrity audit)"
            : "Optional L4 companion for draft citation verification & retraction checks",
        },
        {
          id: "atelier-organon",
          label: "Atelier Organon",
          active: aoActive,
          version: Zotero.AtelierOrganon?.version || "",
          tooltip: aoActive
            ? "L5 · Zotero Atelier Organon active (citation-grounded AI Workbench & 7-Block Visual Blueprint Studio)"
            : "Optional L5 companion for grounded AI synthesis threads & Blueprint Studio",
        },
      ],
      providerSummary: `${providerSummary}${cfg.source === "taxonomy-triage" ? " · Inherited" : ""}`,
      atelierUnlocked: isAtelierUnlocked(),
      commandCenterAvailable: Boolean(Zotero.TaxonomyTriage?.api?.openCommandCenterWindow),
      objectivesCount: getActiveResearchObjectives().length,
    };
  }

  function openPreferencesPane() {
    if (prefPaneID && Zotero.Utilities?.Internal?.openPreferences) {
      Zotero.Utilities.Internal.openPreferences(prefPaneID);
    }
  }

  function openCommandCenter(tab = "objectives", parentWin = null) {
    if (Zotero.TaxonomyTriage?.api?.openCommandCenterWindow) {
      return Zotero.TaxonomyTriage.api.openCommandCenterWindow({ parentWin: parentWin || Zotero.getMainWindow(), tab });
    }
    Services.prompt.alert(
      parentWin || Zotero.getMainWindow(),
      "Aporia Atelier Command Center",
      "Install Zotero Taxonomy Triage (v1.13.0+) to open the unified Aporia Atelier Command Center. Standalone Research Objectives can still be imported in Taxonomy Constellation Preferences."
    );
    return null;
  }

  function cacheConstellationBundle(bundle) {
    if (!bundle || !bundle.corpus || !bundle.offlineGraph) return;
    const isDemo = Boolean(bundle.isDemo || bundle.corpus.isDemo);
    if (!isDemo || !lastConstellationBundle || lastConstellationBundle.isDemo) {
      lastConstellationBundle = {
        corpus: bundle.corpus,
        offlineGraph: bundle.offlineGraph,
        isDemo,
        scope: bundle.scope || null,
        updatedAt: new Date().toISOString(),
      };
    }
    if (!isDemo) {
      notifyUiListeners("constellation-updated");
    }
  }

  function getCachedConstellationBundle({ includeDemo = false } = {}) {
    try {
      const conWin =
        (constellationWin && !isDead(constellationWin) ? constellationWin : null) ||
        Services.wm.getMostRecentWindow("tct-constellation-window");
      const uiState = conWin && !isDead(conWin) && conWin.TaxonomyConstellationUI?.getState
        ? conWin.TaxonomyConstellationUI.getState()
        : null;
      if (uiState && uiState.corpus && uiState.offlineGraph) {
        const isDemo = Boolean(uiState.isDemo || uiState.corpus.isDemo);
        if (!isDemo || includeDemo) {
          return {
            corpus: uiState.corpus,
            offlineGraph: uiState.offlineGraph,
            isDemo,
            scope: uiState.currentScope || null,
            win: conWin,
          };
        }
      }
    } catch (_) {}
    if (lastConstellationBundle && lastConstellationBundle.corpus && lastConstellationBundle.offlineGraph) {
      if (!lastConstellationBundle.isDemo || includeDemo) return lastConstellationBundle;
    }
    return null;
  }

  function matchSourceInCorpus(corpus, keyOrQuery) {
    if (!corpus || !Array.isArray(corpus.sources) || !keyOrQuery) return null;
    const toks = new Set();
    const addTok = (v) => {
      const s = String(v || "").trim().toLowerCase();
      if (!s) return;
      toks.add(s);
      const noAt = s.replace(/^@+/, "");
      if (noAt) toks.add(noAt);
    };
    if (typeof keyOrQuery === "string") {
      addTok(keyOrQuery);
    } else if (typeof keyOrQuery === "object") {
      addTok(keyOrQuery.sourceId);
      addTok(keyOrQuery.itemKey);
      addTok(keyOrQuery.zoteroItemKey);
      addTok(keyOrQuery.key);
      addTok(keyOrQuery.citekey);
      addTok(keyOrQuery.title);
    }
    if (!toks.size) return null;
    for (const s of corpus.sources) {
      if (!s) continue;
      for (const c of [s.sourceId, s.zoteroItemKey, s.citekey, s.displayAuthorYear, s.title]) {
        if (!c) continue;
        const low = String(c).trim().toLowerCase();
        const noAt = low.replace(/^@+/, "");
        if (toks.has(low) || toks.has(noAt)) return s;
      }
    }
    return null;
  }

  function getEgoNeighbors(keyOrQuery, { limit = 5, includeDemo = false } = {}) {
    const bundle = getCachedConstellationBundle({ includeDemo });
    if (!bundle || !bundle.corpus || !bundle.offlineGraph) return [];
    const matched = matchSourceInCorpus(bundle.corpus, keyOrQuery);
    if (!matched) return [];

    const srcById = new Map((bundle.corpus.sources || []).map((s) => [s.sourceId, s]));
    const atomById = new Map((bundle.corpus.atoms || []).map((a) => [a.atomId, a]));
    const priorityByKind = {
      contradicts: 6,
      friction: 5,
      "swanson-abc": 5,
      "gap-resolved": 4,
      "gap-partial": 4,
      converges: 3,
      "direct-citation": 2,
    };
    const labelByKind = {
      contradicts: "Dialectical Clash",
      friction: "Dialectical Clash",
      "swanson-abc": "Swanson Bridge",
      "gap-resolved": "Gap → Finding",
      "gap-partial": "Gap → Finding",
      converges: "Method Twin",
      "direct-citation": "Citation Link",
    };

    const byOther = new Map();
    for (const e of bundle.offlineGraph.discoveryEdges || []) {
      if (!e || (e.sourceA !== matched.sourceId && e.sourceB !== matched.sourceId)) continue;
      const aIsSelf = e.sourceA === matched.sourceId;
      const otherId = aIsSelf ? e.sourceB : e.sourceA;
      if (!otherId || otherId === matched.sourceId) continue;
      const otherSrc = srcById.get(otherId);
      if (!otherSrc) continue;

      const aidSelf = aIsSelf ? e.atomIdA || e.atomA : e.atomIdB || e.atomB;
      const aidOther = aIsSelf ? e.atomIdB || e.atomB : e.atomIdA || e.atomA;
      const atomSelf = aidSelf ? atomById.get(aidSelf) : null;
      const atomOther = aidOther ? atomById.get(aidOther) : null;
      const kind = String(e.kind || "converges");
      const prio = priorityByKind[kind] || 1;
      const score = Number(e.score) || 0;

      const candidate = {
        id: otherSrc.sourceId,
        key: otherSrc.zoteroItemKey || otherSrc.citekey || otherSrc.sourceId,
        itemKey: String(otherSrc.zoteroItemKey || "").trim(),
        path: "",
        citekey: String(otherSrc.citekey || "").replace(/^@+/, "").trim(),
        title: String(otherSrc.title || otherSrc.displayAuthorYear || otherSrc.sourceId).trim(),
        kind,
        edgeType: labelByKind[kind] || "Constellation Link",
        score,
        quoteActive: String((atomSelf && atomSelf.verbatimQuote) || e.summary || "").trim(),
        quoteNeighbor: String((atomOther && atomOther.verbatimQuote) || e.summary || "").trim(),
        pageActive: String((atomSelf && atomSelf.pageLabel) || "").trim(),
        pageNeighbor: String((atomOther && atomOther.pageLabel) || "").trim(),
        summary: String(e.summary || e.title || "").trim(),
        pivot: String(e.pivotB || "").trim(),
        _prio: prio,
      };
      const prev = byOther.get(otherId);
      if (!prev || candidate._prio > prev._prio || (candidate._prio === prev._prio && candidate.score > prev.score)) {
        byOther.set(otherId, candidate);
      }
    }

    const cap = Math.max(1, Math.min(10, Number(limit) || 5));
    return [...byOther.values()]
      .sort((a, b) => b._prio - a._prio || b.score - a.score || a.title.localeCompare(b.title))
      .slice(0, cap)
      .map(({ _prio, ...clean }) => clean);
  }

  function focusPaper(keyOrQuery, { parentWin = null } = {}) {
    try {
      const existing =
        (constellationWin && !isDead(constellationWin) ? constellationWin : null) ||
        Services.wm.getMostRecentWindow("tct-constellation-window");
      if (existing && !isDead(existing) && existing.TaxonomyConstellationUI?.getState) {
        const uiState = existing.TaxonomyConstellationUI.getState();
        const hitOpen = uiState?.corpus ? matchSourceInCorpus(uiState.corpus, keyOrQuery) : null;
        if (hitOpen && existing.TaxonomyConstellationUI?.focusSource) {
          existing.focus();
          return Boolean(existing.TaxonomyConstellationUI.focusSource(hitOpen.sourceId));
        }
      }
      const bundle = getCachedConstellationBundle({ includeDemo: false });
      const matched = bundle ? matchSourceInCorpus(bundle.corpus, keyOrQuery) : null;
      const scope =
        (bundle && !bundle.isDemo && bundle.scope) || {
          kind: "library",
          libraryID: getActiveLibraryID(),
          label: "Current Library",
        };
      const conWin = openConstellationWindow({
        scope,
        parentWin: parentWin || Zotero.getMainWindow(),
        focusSourceId: matched ? matched.sourceId : null,
        focusQuery: keyOrQuery,
      });
      return Boolean(conWin);
    } catch (e) {
      logError(e);
      return false;
    }
  }

  function registerWithSuiteRegistry() {
    try {
      const reg = ZoteroHarvester.ensureResearcherSuiteRegistry(Zotero, "ResearcherSuiteRegistry");
      const getEgo = (keyOrQuery, opts) => getEgoNeighbors(keyOrQuery, opts);
      const focusP = (keyOrQuery, opts) => focusPaper(keyOrQuery, opts);
      const entry = reg.registerPlugin({
        id: "zotero-taxonomy-constellation",
        name: "Zotero Taxonomy Constellation",
        layer: 3,
        version: addonVersion,
        getHealth: () => getSuiteHealthStatus(),
        getPalette: () => resolveTaxonomy(),
        applyPalette: (slots) => applyPaletteLocally(slots),
        getEgoNeighbors: getEgo,
        focusPaper: focusP,
        getAssetFolders: () => [String(getPref("reportCollection", "🌌 Constellation Reports") || "🌌 Constellation Reports")],
        getActions: () => [
          {
            label: "🌌 Open Synthesis Canvas",
            run: (w) => openConstellationWindow({ scope: { kind: "selected" }, parentWin: w }),
          },
          {
            label: "🧪 60s Demo Corpus",
            run: (w) => openConstellationWindow({ scope: { kind: "demo" }, parentWin: w }),
          },
          {
            label: "⚙️ Preferences",
            run: () => openPreferencesPane(),
          },
        ],
      });
      if (entry && typeof entry.getEgoNeighbors !== "function") entry.getEgoNeighbors = getEgo;
      if (entry && typeof entry.focusPaper !== "function") entry.focusPaper = focusP;
      const attachTriageChangeListener = () => {
        if (!unsubTriageCC && Zotero.TaxonomyTriage?.api?.onCommandCenterChange) {
          unsubTriageCC = Zotero.TaxonomyTriage.api.onCommandCenterChange((reason) => {
            notifyUiListeners(`command-center:${reason}`);
          });
        }
      };
      if (typeof reg.subscribe === "function") {
        unsubSuiteRegistry = reg.subscribe((event, detail) => {
          if (event === "register" && detail?.id === "zotero-taxonomy-triage") {
            attachTriageChangeListener();
          }
          if (detail?.id !== "zotero-taxonomy-constellation") {
            syncConsolidatedMenus();
            notifyUiListeners(`registry:${event}`);
          }
        });
      }
      attachTriageChangeListener();
    } catch (e) {
      logError(e);
    }
  }

  function unregisterFromSuiteRegistry() {
    try {
      if (typeof unsubTriageCC === "function") unsubTriageCC();
    } catch (_) {}
    unsubTriageCC = null;
    try {
      if (typeof unsubSuiteRegistry === "function") unsubSuiteRegistry();
    } catch (_) {}
    unsubSuiteRegistry = null;
    try {
      Zotero.ResearcherSuiteRegistry?.unregisterPlugin?.("zotero-taxonomy-constellation");
    } catch (_) {}
  }

  // ── 6. Native Zotero 7 Scope Enumeration & In-Memory Harvesting ────────────

  function getActiveMainPane() {
    if (typeof Zotero.getActiveZoteroPane === "function") {
      const azp = Zotero.getActiveZoteroPane();
      if (azp) return azp;
    }
    const win = Zotero.getMainWindow?.() || null;
    return win && win.ZoteroPane ? win.ZoteroPane : null;
  }

  function getSelectedItemsSync() {
    try {
      const zp = getActiveMainPane();
      return zp && typeof zp.getSelectedItems === "function" ? zp.getSelectedItems() || [] : [];
    } catch (_) {
      return [];
    }
  }

  function getActiveSelectedCollection(zp = null) {
    try {
      const pane = zp || getActiveMainPane();
      if (!pane) return null;
      if (typeof pane.getSelectedCollections === "function") {
        const cols = pane.getSelectedCollections();
        return (Array.isArray(cols) && cols[0]) || null;
      }
      if (typeof pane.getSelectedCollection === "function") {
        const c = pane.getSelectedCollection();
        if (c) return c;
      }
    } catch (_) {}
    return null;
  }

  function getActiveLibraryID() {
    try {
      const zp = getActiveMainPane();
      if (zp && typeof zp.getSelectedLibraryIDs === "function") {
        const id = zp.getSelectedLibraryIDs()?.[0];
        if (id) return id;
      } else if (zp && typeof zp.getSelectedLibraryID === "function") {
        const id = zp.getSelectedLibraryID();
        if (id) return id;
      }
    } catch (_) {}
    return Zotero.Libraries.userLibraryID;
  }

  function normalizeCollectionRows(cols) {
    const out = [];
    const list = Array.isArray(cols)
      ? cols
      : cols && typeof cols.then !== "function" && typeof cols === "object"
      ? typeof cols[Symbol.iterator] === "function"
        ? [...cols]
        : Object.values(cols)
      : [];
    for (const c of list) {
      if (!c || c.deleted) continue;
      out.push({
        id: c.id,
        key: c.key,
        libraryID: c.libraryID,
        name: String(c.name || "Untitled Collection"),
        parentID: c.parentID || null,
      });
    }
    out.sort((a, b) => a.name.localeCompare(b.name));
    return out;
  }

  function listCollections(libraryID = null) {
    const libID = libraryID || getActiveLibraryID();
    try {
      const cols = Zotero.Collections.getByLibrary(libID, true);
      if (cols && typeof cols.then === "function") return [];
      return normalizeCollectionRows(cols);
    } catch (e) {
      logError(e);
      return [];
    }
  }

  async function listCollectionsAsync(libraryID = null) {
    const libID = libraryID || getActiveLibraryID();
    try {
      const cols = await Zotero.Collections.getByLibrary(libID, true);
      return normalizeCollectionRows(cols);
    } catch (e) {
      logError(e);
      return [];
    }
  }

  function normalizeSearchRows(raw, libID) {
    const out = [];
    const all = Array.isArray(raw)
      ? raw
      : raw && typeof raw.then !== "function" && typeof raw === "object"
      ? typeof raw[Symbol.iterator] === "function"
        ? [...raw]
        : Object.values(raw)
      : [];
    for (const s of all) {
      if (!s || s.deleted) continue;
      if (s.libraryID != null && libID != null && Number(s.libraryID) !== Number(libID)) continue;
      out.push({
        id: s.id,
        key: s.key,
        libraryID: s.libraryID,
        name: String(s.name || "Saved Search"),
      });
    }
    out.sort((a, b) => a.name.localeCompare(b.name));
    return out;
  }

  function listSavedSearches(libraryID = null) {
    const libID = libraryID || getActiveLibraryID();
    try {
      let raw = null;
      if (typeof Zotero.Searches?.getByLibrary === "function") {
        raw = Zotero.Searches.getByLibrary(libID);
      } else if (typeof Zotero.Searches?.getAll === "function") {
        raw = Zotero.Searches.getAll(libID);
      }
      if (raw && typeof raw.then === "function") return [];
      return normalizeSearchRows(raw, libID);
    } catch (e) {
      logError(e);
      return [];
    }
  }

  async function listSavedSearchesAsync(libraryID = null) {
    const libID = libraryID || getActiveLibraryID();
    try {
      let raw = null;
      if (typeof Zotero.Searches?.getByLibrary === "function") {
        raw = await Zotero.Searches.getByLibrary(libID);
      } else if (typeof Zotero.Searches?.getAll === "function") {
        raw = await Zotero.Searches.getAll(libID);
      }
      return normalizeSearchRows(raw, libID);
    } catch (e) {
      logError(e);
      return [];
    }
  }

  async function harvestScope(scope = { kind: "selected" }) {
    const tax = resolveTaxonomy();
    const resolution = Math.max(0.4, Math.min(2.0, Number(getPref("louvain.resolution", "1.0")) || 1.0));
    const excludeArchivalSlot8 = getPref("excludeArchivalSlot8", true) !== false;
    const maxWorks = Math.max(20, Math.min(2000, Number(getPref("maxLibraryWorks", 400)) || 400));
    const req = Object.assign({}, scope);

    if (req.kind === "selected" && !Array.isArray(req.items)) {
      req.kind = "items";
      req.items = getSelectedItemsSync();
      req.label = req.label || `Selected Items (${req.items.length})`;
    } else if (req.kind === "collection" && !req.collection) {
      if (req.collectionID != null) {
        req.collection =
          typeof Zotero.Collections?.getAsync === "function"
            ? await Zotero.Collections.getAsync(req.collectionID)
            : Zotero.Collections.get(req.collectionID);
      } else {
        req.collection = getActiveSelectedCollection();
      }
      if (req.recursive === undefined) {
        req.recursive = getPref("recursiveSubcollections", true) !== false;
      }
    } else if (req.kind === "saved-search" && !req.search && req.searchID != null) {
      req.search =
        typeof Zotero.Searches?.getAsync === "function"
          ? await Zotero.Searches.getAsync(req.searchID)
          : Zotero.Searches.get(req.searchID);
    } else if (req.kind === "library" && !req.libraryID) {
      req.libraryID = getActiveLibraryID();
    }

    const bundle = await ZoteroHarvester.harvestZoteroScope(req, {
      zotero: Zotero,
      core: ConstellationCore,
      taxonomy: tax,
      maxWorks,
      louvainResolution: resolution,
      excludeArchivalSlot8,
    });
    const activeProfiles =
      bundle.isDemo && Array.isArray(bundle.activeProfiles) && bundle.activeProfiles.length
        ? bundle.activeProfiles
        : getActiveResearchObjectives();
    return Object.assign({}, bundle, { activeProfiles, taxonomy: tax });
  }

  // ── 7. Native Zotero PDF Reader & Item Navigation + dc:relation Writer ─────

  async function resolveZoteroItemBySource(source, keyOverride = "") {
    if (!keyOverride && source && typeof source.addRelatedItem === "function") {
      return source;
    }
    const key = String(keyOverride || source?.zotero?.parentKey || source?.zoteroItemKey || "").trim();
    if (!key) return null;
    let libID = Number(source?.zotero?.libraryId || 0);
    if (!libID || Number.isNaN(libID)) {
      // Group items: resolve libraryID from the groups/<groupID> URI prefix
      if (source?.zotero?.libPath && /^groups\/\d+$/.test(source.zotero.libPath)) {
        const m = /groups\/(\d+)/.exec(source.zotero.libPath);
        if (m && Zotero.Groups?.getLibraryIDFromGroupID) {
          try {
            libID = Zotero.Groups.getLibraryIDFromGroupID(Number(m[1]));
          } catch (_) {}
        }
      }
      if (!libID) libID = Zotero.Libraries.userLibraryID;
    }
    try {
      return await Zotero.Items.getByLibraryAndKeyAsync(libID, key);
    } catch (_) {
      return null;
    }
  }

  async function openZoteroUriInProcess(rawUri, opts = {}) {
    const uri = String(rawUri || "").trim();
    if (!/^zotero:\/\//i.test(uri)) return false;
    const openInWindow = Boolean(opts && opts.openInWindow);
    try {
      const m = uri.match(/^zotero:\/\/(open-pdf|select)\/(library|groups\/(\d+))\/items\/([A-Z0-9]+)(?:\?([^#]*))?/i);
      if (!m) return false;
      const mode = m[1].toLowerCase();
      const groupID = m[3] ? Number(m[3]) : null;
      const itemKey = m[4];
      const qs = m[5] || "";
      let libID = Zotero.Libraries.userLibraryID;
      if (groupID && Zotero.Groups?.getLibraryIDFromGroupID) {
        try {
          const gLib = Zotero.Groups.getLibraryIDFromGroupID(groupID);
          if (gLib) libID = gLib;
        } catch (_) {}
      }
      const item = await Zotero.Items.getByLibraryAndKeyAsync(libID, itemKey);
      if (!item || item.deleted) return false;

      if (mode === "open-pdf" && Zotero.Reader && typeof Zotero.Reader.open === "function") {
        const params = new URLSearchParams(qs);
        const annKey = params.get("annotation") || "";
        const rawPageLabel = String(params.get("page") || "").trim();
        const resolvedIdx = await resolvePdfPageIndexForAttachment(item, rawPageLabel, annKey, null);
        const location = {};
        if (annKey) {
          location.annotationID = annKey;
          location.annotationKey = annKey;
        }
        if (resolvedIdx != null && resolvedIdx >= 0) {
          location.pageIndex = resolvedIdx;
        }
        const hasLoc = Object.keys(location).length > 0;
        if (openInWindow && typeof Zotero.Reader._openInNewWindow === "function") {
          await Zotero.Reader._openInNewWindow(item, { location: hasLoc ? location : undefined });
          return true;
        }
        const reader = await Zotero.Reader.open(item.id, hasLoc ? location : undefined, {
          openInWindow,
          openInBackground: false,
          annotationKey: annKey || undefined,
        });
        if (reader && typeof reader.navigate === "function" && hasLoc) {
          try {
            await reader.navigate(location);
          } catch (_) {}
        }
        if (!openInWindow) Zotero.getMainWindow()?.focus?.();
        return true;
      }

      const zp = getActiveMainPane();
      if (zp && typeof zp.selectItem === "function") {
        await zp.selectItem(item.id);
        Zotero.getMainWindow()?.focus?.();
        return true;
      }
    } catch (e) {
      logError(e);
    }
    return false;
  }

  async function resolvePdfPageIndexForAttachment(att, rawPageLabel, annKey = "", source = null) {
    const cleanLabel = String(rawPageLabel || "").trim();
    let calibratedOffset = null;
    try {
      if (att && typeof att.getAnnotations === "function") {
        const anns = att.getAnnotations() || [];
        for (const ann of anns) {
          if (!ann || ann.deleted) continue;
          let posIdx = null;
          try {
            const pos = ann.annotationPosition ? JSON.parse(ann.annotationPosition) : null;
            if (pos && Number.isInteger(pos.pageIndex) && pos.pageIndex >= 0) {
              posIdx = pos.pageIndex;
            }
          } catch (_) {}
          if (annKey && ann.key === annKey && posIdx != null) {
            return posIdx;
          }
          const annLbl = String(ann.annotationPageLabel || "").trim();
          if (cleanLabel && annLbl && annLbl.toLowerCase() === cleanLabel.toLowerCase() && posIdx != null) {
            return posIdx;
          }
          if (calibratedOffset == null && posIdx != null && /^\d+$/.test(annLbl)) {
            calibratedOffset = Number(annLbl) - (posIdx + 1);
          }
        }
      }
    } catch (_) {}

    if (cleanLabel && /^\d+$/.test(cleanLabel)) {
      const wantNum = Number(cleanLabel);
      if (calibratedOffset != null) {
        const idx = wantNum - 1 - calibratedOffset;
        if (idx >= 0) return idx;
      }
      // Check parent item's journal `pages` range (e.g. "565-592" or "565–592")
      try {
        let parentItem = null;
        if (att && att.parentItemID) {
          parentItem = await Zotero.Items.getAsync(att.parentItemID);
        } else if (source) {
          parentItem = await resolveZoteroItemBySource(source);
        }
        if (parentItem && typeof parentItem.getField === "function") {
          const pagesField = String(parentItem.getField("pages") || "").trim();
          const rangeM = /^(\d{1,6})\s*[-–—]\s*(\d{1,6})/.exec(pagesField);
          if (rangeM) {
            const startPg = Number(rangeM[1]);
            const endPg = Number(rangeM[2]);
            if (startPg > 1 && wantNum >= startPg && (endPg < startPg || wantNum <= endPg + 5)) {
              return Math.max(0, wantNum - startPg);
            }
          }
        }
      } catch (_) {}
      return Math.max(0, wantNum - 1);
    }
    return null;
  }

  async function openAtomInZoteroReader(atom, source = null, opts = {}) {
    if (!atom) return false;
    const openInWindow = Boolean(opts && opts.openInWindow);
    let attKey = atom.locator?.zoteroAttachmentKey || source?.zotero?.attachmentKey || "";
    const annKey = atom.locator?.zoteroAnnotationKey || "";
    const rawPageLabel = String(atom.pageLabel || atom.locator?.pageLabel || "").trim();
    const pdfUri = atom.backlinks?.zoteroPdfUri || "";

    if (!attKey && pdfUri) {
      const m = /\/items\/([A-Za-z0-9]+)/.exec(pdfUri);
      if (m) attKey = m[1];
    }

    let att = attKey ? await resolveZoteroItemBySource(source, attKey) : null;
    if (!att && source) {
      const parentItem = await resolveZoteroItemBySource(source);
      if (parentItem && typeof parentItem.getBestAttachment === "function") {
        try {
          att = await parentItem.getBestAttachment();
        } catch (_) {}
      }
      if (!att && parentItem && typeof parentItem.getAttachments === "function" && Zotero.Items) {
        const attIds = parentItem.getAttachments() || [];
        for (const aid of attIds) {
          const cand = typeof Zotero.Items.getAsync === "function" ? await Zotero.Items.getAsync(aid) : Zotero.Items.get(aid);
          if (cand && !cand.deleted && typeof cand.isPDFAttachment === "function" && cand.isPDFAttachment()) {
            att = cand;
            break;
          }
        }
      }
    }

    if (att && Zotero.Reader && typeof Zotero.Reader.open === "function") {
      try {
        let resolvedIdx = await resolvePdfPageIndexForAttachment(att, rawPageLabel, annKey, source);
        if (resolvedIdx == null && typeof atom.locator?.pageIndex === "number" && atom.locator.pageIndex >= 0) {
          resolvedIdx = atom.locator.pageIndex;
        }
        const location = {};
        if (annKey) {
          location.annotationID = annKey;
          location.annotationKey = annKey;
        }
        if (resolvedIdx != null && resolvedIdx >= 0) {
          location.pageIndex = resolvedIdx;
        }
        const hasLoc = Object.keys(location).length > 0;
        if (openInWindow && typeof Zotero.Reader._openInNewWindow === "function") {
          await Zotero.Reader._openInNewWindow(att, { location: hasLoc ? location : undefined });
          return true;
        }
        const reader = await Zotero.Reader.open(att.id, hasLoc ? location : undefined, {
          openInWindow,
          openInBackground: false,
          annotationKey: annKey || undefined,
        });
        if (reader && typeof reader.navigate === "function" && hasLoc) {
          try {
            await reader.navigate(location);
          } catch (_) {}
        }
        if (!openInWindow) Zotero.getMainWindow()?.focus?.();
        return true;
      } catch (e) {
        log(`Reader.open in-process fallback: ${e.message || e}`);
      }
    }

    // Never hand zotero:// URIs to Zotero.launchURL() (triggers OS portal re-entry hang on Flatpak/Linux)
    if (pdfUri && /^zotero:\/\//i.test(String(pdfUri).trim())) {
      const opened = await openZoteroUriInProcess(pdfUri, { openInWindow });
      if (opened) return true;
    }
    if (source?.zotero?.parentKey) {
      return await selectSourceInZotero(source);
    }
    return false;
  }

  function resolveSourceLibraryIdSync(source) {
    let libID = Number(source?.zotero?.libraryId || 0);
    if (!libID || Number.isNaN(libID)) {
      if (source?.zotero?.libPath && /^groups\/\d+$/.test(source.zotero.libPath)) {
        const m = /groups\/(\d+)/.exec(source.zotero.libPath);
        if (m && Zotero.Groups?.getLibraryIDFromGroupID) {
          try {
            libID = Zotero.Groups.getLibraryIDFromGroupID(Number(m[1]));
          } catch (_) {}
        }
      }
      if (!libID && Zotero.Libraries) libID = Zotero.Libraries.userLibraryID;
    }
    return libID || 1;
  }

  function hasSourceNoteInZotero(source, atom = null) {
    try {
      const rawNoteKey = String(atom?.locator?.zoteroNoteKey || atom?.locator?.noteKey || source?.zotero?.noteKey || "")
        .replace(/_N$/, "")
        .trim();
      const libID = resolveSourceLibraryIdSync(source);
      if (rawNoteKey && Zotero.Items && typeof Zotero.Items.getByLibraryAndKey === "function") {
        const nIt = Zotero.Items.getByLibraryAndKey(libID, rawNoteKey);
        if (nIt && !nIt.deleted) return true;
      }
      const pKey = String(source?.zotero?.parentKey || source?.zoteroItemKey || "").replace(/_N$/, "").trim();
      if (pKey && Zotero.Items && typeof Zotero.Items.getByLibraryAndKey === "function") {
        const it = Zotero.Items.getByLibraryAndKey(libID, pKey);
        if (it && !it.deleted) {
          if (typeof it.isNote === "function" && it.isNote()) return true;
          if (typeof it.getNotes === "function" && (it.getNotes(false) || []).length > 0) return true;
        }
      }
    } catch (_) {}
    return false;
  }

  async function openSourceNoteInZotero(source, atom = null, opts = {}) {
    const openInWindow = Boolean(opts && opts.openInWindow);
    try {
      const libID = resolveSourceLibraryIdSync(source);
      let noteItem = null;
      const rawNoteKey = String(atom?.locator?.zoteroNoteKey || atom?.locator?.noteKey || source?.zotero?.noteKey || "")
        .replace(/_N$/, "")
        .trim();
      if (rawNoteKey && Zotero.Items?.getByLibraryAndKeyAsync) {
        noteItem = await Zotero.Items.getByLibraryAndKeyAsync(libID, rawNoteKey);
      }
      if (!noteItem || noteItem.deleted) {
        const pKey = String(source?.zotero?.parentKey || source?.zoteroItemKey || "").replace(/_N$/, "").trim();
        if (pKey && Zotero.Items?.getByLibraryAndKeyAsync) {
          const parentItem = await Zotero.Items.getByLibraryAndKeyAsync(libID, pKey);
          if (parentItem && !parentItem.deleted) {
            if (typeof parentItem.isNote === "function" && parentItem.isNote()) {
              noteItem = parentItem;
            } else if (typeof parentItem.getNotes === "function") {
              const noteIds = parentItem.getNotes(false) || [];
              if (noteIds.length > 0) {
                noteItem = await Zotero.Items.getAsync(noteIds[0]);
              }
            }
          }
        }
      }
      if (!noteItem || noteItem.deleted) return false;
      const pgz = Zotero.AporiaPipelineGuideZotero || (typeof AporiaPipelineGuideZotero !== "undefined" ? AporiaPipelineGuideZotero : null);
      if (pgz && typeof pgz.openZoteroNoteTarget === "function") {
        return await pgz.openZoteroNoteTarget(Zotero, noteItem, { openInWindow });
      }
      const mainWin = Zotero.getMainWindow?.() || null;
      const zp = getActiveMainPane();
      if (openInWindow) {
        if (Zotero.Notes && typeof Zotero.Notes.open === "function") {
          await Zotero.Notes.open(noteItem.id, undefined, { openInWindow: true });
          return true;
        }
        if (zp && typeof zp.openNoteWindow === "function") {
          zp.openNoteWindow(noteItem.id);
          return true;
        }
      }
      if (Zotero.Notes && typeof Zotero.Notes.open === "function") {
        await Zotero.Notes.open(noteItem.id, undefined, { openInWindow: false, window: mainWin || undefined });
        mainWin?.focus?.();
        return true;
      }
      if (zp && typeof zp.selectItem === "function") {
        await zp.selectItem(noteItem.id);
        mainWin?.focus?.();
        return true;
      }
    } catch (e) {
      logError(e);
    }
    return false;
  }

  async function selectSourceInZotero(source) {
    const item = await resolveZoteroItemBySource(source);
    const zp = getActiveMainPane();
    if (item && zp && typeof zp.selectItem === "function") {
      try {
        await zp.selectItem(item.id);
        Zotero.getMainWindow()?.focus?.();
        return true;
      } catch (e) {
        logError(e);
      }
    }
    if (source?.zotero?.parentKey) {
      return await openZoteroUriInProcess(
        `zotero://select/${source.zotero.libPath || "library"}/items/${source.zotero.parentKey}`
      );
    }
    return false;
  }

  async function linkZoteroDcRelation(srcA, srcB) {
    const itemA = await resolveZoteroItemBySource(srcA);
    const itemB = await resolveZoteroItemBySource(srcB);
    if (!itemA || !itemB) {
      throw new Error("Both papers must exist in your Zotero library to link dc:relation.");
    }
    for (const it of [itemA, itemB]) {
      const caps = inspectZoteroLibraryCapabilities(it.libraryID);
      if (!caps.canWriteNotes) {
        showProgressNote("Read-Only Zotero Group", [`"${caps.libraryName}" is read-only: related-item links were not written.`]);
        return false;
      }
    }
    if (itemA.id === itemB.id) return false;
    itemA.addRelatedItem(itemB);
    itemB.addRelatedItem(itemA);
    await itemA.saveTx();
    await itemB.saveTx();
    const labelA =
      srcA?.displayAuthorYear ||
      srcA?.title ||
      (typeof itemA.getField === "function" ? itemA.getField("title") : "") ||
      itemA.key ||
      "Source A";
    const labelB =
      srcB?.displayAuthorYear ||
      srcB?.title ||
      (typeof itemB.getField === "function" ? itemB.getField("title") : "") ||
      itemB.key ||
      "Source B";
    showProgressNote("🔗 Linked Zotero Related Items", [
      `${labelA} ↔ ${labelB}`,
    ]);
    return true;
  }


  // ── 7b. Shared Group Library Capabilities & Pinned Lab Standard (v1.1.0) ──

  function inspectZoteroLibraryCapabilities(libraryID = null) {
    return ZoteroHarvester.inspectLibraryCapabilities(libraryID || getActiveLibraryID(), Zotero);
  }

  async function findGroupStandardPinNote(libraryID = null) {
    const libID = libraryID || getActiveLibraryID();
    try {
      const s = new Zotero.Search();
      s.libraryID = libID;
      s.addCondition("itemType", "is", "note");
      s.addCondition("tag", "is", ZoteroHarvester.GROUP_STANDARD_PIN_TAG);
      const ids = await s.search();
      let best = null;
      for (const id of ids || []) {
        const n = await Zotero.Items.getAsync(id);
        if (!n || n.deleted) continue;
        if (!best || String(n.dateModified || "") > String(best.dateModified || "")) best = n;
      }
      return best;
    } catch (e) {
      logError(e);
      return null;
    }
  }

  async function getGroupStandardStatus(libraryID = null) {
    const libID = libraryID || getActiveLibraryID();
    const caps = inspectZoteroLibraryCapabilities(libID);
    const note = await findGroupStandardPinNote(libID);
    const pinned = note ? ZoteroHarvester.parseGroupStandardPin(note.getNote()) : null;
    const cmp = ZoteroHarvester.compareGroupStandardPalette(resolveTaxonomy().slots, pinned);
    return Object.assign({}, cmp, { caps, pinned, noteKey: note ? note.key : "" });
  }

  /** Applies the pinned lab palette locally and rebroadcasts it across the suite. */
  async function syncPaletteFromGroupStandard(libraryID = null) {
    const status = await getGroupStandardStatus(libraryID);
    if (!status.pinned) return { synced: false, reason: "No pinned lab standard in this library." };
    applyPaletteLocally(status.pinned.slots);
    try {
      syncPaletteAcrossSuite();
    } catch (e) {
      logError(e);
    }
    notifyUiListeners("group-standard-sync");
    return { synced: true, version: status.version, packName: status.packName };
  }

  /** Read-only / no-permission fallback: save a generated note body as an eye-safe OLED dark local HTML file. */
  async function saveNoteHtmlLocallyFallback(html, fileStem, caps, win = null) {
    const safeTitle = String(fileStem || "Constellation Export")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
    const oledDoc = [
      "<!DOCTYPE html>",
      '<html lang="en"><head><meta charset="utf-8"><meta name="color-scheme" content="dark light">',
      `<title>${safeTitle}</title>`,
      "<style>",
      "html,body{margin:0;padding:24px 28px;background:#05070a;color:#e6edf7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;line-height:1.55;}",
      "body{max-width:960px;margin:0 auto;}",
      "a{color:#38bdf8;} code,pre{background:#0f1623;color:#dbe6f5;padding:2px 5px;border-radius:4px;}",
      "blockquote{border-left:3px solid #38bdf8;margin:10px 0;padding:6px 12px;background:#0c121e;}",
      "table{border-collapse:collapse;width:100%;} th,td{border:1px solid rgba(148,163,184,0.22);padding:6px 8px;text-align:left;}",
      "@media print{html,body{background:#ffffff;color:#0f172a;} a{color:#0369a1;} blockquote{background:#f8fafc;}}",
      "</style></head><body>",
      html,
      "</body></html>",
    ].join("\n");
    const path = await saveTextViaPicker(win, `${fileStem}.html`, oledDoc, {
      title: `${caps.readOnlyTooltip || "Read-Only Zotero Library"}: save ${fileStem} locally`,
      filterLabel: "HTML (*.html)",
      filterMask: "*.html",
    });
    showProgressNote("📁 Saved Locally (Read-Only Group)", [path || "Export cancelled."]);
    return null;
  }

  // ── 8. Exporters (SVG, PDF, HTML Brief, CSV, MD, Excalidraw & Zotero Notes) ─

  async function saveTextViaPicker(win, defaultName, content, { title = "Save Export", filterLabel = "All Files", filterMask = "*" } = {}) {
    const w = win || (!isDead(constellationWin) ? constellationWin : null) || Zotero.getMainWindow?.();
    if (!w) return null;
    const fp = Components.classes["@mozilla.org/filepicker;1"].createInstance(Components.interfaces.nsIFilePicker);
    initFilePickerSafe(fp, w, title, fp.modeSave);
    const rawName = String(defaultName || "Constellation_Export").trim();
    const extMatch = /(\.[a-z0-9.]{1,16})$/i.exec(rawName);
    const ext = extMatch ? extMatch[1] : ".txt";
    const stem = extMatch ? rawName.slice(0, -ext.length) : rawName;
    fp.defaultString = sanitizeFileName(stem) + ext;
    fp.appendFilter(filterLabel, filterMask);
    fp.appendFilters(fp.filterAll);
    const rv = await new Promise((resolve) => fp.open(resolve));
    if (rv !== fp.returnOK && rv !== fp.returnReplace) return null;
    if (!fp.file?.path) return null;
    await IOUtils.writeUTF8(fp.file.path, String(content || ""));
    return fp.file.path;
  }

  async function saveBinaryViaPicker(win, defaultName, bytes, { title = "Save Binary Export", filterLabel = "PDF Document (*.pdf)", filterMask = "*.pdf" } = {}) {
    const w = win || (!isDead(constellationWin) ? constellationWin : null) || Zotero.getMainWindow?.();
    if (!w) return null;
    const fp = Components.classes["@mozilla.org/filepicker;1"].createInstance(Components.interfaces.nsIFilePicker);
    initFilePickerSafe(fp, w, title, fp.modeSave);
    const rawName = String(defaultName || "Constellation_Mural.pdf").trim();
    const extMatch = /(\.[a-z0-9]{1,8})$/i.exec(rawName);
    const ext = extMatch ? extMatch[1] : ".pdf";
    const stem = extMatch ? rawName.slice(0, -ext.length) : rawName;
    fp.defaultString = sanitizeFileName(stem) + ext;
    fp.appendFilter(filterLabel, filterMask);
    fp.appendFilters(fp.filterAll);
    const rv = await new Promise((resolve) => fp.open(resolve));
    if (rv !== fp.returnOK && rv !== fp.returnReplace) return null;
    if (!fp.file?.path) return null;
    const u8 =
      bytes && bytes.BYTES_PER_ELEMENT === 1 && typeof bytes.length === "number"
        ? new Uint8Array(bytes)
        : bytes && typeof bytes.byteLength === "number"
        ? new Uint8Array(bytes)
        : new Uint8Array(bytes || 0);
    await IOUtils.write(fp.file.path, u8);
    return fp.file.path;
  }

  function generateExportPayload(kind, state, { theme = null, dateISO = "" } = {}) {
    const corpus = state?.corpus;
    const offlineGraph = state?.offlineGraph;
    if (!corpus || !offlineGraph) throw new Error("No analyzed corpus loaded.");
    const resolvedTheme = String(theme || getPref("mural.theme", "dark") || "dark");
    const stamp = dateISO || new Date().toISOString().slice(0, 10);
    const scopeSlug = sanitizeFileName(corpus.scopeLabel || "Corpus");
    const vaultName = getObsidianVaultName();
    const mode = state.mode === "epoche" ? "epoche" : "objective";
    const bundle = {
      corpus,
      offlineGraph,
      trackA: state.trackA || null,
      trackB: state.trackB || null,
      activeProfiles: state.activeProfiles || [],
    };

    if (kind === "svg") {
      const out = ConstellationCore.renderConstellationMuralSVG(bundle, {
        theme: resolvedTheme,
        mode,
        obsidianVaultName: vaultName,
        dateISO: stamp,
      });
      return {
        fileName: `Constellation Mural - ${scopeSlug} (${resolvedTheme}).svg`,
        content: out.svg,
        isBinary: false,
        meta: out,
        filterLabel: "Scalable Vector Graphics (*.svg)",
        filterMask: "*.svg",
      };
    }
    if (kind === "pdf") {
      const out = ConstellationCore.renderConstellationMuralPDF(bundle, {
        theme: resolvedTheme,
        mode,
        obsidianVaultName: vaultName,
        dateISO: stamp,
      });
      return {
        fileName: `Constellation Mural - ${scopeSlug} (${resolvedTheme}).pdf`,
        bytes: out.bytes,
        isBinary: true,
        meta: out,
        filterLabel: "PDF Document (*.pdf)",
        filterMask: "*.pdf",
      };
    }
    if (kind === "excalidraw") {
      const out = ConstellationCore.renderConstellationMuralExcalidraw(bundle, {
        theme: resolvedTheme,
        mode,
        dateISO: stamp,
      });
      return {
        fileName: `Constellation Mural - ${scopeSlug}.excalidraw.md`,
        content: out.markdown,
        isBinary: false,
        meta: out,
        filterLabel: "Obsidian Excalidraw (*.excalidraw.md)",
        filterMask: "*.md",
      };
    }
    if (kind === "html") {
      const html = ConstellationCore.renderStandaloneAdvisorBriefHTML({
        corpus,
        offlineGraph,
        trackA: state.trackA || null,
        trackB: state.trackB || null,
        activeProfiles: state.activeProfiles || [],
        mode,
      });
      return {
        fileName: `Constellation Advisor Brief - ${scopeSlug}.html`,
        content: html,
        isBinary: false,
        filterLabel: "Standalone Interactive HTML (*.html)",
        filterMask: "*.html",
      };
    }
    if (kind === "paradigm-timeline-svg") {
      const svg = ConstellationCore.renderParadigmTimelineSVG(corpus, offlineGraph, { theme });
      return {
        fileName: `Paradigm Timeline - ${scopeSlug}.svg`,
        content: svg,
        isBinary: false,
        filterLabel: "SVG Vector Graphic (*.svg)",
        filterMask: "*.svg",
      };
    }
    if (kind === "prisma-tarcis-md") {
      const md = ConstellationCore.formatPrismaTarcisLogMD(state.snowballResult, { scopeName: corpus.scopeLabel || "Corpus" });
      return {
        fileName: `PRISMA TARCiS Log - ${scopeSlug}.md`,
        content: md,
        isBinary: false,
        filterLabel: "Markdown (*.md)",
        filterMask: "*.md",
      };
    }
    if (kind === "obsidian-base") {
      const yaml = ConstellationCore.exportObsidianBaseYAML({
        scopeFolder: "_Literature_Notes",
        scopeName: corpus.scopeLabel || "Corpus",
      });
      return {
        fileName: `Constellation Base - ${scopeSlug}.base`,
        content: yaml,
        isBinary: false,
        filterLabel: "Obsidian Base (*.base)",
        filterMask: "*.base",
      };
    }
    if (kind === "csv") {
      const csv = ConstellationCore.exportCorpusMatrixCSV({
        corpus,
        offlineGraph,
        trackA: state.trackA || null,
        activeProfiles: state.activeProfiles || [],
      });
      return {
        fileName: `Constellation Matrix - ${scopeSlug}.csv`,
        content: csv,
        isBinary: false,
        filterLabel: "CSV Spreadsheet (*.csv)",
        filterMask: "*.csv",
      };
    }
    if (kind === "scaffold") {
      const md = ConstellationCore.formatLiteratureScaffoldMD(state.trackA || null, corpus);
      return {
        fileName: `Literature Synthesis Scaffold - ${scopeSlug}.md`,
        content: md,
        isBinary: false,
        filterLabel: "Markdown Document (*.md)",
        filterMask: "*.md",
      };
    }
    if (kind === "report-md") {
      const md = ConstellationCore.formatSynthesisReportMD({
        corpus,
        offlineGraph,
        trackA: state.trackA || null,
        trackB: state.trackB || null,
        activeProfiles: state.activeProfiles || [],
        mode,
        dateISO: stamp,
      });
      return {
        fileName: `Constellation Synthesis Report - ${scopeSlug}.md`,
        content: md,
        isBinary: false,
        filterLabel: "Markdown Document (*.md)",
        filterMask: "*.md",
      };
    }
    throw new Error(`Unknown export kind: ${kind}`);
  }

  async function exportViaPicker(kind, state, { theme = null, win = null } = {}) {
    const payload = generateExportPayload(kind, state, { theme });
    const savedPath = payload.isBinary
      ? await saveBinaryViaPicker(win, payload.fileName, payload.bytes, {
          title: `Export ${payload.fileName}`,
          filterLabel: payload.filterLabel,
          filterMask: payload.filterMask,
        })
      : await saveTextViaPicker(win, payload.fileName, payload.content, {
          title: `Export ${payload.fileName}`,
          filterLabel: payload.filterLabel,
          filterMask: payload.filterMask,
        });
    if (savedPath) {
      showProgressNote("📦 Constellation Export Saved", [savedPath]);
    }
    return savedPath;
  }

  async function findOrCreateCollectionByName(libraryID, name) {
    const targetName = String(name || "").trim();
    if (!targetName) return null;
    const libID = libraryID || Zotero.Libraries.userLibraryID;
    const rawCols = await Zotero.Collections.getByLibrary(libID, false);
    const allCols = Array.isArray(rawCols) ? rawCols : [];
    const existing = allCols.find((c) => c && String(c.name || "").trim() === targetName);
    if (existing) return existing;
    const col = new Zotero.Collection();
    col.libraryID = libID;
    col.name = targetName;
    await col.saveTx();
    return col;
  }

  async function saveSynthesisReportAsZoteroNote(state, { libraryID = null, collectionName = null } = {}) {
    const libID = libraryID || getActiveLibraryID() || Zotero.Libraries.userLibraryID;
    const colName = String(collectionName ?? getPref("reportCollection", "🌌 Constellation Reports")).trim();
    const html = ZoteroHarvester.buildConstellationReportZoteroHTML({
      corpus: state?.corpus,
      offlineGraph: state?.offlineGraph,
      trackA: state?.trackA || null,
      trackB: state?.trackB || null,
      reviewer2Ai: state?.reviewer2Ai || null,
      activeProfiles: state?.activeProfiles || [],
      mode: state?.mode || "unified",
    });

    const caps = inspectZoteroLibraryCapabilities(libID);
    if (!caps.canWriteNotes) return saveNoteHtmlLocallyFallback(html, "Constellation Synthesis Report", caps);

    const note = new Zotero.Item("note");
    note.libraryID = libID;
    note.setNote(html);
    note.addTag("#constellation-report");
    if (colName) {
      const col = await findOrCreateCollectionByName(libID, colName);
      if (col) note.addToCollection(col.id);
    }
    await note.saveTx();
    showProgressNote("📝 Saved Synthesis Report Note to Zotero", [
      colName ? `Collection: ${colName}` : "Saved to My Library",
    ]);
    return note;
  }

  async function saveSerendipityHypothesisAsZoteroNote(roll, corpus, { libraryID = null, collectionName = null } = {}) {
    const libID = libraryID || getActiveLibraryID() || Zotero.Libraries.userLibraryID;
    const colName = String(collectionName ?? getPref("reportCollection", "🌌 Constellation Reports")).trim();
    const html = ZoteroHarvester.buildSerendipityHypothesisZoteroHTML(roll, corpus);
    const caps = inspectZoteroLibraryCapabilities(libID);
    if (!caps.canWriteNotes) return saveNoteHtmlLocallyFallback(html, "Serendipity Hypothesis", caps);

    const note = new Zotero.Item("note");
    note.libraryID = libID;
    note.setNote(html);
    note.addTag("#constellation-hypothesis");
    if (colName) {
      const col = await findOrCreateCollectionByName(libID, colName);
      if (col) note.addToCollection(col.id);
    }
    await note.saveTx();
    showProgressNote("🎲 Logged Serendipity Hypothesis Note to Zotero", [
      colName ? `Saved in ${colName}` : "Saved to My Library",
    ]);
    return note;
  }

  function escDialHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  async function saveDialecticalPairAsZoteroNote(payload, { libraryID = null, collectionName = null } = {}) {
    const p = payload || {};
    const srcA = p.sourceA || {};
    const srcB = p.sourceB || {};
    const atomA = p.atomA || null;
    const atomB = p.atomB || null;
    const stance = String(p.stance || "Contradicts").trim();
    const synthesis = String(p.synthesis || "").trim();
    const libID = libraryID || getActiveLibraryID() || Zotero.Libraries.userLibraryID;
    const colName = String(collectionName ?? getPref("reportCollection", "🌌 Constellation Reports")).trim();

    const lblA = escDialHtml(srcA.displayAuthorYear || srcA.title || "Source A");
    const lblB = escDialHtml(srcB.displayAuthorYear || srcB.title || "Source B");
    const safeZotHref = (u) => {
      const s = String(u || "").trim();
      return /^zotero:\/\//i.test(s) ? escDialHtml(s) : "";
    };
    const hrefA = safeZotHref(atomA && atomA.backlinks && atomA.backlinks.zoteroPdfUri);
    const hrefB = safeZotHref(atomB && atomB.backlinks && atomB.backlinks.zoteroPdfUri);
    const linkA = hrefA ? ` (<a href="${hrefA}">p. ${escDialHtml(atomA.pageLabel || "1")}</a>)` : "";
    const linkB = hrefB ? ` (<a href="${hrefB}">p. ${escDialHtml(atomB.pageLabel || "1")}</a>)` : "";
    const qA = atomA ? `&ldquo;${escDialHtml(atomA.verbatimQuote)}&rdquo;${linkA}` : `<em>${escDialHtml(srcA.title || "")}</em>`;
    const qB = atomB ? `&ldquo;${escDialHtml(atomB.verbatimQuote)}&rdquo;${linkB}` : `<em>${escDialHtml(srcB.title || "")}</em>`;

    const html = [
      `<div data-tct-dialectical-pair="1">`,
      `<h1>Dialectical Pair (${escDialHtml(stance)}): ${lblA} &harr; ${lblB}</h1>`,
      `<blockquote><p><strong>Thesis (${lblA}):</strong> ${qA}</p>`,
      `<p><strong>${escDialHtml(stance)} (${lblB}):</strong> ${qB}</p></blockquote>`,
      synthesis ? `<p><strong>Dialectical Synthesis:</strong> ${escDialHtml(synthesis)}</p>` : "",
      `</div>`,
    ].filter(Boolean).join("\n");

    const caps = inspectZoteroLibraryCapabilities(libID);
    if (!caps.canWriteNotes) return saveNoteHtmlLocallyFallback(html, "Dialectical Pair Synthesis", caps);

    const note = new Zotero.Item("note");
    note.libraryID = libID;
    note.setNote(html);
    note.addTag("#constellation-synthesis");
    note.addTag("#dialectical-pair");
    if (colName) {
      const col = await findOrCreateCollectionByName(libID, colName);
      if (col) note.addToCollection(col.id);
    }
    await note.saveTx();

    if (p.linkDcRelation !== false) {
      const keyA = (srcA.zotero && srcA.zotero.parentKey) || srcA.zoteroItemKey || "";
      const keyB = (srcB.zotero && srcB.zotero.parentKey) || srcB.zoteroItemKey || "";
      if (keyA && keyB) {
        try {
          const normSrcA = srcA.zotero && srcA.zotero.parentKey
            ? srcA
            : Object.assign({}, srcA, { zotero: { parentKey: keyA, libraryId: libID } });
          const normSrcB = srcB.zotero && srcB.zotero.parentKey
            ? srcB
            : Object.assign({}, srcB, { zotero: { parentKey: keyB, libraryId: libID } });
          await linkZoteroDcRelation(normSrcA, normSrcB);
        } catch (_) {}
      }
    }

    showProgressNote("⚖️ Saved Dialectical Pair Note to Zotero", [
      `${srcA.displayAuthorYear || "Paper A"} ↔ ${srcB.displayAuthorYear || "Paper B"} (${stance})`,
    ]);
    return note;
  }

  function getCitationProvenanceAuditMap() {
    const out = {};
    try {
      const cp = Zotero.CitationProvenance;
      if (!cp) return out;
      const byKey = cp._lastAuditByItemKey || (cp.api && cp.api._lastAuditByItemKey);
      if (byKey && typeof byKey === "object") {
        for (const [k, v] of Object.entries(byKey)) {
          const st = typeof v === "string" ? v : (v && (v.status || v.auditStatus)) || "";
          if (k && st) out[String(k).toUpperCase()] = String(st);
        }
      }
    } catch (_) {}
    return out;
  }

  async function cycleSourceMatrixFieldTag(source, fieldKey, currentValue) {
    const nextValue = ConstellationCore.nextMatrixFieldCycleValue(fieldKey, currentValue);
    const nextTag = ConstellationCore.matrixFieldValueToZoteroTag(fieldKey, nextValue);
    const item = await resolveZoteroItemBySource(source);
    if (!item || item.deleted) {
      return { ok: true, persisted: false, nextValue, tag: nextTag };
    }
    const caps = inspectZoteroLibraryCapabilities(item.libraryID);
    if (!caps || caps.canEditItems === false) {
      return { ok: true, persisted: false, nextValue, tag: nextTag };
    }
    const curTags = typeof item.getTags === "function" ? item.getTags() || [] : [];
    for (const t of curTags) {
      const tStr = String((t && t.tag) || t || "").trim();
      if (tStr && ConstellationCore.isMatrixManagedZoteroTag(tStr, fieldKey)) {
        item.removeTag(tStr);
      }
    }
    if (nextTag) {
      item.addTag(nextTag);
    }
    await item.saveTx();
    if (source) {
      const filtered = (Array.isArray(source.tags) ? source.tags : []).filter(
        (t) => !ConstellationCore.isMatrixManagedZoteroTag(t, fieldKey)
      );
      if (nextTag) filtered.push(nextTag);
      source.tags = filtered;
    }
    notifyUiListeners("matrix-tag-cycled");
    return { ok: true, persisted: true, nextValue, tag: nextTag };
  }

  async function saveSynthesisMatrixAsZoteroNote(model, { scopeLabel = "Synthesis Matrix", libraryID = null, collectionName = null, win = null } = {}) {
    const m = model || { columnMode: "slots", columns: [], rows: [], summary: {} };
    const s = m.summary || {};
    const libID = libraryID || getActiveLibraryID() || Zotero.Libraries.userLibraryID;
    const colName = String(collectionName ?? getPref("reportCollection", "🌌 Constellation Reports")).trim();

    const thCells = ["Source", "Year", "Citekey", "Tier", "PRISMA", "Stance", ...(m.columns || []).map((c) => c.label)]
      .map((hTxt) => `<th>${escDialHtml(hTxt)}</th>`)
      .join("");
    const bodyRows = (m.rows || [])
      .map((r) => {
        const dyn = (m.columns || []).map((c) => {
          const cell = (r.cells && r.cells[c.key]) || {};
          if (c.kind === "gap_signal") {
            return escDialHtml((cell.badges || []).map((b) => b.label).join(", ") || "—");
          }
          if (c.kind === "gap_excerpt") {
            return cell.excerpt ? `&ldquo;${escDialHtml(cell.excerpt.slice(0, 140))}${cell.excerpt.length > 140 ? "&hellip;" : ""}&rdquo;` : "—";
          }
          if (typeof cell.count === "number" && ["slot", "objective", "slot_ref", "slot_multi", "gap_count"].includes(c.kind)) {
            return cell.count > 0 ? String(cell.count) : "&middot;";
          }
          return escDialHtml(cell.displayLabel || cell.value || "—");
        });
        const tds = [
          escDialHtml(r.title || ""),
          escDialHtml(r.year || "—"),
          escDialHtml(r.citekey ? `@${String(r.citekey).replace(/^@/, "")}` : "—"),
          escDialHtml(r.readingTier || "—"),
          escDialHtml(r.prismaStatus || "—"),
          escDialHtml(r.stance || "—"),
          ...dyn,
        ]
          .map((v) => `<td>${v}</td>`)
          .join("");
        return `<tr>${tds}</tr>`;
      })
      .join("\n");

    const html = [
      `<div data-tct-report="1" data-tct-synthesis-matrix="1">`,
      `<h1>Synthesis Matrix &mdash; ${escDialHtml(scopeLabel)} (${escDialHtml(m.columnMode || "slots")})</h1>`,
      `<p><strong>Corpus Telemetry:</strong> ${Number(s.codedSourcesCount || 0)}/${Number(s.totalPapers || 0)} coded sources &middot; ${Number(s.totalCoded || 0)} verbatim passages &middot; ${Number(s.clusterCount || 0)} Louvain clusters &middot; ${Number(s.openGapTotal || 0)} open gaps &middot; ${Number(s.maverickCount || 0)} mavericks</p>`,
      `<table><thead><tr>${thCells}</tr></thead><tbody>${bodyRows}</tbody></table>`,
      `</div>`,
    ].join("\n");

    const caps = inspectZoteroLibraryCapabilities(libID);
    if (!caps.canWriteNotes) return saveNoteHtmlLocallyFallback(html, `Synthesis Matrix - ${scopeLabel}`, caps, win);

    const note = new Zotero.Item("note");
    note.libraryID = libID;
    note.setNote(html);
    note.addTag("#constellation-report");
    note.addTag("#synthesis-matrix");
    if (colName) {
      const col = await findOrCreateCollectionByName(libID, colName);
      if (col) note.addToCollection(col.id);
    }
    await note.saveTx();
    showProgressNote("📝 Saved Synthesis Matrix Note to Zotero", [
      colName ? `Collection: ${colName}` : "Saved to My Library",
    ]);
    return note;
  }

  async function exportSynthesisMatrixViaPicker(kind, { model = null, corpus = null, offlineGraph = null, activeProfiles = [], scopeLabel = "Synthesis Matrix", win = null } = {}) {
    const scopeSlug = sanitizeFileName(scopeLabel || "Synthesis_Matrix");
    if (kind === "matrix-md") {
      const md = ConstellationCore.formatSynthesisMatrixShareMarkdown(model, { scopeLabel });
      return await saveTextViaPicker(win, `Synthesis Matrix - ${scopeSlug}.md`, md, {
        title: "Export Synthesis Matrix (.md)",
        filterLabel: "Markdown Document (*.md)",
        filterMask: "*.md",
      });
    }
    if (kind === "matrix-csv") {
      const csv = ConstellationCore.exportCorpusMatrixCSV({
        corpus: corpus || { sources: [], atoms: [] },
        offlineGraph: offlineGraph || null,
        activeProfiles: activeProfiles || [],
      });
      return await saveTextViaPicker(win, `Synthesis Matrix - ${scopeSlug}.csv`, csv, {
        title: "Export Corpus Synthesis Matrix (.csv)",
        filterLabel: "CSV Spreadsheet (*.csv)",
        filterMask: "*.csv",
      });
    }
    if (kind === "obsidian-base") {
      const yaml = ConstellationCore.exportObsidianBaseYAML({
        scopeFolder: "_Literature_Notes",
        scopeName: scopeLabel,
      });
      return await saveTextViaPicker(win, `Synthesis_Matrix_${scopeSlug}.base`, yaml, {
        title: "Export Obsidian Synthesis Matrix (.base)",
        filterLabel: "Obsidian Base (*.base)",
        filterMask: "*.base",
      });
    }
    return null;
  }

  function isSynthesisMatrixWindowReachable() {
    if (!alive) return false;
    try {
      const reg = Components.classes["@mozilla.org/chrome/chrome-registry;1"].getService(
        Components.interfaces.nsIChromeRegistry
      );
      const resolved = reg.convertChromeURL(
        Services.io.newURI("chrome://taxonomy-constellation/content/synthesis-matrix.xhtml")
      );
      if (!resolved || !resolved.spec) return false;
      const spec = String(resolved.spec);
      if (spec.startsWith("jar:")) {
        const innerSpec = spec.slice(4).split("!/")[0];
        if (innerSpec.startsWith("file://")) {
          const fUri = Services.io.newURI(innerSpec).QueryInterface(Components.interfaces.nsIFileURL);
          if (!fUri.file || !fUri.file.exists()) return false;
        }
      } else if (spec.startsWith("file://")) {
        const fUri = resolved.QueryInterface(Components.interfaces.nsIFileURL);
        if (!fUri.file || !fUri.file.exists()) return false;
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function resolveDefaultInteractiveScope(zpHint = null) {
    const zp = zpHint || getActiveMainPane();
    const sel = getSelectedItemsSync();
    const col = getActiveSelectedCollection(zp);
    if (sel.length >= 2) return { kind: "items", items: sel, label: `Selected Items (${sel.length})` };
    if (col) return { kind: "collection", collection: col, recursive: getPref("recursiveSubcollections", true) !== false };
    if (sel.length === 1) return { kind: "items", items: sel, label: "Selected Items (1)" };
    return { kind: "demo" };
  }

  function openSynthesisMatrixWindow({ scope = null, columnMode = null, rowFilter = null, parentWin = null } = {}) {
    if (!isSynthesisMatrixWindowReachable()) {
      const alertHost =
        (!isDead(Zotero.getMainWindow?.()) ? Zotero.getMainWindow() : null) ||
        (!isDead(parentWin) ? parentWin : null);
      try {
        Services.prompt.alert(
          alertHost,
          "Synthesis Matrix Unavailable",
          "The Taxonomy Constellation plugin package is missing, uninstalled, or changed on disk. Reinstall zotero-taxonomy-constellation.xpi via Tools → Plugins and restart Zotero."
        );
      } catch (_) {}
      return null;
    }

    try {
      const existing =
        (synthesisMatrixWin && !isDead(synthesisMatrixWin) ? synthesisMatrixWin : null) ||
        Services.wm.getMostRecentWindow("tct-synthesis-matrix-window");
      if (existing && !isDead(existing)) {
        const hasLoadedDoc = Boolean(existing.document?.getElementById("tct-matrix-root"));
        if (!hasLoadedDoc) {
          try { existing.close(); } catch (_) {}
          synthesisMatrixWin = null;
        } else {
          existing.focus();
          if ((scope || columnMode || rowFilter) && existing.TaxonomySynthesisMatrixUI?.applyLaunchOptions) {
            existing.TaxonomySynthesisMatrixUI.applyLaunchOptions({ scope, columnMode, rowFilter });
          }
          synthesisMatrixWin = existing;
          return existing;
        }
      }
    } catch (_) {}

    const mainWin = Zotero.getMainWindow?.();
    const win = (!isDead(mainWin) ? mainWin : null) || (!isDead(parentWin) ? parentWin : null);
    if (!win) return null;
    const io = {
      api: Zotero.TaxonomyConstellation?.api || null,
      ConstellationCore,
      VisualBookCore,
      ZoteroHarvester,
      Zotero,
      Services,
      Components,
      initialScope: scope || resolveDefaultInteractiveScope(),
      initialColumnMode: columnMode || null,
      initialRowFilter: rowFilter || null,
    };
    const features = "chrome,dialog=no,centerscreen,resizable,width=1360,height=860";
    const dlg = win.openDialog(
      "chrome://taxonomy-constellation/content/synthesis-matrix.xhtml",
      "tct-synthesis-matrix-window",
      features,
      io
    );
    synthesisMatrixWin = dlg;
    try {
      dlg?.focus?.();
    } catch (_) {}
    return dlg;
  }

  // ── 9. Stay-Open Constellation Window Launcher ─────────────────────────────

  function isConstellationWindowReachable() {
    if (!alive) return false;
    try {
      const reg = Components.classes["@mozilla.org/chrome/chrome-registry;1"].getService(
        Components.interfaces.nsIChromeRegistry
      );
      const resolved = reg.convertChromeURL(
        Services.io.newURI("chrome://taxonomy-constellation/content/constellation.xhtml")
      );
      if (!resolved || !resolved.spec) return false;
      const spec = String(resolved.spec);
      if (spec.startsWith("jar:")) {
        const innerSpec = spec.slice(4).split("!/")[0];
        if (innerSpec.startsWith("file://")) {
          const fUri = Services.io.newURI(innerSpec).QueryInterface(Components.interfaces.nsIFileURL);
          if (!fUri.file || !fUri.file.exists()) return false;
        }
      } else if (spec.startsWith("file://")) {
        const fUri = resolved.QueryInterface(Components.interfaces.nsIFileURL);
        if (!fUri.file || !fUri.file.exists()) return false;
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function openConstellationWindow({ scope = null, parentWin = null, focusSourceId = null, focusQuery = null } = {}) {
    if (!isConstellationWindowReachable()) {
      const alertHost =
        (!isDead(Zotero.getMainWindow?.()) ? Zotero.getMainWindow() : null) ||
        (!isDead(parentWin) ? parentWin : null);
      try {
        Services.prompt.alert(
          alertHost,
          "Taxonomy Constellation Unavailable",
          "The Taxonomy Constellation plugin package is missing, uninstalled, or changed on disk. Reinstall zotero-taxonomy-constellation.xpi via Tools → Plugins and restart Zotero."
        );
      } catch (_) {}
      return null;
    }

    try {
      const existing =
        (constellationWin && !isDead(constellationWin) ? constellationWin : null) ||
        Services.wm.getMostRecentWindow("tct-constellation-window");
      if (existing && !isDead(existing)) {
        const hasLoadedDoc = Boolean(existing.document?.getElementById("tct-root"));
        if (!hasLoadedDoc) {
          try {
            existing.close();
          } catch (_) {}
          constellationWin = null;
        } else {
          existing.focus();
          if ((focusSourceId || focusQuery) && existing.TaxonomyConstellationUI?.queueFocus) {
            existing.TaxonomyConstellationUI.queueFocus(focusQuery, focusSourceId);
          }
          if (scope && existing.TaxonomyConstellationUI?.loadScope) {
            existing.TaxonomyConstellationUI.loadScope(scope);
          } else if (focusSourceId && existing.TaxonomyConstellationUI?.focusSource) {
            existing.TaxonomyConstellationUI.focusSource(focusSourceId);
          }
          constellationWin = existing;
          return existing;
        }
      }
    } catch (_) {}

    const mainWin = Zotero.getMainWindow?.();
    const win = (!isDead(mainWin) ? mainWin : null) || (!isDead(parentWin) ? parentWin : null);
    if (!win) return null;
    const io = {
      api: Zotero.TaxonomyConstellation?.api || null,
      ConstellationCore,
      VisualBookCore,
      ZoteroHarvester,
      Zotero,
      Services,
      Components,
      initialScope: scope || null,
      initialFocusSourceId: focusSourceId || null,
      initialFocusQuery: focusQuery || null,
    };
    const features = "chrome,dialog=no,centerscreen,resizable,width=1360,height=860";
    const dlg = win.openDialog(
      "chrome://taxonomy-constellation/content/constellation.xhtml",
      "tct-constellation-window",
      features,
      io
    );
    constellationWin = dlg;
    try {
      dlg?.focus?.();
    } catch (_) {}
    return dlg;
  }

  // ── 10. Zotero 7 Menus & Preference Pane (Zero Leaks on Shutdown) ──────────

  let menusConsolidated = false;

  function isMenuConsolidated() {
    try {
      return Boolean(
        Zotero.ResearcherSuiteRegistry &&
        typeof Zotero.ResearcherSuiteRegistry.isMenuConsolidated === "function" &&
        Zotero.ResearcherSuiteRegistry.isMenuConsolidated()
      );
    } catch (_) {
      return false;
    }
  }

  function syncConsolidatedMenus() {
    if (!alive) return;
    const nextConsolidated = isMenuConsolidated();
    if (nextConsolidated === menusConsolidated && (usingMenuManager || menuListeners.length > 0)) return;
    menusConsolidated = nextConsolidated;
    unregisterMenusViaManager();
    for (const win of Zotero.getMainWindows?.() || []) {
      removeMainMenus(win);
    }
    registerMenusViaManager();
    for (const win of Zotero.getMainWindows?.() || []) {
      addMainMenus(win);
    }
  }

  function unregisterMenusViaManager() {
    while (registeredMenuIds.length) {
      const id = registeredMenuIds.pop();
      try {
        Zotero.MenuManager?.unregisterMenu?.(id);
      } catch (_) {}
    }
    usingMenuManager = false;
  }

  function registerMenusViaManager() {
    if (!Zotero.MenuManager || typeof Zotero.MenuManager.registerMenu !== "function") {
      return false;
    }
    try {
      const iconUrl = (typeof rootURI === "string" ? rootURI : "") + "content/icons/icon.svg";
      const toolsMenuId = Zotero.MenuManager.registerMenu({
        menuID: "tct-tools-menu",
        pluginID: addonID,
        target: "main/menubar/tools",
        menus: [
          {
            menuType: "menuitem",
            l10nID: "taxonomy-constellation-tools-open",
            icon: iconUrl,
            onCommand: () => {
              const zp = getActiveMainPane();
              const sel = getSelectedItemsSync();
              const win = zp?.document?.defaultView || Zotero.getMainWindow?.() || null;
              const col = getActiveSelectedCollection(zp);
              const scope = sel.length >= 2
                ? { kind: "items", items: sel, label: `Selected Items (${sel.length})` }
                : col
                ? { kind: "collection", collection: col, recursive: getPref("recursiveSubcollections", true) !== false }
                : sel.length === 1
                ? { kind: "items", items: sel, label: "Selected Items (1)" }
                : { kind: "demo" };
              openConstellationWindow({ scope, parentWin: win });
            },
          },
          {
            menuType: "menuitem",
            l10nID: "taxonomy-constellation-tools-matrix",
            icon: iconUrl,
            onCommand: () => {
              const zp = getActiveMainPane();
              const win = zp?.document?.defaultView || Zotero.getMainWindow?.() || null;
              openSynthesisMatrixWindow({ scope: resolveDefaultInteractiveScope(zp), parentWin: win });
            },
          },
          {
            menuType: "menuitem",
            l10nID: "taxonomy-constellation-tools-demo",
            icon: iconUrl,
            onCommand: () => openConstellationWindow({ scope: { kind: "demo" }, parentWin: getActiveMainPane()?.document?.defaultView || Zotero.getMainWindow?.() || null }),
          },
          {
            menuType: "menuitem",
            l10nID: "taxonomy-constellation-tools-settings",
            onCommand: () => openPreferencesPane(),
          },
        ],
      });
      if (toolsMenuId) registeredMenuIds.push(toolsMenuId);

      let itemMenuId = true;
      let colMenuId = true;
      if (!isMenuConsolidated()) {
        itemMenuId = Zotero.MenuManager.registerMenu({
          menuID: "tct-item-menu",
          pluginID: addonID,
          target: "main/library/item",
          menus: [
            {
              menuType: "menuitem",
              l10nID: "taxonomy-constellation-item-explore",
              icon: iconUrl,
              onCommand: () => {
                const zp = getActiveMainPane();
                const sel = getSelectedItemsSync();
                openConstellationWindow({
                  scope: { kind: "items", items: sel, label: `Selected Items (${sel.length})` },
                  parentWin: zp?.document?.defaultView || Zotero.getMainWindow?.() || null,
                });
              },
            },
          ],
        });
        if (itemMenuId && itemMenuId !== true) registeredMenuIds.push(itemMenuId);

        colMenuId = Zotero.MenuManager.registerMenu({
          menuID: "tct-collection-menu",
          pluginID: addonID,
          target: "main/library/collection",
          menus: [
            {
              menuType: "menuitem",
              l10nID: "taxonomy-constellation-collection-explore",
              icon: iconUrl,
              onCommand: () => {
                const zp = getActiveMainPane();
                const win = zp?.document?.defaultView || Zotero.getMainWindow?.() || null;
                const col = getActiveSelectedCollection(zp);
                if (!col) return;
                openConstellationWindow({
                  scope: {
                    kind: "collection",
                    collection: col,
                    recursive: getPref("recursiveSubcollections", true) !== false,
                  },
                  parentWin: win,
                });
              },
            },
          ],
        });
        if (colMenuId && colMenuId !== true) registeredMenuIds.push(colMenuId);
      }

      if (!toolsMenuId || !itemMenuId || !colMenuId) {
        unregisterMenusViaManager();
        return false;
      }
      usingMenuManager = true;
      return true;
    } catch (e) {
      logError(e);
      unregisterMenusViaManager();
      return false;
    }
  }

  function addMainMenus(win) {
    if (isDead(win) || !win.document) return;
    const doc = win.document;

    // 4. Alt+Shift+E Epoché Easter Egg shortcut (suite-wide Atelier unlock)
    if (!win._tctEpochKeyBound) {
      const onEpochKey = (ev) => {
        if (!alive) return;
        if (ev.altKey && ev.shiftKey && !ev.ctrlKey && !ev.metaKey && String(ev.key || "").toUpperCase() === "E") {
          unlockAtelierThemes({ win, silent: false });
        }
      };
      win._tctEpochKeyBound = true;
      win.addEventListener("keydown", onEpochKey, true);
      winKeyListeners.push({ win, handler: onEpochKey });
    }
    if (usingMenuManager) return;

    // 1. Tools menu (XUL fallback for Zotero 7 or when MenuManager is unavailable)
    const toolsPopup = doc.getElementById("menu_ToolsPopup");
    if (toolsPopup && !doc.getElementById(TOOLS_OPEN_ID)) {
      const miOpen = doc.createXULElement("menuitem");
      miOpen.id = TOOLS_OPEN_ID;
      miOpen.className = MENU_CLASS;
      miOpen.setAttribute("label", "🌌 Taxonomy Constellation: Open Synthesis Canvas…");
      miOpen.addEventListener("command", () => {
        const sel = getSelectedItemsSync();
        const col = getActiveSelectedCollection(win.ZoteroPane);
        const scope = sel.length >= 2
          ? { kind: "items", items: sel, label: `Selected Items (${sel.length})` }
          : col
          ? { kind: "collection", collection: col, recursive: getPref("recursiveSubcollections", true) !== false }
          : sel.length === 1
          ? { kind: "items", items: sel, label: `Selected Items (1)` }
          : { kind: "demo" };
        openConstellationWindow({ scope, parentWin: win });
      });
      toolsPopup.appendChild(miOpen);
    }
    if (toolsPopup && !doc.getElementById(TOOLS_MATRIX_ID)) {
      const miMat = doc.createXULElement("menuitem");
      miMat.id = TOOLS_MATRIX_ID;
      miMat.className = MENU_CLASS;
      miMat.setAttribute("label", "⊞ Taxonomy Constellation: Open Synthesis Matrix…");
      miMat.addEventListener("command", () => {
        openSynthesisMatrixWindow({ scope: resolveDefaultInteractiveScope(win.ZoteroPane), parentWin: win });
      });
      toolsPopup.appendChild(miMat);
    }
    if (toolsPopup && !doc.getElementById(TOOLS_DEMO_ID)) {
      const miDemo = doc.createXULElement("menuitem");
      miDemo.id = TOOLS_DEMO_ID;
      miDemo.className = MENU_CLASS;
      miDemo.setAttribute("label", "🧪 Taxonomy Constellation: Try 60-Second Demo Corpus");
      miDemo.addEventListener("command", () => {
        openConstellationWindow({ scope: { kind: "demo" }, parentWin: win });
      });
      toolsPopup.appendChild(miDemo);
    }
    if (toolsPopup && !doc.getElementById(TOOLS_PREFS_ID)) {
      const miPrefs = doc.createXULElement("menuitem");
      miPrefs.id = TOOLS_PREFS_ID;
      miPrefs.className = MENU_CLASS;
      miPrefs.setAttribute("label", "Taxonomy Constellation Settings…");
      miPrefs.addEventListener("command", () => openPreferencesPane());
      toolsPopup.appendChild(miPrefs);
    }

    // 2. Item list context menu
    const itemMenu = doc.getElementById("zotero-itemmenu");
    if (itemMenu && !itemMenu._tctBound) {
      itemMenu._tctBound = true;
      const itemHandler = () => {
        try {
          if (!alive) return;
          let sep = doc.getElementById(ITEM_SEP_ID);
          let mi = doc.getElementById(ITEM_OPEN_ID);
          if (!sep) {
            sep = doc.createXULElement("menuseparator");
            sep.id = ITEM_SEP_ID;
            sep.className = MENU_CLASS;
            itemMenu.appendChild(sep);
          }
          if (!mi) {
            mi = doc.createXULElement("menuitem");
            mi.id = ITEM_OPEN_ID;
            mi.className = MENU_CLASS;
            mi.setAttribute("label", "🌌 Explore Selected Items in Taxonomy Constellation…");
            mi.addEventListener("command", () => {
              const sel = getSelectedItemsSync();
              openConstellationWindow({
                scope: { kind: "items", items: sel, label: `Selected Items (${sel.length})` },
                parentWin: win,
              });
            });
            itemMenu.appendChild(mi);
          }
          const sel = getSelectedItemsSync();
          const show = !isMenuConsolidated() && sel.length > 0;
          sep.hidden = !show;
          mi.hidden = !show;
          if (show) {
            mi.setAttribute(
              "label",
              sel.length > 1
                ? `🌌 Explore ${sel.length} Selected Items in Taxonomy Constellation…`
                : "🌌 Explore Selected Items in Taxonomy Constellation…"
            );
          }
        } catch (e) {
          logError(e);
        }
      };
      itemMenu.addEventListener("popupshowing", itemHandler);
      menuListeners.push({ doc, popup: itemMenu, handler: itemHandler, prop: "_tctBound" });
    }

    // 3. Collection tree context menu
    const colMenu = doc.getElementById("zotero-collectionmenu");
    if (colMenu && !colMenu._tctBound) {
      colMenu._tctBound = true;
      const colHandler = () => {
        try {
          if (!alive) return;
          let sep = doc.getElementById(COL_SEP_ID);
          let mi = doc.getElementById(COL_OPEN_ID);
          if (!sep) {
            sep = doc.createXULElement("menuseparator");
            sep.id = COL_SEP_ID;
            sep.className = MENU_CLASS;
            colMenu.appendChild(sep);
          }
          if (!mi) {
            mi = doc.createXULElement("menuitem");
            mi.id = COL_OPEN_ID;
            mi.className = MENU_CLASS;
            mi.setAttribute("label", "🌌 Explore Collection in Taxonomy Constellation…");
            mi.addEventListener("command", () => {
              const col = getActiveSelectedCollection(win.ZoteroPane);
              if (!col) return;
              openConstellationWindow({
                scope: {
                  kind: "collection",
                  collection: col,
                  recursive: getPref("recursiveSubcollections", true) !== false,
                },
                parentWin: win,
              });
            });
            colMenu.appendChild(mi);
          }
          const hasCol = !isMenuConsolidated() && Boolean(getActiveSelectedCollection(win.ZoteroPane));
          sep.hidden = !hasCol;
          mi.hidden = !hasCol;
        } catch (e) {
          logError(e);
        }
      };
      colMenu.addEventListener("popupshowing", colHandler);
      menuListeners.push({ doc, popup: colMenu, handler: colHandler, prop: "_tctBound" });
    }
  }

  function removeMainMenus(win) {
    if (isDead(win) || !win.document) return;
    const doc = win.document;
    doc.querySelectorAll(`.${MENU_CLASS}`).forEach((n) => n.remove());
    for (let i = menuListeners.length - 1; i >= 0; i--) {
      const rec = menuListeners[i];
      if (rec.doc !== doc) continue;
      menuListeners.splice(i, 1);
      try {
        rec.popup.removeEventListener("popupshowing", rec.handler);
        delete rec.popup[rec.prop];
      } catch (_) {}
    }
    for (let i = winKeyListeners.length - 1; i >= 0; i--) {
      const krec = winKeyListeners[i];
      if (krec.win !== win) continue;
      winKeyListeners.splice(i, 1);
      try {
        krec.win.removeEventListener("keydown", krec.handler, true);
        delete krec.win._tctEpochKeyBound;
      } catch (_) {}
    }
  }

  async function registerPrefPane() {
    try {
      prefPaneID = await Zotero.PreferencePanes.register({
        pluginID: addonID,
        src: rootURI + "content/preferences.xhtml",
        scripts: [
          rootURI + "content/pipeline-guide-core.js",
          rootURI + "content/pipeline-guide-zotero.js",
          rootURI + "content/preferences.js",
        ],
        stylesheets: [rootURI + "content/pipeline-guide-zotero.css"],
        label: "Taxonomy Constellation",
        image: rootURI + "content/icons/icon.svg",
      });
    } catch (e) {
      logError(e);
    }
  }

  // ── 11. Public Runtime Surface ─────────────────────────────────────────────

  Zotero.TaxonomyConstellation = {
    version: addonVersion,
    api: {
      ConstellationCore,
      VisualBookCore,
      ZoteroHarvester,
      inspectZoteroLibraryCapabilities,
      findGroupStandardPinNote,
      getGroupStandardStatus,
      syncPaletteFromGroupStandard,
      getPref,
      setPref,
      resolveTaxonomy,
      applyPaletteLocally,
      syncPaletteAcrossSuite,
      applyDisciplinePack,
      getStandaloneObjectives,
      setStandaloneObjectives,
      getActiveResearchObjectives,
      importStandaloneObjectivesViaPicker,
      isAtelierUnlocked,
      isAtelierThemesVisible,
      setShowAtelierThemes,
      unlockAtelierThemes,
      getMuralThemeOptions,
      isFocusChimeEnabled,
      setFocusChimeEnabled,
      playStudioFocusChime,
      checkAndRecordSwansonMilestone,
      getLlmConfig,
      httpZotero,
      runOptionalAiSynthesis,
      runReviewer2AiSynthesis,
      getObsidianVaultName,
      openSourceInObsidian(source) {
        const vault = getObsidianVaultName();
        if (!vault || !source) return false;
        const target = String(source.citekey || source.title || source.displayAuthorYear || "").trim();
        if (!target) return false;
        const uri = `obsidian://open?vault=${encodeURIComponent(vault)}&file=${encodeURIComponent(target)}`;
        try {
          if (Zotero.launchURL) {
            Zotero.launchURL(uri);
            return true;
          }
        } catch (_) {}
        return false;
      },
      getSuiteHealthStatus,
      openPreferencesPane,
      openCommandCenter,
      onSuiteChange,
      listCollections,
      listCollectionsAsync,
      listSavedSearches,
      listSavedSearchesAsync,
      getSelectedItems: getSelectedItemsSync,
      getActiveSelectedCollection,
      harvestScope,
      cacheConstellationBundle,
      matchSourceInCorpus,
      getEgoNeighbors,
      focusPaper,
      openAtomInZoteroReader,
      hasSourceNoteInZotero,
      openSourceNoteInZotero,
      selectSourceInZotero,
      linkZoteroDcRelation,
      generateExportPayload,
      exportViaPicker,
      saveSynthesisReportAsZoteroNote,
      saveSerendipityHypothesisAsZoteroNote,
      saveDialecticalPairAsZoteroNote,
      saveSynthesisMatrixAsZoteroNote,
      exportSynthesisMatrixViaPicker,
      cycleSourceMatrixFieldTag,
      getCitationProvenanceAuditMap,
      openConstellationWindow,
      openSynthesisMatrixWindow,
      isWindowReachable: isConstellationWindowReachable,
      isSynthesisMatrixWindowReachable,
      showProgressNote,
    },
    hooks: {
      async onStartup() {
        alive = true;
        await registerPrefPane();
        for (const win of Zotero.getMainWindows()) {
          win?.MozXULElement?.insertFTLIfNeeded?.("taxonomy-constellation.ftl");
        }
        menusConsolidated = isMenuConsolidated();
        registerMenusViaManager();
        for (const win of Zotero.getMainWindows()) addMainMenus(win);
        registerWithSuiteRegistry();
        try { ((typeof AporiaPipelineGuideZotero !== "undefined" && AporiaPipelineGuideZotero) || Zotero.AporiaPipelineGuideZotero)?.registerAporiaLocalBridgeOwner?.(Zotero, { ownerId: addonID || "zotero-taxonomy-constellation@asstrole", addonVersion }); } catch (_) {}
        log(`v${addonVersion} started`);
      },
      async onMainWindowLoad(win) {
        win?.MozXULElement?.insertFTLIfNeeded?.("taxonomy-constellation.ftl");
        addMainMenus(win);
      },
      async onMainWindowUnload(win) {
        try {
          const pg = win?.AporiaPipelineGuideZotero || (typeof AporiaPipelineGuideZotero !== "undefined" ? AporiaPipelineGuideZotero : null);
          pg?.teardownZoteroWindowOverlays?.(win);
        } catch (_) {}
        removeMainMenus(win);
      },
      async onShutdown() {
        alive = false;
        try { ((typeof AporiaPipelineGuideZotero !== "undefined" && AporiaPipelineGuideZotero) || Zotero.AporiaPipelineGuideZotero)?.unregisterAporiaLocalBridgeOwner?.(Zotero, addonID || "zotero-taxonomy-constellation@asstrole"); } catch (_) {}
        lastConstellationBundle = null;
        unregisterMenusViaManager();
        unregisterFromSuiteRegistry();
        try {
          if (constellationWin && !isDead(constellationWin)) constellationWin.close();
          constellationWin = null;
        } catch (_) {}
        try {
          if (synthesisMatrixWin && !isDead(synthesisMatrixWin)) synthesisMatrixWin.close();
          synthesisMatrixWin = null;
        } catch (_) {}
        for (const win of Zotero.getMainWindows()) {
          try {
            const pg = win?.AporiaPipelineGuideZotero || (typeof AporiaPipelineGuideZotero !== "undefined" ? AporiaPipelineGuideZotero : null);
            pg?.teardownZoteroWindowOverlays?.(win);
          } catch (_) {}
          removeMainMenus(win);
        }
        if (prefPaneID && Zotero.PreferencePanes?.unregister) {
          try {
            Zotero.PreferencePanes.unregister(prefPaneID);
          } catch (_) {}
          prefPaneID = null;
        }
      },
    },
  };
})();
