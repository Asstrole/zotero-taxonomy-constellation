# Taxonomy Constellation for Zotero 7+ (`v1.3.0`)

**Layer 3 of the Asstrole Researcher Suite**: a local-first, verbatim-grounded **cross-corpus epistemic synthesis and blind-spot discovery plugin for Zotero 7 / 8+** — built for both **Zotero-only** and **hybrid Zotero + Obsidian** researchers, sharing a byte-identical pure-JS discovery engine (`constellation-core.js`) and visual writer (`visual-book-core.js`) with the sibling Researcher Suite plugins.

![Taxonomy Constellation for Zotero 7+ Architecture & Interactive OLED Canvas](docs/zotero-constellation-preview.svg)

---

## What's New in `v1.3.0`

- **🗂️ Obsidian Living Base (`.base`) Export:** Export a ready-to-use 3-view `.base` YAML file directly from the **`📦 Export…`** menu.
- **🟣 Direct `Open in Obsidian` Buttons:** Node Inspector and Dual-Quote cards open matching notes straight in your Obsidian vault when `obsidian.vault` is configured or inherited.
- **🔄 Synced Shared Cores & Naming:** 2-way `cmp -s` `constellation-core.js` (including Reviewer #2 Metric #7 integrity risk, ZotFlow `raw.data` unwrapping, and `[!tnt-*]` `lineStart` fix) + 3-way `cmp -s` `visual-book-core.js` with **`Taxonomy Triage`**.

## What's New in `v1.1.1`

- **📡 Live Zotero Item Pane Radar Bridge (`Zotero.ResearcherSuiteRegistry` v1.2):** Exposes read-only **`getEgoNeighbors(keyOrQuery)`** and **`focusPaper(keyOrQuery)`** on `Zotero.ResearcherSuiteRegistry` so `zotero-taxonomy-triage v1.18.0`'s native right-hand Item Pane **`📡 Taxonomy Radar`** lights up with live Swanson Bridges, Dialectical Clashes, and paired verbatim Dual-Quotes, and clicking **`🌌 Constellation`** focuses directly on that exact paper!
- **👥 Shared Zotero Group Library Hardening (`v1.1.0`):** Live Group Capability Preflight (`Personal RW` / `Group Editable` / `Notes-Only` / `Read-Only`), OLED local export fallbacks, and `#group-methodology-pin` Lab Standard sync banner.

## Why Taxonomy Constellation in Zotero 7?

Flat semantic search and RAG embeddings merge a paper's **Findings**, **Methods**, **Knowledge Gaps**, **Ethical Critiques**, and **Background Context** into one undifferentiated vector — hiding contradictions between studies on the same topic and detaching claims from exact PDF highlights.

Because the Researcher Suite codes passages across **9 true-color semantic slots** (<span style="color: #FFD400;">●</span> Directives · <span style="color: #F19837;">●</span> Ethics/Friction · <span style="color: #FF6666;">●</span> Imperatives · <span style="color: #5FB236;">●</span> Findings · <span style="color: #2EA8E5;">●</span> Frameworks · <span style="color: #9956BE;">●</span> Methods · <span style="color: #E56EEE;">●</span> Knowledge Gaps · <span style="color: #7E8386;">●</span> Archival Context · <span style="color: #FFFFFF;">●</span> Standout Emphasis), **Taxonomy Constellation** harvests your Zotero PDF annotations and colored notes **directly in memory** (zero HTTP round-trips) and uncovers typed cross-corpus relationships **100% offline in milliseconds**:

- **⚡ Swanson A→B→C Structural Hole Bridges:** Uncovers uncited triads (`Construct A ↔ [Pivot B] ↔ Construct C`) linking disconnected Louvain communities.
- **🔭 Gap→Finding Closure Matcher:** Pairs earlier `Slot 7` Knowledge Gaps against chronologically later `Slot 4` Empirical Findings while enforcing a strict Temporal DAG.
- **⚔️ Dialectical Friction Engine:** Detects opposite-polarity empirical clashes (`Slot 4` vs `Slot 4`) and cross-silo ethical critiques (`Slot 2` vs `Slot 4/5`) paired with automatic `Slot 6` Methodological Parity comparisons.
- **⏳ Chronological Paradigm Drift & 👻 Maverick Outliers:** Tracks emerging/declining constructs across publication eras and spotlights high-novelty methodological outliers.
- **🔦 UV Blacklight (Toggle or Hold `Shift`):** Dims dense cluster hairballs and routine citations to `5%` opacity so uncited Swanson bridges, Gap→Finding arcs, and Dialectical Friction glow brilliantly on an **Eye-Safe OLED Near-Black (`#05070a`)** canvas.
- **🎲 Serendipity Dice:** Forces structural collisions across distant unlinked clusters with 1-click **`📝 Log Hypothesis Note to Zotero`**.
- **🦉 Reviewer #2 Stress-Test:** 6-metric deterministic methodological validity audit + optional grounded Hostile Referee AI Q&A.
- **📄 Native Zotero Reader Integration:** Click any node or glowing arc to inspect verbatim quotes side-by-side in the **Dual-Quote Provenance Drawer**, click **`Open PDF Page in Zotero ↗`** to jump directly to the highlighted PDF annotation (`Zotero.Reader.open`), or click **`🔗 Link Zotero dc:relation`** to persist bidirectional Related Items directly in your Zotero database.

---

## 60-Second Quick Start

1. Download **`zotero-taxonomy-constellation.xpi`** from the [latest GitHub Release](https://github.com/Asstrole/zotero-taxonomy-constellation/releases/latest).
2. In Zotero 7+, open **Tools → Plugins → ⚙️ → Install Plugin From File…** and select `zotero-taxonomy-constellation.xpi`.
3. Try it immediately with zero setup:
   - **60-Second Interactive Demo:** Click **Tools → `🧪 Taxonomy Constellation: Try 60-Second Demo Corpus`** to explore the bundled 8-paper CC-BY Human-AI Trust corpus (zero files written to your library).
   - **Your Own Zotero Library:**
     - Right-click any **Collection** → **`🌌 Explore Collection in Taxonomy Constellation…`** (supports optional recursive subcollections).
     - Select 2+ **Items** → right-click → **`🌌 Explore Selected Items in Taxonomy Constellation…`**.
     - Or open **Tools → `🌌 Taxonomy Constellation: Open Synthesis Canvas…`** to switch between Selected Items, Collections, Saved Searches, or your Active Library Subset.

---

## Zotero-Only vs. Hybrid Zotero + Obsidian Workflows

| Workflow | Setup Required | What You Get Out of the Box |
| :--- | :--- | :--- |
| **Zotero-Only (Standalone)** | Just `zotero-taxonomy-constellation.xpi` | Full in-memory harvest of native Zotero PDF highlights & colored child notes, OLED UV-Blacklight workspace, Dual-Track + Unified discovery, Serendipity Dice, Reviewer #2, Panoramic **`.svg` / `.pdf` Murals**, Standalone OLED **`.html` Advisor Briefs**, **`.csv`** Matrix, **`.md`** Reports, and **Zotero Standalone Report & Hypothesis Notes** (`🌌 Constellation Reports`) with clickable `zotero://open-pdf/...` links. |
| **Full Zotero Researcher Suite** | + `zotero-taxonomy-notetaker` & `zotero-taxonomy-triage` (`v1.13.0+`) | Plugs directly into **`Zotero.ResearcherSuiteRegistry`** & the **Researcher Suite Command Center** (`🎛️ Command Center` button): automatically inherits your live 9-slot palette, armed Track A Research Objectives (`enabledInConstellation`), Atelier Collector Themes unlock, Studio Focus Chime, and BYOK/local Ollama LLM credentials with live refresh! |
| **Hybrid Zotero + Obsidian** | + `obsidian-taxonomy-constellation` | Shares byte-identical `constellation-core.js` & `visual-book-core.js` math (`cmp -s` verified). Export **`.excalidraw.md`** 5-zone murals and embed both `zotero://open-pdf/...` and `obsidian://open?...` deep links across desktop and mobile vaults. |

---

## Panoramic Corpus Synthesis Murals, Atelier Collector Themes & Exports

Click **`📦 Export…`** in the Constellation toolbar to generate 8 completely offline research artifacts:

1. **📐 Panoramic Corpus Synthesis Mural (`.svg`):** 5-Zone pure-vector mural with AABB zero-overlap verification, true-color circular dots, and clickable `zotero://open-pdf/...` links.
2. **🖨️ Panoramic Corpus Synthesis Mural (`.pdf`):** Pure-JS vector PDF 1.4 with clickable `/URI` hotspots that open directly inside Zotero's built-in PDF viewer.
   - **4 Unlockable Atelier Collector Themes:** Press **`Alt+Shift+E`** (*Epoché!*) or rapid-click **`✨`** 5 times (synced suite-wide across Note-Taker, PDF Triage, and Constellation) to unlock **📐 1890s Blueprint Cyanotype**, **📜 Illuminated Manuscript Parchment**, **🟥 Swiss Bauhaus Grid**, and **🌃 Obsidian Synthwave**.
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

## Asstrole Researcher Suite

| Layer | Zotero 7+ Plugin | Obsidian Plugin |
| :---: | :--- | :--- |
| **Layer 1** — Coding & Note Highlights | [zotero-taxonomy-notetaker](https://github.com/Asstrole/zotero-taxonomy-notetaker) | [obsidian-taxonomy-notetaker](https://github.com/Asstrole/obsidian-taxonomy-notetaker) |
| **Layer 2** — Verbatim PDF Triage, Visual Books & Command Center | [zotero-taxonomy-triage](https://github.com/Asstrole/zotero-taxonomy-triage) | [obsidian-taxonomy-triage](https://github.com/Asstrole/obsidian-taxonomy-triage) |
| **Layer 3** — Cross-Corpus Constellation Synthesis | **zotero-taxonomy-constellation** *(this repo)* | [obsidian-taxonomy-constellation](https://github.com/Asstrole/obsidian-taxonomy-constellation) |

---

## Build, Test & License

```bash
make test    # 33/33 Node unit tests (constellation-core, mural-geometry, visual-book-core, zotero-harvester)
make build   # validates JS/XHTML/prefs, zero-PII & zero-flower gates, builds .xpi + update.json
make install PROFILE=~/.zotero/zotero/<your-profile>.default
```

Released under the [MIT License](LICENSE).
