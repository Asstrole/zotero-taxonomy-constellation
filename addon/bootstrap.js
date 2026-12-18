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
  ]);

  const verQ = `?v=${encodeURIComponent(version || "0")}`;
  const loadFresh = (relPath, target) => {
    try {
      Services.scriptloader.loadSubScript(`${rootURI}${relPath}${verQ}`, target);
    } catch (_) {
      Services.scriptloader.loadSubScript(`${rootURI}${relPath}`, target);
    }
  };

  const coreCtx = { module: { exports: {} } };
  loadFresh("content/constellation-core.js", coreCtx);

  const vbCtx = { module: { exports: {} } };
  loadFresh("content/visual-book-core.js", vbCtx);

  const harvCtx = { module: { exports: {} } };
  loadFresh("content/zotero-harvester.js", harvCtx);

  const ctx = {
    rootURI,
    addonID: id,
    addonVersion: version,
    ConstellationCore: coreCtx.module.exports,
    TaxonomyConstellationCore: coreCtx.module.exports,
    VisualBookCore: vbCtx.module.exports,
    ZoteroHarvester: harvCtx.module.exports,
  };
  loadFresh("content/taxonomy-constellation.js", ctx);
  await Zotero.TaxonomyConstellation?.hooks?.onStartup();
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
