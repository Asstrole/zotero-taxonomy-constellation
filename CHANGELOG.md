# Changelog

All notable changes to **Taxonomy Constellation for Zotero 7+** (`zotero-taxonomy-constellation@asstrole`) are documented in this file.

## [1.0.0] — 2026-12-17

### Added
- **Byte-Identical Shared Pure-JS Cores:**
  - Ships canonical `addon/content/constellation-core.js` (2-way `cmp -s` byte-identical with `Asstrole/obsidian-taxonomy-constellation`) and `addon/content/visual-book-core.js` (4-way `cmp -s` byte-identical across Obsidian Triage, Zotero Triage, Obsidian Constellation, and Zotero Constellation).
- **Native In-Memory Zotero 7+ Corpus Harvester (`addon/content/zotero-harvester.js`):**
  - Zero-HTTP in-process harvesting of **Selected Items**, **Collections** (with optional recursive subcollections toggle), **Saved Searches**, and **Active Library Subsets**.
  - Extracts native Zotero PDF annotations (exact hex colors, verbatim text, comments, page labels, sort indices, bounding rects, `[AI]` vs. manual provenance, Personal & Group library `zotero://open-pdf/...` deep links), child HTML notes (Taxonomy Note-Taker spans, Taxonomy PDF Triage `#ai-summary` notes, standalone coded notes), Better BibTeX citekeys, DOIs, creators, and `dc:relation` item links.
- **Stay-Open Eye-Safe OLED `#05070a` Interactive Workspace (`addon/content/constellation.{xhtml,css,js}`):**
  - Default Eye-Safe OLED Near-Black `#05070a` canvas (with zero white flash) + Archival Light toggle.
  - **Dual-Track + Unified Epistemic Switcher:** `🎯 Track A` (Objective-Guided) ↔ `🔭 Track B: Epoché` (Objective-Free Blind Spots) ↔ `🌌 Unified`.
  - **`🔦 UV Blacklight`** (toggle or Hold `Shift`): dims routine citations to illuminate uncited Swanson A→B→C bridges, Gap→Finding arcs, and Dialectical Friction.
  - **`🎲 Serendipity Dice`**: forced structural collision across distant clusters with 1-click **`📝 Log Hypothesis Note to Zotero`**.
  - **`🦉 Reviewer #2`**: 6-metric deterministic methodological & validity audit + optional grounded Hostile Referee AI Q&A.
  - **Interactive Pan/Zoom Canvas + Filter Rail**: Louvain cluster pills, 9 true-color circular slot filter pills, edge-type toggles (Swanson, Gap→Finding, Friction, Chronological Drift, Mavericks), publication-year scrubber, and instant keyword search.
  - **Dual-Quote Provenance Drawer**: verbatim quotes, methodological parity comparison, intra-paper author caveats, **`Open PDF Page in Zotero ↗`** (`Zotero.Reader.open`), `📚 Select Item`, bidirectional `🔗 Link Zotero dc:relation`, and `📋 Copy Dual-Quote Pair`.
  - **Swanson Discovery Milestone Shimmer** + optional zero-file **Pure-WebAudio Rhodes Studio Focus Chime** (muted by default).
- **Multi-Format Offline Exports (`📦 Export…`):**
  - **5-Zone Panoramic Corpus Synthesis Murals (`.svg` & `.pdf`)** with Dark, Light, and **4 unlockable Atelier Collector Themes** (`cyanotype`, `parchment`, `bauhaus`, `synthwave`, unlocked via `Alt+Shift+E` or `5× ✨` click and synced suite-wide).
  - **Standalone Interactive OLED `#05070a` Advisor Brief (`.html`)** (zero external CDNs, Dark/Light/Print).
  - **Zotero Standalone Synthesis Report Note** saved into configurable `🌌 Constellation Reports` collection with clickable `zotero://open-pdf/...` deep links.
  - **Corpus Evidence Matrix (`.csv`)**, **Literature Synthesis Scaffold (`.md`)**, **Full Synthesis Report (`.md`)**, and **Hybrid Obsidian Excalidraw Mural (`.excalidraw.md`)**.
- **Day-1 Researcher Suite Integration & Standalone Fallbacks:**
  - Registers cleanly with `Zotero.ResearcherSuiteRegistry` (Layer 3) and integrates with `zotero-taxonomy-triage`'s **Command Center (`v1.13.0+`)** to inherit live 9-slot palettes, armed Track A Research Objectives (`enabledInConstellation !== false`), Atelier unlock state, Studio Focus Chime, and BYOK/local Ollama LLM credentials — while operating 100% standalone when Note-Taker or PDF Triage are not installed.
- **Preferences Pane (`addon/content/preferences.{xhtml,js}`):**
  - Unified Suite Health Strip (`Note-Taker · PDF Triage · Constellation`), Palette Sync/Inheritance controls, Mural & Atelier toggles, Studio Focus Chime preview, LLM Provider inheritance vs. custom override, Standalone Research Objectives importer, and 1-click **`🧪 Try 60-Second Demo Corpus`**.
- **Verification:**
  - `33/33` Node unit tests passing (`constellation-core`, `mural-geometry`, `visual-book-core`, `zotero-harvester`).
  - Headless Flatpak Zotero 7 coexistence harness (`COEXIST=1`): Run A (`18/18 PASSED`, `JS=0`, `deprecations=0` alongside Note-Taker, PDF Triage, Better Notes & ZotLit) & Run B standalone (`16/16 PASSED`, `JS=0`, `deprecations=0`).
  - Visual PNG audits verified across Dark SVG Mural, Atelier Cyanotype PDF Mural, and OLED Advisor Brief HTML (`0` overlap/clipping); `0` PII hits; `0` retired flower glyphs.
