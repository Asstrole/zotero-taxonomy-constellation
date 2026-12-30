"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const Core = require("../addon/content/constellation-core.js");

// ── 1. True-Color Dot Standard & Zero U+1F338 Flower Vestiges ───────────────

test("DEFAULT_SLOTS uses crisp true-color dot ● and zero U+1F338 flower glyphs", () => {
  assert.equal(Core.DEFAULT_SLOTS.length, 9);
  for (const s of Core.DEFAULT_SLOTS) {
    assert.equal(s.dot, "●");
    assert.equal(s.emoji, "●");
    assert.ok(/^#[0-9A-F]{6}$/.test(s.hex));
    assert.equal(s.dot.includes("\u{1F338}"), false);
  }
  const magentaHtml = Core.renderSlotDotHtml(Core.DEFAULT_SLOTS[6]);
  assert.equal(magentaHtml, '<span style="color: #E56EEE;">●</span>');
  const whiteHtml = Core.renderSlotDotHtml(Core.DEFAULT_SLOTS[8]);
  assert.ok(whiteHtml.includes("tct-dot-white") && whiteHtml.includes("-webkit-text-stroke"));
  const whiteZotHtml = Core.renderSlotDotHtml(Core.DEFAULT_SLOTS[8], { proseMirror: true });
  assert.ok(whiteZotHtml.includes("background-color"));
  // Legacy glyph normalizer strips U+1F338 cleanly via escape without storing literal flower
  assert.equal(Core.stripLegacySlotGlyphs("\u{1F338} Knowledge Gaps"), "Knowledge Gaps");
});

// ── 2. Universal Harvester & 2-Tier Deduplication (Human Trumps AI + Dual Back-Links) ─

test("Multi-channel identical quote collapses to 1 atom, human trumps AI, and preserves dual back-links", () => {
  const quoteText = "Participants receiving fluent rationales accepted erroneous AI outputs 29% more frequently than the no-rationale control.";
  const hyphenatedPdfQuote = "Participants receiving fluent rationales accepted erro-\nneous AI outputs 29% more frequently than the no-rationale control.";

  const mdNote = {
    path: "_Literature_Notes/@kozak2024explanations.md",
    content: [
      "---",
      'title: "Explanations and Over-Reliance in Human-AI Decision-Making"',
      'citekey: "kozak2024explanations"',
      'doi: "10.1145/3613904.3642001"',
      'authors: ["Kozak, M.", "Fel, T."]',
      "year: 2024",
      'zotero_key: "ABCD1234"',
      "---",
      "",
      "| Slot | Color | Hex | Meaning |",
      "| 7 | Bright Magenta | #E56EEE | Knowledge Gaps |",
      "",
      "<details><summary>tnt-palette-v1</summary>",
      '<span style="color:#E56EEE;">Palette sample should be ignored completely</span>',
      "</details>",
      "",
      `Manual highlight: <mark class="hl-green">Participants receiving fluent rationales accepted erroneous AI outputs 29% more frequently than the no-rationale control.</mark> ^manual-anchor`,
      "",
      "<!-- TNT_AI_SUMMARY_START -->",
      "> [!tnt-4] Green — Results & Findings",
      "> **Takeaways**",
      "> - Fluent rationales increase erroneous acceptance by 29% over control (p. 11).",
      "> **Verified passages**",
      `> - "${quoteText}" — [p. 11](zotero://open-pdf/library/items/PDF98765?page=11&annotation=ANN54321)`,
      ">   - *[AI] Quantifies automation bias amplification.*",
      ">   - *Note:* Direct clash with Singh & Wu (2021).",
      "<!-- TNT_AI_SUMMARY_END -->",
    ].join("\n"),
  };

  const zotflowRecords = {
    libraries: [{ libraryID: 1, libraryType: "user" }],
    items: [
      {
        key: "ABCD1234",
        libraryID: 1,
        itemType: "conferencePaper",
        title: "Explanations and Over-Reliance in Human-AI Decision-Making",
        DOI: "10.1145/3613904.3642001",
        date: "2024",
        extra: "Citation Key: kozak2024explanations",
        creators: [{ firstName: "M.", lastName: "Kozak" }, { firstName: "T.", lastName: "Fel" }],
      },
      { key: "PDF98765", libraryID: 1, itemType: "attachment", parentItem: "ABCD1234" },
      {
        key: "ANN54321",
        libraryID: 1,
        itemType: "annotation",
        parentItem: "PDF98765",
        annotationType: "highlight",
        annotationColor: "#5FB236",
        annotationText: hyphenatedPdfQuote,
        annotationPageLabel: "11",
        annotationPosition: JSON.stringify({ pageIndex: 10, rects: [[72, 412, 295, 436]] }),
        tags: [{ tag: "#ai-first-pass" }],
      },
      {
        key: "SUM45678",
        libraryID: 1,
        itemType: "note",
        parentItem: "ABCD1234",
        note: '<div data-schema-version="9"><h1>AI Taxonomy Summary</h1><ul><li><p><strong>Takeaway:</strong> Paraphrased Zotero takeaway must stay out of atoms.</p></li></ul></div>',
      },
    ],
  };

  const corpus = Core.harvestCorpus({ markdownNotes: [mdNote], zotflowRecords }, { vaultName: "PhD" });
  assert.equal(corpus.sources.length, 1, "All channels resolve into 1 canonical source");
  assert.equal(corpus.atoms.length, 1, "PDF highlight + Obsidian callout + manual mark collapse into 1 atom");

  const atom = corpus.atoms[0];
  assert.equal(atom.isAiFirstPass, false, "Human manual highlight overrides AI-first-pass");
  assert.equal(atom.origin, "human-verified");
  assert.ok(atom.backlinks.zoteroPdfUri.includes("zotero://open-pdf/library/items/PDF98765?page=11&annotation=ANN54321"));
  assert.ok(atom.backlinks.zotflowUri.includes("obsidian://zotflow?type=open-annotation"));
  assert.ok(atom.backlinks.obsidianWiki.includes("#^manual-anchor"), "Existing ^blockId preserved");
  assert.equal(atom.locator.blockIdPersisted, true);
  assert.ok(atom.userComment.includes("Direct clash"));
  assert.equal(corpus.sources[0].takeaways.length, 2, "Both Obsidian and Zotero takeaways captured separately from atoms");
});

test("Codebook tables, palette details, dark-mode paste noise, and Takeaways produce 0 quote atoms", () => {
  const note = {
    path: "Codebook_And_Noise.md",
    content: [
      "---",
      'title: "Codebook Test"',
      "year: 2025",
      "---",
      "| Slot | Shortcut | Swatch | Role |",
      "| 1 | Alt+1 | <span style=\"color:#FFD400\">●</span> | Directives |",
      "",
      '<span style="color: #E56EEE;">●</span>',
      '<span style="background-color: rgb(255, 255, 255); color: rgb(18, 18, 18);">Dark mode opaque paste noise should be ignored cleanly.</span>',
      "",
      "> [!tnt-4] Green — Findings",
      "> **Takeaways**",
      "> - This is strictly an LLM-paraphrased takeaway and must never become a verbatim atom.",
    ].join("\n"),
  };
  const corpus = Core.harvestCorpus({ markdownNotes: [note] });
  assert.equal(corpus.atoms.length, 0);
  assert.equal(corpus.sources[0].takeaways.length, 1);
});

test("Layered Highlight + Cross-Code Underline fuses into 1 dual-role anchor atom + lazy ^block hydration works", () => {
  const raw = [
    "---",
    'title: "Cross-Code Test"',
    'citekey: "cross2025"',
    "year: 2025",
    "---",
    'Body: <mark class="hl-green">Empirical audit trials cut error deference dramatically <u style="text-decoration-color: #2EA8E5">via inspectable provenance anchors</u> in practice.</mark>',
  ].join("\n");
  const corpus = Core.harvestCorpus({ markdownNotes: [{ path: "Notes/cross.md", content: raw }] });
  assert.equal(corpus.atoms.length, 1);
  const a = corpus.atoms[0];
  assert.equal(a.slotNum, "4");
  assert.equal(a.secondarySlotNum, "5");
  assert.equal(a.emphasis, "anchor");
  assert.equal(a.anchorSubphrase, "via inspectable provenance anchors");
  assert.equal(a.locator.blockIdPersisted, false);

  const hydrated = Core.hydrateNoteBlockAnchors(raw, corpus.atoms);
  assert.equal(hydrated.modified, true);
  assert.equal(hydrated.hydratedCount, 1);
  assert.ok(hydrated.text.includes(`^${a.locator.blockId}`));
  assert.equal(a.locator.blockIdPersisted, true);
  assert.ok(a.backlinks.obsidianWiki.includes(`#^${a.locator.blockId}`));
});

test("Zotero Group Library records emit groups/<groupID> URIs and Zotero Local API base uses localhost:23119", () => {
  assert.equal(Core.ZOTERO_LOCAL_API_BASE, "http://localhost:23119");
  assert.equal(Core.ZOTERO_LOCAL_API_BASE.includes("127.0.0.1"), false);
  const res = Core.harvestZoteroApiRecords([
    {
      key: "GRPITEM1",
      library: { type: "group", id: 551234 },
      data: { itemType: "journalArticle", title: "Group Shared Study", date: "2024", extra: "Citation Key: grp2024" },
    },
    { key: "GRPPDF01", library: { type: "group", id: 551234 }, data: { itemType: "attachment", parentItem: "GRPITEM1" } },
    {
      key: "GRPANN01",
      library: { type: "group", id: 551234 },
      data: {
        itemType: "annotation",
        parentItem: "GRPPDF01",
        annotationType: "highlight",
        annotationColor: "#5FB236",
        annotationText: "Group library findings remain linked with group URI prefixes.",
        annotationPageLabel: "4",
        annotationPosition: { pageIndex: 3, rects: [] },
      },
    },
  ]);
  assert.equal(res.length, 1);
  assert.equal(res[0].atoms.length, 1);
  assert.ok(res[0].atoms[0].backlinks.zoteroPdfUri.startsWith("zotero://open-pdf/groups/551234/items/GRPPDF01?page=4&annotation=GRPANN01"));
});

test("Visual Book fallback atoms activate ONLY when a source has 0 primary atoms", () => {
  const vbOnly = {
    path: "Visual Summaries/VS - Orphan Paper.excalidraw.md",
    content: [
      "---",
      "tpt_visual_book: true",
      'citekey: "orphan2024"',
      'title: "Orphan Visual Paper"',
      "---",
      "# Excalidraw Data",
      "## Text Elements",
      '"Fallback visual quote extracted when no primary atoms exist anywhere." ^vb1',
      "## Element Links",
      "vb1: zotero://open-pdf/library/items/PDFORPH1?page=3",
    ].join("\n"),
  };
  const emptyPrimary = {
    path: "_Literature_Notes/@orphan2024.md",
    content: "---\ntitle: \"Orphan Visual Paper\"\ncitekey: \"orphan2024\"\nyear: 2024\n---\nNo coded highlights yet.",
  };
  const corpus = Core.harvestCorpus({ markdownNotes: [emptyPrimary, vbOnly] });
  assert.equal(corpus.sources.length, 1);
  assert.equal(corpus.sources[0].obsidian.visualBookPaths.length, 1);
  assert.equal(corpus.atoms.length, 1);
  assert.ok(corpus.atoms[0].originsMerged.includes("visual-book-fallback"));
});

// ── 3. Offline Graph Determinism (10 Permutations Byte-Identical) ───────────

test("analyzeCorpusOffline produces byte-identical output across 10 permuted source orders", () => {
  const demo = Core.buildStarterDemoCorpus();
  const baseJson = JSON.stringify(demo.offlineGraph);
  assert.equal(demo.corpus.sources.length, 8);
  assert.ok(demo.corpus.atoms.length >= 25);

  for (let p = 1; p <= 10; p++) {
    const permutedSources = demo.corpus.sources.slice().sort((a, b) => {
      const ha = Core.fnv1a32(`${p}:${a.sourceId}`);
      const hb = Core.fnv1a32(`${p}:${b.sourceId}`);
      return ha.localeCompare(hb);
    });
    const permutedAtoms = demo.corpus.atoms.slice().sort((a, b) => {
      const ha = Core.fnv1a32(`${p}:${a.atomId}`);
      const hb = Core.fnv1a32(`${p}:${b.atomId}`);
      return ha.localeCompare(hb);
    });
    const permutedCorpus = Object.assign({}, demo.corpus, { sources: permutedSources, atoms: permutedAtoms });
    const out = Core.analyzeCorpusOffline(permutedCorpus);
    assert.equal(JSON.stringify(out), baseJson, `Permutation ${p} drifted from deterministic baseline`);
  }
});

// ── 4. Offline Discovery Detectors: Louvain, Brandes, Swanson A-B-C, Gap->Finding, Drift, Maverick ─

test("Starter Demo Corpus detects communities, Gap->Finding resolution, Empirical Contradiction, Swanson Bridge, and Maverick Outlier", () => {
  const { corpus, offlineGraph } = Core.buildStarterDemoCorpus();
  assert.ok(offlineGraph.communities.length >= 2, "Detects >= 2 Louvain communities");
  assert.ok(Object.keys(offlineGraph.paperBetweenness).length === 8);

  // Gap -> Finding: Lacroux (2022) Slot 7 -> Chen & Patel (2025) Slot 4
  const lacrouxSrc = corpus.sources.find((s) => s.citekey === "lacroux2022recruiting");
  const chenSrc = corpus.sources.find((s) => s.citekey === "chen2025provenance");
  const lacMatch = offlineGraph.gapMatches.find((g) => g.gapSourceId === lacrouxSrc.sourceId);
  assert.ok(lacMatch, "Lacroux gap evaluated");
  assert.notEqual(lacMatch.status, "persistent-open-frontier", "Lacroux gap matched by Chen & Patel (2025)");
  assert.equal(lacMatch.findingSourceId, chenSrc.sourceId);

  // Contradiction: Singh & Wu (2021) vs Kozak & Fel (2024)
  const singhSrc = corpus.sources.find((s) => s.citekey === "singh2021explainability");
  const kozakSrc = corpus.sources.find((s) => s.citekey === "kozak2024explanations");
  const clash = offlineGraph.frictionCandidates.find(
    (f) =>
      f.kind === "slot4-vs-slot4" &&
      ((f.sourceA === singhSrc.sourceId && f.sourceB === kozakSrc.sourceId) ||
        (f.sourceA === kozakSrc.sourceId && f.sourceB === singhSrc.sourceId))
  );
  assert.ok(clash, "Offline friction detector catches Singh (2021) vs Kozak (2024) opposite-polarity Slot 4 clash");

  // Maverick: Okafor (2026) qualitative ethnography outlier
  const okaforSrc = corpus.sources.find((s) => s.citekey === "okafor2026ethnography");
  assert.ok(
    offlineGraph.mavericks.some((m) => m.sourceId === okaforSrc.sourceId),
    "Okafor (2026) qualitative ethnography flagged as Maverick outlier"
  );

  // Chronological drift computed cleanly across 8 dated papers
  assert.equal(offlineGraph.drift.insufficientDatedSources, false);
  assert.ok(offlineGraph.drift.epochs.length >= 2);
});

test("Swanson A-B-C bridge detector finds cross-cluster uncited triad and enforces strict A-C novelty", () => {
  const makeNote = (ck, yr, title, q1, q2) => ({
    path: `Swanson/${ck}.md`,
    content: [
      "---",
      `title: "${title}"`,
      `citekey: "${ck}"`,
      `authors: ["Author${ck}, A."]`,
      `year: ${yr}`,
      "---",
      "> [!tnt-4] Green — Findings",
      `> - "${q1}" — [p. 4](zotero://open-pdf/library/items/PDF_${ck}?page=4)`,
      `> - "${q2}" — [p. 8](zotero://open-pdf/library/items/PDF_${ck}?page=8)`,
    ].join("\n"),
  });

  // Cluster 1: magnesium deficiency <-> vascular spasm (cited within cluster)
  // Cluster 2: vascular spasm <-> migraine aura (cited within cluster)
  // Zero papers mention BOTH magnesium deficiency AND migraine aura!
  const notes = [
    makeNote(
      "c1a",
      2021,
      "Dietary Magnesium and Vascular Tone",
      "Magnesium supplementation stabilizes endothelial relaxation and prevents vascular spasm during acute stress.",
      "Magnesium deficiency correlates with elevated platelet reactivity and recurring vascular spasm episodes."
    ),
    makeNote(
      "c1b",
      2022,
      "Magnesium Transport Mechanisms",
      "Cellular magnesium transport governs endothelial relaxation and suppresses arterial vascular spasm in @c1a.",
      "Oral magnesium uptake restores endothelial relaxation across deficient metabolic cohorts."
    ),
    makeNote(
      "c2a",
      2023,
      "Cortical Migraine Aura Vasospasm",
      "Cerebral vascular spasm triggers cortical spreading depression and visual migraine aura onset.",
      "Acute migraine aura frequency intensifies whenever transient cerebral vascular spasm recurs."
    ),
    makeNote(
      "c2b",
      2024,
      "Neurovascular Migraine Pathophysiology",
      "Cortical spreading depression precedes visual migraine aura following focal vascular spasm in @c2a.",
      "Prophylactic reduction of cerebral vascular spasm alleviates visual migraine aura severity."
    ),
  ];

  const corpus = Core.harvestCorpus({ markdownNotes: notes });
  const graph = Core.analyzeCorpusOffline(corpus);
  assert.ok(graph.communities.length >= 2, "Forms distinct Magnesium vs Migraine clusters");
  assert.ok(graph.swansonBridges.length >= 1, "Detects Swanson A-B-C bridge across uncited clusters");
  const top = graph.swansonBridges[0];
  assert.ok(top.pivotB.toLowerCase().includes("vascular") || top.pivotB.toLowerCase().includes("spasm"));
  assert.ok(top.atomIdA && top.atomIdC && top.atomIdA !== top.atomIdC);
});

// ── 5. All 5 Methodological Peer-Reviewer Guards (§6) ───────────────────────

test("Guard 1: Quant scale asymmetry flagged while qualitative cross-paradigm is protected from sample-N discounting", () => {
  const pilot = {
    sourceId: "src_pilot",
    methodProfile: Core.classifyMethodologicalProfile({ title: "Pilot Study" }, [
      { slotNum: "6", verbatimQuote: "Exploratory pilot randomized experiment with N=14 participants." },
    ]),
  };
  const meta = {
    sourceId: "src_meta",
    methodProfile: Core.classifyMethodologicalProfile({ title: "PRISMA Meta-Analysis" }, [
      { slotNum: "6", verbatimQuote: "PRISMA systematic review and meta-analysis pooling 60 studies (N=42,000 participants)." },
    ]),
  };
  const qual = {
    sourceId: "src_qual",
    methodProfile: Core.classifyMethodologicalProfile({ title: "Field Ethnography" }, [
      { slotNum: "6", verbatimQuote: "Twelve-month qualitative field ethnography with semi-structured interviews of 18 clinicians." },
    ]),
  };

  assert.equal(pilot.methodProfile.paradigm, "quantitative");
  assert.equal(meta.methodProfile.paradigm, "meta-synthesis");
  assert.equal(qual.methodProfile.paradigm, "qualitative");

  const quantParity = Core.evaluateMethodologicalParity(pilot, meta);
  assert.equal(quantParity.asymmetryFlag, "quant-scale-asymmetry");
  assert.ok(quantParity.badge.includes("Scale Asymmetry"));

  const crossParity = Core.evaluateMethodologicalParity(qual, meta);
  assert.equal(crossParity.asymmetryFlag, null, "Qualitative ethnography must NOT be discounted on sample N");
  assert.equal(crossParity.parityKind, "boundary-or-paradigm-complementarity");
});

test("Guard 2: Temporal DAG rejects earlier findings (2019) from resolving later knowledge gaps (2024)", () => {
  const oldFinding = {
    path: "Temporal/old2019.md",
    content: [
      "---",
      'title: "Early Audit Mechanism"',
      'citekey: "old2019"',
      "year: 2019",
      "---",
      "> [!tnt-4] Green — Findings",
      '> - "Verifiable cryptographic audit logs eliminated synthetic provenance spoofing in archival workflows." — [p. 5](zotero://open-pdf/library/items/OLD1?page=5)',
    ].join("\n"),
  };
  const newerGap = {
    path: "Temporal/new2024.md",
    content: [
      "---",
      'title: "Recent Provenance Challenge"',
      'citekey: "new2024"',
      "year: 2024",
      "---",
      "> [!tnt-7] Bright Magenta — Knowledge Gaps",
      '> - "Future work must test whether verifiable cryptographic audit logs eliminate synthetic provenance spoofing in archival workflows." — [p. 12](zotero://open-pdf/library/items/NEW1?page=12)',
    ].join("\n"),
  };
  const corpus = Core.harvestCorpus({ markdownNotes: [oldFinding, newerGap] });
  const graph = Core.analyzeCorpusOffline(corpus);
  assert.equal(graph.gapMatches.length, 1);
  assert.equal(graph.gapMatches[0].status, "persistent-open-frontier", "2019 finding cannot resolve 2024 gap");
  assert.equal(graph.gapMatches[0].findingAtomId, null);

  // Cross-epoch caution on delta >= 5 years
  const tc = Core.enforceTemporalCoherenceGuard({ year: 2019 }, { year: 2024 }, graph.drift);
  assert.equal(tc.temporalCaution, "cross-epoch-shift");
});

test("Guard 3: Jingle polysemy downweights ambiguous pivot terms across unrelated semantic contexts", () => {
  const notes = [
    {
      path: "Jingle/econ1.md",
      content:
        "---\ntitle: \"Principal-Agent Shareholder Contracts\"\ncitekey: \"econ1\"\nyear: 2022\n---\n> [!tnt-5] Blue\n> - \"Economic agency describes contractual principal-agent shareholder incentives and corporate executive compensation governance.\" — [p. 3](zotero://open-pdf/library/items/E1?page=3)\n> [!tnt-4] Green\n> - \"Shareholder fiduciary dividends mitigate agency cost across publicly traded corporate boards.\" — [p. 9](zotero://open-pdf/library/items/E1?page=9)",
    },
    {
      path: "Jingle/phil1.md",
      content:
        "---\ntitle: \"Moral Autonomy and Phenomenological Choice\"\ncitekey: \"phil1\"\nyear: 2023\n---\n> [!tnt-5] Blue\n> - \"Phenomenological agency entails embodied subjective autonomy, existential intentionality, and ethical responsibility.\" — [p. 14](zotero://open-pdf/library/items/P1?page=14)\n> [!tnt-4] Green\n> - \"Embodied deliberative reflection preserves human moral agency during creative sculptural composition.\" — [p. 21](zotero://open-pdf/library/items/P1?page=21)",
    },
  ];
  const corpus = Core.harvestCorpus({ markdownNotes: notes });
  const concepts = Core.extractEpistemicConcepts(corpus);
  const guard = Core.guardJingleJangleSemantics(corpus, concepts);
  const s1 = new Set([corpus.sources[0].sourceId]);
  const s2 = new Set([corpus.sources[1].sourceId]);
  const check = guard.evaluateJingleForPair("agency", s1, s2);
  assert.equal(check.isPolysemous, true);
  assert.equal(check.gamma, 0.45);
});

test("Guard 4: Preprint + Journal version collapse into 1 canonicalWorkId & single-lab N_eff downgrades echo chamber", () => {
  const preprint = {
    path: "Lineage/preprint2023.md",
    content: [
      "---",
      'title: "Calibrated Provenance Trails in Automated Clinical Triage"',
      'citekey: "smith2023preprint"',
      'doi: "10.48550/arXiv.2305.01234"',
      'authors: ["Smith, J.", "Patel, R."]',
      "year: 2023",
      'venue: "arXiv preprint"',
      "---",
      "> [!tnt-4] Green",
      '> - "Source-locked provenance cues cut diagnostic deference errors by 34% in clinical simulation." — [p. 6](zotero://open-pdf/library/items/PRE1?page=6)',
    ].join("\n"),
  };
  const journal = {
    path: "Lineage/journal2024.md",
    content: [
      "---",
      'title: "Calibrated Provenance Trails in Automated Clinical Triage"',
      'citekey: "smith2024journal"',
      'doi: "10.1038/s41746-024-00999-1"',
      'authors: ["Smith, J.", "Patel, R."]',
      "year: 2024",
      'venue: "npj Digital Medicine"',
      "---",
      "> [!tnt-4] Green",
      '> - "Source-locked provenance cues cut diagnostic deference errors by 34% in clinical simulation." — [p. 8](zotero://open-pdf/library/items/JRN1?page=8)',
      '> - "Longitudinal hospital audit replicated the error reduction across four clinics." — [p. 11](zotero://open-pdf/library/items/JRN1?page=11)',
    ].join("\n"),
  };

  const corpus = Core.harvestCorpus({ markdownNotes: [preprint, journal] });
  assert.equal(corpus.sources.length, 1, "Preprint and published journal collapse to 1 canonical source");
  assert.equal(corpus.sources[0].pubStage, "published");
  assert.equal(corpus.sources[0].mergedVariantIds.length, 1);

  // Single-lab N_eff counter
  const labSources = new Map([
    ["s1", { sourceId: "s1", authorSurnamesNorm: ["smith", "chen"] }],
    ["s2", { sourceId: "s2", authorSurnamesNorm: ["smith", "lee"] }],
    ["s3", { sourceId: "s3", authorSurnamesNorm: ["garcia", "chen"] }],
    ["s4", { sourceId: "s4", authorSurnamesNorm: ["okafor", "wu"] }],
  ]);
  // s1, s2, s3 share PI/coauthor chain (smith/chen), only s4 is independent -> N_eff = 2
  assert.equal(Core.countIndependentAuthorGroups(["s1", "s2", "s3", "s4"], labSources), 2);
});

test("Guard 5: Prior-literature foil claims excluded & Intra-Paper Slot 2/7 Caveats bound onto Slot 4 Findings", () => {
  const note = {
    path: "Guard5/caveat.md",
    content: [
      "---",
      'title: "Context-Bound Fluency Effects"',
      'citekey: "doe2025"',
      "year: 2025",
      "---",
      "> [!tnt-4] Green — Findings",
      '> - "While early scholars (Brown, 2018) claimed fluent explanations always boost trust, our controlled test reveals opposite dynamics." — [p. 2](zotero://open-pdf/library/items/D1?page=2)',
      '> - "Fluent natural-language explanations degraded clinician verification accuracy on ambiguous radiography tasks." — [p. 9](zotero://open-pdf/library/items/D1?page=9)',
      "> [!tnt-2] Orange — Doubt & Caveat",
      '> - "However, fluent natural-language explanations showed minimal degradation on unambiguous radiography tasks with senior specialists." — [p. 14](zotero://open-pdf/library/items/D1?page=14)',
    ].join("\n"),
  };
  const corpus = Core.harvestCorpus({ markdownNotes: [note] });
  const foilAtom = corpus.atoms.find((a) => a.verbatimQuote.startsWith("While early scholars"));
  const primaryFinding = corpus.atoms.find((a) => a.verbatimQuote.startsWith("Fluent natural-language explanations degraded"));
  const caveatAtom = corpus.atoms.find((a) => a.slotNum === "2");

  assert.equal(foilAtom.attributionClass, "prior-literature-claim");
  assert.equal(primaryFinding.attributionClass, "author-primary-claim");
  assert.ok(primaryFinding.qualifyingAtomIds.includes(caveatAtom.atomId), "Intra-paper Slot 2 caveat bound onto Slot 4 finding");
});

// ── 6. Dual-Track Epistemology: Track A Verifier & Track B Epoché Firewall ──

test("Track B Epoché firewall throws TypeError if Research Objectives are passed & drops any insight with < 2 cross-work atoms", () => {
  const { corpus, offlineGraph, activeProfiles } = Core.buildStarterDemoCorpus();

  // Hard TypeError firewall
  assert.throws(
    () => Core.buildTrackBEpochePrompt({ corpus, offlineGraph, activeProfiles }),
    /Epoché violation/
  );
  assert.throws(
    () => Core.buildTrackBEpochePrompt({ corpus, offlineGraph, researchProfiles: activeProfiles }),
    /Epoché violation/
  );

  // Strip objectives cleanly before Track B
  const stripped = Core.stripObjectivesForEpoche(corpus);
  for (const a of stripped.atoms) {
    assert.equal(a.objectiveTags.length, 0);
    assert.equal(a.objectiveLinks.length, 0);
  }
  const promptB = Core.buildTrackBEpochePrompt({ corpus: stripped, offlineGraph });
  assert.equal(promptB.user.includes("Trustworthy AI Triad"), false, "No objective names leak into Track B prompt");

  // Hard < 2 cross-work atomId drop gate
  const kozakAtoms = corpus.atoms.filter((a) => a.citekey === "kozak2024explanations");
  const kellerAtoms = corpus.atoms.filter((a) => a.citekey === "keller2023friction");
  const chenAtoms = corpus.atoms.filter((a) => a.citekey === "chen2025provenance");
  const moralesAtoms = corpus.atoms.filter((a) => a.citekey === "morales2025clinical");

  const kozakSlot4 = kozakAtoms.find((a) => a.slotNum === "4");
  const kellerSlot2 = kellerAtoms.find((a) => a.slotNum === "2");
  const mockTrackBResponse = {
    schema: "tct-track-b-v1",
    emergentBridgeHypotheses: [
      {
        id: "br_valid",
        title: "Dual-Stage Calibration Shield",
        constructA: "verbatim provenance",
        pivotMechanismB: "calibration friction",
        constructC: "pre-AI forcing",
        hypothesis: "Valid cross-cluster bridge.",
        clusterAAtomIds: [chenAtoms[0].atomId],
        clusterCAtomIds: [moralesAtoms[0].atomId],
      },
      {
        id: "br_hallucinated",
        title: "Hallucinated Bridge",
        constructA: "a",
        pivotMechanismB: "b",
        constructC: "c",
        hypothesis: "Fabricated atom IDs must drop.",
        clusterAAtomIds: ["atm_fake_1"],
        clusterCAtomIds: ["atm_fake_2"],
      },
      {
        id: "br_same_paper",
        title: "Same Paper Pseudo-Bridge",
        constructA: "a",
        pivotMechanismB: "b",
        constructC: "c",
        hypothesis: "2 atoms from the SAME paper must drop!",
        clusterAAtomIds: [kozakAtoms[0].atomId],
        clusterCAtomIds: [kozakAtoms[1].atomId],
      },
    ],
    dialecticalTensions: [
      {
        id: "dt_valid",
        title: "Seamlessness vs Fluent Rationales",
        thesisSideA: "Seamlessness collapses judgment.",
        sideAAtomIds: [kellerSlot2.atomId],
        antithesisSideB: "Fluent rationales increase erroneous deference.",
        sideBAtomIds: [kozakSlot4.atomId],
        emergentSynthesis: "Productive friction restores calibration.",
      },
      {
        id: "dt_single_atom",
        title: "Only 1 Atom",
        thesisSideA: "A",
        sideAAtomIds: [kellerAtoms[0].atomId],
        antithesisSideB: "B",
        sideBAtomIds: [],
        emergentSynthesis: "Must drop.",
      },
    ],
    gapFrontierVerdicts: [
      {
        id: "gf_drop_single",
        status: "persistent-open-frontier",
        summary: "Only 1 open atom fails >= 2 cross-work gate.",
        gapAtomIds: [kellerAtoms[2].atomId],
        findingAtomIds: [],
      },
    ],
    unclaimedTheses: [
      {
        id: "ut_valid",
        title: "Friction as Calibration Mechanism",
        claim: "Cross-paper emergent thesis.",
        groundingAtomIds: [kellerAtoms[0].atomId, chenAtoms[0].atomId],
      },
      {
        id: "ut_same_work",
        title: "Single Paper Thesis",
        claim: "Should drop.",
        groundingAtomIds: [kozakAtoms[0].atomId, kozakAtoms[1].atomId],
      },
    ],
  };

  const verifiedB = Core.verifyTrackBResponse(mockTrackBResponse, corpus, offlineGraph);
  assert.equal(verifiedB.emergentBridgeHypotheses.length, 1);
  assert.equal(verifiedB.emergentBridgeHypotheses[0].id, "br_valid");
  assert.equal(verifiedB.emergentBridgeHypotheses[0].isTrulyUncited, true);
  assert.equal(verifiedB.dialecticalTensions.length, 1);
  assert.equal(verifiedB.dialecticalTensions[0].verifiedDialecticKind, "slot2-vs-slot4");
  assert.equal(verifiedB.gapFrontierVerdicts.length, 0);
  assert.equal(verifiedB.unclaimedTheses.length, 1);
  assert.equal(verifiedB.diagnostics.droppedUngroundedCount, 5);
});

test("Track A verification enforces source-bound atomIds, N_eff single-lab warning, method diversity, and saturation scorecard", () => {
  const { corpus, offlineGraph, activeProfiles } = Core.buildStarterDemoCorpus();
  const promptA = Core.buildTrackASynthesisPrompt({ corpus, offlineGraph, activeProfiles });
  assert.ok(promptA.user.includes("Trustworthy AI Triad"));

  const kozakSrc = corpus.sources.find((s) => s.citekey === "kozak2024explanations");
  const singhSrc = corpus.sources.find((s) => s.citekey === "singh2021explainability");
  const chenSrc = corpus.sources.find((s) => s.citekey === "chen2025provenance");
  const liSrc = corpus.sources.find((s) => s.citekey === "li2024triad");
  const kozakAtom = corpus.atoms.find((a) => a.sourceId === kozakSrc.sourceId && a.slotNum === "4");
  const singhAtom = corpus.atoms.find((a) => a.sourceId === singhSrc.sourceId && a.slotNum === "4");
  const chenAtom = corpus.atoms.find((a) => a.sourceId === chenSrc.sourceId && a.slotNum === "4");
  const liAtom = corpus.atoms.find((a) => a.sourceId === liSrc.sourceId && a.slotNum === "5");
  const kozakMeth = corpus.atoms.find((a) => a.sourceId === kozakSrc.sourceId && a.slotNum === "6");

  const verifiedA = Core.verifyTrackAResponse(
    {
      schema: "tct-track-a-v1",
      evidenceMatrix: [
        {
          sourceId: kozakSrc.sourceId,
          profileId: "prof_reliance_gov",
          lensName: "Automation Bias & Over-Reliance",
          stance: "supports",
          claim: "Fluent rationales inflate erroneous acceptance.",
          atomIds: [kozakAtom.atomId, "atm_nonexistent"],
        },
        {
          sourceId: kozakSrc.sourceId,
          profileId: "prof_reliance_gov",
          lensName: "Automation Bias & Over-Reliance",
          stance: "supports",
          claim: "Wrong-source atom must drop cell.",
          atomIds: [chenAtom.atomId],
        },
      ],
      convergences: [
        {
          id: "conv_1",
          profileId: "prof_trust_triad",
          lensName: "Verifiable Provenance & Integrity",
          proposition: "Inspectable provenance improves calibration.",
          supportingAtomIds: [liAtom.atomId, chenAtom.atomId, kozakAtom.atomId],
        },
        {
          id: "conv_too_few",
          profileId: "prof_trust_triad",
          lensName: "Verifiable Provenance & Integrity",
          proposition: "Only 2 sources in an 8-paper corpus drops.",
          supportingAtomIds: [liAtom.atomId, chenAtom.atomId],
        },
      ],
      contradictions: [
        {
          id: "clash_1",
          profileId: "prof_reliance_gov",
          lensName: "Explanation Efficacy",
          tensionTitle: "Explanations Help vs Harm",
          clashType: "direct-empirical",
          sideAClaim: "Keyword explanations helped.",
          sideAAtomIds: [singhAtom.atomId],
          sideBClaim: "Fluent LLM rationales harmed.",
          sideBAtomIds: [kozakAtom.atomId],
          methodologicalExplanation: "Stimulus fluency differed.",
          methodAtomIds: [kozakMeth.atomId],
        },
      ],
      thematicScaffolds: [
        {
          profileId: "prof_trust_triad",
          sections: [
            {
              heading: "Valid Multi-Paper Section",
              coreArgument: "Provenance beats fluent prose.",
              claims: [{ discourseRole: "consensus", statement: "Supported across studies.", atomIds: [liAtom.atomId, chenAtom.atomId] }],
            },
            {
              heading: "Single-Paper Summary Rejected",
              coreArgument: "Should drop.",
              claims: [{ discourseRole: "consensus", statement: "Only one paper.", atomIds: [kozakAtom.atomId] }],
            },
          ],
        },
      ],
    },
    corpus,
    activeProfiles,
    offlineGraph
  );

  assert.equal(verifiedA.evidenceMatrix.length, 1);
  assert.deepEqual(verifiedA.evidenceMatrix[0].atomIds, [kozakAtom.atomId]);
  assert.equal(verifiedA.convergences.length, 1);
  assert.equal(verifiedA.convergences[0].methodDiversity, "heterogeneous");
  assert.equal(verifiedA.contradictions.length, 1);
  assert.equal(verifiedA.contradictions[0].methodAtomIds.length, 1);
  assert.equal(verifiedA.thematicScaffolds[0].sections.length, 1);
  assert.equal(verifiedA.lensSaturation.length, 4);
});

// ── 7. Serendipity Dice, Reviewer #2 & Deterministic Canvas Layout ──────────

test("Serendipity Dice, Reviewer #2 deterministic/LLM verifiers, and zero-overlap Canvas layout work cleanly", () => {
  const { corpus, offlineGraph } = Core.buildStarterDemoCorpus();

  // Serendipity Dice rotates across visited pairs
  const roll1 = Core.rollSerendipityCollision(corpus, offlineGraph, { seed: 42, visitedPairs: [] });
  assert.ok(roll1 && roll1.sourceA !== roll1.sourceB && roll1.provocation.length > 20);
  const roll2 = Core.rollSerendipityCollision(corpus, offlineGraph, { seed: 42, visitedPairs: [roll1.pairKey] });
  assert.ok(roll2 && roll2.pairKey !== roll1.pairKey);

  // Reviewer #2 deterministic 6-metric audit
  assert.equal(offlineGraph.reviewer2.metrics.length, 6);
  const r2Prompt = Core.buildReviewer2Prompt({ corpus, offlineGraph });
  assert.ok(r2Prompt.user.includes("Methodological Monoculture"));
  const r2Ver = Core.verifyReviewer2Response(
    {
      overallVerdict: "Major Revisions",
      questions: [
        { id: "q1", severity: "fatal", question: "Grounded critique.", fortificationAction: "Add field study.", atomIds: [corpus.atoms[0].atomId] },
        { id: "q2", severity: "vulnerable", question: "Ungrounded hallucination.", fortificationAction: "Drop.", atomIds: ["atm_fake"] },
      ],
    },
    corpus
  );
  assert.equal(r2Ver.questions.length, 1);
  assert.equal(r2Ver.diagnostics.droppedCount, 1);

  // Canvas Layout has zero overlapping node circles
  const layout = Core.computeConstellationLayout(corpus, offlineGraph, { width: 1000, height: 640 });
  assert.equal(layout.nodes.length, 8);
  for (let i = 0; i < layout.nodes.length; i++) {
    for (let j = i + 1; j < layout.nodes.length; j++) {
      const a = layout.nodes[i];
      const b = layout.nodes[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      assert.ok(d >= a.rIn + b.rIn, `Nodes ${a.label} and ${b.label} must not overlap (dist=${d})`);
    }
  }
});

// ── 8. v1.0.1 Real-World ZotFlow, Triage Report & Performance Regressions ───

test("v1.0.1: Tag-depth-balanced ZotFlow data-annotation spans preserve full quote, PDF URI, clean headings & avoid Soft-Gray fragmentation", () => {
  const ann1 = encodeURIComponent(
    JSON.stringify({
      attachmentURI: "http://zotero.org/users/99999/items/ATT11111",
      annotationKey: "ANN22222",
      color: "#ffd400",
      pageLabel: "89",
      position: { pageIndex: 12, rects: [[60, 400, 260, 412]] },
      citationItem: { uris: ["http://zotero.org/users/99999/items/PAR33333"], locator: "89" },
    })
  );
  const headingAnn = encodeURIComponent(
    JSON.stringify({
      attachmentURI: "http://zotero.org/users/99999/items/ATT11111",
      pageLabel: "88",
      position: { pageIndex: 11, rects: [[60, 500, 260, 512]] },
      citationItem: { uris: ["http://zotero.org/users/99999/items/PAR33333"], locator: "88" },
    })
  );
  const md = [
    "---",
    'citekey: "alpha2024thematic"',
    'title: "Nested Span Stress Test"',
    "year: 2024",
    "---",
    `## <span class="highlight" data-annotation="${headingAnn}"><span style="color: rgb(126, 131, 134)">“Phase 2: generating initial codes”</span></span>`,
    "",
    `<span class="highlight" data-annotation="${ann1}"><a class="zotflow-span-link" href="obsidian://zotflow?type=open-attachment&amp;libraryID=99999&amp;key=ATT11111"><span style="color: rgb(126, 131, 134)">“Work systematically through the entire dataset and </span><span style="color: #05a2ef">identify repeated thematic patterns</span><span style="color: rgb(126, 131, 134)"> across cases.”</span></a></span>`,
  ].join("\n");

  const res = Core.harvestObsidianMarkdownNote(md, { path: "_Literature_Notes/@alpha2024thematic.md" });
  // Must collapse to 2 balanced atoms (heading + highlight), NOT shatter into Soft Gray fragments!
  assert.equal(res.atoms.length, 2);
  const bodyAtom = res.atoms.find((a) => a.locator.zoteroAnnotationKey === "ANN22222");
  assert.ok(bodyAtom, "Outer data-annotation highlight must survive nested <span> tags intact");
  assert.ok(bodyAtom.verbatimQuote.includes("Work systematically through the entire dataset"));
  assert.ok(bodyAtom.verbatimQuote.includes("identify repeated thematic patterns"));
  assert.equal(bodyAtom.pageLabel, "89");
  assert.equal(bodyAtom.backlinks.zoteroPdfUri, "zotero://open-pdf/library/items/ATT11111?page=13&annotation=ANN22222");
  assert.equal(bodyAtom.anchorSubphrase, "identify repeated thematic patterns");
  assert.equal(bodyAtom.emphasis, "anchor");
  assert.equal(bodyAtom.secondarySlotNum, "5");
  assert.equal(res.source.zotero.parentKey, "PAR33333");
  // Heading and obsidianWiki must NEVER leak raw HTML or data-annotation JSON!
  assert.equal(bodyAtom.locator.heading, "Phase 2: generating initial codes");
  assert.ok(!bodyAtom.backlinks.obsidianWiki.includes("<span"), "obsidianWiki must strip HTML from headings");
  assert.ok(!bodyAtom.backlinks.obsidianWiki.includes("data-annotation"), "obsidianWiki must not leak annotation JSON");
});

test("v1.0.1: harvestTriageReportMeta parses 7-column 1.8+/1.9+ reports and tagged tpt-methodology-pack-v1 JSON fences", () => {
  const reportMd = [
    "---",
    'tpt_schema: "tpt-batch-report-v1"',
    'scope: "Batch Highlight Folder: Test_Folder (3 notes)"',
    "---",
    "# Full Triage Run Report — Test_Folder",
    "",
    "## 2. Per-PDF Self-Audit & Coverage Summary",
    "",
    "| Paper | Pages | Verified / Drop (Prec%) | Body Cov | Slots | Lenses | Self-Audit Health |",
    "| :--- | :---: | :---: | :---: | :---: | :---: | :--- |",
    "| 01_Empirical_Notes | 1 | 9 / 0 (100%) | 1/1 (100%) | 4/9 | — | ✅ Healthy · 9 spans |",
    "| [[_Literature_Notes/@beta2025|Beta (2025)]] | 12 | 5 / 2 (71.4%) | 10/12 (83.3%) | 3/9 | 2 | ⚠️ 1 check · 5 spans |",
    "| 03_Skipped_Note | — | 0 / 0 (—) | — | — | — | ⏭ Skipped (already triaged) |",
    "",
    "```json tpt-methodology-pack-v1",
    JSON.stringify({
      schema: "tpt-methodology-pack-v1",
      objectives: [{ id: "prof_pack_1", name: "Pack Objective", color: "#FFD400", lenses: ["Governance"] }],
    }),
    "```",
  ].join("\n");

  const meta = Core.harvestTriageReportMeta(reportMd, { path: "_Triage_Reports/Report.md" });
  assert.equal(meta.isReport, true);
  assert.equal(meta.sourceHealth.length, 3);
  assert.equal(meta.sourceHealth[0].title, "01_Empirical_Notes");
  assert.equal(meta.sourceHealth[0].auditHealth, "healthy");
  assert.equal(meta.sourceHealth[0].bodyCoveragePct, 100);
  assert.equal(meta.sourceHealth[1].linkTarget, "_Literature_Notes/@beta2025");
  assert.equal(meta.sourceHealth[1].auditHealth, "warn");
  assert.equal(meta.sourceHealth[1].bodyCoveragePct, 83.3);
  assert.equal(meta.sourceHealth[2].auditHealth, "skipped");
  assert.ok(meta.pack && meta.pack.objectives && meta.pack.objectives[0].id === "prof_pack_1");
});

test("v1.0.1: Offline engine stays fast (< 600 ms) on dense multi-cluster corpora and Advisor Brief declares color-scheme:dark", () => {
  const themes = [
    ["calibration", "provenance", "auditability", "deference", "rationale"],
    ["radiology", "triage", "forcing", "anchoring", "diagnostic"],
    ["governance", "accountability", "oversight", "liability", "compliance"],
    ["ethnography", "workplace", "deliberation", "friction", "negotiation"],
  ];
  const notes = [];
  for (let s = 0; s < 16; s++) {
    const t = themes[s % themes.length];
    const pivot = themes[(s + 1) % themes.length][0];
    const lines = [
      "---",
      `citekey: "bench${2015 + (s % 10)}p${s}"`,
      `title: "Benchmark Study ${s} on ${t[0]} and ${t[1]}"`,
      `year: ${2015 + (s % 10)}`,
      "---",
      "> [!tnt-4] Findings",
    ];
    for (let a = 0; a < 45; a++) {
      const w1 = t[a % t.length];
      const w2 = t[(a + 2) % t.length];
      lines.push(`> - "Empirical passage ${a} in paper ${s} evaluates ${w1} ${w2} alongside ${pivot} controls across cohort ${a}." — [p. ${a + 1}](zotero://open-pdf/library/items/ATT000${s}?page=${a + 1})`);
    }
    lines.push("> [!tnt-7] Gaps");
    lines.push(`> - "Future work must evaluate longitudinal ${t[1]} ${pivot} interactions in real settings." — [p. 46](zotero://open-pdf/library/items/ATT000${s}?page=46)`);
    notes.push({ path: `Bench/bench${s}.md`, content: lines.join("\n") });
  }
  const corpus = Core.harvestCorpus({ markdownNotes: notes });
  assert.ok(corpus.atoms.length >= 700);
  const t0 = Date.now();
  const graph = Core.analyzeCorpusOffline(corpus);
  const elapsed = Date.now() - t0;
  assert.ok(elapsed < 600, `analyzeCorpusOffline took ${elapsed}ms on ${corpus.atoms.length} dense atoms (expected < 600ms)`);
  assert.ok(graph.communities.length >= 2);

  const html = Core.renderStandaloneAdvisorBriefHTML({ corpus: Core.buildStarterDemoCorpus().corpus });
  assert.ok(html.includes("color-scheme:dark;"), "Advisor Brief must declare color-scheme:dark on :root");
});

test("v1.1.3 Anthropic callLLM omits deprecated temperature and auto-retries when any model rejects temperature", async () => {
  let anthSent = null;
  const outAnth = await Core.callLLM(
    { provider: "anthropic", apiKey: "sk-ant-test", model: "claude-sonnet-5-5" },
    { system: "Sys", user: "Usr", jsonExample: '{"ok":true}' },
    async (req) => {
      anthSent = JSON.parse(req.body);
      return { status: 200, json: { content: [{ type: "text", text: '{"ok":true}' }] } };
    }
  );
  assert.equal(outAnth, '{"ok":true}');
  assert.equal(Object.prototype.hasOwnProperty.call(anthSent, "temperature"), false, "Anthropic /v1/messages omits temperature");

  const oaiBodies = [];
  const outOai = await Core.callLLM(
    { provider: "openai", baseURL: "https://api.openai.com/v1", apiKey: "k", model: "o3-mini" },
    { system: "Sys", user: "Usr", jsonExample: '{"ok":true}' },
    async (req) => {
      oaiBodies.push(JSON.parse(req.body));
      if (oaiBodies.length === 1) return { status: 400, json: { error: { message: "temperature is deprecated for this model" } } };
      return { status: 200, json: { choices: [{ message: { content: '{"ok":true}' } }] } };
    }
  );
  assert.equal(outOai, '{"ok":true}');
  assert.equal(oaiBodies.length, 2);
  assert.equal(Object.prototype.hasOwnProperty.call(oaiBodies[1], "temperature"), false);
});

test("v1.2.0 renderConstellationBentoBannerSVG emits valid pure-vector dark and light Bento graphics with zero NaN or flowers", () => {
  for (const theme of ["dark", "light"]) {
    const svg = Core.renderConstellationBentoBannerSVG({ theme });
    assert.ok(svg.startsWith("<svg ") && svg.endsWith("</svg>"));
    assert.ok(svg.includes('viewBox="0 0 144 56"'));
    assert.ok(!svg.includes("NaN"));
    assert.ok(!svg.includes("\u{1F338}"));
  }
});

test("1.3.0: harvestZotFlowRecords unwraps nested raw.data, [!tnt-*] lineStart accurate, hydration map & Reviewer #2 Metric #7", () => {
  const harvested = Core.harvestZotFlowRecords({
    items: [
      {
        libraryID: 1,
        key: "PARENT01",
        itemType: "journalArticle",
        trashed: 0,
        raw: {
          data: {
            title: "Nested Provenance Study",
            date: "2024",
            DOI: "10.1234/nested.1",
            creators: [{ firstName: "Ada", lastName: "Lovelace" }],
          },
        },
      },
      {
        libraryID: 1,
        key: "PDFATT99",
        parentItem: "PARENT01",
        itemType: "attachment",
        trashed: 0,
        raw: { data: { contentType: "application/pdf", filename: "nested.pdf" } },
      },
      {
        libraryID: 1,
        key: "ANNKEY01",
        parentItem: "PDFATT99",
        itemType: "annotation",
        trashed: 0,
        raw: {
          data: {
            annotationType: "highlight",
            annotationColor: "#5FB236",
            annotationText: "Nested ZotFlow IndexedDB records must unwrap cleanly for graph synthesis.",
            annotationPageLabel: "11",
            annotationPosition: { pageIndex: 10 },
          },
        },
      },
    ],
  });
  assert.equal(harvested.length, 1);
  assert.equal(harvested[0].source.title, "Nested Provenance Study");
  assert.equal(harvested[0].atoms.length, 1);
  assert.equal(harvested[0].atoms[0].pageLabel, "11");

  const tntMd = [
    "---",
    "title: Test Note",
    "year: 2025",
    "---",
    "> [!tnt-4] Findings",
    '> - "Empirical signals stabilize buyer judgment." — [p. 4](zotero://open-pdf/library/items/PDFATT99?page=4)',
    ">   - *[AI] High relevance finding.*",
    ">   - *Note:* Key benchmark quote.",
  ].join("\n");
  const mdRes = Core.harvestObsidianMarkdownNote(tntMd, { path: "Lit/Test.md" });
  assert.equal(mdRes.atoms.length, 1);
  assert.equal(mdRes.atoms[0].locator.lineStart, 6);
  assert.equal(mdRes.atoms[0].locator.lineEnd, 8);

  const { corpus, offlineGraph } = Core.buildStarterDemoCorpus();
  corpus.sources[0].obsidian.primaryNotePath = "Lit/First.md";
  corpus.sources[0].auditHealth = "retracted";
  const hMap = Core.buildFrontmatterHydrationMap(corpus, offlineGraph);
  assert.ok(hMap["Lit/First.md"]);
  assert.equal(hMap["Lit/First.md"].audit_status, "retracted");
  const rev2 = Core.runReviewer2DeterministicAudit(corpus, offlineGraph);
  const m7 = rev2.metrics.find((m) => m.id === "integrity-risk");
  assert.ok(m7 && m7.severity === "fatal");
});

test("detectManualAnnotationLinkEdges harvests bidirectional cross-PDF links as deduplicated gold edges", () => {
  assert.ok(Core.EDGE_VISUAL_GRAMMAR["manual-link"]);
  const linkToB = "[Link: Contrasts → Jones 2024 p. 8](zotero://open-pdf/library/items/PDFBBB22?page=8&annotation=ANNBBB22)";
  const linkToA = "[Link: Contrasts → Smith 2023 p. 3](zotero://open-pdf/library/items/PDFAAA11?page=3&annotation=ANNAAA11)";
  const corpus2 = {
    sources: [
      { sourceId: "S_A", title: "Smith", year: 2023, zotero: { pdfAttachmentKeys: ["PDFAAA11"] } },
      { sourceId: "S_B", title: "Jones", year: 2024, zotero: { pdfAttachmentKeys: ["PDFBBB22"] } },
    ],
    atoms: [
      { atomId: "atm_1", sourceId: "S_A", slotNum: "4", verbatimQuote: "First empirical finding.", comment: linkToB, locator: { zoteroAnnotationKey: "ANNAAA11", zoteroAttachmentKey: "PDFAAA11" } },
      { atomId: "atm_2", sourceId: "S_B", slotNum: "4", verbatimQuote: "Contrasting empirical finding.", comment: linkToA, locator: { zoteroAnnotationKey: "ANNBBB22", zoteroAttachmentKey: "PDFBBB22" } },
    ],
  };
  const edges = Core.detectManualAnnotationLinkEdges(corpus2);
  assert.equal(edges.length, 1);
  assert.equal(edges[0].kind, "manual-link");
  assert.equal(edges[0].score, 0.99);
  assert.equal(edges[0].stance, "contrasting");
});

test("Synthesis Matrix 2-Way Parity: Zotero #tier/#prisma/#stance tags round-trip and buildSynthesisMatrixRowsFromCorpus powers all 5 lenses", () => {
  const parsed = Core.extractMatrixFieldsFromTags([
    { tag: "#tier/full-read" },
    { tag: "#prisma/included" },
    "#stance/supporting",
  ]);
  assert.deepEqual(parsed, {
    readingTier: "1_Full_Read",
    prismaStatus: "Included",
    stance: "Supporting",
  });
  assert.equal(Core.matrixFieldValueToZoteroTag("reading_tier", "2_Targeted_Skim"), "#tier/targeted-skim");
  assert.equal(Core.matrixFieldValueToZoteroTag("prisma_status", "Screening"), "#prisma/screening");
  assert.equal(Core.matrixFieldValueToZoteroTag("stance", "Contrasting"), "#stance/contrasting");
  assert.equal(Core.isMatrixManagedZoteroTag("#tier/parked", "reading_tier"), true);
  assert.equal(Core.isMatrixManagedZoteroTag("#unrelated-tag", "reading_tier"), false);

  const demo = Core.buildStarterDemoCorpus();
  demo.corpus.sources[0].tags = ["#tier/full-read", "#prisma/included", "#stance/supporting"];
  const rawRows = Core.buildSynthesisMatrixRowsFromCorpus(demo.corpus, demo.offlineGraph);
  assert.equal(rawRows.length, 8);

  const allLenses = demo.activeProfiles.flatMap((p) => p.lenses || []);
  for (const lens of ["slots", "objectives", "properties", "gaps", "methodology"]) {
    const model = Core.buildBasesSynthesisMatrixModel(rawRows, {
      columnMode: lens,
      objectives: allLenses,
      sortMode: "year_desc",
    });
    assert.equal(model.columnMode, lens);
    assert.equal(model.rows.length, 8);
    assert.ok(model.columns.length >= 3);
  }
});

test("Battery 07 Step 03 regressions: strict [Coded] filter, page-label guard (no p. d), .md/.csv field parity, staggered timeline labels, and 8-paper Drift eras", () => {
  const mixedRows = [
    {
      filePath: "zotero://select/library/items/CODED01",
      title: "Coded One",
      frontmatter: { citekey: "coded1", tpt_reading_tier: "1_Full_Read", prisma_status: "Included", tct_stance: "Supporting" },
      slotCounts: { 1: 2 },
      slotQuotes: {},
    },
    {
      filePath: "zotero://select/library/items/STUB002",
      title: "Uncoded Bibliography Stub",
      frontmatter: { citekey: "uncoded_with_key" },
      slotCounts: {},
      slotQuotes: {},
    },
  ];
  const codedModel = Core.buildBasesSynthesisMatrixModel(mixedRows, { columnMode: "slots", rowFilter: "coded" });
  assert.equal(codedModel.summary.codedSourcesCount, 1);
  assert.equal(codedModel.rows.length, codedModel.summary.codedSourcesCount);

  assert.equal(Core.normalizeExtractedPageLabel("d"), "");
  assert.equal(Core.normalizeExtractedPageLabel("c"), "");
  assert.equal(Core.normalizeExtractedPageLabel("n.d."), "");
  assert.equal(Core.normalizeExtractedPageLabel("68"), "68");
  assert.equal(Core.normalizeExtractedPageLabel("xiv"), "xiv");

  const propsAll = Core.buildBasesSynthesisMatrixModel(mixedRows, { columnMode: "properties", rowFilter: "all" });
  const mdOut = Core.formatSynthesisMatrixShareMarkdown(propsAll, { scopeLabel: "Parity Matrix" });
  assert.ok(mdOut.includes("Full Read") && !mdOut.includes("1_Full_Read"));

  const demo = Core.buildStarterDemoCorpus();
  demo.corpus.sources[0].tags = ["#tier/full-read", "#prisma/included", "#stance/supporting"];
  demo.corpus.sources[1].methodProfile = { paradigm: "theoretical", designClass: "unknown", sampleN: null };
  const csvOut = Core.exportCorpusMatrixCSV({ corpus: demo.corpus, offlineGraph: demo.offlineGraph });
  assert.ok(csvOut.split("\n")[0].includes("reading_tier,prisma_status,stance"));
  assert.ok(csvOut.includes("1_Full_Read,Included,Supporting"));
  assert.ok(!csvOut.includes(",unknown,"));

  const svg = Core.renderParadigmTimelineSVG(demo.corpus, demo.offlineGraph, { theme: "dark" });
  assert.ok(svg.includes("Lacroux &amp; Martin-Lacroux (2022)"));
  const circleCys = [...svg.matchAll(/<circle cx="([0-9.]+)" cy="([0-9.]+)" r="7"/g)].map((m) => `${m[1]}:${m[2]}`);
  assert.equal(new Set(circleCys).size, circleCys.length);

  assert.ok(demo.offlineGraph.chronologicalDrift && demo.offlineGraph.chronologicalDrift.eras.length >= 2);
});
