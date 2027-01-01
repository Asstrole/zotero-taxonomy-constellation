<div align="center">

<img src="docs/aporia-atelier-pill.svg" width="308" alt="Aporia Atelier">
<br>
<img src="docs/aporia-atelier-orb.svg" width="140" alt="Aporia Atelier Emblem (Beta)">
<br>
<img src="docs/release-date-badge.svg" height="26" alt="Public Beta · Zotero 7–11 &amp; Obsidian">

<h1>Taxonomy Constellation</h1>

<img src="docs/layer-badge.svg" height="26" alt="L3 · SYNTHESIS">

<p><strong>Layer 3 · Cross-Corpus Synthesis Suite Plugin for Aporia Atelier</strong><br>
<sub>Zotero 7–11 · <code>v1.6.12</code> · Local-First · Verbatim-Grounded · Companion: <a href="https://github.com/Asstrole/obsidian-taxonomy-constellation">Obsidian Edition</a></sub></p>

<p><sub><a href="https://github.com/Asstrole/obsidian-taxonomy-zotero-sync">L0 · Zotero Desk</a> · <a href="https://github.com/Asstrole/zotero-library-sentinel">L0 · Sentinel</a> · <a href="https://github.com/Asstrole/zotero-taxonomy-notetaker">L1 · Note-Taker</a> · <a href="https://github.com/Asstrole/zotero-qualitative-studio">L1.5 · Qualitative</a> · <a href="https://github.com/Asstrole/zotero-taxonomy-triage">L2 · Triage</a> · <strong>L3 · Constellation</strong> · <a href="https://github.com/Asstrole/zotero-evidence-loom">L3.5 · Loom</a> · <a href="https://github.com/Asstrole/zotero-citation-provenance">L4 · Provenance</a> · <a href="https://github.com/Asstrole/zotero-atelier-organon">L5 · Organon</a> · <a href="https://github.com/Asstrole/obsidian-vault-fleet-sync">Fleet Sync</a> · <a href="https://github.com/Asstrole/aporia-atelier-mcp">MCP</a></sub></p>

<p><sub><strong>Jump to:</strong> <a href="#whats-new-in-v1612">What's New</a> · <a href="#standalone-5-lens-synthesis-matrix-workspace-zotero-711">5-Lens Synthesis Matrix</a> · <a href="#60-second-quick-start">60s Demo &amp; Quick Start</a> · <a href="#privacy--network-disclosure">Privacy &amp; Security</a> · <a href="TESTING.md">Testing &amp; Status</a> · <a href="#citing-in-academic-work-apa-7th--bibtex">Cite (APA 7)</a> · <a href="CHANGELOG.md">Changelog</a></sub></p>

</div>

<!-- AA_BETA_CALLOUTS_START -->
<table>
  <tr>
    <td width="86" align="center" valign="middle"><img src="docs/bento-beta-alert.svg" width="72" alt="Beta Alert"></td>
    <td valign="middle"><strong>ALERT:</strong> This software is in <strong>Public Beta</strong>. Core workflows are feature-complete and heavily tested, though rough edges may remain: back up your vault and Zotero library first, and press <code>F4</code> (<strong>Organon Suite Doctor</strong>) or use the built-in reporting tools to file PII-scrubbed feedback effortlessly.</td>
  </tr>
  <tr>
    <td width="86" align="center" valign="middle"><img src="docs/bento-suite-install.svg" width="72" alt="Suite Quick Install"></td>
    <td valign="middle"><strong>NOTE:</strong> Bootstrap <strong>Vault Fleet Sync</strong> or <strong>Taxonomy Triage</strong> via <strong>BRAT</strong> (or a GitHub Release <code>.xpi</code> / <code>.zip</code>), then copy companion BRAT slugs in 1 click (or download Zotero <code>.xpi</code> releases) from <strong>Vault Fleet Sync</strong> or <strong>Taxonomy Triage&#39;s Command Center (Cockpit Tab)</strong>. Suggestions and feedback are encouraged for future updates.</td>
  </tr>
</table>
<!-- AA_BETA_CALLOUTS_END -->

**Layer 3 of the Aporia Atelier Suite**: a local-first, verbatim-grounded **cross-corpus epistemic synthesis and blind-spot discovery plugin for Zotero 7–11** — built for both **Zotero-only** and **hybrid Zotero + Obsidian** researchers, sharing a byte-identical pure-JS discovery engine (`constellation-core.js`) and visual writer (`visual-book-core.js`) with the sibling Aporia Atelier plugins.

![Taxonomy Constellation for Zotero 7–11 Architecture & Interactive OLED Canvas](docs/zotero-constellation-preview.svg)

---

### What's New in v1.6.12

- **Standalone Native Zotero `5-Lens Synthesis Matrix` Workspace (`Tools → Open Synthesis Matrix` / `⊞ Matrix`) & Dedicated 4-Tab `[?]` Visual Studio Guide:** Shipped a full standalone Zotero Desktop **`Synthesis Matrix`** window (`1:1` Bento & functional parity with Obsidian's `Synthesis_Matrix.base`) featuring 4 view presets, a 3-Mode Scope Picker (8-Paper Demo + Personal/Shared Group Collections + Saved Searches + `[● Subcollections | ON/OFF]` LED rocker), cross-OS `PathUtils.filename` hardening for Windows-migrated linked attachments, the Semicircular `CODED COVERAGE %` Readiness SVG Gauge + 6 `aria-pressed` filter lamps + 9-slot spectrum strip, 5 flush console lenses (**`9 Slots`**, **`Objectives`**, **`Synthesis Dossier`**, **`Gaps & Mavericks`**, **`Methodology`**), **live 2-way `#tier/*`, `#prisma/*`, `#stance/*` Zotero tag persistence** on cell click, a multi-tab **Verbatim Passage Inspector** with printed-journal `pageLabel` → physical `pageIndex` PDF offset calibration & Dual-Open **`[📝 Open Note | ⧉]`** + **`[📄 PDF p. X ↗ | ⧉]`** pop-outs, `.md`/`.csv`/`.base` & Zotero Note exports, 2-way latched `● ✓ Share Kit` staging, and a dedicated 4-tab Dark/Light SVG **`[?]` Visual Studio Guide**.
- **Constellation Avionics Precision-Instrument Overhaul & `100%` Zero-`<select>`/`<menulist>` Zotero Selectors:** Added a 14-candidate screen-space node-label collision solver (`0px` overprint), `⤢` staggered Paradigm-Shift Timeline Chart Lightbox, persistent single-row Master-Detail Provenance Drawer tabs (`⊞ Overview`, `🦉 Rev #2`, `⏳ Drift` + closeable `⚡ Arc ×` / `📄 Paper ×` / `🎲 Dice ×` / `👻 Pillar ×`), 2×2 interactive Epistemic Annunciator lamps, `[● UV | ON/OFF]` LED rocker, Dual-Open quote cards, live `bindZoteroThemeWatcher` Dark ↔ Light repaint, atomic `.tmp`/`.bak` Atelier Cart persistence, and `0` native `<select>`/`<menulist>` widgets across the entire add-on.

### What's New in v1.6.0

- **Dual-Paper Dialectical Pair Composer (`⚖️ Dialectical Pair`):** Side-by-side Paper A vs. Paper B synthesis modal writes a `#constellation-synthesis` `#dialectical-pair` Zotero note with clickable `zotero://open-pdf` page anchors and links both items via bidirectional `dc:relation`.
- **7-Metric Reviewer #2 Stress-Test & `$0.00` 8-Paper Demo Corpus:** Click **Tools → `🧪 Try 60-Second Demo Corpus`** to explore Louvain clusters, Swanson A-B-C structural-hole bridges, UV Blacklight, Nested Tag Tree, and the full 7-metric Reviewer #2 methodological audit (including Layer 4 retraction/concern shield) with zero library writes.
- **`📜 L3 Study Chronicle` Integration, `L3` Share Cart Handoffs & Binary Wrong-File Import Guards:** Publishes live `L3 · SYNTHESIS` cluster, Swanson bridge, and Reviewer #2 metrics to the Zotero Study Chronicle runtime, stages 5-Zone Murals & reports for 6-folder Colleague Share Kits (`/06_Study_Chronicle/`), checks binary magic bytes (`.zip`, `.qdpx`, `.docx`, `.pdf`) before standalone Objectives import with friendly routing hints, and integrates **`F4` Organon Suite Doctor**.
- **Compact Single-Row Workspace, Interactive `L3 · SYNTHESIS` Pill & Purple `?` Guide:** Tightened the top brand header, single-flow toolbar, collapsible Atlas banner (`ℹ`), color-matched right-aligned filter labels (`CLUSTERS`, `DISCOVERY`, `SLOTS`), and `Aporia Atelier` corner seals across workspace, modals, and Settings.

## What's New in `v1.5.0` (Nested Tag Tree, Cross-PDF Gold Annotation Edges, Snowballing & Toulmin Stances)

- **🌳 Nested Tag Tree Explorer (`tag-tree-core.js`):** Click **`🌳 Tag Tree`** in the Constellation toolbar to browse hierarchical `/` and `::` Zotero tags with live subtree counts, `OR` / `AND` multi-tag intersection filtering, and safe subtree tag renames.
- **🔗 Cross-PDF Manual Annotation Edges (`manual-link`):** Automatically harvests cross-PDF `zotero://open-pdf/...&annotation=...` deep links created in `zotero-taxonomy-notetaker` into luminous Gold `manual-link` arcs with typed relations (`Supports`, `Contrasts`, `Extends`, `Method`, `Related`).
- **❄️ Open Citation Snowballing, ⚖️ Toulmin Stances & 📅 Timeline Playback:** Rank Missing Pillar candidates (ghost nodes + PRISMA 2020 / TARCiS Markdown log), filter edges by Toulmin stance, and play chronological Paradigm-Shift timelines across publication years.

## What's New in `v1.3.0`

- **🗂️ Obsidian Living Base (`.base`) Export:** Export a ready-to-use 3-view `.base` YAML file directly from the **`📦 Export…`** menu.
- **🟣 Direct `Open in Obsidian` Buttons:** Node Inspector and Dual-Quote cards open matching notes straight in your Obsidian vault when `obsidian.vault` is configured or inherited.
- **🔄 Synced Shared Cores & Naming:** 2-way `cmp -s` `constellation-core.js` (including Reviewer #2 Metric #7 integrity risk, ZotFlow `raw.data` unwrapping, and `[!tnt-*]` `lineStart` fix) + 3-way `cmp -s` `visual-book-core.js` with **`Taxonomy Triage`**.

## What's New in `v1.1.1`

- **📡 Live Zotero Item Pane Radar Bridge (`Zotero.ResearcherSuiteRegistry` v1.2):** Exposes read-only **`getEgoNeighbors(keyOrQuery)`** and **`focusPaper(keyOrQuery)`** on `Zotero.ResearcherSuiteRegistry` so `zotero-taxonomy-triage`'s native right-hand Item Pane **`📡 Research Radar`** lights up with live Swanson Bridges, Dialectical Clashes, and paired verbatim Dual-Quotes, and clicking **`🌌 Constellation`** focuses directly on that exact paper!
- **👥 Shared Zotero Group Library Hardening (`v1.1.0`):** Live Group Capability Preflight (`Personal RW` / `Group Editable` / `Notes-Only` / `Read-Only`), OLED local export fallbacks, and `#group-methodology-pin` Lab Standard sync banner.

## Why Taxonomy Constellation in Zotero 7–11?

Flat semantic search and RAG embeddings merge a paper's **Findings**, **Methods**, **Knowledge Gaps**, **Ethical Critiques**, and **Background Context** into one undifferentiated vector — hiding contradictions between studies on the same topic and detaching claims from exact PDF highlights.

Because Aporia Atelier codes passages across **9 true-color semantic slots** (<span style="color: #FFD400;">●</span> Directives · <span style="color: #F19837;">●</span> Ethics/Friction · <span style="color: #FF6666;">●</span> Imperatives · <span style="color: #5FB236;">●</span> Findings · <span style="color: #2EA8E5;">●</span> Frameworks · <span style="color: #9956BE;">●</span> Methods · <span style="color: #E56EEE;">●</span> Knowledge Gaps · <span style="color: #7E8386;">●</span> Archival Context · <span style="color: #FFFFFF;">●</span> Standout Emphasis), **Taxonomy Constellation** harvests your Zotero PDF annotations and colored notes **directly in memory** (zero HTTP round-trips) and uncovers typed cross-corpus relationships **100% offline in milliseconds**:

- **⚡ Swanson A→B→C Structural Hole Bridges:** Uncovers uncited triads (`Construct A ↔ [Pivot B] ↔ Construct C`) linking disconnected Louvain communities.
- **🔭 Gap→Finding Closure Matcher:** Pairs earlier `Slot 7` Knowledge Gaps against chronologically later `Slot 4` Empirical Findings while enforcing a strict Temporal DAG.
- **⚔️ Dialectical Friction Engine:** Detects opposite-polarity empirical clashes (`Slot 4` vs `Slot 4`) and cross-silo ethical critiques (`Slot 2` vs `Slot 4/5`) paired with automatic `Slot 6` Methodological Parity comparisons.
- **⏳ Chronological Paradigm Drift & 👻 Maverick Outliers:** Tracks emerging/declining constructs across publication eras and spotlights high-novelty methodological outliers.
- **🔦 UV Blacklight (Toggle or Hold `Shift`):** Dims dense cluster hairballs and routine citations to `5%` opacity so uncited Swanson bridges, Gap→Finding arcs, and Dialectical Friction glow brilliantly on an **Eye-Safe OLED Near-Black (`#05070a`)** canvas.
- **🎲 Serendipity Dice:** Forces structural collisions across distant unlinked clusters with 1-click **`📝 Log Hypothesis Note to Zotero`**.
- **🦉 Reviewer #2 Stress-Test:** 7-metric deterministic methodological validity audit + optional grounded Hostile Referee AI Q&A.
- **📄 Native Zotero Reader Integration:** Click any node or glowing arc to inspect verbatim quotes side-by-side in the **Dual-Quote Provenance Drawer**, click **`Open PDF Page in Zotero ↗`** to jump directly to the highlighted PDF annotation (`Zotero.Reader.open`), or click **`🔗 Link Zotero dc:relation`** to persist bidirectional Related Items directly in your Zotero database.

---

## 60-Second Quick Start

1. Download **`zotero-taxonomy-constellation.xpi`** from the [latest GitHub Release](https://github.com/Asstrole/zotero-taxonomy-constellation/releases/latest).
2. In Zotero 7–11, open **Tools → Plugins → ⚙️ → Install Plugin From File…** and select `zotero-taxonomy-constellation.xpi`.
3. Try it immediately with zero setup:
   - **60-Second Interactive Demo:** Click **Tools → `🧪 Taxonomy Constellation: Try 60-Second Demo Corpus`** to explore the bundled 8-paper CC-BY Human-AI Trust corpus (zero files written to your library).
   - **Your Own Zotero Library:**
     - Right-click any **Collection** → **`🌌 Explore Collection in Taxonomy Constellation…`** (supports optional recursive subcollections).
     - Select 2+ **Items** → right-click → **`🌌 Explore Selected Items in Taxonomy Constellation…`**.
     - Or open **Tools → `🌌 Taxonomy Constellation: Open Synthesis Canvas…`** (or **`⊞ Taxonomy Constellation: Open Synthesis Matrix…`**) to switch between Selected Items, Collections, Saved Searches, or your Active Library Subset.

---

## Standalone 5-Lens Synthesis Matrix Workspace (Zotero 7–11)

Open **Tools → `⊞ Taxonomy Constellation: Open Synthesis Matrix…`** (or click **`⊞ Matrix`** inside the Constellation toolbar, the **`[Ⓐ]` Suite Orb → `L3 · Synthesis Matrix`**, or **`Ctrl+Shift+K`**) to audit an entire collection or saved search as an interactive evidence table:

1. **5 Console Lenses & 4 View Presets:** Pivot instantly across **`9 Slots`** (color-coded highlight density per paper), **`Objectives`** (alignment with armed Research Objectives), **`Synthesis Dossier`** (thesis, claims, caveats), **`Gaps & Mavericks`** (Slot 7 open frontiers, Slot 2 critiques & outlier methods), and **`Methodology`** (paradigm, design class, sample `N`, reading tier, PRISMA status & stance).
2. **Semicircular Readiness Gauge & 6-Lamp Filter Annunciator:** Inspect corpus **`CODED COVERAGE %`** at a glance, toggle **`[● Coded | ON/OFF]`** to suppress 0-highlight stubs, and click any of the 6 `aria-pressed` filter lamps or 9-slot chromatic bars to slice rows in `<5 ms`.
3. **Live 2-Way `#tier/*` · `#prisma/*` · `#stance/*` Tag Persistence:** Click any **`Tier`** (`Full Read`, `Skim`, `To Read`), **`PRISMA`** (`Included`, `Screening`, `Excluded`), or **`Stance`** (`Supporting`, `Contrasting`, `Methodological`, `Neutral`) cell to cycle canonical `#tier/*`, `#prisma/*`, and `#stance/*` Zotero tags directly on the underlying Zotero item — syncing 2-way with **Zotero Desk** and Obsidian's `Synthesis_Matrix.base`.
4. **Verbatim Passage Inspector, Printed-Page PDF Jumps & Exports:** Click any row or slot cell to read grouped verbatim highlights and jump straight to the exact printed journal page via Dual-Open **`[📄 PDF p. X ↗ | ⧉]`** or **`[📝 Open Note | ⧉]`** (tab or standalone Zotero window), stage the active table to **`● ✓ Share Kit`**, save a **`📝 Zotero Note`**, or export **`.md`**, **`.csv`**, and Obsidian **`.base`** files. Click **`?`** in the Matrix masthead anytime for the 4-tab Visual Studio Guide.

---

## Zotero-Only vs. Hybrid Zotero + Obsidian Workflows

| Workflow | Setup Required | What You Get Out of the Box |
| :--- | :--- | :--- |
| **Zotero-Only (Standalone)** | Just `zotero-taxonomy-constellation.xpi` | Full in-memory harvest of native Zotero PDF highlights & colored child notes, OLED UV-Blacklight workspace, Dual-Track + Unified discovery, Serendipity Dice, Reviewer #2, Panoramic **`.svg` / `.pdf` Murals**, Standalone OLED **`.html` Advisor Briefs**, **`.csv`** Matrix, **`.md`** Reports, and **Zotero Standalone Report & Hypothesis Notes** (`🌌 Constellation Reports`) with clickable `zotero://open-pdf/...` links. |
| **Full Zotero Aporia Atelier Suite** | + `zotero-taxonomy-notetaker` & `zotero-taxonomy-triage` (`v1.13.0+`) | Plugs directly into **`Zotero.ResearcherSuiteRegistry`** & the **Aporia Atelier Command Center** (`🎛️ Command Center` button): automatically inherits your live 9-slot palette, armed Track A Research Objectives (`enabledInConstellation`), Atelier Collector Themes unlock, Studio Focus Chime, and BYOK/local Ollama LLM credentials with live refresh! |
| **Hybrid Zotero + Obsidian** | + `obsidian-taxonomy-constellation` | Shares byte-identical `constellation-core.js` & `visual-book-core.js` math (`cmp -s` verified). Export **`.excalidraw.md`** 5-zone murals and embed both `zotero://open-pdf/...` and `obsidian://open?...` deep links across desktop and mobile vaults. |

---

## Panoramic Corpus Synthesis Murals, Atelier Collector Themes & Exports

Click **`📦 Export…`** in the Constellation toolbar to generate 8 completely offline research artifacts:

1. **📐 Panoramic Corpus Synthesis Mural (`.svg`):** 5-Zone pure-vector mural with AABB zero-overlap verification, true-color circular dots, and clickable `zotero://open-pdf/...` links.
2. **🖨️ Panoramic Corpus Synthesis Mural (`.pdf`):** Pure-JS vector PDF 1.4 with clickable `/URI` hotspots that open directly inside Zotero's built-in PDF viewer.
   - **4 Unlockable Atelier Collector Themes:** Press **`Alt+Shift+E`** (*Epoché!*) or rapid-click **`✨`** 5 times (synced suite-wide across Note-Taker, Taxonomy Triage, and Constellation) to unlock **📐 1890s Blueprint Cyanotype**, **📜 Illuminated Manuscript Parchment**, **🟥 Swiss Bauhaus Grid**, and **🌃 Obsidian Synthwave**.
3. **🌐 Standalone Interactive OLED Advisor Brief (`.html`):** Eye-safe OLED `#05070a` dark-default single-file HTML report (`color-scheme: dark`, zero external CDNs, Dark/Light/Print modes) — email or share with advisors who do not use Zotero.
4. **📝 Zotero Standalone Synthesis Report Note:** Saved directly into `🌌 Constellation Reports` (`#constellation-report`) with true-color circular dots and clickable `zotero://open-pdf/...` passage links.
5. **📊 Corpus Evidence Matrix (`.csv`)**, **📝 Literature Synthesis Scaffold (`.md`)**, **📄 Full Synthesis Report (`.md`)**, and **🎨 Hybrid Excalidraw Mural (`.excalidraw.md`)**.

---

## Privacy & Network Disclosure

| Feature | Network Activity | Data Sent |
| :--- | :--- | :--- |
| Corpus harvesting (Selected Items, Collections, Saved Searches, Library) | **None** (100% in-memory Zotero XPCOM) | None |
| Louvain clustering, Swanson A→B→C bridges, Gap→Finding, Friction, Drift, Mavericks, Serendipity Dice, Reviewer #2 deterministic audit | **None** (100% local pure JS) | None |
| All 8 exports (`.svg`, `.pdf`, `.html` Advisor Brief, Zotero Notes, `.csv`, `.md`, `.excalidraw.md`) | **None** (0 external CDNs / fonts / scripts) | None |
| Optional **`✨ AI Synthesis`** & **`🔥 Hostile Referee AI Q&A`** | **Opt-in only** after explicit confirmation modal | Selected verbatim atom quotes sent strictly to your configured BYOK endpoint (Gemini / Anthropic / OpenAI-compatible) or **100% local Ollama / LM Studio** (`http://localhost:11434/v1`) |
| Plugin update check (`manifest.json` `update_url`) | Standard Zotero add-on manager check against `update.json` | Standard Zotero update ping only |

---

## Aporia Atelier Suite

| Layer | Zotero 7–11 Plugin | Obsidian / MCP Companion |
| :---: | :--- | :--- |
| **L0** — Library & Hygiene | [zotero-library-sentinel](https://github.com/Asstrole/zotero-library-sentinel) (`v1.3.14`) | [obsidian-taxonomy-zotero-sync](https://github.com/Asstrole/obsidian-taxonomy-zotero-sync) (`v1.18.14`) |
| **L1** — Coding & Note Highlights | [zotero-taxonomy-notetaker](https://github.com/Asstrole/zotero-taxonomy-notetaker) (`v1.16.11`) | [obsidian-taxonomy-notetaker](https://github.com/Asstrole/obsidian-taxonomy-notetaker) (`v1.16.11`) |
| **L1.5** — Plain-Markdown & Zotero CAQDAS | [zotero-qualitative-studio](https://github.com/Asstrole/zotero-qualitative-studio) (`v1.0.7`) | [obsidian-qualitative-studio](https://github.com/Asstrole/obsidian-qualitative-studio) (`v1.3.11`) |
| **L2** — Verbatim Taxonomy Triage & Command Center | [zotero-taxonomy-triage](https://github.com/Asstrole/zotero-taxonomy-triage) (`v1.32.12`) | [obsidian-taxonomy-triage](https://github.com/Asstrole/obsidian-taxonomy-triage) (`v1.33.11`) |
| **L3** — Cross-Corpus Epistemic Synthesis | **zotero-taxonomy-constellation** (`v1.6.12`, *this repo*) | [obsidian-taxonomy-constellation](https://github.com/Asstrole/obsidian-taxonomy-constellation) (`v1.12.12`) |
| **L3.5** — Manuscript Loom & R&R Studio | [zotero-evidence-loom](https://github.com/Asstrole/zotero-evidence-loom) (`v1.0.7`) | [obsidian-evidence-loom](https://github.com/Asstrole/obsidian-evidence-loom) (`v1.4.11`) |
| **L4** — Citation Provenance & Retraction Shield | [zotero-citation-provenance](https://github.com/Asstrole/zotero-citation-provenance) (`v1.1.12`) | [obsidian-citation-provenance](https://github.com/Asstrole/obsidian-citation-provenance) (`v1.7.11`) |
| **L5** — AI Workbench, Fleet & MCP | [zotero-atelier-organon](https://github.com/Asstrole/zotero-atelier-organon) (`v1.1.11`) | [obsidian-atelier-organon](https://github.com/Asstrole/obsidian-atelier-organon) (`v1.0.11`) · [Vault Fleet Sync](https://github.com/Asstrole/obsidian-vault-fleet-sync) (`v2.0.11`) · [MCP](https://github.com/Asstrole/aporia-atelier-mcp) (`v1.2.0` · 33 tools · 6 resources · 6 prompts) |

---

## Citing in Academic Work (APA 7th & BibTeX)

Machine-readable citation metadata is available in [`CITATION.cff`](CITATION.cff) (used by GitHub's *Cite this repository* sidebar), and offline test scope plus Public Beta limitations are documented in [`TESTING.md`](TESTING.md).

**APA 7th Edition (§10.10 Computer Software):**
> Aporia Atelier. (2026). *Taxonomy Constellation for Zotero 7–11* (Version 1.6.12) [Computer software]. https://github.com/Asstrole/zotero-taxonomy-constellation

**BibTeX:**
```bibtex
@software{aporia_atelier_zotero_taxonomy_constellation_2026,
  author  = {{Aporia Atelier}},
  title   = {Taxonomy Constellation for Zotero 7--11},
  version = {1.6.12},
  year    = {2026},
  url     = {https://github.com/Asstrole/zotero-taxonomy-constellation},
  license = {MIT}
}
```

**Sample Methods-Section Transparency Note (adapt as needed):**
> Literature organization and quote-to-source verification were conducted locally using *Taxonomy Constellation for Zotero 7–11* (Aporia Atelier, 2026). Direct quotations and page locators were verified deterministically against local source documents prior to manuscript compilation. *(If optional LLM features were used, specify the model/provider and note that model outputs were checked against deterministic text-layer matching and researcher review; if offline mode was used, note that zero external LLM or cloud requests were executed.)*

## Build, Test & License

```bash
make test    # 41/41 Node unit tests (constellation-core, mural-geometry, visual-book-core, zotero-harvester, wave2-hardening)
make build   # validates JS/XHTML/prefs, zero-PII & zero-flower gates, builds .xpi + update.json
make install PROFILE=~/.zotero/zotero/<your-profile>.default
```

Released under the [MIT License](LICENSE) — Copyright (c) 2026 Aporia Atelier.
