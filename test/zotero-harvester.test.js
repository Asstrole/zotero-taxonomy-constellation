"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const Core = require("../addon/content/constellation-core.js");
const Harvester = require("../addon/content/zotero-harvester.js");

function makeMockZoteroDb() {
  const itemsById = new Map();
  const libraries = new Map([
    [1, { libraryID: 1, libraryType: "user" }],
    [9, { libraryID: 9, libraryType: "group", groupID: 774422 }],
  ]);

  const addMockItem = (spec) => {
    const obj = {
      id: spec.id,
      key: spec.key,
      libraryID: spec.libraryID || 1,
      itemType: spec.itemType || "journalArticle",
      parentItemID: spec.parentItemID || null,
      deleted: Boolean(spec.deleted),
      attachmentContentType: spec.attachmentContentType || "",
      attachmentFilename: spec.attachmentFilename || "",
      annotationType: spec.annotationType || "highlight",
      annotationColor: spec.annotationColor || "#FFD400",
      annotationText: spec.annotationText || "",
      annotationComment: spec.annotationComment || "",
      annotationPageLabel: spec.annotationPageLabel || "",
      annotationSortIndex: spec.annotationSortIndex || "",
      annotationPosition: spec.annotationPosition || "",
      _fields: spec.fields || {},
      _creators: spec.creators || [],
      _relations: spec.relations || {},
      _tags: spec.tags || [],
      _attachments: spec.attachments || [],
      _notes: spec.notes || [],
      _annotations: spec.annotations || [],
      _noteHtml: spec.noteHtml || "",
      getField(name) {
        if (name === "citationKey" && spec.throwOnCitationKey) {
          throw new Error("Invalid field citationKey");
        }
        return this._fields[name] != null ? this._fields[name] : "";
      },
      getCreators() { return this._creators; },
      getRelations() { return this._relations; },
      getTags() { return this._tags.map((t) => (typeof t === "string" ? { tag: t } : t)); },
      getAttachments() { return this._attachments; },
      getNotes() { return this._notes; },
      getAnnotations() { return this._annotations; },
      getNote() { return this._noteHtml; },
      isPDFAttachment() { return /pdf/i.test(this.attachmentContentType); },
    };
    itemsById.set(obj.id, obj);
    return obj;
  };

  // Work 1 (Personal library): PDF annotations (1 manual, 1 [AI]) + colored child note + BBT Extra citekey
  const ann1 = addMockItem({
    id: 103,
    key: "ANNMAN01",
    libraryID: 1,
    itemType: "annotation",
    parentItemID: 102,
    annotationType: "highlight",
    annotationColor: "#E56EEE",
    annotationText: "Future field evaluations must test whether inspectable verbatim provenance lowers over-reliance in clinical teams.",
    annotationComment: "Key open gap for longitudinal study",
    annotationPageLabel: "14",
    annotationSortIndex: "00013|000400|00120",
    annotationPosition: JSON.stringify({ pageIndex: 13, rects: [[72, 410, 310, 440]] }),
    tags: [],
  });
  const ann2 = addMockItem({
    id: 104,
    key: "ANNAIF02",
    libraryID: 1,
    itemType: "annotation",
    parentItemID: 102,
    annotationType: "highlight",
    annotationColor: "#9956BE",
    annotationText: "We conducted a randomized controlled experiment (N=240 clinicians) comparing narrative rationales against control.",
    annotationComment: "[AI] Specifies randomized experimental methodology and sample size.",
    annotationPageLabel: "5",
    annotationSortIndex: "00004|000120|00040",
    annotationPosition: JSON.stringify({ pageIndex: 4, rects: [[68, 500, 290, 524]] }),
    tags: ["#ai-first-pass"],
  });
  const pdf1 = addMockItem({
    id: 102,
    key: "PDFPER01",
    libraryID: 1,
    itemType: "attachment",
    parentItemID: 101,
    attachmentContentType: "application/pdf",
    attachmentFilename: "lacroux2022.pdf",
    annotations: [ann1, ann2],
  });
  const note1 = addMockItem({
    id: 105,
    key: "NOTPER01",
    libraryID: 1,
    itemType: "note",
    parentItemID: 101,
    noteHtml:
      '<p><span style="background-color: #F19837;">Fluent explanations increased blind acceptance of flawed automated prompts across novice raters.</span></p>',
  });
  const summaryNote1 = addMockItem({
    id: 106,
    key: "SUMPER01",
    libraryID: 1,
    itemType: "note",
    parentItemID: 101,
    tags: ["#ai-summary"],
    noteHtml:
      '<div data-schema-version="9"><h1>AI Taxonomy Summary</h1><ul><li><p><strong>Takeaway:</strong> Fluent rationales amplify over-reliance when provenance is opaque.</p></li></ul></div>',
  });
  const work1 = addMockItem({
    id: 101,
    key: "WRKPER01",
    libraryID: 1,
    itemType: "journalArticle",
    throwOnCitationKey: true,
    fields: {
      title: "Narrative Rationales and Clinical Over-Reliance",
      DOI: "10.1000/test.2022.01",
      date: "2022",
      publicationTitle: "Journal of Decision Science",
      extra: "Citation Key: lacroux2022clinical",
    },
    creators: [{ firstName: "A.", lastName: "Lacroux" }],
    attachments: [102],
    notes: [105, 106],
  });

  // Work 2 (Group library 774422): Resolves Work 1's Gap in 2025 + BBT KeyManager citekey + dc:relation
  const ann3 = addMockItem({
    id: 203,
    key: "ANNGRP01",
    libraryID: 9,
    itemType: "annotation",
    parentItemID: 202,
    annotationType: "highlight",
    annotationColor: "#5FB236",
    annotationText: "Inspectable verbatim provenance anchors reduced clinical over-reliance by 34% in field evaluations across hospital teams.",
    annotationComment: "Direct resolution of earlier clinical provenance gap",
    annotationPageLabel: "9",
    annotationSortIndex: "00008|000310|00090",
    annotationPosition: JSON.stringify({ pageIndex: 8, rects: [[70, 380, 305, 412]] }),
    tags: [],
  });
  const pdf2 = addMockItem({
    id: 202,
    key: "PDFGRP01",
    libraryID: 9,
    itemType: "attachment",
    parentItemID: 201,
    attachmentContentType: "application/pdf",
    attachmentFilename: "chen2025.pdf",
    annotations: [ann3],
  });
  const work2 = addMockItem({
    id: 201,
    key: "WRKGRP01",
    libraryID: 9,
    itemType: "journalArticle",
    fields: {
      title: "Verbatim Provenance Anchors in Clinical AI Audits",
      DOI: "10.1000/test.2025.02",
      date: "2025",
      publicationTitle: "Proceedings of CHI 2025",
    },
    creators: [{ firstName: "L.", lastName: "Chen" }, { firstName: "R.", lastName: "Patel" }],
    relations: { "dc:relation": ["http://zotero.org/groups/774422/items/WRKPER01"] },
    attachments: [202],
  });

  // Standalone coded note + excluded report note
  const standaloneNote = addMockItem({
    id: 301,
    key: "STNOTE01",
    libraryID: 1,
    itemType: "note",
    noteHtml:
      '<h2>Field Synthesis Memo</h2><p><span style="background-color: #2EA8E5;">Cognitive forcing functions serve as epistemic friction mechanisms in high-stakes human-AI workflows.</span></p>',
  });
  const excludedReport = addMockItem({
    id: 302,
    key: "REPTNT01",
    libraryID: 1,
    itemType: "note",
    tags: ["#constellation-report"],
    noteHtml: '<div data-tct-report="1"><p><span style="background-color: #FFD400;">Previous report should never self-harvest.</span></p></div>',
  });

  const zotero = {
    Libraries: {
      userLibraryID: 1,
      get(id) { return libraries.get(id) || null; },
    },
    Items: {
      async getAsync(ids) {
        if (Array.isArray(ids)) return ids.map((id) => itemsById.get(id)).filter(Boolean);
        return itemsById.get(ids) || null;
      },
      get(id) { return itemsById.get(id) || null; },
      async getTopLevel() { return [work1, work2, standaloneNote, excludedReport]; },
    },
    BetterBibTeX: {
      KeyManager: {
        get(id) { return id === 201 ? { citationKey: "chen2025provenance" } : null; },
      },
    },
  };

  return { zotero, work1, work2, pdf1, pdf2, standaloneNote, excludedReport };
}

test("Zotero harvester extracts PDF annotations, colored HTML notes, BBT citekeys, Group URIs, and skips report notes", async () => {
  const { zotero, work1, work2, standaloneNote, excludedReport } = makeMockZoteroDb();

  const bundle = await Harvester.harvestZoteroScope(
    { kind: "items", items: [work1, work2, standaloneNote, excludedReport], label: "Mixed Unit Scope" },
    { zotero, core: Core }
  );

  assert.equal(bundle.corpus.sources.length, 3, "2 regular works + 1 standalone coded note; excluded report skipped");
  assert.ok(bundle.corpus.atoms.length >= 4, `Expected >=4 harvested atoms, got ${bundle.corpus.atoms.length}`);

  const src1 = bundle.corpus.sources.find((s) => s.citekey === "lacroux2022clinical");
  const src2 = bundle.corpus.sources.find((s) => s.citekey === "chen2025provenance");
  assert.ok(src1, "Extracted Extra: Citation Key even when Zotero 7.0 throws on citationKey field");
  assert.ok(src2, "Extracted BetterBibTeX.KeyManager citekey");
  assert.equal(src1.takeaways.length, 1, "Captured Triage #ai-summary Takeaway separately from verbatim atoms");
  assert.ok(src2.citedReferences.zoteroKeys.includes("WRKPER01"), "Captured dc:relation linked item key");

  // Check manual vs [AI] attribution & exact Personal vs Group zotero://open-pdf/ URIs
  const manAtom = bundle.corpus.atoms.find((a) => a.locator.zoteroAnnotationKey === "ANNMAN01");
  const aiAtom = bundle.corpus.atoms.find((a) => a.locator.zoteroAnnotationKey === "ANNAIF02");
  const grpAtom = bundle.corpus.atoms.find((a) => a.locator.zoteroAnnotationKey === "ANNGRP01");
  const htmlAtom = bundle.corpus.atoms.find(
    (a) => Array.isArray(a.originsMerged) && a.originsMerged.includes("zotero-child-note-inline") && a.sourceId === src1.sourceId
  );

  assert.ok(manAtom && manAtom.isAiFirstPass === false && manAtom.origin === "human-verified");
  assert.equal(manAtom.backlinks.zoteroPdfUri, "zotero://open-pdf/library/items/PDFPER01?page=14&annotation=ANNMAN01");
  assert.equal(manAtom.locator.sortIndex, "00013|000400|00120");

  assert.ok(aiAtom && aiAtom.isAiFirstPass === true);
  assert.ok(aiAtom.aiRationale.includes("randomized experimental methodology"));

  assert.ok(grpAtom, "Group library annotation harvested");
  assert.equal(
    grpAtom.backlinks.zoteroPdfUri,
    "zotero://open-pdf/groups/774422/items/PDFGRP01?page=9&annotation=ANNGRP01",
    "Group library annotation emits groups/<groupID> URI"
  );
  assert.ok(htmlAtom && htmlAtom.slotNum === "2", "Colored HTML child note span harvested into Slot 2");

  // Offline graph detects Gap -> Finding match between Work 1 (2022 Slot 7) and Work 2 (2025 Slot 4)
  assert.ok(bundle.offlineGraph.gapMatches.length >= 1, "Evaluated Gap -> Finding match across harvested Zotero works");
});

test("Recursive collection harvesting traverses nested subcollections and Saved Search executes search()", async () => {
  const { zotero, work1, work2 } = makeMockZoteroDb();
  const subCol = {
    id: 20,
    libraryID: 9,
    name: "Subcollection 2025",
    getChildItems: () => [work2],
    getChildCollections: () => [],
  };
  const rootCol = {
    id: 10,
    libraryID: 1,
    name: "Clinical AI Root",
    getChildItems: () => [work1],
    getChildCollections: () => [subCol],
  };

  const rec = await Harvester.harvestZoteroScope(
    { kind: "collection", collection: rootCol, recursive: true },
    { zotero, core: Core }
  );
  assert.equal(rec.corpus.sources.length, 2, "Recursive harvest includes parent + nested subcollection");

  const flat = await Harvester.harvestZoteroScope(
    { kind: "collection", collection: rootCol, recursive: false },
    { zotero, core: Core }
  );
  assert.equal(flat.corpus.sources.length, 1, "Non-recursive harvest reads direct collection items only");

  const savedSearch = {
    id: 55,
    name: "Provenance Papers",
    async search() { return [201]; },
  };
  const ssRes = await Harvester.harvestZoteroScope(
    { kind: "saved-search", search: savedSearch },
    { zotero, core: Core }
  );
  assert.equal(ssRes.corpus.sources.length, 1);
  assert.equal(ssRes.corpus.sources[0].citekey, "chen2025provenance");
});

test("ResearcherSuiteRegistry adapter, Track A enabledInConstellation filtering, and ProseMirror HTML formatters work cleanly", () => {
  const host = {};
  const reg = Harvester.ensureResearcherSuiteRegistry(host, "ResearcherSuiteRegistry");
  assert.equal(host.ResearcherSuiteRegistry, reg);

  const events = [];
  const unsub = reg.subscribe((ev, detail) => events.push(`${ev}:${detail.id}`));
  reg.registerPlugin({
    id: "zotero-taxonomy-constellation",
    name: "Zotero Taxonomy Constellation",
    layer: 3,
    version: "1.0.0",
    getAssetFolders: () => ["🌌 Constellation Reports"],
  });
  assert.equal(reg.listPlugins().length, 1);
  assert.equal(reg.listAssetFolders()[0].path, "🌌 Constellation Reports");
  assert.equal(reg.unregisterPlugin("zotero-taxonomy-constellation"), true);
  assert.equal(reg.listPlugins().length, 0);
  unsub();
  assert.deepEqual(events, ["register:zotero-taxonomy-constellation", "unregister:zotero-taxonomy-constellation"]);

  // Track A armed objective filtering
  const armed = Harvester.filterArmedConstellationObjectives([
    { id: "o1", name: "Armed Objective", objective: "Study calibration", enabledInConstellation: true },
    { id: "o2", name: "Disarmed Objective", objective: "Hidden from Track A", enabledInConstellation: false },
    { id: "o3", name: "Archived Objective", objective: "Old study", archived: true },
  ]);
  assert.equal(armed.length, 1);
  assert.equal(armed[0].id, "o1");

  // Standalone objective import from Markdown Methodology Pack fence
  const parsedMd = Harvester.parseStandaloneObjectivesPayload(
    "# Pack\n```json\n{\"objectives\":[{\"id\":\"p1\",\"name\":\"Trust Study\",\"lenses\":[\"Calibration\",\"Friction\"]}]}\n```"
  );
  assert.equal(parsedMd.length, 1);
  assert.deepEqual(parsedMd[0].lenses, ["Calibration", "Friction"]);

  // ProseMirror Zotero HTML report & hypothesis note formatting (zero U+1F338, clickable zotero:// links)
  const demo = Core.buildStarterDemoCorpus();
  const reportHtml = Harvester.buildConstellationReportZoteroHTML({
    corpus: demo.corpus,
    offlineGraph: demo.offlineGraph,
    activeProfiles: demo.activeProfiles,
    mode: "unified",
    dateISO: "2026-12-17",
  });
  assert.ok(reportHtml.includes('data-tct-report="1"'));
  assert.ok(reportHtml.includes("zotero://open-pdf/"));
  assert.ok(reportHtml.includes('<span style="color: #'));
  assert.equal(reportHtml.includes("\u{1F338}"), false, "Zero flower glyphs in Zotero HTML report");

  const roll = Core.rollSerendipityCollision(demo.corpus, demo.offlineGraph, { seed: 42 });
  const hypHtml = Harvester.buildSerendipityHypothesisZoteroHTML(roll, demo.corpus, { dateISO: "2026-12-17" });
  assert.ok(hypHtml.includes("Serendipity Hypothesis"));
  assert.ok(hypHtml.includes("zotero://open-pdf/"));
  assert.equal(hypHtml.includes("\u{1F338}"), false, "Zero flower glyphs in Serendipity hypothesis note");
});

test("v1.1.0 group capability matrix, harvest libraryCaps, and #group-methodology-pin palette drift", async () => {
  const personal = Harvester.evaluateLibraryCapabilities({ isGroup: false, libraryID: 1 });
  assert.equal(personal.mode, "personal_rw");
  assert.equal(personal.uriPrefix, "library");
  const rw = Harvester.evaluateLibraryCapabilities({ isGroup: true, libraryID: 9, groupID: 774422, editable: true, filesEditable: true });
  assert.equal(rw.mode, "group_rw");
  assert.equal(rw.uriPrefix, "groups/774422");
  const notes = Harvester.evaluateLibraryCapabilities({ isGroup: true, libraryID: 9, groupID: 774422, editable: true, filesEditable: false });
  assert.equal(notes.mode, "group_notes_only");
  assert.equal(notes.canAttachFiles, false);
  assert.equal(notes.fallbackExportMode, "local_file_picker");
  const ro = Harvester.evaluateLibraryCapabilities({ isGroup: true, libraryID: 9, editable: false });
  assert.equal(ro.mode, "group_readonly");
  assert.equal(ro.canWriteNotes, false);
  assert.equal(ro.readOnlyTooltip, "Read-Only Zotero Group");

  const { zotero, work1, work2 } = makeMockZoteroDb();
  const capsLive = Harvester.inspectLibraryCapabilities(9, {
    Libraries: { userLibraryID: 1, get: () => ({ libraryID: 9, libraryType: "group", groupID: 774422, name: "Lab", editable: false, filesEditable: false }) },
  });
  assert.equal(capsLive.mode, "group_readonly");
  assert.equal(capsLive.libraryName, "Lab");
  const bundle = await Harvester.harvestZoteroScope({ kind: "items", items: [work1, work2] }, { zotero, core: Core });
  assert.ok(bundle.libraryCaps && bundle.libraryCaps.mode === "personal_rw", "harvest bundle carries libraryCaps");

  const slots = Core.DEFAULT_SLOTS || [
    { num: "1", hex: "#FFD400", label: "A" },
    { num: "2", hex: "#F19837", label: "B" },
  ];
  const payload = { schema: "tpt-group-standard-v1", packName: "Lab Codebook", version: "2.1", slots: slots.map((s) => ({ num: s.num, hex: s.hex, label: s.label, name: s.name || "" })) };
  const json = JSON.stringify(payload).replace(/</g, "\\u003c").replace(/>/g, "\\u003e");
  const html = `<div><h1>📌 Lab Standard</h1><!-- TPT_GROUP_STANDARD_V1 ${json} --></div>`;
  const parsed = Harvester.parseGroupStandardPin(html);
  assert.equal(parsed.version, "2.1");
  const pre = `<pre class="tpt-group-standard-json">${JSON.stringify(payload).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;")}</pre>`;
  assert.equal(Harvester.parseGroupStandardPin(pre).packName, "Lab Codebook", "pre fallback survives note-editor comment stripping");
  assert.equal(Harvester.parseGroupStandardPin("<p>none</p>"), null);
  const same = Harvester.compareGroupStandardPalette(slots, parsed);
  assert.equal(same.inSync, true);
  const drifted = slots.map((s, i) => (i === 0 ? Object.assign({}, s, { hex: "#000000" }) : s));
  const cmp = Harvester.compareGroupStandardPalette(drifted, parsed);
  assert.equal(cmp.inSync, false);
  assert.equal(cmp.paletteDriftCount, 1);
  assert.equal(cmp.bannerLabel, "📌 Lab Standard v2.1 available");

  // v1.1.1: Suite Registry adapter v1.2 exposes getEgoNeighbors & focusPaper
  const regHost = {};
  const reg = Harvester.ensureResearcherSuiteRegistry(regHost, "ResearcherSuiteRegistry");
  assert.equal(reg.version, "1.2");
  reg.registerPlugin({
    id: "zotero-taxonomy-constellation",
    layer: 3,
    getEgoNeighbors: (q) => (q === "WORK1KEY" ? [{ citekey: "smith2024", kind: "swanson-abc" }] : []),
    focusPaper: (q) => q === "WORK1KEY",
  });
  assert.equal(reg.getEgoNeighbors("WORK1KEY").length, 1);
  assert.equal(reg.focusPaper("WORK1KEY"), true);
});

test("Cross-OS Windows linked-file attachment paths (C:\\... throwing PathUtils.filename NS_ERROR_FILE_UNRECOGNIZED_PATH) harvest cleanly without aborting Synthesis Matrix or Constellation", async () => {
  const { zotero, work1, work2 } = makeMockZoteroDb();
  const winLinkedAtt = {
    id: 7771,
    key: "WINLINK1",
    libraryID: 1,
    parentItemID: work1.id,
    itemType: "attachment",
    attachmentPath: "D:\\Research_Archive\\Lab_Corpus\\Supplemental_Table.xlsx",
    attachmentContentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    deleted: false,
    isAttachment: () => true,
    isAnnotation: () => false,
    isNote: () => false,
    isPDFAttachment: () => false,
    getField: (f) => (f === "title" ? "" : ""),
    getTags: () => [],
    getAnnotations: () => [],
  };
  Object.defineProperty(winLinkedAtt, "attachmentFilename", {
    get() {
      throw new Error("PathUtils.filename: Could not initialize path: NS_ERROR_FILE_UNRECOGNIZED_PATH");
    },
  });

  assert.equal(Harvester.safeAttachmentFilename(winLinkedAtt), "Supplemental_Table.xlsx");

  const origGetAsync = zotero.Items.getAsync;
  zotero.Items.getAsync = async (ids) => {
    if (Array.isArray(ids)) {
      const base = await origGetAsync(ids.filter((x) => x !== 7771));
      return ids.includes(7771) ? [...base, winLinkedAtt] : base;
    }
    if (ids === 7771) return winLinkedAtt;
    return origGetAsync(ids);
  };
  const origGetAtts = work1.getAttachments;
  work1.getAttachments = () => [...(origGetAtts ? origGetAtts() : []), 7771];

  const col = {
    id: 26,
    key: "LABCOL01",
    libraryID: 1,
    name: "Lab_Synthesis_Corpus",
    getChildItems: () => [work1, work2],
    getChildCollections: () => [],
  };
  const bundle = await Harvester.harvestZoteroScope(
    { kind: "collection", collection: col, recursive: true },
    { zotero, core: Core }
  );
  assert.equal(bundle.isDemo, false);
  assert.ok(bundle.corpus.sources.length >= 2, "Collection harvests all works despite Windows B:\\ linked attachment");
  const rows = Core.buildSynthesisMatrixRowsFromCorpus(bundle.corpus, bundle.offlineGraph);
  assert.ok(rows.length >= 2, "Synthesis Matrix rows build cleanly after cross-OS harvest");
});
