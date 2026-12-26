/* Taxonomy Constellation for Zotero 7+ — Preferences Pane Controller (MIT) */
/* global Zotero, window, document */
"use strict";

window.TaxonomyConstellationPrefs = {
  PREF: "extensions.taxonomy-constellation.",
  _sparkleTaps: [],

  init() {
    try {
      const pgz =
        (typeof Zotero !== "undefined" && Zotero ? Zotero.AporiaPipelineGuideZotero : null) ||
        window.AporiaPipelineGuideZotero ||
        (typeof AporiaPipelineGuideZotero !== "undefined" ? AporiaPipelineGuideZotero : null);
      if (pgz && typeof pgz.enhancePreferenceBrandRow === "function") {
        pgz.enhancePreferenceBrandRow(document, {
          rowSelector: ".tct-brand-row",
          textMarkId: "tct-pref-aa-mark",
          sealId: "tct-pref-aa-seal",
          stageId: "l3",
          sourcePluginId: "zotero-taxonomy-constellation@asstrole",
          sourcePluginName: "Taxonomy Constellation Preferences (Zotero)",
        });
      }
      this.renderSuiteHealthStrip();
      this.populateMuralThemeSelect();
      this.renderPaletteTable();
      this.refreshObjectivesSummary();
      this.syncLlmBlocks();

      const bind = (id, fn) => {
        const el = document.getElementById(id);
        if (el && !el._tctBound) {
          el._tctBound = true;
          el.addEventListener("command", () => fn.call(this));
        }
      };

      bind("tct-pref-open-canvas", () => {
        Zotero.TaxonomyConstellation?.api?.openConstellationWindow?.({ scope: { kind: "selected" }, parentWin: window });
      });
      bind("tct-pref-try-demo", () => {
        Zotero.TaxonomyConstellation?.api?.openConstellationWindow?.({ scope: { kind: "demo" }, parentWin: window });
      });
      bind("tct-pref-command-center", () => {
        Zotero.TaxonomyConstellation?.api?.openCommandCenter?.("objectives", window);
      });
      const openAporia = () => {
        if (Zotero.TaxonomyTriage?.api?.openCommandCenterWindow) {
          Zotero.TaxonomyTriage.api.openCommandCenterWindow({ parentWin: window, tab: "cockpit" });
        } else {
          Zotero.TaxonomyConstellation?.api?.openConstellationWindow?.({ scope: { kind: "selected" }, parentWin: window });
        }
      };
      for (const aaId of ["tct-pref-aa-mark", "tct-pref-aa-seal"]) {
        const aaBtn = document.getElementById(aaId);
        if (aaBtn && !aaBtn._tctBound) {
          aaBtn._tctBound = true;
          aaBtn.addEventListener("click", openAporia);
        }
      }
      bind("tct-pref-sync-palette", () => {
        const res = Zotero.TaxonomyConstellation?.api?.syncPaletteAcrossSuite?.();
        this.showStatus(`Synced 9-slot palette across Aporia Atelier (${res?.synced || 1} plugin target updated).`);
        this.renderPaletteTable();
      });
      bind("tct-pref-sparkle", this.onSparkleTap);
      bind("tct-pref-reset-palette", this.resetPalette);
      bind("tct-pref-preview-chime", () => {
        Zotero.TaxonomyConstellation?.api?.playStudioFocusChime?.({ win: window, force: true });
      });
      bind("tct-pref-import-obj", this.importObjectives);

      const palSrc = document.getElementById("tct-pref-palette-source");
      if (palSrc && !palSrc._tctBound) {
        palSrc._tctBound = true;
        palSrc.addEventListener("command", () => window.setTimeout(() => this.renderPaletteTable(), 25));
      }

      const llmSrc = document.getElementById("tct-pref-llm-source");
      if (llmSrc && !llmSrc._tctBound) {
        llmSrc._tctBound = true;
        llmSrc.addEventListener("command", () => window.setTimeout(() => {
          this.syncLlmBlocks();
          this.renderSuiteHealthStrip();
        }, 25));
      }

      const provSel = document.getElementById("tct-pref-provider");
      if (provSel && !provSel._tctBound) {
        provSel._tctBound = true;
        provSel.addEventListener("command", () => window.setTimeout(() => {
          this.syncLlmBlocks();
          this.renderSuiteHealthStrip();
        }, 25));
      }

      const atelierShow = document.getElementById("tct-pref-atelier-show");
      if (atelierShow && !atelierShow._tctBound) {
        atelierShow._tctBound = true;
        atelierShow.addEventListener("command", () => {
          window.setTimeout(() => {
            const on = Boolean(Zotero.Prefs.get(this.PREF + "atelier.showThemes", true));
            Zotero.TaxonomyConstellation?.api?.setShowAtelierThemes?.(on);
            this.populateMuralThemeSelect();
          }, 25);
        });
      }

      const paneEl = document.getElementById("tct-prefpane");
      if (paneEl && !paneEl._tctPrefEpochBound) {
        paneEl._tctPrefEpochBound = true;
        if (!paneEl.hasAttribute("tabindex")) paneEl.setAttribute("tabindex", "-1");
        paneEl.addEventListener("keydown", (ev) => {
          if (ev.altKey && ev.shiftKey && !ev.ctrlKey && !ev.metaKey && String(ev.key || "").toUpperCase() === "E") {
            Zotero.TaxonomyConstellation?.api?.unlockAtelierThemes?.({ win: window, silent: false });
            this.triggerStripShimmer();
            this.populateMuralThemeSelect();
            this.renderSuiteHealthStrip();
          }
        });
      }
    } catch (e) {
      Zotero.logError(e);
    }
  },

  showStatus(msg) {
    const el = document.getElementById("tct-pref-status");
    if (!el) return;
    el.textContent = String(msg || "");
    el.hidden = !msg;
  },

  triggerStripShimmer() {
    const strip = document.getElementById("tct-suite-strip");
    if (!strip) return;
    strip.classList.remove("is-prismatic-shimmer");
    void strip.offsetWidth;
    strip.classList.add("is-prismatic-shimmer");
  },

  onSparkleTap() {
    const now = Date.now();
    this._sparkleTaps = this._sparkleTaps.filter((t) => now - t < 2400);
    this._sparkleTaps.push(now);
    if (this._sparkleTaps.length >= 5) {
      this._sparkleTaps = [];
      Zotero.TaxonomyConstellation?.api?.unlockAtelierThemes?.({ win: window, silent: false });
      this.triggerStripShimmer();
      this.populateMuralThemeSelect();
      this.renderSuiteHealthStrip();
      this.showStatus("✨ Epoché! Unlocked 4 Atelier Collector Mural Themes across the suite.");
    }
  },

  renderSuiteHealthStrip() {
    const NS = "http://www.w3.org/1999/xhtml";
    const api = Zotero.TaxonomyConstellation?.api;
    const pillsHost = document.getElementById("tct-suite-pills");
    const provHost = document.getElementById("tct-suite-provider");
    if (!api || !pillsHost) return;
    const status = api.getSuiteHealthStatus();
    while (pillsHost.firstChild) pillsHost.removeChild(pillsHost.firstChild);

    for (const c of status.companions || []) {
      const pill = document.createElementNS(NS, "span");
      pill.className = `tct-suite-pill${c.active ? " is-active" : ""}`;
      pill.setAttribute("title", c.tooltip || c.label);
      const dot = document.createElementNS(NS, "span");
      dot.className = "tct-suite-dot";
      pill.appendChild(dot);
      pill.appendChild(document.createTextNode(`${c.label}${c.version ? ` v${c.version}` : ""}`));
      pillsHost.appendChild(pill);
    }
    if (provHost) {
      provHost.textContent = `Optional AI: ${status.providerSummary}`;
    }
  },

  populateMuralThemeSelect() {
    const api = Zotero.TaxonomyConstellation?.api;
    const sel = document.getElementById("tct-pref-mural-theme");
    const row = document.getElementById("tct-pref-atelier-row");
    if (!api || !sel) return;
    if (row) row.hidden = !api.isAtelierUnlocked();
    const cur = String(Zotero.Prefs.get(this.PREF + "mural.theme", true) || "dark");
    const opts = api.getMuralThemeOptions(cur);
    let popup = sel.menupopup || sel.querySelector("menupopup");
    if (!popup) {
      popup = document.createXULElement("menupopup");
      sel.appendChild(popup);
    }
    while (popup.firstChild) popup.removeChild(popup.firstChild);
    for (const [val, lbl] of opts) {
      const mi = document.createXULElement("menuitem");
      mi.setAttribute("value", val);
      mi.setAttribute("label", lbl);
      popup.appendChild(mi);
    }
    sel.value = opts.some(([v]) => v === cur) ? cur : "dark";
  },

  renderPaletteTable() {
    const NS = "http://www.w3.org/1999/xhtml";
    const api = Zotero.TaxonomyConstellation?.api;
    const tbody = document.getElementById("tct-pref-palette-tbody");
    const hint = document.getElementById("tct-pref-palette-hint");
    if (!api || !tbody) return;
    while (tbody.firstChild) tbody.removeChild(tbody.firstChild);

    const tax = api.resolveTaxonomy();
    const isInherited = tax.source === "taxonomy-notetaker" || tax.source === "taxonomy-triage";
    if (hint) {
      hint.textContent = isInherited
        ? `Inheriting live 9-slot palette from ${tax.source}. Switch to "Use custom Constellation palette below" to override locally.`
        : "Using Constellation's local 9-slot palette (click Sync Palette Across Suite to broadcast changes).";
    }

    for (const sl of tax.slots || []) {
      const tr = document.createElementNS(NS, "tr");

      const tdSlot = document.createElementNS(NS, "td");
      const dot = document.createElementNS(NS, "span");
      dot.className = "tct-dot";
      dot.style.backgroundColor = sl.hex;
      if (sl.hex.toUpperCase() === "#FFFFFF") dot.style.boxShadow = "inset 0 0 0 1px #64748b";
      tdSlot.appendChild(dot);
      tdSlot.appendChild(document.createTextNode(`Slot ${sl.num}`));
      tr.appendChild(tdSlot);

      const tdCol = document.createElementNS(NS, "td");
      const inpCol = document.createElementNS(NS, "input");
      inpCol.type = "color";
      inpCol.value = sl.hex;
      inpCol.disabled = isInherited;
      inpCol.addEventListener("change", () => {
        Zotero.Prefs.set(`${this.PREF}color.${sl.num}.hex`, inpCol.value.toUpperCase(), true);
        dot.style.backgroundColor = inpCol.value.toUpperCase();
      });
      tdCol.appendChild(inpCol);
      tr.appendChild(tdCol);

      const tdName = document.createElementNS(NS, "td");
      const inpName = document.createElementNS(NS, "input");
      inpName.type = "text";
      inpName.className = "tct-name";
      inpName.value = sl.name || "";
      inpName.disabled = isInherited;
      inpName.addEventListener("change", () => {
        Zotero.Prefs.set(`${this.PREF}color.${sl.num}.name`, inpName.value.trim(), true);
      });
      tdName.appendChild(inpName);
      tr.appendChild(tdName);

      const tdLbl = document.createElementNS(NS, "td");
      const inpLbl = document.createElementNS(NS, "input");
      inpLbl.type = "text";
      inpLbl.className = "tct-label";
      inpLbl.value = sl.label || "";
      inpLbl.disabled = isInherited;
      inpLbl.addEventListener("change", () => {
        Zotero.Prefs.set(`${this.PREF}color.${sl.num}.label`, inpLbl.value.trim(), true);
      });
      tdLbl.appendChild(inpLbl);
      tr.appendChild(tdLbl);

      tbody.appendChild(tr);
    }
  },

  resetPalette() {
    const core = Zotero.TaxonomyConstellation?.api?.ConstellationCore;
    if (!core) return;
    for (const d of core.DEFAULT_SLOTS) {
      Zotero.Prefs.set(`${this.PREF}color.${d.num}.hex`, d.hex, true);
      Zotero.Prefs.set(`${this.PREF}color.${d.num}.name`, d.name, true);
      Zotero.Prefs.set(`${this.PREF}color.${d.num}.label`, d.label, true);
    }
    this.renderPaletteTable();
    this.showStatus("Reset Constellation's 9-slot palette to defaults.");
  },

  refreshObjectivesSummary() {
    const api = Zotero.TaxonomyConstellation?.api;
    const el = document.getElementById("tct-pref-obj-summary");
    if (!api || !el) return;
    const objs = api.getActiveResearchObjectives() || [];
    el.textContent = objs.length
      ? `${objs.length} armed Track A Research Objective${objs.length === 1 ? "" : "s"} active (${Zotero.TaxonomyTriage ? "synced with Command Center" : "standalone"}).`
      : "No armed Research Objectives yet (Track B Epoché works 100% objective-free; arm Track A objectives in Command Center or import .json/.md).";
  },

  async importObjectives() {
    try {
      const res = await Zotero.TaxonomyConstellation?.api?.importStandaloneObjectivesViaPicker?.(window);
      if (!res) return;
      this.refreshObjectivesSummary();
      if (res.error) {
        this.showStatus(res.error);
        return;
      }
      this.showStatus(
        res.count > 0
          ? `Imported ${res.count} standalone Research Objective(s).`
          : "No Research Objectives found in selected file."
      );
    } catch (e) {
      this.showStatus(`Import failed: ${e.message || e}`);
    }
  },

  syncLlmBlocks() {
    const src = String(Zotero.Prefs.get(this.PREF + "llm.source", true) || "inherit");
    const wrap = document.getElementById("tct-pref-custom-llm-wrap");
    if (wrap) wrap.hidden = src === "inherit";
    const prov = String(Zotero.Prefs.get(this.PREF + "provider", true) || "gemini").toLowerCase();
    const g = document.getElementById("tct-pref-blk-gemini");
    const a = document.getElementById("tct-pref-blk-anthropic");
    const o = document.getElementById("tct-pref-blk-openai");
    if (g) g.hidden = prov !== "gemini";
    if (a) a.hidden = prov !== "anthropic";
    if (o) o.hidden = prov !== "openai";
  },
};
