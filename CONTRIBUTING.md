# Contributing to Taxonomy Constellation for Zotero 7+

Thank you for your interest in contributing to **Taxonomy Constellation** (`Asstrole/zotero-taxonomy-constellation`)!

## Reporting Issues

- Open a GitHub issue with your Zotero version, operating system, plugin version, corpus scope (Selected Items, Collection, Saved Search, or Demo), and steps to reproduce.
- For graph discovery, canvas, or Mural export issues, attach a minimal anonymized fixture or screenshot (omit API keys and unpublished manuscript text).

## Local Development

The build, validation, and test suites use **Python 3** and **Node.js built-ins** with zero external dependencies:

```bash
git clone https://github.com/Asstrole/zotero-taxonomy-constellation.git
cd zotero-taxonomy-constellation
make test    # runs node --test test/*.test.js
make build   # validates JS/XHTML/prefs, runs privacy & zero-flower gate, builds .xpi + update.json
make pii     # runs scripts/pii-gate.mjs
```

To install into a local Zotero 7+ profile:

```bash
make install PROFILE=~/.zotero/zotero/<your-profile>.default
```

## Architecture & Byte-Parity Guidelines

- **Byte-Identical Shared Cores:** Do not fork `addon/content/constellation-core.js` or `addon/content/visual-book-core.js` independently. Core engine changes belong in the canonical pure-JS core and must maintain `cmp -s` byte-identical parity with the sibling Researcher Suite plugins (`obsidian-taxonomy-constellation`, `obsidian-taxonomy-triage`, and `zotero-taxonomy-triage`).
- **True-Color Circular Dot Standard:** Use crisp vector circles (`#HEX`) and `<span style="color: #HEX;">●</span>` everywhere — zero retired flower glyphs (`U+1F338`).
- **Eye-Safe OLED Default:** Keep the Constellation workspace and Standalone Advisor Briefs defaulting to OLED Near-Black (`#05070a`, `color-scheme: dark`) with zero external CDNs.
- **Clean Lifecycle:** Every menu item, event listener, preference pane, Suite Registry entry, and window opened by the plugin must be removed cleanly inside `onMainWindowUnload` / `onShutdown`.
- **Zero-PII Gate:** Ensure `make test`, `make build`, and `make pii` pass with zero errors before opening a pull request.
