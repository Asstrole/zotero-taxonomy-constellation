// Default preferences for Taxonomy Constellation (extensions.taxonomy-constellation.*)

// ── Semantic Taxonomy Palette (Suite Inheritance + Standalone Fallback) ─────
// "auto" | "own"
pref("extensions.taxonomy-constellation.palette.source", "auto");
pref("extensions.taxonomy-constellation.color.1.hex", "#FFD400");
pref("extensions.taxonomy-constellation.color.1.name", "Yellow");
pref("extensions.taxonomy-constellation.color.1.label", "Noteworthy, Emphasis, Important, Directives");
pref("extensions.taxonomy-constellation.color.2.hex", "#F19837");
pref("extensions.taxonomy-constellation.color.2.name", "Orange");
pref("extensions.taxonomy-constellation.color.2.label", "Questions, Ethics, Conflict, Doubt, Ambiguity, Speculation");
pref("extensions.taxonomy-constellation.color.3.hex", "#FF6666");
pref("extensions.taxonomy-constellation.color.3.name", "Red");
pref("extensions.taxonomy-constellation.color.3.label", "Reserved, Consequential Emphasis, Imperatives");
pref("extensions.taxonomy-constellation.color.4.hex", "#5FB236");
pref("extensions.taxonomy-constellation.color.4.name", "Green");
pref("extensions.taxonomy-constellation.color.4.label", "Results, Findings, Assertions, Outcomes, Effects");
pref("extensions.taxonomy-constellation.color.5.hex", "#2EA8E5");
pref("extensions.taxonomy-constellation.color.5.name", "Blue");
pref("extensions.taxonomy-constellation.color.5.label", "Framework, Theories, Concepts, Variables, Terms");
pref("extensions.taxonomy-constellation.color.6.hex", "#9956BE");
pref("extensions.taxonomy-constellation.color.6.name", "Deep Violet");
pref("extensions.taxonomy-constellation.color.6.label", "Purpose, Methods, Procedures, Research Questions, Hypotheses");
pref("extensions.taxonomy-constellation.color.7.hex", "#E56EEE");
pref("extensions.taxonomy-constellation.color.7.name", "Bright Magenta");
pref("extensions.taxonomy-constellation.color.7.label", "Knowledge Gaps, Further Research");
pref("extensions.taxonomy-constellation.color.8.hex", "#7E8386");
pref("extensions.taxonomy-constellation.color.8.name", "Slate Gray");
pref("extensions.taxonomy-constellation.color.8.label", "Manavelins, Literature Abstracts, Archival Context");
pref("extensions.taxonomy-constellation.color.9.hex", "#FFFFFF");
pref("extensions.taxonomy-constellation.color.9.name", "Pure White");
pref("extensions.taxonomy-constellation.color.9.label", "Crisp White Standout Emphasis");

// ── Optional AI Synthesis Provider (Inherit from PDF Triage or Custom) ──────
// "inherit" | "custom"
pref("extensions.taxonomy-constellation.llm.source", "inherit");
// "gemini" | "anthropic" | "openai"
pref("extensions.taxonomy-constellation.provider", "gemini");
pref("extensions.taxonomy-constellation.gemini.apiKey", "");
pref("extensions.taxonomy-constellation.gemini.model", "gemini-3.8-flash");
pref("extensions.taxonomy-constellation.anthropic.apiKey", "");
pref("extensions.taxonomy-constellation.anthropic.model", "claude-sonnet-5-5");
pref("extensions.taxonomy-constellation.openai.baseURL", "http://localhost:11434/v1");
pref("extensions.taxonomy-constellation.openai.apiKey", "");
pref("extensions.taxonomy-constellation.openai.model", "qwen2.5:7b");
pref("extensions.taxonomy-constellation.openai.jsonMode", true);

// ── Graph Analysis & Corpus Harvesting ──────────────────────────────────────
pref("extensions.taxonomy-constellation.louvain.resolution", "1.0");
pref("extensions.taxonomy-constellation.excludeArchivalSlot8", true);
pref("extensions.taxonomy-constellation.recursiveSubcollections", true);
pref("extensions.taxonomy-constellation.maxLibraryWorks", 400);

// ── Canvas, Panoramic Murals, Atelier Collector Themes & Studio Chime ───────
// "dark" (OLED #05070a) | "light"
pref("extensions.taxonomy-constellation.canvas.theme", "dark");
// "dark" | "light" | "cyanotype" | "parchment" | "bauhaus" | "synthwave"
pref("extensions.taxonomy-constellation.mural.theme", "dark");
pref("extensions.taxonomy-constellation.atelier.unlocked", false);
pref("extensions.taxonomy-constellation.atelier.showThemes", true);
pref("extensions.taxonomy-constellation.milestone.swansonShown", false);
pref("extensions.taxonomy-constellation.milestone.enabled", true);
pref("extensions.taxonomy-constellation.focusChime", false);

// ── Zotero Reports & Hybrid Obsidian Export ─────────────────────────────────
pref("extensions.taxonomy-constellation.reportCollection", "🌌 Constellation Reports");
pref("extensions.taxonomy-constellation.objectives.json", "[]");
pref("extensions.taxonomy-constellation.obsidian.vault", "");
