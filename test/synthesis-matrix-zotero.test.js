"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const harvester = require("../addon/content/zotero-harvester.js");
const constellationCore = require("../addon/content/constellation-core.js");
const visualBookCore = require("../addon/content/visual-book-core.js");
const tagTreeCore = require("../addon/content/tag-tree-core.js");

function loadConstellationRuntime(zoteroMock, extras = {}) {
  const src = fs.readFileSync(path.join(__dirname, "../addon/content/taxonomy-constellation.js"), "utf8");
  const ctx = Object.assign(
    {
      Zotero: zoteroMock,
      Services: {
        io: { newURI: (u) => ({ spec: u }) },
        wm: { getMostRecentWindow: () => null },
        prompt: { alert() {} },
      },
      Components: {
        classes: {
          "@mozilla.org/chrome/chrome-registry;1": {
            getService() {
              return {
                convertChromeURL: () => ({ spec: "https://zotero-test/synthesis-matrix.xhtml" }),
              };
            },
          },
        },
        interfaces: { nsIChromeRegistry: {}, nsIFileURL: {} },
        utils: { isDeadWrapper: () => false },
      },
      ConstellationCore: constellationCore,
      TaxonomyConstellationCore: constellationCore,
      VisualBookCore: visualBookCore,
      ZoteroHarvester: harvester,
      TagTreeCore: tagTreeCore,
      rootURI: "chrome://taxonomy-constellation/",
      addonID: "zotero-taxonomy-constellation@asstrole",
      addonVersion: "1.6.0",
      console,
      Promise,
      Map,
      Set,
    },
    extras
  );
  vm.runInNewContext(src, ctx);
  return zoteroMock.TaxonomyConstellation;
}

test("Zotero Synthesis Matrix: cycleSourceMatrixFieldTag persists #tier/#prisma/#stance tags while preserving unrelated Zotero tags", async () => {
  const tagSet = new Set(["#custom/user-tag", "#tier/parked"]);
  let saveCalls = 0;
  const mockItem = {
    id: 501,
    key: "MATITEM1",
    libraryID: 1,
    deleted: false,
    getTags: () => [...tagSet].map((t) => ({ tag: t })),
    addTag: (t) => tagSet.add(t),
    removeTag: (t) => tagSet.delete(t),
    saveTx: async () => { saveCalls++; },
  };

  const zotero = {
    Prefs: { get: () => undefined, set() {} },
    Libraries: {
      userLibraryID: 1,
      get: () => ({ libraryID: 1, editable: true, libraryType: "user", name: "My Library" }),
    },
    Items: {
      getByLibraryAndKeyAsync: async (_lib, key) => (key === "MATITEM1" ? mockItem : null),
      getByLibraryAndKey: (_lib, key) => (key === "MATITEM1" ? mockItem : null),
    },
    Collections: { getByLibrary: async () => [] },
    Searches: { getAll: async () => [] },
    getMainWindow: () => null,
    getMainWindows: () => [],
    debug() {},
    logError() {},
  };

  const tc = loadConstellationRuntime(zotero);
  const source = {
    sourceId: "src_mat1",
    zotero: { parentKey: "MATITEM1", libraryId: 1 },
    tags: ["#custom/user-tag", "#tier/parked"],
  };

  // Parked -> "" (clears #tier/* while keeping #custom/user-tag)
  const rClear = await tc.api.cycleSourceMatrixFieldTag(source, "reading_tier", "3_Parked");
  assert.equal(rClear.persisted, true);
  assert.equal(rClear.nextValue, "");
  assert.equal(rClear.tag, "");
  assert.equal(tagSet.has("#tier/parked"), false);
  assert.equal(tagSet.has("#custom/user-tag"), true);

  // "" -> 1_Full_Read (#tier/full-read)
  const rFull = await tc.api.cycleSourceMatrixFieldTag(source, "reading_tier", "");
  assert.equal(rFull.persisted, true);
  assert.equal(rFull.nextValue, "1_Full_Read");
  assert.equal(rFull.tag, "#tier/full-read");
  assert.equal(tagSet.has("#tier/full-read"), true);
  assert.ok(source.tags.includes("#tier/full-read"));

  // PRISMA "" -> Included (#prisma/included)
  const rPrisma = await tc.api.cycleSourceMatrixFieldTag(source, "prisma_status", "");
  assert.equal(rPrisma.nextValue, "Included");
  assert.equal(tagSet.has("#prisma/included"), true);

  // Stance "" -> Supporting -> Contrasting
  const rStance1 = await tc.api.cycleSourceMatrixFieldTag(source, "stance", "");
  assert.equal(rStance1.nextValue, "Supporting");
  const rStance2 = await tc.api.cycleSourceMatrixFieldTag(source, "stance", rStance1.nextValue);
  assert.equal(rStance2.nextValue, "Contrasting");
  assert.equal(tagSet.has("#stance/supporting"), false);
  assert.equal(tagSet.has("#stance/contrasting"), true);
  assert.equal(tagSet.has("#custom/user-tag"), true);
  assert.equal(saveCalls, 5);
});

test("Zotero Synthesis Matrix: saveSynthesisMatrixAsZoteroNote & openSynthesisMatrixWindow work cleanly", async () => {
  const savedNotes = [];
  const openedDialogs = [];
  function MockItem(type) {
    this.type = type;
    this.tags = [];
    this.cols = [];
  }
  MockItem.prototype.setNote = function (html) { this.html = html; };
  MockItem.prototype.addTag = function (t) { this.tags.push(t); };
  MockItem.prototype.addToCollection = function (cid) { this.cols.push(cid); };
  MockItem.prototype.saveTx = async function () { savedNotes.push(this); };

  let appliedOpts = null;
  const mockDialogWin = {
    closed: false,
    focusCalled: 0,
    focus() { this.focusCalled++; },
    close() { this.closed = true; },
    document: { getElementById: (id) => (id === "tct-matrix-root" ? {} : null) },
    TaxonomySynthesisMatrixUI: {
      applyLaunchOptions(opts) { appliedOpts = opts; },
    },
  };
  const mainWin = {
    closed: false,
    addEventListener() {},
    removeEventListener() {},
    document: {
      getElementById: () => null,
      querySelectorAll: () => [],
    },
    openDialog(url, name, features, io) {
      openedDialogs.push({ url, name, features, io });
      return mockDialogWin;
    },
  };

  const zotero = {
    Item: MockItem,
    Prefs: { get: () => undefined, set() {} },
    PreferencePanes: { register: async () => "tct-pref", unregister() {} },
    Libraries: {
      userLibraryID: 1,
      get: () => ({ libraryID: 1, editable: true, libraryType: "user", name: "My Library" }),
    },
    Collections: {
      getByLibrary: async () => [{ id: 88, key: "COL00088", libraryID: 1, name: "🌌 Constellation Reports", deleted: false }],
    },
    Searches: { getAll: async () => [] },
    getMainWindow: () => mainWin,
    getMainWindows: () => [mainWin],
    debug() {},
    logError() {},
  };

  const tc = loadConstellationRuntime(zotero);
  await tc.hooks.onStartup();
  const demo = constellationCore.buildStarterDemoCorpus();
  const rows = constellationCore.buildSynthesisMatrixRowsFromCorpus(demo.corpus, demo.offlineGraph);
  const model = constellationCore.buildBasesSynthesisMatrixModel(rows, { columnMode: "gaps", rowFilter: "gaps_mavericks" });

  const note = await tc.api.saveSynthesisMatrixAsZoteroNote(model, { scopeLabel: "Demo <Corpus>" });
  assert.equal(savedNotes.length, 1);
  assert.ok(note.tags.includes("#synthesis-matrix"));
  assert.ok(note.cols.includes(88));
  assert.ok(note.html.includes("Demo &lt;Corpus&gt;"));
  assert.ok(note.html.includes("<table><thead><tr>"));

  const w1 = tc.api.openSynthesisMatrixWindow({ scope: { kind: "demo" }, columnMode: "slots" });
  assert.equal(w1, mockDialogWin);
  assert.equal(openedDialogs.length, 1);
  assert.equal(openedDialogs[0].url, "chrome://taxonomy-constellation/content/synthesis-matrix.xhtml");
  assert.equal(openedDialogs[0].io.initialColumnMode, "slots");

  // Second launch reuses open window and forwards launch options without opening a duplicate dialog
  const w2 = tc.api.openSynthesisMatrixWindow({ columnMode: "methodology", rowFilter: "coded" });
  assert.equal(w2, mockDialogWin);
  assert.equal(openedDialogs.length, 1);
  assert.ok(appliedOpts);
  assert.equal(appliedOpts.scope, null);
  assert.equal(appliedOpts.columnMode, "methodology");
  assert.equal(appliedOpts.rowFilter, "coded");

  // Clean shutdown closes open Synthesis Matrix window
  await tc.hooks.onShutdown();
  assert.equal(mockDialogWin.closed, true);
});

test("Static XHTML, CSS & JS hygiene on synthesis-matrix.* and constellation.*", () => {
  const contentDir = path.join(__dirname, "../addon/content");
  for (const xhtmlName of ["synthesis-matrix.xhtml", "constellation.xhtml"]) {
    const raw = fs.readFileSync(path.join(contentDir, xhtmlName), "utf8");
    assert.equal(raw.trimStart().startsWith("<?xml"), false, `${xhtmlName} must not start with <?xml`);
    assert.ok(raw.includes("pipeline-guide-zotero.js"), `${xhtmlName} must load pipeline-guide-zotero.js`);
  }
  for (const cssName of ["synthesis-matrix.css", "constellation.css"]) {
    const css = fs.readFileSync(path.join(contentDir, cssName), "utf8");
    assert.equal(css.includes("!important"), false, `${cssName} must contain 0 !important`);
    assert.equal(css.includes(":has("), false, `${cssName} must contain 0 :has(`);
    assert.equal(css.includes("text-decoration"), false, `${cssName} must contain 0 text-decoration`);
  }
  for (const jsName of ["synthesis-matrix.js", "constellation.js", "taxonomy-constellation.js"]) {
    const js = fs.readFileSync(path.join(contentDir, jsName), "utf8");
    assert.equal(/\.(?:innerHTML|outerHTML)\s*=/.test(js), false, `${jsName} must contain 0 innerHTML/outerHTML assignments`);
    assert.equal(js.includes("\u{1F338}"), false, `${jsName} must contain 0 U+1F338`);
  }
  const matJs = fs.readFileSync(path.join(contentDir, "synthesis-matrix.js"), "utf8");
  assert.equal(/h\(\s*["']select["']/.test(matJs), false, "synthesis-matrix.js must use custom Avionics popovers instead of native <select> on Wayland");
  const constJs = fs.readFileSync(path.join(contentDir, "constellation.js"), "utf8");
  assert.equal(/h\(\s*["']select["']/.test(constJs), false, "constellation.js must use createZoteroAvionicsSelect instead of native <select> on Wayland");
  const prefXhtml = fs.readFileSync(path.join(contentDir, "preferences.xhtml"), "utf8");
  assert.equal(/<(?:html:)?(?:select|menulist)\b/i.test(prefXhtml), false, "preferences.xhtml must contain 0 native <select>/<menulist> controls");
});

test("B7-S2-C01 & Part B: openAtomInZoteroReader calibrates printed journal pageLabel (588 in 565-592) to physical pageIndex 23 and supports openInWindow + openSourceNoteInZotero", async () => {
  const readerCalls = [];
  const noteWindowCalls = [];
  const mockPdfAtt = {
    id: 901,
    key: "DILLONPDF",
    parentID: 900,
    deleted: false,
    isPDFAttachment: () => true,
    getAnnotations: () => [
      {
        key: "ANN565",
        deleted: false,
        annotationPageLabel: "565",
        annotationPosition: JSON.stringify({ pageIndex: 0 }),
      },
    ],
  };
  const mockChildNote = {
    id: 902,
    key: "DILLONNOTE",
    parentID: 900,
    deleted: false,
    isNote: () => true,
  };
  const mockParent = {
    id: 900,
    key: "DILLON2026",
    libraryID: 1,
    deleted: false,
    getField: (f) => (f === "pages" ? "565-592" : ""),
    getAttachments: () => [901],
    getNotes: () => [902],
  };

  const zotero = {
    Prefs: { get: () => undefined, set() {} },
    Libraries: {
      userLibraryID: 1,
      get: () => ({ libraryID: 1, editable: true, libraryType: "user", name: "My Library" }),
    },
    Items: {
      get: (id) => (id === 900 ? mockParent : id === 901 ? mockPdfAtt : id === 902 ? mockChildNote : null),
      getAsync: async (id) => (id === 900 ? mockParent : id === 901 ? mockPdfAtt : id === 902 ? mockChildNote : null),
      getByLibraryAndKey: (_l, k) => (k === "DILLON2026" ? mockParent : k === "DILLONPDF" ? mockPdfAtt : k === "DILLONNOTE" ? mockChildNote : null),
      getByLibraryAndKeyAsync: async (_l, k) => (k === "DILLON2026" ? mockParent : k === "DILLONPDF" ? mockPdfAtt : k === "DILLONNOTE" ? mockChildNote : null),
    },
    Reader: {
      open: async (attID, location, opts) => {
        readerCalls.push({ attID, location, opts });
        return {};
      },
    },
    Notes: {
      open: async (noteID, _p, opts) => {
        noteWindowCalls.push({ noteID, opts });
      },
    },
    Collections: { getByLibrary: async () => [] },
    Searches: { getAll: async () => [] },
    getActiveZoteroPane: () => ({ selectItem: async () => {} }),
    getMainWindow: () => null,
    getMainWindows: () => [],
    debug() {},
    logError() {},
  };

  const tc = loadConstellationRuntime(zotero);
  const source = {
    sourceId: "src_dillon2026",
    zotero: { parentKey: "DILLON2026", attachmentKey: "DILLONPDF", libraryId: 1 },
  };
  const atom = {
    locator: { pageLabel: "588", zoteroItemKey: "DILLONPDF" },
    backlinks: {},
  };

  const okPdf = await tc.api.openAtomInZoteroReader(atom, source, { openInWindow: true });
  assert.equal(okPdf, true);
  assert.equal(readerCalls.length, 1);
  assert.equal(readerCalls[0].attID, 901);
  assert.equal(readerCalls[0].location.pageIndex, 23, "printed journal page 588 in 565-592 resolves to physical 0-based pageIndex 23");
  assert.equal(readerCalls[0].opts.openInWindow, true);

  assert.equal(tc.api.hasSourceNoteInZotero(source), true);
  const okNote = await tc.api.openSourceNoteInZotero(source, null, { openInWindow: true });
  assert.equal(okNote, true);
  assert.equal(noteWindowCalls.length, 1);
  assert.equal(noteWindowCalls[0].noteID, 902);
  assert.equal(noteWindowCalls[0].opts.openInWindow, true);
});
