/* Taxonomy Constellation for Zotero 7+ — bootstrap entry point */
/* eslint-disable no-unused-vars */
var chromeHandle;

function install(data, reason) {}

async function startup({ id, version, rootURI }, reason) {
  await Zotero.initializationPromise;

  const aomStartup = Components.classes[
    "@mozilla.org/addons/addon-manager-startup;1"
  ].getService(Components.interfaces.amIAddonManagerStartup);
  const manifestURI = Services.io.newURI(rootURI + "manifest.json");
  chromeHandle = aomStartup.registerChrome(manifestURI, [
    ["content", "taxonomy-constellation", rootURI + "content/"],
  ]);

  const coreCtx = { module: { exports: {} } };
  Services.scriptloader.loadSubScript(`${rootURI}content/constellation-core.js`, coreCtx);

  const vbCtx = { module: { exports: {} } };
  Services.scriptloader.loadSubScript(`${rootURI}content/visual-book-core.js`, vbCtx);

  const harvCtx = { module: { exports: {} } };
  Services.scriptloader.loadSubScript(`${rootURI}content/zotero-harvester.js`, harvCtx);

  const ctx = {
    rootURI,
    addonID: id,
    addonVersion: version,
    ConstellationCore: coreCtx.module.exports,
    TaxonomyConstellationCore: coreCtx.module.exports,
    VisualBookCore: vbCtx.module.exports,
    ZoteroHarvester: harvCtx.module.exports,
  };
  Services.scriptloader.loadSubScript(`${rootURI}content/taxonomy-constellation.js`, ctx);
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
  await Zotero.TaxonomyConstellation?.hooks?.onShutdown();
  delete Zotero.TaxonomyConstellation;

  if (chromeHandle) {
    chromeHandle.destruct();
    chromeHandle = null;
  }
}

function uninstall(data, reason) {}
