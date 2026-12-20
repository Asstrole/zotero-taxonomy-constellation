/* Taxonomy Constellation for Zotero 7+ — Core Runtime & Suite Integration (MIT) */
/* global Zotero, Services, Components, IOUtils, rootURI, addonID, addonVersion, ConstellationCore, VisualBookCore, ZoteroHarvester */
"use strict";

(function () {
  const PREF = "extensions.taxonomy-constellation.";
  const TPT_PREF = "extensions.taxonomy-triage.";
  const TNT_PREF = "extensions.taxonomy-notetaker.";

  const MENU_CLASS = "tct-injected-menu";
  const TOOLS_OPEN_ID = "tct-tools-open-constellation";
  const TOOLS_DEMO_ID = "tct-tools-demo-constellation";
  const TOOLS_PREFS_ID = "tct-tools-settings-constellation";
  const ITEM_SEP_ID = "tct-item-sep";
  const ITEM_OPEN_ID = "tct-item-explore-constellation";
  const COL_SEP_ID = "tct-col-sep";
  const COL_OPEN_ID = "tct-col-explore-constellation";

  let alive = false;
  let prefPaneID = null;
  let constellationWin = null;
  let lastConstellationBundle = null;
  const menuListeners = [];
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
        fn(reason);
      } catch (_) {}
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

  async function importStandaloneObjectivesViaPicker(win = null) {
    const w = win || Zotero.getMainWindow();
    const fp = Components.classes["@mozilla.org/filepicker;1"].createInstance(Components.interfaces.nsIFilePicker);
    fp.init(w.browsingContext || w, "Import Research Objectives or Methodology Pack (.json / .md)", fp.modeOpen);
    fp.appendFilter("Objectives & Methodology Packs (*.json; *.md; *.txt)", "*.json; *.md; *.txt");
    fp.appendFilters(fp.filterAll);
    const rv = await new Promise((resolve) => fp.open(resolve));
    if (rv !== fp.returnOK || !fp.file?.path) return null;
    const text = await IOUtils.readUTF8(fp.file.path);
    const imported = ZoteroHarvester.parseStandaloneObjectivesPayload(text);
    if (!imported.length) return { count: 0, objectives: [] };
    const existing = getStandaloneObjectives();
    const byId = new Map(existing.map((p) => [p.id, p]));
    for (const p of imported) byId.set(p.id, p);
    const next = setStandaloneObjectives([...byId.values()]);
    return { count: imported.length, objectives: next, path: fp.file.path };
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
          : "Unlocked 4 museum-grade Atelier Collector Mural Themes across the Researcher Suite!",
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
    const raw = llmOverride ? await llmOverride(cfg, promptObj) : await ConstellationCore.callLLM(cfg, promptObj, httpZotero);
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
    const raw = llmOverride ? await llmOverride(cfg, promptObj) : await ConstellationCore.callLLM(cfg, promptObj, httpZotero);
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
    const ntActive = Boolean(Zotero.TaxonomyNotetaker);
    const tptActive = Boolean(Zotero.TaxonomyTriage);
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
          id: "notetaker",
          label: "Note-Taker",
          active: ntActive,
          version: Zotero.TaxonomyNotetaker?.version || "",
          tooltip: ntActive
            ? "Zotero Taxonomy Note-Taker active (live 9-slot palette & Summary Cards)"
            : "Optional Layer 1 companion for Alt+1..9 note coding & Zing selection bar",
        },
        {
          id: "triage",
          label: "Taxonomy Triage",
          active: tptActive,
          version: Zotero.TaxonomyTriage?.version || "",
          tooltip: tptActive
            ? "Zotero Taxonomy Triage active (Command Center, armed Track A Objectives & shared BYOK credentials)"
            : "Optional Layer 2 companion for AI PDF & Note triage, Visual Books & Researcher Suite Command Center",
        },
        {
          id: "constellation",
          label: "Constellation",
          active: true,
          version: addonVersion,
          tooltip: "Zotero Taxonomy Constellation active (Layer 3 cross-corpus discovery & panoramic murals)",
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
      "Researcher Suite Command Center",
      "Install Zotero Taxonomy Triage (v1.13.0+) to open the unified Researcher Suite Command Center. Standalone Research Objectives can still be imported in Taxonomy Constellation Preferences."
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
    const win = Zotero.getMainWindow();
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

  function listCollections(libraryID = null) {
    const libID = libraryID || getActiveLibraryID();
    const out = [];
    try {
      const cols = Zotero.Collections.getByLibrary(libID, true) || [];
      for (const c of cols) {
        if (!c || c.deleted) continue;
        out.push({
          id: c.id,
          key: c.key,
          libraryID: c.libraryID,
          name: String(c.name || "Untitled Collection"),
          parentID: c.parentID || null,
        });
      }
    } catch (e) {
      logError(e);
    }
    out.sort((a, b) => a.name.localeCompare(b.name));
    return out;
  }

  function listSavedSearches(libraryID = null) {
    const libID = libraryID || getActiveLibraryID();
    const out = [];
    try {
      let raw = null;
      if (typeof Zotero.Searches?.getByLibrary === "function") {
        raw = Zotero.Searches.getByLibrary(libID);
      } else if (typeof Zotero.Searches?.getAll === "function") {
        raw = Zotero.Searches.getAll(libID);
      }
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
    } catch (e) {
      logError(e);
    }
    out.sort((a, b) => a.name.localeCompare(b.name));
    return out;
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
        req.collection = Zotero.Collections.get(req.collectionID);
      } else {
        req.collection = getActiveSelectedCollection();
      }
      if (req.recursive === undefined) {
        req.recursive = getPref("recursiveSubcollections", true) !== false;
      }
    } else if (req.kind === "saved-search" && !req.search && req.searchID != null) {
      req.search = Zotero.Searches.get(req.searchID);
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
    const key = String(keyOverride || source?.zotero?.parentKey || "").trim();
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

  async function openZoteroUriInProcess(rawUri) {
    const uri = String(rawUri || "").trim();
    if (!/^zotero:\/\//i.test(uri)) return false;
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
        const pageNum = Number(params.get("page"));
        const location = annKey
          ? { annotationKey: annKey }
          : Number.isFinite(pageNum) && pageNum >= 1
          ? { pageIndex: Math.max(0, Math.floor(pageNum) - 1) }
          : undefined;
        const reader = await Zotero.Reader.open(item.id, location, { openInBackground: false });
        if (reader && typeof reader.navigate === "function" && location) {
          try {
            await reader.navigate(location);
          } catch (_) {}
        }
        Zotero.getMainWindow()?.focus?.();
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

  async function openAtomInZoteroReader(atom, source = null) {
    if (!atom) return false;
    const attKey = atom.locator?.zoteroAttachmentKey || "";
    const annKey = atom.locator?.zoteroAnnotationKey || "";
    const pageIndex = typeof atom.locator?.pageIndex === "number" ? atom.locator.pageIndex : null;
    const pdfUri = atom.backlinks?.zoteroPdfUri || "";

    if (attKey) {
      const att = await resolveZoteroItemBySource(source, attKey);
      if (att && Zotero.Reader && typeof Zotero.Reader.open === "function") {
        try {
          const location = annKey
            ? { annotationKey: annKey }
            : pageIndex != null
            ? { pageIndex }
            : undefined;
          const reader = await Zotero.Reader.open(att.id, location, { openInBackground: false });
          if (reader && typeof reader.navigate === "function" && location) {
            try {
              await reader.navigate(location);
            } catch (_) {}
          }
          Zotero.getMainWindow()?.focus?.();
          return true;
        } catch (e) {
          log(`Reader.open in-process fallback: ${e.message || e}`);
        }
      }
    }

    // Never hand zotero:// URIs to Zotero.launchURL() (triggers OS portal re-entry hang on Flatpak/Linux)
    if (pdfUri && /^zotero:\/\//i.test(String(pdfUri).trim())) {
      const opened = await openZoteroUriInProcess(pdfUri);
      if (opened) return true;
    }
    if (source?.zotero?.parentKey) {
      return await selectSourceInZotero(source);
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
    showProgressNote("🔗 Linked Zotero Related Items", [
      `${srcA.displayAuthorYear} ↔ ${srcB.displayAuthorYear}`,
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
    const w = win || (!isDead(constellationWin) ? constellationWin : null) || Zotero.getMainWindow();
    const fp = Components.classes["@mozilla.org/filepicker;1"].createInstance(Components.interfaces.nsIFilePicker);
    fp.init(w.browsingContext || w, title, fp.modeSave);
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
    const w = win || (!isDead(constellationWin) ? constellationWin : null) || Zotero.getMainWindow();
    const fp = Components.classes["@mozilla.org/filepicker;1"].createInstance(Components.interfaces.nsIFilePicker);
    fp.init(w.browsingContext || w, title, fp.modeSave);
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
    const allCols = Zotero.Collections.getByLibrary(libID, false) || [];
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

  function addMainMenus(win) {
    if (isDead(win) || !win.document) return;
    const doc = win.document;

    // 1. Tools menu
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
          const show = sel.length > 0;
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
          const hasCol = Boolean(getActiveSelectedCollection(win.ZoteroPane));
          sep.hidden = !hasCol;
          mi.hidden = !hasCol;
        } catch (e) {
          logError(e);
        }
      };
      colMenu.addEventListener("popupshowing", colHandler);
      menuListeners.push({ doc, popup: colMenu, handler: colHandler, prop: "_tctBound" });
    }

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
        scripts: [rootURI + "content/preferences.js"],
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
      listSavedSearches,
      getSelectedItems: getSelectedItemsSync,
      getActiveSelectedCollection,
      harvestScope,
      cacheConstellationBundle,
      matchSourceInCorpus,
      getEgoNeighbors,
      focusPaper,
      openAtomInZoteroReader,
      selectSourceInZotero,
      linkZoteroDcRelation,
      generateExportPayload,
      exportViaPicker,
      saveSynthesisReportAsZoteroNote,
      saveSerendipityHypothesisAsZoteroNote,
      openConstellationWindow,
      isWindowReachable: isConstellationWindowReachable,
      showProgressNote,
    },
    hooks: {
      async onStartup() {
        alive = true;
        registerWithSuiteRegistry();
        await registerPrefPane();
        for (const win of Zotero.getMainWindows()) addMainMenus(win);
        log(`v${addonVersion} started`);
      },
      async onMainWindowLoad(win) {
        addMainMenus(win);
      },
      async onMainWindowUnload(win) {
        removeMainMenus(win);
      },
      async onShutdown() {
        alive = false;
        lastConstellationBundle = null;
        unregisterFromSuiteRegistry();
        try {
          if (constellationWin && !isDead(constellationWin)) constellationWin.close();
          constellationWin = null;
        } catch (_) {}
        for (const win of Zotero.getMainWindows()) removeMainMenus(win);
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
