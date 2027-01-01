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

function loadBootstrapHarness({ loadSubScriptImpl, reason = 1 }) {
  const src = fs.readFileSync(path.join(__dirname, "../addon/bootstrap.js"), "utf8");
  let destructCount = 0;
  let capturedCtx = null;
  const ctx = {
    ADDON_UPGRADE: 6,
    ADDON_INSTALL: 5,
    ADDON_DOWNGRADE: 7,
    APP_SHUTDOWN: 2,
    Zotero: {
      initializationPromise: Promise.resolve(),
      logError() {},
    },
    Services: {
      obs: { notifyObservers() {} },
      io: { newURI: (u) => ({ spec: u }) },
      scriptloader: {
        loadSubScript(url, target) {
          if (url.includes("taxonomy-constellation.js")) capturedCtx = target;
          return loadSubScriptImpl(url, target);
        },
      },
    },
    Components: {
      classes: {
        "@mozilla.org/addons/addon-manager-startup;1": {
          getService() {
            return {
              registerChrome() {
                return {
                  destruct() {
                    destructCount++;
                  },
                };
              },
            };
          },
        },
      },
      interfaces: { amIAddonManagerStartup: {} },
    },
  };
  vm.runInNewContext(src, ctx);
  return {
    run: () => ctx.startup({ id: "zotero-taxonomy-constellation@asstrole", version: "1.6.0", rootURI: "jar:file:///c.xpi!/" }, reason),
    getDestructCount: () => destructCount,
    getCapturedCtx: () => capturedCtx,
  };
}

function loadConstellationRuntime(zoteroMock) {
  const src = fs.readFileSync(path.join(__dirname, "../addon/content/taxonomy-constellation.js"), "utf8");
  const ctx = {
    Zotero: zoteroMock,
    Services: { io: { newURI: (u) => ({ spec: u }) } },
    Components: { classes: {}, interfaces: {} },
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
  };
  vm.runInNewContext(src, ctx);
  return zoteroMock.TaxonomyConstellation;
}

test("W2-ZP-05: zotero-harvester ensureResearcherSuiteRegistry preserves extra capabilities and exposes subscribe/onChange", () => {
  const host = {};
  const reg = harvester.ensureResearcherSuiteRegistry(host, "ResearcherSuiteRegistry");
  assert.equal(typeof reg.subscribe, "function");
  assert.equal(typeof reg.onChange, "function");
  const fired = [];
  reg.onChange((ev, d) => fired.push([ev, d && d.id]));
  const auditFn = () => ({ ok: true });
  const queryFn = () => "reply";
  reg.registerPlugin({ id: "zotero-library-sentinel", name: "Library Sentinel", layer: 0, auditLibrary: auditFn });
  reg.registerPlugin({ id: "zotero-atelier-organon", name: "Atelier Organon", layer: 5, runQuery: queryFn });
  assert.equal(reg.getPlugin("zotero-library-sentinel").auditLibrary, auditFn);
  assert.equal(reg.getPlugin("zotero-atelier-organon").runQuery, queryFn);
  assert.equal(fired.length, 2);

  // Upgrading a pre-existing minimal stub
  const m = new Map();
  const stubHost = {
    ResearcherSuiteRegistry: {
      registerPlugin(d) {
        const s = { id: d.id, name: d.name };
        m.set(d.id, s);
        return s;
      },
      unregisterPlugin(id) { return m.delete(id); },
      getPlugin(id) { return m.get(id) || null; },
      listPlugins() { return [...m.values()]; },
    },
  };
  const up = harvester.ensureResearcherSuiteRegistry(stubHost, "ResearcherSuiteRegistry");
  assert.equal(typeof up.subscribe, "function");
  assert.equal(typeof up.onChange, "function");
  const evs = [];
  up.onChange((e) => evs.push(e));
  up.registerPlugin({ id: "x", name: "X", customCap: auditFn });
  assert.equal(up.getPlugin("x").customCap, auditFn);
  assert.deepEqual(evs, ["register"]);
});

test("W2-ZP-13 & W2-FA-69: bootstrap.js passes TagTreeCore into ctx, retries only URI errors, and destructs chromeHandle on error", async () => {
  const ok = loadBootstrapHarness({
    loadSubScriptImpl(url, target) {
      if (url.includes("tag-tree-core.js")) target.module.exports = { sentinel: "TAG_TREE_OK" };
      else if (target && target.module) target.module.exports = {};
    },
  });
  await ok.run();
  assert.equal(ok.getCapturedCtx().TagTreeCore.sentinel, "TAG_TREE_OK", "TagTreeCore must be passed into ctx");
  assert.equal(ok.getDestructCount(), 0);

  let attempts = 0;
  const fail = loadBootstrapHarness({
    loadSubScriptImpl() {
      attempts++;
      throw new SyntaxError("bad syntax");
    },
  });
  await assert.rejects(() => fail.run(), SyntaxError);
  assert.equal(attempts, 1, "SyntaxError must not double-evaluate");
  assert.equal(fail.getDestructCount(), 1, "chromeHandle.destruct() must run on startup throw");
});

test("W2-FA-37, W2-FA-47, W2-FA-71, W2-ZP-13: Dialectical Pair dc:relation links succeed, async Searches/Collections resolve, and null window picker guards work", async () => {
  const relatedLinks = [];
  let savedNotes = 0;
  let colGetAsyncCalls = 0;
  let searchGetAsyncCalls = 0;

  const mkItem = (id, key, title) => ({
    id,
    key,
    libraryID: 1,
    getField: (k) => (k === "title" ? title : ""),
    addRelatedItem(other) { relatedLinks.push([key, other.key]); },
    async saveTx() {},
  });
  const itemA = mkItem(101, "KEYAAAAA", "Paper Alpha");
  const itemB = mkItem(102, "KEYBBBBB", "Paper Beta");

  function MockItem(type) {
    this.type = type;
    this.tags = [];
    this.cols = [];
  }
  MockItem.prototype.setNote = function (h) { this.html = h; };
  MockItem.prototype.addTag = function (t) { this.tags.push(t); };
  MockItem.prototype.addToCollection = function (c) { this.cols.push(c); };
  MockItem.prototype.saveTx = async function () { savedNotes++; };

  function MockCollection() {}
  MockCollection.prototype.saveTx = async function () { this.id = 999; };

  const zotero = {
    Item: MockItem,
    Collection: MockCollection,
    Prefs: { get: () => undefined, set() {} },
    Libraries: {
      userLibraryID: 1,
      get: () => ({ libraryID: 1, editable: true, libraryType: "user", name: "My Library" }),
    },
    Items: {
      getByLibraryAndKeyAsync: async (_lib, key) => (key === "KEYAAAAA" ? itemA : key === "KEYBBBBB" ? itemB : null),
      getByLibraryAndKey: (_lib, key) => (key === "KEYAAAAA" ? itemA : key === "KEYBBBBB" ? itemB : null),
    },
    Collections: {
      // Async Promise-returning getByLibrary (Zotero 10+ style)
      getByLibrary: async () => [{ id: 50, key: "COL00050", libraryID: 1, name: "🌌 Constellation Reports", deleted: false }],
      getAsync: async (id) => {
        colGetAsyncCalls++;
        return { id, name: "Col " + id, libraryID: 1, getChildItems: () => [] };
      },
      get() { throw new Error("sync Collections.get should not be called when getAsync exists"); },
    },
    Searches: {
      // Async Promise-returning getAll (Zotero 10+ style)
      getAll: async () => [{ id: 77, key: "SRCH0077", libraryID: 1, name: "Saved Theory Search", deleted: false }],
      getAsync: async (id) => {
        searchGetAsyncCalls++;
        return { id, name: "Search " + id, libraryID: 1, search: async () => [] };
      },
      get() { throw new Error("sync Searches.get should not be called when getAsync exists"); },
    },
    getMainWindow: () => null,
    getMainWindows: () => [],
    debug() {},
    logError() {},
  };

  const tc = loadConstellationRuntime(zotero);

  // 1. W2-FA-37: saveDialecticalPairAsZoteroNote links dc:relation bidirectionally!
  await tc.api.saveDialecticalPairAsZoteroNote({
    sourceA: { displayAuthorYear: "Smith (2020)", zotero: { parentKey: "KEYAAAAA", libraryId: 1 } },
    sourceB: { displayAuthorYear: "Jones (2021)", zoteroItemKey: "KEYBBBBB" },
    stance: "Contradicts",
    synthesis: "Divergent framing of provenance.",
    linkDcRelation: true,
  });
  assert.equal(savedNotes, 1);
  assert.deepEqual(relatedLinks, [
    ["KEYAAAAA", "KEYBBBBB"],
    ["KEYBBBBB", "KEYAAAAA"],
  ], "saveDialecticalPairAsZoteroNote must create bidirectional dc:relation links");

  // Also direct linkZoteroDcRelation(itemA, itemB) with Zotero.Item instances succeeds
  relatedLinks.length = 0;
  const directOk = await tc.api.linkZoteroDcRelation(itemA, itemB);
  assert.equal(directOk, true);
  assert.equal(relatedLinks.length, 2);

  // 2. W2-ZP-13 & W2-FA-47: async collection/search listing & getAsync resolution
  const asyncCols = await tc.api.listCollectionsAsync(1);
  assert.equal(asyncCols.length, 1);
  assert.equal(asyncCols[0].name, "🌌 Constellation Reports");

  const asyncSearches = await tc.api.listSavedSearchesAsync(1);
  assert.equal(asyncSearches.length, 1);
  assert.equal(asyncSearches[0].name, "Saved Theory Search");

  await tc.api.harvestScope({ kind: "collection", collectionID: 50 });
  assert.equal(colGetAsyncCalls, 1);

  await tc.api.harvestScope({ kind: "saved-search", searchID: 77 });
  assert.equal(searchGetAsyncCalls, 1);

  // 3. W2-FA-71: file picker returns null cleanly when window is null
  assert.equal(await tc.api.importStandaloneObjectivesViaPicker(null), null);
});

test("In-suite Zotero synthesis-matrix Studio Guide (api._rev >= 5) exposes 4 tabs, Dark/Light SVGs, and 41-module catalog", () => {
  const PipeCore = require("../addon/content/pipeline-guide-core.js");
  assert.ok(Number(PipeCore._rev) >= 5, "pipeline-guide-core _rev bumped to >= 5");
  assert.equal(PipeCore.SUITE_COMPONENT_VISUAL_CATALOG.length, 41, "41 strictly in-suite components");
  const spec = PipeCore.getStudioGuideSpec("synthesis-matrix");
  assert.ok(spec && spec.id === "synthesis-matrix", "synthesis-matrix Studio Guide registered");
  assert.equal(spec.tabs.length, 4, "synthesis-matrix Studio Guide has 4 tabs");
  for (const t of spec.tabs) {
    const svgDark = PipeCore.renderStudioGuideTabSVG("synthesis-matrix", t.id, "dark");
    const svgLight = PipeCore.renderStudioGuideTabSVG("synthesis-matrix", t.id, "light");
    assert.ok(svgDark.startsWith("<svg") && svgDark.endsWith("</svg>"), `dark SVG valid for ${t.id}`);
    assert.ok(svgLight.startsWith("<svg") && svgLight.endsWith("</svg>"), `light SVG valid for ${t.id}`);
  }
});
