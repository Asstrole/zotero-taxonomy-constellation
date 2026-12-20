# Changelog

All notable changes to **Taxonomy Constellation for Zotero 7+** (`zotero-taxonomy-constellation@asstrole`) are documented in this file.

## [1.3.0] — 2026-12-20

### Added
- **Obsidian Living Base (`.base`) Export (`taxonomy-constellation.js`, `constellation.js`):** Added `"obsidian-base"` to `generateExportPayload()` and **`🗂️ Obsidian Living Base (.base)`** to the **`📦 Export…`** menu (3-view YAML table covering All Sources, Open Gaps & Mavericks, and Methodological Breakdown).
- **Direct `🟣 Open in Obsidian` Actions (`taxonomy-constellation.js`, `constellation.js`):** Adds compact **`🟣 Open in Obsidian`** buttons on Node Inspector and Dual-Quote cards whenever an Obsidian vault name is configured (or auto-inherited from Triage/Note-Taker).
- **Synced Canonical Cores:** Updated `constellation-core.js` (2-way `cmp -s` with Obsidian Constellation `1.7.0`: ZotFlow `raw.data` unwrap, `[!tnt-1..9]` `lineStart`, `buildFrontmatterHydrationMap`, Reviewer #2 Metric #7) and `visual-book-core.js` (3-way `cmp -s` with Triage).

### Changed
- Standardized user-facing Layer 2 companion labels from `"Taxonomy PDF Triage"` to **`Taxonomy Triage`** (preserving `zotero-taxonomy-triage@asstrole` and `tpt-*` prefs).

## [1.2.3] — 2026-12-19
- Unified 76×46 Bento SVG branding logo and add-on icon.

## [1.2.2] — 2026-12-18

### Fixed & Improved
- **Eliminated Flatpak / Linux Portal Hang on `Open PDF Page in Zotero ↗` & `Select in Zotero` (`taxonomy-constellation.js`):** Replaced all `Zotero.launchURL("zotero://...")` fallbacks with a pure in-process `openZoteroUriInProcess()` resolver (`Zotero.Reader.open()` / `ZoteroPane.selectItem()` with full Group Library support via `Zotero.Groups.getLibraryIDFromGroupID()`). Demo Corpus passages now return cleanly to show the in-app toast instead of triggering an OS `"Open with system?"` dialog that could deadlock Flatpak Zotero.
- **Collision-Guarded Canvas Edge-Pill Labels & Unclipped Toolbar Labels (`constellation.js`, `constellation.css`):** Added a 2D bounding-box collision pass after stroking discovery arcs so floating Swanson/Friction/Gap pills never stack on top of one another (selected arc always wins), widened cluster pill labels to 34 chars, and widened `.tct-search-input` to `225px` so placeholder text never clips.

## [1.2.1] — 2026-12-18

### Fixed
- **Prevent Blank `"Zotero"` Dialog When Package Is Uninstalled or Changed on Disk (`bootstrap.js`, `taxonomy-constellation.js`, `constellation.js`):**
  - Wrapped `shutdown()` in `try / catch / finally` so uninstall, disable, or upgrade always clears `Zotero.TaxonomyConstellation` and destroys `chromeHandle` without leaving a ghost runtime object in memory.
  - Added `isWindowReachable()` pre-flight verification in `openConstellationWindow()` that checks `nsIChromeRegistry` and confirms the backing `.xpi` / file exists on disk before calling `openDialog()`, replacing blank `about:blank` windows with an actionable reinstall/restart alert.
  - Anchored stay-open Constellation windows on `Zotero.getMainWindow()` (falling back to `parentWin` only when needed) so launching from Command Center creates a clean top-level window, and automatically closes/recreates any previously blank window shell.
  - Added an OLED fallback diagnostic card in `constellation.js` `init()` if runtime arguments are unavailable or initialization throws.
- **Fixed `listSavedSearches()` Zotero 7/8 `TypeError: all is not iterable` (`taxonomy-constellation.js`):** Switched to `Zotero.Searches.getByLibrary(libID)` with safe array/object normalization so opening Constellation emits zero console errors.

## [1.2.0] — 2026-12-18

### Added & Fixed
- **Bespoke Bento SVG Banner & Cursor-Aligned `🎛️ Command Center` Swap:** Matched Command Center header typography, moved **`🎛️ Command Center`** to the exact left-most top-row swap coordinate, and added the pure-vector **Constellation Bento SVG Banner** with violet left vertical bar (`renderConstellationBentoBannerSVG()`, synced `cmp -s` with Obsidian `1.5.0`).
- **Fixed Zotero 7 Linux/Wayland Scope Dropdown Visual Glitch (`constellation.js`, `constellation.css`):** Replaced the native HTML `<select>` popup (which rendered transparent/double-layered over the toolbar on Wayland) with a crisp opaque custom listbox dropdown (`tct-scope-picker` / `tct-scope-menu`).
- **Fixed Cluster Pill `(0)` Work Counts & Compact Multi-Cluster Wrapping:** Corrected cluster count property lookup from `comm.memberIds` to `comm.memberSourceIds`, and added a `+N more ▾ / ▴ Less` collapse toggle past 6 clusters.
- **Fixed `Drift` Pill Toggle Highlight & Empty-State Drawer:** Bound the `Drift` pill active highlight strictly to `state.drawerMode === "drift"`, synced highlight state on toggle and `← Overview`, and added an informative empty-state explanation when no multi-era drift exists yet.
- **Visually Separated Filter Micro-Sections (`CLUSTERS` · `DISCOVERY` · `SLOTS`) & Smart Blank-Canvas Toggles:** Grouped filters into distinct accent-bordered micro-cards so pills no longer merge together, and upgraded **`All Clusters`** and **`All Slots`** to **All On ↔ All Off (Blank Canvas)** multi-select toggles.
- **Startup Cache-Buster (`bootstrap.js`):** Added version query parameters to `Services.scriptloader.loadSubScript()` and `startupcache-invalidate` on upgrade so Zotero never loads stale bytecode after in-place `.xpi` updates.

## [1.1.4] — 2026-12-18

### Added
- **Consistent Suite Brand Title Bar:** Added a crisp top brand header (`🌌 Taxonomy Constellation` + live works/atoms/clusters/mode emerald status pill) matching `Researcher Suite Command Center` and Obsidian Constellation `1.4.0`.
- **Canonical Core Sync (`constellation-core.js`, synced `cmp -s` with Obsidian `1.4.0`):** `buildStarterDemoCorpus()` now exports `demoNotes` alongside `corpus`, `offlineGraph`, and `activeProfiles`.

## [1.1.3] — 2026-12-17

### Fixed
- **Anthropic Claude `temperature` Compatibility Hotfix (`constellation-core.js`, synced `cmp -s` with Obsidian `1.3.1`):**
  - Removed hardcoded `temperature: 0.2` from Anthropic `/v1/messages` requests so newer Claude models (e.g., `claude-sonnet-5-5`) no longer fail with HTTP 400 (`temperature is deprecated for this model`), and added an automatic 1-shot retry without `temperature` for any provider/model that rejects it.

## [1.1.2] — 2026-12-17

### Fixed
- **Cold-Open `focusPaper()` Support from Zotero Item Pane Taxonomy Radar (`taxonomy-constellation.js`, `constellation.js`):**
  - Cached the last non-demo harvested `scope` on `lastConstellationBundle` and added `initialFocusSourceId` / `initialFocusQuery` + `TaxonomyConstellationUI.queueFocus()` handoff into `openConstellationWindow()`, so clicking **`🌌 Constellation`** in `zotero-taxonomy-triage`'s Item Pane Radar loads the real library scope and centers directly on that paper even when the Constellation window was previously closed (instead of falling back to the Demo Corpus or skipping synchronous `focusSource`).

## [1.1.1] — 2026-12-17

### Added
- **Live Taxonomy Radar Registry Bridge (`Zotero.ResearcherSuiteRegistry` v1.2):**
  - Exposes read-only **`getEgoNeighbors(keyOrQuery)`** and **`focusPaper(keyOrQuery)`** on `Zotero.ResearcherSuiteRegistry` (and upgraded `ZoteroHarvester.ensureResearcherSuiteRegistry`), streaming live cross-corpus Swanson Bridges, Dialectical Clashes, Gap → Finding pairs, and paired verbatim Dual-Quotes directly into `zotero-taxonomy-triage v1.18.0`'s native Zotero 7 Item Pane **`📡 Taxonomy Radar`** section!
  - Caches the latest non-demo harvested Constellation bundle in memory (cleared cleanly on shutdown) and adds `TaxonomyConstellationUI.focusSource(sourceId)` so clicking **`🌌 Constellation`** from the Item Pane Radar centers and inspects that exact paper.

## [1.1.0] — 2026-12-17

### Added & Hardened
- **Shared Zotero Group Library Capability Preflight (`zotero-harvester.js`, `taxonomy-constellation.js`, `constellation.{js,css}`):**
  - Added `evaluateLibraryCapabilities` & `inspectLibraryCapabilities` preflight matching Triage `v1.16.0` (`Personal RW`, `Group Editable`, `Notes-Only`, `Read-Only`).
  - Added live **`👥` Group Capability Pill** in the Constellation workspace header.
  - Hardened `groups/<groupID>` library resolution on PDF jumps and guarded `dc:relation`, Synthesis Report notes, and Serendipity Hypothesis notes in Read-Only Groups with clean eye-safe OLED `#05070a` dark-first local `.html` file-picker fallback exports (`saveNoteHtmlLocallyFallback`).
- **Pinned Group Lab Standard Detection (`#group-methodology-pin`):**
  - Excludes `#group-methodology-pin` and `#irr-adjudication` metadata notes from corpus harvesting.
  - Detects palette drift against the active Group's pinned Lab Standard and displays a 1-click **`📌 Lab Standard vX.Y available [Sync]`** toolbar banner syncing the canonical 9-color palette suite-wide.
- **Canonical Core Parity:** `constellation-core.js` (2-way) and `visual-book-core.js` (4-way) remain `cmp -s` byte-identical.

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
