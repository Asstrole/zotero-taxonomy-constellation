# Testing & Software Status — Taxonomy Constellation for Zotero 7–10

This document describes what is tested automatically in **Taxonomy Constellation for Zotero 7–10** (`v1.6.0`), how to run those checks locally, how deterministic logic is separated from optional AI integrations, and why the suite currently carries a **Public Beta** label.

## Deterministic Core vs. Optional AI Boundary

- **Runtime Boundary:** All corpus harvesting, graph math, Reviewer #2 diagnostics, and 8 export formats execute deterministically offline with zero LLM calls. Opt-in AI synthesis requires explicit user confirmation and verifies returned references against harvested `atomId` records.
- **Development & Test Execution:** Modern AI-assisted tooling is used during development alongside manual engineering review, while behavioral contracts, parsers, file serializers, and privacy/security boundaries are verified by deterministic automated tests (`0` live LLM calls and `0` external network sockets during test runs).

## 1. Repository-Local Automated Tests (Runnable Offline)

Anyone cloning this repository can run the full local test suite (`41` passing unit and regression assertions across `5` test files) with zero API keys or companion plugins installed:

```bash
git clone https://github.com/Asstrole/zotero-taxonomy-constellation.git
cd zotero-taxonomy-constellation
node --test test/*.test.js
python3 build.py
```

### Test Files in This Repository

- `test/constellation-core.test.js`
- `test/mural-geometry.test.js`
- `test/visual-book-core.test.js`
- `test/wave2-hardening.test.js`
- `test/zotero-harvester.test.js`

**Covered behaviors:** In-memory Zotero PDF annotation and child-note harvesting, Louvain clustering, Swanson A-B-C structural-hole bridges, Gap-to-Finding Temporal DAG enforcement, Dialectical Friction pairing, 7-metric Reviewer #2 scoring, Track B `Epoché` objective firewall, Group Library write-capability checks, and AABB zero-overlap 5-Zone `.svg`/`.pdf` Mural geometry.

Every push and pull request on `main` executes `.github/workflows/ci.yml` on a clean Ubuntu runner and publishes build/test artifact checksums to the GitHub Actions run summary.

## 2. Pre-Release Cross-Suite Integration Checks

In addition to each repository's standalone CI workflow, tagged releases across the 16-repository **Aporia Atelier** suite are checked locally against five cross-repository release gates prior to packaging:

1. **Manifest, Checksum & Secret/PII Preflight:** Verifies version alignment across `manifest.json` / `package.json` / `versions.json` / `pyproject.toml` / Zotero `update.json` (`SHA-512` `.xpi` match), XML/SVG validity, and zero personal paths or secrets across working trees.
2. **Solo Cold-Start Isolation:** Loads each plugin standalone in an empty vault or empty Zotero profile (including mobile-sandbox static/runtime checks for plugins with `isDesktopOnly: false`) to ensure zero hard dependencies on companion plugins.
3. **Shared-Core Byte-Parity (`cmp -s`):** Verifies that shared pure-JS core engines and cross-app `pipeline-guide-*` modules (`16` shared modules across `70` synced copies) are byte-identical across Obsidian and Zotero repositories, alongside XHTML/CSS and shutdown-teardown checks.
4. **Cross-Stage `L0 → L5` Handoff Pipeline:** Exercises end-to-end fixture handoffs across library ingest, 9-slot coding, REFI-QDA `.qdpx`, Constellation synthesis, `.docx`/`.tex`/`.qmd`/`.typ` compilation, Layer 4 quote provenance verification, `Study Chronicle` ledgers, and MCP read-only queries.
5. **Security & Privacy Boundary Regressions:** Tests fail-closed `_IRB_Key_Local_Only/pseudonyms.json` scrubbing (including Unicode/CJK boundaries), 26-vector diagnostic path/credential redaction, loopback `Host`/Origin/CSRF/`APORIA_HTTP_TOKEN` enforcement, and ZIP/input size caps.

## 3. Why This Release Is Labeled Public Beta (Known Scope Limits)

Passing automated unit and integration suites confirms that defined contracts behave as specified on controlled fixtures; it does **not** replace diverse real-world usage. **Taxonomy Constellation for Zotero 7–10** is labeled **Public Beta** because automated tests cannot exhaustively cover:

- **Third-Party Ecosystem Combinations:** Interactions with every Obsidian community theme, custom CSS snippet, or third-party Zotero `7–10` add-on combination in the wild.
- **Unusual Document Encodings:** Publisher-specific PDF text-layer quirks, complex multi-column margin headers/footers, non-standard Word/LibreOffice field nesting, or degraded OCR scans.
- **OS & Window-Manager Edge Cases:** Platform-specific differences across Linux (Wayland/X11/Flatpak/Snap), macOS, Windows, iOS, and Android WebViews.
- **External Model Variance:** Output formatting differences across user-selected BYOK cloud models or smaller quantized local Ollama/LM Studio models (where applicable).

Please maintain regular backups of your Obsidian vaults and Zotero data directory during Public Beta. If you encounter a bug or edge case, press **`F4`** (**Organon Suite Doctor**) in Obsidian or Zotero (or run `aporia-atelier-mcp --doctor`) to generate a path- and secret-scrubbed diagnostic report, or open an issue on GitHub.
