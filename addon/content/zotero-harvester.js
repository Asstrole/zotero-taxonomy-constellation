/* Taxonomy Constellation for Zotero 7+ — Pure-JS In-Memory Zotero Corpus Harvester & Suite Glue (MIT).
 * Zero DOM globals; UMD/IIFE export so Node unit tests and Zotero bootstrap.js load the exact same file.
 */
(function (factory) {
  const api = factory();
  if (typeof module === "object" && module && module.exports) module.exports = api;
  if (typeof globalThis !== "undefined") globalThis.ZoteroConstellationHarvester = api;
})(function () {
  "use strict";

  const EXCLUDED_STANDALONE_NOTE_TAGS = new Set([
    "#constellation-report",
    "#constellation-hypothesis",
    "#triage-report",
    "#research-objective",
    "#methodology-pack",
    "#taxonomy-codebook",
    "#methods-transparency",
    "#group-methodology-pin",
    "#irr-adjudication",
  ]);

  function safeGetField(item, fieldName) {
    if (!item) return "";
    if (typeof item.getField === "function") {
      try {
        const v = item.getField(fieldName, false, true);
        if (v !== undefined && v !== null) return String(v);
      } catch (_) {
        try {
          const v2 = item.getField(fieldName);
          if (v2 !== undefined && v2 !== null) return String(v2);
        } catch (__) {
          return "";
        }
      }
    }
    if (item[fieldName] !== undefined && item[fieldName] !== null) {
      return String(item[fieldName]);
    }
    return "";
  }

  function safeAttachmentFilename(item) {
    if (!item) return "";
    try {
      const fn = item.attachmentFilename;
      if (typeof fn === "string" && fn) return fn;
    } catch (_) {
      // Zotero's built-in attachmentFilename getter calls PathUtils.filename(attachmentPath)
      // on linked files (linkMode === 2), which throws NS_ERROR_FILE_UNRECOGNIZED_PATH on
      // Linux/macOS when syncing or migrating Windows drive-letter paths (e.g. "C:\\Archive\\...").
    }
    try {
      const rawPath = typeof item.attachmentPath === "string" ? item.attachmentPath : "";
      if (rawPath) {
        const stripped = rawPath.replace(/^(?:attachments|storage):/i, "");
        const leaf = stripped.split(/[/\\]/).filter(Boolean).pop();
        if (leaf) return leaf;
      }
    } catch (_) {}
    if (typeof item.filename === "string" && item.filename) return item.filename;
    return "";
  }

  function safeAttachmentContentType(item) {
    if (!item) return "";
    try {
      return String(item.attachmentContentType || item.contentType || "");
    } catch (_) {
      return String(item.contentType || "");
    }
  }

  function safeGetNoteHtml(noteItem) {
    if (!noteItem) return "";
    if (typeof noteItem.getNote === "function") {
      try {
        return String(noteItem.getNote() || "");
      } catch (_) {}
    }
    return String(noteItem.note || "");
  }

  function getItemTypeName(item, zotero) {
    if (!item) return "";
    if (typeof item.itemType === "string" && item.itemType) return item.itemType;
    if (item.itemTypeID != null && zotero?.ItemTypes?.getName) {
      try {
        return String(zotero.ItemTypes.getName(item.itemTypeID) || "");
      } catch (_) {}
    }
    try {
      if (typeof item.isAnnotation === "function" && item.isAnnotation()) return "annotation";
      if (typeof item.isAttachment === "function" && item.isAttachment()) return "attachment";
      if (typeof item.isNote === "function" && item.isNote()) return "note";
    } catch (_) {}
    return "document";
  }

  function getTagsList(item) {
    if (!item) return [];
    let raw = [];
    if (typeof item.getTags === "function" && (typeof item.isDataLoaded !== "function" || item.isDataLoaded("tags"))) {
      try {
        raw = item.getTags() || [];
      } catch (_) {
        raw = [];
      }
    } else if (Array.isArray(item.tags)) {
      raw = item.tags;
    }
    return raw
      .map((t) => {
        if (typeof t === "string") return { tag: t };
        if (t && typeof t.tag === "string") return { tag: t.tag };
        return null;
      })
      .filter(Boolean);
  }

  function resolveLibraryDescriptor(libraryID, zotero) {
    const fallbackId = libraryID != null ? Number(libraryID) : 1;
    try {
      if (zotero?.Libraries?.get) {
        const lib = zotero.Libraries.get(fallbackId);
        if (lib) {
          const isGroup = lib.libraryType === "group" || lib.type === "group";
          const groupID = isGroup ? (lib.groupID || lib.id || fallbackId) : undefined;
          return {
            libraryID: fallbackId,
            libraryType: isGroup ? "group" : "user",
            groupID,
            libPath: isGroup && groupID ? `groups/${groupID}` : "library",
          };
        }
      }
      if (zotero?.Groups?.getGroupIDFromLibraryID) {
        const gid = zotero.Groups.getGroupIDFromLibraryID(fallbackId);
        if (gid) {
          return {
            libraryID: fallbackId,
            libraryType: "group",
            groupID: gid,
            libPath: `groups/${gid}`,
          };
        }
      }
    } catch (_) {}
    return {
      libraryID: fallbackId,
      libraryType: "user",
      groupID: undefined,
      libPath: "library",
    };
  }

  function extractCitekey(item, zotero) {
    const direct = safeGetField(item, "citationKey").trim();
    if (direct) return direct;
    try {
      const bbt = zotero?.BetterBibTeX?.KeyManager;
      if (bbt && typeof bbt.get === "function" && item?.id != null) {
        const rec = bbt.get(item.id);
        if (rec && rec.citationKey) return String(rec.citationKey).trim();
      }
    } catch (_) {}
    const extra = safeGetField(item, "extra");
    const m = /^Citation Key:\s*(\S+)/im.exec(extra);
    return m ? m[1].trim() : "";
  }

  function extractCreators(item) {
    if (!item) return [];
    let raw = [];
    if (typeof item.getCreators === "function") {
      try {
        raw = item.getCreators() || [];
      } catch (_) {
        raw = [];
      }
    } else if (Array.isArray(item.creators)) {
      raw = item.creators;
    }
    return raw
      .filter(Boolean)
      .map((c) => ({
        firstName: String(c.firstName || ""),
        lastName: String(c.lastName || ""),
        name: String(c.name || ""),
        creatorType: String(c.creatorType || "author"),
      }));
  }

  function extractRelations(item) {
    if (!item) return {};
    try {
      if (typeof item.getRelations === "function") {
        const rel = item.getRelations();
        if (rel && typeof rel === "object") return rel;
      } else if (item.relations && typeof item.relations === "object") {
        return item.relations;
      }
    } catch (_) {}
    return {};
  }

  function stripHtmlSimple(html) {
    return String(html || "")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/\s+/g, " ")
      .trim();
  }

  function isExcludedStandaloneNote(noteItem) {
    const tags = getTagsList(noteItem).map((t) => String(t.tag || "").toLowerCase().trim());
    if (tags.some((t) => EXCLUDED_STANDALONE_NOTE_TAGS.has(t))) return true;
    const html = safeGetNoteHtml(noteItem);
    if (/data-tct-report=["']1["']|data-tpt-batch-report=["']1["']|tpt-methodology-pack-v1/i.test(html)) {
      return true;
    }
    return false;
  }

  function makeLibraryHeader(libDesc) {
    return {
      type: libDesc.libraryType === "group" ? "group" : "user",
      id: libDesc.libraryType === "group" ? libDesc.groupID : libDesc.libraryID,
    };
  }

  function serializeParentItem(item, zotero) {
    const libDesc = resolveLibraryDescriptor(item.libraryID, zotero);
    const key = String(item.key || "").trim();
    const itemType = getItemTypeName(item, zotero) || "journalArticle";
    const citekey = extractCitekey(item, zotero);
    const pubTitle =
      safeGetField(item, "publicationTitle") ||
      safeGetField(item, "proceedingsTitle") ||
      safeGetField(item, "bookTitle") ||
      safeGetField(item, "websiteTitle") ||
      "";
    return {
      key,
      library: makeLibraryHeader(libDesc),
      data: {
        key,
        libraryID: libDesc.libraryID,
        itemType,
        title: safeGetField(item, "title") || safeAttachmentFilename(item) || key,
        DOI: safeGetField(item, "DOI"),
        date: safeGetField(item, "date"),
        publicationTitle: pubTitle,
        extra: safeGetField(item, "extra"),
        citationKey: citekey,
        creators: extractCreators(item),
        relations: extractRelations(item),
        tags: getTagsList(item),
        deleted: Boolean(item.deleted),
      },
    };
  }

  function serializeAttachmentItem(att, parentKey, zotero) {
    const libDesc = resolveLibraryDescriptor(att.libraryID, zotero);
    const key = String(att.key || "").trim();
    const filename = safeAttachmentFilename(att) || safeGetField(att, "title") || key;
    return {
      key,
      library: makeLibraryHeader(libDesc),
      data: {
        key,
        libraryID: libDesc.libraryID,
        itemType: "attachment",
        parentItem: parentKey || undefined,
        title: safeGetField(att, "title") || filename,
        filename,
        contentType: safeAttachmentContentType(att),
        deleted: Boolean(att.deleted),
      },
    };
  }

  function serializeAnnotationItem(ann, attKey, zotero) {
    const libDesc = resolveLibraryDescriptor(ann.libraryID, zotero);
    const key = String(ann.key || "").trim();
    return {
      key,
      library: makeLibraryHeader(libDesc),
      data: {
        key,
        libraryID: libDesc.libraryID,
        itemType: "annotation",
        parentItem: attKey,
        annotationType: String(ann.annotationType || "highlight"),
        annotationColor: String(ann.annotationColor || "#FFD400"),
        annotationText: String(ann.annotationText || ""),
        annotationComment: String(ann.annotationComment || ""),
        annotationPageLabel: String(ann.annotationPageLabel != null ? ann.annotationPageLabel : ""),
        annotationSortIndex: String(ann.annotationSortIndex || ""),
        annotationPosition: ann.annotationPosition || "",
        tags: getTagsList(ann),
        deleted: Boolean(ann.deleted),
      },
    };
  }

  function serializeNoteItem(note, parentKey, zotero, keyOverride = "") {
    const libDesc = resolveLibraryDescriptor(note.libraryID, zotero);
    const key = String(keyOverride || note.key || "").trim();
    const html = safeGetNoteHtml(note);
    return {
      key,
      library: makeLibraryHeader(libDesc),
      data: {
        key,
        libraryID: libDesc.libraryID,
        itemType: "note",
        parentItem: parentKey,
        note: html,
        tags: getTagsList(note),
        deleted: Boolean(note.deleted),
      },
    };
  }

  async function resolveItemsByIds(ids, zotero) {
    const list = Array.isArray(ids) ? ids.filter((x) => x != null) : [];
    if (!list.length) return [];
    if (zotero?.Items?.getAsync) {
      const res = await zotero.Items.getAsync(list);
      return Array.isArray(res) ? res.filter(Boolean) : res ? [res] : [];
    }
    if (zotero?.Items?.get) {
      const res = zotero.Items.get(list);
      return Array.isArray(res) ? res.filter(Boolean) : res ? [res] : [];
    }
    return [];
  }

  async function resolveSingleItemById(id, zotero) {
    if (id == null) return null;
    if (zotero?.Items?.getAsync) return await zotero.Items.getAsync(id);
    if (zotero?.Items?.get) return zotero.Items.get(id);
    return null;
  }

  function collectCollectionItemsRecursive(collection, { recursive = true, visited = new Set() } = {}) {
    if (!collection) return [];
    const colKey = `${collection.libraryID || 0}:${collection.id || collection.key || ""}`;
    if (visited.has(colKey)) return [];
    visited.add(colKey);

    const out = [];
    if (typeof collection.getChildItems === "function") {
      const children = collection.getChildItems(false) || [];
      for (const it of children) {
        if (it && !it.deleted) out.push(it);
      }
    }
    if (recursive && typeof collection.getChildCollections === "function") {
      const subs = collection.getChildCollections(false) || [];
      for (const sub of subs) {
        out.push(...collectCollectionItemsRecursive(sub, { recursive: true, visited }));
      }
    }
    return out;
  }

  /**
   * Expand an arbitrary set of Zotero items (regular works, standalone PDFs, child attachments, or notes)
   * into normalized Zotero API-shaped records for TaxonomyConstellationCore.harvestCorpus({ zoteroItems }).
   */
  async function serializeZoteroItemsForCore(seedItems, zotero, { maxWorks = 500 } = {}) {
    const seeds = Array.isArray(seedItems) ? seedItems.filter((it) => it && !it.deleted) : [];
    const parentMap = new Map(); // libID:key -> item
    const standaloneNotes = new Map();
    const standaloneAttachments = new Map();

    for (const raw of seeds) {
      const typeName = getItemTypeName(raw, zotero);
      if (typeName === "annotation") {
        // Resolve annotation -> attachment -> parent
        const att = raw.parentItemID ? await resolveSingleItemById(raw.parentItemID, zotero) : null;
        if (att && !att.deleted) {
          if (att.parentItemID) {
            const p = await resolveSingleItemById(att.parentItemID, zotero);
            if (p && !p.deleted) parentMap.set(`${p.libraryID}:${p.key}`, p);
          } else {
            standaloneAttachments.set(`${att.libraryID}:${att.key}`, att);
          }
        }
        continue;
      }
      if (typeName === "attachment") {
        if (raw.parentItemID) {
          const p = await resolveSingleItemById(raw.parentItemID, zotero);
          if (p && !p.deleted) {
            parentMap.set(`${p.libraryID}:${p.key}`, p);
            continue;
          }
        }
        standaloneAttachments.set(`${raw.libraryID}:${raw.key}`, raw);
        continue;
      }
      if (typeName === "note") {
        if (raw.parentItemID) {
          const p = await resolveSingleItemById(raw.parentItemID, zotero);
          if (p && !p.deleted) {
            parentMap.set(`${p.libraryID}:${p.key}`, p);
            continue;
          }
        }
        if (!isExcludedStandaloneNote(raw)) {
          standaloneNotes.set(`${raw.libraryID}:${raw.key}`, raw);
        }
        continue;
      }
      parentMap.set(`${raw.libraryID}:${raw.key}`, raw);
    }

    const apiItems = [];
    const seenKeys = new Set();
    const stats = { parentCount: 0, pdfCount: 0, annotationCount: 0, noteCount: 0 };

    const pushUnique = (rec) => {
      const k = `${rec.library?.type}:${rec.library?.id}:${rec.key}`;
      if (seenKeys.has(k)) return;
      seenKeys.add(k);
      apiItems.push(rec);
    };

    const appendAttachmentWithAnnotations = async (att, parentKey) => {
      if (!att || att.deleted) return;
      const attRec = serializeAttachmentItem(att, parentKey, zotero);
      pushUnique(attRec);
      let isPdf = false;
      try {
        if (typeof att.isPDFAttachment === "function" && att.isPDFAttachment()) isPdf = true;
      } catch (_) {}
      if (!isPdf) {
        isPdf =
          /pdf/i.test(safeAttachmentContentType(att)) ||
          /\.pdf$/i.test(safeAttachmentFilename(att));
      }
      if (isPdf) stats.pdfCount++;

      let anns = [];
      if (typeof att.getAnnotations === "function") {
        try {
          anns = att.getAnnotations(false) || [];
        } catch (_) {
          anns = [];
        }
      }
      for (const ann of anns) {
        if (!ann || ann.deleted) continue;
        pushUnique(serializeAnnotationItem(ann, att.key, zotero));
        stats.annotationCount++;
      }
    };

    const parents = [...parentMap.values()].slice(0, Math.max(1, maxWorks));
    for (const parent of parents) {
      pushUnique(serializeParentItem(parent, zotero));
      stats.parentCount++;

      // Attachments & PDF annotations
      let attIds = [];
      if (typeof parent.getAttachments === "function") {
        try {
          attIds = parent.getAttachments(false) || [];
        } catch (_) {
          attIds = [];
        }
      }
      const atts = await resolveItemsByIds(attIds, zotero);
      for (const att of atts) {
        await appendAttachmentWithAnnotations(att, parent.key);
      }

      // Child HTML notes
      let noteIds = [];
      if (typeof parent.getNotes === "function") {
        try {
          noteIds = parent.getNotes(false) || [];
        } catch (_) {
          noteIds = [];
        }
      }
      const notes = await resolveItemsByIds(noteIds, zotero);
      for (const note of notes) {
        if (!note || note.deleted) continue;
        pushUnique(serializeNoteItem(note, parent.key, zotero));
        stats.noteCount++;
      }
    }

    // Standalone PDFs without parent bibliographic item
    for (const att of standaloneAttachments.values()) {
      stats.parentCount++;
      await appendAttachmentWithAnnotations(att, "");
    }

    // Standalone coded Zotero notes (synthesizing a document parent so Core harvests colored spans)
    for (const note of standaloneNotes.values()) {
      const libDesc = resolveLibraryDescriptor(note.libraryID, zotero);
      const html = safeGetNoteHtml(note);
      const plain = stripHtmlSimple(html);
      const title = plain.split(/[.!?\n]/)[0].slice(0, 96).trim() || `Standalone Note (${note.key})`;
      const synthParent = {
        key: note.key,
        library: makeLibraryHeader(libDesc),
        data: {
          key: note.key,
          libraryID: libDesc.libraryID,
          itemType: "document",
          title,
          date: String(note.dateModified || note.dateAdded || "").slice(0, 4),
          creators: [],
          relations: extractRelations(note),
          tags: getTagsList(note),
          deleted: false,
        },
      };
      pushUnique(synthParent);
      pushUnique(serializeNoteItem(note, note.key, zotero, `${note.key}_N`));
      stats.parentCount++;
      stats.noteCount++;
    }

    return { apiItems, stats };
  }

  /**
   * High-level scope harvester supporting Selected Items, Collection (+ recursive), Saved Search, or Library Subset.
   */
  async function harvestZoteroScope(scope, { zotero, core, taxonomy = null, maxWorks = 400, louvainResolution = 1.0, excludeArchivalSlot8 = true } = {}) {
    if (!core || typeof core.harvestCorpus !== "function") {
      throw new Error("TaxonomyConstellationCore is required");
    }
    const kind = String((scope && scope.kind) || "selected").toLowerCase();
    let seedItems = [];
    let scopeLabel = String((scope && scope.label) || "").trim();

    if (kind === "demo") {
      const demo = core.buildStarterDemoCorpus();
      return Object.assign({ isDemo: true, stats: { parentCount: demo.corpus.sources.length, pdfCount: 0, annotationCount: demo.corpus.atoms.length, noteCount: 0 } }, demo);
    }

    if (kind === "items" && Array.isArray(scope.items)) {
      seedItems = scope.items;
      scopeLabel = scopeLabel || `Selected Items (${seedItems.length})`;
    } else if (kind === "collection" && scope.collection) {
      const recursive = scope.recursive !== false;
      seedItems = collectCollectionItemsRecursive(scope.collection, { recursive });
      const colName = String(scope.collection.name || "Collection");
      scopeLabel = scopeLabel || (recursive ? `Collection: ${colName} (+subcollections)` : `Collection: ${colName}`);
    } else if (kind === "saved-search" && scope.search) {
      const ids = typeof scope.search.search === "function" ? await scope.search.search() : [];
      seedItems = await resolveItemsByIds(ids, zotero);
      scopeLabel = scopeLabel || `Saved Search: ${scope.search.name || "Search"}`;
    } else if (kind === "library") {
      const libID = scope.libraryID || zotero?.Libraries?.userLibraryID || 1;
      let topItems = [];
      if (zotero?.Items?.getTopLevel) {
        topItems = await zotero.Items.getTopLevel([libID]);
      } else if (zotero?.Items?.getAll) {
        topItems = await zotero.Items.getAll(libID, true, false);
      }
      // Prioritize works that actually have attachments or child notes before capping
      const scored = (Array.isArray(topItems) ? topItems : [])
        .filter((it) => it && !it.deleted)
        .map((it) => {
          const attC = typeof it.getAttachments === "function" ? (it.getAttachments(false) || []).length : 0;
          const noteC = typeof it.getNotes === "function" ? (it.getNotes(false) || []).length : 0;
          return { it, score: attC * 2 + noteC };
        })
        .sort((a, b) => b.score - a.score);
      seedItems = scored.filter((x) => x.score > 0).slice(0, maxWorks).map((x) => x.it);
      if (!seedItems.length) seedItems = scored.slice(0, maxWorks).map((x) => x.it);
      scopeLabel = scopeLabel || `Library Subset (${seedItems.length} works)`;
    } else {
      seedItems = Array.isArray(scope?.items) ? scope.items : [];
      scopeLabel = scopeLabel || `Selected Items (${seedItems.length})`;
    }

    const { apiItems, stats } = await serializeZoteroItemsForCore(seedItems, zotero, { maxWorks });
    const capsLibID =
      (kind === "library" && scope.libraryID) ||
      (scope && scope.collection && scope.collection.libraryID) ||
      (scope && scope.search && scope.search.libraryID) ||
      (seedItems[0] && seedItems[0].libraryID) ||
      zotero?.Libraries?.userLibraryID ||
      1;
    const libraryCaps = inspectLibraryCapabilities(capsLibID, zotero);
    const corpus = core.harvestCorpus(
      { zoteroItems: apiItems },
      { taxonomy: taxonomy || undefined, scopeLabel }
    );
    const offlineGraph = core.analyzeCorpusOffline(corpus, {
      resolution: Number(louvainResolution) || 1.0,
      excludeArchivalSlot8FromClaims: excludeArchivalSlot8 !== false,
    });
    return {
      corpus,
      offlineGraph,
      stats,
      isDemo: false,
      scopeLabel,
      libraryCaps,
    };
  }

  // ── Suite Registry Adapter (100% Compatible with CommandCenterCore v1.1) ──

  function ensureResearcherSuiteRegistry(hostObj, propName = "ResearcherSuiteRegistry") {
    const host = hostObj && (typeof hostObj === "object" || typeof hostObj === "function") ? hostObj : {};
    if (host[propName] && typeof host[propName].registerPlugin === "function") {
      const existing = host[propName];
      const extraListeners = new Set();
      const notifyExtra = (event, detail) => {
        for (const fn of [...extraListeners]) {
          try { fn(event, detail); } catch (_) {}
        }
      };
      if (typeof existing.subscribe !== "function" && typeof existing.onChange !== "function") {
        const polyListeners = new Set();
        const notifyPoly = (event, detail) => {
          for (const fn of [...polyListeners]) {
            try { fn(event, detail); } catch (_) {}
          }
        };
        existing.subscribe = function (listener) {
          if (typeof listener !== "function") return () => {};
          polyListeners.add(listener);
          extraListeners.add(listener);
          return () => {
            polyListeners.delete(listener);
            extraListeners.delete(listener);
          };
        };
        existing.onChange = existing.subscribe;
        if (!existing._aporiaNotifyingWrapped && !existing._ccNotifyingWrapped) {
          existing._aporiaNotifyingWrapped = true;
          const rawReg = existing.registerPlugin;
          const origRegister = rawReg.bind(existing);
          existing.registerPlugin = function (descriptor) {
            const res = origRegister(descriptor);
            if (res && typeof res === "object" && descriptor && typeof descriptor === "object") {
              try {
                for (const k of Object.keys(descriptor)) {
                  if (!(k in res)) res[k] = descriptor[k];
                }
              } catch (_) {}
            }
            notifyPoly("register", res || descriptor);
            return res;
          };
          if (existing.register === rawReg) existing.register = existing.registerPlugin;
          if (typeof existing.unregisterPlugin === "function") {
            const rawUnreg = existing.unregisterPlugin;
            const origUnregister = rawUnreg.bind(existing);
            existing.unregisterPlugin = function (id) {
              const res = origUnregister(id);
              notifyPoly("unregister", { id: String(id || "").trim() });
              return res;
            };
            if (existing.unregister === rawUnreg) existing.unregister = existing.unregisterPlugin;
          }
        }
      } else {
        if (typeof existing.subscribe !== "function" && typeof existing.onChange === "function") {
          existing.subscribe = existing.onChange;
        }
        if (typeof existing.onChange !== "function" && typeof existing.subscribe === "function") {
          existing.onChange = existing.subscribe;
        }
        if (!existing._aporiaExtraSubWrapped && !existing._ccExtraSubWrapped && typeof existing.subscribe === "function") {
          existing._aporiaExtraSubWrapped = true;
          const origSub = existing.subscribe.bind(existing);
          const wrappedSub = function (listener) {
            if (typeof listener !== "function") return () => {};
            extraListeners.add(listener);
            const unsubOrig = origSub(listener);
            return () => {
              extraListeners.delete(listener);
              if (typeof unsubOrig === "function") unsubOrig();
            };
          };
          existing.subscribe = wrappedSub;
          existing.onChange = wrappedSub;
        }
        if (!existing._aporiaCapPreservedWrapped && !existing._ccCapPreservedWrapped) {
          existing._aporiaCapPreservedWrapped = true;
          const rawReg = existing.registerPlugin;
          const origRegister = rawReg.bind(existing);
          existing.registerPlugin = function (descriptor) {
            const res = origRegister(descriptor);
            if (res && typeof res === "object" && descriptor && typeof descriptor === "object") {
              try {
                for (const k of Object.keys(descriptor)) {
                  if (!(k in res)) res[k] = descriptor[k];
                }
              } catch (_) {}
            }
            return res;
          };
          if (existing.register === rawReg) existing.register = existing.registerPlugin;
        }
      }
      if (typeof existing.getPlugin !== "function") {
        existing.getPlugin = function (id) {
          const cleanId = String(id || "").trim();
          const list = typeof existing.listPlugins === "function" ? existing.listPlugins() : [];
          return list.find((p) => p && String(p.id || "").trim() === cleanId) || null;
        };
      }
      if (typeof existing.registerAssetFolder !== "function" || typeof existing.listAssetFolders !== "function") {
        const extraFolders = new Map();
        if (typeof existing.registerAssetFolder !== "function") {
          existing.registerAssetFolder = function (folderPath, meta = {}) {
            const clean = String(folderPath || "").replace(/\\/g, "/").replace(/^\/+|\/+$/g, "").trim();
            if (!clean) return false;
            extraFolders.set(clean.toLowerCase(), Object.assign({ path: clean }, meta || {}));
            notifyExtra("registerAssetFolder", { path: clean });
            return true;
          };
        }
        if (typeof existing.listAssetFolders !== "function") {
          existing.listAssetFolders = function () {
            const out = new Map();
            for (const [k, v] of extraFolders.entries()) out.set(k, v);
            for (const p of typeof existing.listPlugins === "function" ? existing.listPlugins() : []) {
              const folders = [];
              if (Array.isArray(p.assetFolders)) folders.push(...p.assetFolders);
              if (typeof p.getAssetFolders === "function") {
                try {
                  const dyn = p.getAssetFolders();
                  if (Array.isArray(dyn)) folders.push(...dyn);
                } catch (_) {}
              }
              for (const f of folders) {
                const rawPath = typeof f === "string" ? f : f && f.path;
                const clean = String(rawPath || "").replace(/\\/g, "/").replace(/^\/+|\/+$/g, "").trim();
                if (!clean) continue;
                const key = clean.toLowerCase();
                if (!out.has(key)) {
                  out.set(key, {
                    path: clean,
                    pluginId: p.id,
                    category: typeof f === "object" && f ? String(f.category || "") : "",
                  });
                }
              }
            }
            return [...out.values()];
          };
        }
      }
      if (typeof existing.getEgoNeighbors !== "function") {
        existing.getEgoNeighbors = function (keyOrQuery, opts = {}) {
          const list = typeof existing.listPlugins === "function" ? existing.listPlugins() : [];
          for (const p of list) {
            if (p && typeof p.getEgoNeighbors === "function") {
              try {
                const res = p.getEgoNeighbors(keyOrQuery, opts);
                if (Array.isArray(res) && res.length) return res;
              } catch (_) {}
            }
          }
          return [];
        };
      }
      if (typeof existing.focusPaper !== "function") {
        existing.focusPaper = function (keyOrQuery, opts = {}) {
          const list = typeof existing.listPlugins === "function" ? existing.listPlugins() : [];
          for (const p of list) {
            if (p && typeof p.focusPaper === "function") {
              try {
                return p.focusPaper(keyOrQuery, opts);
              } catch (_) {}
            }
          }
          return false;
        };
      }
      return existing;
    }

    const plugins = new Map();
    const extraAssetFolders = new Map();
    const listeners = new Set();
    const notify = (event, detail) => {
      for (const fn of [...listeners]) {
        try {
          fn(event, detail);
        } catch (_) {}
      }
    };

    const registerPlugin = function (descriptor) {
      if (!descriptor || typeof descriptor !== "object" || !descriptor.id) {
        throw new Error("Suite plugin descriptor requires a non-empty id");
      }
      const id = String(descriptor.id).trim();
      const entry = Object.assign({}, descriptor, {
        id,
        name: String(descriptor.name || id).trim(),
        layer: Number.isFinite(Number(descriptor.layer)) ? Number(descriptor.layer) : 99,
        version: String(descriptor.version || "").trim(),
        getHealth: typeof descriptor.getHealth === "function" ? descriptor.getHealth : null,
        getPalette: typeof descriptor.getPalette === "function" ? descriptor.getPalette : null,
        applyPalette: typeof descriptor.applyPalette === "function" ? descriptor.applyPalette : null,
        getActions: typeof descriptor.getActions === "function" ? descriptor.getActions : null,
        getEgoNeighbors: typeof descriptor.getEgoNeighbors === "function" ? descriptor.getEgoNeighbors : null,
        focusPaper: typeof descriptor.focusPaper === "function" ? descriptor.focusPaper : null,
        assetFolders: Array.isArray(descriptor.assetFolders) ? descriptor.assetFolders.slice() : [],
        getAssetFolders: typeof descriptor.getAssetFolders === "function" ? descriptor.getAssetFolders : null,
        registeredAt: new Date().toISOString(),
      });
      plugins.set(id, entry);
      notify("register", entry);
      return entry;
    };
    const unregisterPlugin = function (id) {
      const key = String(id || "").trim();
      if (!plugins.has(key)) return false;
      const prev = plugins.get(key);
      plugins.delete(key);
      notify("unregister", prev);
      return true;
    };
    const listPlugins = function () {
      return [...plugins.values()].sort((a, b) => a.layer - b.layer || a.name.localeCompare(b.name));
    };
    const subscribe = function (fn) {
      if (typeof fn !== "function") return () => {};
      listeners.add(fn);
      return () => listeners.delete(fn);
    };

    const registry = {
      version: "1.2",
      plugins,
      registerPlugin,
      unregisterPlugin,
      register: registerPlugin,
      unregister: unregisterPlugin,
      getEgoNeighbors(keyOrQuery, opts = {}) {
        for (const p of listPlugins()) {
          if (p && typeof p.getEgoNeighbors === "function") {
            try {
              const res = p.getEgoNeighbors(keyOrQuery, opts);
              if (Array.isArray(res) && res.length) return res;
            } catch (_) {}
          }
        }
        return [];
      },
      focusPaper(keyOrQuery, opts = {}) {
        for (const p of listPlugins()) {
          if (p && typeof p.focusPaper === "function") {
            try {
              return p.focusPaper(keyOrQuery, opts);
            } catch (_) {}
          }
        }
        return false;
      },
      getPlugin(id) {
        return plugins.get(String(id || "").trim()) || null;
      },
      listPlugins,
      list: listPlugins,
      registerAssetFolder(folderPath, meta = {}) {
        const clean = String(folderPath || "").replace(/\\/g, "/").replace(/^\/+|\/+$/g, "").trim();
        if (!clean) return false;
        extraAssetFolders.set(clean.toLowerCase(), Object.assign({ path: clean }, meta || {}));
        notify("registerAssetFolder", { path: clean });
        return true;
      },
      listAssetFolders() {
        const out = new Map();
        for (const [k, v] of extraAssetFolders.entries()) out.set(k, v);
        for (const p of plugins.values()) {
          const folders = [];
          if (Array.isArray(p.assetFolders)) folders.push(...p.assetFolders);
          if (typeof p.getAssetFolders === "function") {
            try {
              const dyn = p.getAssetFolders();
              if (Array.isArray(dyn)) folders.push(...dyn);
            } catch (_) {}
          }
          for (const f of folders) {
            const rawPath = typeof f === "string" ? f : f && f.path;
            const clean = String(rawPath || "").replace(/\\/g, "/").replace(/^\/+|\/+$/g, "").trim();
            if (!clean) continue;
            const k = clean.toLowerCase();
            if (!out.has(k)) {
              out.set(k, {
                path: clean,
                pluginId: p.id,
                category: typeof f === "object" && f ? String(f.category || "") : "",
              });
            }
          }
        }
        return [...out.values()];
      },
      subscribe,
      onChange: subscribe,
    };

    host[propName] = registry;
    return registry;
  }

  // ── Track A Objectives Filtering & Standalone Methodology Pack Import ─────

  function normalizeResearchObjective(raw, idx = 0) {
    if (!raw || typeof raw !== "object") return null;
    const name = String(raw.name || raw.title || raw.projectTitle || "").trim();
    const objective = String(raw.objective || raw.description || "").trim();
    const contextBrief = String(raw.contextBrief || raw.brief || "").trim();
    const rawEntries = Array.isArray(raw.lensEntries)
      ? raw.lensEntries
      : Array.isArray(raw.lenses)
      ? raw.lenses.map((l) => (typeof l === "string" ? { name: l, description: "" } : l))
      : [];
    const lensEntries = rawEntries
      .filter(Boolean)
      .map((l) => ({
        name: String(l.name || l.label || "").trim(),
        description: String(l.description || "").trim(),
      }))
      .filter((l) => l.name);
    if (!name && !objective && !contextBrief && !lensEntries.length) return null;
    return {
      id: String(raw.id || `obj_${idx + 1}`).trim(),
      name: name || `Research Objective ${idx + 1}`,
      color: /^#[0-9a-f]{6}$/i.test(String(raw.color || "")) ? String(raw.color).toUpperCase() : "#FFD400",
      objective,
      contextBrief,
      lensEntries,
      lenses: lensEntries.map((l) => l.name),
      enabled: raw.enabled !== false,
      enabledInConstellation: raw.enabledInConstellation !== false,
      archived: Boolean(raw.archived),
      sources: Array.isArray(raw.sources) ? raw.sources.slice() : [],
    };
  }

  function filterArmedConstellationObjectives(profiles) {
    if (!Array.isArray(profiles)) return [];
    return profiles
      .map((p, i) => normalizeResearchObjective(p, i))
      .filter(Boolean)
      .filter((p) => !p.archived && p.enabledInConstellation !== false);
  }

  function parseStandaloneObjectivesPayload(rawText) {
    const text = String(rawText || "").trim();
    if (!text) return [];
    // 1. Try direct JSON (array of profiles, or Methodology Pack JSON object)
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) return parsed.map((p, i) => normalizeResearchObjective(p, i)).filter(Boolean);
      if (parsed && typeof parsed === "object") {
        const list = parsed.objectives || parsed.profiles || parsed.researchProfiles;
        if (Array.isArray(list)) return list.map((p, i) => normalizeResearchObjective(p, i)).filter(Boolean);
        if (parsed.name || parsed.objective) return [normalizeResearchObjective(parsed, 0)].filter(Boolean);
      }
    } catch (_) {}

    // 2. Try embedded tpt-methodology-pack-v1 JSON code block in Markdown
    const fenceRe = /```json\s*([\s\S]*?)```/gi;
    let m;
    while ((m = fenceRe.exec(text)) !== null) {
      try {
        const obj = JSON.parse(m[1]);
        const list = Array.isArray(obj) ? obj : obj?.objectives || obj?.profiles || obj?.researchProfiles;
        if (Array.isArray(list) && list.length) {
          return list.map((p, i) => normalizeResearchObjective(p, i)).filter(Boolean);
        }
      } catch (_) {}
    }
    return [];
  }

  // ── Zotero ProseMirror HTML Formatters (Zero U+1F338, Clickable zotero:// Links) ─

  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderProseMirrorDot(hex) {
    const clean = /^#[0-9a-f]{6}$/i.test(String(hex || "")) ? String(hex).toUpperCase() : "#2EA8E5";
    if (clean === "#FFFFFF") {
      return '<span style="color: #FFFFFF; background-color: #33415540; border-radius: 999px; padding: 0 2px;">●</span>';
    }
    return `<span style="color: ${clean};">●</span>`;
  }

  function formatAtomCitationHtml(atom, src) {
    if (!atom) return "";
    const dot = renderProseMirrorDot(atom.slotHex);
    const label = escHtml(src ? src.displayAuthorYear : atom.citekey || "Source");
    const page = atom.pageLabel ? `p. ${escHtml(atom.pageLabel)}` : "PDF";
    const uri = atom.backlinks?.zoteroPdfUri || src?.zotero?.parentKey
      ? (atom.backlinks?.zoteroPdfUri || `zotero://select/${src.zotero.libPath || "library"}/items/${src.zotero.parentKey}`)
      : "";
    const linkHtml = uri ? ` — <a href="${escHtml(uri)}">${page}</a>` : (atom.pageLabel ? ` — ${page}` : "");
    return `<p>${dot} <strong>${label}</strong> (${escHtml(atom.slotName || "Slot")}): &ldquo;${escHtml(atom.verbatimQuote || "")}&rdquo;${linkHtml}</p>`;
  }

  function buildConstellationReportZoteroHTML({ corpus, offlineGraph, trackA = null, trackB = null, reviewer2Ai = null, activeProfiles = [], mode = "unified", dateISO = "" } = {}) {
    const safeCorpus = corpus || { sources: [], atoms: [], scopeLabel: "Corpus" };
    const graph = offlineGraph || { communities: [], discoveryEdges: [], gapMatches: [], frictionCandidates: [], swansonBridges: [], mavericks: [], reviewer2: null };
    const srcById = new Map((safeCorpus.sources || []).map((s) => [s.sourceId, s]));
    const atomById = new Map((safeCorpus.atoms || []).map((a) => [a.atomId, a]));
    const stamp = dateISO || new Date().toISOString().slice(0, 10);
    const parts = [];

    parts.push(`<div data-schema-version="9" data-tct-report="1">`);
    parts.push(`<h1>🌌 Taxonomy Constellation Synthesis Report — ${escHtml(safeCorpus.scopeLabel || "Corpus")}</h1>`);
    parts.push(
      `<p><em>Generated ${escHtml(stamp)} · Track: ${escHtml(mode)} · ${safeCorpus.sources.length} Canonical Works · ${safeCorpus.atoms.length} Verbatim Atoms · ${(graph.communities || []).length} Communities (Q=${escHtml(graph.modularity ?? 0)}) · ${(graph.swansonBridges || []).length} Swanson A→B→C Bridges · ${(graph.frictionCandidates || []).length} Dialectical Friction Pairs · ${(graph.gapMatches || []).length} Gap→Finding Evaluations</em></p>`
    );

    if (activeProfiles.length) {
      parts.push(`<h2>🎯 Active Track A Research Objectives</h2><ul>`);
      for (const p of activeProfiles) {
        parts.push(`<li>${renderProseMirrorDot(p.color || "#FFD400")} <strong>${escHtml(p.name)}</strong>${p.objective ? ` — ${escHtml(p.objective)}` : ""}</li>`);
      }
      parts.push(`</ul>`);
    }

    if (graph.communities?.length) {
      parts.push(`<h2>🕸️ Thematic Communities (Louvain)</h2><ul>`);
      for (const c of graph.communities) {
        const names = (c.memberIds || []).map((id) => srcById.get(id)?.displayAuthorYear || id).join(", ");
        parts.push(`<li><strong>${escHtml(c.label)}</strong> (${(c.memberIds || []).length} works): ${escHtml(names)}</li>`);
      }
      parts.push(`</ul>`);
    }

    const bridges = (graph.discoveryEdges || []).filter((e) => e.kind === "swanson-abc").slice(0, 12);
    if (bridges.length) {
      parts.push(`<h2>⚡ Uncited Swanson A→B→C Structural Bridges</h2>`);
      for (const e of bridges) {
        parts.push(`<h3>${renderProseMirrorDot("#FFD400")} ${escHtml(e.title)}</h3>`);
        parts.push(`<p>${escHtml(e.summary || "")}</p>`);
        if (e.atomIdA && atomById.has(e.atomIdA)) parts.push(formatAtomCitationHtml(atomById.get(e.atomIdA), srcById.get(e.sourceA)));
        if (e.atomIdB && atomById.has(e.atomIdB)) parts.push(formatAtomCitationHtml(atomById.get(e.atomIdB), srcById.get(e.sourceB)));
      }
    }

    const gaps = (graph.discoveryEdges || []).filter((e) => e.kind === "gap-resolved" || e.kind === "gap-partial").slice(0, 12);
    if (gaps.length) {
      parts.push(`<h2>🔭 Gap → Finding Cross-Corpus Matches</h2>`);
      for (const e of gaps) {
        parts.push(`<h3>${renderProseMirrorDot("#E56EEE")} ${escHtml(e.title)}</h3>`);
        parts.push(`<p>${escHtml(e.summary || "")}</p>`);
        if (e.atomIdA && atomById.has(e.atomIdA)) parts.push(formatAtomCitationHtml(atomById.get(e.atomIdA), srcById.get(e.sourceA)));
        if (e.atomIdB && atomById.has(e.atomIdB)) parts.push(formatAtomCitationHtml(atomById.get(e.atomIdB), srcById.get(e.sourceB)));
      }
    }

    const frictions = (graph.discoveryEdges || []).filter((e) => e.kind === "contradicts" || e.kind === "friction").slice(0, 12);
    if (frictions.length) {
      parts.push(`<h2>⚔️ Dialectical Friction &amp; Contradictions</h2>`);
      for (const e of frictions) {
        const badge = e.parity?.badge ? ` [${escHtml(e.parity.badge)}]` : "";
        parts.push(`<h3>${renderProseMirrorDot("#F19837")} ${escHtml(e.title)}${badge}</h3>`);
        parts.push(`<p>${escHtml(e.summary || "")}</p>`);
        if (e.atomIdA && atomById.has(e.atomIdA)) parts.push(formatAtomCitationHtml(atomById.get(e.atomIdA), srcById.get(e.sourceA)));
        if (e.atomIdB && atomById.has(e.atomIdB)) parts.push(formatAtomCitationHtml(atomById.get(e.atomIdB), srcById.get(e.sourceB)));
      }
    }

    if (graph.mavericks?.length) {
      parts.push(`<h2>👻 Maverick Outliers</h2><ul>`);
      for (const mv of graph.mavericks) {
        const s = srcById.get(mv.sourceId);
        const selUri = s?.zotero?.parentKey ? `zotero://select/${s.zotero.libPath || "library"}/items/${s.zotero.parentKey}` : "";
        const label = escHtml(s ? s.displayAuthorYear : mv.sourceId);
        const link = selUri ? `<a href="${escHtml(selUri)}">${label}</a>` : label;
        parts.push(`<li>${renderProseMirrorDot("#A855F7")} <strong>${link}</strong> (score ${escHtml(mv.maverickScore)}) — ${escHtml(mv.reason || s?.title || "")}</li>`);
      }
      parts.push(`</ul>`);
    }

    if (graph.reviewer2?.metrics?.length) {
      parts.push(`<h2>🦉 Reviewer #2 Methodological Health Audit (${escHtml(String(graph.reviewer2.overallStatus || "").toUpperCase())})</h2><ul>`);
      for (const m of graph.reviewer2.metrics) {
        const hex = m.severity === "fatal" ? "#FF6666" : m.severity === "vulnerable" ? "#F19837" : "#5FB236";
        parts.push(`<li>${renderProseMirrorDot(hex)} <strong>${escHtml(m.name)}</strong> [${escHtml(m.severity)}: ${escHtml(m.value)}] — ${escHtml(m.commentary)}</li>`);
      }
      parts.push(`</ul>`);
    }

    if (trackA?.evidenceMatrix?.length) {
      parts.push(`<h2>✨ Verified Track A AI Synthesis</h2><ul>`);
      for (const row of trackA.evidenceMatrix.slice(0, 15)) {
        parts.push(`<li><strong>${escHtml(row.lensName || "Lens")}</strong> (${escHtml(row.stance || "")}): ${escHtml(row.claim || "")}</li>`);
      }
      parts.push(`</ul>`);
    }

    if (trackB?.emergentBridgeHypotheses?.length) {
      parts.push(`<h2>✨ Verified Track B Epoché AI Bridges</h2><ul>`);
      for (const b of trackB.emergentBridgeHypotheses.slice(0, 12)) {
        parts.push(`<li><strong>${escHtml(b.title || "Bridge")}</strong>: ${escHtml(b.hypothesis || "")}</li>`);
      }
      parts.push(`</ul>`);
    }

    if (reviewer2Ai?.questions?.length) {
      parts.push(`<h2>🔥 Hostile Referee AI Defense Q&amp;A</h2><ul>`);
      for (const q of reviewer2Ai.questions) {
        parts.push(`<li><strong>${escHtml(q.question)}</strong><br/><em>Fortification:</em> ${escHtml(q.fortificationAction || "")}</li>`);
      }
      parts.push(`</ul>`);
    }

    parts.push(`</div>`);
    return parts.join("\n");
  }

  function buildSerendipityHypothesisZoteroHTML(roll, corpus, { dateISO = "" } = {}) {
    const safeCorpus = corpus || { sources: [], atoms: [] };
    const srcById = new Map((safeCorpus.sources || []).map((s) => [s.sourceId, s]));
    const atomById = new Map((safeCorpus.atoms || []).map((a) => [a.atomId, a]));
    const srcA = srcById.get(roll?.sourceA);
    const srcB = srcById.get(roll?.sourceB);
    const atomA = atomById.get(roll?.atomIdA);
    const atomB = atomById.get(roll?.atomIdB);
    const stamp = dateISO || new Date().toISOString().slice(0, 10);

    const parts = [
      `<div data-schema-version="9" data-tct-report="1">`,
      `<h1>🎲 Serendipity Hypothesis — ${escHtml(roll?.promptTitle || "Cross-Cluster Forced Collision")}</h1>`,
      `<p><em>Logged ${escHtml(stamp)} from Taxonomy Constellation (${escHtml(safeCorpus.scopeLabel || "Corpus")}) · ${roll?.crossCluster ? "Cross-Cluster Uncited Pair" : "Uncited Pair"}</em></p>`,
      `<blockquote><p><strong>Forced-Collision Prompt:</strong> ${escHtml(roll?.provocation || "")}</p></blockquote>`,
      `<h2>Colliding Verbatim Passages</h2>`,
      atomA ? formatAtomCitationHtml(atomA, srcA) : "",
      atomB ? formatAtomCitationHtml(atomB, srcB) : "",
      `<h2>Working Research Hypothesis &amp; Next Inquiry</h2>`,
      `<p><em>Draft your testable cross-cluster hypothesis, methodological bridge, or literature follow-up here…</em></p>`,
      `</div>`,
    ];
    return parts.filter(Boolean).join("\n");
  }


  // ── Shared Group Library Capabilities & Pinned Lab Standard (v1.1.0) ──────
  // Same capability contract as CommandCenterCore.evaluateLibraryCapabilities (Triage v1.16.0).

  const GROUP_STANDARD_SCHEMA = "tpt-group-standard-v1";
  const GROUP_STANDARD_PIN_TAG = "#group-methodology-pin";

  function evaluateLibraryCapabilities(raw = {}) {
    const src = raw && typeof raw === "object" ? raw : {};
    const isGroup = Boolean(src.isGroup) || String(src.libraryType || "").toLowerCase() === "group";
    const editable = src.editable !== false;
    const filesEditable = editable && src.filesEditable !== false;
    const libraryID = src.libraryID == null || src.libraryID === "" ? null : src.libraryID;
    const gRaw = src.groupID == null || src.groupID === "" ? libraryID : src.groupID;
    const groupID = gRaw == null ? null : String(gRaw).trim();
    let mode;
    if (!isGroup) mode = editable ? "personal_rw" : "library_readonly";
    else if (!editable) mode = "group_readonly";
    else if (!filesEditable) mode = "group_notes_only";
    else mode = "group_rw";
    const badge = { personal_rw: "Personal RW", group_rw: "Group Editable", group_notes_only: "Notes-Only", group_readonly: "Read-Only", library_readonly: "Read-Only" }[mode];
    return {
      isGroup,
      libraryID,
      groupID: isGroup ? groupID : null,
      libraryName: String(src.libraryName || src.name || (isGroup ? "Group Library" : "My Library")).trim(),
      editable,
      filesEditable,
      mode,
      canWriteNotes: editable,
      canWriteAnnotations: editable,
      canAttachFiles: editable && filesEditable,
      canTag: editable,
      defaultClearScope: isGroup ? "coder_only" : "all",
      uriPrefix: isGroup && groupID ? `groups/${groupID}` : "library",
      fallbackExportMode: mode === "group_notes_only" ? "local_file_picker" : editable ? "attach_to_item" : "local_export_only",
      badgeLabel: badge,
      readOnlyTooltip: editable ? "" : isGroup ? "Read-Only Zotero Group" : "Read-Only Zotero Library",
    };
  }

  function inspectLibraryCapabilities(libraryID, zotero) {
    try {
      const lib = zotero?.Libraries?.get ? zotero.Libraries.get(libraryID || zotero.Libraries.userLibraryID) : null;
      if (lib) {
        const isGroup = lib.libraryType === "group";
        return evaluateLibraryCapabilities({
          isGroup,
          libraryID: lib.libraryID != null ? lib.libraryID : libraryID,
          groupID: isGroup ? lib.groupID || lib.id : null,
          libraryName: lib.name,
          editable: lib.editable !== false,
          filesEditable: lib.filesEditable !== false,
        });
      }
    } catch (_) {}
    return evaluateLibraryCapabilities({ isGroup: false, libraryID });
  }

  function decodeEntities(str) {
    return String(str || "")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&");
  }

  /** Reads `<!-- TPT_GROUP_STANDARD_V1 {...} -->`, the `<pre>` JSON fallback, or a ```json fence. */
  function parseGroupStandardPin(noteContent) {
    const text = String(noteContent || "");
    const candidates = [];
    const pfx = "<!-- TPT_GROUP_STANDARD_V1 ";
    const mi = text.indexOf(pfx);
    if (mi >= 0) {
      const end = text.indexOf(" -->", mi + pfx.length);
      if (end > mi) candidates.push(text.slice(mi + pfx.length, end));
    }
    const pre = /<pre[^>]*class="[^"]*tpt-group-standard-json[^"]*"[^>]*>([\s\S]*?)<\/pre>/i.exec(text);
    if (pre) candidates.push(decodeEntities(pre[1].replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")));
    const fence = /```json[^\n]*\n([\s\S]*?)\n```/i.exec(text);
    if (fence) candidates.push(fence[1]);
    for (const c of candidates) {
      try {
        const obj = JSON.parse(c);
        if (obj && obj.schema === GROUP_STANDARD_SCHEMA && Array.isArray(obj.slots)) return obj;
      } catch (_) {}
    }
    return null;
  }

  /** Palette-only drift (Constellation consumes the lab palette; objectives stay in Triage). */
  function compareGroupStandardPalette(localSlots, pinned) {
    if (!pinned || !Array.isArray(pinned.slots)) return { hasStandard: false, inSync: true, paletteDriftCount: 0, bannerLabel: "" };
    const local = Array.isArray(localSlots) ? localSlots : [];
    let drift = 0;
    for (const p of pinned.slots) {
      const l = local.find((s) => String(s.num) === String(p.num));
      const lHex = String((l && l.hex) || "").toUpperCase();
      const pHex = String(p.hex || "").toUpperCase();
      if (!l || lHex !== pHex || String(l.label || "").trim() !== String(p.label || "").trim()) drift++;
    }
    return {
      hasStandard: true,
      inSync: drift === 0,
      paletteDriftCount: drift,
      version: String(pinned.version || "1.0"),
      packName: String(pinned.packName || "Lab Methodology Standard"),
      bannerLabel: drift ? `📌 Lab Standard v${pinned.version || "1.0"} available` : "",
    };
  }

  return {
    GROUP_STANDARD_PIN_TAG,
    evaluateLibraryCapabilities,
    inspectLibraryCapabilities,
    parseGroupStandardPin,
    compareGroupStandardPalette,
    resolveLibraryDescriptor,
    safeAttachmentFilename,
    extractCitekey,
    extractCreators,
    extractRelations,
    serializeParentItem,
    serializeAttachmentItem,
    serializeAnnotationItem,
    serializeNoteItem,
    collectCollectionItemsRecursive,
    serializeZoteroItemsForCore,
    harvestZoteroScope,
    ensureResearcherSuiteRegistry,
    normalizeResearchObjective,
    filterArmedConstellationObjectives,
    parseStandaloneObjectivesPayload,
    buildConstellationReportZoteroHTML,
    buildSerendipityHypothesisZoteroHTML,
  };
});
