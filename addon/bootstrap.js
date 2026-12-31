/* Taxonomy Constellation for Zotero 7+ — bootstrap entry point */
/* eslint-disable no-unused-vars */
var chromeHandle;

function install(data, reason) {}

async function startup({ id, version, rootURI }, reason) {
  await Zotero.initializationPromise;

  if (
    typeof ADDON_UPGRADE !== "undefined" &&
    (reason === ADDON_UPGRADE || reason === ADDON_INSTALL || reason === ADDON_DOWNGRADE)
  ) {
    try {
      Services.obs.notifyObservers(null, "startupcache-invalidate");
    } catch (_) {}
  }

  const aomStartup = Components.classes[
    "@mozilla.org/addons/addon-manager-startup;1"
  ].getService(Components.interfaces.amIAddonManagerStartup);
  const manifestURI = Services.io.newURI(rootURI + "manifest.json");
  chromeHandle = aomStartup.registerChrome(manifestURI, [
    ["content", "taxonomy-constellation", rootURI + "content/"],
    ["locale", "taxonomy-constellation", "en-US", rootURI + "locale/en-US/"],
  ]);

  const verQ = `?v=${encodeURIComponent(version || "1.6.11")}`;
  const isUriLoadError = (err) => {
    if (!err) return false;
    const name = String(err.name || "");
    if (
      name === "SyntaxError" ||
      name === "ReferenceError" ||
      name === "TypeError" ||
      name === "RangeError" ||
      name === "URIError" ||
      name === "EvalError"
    ) {
      return false;
    }
    const code = err.result;
    if (code === 0x80520012 || code === 0x804b000a || code === 0x80520001) return true;
    const msg = String(err.message || err || "");
    return /NS_ERROR_FILE_NOT_FOUND|NS_ERROR_MALFORMED_URI|Error opening input stream|Unable to read|cannot open|file not found/i.test(
      msg
    );
  };
  const loadSubScriptSafe = (url, target) => {
    if (typeof Services.scriptloader.loadSubScriptWithOptions === "function") {
      return Services.scriptloader.loadSubScriptWithOptions(url, { target, allowUnsafeURL: true });
    }
    return Services.scriptloader.loadSubScript(url, target);
  };
  const loadFresh = (relPath, target) => {
    try {
      loadSubScriptSafe(`${rootURI}${relPath}${verQ}`, target);
    } catch (err) {
      if (!isUriLoadError(err)) throw err;
      loadSubScriptSafe(`${rootURI}${relPath}`, target);
    }
  };

  try {
    const coreCtx = { module: { exports: {} } };
    loadFresh("content/constellation-core.js", coreCtx);

    const vbCtx = { module: { exports: {} } };
    loadFresh("content/visual-book-core.js", vbCtx);

    const harvCtx = { module: { exports: {} } };
    loadFresh("content/zotero-harvester.js", harvCtx);

    const ttCtx = { module: { exports: {} } };
    loadFresh("content/tag-tree-core.js", ttCtx);

    const irbCtx = { module: { exports: {} } };
    loadFresh("content/irb-shield-core.js", irbCtx);

    const pgCoreCtx = { module: { exports: {} } };
    try {
      loadFresh("content/pipeline-guide-core.js", pgCoreCtx);
    } catch (err) {
      if (!isUriLoadError(err)) throw err;
    }
    const AporiaPipelineGuideCore = pgCoreCtx.AporiaPipelineGuideCore || pgCoreCtx.module.exports;

    const pgZotCtx = { module: { exports: {} }, AporiaPipelineGuideCore, _aaIsBootstrapScope: true };
    try {
      loadFresh("content/pipeline-guide-zotero.js", pgZotCtx);
    } catch (err) {
      if (!isUriLoadError(err)) throw err;
    }
    const AporiaPipelineGuideZotero = pgZotCtx.AporiaPipelineGuideZotero || pgZotCtx.module.exports;

    const ctx = {
      rootURI,
      addonID: id,
      addonVersion: version || "1.6.11",
      ConstellationCore: coreCtx.module.exports,
      TaxonomyConstellationCore: coreCtx.module.exports,
      VisualBookCore: vbCtx.module.exports,
      ZoteroHarvester: harvCtx.module.exports,
      TagTreeCore: ttCtx.module.exports,
      AporiaIrbShieldCore: irbCtx.module.exports,
      AporiaPipelineGuideCore,
      AporiaPipelineGuideZotero,
    };
    loadFresh("content/taxonomy-constellation.js", ctx);
    await Zotero.TaxonomyConstellation?.hooks?.onStartup();
  } catch (err) {
    try {
      await Zotero.TaxonomyConstellation?.hooks?.onShutdown();
    } catch (_) {}
    try {
      if (typeof Zotero !== "undefined") delete Zotero.TaxonomyConstellation;
    } catch (_) {}
    if (chromeHandle) {
      try {
        chromeHandle.destruct();
      } catch (_) {}
      chromeHandle = null;
    }
    throw err;
  }
}

async function onMainWindowLoad({ window }, reason) {
  await Zotero.TaxonomyConstellation?.hooks?.onMainWindowLoad(window);
}

async function onMainWindowUnload({ window }, reason) {
  await Zotero.TaxonomyConstellation?.hooks?.onMainWindowUnload(window);
}

async function shutdown({ id, version, rootURI }, reason) {
  if (reason === APP_SHUTDOWN) {
    return;
  }
  try {
    await Zotero.TaxonomyConstellation?.hooks?.onShutdown();
  } catch (e) {
    try {
      Zotero.logError(e);
    } catch (_) {}
  } finally {
    delete Zotero.TaxonomyConstellation;
    if (chromeHandle) {
      try {
        chromeHandle.destruct();
      } catch (_) {}
      chromeHandle = null;
    }
  }
}

function uninstall(data, reason) {}
