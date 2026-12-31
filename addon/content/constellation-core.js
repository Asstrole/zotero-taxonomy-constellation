/* Taxonomy Constellation — Pure-JS Cross-Corpus Epistemic Synthesis & Discovery Core (MIT).
 * Zero DOM, Node fs, child_process, or network/fetch dependencies.
 * Byte-portable between Obsidian (Desktop & Mobile, isDesktopOnly: false) and Zotero 7/8+.
 */
(function (factory) {
  const api = factory();
  if (typeof module === "object" && module && module.exports) module.exports = api;
  if (typeof globalThis !== "undefined") globalThis.TaxonomyConstellationCore = api;
})(function () {
  "use strict";

  const SCHEMA_VERSION = "tct-corpus-v1";
  const ZOTERO_LOCAL_API_BASE = "http://localhost:23119";
  const HEX_RE = /^#[0-9a-f]{6}$/i;
  const DASH_RE = /[\u00AD\-\u2010\u2011\u2012\u2013\u2014\u2015\u2212]/g;
  const SQUOTE_RE = /[\u2018\u2019\u201A\u201B]/g;
  const DQUOTE_RE = /[\u201C\u201D\u201E\u201F]/g;

  // ── 0. Global True-Color Circular Dot Standard (Zero U+1F338 Literals) ────

  const DEFAULT_SLOTS = [
    { num: "1", id: "yellow",  dot: "●", emoji: "●", hex: "#FFD400", name: "Yellow",         label: "Noteworthy, Emphasis, Important, Directives",                    mark: "hl-yellow" },
    { num: "2", id: "orange",  dot: "●", emoji: "●", hex: "#F19837", name: "Orange",         label: "Questions, Ethics, Conflict, Doubt, Ambiguity, Speculation",     mark: "hl-orange" },
    { num: "3", id: "red",     dot: "●", emoji: "●", hex: "#FF6666", name: "Red",            label: "Reserved, Consequential Emphasis, Imperatives",                  mark: "hl-red" },
    { num: "4", id: "green",   dot: "●", emoji: "●", hex: "#5FB236", name: "Green",          label: "Results, Findings, Assertions, Outcomes, Effects",               mark: "hl-green" },
    { num: "5", id: "blue",    dot: "●", emoji: "●", hex: "#2EA8E5", name: "Blue",           label: "Framework, Theories, Concepts, Variables, Terms",                mark: "hl-blue" },
    { num: "6", id: "violet",  dot: "●", emoji: "●", hex: "#9956BE", name: "Deep Violet",    label: "Purpose, Methods, Procedures, Research Questions, Hypotheses",   mark: "hl-violet" },
    { num: "7", id: "magenta", dot: "●", emoji: "●", hex: "#E56EEE", name: "Bright Magenta", label: "Knowledge Gaps, Further Research",                               mark: "hl-magenta" },
    { num: "8", id: "gray",    dot: "●", emoji: "●", hex: "#7E8386", name: "Slate Gray",     label: "Manavelins, Literature Abstracts, Archival Context",             mark: "hl-gray" },
    { num: "9", id: "white",   dot: "●", emoji: "●", hex: "#FFFFFF", name: "Pure White",     label: "Crisp White Standout Emphasis",                                  mark: "hl-white" },
  ];

  const EDGE_VISUAL_GRAMMAR = {
    "direct-citation": {
      color: "#64748B",
      width: 1.2,
      alpha: 0.32,
      uvAlpha: 0.05,
      dash: [],
      badge: "",
      label: "Direct Citation",
    },
    converges: {
      color: "#5FB236",
      width: 2.2,
      alpha: 0.85,
      uvAlpha: 1.0,
      dash: [],
      badge: "✓",
      label: "Converges",
    },
    contradicts: {
      color: "#F19837",
      width: 2.6,
      alpha: 0.92,
      uvAlpha: 1.0,
      dash: [6, 4],
      badge: "⚡",
      label: "Contradicts",
    },
    friction: {
      color: "#F19837",
      width: 2.6,
      alpha: 0.92,
      uvAlpha: 1.0,
      dash: [6, 4],
      badge: "⚡",
      label: "Dialectical Friction",
    },
    "gap-resolved": {
      color: "#E56EEE",
      colorTo: "#5FB236",
      width: 2.5,
      alpha: 0.92,
      uvAlpha: 1.0,
      dash: [],
      badge: "●→●",
      label: "Gap Resolved",
    },
    "gap-partial": {
      color: "#E56EEE",
      colorTo: "#5FB236",
      width: 2.4,
      alpha: 0.88,
      uvAlpha: 1.0,
      dash: [4, 4],
      badge: "●→●",
      label: "Gap Partially Resolved",
    },
    "swanson-abc": {
      color: "#FFD400",
      width: 3.0,
      alpha: 0.95,
      uvAlpha: 1.0,
      glow: 8,
      dash: [8, 4],
      badge: "B",
      label: "Swanson A-B-C Bridge",
    },
    "methodological-reuse": {
      color: "#A78BFA",
      width: 2.0,
      alpha: 0.85,
      uvAlpha: 1.0,
      dash: [3, 3],
      badge: "M",
      label: "Methodological Reuse",
    },
    "manual-link": {
      color: "#F59E0B",
      colorTo: "#FDE047",
      width: 3.2,
      alpha: 0.98,
      uvAlpha: 1.0,
      glow: 10,
      dash: [],
      badge: "🔗",
      label: "Manual Annotation Link",
    },
  };

  const ACADEMIC_STOPWORDS = new Set([
    "a", "about", "above", "across", "after", "again", "against", "all", "almost", "alone", "along",
    "already", "also", "although", "always", "am", "among", "an", "and", "another", "any", "anyone",
    "anything", "anyway", "anywhere", "are", "around", "as", "at", "back", "be", "became", "because",
    "become", "becomes", "becoming", "been", "before", "began", "begin", "behind", "being", "below",
    "beneath", "beside", "between", "beyond", "both", "but", "by", "can", "cannot", "could", "did",
    "do", "does", "doing", "done", "down", "during", "each", "either", "else", "enough", "even",
    "ever", "every", "everyone", "everything", "few", "first", "five", "for", "former", "formerly",
    "four", "from", "further", "generally", "get", "gets", "given", "go", "goes", "going", "got",
    "had", "has", "have", "having", "he", "hence", "her", "here", "hereafter", "hereby", "herein",
    "hers", "herself", "him", "himself", "his", "how", "however", "i", "ie", "eg", "if", "in",
    "indeed", "instead", "into", "is", "it", "its", "itself", "just", "keep", "kept", "know", "known",
    "large", "last", "latter", "least", "less", "let", "like", "likely", "little", "long", "made",
    "make", "makes", "making", "many", "may", "me", "meanwhile", "might", "more", "moreover", "most",
    "mostly", "much", "must", "my", "myself", "namely", "near", "neither", "never", "nevertheless",
    "new", "next", "nine", "no", "nobody", "none", "nor", "not", "nothing", "now", "nowhere", "of",
    "off", "often", "on", "once", "one", "only", "onto", "or", "other", "others", "otherwise", "our",
    "ours", "ourselves", "out", "over", "own", "part", "per", "perhaps", "please", "put", "quite",
    "rather", "re", "really", "regarding", "same", "say", "says", "second", "see", "seem", "seemed",
    "seeming", "seems", "seen", "several", "shall", "she", "should", "side", "since", "six", "so",
    "some", "somehow", "someone", "something", "sometime", "sometimes", "somewhere", "still", "such",
    "take", "taken", "ten", "than", "that", "the", "their", "theirs", "them", "themselves", "then",
    "thence", "there", "thereafter", "thereby", "therefore", "therein", "thereupon", "these", "they",
    "third", "this", "those", "though", "three", "through", "throughout", "thru", "thus", "to",
    "together", "too", "top", "toward", "towards", "two", "under", "until", "up", "upon", "us", "use",
    "used", "uses", "using", "various", "very", "via", "was", "way", "we", "well", "were", "what",
    "whatever", "when", "whence", "whenever", "where", "whereafter", "whereas", "whereby", "wherein",
    "whereupon", "wherever", "whether", "which", "while", "whither", "who", "whoever", "whole", "whom",
    "whose", "why", "will", "with", "within", "without", "would", "yet", "you", "your", "yours",
    "yourself", "yourselves",
    // Scholarly meta-stopwords (Spec §2.1)
    "study", "studies", "paper", "papers", "article", "articles", "author", "authors", "et", "al",
    "figure", "figures", "fig", "table", "tables", "section", "sections", "chapter", "result",
    "results", "finding", "findings", "show", "shows", "showed", "shown", "demonstrate",
    "demonstrates", "demonstrated", "suggest", "suggests", "suggested", "indicate", "indicates",
    "indicated", "significant", "significantly", "analysis", "analyses", "analyze", "analyzed",
    "data", "dataset", "sample", "samples", "participant", "participants", "method", "methods",
    "methodology", "approach", "approaches", "model", "models", "respectively", "examined",
    "examine", "examines", "investigate", "investigated", "investigating", "research", "researcher",
    "researchers", "work", "future", "prior", "previous", "current", "present", "found", "find",
    "reported", "report", "reports", "observed", "observe", "compare", "compared", "comparison",
    "compared", "evaluate", "evaluated", "evaluation", "test", "tested", "testing", "measure",
    "measured", "measures", "effect", "effects", "level", "levels", "rate", "rates", "score",
    "scores", "group", "groups", "condition", "conditions", "task", "tasks", "item", "items",
    "case", "cases", "type", "types", "form", "forms", "based", "related", "associated", "across",
    "higher", "lower", "greater", "smaller", "increase", "increased", "decrease", "decreased",
    "reduce", "reduced", "improve", "improved", "different", "difference", "differences", "similar",
    "important", "key", "main", "major", "high", "low", "overall", "total", "number", "percent",
    "percentage", "p", "n", "t", "f", "r", "b", "sd", "ci", "df", "se", "ns", "vs", "etc",
  ]);

  const SLOT_BM25_WEIGHTS = {
    "1": 1.15,
    "2": 1.20,
    "3": 1.15,
    "4": 1.25,
    "5": 1.30,
    "6": 1.10,
    "7": 1.25,
    "8": 0.60,
    "9": 1.15,
    custom: 1.00,
    soft: 1.00,
  };

  function validHex(v, fallback) {
    let s = String(v || "").trim();
    if (/^[0-9a-f]{6}$/i.test(s)) s = "#" + s;
    return HEX_RE.test(s) ? s.toUpperCase() : (fallback !== undefined ? fallback : "");
  }

  function hexToRgb(hex) {
    const h = validHex(hex, "#888888").slice(1);
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgbToHex(r, g, b) {
    const cl = (v) => Math.max(0, Math.min(255, Math.round(Number(v) || 0)));
    return (
      "#" +
      [cl(r), cl(g), cl(b)]
        .map((c) => c.toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase()
    );
  }

  function relativeLuminance(hex) {
    const [r, g, b] = hexToRgb(hex).map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function renderSlotDotHtml(slotOrHex, { lightModeSafe = true, proseMirror = false } = {}) {
    const rawHex = typeof slotOrHex === "string" ? slotOrHex : slotOrHex && slotOrHex.hex;
    const hex = validHex(rawHex, "#64748B");
    const isWhite = hex === "#FFFFFF" || relativeLuminance(hex) > 0.88;
    if (isWhite) {
      if (proseMirror) {
        return `<span style="color: ${hex}; background-color: #33415540; border-radius: 999px; padding: 0 2px;">●</span>`;
      }
      if (lightModeSafe) {
        return `<span class="tct-dot-white" style="color: ${hex}; -webkit-text-stroke: 0.6px #64748B;">●</span>`;
      }
    }
    return `<span style="color: ${hex};">●</span>`;
  }

  // Uses Unicode codepoint escapes so zero literal U+1F338 glyphs appear anywhere in source.
  const LEGACY_GLYPH_RE = /[\u{1F534}-\u{1F7E4}\u{1F7E5}-\u{1F7EB}\u{1FA76}\u{26AA}\u{26AB}\u{1F338}\u{25CF}\u{25CB}\u{25AA}\u{25AB}\u{25C8}\u{FE0F}]+/gu;

  function stripLegacySlotGlyphs(str) {
    return String(str || "")
      .replace(/<span[^>]*>\s*[\u25CF\u25CB\u25AA\u25AB\u2022]?\s*<\/span>/gi, "")
      .replace(LEGACY_GLYPH_RE, "")
      .replace(/^\s+/, "")
      .trim();
  }

  function normalizeKey(str) {
    return String(str || "")
      .normalize("NFKC")
      .replace(SQUOTE_RE, "'")
      .replace(DQUOTE_RE, '"')
      .replace(DASH_RE, "")
      .replace(/\s+/g, "");
  }

  function fnv1a32(str, seed = 0x811c9dc5) {
    let h = seed >>> 0;
    const s = String(str || "");
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, "0");
  }

  function hashId(prefix, input) {
    const h1 = fnv1a32(input, 0x811c9dc5);
    const h2 = fnv1a32(input, 0x9e3779b9).slice(0, 4);
    return `${prefix}_${h1}${h2}`;
  }

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function unescapeHtml(s) {
    return String(s || "")
      .replace(/&nbsp;/gi, " ")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&amp;/gi, "&");
  }

  function stripTags(s) {
    return unescapeHtml(String(s || "").replace(/<[^>]+>/g, " "))
      .replace(/\s+/g, " ")
      .trim();
  }

  function normalizeDoi(raw) {
    const s = String(raw || "")
      .trim()
      .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "")
      .replace(/^doi:\s*/i, "")
      .replace(/[.,;)\]]+$/, "")
      .trim()
      .toLowerCase();
    return /^10\.\d{4,9}\/\S+$/.test(s) ? s : "";
  }

  function normalizeTitleKey(title) {
    return String(title || "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "");
  }

  function normalizeSurname(s) {
    return String(s || "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "");
  }

  function parseColorRgba(raw) {
    const s = String(raw || "").trim();
    const hex8 = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(s);
    if (hex8) {
      return {
        r: parseInt(hex8[1], 16),
        g: parseInt(hex8[2], 16),
        b: parseInt(hex8[3], 16),
        a: parseInt(hex8[4], 16) / 255,
        hex: ("#" + hex8[1] + hex8[2] + hex8[3]).toUpperCase(),
      };
    }
    const hex6 = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(s);
    if (hex6) {
      return {
        r: parseInt(hex6[1], 16),
        g: parseInt(hex6[2], 16),
        b: parseInt(hex6[3], 16),
        a: 1,
        hex: ("#" + hex6[1] + hex6[2] + hex6[3]).toUpperCase(),
      };
    }
    const hex3 = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(s);
    if (hex3) {
      const r = parseInt(hex3[1] + hex3[1], 16);
      const g = parseInt(hex3[2] + hex3[2], 16);
      const b = parseInt(hex3[3] + hex3[3], 16);
      return { r, g, b, a: 1, hex: rgbToHex(r, g, b) };
    }
    const rgba = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(s);
    if (rgba) {
      const r = Math.round(Number(rgba[1]));
      const g = Math.round(Number(rgba[2]));
      const b = Math.round(Number(rgba[3]));
      const a = rgba[4] != null ? Number(rgba[4]) : 1;
      return { r, g, b, a, hex: rgbToHex(r, g, b) };
    }
    return null;
  }

  function isSemanticManualColor(rgba, kind, matchedSlot, { isExplicitMark = false, isAiSpan = false } = {}) {
    if (!rgba) return false;
    if (isExplicitMark || isAiSpan) return true;
    const chroma = Math.max(rgba.r, rgba.g, rgba.b) - Math.min(rgba.r, rgba.g, rgba.b);
    if (kind === "bg") {
      // Reject opaque neutral/white/black paste backgrounds (e.g. rgb(255,255,255) from dark-mode copy-paste)
      if (chroma < 28 && rgba.a >= 0.92) return false;
      return rgba.a < 0.92 || chroma >= 28;
    }
    if (kind === "text") {
      // Allow explicit Slot 8 gray or Slot 9 pure white text highlights, reject dark/near-black default paste text
      if (chroma >= 28) return true;
      const isPureWhite = rgba.r >= 245 && rgba.g >= 245 && rgba.b >= 245;
      const isSlateGray = matchedSlot && String(matchedSlot.num) === "8" && rgba.r >= 95 && rgba.r <= 165;
      return isPureWhite || Boolean(isSlateGray);
    }
    return chroma >= 28 || Boolean(matchedSlot && (String(matchedSlot.num) === "8" || String(matchedSlot.num) === "9"));
  }

  function resolveSlotsList(taxonomy) {
    const raw =
      taxonomy && Array.isArray(taxonomy.slots)
        ? taxonomy.slots
        : Array.isArray(taxonomy)
        ? taxonomy
        : DEFAULT_SLOTS;
    const out = [];
    for (let i = 0; i < raw.length; i++) {
      const s = raw[i];
      if (!s || typeof s !== "object") continue;
      const num = String(s.num != null ? s.num : i + 1).trim();
      if (!/^[1-9]$/.test(num)) continue;
      const def = DEFAULT_SLOTS.find((d) => d.num === num) || DEFAULT_SLOTS[0];
      out.push({
        num,
        id: s.id || def.id,
        dot: "●",
        emoji: "●",
        hex: validHex(s.hex, def.hex),
        name: String(s.name || def.name).trim(),
        label: String(s.label || def.label).trim(),
        mark: String(s.mark || def.mark).trim(),
        enabled: s.enabled !== false,
      });
    }
    return out.length ? out : DEFAULT_SLOTS.map((d) => Object.assign({ enabled: true }, d));
  }

  function matchColorToSlot(hexOrRaw, markClass, slots) {
    const list = resolveSlotsList(slots);
    if (markClass) {
      const classes = String(markClass).trim().split(/\s+/);
      for (const cls of classes) {
        const m = /^hl-([a-z0-9-]+)$/i.exec(cls);
        if (!m) continue;
        const key = m[1].toLowerCase();
        const hit = list.find(
          (s) =>
            String(s.mark || "").toLowerCase() === `hl-${key}` ||
            String(s.id || "").toLowerCase() === key ||
            String(s.num) === key.replace(/^slot-/, "") ||
            String(s.name || "").toLowerCase().includes(key)
        );
        if (hit) return hit;
      }
    }
    const rgba = parseColorRgba(hexOrRaw);
    if (!rgba) return null;
    const exact = list.find((s) => validHex(s.hex, "") === rgba.hex);
    if (exact) return exact;
    let best = null;
    let bestDist = Infinity;
    for (const s of list) {
      const [sr, sg, sb] = hexToRgb(s.hex);
      const d = Math.hypot(rgba.r - sr, rgba.g - sg, rgba.b - sb);
      if (d <= 85 && d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
    return best;
  }

  function parseYamlFrontmatter(md) {
    const src = String(md || "").replace(/\r\n?/g, "\n");
    const m = /^\uFEFF?---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(src);
    if (!m) return { fm: {}, bodyStart: 0, raw: "" };
    const lines = m[1].split("\n");
    const fm = {};
    let curKey = null;
    for (const line of lines) {
      if (/^\s*$/.test(line) || /^\s*#/.test(line)) continue;
      const listItem = /^\s*-\s+(.*)$/.exec(line);
      if (listItem && curKey) {
        if (!Array.isArray(fm[curKey])) fm[curKey] = [];
        fm[curKey].push(listItem[1].trim().replace(/^["']|["']$/g, ""));
        continue;
      }
      const kv = /^([A-Za-z0-9_-]+)\s*:\s*(.*)$/.exec(line);
      if (kv) {
        const k = kv[1];
        const v = kv[2].trim();
        curKey = k;
        if (!v) {
          fm[k] = [];
        } else if (v === "true") {
          fm[k] = true;
        } else if (v === "false") {
          fm[k] = false;
        } else if (/^\[.*\]$/.test(v)) {
          // Parse YAML inline array respecting quoted items containing commas (e.g. ["Keller, H.", "Li, W."])
          const inner = v.slice(1, -1).trim();
          const arrItems = [];
          let cur = "";
          let quoteCh = "";
          for (let ci = 0; ci < inner.length; ci++) {
            const ch = inner[ci];
            if (quoteCh) {
              if (ch === quoteCh) quoteCh = "";
              else cur += ch;
            } else if (ch === '"' || ch === "'") {
              quoteCh = ch;
            } else if (ch === ",") {
              if (cur.trim()) arrItems.push(cur.trim());
              cur = "";
            } else {
              cur += ch;
            }
          }
          if (cur.trim()) arrItems.push(cur.trim());
          fm[k] = arrItems;
        } else {
          fm[k] = v.replace(/^["']|["']$/g, "");
        }
      }
    }
    return { fm, bodyStart: m[0].length, raw: m[1] };
  }

  function parseAuthorsList(raw) {
    if (!raw) return [];
    const arr = Array.isArray(raw)
      ? raw
      : typeof raw === "string"
      ? raw.split(/\s*(?:;|,(?=\s*[A-Z][a-z]+,)|\band\b|&)\s*/i)
      : [];
    const out = [];
    for (const item of arr) {
      if (!item) continue;
      if (typeof item === "object") {
        const family = String(item.family || item.lastName || item.name || "").trim();
        const given = String(item.given || item.firstName || "").trim();
        if (family) out.push({ family, given });
        continue;
      }
      const s = String(item).replace(/^\[\[|\]\]$/g, "").trim();
      if (!s) continue;
      if (s.includes(",")) {
        const [fam, giv] = s.split(",").map((x) => x.trim());
        if (fam) out.push({ family: fam, given: giv || "" });
      } else {
        const parts = s.split(/\s+/).filter(Boolean);
        if (parts.length === 1) out.push({ family: parts[0], given: "" });
        else out.push({ family: parts[parts.length - 1], given: parts.slice(0, -1).join(" ") });
      }
    }
    return out;
  }

  function formatDisplayAuthorYear(authors, year, fallbackTitle) {
    const list = Array.isArray(authors) ? authors.filter((a) => a && a.family) : [];
    const yStr = year ? ` (${year})` : " (n.d.)";
    if (!list.length) {
      const base = String(fallbackTitle || "Untitled").trim().slice(0, 28);
      return `${base}${yStr}`;
    }
    if (list.length === 1) return `${list[0].family}${yStr}`;
    if (list.length === 2) return `${list[0].family} & ${list[1].family}${yStr}`;
    return `${list[0].family} et al.${yStr}`;
  }

  function parseYearLoose(val) {
    if (typeof val === "number" && Number.isInteger(val) && val >= 1800 && val <= 2100) return val;
    const m = /\b(18\d{2}|19\d{2}|20\d{2})\b/.exec(String(val || ""));
    return m ? Number(m[1]) : null;
  }

  function inferPubStage(venue, doi, rawStage) {
    const s = String(rawStage || "").toLowerCase();
    if (s === "published" || s === "conference" || s === "preprint") return s;
    const hay = `${venue || ""} ${doi || ""}`.toLowerCase();
    if (/(?:arxiv|biorxiv|medrxiv|psyarxiv|socarxiv|ssrn|preprint|osf\.io|10\.48550\/arxiv|10\.1101\/)/i.test(hay)) {
      return "preprint";
    }
    if (/(?:proceedings|proc\.|conference|workshop|symposium|chi\b|neurips|icml|iclr|acl\b|cvpr|cscw|facc?t)/i.test(hay)) {
      return "conference";
    }
    return "published";
  }

  function normalizeExtractedPageLabel(rawToken) {
    const clean = String(rawToken == null ? "" : rawToken).trim();
    if (!clean) return "";
    const low = clean.toLowerCase();
    if (
      low === "unknown" ||
      low === "n.d" ||
      low === "n.d." ||
      low === "nd" ||
      low === "na" ||
      low === "n/a" ||
      low === "null" ||
      low === "undefined"
    ) {
      return "";
    }
    // Reject single-letter high Roman numerals ("c", "d", "l", "m") that collide with (n.d.), Ph.D., p. d., c., l., m.
    if (/^[cdlm]$/i.test(clean)) return "";
    // Standard numeric or supplement page / range (e.g., "68", "112-115", "S4", "12a")
    if (/^[A-Za-z]?\d{1,5}[A-Za-z]?(?:\s*[-–]\s*[A-Za-z]?\d{1,5}[A-Za-z]?)?$/.test(clean)) {
      return clean;
    }
    // Strict Roman numeral preface pagination (i..lxxxix)
    if (/^(?:l?x{0,3})(?:ix|iv|v?i{0,3})$/i.test(clean) && clean.length >= 1) {
      return clean;
    }
    return "";
  }

  function extractInlineLocators(str) {
    const s = String(str || "");
    let zoteroPdfUri = "";
    let zotflowUri = "";
    let zoteroAnnotationKey = "";
    let zoteroAttachmentKey = "";
    let pageLabel = "";
    let wikiLink = "";

    const zotPdf = /(zotero:\/\/open-pdf\/[^\s)\]<>"']+)/i.exec(s);
    if (zotPdf) {
      zoteroPdfUri = zotPdf[1];
      const attM = /\/items\/([A-Za-z0-9]+)/.exec(zoteroPdfUri);
      if (attM) zoteroAttachmentKey = attM[1];
      const annM = /[?&]annotation=([A-Za-z0-9]+)/i.exec(zoteroPdfUri);
      if (annM) zoteroAnnotationKey = annM[1];
      const pgM = /[?&]page=([0-9A-Za-z-]+)/i.exec(zoteroPdfUri);
      if (pgM) pageLabel = normalizeExtractedPageLabel(pgM[1]);
    }

    const zfM = /(obsidian:\/\/zotflow\?[^\s)\]<>"']+)/i.exec(s);
    if (zfM) {
      zotflowUri = zfM[1];
      const keyM = /[?&]key=([A-Za-z0-9]+)/i.exec(zotflowUri);
      if (keyM && !zoteroAnnotationKey) zoteroAnnotationKey = keyM[1];
    }

    const wikiM = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/.exec(s);
    if (wikiM) {
      wikiLink = `[[${wikiM[1]}${wikiM[2] ? "|" + wikiM[2] : ""}]]`;
      if (!pageLabel) {
        const pgM = /(?:#page=|\bpp?\.\s*|\bpage\s+)([0-9]{1,5}(?:\s*[-–]\s*[0-9]{1,5})?|[ivxl]{1,7})\b/i.exec(
          wikiM[1] + " " + (wikiM[2] || "")
        );
        if (pgM) pageLabel = normalizeExtractedPageLabel(pgM[1]);
      }
    }

    if (!pageLabel) {
      const pM = /\b(?:pp?\.|page)\s*([0-9]{1,5}(?:\s*[-–]\s*[0-9]{1,5})?|[ivxl]{1,7})\b(?!\.)/i.exec(s);
      if (pM) pageLabel = normalizeExtractedPageLabel(pM[1]);
    }

    return { zoteroPdfUri, zotflowUri, zoteroAnnotationKey, zoteroAttachmentKey, pageLabel, wikiLink };
  }

  function extractCitedReferencesFromText(text) {
    const src = String(text || "");
    const dois = new Set();
    const citekeys = new Set();
    const zoteroKeys = new Set();
    const authorYearKeys = new Set();

    let m;
    const doiRe = /\b(10\.\d{4,9}\/[^\s<>"')\]}]+)/gi;
    while ((m = doiRe.exec(src)) !== null) {
      const d = normalizeDoi(m[1]);
      if (d) dois.add(d);
    }

    const ckRe = /(?:^|[\s([,;])@([A-Za-z][A-Za-z0-9_:-]{2,50})/g;
    while ((m = ckRe.exec(src)) !== null) {
      citekeys.add(m[1].replace(/[.,;:\]]+$/, ""));
    }

    const zkRe = /zotero:\/\/(?:select|open-pdf)\/(?:library|groups\/\d+)\/items\/([A-Za-z0-9]{8})/gi;
    while ((m = zkRe.exec(src)) !== null) {
      zoteroKeys.add(m[1].toUpperCase());
    }

    const ayRe = /\(([A-Z][a-zA-Z-]+)(?:\s+(?:et\s+al\.?|&\s*[A-Z][a-zA-Z-]+))?,?\s*(19\d{2}|20\d{2})\b/g;
    while ((m = ayRe.exec(src)) !== null) {
      const sn = normalizeSurname(m[1]);
      if (sn && sn.length >= 2) authorYearKeys.add(`${sn}:${m[2]}`);
    }

    return {
      dois: [...dois].sort(),
      citekeys: [...citekeys].sort(),
      zoteroKeys: [...zoteroKeys].sort(),
      authorYearKeys: [...authorYearKeys].sort(),
    };
  }

  // ── 1. Universal Epistemic Atom Harvester (Channels 1-5) ──────────────────

  function computeExcludedIntervalsForInlineScan(text) {
    const src = String(text || "");
    const ranges = [];
    const add = (start, end) => {
      if (end > start) ranges.push([start, end]);
    };

    // 1. YAML frontmatter
    const fm = /^\uFEFF?---\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/.exec(src);
    if (fm) add(0, fm[0].length);

    // 2. Embedded summary, methodology pack, and palette detail blocks
    const blockRes = [
      /<!--\s*TNT_AI_SUMMARY_START\s*-->[\s\S]*?<!--\s*TNT_AI_SUMMARY_END\s*-->/gi,
      /<!--\s*TNT_METHODOLOGY_PACK_START\s*-->[\s\S]*?<!--\s*TNT_METHODOLOGY_PACK_END\s*-->/gi,
      /<details[\s\S]*?(?:tnt-palette-v1|tpt-methodology-pack-v1|research-objective-v1)[\s\S]*?<\/details>/gi,
      // Fenced code blocks
      /^```[^\n]*\n[\s\S]*?^```[ \t]*$/gm,
      /^~~~[^\n]*\n[\s\S]*?^~~~[ \t]*$/gm,
      // Display & inline math
      /\$\$[\s\S]*?\$\$/g,
      /\$[^$\n]+\$/g,
      // Inline code
      /`[^`\n]+`/g,
    ];
    for (const re of blockRes) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(src)) !== null) {
        add(m.index, m.index + m[0].length);
      }
    }

    // 3. Palette legend tables and callout blocks (Channel 1 parses callouts directly)
    const lines = src.split("\n");
    let offset = 0;
    let inPaletteTable = false;
    let inCallout = false;
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      const len = ln.length + 1;
      if (/^\|\s*Slot\s*\|\s*(?:Shortcut|Color)\s*\|/i.test(ln)) {
        inPaletteTable = true;
      } else if (inPaletteTable && !/^\s*\|/.test(ln)) {
        inPaletteTable = false;
      }
      if (/^>\s*\[!(?:tnt-|zotflow-)/i.test(ln)) {
        inCallout = true;
      } else if (inCallout && !/^>/.test(ln)) {
        inCallout = false;
      }
      if (inPaletteTable || inCallout) {
        add(offset, offset + len);
      }
      offset += len;
    }

    // Merge overlapping ranges
    ranges.sort((a, b) => a[0] - b[0]);
    const merged = [];
    for (const r of ranges) {
      if (!merged.length || r[0] > merged[merged.length - 1][1]) {
        merged.push([r[0], r[1]]);
      } else if (r[1] > merged[merged.length - 1][1]) {
        merged[merged.length - 1][1] = r[1];
      }
    }
    return merged;
  }

  function isOffsetInRanges(pos, ranges) {
    let lo = 0;
    let hi = ranges.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (pos < ranges[mid][0]) hi = mid - 1;
      else if (pos >= ranges[mid][1]) lo = mid + 1;
      else return true;
    }
    return false;
  }

  function buildLineOffsetIndex(src) {
    const starts = [0];
    for (let i = 0; i < src.length; i++) {
      if (src[i] === "\n") starts.push(i + 1);
    }
    return starts;
  }

  function lineNumberAt(lineStarts, offset) {
    let lo = 0;
    let hi = lineStarts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (lineStarts[mid] <= offset) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  }

  function makeObsidianLineUri(vaultName, notePath, lineNum) {
    const v = encodeURIComponent(String(vaultName || "Vault"));
    const f = encodeURIComponent(String(notePath || ""));
    return `obsidian://open?vault=${v}&file=${f}${lineNum ? `&line=${lineNum}` : ""}`;
  }

  function stripTrailingBlockId(line) {
    const m = /\s+\^([A-Za-z0-9_-]+)\s*$/.exec(String(line || ""));
    return m ? { blockId: m[1], clean: String(line).slice(0, m.index) } : { blockId: "", clean: String(line || "") };
  }


  const _AA_FM_FALLBACK_DEFAULTS = {
    citekey: ["citekey", "citationKey", "citation-key", "citation_key", "aporia_citekey"],
    zoteroKey: ["zotero-key", "zotero_key", "aporia_zotero_key"],
    readingTier: ["reading_tier", "aporia_reading_tier", "tpt_reading_tier"],
    thesis: ["thesis", "aporia_thesis", "tpt_thesis"],
    methods: ["methods", "aporia_methods", "tpt_methods"],
    findingsCount: ["findings_count", "aporia_findings_count", "tpt_findings_count"],
    verifiedCount: ["verified_count", "aporia_verified_count", "tpt_verified_count"],
    slotsUsed: ["slots_used", "aporia_slots_used", "tpt_slots_used", "tpt_slots_covered"],
    lensAlignment: ["lens_alignment", "aporia_lens_alignment", "tpt_lens_alignment"],
    openGaps: ["open_gaps", "aporia_open_gaps", "tpt_open_gaps", "tct_open_gaps"],
    visualBook: ["visual_book", "aporia_visual_book", "tpt_visual_book"],
    slideDeck: ["slide_deck", "aporia_slide_deck", "tpt_slide_deck"],
    cluster: ["cluster", "aporia_cluster", "tct_cluster"],
    studyDesign: ["study_design", "aporia_study_design", "tct_design"],
    sampleN: ["sample_n", "aporia_sample_n", "tct_sample_n"],
    maverick: ["maverick", "aporia_maverick", "tct_maverick"],
    stance: ["stance", "aporia_stance", "tct_stance"],
    auditStatus: ["audit_status", "aporia_audit_status", "tct_audit", "tpt_audit_health", "audit_health"],
    auditScore: ["audit_score", "aporia_audit_score", "tct_audit_score"],
    auditDate: ["audit_date", "aporia_audit_date", "tct_audit_date"],
  };

  function _aaResolveFmKey(fieldId, overrideMap) {
    const g = typeof globalThis !== "undefined" ? globalThis : null;
    if (g && g.AporiaPipelineGuideCore && typeof g.AporiaPipelineGuideCore.resolveFrontmatterKey === "function") {
      return g.AporiaPipelineGuideCore.resolveFrontmatterKey(fieldId, overrideMap);
    }
    const mapSrc = overrideMap || (g && g.__aporiaFrontmatterPropertyMap);
    const keysObj = mapSrc && typeof mapSrc === "object" ? (mapSrc.keys && typeof mapSrc.keys === "object" ? mapSrc.keys : mapSrc) : null;
    if (keysObj && typeof keysObj[fieldId] === "string" && keysObj[fieldId].trim()) {
      return keysObj[fieldId].trim();
    }
    const list = _AA_FM_FALLBACK_DEFAULTS[fieldId];
    return (list && list[0]) || fieldId;
  }

  function _aaListFmKeys(fieldId, overrideMap) {
    const g = typeof globalThis !== "undefined" ? globalThis : null;
    if (g && g.AporiaPipelineGuideCore && typeof g.AporiaPipelineGuideCore.listFrontmatterCandidateKeys === "function") {
      return g.AporiaPipelineGuideCore.listFrontmatterCandidateKeys(fieldId, overrideMap);
    }
    const active = _aaResolveFmKey(fieldId, overrideMap);
    const base = _AA_FM_FALLBACK_DEFAULTS[fieldId] || [fieldId];
    const out = [active];
    for (let i = 0; i < base.length; i++) {
      if (out.indexOf(base[i]) === -1) out.push(base[i]);
    }
    return out;
  }

  function _aaReadFm(fmObj, fieldId, overrideMap) {
    if (!fmObj || typeof fmObj !== "object") return undefined;
    const cands = _aaListFmKeys(fieldId, overrideMap);
    for (let i = 0; i < cands.length; i++) {
      const k = cands[i];
      if (Object.prototype.hasOwnProperty.call(fmObj, k)) {
        const v = fmObj[k];
        if (v !== undefined && v !== null && v !== "") return v;
      }
    }
    return undefined;
  }

  function harvestObsidianMarkdownNote(rawText, meta = {}, opts = {}) {
    const src = String(rawText || "").replace(/\r\n?/g, "\n");
    const slots = resolveSlotsList(opts.taxonomy);
    const slotByNum = new Map(slots.map((s) => [String(s.num), s]));
    const notePath = String(meta.path || meta.notePath || "Untitled.md").trim();
    const notePathNoExt = notePath.replace(/\.md$/i, "");
    const vaultName = String(opts.vaultName || meta.vaultName || "Vault");

    const { fm } = parseYamlFrontmatter(src);
    if (
      fm.tpt_schema === "tpt-batch-report-v1" ||
      fm.tpt_visual_book === true ||
      fm[_aaResolveFmKey("visualBook")] === true ||
      fm.constellation_extracted_child === true
    ) {
      return {
        source: null,
        atoms: [],
        skippedReason: fm.constellation_extracted_child === true ? "extracted-child-note" : fm.tpt_schema || "visual-book",
      };
    }

    const baseName = notePathNoExt.split("/").pop() || "Untitled";
    const citekey = String(
      fm.citekey || fm.citation_key || fm.citationKey || meta.citekey || (baseName.startsWith("@") ? baseName.slice(1) : "")
    )
      .replace(/^@/, "")
      .trim();
    const doi = normalizeDoi(fm.doi || fm.DOI || meta.doi || "");
    const title = String(fm.title || meta.title || baseName.replace(/^@/, "")).trim();
    const year = parseYearLoose(fm.year || fm.date || meta.year || citekey || title);
    const authors = parseAuthorsList(fm.authors || fm.author || fm.creators || fm.creator || meta.authors);
    const venue = String(fm.venue || fm.journal || fm.publication || fm.publicationTitle || meta.venue || "").trim();
    const zotParentKey = String(fm.zotero_key || fm["zotero-key"] || fm.zoteroKey || meta.zoteroParentKey || "")
      .trim()
      .toUpperCase();
    const zotLibRaw = String(fm["zotero-library"] || fm.zotero_library || "").trim();
    const zotLibGroupM = /^groups\/(\d+)$/i.exec(zotLibRaw);
    const zotGroupId = String(
      fm.zotero_group_id || fm["zotero-group-id"] || (zotLibGroupM ? zotLibGroupM[1] : "") || meta.zoteroGroupId || ""
    ).trim();
    const libPath = zotGroupId ? `groups/${zotGroupId}` : "library";

    const initialPdfKeys = [];
    if (fm.pdf_key) initialPdfKeys.push(String(fm.pdf_key).toUpperCase());
    // Capture ZotFlow & Zotero PDF attachment keys declared in TNT_META or ## Attachments ONLY
    // (never scrape body cross-PDF comparison links so foreign papers' PDF keys don't pollute this source)
    {
      const metaZones = [];
      const tntMetaM = /<!--\s*TNT_META_START\s*-->([\s\S]*?)<!--\s*TNT_META_END\s*-->/i.exec(src);
      if (tntMetaM) metaZones.push(tntMetaM[1]);
      const tntInlineJsonM = /<!--\s*TNT_META\s+(\{[\s\S]*?\})\s*-->/i.exec(src);
      if (tntInlineJsonM) {
        try {
          const parsedMeta = JSON.parse(tntInlineJsonM[1]);
          if (parsedMeta && Array.isArray(parsedMeta.pdfKeys)) {
            for (const pk of parsedMeta.pdfKeys) {
              const k = String(pk || "").trim().toUpperCase();
              if (/^[A-Z0-9]{8}$/.test(k) && !initialPdfKeys.includes(k)) initialPdfKeys.push(k);
            }
          }
        } catch (_) {}
        metaZones.push(tntInlineJsonM[1]);
      }
      const attSecM = /^##\s+Attachments\b([\s\S]*?)(?=^##\s+|\Z)/im.exec(src);
      if (attSecM) metaZones.push(attSecM[1]);
      const headerSample = (metaZones.length ? metaZones.join("\n") : src.slice(0, Math.min(src.length, 1400))).replace(
        /\[Link:\s*[^\]]+\]\(zotero:\/\/[^)]+\)/gi,
        ""
      );
      const zfPdfAttRe = /\[[^\]]*\.pdf[^\]]*\]\(obsidian:\/\/zotflow\?(?:[^)]*&)?type=open-attachment[^)]*&key=([A-Za-z0-9]{8})/gi;
      let am;
      while ((am = zfPdfAttRe.exec(src)) !== null) {
        const k = am[1].toUpperCase();
        if (!initialPdfKeys.includes(k)) initialPdfKeys.push(k);
      }
      const zotPdfRe = /zotero:\/\/open-pdf\/(?:library|groups\/\d+)\/items\/([A-Za-z0-9]{8})/gi;
      while ((am = zotPdfRe.exec(headerSample)) !== null) {
        const k = am[1].toUpperCase();
        if (!initialPdfKeys.includes(k)) initialPdfKeys.push(k);
      }
    }

    const rawSource = {
      doi,
      citekey,
      title,
      authors,
      year,
      venue,
      pubStage: inferPubStage(venue, doi, fm.pubStage),
      zotero: {
        libraryType: zotGroupId ? "groups" : "users",
        libraryId: String(fm.zotero_library_id || fm["library-id"] || meta.zoteroLibraryId || (zotGroupId || "0")),
        libPath,
        parentKey: zotParentKey,
        attachmentKey: initialPdfKeys[0] || "",
        pdfAttachmentKeys: initialPdfKeys,
        summaryNoteKeys: [],
      },
      obsidian: {
        primaryNotePath: notePath,
        allNotePaths: [notePath],
        visualBookPaths: [],
        triageReportPaths: [],
      },
      citedReferences: extractCitedReferencesFromText(src),
      takeaways: [],
      auditHealth: String(_aaReadFm(fm, "auditStatus") || "healthy"),
    };

    const lines = src.split("\n");
    const lineStarts = buildLineOffsetIndex(src);
    const atoms = [];
    const pendingObjectives = [];

    // Track nearest heading for each line (strip HTML/data-annotation markup so wikilinks stay clean)
    const headingAtLine = new Array(lines.length + 1).fill("");
    let curHeading = "";
    for (let idx = 0; idx < lines.length; idx++) {
      const hm = /^#{1,6}\s+(.+?)\s*$/.exec(lines[idx]);
      if (hm) {
        const cleanH = stripTags(hm[1])
          .replace(/[#*`|\[\]]+/g, "")
          .replace(/^["\u201C]+|["\u201D]+$/g, "")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 100);
        curHeading = cleanH;
      }
      headingAtLine[idx + 1] = curHeading;
    }

    const pushAtom = ({
      slotObj,
      secondarySlotObj = null,
      verbatimQuote,
      gloss = "",
      anchorSubphrase = "",
      emphasis = "base",
      origin,
      isAiFirstPass = false,
      aiRationale = "",
      userComment = "",
      pageLabel = "",
      zoteroPdfUri = "",
      zotflowUri = "",
      zoteroAnnotationKey = "",
      zoteroAttachmentKey = "",
      rects = [],
      lineStart = 1,
      lineEnd = 1,
      existingBlockId = "",
    }) => {
      const cleanQuote = stripLegacySlotGlyphs(String(verbatimQuote || ""))
        .replace(/^["\u201C]|["\u201D]$/g, "")
        .replace(/\s+/g, " ")
        .trim();
      if (!cleanQuote || cleanQuote.length < 4) return;
      if (cleanQuote === "●") return;
      // Reject pure-numeric/punctuation footnote chips (e.g. NotebookLM "2930", "5758", "72...")
      if (!/[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF\u4E00-\u9FFF]/.test(cleanQuote)) return;

      const normQuoteKey = normalizeKey(cleanQuote);
      if (normQuoteKey.length < 4) return;

      const sl = slotObj || {
        num: "custom",
        hex: "#64748B",
        name: "Custom",
        label: "Custom Coded Passage",
      };
      const heading = headingAtLine[lineStart] || "";
      const blockIdPersisted = Boolean(existingBlockId);
      const blockId =
        existingBlockId ||
        "tct-" + fnv1a32(`${notePath}|${lineStart}|${normQuoteKey}`, 0x811c9dc5).slice(0, 6);
      const dispLabel = citekey
        ? `@${citekey}${pageLabel ? `, p. ${pageLabel}` : ""}`
        : `${baseName}${pageLabel ? `, p. ${pageLabel}` : ""}`;
      const obsidianWiki = blockIdPersisted
        ? `[[${notePathNoExt}#^${blockId}|${dispLabel}]]`
        : heading
        ? `[[${notePathNoExt}#${heading}|${dispLabel}]]`
        : `[[${notePathNoExt}|${dispLabel}]]`;
      const obsidianLineUri = makeObsidianLineUri(vaultName, notePath, lineStart);

      const effectiveAttKey =
        zoteroAttachmentKey ||
        (zoteroAnnotationKey && rawSource.zotero.pdfAttachmentKeys.length ? rawSource.zotero.pdfAttachmentKeys[0] : "");
      let resolvedZotPdf = zoteroPdfUri;
      if (!resolvedZotPdf && effectiveAttKey) {
        const pgParam = pageLabel && /^\d+$/.test(pageLabel) ? `page=${pageLabel}` : "page=1";
        resolvedZotPdf = `zotero://open-pdf/${libPath}/items/${effectiveAttKey}?${pgParam}${
          zoteroAnnotationKey ? `&annotation=${zoteroAnnotationKey}` : ""
        }`;
      }
      if (effectiveAttKey && !rawSource.zotero.pdfAttachmentKeys.includes(effectiveAttKey)) {
        rawSource.zotero.pdfAttachmentKeys.push(effectiveAttKey);
      }
      if (effectiveAttKey && !rawSource.zotero.attachmentKey) {
        rawSource.zotero.attachmentKey = effectiveAttKey;
      }

      atoms.push({
        schema: "tct-atom-v1",
        slotNum: String(sl.num || "custom"),
        secondarySlotNum: secondarySlotObj && String(secondarySlotObj.num) !== String(sl.num) ? String(secondarySlotObj.num) : "",
        slotHex: validHex(sl.hex, "#64748B"),
        slotName: String(sl.name || `Slot ${sl.num}`),
        slotRole: String(sl.label || ""),
        verbatimQuote: cleanQuote,
        gloss: String(gloss || "").trim(),
        normQuoteKey,
        anchorSubphrase: String(anchorSubphrase || "").trim(),
        emphasis: emphasis === "anchor" ? "anchor" : "base",
        origin,
        isAiFirstPass: Boolean(isAiFirstPass),
        originsMerged: [origin],
        aiRationale: String(aiRationale || "").trim(),
        userComment: String(userComment || "").trim(),
        attributionClass: "author-primary-claim",
        qualifyingAtomIds: [],
        pageLabel: String(pageLabel || "").trim(),
        locator: {
          pageIndex: pageLabel && /^\d+$/.test(pageLabel) ? Math.max(0, Number(pageLabel) - 1) : null,
          pageLabel: String(pageLabel || "").trim(),
          zoteroAnnotationKey: String(zoteroAnnotationKey || "").trim(),
          zoteroAttachmentKey: String(effectiveAttKey || "").trim(),
          sortIndex: "",
          rects: Array.isArray(rects) ? rects : [],
          notePath,
          lineStart,
          lineEnd,
          heading,
          blockId,
          blockIdPersisted,
        },
        backlinks: {
          zoteroPdfUri: resolvedZotPdf,
          zotflowUri: String(zotflowUri || "").trim(),
          obsidianWiki,
          obsidianLineUri,
          allObsidianWikis: [obsidianWiki],
          zoteroSelectUri: zotParentKey ? `zotero://select/${libPath}/items/${zotParentKey}` : "",
        },
        objectiveTags: [],
        objectiveLinks: [],
      });
    };

    // ── Channel 1: [!tnt-1..9], [!tnt-soft], [!tnt-custom], [!tnt-objective], [!zotflow-*] ──
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // 1a. [!tnt-objective] callouts
      const objCallout = /^>\s*\[!tnt-objective(?:-\d+)?\][+-]?\s*(.*)$/i.exec(line);
      if (objCallout) {
        const hdrRaw = stripLegacySlotGlyphs(objCallout[1] || "");
        const titleM = /(?:Why It Matters\s*[\u2014\-–]\s*)(.+)$/i.exec(hdrRaw);
        const projectTitle = (titleM ? titleM[1] : hdrRaw).replace(/^[🎯\s]+/, "").trim() || "Research Objective";
        const profileId = hashId("prof", projectTitle.toLowerCase());
        let j = i + 1;
        while (j < lines.length && /^>/.test(lines[j]) && !/^>\s*\[!/.test(lines[j])) {
          const body = lines[j].replace(/^>\s?/, "").trim();
          const itemM = /^-\s+\*\*([^*:]+?):?\*\*:?\s*(.+)$/.exec(body);
          if (itemM) {
            const lensName = itemM[1].trim();
            const rawClaim = itemM[2].trim();
            const pages = [];
            let pm;
            const pRe = /\b(?:pp?\.|page)\s*([0-9]{1,5}|[ivxl]{1,7})\b(?!\.)/gi;
            while ((pm = pRe.exec(rawClaim)) !== null) {
              const normPg = normalizeExtractedPageLabel(pm[1]);
              if (normPg) pages.push(normPg);
            }
            const synthesisClaim = rawClaim
              .replace(/\s*\((?:[^)]*(?:zotero:\/\/|obsidian:\/\/|p\.\s*\d)[^)]*)\)\s*$/i, "")
              .replace(/\s*[\u2014\-–]\s*(?:\[p\.[^\]]+\]\([^)]+\)|\[\[[^\]]+\]\])\s*$/i, "")
              .trim();
            pendingObjectives.push({
              profileId,
              projectTitle,
              lensName,
              synthesisClaim,
              pages,
            });
          }
          j++;
        }
        i = j - 1;
        continue;
      }

      // 1b. [!tnt-1..9] / [!tnt-soft] / [!tnt-custom] callouts
      const tntM = /^>\s*\[!tnt-([1-9]|soft|custom)\][+-]?\s*(.*)$/i.exec(line);
      if (tntM) {
        const slotKey = tntM[1].toLowerCase();
        const slotObj = slotByNum.get(slotKey) || {
          num: slotKey,
          hex: "#64748B",
          name: stripLegacySlotGlyphs(tntM[2] || `Slot ${slotKey}`) || `Slot ${slotKey}`,
          label: "",
        };
        let j = i + 1;
        let inTakeaways = false;
        while (j < lines.length && /^>/.test(lines[j]) && !/^>\s*\[!/.test(lines[j])) {
          const rawLine = lines[j];
          const { blockId: existingBlockId, clean: cleanRawLine } = stripTrailingBlockId(rawLine);
          const body = cleanRawLine.replace(/^>\s?/, "").trim();
          if (/^\*\*Takeaways\*\*/i.test(body)) {
            inTakeaways = true;
            j++;
            continue;
          }
          if (/^\*\*Verified passages\*\*/i.test(body)) {
            inTakeaways = false;
            j++;
            continue;
          }
          if (/^-\s+/.test(body)) {
            const rawBullet = body.replace(/^-\s+/, "").trim();
            if (
              /^\*\[AI\]/i.test(rawBullet) ||
              /^\*Note:\*/i.test(rawBullet) ||
              /^\*?\[Gloss[:\]]/i.test(rawBullet) ||
              /^<span\b[^>]*tnt-subcode-chip/i.test(rawBullet)
            ) {
              j++;
              continue;
            }
            const loc = extractInlineLocators(rawBullet);
            const cleanedQuote = rawBullet
              .replace(/<span\b[^>]*tnt-subcode-chip[^>]*>[\s\S]*?<\/span>/gi, "")
              .replace(/\s*\[Link:\s*[^\]]+\]\(zotero:\/\/[^)]+\)/gi, "")
              .replace(/\s*[\u2014\-–]\s*\[p\.\s*[^\]]+\]\([^)]+\)\s*$/i, "")
              .replace(/\s*\(\[p\.\s*[^\]]+\]\([^)]+\)\)\s*$/i, "")
              .replace(/\s*\(\[\[[^\]]+\]\]\)\s*$/i, "")
              .replace(/\s*[\u2014\-–]\s*\[\[[^\]]+\]\]\s*$/i, "")
              .replace(/\s*\*\((?:highlight|underline|note)\)\*\s*$/i, "")
              .replace(/\s*\((?:pp?\.\s*(?:[0-9]{1,5}(?:\s*[-–]\s*[0-9]{1,5})?|[ivxl]{1,7}))\)\s*$/i, "")
              .replace(/^["\u201C]+|["\u201D]+$/g, "")
              .trim();

            if (inTakeaways) {
              // Spec §1.4: Takeaways NEVER enter atoms[]!
              if (cleanedQuote) {
                rawSource.takeaways.push({
                  slotNum: String(slotObj.num),
                  text: cleanedQuote,
                  pageLabels: loc.pageLabel ? [loc.pageLabel] : [],
                });
              }
            } else if (cleanedQuote) {
              let aiRationale = "";
              let userComment = "";
              let glossText = "";
              let isAiFirstPass = false;
              const quoteStartLine = j + 1;
              let endLine = j + 1;
              while (j + 1 < lines.length && /^>\s{2,}-\s+/.test(lines[j + 1])) {
                const sub = lines[j + 1].replace(/^>\s+-\s+/, "").trim();
                const aiSub = /^\*\[AI\]\s*([\s\S]*?)\*$/.exec(sub);
                const noteSub = /^\*Note:\*\s*([\s\S]*)$/.exec(sub) || /^\*Note:\s*([\s\S]*?)\*$/.exec(sub);
                const glossSub = /^\*?\[Gloss(?::\s*([^\]]+)|\])\s*([\s\S]*?)$/.exec(sub);
                if (aiSub) {
                  aiRationale = aiSub[1].trim();
                  isAiFirstPass = true;
                } else if (glossSub) {
                  glossText = String(glossSub[1] || glossSub[2] || "").replace(/\*+$/, "").trim();
                } else if (noteSub) {
                  userComment = noteSub[1].replace(/\*$/, "").trim();
                }
                j++;
                endLine = j + 1;
              }
              pushAtom({
                slotObj,
                verbatimQuote: cleanedQuote,
                gloss: glossText,
                rawLinksText: rawBullet,
                origin: "obsidian-tnt-callout",
                isAiFirstPass,
                aiRationale,
                userComment,
                pageLabel: loc.pageLabel,
                zoteroPdfUri: loc.zoteroPdfUri,
                zotflowUri: loc.zotflowUri,
                zoteroAnnotationKey: loc.zoteroAnnotationKey,
                zoteroAttachmentKey: loc.zoteroAttachmentKey,
                lineStart: quoteStartLine,
                lineEnd: endLine,
                existingBlockId,
              });
            }
          }
          j++;
        }
        i = j - 1;
        continue;
      }

      // 1c. ZotFlow callout blocks (> [!zotflow-highlight-#hex] ...)
      const zfM = /^>\s*\[!zotflow-(highlight|underline|note)-(#?[0-9a-f]{6})\][+-]?\s*(.*)$/i.exec(line);
      if (zfM) {
        const hex = validHex(zfM[2], "#64748B");
        const slotObj = matchColorToSlot(hex, "", slots) || { num: "custom", hex, name: hex, label: "" };
        const hdrLoc = extractInlineLocators(zfM[3]);
        const qParts = [];
        const cParts = [];
        let j = i + 1;
        let existingBlockId = "";
        while (j < lines.length && /^>/.test(lines[j]) && !/^>\s*\[!/.test(lines[j])) {
          const { blockId: bId, clean: cl } = stripTrailingBlockId(lines[j]);
          if (bId) existingBlockId = bId;
          const body = cl.replace(/^>\s?/, "");
          if (/^<!--\s*ZF_ANNO_/.test(body.trim())) {
            j++;
            continue;
          }
          if (/^>\s*/.test(body)) {
            const q = body.replace(/^>\s?/, "").trim();
            if (q) qParts.push(q);
          } else if (body.trim()) {
            cParts.push(body.trim());
          }
          j++;
        }
        const quoteTxt = stripTags(qParts.join(" ") || cParts.join(" "));
        const commentTxt = qParts.length ? stripTags(cParts.join(" ")) : "";
        pushAtom({
          slotObj,
          verbatimQuote: quoteTxt,
          origin: "obsidian-inline-span",
          isAiFirstPass: false,
          userComment: commentTxt,
          pageLabel: hdrLoc.pageLabel,
          zoteroPdfUri: hdrLoc.zoteroPdfUri,
          zotflowUri: hdrLoc.zotflowUri,
          zoteroAnnotationKey: hdrLoc.zoteroAnnotationKey,
          zoteroAttachmentKey: hdrLoc.zoteroAttachmentKey,
          lineStart: i + 1,
          lineEnd: j,
          existingBlockId,
        });
        i = j - 1;
      }
    }

    // ── Channel 2: Inline Zing, Manual Spans, & Zotero data-annotation Spans ──
    const excluded = computeExcludedIntervalsForInlineScan(src);
    const consumedInlineSpans = [];
    const isConsumed = (s, e) => consumedInlineSpans.some((r) => s >= r[0] && e <= r[1]);

    const handleInlineMatch = (m, kind, rawColorOrClass, rawAttrs, innerHtml) => {
      const start = m.index;
      const end = m.index + m[0].length;
      if (isOffsetInRanges(start, excluded) || isConsumed(start, end)) return;

      const ln = lineNumberAt(lineStarts, start);
      const fullLine = lines[ln - 1] || "";
      const { blockId: existingBlockId } = stripTrailingBlockId(fullLine);
      const isAi = /data-tnt-ai=["']1["']/i.test(rawAttrs || "");
      let aiRationale = "";
      const titleAttrM = /\btitle=["']([^"']+)["']/i.exec(rawAttrs || "");
      if (titleAttrM) {
        const tVal = unescapeHtml(titleAttrM[1]).trim();
        if (/^\[AI\]/i.test(tVal)) aiRationale = tVal.replace(/^\[AI\]\s*/i, "");
      }

      // Check Zotero/Bridge native data-annotation JSON
      let annMeta = null;
      const dataAnnM = /data-annotation=["']([^"']+)["']/i.exec(rawAttrs || "");
      if (dataAnnM) {
        try {
          annMeta = JSON.parse(decodeURIComponent(dataAnnM[1]));
        } catch (_) {
          try {
            annMeta = JSON.parse(unescapeHtml(dataAnnM[1]));
          } catch (__) {
            annMeta = null;
          }
        }
      }

      let slotObj = null;
      let colorHex = "";
      let anchorSubphrase = "";
      let emphasis = "base";
      let secondarySlotObj = null;
      if (annMeta) {
        if (annMeta.color) {
          colorHex = validHex(annMeta.color, "");
          slotObj = matchColorToSlot(colorHex, "", slots);
        }
        // Inspect inner colored spans inside ZotFlow/Zotero data-annotation quotes:
        // ignore Soft Gray dark-mode readable text (rgb(126,131,134)/#7E8386) and promote
        // explicit inner colored phrases as anchorSubphrase (or primary slot if annMeta.color was absent).
        const innerColorRe = /<span\b[^>]*style=["'](?:[^"']*[;\s])?color:\s*([^;"']+)[^"']*["'][^>]*>([\s\S]*?)<\/span>/gi;
        let icm;
        const innerColored = [];
        while ((icm = innerColorRe.exec(innerHtml)) !== null) {
          const irgba = parseColorRgba(icm[1]);
          if (!irgba) continue;
          const ichroma = Math.max(irgba.r, irgba.g, irgba.b) - Math.min(irgba.r, irgba.g, irgba.b);
          const itxt = stripTags(icm[2]);
          if (ichroma < 28 || !itxt || itxt.length < 3) continue;
          const islot = matchColorToSlot(irgba.hex, "", slots);
          if (islot) innerColored.push({ slot: islot, text: itxt, hex: irgba.hex });
        }
        if (!slotObj && innerColored.length) {
          // Pick longest colored inner phrase as primary slot when outer data-annotation omitted color
          innerColored.sort((a, b) => b.text.length - a.text.length);
          slotObj = innerColored[0].slot;
          colorHex = innerColored[0].hex;
        } else if (slotObj && innerColored.length) {
          const bestInner = innerColored.sort((a, b) => b.text.length - a.text.length)[0];
          anchorSubphrase = bestInner.text;
          emphasis = "anchor";
          if (String(bestInner.slot.num) !== String(slotObj.num)) {
            secondarySlotObj = bestInner.slot;
          }
        }
        if (!slotObj) {
          slotObj = slotByNum.get("1") || slots[0];
          colorHex = slotObj.hex;
        }
      } else if (kind === "mark") {
        slotObj = matchColorToSlot("", rawColorOrClass, slots);
        if (!slotObj) return;
      } else {
        const rgba = parseColorRgba(rawColorOrClass);
        slotObj = matchColorToSlot(rawColorOrClass, "", slots);
        // Reject DarkReader / Zotero dark-mode paste wrapper backgrounds & neutral dark-mode body text
        if (/var\(\s*--darkreader/i.test(String(rawColorOrClass || "")) || /var\(\s*--darkreader/i.test(String(rawAttrs || ""))) {
          return;
        }
        if (kind === "bg" && /(?:none|transparent|rgb\(\s*29\s*,\s*31\s*,\s*33\s*\)|#1d1f21|#181a1b)/i.test(String(rawColorOrClass || ""))) {
          return;
        }
        if (
          kind === "text" &&
          slotObj &&
          String(slotObj.num) === "8" &&
          /(?:background-color:\s*(?:none|rgb\(\s*29\s*,\s*31\s*,\s*33\s*\)|var\(\s*--darkreader))/i.test(fullLine)
        ) {
          return;
        }
        // Reject combined paste-noise spans carrying opaque neutral background-color + dark text color
        if (kind === "text" && /background-color\s*:\s*(?:rgb\(\s*25[0-5]\s*,\s*25[0-5]\s*,\s*25[0-5]\s*\)|#ffffff\b|white\b)/i.test(rawAttrs || "")) {
          return;
        }
        if (!isSemanticManualColor(rgba, kind, slotObj, { isAiSpan: isAi })) return;
        colorHex = rgba ? rgba.hex : "";
      }

      // Check for layered inner <u> colored underline
      if (kind === "mark" || kind === "bg") {
        const innerUM = /<u\b[^>]*style=["'][^"']*\x74ext-decoration-color:\s*([^;"']+)[^"']*["'][^>]*>([\s\S]*?)<\/u>/i.exec(
          innerHtml
        );
        if (innerUM) {
          anchorSubphrase = stripTags(innerUM[2]);
          emphasis = "anchor";
          const innerSlot = matchColorToSlot(innerUM[1], "", slots);
          if (innerSlot && slotObj && String(innerSlot.num) !== String(slotObj.num)) {
            secondarySlotObj = innerSlot;
          }
        }
      }

      let plainText = stripTags(innerHtml);
      // Native Zotero Desk `<span class="tzs-dot" style="color: #HEX;">●</span> **Slot** “Quote” ([p. 362](zotero://...))` bullet harvester
      if (plainText === "●" && /\btzs-dot\b/i.test(rawAttrs || "")) {
        const lineRest = src.slice(end).split("\n")[0] || "";
        const qMatch = /(?:\*\*[^*]+\*\*\s*)?["\u201C]([\s\S]+?)["\u201D]\s*(\(\[pp?\.\s*[^\]]+\]\(zotero:\/\/[^)]+\)\)[\s\S]*)?$/.exec(lineRest.trim());
        if (qMatch && qMatch[1] && qMatch[1].trim().length >= 8) {
          const zdQuote = qMatch[1].trim();
          const zdTail = qMatch[2] || lineRest;
          const zdLoc = extractInlineLocators(zdTail);
          const aiM = /\*\[AI\]\s*([\s\S]*?)\*/.exec(zdTail);
          const cmtM = !aiM ? /[\u2014\u2013\-]\s*\*([^*]+)\*/.exec(zdTail) : null;
          consumedInlineSpans.push([start, end]);
          pushAtom({
            slotObj: slotObj || { num: "custom", hex: colorHex || "#64748B", name: colorHex || "Custom", label: "" },
            verbatimQuote: zdQuote,
            origin: "obsidian-zotero-desk",
            isAiFirstPass: Boolean(aiM),
            aiRationale: aiM ? aiM[1].trim() : "",
            userComment: cmtM ? cmtM[1].trim() : "",
            pageLabel: zdLoc.pageLabel || "",
            zoteroAttachmentKey: zdLoc.zoteroAttachmentKey || "",
            zoteroAnnotationKey: zdLoc.zoteroAnnotationKey || "",
            zoteroPdfUri: zdLoc.zoteroPdfUri || "",
            lineStart: ln,
            lineEnd: ln,
            existingBlockId,
          });
        }
        return;
      }
      if (!plainText || plainText === "●" || (kind === "text" && plainText.length < 4)) return;

      const trailing = src.slice(end, Math.min(src.length, end + 280)).split("\n")[0];
      const loc = extractInlineLocators(innerHtml + " " + trailing);

      let zoteroAttachmentKey = loc.zoteroAttachmentKey;
      let zoteroAnnotationKey = loc.zoteroAnnotationKey;
      let pageLabel = loc.pageLabel;
      let rects = [];
      let zoteroPdfUri = loc.zoteroPdfUri;

      if (annMeta) {
        if (annMeta.annotationKey) zoteroAnnotationKey = String(annMeta.annotationKey);
        if (annMeta.pageLabel != null && String(annMeta.pageLabel).trim()) pageLabel = normalizeExtractedPageLabel(annMeta.pageLabel);
        else if (annMeta.citationItem && annMeta.citationItem.locator != null) pageLabel = normalizeExtractedPageLabel(annMeta.citationItem.locator);
        if (annMeta.position && Array.isArray(annMeta.position.rects)) rects = annMeta.position.rects;
        if (annMeta.citationItem && Array.isArray(annMeta.citationItem.uris) && annMeta.citationItem.uris[0]) {
          const parentM = /\/(users|groups)\/(\d+)\/items\/([A-Za-z0-9]{8})/i.exec(String(annMeta.citationItem.uris[0]));
          if (parentM) {
            if (!rawSource.zotero.parentKey) rawSource.zotero.parentKey = parentM[3].toUpperCase();
            if (!rawSource.zotero.libraryId || rawSource.zotero.libraryId === "0") {
              rawSource.zotero.libraryType = parentM[1].toLowerCase() === "groups" ? "groups" : "users";
              rawSource.zotero.libraryId = parentM[2];
              rawSource.zotero.libPath = parentM[1].toLowerCase() === "groups" ? `groups/${parentM[2]}` : "library";
            }
          }
        }
        if (annMeta.attachmentURI) {
          const attM = /\/items\/([A-Za-z0-9]+)/.exec(String(annMeta.attachmentURI));
          if (attM) zoteroAttachmentKey = attM[1];
          const grpM = /\/groups\/(\d+)\//.exec(String(annMeta.attachmentURI));
          const annLib = grpM ? `groups/${grpM[1]}` : libPath;
          if (zoteroAttachmentKey && !zoteroPdfUri) {
            const pIdx = annMeta.position && typeof annMeta.position.pageIndex === "number" ? annMeta.position.pageIndex + 1 : 1;
            zoteroPdfUri = `zotero://open-pdf/${annLib}/items/${zoteroAttachmentKey}?page=${pIdx}${
              zoteroAnnotationKey ? `&annotation=${zoteroAnnotationKey}` : ""
            }`;
          }
        }
      }

      consumedInlineSpans.push([start, end]);
      pushAtom({
        slotObj: slotObj || { num: "custom", hex: colorHex || "#64748B", name: colorHex || "Custom", label: "" },
        secondarySlotObj,
        verbatimQuote: plainText,
        anchorSubphrase,
        emphasis,
        origin: annMeta ? "zotero-pdf-annotation" : "obsidian-inline-span",
        isAiFirstPass: isAi,
        aiRationale,
        pageLabel,
        zoteroPdfUri,
        zotflowUri: loc.zotflowUri,
        zoteroAnnotationKey,
        zoteroAttachmentKey,
        rects,
        lineStart: ln,
        lineEnd: lineNumberAt(lineStarts, end),
        existingBlockId,
      });
    };

    // Pass 2.1: Tag-depth-balanced outer data-annotation spans (supports nested Note-Taker colored <span> tags)
    {
      const openRe = /<span\b([^>]*data-annotation=["'][^"']+["'][^>]*)>/gi;
      const tagTokenRe = /<span\b[^>]*>|<\/span>/gi;
      let om;
      while ((om = openRe.exec(src)) !== null) {
        const attrs = om[1] || "";
        if (!/class=["'][^"']*(?:highlight|underline)[^"']*["']/i.test(attrs)) continue;
        const start = om.index;
        const innerStart = start + om[0].length;
        const scanLimit = Math.min(src.length, innerStart + 24000);
        tagTokenRe.lastIndex = innerStart;
        let depth = 1;
        let closeStart = -1;
        let closeEnd = -1;
        let tm;
        while ((tm = tagTokenRe.exec(src)) !== null) {
          if (tm.index >= scanLimit) break;
          if (tm[0].startsWith("</")) {
            depth--;
            if (depth === 0) {
              closeStart = tm.index;
              closeEnd = tm.index + tm[0].length;
              break;
            }
          } else {
            depth++;
          }
        }
        if (closeStart < 0) continue;
        const fullMatch = src.slice(start, closeEnd);
        const innerHtml = src.slice(innerStart, closeStart);
        const syntheticMatch = [fullMatch];
        syntheticMatch.index = start;
        handleInlineMatch(syntheticMatch, "zotero-span", "", attrs, innerHtml);
        openRe.lastIndex = closeEnd;
      }
    }
    // Pass 2.2: <mark class="hl-...">
    {
      const re = /<mark\b[^>]*class=["']([^"']+)["']([^>]*)>([\s\S]*?)<\/mark>/gi;
      let m;
      while ((m = re.exec(src)) !== null) handleInlineMatch(m, "mark", m[1], m[2], m[3]);
    }
    // Pass 2.3: <span style="...background-color:...">
    {
      const re = /<span\b([^>]*style=["'][^"']*background-color:\s*([^;"']+)[^"']*["'][^>]*)>([\s\S]*?)<\/span>/gi;
      let m;
      while ((m = re.exec(src)) !== null) handleInlineMatch(m, "bg", m[2], m[1], m[3]);
    }
    // Pass 2.4: <span style="...color:..."> (not background-color)
    {
      const re = /<span\b([^>]*style=["'](?:[^"']*[;\s])?color:\s*([^;"']+)[^"']*["'][^>]*)>([\s\S]*?)<\/span>/gi;
      let m;
      while ((m = re.exec(src)) !== null) {
        if (/background-color:/i.test(m[1])) continue;
        handleInlineMatch(m, "text", m[2], m[1], m[3]);
      }
    }
    // Pass 2.5: standalone <u> colored underline
    {
      const re = /<u\b([^>]*style=["'][^"']*\x74ext-decoration-color:\s*([^;"']+)[^"']*["'][^>]*)>([\s\S]*?)<\/u>/gi;
      let m;
      while ((m = re.exec(src)) !== null) handleInlineMatch(m, "underline", m[2], m[1], m[3]);
    }

    // Attach pending [!tnt-objective] links onto atoms matching cited pageLabel (or all if unpaged)
    for (const obj of pendingObjectives) {
      const pageSet = new Set(obj.pages.map((p) => String(p).toLowerCase()));
      const tag = `${obj.profileId}::${obj.lensName}`;
      const matchedAtoms = pageSet.size
        ? atoms.filter((a) => a.pageLabel && pageSet.has(String(a.pageLabel).toLowerCase()))
        : [];
      const targets = matchedAtoms.length ? matchedAtoms : atoms.slice(0, 2);
      for (const a of targets) {
        if (!a.objectiveTags.includes(tag)) a.objectiveTags.push(tag);
        if (!a.objectiveLinks.some((ol) => ol.profileId === obj.profileId && ol.lensName === obj.lensName)) {
          a.objectiveLinks.push({
            profileId: obj.profileId,
            projectTitle: obj.projectTitle,
            lensName: obj.lensName,
            synthesisClaim: obj.synthesisClaim,
          });
        }
      }
    }

    return { source: rawSource, atoms, objectivesFound: pendingObjectives };
  }

  // Channel 3a: _Triage_Reports/ & Zotero #triage-report HTML
  function extractTaggedJsonBlock(rawText, schemaTags) {
    const s = String(rawText || "");
    const tags = Array.isArray(schemaTags) ? schemaTags : [schemaTags];
    // Support both ```json and tagged info strings like ```json tpt-methodology-pack-v1
    const fenceRe = /```[^\n]*\r?\n([\s\S]*?)```/gi;
    let m;
    while ((m = fenceRe.exec(s)) !== null) {
      const body = String(m[1] || "").trim();
      if (!body.startsWith("{")) continue;
      try {
        const obj = JSON.parse(body);
        if (obj && typeof obj === "object" && (!tags.length || tags.includes(obj.schema) || obj.palette || obj.objectives || obj.objective || obj.slots)) {
          return obj;
        }
      } catch (_) {}
    }
    const preRe = /<pre[^>]*>\s*<code[^>]*>([\s\S]*?)<\/code>\s*<\/pre>/gi;
    while ((m = preRe.exec(s)) !== null) {
      try {
        const obj = JSON.parse(unescapeHtml(m[1]));
        if (obj && typeof obj === "object") return obj;
      } catch (_) {}
    }
    return null;
  }

  function harvestTriageReportMeta(rawText, meta = {}) {
    const src = String(rawText || "");
    const { fm } = parseYamlFrontmatter(src);
    const isBatchMd = fm.tpt_schema === "tpt-batch-report-v1" || /Full Triage Run Report/i.test(src);
    if (!isBatchMd) return { isReport: false, path: meta.path || "", scope: "", pack: null, sourceHealth: [] };

    const packObj = extractTaggedJsonBlock(src, ["tpt-methodology-pack-v1", "research-objective-v1", "tnt-palette-v1"]);
    const sourceHealth = [];
    const seenTitles = new Set();

    // Parse 4..8 column Per-PDF / Per-Note Self-Audit tables (handles both compact 4-col and full 7-col 1.8+/1.9+ reports)
    const reportLines = src.replace(/\r\n?/g, "\n").split("\n");
    let inPaperTable = false;
    for (const rawLine of reportLines) {
      const ln = rawLine.trim();
      if (!ln.startsWith("|")) {
        if (inPaperTable && ln.length > 0) inPaperTable = false;
        continue;
      }
      const splitTableCells = (rowStr) => {
        const inner = rowStr.replace(/^\|/, "").replace(/\|$/, "");
        const out = [];
        let cur = "";
        let wikiDepth = 0;
        for (let ci = 0; ci < inner.length; ci++) {
          const ch = inner[ci];
          const next = inner[ci + 1];
          if (ch === "[" && next === "[") {
            wikiDepth++;
            cur += "[[";
            ci++;
            continue;
          }
          if (ch === "]" && next === "]" && wikiDepth > 0) {
            wikiDepth--;
            cur += "]]";
            ci++;
            continue;
          }
          if (ch === "\\" && next === "|") {
            cur += "|";
            ci++;
            continue;
          }
          if (ch === "|" && wikiDepth === 0) {
            out.push(cur.trim());
            cur = "";
            continue;
          }
          cur += ch;
        }
        out.push(cur.trim());
        return out;
      };
      const cells = splitTableCells(ln);
      if (cells.length < 4) continue;
      // Header detection
      const h0 = stripTags(cells[0]);
      if (/^(?:paper|source|item|document|note)$/i.test(h0)) {
        inPaperTable = true;
        continue;
      }
      if (/^(?:slot|parameter|metric|tier|category)$/i.test(h0)) {
        inPaperTable = false;
        continue;
      }
      // Separator row (| :--- | :---: |)
      if (cells.every((c) => /^[:\-—\s]+$/.test(c))) continue;
      // Only accept rows inside a Paper/Source table, or standalone audit rows carrying Verified/Drop counts (X / Y)
      const lastCell = cells[cells.length - 1] || "";
      const hasVerifiedDropCol = cells.slice(1, -1).some((c) => /\d+\s*\/\s*\d+/.test(c));
      const looksLikeAuditRow =
        inPaperTable ||
        (hasVerifiedDropCol && /(?:healthy|warn|error|skipped|check|spans|✅|⚠️|❌|⏭)/i.test(lastCell));
      if (!looksLikeAuditRow) continue;
      if (/^`?(?:[1-9]|soft)`?$/i.test(h0)) continue;

      const rawFirst = cells[0];
      let linkTarget = "";
      const wikiM = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/.exec(rawFirst);
      const mdLinkM = /\[([^\]]+)\]\(([^)]+)\)/.exec(rawFirst);
      let titleRaw = stripTags(rawFirst);
      if (wikiM) {
        linkTarget = wikiM[1].trim();
        titleRaw = (wikiM[2] || wikiM[1]).trim();
      } else if (mdLinkM) {
        titleRaw = stripTags(mdLinkM[1]);
        linkTarget = decodeURIComponent(mdLinkM[2].trim());
      }
      titleRaw = titleRaw.replace(/^\*\*|\*\*$/g, "").trim();
      if (!titleRaw || seenTitles.has(titleRaw.toLowerCase())) continue;
      seenTitles.add(titleRaw.toLowerCase());

      // Find Body Cov % cell (prefer column containing X/Y (Z%) after Verified/Drop)
      let bodyCoveragePct = null;
      for (let ci = 1; ci < cells.length - 1; ci++) {
        const cTxt = cells[ci];
        if (ci >= 2 && /\d+\s*\/\s*\d+\s*\((\d+(?:\.\d+)?)%\)/.test(cTxt)) {
          bodyCoveragePct = Number(RegExp.$1);
        }
      }
      if (bodyCoveragePct == null) {
        const covM = /(\d+(?:\.\d+)?)%/.exec(cells[Math.min(3, cells.length - 2)] || "");
        if (covM) bodyCoveragePct = Number(covM[1]);
      }

      const statusTxt = lastCell.toLowerCase();
      const auditHealth =
        statusTxt.includes("error") || lastCell.includes("❌")
          ? "error"
          : statusTxt.includes("warn") || lastCell.includes("⚠️") || /\bcheck\b/.test(statusTxt)
          ? "warn"
          : statusTxt.includes("skipped") || lastCell.includes("⏭")
          ? "skipped"
          : "healthy";

      sourceHealth.push({
        title: titleRaw,
        linkTarget,
        bodyCoveragePct,
        auditHealth,
        reportPath: meta.path || "",
      });
    }

    return {
      isReport: true,
      path: String(meta.path || ""),
      scope: String(fm.scope || ""),
      pack: packObj,
      sourceHealth,
    };
  }

  // Channel 3b: .excalidraw.md Visual Books
  function harvestVisualBookHeader(rawText, meta = {}, opts = {}) {
    const src = String(rawText || "").replace(/\r\n?/g, "\n");
    const { fm } = parseYamlFrontmatter(src);
    const pathStr = String(meta.path || "");
    if (!fm.tpt_visual_book && !/\.excalidraw\.md$/i.test(pathStr)) {
      return { isVisualBook: false, path: pathStr, linkMeta: null, fallbackAtoms: [] };
    }
    const slots = resolveSlotsList(opts.taxonomy);
    const zoteroKey = String(fm.zotero_key || fm["zotero-key"] || "").trim().toUpperCase();
    const citekey = String(fm.citekey || "").replace(/^@/, "").trim();
    const sourceNote = String(fm.source_note || "").trim();
    const title = String(fm.title || pathStr.split("/").pop().replace(/\.excalidraw\.md$/i, "").replace(/^VS\s*[\u2014\-–]\s*/i, "")).trim();

    // Parse ## Element Links
    const elemLinks = new Map();
    const linksSec = /## Element Links\n([\s\S]*?)(?:\n%%|\n## |$)/.exec(src);
    if (linksSec) {
      for (const ln of linksSec[1].split("\n")) {
        const lm = /^([A-Za-z0-9_-]+):\s*(.+)$/.exec(ln.trim());
        if (lm) elemLinks.set(lm[1], lm[2].trim());
      }
    }

    // Parse ## Text Elements as 0-atom fallback only
    const fallbackAtoms = [];
    const textSec = /## Text Elements\n([\s\S]*?)(?:\n## Element Links|\n%%|$)/.exec(src);
    if (textSec) {
      const blocks = textSec[1].split(/\n\n+/);
      for (const blk of blocks) {
        const bm = /^([\s\S]+?)\s+\^([A-Za-z0-9_-]+)\s*$/.exec(blk.trim());
        if (!bm) continue;
        const txt = bm[1].trim();
        const elId = bm[2];
        const quoteM = /^[\u201C"]([\s\S]{16,})[\u201D"]/.exec(txt);
        if (!quoteM) continue;
        const cleanQ = quoteM[1].replace(/\s+/g, " ").trim();
        const link = elemLinks.get(elId) || "";
        const loc = extractInlineLocators(txt + " " + link);
        fallbackAtoms.push({
          schema: "tct-atom-v1",
          slotNum: "1",
          secondarySlotNum: "",
          slotHex: slots[0].hex,
          slotName: slots[0].name,
          slotRole: slots[0].label,
          verbatimQuote: cleanQ,
          normQuoteKey: normalizeKey(cleanQ),
          anchorSubphrase: "",
          emphasis: "base",
          origin: "visual-book-fallback",
          isAiFirstPass: true,
          originsMerged: ["visual-book-fallback"],
          aiRationale: "",
          userComment: "",
          attributionClass: "author-primary-claim",
          qualifyingAtomIds: [],
          pageLabel: loc.pageLabel,
          locator: {
            pageIndex: loc.pageLabel && /^\d+$/.test(loc.pageLabel) ? Number(loc.pageLabel) - 1 : null,
            pageLabel: loc.pageLabel,
            zoteroAnnotationKey: loc.zoteroAnnotationKey,
            zoteroAttachmentKey: loc.zoteroAttachmentKey,
            sortIndex: "",
            rects: [],
            notePath: pathStr,
            lineStart: 1,
            lineEnd: 1,
            heading: "Visual Book",
            blockId: elId,
            blockIdPersisted: true,
          },
          backlinks: {
            zoteroPdfUri: loc.zoteroPdfUri,
            zotflowUri: loc.zotflowUri,
            obsidianWiki: `[[${pathStr.replace(/\.md$/i, "")}#^${elId}]]`,
            obsidianLineUri: "",
            allObsidianWikis: [`[[${pathStr.replace(/\.md$/i, "")}#^${elId}]]`],
            zoteroSelectUri: zoteroKey ? `zotero://select/library/items/${zoteroKey}` : "",
          },
          objectiveTags: [],
          objectiveLinks: [],
        });
      }
    }

    return {
      isVisualBook: true,
      path: pathStr,
      linkMeta: { zoteroKey, citekey, sourceNote, title },
      fallbackAtoms,
    };
  }

  // Parse Zotero Summary Note HTML (<div data-schema-version="9">) or ProseMirror colored child note
  function harvestZoteroChildNoteHtml(html, sourceCtx, slots) {
    const raw = String(html || "");
    const takeaways = [];
    const objectiveLinks = [];
    const atoms = [];

    const isAiSummary = /data-schema-version=["']9["']|AI Taxonomy Summary/i.test(raw);
    if (isAiSummary) {
      // Extract Takeaways without adding them to atoms[]
      const twRe = /<li[^>]*>\s*(?:<p[^>]*>)?\s*<strong>\s*Takeaway:?\s*<\/strong>\s*([\s\S]*?)(?:<\/p>)?\s*<\/li>/gi;
      let m;
      while ((m = twRe.exec(raw)) !== null) {
        const txt = stripTags(m[1]).trim();
        if (txt) takeaways.push({ slotNum: "4", text: txt, pageLabels: [] });
      }
      // Extract Why It Matters objectives
      const objSec = /Why It Matters[\s\S]*?<ul[^>]*>([\s\S]*?)<\/ul>/i.exec(raw);
      if (objSec) {
        const liRe = /<li[^>]*>([\s\S]*?)<\/li>/gi;
        while ((m = liRe.exec(objSec[1])) !== null) {
          const lm = /<strong>([^<:]+?):?<\/strong>:?\s*([\s\S]*)$/i.exec(m[1]);
          if (lm) {
            const lensName = stripTags(lm[1]);
            const claim = stripTags(lm[2]);
            const pages = [];
            const pRe = /\bp\.?\s*([0-9]{1,5})/gi;
            let pm;
            while ((pm = pRe.exec(claim)) !== null) pages.push(pm[1]);
            objectiveLinks.push({
              profileId: hashId("prof", "zotero-objective"),
              projectTitle: "Research Objective",
              lensName,
              synthesisClaim: claim,
              pages,
            });
          }
        }
      }
      return { takeaways, objectiveLinks, atoms };
    }

    // Non-summary Zotero child note: harvest colored ProseMirror spans/underlines
    const spanRe = /<(span|u)\b[^>]*style=["'][^"']*(?:(background-color|\x74ext-decoration-color|color)\s*:\s*([^;"']+))[^"']*["'][^>]*>([\s\S]*?)<\/\1>/gi;
    let m;
    while ((m = spanRe.exec(raw)) !== null) {
      const prop = m[2].toLowerCase();
      const rawColor = m[3];
      const text = stripTags(m[4]);
      if (!text || text.length < 4 || text === "●") continue;
      const rgba = parseColorRgba(rawColor);
      const slotObj = matchColorToSlot(rawColor, "", slots);
      const kind = prop === "background-color" ? "bg" : prop === "text-" + "decoration-color" ? "underline" : "text";
      if (!isSemanticManualColor(rgba, kind, slotObj)) continue;
      const loc = extractInlineLocators(m[0]);
      const sl = slotObj || { num: "custom", hex: (rgba && rgba.hex) || "#64748B", name: "Custom", label: "" };
      atoms.push({
        schema: "tct-atom-v1",
        slotNum: String(sl.num),
        secondarySlotNum: "",
        slotHex: validHex(sl.hex, "#64748B"),
        slotName: sl.name,
        slotRole: sl.label,
        verbatimQuote: text,
        normQuoteKey: normalizeKey(text),
        anchorSubphrase: "",
        emphasis: kind === "underline" ? "anchor" : "base",
        origin: "zotero-child-note-inline",
        isAiFirstPass: false,
        originsMerged: ["zotero-child-note-inline"],
        aiRationale: "",
        userComment: "",
        attributionClass: "author-primary-claim",
        qualifyingAtomIds: [],
        pageLabel: loc.pageLabel,
        locator: {
          pageIndex: loc.pageLabel && /^\d+$/.test(loc.pageLabel) ? Number(loc.pageLabel) - 1 : null,
          pageLabel: loc.pageLabel,
          zoteroAnnotationKey: loc.zoteroAnnotationKey,
          zoteroAttachmentKey: loc.zoteroAttachmentKey,
          sortIndex: "",
          rects: [],
          notePath: "",
          lineStart: 0,
          lineEnd: 0,
          heading: "",
          blockId: "",
          blockIdPersisted: false,
        },
        backlinks: {
          zoteroPdfUri: loc.zoteroPdfUri,
          zotflowUri: loc.zotflowUri,
          obsidianWiki: "",
          obsidianLineUri: "",
          allObsidianWikis: [],
          zoteroSelectUri: sourceCtx.selectUri || "",
        },
        objectiveTags: [],
        objectiveLinks: [],
      });
    }
    return { takeaways, objectiveLinks, atoms };
  }

  function extractCitekeyFromZoteroItem(item) {
    const d = (item && item.data) || item || {};
    if (d.citationKey && String(d.citationKey).trim()) return String(d.citationKey).trim();
    const extra = String(d.extra || "");
    const m = /^Citation Key:\s*(\S+)/im.exec(extra);
    return m ? m[1].trim() : "";
  }

  function extractRelationsKeys(item) {
    const d = (item && item.data) || item || {};
    const rels = (d.relations && d.relations["dc:relation"]) || [];
    const arr = Array.isArray(rels) ? rels : typeof rels === "string" ? [rels] : [];
    const out = [];
    for (const r of arr) {
      const m = /\/items\/([A-Za-z0-9]{8})/.exec(String(r));
      if (m) out.push(m[1].toUpperCase());
    }
    return out;
  }

  // Normalize ZotFlow IndexedDB records: ZotFlow nests Zotero payloads under `record.raw.data`,
  // while unit tests or legacy snapshots may supply flat item records.
  function unwrapZotFlowRecord(raw) {
    if (!raw || typeof raw !== "object") return null;
    const d = (raw.raw && raw.raw.data) || raw.data || null;
    if (!d || typeof d !== "object") return raw;
    return Object.assign({}, d, {
      libraryID: raw.libraryID != null ? raw.libraryID : d.libraryID,
      groupID: raw.groupID != null ? raw.groupID : d.groupID,
      key: raw.key || d.key,
      itemKey: raw.itemKey || d.itemKey || raw.key || d.key,
      parentItem: raw.parentItem != null ? raw.parentItem : d.parentItem,
      itemType: raw.itemType || d.itemType,
      trashed: raw.trashed != null ? raw.trashed : d.trashed,
      deleted: raw.deleted != null ? raw.deleted : d.deleted,
    });
  }

  // Channel 4: ZotFlow zotflow-dev IndexedDB normalized records
  function harvestZotFlowRecords(records = {}, opts = {}) {
    const slots = resolveSlotsList(opts.taxonomy);
    const rawItems = Array.isArray(records) ? records : Array.isArray(records.items) ? records.items : [];
    const items = rawItems.map(unwrapZotFlowRecord).filter(Boolean);
    const libraries = Array.isArray(records.libraries) ? records.libraries : [];
    const libById = new Map();
    for (const lib of libraries) {
      if (!lib) continue;
      const id = String(lib.libraryID != null ? lib.libraryID : lib.id != null ? lib.id : "");
      if (id) libById.set(id, lib);
    }

    const resolveLibPath = (libID, record) => {
      const lib = libById.get(String(libID));
      if (lib && (lib.libraryType === "group" || lib.type === "group") && (lib.groupID || lib.id)) {
        return { libraryType: "groups", libPath: `groups/${lib.groupID || lib.id}` };
      }
      if (record && record.groupID) {
        return { libraryType: "groups", libPath: `groups/${record.groupID}` };
      }
      return { libraryType: "users", libPath: "library" };
    };

    const byKey = new Map();
    for (const it of items) {
      if (!it || it.trashed === 1 || it.deleted) continue;
      const k = String(it.key || it.itemKey || "").toUpperCase();
      if (k) byKey.set(`${it.libraryID != null ? it.libraryID : 1}:${k}`, it);
    }

    const sourceMap = new Map();
    const atomsByParent = new Map();

    const ensureParentSource = (libID, parentKey, rec) => {
      const mapKey = `${libID}:${parentKey}`;
      if (sourceMap.has(mapKey)) return sourceMap.get(mapKey);
      const parentRec = byKey.get(mapKey) || rec || {};
      const { libraryType, libPath } = resolveLibPath(libID, parentRec);
      const citekey = extractCitekeyFromZoteroItem(parentRec);
      const doi = normalizeDoi(parentRec.DOI || parentRec.doi || "");
      const title = String(parentRec.title || parentRec.filename || parentKey).trim();
      const year = parseYearLoose(parentRec.date || parentRec.year || citekey);
      const creators = Array.isArray(parentRec.creators) ? parentRec.creators : [];
      const authors = parseAuthorsList(creators);
      const venue = String(parentRec.publicationTitle || parentRec.proceedingsTitle || parentRec.bookTitle || "").trim();
      const relKeys = extractRelationsKeys(parentRec);
      const parentTags = Array.isArray(parentRec.tags)
        ? parentRec.tags
            .map((t) => String(typeof t === "string" ? t : (t && t.tag) || "").trim())
            .filter(Boolean)
        : [];
      const src = {
        doi,
        citekey,
        title,
        authors,
        year,
        venue,
        tags: parentTags,
        pubStage: inferPubStage(venue, doi),
        zotero: {
          libraryType,
          libraryId: String(libID || "0"),
          libPath,
          parentKey,
          pdfAttachmentKeys: [],
          summaryNoteKeys: [],
        },
        obsidian: { primaryNotePath: "", allNotePaths: [], visualBookPaths: [], triageReportPaths: [] },
        citedReferences: { dois: [], citekeys: [], zoteroKeys: relKeys, authorYearKeys: [] },
        takeaways: [],
        auditHealth: "healthy",
      };
      sourceMap.set(mapKey, src);
      atomsByParent.set(mapKey, []);
      return src;
    };

    // First register all regular parent items & attachments
    const attachmentToParent = new Map();
    for (const it of items) {
      if (!it || it.trashed === 1 || it.deleted) continue;
      const libID = it.libraryID != null ? it.libraryID : 1;
      const key = String(it.key || it.itemKey || "").toUpperCase();
      if (!key) continue;
      if (it.itemType === "attachment") {
        const pKey = String(it.parentItem || key).toUpperCase();
        attachmentToParent.set(`${libID}:${key}`, pKey);
        const src = ensureParentSource(libID, pKey, byKey.get(`${libID}:${pKey}`) || it);
        if (!src.zotero.pdfAttachmentKeys.includes(key)) src.zotero.pdfAttachmentKeys.push(key);
      } else if (it.itemType !== "annotation" && it.itemType !== "note") {
        ensureParentSource(libID, key, it);
      }
    }

    // Harvest annotations & child notes
    for (const it of items) {
      if (!it || it.trashed === 1 || it.deleted) continue;
      const libID = it.libraryID != null ? it.libraryID : 1;
      const key = String(it.key || it.itemKey || "").toUpperCase();
      if (!key) continue;

      if (it.itemType === "annotation") {
        const annType = String(it.annotationType || "highlight").toLowerCase();
        if (!["highlight", "underline", "note", "image"].includes(annType)) continue;
        const attKey = String(it.parentItem || "").toUpperCase();
        const pKey = attachmentToParent.get(`${libID}:${attKey}`) || attKey || key;
        const src = ensureParentSource(libID, pKey, byKey.get(`${libID}:${pKey}`));
        if (attKey && !src.zotero.pdfAttachmentKeys.includes(attKey)) {
          src.zotero.pdfAttachmentKeys.push(attKey);
        }
        const rawText = String(it.annotationText || "").trim();
        const rawComment = String(it.annotationComment || "").trim();
        const quote = rawText || ((annType === "note" || annType === "image") ? rawComment : "");
        if (!quote || quote.length < 4) continue;

        let posObj = it.annotationPosition;
        if (typeof posObj === "string") {
          try { posObj = JSON.parse(posObj); } catch (_) { posObj = {}; }
        }
        posObj = posObj && typeof posObj === "object" ? posObj : {};
        const pageIndex = typeof posObj.pageIndex === "number" ? posObj.pageIndex : 0;
        const pageLabel = normalizeExtractedPageLabel(it.annotationPageLabel != null ? it.annotationPageLabel : pageIndex + 1);
        const rects = Array.isArray(posObj.rects) ? posObj.rects : [];
        const color = validHex(it.annotationColor, "#FFD400");
        const slotObj = matchColorToSlot(color, "", slots) || { num: "custom", hex: color, name: color, label: "" };
        const tags = Array.isArray(it.tags) ? it.tags.map((t) => (typeof t === "string" ? t : t && t.tag) || "") : [];
        const isAi = tags.some((t) => /^#?ai-first-pass$/i.test(t)) || /^\[AI\]/i.test(rawComment);
        const aiRationale = isAi ? rawComment.replace(/^\[AI\]\s*/i, "").trim() : "";
        const userComment = isAi ? "" : (rawText ? rawComment : "");

        const zoteroPdfUri = attKey
          ? `zotero://open-pdf/${src.zotero.libPath}/items/${attKey}?page=${pageIndex + 1}&annotation=${key}`
          : "";
        const zotflowUri = `obsidian://zotflow?type=open-annotation&libraryID=${encodeURIComponent(String(libID))}&key=${encodeURIComponent(key)}`;

        atomsByParent.get(`${libID}:${pKey}`).push({
          schema: "tct-atom-v1",
          slotNum: String(slotObj.num),
          secondarySlotNum: "",
          slotHex: validHex(slotObj.hex, color),
          slotName: slotObj.name,
          slotRole: slotObj.label,
          verbatimQuote: quote,
          normQuoteKey: normalizeKey(quote),
          anchorSubphrase: "",
          emphasis: annType === "underline" ? "anchor" : "base",
          origin: "zotero-pdf-annotation",
          isAiFirstPass: isAi,
          originsMerged: ["zotero-pdf-annotation"],
          aiRationale,
          userComment,
          comment: rawComment,
          attributionClass: "author-primary-claim",
          qualifyingAtomIds: [],
          pageLabel,
          locator: {
            pageIndex,
            pageLabel,
            zoteroAnnotationKey: key,
            zoteroAttachmentKey: attKey,
            sortIndex: String(it.annotationSortIndex || ""),
            rects,
            notePath: "",
            lineStart: 0,
            lineEnd: 0,
            heading: "",
            blockId: "",
            blockIdPersisted: false,
          },
          backlinks: {
            zoteroPdfUri,
            zotflowUri,
            obsidianWiki: "",
            obsidianLineUri: "",
            allObsidianWikis: [],
            zoteroSelectUri: `zotero://select/${src.zotero.libPath}/items/${pKey}`,
          },
          objectiveTags: [],
          objectiveLinks: [],
        });
      } else if (it.itemType === "note") {
        const pKey = String(it.parentItem || "").toUpperCase();
        if (!pKey) continue;
        const src = ensureParentSource(libID, pKey, byKey.get(`${libID}:${pKey}`));
        const res = harvestZoteroChildNoteHtml(
          it.note || "",
          { selectUri: `zotero://select/${src.zotero.libPath}/items/${pKey}` },
          slots
        );
        if (res.takeaways.length || res.objectiveLinks.length) {
          if (!src.zotero.summaryNoteKeys.includes(key)) src.zotero.summaryNoteKeys.push(key);
        }
        src.takeaways.push(...res.takeaways);
        const list = atomsByParent.get(`${libID}:${pKey}`);
        list.push(...res.atoms);
        for (const ol of res.objectiveLinks) {
          const pSet = new Set(ol.pages.map((p) => String(p).toLowerCase()));
          const targets = pSet.size ? list.filter((a) => pSet.has(String(a.pageLabel).toLowerCase())) : list.slice(0, 2);
          for (const a of targets) {
            const tag = `${ol.profileId}::${ol.lensName}`;
            if (!a.objectiveTags.includes(tag)) a.objectiveTags.push(tag);
            a.objectiveLinks.push({
              profileId: ol.profileId,
              projectTitle: ol.projectTitle,
              lensName: ol.lensName,
              synthesisClaim: ol.synthesisClaim,
            });
          }
        }
      }
    }

    const out = [];
    for (const [k, src] of sourceMap.entries()) {
      out.push({ source: src, atoms: atomsByParent.get(k) || [] });
    }
    return out;
  }

  // Channel 5: Zotero 7 Local API (http://localhost:23119) & XPCOM records
  function harvestZoteroApiRecords(apiItems = [], opts = {}) {
    const flat = [];
    for (const entry of Array.isArray(apiItems) ? apiItems : []) {
      if (!entry) continue;
      const d = entry.data && typeof entry.data === "object" ? entry.data : entry;
      const lib = entry.library || {};
      const libType = lib.type === "group" ? "group" : "user";
      const libID = lib.id != null ? lib.id : (d.libraryID != null ? d.libraryID : 0);
      flat.push(
        Object.assign({}, d, {
          key: d.key || entry.key,
          libraryID: libID,
          groupID: libType === "group" ? libID : undefined,
          trashed: d.deleted ? 1 : 0,
        })
      );
    }
    const libraries = [];
    const seenLib = new Set();
    for (const f of flat) {
      if (f.groupID && !seenLib.has(String(f.groupID))) {
        seenLib.add(String(f.groupID));
        libraries.push({ libraryID: f.groupID, libraryType: "group", groupID: f.groupID });
      }
    }
    return harvestZotFlowRecords({ items: flat, libraries }, opts);
  }

  // ── Tier 1 Source Resolution & Guard 4a Work-Lineage Collapsing ───────────

  function computePrimarySourceKey(rawSrc) {
    if (rawSrc.doi) return { type: "doi", key: `doi:${rawSrc.doi}` };
    if (rawSrc.zotero && rawSrc.zotero.parentKey) {
      return {
        type: "zotero",
        key: `zot:${rawSrc.zotero.libPath || "library"}:${rawSrc.zotero.parentKey.toUpperCase()}`,
      };
    }
    if (rawSrc.citekey) return { type: "citekey", key: `ck:${rawSrc.citekey.toLowerCase()}` };
    const tNorm = normalizeTitleKey(rawSrc.title).slice(0, 64) || "untitled";
    const lead = rawSrc.authors && rawSrc.authors[0] ? normalizeSurname(rawSrc.authors[0].family) : "anon";
    return { type: "tay", key: `tay:${tNorm}|${lead}|${rawSrc.year || "nd"}` };
  }

  function mergeSourceRecords(dst, inc) {
    if (!dst.doi && inc.doi) dst.doi = inc.doi;
    if (!dst.citekey && inc.citekey) dst.citekey = inc.citekey;
    if ((!dst.title || dst.title === dst.citekey) && inc.title) dst.title = inc.title;
    if ((!dst.authors || !dst.authors.length) && inc.authors && inc.authors.length) dst.authors = inc.authors.slice();
    if (!dst.year && inc.year) dst.year = inc.year;
    if (!dst.venue && inc.venue) dst.venue = inc.venue;
    const stageRank = { published: 3, conference: 2, preprint: 1 };
    if ((stageRank[inc.pubStage] || 0) > (stageRank[dst.pubStage] || 0)) {
      dst.pubStage = inc.pubStage;
    }
    // Zotero metadata merge
    if (inc.zotero) {
      if (!dst.zotero.parentKey && inc.zotero.parentKey) {
        dst.zotero.parentKey = inc.zotero.parentKey;
        dst.zotero.libraryType = inc.zotero.libraryType || dst.zotero.libraryType;
        dst.zotero.libraryId = inc.zotero.libraryId || dst.zotero.libraryId;
        dst.zotero.libPath = inc.zotero.libPath || dst.zotero.libPath;
      }
      for (const k of inc.zotero.pdfAttachmentKeys || []) {
        if (k && !dst.zotero.pdfAttachmentKeys.includes(k)) dst.zotero.pdfAttachmentKeys.push(k);
      }
      for (const k of inc.zotero.summaryNoteKeys || []) {
        if (k && !dst.zotero.summaryNoteKeys.includes(k)) dst.zotero.summaryNoteKeys.push(k);
      }
    }
    // Obsidian paths merge
    if (inc.obsidian) {
      if (!dst.obsidian.primaryNotePath && inc.obsidian.primaryNotePath) {
        dst.obsidian.primaryNotePath = inc.obsidian.primaryNotePath;
      }
      for (const p of inc.obsidian.allNotePaths || []) {
        if (p && !dst.obsidian.allNotePaths.includes(p)) dst.obsidian.allNotePaths.push(p);
      }
      for (const p of inc.obsidian.visualBookPaths || []) {
        if (p && !dst.obsidian.visualBookPaths.includes(p)) dst.obsidian.visualBookPaths.push(p);
      }
      for (const p of inc.obsidian.triageReportPaths || []) {
        if (p && !dst.obsidian.triageReportPaths.includes(p)) dst.obsidian.triageReportPaths.push(p);
      }
    }
    // Cited references merge
    if (inc.citedReferences) {
      for (const field of ["dois", "citekeys", "zoteroKeys", "authorYearKeys"]) {
        const set = new Set(dst.citedReferences[field] || []);
        for (const v of inc.citedReferences[field] || []) set.add(v);
        dst.citedReferences[field] = [...set].sort();
      }
    }
    // Takeaways merge
    const seenTw = new Set(dst.takeaways.map((t) => `${t.slotNum}:${normalizeKey(t.text)}`));
    for (const tw of inc.takeaways || []) {
      const tk = `${tw.slotNum}:${normalizeKey(tw.text)}`;
      if (!seenTw.has(tk)) {
        seenTw.add(tk);
        dst.takeaways.push(tw);
      }
    }
    if (Array.isArray(inc.tags) && inc.tags.length) {
      if (!Array.isArray(dst.tags)) dst.tags = [];
      const seenTags = new Set(dst.tags.map((t) => String(t).toLowerCase()));
      for (const rawT of inc.tags) {
        const cleanT = String(rawT || "").trim();
        if (cleanT && !seenTags.has(cleanT.toLowerCase())) {
          seenTags.add(cleanT.toLowerCase());
          dst.tags.push(cleanT);
        }
      }
    }
    return dst;
  }

  function resolveCanonicalSources(sourceBundles = []) {
    const sources = [];
    const byDoi = new Map();
    const byZot = new Map();
    const byCitekey = new Map();
    const byTay = new Map();
    const bundleToSource = new Map();

    // Sort deterministically before resolution so input permutation never alters IDs
    const ordered = (Array.isArray(sourceBundles) ? sourceBundles : [])
      .filter((b) => b && b.source)
      .slice()
      .sort((a, b) => {
        const ka = computePrimarySourceKey(a.source).key;
        const kb = computePrimarySourceKey(b.source).key;
        return ka.localeCompare(kb);
      });

    for (const bundle of ordered) {
      const s = bundle.source;
      const pk = computePrimarySourceKey(s);
      const tKey = normalizeTitleKey(s.title).slice(0, 64);
      const lead = s.authors && s.authors[0] ? normalizeSurname(s.authors[0].family) : "";
      const tayKey = tKey && lead ? `tay:${tKey}|${lead}|${s.year || "nd"}` : "";
      const zotKey = s.zotero && s.zotero.parentKey ? `zot:${s.zotero.libPath || "library"}:${s.zotero.parentKey.toUpperCase()}` : "";
      const ckKey = s.citekey ? `ck:${s.citekey.toLowerCase()}` : "";

      let existing =
        (s.doi && byDoi.get(`doi:${s.doi}`)) ||
        (zotKey && byZot.get(zotKey)) ||
        (ckKey && byCitekey.get(ckKey)) ||
        (tayKey && byTay.get(tayKey)) ||
        null;

      if (!existing) {
        const sourceId = hashId("src", pk.key);
        existing = {
          schema: "tct-source-v1",
          sourceId,
          canonicalWorkId: hashId("wrk", pk.key),
          canonicalKeyType: pk.type,
          canonicalKey: pk.key,
          doi: s.doi || "",
          citekey: s.citekey || "",
          zotero: {
            libraryType: (s.zotero && s.zotero.libraryType) || "users",
            libraryId: String((s.zotero && s.zotero.libraryId) || "0"),
            libPath: (s.zotero && s.zotero.libPath) || "library",
            parentKey: (s.zotero && s.zotero.parentKey) || "",
            attachmentKey: (s.zotero && (s.zotero.attachmentKey || (s.zotero.pdfAttachmentKeys && s.zotero.pdfAttachmentKeys[0]))) || "",
            pdfAttachmentKeys: [...((s.zotero && s.zotero.pdfAttachmentKeys) || [])],
            summaryNoteKeys: [...((s.zotero && s.zotero.summaryNoteKeys) || [])],
          },
          obsidian: {
            primaryNotePath: (s.obsidian && s.obsidian.primaryNotePath) || "",
            allNotePaths: [...((s.obsidian && s.obsidian.allNotePaths) || [])],
            visualBookPaths: [...((s.obsidian && s.obsidian.visualBookPaths) || [])],
            triageReportPaths: [...((s.obsidian && s.obsidian.triageReportPaths) || [])],
          },
          title: s.title || "Untitled",
          titleNormKey: normalizeTitleKey(s.title),
          authors: (s.authors || []).slice(),
          authorSurnamesNorm: (s.authors || []).map((a) => normalizeSurname(a.family)).filter(Boolean),
          displayAuthorYear: formatDisplayAuthorYear(s.authors, s.year, s.title),
          year: s.year || null,
          venue: s.venue || "",
          tags: Array.isArray(s.tags) ? s.tags.slice() : [],
          pubStage: s.pubStage || inferPubStage(s.venue, s.doi),
          mergedVariantIds: [],
          citedReferences: {
            dois: [...((s.citedReferences && s.citedReferences.dois) || [])],
            citekeys: [...((s.citedReferences && s.citedReferences.citekeys) || [])],
            zoteroKeys: [...((s.citedReferences && s.citedReferences.zoteroKeys) || [])],
            authorYearKeys: [...((s.citedReferences && s.citedReferences.authorYearKeys) || [])],
          },
          methodProfile: null,
          takeaways: [...(s.takeaways || [])],
          slotCounts: { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0, "6": 0, "7": 0, "8": 0, "9": 0 },
          totalAtoms: 0,
          auditHealth: s.auditHealth || "healthy",
        };
        sources.push(existing);
      } else {
        mergeSourceRecords(existing, s);
        existing.titleNormKey = normalizeTitleKey(existing.title);
        existing.authorSurnamesNorm = (existing.authors || []).map((a) => normalizeSurname(a.family)).filter(Boolean);
        existing.displayAuthorYear = formatDisplayAuthorYear(existing.authors, existing.year, existing.title);
      }

      if (existing.doi) byDoi.set(`doi:${existing.doi}`, existing);
      if (existing.zotero.parentKey) {
        byZot.set(`zot:${existing.zotero.libPath || "library"}:${existing.zotero.parentKey.toUpperCase()}`, existing);
      }
      if (existing.citekey) byCitekey.set(`ck:${existing.citekey.toLowerCase()}`, existing);
      if (tayKey) byTay.set(tayKey, existing);
      bundleToSource.set(bundle, existing);
    }

    return { sources, bundleToSource };
  }

  function tokenizeTitleForJaccard(title) {
    return new Set(
      String(title || "")
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 2 && !ACADEMIC_STOPWORDS.has(w))
    );
  }

  function setJaccard(setA, setB) {
    if (!setA.size || !setB.size) return 0;
    let inter = 0;
    for (const v of setA) {
      if (setB.has(v)) inter++;
    }
    const union = setA.size + setB.size - inter;
    return union > 0 ? inter / union : 0;
  }

  // Guard 4a: Preprint / Conference / Journal Work-Lineage Collapser
  function collapseWorkLineages(sources, atoms) {
    const list = (Array.isArray(sources) ? sources : []).slice().sort((a, b) => a.sourceId.localeCompare(b.sourceId));
    const n = list.length;
    if (n <= 1) return { sources: list, atoms: atoms || [], mergedPairs: [] };

    const titleTokens = list.map((s) => tokenizeTitleForJaccard(s.title));
    const authorSets = list.map((s) => new Set(s.authorSurnamesNorm || []));
    const quoteSets = list.map(() => new Set());
    const idxBySourceId = new Map(list.map((s, i) => [s.sourceId, i]));
    for (const a of atoms || []) {
      const idx = idxBySourceId.get(a.sourceId);
      if (idx != null && a.normQuoteKey) quoteSets[idx].add(a.normQuoteKey);
    }

    // Union-Find
    const parent = list.map((_, i) => i);
    const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    const union = (x, y) => {
      const rx = find(x);
      const ry = find(y);
      if (rx !== ry) parent[ry] = rx;
    };

    const mergedPairs = [];
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const sA = list[i];
        const sB = list[j];
        const tJac = setJaccard(titleTokens[i], titleTokens[j]);
        const aJac = setJaccard(authorSets[i], authorSets[j]);
        const yrOk = sA.year == null || sB.year == null || Math.abs(sA.year - sB.year) <= 3;
        const qJac = setJaccard(quoteSets[i], quoteSets[j]);
        const isLineage =
          (tJac >= 0.78 && aJac >= 0.5 && yrOk) ||
          (quoteSets[i].size >= 2 &&
            quoteSets[j].size >= 2 &&
            qJac >= 0.30 &&
            yrOk &&
            (authorSets[i].size === 0 || authorSets[j].size === 0 || aJac > 0));
        if (isLineage) {
          union(i, j);
          mergedPairs.push({ sourceA: sA.sourceId, sourceB: sB.sourceId, titleJaccard: tJac, quoteJaccard: qJac });
        }
      }
    }

    const groups = new Map();
    for (let i = 0; i < n; i++) {
      const r = find(i);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(list[i]);
    }

    const stageRank = { published: 3, conference: 2, preprint: 1 };
    const survivingSources = [];
    const remapSourceId = new Map();
    const remapWorkId = new Map();

    for (const grp of groups.values()) {
      grp.sort((a, b) => {
        const sr = (stageRank[b.pubStage] || 0) - (stageRank[a.pubStage] || 0);
        if (sr !== 0) return sr;
        const yr = (b.year || 0) - (a.year || 0);
        if (yr !== 0) return yr;
        return a.sourceId.localeCompare(b.sourceId);
      });
      const primary = grp[0];
      const canonicalWorkId = hashId("wrk", grp.map((g) => g.canonicalKey).sort().join("|"));
      primary.canonicalWorkId = canonicalWorkId;
      for (let k = 1; k < grp.length; k++) {
        const variant = grp[k];
        if (!primary.mergedVariantIds.includes(variant.sourceId)) {
          primary.mergedVariantIds.push(variant.sourceId);
        }
        mergeSourceRecords(primary, variant);
        remapSourceId.set(variant.sourceId, primary.sourceId);
        remapWorkId.set(variant.sourceId, canonicalWorkId);
      }
      remapSourceId.set(primary.sourceId, primary.sourceId);
      remapWorkId.set(primary.sourceId, canonicalWorkId);
      survivingSources.push(primary);
    }

    const updatedAtoms = (atoms || []).map((a) => {
      const newSrc = remapSourceId.get(a.sourceId) || a.sourceId;
      const newWrk = remapWorkId.get(a.sourceId) || a.canonicalWorkId;
      return Object.assign({}, a, { sourceId: newSrc, canonicalWorkId: newWrk });
    });

    survivingSources.sort((a, b) => a.sourceId.localeCompare(b.sourceId));
    return { sources: survivingSources, atoms: updatedAtoms, mergedPairs };
  }

  // ── Tier 2: Intra-Source Atom Deduplication & Lossless Link Union ─────────

  const CHANNEL_PRIORITY = {
    "zotero-pdf-annotation": 1,
    "obsidian-inline-span": 2,
    "obsidian-zotero-desk": 3,
    "zotero-child-note-inline": 3,
    "obsidian-tnt-callout": 4,
    "zotero-summary-note": 5,
    "visual-book-fallback": 6,
  };

  function charShingles(str, k = 5) {
    const s = String(str || "");
    const out = new Set();
    if (s.length < k) {
      if (s) out.add(s);
      return out;
    }
    for (let i = 0; i <= s.length - k; i++) {
      out.add(s.slice(i, i + k));
    }
    return out;
  }

  function pickPreferredZoteroPdfUri(a, b) {
    if (!a) return b || "";
    if (!b) return a || "";
    const aHasAnn = /[?&]annotation=/.test(a);
    const bHasAnn = /[?&]annotation=/.test(b);
    if (aHasAnn && !bHasAnn) return a;
    if (bHasAnn && !aHasAnn) return b;
    return a.length >= b.length ? a : b;
  }

  function atomsMatchForMerge(a, b) {
    const slotCompat = a.slotNum === b.slotNum || a.slotNum === "custom" || b.slotNum === "custom";
    if (!slotCompat) return false;
    // 1. Shared annotation key
    if (a.locator && b.locator && a.locator.zoteroAnnotationKey && a.locator.zoteroAnnotationKey === b.locator.zoteroAnnotationKey) {
      return true;
    }
    // 2. Exact normQuoteKey equality
    if (a.normQuoteKey && a.normQuoteKey === b.normQuoteKey) return true;
    // 3. Containment or 5-gram shingle near-identity on compatible page
    const pageCompat = !a.pageLabel || !b.pageLabel || String(a.pageLabel).toLowerCase() === String(b.pageLabel).toLowerCase();
    if (!pageCompat) return false;
    const ka = a.normQuoteKey || "";
    const kb = b.normQuoteKey || "";
    const minLen = Math.min(ka.length, kb.length);
    const maxLen = Math.max(ka.length, kb.length);
    if (minLen < 24 || maxLen === 0) return false;
    if ((ka.includes(kb) || kb.includes(ka)) && minLen / maxLen >= 0.72) {
      return true;
    }
    if (setJaccard(charShingles(ka, 5), charShingles(kb, 5)) >= 0.82) {
      return true;
    }
    return false;
  }

  function mergeDuplicateAtoms(rawAtoms = [], { host = "obsidian", preferZotFlow = true } = {}) {
    const bySource = new Map();
    for (const a of Array.isArray(rawAtoms) ? rawAtoms : []) {
      if (!a || !a.sourceId) continue;
      if (!bySource.has(a.sourceId)) bySource.set(a.sourceId, []);
      bySource.get(a.sourceId).push(a);
    }

    const mergedAll = [];
    for (const [sourceId, list] of [...bySource.entries()].sort((x, y) => x[0].localeCompare(y[0]))) {
      const sorted = list.slice().sort((a, b) => {
        const pa = CHANNEL_PRIORITY[a.origin] || 9;
        const pb = CHANNEL_PRIORITY[b.origin] || 9;
        if (pa !== pb) return pa - pb;
        return String(a.normQuoteKey || "").localeCompare(String(b.normQuoteKey || ""));
      });

      const kept = [];
      for (const cand of sorted) {
        const target = kept.find((ex) => atomsMatchForMerge(ex, cand));
        if (!target) {
          const clone = Object.assign({}, cand, {
            originsMerged: Array.from(new Set(cand.originsMerged || [cand.origin])).sort(),
            locator: Object.assign({}, cand.locator || {}),
            backlinks: Object.assign({}, cand.backlinks || {}, {
              allObsidianWikis: Array.from(new Set((cand.backlinks && cand.backlinks.allObsidianWikis) || [])),
            }),
            objectiveTags: Array.from(new Set(cand.objectiveTags || [])),
            objectiveLinks: (cand.objectiveLinks || []).slice(),
          });
          kept.push(clone);
          continue;
        }

        // Merge cand into target (Zero Provenance Loss)
        if (target.slotNum === "custom" && cand.slotNum !== "custom") {
          target.slotNum = cand.slotNum;
          target.slotHex = cand.slotHex;
          target.slotName = cand.slotName;
          target.slotRole = cand.slotRole;
        }
        if (!target.secondarySlotNum && cand.secondarySlotNum && cand.secondarySlotNum !== target.slotNum) {
          target.secondarySlotNum = cand.secondarySlotNum;
        }
        // Longer text wins on containment merge while preserving priority-1 text on equal length
        if (cand.normQuoteKey.length > target.normQuoteKey.length && cand.normQuoteKey.includes(target.normQuoteKey)) {
          target.verbatimQuote = cand.verbatimQuote;
          target.normQuoteKey = cand.normQuoteKey;
        }
        if (!target.anchorSubphrase && cand.anchorSubphrase) target.anchorSubphrase = cand.anchorSubphrase;
        if (cand.emphasis === "anchor") target.emphasis = "anchor";

        // Human-Over-AI Precedence
        target.isAiFirstPass = Boolean(target.isAiFirstPass) && Boolean(cand.isAiFirstPass);
        target.origin = target.isAiFirstPass ? "ai-verified" : "human-verified";

        const originsSet = new Set([...(target.originsMerged || []), ...(cand.originsMerged || [cand.origin])]);
        target.originsMerged = [...originsSet].sort();

        if (!target.aiRationale && cand.aiRationale) target.aiRationale = cand.aiRationale;
        if (!target.gloss && cand.gloss) target.gloss = cand.gloss;
        if (cand.userComment && !target.userComment.includes(cand.userComment)) {
          target.userComment = target.userComment ? `${target.userComment} | ${cand.userComment}` : cand.userComment;
        }

        // Locator merge
        if (!target.pageLabel && cand.pageLabel) target.pageLabel = cand.pageLabel;
        const tl = target.locator;
        const cl = cand.locator || {};
        if (tl.pageIndex == null && cl.pageIndex != null) tl.pageIndex = cl.pageIndex;
        if (!tl.pageLabel && cl.pageLabel) tl.pageLabel = cl.pageLabel;
        if (!tl.zoteroAnnotationKey && cl.zoteroAnnotationKey) tl.zoteroAnnotationKey = cl.zoteroAnnotationKey;
        if (!tl.zoteroAttachmentKey && cl.zoteroAttachmentKey) tl.zoteroAttachmentKey = cl.zoteroAttachmentKey;
        if (!tl.sortIndex && cl.sortIndex) tl.sortIndex = cl.sortIndex;
        if ((!tl.rects || !tl.rects.length) && cl.rects && cl.rects.length) tl.rects = cl.rects;
        if (!tl.notePath && cl.notePath) {
          tl.notePath = cl.notePath;
          tl.lineStart = cl.lineStart;
          tl.lineEnd = cl.lineEnd;
          tl.heading = cl.heading;
          tl.blockId = cl.blockId;
          tl.blockIdPersisted = cl.blockIdPersisted;
        } else if (cl.blockIdPersisted && !tl.blockIdPersisted) {
          tl.blockId = cl.blockId;
          tl.blockIdPersisted = true;
        }

        // Dual Back-Links Union
        const tb = target.backlinks;
        const cb = cand.backlinks || {};
        tb.zoteroPdfUri = pickPreferredZoteroPdfUri(tb.zoteroPdfUri, cb.zoteroPdfUri);
        tb.zotflowUri = tb.zotflowUri || cb.zotflowUri || "";
        if (!tb.obsidianWiki && cb.obsidianWiki) tb.obsidianWiki = cb.obsidianWiki;
        else if (cb.obsidianWiki && cb.obsidianWiki.includes("#^") && !tb.obsidianWiki.includes("#^")) {
          tb.obsidianWiki = cb.obsidianWiki;
        }
        tb.obsidianLineUri = tb.obsidianLineUri || cb.obsidianLineUri || "";
        tb.zoteroSelectUri = tb.zoteroSelectUri || cb.zoteroSelectUri || "";
        const wikis = new Set([...(tb.allObsidianWikis || []), ...(cb.allObsidianWikis || [])].filter(Boolean));
        tb.allObsidianWikis = [...wikis].sort();

        // Objectives Union
        for (const tag of cand.objectiveTags || []) {
          if (!target.objectiveTags.includes(tag)) target.objectiveTags.push(tag);
        }
        for (const ol of cand.objectiveLinks || []) {
          if (!target.objectiveLinks.some((x) => x.profileId === ol.profileId && x.lensName === ol.lensName)) {
            target.objectiveLinks.push(ol);
          }
        }
      }

      // Finalize deterministic atomId, origin label, and primary backlinkUri
      for (const a of kept) {
        a.origin = a.isAiFirstPass ? "ai-verified" : "human-verified";
        a.atomId = hashId("atm", `${sourceId}|${a.slotNum}|${a.normQuoteKey}`);
        a.backlinkUri =
          host === "zotero"
            ? a.backlinks.zoteroPdfUri || a.backlinks.obsidianLineUri || a.backlinks.obsidianWiki || ""
            : (preferZotFlow && a.backlinks.zotflowUri) ||
              a.backlinks.zoteroPdfUri ||
              a.backlinks.obsidianWiki ||
              a.backlinks.obsidianLineUri ||
              "";
        a.objectiveTags.sort();
        mergedAll.push(a);
      }
    }

    mergedAll.sort((a, b) => a.atomId.localeCompare(b.atomId));
    return mergedAll;
  }

  // ── Guard 5a: Prior-Work Attribution Classifier ───────────────────────────

  const FOIL_OPENER_RE = /^(?:while|although|though|prior|previous|earlier|conventional|traditionally|some\s+(?:scholars|researchers|authors|studies)|it\s+is\s+(?:often|widely|commonly)\s+(?:assumed|claimed|believed|argued)|according\s+to\s+[A-Z])/i;
  const THIRD_PARTY_CITE_RE = /\([A-Z][a-zA-Z-]+(?:\s+(?:et\s+al\.?|&\s*[A-Z][a-zA-Z-]+))?,?\s*(?:19|20)\d{2}\)|\[[0-9,\s-]+\]|\b[A-Z][a-zA-Z-]+\s+(?:et\s+al\.?\s*)?\((?:19|20)\d{2}\)\s+(?:argued|claimed|found|reported|suggested|proposed)/;
  const ADVERSATIVE_PIVOT_RE = /\b(?:however|yet|nevertheless|conversely|in\s+contrast|by\s+contrast|whereas\s+we|but\s+(?:our|we|recent))\b/i;

  function classifyAtomAttribution(atom) {
    if (!atom) return "author-primary-claim";
    if (String(atom.slotNum) === "8") return "prior-literature-claim";
    const q = String(atom.verbatimQuote || "").trim();
    if (!q) return "author-primary-claim";
    if (FOIL_OPENER_RE.test(q) && (THIRD_PARTY_CITE_RE.test(q) || ADVERSATIVE_PIVOT_RE.test(q) || /\b(?:claimed|argued|assumed|believed)\b/i.test(q))) {
      return "prior-literature-claim";
    }
    if (THIRD_PARTY_CITE_RE.test(q) && !/\b(?:our\s+(?:results|findings|study|experiment|analysis|data)|we\s+(?:find|found|show|demonstrate|observe|confirm))\b/i.test(q)) {
      return "prior-literature-claim";
    }
    return "author-primary-claim";
  }

  // ── Guard 1a: Methodological Profile Classifier ───────────────────────────

  function classifyMethodologicalProfile(source, sourceAtoms) {
    const atoms = Array.isArray(sourceAtoms) ? sourceAtoms : [];
    const slot6 = atoms.filter((a) => String(a.slotNum) === "6" || String(a.secondarySlotNum) === "6");
    const textPool = [
      String((source && source.title) || ""),
      ...slot6.map((a) => a.verbatimQuote),
      ...atoms.filter((a) => String(a.slotNum) === "4" || String(a.slotNum) === "5").slice(0, 4).map((a) => a.verbatimQuote),
    ]
      .join(" ")
      .toLowerCase();

    // Extract sample N
    let sampleN = null;
    const nPatterns = [
      /\bn\s*=\s*(\d{1,3}(?:,\d{3})+|\d{1,7})\b/i,
      /\b(\d{1,3}(?:,\d{3})+|\d{2,6})\s+(?:participants|subjects|respondents|clinicians|radiologists|recruiters|patients|users|students|interviews|informants|studies|articles|papers)\b/i,
    ];
    for (const re of nPatterns) {
      const m = re.exec(textPool);
      if (m) {
        const parsed = Number(m[1].replace(/,/g, ""));
        if (Number.isFinite(parsed) && parsed > 0) {
          sampleN = parsed;
          break;
        }
      }
    }

    const isMeta = /\b(?:meta-?analysis|meta-?synthesis|systematic\s+review|scoping\s+review|prisma|umbrella\s+review)\b/i.test(textPool);
    const hasQual = /\b(?:ethnograph|qualitative|semi-?structured\s+interview|in-?depth\s+interview|grounded\s+theory|phenomenolog|thematic\s+analysis|field\s+observation|case\s+study|interpretive|discourse\s+analysis|focus\s+group|participant\s+observation)\b/i.test(textPool);
    const hasQuant = /\b(?:randomized|controlled\s+experiment|between-?subjects|within-?subjects|factorial\s+design|anova|regression|p\s*<\s*0\.\d|statistical|survey|questionnaire|benchmark|accuracy|classification|lab\s+experiment|empirical\s+experiment|quantitative|quasi-?experiment)\b/i.test(textPool);
    const hasMixed = /\b(?:mixed-?methods?|sequential\s+explanatory|convergent\s+parallel)\b/i.test(textPool) || (hasQual && hasQuant);
    const hasTheo = /\b(?:philosophical|conceptual\s+(?:framework|essay|paper)|theoretical\s+(?:framework|model|analysis)|normative\s+critique|essay|taxonomy\s+framework)\b/i.test(textPool);

    let paradigm = "theoretical";
    let designClass = "conceptual-theoretical";
    if (isMeta) {
      paradigm = "meta-synthesis";
      designClass = /\bmeta-?analysis\b/i.test(textPool) ? "meta-analysis" : "systematic-review";
    } else if (hasMixed) {
      paradigm = "mixed";
      designClass = "mixed-methods";
    } else if (hasQual) {
      paradigm = "qualitative";
      if (/\bethnograph/i.test(textPool)) designClass = "ethnography";
      else if (/\bgrounded\s+theory/i.test(textPool)) designClass = "grounded-theory";
      else if (/\bphenomenolog/i.test(textPool)) designClass = "phenomenology";
      else if (/\bcase\s+study/i.test(textPool)) designClass = "case-study";
      else designClass = "qualitative-interview";
    } else if (hasQuant || sampleN != null) {
      paradigm = "quantitative";
      if (/\b(?:pilot|exploratory\s+pilot)\b/i.test(textPool) || (sampleN != null && sampleN < 25)) {
        designClass = "pilot-study";
      } else if (/\b(?:randomized|controlled\s+experiment|between-?subjects|within-?subjects|lab\s+experiment)\b/i.test(textPool)) {
        designClass = "controlled-experiment";
      } else if (/\blongitudinal\b/i.test(textPool)) {
        designClass = "longitudinal-field";
      } else if (/\bsurvey|questionnaire\b/i.test(textPool)) {
        designClass = "survey";
      } else if (/\bbenchmark|audit\b/i.test(textPool)) {
        designClass = "benchmark-audit";
      } else {
        designClass = "quantitative-empirical";
      }
    } else if (hasTheo) {
      paradigm = "theoretical";
      designClass = "conceptual-theoretical";
    } else {
      paradigm = "theoretical";
      designClass = "unknown";
    }

    let withinParadigmWeight = 1.0;
    if (paradigm === "meta-synthesis") {
      withinParadigmWeight = 1.75;
    } else if (paradigm === "quantitative") {
      const nEff = Math.max(10, sampleN || 30);
      withinParadigmWeight = Math.round(Math.min(2.0, 0.5 + 0.3 * Math.log10(nEff)) * 100) / 100;
    }

    return {
      paradigm,
      designClass,
      sampleN,
      isMetaOrReview: isMeta,
      withinParadigmWeight,
      extractedFromAtomIds: slot6.map((a) => a.atomId).filter(Boolean),
    };
  }

  // ── Guard 5b: Intra-Paper Caveat Binder ───────────────────────────────────

  function quickTokenSet(str) {
    return new Set(
      String(str || "")
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 3 && !ACADEMIC_STOPWORDS.has(w))
        .map(lemmatizeToken)
    );
  }

  function bindIntraPaperCaveats(atoms) {
    const bySource = new Map();
    for (const a of Array.isArray(atoms) ? atoms : []) {
      if (!bySource.has(a.sourceId)) bySource.set(a.sourceId, []);
      bySource.get(a.sourceId).push(a);
    }

    for (const list of bySource.values()) {
      const findings = list.filter((a) => String(a.slotNum) === "4" || String(a.secondarySlotNum) === "4");
      const caveats = list.filter(
        (a) =>
          String(a.slotNum) === "2" ||
          String(a.slotNum) === "7" ||
          String(a.secondarySlotNum) === "2" ||
          String(a.secondarySlotNum) === "7"
      );
      if (!findings.length || !caveats.length) continue;

      const cVecs = caveats.map((q) => quickTokenSet(q.verbatimQuote));
      for (const f of findings) {
        const fSet = quickTokenSet(f.verbatimQuote);
        const linked = [];
        for (let i = 0; i < caveats.length; i++) {
          if (caveats[i].atomId === f.atomId) continue;
          const qSet = cVecs[i];
          let inter = 0;
          for (const t of fSet) {
            if (qSet.has(t)) inter++;
          }
          const cos = fSet.size && qSet.size ? inter / Math.sqrt(fSet.size * qSet.size) : 0;
          if (cos >= 0.28 || (inter >= 2 && cos >= 0.2)) {
            linked.push(caveats[i].atomId);
          }
        }
        f.qualifyingAtomIds = [...new Set(linked)].sort();
      }
    }
    return atoms;
  }

  // Non-destructive lazy ^tct-xxxxxx line hydrator
  function hydrateNoteBlockAnchors(noteText, atomsForNote) {
    const lines = String(noteText || "").replace(/\r\n?/g, "\n").split("\n");
    const hydratedIds = [];
    const targetLines = new Map();
    for (const a of Array.isArray(atomsForNote) ? atomsForNote : []) {
      if (!a || !a.locator || a.locator.blockIdPersisted || !a.locator.lineStart || !a.locator.blockId) continue;
      const lnIdx = a.locator.lineStart - 1;
      if (lnIdx < 0 || lnIdx >= lines.length) continue;
      if (!targetLines.has(lnIdx)) targetLines.set(lnIdx, a);
    }

    for (const [lnIdx, atom] of targetLines.entries()) {
      const line = lines[lnIdx];
      if (/\s+\^[A-Za-z0-9_-]+\s*$/.test(line)) {
        const ex = /\s+\^([A-Za-z0-9_-]+)\s*$/.exec(line);
        if (ex) atom.locator.blockId = ex[1];
        atom.locator.blockIdPersisted = true;
        continue;
      }
      if (!line.trim()) continue;
      lines[lnIdx] = `${line.replace(/\s+$/, "")} ^${atom.locator.blockId}`;
      atom.locator.blockIdPersisted = true;
      const noteNoExt = String(atom.locator.notePath || "").replace(/\.md$/i, "");
      if (noteNoExt) {
        const label = atom.citekey
          ? `@${atom.citekey}${atom.pageLabel ? `, p. ${atom.pageLabel}` : ""}`
          : `${noteNoExt.split("/").pop()}${atom.pageLabel ? `, p. ${atom.pageLabel}` : ""}`;
        atom.backlinks.obsidianWiki = `[[${noteNoExt}#^${atom.locator.blockId}|${label}]]`;
        if (!atom.backlinks.allObsidianWikis.includes(atom.backlinks.obsidianWiki)) {
          atom.backlinks.allObsidianWikis.push(atom.backlinks.obsidianWiki);
        }
      }
      hydratedIds.push(atom.locator.blockId);
    }

    return {
      text: lines.join("\n"),
      modified: hydratedIds.length > 0,
      hydratedCount: hydratedIds.length,
      hydratedIds,
    };
  }

  // End-to-end Universal Harvester Pipeline -> validated tct-corpus-v1
  function harvestCorpus(rawInputs = {}, opts = {}) {
    const taxonomy = { slots: resolveSlotsList(opts.taxonomy) };
    const sourceBundles = [];
    const reportsMeta = [];
    const visualBooks = [];

    // 1. Markdown notes (Channels 1 & 2, plus Channel 3a/3b detection)
    for (const note of Array.isArray(rawInputs.markdownNotes) ? rawInputs.markdownNotes : []) {
      if (!note || typeof note.content !== "string") continue;
      const rep = harvestTriageReportMeta(note.content, note);
      if (rep.isReport) {
        reportsMeta.push(rep);
        continue;
      }
      const vb = harvestVisualBookHeader(note.content, note, { taxonomy });
      if (vb.isVisualBook) {
        visualBooks.push(vb);
        continue;
      }
      const res = harvestObsidianMarkdownNote(note.content, note, { taxonomy, vaultName: opts.vaultName });
      if (res.source) sourceBundles.push(res);
    }

    // 2. Explicit triage reports & visual books
    for (const repInput of Array.isArray(rawInputs.triageReports) ? rawInputs.triageReports : []) {
      const rep = harvestTriageReportMeta(repInput.content || repInput, repInput);
      if (rep.isReport) reportsMeta.push(rep);
    }
    for (const vbInput of Array.isArray(rawInputs.visualBooks) ? rawInputs.visualBooks : []) {
      const vb = harvestVisualBookHeader(vbInput.content || vbInput, vbInput, { taxonomy });
      if (vb.isVisualBook) visualBooks.push(vb);
    }

    // 3. ZotFlow IndexedDB records (Channel 4)
    if (rawInputs.zotflowRecords) {
      sourceBundles.push(...harvestZotFlowRecords(rawInputs.zotflowRecords, { taxonomy }));
    }

    // 4. Zotero 7 Local API / XPCOM records (Channel 5)
    if (Array.isArray(rawInputs.zoteroItems) && rawInputs.zoteroItems.length) {
      sourceBundles.push(...harvestZoteroApiRecords(rawInputs.zoteroItems, { taxonomy }));
    }

    // 5. Direct pre-structured sources/atoms (e.g. Demo Sandbox or tests)
    if (Array.isArray(rawInputs.prestructuredBundles)) {
      for (const b of rawInputs.prestructuredBundles) {
        if (b && b.source) sourceBundles.push(b);
      }
    }

    // Tier 1: Canonical Source Resolution
    const { sources: resolvedSources, bundleToSource } = resolveCanonicalSources(sourceBundles);
    const primaryAtoms = [];
    for (const bundle of sourceBundles) {
      const src = bundleToSource.get(bundle);
      if (!src) continue;
      for (const a of bundle.atoms || []) {
        primaryAtoms.push(
          Object.assign({}, a, {
            sourceId: src.sourceId,
            canonicalWorkId: src.canonicalWorkId,
            citekey: src.citekey,
            year: src.year,
          })
        );
      }
    }

    // Link Visual Books & apply 0-atom fallback ONLY if source has 0 atoms from Channels 1,2,4,5
    const atomCountBySrc = new Map();
    for (const a of primaryAtoms) {
      atomCountBySrc.set(a.sourceId, (atomCountBySrc.get(a.sourceId) || 0) + 1);
    }
    for (const vb of visualBooks) {
      const lm = vb.linkMeta || {};
      const match = resolvedSources.find(
        (s) =>
          (lm.zoteroKey && s.zotero.parentKey && s.zotero.parentKey.toUpperCase() === lm.zoteroKey) ||
          (lm.citekey && s.citekey && s.citekey.toLowerCase() === lm.citekey.toLowerCase()) ||
          (lm.sourceNote && s.obsidian.allNotePaths.includes(lm.sourceNote)) ||
          (lm.title && normalizeTitleKey(s.title) === normalizeTitleKey(lm.title))
      );
      if (match) {
        if (!match.obsidian.visualBookPaths.includes(vb.path)) match.obsidian.visualBookPaths.push(vb.path);
        if ((atomCountBySrc.get(match.sourceId) || 0) === 0 && vb.fallbackAtoms.length) {
          for (const fa of vb.fallbackAtoms) {
            primaryAtoms.push(
              Object.assign({}, fa, {
                sourceId: match.sourceId,
                canonicalWorkId: match.canonicalWorkId,
                citekey: match.citekey,
                year: match.year,
              })
            );
          }
          atomCountBySrc.set(match.sourceId, vb.fallbackAtoms.length);
        }
      }
    }

    // Link Triage Report health metadata onto matching sources
    const extractedPacks = [];
    for (const rep of reportsMeta) {
      if (rep.pack) extractedPacks.push({ path: rep.path, pack: rep.pack });
      for (const h of rep.sourceHealth || []) {
        const tNorm = normalizeTitleKey(h.title);
        const match = resolvedSources.find(
          (s) =>
            (tNorm && s.titleNormKey && (s.titleNormKey.includes(tNorm) || tNorm.includes(s.titleNormKey))) ||
            (s.citekey && h.title.toLowerCase().includes(s.citekey.toLowerCase()))
        );
        if (match) {
          match.auditHealth = h.auditHealth || match.auditHealth;
          if (rep.path && !match.obsidian.triageReportPaths.includes(rep.path)) {
            match.obsidian.triageReportPaths.push(rep.path);
          }
        }
      }
    }

    // Guard 4a: Preprint/Published Work-Lineage Collapsing
    const collapsed = collapseWorkLineages(resolvedSources, primaryAtoms);

    // Tier 2: Intra-Source Atom Deduplication & Lossless Dual Back-Link Union
    const mergedAtoms = mergeDuplicateAtoms(collapsed.atoms, {
      host: opts.host || "obsidian",
      preferZotFlow: opts.preferZotFlow !== false,
    });

    // Guard 5a: Attribution Classification
    for (const a of mergedAtoms) {
      a.attributionClass = classifyAtomAttribution(a);
    }

    // Guard 5b: Intra-Paper Caveat Binding
    bindIntraPaperCaveats(mergedAtoms);

    // Populate source slotCounts, totalAtoms, and Guard 1a Methodological Profiles
    const atomsBySource = new Map();
    const sourceById = new Map();
    for (const s of collapsed.sources) {
      atomsBySource.set(s.sourceId, []);
      sourceById.set(s.sourceId, s);
      s.slotCounts = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0, "6": 0, "7": 0, "8": 0, "9": 0 };
      s.totalAtoms = 0;
    }
    for (const a of mergedAtoms) {
      const list = atomsBySource.get(a.sourceId);
      if (list) list.push(a);
      const src = sourceById.get(a.sourceId);
      if (src) {
        if (/^[1-9]$/.test(String(a.slotNum))) src.slotCounts[String(a.slotNum)]++;
        src.totalAtoms++;
        a.citekey = src.citekey;
        a.year = src.year;
        a.canonicalWorkId = src.canonicalWorkId;
      }
    }
    for (const s of collapsed.sources) {
      s.methodProfile = classifyMethodologicalProfile(s, atomsBySource.get(s.sourceId) || []);
    }

    return {
      schema: SCHEMA_VERSION,
      scopeLabel: String(opts.scopeLabel || "Corpus"),
      taxonomy,
      sources: collapsed.sources,
      atoms: mergedAtoms,
      mergedLineages: collapsed.mergedPairs,
      methodologyPacks: extractedPacks,
      stats: {
        sourceCount: collapsed.sources.length,
        atomCount: mergedAtoms.length,
        humanVerifiedCount: mergedAtoms.filter((a) => !a.isAiFirstPass).length,
        aiFirstPassCount: mergedAtoms.filter((a) => a.isAiFirstPass).length,
        mergedPreprints: collapsed.mergedPairs.length,
      },
    };
  }

  // ── 2. 100% Offline Pure-JS Graph Discovery Engine (§2 & §6) ──────────────

  function lemmatizeToken(raw) {
    let w = String(raw || "").toLowerCase().replace(/-/g, "");
    if (w.length <= 3) return w;
    if (w.endsWith("izations") && w.length > 9) return w.slice(0, -8) + "ize";
    if (w.endsWith("ization") && w.length > 8) return w.slice(0, -7) + "ize";
    if (w.endsWith("ments") && w.length > 6) return w.slice(0, -1);
    if (w.endsWith("ies") && w.length > 4) return w.slice(0, -3) + "y";
    if (w.endsWith("ing") && w.length > 6) {
      const stem = w.slice(0, -3);
      if (!/[aeiou]$/.test(stem)) return stem;
    }
    if (w.endsWith("ed") && w.length > 5 && !w.endsWith("eed")) {
      const stem = w.slice(0, -2);
      if (stem.length >= 4) return stem;
    }
    if (
      w.endsWith("s") &&
      w.length > 4 &&
      !/(?:ss|us|is|sis|ous|as)$/.test(w)
    ) {
      return w.slice(0, -1);
    }
    return w;
  }

  function tokenizeClauses(text) {
    const clauses = String(text || "").split(/[.!?;:()\[\]{}"\u201C\u201D\u2014\u2013/]+/);
    const out = [];
    for (const cl of clauses) {
      const rawTokens = cl.match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*/gu) || [];
      const seq = [];
      for (const tok of rawTokens) {
        if (/^\d+(?:\.\d+)?$/.test(tok)) {
          seq.push(null); // boundary break on pure numbers
          continue;
        }
        const isAcronym = /^[A-Z]{2,6}$/.test(tok);
        const lower = tok.toLowerCase();
        const canonical = lemmatizeToken(lower);
        if (
          ACADEMIC_STOPWORDS.has(lower) ||
          ACADEMIC_STOPWORDS.has(canonical) ||
          (!isAcronym && canonical.length < 3)
        ) {
          seq.push(null);
          continue;
        }
        seq.push({ surface: tok.toLowerCase(), canonical, isAcronym });
      }
      if (seq.some(Boolean)) out.push(seq);
    }
    return out;
  }

  // Deterministic polarity lexicon for friction & drift detection
  const POSITIVE_POLARITY_RE = /\b(?:improv|increas|enhanc|lift|boost|strengthen|restor|mitigat|prevent|eliminat|slash|cut|reduc(?:ed|es|ing)\s+(?:bias|error|erroneous|overreliance|over-reliance|aversion|risk|hazard)|accurat|calibrat|benefi|effectiv|protect|foster|promot|support|confirm|validat|succeed|higher\s+accuracy|rais(?:ed|es|ing)\s+accurate)/gi;
  const NEGATIVE_POLARITY_RE = /\b(?:degrad|harm|fail|erod|collaps|exacerbat|amplif|inflat|induc(?:ed|es|ing)\s+(?:bias|overreliance|over-reliance|deference|error)|erroneous|wrong|mislead|bias|overreliance|over-reliance|aversion|hazard|trap|blind\s+deference|rubber-?stamp|worsen|undermin|threaten|contradict|flaw|vulnerab|uncalibrat|more\s+frequently\s+.*erroneous)/gi;

  function scoreAtomPolarity(text) {
    const s = String(text || "");
    const posMatches = s.match(POSITIVE_POLARITY_RE) || [];
    const negMatches = s.match(NEGATIVE_POLARITY_RE) || [];
    // Account for "reduced automation bias" -> positive intervention, not negative outcome
    const netPos = posMatches.length;
    const netNeg = negMatches.length;
    if (netPos === 0 && netNeg === 0) return 0;
    const raw = (netPos - netNeg) / (netPos + netNeg + 0.5);
    return Math.round(Math.max(-1, Math.min(1, raw)) * 100) / 100;
  }

  function cosineSparse(mapA, mapB) {
    if (!mapA || !mapB || !mapA.size || !mapB.size) return 0;
    let dot = 0;
    let normA = 0;
    let normB = 0;
    for (const [k, v] of mapA.entries()) {
      normA += v * v;
      const vb = mapB.get(k);
      if (vb) dot += v * vb;
    }
    for (const v of mapB.values()) normB += v * v;
    if (normA <= 0 || normB <= 0) return 0;
    return dot / Math.sqrt(normA * normB);
  }

  function normalizeSparse(map) {
    let sumSq = 0;
    for (const v of map.values()) sumSq += v * v;
    const norm = Math.sqrt(sumSq);
    const out = new Map();
    if (norm <= 0) return out;
    for (const [k, v] of map.entries()) out.set(k, v / norm);
    return out;
  }

  function extractEpistemicConcepts(corpus, opts = {}) {
    const sources = Array.isArray(corpus && corpus.sources) ? corpus.sources : [];
    const allAtoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    const excludeSlot8 = opts.excludeArchivalSlot8FromClaims !== false;
    const N = Math.max(1, sources.length);
    const conceptAliases = opts.conceptAliases && typeof opts.conceptAliases === "object" ? opts.conceptAliases : {};

    // Filter atoms for empirical/conceptual indexing
    const atoms = allAtoms.filter((a) => {
      if (!a || !a.verbatimQuote) return false;
      if (excludeSlot8 && String(a.slotNum) === "8") return false;
      return true;
    });

    // Extract Jangle parenthetical equivalences from Slot 5 atoms first
    const autoAliases = new Map();
    for (const [k, v] of Object.entries(conceptAliases)) {
      const ck = lemmatizeToken(k);
      const cv = lemmatizeToken(v);
      if (ck && cv && ck !== cv) autoAliases.set(ck, cv);
    }
    for (const a of atoms) {
      if (String(a.slotNum) !== "5" && String(a.secondarySlotNum) !== "5") continue;
      const re = /\b([A-Za-z][a-zA-Z-]{3,}(?:\s+[A-Za-z][a-zA-Z-]{2,})?)\s*\((?:also\s+(?:termed|called|known\s+as)|or|i\.e\.,?)\s+([A-Za-z][a-zA-Z-]{3,}(?:\s+[A-Za-z][a-zA-Z-]{2,})?)\)/gi;
      let m;
      while ((m = re.exec(a.verbatimQuote)) !== null) {
        const c1 = m[1].trim().toLowerCase().split(/\s+/).map(lemmatizeToken).join(" ");
        const c2 = m[2].trim().toLowerCase().split(/\s+/).map(lemmatizeToken).join(" ");
        if (c1 && c2 && c1 !== c2) {
          const [canon, alias] = c1.localeCompare(c2) <= 0 ? [c1, c2] : [c2, c1];
          autoAliases.set(alias, canon);
        }
      }
    }

    const resolveAlias = (id) => autoAliases.get(id) || id;

    // Step 1: Collect candidate 1..3-gram stats
    const unigramAtomCount = new Map();
    const ngramAtomCount = new Map();
    const ngramSourceSet = new Map();
    const surfaceVotes = new Map(); // conceptId -> Map<surface, count>
    const atomRawNgrams = new Map(); // atomId -> Array<{id, surface, words}>
    let totalUnigrams = 0;

    const voteSurface = (id, surf) => {
      if (!surfaceVotes.has(id)) surfaceVotes.set(id, new Map());
      const vm = surfaceVotes.get(id);
      vm.set(surf, (vm.get(surf) || 0) + 1);
    };

    for (const a of atoms) {
      a.polarity = scoreAtomPolarity(a.verbatimQuote);
      const clauses = tokenizeClauses(a.verbatimQuote);
      const extracted = [];
      const seenInAtom = new Set();

      for (const seq of clauses) {
        for (let i = 0; i < seq.length; i++) {
          const t1 = seq[i];
          if (!t1) continue;
          const u1 = resolveAlias(t1.canonical);
          totalUnigrams++;
          unigramAtomCount.set(u1, (unigramAtomCount.get(u1) || 0) + 1);
          extracted.push({ id: u1, surface: t1.surface, words: 1 });
          voteSurface(u1, t1.surface);

          if (!seenInAtom.has(u1)) {
            seenInAtom.add(u1);
            ngramAtomCount.set(u1, (ngramAtomCount.get(u1) || 0) + 1);
          }
          if (!ngramSourceSet.has(u1)) ngramSourceSet.set(u1, new Set());
          ngramSourceSet.get(u1).add(a.sourceId);

          // Bigram
          if (i + 1 < seq.length && seq[i + 1]) {
            const t2 = seq[i + 1];
            const bId = resolveAlias(`${t1.canonical} ${t2.canonical}`);
            const bSurf = `${t1.surface} ${t2.surface}`;
            extracted.push({ id: bId, surface: bSurf, words: 2, parts: [u1, resolveAlias(t2.canonical)] });
            voteSurface(bId, bSurf);
            if (!seenInAtom.has(bId)) {
              seenInAtom.add(bId);
              ngramAtomCount.set(bId, (ngramAtomCount.get(bId) || 0) + 1);
            }
            if (!ngramSourceSet.has(bId)) ngramSourceSet.set(bId, new Set());
            ngramSourceSet.get(bId).add(a.sourceId);

            // Trigram
            if (i + 2 < seq.length && seq[i + 2]) {
              const t3 = seq[i + 2];
              const triId = resolveAlias(`${t1.canonical} ${t2.canonical} ${t3.canonical}`);
              const triSurf = `${t1.surface} ${t2.surface} ${t3.surface}`;
              extracted.push({ id: triId, surface: triSurf, words: 3, parts: [u1, resolveAlias(t2.canonical), resolveAlias(t3.canonical)] });
              voteSurface(triId, triSurf);
              if (!seenInAtom.has(triId)) {
                seenInAtom.add(triId);
                ngramAtomCount.set(triId, (ngramAtomCount.get(triId) || 0) + 1);
              }
              if (!ngramSourceSet.has(triId)) ngramSourceSet.set(triId, new Set());
              ngramSourceSet.get(triId).add(a.sourceId);
            }
          }
        }
      }
      atomRawNgrams.set(a.atomId, extracted);
    }

    // Step 2: Filter 1..3-grams (Spec §2.1: df, PMI >= 3.0, subsumption >= 85%, ubiquity ceiling > 80%)
    const totalTokens = Math.max(1, totalUnigrams);
    const retained = new Set();
    const phraseCountByUnigram = new Map(); // unigram -> Map<phraseId, count>

    for (const [id, atomFreq] of ngramAtomCount.entries()) {
      const df = ngramSourceSet.get(id) ? ngramSourceSet.get(id).size : 0;
      const parts = id.split(" ");
      if (N >= 6 && df / N > 0.80) continue;

      if (parts.length === 1) {
        if (df >= 2 || (N <= 3 && atomFreq >= 2) || atomFreq >= 3) {
          retained.add(id);
        }
      } else {
        let keep = atomFreq >= 2;
        if (!keep && parts.length === 2) {
          const f1 = unigramAtomCount.get(parts[0]) || 0;
          const f2 = unigramAtomCount.get(parts[1]) || 0;
          // Standard Church-Hanks PMI guard: avoid hapax legomena (f1=1, f2=1) inflating PMI to log2(T)
          if (f1 >= 2 && f2 >= 2) {
            const p12 = atomFreq / totalTokens;
            const p1 = f1 / totalTokens;
            const p2 = f2 / totalTokens;
            const pmi = Math.log2(Math.max(1e-9, p12 / (p1 * p2)));
            if (pmi >= 3.0) keep = true;
          }
        }
        if (keep) {
          retained.add(id);
          for (const u of parts) {
            if (!phraseCountByUnigram.has(u)) phraseCountByUnigram.set(u, new Map());
            phraseCountByUnigram.get(u).set(id, atomFreq);
          }
        }
      }
    }

    // Unigram subsumption (>= 85% occurrences inside a single retained multi-word phrase)
    for (const id of [...retained]) {
      if (id.includes(" ")) continue;
      const uFreq = ngramAtomCount.get(id) || 0;
      const parents = phraseCountByUnigram.get(id);
      if (parents && uFreq > 0) {
        for (const pFreq of parents.values()) {
          if (pFreq / uFreq >= 0.85) {
            retained.delete(id);
            break;
          }
        }
      }
    }

    // Ensure small corpora always keep meaningful unigrams if filtering was aggressive
    if (retained.size < 8) {
      for (const [id, atomFreq] of ngramAtomCount.entries()) {
        if (atomFreq >= 1 && id.length >= 3) retained.add(id);
      }
    }

    // Step 3: Epistemically Weighted Okapi BM25
    const sourceWeightedTf = new Map(); // sourceId -> Map<conceptId, tf>
    const sourceSlotTf = new Map(); // sourceId -> Map<slotNum, Map<conceptId, tf>>
    const sourceDocLen = new Map();
    const conceptDf = new Map();
    const conceptAtomIds = new Map();
    const atomConceptCounts = new Map();

    for (const s of sources) {
      sourceWeightedTf.set(s.sourceId, new Map());
      sourceSlotTf.set(s.sourceId, new Map());
      sourceDocLen.set(s.sourceId, 0);
    }

    for (const a of atoms) {
      const wSlot = SLOT_BM25_WEIGHTS[String(a.slotNum)] || 1.0;
      const wEmph = a.emphasis === "anchor" ? 1.2 : 1.0;
      const wHuman = !a.isAiFirstPass ? 1.15 : 1.0;
      const wAtom = wSlot * wEmph * wHuman;

      const sMap = sourceWeightedTf.get(a.sourceId);
      const slotMaps = sourceSlotTf.get(a.sourceId);
      if (!sMap || !slotMaps) continue;

      const extracted = atomRawNgrams.get(a.atomId) || [];
      const localCounts = new Map();
      for (const g of extracted) {
        if (!retained.has(g.id)) continue;
        localCounts.set(g.id, (localCounts.get(g.id) || 0) + 1);
      }
      atomConceptCounts.set(a.atomId, localCounts);
      a.concepts = [...localCounts.keys()].sort().slice(0, 12);

      const slotsForAtom = [String(a.slotNum)];
      if (a.secondarySlotNum && a.secondarySlotNum !== a.slotNum) slotsForAtom.push(String(a.secondarySlotNum));

      for (const [cid, cnt] of localCounts.entries()) {
        const weighted = cnt * wAtom;
        sMap.set(cid, (sMap.get(cid) || 0) + weighted);
        sourceDocLen.set(a.sourceId, (sourceDocLen.get(a.sourceId) || 0) + weighted);

        for (const sn of slotsForAtom) {
          if (!slotMaps.has(sn)) slotMaps.set(sn, new Map());
          const sm = slotMaps.get(sn);
          sm.set(cid, (sm.get(cid) || 0) + weighted);
        }

        if (!conceptAtomIds.has(cid)) conceptAtomIds.set(cid, []);
        conceptAtomIds.get(cid).push(a.atomId);
      }
    }

    for (const s of sources) {
      const sMap = sourceWeightedTf.get(s.sourceId);
      for (const cid of sMap.keys()) {
        conceptDf.set(cid, (conceptDf.get(cid) || 0) + 1);
      }
    }

    let sumLen = 0;
    for (const l of sourceDocLen.values()) sumLen += l;
    const avgLen = Math.max(1, sumLen / N);
    const k1 = 1.5;
    const b = 0.75;

    const conceptIdf = new Map();
    const conceptMeta = new Map();
    for (const [cid, df] of conceptDf.entries()) {
      const words = cid.split(" ").length;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5)) * (1 + 0.25 * (words - 1));
      conceptIdf.set(cid, idf);
      // Vote winning display label deterministically
      const votes = surfaceVotes.get(cid) || new Map();
      let bestSurf = cid;
      let bestCnt = -1;
      for (const [surf, cnt] of [...votes.entries()].sort((x, y) => x[0].localeCompare(y[0]))) {
        if (cnt > bestCnt) {
          bestCnt = cnt;
          bestSurf = surf;
        }
      }
      conceptMeta.set(cid, {
        conceptId: cid,
        displayLabel: bestSurf,
        words,
        df,
        idf,
        totalBm25: 0,
        atomIds: [...new Set(conceptAtomIds.get(cid) || [])].sort(),
      });
    }

    const sourceRawBm25 = new Map();
    const sourceVectors = new Map();
    const sourceSlotVectors = new Map();
    const atomVectors = new Map();

    for (const s of sources) {
      const sMap = sourceWeightedTf.get(s.sourceId);
      const docL = sourceDocLen.get(s.sourceId) || 0;
      const rawMap = new Map();
      for (const [cid, tf] of sMap.entries()) {
        const idf = conceptIdf.get(cid) || 0;
        const score = idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + b * (docL / avgLen))));
        if (score > 0) {
          rawMap.set(cid, score);
          const cm = conceptMeta.get(cid);
          if (cm) cm.totalBm25 += score;
        }
      }
      // Retain top K=40 concepts per source, ensuring shared cross-source concepts (df >= 2) are never starved out
      const sortedEntries = [...rawMap.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]));
      const topEntries = sortedEntries.slice(0, 40);
      const topSetLocal = new Set(topEntries.map((e) => e[0]));
      for (const e of sortedEntries.slice(40)) {
        const cm = conceptMeta.get(e[0]);
        if (cm && cm.df >= 2 && !topSetLocal.has(e[0])) {
          topEntries.push(e);
          topSetLocal.add(e[0]);
        }
      }
      const topMap = new Map(topEntries);
      sourceRawBm25.set(s.sourceId, topMap);
      sourceVectors.set(s.sourceId, normalizeSparse(new Map(sortedEntries.slice(0, 40))));

      // Per-slot normalized vectors
      const perSlotOut = new Map();
      const slotMaps = sourceSlotTf.get(s.sourceId);
      for (const [sn, sm] of slotMaps.entries()) {
        const smBm25 = new Map();
        for (const [cid, tf] of sm.entries()) {
          const idf = conceptIdf.get(cid) || 0;
          const sc = idf * ((tf * (k1 + 1)) / (tf + k1));
          if (sc > 0) smBm25.set(cid, sc);
        }
        perSlotOut.set(sn, normalizeSparse(smBm25));
      }
      sourceSlotVectors.set(s.sourceId, perSlotOut);
    }

    // Per-atom normalized vectors
    for (const a of atoms) {
      const lc = atomConceptCounts.get(a.atomId) || new Map();
      const vMap = new Map();
      for (const [cid, cnt] of lc.entries()) {
        const idf = conceptIdf.get(cid) || 0.5;
        vMap.set(cid, cnt * idf);
      }
      atomVectors.set(a.atomId, normalizeSparse(vMap));
    }

    return {
      concepts: conceptMeta,
      conceptIdf,
      sourceWeightedTf,
      sourceRawBm25,
      sourceVectors,
      sourceSlotVectors,
      atomVectors,
      aliases: Object.fromEntries([...autoAliases.entries()].sort((a, b) => a[0].localeCompare(b[0]))),
    };
  }

  // ── Guard 3: Cross-Discipline Jingle-Jangle Semantics Guard ───────────────

  function buildAtomTokenIndex(atoms) {
    const atomTokens = new Array(atoms.length);
    const postings = new Map(); // lemma -> number[] (atom indices)
    for (let idx = 0; idx < atoms.length; idx++) {
      const a = atoms[idx];
      const toks = (String(a.verbatimQuote || "").toLowerCase().match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*/gu) || [])
        .map(lemmatizeToken);
      atomTokens[idx] = toks;
      const seenInAtom = new Set();
      for (let t = 0; t < toks.length; t++) {
        const w = toks[t];
        if (!w || seenInAtom.has(w)) continue;
        seenInAtom.add(w);
        let arr = postings.get(w);
        if (!arr) {
          arr = [];
          postings.set(w, arr);
        }
        arr.push(idx);
      }
    }
    return { atomTokens, postings };
  }

  function buildContextVectorForTermIndexed(termId, sourceIdSet, atoms, tokenIndex) {
    const vec = new Map();
    const targetWords = String(termId || "").split(" ").filter(Boolean);
    if (!targetWords.length) return vec;
    const candidateIdxs = tokenIndex.postings.get(targetWords[0]);
    if (!candidateIdxs || !candidateIdxs.length) return vec;

    for (let ci = 0; ci < candidateIdxs.length; ci++) {
      const idx = candidateIdxs[ci];
      const a = atoms[idx];
      if (sourceIdSet && !sourceIdSet.has(a.sourceId)) continue;
      const toks = tokenIndex.atomTokens[idx];
      for (let i = 0; i < toks.length; i++) {
        if (toks[i] !== targetWords[0]) continue;
        let match = true;
        for (let k = 1; k < targetWords.length; k++) {
          if (toks[i + k] !== targetWords[k]) {
            match = false;
            break;
          }
        }
        if (!match) continue;
        const lo = Math.max(0, i - 12);
        const hi = Math.min(toks.length - 1, i + targetWords.length - 1 + 12);
        for (let j = lo; j <= hi; j++) {
          if (j >= i && j < i + targetWords.length) continue;
          const w = toks[j];
          if (!w || w.length < 3 || ACADEMIC_STOPWORDS.has(w)) continue;
          vec.set(w, (vec.get(w) || 0) + 1);
        }
      }
    }
    return normalizeSparse(vec);
  }

  function guardJingleJangleSemantics(corpus, conceptData, communities = null) {
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    const jingleWarnings = new Map(); // `${termId}|${cA}|${cB}` -> { cosine, penalty }
    const jangleAliases = Object.assign({}, (conceptData && conceptData.aliases) || {});
    const tokenIndex = buildAtomTokenIndex(atoms);

    // Pre-index Slot 5 definition atoms per conceptId for O(1) lookup
    const slot5AtomsByConcept = new Map();
    const slot5TokCache = new Map();
    for (let idx = 0; idx < atoms.length; idx++) {
      const a = atoms[idx];
      if (String(a.slotNum) !== "5" || !Array.isArray(a.concepts)) continue;
      for (const cid of a.concepts) {
        let arr = slot5AtomsByConcept.get(cid);
        if (!arr) {
          arr = [];
          slot5AtomsByConcept.set(cid, arr);
        }
        arr.push(idx);
      }
    }
    const getSlot5Toks = (idx) => {
      let s = slot5TokCache.get(idx);
      if (!s) {
        s = quickTokenSet(atoms[idx].verbatimQuote);
        slot5TokCache.set(idx, s);
      }
      return s;
    };

    // 1. Jangle second-order distributional context similarity across top concepts
    const topConcepts = [...((conceptData && conceptData.concepts) || new Map()).values()]
      .sort((a, b) => b.totalBm25 - a.totalBm25 || a.conceptId.localeCompare(b.conceptId))
      .slice(0, 60);
    const globalCtx = new Map();
    for (const c of topConcepts) {
      globalCtx.set(c.conceptId, buildContextVectorForTermIndexed(c.conceptId, null, atoms, tokenIndex));
    }
    for (let i = 0; i < topConcepts.length; i++) {
      for (let j = i + 1; j < topConcepts.length; j++) {
        const c1 = topConcepts[i].conceptId;
        const c2 = topConcepts[j].conceptId;
        if (c1.includes(c2) || c2.includes(c1)) continue;
        const cos = cosineSparse(globalCtx.get(c1), globalCtx.get(c2));
        if (cos >= 0.62) {
          const [canon, alias] = c1.localeCompare(c2) <= 0 ? [c1, c2] : [c2, c1];
          if (!jangleAliases[alias]) jangleAliases[alias] = canon;
        }
      }
    }

    // 2. Jingle polysemy detector across cluster pairs (pre-computed once per (cluster, unigram))
    const scoreJingleVectors = (termId, ctxA, ctxB, setA, setB) => {
      if (ctxA.size < 2 || ctxB.size < 2) {
        return { isPolysemous: false, contextCosine: 0, gamma: 1.0 };
      }
      const ctxCos = cosineSparse(ctxA, ctxB);
      let defOverlap = 0;
      if (ctxCos < 0.12) {
        const s5Idxs = slot5AtomsByConcept.get(termId) || [];
        if (s5Idxs.length) {
          const slot5A = new Set();
          const slot5B = new Set();
          for (const idx of s5Idxs) {
            const sid = atoms[idx].sourceId;
            const inA = setA.has(sid);
            const inB = setB.has(sid);
            if (!inA && !inB) continue;
            const toks = getSlot5Toks(idx);
            if (inA) for (const t of toks) if (t !== termId) slot5A.add(t);
            if (inB) for (const t of toks) if (t !== termId) slot5B.add(t);
          }
          for (const t of slot5A) if (slot5B.has(t)) { defOverlap++; break; }
        }
      }
      const isPolysemous = ctxCos < 0.12 && defOverlap === 0;
      return {
        isPolysemous,
        contextCosine: Math.round(ctxCos * 1000) / 1000,
        gamma: isPolysemous ? 0.45 : 1.0,
      };
    };

    const evaluateJingleForPair = (termId, setA, setB) => {
      const isMultiWord = String(termId || "").trim().includes(" ");
      if (isMultiWord) {
        return { isPolysemous: false, contextCosine: 1.0, gamma: 1.0 };
      }
      const ctxA = buildContextVectorForTermIndexed(termId, setA, atoms, tokenIndex);
      const ctxB = buildContextVectorForTermIndexed(termId, setB, atoms, tokenIndex);
      return scoreJingleVectors(termId, ctxA, ctxB, setA, setB);
    };

    if (Array.isArray(communities) && communities.length >= 2) {
      const unigramTop = topConcepts.filter((c) => !String(c.conceptId || "").trim().includes(" "));
      const commSets = communities.map((c) => new Set(c.memberSourceIds));
      // Precompute context vectors ONCE per (clusterIdx, unigram) instead of O(K^2 * C * A)
      const clusterCtxCache = communities.map(() => new Map());
      for (let i = 0; i < communities.length; i++) {
        const setI = commSets[i];
        const mapI = clusterCtxCache[i];
        for (const c of unigramTop) {
          const v = buildContextVectorForTermIndexed(c.conceptId, setI, atoms, tokenIndex);
          if (v.size >= 2) mapI.set(c.conceptId, v);
        }
      }
      for (let i = 0; i < communities.length; i++) {
        const mapI = clusterCtxCache[i];
        if (!mapI.size) continue;
        for (let j = i + 1; j < communities.length; j++) {
          const mapJ = clusterCtxCache[j];
          if (!mapJ.size) continue;
          const cA = communities[i];
          const cB = communities[j];
          for (const [termId, ctxA] of mapI.entries()) {
            const ctxB = mapJ.get(termId);
            if (!ctxB) continue;
            const res = scoreJingleVectors(termId, ctxA, ctxB, commSets[i], commSets[j]);
            if (res.isPolysemous) {
              jingleWarnings.set(`${termId}|${cA.clusterId}|${cB.clusterId}`, res);
              jingleWarnings.set(`${termId}|${cB.clusterId}|${cA.clusterId}`, res);
            }
          }
        }
      }
    }

    return {
      jingleWarnings,
      jangleAliases,
      evaluateJingleForPair,
    };
  }

  // ── Coupled Graphs G_P & G_C ──────────────────────────────────────────────

  function doesSourceCiteTarget(u, v) {
    if (!u || !v || u.sourceId === v.sourceId) return false;
    const refs = u.citedReferences || {};
    if (v.doi && Array.isArray(refs.dois) && refs.dois.includes(v.doi)) return true;
    if (v.citekey && Array.isArray(refs.citekeys) && refs.citekeys.some((c) => c.toLowerCase() === v.citekey.toLowerCase())) {
      return true;
    }
    if (v.zotero && v.zotero.parentKey && Array.isArray(refs.zoteroKeys) && refs.zoteroKeys.includes(v.zotero.parentKey.toUpperCase())) {
      return true;
    }
    if (v.authorSurnamesNorm && v.authorSurnamesNorm.length && v.year && Array.isArray(refs.authorYearKeys)) {
      const ay = `${v.authorSurnamesNorm[0]}:${v.year}`;
      if (refs.authorYearKeys.includes(ay)) return true;
    }
    return false;
  }

  function bibliographicCoupling(u, v) {
    const buildSet = (s) => {
      const refs = (s && s.citedReferences) || {};
      return new Set([
        ...(refs.dois || []).map((x) => `d:${x}`),
        ...(refs.citekeys || []).map((x) => `c:${x.toLowerCase()}`),
        ...(refs.zoteroKeys || []).map((x) => `z:${x}`),
        ...(refs.authorYearKeys || []).map((x) => `a:${x}`),
      ]);
    };
    const rU = buildSet(u);
    const rV = buildSet(v);
    if (!rU.size || !rV.size) return 0;
    let inter = 0;
    for (const x of rU) if (rV.has(x)) inter++;
    return inter / Math.sqrt(rU.size * rV.size);
  }

  function buildCorpusGraphs(corpus, conceptData, opts = {}) {
    const sources = (Array.isArray(corpus && corpus.sources) ? corpus.sources : [])
      .slice()
      .sort((a, b) => a.sourceId.localeCompare(b.sourceId));
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    const tauP = opts.paperEdgeThreshold != null ? Number(opts.paperEdgeThreshold) : 0.12;

    // Paper Graph G_P
    const paperNodes = sources.map((s) => s.sourceId);
    const paperEdges = [];
    const citationPairs = new Set();
    const adjCount = new Map(paperNodes.map((id) => [id, 0]));
    const bestBackupEdge = new Map();

    for (let i = 0; i < sources.length; i++) {
      for (let j = i + 1; j < sources.length; j++) {
        const u = sources[i];
        const v = sources[j];
        const uCitesV = doesSourceCiteTarget(u, v);
        const vCitesU = doesSourceCiteTarget(v, u);
        const directCite = uCitesV || vCitesU ? 1 : 0;
        if (directCite) {
          citationPairs.add(`${u.sourceId}|${v.sourceId}`);
          citationPairs.add(`${v.sourceId}|${u.sourceId}`);
        }
        const lexCos = cosineSparse(conceptData.sourceVectors.get(u.sourceId), conceptData.sourceVectors.get(v.sourceId));
        const bib = bibliographicCoupling(u, v);
        const weight = Math.round((0.70 * lexCos + 0.20 * directCite + 0.10 * bib) * 10000) / 10000;

        const edgeObj = {
          u: u.sourceId,
          v: v.sourceId,
          weight,
          lexCos: Math.round(lexCos * 10000) / 10000,
          directCite: Boolean(directCite),
          uCitesV,
          vCitesU,
          bibCoupling: Math.round(bib * 10000) / 10000,
        };

        if (weight >= tauP) {
          paperEdges.push(edgeObj);
          adjCount.set(u.sourceId, adjCount.get(u.sourceId) + 1);
          adjCount.set(v.sourceId, adjCount.get(v.sourceId) + 1);
        } else if (sources.length <= 10 && weight >= 0.05) {
          for (const id of [u.sourceId, v.sourceId]) {
            const prev = bestBackupEdge.get(id);
            if (!prev || weight > prev.weight) bestBackupEdge.set(id, edgeObj);
          }
        }
      }
    }

    // Small-corpus degree-0 rescue
    if (sources.length <= 10) {
      const addedKeys = new Set(paperEdges.map((e) => `${e.u}|${e.v}`));
      for (const id of paperNodes) {
        if ((adjCount.get(id) || 0) === 0 && bestBackupEdge.has(id)) {
          const e = bestBackupEdge.get(id);
          const k = `${e.u}|${e.v}`;
          if (!addedKeys.has(k)) {
            addedKeys.add(k);
            paperEdges.push(e);
          }
        }
      }
    }

    paperEdges.sort((a, b) => a.u.localeCompare(b.u) || a.v.localeCompare(b.v));

    // Concept Co-Occurrence Graph G_C (top M concepts, default 250, configurable 50..600)
    const rawMaxConcepts = Number(opts && opts.maxConcepts);
    const maxConcepts = Number.isFinite(rawMaxConcepts) && rawMaxConcepts > 0
      ? Math.max(50, Math.min(600, Math.round(rawMaxConcepts)))
      : 250;
    const topConcepts = [...conceptData.concepts.values()]
      .sort((a, b) => b.totalBm25 - a.totalBm25 || a.conceptId.localeCompare(b.conceptId))
      .slice(0, maxConcepts);
    const topSet = new Set(topConcepts.map((c) => c.conceptId));
    const conceptNodes = topConcepts.map((c) => c.conceptId).sort();

    const pairW = new Map();
    const addPairW = (a, b, delta) => {
      if (a === b || delta <= 0) return;
      const [x, y] = a.localeCompare(b) < 0 ? [a, b] : [b, a];
      const k = `${x}\t${y}`;
      pairW.set(k, (pairW.get(k) || 0) + delta);
    };

    // Same-atom co-occurrence
    for (const a of atoms) {
      const cs = (a.concepts || []).filter((c) => topSet.has(c));
      for (let i = 0; i < cs.length; i++) {
        for (let j = i + 1; j < cs.length; j++) {
          const idfMin = Math.min(conceptData.conceptIdf.get(cs[i]) || 0.5, conceptData.conceptIdf.get(cs[j]) || 0.5);
          addPairW(cs[i], cs[j], idfMin);
        }
      }
    }

    // Same-source BM25 co-occurrence
    for (const s of sources) {
      const bm = conceptData.sourceRawBm25.get(s.sourceId);
      if (!bm) continue;
      const entries = [...bm.entries()].filter(([cid]) => topSet.has(cid));
      for (let i = 0; i < entries.length; i++) {
        for (let j = i + 1; j < entries.length; j++) {
          addPairW(entries[i][0], entries[j][0], 0.35 * Math.sqrt(entries[i][1] * entries[j][1]));
        }
      }
    }

    const posPairs = [...pairW.entries()]
      .map(([k, w]) => {
        const [u, v] = k.split("\t");
        return { u, v, weight: Math.round(w * 10000) / 10000 };
      })
      .sort((a, b) => a.weight - b.weight || a.u.localeCompare(b.u) || a.v.localeCompare(b.v));

    const p60 = posPairs.length ? posPairs[Math.floor(posPairs.length * 0.6)].weight : 0;
    const filtered = posPairs.filter((e) => e.weight >= p60);

    // Cap at top 15 neighbors per concept
    const degMap = new Map();
    const conceptEdges = [];
    for (const e of filtered.slice().sort((a, b) => b.weight - a.weight || a.u.localeCompare(b.u) || a.v.localeCompare(b.v))) {
      const du = degMap.get(e.u) || 0;
      const dv = degMap.get(e.v) || 0;
      if (du >= 15 || dv >= 15) continue;
      degMap.set(e.u, du + 1);
      degMap.set(e.v, dv + 1);
      conceptEdges.push(e);
    }
    conceptEdges.sort((a, b) => a.u.localeCompare(b.u) || a.v.localeCompare(b.v));

    return {
      paperGraph: { nodes: paperNodes, edges: paperEdges },
      conceptGraph: { nodes: conceptNodes, edges: conceptEdges },
      citationPairs,
    };
  }

  // ── 100% Deterministic Louvain Community Detection + Traag BFS Split ──────

  function detectCommunitiesLouvain(graph, { resolution = 1.0, sources = [], conceptData = null } = {}) {
    const nodes = (Array.isArray(graph && graph.nodes) ? graph.nodes : []).slice().sort();
    const edges = Array.isArray(graph && graph.edges) ? graph.edges : [];
    const gamma = Math.max(0.2, Math.min(3.0, Number(resolution) || 1.0));
    const n = nodes.length;
    if (n === 0) return { communities: [], nodeToCluster: {}, modularity: 0 };

    const origAdj = new Map(nodes.map((id) => [id, new Map()]));
    for (const e of edges) {
      if (!origAdj.has(e.u) || !origAdj.has(e.v) || e.weight <= 0) continue;
      origAdj.get(e.u).set(e.v, (origAdj.get(e.u).get(e.v) || 0) + e.weight);
      origAdj.get(e.v).set(e.u, (origAdj.get(e.v).get(e.u) || 0) + e.weight);
    }

    // Active super-node representation
    let curNodes = nodes.map((id) => ({ id, members: [id] }));
    let curAdj = new Map(nodes.map((id) => [id, new Map(origAdj.get(id))]));
    let curSelf = new Map(nodes.map((id) => [id, 0]));

    const computeModularity = (cNodes, cAdj, cSelf, commOf) => {
      let twoM = 0;
      for (const u of cNodes) {
        twoM += (cSelf.get(u.id) || 0) * 2;
        for (const w of (cAdj.get(u.id) || new Map()).values()) twoM += w;
      }
      if (twoM <= 0) return 0;
      const totByC = new Map();
      const inByC = new Map();
      for (const u of cNodes) {
        const cu = commOf.get(u.id);
        let deg = (cSelf.get(u.id) || 0) * 2;
        inByC.set(cu, (inByC.get(cu) || 0) + (cSelf.get(u.id) || 0) * 2);
        for (const [vid, w] of (cAdj.get(u.id) || new Map()).entries()) {
          deg += w;
          if (commOf.get(vid) === cu) inByC.set(cu, (inByC.get(cu) || 0) + w);
        }
        totByC.set(cu, (totByC.get(cu) || 0) + deg);
      }
      let Q = 0;
      for (const [c, tot] of totByC.entries()) {
        const inn = inByC.get(c) || 0;
        Q += inn / twoM - gamma * Math.pow(tot / twoM, 2);
      }
      return Q;
    };

    let prevQ = -Infinity;

    for (let level = 0; level < 10; level++) {
      let twoM = 0;
      const deg = new Map();
      for (const u of curNodes) {
        let d = (curSelf.get(u.id) || 0) * 2;
        for (const w of (curAdj.get(u.id) || new Map()).values()) d += w;
        deg.set(u.id, d);
        twoM += d;
      }
      if (twoM <= 0) break;

      const commOf = new Map(curNodes.map((u) => [u.id, u.id]));
      const totByC = new Map(curNodes.map((u) => [u.id, deg.get(u.id)]));
      const membersByC = new Map(curNodes.map((u) => [u.id, new Set([u.id])]));
      const minMemberOfC = (cId) => {
        const ms = membersByC.get(cId);
        if (!ms || !ms.size) return cId;
        let best = null;
        for (const id of ms) if (best === null || id < best) best = id;
        return best;
      };

      // Deterministic vertex order: (weightedDegree desc, id asc)
      const orderedIds = curNodes
        .map((u) => u.id)
        .sort((a, b) => (deg.get(b) - deg.get(a)) || a.localeCompare(b));

      let anyMoved = false;
      for (let sweep = 0; sweep < 25; sweep++) {
        let maxGain = 0;
        let movedThisSweep = false;

        for (const uid of orderedIds) {
          const curC = commOf.get(uid);
          const ki = deg.get(uid) || 0;
          if (ki <= 0) continue;

          // Remove uid from curC
          totByC.set(curC, (totByC.get(curC) || 0) - ki);
          membersByC.get(curC).delete(uid);

          // Sum weights to neighboring communities
          const neighW = new Map();
          neighW.set(curC, 0);
          for (const [vid, w] of (curAdj.get(uid) || new Map()).entries()) {
            const vc = commOf.get(vid);
            neighW.set(vc, (neighW.get(vc) || 0) + w);
          }

          const curIn = neighW.get(curC) || 0;
          const curTot = totByC.get(curC) || 0;
          const baseScore = curIn / (twoM / 2) - gamma * ((curTot * ki) / (twoM * twoM / 2));

          let bestC = curC;
          let bestDelta = 0;
          let bestMinMem = minMemberOfC(curC);

          for (const [candC, kIn] of [...neighW.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
            if (candC === curC) continue;
            const cTot = totByC.get(candC) || 0;
            const candScore = kIn / (twoM / 2) - gamma * ((cTot * ki) / (twoM * twoM / 2));
            const delta = candScore - baseScore;
            if (delta > bestDelta + 1e-12) {
              bestDelta = delta;
              bestC = candC;
              bestMinMem = minMemberOfC(candC);
            } else if (Math.abs(delta - bestDelta) <= 1e-12 && delta > 1e-12) {
              const candMin = minMemberOfC(candC);
              if (candMin < bestMinMem) {
                bestC = candC;
                bestMinMem = candMin;
              }
            }
          }

          commOf.set(uid, bestC);
          totByC.set(bestC, (totByC.get(bestC) || 0) + ki);
          if (!membersByC.has(bestC)) membersByC.set(bestC, new Set());
          membersByC.get(bestC).add(uid);

          if (bestC !== curC && bestDelta > 1e-12) {
            movedThisSweep = true;
            anyMoved = true;
            if (bestDelta > maxGain) maxGain = bestDelta;
          }
        }
        if (!movedThisSweep || maxGain < 1e-6) break;
      }

      const newQ = computeModularity(curNodes, curAdj, curSelf, commOf);
      if (!anyMoved || newQ - prevQ <= 1e-6) break;
      prevQ = newQ;

      // Phase 2: Aggregate super-nodes
      const nextGroups = new Map();
      for (const u of curNodes) {
        const c = commOf.get(u.id);
        if (!nextGroups.has(c)) nextGroups.set(c, []);
        nextGroups.get(c).push(u);
      }
      if (nextGroups.size === curNodes.length) break;

      const nextNodes = [];
      const superIdOfOld = new Map();
      for (const grp of nextGroups.values()) {
        const allMem = grp.flatMap((g) => g.members).sort();
        const sid = allMem[0];
        nextNodes.push({ id: sid, members: allMem });
        for (const g of grp) superIdOfOld.set(g.id, sid);
      }
      nextNodes.sort((a, b) => a.id.localeCompare(b.id));

      const nextAdj = new Map(nextNodes.map((u) => [u.id, new Map()]));
      const nextSelf = new Map(nextNodes.map((u) => [u.id, 0]));
      for (const u of curNodes) {
        const su = superIdOfOld.get(u.id);
        nextSelf.set(su, nextSelf.get(su) + (curSelf.get(u.id) || 0));
        for (const [vid, w] of (curAdj.get(u.id) || new Map()).entries()) {
          const sv = superIdOfOld.get(vid);
          if (su === sv) {
            nextSelf.set(su, nextSelf.get(su) + w / 2);
          } else {
            nextAdj.get(su).set(sv, (nextAdj.get(su).get(sv) || 0) + w);
          }
        }
      }
      curNodes = nextNodes;
      curAdj = nextAdj;
      curSelf = nextSelf;
    }

    // Connectedness Post-Pass (Traag Guard): split internally disconnected communities
    const connectedGroups = [];
    for (const sup of curNodes) {
      const memberSet = new Set(sup.members);
      const visited = new Set();
      for (const startId of sup.members.slice().sort()) {
        if (visited.has(startId)) continue;
        const comp = [];
        const q = [startId];
        visited.add(startId);
        while (q.length) {
          const cur = q.shift();
          comp.push(cur);
          const nbrs = [...(origAdj.get(cur) || new Map()).keys()].sort();
          for (const nb of nbrs) {
            if (memberSet.has(nb) && !visited.has(nb)) {
              visited.add(nb);
              q.push(nb);
            }
          }
        }
        comp.sort();
        connectedGroups.push(comp);
      }
    }

    const srcById = new Map((Array.isArray(sources) ? sources : []).map((s) => [s.sourceId, s]));
    const minYearOf = (ids) => {
      const yrs = ids.map((id) => srcById.get(id) && srcById.get(id).year).filter((y) => Number.isFinite(y));
      return yrs.length ? Math.min(...yrs) : 9999;
    };

    connectedGroups.sort((a, b) => {
      if (b.length !== a.length) return b.length - a.length;
      const ya = minYearOf(a);
      const yb = minYearOf(b);
      if (ya !== yb) return ya - yb;
      return a[0].localeCompare(b[0]);
    });

    const nodeToCluster = {};
    const communities = connectedGroups.map((members, idx) => {
      const clusterId = `cluster_${idx + 1}`;
      for (const m of members) nodeToCluster[m] = clusterId;

      // Auto-name cluster from top 3 TF-IDF concepts
      const conceptSums = new Map();
      if (conceptData && conceptData.sourceRawBm25) {
        for (const m of members) {
          const bm = conceptData.sourceRawBm25.get(m);
          if (!bm) continue;
          for (const [cid, sc] of bm.entries()) {
            conceptSums.set(cid, (conceptSums.get(cid) || 0) + sc);
          }
        }
      }
      const rankedConcepts = [...conceptSums.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([cid]) => {
          const cm = conceptData && conceptData.concepts && conceptData.concepts.get(cid);
          return cm ? cm.displayLabel : cid;
        });
      const topConcepts = [];
      for (const term of rankedConcepts) {
        const tl = term.toLowerCase();
        if (topConcepts.some((ex) => ex.toLowerCase().includes(tl) || tl.includes(ex.toLowerCase()))) continue;
        topConcepts.push(term);
        if (topConcepts.length >= 3) break;
      }

      const yrs = members.map((id) => srcById.get(id) && srcById.get(id).year).filter((y) => Number.isFinite(y)).sort((a, b) => a - b);
      const medianYear = yrs.length ? yrs[Math.floor(yrs.length / 2)] : null;
      const label = topConcepts.length
        ? topConcepts.map((t) => t.replace(/\b\w/g, (ch) => ch.toUpperCase())).join(" · ")
        : `Cluster ${idx + 1}`;

      return {
        clusterId,
        label,
        topConcepts,
        memberSourceIds: members,
        size: members.length,
        medianYear,
      };
    });

    const finalCommMap = new Map(Object.entries(nodeToCluster));
    const finalMod = computeModularity(
      nodes.map((id) => ({ id, members: [id] })),
      origAdj,
      new Map(nodes.map((id) => [id, 0])),
      finalCommMap
    );

    return {
      communities,
      nodeToCluster,
      modularity: Math.round(finalMod * 10000) / 10000,
    };
  }

  // ── Exact Weighted Brandes Betweenness Centrality (Pure-JS Min-Heap) ──────

  class BinaryMinHeap {
    constructor() {
      this.arr = [];
    }
    get size() {
      return this.arr.length;
    }
    push(item) {
      this.arr.push(item);
      this._up(this.arr.length - 1);
    }
    pop() {
      if (!this.arr.length) return null;
      const top = this.arr[0];
      const last = this.arr.pop();
      if (this.arr.length) {
        this.arr[0] = last;
        this._down(0);
      }
      return top;
    }
    _cmp(a, b) {
      if (a.dist !== b.dist) return a.dist - b.dist;
      return a.id.localeCompare(b.id);
    }
    _up(i) {
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (this._cmp(this.arr[i], this.arr[p]) < 0) {
          const tmp = this.arr[i];
          this.arr[i] = this.arr[p];
          this.arr[p] = tmp;
          i = p;
        } else break;
      }
    }
    _down(i) {
      const n = this.arr.length;
      while (true) {
        let best = i;
        const l = i * 2 + 1;
        const r = i * 2 + 2;
        if (l < n && this._cmp(this.arr[l], this.arr[best]) < 0) best = l;
        if (r < n && this._cmp(this.arr[r], this.arr[best]) < 0) best = r;
        if (best !== i) {
          const tmp = this.arr[i];
          this.arr[i] = this.arr[best];
          this.arr[best] = tmp;
          i = best;
        } else break;
      }
    }
  }

  function computeBrandesBetweenness(graph) {
    const nodes = (Array.isArray(graph && graph.nodes) ? graph.nodes : []).slice().sort();
    const edges = Array.isArray(graph && graph.edges) ? graph.edges : [];
    const n = nodes.length;
    const cb = {};
    for (let i = 0; i < n; i++) cb[nodes[i]] = 0;
    if (n <= 2) return cb;

    const idToIdx = new Map();
    for (let i = 0; i < n; i++) idToIdx.set(nodes[i], i);

    // Deduplicate undirected parallel edges and ignore self-loops (u === v)
    const pairWeights = new Map();
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      if (!e || !(e.weight > 0)) continue;
      const u = idToIdx.get(e.u);
      const v = idToIdx.get(e.v);
      if (u === undefined || v === undefined || u === v) continue;
      const a = u < v ? u : v;
      const b = u < v ? v : u;
      const key = a * n + b;
      pairWeights.set(key, (pairWeights.get(key) || 0) + Number(e.weight));
    }

    const adjPairs = Array.from({ length: n }, () => []);
    for (const [key, w] of pairWeights.entries()) {
      const a = Math.floor(key / n);
      const b = key - a * n;
      const len = 1 / Math.max(0.01, w);
      adjPairs[a].push({ to: b, len });
      adjPairs[b].push({ to: a, len });
    }
    const adjTo = new Array(n);
    const adjLen = new Array(n);
    for (let i = 0; i < n; i++) {
      adjPairs[i].sort((x, y) => x.to - y.to);
      const deg = adjPairs[i].length;
      const toArr = new Int32Array(deg);
      const lenArr = new Float64Array(deg);
      for (let j = 0; j < deg; j++) {
        toArr[j] = adjPairs[i][j].to;
        lenArr[j] = adjPairs[i][j].len;
      }
      adjTo[i] = toArr;
      adjLen[i] = lenArr;
    }

    // Deterministic k-pivot Brandes sampling for large graphs (n > 400) keeps runtime well under 250ms at n = 5,000
    const MAX_EXACT_NODES = 400;
    const PIVOT_COUNT = 256;
    const pivots = [];
    if (n <= MAX_EXACT_NODES) {
      for (let s = 0; s < n; s++) pivots.push(s);
    } else {
      const used = new Uint8Array(n);
      for (let k = 0; k < PIVOT_COUNT; k++) {
        const idx = Math.floor((k * n) / PIVOT_COUNT);
        if (!used[idx]) {
          used[idx] = 1;
          pivots.push(idx);
        }
      }
    }

    const EPS = 1e-9;
    const cbArr = new Float64Array(n);
    const dist = new Float64Array(n);
    const sigma = new Float64Array(n);
    const delta = new Float64Array(n);
    const stack = new Int32Array(n);
    const pred = Array.from({ length: n }, () => []);

    // Compact integer min-heap backed by typed arrays
    let heapCap = Math.max(64, n * 2);
    let heapId = new Int32Array(heapCap);
    let heapDist = new Float64Array(heapCap);
    let heapSize = 0;
    const heapPush = (id, d) => {
      if (heapSize >= heapCap) {
        heapCap *= 2;
        const ni = new Int32Array(heapCap);
        ni.set(heapId);
        heapId = ni;
        const nd = new Float64Array(heapCap);
        nd.set(heapDist);
        heapDist = nd;
      }
      let i = heapSize++;
      heapId[i] = id;
      heapDist[i] = d;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heapDist[p] <= heapDist[i]) break;
        const ti = heapId[p]; heapId[p] = heapId[i]; heapId[i] = ti;
        const td = heapDist[p]; heapDist[p] = heapDist[i]; heapDist[i] = td;
        i = p;
      }
    };
    const heapPopId = () => {
      const topId = heapId[0];
      const last = --heapSize;
      if (last > 0) {
        heapId[0] = heapId[last];
        heapDist[0] = heapDist[last];
        let i = 0;
        while (true) {
          const l = (i << 1) + 1;
          const r = l + 1;
          let best = i;
          if (l < heapSize && heapDist[l] < heapDist[best]) best = l;
          if (r < heapSize && heapDist[r] < heapDist[best]) best = r;
          if (best === i) break;
          const ti = heapId[i]; heapId[i] = heapId[best]; heapId[best] = ti;
          const td = heapDist[i]; heapDist[i] = heapDist[best]; heapDist[best] = td;
          i = best;
        }
      }
      return topId;
    };

    for (let pi = 0; pi < pivots.length; pi++) {
      const s = pivots[pi];
      dist.fill(Infinity);
      sigma.fill(0);
      delta.fill(0);
      for (let i = 0; i < n; i++) pred[i].length = 0;
      let stackTop = 0;
      heapSize = 0;

      sigma[s] = 1;
      dist[s] = 0;
      heapPush(s, 0);

      while (heapSize > 0) {
        const curDist = heapDist[0];
        const u = heapPopId();
        if (curDist > dist[u] + EPS) continue;
        stack[stackTop++] = u;
        const neighbors = adjTo[u];
        const lengths = adjLen[u];
        const su = sigma[u];
        for (let j = 0; j < neighbors.length; j++) {
          const w = neighbors[j];
          const alt = curDist + lengths[j];
          const dw = dist[w];
          if (alt < dw - EPS) {
            dist[w] = alt;
            sigma[w] = su;
            pred[w].length = 0;
            pred[w].push(u);
            heapPush(w, alt);
          } else if (Math.abs(alt - dw) <= EPS) {
            sigma[w] += su;
            const pw = pred[w];
            if (pw.indexOf(u) === -1) pw.push(u);
          }
        }
      }

      while (stackTop > 0) {
        const w = stack[--stackTop];
        const sw = sigma[w];
        if (sw > 0) {
          const coeff = (1 + delta[w]) / sw;
          const pw = pred[w];
          for (let j = 0; j < pw.length; j++) {
            const v = pw[j];
            delta[v] += sigma[v] * coeff;
          }
        }
        if (w !== s) {
          cbArr[w] += delta[w];
        }
      }
    }

    // Undirected graph normalization: divide by (n-1)*(n-2), scaled by n / pivots.length when sampled
    const scale = n / pivots.length;
    const norm = (n - 1) * (n - 2);
    for (let i = 0; i < n; i++) {
      cb[nodes[i]] = Math.round(((cbArr[i] * scale) / norm) * 10000) / 10000;
    }
    return cb;
  }

  // ── Structural Hole & Swanson A-B-C Bridge Detector (§2.3) ────────────────

  function detectSwansonBridges(corpus, conceptData, communitiesResult, graphs, conceptBetweenness, jingleGuard) {
    const sources = Array.isArray(corpus && corpus.sources) ? corpus.sources : [];
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    const communities = (communitiesResult && communitiesResult.communities) || [];
    const citationPairs = (graphs && graphs.citationPairs) || new Set();
    const srcById = new Map(sources.map((s) => [s.sourceId, s]));

    if (communities.length < 2) {
      return { structuralHoles: [], swansonBridges: [] };
    }

    // Normalized concept activation per source:
    // - normActivation (BM25-normalized) for distinctive cluster constructs A and C
    // - pivotActivation (TF-normalized within source) for cross-cluster pivots B so bridging mechanisms present across many papers are not penalized by low IDF
    const normActivation = new Map(); // sourceId -> Map<conceptId, number>
    const pivotActivation = new Map(); // sourceId -> Map<conceptId, number>
    for (const s of sources) {
      const bm = conceptData.sourceRawBm25.get(s.sourceId) || new Map();
      const tfMap = (conceptData.sourceWeightedTf && conceptData.sourceWeightedTf.get(s.sourceId)) || bm;
      let mxBm = 0;
      let mxTf = 0;
      for (const v of bm.values()) if (v > mxBm) mxBm = v;
      for (const v of tfMap.values()) if (v > mxTf) mxTf = v;
      const nm = new Map();
      const pm = new Map();
      for (const [cid, sc] of bm.entries()) {
        nm.set(cid, sc / (mxBm || 1));
        const tfVal = tfMap.get(cid) || 0;
        pm.set(cid, Math.min(1, Math.max(sc / (mxBm || 1), tfVal / (mxTf || 1))));
      }
      normActivation.set(s.sourceId, nm);
      pivotActivation.set(s.sourceId, pm);
    }

    // Cluster activation a(c, C) = max_{u in C} b_hat(c, u) + precomputed pivot cluster coverage & pivot->sources index O(N*P)
    const clusterActivation = new Map(); // clusterId -> Map<conceptId, number>
    const clusterPivotCov = new Map(); // clusterId -> Map<conceptId, ratio>
    const clusterPivotSources = new Map(); // clusterId -> Map<conceptId, Array<{ sid, bVal }>>
    for (const comm of communities) {
      const cm = new Map();
      const covCounts = new Map();
      const pivSrcMap = new Map();
      const memberLen = Math.max(1, comm.memberSourceIds.length);
      for (const sid of comm.memberSourceIds) {
        const nm = normActivation.get(sid) || new Map();
        for (const [cid, val] of nm.entries()) {
          if (val > (cm.get(cid) || 0)) cm.set(cid, val);
        }
        const pm = pivotActivation.get(sid) || nm;
        for (const [cid, val] of pm.entries()) {
          if (val >= 0.2) covCounts.set(cid, (covCounts.get(cid) || 0) + 1);
          if (val >= 0.28) {
            let list = pivSrcMap.get(cid);
            if (!list) {
              list = [];
              pivSrcMap.set(cid, list);
            }
            list.push({ sid, bVal: val });
          }
        }
      }
      const covRatios = new Map();
      for (const [cid, cnt] of covCounts.entries()) covRatios.set(cid, cnt / memberLen);
      for (const list of pivSrcMap.values()) {
        list.sort((x, y) => y.bVal - x.bVal || x.sid.localeCompare(y.sid));
      }
      clusterActivation.set(comm.clusterId, cm);
      clusterPivotCov.set(comm.clusterId, covRatios);
      clusterPivotSources.set(comm.clusterId, pivSrcMap);
    }

    // Check which concepts exist in each source for strict novelty invariant
    const sourcesWithConcept = new Map();
    for (const s of sources) {
      const bm = conceptData.sourceRawBm25.get(s.sourceId) || new Map();
      for (const cid of bm.keys()) {
        if (!sourcesWithConcept.has(cid)) sourcesWithConcept.set(cid, new Set());
        sourcesWithConcept.get(cid).add(s.sourceId);
      }
    }

    const pairCooccurMemo = new Map();
    const pairAppearsTogetherInAnySource = (cA, cC) => {
      const mk = cA < cC ? `${cA}\u0000${cC}` : `${cC}\u0000${cA}`;
      if (pairCooccurMemo.has(mk)) return pairCooccurMemo.get(mk);
      const sA = sourcesWithConcept.get(cA);
      const sC = sourcesWithConcept.get(cC);
      let hit = false;
      if (sA && sC) {
        const [smaller, larger] = sA.size <= sC.size ? [sA, sC] : [sC, sA];
        for (const id of smaller) {
          if (larger.has(id)) { hit = true; break; }
        }
      }
      pairCooccurMemo.set(mk, hit);
      return hit;
    };

    // Pre-index grounding atoms by (sourceId, conceptId) and fallback top atom per source
    const atomsBySource = new Map();
    const atomsBySourceConcept = new Map(); // `${sourceId}|${conceptId}` -> atom[]
    const bestFallbackBySource = new Map();
    for (const a of atoms) {
      if (a.attributionClass === "prior-literature-claim") continue;
      const baseRank = (a.emphasis === "anchor" ? 0.5 : 0) + (!a.isAiFirstPass ? 0.2 : 0);
      if (!atomsBySource.has(a.sourceId)) atomsBySource.set(a.sourceId, []);
      atomsBySource.get(a.sourceId).push(a);
      const curFb = bestFallbackBySource.get(a.sourceId);
      if (!curFb || baseRank > curFb.rank) {
        bestFallbackBySource.set(a.sourceId, { atom: a, rank: baseRank });
      }
      const cs = a.concepts || [];
      for (let ci = 0; ci < cs.length; ci++) {
        const key = `${a.sourceId}|${cs[ci]}`;
        let arr = atomsBySourceConcept.get(key);
        if (!arr) {
          arr = [];
          atomsBySourceConcept.set(key, arr);
        }
        arr.push(a);
      }
    }

    const bestAtomMemo = new Map();
    const findBestGroundingAtom = (sourceId, term1, term2) => {
      const mKey = `${sourceId}|${term1}|${term2}`;
      if (bestAtomMemo.has(mKey)) return bestAtomMemo.get(mKey);
      const list1 = atomsBySourceConcept.get(`${sourceId}|${term1}`);
      const list2 = atomsBySourceConcept.get(`${sourceId}|${term2}`);
      let best = null;
      let bestSc = -1;
      const evalAtom = (a, has1, has2) => {
        const sc = (has1 && has2 ? 4 : has1 || has2 ? 2 : 0) + (a.emphasis === "anchor" ? 0.5 : 0) + (!a.isAiFirstPass ? 0.2 : 0);
        if (sc > bestSc) {
          bestSc = sc;
          best = a;
        }
      };
      if (list1 && list1.length) {
        const set2 = list2 && list2.length ? new Set(list2) : null;
        for (let i = 0; i < list1.length; i++) {
          const a = list1[i];
          evalAtom(a, true, Boolean(set2 && set2.has(a)));
        }
      }
      if (list2 && list2.length && bestSc < 4) {
        for (let i = 0; i < list2.length; i++) {
          evalAtom(list2[i], false, true);
        }
      }
      if (!best) {
        const fb = bestFallbackBySource.get(sourceId);
        best = fb ? fb.atom : null;
      }
      bestAtomMemo.set(mKey, best);
      return best;
    };

    const conceptWordSets = new Map();
    const getWordSet = (term) => {
      let s = conceptWordSets.get(term);
      if (!s) {
        s = new Set(String(term).split(" "));
        conceptWordSets.set(term, s);
      }
      return s;
    };
    const shareWord = (t1, t2) => {
      const s1 = getWordSet(t1);
      const s2 = getWordSet(t2);
      for (const w of s2) if (s1.has(w)) return true;
      return false;
    };

    const roleMultiplier = (atomU, atomV) => {
      if (!atomU || !atomV) return 1.0;
      const su = String(atomU.slotNum);
      const sv = String(atomV.slotNum);
      if (su === "4" && sv === "4") return 1.25;
      if ((su === "6" && sv === "7") || (su === "7" && sv === "6")) return 1.25;
      if ((su === "2" && (sv === "4" || sv === "5")) || (sv === "2" && (su === "4" || su === "5"))) return 1.25;
      return 1.0;
    };

    const structuralHoles = [];
    const swansonBridges = [];
    const allConcepts = [...conceptData.concepts.keys()].sort();

    for (let i = 0; i < communities.length; i++) {
      for (let j = i + 1; j < communities.length; j++) {
        const cp = communities[i];
        const cq = communities[j];
        const denom = Math.max(1, cp.memberSourceIds.length * cq.memberSourceIds.length);
        let citeCount = 0;
        let lexSum = 0;

        for (const u of cp.memberSourceIds) {
          for (const v of cq.memberSourceIds) {
            if (citationPairs.has(`${u}|${v}`)) citeCount++;
            lexSum += cosineSparse(conceptData.sourceVectors.get(u), conceptData.sourceVectors.get(v));
          }
        }
        const rhoCite = citeCount / denom;
        const rhoLex = lexSum / denom;

        const actP = clusterActivation.get(cp.clusterId) || new Map();
        const actQ = clusterActivation.get(cq.clusterId) || new Map();

        let bestPivotScore = 0;
        let bestPivotConcept = "";
        for (const b of allConcepts) {
          const ap = actP.get(b) || 0;
          const aq = actQ.get(b) || 0;
          if (ap <= 0 || aq <= 0) continue;
          const cbB = (conceptBetweenness && conceptBetweenness[b]) || 0;
          const sc = Math.sqrt(ap * aq * (1 + 2 * cbB));
          if (sc > bestPivotScore) {
            bestPivotScore = sc;
            bestPivotConcept = b;
          }
        }

        const holeScore = Math.round((1 - rhoCite) * (1 - Math.min(1, 2.0 * rhoLex)) * bestPivotScore * 10000) / 10000;
        if (rhoCite <= 0.05 && holeScore >= 0.25) {
          const cm = conceptData.concepts.get(bestPivotConcept);
          structuralHoles.push({
            clusterA: cp.clusterId,
            clusterALabel: cp.label,
            clusterC: cq.clusterId,
            clusterCLabel: cq.label,
            holeScore,
            rhoCite: Math.round(rhoCite * 10000) / 10000,
            rhoLex: Math.round(rhoLex * 10000) / 10000,
            topPivotConcept: cm ? cm.displayLabel : bestPivotConcept,
          });
        }

        // Pivot-first Swanson A-B-C Triad Scoring: cluster pair -> top shared pivots B -> top-M representative papers
        if (rhoCite > 0.15) continue;

        const distA = new Set();
        for (const [cA, vP] of actP.entries()) {
          if (vP >= 0.40 && (actQ.get(cA) || 0) <= 0.12) distA.add(cA);
        }
        if (!distA.size) continue;
        const distC = new Set();
        for (const [cC, vQ] of actQ.entries()) {
          if (vQ >= 0.40 && (actP.get(cC) || 0) <= 0.12) distC.add(cC);
        }
        if (!distC.size) continue;

        const pivSrcP = clusterPivotSources.get(cp.clusterId) || new Map();
        const pivSrcQ = clusterPivotSources.get(cq.clusterId) || new Map();
        const covMapP = clusterPivotCov.get(cp.clusterId);
        const covMapQ = clusterPivotCov.get(cq.clusterId);
        const sharedPivots = [];
        const [iterMap, otherMap, swapped] = pivSrcP.size <= pivSrcQ.size ? [pivSrcP, pivSrcQ, false] : [pivSrcQ, pivSrcP, true];
        for (const [b, arr1] of iterMap.entries()) {
          const arr2 = otherMap.get(b);
          if (!arr1 || !arr1.length || !arr2 || !arr2.length) continue;
          const srcListP = swapped ? arr2 : arr1;
          const srcListQ = swapped ? arr1 : arr2;
          const maxBU = srcListP[0].bVal;
          const maxBV = srcListQ[0].bVal;
          const cm = conceptData.concepts.get(b);
          const phraseBonus = cm && cm.words >= 2 ? 1.25 : 1.0;
          const clusterCovP = (covMapP && covMapP.get(b)) || 0;
          const clusterCovQ = (covMapQ && covMapQ.get(b)) || 0;
          const pivotBoost = phraseBonus * (1 + 0.45 * Math.sqrt(clusterCovP * clusterCovQ));
          const cbB = (conceptBetweenness && conceptBetweenness[b]) || 0;
          const rank = Math.sqrt(maxBU * maxBV) * pivotBoost * (1 + 0.5 * cbB);
          sharedPivots.push({ b, srcListP, srcListQ, pivotBoost, cbB, rank });
        }
        if (!sharedPivots.length) continue;
        sharedPivots.sort((x, y) => y.rank - x.rank || x.b.localeCompare(y.b));
        const topPivots = sharedPivots.slice(0, 12);

        const topACache = new Map();
        const getTopA = (uId) => {
          let res = topACache.get(uId);
          if (res !== undefined) return res;
          const actU = normActivation.get(uId) || new Map();
          const arr = [];
          for (const cA of distA) {
            const aU = actU.get(cA) || 0;
            if (aU >= 0.25) arr.push({ cA, aU });
          }
          arr.sort((x, y) => y.aU - x.aU || x.cA.localeCompare(y.cA));
          res = arr.slice(0, 10);
          topACache.set(uId, res);
          return res;
        };

        const topCCache = new Map();
        const getTopC = (vId) => {
          let res = topCCache.get(vId);
          if (res !== undefined) return res;
          const actV = normActivation.get(vId) || new Map();
          const arr = [];
          for (const cC of distC) {
            const cV = actV.get(cC) || 0;
            if (cV >= 0.25) arr.push({ cC, cV });
          }
          arr.sort((x, y) => y.cV - x.cV || x.cC.localeCompare(y.cC));
          res = arr.slice(0, 10);
          topCCache.set(vId, res);
          return res;
        };

        const disp = (cid) => (conceptData.concepts.get(cid) ? conceptData.concepts.get(cid).displayLabel : cid);
        const MAX_REP_PAPERS = 8;
        const bestTriadByPair = new Map();

        for (let pi = 0; pi < topPivots.length; pi++) {
          const p = topPivots[pi];
          const repU = [];
          for (let ui = 0; ui < p.srcListP.length && repU.length < MAX_REP_PAPERS; ui++) {
            const uEntry = p.srcListP[ui];
            const sU = srcById.get(uEntry.sid);
            if (!sU) continue;
            const topA = getTopA(uEntry.sid);
            if (!topA.length) continue;
            const validA = [];
            for (let ai = 0; ai < topA.length; ai++) {
              const aItem = topA[ai];
              if (aItem.cA === p.b || shareWord(aItem.cA, p.b)) continue;
              const atomA = findBestGroundingAtom(uEntry.sid, aItem.cA, p.b);
              if (atomA) validA.push({ aItem, atomA });
            }
            if (validA.length) repU.push({ sid: uEntry.sid, bU: uEntry.bVal, canonicalWorkId: sU.canonicalWorkId, validA });
          }
          if (!repU.length) continue;

          const repV = [];
          for (let vi = 0; vi < p.srcListQ.length && repV.length < MAX_REP_PAPERS; vi++) {
            const vEntry = p.srcListQ[vi];
            const sV = srcById.get(vEntry.sid);
            if (!sV) continue;
            const topC = getTopC(vEntry.sid);
            if (!topC.length) continue;
            const validC = [];
            for (let ci = 0; ci < topC.length; ci++) {
              const cItem = topC[ci];
              if (cItem.cC === p.b || shareWord(cItem.cC, p.b)) continue;
              const atomC = findBestGroundingAtom(vEntry.sid, cItem.cC, p.b);
              if (atomC) validC.push({ cItem, atomC });
            }
            if (validC.length) repV.push({ sid: vEntry.sid, bV: vEntry.bVal, canonicalWorkId: sV.canonicalWorkId, validC });
          }
          if (!repV.length) continue;

          const jKey = `${p.b}|${cp.clusterId}|${cq.clusterId}`;
          const jInfo = jingleGuard && jingleGuard.jingleWarnings && jingleGuard.jingleWarnings.get(jKey);
          const gammaJingle = jInfo ? jInfo.gamma : 1.0;
          const jingleWarning = Boolean(jInfo && jInfo.isPolysemous);
          const pivFactor = gammaJingle * (1 + 0.5 * p.cbB) * (p.pivotBoost || 1.0);
          const pivLabel = disp(p.b);

          for (let ui = 0; ui < repU.length; ui++) {
            const uRep = repU[ui];
            const uId = uRep.sid;
            for (let vi = 0; vi < repV.length; vi++) {
              const vRep = repV[vi];
              const vId = vRep.sid;
              if (uRep.canonicalWorkId === vRep.canonicalWorkId) continue;
              if (citationPairs.has(`${uId}|${vId}`)) continue;

              const pairKey = `${uId}|${vId}`;
              let bestTriad = bestTriadByPair.get(pairKey) || null;
              const bProd = uRep.bU * vRep.bV;

              for (let ai = 0; ai < uRep.validA.length; ai++) {
                const va = uRep.validA[ai];
                const aItem = va.aItem;
                // Upper bound with max possible cV = validC[0].cItem.cV and max roleMultiplier = 1.25
                const maxPossibleA = pivFactor * Math.pow(aItem.aU * bProd * vRep.validC[0].cItem.cV, 0.25) * 1.25;
                if (maxPossibleA < 0.34) break;
                if (bestTriad && maxPossibleA < bestTriad.score) break;

                for (let ci = 0; ci < vRep.validC.length; ci++) {
                  const vc = vRep.validC[ci];
                  const cItem = vc.cItem;
                  const maxPossibleC = pivFactor * Math.pow(aItem.aU * bProd * cItem.cV, 0.25) * 1.25;
                  if (maxPossibleC < 0.34) break;
                  if (bestTriad && maxPossibleC < bestTriad.score) break;

                  if (cItem.cC === aItem.cA || shareWord(aItem.cA, cItem.cC)) continue;
                  // Strict Undiscovered Novelty Invariant
                  if (pairAppearsTogetherInAnySource(aItem.cA, cItem.cC)) continue;

                  const psi = roleMultiplier(va.atomA, vc.atomC);
                  const rawScore = pivFactor * Math.pow(aItem.aU * bProd * cItem.cV, 0.25) * psi;
                  const score = Math.round(rawScore * 10000) / 10000;
                  if (score >= 0.34) {
                    const candidateId = hashId("abc", `${uId}|${vId}|${aItem.cA}|${p.b}|${cItem.cC}`);
                    if (!bestTriad || score > bestTriad.score || (score === bestTriad.score && candidateId < bestTriad.bridgeId)) {
                      bestTriad = {
                        bridgeId: candidateId,
                        clusterA: cp.clusterId,
                        clusterC: cq.clusterId,
                        sourceA: uId,
                        sourceC: vId,
                        constructA: disp(aItem.cA),
                        pivotB: pivLabel,
                        constructC: disp(cItem.cC),
                        score,
                        atomIdA: va.atomA.atomId,
                        atomIdC: vc.atomC.atomId,
                        jingleWarning,
                      };
                    }
                  }
                }
              }
              if (bestTriad) bestTriadByPair.set(pairKey, bestTriad);
            }
          }
        }

        for (const triad of bestTriadByPair.values()) swansonBridges.push(triad);
      }
    }

    structuralHoles.sort((a, b) => b.holeScore - a.holeScore || a.clusterA.localeCompare(b.clusterA));
    swansonBridges.sort((a, b) => b.score - a.score || a.bridgeId.localeCompare(b.bridgeId));
    const MAX_SWANSON_BRIDGES = 250;
    if (swansonBridges.length > MAX_SWANSON_BRIDGES) swansonBridges.length = MAX_SWANSON_BRIDGES;
    return { structuralHoles, swansonBridges };
  }

  // ── Gap-to-Finding Matchmaker (Slot 7 -> Slot 4 + Guard 2 Temporal DAG) ───

  const GAP_FRAME_RE = /^(?:future\s+(?:research|work|studies)\s+(?:should|must|need\s+to|needs\s+to|ought\s+to)\s+(?:examine|test|investigate|explore|address|evaluate|assess|determine)?\s*(?:whether|how|why|if)?\s*|it\s+remains\s+(?:unclear|unknown|untested|open)\s+(?:whether|how|why|if)?\s*|a\s+key\s+(?:limitation|gap)\s+(?:is|remains)\s*(?:that)?\s*|little\s+is\s+known\s+about\s+)/i;
  const FINDING_FRAME_RE = /^(?:our\s+(?:results|findings|data|analysis|experiments?)\s+(?:show|shows|demonstrate|demonstrates|confirm|confirms|reveal|reveals|indicate|indicates|suggest|suggests)\s*(?:that)?\s*|we\s+(?:find|found|show|showed|demonstrate|demonstrated|observe|observed)\s*(?:that)?\s*)/i;

  function stripEpistemicFraming(quote, slotNum) {
    let s = String(quote || "").trim();
    if (String(slotNum) === "7") s = s.replace(GAP_FRAME_RE, "");
    else if (String(slotNum) === "4") s = s.replace(FINDING_FRAME_RE, "");
    return s.trim() || String(quote || "").trim();
  }

  function coreVectorForText(text, conceptData) {
    const clauses = tokenizeClauses(text);
    const vec = new Map();
    for (const seq of clauses) {
      for (let i = 0; i < seq.length; i++) {
        if (!seq[i]) continue;
        const u = seq[i].canonical;
        const idf = (conceptData && conceptData.conceptIdf && conceptData.conceptIdf.get(u)) || 1.2;
        vec.set(u, (vec.get(u) || 0) + idf);
        if (i + 1 < seq.length && seq[i + 1]) {
          const bg = `${u} ${seq[i + 1].canonical}`;
          const bIdf = (conceptData && conceptData.conceptIdf && conceptData.conceptIdf.get(bg)) || 1.6;
          vec.set(bg, (vec.get(bg) || 0) + bIdf);
        }
      }
    }
    return normalizeSparse(vec);
  }

  // Guard 4b: Author-Disjoint Independence Counter (N_eff)
  function countIndependentAuthorGroups(sourceIds, sourcesById) {
    const ids = [...new Set(Array.isArray(sourceIds) ? sourceIds : [])].filter((id) => sourcesById.has(id));
    if (ids.length <= 1) return ids.length;
    const parent = ids.map((_, i) => i);
    const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    const union = (x, y) => {
      const rx = find(x);
      const ry = find(y);
      if (rx !== ry) parent[ry] = rx;
    };

    const surnameLists = ids.map((id) => (sourcesById.get(id).authorSurnamesNorm || []).filter(Boolean));
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = surnameLists[i];
        const b = surnameLists[j];
        if (!a.length || !b.length) continue;
        const sharedFirstOrLast = a[0] === b[0] || a[a.length - 1] === b[b.length - 1];
        const jac = setJaccard(new Set(a), new Set(b));
        if (sharedFirstOrLast || jac >= 0.35) union(i, j);
      }
    }
    const roots = new Set();
    for (let i = 0; i < ids.length; i++) roots.add(find(i));
    return roots.size;
  }

  function matchGapsToFindings(corpus, conceptData, communitiesResult, graphs) {
    const sources = Array.isArray(corpus && corpus.sources) ? corpus.sources : [];
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    const srcById = new Map(sources.map((s) => [s.sourceId, s]));
    const nodeToCluster = (communitiesResult && communitiesResult.nodeToCluster) || {};
    const citationPairs = (graphs && graphs.citationPairs) || new Set();

    const gapAtoms = atoms.filter(
      (a) => (String(a.slotNum) === "7" || String(a.secondarySlotNum) === "7") && a.attributionClass === "author-primary-claim"
    );
    const findingAtoms = atoms.filter(
      (a) => (String(a.slotNum) === "4" || String(a.secondarySlotNum) === "4") && a.attributionClass === "author-primary-claim"
    );

    const prepAtom = (a) => {
      const core = stripEpistemicFraming(a.verbatimQuote, a.slotNum);
      return {
        atom: a,
        vec: coreVectorForText(core, conceptData),
        shingles4: charShingles(normalizeKey(core).toLowerCase(), 4),
      };
    };

    const preppedGaps = gapAtoms.map(prepAtom);
    const preppedFindings = findingAtoms.map(prepAtom);

    const matchScore = (pA, pB) => {
      const cos = cosineSparse(pA.vec, pB.vec);
      const jac4 = setJaccard(pA.shingles4, pB.shingles4);
      return Math.round((0.65 * cos + 0.35 * jac4) * 10000) / 10000;
    };

    const gapMatches = [];
    const openGaps = [];

    for (const pg of preppedGaps) {
      const u = srcById.get(pg.atom.sourceId);
      if (!u) continue;
      let best = null;

      for (const pf of preppedFindings) {
        const v = srcById.get(pf.atom.sourceId);
        if (!v || u.canonicalWorkId === v.canonicalWorkId) continue;

        // Guard 2: Hard Temporal DAG Gate (reject finding older than gap)
        if (u.year != null && v.year != null && v.year < u.year) continue;
        const temporalUncertain = u.year == null || v.year == null;

        const mScore = matchScore(pg, pf);
        const vCitesU = doesSourceCiteTarget(v, u) ? 1 : 0;
        const slot6U = conceptData.sourceSlotVectors.get(u.sourceId)?.get("6") || new Map();
        const slot6V = conceptData.sourceSlotVectors.get(v.sourceId)?.get("6") || new Map();
        const methCos = cosineSparse(slot6U, slot6V);
        const sameCluster = nodeToCluster[u.sourceId] && nodeToCluster[u.sourceId] === nodeToCluster[v.sourceId] ? 0.5 : 0;
        const omegaCtx = Math.round(Math.max(vCitesU, methCos, sameCluster) * 10000) / 10000;

        if (!best || mScore > best.score || (mScore === best.score && omegaCtx > best.omegaCtx)) {
          best = {
            findingAtom: pf.atom,
            findingSource: v,
            score: mScore,
            omegaCtx,
            temporalUncertain,
            isUncited: !citationPairs.has(`${u.sourceId}|${v.sourceId}`),
          };
        }
      }

      let status = "persistent-open-frontier";
      if (best && best.score >= 0.42 && best.omegaCtx >= 0.35 && !best.temporalUncertain) {
        status = "resolved";
      } else if (best && best.score >= 0.26) {
        status = "partially-resolved";
      }

      const entry = {
        matchId: hashId("gap", `${pg.atom.atomId}|${best ? best.findingAtom.atomId : "open"}`),
        status,
        gapAtomId: pg.atom.atomId,
        gapSourceId: u.sourceId,
        gapYear: u.year,
        findingAtomId: status !== "persistent-open-frontier" && best ? best.findingAtom.atomId : null,
        findingSourceId: status !== "persistent-open-frontier" && best ? best.findingSource.sourceId : null,
        findingYear: status !== "persistent-open-frontier" && best ? best.findingSource.year : null,
        score: best ? best.score : 0,
        contextAlignment: best ? best.omegaCtx : 0,
        temporalUncertain: best ? best.temporalUncertain : u.year == null,
        isUncited: best ? best.isUncited : true,
      };
      gapMatches.push(entry);
      if (status === "persistent-open-frontier") openGaps.push(pg);
    }

    // Convergent Open Frontier Clustering (agglomerative at M >= 0.32 across distinct works)
    const frontierClusters = [];
    const used = new Set();
    for (let i = 0; i < openGaps.length; i++) {
      if (used.has(i)) continue;
      const members = [openGaps[i]];
      used.add(i);
      for (let j = i + 1; j < openGaps.length; j++) {
        if (used.has(j)) continue;
        if (openGaps[j].atom.canonicalWorkId === openGaps[i].atom.canonicalWorkId) continue;
        if (matchScore(openGaps[i], openGaps[j]) >= 0.32) {
          members.push(openGaps[j]);
          used.add(j);
        }
      }
      const sIds = [...new Set(members.map((m) => m.atom.sourceId))];
      const nEff = countIndependentAuthorGroups(sIds, srcById);
      const yrs = sIds.map((id) => srcById.get(id)?.year).filter((y) => Number.isFinite(y));
      const yMin = yrs.length ? Math.min(...yrs) : null;
      const yMax = yrs.length ? Math.max(...yrs) : null;
      const span = yMin != null && yMax != null ? yMax - yMin : 0;
      const priority = Math.round(nEff * (1 + 0.15 * span) * 1000) / 1000;
      frontierClusters.push({
        frontierId: hashId("frt", members.map((m) => m.atom.atomId).sort().join("|")),
        atomIds: members.map((m) => m.atom.atomId).sort(),
        sourceIds: sIds.sort(),
        effectiveIndependentSources: nEff,
        yearRange: yMin != null ? [yMin, yMax] : null,
        priority,
        representativeQuote: members[0].atom.verbatimQuote,
      });
    }
    frontierClusters.sort((a, b) => b.priority - a.priority || a.frontierId.localeCompare(b.frontierId));
    gapMatches.sort((a, b) => b.score - a.score || a.matchId.localeCompare(b.matchId));

    return { gapMatches, openFrontiers: frontierClusters };
  }

  // ── Guard 1b: Methodological Parity Evaluator ─────────────────────────────

  function evaluateMethodologicalParity(sourceA, sourceB) {
    const mA = (sourceA && sourceA.methodProfile) || { paradigm: "unknown", designClass: "unknown", sampleN: null, isMetaOrReview: false };
    const mB = (sourceB && sourceB.methodProfile) || { paradigm: "unknown", designClass: "unknown", sampleN: null, isMetaOrReview: false };

    const isQuantLike = (p) => p === "quantitative" || p === "meta-synthesis";

    if (isQuantLike(mA.paradigm) && isQuantLike(mB.paradigm)) {
      const nA = mA.sampleN;
      const nB = mB.sampleN;
      const ratio = nA && nB ? Math.max(nA, nB) / Math.max(1, Math.min(nA, nB)) : 1;
      const pilotVsMeta =
        (mA.designClass === "pilot-study" && mB.isMetaOrReview) ||
        (mB.designClass === "pilot-study" && mA.isMetaOrReview);
      if (ratio >= 10 || pilotVsMeta) {
        return {
          parityKind: "quant-scale-asymmetry",
          asymmetryFlag: "quant-scale-asymmetry",
          scaleRatio: Math.round(ratio * 10) / 10,
          badge: `⚖️ Scale Asymmetry (${nA ? `N=${nA}` : mA.designClass} vs ${nB ? `N=${nB}` : mB.designClass})`,
          note: `Quantitative scale disparity (${Math.round(ratio)}x) detected; weigh effect reliability alongside design rigor.`,
        };
      }
    }

    if (mA.paradigm !== mB.paradigm && mA.paradigm !== "unknown" && mB.paradigm !== "unknown") {
      // Cross-paradigm protection: NEVER apply sample-N discounting!
      const involvesQual = mA.paradigm === "qualitative" || mB.paradigm === "qualitative";
      return {
        parityKind: "boundary-or-paradigm-complementarity",
        asymmetryFlag: null,
        badge: involvesQual ? "🧭 Cross-Paradigm Complementarity" : "🧭 Multi-Paradigm Pairing",
        note: `${mA.paradigm} (${mA.designClass}) paired with ${mB.paradigm} (${mB.designClass}); evaluated on epistemic complementarity rather than sample-N discounting.`,
      };
    }

    return {
      parityKind: "comparable",
      asymmetryFlag: null,
      badge: "",
      note: "",
    };
  }

  // ── Guard 2b: Temporal Coherence Guard ────────────────────────────────────

  function enforceTemporalCoherenceGuard(sourceA, sourceB, driftResult) {
    if (!sourceA || !sourceB || sourceA.year == null || sourceB.year == null) {
      return { temporalCaution: null, deltaYears: null, badge: "" };
    }
    const deltaYears = Math.abs(sourceA.year - sourceB.year);
    const yLo = Math.min(sourceA.year, sourceB.year);
    const yHi = Math.max(sourceA.year, sourceB.year);

    let crossedHighDriftEpoch = false;
    if (driftResult && Array.isArray(driftResult.transitions)) {
      for (const tr of driftResult.transitions) {
        if (tr.driftVelocity >= 0.32 && yLo <= tr.boundaryYear && yHi > tr.boundaryYear) {
          crossedHighDriftEpoch = true;
          break;
        }
      }
    }

    if (deltaYears >= 5 || crossedHighDriftEpoch) {
      return {
        temporalCaution: "cross-epoch-shift",
        deltaYears,
        badge: `⏳ Δ${deltaYears} yrs (Cross-Epoch)`,
      };
    }
    return { temporalCaution: null, deltaYears, badge: "" };
  }

  // ── Offline Dialectical Friction Detector (Slot 4 vs 4 & Slot 2 vs 4/5) ───

  function detectOfflineFrictionCandidates(corpus, conceptData, graphs, driftResult) {
    const sources = Array.isArray(corpus && corpus.sources) ? corpus.sources : [];
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    const srcById = new Map(sources.map((s) => [s.sourceId, s]));
    const citationPairs = (graphs && graphs.citationPairs) || new Set();

    const primaryAtoms = atoms.filter((a) => a.attributionClass === "author-primary-claim");
    const findings = primaryAtoms.filter((a) => String(a.slotNum) === "4" || String(a.secondarySlotNum) === "4");
    const ethics = primaryAtoms.filter((a) => String(a.slotNum) === "2" || String(a.secondarySlotNum) === "2");
    const frameworks = primaryAtoms.filter((a) => String(a.slotNum) === "5" || String(a.secondarySlotNum) === "5");

    const frictions = [];
    const seenSourcePair = new Set();

    // Precompute token sets once for all candidate atoms (avoids O(A^2) re-tokenization)
    const tokenSetByAtomId = new Map();
    const cacheTokens = (list) => {
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        if (!tokenSetByAtomId.has(a.atomId)) {
          tokenSetByAtomId.set(a.atomId, quickTokenSet(a.verbatimQuote));
        }
      }
    };
    cacheTokens(findings);
    cacheTokens(ethics);
    cacheTokens(frameworks);

    // Inverted conceptId -> atom indices for fast candidate filtering (with empty-vector fallback)
    const buildConceptIndex = (list) => {
      const byConcept = new Map();
      const emptyVecIdxs = [];
      for (let i = 0; i < list.length; i++) {
        const vec = conceptData.atomVectors.get(list[i].atomId);
        if (!vec || vec.size === 0) {
          emptyVecIdxs.push(i);
          continue;
        }
        for (const cid of vec.keys()) {
          let arr = byConcept.get(cid);
          if (!arr) {
            arr = [];
            byConcept.set(cid, arr);
          }
          arr.push(i);
        }
      }
      return { byConcept, emptyVecIdxs };
    };

    // 1. Slot 4 vs Slot 4 opposite-polarity empirical clashes (filtered via inverted conceptId index)
    const findingIndex = buildConceptIndex(findings);
    const findingVisitStamp = new Int32Array(findings.length);
    let stamp = 0;
    for (let i = 0; i < findings.length; i++) {
      const a = findings[i];
      const pA = a.polarity || 0;
      if (pA === 0) continue;
      const vecA = conceptData.atomVectors.get(a.atomId);
      const tokA = tokenSetByAtomId.get(a.atomId);
      const candIdxs = [];
      stamp++;
      if (vecA && vecA.size > 0) {
        for (const cid of vecA.keys()) {
          const posting = findingIndex.byConcept.get(cid);
          if (!posting) continue;
          for (let k = 0; k < posting.length; k++) {
            const j = posting[k];
            if (j <= i || findingVisitStamp[j] === stamp) continue;
            findingVisitStamp[j] = stamp;
            candIdxs.push(j);
          }
        }
        for (let k = 0; k < findingIndex.emptyVecIdxs.length; k++) {
          const j = findingIndex.emptyVecIdxs[k];
          if (j <= i || findingVisitStamp[j] === stamp) continue;
          findingVisitStamp[j] = stamp;
          candIdxs.push(j);
        }
      } else {
        for (let j = i + 1; j < findings.length; j++) candIdxs.push(j);
      }
      if (!candIdxs.length) continue;
      candIdxs.sort((x, y) => x - y);

      for (let ci = 0; ci < candIdxs.length; ci++) {
        const b = findings[candIdxs[ci]];
        if (a.canonicalWorkId === b.canonicalWorkId) continue;
        const pB = b.polarity || 0;
        if (!(pA * pB < 0 && Math.abs(pA - pB) >= 0.55)) continue;
        const pairKey = a.sourceId < b.sourceId ? `${a.sourceId}|${b.sourceId}|4v4` : `${b.sourceId}|${a.sourceId}|4v4`;
        if (seenSourcePair.has(pairKey)) continue;

        const sim = cosineSparse(vecA, conceptData.atomVectors.get(b.atomId));
        const tokSim = setJaccard(tokA, tokenSetByAtomId.get(b.atomId));
        const overlap = Math.max(sim, tokSim);
        if (overlap < 0.14) continue;
        seenSourcePair.add(pairKey);

        const sA = srcById.get(a.sourceId);
        const sB = srcById.get(b.sourceId);
        const parity = evaluateMethodologicalParity(sA, sB);
        const temporal = enforceTemporalCoherenceGuard(sA, sB, driftResult);

        frictions.push({
          frictionId: hashId("frc", `${a.atomId}|${b.atomId}`),
          kind: "slot4-vs-slot4",
          sourceA: a.sourceId,
          sourceB: b.sourceId,
          atomIdA: a.atomId,
          atomIdB: b.atomId,
          polarityA: pA,
          polarityB: pB,
          lexicalOverlap: Math.round(overlap * 1000) / 1000,
          isUncited: !citationPairs.has(`${a.sourceId}|${b.sourceId}`),
          parity,
          temporal,
        });
      }
    }

    // 2. Slot 2 (Ethics/Conflict) vs Slot 4/5 cross-silo tension (filtered via inverted conceptId index)
    const targets = [...findings, ...frameworks];
    const targetIndex = buildConceptIndex(targets);
    const targetVisitStamp = new Int32Array(targets.length);
    let tStamp = 0;
    for (let ei = 0; ei < ethics.length; ei++) {
      const eAtom = ethics[ei];
      const vecE = conceptData.atomVectors.get(eAtom.atomId);
      const tokE = tokenSetByAtomId.get(eAtom.atomId);
      const candIdxs = [];
      tStamp++;
      if (vecE && vecE.size > 0) {
        for (const cid of vecE.keys()) {
          const posting = targetIndex.byConcept.get(cid);
          if (!posting) continue;
          for (let k = 0; k < posting.length; k++) {
            const j = posting[k];
            if (targetVisitStamp[j] === tStamp) continue;
            targetVisitStamp[j] = tStamp;
            candIdxs.push(j);
          }
        }
        for (let k = 0; k < targetIndex.emptyVecIdxs.length; k++) {
          const j = targetIndex.emptyVecIdxs[k];
          if (targetVisitStamp[j] === tStamp) continue;
          targetVisitStamp[j] = tStamp;
          candIdxs.push(j);
        }
      } else {
        for (let j = 0; j < targets.length; j++) candIdxs.push(j);
      }
      if (!candIdxs.length) continue;
      candIdxs.sort((x, y) => x - y);

      for (let ci = 0; ci < candIdxs.length; ci++) {
        const tAtom = targets[candIdxs[ci]];
        if (eAtom.canonicalWorkId === tAtom.canonicalWorkId) continue;
        const pairKey = eAtom.sourceId < tAtom.sourceId ? `${eAtom.sourceId}|${tAtom.sourceId}|2v45` : `${tAtom.sourceId}|${eAtom.sourceId}|2v45`;
        if (seenSourcePair.has(pairKey)) continue;
        const sim = cosineSparse(vecE, conceptData.atomVectors.get(tAtom.atomId));
        const tokSim = setJaccard(tokE, tokenSetByAtomId.get(tAtom.atomId));
        const overlap = Math.max(sim, tokSim);
        if (overlap < 0.12) continue;

        const isUncited = !citationPairs.has(`${eAtom.sourceId}|${tAtom.sourceId}`);
        seenSourcePair.add(pairKey);

        const sA = srcById.get(eAtom.sourceId);
        const sB = srcById.get(tAtom.sourceId);
        const parity = evaluateMethodologicalParity(sA, sB);
        const temporal = enforceTemporalCoherenceGuard(sA, sB, driftResult);

        frictions.push({
          frictionId: hashId("frc", `${eAtom.atomId}|${tAtom.atomId}`),
          kind: String(tAtom.slotNum) === "5" ? "slot2-vs-slot5" : "slot2-vs-slot4",
          sourceA: eAtom.sourceId,
          sourceB: tAtom.sourceId,
          atomIdA: eAtom.atomId,
          atomIdB: tAtom.atomId,
          polarityA: eAtom.polarity || -0.5,
          polarityB: tAtom.polarity || 0.2,
          lexicalOverlap: Math.round(overlap * 1000) / 1000,
          isUncited,
          parity,
          temporal,
        });
      }
    }

    frictions.sort((a, b) => b.lexicalOverlap - a.lexicalOverlap || a.frictionId.localeCompare(b.frictionId));
    return frictions;
  }

  // ── Chronological Paradigm Drift (§2.5.1) ─────────────────────────────────

  function computeChronologicalDrift(corpus, conceptData) {
    const sources = (Array.isArray(corpus && corpus.sources) ? corpus.sources : [])
      .map((s) => {
        const yr = Number(s && s.year);
        return Number.isInteger(yr) && yr > 1000 && yr < 3000 ? Object.assign({}, s, { year: yr }) : null;
      })
      .filter(Boolean)
      .sort((a, b) => a.year - b.year || a.sourceId.localeCompare(b.sourceId));
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];

    if (sources.length < 4) {
      return {
        insufficientDatedSources: true,
        datedSourceCount: sources.length,
        epochs: [],
        eras: [],
        emergingConcepts: [],
        decliningConcepts: [],
        transitions: [],
        polarityFlips: [],
      };
    }

    const B = sources.length >= 6 && sources.length <= 8
      ? Math.max(2, Math.min(3, Math.floor(sources.length / 2)))
      : Math.max(2, Math.min(5, Math.floor(sources.length / 2)));
    const epochs = [];
    const eras = [];
    for (let k = 0; k < B; k++) {
      const start = Math.floor((k * sources.length) / B);
      const end = Math.floor(((k + 1) * sources.length) / B);
      const slice = sources.slice(start, end);
      const minY = slice[0].year;
      const maxY = slice[slice.length - 1].year;

      // Epoch centroid vector & concept prevalence
      const centSum = new Map();
      const prevalence = {};
      const designCounts = {};
      for (const s of slice) {
        const v = (conceptData && conceptData.sourceVectors && conceptData.sourceVectors.get(s.sourceId)) || new Map();
        for (const [cid, val] of v.entries()) {
          centSum.set(cid, (centSum.get(cid) || 0) + val);
          prevalence[cid] = (prevalence[cid] || 0) + 1;
        }
        const dc = (s.methodProfile && s.methodProfile.designClass) || "unknown";
        designCounts[dc] = (designCounts[dc] || 0) + 1;
      }
      for (const cid of Object.keys(prevalence)) {
        prevalence[cid] = Math.round((prevalence[cid] / slice.length) * 1000) / 1000;
      }
      const designShares = {};
      for (const [dc, cnt] of Object.entries(designCounts)) {
        designShares[dc] = Math.round((cnt / slice.length) * 1000) / 1000;
      }
      const topConcepts = [...centSum.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 5)
        .map(([cid]) => {
          const cm = conceptData && conceptData.concepts ? conceptData.concepts.get(cid) : null;
          return cm && cm.displayLabel ? cm.displayLabel : cid;
        });

      const yearRangeLbl = minY === maxY ? String(minY) : `${minY}-${maxY}`;
      epochs.push({
        epochId: `epoch_${k + 1}`,
        label: yearRangeLbl,
        minYear: minY,
        maxYear: maxY,
        sourceIds: slice.map((s) => s.sourceId),
        sourceCount: slice.length,
        topConcepts,
        prevalence,
        designShares,
        _centroid: normalizeSparse(centSum),
      });
      eras.push({
        epochId: `epoch_${k + 1}`,
        label: `Era ${k + 1}`,
        yearRange: yearRangeLbl,
        minYear: minY,
        maxYear: maxY,
        sourceIds: slice.map((s) => s.sourceId),
        sourceCount: slice.length,
        topConcepts,
        prevalence,
        designShares,
      });
    }

    const emergingConcepts = [];
    const decliningConcepts = [];
    if (epochs.length >= 2) {
      const firstPrev = epochs[0].prevalence || {};
      const lastPrev = epochs[epochs.length - 1].prevalence || {};
      const allCids = new Set([...Object.keys(firstPrev), ...Object.keys(lastPrev)]);
      const deltas = [];
      for (const cid of allCids) {
        const p0 = firstPrev[cid] || 0;
        const pN = lastPrev[cid] || 0;
        const diff = Math.round((pN - p0) * 1000) / 1000;
        const cm = conceptData && conceptData.concepts ? conceptData.concepts.get(cid) : null;
        const lbl = cm && cm.displayLabel ? cm.displayLabel : cid;
        if (Math.abs(diff) >= 0.2) {
          deltas.push({ cid, lbl, diff });
        }
      }
      deltas
        .filter((d) => d.diff > 0)
        .sort((a, b) => b.diff - a.diff || a.lbl.localeCompare(b.lbl))
        .slice(0, 5)
        .forEach((d) => emergingConcepts.push(d.lbl));
      deltas
        .filter((d) => d.diff < 0)
        .sort((a, b) => a.diff - b.diff || a.lbl.localeCompare(b.lbl))
        .slice(0, 5)
        .forEach((d) => decliningConcepts.push(d.lbl));
    }

    const transitions = [];
    for (let k = 0; k < epochs.length - 1; k++) {
      const drift = Math.round((1 - cosineSparse(epochs[k]._centroid, epochs[k + 1]._centroid)) * 10000) / 10000;
      transitions.push({
        fromEpoch: epochs[k].epochId,
        toEpoch: epochs[k + 1].epochId,
        boundaryYear: epochs[k].maxYear,
        driftVelocity: drift,
      });
    }

    // Construct polarity flips across epochs
    const polarityFlips = [];
    const epochOfSource = new Map();
    for (let k = 0; k < epochs.length; k++) {
      for (const sid of epochs[k].sourceIds) epochOfSource.set(sid, k);
    }
    const conceptEpochPol = new Map(); // cid -> Map<epochIdx, number[]>
    for (const a of atoms) {
      const ek = epochOfSource.get(a.sourceId);
      if (ek == null) continue;
      for (const cid of a.concepts || []) {
        if (!conceptEpochPol.has(cid)) conceptEpochPol.set(cid, new Map());
        const em = conceptEpochPol.get(cid);
        if (!em.has(ek)) em.set(ek, []);
        em.get(ek).push(a.polarity || 0);
      }
    }
    for (const [cid, em] of [...conceptEpochPol.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      const idxs = [...em.keys()].sort((a, b) => a - b);
      if (idxs.length < 2) continue;
      const means = idxs.map((idx) => {
        const arr = em.get(idx);
        return { idx, mean: arr.reduce((x, y) => x + y, 0) / arr.length };
      });
      for (let a = 0; a < means.length; a++) {
        for (let b = a + 1; b < means.length; b++) {
          const pA = means[a].mean;
          const pB = means[b].mean;
          if ((pA >= 0.25 && pB <= -0.25) || (pA <= -0.25 && pB >= 0.25)) {
            const cm = conceptData.concepts.get(cid);
            polarityFlips.push({
              conceptId: cid,
              displayLabel: cm ? cm.displayLabel : cid,
              fromEpoch: epochs[means[a].idx].label,
              toEpoch: epochs[means[b].idx].label,
              fromPolarity: Math.round(pA * 100) / 100,
              toPolarity: Math.round(pB * 100) / 100,
            });
            break;
          }
        }
      }
    }

    return {
      insufficientDatedSources: false,
      datedSourceCount: sources.length,
      epochs: epochs.map(({ _centroid, ...rest }) => rest),
      eras,
      emergingConcepts,
      decliningConcepts,
      transitions,
      polarityFlips,
    };
  }

  // ── Maverick / Outlier Paper Distance (§2.5.2) ────────────────────────────

  function jensenShannonDiv9(p, q) {
    let sum = 0;
    for (let k = 0; k < 9; k++) {
      const m = 0.5 * (p[k] + q[k]);
      if (p[k] > 0 && m > 0) sum += 0.5 * p[k] * Math.log2(p[k] / m);
      if (q[k] > 0 && m > 0) sum += 0.5 * q[k] * Math.log2(q[k] / m);
    }
    return Math.max(0, Math.min(1, sum));
  }

  function medianOf(nums) {
    if (!nums.length) return 0;
    const s = nums.slice().sort((a, b) => a - b);
    const mid = s.length >> 1;
    return s.length % 2 ? s[mid] : 0.5 * (s[mid - 1] + s[mid]);
  }

  function computeMaverickOutliers(corpus, conceptData) {
    const sources = (Array.isArray(corpus && corpus.sources) ? corpus.sources : []).slice();
    const eligible = sources.filter((s) => (s.totalAtoms || 0) >= 3);
    const out = {};
    for (const s of sources) {
      out[s.sourceId] = { sourceId: s.sourceId, score: 0, zMad: 0, isMaverick: false, eligible: false };
    }
    if (eligible.length < 3) {
      return { bySource: out, mavericks: [] };
    }

    // Corpus concept centroid
    const centSum = new Map();
    for (const s of eligible) {
      const v = conceptData.sourceVectors.get(s.sourceId) || new Map();
      for (const [cid, val] of v.entries()) centSum.set(cid, (centSum.get(cid) || 0) + val);
    }
    const muV = normalizeSparse(centSum);

    // Laplace-smoothed 9-slot distributions & average pi_bar
    const piMap = new Map();
    const piBar = new Array(9).fill(0);
    const designFreq = new Map();
    for (const s of eligible) {
      const sc = s.slotCounts || {};
      const tot = s.totalAtoms || 0;
      const pi = [];
      for (let k = 1; k <= 9; k++) {
        const p = ((sc[String(k)] || 0) + 0.05) / (tot + 0.45);
        pi.push(p);
        piBar[k - 1] += p;
      }
      piMap.set(s.sourceId, pi);
      const dc = (s.methodProfile && s.methodProfile.designClass) || "unknown";
      designFreq.set(dc, (designFreq.get(dc) || 0) + 1);
    }
    for (let k = 0; k < 9; k++) piBar[k] /= eligible.length;

    const scored = eligible.map((s) => {
      const cosDist = 1 - cosineSparse(conceptData.sourceVectors.get(s.sourceId), muV);
      const jsd = jensenShannonDiv9(piMap.get(s.sourceId), piBar);
      const dc = (s.methodProfile && s.methodProfile.designClass) || "unknown";
      const rMeth = 1 - (designFreq.get(dc) || 1) / eligible.length;
      const score = Math.round((0.55 * cosDist + 0.25 * Math.sqrt(jsd) + 0.20 * rMeth) * 10000) / 10000;
      return { sourceId: s.sourceId, score, cosDist, jsd, rMeth };
    });

    const med = medianOf(scored.map((x) => x.score));
    const mad = medianOf(scored.map((x) => Math.abs(x.score - med)));
    const denom = 1.4826 * Math.max(0.02, mad);
    const topCap = Math.min(3, Math.ceil(0.12 * eligible.length));

    scored.sort((a, b) => b.score - a.score || a.sourceId.localeCompare(b.sourceId));
    const mavericks = [];
    for (let idx = 0; idx < scored.length; idx++) {
      const item = scored[idx];
      const zMad = Math.round(((item.score - med) / denom) * 1000) / 1000;
      const isMaverick = zMad >= 1.80 || (idx < topCap && item.score >= 0.45);
      const rec = {
        sourceId: item.sourceId,
        score: item.score,
        zMad,
        isMaverick,
        eligible: true,
        cosDist: Math.round(item.cosDist * 1000) / 1000,
        slotJsd: Math.round(item.jsd * 1000) / 1000,
        methodRarity: Math.round(item.rMeth * 1000) / 1000,
      };
      out[item.sourceId] = rec;
      if (isMaverick) mavericks.push(rec);
    }

    return { bySource: out, mavericks };
  }

  // ── Serendipity Dice (Forced-Collision Generator, §4.1.5) ─────────────────

  function createMulberry32(seed) {
    let state = (Number(seed) || 0x13579bdf) >>> 0;
    return () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const COLLISION_TEMPLATES = {
    "6-7": (u, v) =>
      `What happens if ${u.displayAuthorYear}'s methodological apparatus (${u.methodProfile?.designClass || "Slot 6"}) is deployed directly to test ${v.displayAuthorYear}'s unanswered knowledge gap?`,
    "5-2": (u, v) =>
      `How does ${u.displayAuthorYear}'s conceptual framework survive when stress-tested against ${v.displayAuthorYear}'s ethical/conflict critique?`,
    "4-7": (u, v) =>
      `Does ${u.displayAuthorYear}'s empirical mechanism resolve—or expose a hidden boundary condition inside—${v.displayAuthorYear}'s open frontier?`,
    "2-4": (u, v) =>
      `If ${u.displayAuthorYear}'s ethical hazard holds in practice, what latent institutional cost is masked inside ${v.displayAuthorYear}'s empirical finding?`,
    default: (u, v) =>
      `Forced Cross-Silo Collision: Neither ${u.displayAuthorYear} nor ${v.displayAuthorYear} cites the other. What novel mechanism emerges if their core coded claims are combined in one study design?`,
  };

  function rollSerendipityCollision(corpus, offlineGraph, { seed = 1, visitedPairs = [] } = {}) {
    const sources = Array.isArray(corpus && corpus.sources) ? corpus.sources : [];
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    if (sources.length < 2) return null;

    const srcById = new Map(sources.map((s) => [s.sourceId, s]));
    const nodeToCluster = (offlineGraph && offlineGraph.nodeToCluster) || {};
    const citationPairs = new Set((offlineGraph && offlineGraph.citationPairList) || []);
    const visited = new Set(Array.isArray(visitedPairs) ? visitedPairs : []);
    const atomsBySrc = new Map();
    for (const a of atoms) {
      if (a.attributionClass === "prior-literature-claim") continue;
      if (!atomsBySrc.has(a.sourceId)) atomsBySrc.set(a.sourceId, []);
      atomsBySrc.get(a.sourceId).push(a);
    }

    const ROLE_PAIRS = [
      ["6", "7"],
      ["7", "6"],
      ["5", "2"],
      ["2", "5"],
      ["4", "7"],
      ["7", "4"],
      ["2", "4"],
      ["4", "2"],
    ];

    const candidates = [];
    for (let i = 0; i < sources.length; i++) {
      for (let j = i + 1; j < sources.length; j++) {
        const u = sources[i];
        const v = sources[j];
        if (u.canonicalWorkId === v.canonicalWorkId) continue;
        if (citationPairs.has(`${u.sourceId}|${v.sourceId}`)) continue;
        const crossCluster = nodeToCluster[u.sourceId] !== nodeToCluster[v.sourceId];
        const pairKey = [u.sourceId, v.sourceId].sort().join("|");

        const aUList = atomsBySrc.get(u.sourceId) || [];
        const aVList = atomsBySrc.get(v.sourceId) || [];
        if (!aUList.length || !aVList.length) continue;

        let bestPair = null;
        for (const [s1, s2] of ROLE_PAIRS) {
          const hitU = aUList.find((a) => String(a.slotNum) === s1);
          const hitV = aVList.find((a) => String(a.slotNum) === s2);
          if (hitU && hitV) {
            bestPair = { atomA: hitU, atomB: hitV, roleKey: `${s1}-${s2}` };
            break;
          }
        }
        if (!bestPair) {
          bestPair = { atomA: aUList[0], atomB: aVList[0], roleKey: "default" };
        }

        const sim = (offlineGraph && offlineGraph.pairSimilarity && offlineGraph.pairSimilarity[pairKey]) || 0;
        const potential = Math.round(((crossCluster ? 1.3 : 0.75) * (1 - sim) + (bestPair.roleKey !== "default" ? 0.25 : 0)) * 1000) / 1000;
        candidates.push({
          pairKey,
          sourceA: u.sourceId,
          sourceB: v.sourceId,
          atomIdA: bestPair.atomA.atomId,
          atomIdB: bestPair.atomB.atomId,
          roleKey: bestPair.roleKey,
          crossCluster,
          potential,
          alreadyVisited: visited.has(pairKey),
        });
      }
    }

    if (!candidates.length) return null;
    const fresh = candidates.filter((c) => !c.alreadyVisited);
    const pool = fresh.length ? fresh : candidates;
    pool.sort((a, b) => b.potential - a.potential || a.pairKey.localeCompare(b.pairKey));

    const rng = createMulberry32(seed);
    const topSlice = pool.slice(0, Math.min(5, pool.length));
    const chosen = topSlice[Math.floor(rng() * topSlice.length)] || pool[0];
    const u = srcById.get(chosen.sourceA);
    const v = srcById.get(chosen.sourceB);
    const normRole = chosen.roleKey === "7-6" ? "6-7" : chosen.roleKey === "2-5" ? "5-2" : chosen.roleKey === "7-4" ? "4-7" : chosen.roleKey === "4-2" ? "2-4" : chosen.roleKey;
    const tmpl = COLLISION_TEMPLATES[normRole] || COLLISION_TEMPLATES.default;

    return {
      pairKey: chosen.pairKey,
      sourceA: chosen.sourceA,
      sourceB: chosen.sourceB,
      atomIdA: chosen.atomIdA,
      atomIdB: chosen.atomIdB,
      roleKey: normRole,
      crossCluster: chosen.crossCluster,
      potential: chosen.potential,
      promptTitle: `Forced Collision: ${u.displayAuthorYear} × ${v.displayAuthorYear}`,
      provocation: tmpl(u, v),
      suggestedObjectiveName: `${u.displayAuthorYear.split(" (")[0]} × ${v.displayAuthorYear.split(" (")[0]} Collision`,
    };
  }

  // ── Reviewer #2 Deterministic 6-Metric Stress Test (§4.1.6) ───────────────

  function runReviewer2DeterministicAudit(corpus, offlineGraph, { currentYear = new Date().getFullYear() } = {}) {
    const sources = Array.isArray(corpus && corpus.sources) ? corpus.sources : [];
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    const N = sources.length;

    // 1. Methodological Monoculture (HHI_design)
    const designCounts = {};
    for (const s of sources) {
      const dc = (s.methodProfile && s.methodProfile.designClass) || "unknown";
      designCounts[dc] = (designCounts[dc] || 0) + 1;
    }
    let hhi = 0;
    let dominantDesign = "unknown";
    let dominantCount = 0;
    for (const [dc, cnt] of Object.entries(designCounts)) {
      const p = N > 0 ? cnt / N : 0;
      hhi += p * p;
      if (cnt > dominantCount) {
        dominantCount = cnt;
        dominantDesign = dc;
      }
    }
    hhi = Math.round(hhi * 1000) / 1000;
    const m1Severity = N >= 5 && hhi >= 0.55 ? "fatal" : N >= 4 && hhi >= 0.42 ? "vulnerable" : "defensible";
    const m1Comment =
      m1Severity === "fatal"
        ? `Methodological monoculture alert (HHI=${hhi}): ${Math.round((dominantCount / Math.max(1, N)) * 100)}% of your corpus relies on '${dominantDesign}'. Expect a referee to ask whether your findings are design artifacts.`
        : m1Severity === "vulnerable"
        ? `Moderate design concentration (HHI=${hhi}) leaning toward '${dominantDesign}'. Broadening with an orthogonal design would fortify generalizability.`
        : `Methodological diversity looks defensible (HHI=${hhi} across ${Object.keys(designCounts).length} design classes).`;

    // 2. Confirmation Bias / Critique Starvation
    const slot4Count = atoms.filter((a) => String(a.slotNum) === "4").length;
    const slot2Count = atoms.filter((a) => String(a.slotNum) === "2").length;
    const frictionCount = (offlineGraph && Array.isArray(offlineGraph.frictionCandidates) ? offlineGraph.frictionCandidates.length : 0);
    const critiqueRatio = Math.round((slot4Count / (slot2Count + frictionCount + 1)) * 100) / 100;
    const m2Severity = critiqueRatio > 5.0 ? "fatal" : critiqueRatio > 3.0 ? "vulnerable" : "defensible";
    const m2Comment =
      m2Severity === "fatal"
        ? `Confirmation-bias red flag (Findings-to-Critique ratio = ${critiqueRatio}:1). Your corpus collects ${slot4Count} findings against only ${slot2Count} Slot 2 critiques and ${frictionCount} tension pairs. Where is the disconfirming evidence?`
        : m2Severity === "vulnerable"
        ? `Slight positive-evidence skew (${critiqueRatio}:1). Consider adding targeted null-result or critique papers.`
        : `Healthy dialectic tension (${slot4Count} findings balanced by ${slot2Count} Slot 2 critiques and ${frictionCount} friction pairs).`;

    // 3. Theoretical Name-Dropping Skew
    const slot5Count = atoms.filter((a) => String(a.slotNum) === "5").length;
    const theoryRatio = Math.round((slot5Count / (slot4Count + 1)) * 100) / 100;
    const m3Severity = theoryRatio > 3.5 ? "fatal" : theoryRatio > 2.2 ? "vulnerable" : "defensible";
    const m3Comment =
      m3Severity === "fatal"
        ? `Theory-heavy, empirically starved (${theoryRatio}:1 Frameworks to Findings). Referee #2 will call this 'conceptual name-dropping without operational tests'.`
        : m3Severity === "vulnerable"
        ? `Conceptual framing slightly outpaces empirical tests (${theoryRatio}:1). Pair your Slot 5 constructs with empirical Slot 4 evidence.`
        : `Balanced theory-to-evidence ratio (${slot5Count} Slot 5 frameworks vs. ${slot4Count} Slot 4 findings).`;

    // 4. Temporal Myopia / Stale Canon
    const years = sources.map((s) => s.year).filter((y) => Number.isInteger(y)).sort((a, b) => a - b);
    let m4Severity = "defensible";
    let m4Comment = "Insufficient publication dates to evaluate temporal span.";
    if (years.length >= 3) {
      const maxY = years[years.length - 1];
      const minY = years[0];
      let maxIn3Yr = 0;
      for (let i = 0; i < years.length; i++) {
        const cnt = years.filter((y) => y >= years[i] && y <= years[i] + 3).length;
        if (cnt > maxIn3Yr) maxIn3Yr = cnt;
      }
      const share3Yr = maxIn3Yr / years.length;
      if (maxY < currentYear - 5) {
        m4Severity = "fatal";
        m4Comment = `Stale canon alert: newest source is ${maxY} (more than 5 years behind ${currentYear}). Reviewers will immediately ask what happened in the last half-decade.`;
      } else if (share3Yr > 0.80 && years.length >= 5) {
        m4Severity = "vulnerable";
        m4Comment = `Recency/temporal clustering (${Math.round(share3Yr * 100)}% of dated sources fall inside a 3-year band, ${minY}-${maxY}). Verify foundational lineage isn't missing.`;
      } else {
        m4Comment = `Well-distributed historical window (${minY}-${maxY}, ${years.length} dated works).`;
      }
    }

    // 5. Silo Insularity
    const holes = (offlineGraph && offlineGraph.structuralHoles) || [];
    const zeroCiteHoles = holes.filter((h) => h.rhoCite === 0);
    const m5Severity = zeroCiteHoles.length >= 2 ? "vulnerable" : zeroCiteHoles.length === 1 ? "vulnerable" : "defensible";
    const m5Comment =
      zeroCiteHoles.length > 0
        ? `Silo insularity detected: ${zeroCiteHoles.length} community pair(s) share 0 direct citations despite shared mechanisms (top hole score: ${zeroCiteHoles[0].holeScore}). Synthesize across silos explicitly.`
        : "Communities show healthy cross-citation or unified topical linkage.";

    // 6. Unanswered Slot 7 Graveyard
    const openFrontiers = (offlineGraph && offlineGraph.openFrontiers) || [];
    const topOpen = openFrontiers.slice(0, 3);
    const m6Severity = topOpen.length >= 3 ? "vulnerable" : "defensible";
    const m6Comment =
      topOpen.length > 0
        ? `${openFrontiers.length} persistent Slot 7 open frontier(s) remain unaddressed by any empirical Slot 4 finding in your corpus (top priority: "${topOpen[0].representativeQuote.slice(0, 110)}...").`
        : "All coded Slot 7 knowledge gaps have at least partial empirical matches in your corpus.";

    const metrics = [
      { id: "monoculture", name: "Methodological Monoculture (HHI)", value: hhi, severity: m1Severity, commentary: m1Comment },
      { id: "confirmation-bias", name: "Confirmation Bias / Critique Starvation", value: critiqueRatio, severity: m2Severity, commentary: m2Comment },
      { id: "theory-skew", name: "Theoretical Name-Dropping Skew", value: theoryRatio, severity: m3Severity, commentary: m3Comment },
      { id: "temporal-myopia", name: "Temporal Myopia / Stale Canon", value: years.length ? `${years[0]}-${years[years.length - 1]}` : "n/a", severity: m4Severity, commentary: m4Comment },
      { id: "silo-insularity", name: "Silo Insularity", value: zeroCiteHoles.length, severity: m5Severity, commentary: m5Comment },
      { id: "open-gap-graveyard", name: "Unanswered Slot 7 Graveyard", value: openFrontiers.length, severity: m6Severity, commentary: m6Comment, topOpenFrontiers: topOpen },
    ];

    // 7. Retracted / Stale Citation Risk (emitted when Layer 4 tct_audit flags retracted, concern, or preprint-upgraded sources)
    const retractedSources = sources.filter((s) => String(s.auditHealth || "").toLowerCase() === "retracted");
    const flaggedSources = sources.filter((s) => {
      const h = String(s.auditHealth || "").toLowerCase();
      return h === "concern" || h === "erratum" || h === "preprint-upgraded";
    });
    if (retractedSources.length > 0 || flaggedSources.length > 0) {
      const m7Severity = retractedSources.length > 0 ? "fatal" : "vulnerable";
      const parts = [];
      if (retractedSources.length) parts.push(`${retractedSources.length} retracted (${retractedSources.map((s) => s.displayAuthorYear || s.title || s.sourceId).join(", ")})`);
      if (flaggedSources.length) parts.push(`${flaggedSources.length} concern/preprint-upgraded (${flaggedSources.map((s) => s.displayAuthorYear || s.title || s.sourceId).join(", ")})`);
      metrics.push({
        id: "integrity-risk",
        name: "Retracted / Stale Citation Risk",
        value: retractedSources.length + flaggedSources.length,
        severity: m7Severity,
        commentary:
          m7Severity === "fatal"
            ? `Integrity alert from Citation Provenance Auditor: corpus includes ${parts.join("; ")}. Verify or remove retracted claims before submission.`
            : `Citation currency warning: corpus includes ${parts.join("; ")}. Review notices or upgrade superseded preprints.`,
      });
    }

    const fatalCount = metrics.filter((m) => m.severity === "fatal").length;
    const vulnCount = metrics.filter((m) => m.severity === "vulnerable").length;
    const overallStatus = fatalCount > 0 ? "fatal" : vulnCount >= 2 ? "vulnerable" : "defensible";

    return {
      schema: "tct-reviewer2-deterministic-v1",
      overallStatus,
      fatalCount,
      vulnerableCount: vulnCount,
      metrics,
    };
  }

  // ── Master Offline Analyzer (`analyzeCorpusOffline`) ──────────────────────

  function analyzeCorpusOffline(corpus, opts = {}) {
    const rawCorpus = corpus || { sources: [], atoms: [], taxonomy: { slots: DEFAULT_SLOTS } };
    // Canonical deterministic ordering guarantees 100% permutation invariance
    const safeCorpus = Object.assign({}, rawCorpus, {
      sources: (Array.isArray(rawCorpus.sources) ? rawCorpus.sources : [])
        .slice()
        .sort((a, b) => String(a.sourceId || "").localeCompare(String(b.sourceId || ""))),
      atoms: (Array.isArray(rawCorpus.atoms) ? rawCorpus.atoms : [])
        .slice()
        .sort((a, b) => String(a.atomId || "").localeCompare(String(b.atomId || ""))),
    });
    const conceptData = extractEpistemicConcepts(safeCorpus, opts);
    const graphs = buildCorpusGraphs(safeCorpus, conceptData, opts);
    const commRes = detectCommunitiesLouvain(graphs.paperGraph, {
      resolution: opts.resolution || 1.0,
      sources: safeCorpus.sources,
      conceptData,
    });
    const jingleGuard = guardJingleJangleSemantics(safeCorpus, conceptData, commRes.communities);
    const paperBetweenness = computeBrandesBetweenness(graphs.paperGraph);
    const conceptBetweenness = computeBrandesBetweenness(graphs.conceptGraph);
    const { structuralHoles, swansonBridges } = detectSwansonBridges(
      safeCorpus,
      conceptData,
      commRes,
      graphs,
      conceptBetweenness,
      jingleGuard
    );
    const { gapMatches, openFrontiers } = matchGapsToFindings(safeCorpus, conceptData, commRes, graphs);
    const drift = computeChronologicalDrift(safeCorpus, conceptData);
    const frictionCandidates = detectOfflineFrictionCandidates(safeCorpus, conceptData, graphs, drift);
    const mavericks = computeMaverickOutliers(safeCorpus, conceptData);

    // Flag top-decile broker papers
    const betVals = Object.values(paperBetweenness).sort((a, b) => b - a);
    const brokerCutoff = betVals.length ? Math.max(0.05, betVals[Math.max(0, Math.ceil(betVals.length * 0.15) - 1)]) : 0.05;

    const sourceMetrics = {};
    for (const s of safeCorpus.sources) {
      const cb = paperBetweenness[s.sourceId] || 0;
      const mav = mavericks.bySource[s.sourceId] || { score: 0, zMad: 0, isMaverick: false };
      const topTerms = [...(conceptData.sourceRawBm25.get(s.sourceId) || new Map()).entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 6)
        .map(([cid]) => (conceptData.concepts.get(cid) ? conceptData.concepts.get(cid).displayLabel : cid));
      sourceMetrics[s.sourceId] = {
        sourceId: s.sourceId,
        clusterId: commRes.nodeToCluster[s.sourceId] || "cluster_1",
        betweenness: cb,
        isBroker: cb >= brokerCutoff && cb > 0,
        maverickScore: mav.score,
        maverickZMad: mav.zMad,
        isMaverick: Boolean(mav.isMaverick),
        topTerms,
      };
    }

    // Build unified discovery edges for UI & Mural consumption
    const discoveryEdges = [];
    const seenEdgeKey = new Set();
    const pairSimilarity = {};
    const convPrimaryBySrc = new Map();
    const convFirstBySrc = new Map();
    for (const a of safeCorpus.atoms) {
      if (!convFirstBySrc.has(a.sourceId)) convFirstBySrc.set(a.sourceId, a);
      if (!convPrimaryBySrc.has(a.sourceId) && (a.slotNum === "4" || a.slotNum === "5") && a.attributionClass === "author-primary-claim") {
        convPrimaryBySrc.set(a.sourceId, a);
      }
    }

    for (const e of graphs.paperGraph.edges) {
      const pk = [e.u, e.v].sort().join("|");
      pairSimilarity[pk] = e.lexCos;
      if (e.directCite) {
        discoveryEdges.push({
          edgeId: hashId("edg", `cite|${e.u}|${e.v}`),
          kind: "direct-citation",
          sourceA: e.u,
          sourceB: e.v,
          isInvisible: false,
          tracks: ["objective", "epoche"],
          score: e.weight,
          title: "Direct Citation Lineage",
          summary: "One paper directly cites or references the other.",
          atomIdA: null,
          atomIdB: null,
        });
      } else if (e.lexCos >= 0.24) {
        // Check if strong uncited convergence across Slot 4/5
        const aA = convPrimaryBySrc.get(e.u) || convFirstBySrc.get(e.u);
        const aB = convPrimaryBySrc.get(e.v) || convFirstBySrc.get(e.v);
        if (aA && aB) {
          discoveryEdges.push({
            edgeId: hashId("edg", `conv|${e.u}|${e.v}`),
            kind: "converges",
            sourceA: e.u,
            sourceB: e.v,
            isInvisible: !e.directCite,
            tracks: ["objective", "epoche"],
            score: e.lexCos,
            title: "Conceptual / Empirical Convergence",
            summary: `High concept alignment (cos=${e.lexCos}) across verified coded passages.`,
            atomIdA: aA.atomId,
            atomIdB: aB.atomId,
          });
        }
      }
    }

    for (const fr of frictionCandidates) {
      const ek = `frc|${fr.sourceA}|${fr.sourceB}`;
      if (seenEdgeKey.has(ek)) continue;
      seenEdgeKey.add(ek);
      discoveryEdges.push({
        edgeId: fr.frictionId,
        kind: fr.kind === "slot4-vs-slot4" ? "contradicts" : "friction",
        dialecticKind: fr.kind,
        sourceA: fr.sourceA,
        sourceB: fr.sourceB,
        isInvisible: fr.isUncited,
        tracks: fr.kind === "slot4-vs-slot4" ? ["objective", "epoche"] : ["epoche"],
        score: fr.lexicalOverlap,
        title: fr.kind === "slot4-vs-slot4" ? "Empirical Polarity Contradiction (Slot 4 vs Slot 4)" : "Cross-Silo Ethical/Conceptual Friction (Slot 2 vs Slot 4/5)",
        summary: `Opposite epistemic polarity on overlapping constructs (overlap=${fr.lexicalOverlap}).`,
        atomIdA: fr.atomIdA,
        atomIdB: fr.atomIdB,
        parity: fr.parity,
        temporal: fr.temporal,
      });
    }

    for (const gm of gapMatches) {
      if (gm.status === "persistent-open-frontier" || !gm.findingSourceId) continue;
      discoveryEdges.push({
        edgeId: gm.matchId,
        kind: gm.status === "resolved" ? "gap-resolved" : "gap-partial",
        sourceA: gm.gapSourceId,
        sourceB: gm.findingSourceId,
        isInvisible: gm.isUncited,
        tracks: ["objective", "epoche"],
        score: gm.score,
        title: gm.status === "resolved" ? "Knowledge Gap Resolved (Slot 7 -> Slot 4)" : "Knowledge Gap Partially Resolved (Slot 7 -> Slot 4)",
        summary: `Later Slot 4 finding matches earlier Slot 7 gap (score=${gm.score}, context=${gm.contextAlignment}).`,
        atomIdA: gm.gapAtomId,
        atomIdB: gm.findingAtomId,
        temporalUncertain: gm.temporalUncertain,
      });
    }

    for (const br of swansonBridges) {
      discoveryEdges.push({
        edgeId: br.bridgeId,
        kind: "swanson-abc",
        sourceA: br.sourceA,
        sourceB: br.sourceC,
        isInvisible: true,
        tracks: ["epoche"],
        score: br.score,
        title: `Swanson A-B-C Bridge via "${br.pivotB}"`,
        summary: `"${br.constructA}" <-> "${br.pivotB}" <-> "${br.constructC}" across uncited communities.`,
        constructA: br.constructA,
        pivotB: br.pivotB,
        constructC: br.constructC,
        jingleWarning: br.jingleWarning,
        atomIdA: br.atomIdA,
        atomIdB: br.atomIdC,
      });
    }

    const manualLinkEdges = detectManualAnnotationLinkEdges(corpus);
    for (const ml of manualLinkEdges) {
      discoveryEdges.push(ml);
    }

    discoveryEdges.sort((a, b) => a.edgeId.localeCompare(b.edgeId));

    const offlineGraph = {
      schema: "tct-offline-graph-v1",
      paperGraph: graphs.paperGraph,
      conceptGraph: graphs.conceptGraph,
      citationPairList: [...graphs.citationPairs].sort(),
      pairSimilarity,
      communities: commRes.communities,
      nodeToCluster: commRes.nodeToCluster,
      modularity: commRes.modularity,
      paperBetweenness,
      conceptBetweenness,
      structuralHoles,
      swansonBridges,
      gapMatches,
      openFrontiers,
      frictionCandidates,
      manualLinkEdges,
      drift,
      chronologicalDrift: drift,
      mavericks: mavericks.mavericks,
      sourceMetrics,
      jangleAliases: jingleGuard.jangleAliases,
      jingleWarningCount: Math.floor(jingleGuard.jingleWarnings.size / 2),
      discoveryEdges,
      topConcepts: [...conceptData.concepts.values()]
        .sort((a, b) => b.totalBm25 - a.totalBm25 || a.conceptId.localeCompare(b.conceptId))
        .slice(0, 40)
        .map((c) => ({
          conceptId: c.conceptId,
          displayLabel: c.displayLabel,
          df: c.df,
          totalBm25: Math.round(c.totalBm25 * 1000) / 1000,
          betweenness: conceptBetweenness[c.conceptId] || 0,
        })),
    };

    offlineGraph.reviewer2 = runReviewer2DeterministicAudit(safeCorpus, offlineGraph, opts);
    return offlineGraph;
  }

  // ── 3. Optional Dual-Track LLM Synthesis & Anti-Hallucination Contracts ───

  function isLocalLLM(cfg) {
    if (!cfg || String(cfg.provider || "").toLowerCase() !== "openai") return false;
    const url = String(cfg.baseURL || "").toLowerCase();
    return /^https?:\/\/(?:localhost|\[::1\]|0\.0\.0\.0)(?::\d+)?/i.test(url);
  }

  function formatPromptAtomLine(atom, source) {
    const ck = (source && source.citekey) || atom.citekey || atom.sourceId;
    const yr = (source && source.year) || atom.year || "n.d.";
    const pg = atom.pageLabel ? `p. ${atom.pageLabel}` : "p. ?";
    const mp = (source && source.methodProfile) || {};
    const nStr = mp.sampleN ? `, N=${mp.sampleN}` : "";
    const attr = atom.attributionClass === "prior-literature-claim" ? "prior-work" : "primary";
    return `[${atom.atomId}] src=${atom.sourceId} (@${ck}, ${yr}, ${pg}, slot=${atom.slotNum} "${atom.slotName}", paradigm=${mp.paradigm || "unknown"}, design=${mp.designClass || "unknown"}${nStr}, attr=${attr}): "${atom.verbatimQuote}"`;
  }

  function selectGroundingPacket(corpus, offlineGraph, { llmConfig = null, maxChars = null, includeSlot6ForFriction = true } = {}) {
    const budget = maxChars || (isLocalLLM(llmConfig) ? 14000 : 68000);
    const sources = Array.isArray(corpus && corpus.sources) ? corpus.sources : [];
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    const srcById = new Map(sources.map((s) => [s.sourceId, s]));

    // Priority atom IDs from offline discovery candidates
    const priorityIds = new Set();
    const frictionSources = new Set();
    if (offlineGraph) {
      for (const fr of offlineGraph.frictionCandidates || []) {
        priorityIds.add(fr.atomIdA);
        priorityIds.add(fr.atomIdB);
        frictionSources.add(fr.sourceA);
        frictionSources.add(fr.sourceB);
      }
      for (const gm of offlineGraph.gapMatches || []) {
        priorityIds.add(gm.gapAtomId);
        if (gm.findingAtomId) priorityIds.add(gm.findingAtomId);
      }
      for (const br of offlineGraph.swansonBridges || []) {
        priorityIds.add(br.atomIdA);
        priorityIds.add(br.atomIdC);
      }
    }

    const scored = atoms
      .filter((a) => a && a.verbatimQuote && a.attributionClass !== "prior-literature-claim")
      .map((a) => {
        let prio = 0;
        if (priorityIds.has(a.atomId)) prio += 100;
        if (includeSlot6ForFriction && String(a.slotNum) === "6" && frictionSources.has(a.sourceId)) prio += 80;
        if (a.emphasis === "anchor") prio += 25;
        if (!a.isAiFirstPass) prio += 15;
        if (["4", "5", "7", "2", "6"].includes(String(a.slotNum))) prio += 10;
        return { atom: a, prio };
      })
      .sort((x, y) => y.prio - x.prio || x.atom.atomId.localeCompare(y.atom.atomId));

    const selected = [];
    const lines = [];
    let usedChars = 0;
    for (const item of scored) {
      const line = formatPromptAtomLine(item.atom, srcById.get(item.atom.sourceId));
      if (usedChars + line.length + 1 > budget && selected.length > 0) continue;
      selected.push(item.atom);
      lines.push(line);
      usedChars += line.length + 1;
    }

    return {
      atoms: selected,
      atomIds: new Set(selected.map((a) => a.atomId)),
      packetText: lines.join("\n"),
      usedChars,
      budget,
      truncated: selected.length < scored.length,
    };
  }

  // Track A: Objective-Guided Synthesis Prompt
  function buildTrackASynthesisPrompt({ corpus, offlineGraph, activeProfiles = [], taxonomy = null, llmConfig = null } = {}) {
    const profiles = Array.isArray(activeProfiles)
      ? activeProfiles.filter((p) => p && p.enabled !== false && !p.archived)
      : [];
    const slots = resolveSlotsList(taxonomy || (corpus && corpus.taxonomy));
    const packet = selectGroundingPacket(corpus, offlineGraph, { llmConfig, includeSlot6ForFriction: true });

    const profileText = profiles
      .map((p) => {
        const lenses = (Array.isArray(p.lensEntries) && p.lensEntries.length
          ? p.lensEntries
          : (Array.isArray(p.lenses) ? p.lenses : []).map((l) => (typeof l === "string" ? { name: l, description: "" } : l))
        )
          .map((l) => `  - ${l.name}${l.description ? `: ${l.description}` : ""}`)
          .join("\n");
        return [
          `Profile [${p.id}]: ${p.name}`,
          p.objective ? `Goal: ${p.objective}` : "",
          p.contextBrief ? `Framework Brief: ${p.contextBrief}` : "",
          lenses ? `Lenses:\n${lenses}` : "",
        ]
          .filter(Boolean)
          .join("\n");
      })
      .join("\n\n");

    const system = [
      "You are a rigorous cross-corpus scholarly synthesis analyst executing Track A (Objective-Guided Synthesis).",
      "STRICT GROUNDING CONTRACT:",
      "1. Every claim in `evidenceMatrix`, `convergences`, `contradictions`, and `thematicScaffolds` MUST cite real `[atm_...]` IDs present in the Verified Epistemic Atoms list below. Ungrounded claims are automatically dropped.",
      "2. STRICT CONCEPT BOUNDARY: Never attribute target-paper constructs to the user's framework, and honestly omit any (source, lens) cell lacking verbatim evidence.",
      "3. For every item in `contradictions`, compare the two papers' Slot 6 Methods (`design`, `paradigm`, `sampleN`) and cite `methodAtomIds` when available to hypothesize WHY they disagree.",
      "4. For `thematicScaffolds`, organize by thematic argument spanning >= 2 distinct papers per section — NEVER paper-by-paper summaries.",
      "5. Respond strictly with valid JSON matching schema `tct-track-a-v1`.",
    ].join("\n");

    const user = [
      "=== ACTIVE RESEARCH OBJECTIVES ===",
      profileText || "(No explicit objectives supplied — synthesize around the corpus taxonomy.)",
      "",
      "=== ACTIVE TAXONOMY SLOTS ===",
      slots.map((s) => `Slot ${s.num} (${s.name}): ${s.label}`).join("\n"),
      "",
      "=== VERIFIED EPISTEMIC ATOMS ===",
      packet.packetText,
    ].join("\n");

    const schema = {
      type: "OBJECT",
      properties: {
        schema: { type: "STRING" },
        evidenceMatrix: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              sourceId: { type: "STRING" },
              profileId: { type: "STRING" },
              lensName: { type: "STRING" },
              stance: { type: "STRING" },
              claim: { type: "STRING" },
              atomIds: { type: "ARRAY", items: { type: "STRING" } },
            },
            required: ["sourceId", "profileId", "lensName", "stance", "claim", "atomIds"],
          },
        },
        convergences: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              id: { type: "STRING" },
              profileId: { type: "STRING" },
              lensName: { type: "STRING" },
              proposition: { type: "STRING" },
              supportingAtomIds: { type: "ARRAY", items: { type: "STRING" } },
            },
            required: ["id", "profileId", "lensName", "proposition", "supportingAtomIds"],
          },
        },
        contradictions: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              id: { type: "STRING" },
              profileId: { type: "STRING" },
              lensName: { type: "STRING" },
              tensionTitle: { type: "STRING" },
              clashType: { type: "STRING" },
              sideAClaim: { type: "STRING" },
              sideAAtomIds: { type: "ARRAY", items: { type: "STRING" } },
              sideBClaim: { type: "STRING" },
              sideBAtomIds: { type: "ARRAY", items: { type: "STRING" } },
              methodologicalExplanation: { type: "STRING" },
              methodAtomIds: { type: "ARRAY", items: { type: "STRING" } },
            },
            required: ["id", "tensionTitle", "sideAClaim", "sideAAtomIds", "sideBClaim", "sideBAtomIds", "methodologicalExplanation"],
          },
        },
        thematicScaffolds: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              profileId: { type: "STRING" },
              sections: {
                type: "ARRAY",
                items: {
                  type: "OBJECT",
                  properties: {
                    heading: { type: "STRING" },
                    coreArgument: { type: "STRING" },
                    claims: {
                      type: "ARRAY",
                      items: {
                        type: "OBJECT",
                        properties: {
                          discourseRole: { type: "STRING" },
                          statement: { type: "STRING" },
                          atomIds: { type: "ARRAY", items: { type: "STRING" } },
                        },
                        required: ["discourseRole", "statement", "atomIds"],
                      },
                    },
                  },
                  required: ["heading", "coreArgument", "claims"],
                },
              },
            },
            required: ["profileId", "sections"],
          },
        },
      },
      required: ["evidenceMatrix", "convergences", "contradictions", "thematicScaffolds"],
    };

    const jsonExample =
      'Respond ONLY with valid JSON: {"schema":"tct-track-a-v1","evidenceMatrix":[{"sourceId":"src_...","profileId":"prof_...","lensName":"Lens","stance":"supports","claim":"...","atomIds":["atm_..."]}],"convergences":[{"id":"conv_1","profileId":"prof_...","lensName":"Lens","proposition":"...","supportingAtomIds":["atm_1","atm_2","atm_3"]}],"contradictions":[{"id":"clash_1","profileId":"prof_...","lensName":"Lens","tensionTitle":"...","clashType":"direct-empirical","sideAClaim":"...","sideAAtomIds":["atm_1"],"sideBClaim":"...","sideBAtomIds":["atm_2"],"methodologicalExplanation":"...","methodAtomIds":["atm_3"]}],"thematicScaffolds":[{"profileId":"prof_...","sections":[{"heading":"...","coreArgument":"...","claims":[{"discourseRole":"consensus","statement":"...","atomIds":["atm_1","atm_2"]}]}]}]}.';

    return { system, user, schema, jsonExample, packet };
  }

  // Deterministic Lens Saturation & Blind-Spot Scorecard (§3.2.4)
  function computeLensSaturationScorecard(corpus, activeProfiles = [], verifiedEvidenceMatrix = []) {
    const sources = Array.isArray(corpus && corpus.sources) ? corpus.sources : [];
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    const srcById = new Map(sources.map((s) => [s.sourceId, s]));
    const atomById = new Map(atoms.map((a) => [a.atomId, a]));

    const profiles = Array.isArray(activeProfiles)
      ? activeProfiles.filter((p) => p && p.enabled !== false && !p.archived)
      : [];

    const rows = [];
    for (const p of profiles) {
      const lenses = Array.isArray(p.lensEntries) && p.lensEntries.length
        ? p.lensEntries.map((l) => l.name)
        : Array.isArray(p.lenses)
        ? p.lenses
        : [];
      for (const lensName of lenses) {
        const workIds = new Set();
        const sourceIds = new Set();
        const slotBreakdown = { blueTheory: 0, greenEmpirical: 0, violetMethods: 0, orangeEthics: 0, magentaGaps: 0 };
        const paradigmBreakdown = { quant: 0, qual: 0, mixed: 0, theoretical: 0, meta: 0 };
        const designCounts = {};
        const matchedAtomIds = new Set();

        for (const cell of verifiedEvidenceMatrix || []) {
          if (cell.profileId === p.id && String(cell.lensName).toLowerCase() === String(lensName).toLowerCase()) {
            const s = srcById.get(cell.sourceId);
            if (s) {
              workIds.add(s.canonicalWorkId);
              sourceIds.add(s.sourceId);
            }
            for (const aid of cell.atomIds || []) matchedAtomIds.add(aid);
          }
        }

        // Also include harvested [!tnt-objective] objectiveLinks matching profile/lens
        for (const a of atoms) {
          const hit = (a.objectiveLinks || []).some(
            (ol) =>
              (ol.profileId === p.id || String(ol.projectTitle).toLowerCase() === String(p.name).toLowerCase()) &&
              String(ol.lensName).toLowerCase() === String(lensName).toLowerCase()
          );
          if (hit) {
            matchedAtomIds.add(a.atomId);
            const s = srcById.get(a.sourceId);
            if (s) {
              workIds.add(s.canonicalWorkId);
              sourceIds.add(s.sourceId);
            }
          }
        }

        for (const aid of matchedAtomIds) {
          const a = atomById.get(aid);
          if (!a) continue;
          if (a.slotNum === "5") slotBreakdown.blueTheory++;
          else if (a.slotNum === "4") slotBreakdown.greenEmpirical++;
          else if (a.slotNum === "6") slotBreakdown.violetMethods++;
          else if (a.slotNum === "2") slotBreakdown.orangeEthics++;
          else if (a.slotNum === "7") slotBreakdown.magentaGaps++;
        }

        for (const sid of sourceIds) {
          const s = srcById.get(sid);
          const mp = (s && s.methodProfile) || {};
          if (mp.paradigm === "quantitative") paradigmBreakdown.quant++;
          else if (mp.paradigm === "qualitative") paradigmBreakdown.qual++;
          else if (mp.paradigm === "mixed") paradigmBreakdown.mixed++;
          else if (mp.paradigm === "meta-synthesis") paradigmBreakdown.meta++;
          else paradigmBreakdown.theoretical++;
          const dc = mp.designClass || "unknown";
          designCounts[dc] = (designCounts[dc] || 0) + 1;
        }

        const distinctWorkCount = workIds.size;
        const maxDesignShare =
          sourceIds.size > 0
            ? Math.max(...Object.values(designCounts)) / sourceIds.size
            : 0;
        const distinctDesigns = Object.keys(designCounts).filter((k) => k !== "unknown").length;

        let status = "thin";
        if (distinctWorkCount === 0) status = "starved";
        else if (slotBreakdown.blueTheory >= 3 && slotBreakdown.greenEmpirical === 0) status = "theory-rich-empirically-starved";
        else if (distinctWorkCount >= 4 && maxDesignShare >= 0.80) status = "method-monoculture";
        else if (distinctWorkCount >= 3 && slotBreakdown.greenEmpirical >= 2 && distinctDesigns >= 2) status = "saturated-balanced";
        else if (distinctWorkCount <= 2) status = "thin";
        else status = "moderate";

        rows.push({
          profileId: p.id,
          profileName: p.name,
          profileColor: validHex(p.color, "#FFD400"),
          lensName,
          distinctWorkCount,
          atomCount: matchedAtomIds.size,
          slotBreakdown,
          paradigmBreakdown,
          status,
        });
      }
    }
    return rows;
  }

  // Deterministic Track A Verification Gate (§3.2)
  function verifyTrackAResponse(rawObj, corpus, activeProfiles = [], offlineGraph = null) {
    const obj = typeof rawObj === "string" ? parseConstellationJson(rawObj) : rawObj || {};
    const sources = Array.isArray(corpus && corpus.sources) ? corpus.sources : [];
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    const srcById = new Map(sources.map((s) => [s.sourceId, s]));
    const atomById = new Map(atoms.map((a) => [a.atomId, a]));

    const profiles = Array.isArray(activeProfiles) ? activeProfiles : [];
    const validProfileLenses = new Map();
    for (const p of profiles) {
      if (!p) continue;
      const lensSet = new Set(
        (Array.isArray(p.lensEntries) && p.lensEntries.length
          ? p.lensEntries.map((l) => l.name)
          : Array.isArray(p.lenses)
          ? p.lenses
          : []
        ).map((x) => String(x).toLowerCase())
      );
      validProfileLenses.set(p.id, lensSet);
    }

    let droppedCells = 0;
    let droppedConvergences = 0;
    let droppedContradictions = 0;
    let droppedScaffoldClaims = 0;

    // 1. Evidence Matrix Gate
    const evidenceMatrix = [];
    for (const cell of Array.isArray(obj.evidenceMatrix) ? obj.evidenceMatrix : []) {
      if (!cell || !cell.sourceId || !srcById.has(cell.sourceId)) {
        droppedCells++;
        continue;
      }
      if (validProfileLenses.size > 0) {
        const lSet = validProfileLenses.get(cell.profileId);
        if (!lSet || (lSet.size > 0 && !lSet.has(String(cell.lensName || "").toLowerCase()))) {
          droppedCells++;
          continue;
        }
      }
      const validIds = (Array.isArray(cell.atomIds) ? cell.atomIds : []).filter((aid) => {
        const a = atomById.get(aid);
        return a && a.sourceId === cell.sourceId && a.attributionClass !== "prior-literature-claim";
      });
      if (!validIds.length) {
        droppedCells++;
        continue;
      }
      evidenceMatrix.push(Object.assign({}, cell, { atomIds: [...new Set(validIds)] }));
    }

    // 2. Convergence Gate + N_eff Single-Lab Warning + Deterministic Method Diversity
    const convergences = [];
    const minWorksReq = sources.length >= 5 ? 3 : 2;
    for (const conv of Array.isArray(obj.convergences) ? obj.convergences : []) {
      if (!conv) continue;
      const validAtoms = (Array.isArray(conv.supportingAtomIds) ? conv.supportingAtomIds : [])
        .map((id) => atomById.get(id))
        .filter((a) => a && a.attributionClass !== "prior-literature-claim");
      const distinctWorkIds = new Set(validAtoms.map((a) => a.canonicalWorkId));
      if (distinctWorkIds.size < minWorksReq) {
        droppedConvergences++;
        continue;
      }
      const distinctSourceIds = [...new Set(validAtoms.map((a) => a.sourceId))];
      const nEff = countIndependentAuthorGroups(distinctSourceIds, srcById);
      const designSet = new Set(
        distinctSourceIds.map((sid) => srcById.get(sid)?.methodProfile?.designClass || "unknown").filter((x) => x !== "unknown")
      );
      const methodDiversity = designSet.size >= 2 ? "heterogeneous" : "monoculture";
      convergences.push(
        Object.assign({}, conv, {
          supportingAtomIds: [...new Set(validAtoms.map((a) => a.atomId))],
          distinctWorkCount: distinctWorkIds.size,
          effectiveIndependentSources: nEff,
          singleLabWarning: distinctWorkIds.size >= 3 && nEff < 3,
          provisionalSmallCorpus: sources.length < 5,
          methodDiversity,
          methodSummary: [...designSet].sort().join(", ") || "unspecified",
        })
      );
    }

    // 3. Contradiction & Slot 6 Methods Gate
    const contradictions = [];
    for (const cl of Array.isArray(obj.contradictions) ? obj.contradictions : []) {
      if (!cl) continue;
      const sideAAtoms = (Array.isArray(cl.sideAAtomIds) ? cl.sideAAtomIds : [])
        .map((id) => atomById.get(id))
        .filter((a) => a && a.attributionClass !== "prior-literature-claim");
      const sideBAtoms = (Array.isArray(cl.sideBAtomIds) ? cl.sideBAtomIds : [])
        .map((id) => atomById.get(id))
        .filter((a) => a && a.attributionClass !== "prior-literature-claim");
      const worksA = new Set(sideAAtoms.map((a) => a.canonicalWorkId));
      const worksB = new Set(sideBAtoms.map((a) => a.canonicalWorkId));
      let overlap = false;
      for (const w of worksA) if (worksB.has(w)) overlap = true;
      if (!sideAAtoms.length || !sideBAtoms.length || overlap) {
        droppedContradictions++;
        continue;
      }
      const validMethIds = (Array.isArray(cl.methodAtomIds) ? cl.methodAtomIds : []).filter((id) => {
        const a = atomById.get(id);
        return a && (String(a.slotNum) === "6" || String(a.secondarySlotNum) === "6");
      });
      const srcA = srcById.get(sideAAtoms[0].sourceId);
      const srcB = srcById.get(sideBAtoms[0].sourceId);
      const parity = evaluateMethodologicalParity(srcA, srcB);
      const temporal = enforceTemporalCoherenceGuard(srcA, srcB, offlineGraph && offlineGraph.drift);
      contradictions.push(
        Object.assign({}, cl, {
          sideAAtomIds: [...new Set(sideAAtoms.map((a) => a.atomId))],
          sideBAtomIds: [...new Set(sideBAtoms.map((a) => a.atomId))],
          methodAtomIds: [...new Set(validMethIds)],
          sideAMethodProfile: srcA ? Object.assign({ year: srcA.year }, srcA.methodProfile) : null,
          sideBMethodProfile: srcB ? Object.assign({ year: srcB.year }, srcB.methodProfile) : null,
          asymmetryFlag: parity.asymmetryFlag,
          parity,
          temporalCaution: temporal.temporalCaution,
          temporal,
        })
      );
    }

    // 4. Thematic Scaffold Gate (must span >= 2 distinct canonical works per section)
    const thematicScaffolds = [];
    for (const sc of Array.isArray(obj.thematicScaffolds) ? obj.thematicScaffolds : []) {
      if (!sc || !Array.isArray(sc.sections)) continue;
      const validSections = [];
      for (const sec of sc.sections) {
        if (!sec || !Array.isArray(sec.claims)) continue;
        const keptClaims = [];
        const sectionWorks = new Set();
        for (const c of sec.claims) {
          const validIds = (Array.isArray(c && c.atomIds) ? c.atomIds : []).filter((id) => atomById.has(id));
          if (!validIds.length) {
            droppedScaffoldClaims++;
            continue;
          }
          for (const id of validIds) sectionWorks.add(atomById.get(id).canonicalWorkId);
          keptClaims.push(Object.assign({}, c, { atomIds: [...new Set(validIds)] }));
        }
        if (keptClaims.length && sectionWorks.size >= 2) {
          validSections.push(Object.assign({}, sec, { claims: keptClaims, distinctWorkCount: sectionWorks.size }));
        } else {
          droppedScaffoldClaims += keptClaims.length;
        }
      }
      if (validSections.length) {
        thematicScaffolds.push(Object.assign({}, sc, { sections: validSections }));
      }
    }

    const lensSaturation = computeLensSaturationScorecard(corpus, activeProfiles, evidenceMatrix);

    return {
      schema: "tct-track-a-v1",
      evidenceMatrix,
      convergences,
      contradictions,
      thematicScaffolds,
      lensSaturation,
      diagnostics: {
        droppedCells,
        droppedConvergences,
        droppedContradictions,
        droppedScaffoldClaims,
      },
    };
  }

  // ── Track B: Epoché / Blind-Spot Mode Firewall & Hard >= 2 Cross-Work Gate ─

  function stripObjectivesForEpoche(corpus) {
    const src = corpus || { sources: [], atoms: [] };
    const sanitizedSources = (Array.isArray(src.sources) ? src.sources : []).map((s) =>
      Object.assign({}, s, {
        takeaways: (s.takeaways || []).filter((t) => !/objective|why it matters/i.test(String(t.text || ""))),
      })
    );
    const sanitizedAtoms = (Array.isArray(src.atoms) ? src.atoms : []).map((a) =>
      Object.assign({}, a, {
        objectiveTags: [],
        objectiveLinks: [],
      })
    );
    return {
      schema: src.schema || SCHEMA_VERSION,
      scopeLabel: src.scopeLabel || "Corpus",
      taxonomy: src.taxonomy || { slots: DEFAULT_SLOTS },
      sources: sanitizedSources,
      atoms: sanitizedAtoms,
    };
  }

  function buildTrackBEpochePrompt(params = {}) {
    // Hard Anti-Confirmation-Bias Code Invariant (Spec §3.3)
    const hasForbiddenObjectives =
      (Array.isArray(params.activeProfiles) && params.activeProfiles.length > 0) ||
      (Array.isArray(params.researchProfiles) && params.researchProfiles.length > 0) ||
      (Array.isArray(params.objectives) && params.objectives.length > 0) ||
      (params.methodologyPack && Array.isArray(params.methodologyPack.objectives) && params.methodologyPack.objectives.length > 0);
    if (hasForbiddenObjectives) {
      throw new TypeError("Epoché violation: Research Objectives must not be passed to Track B");
    }

    const sanitized = params.sanitizedAtoms && params.sanitizedSources
      ? {
          sources: params.sanitizedSources,
          atoms: params.sanitizedAtoms.map((a) => Object.assign({}, a, { objectiveTags: [], objectiveLinks: [] })),
          taxonomy: params.taxonomy || { slots: DEFAULT_SLOTS },
        }
      : stripObjectivesForEpoche(params.corpus || { sources: [], atoms: [] });

    const offlineGraph = params.offlineGraph || {};
    const packet = selectGroundingPacket(sanitized, offlineGraph, {
      llmConfig: params.llmConfig,
      includeSlot6ForFriction: true,
    });

    const topoHints = [
      `Swanson A-B-C Candidates: ${(offlineGraph.swansonBridges || []).slice(0, 6).map((b) => `${b.constructA} <-> [${b.pivotB}] <-> ${b.constructC} (${b.atomIdA}, ${b.atomIdC})`).join("; ") || "none"}`,
      `Gap->Finding Candidates: ${(offlineGraph.gapMatches || []).filter((g) => g.status !== "persistent-open-frontier").slice(0, 6).map((g) => `${g.gapAtomId} -> ${g.findingAtomId} (${g.status})`).join("; ") || "none"}`,
      `Cross-Silo Friction Candidates: ${(offlineGraph.frictionCandidates || []).slice(0, 6).map((f) => `${f.kind}: ${f.atomIdA} vs ${f.atomIdB}`).join("; ") || "none"}`,
      `Maverick Outliers: ${(offlineGraph.mavericks || []).map((m) => m.sourceId).join(", ") || "none"}`,
    ].join("\n");

    const system = [
      "You are an inductive cross-silo discovery engine practicing phenomenological Epoché (strictly bracketing any external hypotheses or user objectives).",
      "HARD GROUNDING CONTRACT:",
      "1. Every discovery across ALL FOUR arrays MUST cite >= 2 valid `[atm_...]` IDs from >= 2 DISTINCT papers (`canonicalWorkId`). Any insight with < 2 cross-paper atoms is unconditionally dropped.",
      "2. Prioritize uncited cross-cluster discoveries: (a) Swanson A-B-C Emergent Bridge Hypotheses, (b) Cross-Silo Dialectical Tensions (especially Slot 4 vs Slot 4 and Slot 2 Ethics/Conflict vs Slot 4/5), (c) Gap->Finding verdicts, and (d) Unclaimed Emergent Corpus Theses.",
      "3. Respond strictly with valid JSON matching schema `tct-track-b-v1`.",
    ].join("\n");

    const user = [
      "=== OFFLINE TOPOLOGICAL CANDIDATES ===",
      topoHints,
      "",
      "=== OBJECTIVE-STRIPPED VERIFIED EPISTEMIC ATOMS ===",
      packet.packetText,
    ].join("\n");

    const schema = {
      type: "OBJECT",
      properties: {
        schema: { type: "STRING" },
        emergentBridgeHypotheses: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              id: { type: "STRING" },
              title: { type: "STRING" },
              constructA: { type: "STRING" },
              pivotMechanismB: { type: "STRING" },
              constructC: { type: "STRING" },
              hypothesis: { type: "STRING" },
              clusterAAtomIds: { type: "ARRAY", items: { type: "STRING" } },
              clusterCAtomIds: { type: "ARRAY", items: { type: "STRING" } },
            },
            required: ["id", "title", "constructA", "pivotMechanismB", "constructC", "hypothesis", "clusterAAtomIds", "clusterCAtomIds"],
          },
        },
        dialecticalTensions: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              id: { type: "STRING" },
              dialecticKind: { type: "STRING" },
              title: { type: "STRING" },
              thesisSideA: { type: "STRING" },
              sideAAtomIds: { type: "ARRAY", items: { type: "STRING" } },
              antithesisSideB: { type: "STRING" },
              sideBAtomIds: { type: "ARRAY", items: { type: "STRING" } },
              emergentSynthesis: { type: "STRING" },
            },
            required: ["id", "title", "thesisSideA", "sideAAtomIds", "antithesisSideB", "sideBAtomIds", "emergentSynthesis"],
          },
        },
        gapFrontierVerdicts: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              id: { type: "STRING" },
              status: { type: "STRING" },
              summary: { type: "STRING" },
              gapAtomIds: { type: "ARRAY", items: { type: "STRING" } },
              findingAtomIds: { type: "ARRAY", items: { type: "STRING" } },
            },
            required: ["id", "status", "summary", "gapAtomIds", "findingAtomIds"],
          },
        },
        unclaimedTheses: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              id: { type: "STRING" },
              title: { type: "STRING" },
              claim: { type: "STRING" },
              groundingAtomIds: { type: "ARRAY", items: { type: "STRING" } },
            },
            required: ["id", "title", "claim", "groundingAtomIds"],
          },
        },
      },
      required: ["emergentBridgeHypotheses", "dialecticalTensions", "gapFrontierVerdicts", "unclaimedTheses"],
    };

    const jsonExample =
      'Respond ONLY with valid JSON: {"schema":"tct-track-b-v1","emergentBridgeHypotheses":[{"id":"br_1","title":"...","constructA":"...","pivotMechanismB":"...","constructC":"...","hypothesis":"...","clusterAAtomIds":["atm_1"],"clusterCAtomIds":["atm_2"]}],"dialecticalTensions":[{"id":"dt_1","dialecticKind":"slot2-vs-slot4","title":"...","thesisSideA":"...","sideAAtomIds":["atm_1"],"antithesisSideB":"...","sideBAtomIds":["atm_2"],"emergentSynthesis":"..."}],"gapFrontierVerdicts":[{"id":"gf_1","status":"partially-resolved","summary":"...","gapAtomIds":["atm_1"],"findingAtomIds":["atm_2"]}],"unclaimedTheses":[{"id":"ut_1","title":"...","claim":"...","groundingAtomIds":["atm_1","atm_2"]}]}.';

    return { system, user, schema, jsonExample, packet };
  }

  function enforceCrossWorkAtomGate(groups, verifiedAtomMap, { requireDisjointSides = false } = {}) {
    const resolvedGroups = groups.map((ids) =>
      [...new Set((Array.isArray(ids) ? ids : []).filter((id) => verifiedAtomMap.has(id)))].map((id) => verifiedAtomMap.get(id))
    );
    const allAtoms = resolvedGroups.flat();
    const allWorks = new Set(allAtoms.map((a) => a.canonicalWorkId));
    if (allAtoms.length < 2 || allWorks.size < 2) {
      return { ok: false, resolvedGroups };
    }
    if (requireDisjointSides && resolvedGroups.length >= 2) {
      if (resolvedGroups[0].length < 1 || resolvedGroups[1].length < 1) {
        return { ok: false, resolvedGroups };
      }
      const wA = new Set(resolvedGroups[0].map((a) => a.canonicalWorkId));
      const wB = new Set(resolvedGroups[1].map((a) => a.canonicalWorkId));
      for (const w of wA) {
        if (wB.has(w)) return { ok: false, resolvedGroups };
      }
    }
    return { ok: true, resolvedGroups };
  }

  function verifyTrackBResponse(rawObj, corpus, offlineGraph = null) {
    const obj = typeof rawObj === "string" ? parseConstellationJson(rawObj) : rawObj || {};
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    const verifiedAtomMap = new Map(atoms.map((a) => [a.atomId, a]));
    const citationPairs = new Set((offlineGraph && offlineGraph.citationPairList) || []);

    let droppedUngroundedCount = 0;

    // 1. Emergent Bridge Hypotheses
    const emergentBridgeHypotheses = [];
    for (const br of Array.isArray(obj.emergentBridgeHypotheses) ? obj.emergentBridgeHypotheses : []) {
      if (!br) continue;
      const gate = enforceCrossWorkAtomGate([br.clusterAAtomIds, br.clusterCAtomIds], verifiedAtomMap, { requireDisjointSides: true });
      if (!gate.ok) {
        droppedUngroundedCount++;
        continue;
      }
      const [atomsA, atomsC] = gate.resolvedGroups;
      let anyCited = false;
      for (const a of atomsA) {
        for (const c of atomsC) {
          if (citationPairs.has(`${a.sourceId}|${c.sourceId}`)) anyCited = true;
        }
      }
      emergentBridgeHypotheses.push(
        Object.assign({}, br, {
          clusterAAtomIds: atomsA.map((a) => a.atomId),
          clusterCAtomIds: atomsC.map((a) => a.atomId),
          isTrulyUncited: !anyCited,
          bridgeKind: anyCited ? "cited-extension" : "swanson-abc",
        })
      );
    }

    // 2. Dialectical Tensions
    const dialecticalTensions = [];
    for (const dt of Array.isArray(obj.dialecticalTensions) ? obj.dialecticalTensions : []) {
      if (!dt) continue;
      const gate = enforceCrossWorkAtomGate([dt.sideAAtomIds, dt.sideBAtomIds], verifiedAtomMap, { requireDisjointSides: true });
      if (!gate.ok) {
        droppedUngroundedCount++;
        continue;
      }
      const [atomsA, atomsB] = gate.resolvedGroups;
      const slotsA = new Set(atomsA.map((a) => String(a.slotNum)));
      const slotsB = new Set(atomsB.map((a) => String(a.slotNum)));
      let verifiedDialecticKind = "cross-slot-tension";
      if (slotsA.has("4") && slotsB.has("4")) verifiedDialecticKind = "slot4-vs-slot4";
      else if ((slotsA.has("2") && slotsB.has("5")) || (slotsB.has("2") && slotsA.has("5"))) verifiedDialecticKind = "slot2-vs-slot5";
      else if ((slotsA.has("2") && slotsB.has("4")) || (slotsB.has("2") && slotsA.has("4"))) verifiedDialecticKind = "slot2-vs-slot4";

      dialecticalTensions.push(
        Object.assign({}, dt, {
          sideAAtomIds: atomsA.map((a) => a.atomId),
          sideBAtomIds: atomsB.map((a) => a.atomId),
          verifiedDialecticKind,
        })
      );
    }

    // 3. Gap Frontier Verdicts
    const gapFrontierVerdicts = [];
    for (const gf of Array.isArray(obj.gapFrontierVerdicts) ? obj.gapFrontierVerdicts : []) {
      if (!gf) continue;
      const isOpen = String(gf.status || "").toLowerCase().includes("open");
      const gate = isOpen
        ? enforceCrossWorkAtomGate([gf.gapAtomIds], verifiedAtomMap, { requireDisjointSides: false })
        : enforceCrossWorkAtomGate([gf.gapAtomIds, gf.findingAtomIds], verifiedAtomMap, { requireDisjointSides: true });
      if (!gate.ok) {
        droppedUngroundedCount++;
        continue;
      }
      gapFrontierVerdicts.push(
        Object.assign({}, gf, {
          gapAtomIds: gate.resolvedGroups[0].map((a) => a.atomId),
          findingAtomIds: (gate.resolvedGroups[1] || []).map((a) => a.atomId),
        })
      );
    }

    // 4. Unclaimed Theses
    const unclaimedTheses = [];
    for (const ut of Array.isArray(obj.unclaimedTheses) ? obj.unclaimedTheses : []) {
      if (!ut) continue;
      const gate = enforceCrossWorkAtomGate([ut.groundingAtomIds], verifiedAtomMap, { requireDisjointSides: false });
      if (!gate.ok) {
        droppedUngroundedCount++;
        continue;
      }
      unclaimedTheses.push(
        Object.assign({}, ut, {
          groundingAtomIds: gate.resolvedGroups[0].map((a) => a.atomId),
        })
      );
    }

    return {
      schema: "tct-track-b-v1",
      emergentBridgeHypotheses,
      dialecticalTensions,
      gapFrontierVerdicts,
      unclaimedTheses,
      diagnostics: {
        droppedUngroundedCount,
      },
    };
  }

  // Reviewer #2 Optional Hostile Referee Prompt & Verifier
  function buildReviewer2Prompt({ corpus, offlineGraph, llmConfig = null } = {}) {
    const det = (offlineGraph && offlineGraph.reviewer2) || runReviewer2DeterministicAudit(corpus, offlineGraph);
    const packet = selectGroundingPacket(corpus, offlineGraph, { llmConfig, maxChars: isLocalLLM(llmConfig) ? 10000 : 28000 });
    const system = [
      "You are 'Reviewer #2' — a razor-sharp, fair but relentless scholarly methodology referee preparing a doctoral candidate or grant PI for defense.",
      "Produce exactly 3 pointed Defense / Peer-Review Questions strictly grounded in >= 1 real `[atm_...]` ID from the corpus below, each paired with a concrete Manuscript Fortification Action.",
      "Respond ONLY with valid JSON matching schema `tct-reviewer2-v1`.",
    ].join("\n");
    const user = [
      "=== DETERMINISTIC 6-METRIC AUDIT ===",
      det.metrics.map((m) => `- [${m.severity.toUpperCase()}] ${m.name} (${m.value}): ${m.commentary}`).join("\n"),
      "",
      "=== REPRESENTATIVE VERIFIED ATOMS ===",
      packet.packetText,
    ].join("\n");
    const schema = {
      type: "OBJECT",
      properties: {
        schema: { type: "STRING" },
        overallVerdict: { type: "STRING" },
        questions: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              id: { type: "STRING" },
              severity: { type: "STRING" },
              question: { type: "STRING" },
              fortificationAction: { type: "STRING" },
              atomIds: { type: "ARRAY", items: { type: "STRING" } },
            },
            required: ["id", "severity", "question", "fortificationAction", "atomIds"],
          },
        },
      },
      required: ["overallVerdict", "questions"],
    };
    const jsonExample =
      'Respond ONLY with valid JSON: {"schema":"tct-reviewer2-v1","overallVerdict":"Major Revisions","questions":[{"id":"r2_1","severity":"fatal","question":"...","fortificationAction":"...","atomIds":["atm_..."]}]}.';
    return { system, user, schema, jsonExample, deterministicAudit: det };
  }

  function verifyReviewer2Response(rawObj, corpus) {
    const obj = typeof rawObj === "string" ? parseConstellationJson(rawObj) : rawObj || {};
    const atomSet = new Set((Array.isArray(corpus && corpus.atoms) ? corpus.atoms : []).map((a) => a.atomId));
    let droppedCount = 0;
    const questions = [];
    for (const q of Array.isArray(obj.questions) ? obj.questions : []) {
      if (!q || !q.question) continue;
      const validIds = [...new Set((Array.isArray(q.atomIds) ? q.atomIds : []).filter((id) => atomSet.has(id)))];
      if (!validIds.length) {
        droppedCount++;
        continue;
      }
      questions.push(Object.assign({}, q, { atomIds: validIds }));
    }
    return {
      schema: "tct-reviewer2-v1",
      overallVerdict: String(obj.overallVerdict || "Major Revisions"),
      questions,
      diagnostics: { droppedCount },
    };
  }

  // ── Pure-JS BYOK / Local Ollama LLM Caller (Zero fetch, Injected http) ────

  function redactKey(text, apiKey) {
    let out = String(text || "");
    if (apiKey && String(apiKey).length >= 4) out = out.split(String(apiKey)).join("[REDACTED]");
    return out;
  }

  function parseConstellationJson(rawText) {
    let s = String(rawText || "").replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
    const fence = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(s);
    if (fence) s = fence[1].trim();
    else if (/^```(?:json)?\s*/i.test(s)) s = s.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    const first = s.indexOf("{");
    const last = s.lastIndexOf("}");
    if (first === -1 || last === -1 || last < first) {
      throw new Error("No JSON object found in LLM response");
    }
    return JSON.parse(s.slice(first, last + 1));
  }

  async function callLLM(cfg, prompt, http) {
    if (typeof http !== "function") throw new Error("http adapter is required");
    const provider = String((cfg && cfg.provider) || "gemini").toLowerCase();
    let req;
    if (provider === "anthropic") {
      const base = String(cfg.baseURL || "https://api.anthropic.com").trim().replace(/\/+$/, "");
      req = {
        url: /\/v1\/messages$/i.test(base) ? base : `${base}/v1/messages`,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": String(cfg.apiKey || ""),
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify({
          model: String(cfg.model || "claude-sonnet-5-5").trim(),
          max_tokens: 16384,
          system: `${prompt.system}\n\n${prompt.jsonExample || ""}`,
          messages: [{ role: "user", content: prompt.user }],
        }),
      };
    } else if (provider === "openai") {
      const base = String(cfg.baseURL || "http://localhost:11434/v1").trim().replace(/\/+$/, "");
      const headers = { "Content-Type": "application/json" };
      if (cfg.apiKey && String(cfg.apiKey).trim()) headers.Authorization = `Bearer ${String(cfg.apiKey).trim()}`;
      const bodyObj = {
        model: String(cfg.model || "qwen2.5:7b").trim(),
        temperature: 0.2,
        messages: [
          { role: "system", content: `${prompt.system}\n\n${prompt.jsonExample || ""}` },
          { role: "user", content: prompt.user },
        ],
      };
      if (cfg.jsonMode !== false) bodyObj.response_format = { type: "json_object" };
      req = { url: `${base}/chat/completions`, method: "POST", headers, body: JSON.stringify(bodyObj) };
    } else {
      const model = encodeURIComponent(String(cfg.model || "gemini-3.8-flash").trim());
      req = {
        url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": String(cfg.apiKey || ""),
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: prompt.system }] },
          contents: [{ role: "user", parts: [{ text: prompt.user }] }],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 32768,
            responseMimeType: "application/json",
            responseSchema: prompt.schema,
          },
        }),
      };
    }

    let res = await http(Object.assign({ responseType: "text" }, req));
    let status = res && typeof res.status === "number" ? res.status : 0;
    let parsed = res && res.json ? res.json : null;
    if (!parsed && res && typeof res.text === "string") {
      try { parsed = JSON.parse(res.text); } catch (_) { parsed = null; }
    }
    if (status === 400 || status === 422) {
      const errTxt = (parsed && parsed.error && (parsed.error.message || JSON.stringify(parsed.error))) || (res && res.text) || "";
      if (/temperature/i.test(errTxt) && /(deprecat|unsupport|not\s+support|does\s+not\s+support|invalid|unrecognized|not\s+allowed|forbidden)/i.test(errTxt)) {
        try {
          const obj = JSON.parse(req.body);
          let changed = false;
          if (obj && Object.prototype.hasOwnProperty.call(obj, "temperature")) { delete obj.temperature; changed = true; }
          if (obj && obj.generationConfig && Object.prototype.hasOwnProperty.call(obj.generationConfig, "temperature")) { delete obj.generationConfig.temperature; changed = true; }
          if (changed) {
            req.body = JSON.stringify(obj);
            res = await http(Object.assign({ responseType: "text" }, req));
            status = res && typeof res.status === "number" ? res.status : 0;
            parsed = res && res.json ? res.json : null;
            if (!parsed && res && typeof res.text === "string") {
              try { parsed = JSON.parse(res.text); } catch (_) { parsed = null; }
            }
          }
        } catch (_) {}
      }
    }
    if (status < 200 || status >= 300) {
      const msg = (parsed && parsed.error && (parsed.error.message || JSON.stringify(parsed.error))) || `HTTP ${status}`;
      throw new Error(`LLM request failed (${status}): ${redactKey(msg, cfg && cfg.apiKey)}`);
    }
    if (provider === "anthropic") {
      const blocks = (parsed && parsed.content) || [];
      return blocks.filter((b) => b && b.type === "text").map((b) => b.text).join("").trim();
    }
    if (provider === "openai") {
      return (parsed && parsed.choices && parsed.choices[0] && parsed.choices[0].message && parsed.choices[0].message.content || "").trim();
    }
    const parts = (parsed && parsed.candidates && parsed.candidates[0] && parsed.candidates[0].content && parsed.candidates[0].content.parts) || [];
    const nonThought = parts.filter((p) => p && !p.thought && typeof p.text === "string");
    return (nonThought.length ? nonThought : parts).map((p) => p.text || "").join("").trim();
  }

  // ── 4. Bundled 60-Second In-Memory CC-BY Starter Pack Demo Corpus ─────────

  function buildStarterDemoCorpus() {
    const profiles = [
      {
        id: "prof_trust_triad",
        name: "Trustworthy AI Triad",
        enabled: true,
        archived: false,
        color: "#FFD400",
        objective: "Evaluate how Ability, Benevolence, and Integrity mechanisms shape calibrated reliance in Human-AI decision systems.",
        contextBrief: "Partitions Human-AI trust into verifiable system integrity, institutional accountability, and user calibration cues.",
        lensEntries: [
          { name: "Verifiable Provenance & Integrity", description: "Inspectable source-level audit trails and evidence cues." },
          { name: "Organizational Governance", description: "Institutional accountability norms and recruiting/clinical oversight." },
        ],
        lenses: ["Verifiable Provenance & Integrity", "Organizational Governance"],
      },
      {
        id: "prof_reliance_gov",
        name: "Decision Reliance, Bias & Governance",
        enabled: true,
        archived: false,
        color: "#2EA8E5",
        objective: "Compare empirical evidence on post-hoc explanation efficacy, automation bias, and cognitive forcing interventions.",
        contextBrief: "Examines why persuasive textual explanations can diverge from verifiable provenance audits.",
        lensEntries: [
          { name: "Automation Bias & Over-Reliance", description: "Conditions under which users defer uncritically to erroneous AI." },
          { name: "Explanation Efficacy", description: "Empirical effect of textual rationales on decision accuracy." },
        ],
        lenses: ["Automation Bias & Over-Reliance", "Explanation Efficacy"],
      },
    ];

    const markdownNotes = [
      {
        path: "_Demo/Human_AI_Trust/@li2024triad.md",
        content: [
          "---",
          'title: "The Trustworthy AI Triad: Ability, Benevolence, and Integrity in Institutional Systems"',
          'citekey: "li2024triad"',
          'doi: "10.1145/3613904.3641001"',
          'authors: ["Li, W.", "Chen, Y.", "Kramer, R."]',
          "year: 2024",
          'venue: "Proceedings of CHI 2024"',
          'zotero_key: "DEMO0001"',
          "---",
          "Cites @lacroux2022recruiting on institutional recruiting trust.",
          "> [!tnt-5] Blue — Framework",
          '> - "Transparency alone fails to produce calibrated reliance unless users can inspect verifiable provenance cues." — [p. 7](zotero://open-pdf/library/items/PDF00001?page=7&annotation=ANN001) ^tct-li01',
          '> - "Organizational governance requires auditable evidence trails that separate institutional accountability from interface persuasion." — [p. 10](zotero://open-pdf/library/items/PDF00001?page=10&annotation=ANN002) ^tct-li02',
          "> [!tnt-6] Deep Violet — Methods",
          '> - "We conducted a conceptual theoretical framework synthesis across institutional governance literature and sociotechnical auditing models." — [p. 4](zotero://open-pdf/library/items/PDF00001?page=4&annotation=ANN003) ^tct-li03',
          "> [!tnt-7] Bright Magenta — Knowledge Gaps",
          '> - "Future research must examine whether longitudinal institutional oversight sustains verifiable provenance auditing in live organizations." — [p. 18](zotero://open-pdf/library/items/PDF00001?page=18&annotation=ANN004) ^tct-li04',
          "> [!tnt-objective] 🎯 Why It Matters — Trustworthy AI Triad",
          "> - **Verifiable Provenance & Integrity:** Predicts inspectable provenance cues drive calibrated reliance (p. 7).",
          "> - **Organizational Governance:** Links auditable trails to institutional accountability (p. 10).",
        ].join("\n"),
      },
      {
        path: "_Demo/Human_AI_Trust/@kozak2024explanations.md",
        content: [
          "---",
          'title: "Explanations and Over-Reliance in Human-AI Decision-Making"',
          'citekey: "kozak2024explanations"',
          'doi: "10.1145/3613904.3642001"',
          'authors: ["Kozak, M.", "Fel, T."]',
          "year: 2024",
          'venue: "Proceedings of CHI 2024"',
          'zotero_key: "DEMO0002"',
          "---",
          "> [!tnt-4] Green — Findings",
          '> - "Participants receiving fluent textual explanations accepted erroneous AI outputs 29% more frequently than the no-rationale control, degrading accuracy under subtle errors." — [p. 11](zotero://open-pdf/library/items/PDF00002?page=11&annotation=ANN005) ^tct-kz01',
          ">   - *[AI] Quantifies automation bias amplification under fluent LLM rationales.*",
          '> - "Persuasive post-hoc textual explanations increased blind deference and automation bias across complex classification tasks." — [p. 13](zotero://open-pdf/library/items/PDF00002?page=13&annotation=ANN006) ^tct-kz02',
          "> [!tnt-6] Deep Violet — Methods",
          '> - "We ran a randomized controlled experiment (N=312 participants) comparing fluent LLM prose rationales against a no-rationale control." — [p. 6](zotero://open-pdf/library/items/PDF00002?page=6&annotation=ANN007) ^tct-kz03',
          "> [!tnt-2] Orange — Ethics & Doubt",
          '> - "Our laboratory benchmark focused on single-shot classification tasks without domain-expert accountability or team review." — [p. 15](zotero://open-pdf/library/items/PDF00002?page=15&annotation=ANN008) ^tct-kz04',
          "> [!tnt-objective] 🎯 Why It Matters — Decision Reliance, Bias & Governance",
          "> - **Automation Bias & Over-Reliance:** Fluent prose rationales amplify erroneous deference by 29% (p. 11).",
          "> - **Explanation Efficacy:** Post-hoc textual explanations degrade error detection under subtle faults (p. 13).",
        ].join("\n"),
      },
      {
        path: "_Demo/Human_AI_Trust/@lacroux2022recruiting.md",
        content: [
          "---",
          'title: "Algorithmic Recruiting Bias and High-Stakes Hiring Aversion"',
          'citekey: "lacroux2022recruiting"',
          'doi: "10.1016/j.chb.2022.107412"',
          'authors: ["Lacroux, A.", "Martin-Lacroux, C."]',
          "year: 2022",
          'venue: "Computers in Human Behavior"',
          'zotero_key: "DEMO0003"',
          "---",
          "> [!tnt-4] Green — Findings",
          '> - "Recruiters displayed persistent algorithmic aversion when opaque scoring models lacked verifiable institutional audit cues." — [p. 11](zotero://open-pdf/library/items/PDF00003?page=11&annotation=ANN009) ^tct-lc01',
          "> [!tnt-2] Orange — Ethics & Conflict",
          '> - "Opaque hiring automation risks entrenching demographic bias while obscuring moral accountability from human reviewers." — [p. 13](zotero://open-pdf/library/items/PDF00003?page=13&annotation=ANN010) ^tct-lc02',
          "> [!tnt-7] Bright Magenta — Knowledge Gaps",
          '> - "Future work must test whether verifiable source-level audit trails restore appropriate reliance and reduce automation bias in decision workflows." — [p. 16](zotero://open-pdf/library/items/PDF00003?page=16&annotation=ANN011) ^tct-lc03',
          "> [!tnt-6] Deep Violet — Methods",
          '> - "Field survey and controlled vignette study of 184 professional HR recruiters evaluating candidate dossiers." — [p. 5](zotero://open-pdf/library/items/PDF00003?page=5&annotation=ANN012) ^tct-lc04',
          "> [!tnt-objective] 🎯 Why It Matters — Trustworthy AI Triad",
          "> - **Organizational Governance:** Calls for verifiable source-level audit trails in high-stakes recruiting (p. 16).",
        ].join("\n"),
      },
      {
        path: "_Demo/Human_AI_Trust/@chen2025provenance.md",
        content: [
          "---",
          'title: "Source-Locked UI Audits: Click-to-Highlight Verbatim Provenance Cuts Automation Bias"',
          'citekey: "chen2025provenance"',
          'doi: "10.1145/3706598.3713209"',
          'authors: ["Chen, D.", "Patel, S."]',
          "year: 2025",
          'venue: "Proceedings of CHI 2025"',
          'zotero_key: "DEMO0004"',
          "---",
          "> [!tnt-4] Green — Findings",
          '> - "Verifiable source-level audit trails with click-to-source verbatim provenance reduced automation bias from 38% to 14% while raising accurate overrides and calibrated reliance." — [p. 9](zotero://open-pdf/library/items/PDF00004?page=9&annotation=ANN013) ^tct-cp01',
          '> - "Post-exposure calibration friction enabled by verbatim provenance inspection prevented erroneous acceptance without slowing document review." — [p. 11](zotero://open-pdf/library/items/PDF00004?page=11&annotation=ANN014) ^tct-cp02',
          "> [!tnt-6] Deep Violet — Methods",
          '> - "Between-subjects controlled experiment (N=240 participants) comparing verbatim click-to-source highlight UI against plain summary cards." — [p. 5](zotero://open-pdf/library/items/PDF00004?page=5&annotation=ANN015) ^tct-cp03',
          "> [!tnt-5] Blue — Framework",
          '> - "Calibration friction (also termed verification micro-friction) anchors post-AI override decisions to inspectable primary text." — [p. 3](zotero://open-pdf/library/items/PDF00004?page=3&annotation=ANN016) ^tct-cp04',
          "> [!tnt-objective] 🎯 Why It Matters — Trustworthy AI Triad",
          "> - **Verifiable Provenance & Integrity:** Empirically confirms click-to-source provenance reduces automation bias from 38% to 14% (p. 9).",
        ].join("\n"),
      },
      {
        path: "_Demo/Human_AI_Trust/@morales2025clinical.md",
        content: [
          "---",
          'title: "Clinical Cognitive Forcing Protocols Prevent Diagnostic Anchoring Drift"',
          'citekey: "morales2025clinical"',
          'doi: "10.1038/s41746-025-01188-4"',
          'authors: ["Morales, R.", "Alvarez, E.", "Tan, K."]',
          "year: 2025",
          'venue: "npj Digital Medicine"',
          'zotero_key: "DEMO0005"',
          "---",
          "> [!tnt-4] Green — Findings",
          '> - "Introducing a 4-second pre-AI independent hypothesis prompt created productive calibration friction that eliminated diagnostic anchoring drift across senior and junior radiologists." — [p. 5](zotero://open-pdf/library/items/PDF00005?page=5&annotation=ANN017) ^tct-mr01',
          '> - "Pre-commitment cognitive forcing cards improved diagnostic override accuracy on rare thoracic anomalies by 22%." — [p. 7](zotero://open-pdf/library/items/PDF00005?page=7&annotation=ANN018) ^tct-mr02',
          "> [!tnt-6] Deep Violet — Methods",
          '> - "Prospective randomized controlled clinical experiment (N=168 radiologists) across three academic medical centers." — [p. 3](zotero://open-pdf/library/items/PDF00005?page=3&annotation=ANN019) ^tct-mr03',
        ].join("\n"),
      },
      {
        path: "_Demo/Human_AI_Trust/@keller2023friction.md",
        content: [
          "---",
          'title: "Epistemic Friction and Moral Accountability in Seamless Interfaces"',
          'citekey: "keller2023friction"',
          'doi: "10.1007/s13347-023-00611-2"',
          'authors: ["Keller, H."]',
          "year: 2023",
          'venue: "Philosophy & Technology"',
          'zotero_key: "DEMO0006"',
          "---",
          "> [!tnt-2] Orange — Ethics & Conflict",
          '> - "Seamlessness is an epistemic hazard: when fluent textual explanations eliminate calibration friction, human moral judgment collapses into blind deference and rubber-stamping." — [p. 214](zotero://open-pdf/library/items/PDF00006?page=214&annotation=ANN020) ^tct-kl01',
          "> [!tnt-5] Blue — Framework",
          '> - "Productive epistemic friction restores deliberative pause before institutional endorsement of automated outputs." — [p. 219](zotero://open-pdf/library/items/PDF00006?page=219&annotation=ANN021) ^tct-kl02',
          "> [!tnt-6] Deep Violet — Methods",
          '> - "Philosophical normative critique and conceptual theoretical framework analysis of frictionless decision interfaces." — [p. 212](zotero://open-pdf/library/items/PDF00006?page=212&annotation=ANN021B) ^tct-kl02b',
          "> [!tnt-7] Bright Magenta — Knowledge Gaps",
          '> - "Future studies must examine how collective legal liability interacts with deliberate epistemic friction in hospital governance." — [p. 225](zotero://open-pdf/library/items/PDF00006?page=225&annotation=ANN022) ^tct-kl03',
        ].join("\n"),
      },
      {
        path: "_Demo/Human_AI_Trust/@singh2021explainability.md",
        content: [
          "---",
          'title: "Explainability Optimism: Post-Hoc Textual Explanations in Classification Benchmarks"',
          'citekey: "singh2021explainability"',
          'doi: "10.1145/3411764.3445717"',
          'authors: ["Singh, A.", "Wu, J."]',
          "year: 2021",
          'venue: "Proceedings of CHI 2021"',
          'zotero_key: "DEMO0007"',
          "---",
          "> [!tnt-4] Green — Findings",
          '> - "Adding post-hoc textual explanations lifted and improved combined human-AI accuracy by 11.4% across all tested classification task tiers." — [p. 6](zotero://open-pdf/library/items/PDF00007?page=6&annotation=ANN023) ^tct-sw01',
          "> [!tnt-6] Deep Violet — Methods",
          '> - "Crowdsourced benchmark controlled experiment (N=190 participants) using simple transparent keyword-level textual explanations on obvious classification errors." — [p. 4](zotero://open-pdf/library/items/PDF00007?page=4&annotation=ANN024) ^tct-sw02',
          "> [!tnt-5] Blue — Framework",
          '> - "Post-hoc textual explanations act as local transparency scaffolds helping novices verify classification cues." — [p. 2](zotero://open-pdf/library/items/PDF00007?page=2&annotation=ANN025) ^tct-sw03',
          "> [!tnt-objective] 🎯 Why It Matters — Decision Reliance, Bias & Governance",
          "> - **Explanation Efficacy:** Reports +11.4% accuracy improvement from keyword-level post-hoc explanations (p. 6).",
        ].join("\n"),
      },
      {
        path: "_Demo/Human_AI_Trust/@okafor2026ethnography.md",
        content: [
          "---",
          'title: "Collaborative Boundary-Work Around Model Errors in Live Workplace Teams"',
          'citekey: "okafor2026ethnography"',
          'doi: "10.1145/3742100.3742199"',
          'authors: ["Okafor, N."]',
          "year: 2026",
          'venue: "Proceedings of CSCW 2026"',
          'zotero_key: "DEMO0008"',
          "---",
          "> [!tnt-6] Deep Violet — Methods",
          '> - "Twelve-month qualitative field ethnography and participant observation across four municipal zoning boards examining street-level team deliberation." — [p. 8](zotero://open-pdf/library/items/PDF00008?page=8&annotation=ANN026) ^tct-ok01',
          '> - "Iterative grounded coding of 140 hours of audio-recorded municipal permit hearings and informal hallway debriefings." — [p. 10](zotero://open-pdf/library/items/PDF00008?page=10&annotation=ANN026B) ^tct-ok01b',
          '> - "Shadowing frontline urban planners revealed informal paper ledger workarounds omitted from software telemetry logs." — [p. 12](zotero://open-pdf/library/items/PDF00008?page=12&annotation=ANN026C) ^tct-ok01c',
          "> [!tnt-2] Orange — Ethics & Doubt",
          '> - "Laboratory scorecard benchmarks erase the collective sensemaking rituals through which municipal planners negotiate contested zoning recommendations." — [p. 14](zotero://open-pdf/library/items/PDF00008?page=14&annotation=ANN027) ^tct-ok02',
          '> - "Treating discrepant model flags as pure noise silences local neighborhood knowledge embedded in veteran clerks." — [p. 16](zotero://open-pdf/library/items/PDF00008?page=16&annotation=ANN027B) ^tct-ok02b',
          "> [!tnt-4] Green — Findings",
          '> - "Municipal teams rarely treated software scoring as an oracle; visible anomalies sparked collaborative boundary-work and cross-role dialogue." — [p. 19](zotero://open-pdf/library/items/PDF00008?page=19&annotation=ANN028) ^tct-ok03',
          "> [!tnt-7] Bright Magenta — Knowledge Gaps",
          '> - "It remains unclear how distributed municipal offices preserve informal hallway boundary-work around contested zoning anomalies." — [p. 23](zotero://open-pdf/library/items/PDF00008?page=23&annotation=ANN029) ^tct-ok04',
        ].join("\n"),
      },
    ];

    const corpus = harvestCorpus(
      { markdownNotes },
      { scopeLabel: "Human-AI Trust Starter Demo (8 CC-BY Papers)", vaultName: "DemoVault" }
    );
    const offlineGraph = analyzeCorpusOffline(corpus);
    return { corpus, offlineGraph, activeProfiles: profiles, demoNotes: markdownNotes };
  }

  // ── 5. Deterministic Canvas Layout (`computeConstellationLayout`) ─────────

  function computeConstellationLayout(corpus, offlineGraph, { width = 960, height = 620 } = {}) {
    const sources = Array.isArray(corpus && corpus.sources) ? corpus.sources : [];
    const communities = (offlineGraph && offlineGraph.communities) || [];
    const sourceMetrics = (offlineGraph && offlineGraph.sourceMetrics) || {};
    const cx = width / 2;
    const cy = height / 2;
    const rx = Math.max(140, width * 0.34);
    const ry = Math.max(110, height * 0.32);

    // Order communities by chronological medianYear asc, then clusterId
    const orderedComms = communities
      .slice()
      .sort((a, b) => ((a.medianYear || 9999) - (b.medianYear || 9999)) || a.clusterId.localeCompare(b.clusterId));

    const clusterCenters = new Map();
    const K = Math.max(1, orderedComms.length);
    for (let i = 0; i < orderedComms.length; i++) {
      const ang = (i / K) * Math.PI * 2 - Math.PI * 0.75;
      const ccx = K === 1 ? cx : cx + Math.cos(ang) * rx;
      const ccy = K === 1 ? cy : cy + Math.sin(ang) * ry;
      clusterCenters.set(orderedComms[i].clusterId, { x: ccx, y: ccy, label: orderedComms[i].label, index: i });
    }

    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const nodes = sources.map((s) => {
      const sm = sourceMetrics[s.sourceId] || {};
      const cid = sm.clusterId || (orderedComms[0] && orderedComms[0].clusterId) || "cluster_1";
      const center = clusterCenters.get(cid) || { x: cx, y: cy, index: 0 };
      const comm = orderedComms.find((c) => c.clusterId === cid);
      const localIdx = comm ? Math.max(0, comm.memberSourceIds.indexOf(s.sourceId)) : 0;
      const hashSeed = parseInt(fnv1a32(s.sourceId).slice(0, 6), 16) % 1000;
      const ang = localIdx * goldenAngle + (hashSeed / 1000) * 0.45;
      const rad = localIdx === 0 ? 0 : 48 + Math.sqrt(localIdx) * 34;
      const rIn = Math.max(16, Math.min(30, Math.round(15 + 3.6 * Math.log(1 + (s.totalAtoms || 0)))));
      const outerR = rIn + (sm.isMaverick ? 14 : 9);
      return {
        sourceId: s.sourceId,
        clusterId: cid,
        clusterIndex: center.index,
        x: center.x + Math.cos(ang) * rad,
        y: center.y + Math.sin(ang) * rad,
        vx: 0,
        vy: 0,
        rIn,
        outerR,
        label: s.displayAuthorYear,
        year: s.year,
        isBroker: Boolean(sm.isBroker),
        isMaverick: Boolean(sm.isMaverick),
      };
    });

    const nodeById = new Map(nodes.map((n) => [n.sourceId, n]));
    const edges = (offlineGraph && offlineGraph.paperGraph && offlineGraph.paperGraph.edges) || [];

    // 180 ticks of deterministic spring-repulsion + cluster gravity + hard bounding-circle separation
    const minPad = 30;
    for (let tick = 0; tick < 180; tick++) {
      const cool = 1 - tick / 220;
      // Repulsion & hard separation
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          let dist = Math.hypot(dx, dy);
          if (dist < 0.01) {
            dx = ((i % 2 ? 1 : -1) * 0.5);
            dy = ((j % 2 ? -1 : 1) * 0.5);
            dist = Math.hypot(dx, dy);
          }
          const minGap = a.outerR + b.outerR + minPad;
          if (dist < minGap * 1.8) {
            const push = ((minGap * 1.8 - dist) / (minGap * 1.8)) * 4.5 * cool;
            const ux = dx / dist;
            const uy = dy / dist;
            a.vx -= ux * push;
            a.vy -= uy * push;
            b.vx += ux * push;
            b.vy += uy * push;
          }
        }
      }

      // Spring attraction along paperGraph edges
      for (const e of edges) {
        const a = nodeById.get(e.u);
        const b = nodeById.get(e.v);
        if (!a || !b) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 1;
        const target = a.clusterId === b.clusterId ? 105 : 220;
        const pull = (dist - target) * 0.018 * Math.min(1, e.weight + 0.25) * cool;
        const ux = dx / dist;
        const uy = dy / dist;
        a.vx += ux * pull;
        a.vy += uy * pull;
        b.vx -= ux * pull;
        b.vy -= uy * pull;
      }

      // Gentle pull toward community centroid
      for (const n of nodes) {
        const c = clusterCenters.get(n.clusterId) || { x: cx, y: cy };
        n.vx += (c.x - n.x) * 0.045 * cool;
        n.vy += (c.y - n.y) * 0.045 * cool;
        n.x += n.vx * 0.5;
        n.y += n.vy * 0.5;
        n.vx *= 0.6;
        n.vy *= 0.6;
      }
    }

    // Final deterministic hard-separation pass guaranteeing zero overlapping node circles
    for (let pass = 0; pass < 35; pass++) {
      let moved = false;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          let dist = Math.hypot(dx, dy);
          if (dist < 0.01) { dx = 1; dy = 0; dist = 1; }
          const minGap = a.outerR + b.outerR + minPad;
          if (dist < minGap) {
            const shift = (minGap - dist) / 2 + 0.5;
            const ux = dx / dist;
            const uy = dy / dist;
            a.x -= ux * shift;
            a.y -= uy * shift;
            b.x += ux * shift;
            b.y += uy * shift;
            moved = true;
          }
        }
      }
      if (!moved) break;
    }

    // Normalize coordinates cleanly into canvas viewport with generous margins
    if (nodes.length) {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const n of nodes) {
        minX = Math.min(minX, n.x - n.outerR - 40);
        maxX = Math.max(maxX, n.x + n.outerR + 40);
        minY = Math.min(minY, n.y - n.outerR - 30);
        maxY = Math.max(maxY, n.y + n.outerR + 46);
      }
      const spanX = Math.max(1, maxX - minX);
      const spanY = Math.max(1, maxY - minY);
      const padX = 76;
      const padY = 64;
      const scale = Math.min(1, (width - padX * 2) / spanX, (height - padY * 2) / spanY);
      const midX = (minX + maxX) / 2;
      const midY = (minY + maxY) / 2;
      for (const n of nodes) {
        n.x = Math.round((cx + (n.x - midX) * scale) * 10) / 10;
        n.y = Math.round((cy + (n.y - midY) * scale) * 10) / 10;
      }
    }

    // Compute updated cluster hulls
    const clusters = orderedComms.map((comm, idx) => {
      const members = comm.memberSourceIds.map((id) => nodeById.get(id)).filter(Boolean);
      const mx = members.length ? members.reduce((s, n) => s + n.x, 0) / members.length : cx;
      const my = members.length ? members.reduce((s, n) => s + n.y, 0) / members.length : cy;
      let maxR = 48;
      for (const m of members) {
        const d = Math.hypot(m.x - mx, m.y - my) + m.outerR + 28;
        if (d > maxR) maxR = d;
      }
      return {
        clusterId: comm.clusterId,
        label: comm.label,
        index: idx,
        x: Math.round(mx * 10) / 10,
        y: Math.round(my * 10) / 10,
        radius: Math.round(maxR * 10) / 10,
      };
    });

    return { width, height, nodes, clusters };
  }

  // ── 6. Milestone M3: Pure-JS Vector Primitives & 5-Zone Panoramic Mural ───

  function mixHex(hexA, hexB, weightA) {
    const w = Math.max(0, Math.min(1, Number(weightA)));
    const [r1, g1, b1] = hexToRgb(hexA);
    const [r2, g2, b2] = hexToRgb(hexB);
    return rgbToHex(r1 * w + r2 * (1 - w), g1 * w + g2 * (1 - w), b1 * w + b2 * (1 - w));
  }

  const MURAL_THEMES = [
    { id: "dark", label: "Dark", menuLabel: "🌙 Scholarly Dark", atelier: false, excalidrawTheme: "dark" },
    { id: "light", label: "Light", menuLabel: "☀️ Warm Paper Light", atelier: false, excalidrawTheme: "light" },
    { id: "cyanotype", label: "📐 1890s Blueprint Cyanotype", menuLabel: "📐 1890s Blueprint Cyanotype (Atelier)", atelier: true, excalidrawTheme: "dark" },
    { id: "parchment", label: "📜 Illuminated Manuscript Parchment", menuLabel: "📜 Illuminated Manuscript Parchment (Atelier)", atelier: true, excalidrawTheme: "light" },
    { id: "bauhaus", label: "🟥 Swiss Bauhaus Grid", menuLabel: "🟥 Swiss Bauhaus Grid (Atelier)", atelier: true, excalidrawTheme: "light" },
    { id: "synthwave", label: "🌃 Obsidian Synthwave", menuLabel: "🌃 Obsidian Synthwave (Atelier)", atelier: true, excalidrawTheme: "dark" },
  ];

  const ATELIER_THEME_IDS = ["cyanotype", "parchment", "bauhaus", "synthwave"];

  function normalizeMuralThemeName(themeName) {
    const raw = String(themeName || "dark").trim().toLowerCase();
    if (raw === "light" || raw === "cyanotype" || raw === "parchment" || raw === "bauhaus" || raw === "synthwave") {
      return raw;
    }
    return "dark";
  }

  function getMuralTheme(themeName) {
    const mode = normalizeMuralThemeName(themeName);
    if (mode === "cyanotype") {
      return {
        theme: "cyanotype",
        excalidrawTheme: "dark",
        isAtelier: true,
        cardRoundness: null,
        gridMinor: "#103962",
        gridMajor: "#184C80",
        ornamentPrimary: "#7EC8FA",
        ornamentSecondary: "#2C6FA8",
        canvasBg: "#0A2948",
        zoneBg: "#0E355C",
        zoneBorder: "#5698CF",
        zoneHeaderBg: "#134272",
        cardBg: "#103A64",
        cardBorder: "#68ACE3",
        subCardBg: "#0B2C4D",
        subCardBorder: "#2D6EA6",
        titleText: "#F5FBFF",
        bodyText: "#EAF6FF",
        mutedText: "#AED8F5",
        badgeBg: "#15487A",
        badgeBorder: "#8ED0FC",
        badgeText: "#F2F9FF",
        linkBg: "#174F85",
        linkBorder: "#A8DCFF",
        linkText: "#F5FBFF",
        channelBg: "#0C3054",
        edgeLabelBg: "#0E355C",
        footerBg: "#0C2F52",
        goldAccent: "#E6F5FF",
        amberNote: "#BBE3FF",
        clashAccent: "#FFB370",
        gapAccent: "#F0A8FF",
        clusterAccents: ["#8ED0FC", "#7FE3C5", "#C9B3FF", "#FFE082", "#FF9EB5", "#7DD3FC"],
      };
    }
    if (mode === "parchment") {
      return {
        theme: "parchment",
        excalidrawTheme: "light",
        isAtelier: true,
        cardRoundness: { type: 3 },
        gridMinor: "#E6D6B5",
        gridMajor: "#D4BE94",
        ornamentPrimary: "#9E2A2B",
        ornamentSecondary: "#C59B27",
        canvasBg: "#F3E7CE",
        zoneBg: "#FBF5E6",
        zoneBorder: "#BFA577",
        zoneHeaderBg: "#EFE2C4",
        cardBg: "#FCF7EB",
        cardBorder: "#C7AF84",
        subCardBg: "#FFFDF7",
        subCardBorder: "#D6C29C",
        titleText: "#241608",
        bodyText: "#291A0A",
        mutedText: "#5C4024",
        badgeBg: "#EFE1C1",
        badgeBorder: "#9E7322",
        badgeText: "#2B1B0A",
        linkBg: "#F7ECD2",
        linkBorder: "#8C2D19",
        linkText: "#6E1D1B",
        channelBg: "#EADBC0",
        edgeLabelBg: "#FBF5E6",
        footerBg: "#EADBC0",
        goldAccent: "#9A6E08",
        amberNote: "#8C2D19",
        clashAccent: "#A63A14",
        gapAccent: "#86198F",
        clusterAccents: ["#8C2D19", "#1E5631", "#5B3256", "#9A6E08", "#1F4E78", "#7A3E1D"],
      };
    }
    if (mode === "bauhaus") {
      return {
        theme: "bauhaus",
        excalidrawTheme: "light",
        isAtelier: true,
        cardRoundness: null,
        gridMinor: "#DEDAD0",
        gridMajor: "#111111",
        ornamentPrimary: "#D92B2B",
        ornamentSecondary: "#1B4DB8",
        ornamentTertiary: "#F2B705",
        canvasBg: "#F2F0E8",
        zoneBg: "#FFFFFF",
        zoneBorder: "#111111",
        zoneHeaderBg: "#ECE9DF",
        cardBg: "#FFFFFF",
        cardBorder: "#111111",
        subCardBg: "#F6F4EC",
        subCardBorder: "#18181B",
        titleText: "#111111",
        bodyText: "#111111",
        mutedText: "#3F3F46",
        badgeBg: "#111111",
        badgeBorder: "#111111",
        badgeText: "#FFFFFF",
        linkBg: "#EEF2FF",
        linkBorder: "#1B4DB8",
        linkText: "#153B8F",
        channelBg: "#E6E3D8",
        edgeLabelBg: "#FFFFFF",
        footerBg: "#E6E3D8",
        goldAccent: "#B45309",
        amberNote: "#9A3412",
        clashAccent: "#D92B2B",
        gapAccent: "#1B4DB8",
        clusterAccents: ["#D92B2B", "#1B4DB8", "#B45309", "#111111", "#047857", "#7C2D12"],
      };
    }
    if (mode === "synthwave") {
      return {
        theme: "synthwave",
        excalidrawTheme: "dark",
        isAtelier: true,
        cardRoundness: { type: 3 },
        gridMinor: "#181036",
        gridMajor: "#2B1959",
        ornamentPrimary: "#00F0FF",
        ornamentSecondary: "#FF2A85",
        canvasBg: "#0B0719",
        zoneBg: "#140D2B",
        zoneBorder: "#4E2F91",
        zoneHeaderBg: "#1D133D",
        cardBg: "#171030",
        cardBorder: "#5C38AB",
        subCardBg: "#0F0921",
        subCardBorder: "#3A2370",
        titleText: "#F8F5FF",
        bodyText: "#EFEAFF",
        mutedText: "#B9ADDB",
        badgeBg: "#221647",
        badgeBorder: "#00F0FF",
        badgeText: "#E6FBFF",
        linkBg: "#29134D",
        linkBorder: "#FF2A85",
        linkText: "#FFD1E6",
        channelBg: "#100A22",
        edgeLabelBg: "#150E2E",
        footerBg: "#110A22",
        goldAccent: "#FFB800",
        amberNote: "#FFD166",
        clashAccent: "#FF6B35",
        gapAccent: "#FF2A85",
        clusterAccents: ["#00F0FF", "#FF2A85", "#FFB800", "#A855F7", "#2EE59D", "#60A5FA"],
      };
    }
    if (mode === "light") {
      return {
        theme: "light",
        excalidrawTheme: "light",
        isAtelier: false,
        cardRoundness: { type: 3 },
        canvasBg: "#F7F6F1",
        zoneBg: "#FFFFFF",
        zoneBorder: "#CBD5E1",
        zoneHeaderBg: "#F1F5F9",
        cardBg: "#FFFFFF",
        cardBorder: "#CBD5E1",
        subCardBg: "#F8FAFC",
        subCardBorder: "#DCE3EC",
        titleText: "#0F172A",
        bodyText: "#1E293B",
        mutedText: "#475569",
        badgeBg: "#E2E8F0",
        badgeBorder: "#94A3B8",
        badgeText: "#1E293B",
        linkBg: "#EFF6FF",
        linkBorder: "#3B82F6",
        linkText: "#1D4ED8",
        channelBg: "#EFEEE8",
        edgeLabelBg: "#FFFFFF",
        footerBg: "#EFEEE8",
        goldAccent: "#B45309",
        amberNote: "#9A3412",
        clashAccent: "#C2410C",
        gapAccent: "#A21CAF",
        clusterAccents: ["#2563EB", "#059669", "#9333EA", "#D97706", "#DC2626", "#0891B2"],
      };
    }
    return {
      theme: "dark",
      excalidrawTheme: "dark",
      isAtelier: false,
      cardRoundness: { type: 3 },
      canvasBg: "#0D111A",
      zoneBg: "#131926",
      zoneBorder: "#2D3852",
      zoneHeaderBg: "#1A2234",
      cardBg: "#182032",
      cardBorder: "#34415E",
      subCardBg: "#121826",
      subCardBorder: "#2A344D",
      titleText: "#F8FAFC",
      bodyText: "#E2E8F0",
      mutedText: "#94A3B8",
      badgeBg: "#212B42",
      badgeBorder: "#445376",
      badgeText: "#CBD5E1",
      linkBg: "#1B2E4B",
      linkBorder: "#60A5FA",
      linkText: "#93C5FD",
      channelBg: "#101521",
      edgeLabelBg: "#1B2233",
      footerBg: "#131824",
      goldAccent: "#FFD400",
      amberNote: "#FBBF24",
      clashAccent: "#F19837",
      gapAccent: "#E56EEE",
      clusterAccents: ["#38BDF8", "#34D399", "#C084FC", "#FBBF24", "#FB7185", "#2DD4BF"],
    };
  }

  function estimateCharEm(ch) {
    if (!ch) return 0;
    const cp = ch.codePointAt(0);
    if (cp > 0x2000) {
      if (cp >= 0x2013 && cp <= 0x2022) return 0.72;
      return 1.08;
    }
    if (ch === " ") return 0.30;
    if ("ilIjtf|!.,:;'`".includes(ch)) return 0.34;
    if ("()[]{}-/\\1r".includes(ch)) return 0.42;
    if ("mw".includes(ch)) return 0.86;
    if ("MW".includes(ch)) return 0.94;
    if (ch >= "A" && ch <= "Z") return 0.70;
    if (ch >= "0" && ch <= "9") return 0.58;
    return 0.56;
  }

  function measureLineWidth(line, fontSize = 16) {
    const fs = Number(fontSize) || 16;
    let em = 0;
    for (const ch of Array.from(String(line || ""))) em += estimateCharEm(ch);
    return Math.ceil(em * fs * 1.06);
  }

  function sanitizeCanvasText(raw) {
    return String(raw || "")
      .replace(/\r\n?/g, "\n")
      .split("\n")
      .map((ln) => ln.replace(/^(\s*)(#{1,6}\s)/, "$1# ").replace(/\s+\^[A-Za-z0-9_-]+$/, ""))
      .join("\n");
  }

  function wrapTextToWidth(text, maxWidthPx, fontSize = 15, { maxLines = 0 } = {}) {
    const maxW = Math.max(60, Number(maxWidthPx) || 300);
    const fs = Number(fontSize) || 15;
    const paras = sanitizeCanvasText(text).split("\n");
    const out = [];
    for (const para of paras) {
      const trimmed = para.trim();
      if (!trimmed) {
        out.push("");
        continue;
      }
      const words = trimmed.split(/\s+/);
      let cur = "";
      for (const word of words) {
        const cand = cur ? `${cur} ${word}` : word;
        if (measureLineWidth(cand, fs) <= maxW) {
          cur = cand;
        } else if (!cur) {
          let piece = "";
          for (const ch of Array.from(word)) {
            if (measureLineWidth(piece + ch, fs) > maxW && piece) {
              out.push(piece);
              piece = ch;
            } else {
              piece += ch;
            }
          }
          cur = piece;
        } else {
          out.push(cur);
          cur = word;
        }
      }
      if (cur) out.push(cur);
    }
    const finalLines = out.length ? out : [""];
    if (maxLines > 0 && finalLines.length > maxLines) {
      const sliced = finalLines.slice(0, maxLines);
      let last = sliced[maxLines - 1];
      while (last.length > 6 && measureLineWidth(last + "...", fs) > maxW) {
        last = last.slice(0, -1).trimEnd();
      }
      sliced[maxLines - 1] = last + "...";
      return sliced;
    }
    return finalLines;
  }

  function measureTextBlock(lines, fontSize = 15, lineHeight = 1.32) {
    const arr = Array.isArray(lines) ? lines : String(lines || "").split("\n");
    let maxW = 0;
    for (const ln of arr) {
      const w = measureLineWidth(ln, fontSize);
      if (w > maxW) maxW = w;
    }
    return {
      width: Math.max(12, maxW),
      height: Math.ceil(Math.max(1, arr.length) * fontSize * lineHeight),
      lines: arr,
    };
  }

  function computeContentHash(bodyStr) {
    const norm = String(bodyStr || "").replace(/\r\n?/g, "\n").trim();
    return fnv1a32(norm, 0x811c9dc5) + fnv1a32(norm, 0x9e3779b9);
  }

  function extractGeneratedHash(markdownText) {
    const norm = String(markdownText || "").replace(/\r\n?/g, "\n");
    const fm = /^\uFEFF?---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(norm);
    if (!fm) return "";
    const m = /^tpt_generated_hash:\s*["']?([0-9a-f]{8,64})["']?\s*$/im.exec(fm[1]);
    return m ? m[1].toLowerCase() : "";
  }

  function isUntouchedAutoGenerated(markdownText) {
    const storedHash = extractGeneratedHash(markdownText);
    const norm = String(markdownText || "").replace(/\r\n?/g, "\n");
    const idx = norm.indexOf("# Excalidraw Data");
    const body = idx >= 0 ? norm.slice(idx).trim() : norm.trim();
    const actualHash = computeContentHash(body);
    return {
      hasHash: Boolean(storedHash),
      storedHash,
      actualHash,
      untouched: Boolean(storedHash) && storedHash === actualHash,
    };
  }

  function normalizeExcalidrawLink(raw) {
    const s = String(raw || "").trim();
    if (!s) return null;
    const wiki = /^\[\[([^\]]+)\]\]$/.exec(s);
    if (wiki) {
      const target = wiki[1].split("|")[0].trim();
      return target ? `[[${target}]]` : null;
    }
    if (/^(?:zotero:|obsidian:|https?:)/i.test(s)) return s;
    if (/\.(?:md|pdf)(?:#.*)?$/i.test(s) || s.includes("/")) {
      return `[[${s.replace(/\.md$/i, "")}]]`;
    }
    return s;
  }

  function createMuralCanvasBuilder(themeName, seedBase) {
    let prngState = (Number(seedBase) || 0x4a51c3d7) >>> 0;
    let counter = 0;
    const nextRand = () => {
      prngState = (prngState + 0x6d2b79f5) >>> 0;
      let t = Math.imul(prngState ^ (prngState >>> 15), 1 | prngState);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return (t ^ (t >>> 14)) >>> 0;
    };
    const alpha = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    const mkId = (prefix) => {
      counter++;
      let suf = "";
      for (let i = 0; i < 6; i++) suf += alpha[nextRand() % alpha.length];
      return `${prefix}${counter.toString(36)}${suf}`;
    };

    const elements = [];
    const updatedTs = 1765000000000;
    const theme = getMuralTheme(themeName);
    const defaultRoundness = theme.cardRoundness !== undefined ? theme.cardRoundness : { type: 3 };

    function addRect({
      x, y, width, height,
      strokeColor = "transparent",
      backgroundColor = "transparent",
      strokeWidth = 2,
      strokeStyle = "solid",
      roundness = defaultRoundness,
      opacity = 100,
      link = null,
      customData = undefined,
      locked = false,
    }) {
      const el = {
        id: mkId("r"),
        type: "rectangle",
        x: Math.round(x),
        y: Math.round(y),
        width: Math.max(2, Math.round(width)),
        height: Math.max(2, Math.round(height)),
        angle: 0,
        strokeColor,
        backgroundColor,
        fillStyle: "solid",
        strokeWidth,
        strokeStyle,
        roughness: 0,
        opacity,
        groupIds: [],
        frameId: null,
        roundness,
        seed: nextRand() % 2000000000,
        version: 1,
        versionNonce: (nextRand() % 2000000000) + 1,
        isDeleted: false,
        boundElements: [],
        updated: updatedTs,
        link: normalizeExcalidrawLink(link),
        locked: Boolean(locked),
      };
      if (customData) el.customData = Object.assign({}, customData);
      elements.push(el);
      return el;
    }

    function addText({
      x, y, width, height, text,
      fontSize = 15,
      lineHeight = 1.32,
      strokeColor = theme.bodyText,
      textAlign = "left",
      verticalAlign = "top",
      containerId = null,
      link = null,
      customData = undefined,
    }) {
      const clean = sanitizeCanvasText(text);
      const el = {
        id: mkId("t"),
        type: "text",
        x: Math.round(x),
        y: Math.round(y),
        width: Math.max(8, Math.round(width)),
        height: Math.max(12, Math.round(height)),
        angle: 0,
        strokeColor,
        backgroundColor: "transparent",
        fillStyle: "solid",
        strokeWidth: 1,
        strokeStyle: "solid",
        roughness: 0,
        opacity: 100,
        groupIds: [],
        frameId: null,
        roundness: null,
        seed: nextRand() % 2000000000,
        version: 1,
        versionNonce: (nextRand() % 2000000000) + 1,
        isDeleted: false,
        boundElements: [],
        updated: updatedTs,
        link: normalizeExcalidrawLink(link),
        locked: false,
        text: clean,
        rawText: clean,
        originalText: clean,
        fontSize,
        fontFamily: 2,
        textAlign,
        verticalAlign,
        containerId,
        autoResize: true,
        lineHeight,
      };
      if (customData) el.customData = Object.assign({}, customData);
      elements.push(el);
      return el;
    }

    function addPill({
      x, y, text, fontSize = 12, padX = 10, padY = 5,
      strokeColor = theme.badgeBorder,
      backgroundColor = theme.badgeBg,
      textColor = theme.badgeText,
      link = null,
      swatchColor = "",
      maxWidth = 0,
    }) {
      const dotExtra = swatchColor ? 16 : 0;
      const rawW = measureLineWidth(text, fontSize) + padX * 2 + dotExtra;
      const boxW = maxWidth > 0 ? Math.min(maxWidth, rawW) : rawW;
      const boxH = Math.ceil(fontSize * 1.3 + padY * 2);
      const rect = addRect({
        x, y, width: boxW, height: boxH,
        strokeColor, backgroundColor, strokeWidth: 1.2,
        roundness: defaultRoundness, link,
      });
      const cd = { tptFontWeight: "bold" };
      if (swatchColor) {
        cd.tptSwatchColor = validHex(swatchColor, "#64748B");
        cd.tptSwatchRing = relativeLuminance(cd.tptSwatchColor) > 0.85 ? "#64748B" : cd.tptSwatchColor;
      }
      const txt = addText({
        x: rect.x + padX,
        y: rect.y + padY,
        width: Math.max(20, rect.width - padX * 2),
        height: Math.ceil(fontSize * 1.3),
        text,
        fontSize,
        lineHeight: 1.25,
        strokeColor: textColor,
        textAlign: "center",
        verticalAlign: "middle",
        containerId: rect.id,
        link,
        customData: cd,
      });
      rect.boundElements.push({ id: txt.id, type: "text" });
      return { rect, text: txt, width: rect.width, height: rect.height };
    }

    function addArrow({
      startX, startY, endX, endY,
      ctrlX = null, ctrlY = null,
      strokeColor = "#94A3B8",
      strokeWidth = 2.4,
      strokeStyle = "solid",
      label = "",
    }) {
      const dx = Math.round(endX - startX);
      const dy = Math.round(endY - startY);
      const points =
        ctrlX != null && ctrlY != null
          ? [[0, 0], [Math.round(ctrlX - startX), Math.round(ctrlY - startY)], [dx, dy]]
          : [[0, 0], [dx, dy]];
      const xs = points.map((p) => p[0]);
      const ys = points.map((p) => p[1]);
      const el = {
        id: mkId("a"),
        type: "arrow",
        x: Math.round(startX),
        y: Math.round(startY),
        width: Math.max(1, Math.max(...xs) - Math.min(...xs)),
        height: Math.max(1, Math.max(...ys) - Math.min(...ys)),
        angle: 0,
        strokeColor,
        backgroundColor: "transparent",
        fillStyle: "solid",
        strokeWidth,
        strokeStyle,
        roughness: 0,
        opacity: 94,
        groupIds: [],
        frameId: null,
        roundness: { type: 2 },
        seed: nextRand() % 2000000000,
        version: 1,
        versionNonce: (nextRand() % 2000000000) + 1,
        isDeleted: false,
        boundElements: [],
        updated: updatedTs,
        link: null,
        locked: false,
        points,
        lastCommittedPoint: null,
        startBinding: null,
        endBinding: null,
        startArrowhead: null,
        endArrowhead: "arrow",
        elbowed: false,
      };
      elements.push(el);
      if (label) {
        const mx = ctrlX != null ? 0.25 * startX + 0.5 * ctrlX + 0.25 * endX : (startX + endX) / 2;
        const my = ctrlY != null ? 0.25 * startY + 0.5 * ctrlY + 0.25 * endY : (startY + endY) / 2;
        const lw = measureLineWidth(label, 12) + 12;
        addText({
          x: Math.round(mx - lw / 2),
          y: Math.round(my - 10),
          width: lw,
          height: 18,
          text: label,
          fontSize: 12,
          lineHeight: 1.25,
          strokeColor,
          textAlign: "center",
          customData: { tptEdgeLabel: true, tptFontWeight: "bold" },
        });
      }
      return el;
    }

    return { elements, theme, addRect, addText, addPill, addArrow };
  }

  // ── 5-Zone Zero-Overlap Panoramic Mural Layout Engine (Spec §4.2) ─────────

  function prependAtelierMuralBackdrop(b, totalW, totalH) {
    const T = b.theme;
    if (!T || !T.isAtelier) return;
    const splitIdx = b.elements.length;
    const padX = 20;
    const padY = 16;
    const frameW = totalW - padX * 2;
    const frameH = totalH - padY * 2;
    const cd = { tptRole: "atelier-ornament", tptAtelierTheme: T.theme };

    const addLine = (x, y, w, h, color) =>
      b.addRect({
        x, y, width: w, height: h,
        strokeColor: "transparent",
        backgroundColor: color,
        strokeWidth: 0,
        roundness: null,
        customData: cd,
        locked: true,
      });

    if (T.theme === "cyanotype") {
      for (let gx = padX + 80; gx < totalW - padX; gx += 120) {
        addLine(gx, padY + 6, 1, frameH - 12, gx % 360 === 0 ? T.gridMajor : T.gridMinor);
        addLine(gx, padY, gx % 360 === 0 ? 2 : 1, gx % 360 === 0 ? 12 : 7, T.ornamentPrimary);
        addLine(gx, totalH - padY - (gx % 360 === 0 ? 12 : 7), gx % 360 === 0 ? 2 : 1, gx % 360 === 0 ? 12 : 7, T.ornamentPrimary);
      }
      for (let gy = padY + 80; gy < totalH - padY; gy += 120) {
        addLine(padX + 6, gy, frameW - 12, 1, gy % 360 === 0 ? T.gridMajor : T.gridMinor);
        addLine(padX, gy, gy % 360 === 0 ? 12 : 7, gy % 360 === 0 ? 2 : 1, T.ornamentPrimary);
        addLine(totalW - padX - (gy % 360 === 0 ? 12 : 7), gy, gy % 360 === 0 ? 12 : 7, gy % 360 === 0 ? 2 : 1, T.ornamentPrimary);
      }
      b.addRect({ x: padX, y: padY, width: frameW, height: frameH, strokeColor: T.ornamentPrimary, backgroundColor: "transparent", strokeWidth: 2, roundness: null, customData: cd, locked: true });
      b.addRect({ x: padX + 8, y: padY + 8, width: frameW - 16, height: frameH - 16, strokeColor: T.ornamentSecondary, backgroundColor: "transparent", strokeWidth: 1, roundness: null, customData: cd, locked: true });
    } else if (T.theme === "parchment") {
      b.addRect({ x: padX, y: padY, width: frameW, height: frameH, strokeColor: T.ornamentPrimary, backgroundColor: "transparent", strokeWidth: 2.5, roundness: null, customData: cd, locked: true });
      b.addRect({ x: padX + 9, y: padY + 9, width: frameW - 18, height: frameH - 18, strokeColor: T.ornamentSecondary, backgroundColor: "transparent", strokeWidth: 1.5, roundness: null, customData: cd, locked: true });
    } else if (T.theme === "bauhaus") {
      for (let gx = 200; gx < totalW - padX; gx += 200) addLine(gx, padY, 1, frameH, T.gridMinor);
      for (let gy = 200; gy < totalH - padY; gy += 200) addLine(padX, gy, frameW, 1, T.gridMinor);
      b.addRect({ x: padX, y: padY, width: frameW, height: frameH, strokeColor: "#111111", backgroundColor: "transparent", strokeWidth: 3.2, roundness: null, customData: cd, locked: true });
      addLine(padX + 2, padY + 2, 160, 12, "#D92B2B");
      addLine(padX + 162, padY + 2, 110, 12, "#F2B705");
      addLine(padX + 272, padY + 2, 84, 12, "#1B4DB8");
      addLine(totalW - padX - 240, totalH - padY - 14, 160, 12, "#1B4DB8");
      addLine(totalW - padX - 80, totalH - padY - 14, 78, 12, "#F2B705");
    } else if (T.theme === "synthwave") {
      for (let gx = padX + 120; gx < totalW - padX; gx += 140) addLine(gx, padY + 6, 1, frameH - 12, T.gridMinor);
      for (let gy = padY + 120; gy < totalH - padY; gy += 140) addLine(padX + 6, gy, frameW - 12, 1, gy % 420 === 0 ? T.gridMajor : T.gridMinor);
      b.addRect({ x: padX, y: padY, width: frameW, height: frameH, strokeColor: T.ornamentSecondary, backgroundColor: "transparent", strokeWidth: 2.2, roundness: null, customData: cd, locked: true });
      b.addRect({ x: padX + 8, y: padY + 8, width: frameW - 16, height: frameH - 16, strokeColor: T.ornamentPrimary, backgroundColor: "transparent", strokeWidth: 1.5, roundness: null, customData: cd, locked: true });
    }

    const backdrop = b.elements.splice(splitIdx);
    if (backdrop.length) b.elements.unshift(...backdrop);
  }

  function buildConstellationMuralLayout(
    { corpus, offlineGraph, trackA = null, trackB = null, activeProfiles = [] } = {},
    opts = {}
  ) {
    const safeCorpus = corpus || { sources: [], atoms: [], taxonomy: { slots: DEFAULT_SLOTS } };
    const graph = offlineGraph || analyzeCorpusOffline(safeCorpus);
    const themeName = normalizeMuralThemeName(opts.theme);
    const mode = String(opts.mode || (activeProfiles && activeProfiles.length ? "objective" : "epoche"));
    const dateISO = String(opts.dateISO || new Date().toISOString().slice(0, 10));
    const slots = resolveSlotsList(safeCorpus.taxonomy);
    const slotByNum = new Map(slots.map((s) => [String(s.num), s]));
    const srcById = new Map((safeCorpus.sources || []).map((s) => [s.sourceId, s]));
    const atomById = new Map((safeCorpus.atoms || []).map((a) => [a.atomId, a]));

    const communities = (graph.communities && graph.communities.length)
      ? graph.communities
      : [{ clusterId: "cluster_1", label: "Corpus Sources", memberSourceIds: (safeCorpus.sources || []).map((s) => s.sourceId), medianYear: null }];

    const cols = Math.max(2, Math.min(4, communities.length));
    const colGutter = 72;
    const marginX = 60;
    const colW = 920;
    const totalW = Math.max(3200, cols * colW + (cols - 1) * colGutter + marginX * 2);
    const innerW = totalW - marginX * 2;
    const effColW = Math.floor((innerW - (cols - 1) * colGutter) / cols);
    const zoneChannel = 96; // Reserved inter-zone routing channel

    const seedBase = parseInt(computeContentHash(`${safeCorpus.scopeLabel || "Corpus"}|${mode}|${themeName}`).slice(0, 8), 16);
    const b = createMuralCanvasBuilder(themeName, seedBase);
    const T = b.theme;

    // Bounding-box registry for strict assertZeroMuralOverlaps
    const boxGroups = {
      zones: [],
      zone2Clusters: [],
      zone2PaperCardsByCluster: {},
      zone3Cards: [],
      zone4Cards: [],
      zone5Cards: [],
    };
    const regBox = (arr, id, x, y, width, height) => {
      arr.push({ id, x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) });
    };

    const isLargeCorpus = (safeCorpus.sources || []).length > 20;
    const maxQuotesPerPaper = isLargeCorpus ? 1 : 2;
    const maxPapersPerCluster = isLargeCorpus ? 8 : 14;

    let curY = 48;

    // ── ZONE 1: CORPUS HERO BANNER ──────────────────────────────────────────
    const heroTitle = `Taxonomy Constellation — ${safeCorpus.scopeLabel || "Cross-Corpus Synthesis"}`;
    const modeTag = mode === "objective" ? "Track A: Objective-Guided" : "Track B: Epoche Blind-Spot";
    const heroSub = `${modeTag}  ·  ${safeCorpus.sources.length} Sources  ·  ${safeCorpus.atoms.length} Verified Atoms  ·  ${communities.length} Communities  ·  ${graph.swansonBridges.length} Swanson Bridges  ·  ${dateISO}`;

    const heroPad = 26;
    const titleLines = wrapTextToWidth(heroTitle, innerW - heroPad * 2 - 220, 28, { maxLines: 2 });
    const titleBlk = measureTextBlock(titleLines, 28, 1.24);
    const subLines = wrapTextToWidth(heroSub, innerW - heroPad * 2, 15, { maxLines: 2 });
    const subBlk = measureTextBlock(subLines, 15, 1.32);

    // 9-slot distribution bar totals
    const aggSlotCounts = {};
    for (const a of safeCorpus.atoms || []) {
      const sn = String(a.slotNum || "1");
      aggSlotCounts[sn] = (aggSlotCounts[sn] || 0) + 1;
    }
    const heroH = heroPad + titleBlk.height + 8 + subBlk.height + 18 + 34 + heroPad;

    b.addRect({
      x: marginX, y: curY, width: innerW, height: heroH,
      strokeColor: T.zoneBorder, backgroundColor: T.zoneBg, strokeWidth: 2,
    });
    // Left brand accent stripe
    b.addRect({
      x: marginX + 1, y: curY + 1, width: 8, height: heroH - 2,
      strokeColor: "transparent", backgroundColor: mode === "objective" ? "#FFD400" : "#A855F7", strokeWidth: 0, roundness: null,
    });
    b.addText({
      x: marginX + heroPad + 6, y: curY + heroPad,
      width: innerW - heroPad * 2 - 220, height: titleBlk.height,
      text: titleLines.join("\n"), fontSize: 28, lineHeight: 1.24,
      strokeColor: T.titleText, customData: { tptFontWeight: "bold" },
    });
    b.addPill({
      x: marginX + innerW - heroPad - 210, y: curY + heroPad,
      text: mode === "objective" ? "OBJECTIVE-GUIDED" : "EPOCHE DISCOVERY",
      fontSize: 12,
      strokeColor: mode === "objective" ? "#FFD400" : "#A855F7",
      backgroundColor: mixHex(mode === "objective" ? "#FFD400" : "#A855F7", T.zoneBg, 0.2),
      textColor: T.titleText,
    });
    b.addText({
      x: marginX + heroPad + 6, y: curY + heroPad + titleBlk.height + 8,
      width: innerW - heroPad * 2, height: subBlk.height,
      text: subLines.join("\n"), fontSize: 15, lineHeight: 1.32, strokeColor: T.mutedText,
    });

    // True-color 9-slot distribution pill strip
    let px = marginX + heroPad + 6;
    const py = curY + heroPad + titleBlk.height + 8 + subBlk.height + 16;
    for (const sl of slots) {
      const cnt = aggSlotCounts[sl.num] || 0;
      const pillTxt = `${sl.name}: ${cnt}`;
      const pill = b.addPill({
        x: px, y: py, text: pillTxt, fontSize: 12, padX: 10, padY: 5,
        strokeColor: sl.hex === "#FFFFFF" ? "#64748B" : sl.hex,
        backgroundColor: mixHex(sl.hex, T.zoneBg, 0.14),
        textColor: T.bodyText,
        swatchColor: sl.hex,
      });
      px += pill.width + 10;
      if (px > marginX + innerW - 140) break;
    }

    regBox(boxGroups.zones, "zone1_hero", marginX, curY, innerW, heroH);
    curY += heroH + 44;

    // ── ZONE 2: CLUSTER NEIGHBORHOODS (Masonry Columns) ─────────────────────
    const zone2StartY = curY;
    const zone2HdrH = 44;
    b.addText({
      x: marginX, y: curY, width: innerW, height: 28,
      text: "ZONE 2  |  LOUVAIN EPISTEMIC CLUSTER NEIGHBORHOODS (MULTI-SLOT PROVENANCE CARDS)",
      fontSize: 16, lineHeight: 1.3, strokeColor: T.mutedText, customData: { tptFontWeight: "bold" },
    });
    curY += zone2HdrH;

    // Pre-measure every Paper Card inside each community
    const atomsBySrc = new Map();
    for (const a of safeCorpus.atoms || []) {
      if (!atomsBySrc.has(a.sourceId)) atomsBySrc.set(a.sourceId, []);
      atomsBySrc.get(a.sourceId).push(a);
    }

    const measurePaperCard = (source, cardW) => {
      const pad = 16;
      const innerCardW = cardW - pad * 2;
      const sm = (graph.sourceMetrics && graph.sourceMetrics[source.sourceId]) || {};
      const mp = source.methodProfile || {};
      const badges = [];
      if (sm.isBroker) badges.push("BROKER");
      if (sm.isMaverick) badges.push("MAVERICK");
      if (source.mergedVariantIds && source.mergedVariantIds.length) badges.push(`+${source.mergedVariantIds.length} PREPRINT`);
      const badgeStr = badges.length ? ` [${badges.join(" | ")}]` : "";
      const headLine = `${source.displayAuthorYear}${badgeStr}`;
      const headWrapped = wrapTextToWidth(headLine, innerCardW, 16, { maxLines: 2 });
      const headBlk = measureTextBlock(headWrapped, 16, 1.25);

      const metaLine = `${source.title.slice(0, 92)}${source.title.length > 92 ? "..." : ""}  |  ${mp.designClass || "study"}${mp.sampleN ? ` (N=${mp.sampleN})` : ""}  |  ${source.totalAtoms} atoms`;
      const metaWrapped = wrapTextToWidth(metaLine, innerCardW, 12.5, { maxLines: 2 });
      const metaBlk = measureTextBlock(metaWrapped, 12.5, 1.28);

      const srcAtoms = (atomsBySrc.get(source.sourceId) || [])
        .filter((a) => a.attributionClass !== "prior-literature-claim")
        .slice()
        .sort((a, b2) => {
          const scoreSlot = (sn) => (sn === "4" || sn === "7" || sn === "2" || sn === "5" ? 2 : 1);
          return scoreSlot(b2.slotNum) - scoreSlot(a.slotNum) || a.atomId.localeCompare(b2.atomId);
        });
      const shownAtoms = srcAtoms.slice(0, maxQuotesPerPaper);
      const quoteBlocks = shownAtoms.map((a) => {
        const sl = slotByNum.get(String(a.slotNum)) || slots[0];
        const qSnippet = a.verbatimQuote.length > 155 ? a.verbatimQuote.slice(0, 152).trimEnd() + "..." : a.verbatimQuote;
        const pgTag = a.pageLabel ? ` [p. ${a.pageLabel}]` : "";
        const qText = `"${qSnippet}"${pgTag}`;
        const qLines = wrapTextToWidth(qText, innerCardW - 22, 13, { maxLines: isLargeCorpus ? 2 : 3 });
        const qBlk = measureTextBlock(qLines, 13, 1.3);
        return { atom: a, slot: sl, lines: qLines, height: qBlk.height + 12, link: a.backlinks.zoteroPdfUri || a.backlinks.obsidianWiki || "" };
      });

      const quotesH = quoteBlocks.reduce((s, qb) => s + qb.height + 6, 0);
      const portalsH = 30;
      const stripH = 8;
      const totalH = pad + headBlk.height + 6 + metaBlk.height + 10 + stripH + 10 + quotesH + portalsH + pad;

      return { source, sm, headWrapped, headBlk, metaWrapped, metaBlk, quoteBlocks, height: totalH };
    };

    // Place communities into shortest masonry column
    const colHeights = new Array(cols).fill(curY);
    const clusterAnchors = new Map();

    for (let cIdx = 0; cIdx < communities.length; cIdx++) {
      const comm = communities[cIdx];
      let bestCol = 0;
      for (let k = 1; k < cols; k++) {
        if (colHeights[k] < colHeights[bestCol]) bestCol = k;
      }

      const cx = marginX + bestCol * (effColW + colGutter);
      const cy = colHeights[bestCol];
      const accent = T.clusterAccents[cIdx % T.clusterAccents.length];
      const cPad = 20;
      const cardW = effColW - cPad * 2;

      const members = comm.memberSourceIds
        .map((id) => srcById.get(id))
        .filter(Boolean)
        .sort((a, b2) => ((graph.sourceMetrics[b2.sourceId]?.betweenness || 0) - (graph.sourceMetrics[a.sourceId]?.betweenness || 0)) || a.sourceId.localeCompare(b2.sourceId));

      const visibleMembers = members.slice(0, maxPapersPerCluster);
      const overflowCount = Math.max(0, members.length - visibleMembers.length);

      const headerTitle = `Cluster ${cIdx + 1}: ${comm.label}`;
      const headerSub = `${members.length} source${members.length === 1 ? "" : "s"}${comm.medianYear ? `  ·  Median ${comm.medianYear}` : ""}`;
      const chLines = wrapTextToWidth(headerTitle, cardW, 18, { maxLines: 2 });
      const chBlk = measureTextBlock(chLines, 18, 1.25);
      const headerBoxH = chBlk.height + 28 + 18;

      const measuredCards = visibleMembers.map((s) => measurePaperCard(s, cardW));
      const overflowH = overflowCount > 0 ? 54 : 0;
      const cardsGap = 16;
      const bodyH =
        measuredCards.reduce((sum, mc, idx) => sum + mc.height + (idx > 0 ? cardsGap : 0), 0) +
        (overflowCount > 0 ? cardsGap + overflowH : 0);
      const clusterH = headerBoxH + cPad + bodyH + cPad;

      // Draw Cluster Container
      const clusterRect = b.addRect({
        x: cx, y: cy, width: effColW, height: clusterH,
        strokeColor: accent, backgroundColor: T.zoneBg, strokeWidth: 2,
      });
      b.addRect({
        x: cx + 1, y: cy + 1, width: effColW - 2, height: headerBoxH,
        strokeColor: "transparent", backgroundColor: mixHex(accent, T.zoneBg, 0.16), strokeWidth: 0, roundness: null,
        customData: { tptParentCardId: clusterRect.id },
      });
      b.addText({
        x: cx + cPad, y: cy + 14, width: cardW, height: chBlk.height,
        text: chLines.join("\n"), fontSize: 18, lineHeight: 1.25, strokeColor: T.titleText,
        customData: { tptFontWeight: "bold", tptSwatchColor: accent, tptSwatchRing: accent },
      });
      b.addText({
        x: cx + cPad, y: cy + 14 + chBlk.height + 4, width: cardW, height: 18,
        text: headerSub, fontSize: 12.5, lineHeight: 1.25, strokeColor: T.mutedText,
      });

      regBox(boxGroups.zone2Clusters, comm.clusterId, cx, cy, effColW, clusterH);
      boxGroups.zone2PaperCardsByCluster[comm.clusterId] = [];
      clusterAnchors.set(comm.clusterId, { x: cx + effColW / 2, bottomY: cy + clusterH, accent });

      // Draw Paper Cards inside cluster
      let cardY = cy + headerBoxH + cPad;
      for (const mc of measuredCards) {
        const s = mc.source;
        const pad = 16;
        const innerCardW = cardW - pad * 2;
        const borderCol = mc.sm.isMaverick ? "#A855F7" : T.cardBorder;
        b.addRect({
          x: cx + cPad, y: cardY, width: cardW, height: mc.height,
          strokeColor: borderCol, backgroundColor: T.cardBg, strokeWidth: mc.sm.isMaverick ? 2.2 : 1.5,
          strokeStyle: mc.sm.isMaverick ? "dashed" : "solid",
        });
        regBox(boxGroups.zone2PaperCardsByCluster[comm.clusterId], s.sourceId, cx + cPad, cardY, cardW, mc.height);

        let iy = cardY + pad;
        b.addText({
          x: cx + cPad + pad, y: iy, width: innerCardW, height: mc.headBlk.height,
          text: mc.headWrapped.join("\n"), fontSize: 16, lineHeight: 1.25, strokeColor: T.titleText,
          customData: { tptFontWeight: "bold" },
        });
        iy += mc.headBlk.height + 6;

        b.addText({
          x: cx + cPad + pad, y: iy, width: innerCardW, height: mc.metaBlk.height,
          text: mc.metaWrapped.join("\n"), fontSize: 12.5, lineHeight: 1.28, strokeColor: T.mutedText,
        });
        iy += mc.metaBlk.height + 10;

        // 9-slot proportional horizontal distribution strip
        const tot = Math.max(1, s.totalAtoms || 0);
        let sx = cx + cPad + pad;
        for (const sl of slots) {
          const cnt = (s.slotCounts && s.slotCounts[sl.num]) || 0;
          if (!cnt) continue;
          const segW = Math.max(6, Math.round((cnt / tot) * innerCardW));
          const remW = Math.max(0, cx + cPad + pad + innerCardW - sx);
          if (remW <= 0) break;
          b.addRect({
            x: sx, y: iy, width: Math.min(segW, remW), height: 8,
            strokeColor: sl.hex === "#FFFFFF" ? "#64748B" : "transparent",
            backgroundColor: sl.hex, strokeWidth: sl.hex === "#FFFFFF" ? 0.6 : 0, roundness: null,
          });
          sx += Math.min(segW, remW);
        }
        iy += 18;

        // Verbatim Quotes with true-color swatch circles & clickable links
        for (const qb of mc.quoteBlocks) {
          b.addRect({
            x: cx + cPad + pad, y: iy, width: innerCardW, height: qb.height,
            strokeColor: T.subCardBorder, backgroundColor: T.subCardBg, strokeWidth: 1,
            link: qb.link || null,
          });
          b.addText({
            x: cx + cPad + pad + 10, y: iy + 6, width: innerCardW - 20, height: qb.height - 10,
            text: qb.lines.join("\n"), fontSize: 13, lineHeight: 1.3, strokeColor: T.bodyText,
            link: qb.link || null,
            customData: {
              tptSwatchColor: qb.slot.hex,
              tptSwatchRing: relativeLuminance(qb.slot.hex) > 0.85 ? "#64748B" : qb.slot.hex,
            },
          });
          iy += qb.height + 6;
        }

        // Bottom Portal Pills ([PDF], [Note], [Visual Book])
        let bx = cx + cPad + pad;
        const zotUri = s.zotero && s.zotero.parentKey
          ? `zotero://select/${s.zotero.libPath || "library"}/items/${s.zotero.parentKey}`
          : (mc.quoteBlocks[0] && mc.quoteBlocks[0].link) || "";
        if (zotUri) {
          const p1 = b.addPill({
            x: bx, y: iy + 2, text: "PDF / Zotero", fontSize: 11.5, padX: 9, padY: 4,
            strokeColor: T.linkBorder, backgroundColor: T.linkBg, textColor: T.linkText, link: zotUri,
          });
          bx += p1.width + 8;
        }
        if (s.obsidian && s.obsidian.primaryNotePath) {
          const p2 = b.addPill({
            x: bx, y: iy + 2, text: "Obsidian Note", fontSize: 11.5, padX: 9, padY: 4,
            strokeColor: T.badgeBorder, backgroundColor: T.badgeBg, textColor: T.badgeText,
            link: `[[${s.obsidian.primaryNotePath.replace(/\.md$/i, "")}]]`,
          });
          bx += p2.width + 8;
        }
        if (s.obsidian && s.obsidian.visualBookPaths && s.obsidian.visualBookPaths.length) {
          b.addPill({
            x: bx, y: iy + 2, text: "Visual Book", fontSize: 11.5, padX: 9, padY: 4,
            strokeColor: "#A855F7", backgroundColor: mixHex("#A855F7", T.cardBg, 0.16), textColor: T.titleText,
            link: `[[${s.obsidian.visualBookPaths[0].replace(/\.md$/i, "")}]]`,
          });
        }

        cardY += mc.height + cardsGap;
      }

      if (overflowCount > 0) {
        const extraNames = members.slice(maxPapersPerCluster, maxPapersPerCluster + 5).map((m) => m.displayAuthorYear).join(", ");
        b.addRect({
          x: cx + cPad, y: cardY, width: cardW, height: overflowH,
          strokeColor: T.subCardBorder, backgroundColor: T.subCardBg, strokeWidth: 1, strokeStyle: "dashed",
        });
        b.addText({
          x: cx + cPad + 14, y: cardY + 14, width: cardW - 28, height: 28,
          text: `+${overflowCount} additional source${overflowCount === 1 ? "" : "s"} in cluster: ${extraNames}${overflowCount > 5 ? ", ..." : ""}`,
          fontSize: 12.5, lineHeight: 1.3, strokeColor: T.mutedText,
        });
        regBox(boxGroups.zone2PaperCardsByCluster[comm.clusterId], `${comm.clusterId}_overflow`, cx + cPad, cardY, cardW, overflowH);
      }

      colHeights[bestCol] = cy + clusterH + 28;
    }

    const zone2BottomY = Math.max(...colHeights);
    regBox(boxGroups.zones, "zone2_clusters", marginX, zone2StartY, innerW, zone2BottomY - zone2StartY);

    // ── RESERVED 96px INTER-ZONE ROUTING CHANNEL (Zone 2 -> Zone 3) ─────────
    const ch1TopY = zone2BottomY;
    const zone3StartY = ch1TopY + zoneChannel;
    const halfW = Math.floor((innerW - colGutter) / 2);
    const leftX = marginX;
    const rightX = marginX + halfW + colGutter;

    // Draw clean channel guide & curved routing arrows strictly inside the 96px channel
    const anchorVals = [...clusterAnchors.values()];
    if (anchorVals.length >= 1) {
      b.addArrow({
        startX: anchorVals[0].x,
        startY: Math.min(anchorVals[0].bottomY + 4, ch1TopY + 8),
        ctrlX: (anchorVals[0].x + (leftX + halfW / 2)) / 2,
        ctrlY: ch1TopY + zoneChannel * 0.48,
        endX: leftX + halfW / 2,
        endY: zone3StartY - 8,
        strokeColor: "#F19837",
        strokeWidth: 2.4,
        strokeStyle: "dashed",
        label: "Empirical & Cross-Silo Tensions",
      });
    }
    if (anchorVals.length >= 2) {
      const aLast = anchorVals[anchorVals.length - 1];
      b.addArrow({
        startX: aLast.x,
        startY: Math.min(aLast.bottomY + 4, ch1TopY + 8),
        ctrlX: (aLast.x + (rightX + halfW / 2)) / 2,
        ctrlY: ch1TopY + zoneChannel * 0.48,
        endX: rightX + halfW / 2,
        endY: zone3StartY - 8,
        strokeColor: T.goldAccent,
        strokeWidth: 2.6,
        strokeStyle: "dashed",
        label: "Uncited Swanson A-B-C Bridges",
      });
    }

    // ── ZONE 3: DIALECTICS & SWANSON A-B-C BRIDGE ATRIUM ────────────────────
    b.addText({
      x: leftX, y: zone3StartY, width: halfW, height: 28,
      text: "ZONE 3A  |  EMPIRICAL & CROSS-SILO CONTRADICTION LEDGER",
      fontSize: 16, lineHeight: 1.3, strokeColor: T.clashAccent, customData: { tptFontWeight: "bold" },
    });
    b.addText({
      x: rightX, y: zone3StartY, width: halfW, height: 28,
      text: "ZONE 3B  |  SWANSON A-B-C STRUCTURAL HOLE BRIDGES",
      fontSize: 16, lineHeight: 1.3, strokeColor: T.goldAccent, customData: { tptFontWeight: "bold" },
    });

    let z3LeftY = zone3StartY + 38;
    let z3RightY = zone3StartY + 38;

    const clashesToDraw =
      trackA && Array.isArray(trackA.contradictions) && trackA.contradictions.length
        ? trackA.contradictions.slice(0, 4).map((c) => ({
            id: c.id,
            title: c.tensionTitle,
            atomA: atomById.get(c.sideAAtomIds[0]),
            atomB: atomById.get(c.sideBAtomIds[0]),
            note: c.methodologicalExplanation,
            badge: (c.parity && c.parity.badge) || (c.temporal && c.temporal.badge) || "Slot 6 Compared",
          }))
        : (graph.frictionCandidates || []).slice(0, 4).map((f) => ({
            id: f.frictionId,
            title: f.kind === "slot4-vs-slot4" ? "Direct Empirical Polarity Clash (Slot 4 vs Slot 4)" : "Cross-Silo Ethical / Conceptual Tension (Slot 2 vs Slot 4/5)",
            atomA: atomById.get(f.atomIdA),
            atomB: atomById.get(f.atomIdB),
            note: `${(srcById.get(f.sourceA)?.methodProfile?.designClass || "study")} vs. ${(srcById.get(f.sourceB)?.methodProfile?.designClass || "study")}${f.isUncited ? "  ·  Uncited Pair (Invisible Line)" : ""}`,
            badge: (f.parity && f.parity.badge) || (f.temporal && f.temporal.badge) || "Offline Polarity Clash",
          }));

    if (!clashesToDraw.length) {
      b.addRect({ x: leftX, y: z3LeftY, width: halfW, height: 84, strokeColor: T.cardBorder, backgroundColor: T.cardBg, strokeWidth: 1.5 });
      b.addText({
        x: leftX + 20, y: z3LeftY + 28, width: halfW - 40, height: 28,
        text: "No opposite-polarity clashes detected in this scope (add Slot 2/4 coded sources or run AI Track A/B).",
        fontSize: 14, lineHeight: 1.3, strokeColor: T.mutedText,
      });
      regBox(boxGroups.zone3Cards, "clash_empty", leftX, z3LeftY, halfW, 84);
      z3LeftY += 104;
    } else {
      for (const cl of clashesToDraw) {
        const pad = 18;
        const iw = halfW - pad * 2;
        const sA = cl.atomA ? srcById.get(cl.atomA.sourceId) : null;
        const sB = cl.atomB ? srcById.get(cl.atomB.sourceId) : null;
        const tLines = wrapTextToWidth(cl.title, iw, 16, { maxLines: 2 });
        const tBlk = measureTextBlock(tLines, 16, 1.26);
        const qAText = cl.atomA ? `${sA ? sA.displayAuthorYear : ""} [p. ${cl.atomA.pageLabel || "?"}]: "${cl.atomA.verbatimQuote.slice(0, 170)}"` : "";
        const qBText = cl.atomB ? `${sB ? sB.displayAuthorYear : ""} [p. ${cl.atomB.pageLabel || "?"}]: "${cl.atomB.verbatimQuote.slice(0, 170)}"` : "";
        const qALines = wrapTextToWidth(qAText, iw - 20, 13, { maxLines: 3 });
        const qBLines = wrapTextToWidth(qBText, iw - 20, 13, { maxLines: 3 });
        const qABlk = measureTextBlock(qALines, 13, 1.3);
        const qBBlk = measureTextBlock(qBLines, 13, 1.3);
        const nLines = wrapTextToWidth(`Methods / Context: ${cl.note}`, iw, 12.5, { maxLines: 2 });
        const nBlk = measureTextBlock(nLines, 12.5, 1.3);
        const cH = pad + tBlk.height + 10 + (qABlk.height + 14) + 10 + (qBBlk.height + 14) + 10 + nBlk.height + pad;

        b.addRect({ x: leftX, y: z3LeftY, width: halfW, height: cH, strokeColor: "#F19837", backgroundColor: T.cardBg, strokeWidth: 2 });
        regBox(boxGroups.zone3Cards, `clash_${cl.id}`, leftX, z3LeftY, halfW, cH);

        let iy = z3LeftY + pad;
        b.addText({ x: leftX + pad, y: iy, width: iw, height: tBlk.height, text: tLines.join("\n"), fontSize: 16, lineHeight: 1.26, strokeColor: T.titleText, customData: { tptFontWeight: "bold" } });
        iy += tBlk.height + 10;

        const slA = cl.atomA ? (slotByNum.get(String(cl.atomA.slotNum)) || slots[3]) : slots[3];
        b.addRect({ x: leftX + pad, y: iy, width: iw, height: qABlk.height + 14, strokeColor: T.subCardBorder, backgroundColor: T.subCardBg, strokeWidth: 1, link: cl.atomA?.backlinks?.zoteroPdfUri || cl.atomA?.backlinks?.obsidianWiki || null });
        b.addText({ x: leftX + pad + 10, y: iy + 7, width: iw - 20, height: qABlk.height, text: qALines.join("\n"), fontSize: 13, lineHeight: 1.3, strokeColor: T.bodyText, link: cl.atomA?.backlinks?.zoteroPdfUri || null, customData: { tptSwatchColor: slA.hex, tptSwatchRing: slA.hex } });
        iy += qABlk.height + 24;

        const slB = cl.atomB ? (slotByNum.get(String(cl.atomB.slotNum)) || slots[3]) : slots[3];
        b.addRect({ x: leftX + pad, y: iy, width: iw, height: qBBlk.height + 14, strokeColor: T.subCardBorder, backgroundColor: T.subCardBg, strokeWidth: 1, link: cl.atomB?.backlinks?.zoteroPdfUri || cl.atomB?.backlinks?.obsidianWiki || null });
        b.addText({ x: leftX + pad + 10, y: iy + 7, width: iw - 20, height: qBBlk.height, text: qBLines.join("\n"), fontSize: 13, lineHeight: 1.3, strokeColor: T.bodyText, link: cl.atomB?.backlinks?.zoteroPdfUri || null, customData: { tptSwatchColor: slB.hex, tptSwatchRing: slB.hex } });
        iy += qBBlk.height + 24;

        b.addText({ x: leftX + pad, y: iy, width: iw, height: nBlk.height, text: nLines.join("\n"), fontSize: 12.5, lineHeight: 1.3, strokeColor: T.amberNote });
        z3LeftY += cH + 22;
      }
    }

    const bridgesToDraw =
      trackB && Array.isArray(trackB.emergentBridgeHypotheses) && trackB.emergentBridgeHypotheses.length
        ? trackB.emergentBridgeHypotheses.slice(0, 4).map((br) => ({
            id: br.id,
            title: br.title,
            triad: `${br.constructA}  <->  [${br.pivotMechanismB}]  <->  ${br.constructC}`,
            atomA: atomById.get(br.clusterAAtomIds[0]),
            atomC: atomById.get(br.clusterCAtomIds[0]),
            summary: br.hypothesis,
            jingleWarning: false,
          }))
        : (graph.swansonBridges || []).slice(0, 4).map((br) => ({
            id: br.bridgeId,
            title: `Uncited Structural Hole Bridge (Score ${br.score.toFixed(2)})`,
            triad: `${br.constructA}  <->  [${br.pivotB}]  <->  ${br.constructC}`,
            atomA: atomById.get(br.atomIdA),
            atomC: atomById.get(br.atomIdC),
            summary: `Bridges ${br.clusterA} and ${br.clusterC} with 0 direct citations via shared pivot "${br.pivotB}".`,
            jingleWarning: br.jingleWarning,
          }));

    if (!bridgesToDraw.length) {
      b.addRect({ x: rightX, y: z3RightY, width: halfW, height: 84, strokeColor: T.cardBorder, backgroundColor: T.cardBg, strokeWidth: 1.5 });
      b.addText({
        x: rightX + 20, y: z3RightY + 28, width: halfW - 40, height: 28,
        text: "No uncited cross-cluster Swanson A-B-C bridges exceeded threshold in this scope.",
        fontSize: 14, lineHeight: 1.3, strokeColor: T.mutedText,
      });
      regBox(boxGroups.zone3Cards, "bridge_empty", rightX, z3RightY, halfW, 84);
      z3RightY += 104;
    } else {
      for (const br of bridgesToDraw) {
        const pad = 18;
        const iw = halfW - pad * 2;
        const sA = br.atomA ? srcById.get(br.atomA.sourceId) : null;
        const sC = br.atomC ? srcById.get(br.atomC.sourceId) : null;
        const tLines = wrapTextToWidth(`${br.title}${br.jingleWarning ? " [Polysemy Check]" : ""}`, iw, 16, { maxLines: 2 });
        const tBlk = measureTextBlock(tLines, 16, 1.26);
        const triLines = wrapTextToWidth(br.triad, iw - 16, 13.5, { maxLines: 2 });
        const triBlk = measureTextBlock(triLines, 13.5, 1.28);
        const qAText = br.atomA ? `${sA ? sA.displayAuthorYear : ""} [p. ${br.atomA.pageLabel || "?"}]: "${br.atomA.verbatimQuote.slice(0, 165)}"` : "";
        const qCText = br.atomC ? `${sC ? sC.displayAuthorYear : ""} [p. ${br.atomC.pageLabel || "?"}]: "${br.atomC.verbatimQuote.slice(0, 165)}"` : "";
        const qALines = wrapTextToWidth(qAText, iw - 20, 13, { maxLines: 2 });
        const qCLines = wrapTextToWidth(qCText, iw - 20, 13, { maxLines: 2 });
        const qABlk = measureTextBlock(qALines, 13, 1.3);
        const qCBlk = measureTextBlock(qCLines, 13, 1.3);
        const sumLines = wrapTextToWidth(br.summary, iw, 12.5, { maxLines: 2 });
        const sumBlk = measureTextBlock(sumLines, 12.5, 1.3);
        const cH = pad + tBlk.height + 8 + (triBlk.height + 12) + 10 + (qABlk.height + 14) + 8 + (qCBlk.height + 14) + 10 + sumBlk.height + pad;

        b.addRect({ x: rightX, y: z3RightY, width: halfW, height: cH, strokeColor: T.goldAccent, backgroundColor: T.cardBg, strokeWidth: 2, strokeStyle: "dashed" });
        regBox(boxGroups.zone3Cards, `bridge_${br.id}`, rightX, z3RightY, halfW, cH);

        let iy = z3RightY + pad;
        b.addText({ x: rightX + pad, y: iy, width: iw, height: tBlk.height, text: tLines.join("\n"), fontSize: 16, lineHeight: 1.26, strokeColor: T.titleText, customData: { tptFontWeight: "bold" } });
        iy += tBlk.height + 8;

        b.addRect({ x: rightX + pad, y: iy, width: iw, height: triBlk.height + 12, strokeColor: T.goldAccent, backgroundColor: mixHex(T.goldAccent, T.cardBg, 0.14), strokeWidth: 1 });
        b.addText({ x: rightX + pad + 8, y: iy + 6, width: iw - 16, height: triBlk.height, text: triLines.join("\n"), fontSize: 13.5, lineHeight: 1.28, strokeColor: T.titleText, textAlign: "center", customData: { tptFontWeight: "bold" } });
        iy += triBlk.height + 22;

        const slA = br.atomA ? (slotByNum.get(String(br.atomA.slotNum)) || slots[0]) : slots[0];
        b.addRect({ x: rightX + pad, y: iy, width: iw, height: qABlk.height + 14, strokeColor: T.subCardBorder, backgroundColor: T.subCardBg, strokeWidth: 1, link: br.atomA?.backlinks?.zoteroPdfUri || null });
        b.addText({ x: rightX + pad + 10, y: iy + 7, width: iw - 20, height: qABlk.height, text: qALines.join("\n"), fontSize: 13, lineHeight: 1.3, strokeColor: T.bodyText, link: br.atomA?.backlinks?.zoteroPdfUri || null, customData: { tptSwatchColor: slA.hex, tptSwatchRing: slA.hex } });
        iy += qABlk.height + 22;

        const slC = br.atomC ? (slotByNum.get(String(br.atomC.slotNum)) || slots[0]) : slots[0];
        b.addRect({ x: rightX + pad, y: iy, width: iw, height: qCBlk.height + 14, strokeColor: T.subCardBorder, backgroundColor: T.subCardBg, strokeWidth: 1, link: br.atomC?.backlinks?.zoteroPdfUri || null });
        b.addText({ x: rightX + pad + 10, y: iy + 7, width: iw - 20, height: qCBlk.height, text: qCLines.join("\n"), fontSize: 13, lineHeight: 1.3, strokeColor: T.bodyText, link: br.atomC?.backlinks?.zoteroPdfUri || null, customData: { tptSwatchColor: slC.hex, tptSwatchRing: slC.hex } });
        iy += qCBlk.height + 22;

        b.addText({ x: rightX + pad, y: iy, width: iw, height: sumBlk.height, text: sumLines.join("\n"), fontSize: 12.5, lineHeight: 1.3, strokeColor: T.mutedText });
        z3RightY += cH + 22;
      }
    }

    const zone3BottomY = Math.max(z3LeftY, z3RightY);
    regBox(boxGroups.zones, "zone3_atrium", marginX, zone3StartY, innerW, zone3BottomY - zone3StartY);

    // ── ZONE 4: CHRONOLOGICAL GAP-CLOSURE RIVER & PERSISTENT OPEN FRONTIER ──
    const zone4StartY = zone3BottomY + zoneChannel;
    b.addText({
      x: marginX, y: zone4StartY, width: innerW, height: 28,
      text: "ZONE 4  |  CHRONOLOGICAL GAP-CLOSURE RIVER (SLOT 7 KNOWLEDGE GAPS -> SLOT 4 FINDINGS & OPEN FRONTIER)",
      fontSize: 16, lineHeight: 1.3, strokeColor: T.gapAccent, customData: { tptFontWeight: "bold" },
    });

    let z4Y = zone4StartY + 38;
    const riverCardW = Math.floor(innerW * 0.41);
    const riverMidW = innerW - riverCardW * 2;
    const riverRightX = marginX + riverCardW + riverMidW;
    const riverRows = (graph.gapMatches || []).slice(0, 5);

    if (!riverRows.length) {
      b.addRect({ x: marginX, y: z4Y, width: innerW, height: 74, strokeColor: T.cardBorder, backgroundColor: T.cardBg, strokeWidth: 1.5 });
      b.addText({
        x: marginX + 20, y: z4Y + 24, width: innerW - 40, height: 26,
        text: "No Slot 7 Knowledge Gap atoms coded in this corpus yet.",
        fontSize: 14, lineHeight: 1.3, strokeColor: T.mutedText,
      });
      regBox(boxGroups.zone4Cards, "river_empty", marginX, z4Y, innerW, 74);
      z4Y += 94;
    } else {
      for (const gm of riverRows) {
        const gAtom = atomById.get(gm.gapAtomId);
        const fAtom = gm.findingAtomId ? atomById.get(gm.findingAtomId) : null;
        const gSrc = srcById.get(gm.gapSourceId);
        const fSrc = gm.findingSourceId ? srcById.get(gm.findingSourceId) : null;
        const pad = 14;
        const iw = riverCardW - pad * 2;

        const gHeader = `${gSrc ? gSrc.displayAuthorYear : "Gap Source"}  [Slot 7 Gap${gAtom?.pageLabel ? `, p. ${gAtom.pageLabel}` : ""}]`;
        const gLines = wrapTextToWidth(`"${(gAtom?.verbatimQuote || "").slice(0, 175)}"`, iw - 18, 13, { maxLines: 3 });
        const gBlk = measureTextBlock(gLines, 13, 1.3);

        const isOpen = gm.status === "persistent-open-frontier" || !fAtom;
        const rHeader = isOpen
          ? "PERSISTENT OPEN RESEARCH FRONTIER (0 EMPIRICAL ANSWERS)"
          : `${fSrc ? fSrc.displayAuthorYear : "Finding Source"}  [Slot 4 Finding${fAtom?.pageLabel ? `, p. ${fAtom.pageLabel}` : ""}]`;
        const rBody = isOpen
          ? "Unanswered across all newer Slot 4 findings in this corpus — high-value gap for dissertation framing or future empirical design."
          : `"${(fAtom.verbatimQuote || "").slice(0, 175)}"`;
        const rLines = wrapTextToWidth(rBody, iw - 18, 13, { maxLines: 3 });
        const rBlk = measureTextBlock(rLines, 13, 1.3);

        const rowH = Math.max(gBlk.height, rBlk.height) + 22 + pad * 2 + 12;

        // Left: Slot 7 Gap Card
        b.addRect({
          x: marginX, y: z4Y, width: riverCardW, height: rowH,
          strokeColor: "#E56EEE", backgroundColor: T.cardBg, strokeWidth: 2,
          link: gAtom?.backlinks?.zoteroPdfUri || gAtom?.backlinks?.obsidianWiki || null,
        });
        b.addText({
          x: marginX + pad, y: z4Y + pad, width: iw, height: 20,
          text: gHeader, fontSize: 13.5, lineHeight: 1.25, strokeColor: "#E56EEE",
          customData: { tptFontWeight: "bold", tptSwatchColor: "#E56EEE", tptSwatchRing: "#E56EEE" },
        });
        b.addText({
          x: marginX + pad, y: z4Y + pad + 26, width: iw, height: gBlk.height,
          text: gLines.join("\n"), fontSize: 13, lineHeight: 1.3, strokeColor: T.bodyText,
          link: gAtom?.backlinks?.zoteroPdfUri || null,
        });
        regBox(boxGroups.zone4Cards, `gap_L_${gm.matchId}`, marginX, z4Y, riverCardW, rowH);

        // Middle: Status Arrow
        const arrowColor = gm.status === "resolved" ? "#5FB236" : gm.status === "partially-resolved" ? "#F59E0B" : "#E56EEE";
        const arrowLabel =
          gm.status === "resolved"
            ? `RESOLVED (${gm.score.toFixed(2)})`
            : gm.status === "partially-resolved"
            ? `PARTIAL (${gm.score.toFixed(2)})`
            : "OPEN FRONTIER";
        b.addArrow({
          startX: marginX + riverCardW + 10,
          startY: z4Y + rowH / 2,
          endX: riverRightX - 10,
          endY: z4Y + rowH / 2,
          strokeColor: arrowColor,
          strokeWidth: 2.6,
          strokeStyle: gm.status === "resolved" ? "solid" : "dashed",
          label: arrowLabel,
        });

        // Right: Slot 4 Finding or Open Frontier Card
        b.addRect({
          x: riverRightX, y: z4Y, width: riverCardW, height: rowH,
          strokeColor: isOpen ? "#E56EEE" : "#5FB236",
          backgroundColor: isOpen ? mixHex("#E56EEE", T.cardBg, 0.1) : T.cardBg,
          strokeWidth: 2,
          strokeStyle: isOpen ? "dashed" : "solid",
          link: fAtom?.backlinks?.zoteroPdfUri || fAtom?.backlinks?.obsidianWiki || null,
        });
        b.addText({
          x: riverRightX + pad, y: z4Y + pad, width: iw, height: 20,
          text: rHeader, fontSize: 13.5, lineHeight: 1.25,
          strokeColor: isOpen ? "#E56EEE" : "#5FB236",
          customData: {
            tptFontWeight: "bold",
            tptSwatchColor: isOpen ? "#E56EEE" : "#5FB236",
            tptSwatchRing: isOpen ? "#E56EEE" : "#5FB236",
          },
        });
        b.addText({
          x: riverRightX + pad, y: z4Y + pad + 26, width: iw, height: rBlk.height,
          text: rLines.join("\n"), fontSize: 13, lineHeight: 1.3, strokeColor: T.bodyText,
          link: fAtom?.backlinks?.zoteroPdfUri || null,
        });
        regBox(boxGroups.zone4Cards, `gap_R_${gm.matchId}`, riverRightX, z4Y, riverCardW, rowH);

        z4Y += rowH + 20;
      }
    }

    regBox(boxGroups.zones, "zone4_river", marginX, zone4StartY, innerW, z4Y - zone4StartY);

    // ── ZONE 5: LENS SATURATION / REVIEWER #2 HEALTH STRIP + FOOTER ─────────
    const zone5StartY = z4Y + 44;
    const rev2 = graph.reviewer2 || runReviewer2DeterministicAudit(safeCorpus, graph);
    const satRows =
      (trackA && Array.isArray(trackA.lensSaturation) && trackA.lensSaturation.length
        ? trackA.lensSaturation
        : computeLensSaturationScorecard(safeCorpus, activeProfiles, [])) || [];

    b.addText({
      x: marginX, y: zone5StartY, width: innerW, height: 28,
      text: satRows.length
        ? "ZONE 5  |  OBJECTIVE LENS SATURATION SCORECARD & REVIEWER #2 METHODOLOGICAL STRESS TEST"
        : "ZONE 5  |  REVIEWER #2 DETERMINISTIC 6-METRIC CORPUS HEALTH STRIP",
      fontSize: 16, lineHeight: 1.3, strokeColor: T.mutedText, customData: { tptFontWeight: "bold" },
    });

    let z5Y = zone5StartY + 38;
    const gap5 = 20;

    // Optional Lens Saturation Grid (Track A)
    if (satRows.length) {
      const satCols = Math.min(4, Math.max(2, satRows.length));
      const satW = Math.floor((innerW - gap5 * (satCols - 1)) / satCols);
      const satH = 104;
      for (let i = 0; i < satRows.length; i++) {
        const sr = satRows[i];
        const r = Math.floor(i / satCols);
        const c = i % satCols;
        const sx = marginX + c * (satW + gap5);
        const sy = z5Y + r * (satH + gap5);
        const statusCol = sr.status === "saturated-balanced" ? "#5FB236" : sr.status === "starved" ? "#FF6666" : "#F59E0B";
        b.addRect({ x: sx, y: sy, width: satW, height: satH, strokeColor: statusCol, backgroundColor: T.cardBg, strokeWidth: 1.8 });
        b.addText({
          x: sx + 14, y: sy + 12, width: satW - 28, height: 22,
          text: `${sr.lensName} (${sr.distinctWorkCount} works)`,
          fontSize: 14, lineHeight: 1.25, strokeColor: T.titleText,
          customData: { tptFontWeight: "bold", tptSwatchColor: sr.profileColor, tptSwatchRing: sr.profileColor },
        });
        b.addText({
          x: sx + 14, y: sy + 40, width: satW - 28, height: 20,
          text: `Status: ${sr.status}  |  Theory ${sr.slotBreakdown.blueTheory} · Empirical ${sr.slotBreakdown.greenEmpirical} · Methods ${sr.slotBreakdown.violetMethods}`,
          fontSize: 12, lineHeight: 1.25, strokeColor: T.mutedText,
        });
        // Saturation progress bar
        const pct = Math.min(1, sr.distinctWorkCount / Math.max(3, safeCorpus.sources.length * 0.5));
        b.addRect({ x: sx + 14, y: sy + 72, width: satW - 28, height: 10, strokeColor: "transparent", backgroundColor: T.subCardBg, strokeWidth: 0 });
        if (pct > 0) {
          b.addRect({ x: sx + 14, y: sy + 72, width: Math.max(10, Math.round((satW - 28) * pct)), height: 10, strokeColor: "transparent", backgroundColor: statusCol, strokeWidth: 0 });
        }
        regBox(boxGroups.zone5Cards, `sat_${i}`, sx, sy, satW, satH);
      }
      const satRowCount = Math.ceil(satRows.length / satCols);
      z5Y += satRowCount * (satH + gap5) + 12;
    }

    // 6-Metric Reviewer #2 Health Grid (3 columns x 2 rows)
    const r2Cols = 3;
    const r2W = Math.floor((innerW - gap5 * (r2Cols - 1)) / r2Cols);
    const r2RowHeights = [0, 0];
    const r2Prepared = (rev2.metrics || []).slice(0, 6).map((m, idx) => {
      const lines = wrapTextToWidth(m.commentary, r2W - 28, 12.5, { maxLines: 3 });
      const blk = measureTextBlock(lines, 12.5, 1.3);
      const h = blk.height + 54;
      const row = Math.floor(idx / r2Cols);
      if (h > r2RowHeights[row]) r2RowHeights[row] = h;
      return { m, lines, blk, row, col: idx % r2Cols };
    });

    for (const item of r2Prepared) {
      const sx = marginX + item.col * (r2W + gap5);
      const sy = z5Y + (item.row === 0 ? 0 : r2RowHeights[0] + gap5);
      const h = r2RowHeights[item.row];
      const sevCol = item.m.severity === "fatal" ? "#FF6666" : item.m.severity === "vulnerable" ? "#F59E0B" : "#5FB236";
      b.addRect({ x: sx, y: sy, width: r2W, height: h, strokeColor: sevCol, backgroundColor: T.cardBg, strokeWidth: 1.6 });
      b.addText({
        x: sx + 14, y: sy + 12, width: r2W - 28, height: 22,
        text: `${item.m.name}  [${item.m.severity.toUpperCase()}: ${item.m.value}]`,
        fontSize: 13.5, lineHeight: 1.25, strokeColor: T.titleText,
        customData: { tptFontWeight: "bold", tptSwatchColor: sevCol, tptSwatchRing: sevCol },
      });
      b.addText({
        x: sx + 14, y: sy + 40, width: r2W - 28, height: item.blk.height,
        text: item.lines.join("\n"), fontSize: 12.5, lineHeight: 1.3, strokeColor: T.mutedText,
      });
      regBox(boxGroups.zone5Cards, `r2_${item.m.id}`, sx, sy, r2W, h);
    }

    z5Y += r2RowHeights[0] + (r2RowHeights[1] > 0 ? gap5 + r2RowHeights[1] : 0) + 28;

    // Provenance Footer Bar
    const footerH = 54;
    b.addRect({ x: marginX, y: z5Y, width: innerW, height: footerH, strokeColor: T.zoneBorder, backgroundColor: T.footerBg, strokeWidth: 1.2 });
    b.addText({
      x: marginX + 20, y: z5Y + 17, width: innerW - 40, height: 22,
      text: `Taxonomy Constellation v1.1.0  ·  100% Verbatim-Grounded Cross-Corpus Synthesis Mural  ·  Click any [p. X] or portal pill to jump straight to source PDF/Note  ·  Generated ${dateISO}`,
      fontSize: 13, lineHeight: 1.3, strokeColor: T.mutedText,
    });
    regBox(boxGroups.zone5Cards, "zone5_footer", marginX, z5Y, innerW, footerH);

    const totalH = z5Y + footerH + 48;
    regBox(boxGroups.zones, "zone5_health_footer", marginX, zone5StartY, innerW, z5Y + footerH - zone5StartY);

    if (T.isAtelier) {
      prependAtelierMuralBackdrop(b, totalW, totalH);
    }

    return {
      builder: b,
      bounds: { width: totalW, height: totalH },
      themeName,
      mode,
      dateISO,
      scopeLabel: safeCorpus.scopeLabel || "Corpus",
      boxGroups,
      stats: {
        sources: safeCorpus.sources.length,
        atoms: safeCorpus.atoms.length,
        clusters: communities.length,
        clashes: clashesToDraw.length,
        bridges: bridgesToDraw.length,
        gapRows: riverRows.length,
      },
    };
  }

  function boxesIntersect(a, b) {
    const xOverlap = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
    const yOverlap = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
    return xOverlap > 0 && yOverlap > 0 ? xOverlap * yOverlap : 0;
  }

  function assertZeroMuralOverlaps(muralLayout) {
    const groups = (muralLayout && muralLayout.boxGroups) || {};
    const overlaps = [];
    let checkedPairs = 0;

    const checkList = (groupName, list) => {
      const arr = Array.isArray(list) ? list : [];
      for (let i = 0; i < arr.length; i++) {
        for (let j = i + 1; j < arr.length; j++) {
          checkedPairs++;
          const area = boxesIntersect(arr[i], arr[j]);
          if (area > 0) {
            overlaps.push({ group: groupName, a: arr[i].id, b: arr[j].id, area, rectA: arr[i], rectB: arr[j] });
          }
        }
      }
    };

    checkList("zones", groups.zones);
    checkList("zone2Clusters", groups.zone2Clusters);
    for (const [cid, cards] of Object.entries(groups.zone2PaperCardsByCluster || {})) {
      checkList(`cluster:${cid}`, cards);
    }
    checkList("zone3Cards", groups.zone3Cards);
    checkList("zone4Cards", groups.zone4Cards);
    checkList("zone5Cards", groups.zone5Cards);

    return {
      ok: overlaps.length === 0,
      overlapCount: overlaps.length,
      checkedPairs,
      overlaps,
    };
  }

  // ── Mural Excalidraw (.excalidraw.md) Renderer w/ tpt_generated_hash ──────

  function renderConstellationMuralExcalidraw(input, opts = {}) {
    const layout = input && input.builder && input.boxGroups ? input : buildConstellationMuralLayout(input, opts);
    const { builder, bounds, themeName, mode, dateISO, scopeLabel } = layout;

    const appState = {
      theme: builder.theme.excalidrawTheme || (builder.theme.theme === "light" ? "light" : "dark"),
      viewBackgroundColor: builder.theme.canvasBg,
      currentItemFontFamily: 2,
      gridSize: null,
    };
    const drawingJson = {
      type: "excalidraw",
      version: 2,
      source: "https://github.com/zsviczian/obsidian-excalidraw-plugin",
      elements: builder.elements,
      appState,
      files: {},
    };

    const textEntries = [];
    const linkEntries = [];
    for (const el of builder.elements) {
      if (el.type === "text" && el.text) textEntries.push(`${el.text} ^${el.id}`);
      if (el.link) linkEntries.push(`${el.id}: ${el.link}`);
    }

    const bodyParts = [
      "# Excalidraw Data",
      "",
      "## Text Elements",
      textEntries.join("\n\n"),
      "",
    ];
    if (linkEntries.length) bodyParts.push("## Element Links", linkEntries.join("\n\n"), "");
    bodyParts.push("%%", "## Drawing", "```json", JSON.stringify(drawingJson, null, 2), "```", "%%");
    const excalidrawBody = bodyParts.join("\n");
    const hash = computeContentHash(excalidrawBody);

    const yamlEsc = (v) => `"${String(v || "").replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
    const fm = [
      "---",
      "excalidraw-plugin: parsed",
      "tags:",
      "  - excalidraw",
      "  - taxonomy-constellation",
      "  - panoramic-mural",
      "tct_mural: true",
      `tct_scope: ${yamlEsc(scopeLabel)}`,
      `tct_mode: ${yamlEsc(mode)}`,
      `tpt_theme: ${yamlEsc(themeName)}`,
      `tpt_generated_hash: ${yamlEsc(hash)}`,
      `generated: ${yamlEsc(dateISO)}`,
      "---",
    ].join("\n");

    const markdown = [
      fm,
      "==⚠  Switch to EXCALIDRAW VIEW in the MORE OPTIONS menu of this document. ⚠==",
      "",
      excalidrawBody,
      "",
    ].join("\n");

    return {
      markdown,
      hash,
      bounds,
      elementCount: builder.elements.length,
      linkCount: linkEntries.length,
      layout,
    };
  }

  // ── Mural Pure-Vector SVG & Pure-JS PDF 1.4 Renderers ─────────────────────

  const VECTOR_EMOJI_STRIP_RE = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{2300}-\u{23FF}\u{2B00}-\u{2BFF}\u{FE0E}\u{FE0F}\u{200D}]+/gu;

  function cleanVectorLine(line, { isFirstLine = false, hasSwatch = false } = {}) {
    let s = String(line || "");
    s = s.replace(/<span[^>]*>\s*[\u25CF\u25CB\u25AA\u25AB\u2022]?\s*<\/span>/gi, "");
    s = s.replace(/[\u25CF\u25CB\u25AA\u25AB]\s*/g, "");
    s = s.replace(VECTOR_EMOJI_STRIP_RE, "");
    if (isFirstLine && hasSwatch) s = s.replace(/^\s+/, "");
    return s;
  }

  function escapeXml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function resolveExternalUri(rawLink, opts = {}) {
    const s = String(rawLink || "").trim();
    if (!s) return null;
    if (/^(?:https?:|zotero:|obsidian:)/i.test(s)) return s;
    const wiki = /^\[\[([^\]|]+)(?:\|[^\]]*)?\]\]$/.exec(s);
    if (wiki && opts.obsidianVaultName) {
      const target = wiki[1].split("#")[0].trim();
      if (target) {
        return `obsidian://open?vault=${encodeURIComponent(String(opts.obsidianVaultName))}&file=${encodeURIComponent(target)}`;
      }
    }
    return null;
  }

  function computeArrowGeom(el) {
    const pts = Array.isArray(el.points) && el.points.length >= 2 ? el.points : [[0, 0], [1, 0]];
    const p0 = [el.x + pts[0][0], el.y + pts[0][1]];
    const ctrl = pts.length >= 3 ? [el.x + pts[1][0], el.y + pts[1][1]] : null;
    const last = pts[pts.length - 1];
    const p2 = [el.x + last[0], el.y + last[1]];
    const ref = ctrl || p0;
    let dx = p2[0] - ref[0];
    let dy = p2[1] - ref[1];
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const headLen = 11;
    const headHalfW = 5;
    return {
      p0,
      ctrl,
      p2,
      lineEnd: [p2[0] - ux * (headLen * 0.65), p2[1] - uy * (headLen * 0.65)],
      leftWing: [p2[0] - ux * headLen - uy * headHalfW, p2[1] - uy * headLen + ux * headHalfW],
      rightWing: [p2[0] - ux * headLen + uy * headHalfW, p2[1] - uy * headLen - ux * headHalfW],
    };
  }

  function renderConstellationMuralSVG(input, opts = {}) {
    const layout = input && input.builder && input.boxGroups ? input : buildConstellationMuralLayout(input, opts);
    const { builder, bounds } = layout;
    const T = builder.theme;
    const W = Math.ceil(bounds.width);
    const H = Math.ceil(bounds.height);
    const byId = new Map(builder.elements.map((e) => [e.id, e]));
    const fontStack = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

    const parts = [
      `<?xml version="1.0" encoding="UTF-8"?>`,
      `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`,
      `<rect x="0" y="0" width="${W}" height="${H}" fill="${escapeXml(T.canvasBg)}"/>`,
    ];

    const wrapLink = (uri, inner) =>
      uri ? `<a href="${escapeXml(uri)}" xlink:href="${escapeXml(uri)}" target="_blank" rel="noopener noreferrer">${inner}</a>` : inner;

    for (const el of builder.elements) {
      const uri = resolveExternalUri(el.link, opts);
      if (el.type === "rectangle") {
        const fill = el.backgroundColor && el.backgroundColor !== "transparent" ? el.backgroundColor : "none";
        const stroke = el.strokeColor && el.strokeColor !== "transparent" && el.strokeWidth > 0 ? el.strokeColor : "none";
        const rx = el.roundness ? Math.min(10, Math.floor(Math.min(el.width, el.height) * 0.22)) : 0;
        const dash = el.strokeStyle === "dashed" ? ' stroke-dasharray="6 4"' : "";
        const rectTag = `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}"${rx ? ` rx="${rx}" ry="${rx}"` : ""} fill="${escapeXml(fill)}" stroke="${escapeXml(stroke)}"${stroke !== "none" ? ` stroke-width="${el.strokeWidth}"${dash}` : ""}/>`;
        parts.push(wrapLink(uri, rectTag));
      } else if (el.type === "arrow") {
        const g = computeArrowGeom(el);
        const dash = el.strokeStyle === "dashed" ? ' stroke-dasharray="7 4"' : "";
        const d = g.ctrl
          ? `M ${g.p0[0].toFixed(1)} ${g.p0[1].toFixed(1)} Q ${g.ctrl[0].toFixed(1)} ${g.ctrl[1].toFixed(1)} ${g.lineEnd[0].toFixed(1)} ${g.lineEnd[1].toFixed(1)}`
          : `M ${g.p0[0].toFixed(1)} ${g.p0[1].toFixed(1)} L ${g.lineEnd[0].toFixed(1)} ${g.lineEnd[1].toFixed(1)}`;
        const poly = `${g.p2[0].toFixed(1)},${g.p2[1].toFixed(1)} ${g.leftWing[0].toFixed(1)},${g.leftWing[1].toFixed(1)} ${g.rightWing[0].toFixed(1)},${g.rightWing[1].toFixed(1)}`;
        parts.push(`<g><path d="${d}" fill="none" stroke="${escapeXml(el.strokeColor)}" stroke-width="${el.strokeWidth || 2.4}" stroke-linecap="round"${dash}/><polygon points="${poly}" fill="${escapeXml(el.strokeColor)}"/></g>`);
      } else if (el.type === "text") {
        const cd = el.customData || {};
        const rawLines = String(el.text || "").split("\n");
        const fs = Number(el.fontSize) || 15;
        const lh = Number(el.lineHeight) || 1.32;
        const step = fs * lh;
        const container = el.containerId ? byId.get(el.containerId) : null;
        const isCentered = el.textAlign === "center";
        const isBold = cd.tptFontWeight === "bold";
        const swatch = cd.tptSwatchColor ? validHex(cd.tptSwatchColor, "") : "";
        const ring = cd.tptSwatchRing ? validHex(cd.tptSwatchRing, swatch) : swatch;
        const dotR = fs >= 17 ? 5.5 : 4.5;
        const dotAdv = dotR * 2 + 7;
        const cleanLines = rawLines.map((ln, idx) => cleanVectorLine(ln, { isFirstLine: idx === 0, hasSwatch: Boolean(swatch) }));

        const grp = [];
        if (cd.tptEdgeLabel) {
          grp.push(`<rect x="${el.x - 5}" y="${el.y - 3}" width="${el.width + 10}" height="${el.height + 6}" rx="5" fill="${escapeXml(T.edgeLabelBg)}" stroke="${escapeXml(el.strokeColor)}" stroke-width="0.8"/>`);
        }
        const blockH = cleanLines.length * step;
        const topY = container && el.verticalAlign === "middle" ? container.y + (container.height - blockH) / 2 : el.y;
        const midX = container ? container.x + container.width / 2 : el.x + el.width / 2;

        for (let idx = 0; idx < cleanLines.length; idx++) {
          const line = cleanLines[idx];
          const by = topY + idx * step + fs * 0.85;
          const wt = isBold ? ' font-weight="700"' : ' font-weight="400"';
          const drawDot = idx === 0 && Boolean(swatch);
          if (isCentered) {
            if (drawDot) {
              const estW = measureLineWidth(line, fs) * 0.92;
              const startX = midX - (dotAdv + estW) / 2;
              grp.push(`<circle cx="${(startX + dotR).toFixed(1)}" cy="${(by - fs * 0.32).toFixed(1)}" r="${dotR}" fill="${escapeXml(swatch)}" stroke="${escapeXml(ring)}" stroke-width="0.8"/>`);
              grp.push(`<text x="${(startX + dotAdv).toFixed(1)}" y="${by.toFixed(1)}" font-family="${fontStack}" font-size="${fs}"${wt} fill="${escapeXml(el.strokeColor)}" text-anchor="start">${escapeXml(line)}</text>`);
            } else {
              grp.push(`<text x="${midX.toFixed(1)}" y="${by.toFixed(1)}" font-family="${fontStack}" font-size="${fs}"${wt} fill="${escapeXml(el.strokeColor)}" text-anchor="middle">${escapeXml(line)}</text>`);
            }
          } else {
            let tx = el.x;
            if (drawDot) {
              grp.push(`<circle cx="${(el.x + dotR + 1).toFixed(1)}" cy="${(by - fs * 0.34).toFixed(1)}" r="${dotR}" fill="${escapeXml(swatch)}" stroke="${escapeXml(ring)}" stroke-width="0.9"/>`);
              tx = el.x + dotAdv + 1;
            }
            grp.push(`<text x="${tx.toFixed(1)}" y="${by.toFixed(1)}" font-family="${fontStack}" font-size="${fs}"${wt} fill="${escapeXml(el.strokeColor)}" text-anchor="start">${escapeXml(line)}</text>`);
          }
        }
        const inner = grp.length > 1 ? `<g>${grp.join("")}</g>` : (grp[0] || "");
        if (inner) parts.push(wrapLink(uri, inner));
      }
    }

    parts.push("</svg>");
    return { svg: parts.join("\n"), width: W, height: H, bounds, layout };
  }

  // Pure-JS PDF 1.4 Renderer (Zero External Deps, Bezier True-Color Dots & /URI Link Hotspots)
  const PDF_HELV_WIDTHS = [
    278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
    1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
    667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
    333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
    556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
  ];
  const PDF_WINANSI = { 0x2013: 0x96, 0x2014: 0x97, 0x2018: 0x91, 0x2019: 0x92, 0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95, 0x2026: 0x85 };
  const PDF_TRANSLIT = { "\u2192": "->", "\u2190": "<-", "\u2194": "<->", "\u00B7": " - ", "\u2265": ">=", "\u2264": "<=" };

  function toPdfWinAnsi(text) {
    const out = [];
    for (const ch of Array.from(String(text || ""))) {
      const tr = PDF_TRANSLIT[ch];
      if (tr !== undefined) {
        for (const c of tr) out.push(c.charCodeAt(0));
        continue;
      }
      const cp = ch.codePointAt(0);
      if ((cp >= 0x20 && cp <= 0x7E) || (cp >= 0xA0 && cp <= 0xFF)) out.push(cp);
      else if (PDF_WINANSI[cp] !== undefined) out.push(PDF_WINANSI[cp]);
      else {
        const asc = ch.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
        for (const c of asc) {
          const p = c.codePointAt(0);
          if (p >= 0x20 && p <= 0x7E) out.push(p);
        }
      }
    }
    return out;
  }

  function pdfStrLit(bytes) {
    let s = "(";
    for (const b of bytes) {
      if (b === 0x28) s += "\\(";
      else if (b === 0x29) s += "\\)";
      else if (b === 0x5C) s += "\\\\";
      else if (b >= 0x20 && b <= 0x7E) s += String.fromCharCode(b);
      else s += "\\" + b.toString(8).padStart(3, "0");
    }
    return s + ")";
  }

  function pdfUriLit(uri) {
    let enc;
    try { enc = encodeURI(String(uri || "").trim()); } catch (_) { enc = String(uri || "").trim(); }
    let s = "(";
    for (let i = 0; i < enc.length; i++) {
      const c = enc.charCodeAt(i);
      if (c === 0x28) s += "\\(";
      else if (c === 0x29) s += "\\)";
      else if (c === 0x5C) s += "\\\\";
      else if (c >= 0x20 && c <= 0x7E) s += enc[i];
      else s += "%" + (c & 0xff).toString(16).toUpperCase().padStart(2, "0");
    }
    return s + ")";
  }

  function pdfNum(n) {
    const v = Math.round(Number(n) * 100) / 100;
    return Object.is(v, -0) ? "0" : String(v);
  }

  function pdfRgb(hex) {
    const [r, g, b] = hexToRgb(hex);
    return `${(r / 255).toFixed(3)} ${(g / 255).toFixed(3)} ${(b / 255).toFixed(3)}`;
  }

  function pdfCirclePath(cx, cy, r) {
    const k = r * 0.55228475;
    return [
      `${pdfNum(cx + r)} ${pdfNum(cy)} m`,
      `${pdfNum(cx + r)} ${pdfNum(cy + k)} ${pdfNum(cx + k)} ${pdfNum(cy + r)} ${pdfNum(cx)} ${pdfNum(cy + r)} c`,
      `${pdfNum(cx - k)} ${pdfNum(cy + r)} ${pdfNum(cx - r)} ${pdfNum(cy + k)} ${pdfNum(cx - r)} ${pdfNum(cy)} c`,
      `${pdfNum(cx - r)} ${pdfNum(cy - k)} ${pdfNum(cx - k)} ${pdfNum(cy - r)} ${pdfNum(cx)} ${pdfNum(cy - r)} c`,
      `${pdfNum(cx + k)} ${pdfNum(cy - r)} ${pdfNum(cx + r)} ${pdfNum(cy - k)} ${pdfNum(cx + r)} ${pdfNum(cy)} c h`,
    ].join(" ");
  }

  function pdfRoundedRectPath(x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r, w / 2, h / 2));
    if (rad <= 0.1) return `${pdfNum(x)} ${pdfNum(y)} ${pdfNum(w)} ${pdfNum(h)} re`;
    const k = rad * 0.55228475;
    const x1 = x + w;
    const y1 = y + h;
    return [
      `${pdfNum(x + rad)} ${pdfNum(y)} m`,
      `${pdfNum(x1 - rad)} ${pdfNum(y)} l`,
      `${pdfNum(x1 - rad + k)} ${pdfNum(y)} ${pdfNum(x1)} ${pdfNum(y + rad - k)} ${pdfNum(x1)} ${pdfNum(y + rad)} c`,
      `${pdfNum(x1)} ${pdfNum(y1 - rad)} l`,
      `${pdfNum(x1)} ${pdfNum(y1 - rad + k)} ${pdfNum(x1 - rad + k)} ${pdfNum(y1)} ${pdfNum(x1 - rad)} ${pdfNum(y1)} c`,
      `${pdfNum(x + rad)} ${pdfNum(y1)} l`,
      `${pdfNum(x + rad - k)} ${pdfNum(y1)} ${pdfNum(x)} ${pdfNum(y1 - rad + k)} ${pdfNum(x)} ${pdfNum(y1 - rad)} c`,
      `${pdfNum(x)} ${pdfNum(y + rad)} l`,
      `${pdfNum(x)} ${pdfNum(y + rad - k)} ${pdfNum(x + rad - k)} ${pdfNum(y)} ${pdfNum(x + rad)} ${pdfNum(y)} c h`,
    ].join(" ");
  }

  function measurePdfHelvW(bytes, fsPt, bold) {
    let u = 0;
    for (const b of bytes) u += b >= 32 && b <= 126 ? PDF_HELV_WIDTHS[b - 32] : 556;
    return (u / 1000) * fsPt * (bold ? 1.055 : 1.0);
  }

  function renderConstellationMuralPDF(input, opts = {}) {
    const layout = input && input.builder && input.boxGroups ? input : buildConstellationMuralLayout(input, opts);
    const { builder, bounds, scopeLabel } = layout;
    const T = builder.theme;
    const scale = Math.min(0.75, 14000 / Math.max(bounds.width, bounds.height, 1));
    const pageW = Math.round(bounds.width * scale * 100) / 100;
    const pageH = Math.round(bounds.height * scale * 100) / 100;
    const px = (cx) => cx * scale;
    const py = (cy) => pageH - cy * scale;
    const ps = (l) => l * scale;

    const byId = new Map(builder.elements.map((e) => [e.id, e]));
    const ops = [`${pdfRgb(T.canvasBg)} rg 0 0 ${pdfNum(pageW)} ${pdfNum(pageH)} re f`];
    const linkAnnots = [];
    const addLink = (uri, rect) => {
      if (!uri || rect[2] <= rect[0] || rect[3] <= rect[1]) return;
      linkAnnots.push({ uri, rect });
    };

    for (const el of builder.elements) {
      const uri = resolveExternalUri(el.link, opts);
      if (el.type === "rectangle") {
        const hasFill = el.backgroundColor && el.backgroundColor !== "transparent";
        const hasStroke = el.strokeColor && el.strokeColor !== "transparent" && el.strokeWidth > 0;
        if (!hasFill && !hasStroke) continue;
        const rx = px(el.x);
        const ry = py(el.y + el.height);
        const rw = ps(el.width);
        const rh = ps(el.height);
        const rad = el.roundness ? ps(Math.min(10, Math.floor(Math.min(el.width, el.height) * 0.22))) : 0;
        ops.push("q");
        if (el.strokeStyle === "dashed") ops.push(`[${pdfNum(ps(6))} ${pdfNum(ps(4))}] 0 d`);
        if (hasFill) ops.push(`${pdfRgb(el.backgroundColor)} rg`);
        if (hasStroke) ops.push(`${pdfRgb(el.strokeColor)} RG ${pdfNum(Math.max(0.5, ps(el.strokeWidth)))} w`);
        const op = hasFill && hasStroke ? "B" : hasFill ? "f" : "S";
        ops.push(`${pdfRoundedRectPath(rx, ry, rw, rh, rad)} ${op} Q`);
        if (uri) addLink(uri, [rx, ry, rx + rw, ry + rh]);
      } else if (el.type === "arrow") {
        const g = computeArrowGeom(el);
        const p0x = px(g.p0[0]);
        const p0y = py(g.p0[1]);
        const e1x = px(g.lineEnd[0]);
        const e1y = py(g.lineEnd[1]);
        ops.push(`q ${pdfRgb(el.strokeColor)} RG ${pdfRgb(el.strokeColor)} rg ${pdfNum(Math.max(0.75, ps(el.strokeWidth || 2.4)))} w 1 J`);
        if (el.strokeStyle === "dashed") ops.push(`[${pdfNum(ps(7))} ${pdfNum(ps(4))}] 0 d`);
        if (g.ctrl) {
          const qx = px(g.ctrl[0]);
          const qy = py(g.ctrl[1]);
          ops.push(`${pdfNum(p0x)} ${pdfNum(p0y)} m ${pdfNum(p0x + (2 / 3) * (qx - p0x))} ${pdfNum(p0y + (2 / 3) * (qy - p0y))} ${pdfNum(e1x + (2 / 3) * (qx - e1x))} ${pdfNum(e1y + (2 / 3) * (qy - e1y))} ${pdfNum(e1x)} ${pdfNum(e1y)} c S`);
        } else {
          ops.push(`${pdfNum(p0x)} ${pdfNum(p0y)} m ${pdfNum(e1x)} ${pdfNum(e1y)} l S`);
        }
        ops.push(`[] 0 d ${pdfNum(px(g.p2[0]))} ${pdfNum(py(g.p2[1]))} m ${pdfNum(px(g.leftWing[0]))} ${pdfNum(py(g.leftWing[1]))} l ${pdfNum(px(g.rightWing[0]))} ${pdfNum(py(g.rightWing[1]))} l h f Q`);
      } else if (el.type === "text") {
        const cd = el.customData || {};
        const rawLines = String(el.text || "").split("\n");
        const fsC = Number(el.fontSize) || 15;
        const fsPt = ps(fsC);
        const stepC = fsC * (Number(el.lineHeight) || 1.32);
        const container = el.containerId ? byId.get(el.containerId) : null;
        const isCentered = el.textAlign === "center";
        const isBold = cd.tptFontWeight === "bold";
        const swatch = cd.tptSwatchColor ? validHex(cd.tptSwatchColor, "") : "";
        const ring = cd.tptSwatchRing ? validHex(cd.tptSwatchRing, swatch) : swatch;
        const dotRC = fsC >= 17 ? 5.5 : 4.5;
        const dotAdvC = dotRC * 2 + 7;
        const cleanLines = rawLines.map((ln, idx) => cleanVectorLine(ln, { isFirstLine: idx === 0, hasSwatch: Boolean(swatch) }));

        if (cd.tptEdgeLabel) {
          ops.push(`${pdfRgb(T.edgeLabelBg)} rg ${pdfRgb(el.strokeColor)} RG 0.6 w ${pdfRoundedRectPath(px(el.x - 5), py(el.y + el.height + 3), ps(el.width + 10), ps(el.height + 6), ps(4))} B`);
        }
        const blockHC = cleanLines.length * stepC;
        const topYC = container && el.verticalAlign === "middle" ? container.y + (container.height - blockHC) / 2 : el.y;
        const midXC = container ? container.x + container.width / 2 : el.x + el.width / 2;

        for (let idx = 0; idx < cleanLines.length; idx++) {
          const bytes = toPdfWinAnsi(cleanLines[idx]);
          const drawDot = idx === 0 && Boolean(swatch);
          if (!bytes.length && !drawDot) continue;
          const baseYC = topYC + idx * stepC + fsC * 0.85;
          const fontTag = isBold ? "/F2" : "/F1";
          const twPt = measurePdfHelvW(bytes, fsPt, isBold);
          const maxWPt = ps(Math.max(24, container ? container.width - 14 : el.width + 8));

          let txPt;
          if (isCentered) {
            if (drawDot) {
              const totW = Math.min(maxWPt, ps(dotAdvC) + twPt);
              const sx = px(midXC) - totW / 2;
              ops.push(`${pdfRgb(swatch)} rg ${pdfRgb(ring)} RG ${pdfNum(Math.max(0.4, ps(0.8)))} w ${pdfCirclePath(sx + ps(dotRC), py(baseYC - fsC * 0.32), ps(dotRC))} B`);
              txPt = sx + ps(dotAdvC);
            } else {
              txPt = px(midXC) - Math.min(maxWPt, twPt) / 2;
            }
          } else {
            let sxC = el.x;
            if (drawDot) {
              ops.push(`${pdfRgb(swatch)} rg ${pdfRgb(ring)} RG ${pdfNum(Math.max(0.4, ps(0.9)))} w ${pdfCirclePath(px(el.x + dotRC + 1), py(baseYC - fsC * 0.34), ps(dotRC))} B`);
              sxC = el.x + dotAdvC + 1;
            }
            txPt = px(sxC);
          }

          if (bytes.length) {
            const avail = Math.max(20, maxWPt - (drawDot ? ps(dotAdvC) : 0));
            const tz = twPt > avail && twPt > 0 ? Math.max(75, Math.floor((avail / twPt) * 100)) : 100;
            ops.push(`BT ${fontTag} ${pdfNum(fsPt)} Tf ${pdfRgb(el.strokeColor)} rg ${tz < 100 ? `${tz} Tz ` : ""}1 0 0 1 ${pdfNum(txPt)} ${pdfNum(py(baseYC))} Tm ${pdfStrLit(bytes)} Tj${tz < 100 ? " 100 Tz" : ""} ET`);
          }
        }
        if (uri) addLink(uri, [px(el.x), py(el.y + el.height), px(el.x + el.width), py(el.y)]);
      }
    }

    const stream = ops.join("\n") + "\n";
    const objects = [
      "<< /Type /Catalog /Pages 3 0 R >>",
      `<< /Title (${toPdfWinAnsi(scopeLabel).map((b) => String.fromCharCode(b)).join("").replace(/[()\\]/g, "")}) /Creator (Taxonomy Constellation) /Producer (TaxonomyConstellationCore PDF 1.4) >>`,
      "<< /Type /Pages /Kids [7 0 R] /Count 1 >>",
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
      `<< /Length ${stream.length} >>\nstream\n${stream}endstream`,
    ];

    const annotRefs = linkAnnots.map((_, i) => `${8 + i} 0 R`).join(" ");
    objects.push(
      `<< /Type /Page /Parent 3 0 R /MediaBox [0 0 ${pdfNum(pageW)} ${pdfNum(pageH)}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R${annotRefs ? ` /Annots [${annotRefs}]` : ""} >>`
    );
    for (const a of linkAnnots) {
      objects.push(`<< /Type /Annot /Subtype /Link /Rect [${a.rect.map(pdfNum).join(" ")}] /Border [0 0 0] /A << /S /URI /URI ${pdfUriLit(a.uri)} >> >>`);
    }

    const chunks = [];
    let byteOffset = 0;
    const pushStr = (s) => { chunks.push(s); byteOffset += s.length; };
    pushStr("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
    const offsets = [0];
    for (let i = 0; i < objects.length; i++) {
      offsets.push(byteOffset);
      pushStr(`${i + 1} 0 obj\n${objects[i]}\nendobj\n`);
    }
    const xrefOffset = byteOffset;
    pushStr(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`);
    for (let i = 1; i < offsets.length; i++) pushStr(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
    pushStr(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 2 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

    const bytes = new Uint8Array(byteOffset);
    let pos = 0;
    for (const ch of chunks) for (let i = 0; i < ch.length; i++) bytes[pos++] = ch.charCodeAt(i) & 0xff;

    return { bytes, widthPt: pageW, heightPt: pageH, pageCount: 1, linkCount: linkAnnots.length, bounds, layout };
  }

  // ── Document & Matrix Exporters (Markdown, CSV, .base, Standalone HTML) ───

  function formatAtomDualLinksMD(atom, source) {
    const parts = [];
    const pg = atom && atom.pageLabel ? `p. ${atom.pageLabel}` : "PDF";
    if (atom && atom.backlinks && atom.backlinks.zoteroPdfUri) {
      parts.push(`[📄 ${pg}](${atom.backlinks.zoteroPdfUri})`);
    }
    if (atom && atom.backlinks && atom.backlinks.obsidianWiki) {
      parts.push(atom.backlinks.obsidianWiki);
    } else if (source && source.obsidian && source.obsidian.primaryNotePath) {
      parts.push(`[[${source.obsidian.primaryNotePath.replace(/\.md$/i, "")}]]`);
    }
    return parts.join(" · ");
  }

  function formatDialecticalPairCalloutMD(edge, corpus) {
    const srcById = new Map((corpus?.sources || []).map((s) => [s.sourceId, s]));
    const atomById = new Map((corpus?.atoms || []).map((a) => [a.atomId, a]));
    const atomA = edge && edge.atomIdA ? atomById.get(edge.atomIdA) : null;
    const atomB = edge && edge.atomIdB ? atomById.get(edge.atomIdB) : null;
    const srcA = (atomA && srcById.get(atomA.sourceId)) || srcById.get(edge?.sourceA);
    const srcB = (atomB && srcById.get(atomB.sourceId)) || srcById.get(edge?.sourceB);

    const kindMeta = EDGE_VISUAL_GRAMMAR[edge?.kind] || { label: "Epistemic Connection" };
    const lines = [
      `> [!quote] ${kindMeta.label} — ${edge?.title || `${srcA?.displayAuthorYear || "Source A"} ↔ ${srcB?.displayAuthorYear || "Source B"}`}`,
    ];
    if (edge?.summary) lines.push(`> *${edge.summary}*`);
    if (atomA) {
      lines.push(
        `> - ${renderSlotDotHtml(atomA.slotHex)} **${srcA ? srcA.displayAuthorYear : atomA.citekey}** (${atomA.slotName}): "${atomA.verbatimQuote}" — ${formatAtomDualLinksMD(atomA, srcA)}`
      );
    }
    if (atomB) {
      lines.push(
        `> - ${renderSlotDotHtml(atomB.slotHex)} **${srcB ? srcB.displayAuthorYear : atomB.citekey}** (${atomB.slotName}): "${atomB.verbatimQuote}" — ${formatAtomDualLinksMD(atomB, srcB)}`
      );
    }
    if (srcA?.methodProfile && srcB?.methodProfile) {
      lines.push(
        `> - ${renderSlotDotHtml("#9956BE")} **Slot 6 Methods Comparison:** ${srcA.displayAuthorYear} (${srcA.methodProfile.designClass}${srcA.methodProfile.sampleN ? `, N=${srcA.methodProfile.sampleN}` : ""}) vs. ${srcB.displayAuthorYear} (${srcB.methodProfile.designClass}${srcB.methodProfile.sampleN ? `, N=${srcB.methodProfile.sampleN}` : ""}).`
      );
    }
    return lines.join("\n") + "\n";
  }

  function formatLiteratureScaffoldMD(trackA, corpus) {
    const srcById = new Map((corpus?.sources || []).map((s) => [s.sourceId, s]));
    const atomById = new Map((corpus?.atoms || []).map((a) => [a.atomId, a]));
    const scaffolds = (trackA && Array.isArray(trackA.thematicScaffolds) ? trackA.thematicScaffolds : []);
    const lines = ["# Thematic Literature-Review Scaffold (Verbatim-Anchored)", ""];

    if (!scaffolds.length) {
      lines.push("*(Run optional Track A Objective-Guided LLM Synthesis to generate thematic section scaffolds anchored to verified atoms.)*");
      return lines.join("\n");
    }

    for (const sc of scaffolds) {
      lines.push(`## Profile: \`${sc.profileId}\``, "");
      for (const sec of sc.sections || []) {
        lines.push(`### ${sec.heading}`, "", `> ${sec.coreArgument}`, "");
        for (const cl of sec.claims || []) {
          const cites = (cl.atomIds || [])
            .map((id) => {
              const a = atomById.get(id);
              if (!a) return "";
              const s = srcById.get(a.sourceId);
              const auth = s ? s.displayAuthorYear : a.citekey || a.sourceId;
              const zot = a.backlinks?.zoteroPdfUri ? `[${auth}, p. ${a.pageLabel || "?"}](${a.backlinks.zoteroPdfUri})` : `${auth}, p. ${a.pageLabel || "?"}`;
              return a.backlinks?.obsidianWiki ? `${zot} (${a.backlinks.obsidianWiki})` : zot;
            })
            .filter(Boolean);
          lines.push(`- **[${cl.discourseRole || "claim"}]** ${cl.statement} — ${cites.join("; ")}`);
        }
        lines.push("");
      }
    }
    return lines.join("\n");
  }

  function formatSynthesisReportMD({ corpus, offlineGraph, trackA = null, trackB = null, activeProfiles = [], mode = "objective", dateISO = "" } = {}) {
    const safeCorpus = corpus || { sources: [], atoms: [], taxonomy: { slots: DEFAULT_SLOTS } };
    const graph = offlineGraph || analyzeCorpusOffline(safeCorpus);
    const srcById = new Map((safeCorpus.sources || []).map((s) => [s.sourceId, s]));
    const atomById = new Map((safeCorpus.atoms || []).map((a) => [a.atomId, a]));
    const slots = resolveSlotsList(safeCorpus.taxonomy);
    const dateStr = dateISO || new Date().toISOString().slice(0, 10);

    const lines = [
      "---",
      'tct_schema: "tct-synthesis-report-v1"',
      `scope: "${String(safeCorpus.scopeLabel || "Corpus").replace(/"/g, '\\"')}"`,
      `mode: "${mode}"`,
      `sources: ${safeCorpus.sources.length}`,
      `atoms: ${safeCorpus.atoms.length}`,
      `generated: "${dateStr}"`,
      "tags:",
      "  - taxonomy-constellation",
      "  - synthesis-report",
      "---",
      "",
      `# 🌌 Cross-Corpus Convergence & Contradiction Synthesis — ${safeCorpus.scopeLabel || "Corpus"}`,
      "",
      `> **Generated:** ${dateStr} · **Mode:** ${mode === "objective" ? "🎯 Objective-Guided" : "🔭 Epoché Blind-Spot"} · **Sources:** ${safeCorpus.sources.length} · **Verified Atoms:** ${safeCorpus.atoms.length} · **Louvain Communities:** ${graph.communities.length} (Q=${graph.modularity})`,
      "",
      "## 1. Taxonomy Distribution Key",
      "",
      "| Slot | Color & Role | Atoms |",
      "| :---: | :--- | :---: |",
    ];
    for (const sl of slots) {
      const cnt = safeCorpus.atoms.filter((a) => String(a.slotNum) === sl.num).length;
      lines.push(`| \`${sl.num}\` | ${renderSlotDotHtml(sl)} **${sl.name}** — ${sl.label} | ${cnt} |`);
    }

    lines.push("", "## 2. Epistemic Communities & Key Brokers", "");
    for (const c of graph.communities) {
      const members = c.memberSourceIds.map((id) => {
        const s = srcById.get(id);
        const sm = graph.sourceMetrics[id] || {};
        return `${s ? s.displayAuthorYear : id}${sm.isBroker ? " ★" : ""}${sm.isMaverick ? " [Maverick]" : ""}`;
      });
      lines.push(`- **${c.clusterId}: ${c.label}** (${c.size} works${c.medianYear ? `, median ${c.medianYear}` : ""}): ${members.join(", ")}`);
    }

    if (trackA && trackA.lensSaturation && trackA.lensSaturation.length) {
      lines.push("", "## 3. Objective Lens Saturation Scorecard (Track A)", "", "| Profile | Lens | Distinct Works | Theory | Empirical | Methods | Status |", "| :--- | :--- | :---: | :---: | :---: | :---: | :--- |");
      for (const sr of trackA.lensSaturation) {
        lines.push(`| ${renderSlotDotHtml(sr.profileColor)} ${sr.profileName} | ${sr.lensName} | ${sr.distinctWorkCount} | ${sr.slotBreakdown.blueTheory} | ${sr.slotBreakdown.greenEmpirical} | ${sr.slotBreakdown.violetMethods} | \`${sr.status}\` |`);
      }
    }

    lines.push("", "## 4. Contradiction & Cross-Silo Friction Ledger", "");
    const frictions = (trackA && trackA.contradictions && trackA.contradictions.length) ? trackA.contradictions : graph.frictionCandidates;
    if (!frictions.length) {
      lines.push("*(No direct contradictions or cross-silo tensions detected in this scope.)*");
    } else {
      for (const fr of frictions) {
        const isAi = Boolean(fr.tensionTitle);
        const aA = atomById.get(isAi ? fr.sideAAtomIds[0] : fr.atomIdA);
        const aB = atomById.get(isAi ? fr.sideBAtomIds[0] : fr.atomIdB);
        const sA = aA && srcById.get(aA.sourceId);
        const sB = aB && srcById.get(aB.sourceId);
        lines.push(`### ⚡ ${isAi ? fr.tensionTitle : `${sA?.displayAuthorYear || "A"} vs. ${sB?.displayAuthorYear || "B"} (${fr.kind})`}`);
        if (aA) lines.push(`- ${renderSlotDotHtml(aA.slotHex)} **${sA?.displayAuthorYear || ""}:** "${aA.verbatimQuote}" — ${formatAtomDualLinksMD(aA, sA)}`);
        if (aB) lines.push(`- ${renderSlotDotHtml(aB.slotHex)} **${sB?.displayAuthorYear || ""}:** "${aB.verbatimQuote}" — ${formatAtomDualLinksMD(aB, sB)}`);
        if (isAi && fr.methodologicalExplanation) lines.push(`- ${renderSlotDotHtml("#9956BE")} **Slot 6 Methodological Account:** ${fr.methodologicalExplanation}`);
        if (fr.parity && fr.parity.badge) lines.push(`- **Guard Check:** ${fr.parity.badge}`);
        if (fr.temporal && fr.temporal.badge) lines.push(`- **Temporal Check:** ${fr.temporal.badge}`);
        lines.push("");
      }
    }

    lines.push("## 5. Gap-to-Finding Resolution & Persistent Open Frontier", "");
    if (!graph.gapMatches.length) {
      lines.push("*(No Slot 7 Knowledge Gaps coded in this scope.)*");
    } else {
      for (const gm of graph.gapMatches) {
        const gA = atomById.get(gm.gapAtomId);
        const fA = gm.findingAtomId ? atomById.get(gm.findingAtomId) : null;
        const gS = srcById.get(gm.gapSourceId);
        const fS = gm.findingSourceId ? srcById.get(gm.findingSourceId) : null;
        lines.push(`- ${renderSlotDotHtml("#E56EEE")} **[${gm.status.toUpperCase()}]** ${gS?.displayAuthorYear || ""}: "${gA?.verbatimQuote || ""}" (${formatAtomDualLinksMD(gA, gS)})`);
        if (fA) {
          lines.push(`  - → ${renderSlotDotHtml("#5FB236")} **Matched by ${fS?.displayAuthorYear || ""}** (score=${gm.score}): "${fA.verbatimQuote}" (${formatAtomDualLinksMD(fA, fS)})`);
        }
      }
    }

    lines.push("", "## 6. Swanson A-B-C Structural Hole Bridges (Uncited Invisible Lines)", "");
    if (!graph.swansonBridges.length) {
      lines.push("*(No uncited cross-cluster Swanson A-B-C bridges above threshold.)*");
    } else {
      for (const br of graph.swansonBridges.slice(0, 8)) {
        const aA = atomById.get(br.atomIdA);
        const aC = atomById.get(br.atomIdC);
        const sA = srcById.get(br.sourceA);
        const sC = srcById.get(br.sourceC);
        lines.push(`- ${renderSlotDotHtml("#FFD400")} **${br.constructA} ↔ [${br.pivotB}] ↔ ${br.constructC}** (score=${br.score}${br.jingleWarning ? ", ⚠️ Term Polysemy Check" : ""})`);
        if (aA) lines.push(`  - **${sA?.displayAuthorYear || ""}:** "${aA.verbatimQuote}" (${formatAtomDualLinksMD(aA, sA)})`);
        if (aC) lines.push(`  - **${sC?.displayAuthorYear || ""}:** "${aC.verbatimQuote}" (${formatAtomDualLinksMD(aC, sC)})`);
      }
    }

    lines.push("", "## 7. 🦉 Reviewer #2 Methodological Stress-Test Scorecard", "");
    const rev2 = graph.reviewer2 || runReviewer2DeterministicAudit(safeCorpus, graph);
    for (const m of rev2.metrics || []) {
      const dotHex = m.severity === "fatal" ? "#FF6666" : m.severity === "vulnerable" ? "#F59E0B" : "#5FB236";
      lines.push(`- ${renderSlotDotHtml(dotHex)} **${m.name} (\`${m.severity}\`, ${m.value}):** ${m.commentary}`);
    }

    if (trackA && trackA.thematicScaffolds && trackA.thematicScaffolds.length) {
      lines.push("", "---", "", formatLiteratureScaffoldMD(trackA, safeCorpus));
    }

    return lines.join("\n") + "\n";
  }

  function csvEscape(val) {
    let s = String(val == null ? "" : val).replace(/\r\n?/g, " ").replace(/\n/g, " ");
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  function slugifyLens(name) {
    return "lens_" + String(name || "lens").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  }

  function exportCorpusMatrixCSV({ corpus, offlineGraph, trackA = null, activeProfiles = [], fieldOverrides = null, propertyMap = null } = {}) {
    const safeCorpus = corpus || { sources: [], atoms: [] };
    const graph = offlineGraph || analyzeCorpusOffline(safeCorpus);
    const srcById = new Map((safeCorpus.sources || []).map((s) => [s.sourceId, s]));
    const ovMap = fieldOverrides && typeof fieldOverrides === "object" ? fieldOverrides : {};

    const lensCols = [];
    const seenLens = new Set();
    for (const p of Array.isArray(activeProfiles) ? activeProfiles : []) {
      if (!p || p.enabled === false || p.archived) continue;
      const list = Array.isArray(p.lensEntries) && p.lensEntries.length ? p.lensEntries.map((l) => l.name) : p.lenses || [];
      for (const ln of list) {
        const slug = slugifyLens(ln);
        if (!seenLens.has(slug)) {
          seenLens.add(slug);
          lensCols.push({ profileId: p.id, lensName: ln, slug });
        }
      }
    }

    const headers = [
      "citekey", "authors", "year", "title", "doi",
      "cluster", "paradigm", "study_design", "sample_n",
      "reading_tier", "prisma_status", "stance",
      "total_atoms", "findings_slot4", "frameworks_slot5", "methods_slot6", "open_gaps_slot7", "ethics_slot2",
      "betweenness_centrality", "maverick_score", "is_maverick", "contradiction_peers", "gap_resolutions",
      "swanson_bridges", ...lensCols.map((l) => l.slug), "zotero_uri", "obsidian_note",
    ];

    const rows = [headers.map(csvEscape).join(",")];
    const commLabelById = new Map((graph.communities || []).map((c) => [c.clusterId, c.label]));

    for (const s of safeCorpus.sources || []) {
      const sm = (graph.sourceMetrics && graph.sourceMetrics[s.sourceId]) || {};
      const mp = s.methodProfile || {};
      const fm = s.frontmatter || s.metadata || {};
      const zKey = s.zotero && s.zotero.parentKey ? String(s.zotero.parentKey).toUpperCase() : "";
      const ov = ovMap[s.sourceId] || (zKey ? ovMap[zKey] : null) || {};
      const tagFields = extractMatrixFieldsFromTags((Array.isArray(s.tags) && s.tags.length ? s.tags : fm.tags) || []);
      const csvTier = String(
        (ov.readingTier !== undefined ? ov.readingTier : "") ||
        s.readingTier ||
        _aaReadFm(fm, "readingTier", propertyMap) ||
        tagFields.readingTier ||
        ""
      );
      const csvPrisma = String(
        (ov.prismaStatus !== undefined ? ov.prismaStatus : "") ||
        s.prismaStatus ||
        fm.prisma_status ||
        tagFields.prismaStatus ||
        ""
      );
      const csvStance = String(
        (ov.stance !== undefined ? ov.stance : "") ||
        s.stance ||
        _aaReadFm(fm, "stance", propertyMap) ||
        tagFields.stance ||
        ""
      );

      const clashPeers = (graph.frictionCandidates || [])
        .filter((f) => f.sourceA === s.sourceId || f.sourceB === s.sourceId)
        .map((f) => srcById.get(f.sourceA === s.sourceId ? f.sourceB : f.sourceA)?.displayAuthorYear || "")
        .filter(Boolean);
      const gapRes = (graph.gapMatches || [])
        .filter((g) => g.gapSourceId === s.sourceId || g.findingSourceId === s.sourceId)
        .map((g) => `${g.status}:${g.gapSourceId === s.sourceId ? (srcById.get(g.findingSourceId)?.citekey || "open") : (srcById.get(g.gapSourceId)?.citekey || "")}`);
      const bridges = (graph.swansonBridges || [])
        .filter((br) => br.sourceA === s.sourceId || br.sourceC === s.sourceId)
        .map((br) => `${br.pivotB} (${srcById.get(br.sourceA === s.sourceId ? br.sourceC : br.sourceA)?.citekey || ""})`);

      const lensVals = lensCols.map((lc) => {
        const aiCell = (trackA?.evidenceMatrix || []).find(
          (c) => c.sourceId === s.sourceId && c.profileId === lc.profileId && String(c.lensName).toLowerCase() === lc.lensName.toLowerCase()
        );
        if (aiCell) return `${aiCell.stance}: ${aiCell.claim}`;
        const atomsHit = (safeCorpus.atoms || []).filter(
          (a) => a.sourceId === s.sourceId && (a.objectiveLinks || []).some((ol) => String(ol.lensName).toLowerCase() === lc.lensName.toLowerCase())
        );
        return atomsHit.map((a) => `${a.objectiveLinks[0]?.synthesisClaim || a.verbatimQuote.slice(0, 80)} [p. ${a.pageLabel || "?"}]`).join(" ; ");
      });

      const zotUri = s.zotero && s.zotero.parentKey ? `zotero://select/${s.zotero.libPath || "library"}/items/${s.zotero.parentKey}` : "";
      const row = [
        s.citekey || "",
        (s.authors || []).map((a) => `${a.family}${a.given ? `, ${a.given}` : ""}`).join("; "),
        s.year || "",
        s.title || "",
        s.doi || "",
        commLabelById.get(sm.clusterId) || sm.clusterId || "",
        mp.paradigm && mp.paradigm !== "unknown" ? mp.paradigm : "",
        mp.designClass && mp.designClass !== "unknown" ? mp.designClass : "",
        mp.sampleN != null ? mp.sampleN : "",
        csvTier,
        csvPrisma,
        csvStance,
        s.totalAtoms || 0,
        s.slotCounts?.["4"] || 0,
        s.slotCounts?.["5"] || 0,
        s.slotCounts?.["6"] || 0,
        s.slotCounts?.["7"] || 0,
        s.slotCounts?.["2"] || 0,
        sm.betweenness || 0,
        sm.maverickScore || 0,
        sm.isMaverick ? "true" : "false",
        clashPeers.join("; "),
        gapRes.join("; "),
        bridges.join("; "),
        ...lensVals,
        zotUri,
        s.obsidian?.primaryNotePath || "",
      ];
      rows.push(row.map(csvEscape).join(","));
    }

    return "\uFEFF" + rows.join("\r\n") + "\r\n";
  }

  /** Build per-note YAML property map matching exportObsidianBaseYAML() columns. */
  function buildFrontmatterHydrationMap(corpus, offlineGraph) {
    const out = {};
    const sources = (corpus && Array.isArray(corpus.sources)) ? corpus.sources : [];
    const graph = offlineGraph || {};
    const clusterById = new Map();
    for (const c of graph.communities || []) {
      const label = c.label || c.id || "";
      for (const sid of c.memberSourceIds || c.sourceIds || []) clusterById.set(sid, label);
    }
    const maverickSet = new Set(
      (graph.mavericks || []).map((m) => (typeof m === "string" ? m : m && m.sourceId)).filter(Boolean)
    );
    const openGapCount = new Map();
    for (const g of graph.openFrontiers || []) {
      const sid = g && (g.sourceId || g.gapSourceId);
      if (sid) openGapCount.set(sid, (openGapCount.get(sid) || 0) + 1);
    }
    for (const g of graph.gapMatches || []) {
      if (g && g.status === "persistent-open-frontier" && g.gapSourceId) {
        if (!openGapCount.has(g.gapSourceId)) openGapCount.set(g.gapSourceId, 1);
      }
    }
    for (const s of sources) {
      const notePath = s && s.obsidian && s.obsidian.primaryNotePath;
      if (!notePath) continue;
      const sampleN = s.methodProfile && s.methodProfile.sampleN != null && s.methodProfile.sampleN !== "" ? s.methodProfile.sampleN : "";
      const propMap = arguments[2] && arguments[2].propertyMap ? arguments[2].propertyMap : null;
      const kCluster = _aaResolveFmKey("cluster", propMap);
      const kDesign = _aaResolveFmKey("studyDesign", propMap);
      const kSampleN = _aaResolveFmKey("sampleN", propMap);
      const kMaverick = _aaResolveFmKey("maverick", propMap);
      const kGaps = _aaResolveFmKey("openGaps", propMap);
      const kAudit = _aaResolveFmKey("auditStatus", propMap);
      out[notePath] = {
        [kCluster]: clusterById.get(s.sourceId) || "",
        [kDesign]: (s.methodProfile && s.methodProfile.designClass) || "unknown",
        [kSampleN]: sampleN,
        [kMaverick]: maverickSet.has(s.sourceId),
        [kGaps]: openGapCount.get(s.sourceId) || 0,
        [kAudit]: String(s.auditHealth || "healthy"),
      };
    }
    return out;
  }

  function exportObsidianBaseYAML({ scopeFolder = "_Literature_Notes", scopeName = "Corpus", propertyMap = null } = {}) {
    const cleanFolder = String(scopeFolder || "").replace(/^\/+|\/+$/g, "").replace(/"/g, '\\"');
    const filterLines = ['  - file.ext == "md"'];
    if (cleanFolder) filterLines.push(`  - file.inFolder("${cleanFolder}")`);
    const kCluster = _aaResolveFmKey("cluster", propertyMap);
    const kDesign = _aaResolveFmKey("studyDesign", propertyMap);
    const kSampleN = _aaResolveFmKey("sampleN", propertyMap);
    const kMaverick = _aaResolveFmKey("maverick", propertyMap);
    const kGaps = _aaResolveFmKey("openGaps", propertyMap);
    const kAudit = _aaResolveFmKey("auditStatus", propertyMap);
    return [
      `# Living Obsidian Base — Taxonomy Constellation (${scopeName})`,
      "filters:",
      "  and:",
      ...filterLines,
      "properties:",
      `  ${kCluster}:`,
      '    displayName: "Cluster"',
      `  ${kDesign}:`,
      '    displayName: "Study Design"',
      `  ${kSampleN}:`,
      '    displayName: "Sample N"',
      `  ${kMaverick}:`,
      '    displayName: "Maverick"',
      `  ${kGaps}:`,
      '    displayName: "Open Gaps"',
      `  ${kAudit}:`,
      '    displayName: "Audit"',
      "views:",
      "  - type: taxonomy-synthesis-matrix",
      '    name: "Synthesis Matrix (Interactive)"',
      "    columnMode: slots",
      "    rowFilter: all",
      "    showAuditShield: true",
      "    compactRows: false",
      "  - type: taxonomy-synthesis-matrix",
      '    name: "All Corpus Sources"',
      "    columnMode: properties",
      "    rowFilter: all",
      "    showAuditShield: true",
      "    compactRows: false",
      "  - type: taxonomy-synthesis-matrix",
      '    name: "Open Knowledge Gaps & Mavericks"',
      "    columnMode: gaps",
      "    rowFilter: gaps_mavericks",
      "    showAuditShield: true",
      "    compactRows: false",
      "  - type: taxonomy-synthesis-matrix",
      '    name: "Methodological Breakdown"',
      "    columnMode: methodology",
      "    rowFilter: all",
      "    showAuditShield: true",
      "    compactRows: false",
      "",
    ].join("\n");
  }

  function upgradeLegacyConstellationBaseYAML(rawYaml) {
    const src = String(rawYaml == null ? "" : rawYaml);
    if (!src.includes("taxonomy-synthesis-matrix")) {
      return { changed: false, yaml: src };
    }
    const lines = src.replace(/\r\n/g, "\n").split("\n");
    let changed = false;

    // 1. Ensure `- file.ext == "md"` exists inside top-level `filters: -> and:` so non-Markdown binaries never pollute Base results
    if (!/file\.ext\s*==\s*['"]md['"]/.test(src)) {
      for (let i = 0; i < lines.length; i++) {
        if (/^filters:\s*$/.test(lines[i])) {
          let j = i + 1;
          while (j < lines.length && /^\s+#/.test(lines[j])) j++;
          if (j < lines.length && /^\s+and:\s*$/.test(lines[j])) {
            const nextLine = lines[j + 1] || "  - ";
            const dashMatch = /^(\s*-\s+)/.exec(nextLine);
            const indent = dashMatch ? dashMatch[1] : "    - ";
            lines.splice(j + 1, 0, `${indent}file.ext == "md"`);
            changed = true;
          }
          break;
        }
      }
    }

    // 2. Upgrade the 3 legacy generated `type: table` preset blocks (`All Corpus Sources`, `Open Knowledge Gaps & Mavericks`, `Methodological Breakdown`)
    // into styled `type: taxonomy-synthesis-matrix` views while preserving any user-created custom views.
    const viewsIdx = lines.findIndex((l) => /^views:\s*$/.test(l));
    if (viewsIdx !== -1) {
      const headLines = lines.slice(0, viewsIdx + 1);
      const bodyLines = lines.slice(viewsIdx + 1);
      const blocks = [];
      let cur = [];
      for (const bl of bodyLines) {
        if (/^\s{2}-\s+type:\s*/.test(bl) && cur.length > 0) {
          blocks.push(cur);
          cur = [bl];
        } else {
          cur.push(bl);
        }
      }
      if (cur.length > 0) blocks.push(cur);

      const presetMap = {
        "All Corpus Sources": { columnMode: "properties", rowFilter: "all" },
        "Open Knowledge Gaps & Mavericks": { columnMode: "gaps", rowFilter: "gaps_mavericks" },
        "Methodological Breakdown": { columnMode: "methodology", rowFilter: "all" },
      };

      const rebuiltBlocks = blocks.map((blk) => {
        const blkText = blk.join("\n");
        if (!/^\s{2}-\s+type:\s*table\s*$/m.test(blkText)) return blk;
        const nm = /^\s{4}name:\s*["']?([^"'\n]+?)["']?\s*$/m.exec(blkText);
        const viewName = nm ? nm[1].trim() : "";
        const targetPreset = presetMap[viewName];
        if (!targetPreset) return blk;
        changed = true;
        return [
          "  - type: taxonomy-synthesis-matrix",
          `    name: "${viewName}"`,
          `    columnMode: ${targetPreset.columnMode}`,
          `    rowFilter: ${targetPreset.rowFilter}`,
          "    showAuditShield: true",
          "    compactRows: false",
        ];
      });

      if (changed) {
        const merged = [...headLines];
        for (const rb of rebuiltBlocks) merged.push(...rb);
        const finalYaml = merged.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
        return { changed: true, yaml: finalYaml };
      }
    }

    if (!changed) return { changed: false, yaml: src };
    return { changed: true, yaml: lines.join("\n") };
  }

  // Standalone Self-Contained Interactive .html Advisor Brief (0 External CDNs, Dark/Light/Print)
  function renderStandaloneAdvisorBriefHTML(
    { corpus, offlineGraph, trackA = null, trackB = null, activeProfiles = [], mode = "objective", title = "" } = {}
  ) {
    const safeCorpus = corpus || { sources: [], atoms: [], taxonomy: { slots: DEFAULT_SLOTS } };
    const graph = offlineGraph || analyzeCorpusOffline(safeCorpus);
    const slots = resolveSlotsList(safeCorpus.taxonomy);
    const briefTitle = title || `Taxonomy Constellation Advisor Brief — ${safeCorpus.scopeLabel || "Corpus"}`;
    const layout = computeConstellationLayout(safeCorpus, graph, { width: 860, height: 420 });
    const srcById = new Map((safeCorpus.sources || []).map((s) => [s.sourceId, s]));
    const nodeById = new Map(layout.nodes.map((n) => [n.sourceId, n]));
    const dateStr = new Date().toISOString().slice(0, 10);

    // Inline vector SVG of the Constellation
    const svgEdges = (graph.discoveryEdges || []).slice(0, 40).map((e) => {
      const a = nodeById.get(e.sourceA);
      const bNode = nodeById.get(e.sourceB);
      if (!a || !bNode) return "";
      const g = EDGE_VISUAL_GRAMMAR[e.kind] || EDGE_VISUAL_GRAMMAR.converges;
      const dash = g.dash && g.dash.length ? ` stroke-dasharray="${g.dash.join(" ")}"` : "";
      const mx = (a.x + bNode.x) / 2;
      const my = (a.y + bNode.y) / 2 - (e.isInvisible ? 18 : 6);
      return `<path d="M ${a.x} ${a.y} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${bNode.x} ${bNode.y}" fill="none" stroke="${g.color}" stroke-width="${g.width}" opacity="${g.alpha}"${dash}/>`;
    });

    const svgNodes = layout.nodes.map((n) => {
      const s = srcById.get(n.sourceId);
      const rawTotal = Number(s && s.totalAtoms);
      const tot = Number.isFinite(rawTotal) && rawTotal > 0 ? rawTotal : 1;
      const nx = Number.isFinite(Number(n.x)) ? Number(n.x) : 0;
      const ny = Number.isFinite(Number(n.y)) ? Number(n.y) : 0;
      const rIn = Number.isFinite(Number(n.rIn)) && Number(n.rIn) > 0 ? Number(n.rIn) : 14;
      const arcs = [];
      let ang = -Math.PI / 2;
      const rRing = rIn + 5;
      for (const sl of slots) {
        const cnt = Number((s && s.slotCounts && s.slotCounts[sl.num]) || 0);
        if (!Number.isFinite(cnt) || cnt <= 0) continue;
        const sweep = Math.min(Math.PI * 2, (cnt / tot) * Math.PI * 2);
        const gap = Math.min(0.04, sweep * 0.25);
        const arcSweep = Math.max(0.001, sweep - gap);
        const x1 = nx + Math.cos(ang) * rRing;
        const y1 = ny + Math.sin(ang) * rRing;
        const x2 = nx + Math.cos(ang + arcSweep) * rRing;
        const y2 = ny + Math.sin(ang + arcSweep) * rRing;
        if (!Number.isFinite(x1) || !Number.isFinite(y1) || !Number.isFinite(x2) || !Number.isFinite(y2)) {
          ang += sweep;
          continue;
        }
        const large = arcSweep > Math.PI ? 1 : 0;
        arcs.push(`<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rRing} ${rRing} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${sl.hex}" stroke-width="5"/>`);
        ang += sweep;
      }
      const mavRing = n.isMaverick ? `<circle cx="${nx}" cy="${ny}" r="${rIn + 11}" fill="none" stroke="#A855F7" stroke-width="1.5" stroke-dasharray="3 3"/>` : "";
      const atomBadge = Number.isFinite(rawTotal) && rawTotal >= 0 ? rawTotal : 0;
      return `<g>${mavRing}<circle cx="${nx}" cy="${ny}" r="${rIn}" fill="#182032" stroke="#475569" stroke-width="1.5"/>${arcs.join("")}<text x="${nx}" y="${ny + 4}" text-anchor="middle" font-size="10" font-weight="700" fill="#F8FAFC">${atomBadge}</text><text x="${nx}" y="${ny + rIn + 22}" text-anchor="middle" font-size="11" font-weight="600" fill="currentColor">${escapeXml(n.label)}</text></g>`;
    });

    const inlineSvg = `<svg viewBox="0 0 ${layout.width} ${layout.height}" class="tct-svg-map" role="img" aria-label="Constellation Graph">${svgEdges.join("")}${svgNodes.join("")}</svg>`;

    const safeAdvisorUri = (raw) => {
      const u = String(raw == null ? "" : raw).trim();
      if (!u || /[\u0000-\u001F\u007F]/.test(u)) return "";
      return /^(?:zotero|obsidian|https?):\/\//i.test(u) ? u : "";
    };

    const embeddedData = JSON.stringify({
      mode,
      slots,
      communities: graph.communities,
      sources: safeCorpus.sources.map((s) => ({
        sourceId: s.sourceId,
        label: s.displayAuthorYear,
        title: s.title,
        year: s.year,
        doi: s.doi,
        citekey: s.citekey,
        clusterId: graph.nodeToCluster[s.sourceId] || "cluster_1",
        design: s.methodProfile?.designClass || "unknown",
        sampleN: s.methodProfile?.sampleN || null,
        isMaverick: Boolean(graph.sourceMetrics[s.sourceId]?.isMaverick),
        zoteroUri: safeAdvisorUri(s.zotero?.parentKey ? `zotero://select/${s.zotero.libPath || "library"}/items/${s.zotero.parentKey}` : ""),
        doiUrl: safeAdvisorUri(s.doi ? `https://doi.org/${s.doi}` : ""),
      })),
      atoms: safeCorpus.atoms.map((a) => ({
        atomId: a.atomId,
        sourceId: a.sourceId,
        slotNum: a.slotNum,
        slotHex: a.slotHex,
        slotName: a.slotName,
        quote: a.verbatimQuote,
        page: a.pageLabel,
        zoteroPdfUri: safeAdvisorUri(a.backlinks?.zoteroPdfUri),
      })),
      edges: graph.discoveryEdges || [],
      reviewer2: graph.reviewer2 || null,
      saturation: (trackA && trackA.lensSaturation) || computeLensSaturationScorecard(safeCorpus, activeProfiles, []),
    })
      .replace(/</g, "\\u003c")
      .replace(/>/g, "\\u003e")
      .replace(/&/g, "\\u0026")
      .replace(/\u2028/g, "\\u2028")
      .replace(/\u2029/g, "\\u2029");

    return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(briefTitle)}</title>
<style>
:root, [data-theme="dark"] { color-scheme:dark; --bg:#05070a; --surface:#0c1018; --card:#111724; --border:#243047; --fg:#d6dce6; --muted:#8c98ad; --accent:#2ea8e5; }
[data-theme="light"] { color-scheme:light; --bg:#f7f6f1; --surface:#ffffff; --card:#ffffff; --border:#cbd5e1; --fg:#0f172a; --muted:#475569; --accent:#2563eb; }
* { box-sizing:border-box; }
body { margin:0; background:var(--bg); color:var(--fg); font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; font-size:14px; line-height:1.55; }
.wrap { max-width:1180px; margin:0 auto; padding:22px 18px 48px; display:flex; flex-direction:column; gap:16px; }
.card { background:var(--card); border:1px solid var(--border); border-radius:12px; padding:16px 18px; }
.head { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px; }
h1 { margin:0; font-size:20px; } h2 { margin:0 0 10px; font-size:15px; }
.muted { color:var(--muted); font-size:12.5px; }
.controls { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
button, select, input { font-family:inherit; font-size:12.5px; color:var(--fg); background:var(--surface); border:1px solid var(--border); border-radius:5.5px; padding:6px 11px; }
button { cursor:pointer; font-weight:600; }
button.is-on { border-color:var(--accent); background:rgba(46,168,229,0.18); }
.aa-brief-sel-wrap { position:relative; display:inline-flex; align-items:center; }
#sel-cluster { appearance:none; -webkit-appearance:none; border-radius:5.5px; padding:6px 28px 6px 10px; font-weight:600; background:linear-gradient(180deg, rgba(15,23,42,0.84) 0%, rgba(9,14,26,0.94) 100%); border:1px solid rgba(148,163,184,0.34); box-shadow:inset 0 1px 0 rgba(255,255,255,0.05); cursor:pointer; }
[data-theme="light"] #sel-cluster { background:linear-gradient(180deg, #ffffff 0%, #f8fafc 100%); border-color:#cbd5e1; color:#0f172a; box-shadow:0 1px 1px rgba(15,23,42,0.04), inset 0 1px 0 rgba(255,255,255,0.92); }
#sel-cluster:hover, #sel-cluster:focus { border-color:var(--accent); outline:none; }
.aa-brief-sel-chev { position:absolute; right:9px; pointer-events:none; color:var(--muted); }
.tct-svg-map { width:100%; height:auto; display:block; background:var(--surface); border:1px solid var(--border); border-radius:10px; color:var(--fg); }
.grid2 { display:grid; grid-template-columns:repeat(auto-fit, minmax(310px, 1fr)); gap:12px; }
.item { background:var(--surface); border:1px solid var(--border); border-radius:9px; padding:12px; display:flex; flex-direction:column; gap:6px; }
.quote { border-left:3px solid var(--accent); padding:6px 10px; background:rgba(128,128,128,0.06); border-radius:6px; font-size:13px; }
a { color:var(--accent); border-bottom:1px solid rgba(46,168,229,0.4); }
.pill { display:inline-flex; align-items:center; gap:5px; padding:2px 8px; border-radius:999px; border:1px solid var(--border); font-size:11.5px; }
.tct-dot-white { -webkit-text-stroke:0.6px #64748B; }
@media print { :root, [data-theme="dark"] { --bg:#ffffff; --surface:#ffffff; --card:#ffffff; --border:#cbd5e1; --fg:#0f172a; --muted:#475569; } .no-print { display:none; } }
</style>
</head>
<body>
<div class="wrap">
  <header class="card head">
    <div>
      <h1>${escapeHtml(briefTitle)}</h1>
      <div class="muted">${safeCorpus.sources.length} Sources · ${safeCorpus.atoms.length} Verbatim Atoms · ${graph.communities.length} Communities · Generated ${dateStr} · 100% Offline Standalone Brief</div>
    </div>
    <div class="controls no-print">
      <button id="btn-theme" type="button">Light / Dark</button>
      <button id="btn-print" type="button">Print / Save PDF</button>
    </div>
  </header>

  <section class="card">
    <h2>Constellation Topology</h2>
    ${inlineSvg}
  </section>

  <section class="card no-print">
    <div class="controls">
      <button id="trk-all" class="is-on" type="button">All Tracks</button>
      <button id="trk-obj" type="button">Objective-Guided</button>
      <button id="trk-epo" type="button">Epoche Blind-Spot</button>
      <span class="aa-brief-sel-wrap"><select id="sel-cluster" aria-label="Filter by Cluster"><option value="">All Clusters</option></select><svg class="aa-brief-sel-chev" viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
      <input id="inp-search" type="search" placeholder="Filter quotes, authors, constructs..." />
    </div>
    <div id="slot-pills" class="controls" style="margin-top:10px;"></div>
  </section>

  <section class="card">
    <h2>Key Cross-Corpus Discoveries &amp; Provenance</h2>
    <div id="edges-grid" class="grid2"></div>
  </section>

  <section class="card">
    <h2>Verified Source Evidence Cards</h2>
    <div id="sources-grid" class="grid2"></div>
  </section>

  <section class="card">
    <h2>Reviewer #2 Methodological Health Scorecard</h2>
    <div id="rev2-grid" class="grid2"></div>
  </section>
</div>
<script>
(function(){
  const DATA = ${embeddedData};
  let track = "all", cluster = "", slotFilter = "", q = "";
  const byId = new Map(DATA.sources.map(s => [s.sourceId, s]));
  const atomById = new Map(DATA.atoms.map(a => [a.atomId, a]));
  const atomsBySourceId = new Map();
  DATA.atoms.forEach(a => {
    let list = atomsBySourceId.get(a.sourceId);
    if (!list) { list = []; atomsBySourceId.set(a.sourceId, list); }
    list.push(a);
  });
  const isSafeUri = (u) => typeof u === "string" && /^(?:zotero|obsidian|https?):\\/\\//i.test(u.trim()) && !/[\\u0000-\\u001F\\u007F]/.test(u);

  const sel = document.getElementById("sel-cluster");
  DATA.communities.forEach(c => { const o = document.createElement("option"); o.value = c.clusterId; o.textContent = c.label; sel.appendChild(o); });

  const pills = document.getElementById("slot-pills");
  const mkSlotBtn = (num, label, hex) => {
    const b = document.createElement("button");
    b.type = "button";
    if (hex) { const sp = document.createElement("span"); sp.style.color = hex; sp.textContent = "● "; if (hex === "#FFFFFF") sp.className = "tct-dot-white"; b.appendChild(sp); }
    b.appendChild(document.createTextNode(label));
    b.onclick = () => { slotFilter = slotFilter === num ? "" : num; render(); };
    b.dataset.slot = num;
    pills.appendChild(b);
  };
  mkSlotBtn("", "All Slots", "");
  DATA.slots.forEach(sl => mkSlotBtn(sl.num, sl.name, sl.hex));

  document.getElementById("btn-theme").onclick = () => {
    const el = document.documentElement;
    el.setAttribute("data-theme", el.getAttribute("data-theme") === "dark" ? "light" : "dark");
  };
  document.getElementById("btn-print").onclick = () => window.print();
  ["all","obj","epo"].forEach(k => {
    const id = "trk-" + k;
    document.getElementById(id).onclick = () => {
      track = k === "obj" ? "objective" : k === "epo" ? "epoche" : "all";
      ["trk-all","trk-obj","trk-epo"].forEach(x => document.getElementById(x).classList.toggle("is-on", x === id));
      render();
    };
  });
  sel.onchange = () => { cluster = sel.value; render(); };
  document.getElementById("inp-search").oninput = (ev) => { q = ev.target.value.trim().toLowerCase(); render(); };

  function render() {
    Array.from(pills.children).forEach(b => b.classList.toggle("is-on", b.dataset.slot === slotFilter));
    const eg = document.getElementById("edges-grid");
    eg.textContent = "";
    DATA.edges.filter(e => {
      if (track !== "all" && Array.isArray(e.tracks) && !e.tracks.includes(track)) return false;
      if (cluster) {
        const sA = byId.get(e.sourceA), sB = byId.get(e.sourceB);
        if ((!sA || sA.clusterId !== cluster) && (!sB || sB.clusterId !== cluster)) return false;
      }
      if (q && !(e.title + " " + e.summary).toLowerCase().includes(q)) return false;
      return e.kind !== "direct-citation";
    }).slice(0, 12).forEach(e => {
      const box = document.createElement("div"); box.className = "item";
      const h = document.createElement("strong"); h.textContent = e.title; box.appendChild(h);
      const p = document.createElement("div"); p.className = "muted"; p.textContent = e.summary; box.appendChild(p);
      [e.atomIdA, e.atomIdB].forEach(aid => {
        const a = atomById.get(aid); if (!a) return;
        const s = byId.get(a.sourceId);
        const qb = document.createElement("div"); qb.className = "quote"; qb.style.borderLeftColor = a.slotHex;
        const dot = document.createElement("span"); dot.style.color = a.slotHex; dot.textContent = "● ";
        qb.appendChild(dot);
        qb.appendChild(document.createTextNode((s ? s.label : "") + ' (p. ' + (a.page || "?") + '): "' + a.quote + '"'));
        box.appendChild(qb);
      });
      eg.appendChild(box);
    });

    const sg = document.getElementById("sources-grid");
    sg.textContent = "";
    const filteredSources = [];
    DATA.sources.forEach(s => {
      if (cluster && s.clusterId !== cluster) return;
      const srcAtoms = atomsBySourceId.get(s.sourceId) || [];
      const myAtoms = slotFilter ? srcAtoms.filter(a => a.slotNum === slotFilter) : srcAtoms;
      if (slotFilter && !myAtoms.length) return;
      if (q && !(s.label + " " + s.title + " " + myAtoms.map(a => a.quote).join(" ")).toLowerCase().includes(q)) return;
      filteredSources.push({ s, myAtoms });
    });
    filteredSources.forEach(({ s, myAtoms }) => {
      const box = document.createElement("div"); box.className = "item";
      const head = document.createElement("div");
      const st = document.createElement("strong"); st.textContent = s.label + " — " + s.title; head.appendChild(st);
      box.appendChild(head);
      const meta = document.createElement("div"); meta.className = "muted";
      meta.textContent = s.design + (s.sampleN ? " (N=" + s.sampleN + ")" : "") + (s.isMaverick ? " · MAVERICK OUTLIER" : "");
      box.appendChild(meta);
      const links = document.createElement("div"); links.className = "controls";
      if (isSafeUri(s.doiUrl)) { const a = document.createElement("a"); a.href = s.doiUrl; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = "DOI"; links.appendChild(a); }
      if (isSafeUri(s.zoteroUri)) { const a = document.createElement("a"); a.href = s.zoteroUri; a.textContent = "Open in Zotero"; links.appendChild(a); }
      if (links.childNodes.length) box.appendChild(links);
      const det = document.createElement("details");
      const sum = document.createElement("summary");
      sum.textContent = myAtoms.length + " verbatim coded passage(s)";
      det.appendChild(sum);
      myAtoms.forEach(a => {
        const qb = document.createElement("div"); qb.className = "quote"; qb.style.borderLeftColor = a.slotHex; qb.style.marginTop = "6px";
        const dot = document.createElement("span"); dot.style.color = a.slotHex; dot.textContent = "● ";
        qb.appendChild(dot);
        qb.appendChild(document.createTextNode("[" + a.slotName + ", p. " + (a.page || "?") + '] "' + a.quote + '" '));
        if (isSafeUri(a.zoteroPdfUri)) { const lk = document.createElement("a"); lk.href = a.zoteroPdfUri; lk.textContent = "[PDF]"; qb.appendChild(lk); }
        det.appendChild(qb);
      });
      box.appendChild(det);
      sg.appendChild(box);
    });

    const rg = document.getElementById("rev2-grid");
    rg.textContent = "";
    ((DATA.reviewer2 && DATA.reviewer2.metrics) || []).forEach(m => {
      const box = document.createElement("div"); box.className = "item";
      const h = document.createElement("strong");
      const dot = document.createElement("span");
      dot.style.color = m.severity === "fatal" ? "#FF6666" : m.severity === "vulnerable" ? "#F59E0B" : "#5FB236";
      dot.textContent = "● ";
      h.appendChild(dot);
      h.appendChild(document.createTextNode(m.name + " [" + m.severity.toUpperCase() + ": " + m.value + "]"));
      box.appendChild(h);
      const p = document.createElement("div"); p.className = "muted"; p.textContent = m.commentary; box.appendChild(p);
      rg.appendChild(box);
    });
  }
  render();
})();
</script>
</body>
</html>`;
  }

  const SWANSON_MILESTONE_APHORISMS = [
    "First Swanson A-B-C bridge discovered: two non-citing literatures just connected across an unshared concept.",
    "Swanson A-B-C bridge mapped: Don Swanson linked dietary fish oil and Raynaud syndrome this way in 1986.",
    "Undiscovered public knowledge surfaced: Literature A and Literature C share a bridge neither cited.",
  ];

  const BUILTIN_DISCIPLINE_PACKS = [
    {
      id: "experimental-cognitive-psychology",
      icon: "🧠",
      name: "Experimental & Cognitive Psychology",
      discipline: "Psychology & Behavioral Sciences",
      summary: "9-slot experimental coding palette + 2 pre-primed objectives for cognitive mechanisms, internal validity, power, and replication boundaries.",
      slots: [
        { num: "1", hex: "#FFD400", name: "Core Hypothesis", label: "Primary directional predictions, preregistered aims, and central claims" },
        { num: "2", hex: "#F19837", name: "Confounds & Moderators", label: "Boundary conditions, demand characteristics, and alternative explanations" },
        { num: "3", hex: "#FF6666", name: "Nulls & Replication Risk", label: "Failed replications, underpowered cells, and reversal warnings" },
        { num: "4", hex: "#5FB236", name: "Empirical Effects", label: "Observed effect sizes, confidence intervals, manipulation checks, and outcomes" },
        { num: "5", hex: "#2EA8E5", name: "Cognitive Mechanism", label: "Latent constructs, process models, mediators, and theoretical architecture" },
        { num: "6", hex: "#9956BE", name: "Design & Stimuli", label: "Sample size, randomization, task paradigm, stimuli, and exclusion rules" },
        { num: "7", hex: "#E56EEE", name: "Ecological & Open Gaps", label: "Unresolved mechanism questions, cross-cultural transfer, and longitudinal gaps" },
        { num: "8", hex: "#7E8386", name: "Prior Paradigm Context", label: "Classic benchmark tasks, meta-analytic baselines, and historical lineage" },
        { num: "9", hex: "#FFFFFF", name: "Operational Definition", label: "Exact measurement scale, response-time cutoffs, and scoring formulas" },
      ],
      profiles: [
        {
          id: "preset_psych_mechanism",
          name: "Cognitive Mechanism & Internal Validity",
          enabled: true,
          color: "#2EA8E5",
          objective: "Evaluate how experimental manipulations isolate the target cognitive process from task artifacts and competing explanations.",
          contextBrief: "Prioritizes clear causal chain evidence: whether manipulation checks confirm construct activation, whether process-tracing or mediation distinguishes competing cognitive models, and whether stimulus controls rule out perceptual or response-bias confounds.",
          lensEntries: [
            { name: "Construct & Manipulation Fidelity", description: "How cleanly the experimental task operationalizes the target cognitive construct" },
            { name: "Process & Mediator Evidence", description: "Behavioral, computational, or physiological evidence isolating the underlying mechanism" },
            { name: "Competing Explanations", description: "Rival accounts such as speed-accuracy trade-offs, demand effects, or stimulus familiarity" },
          ],
        },
        {
          id: "preset_psych_replication",
          name: "Statistical Power & Generalizability",
          enabled: true,
          color: "#5FB236",
          objective: "Assess effect stability, sample adequacy, and boundary conditions across populations and ecological settings.",
          contextBrief: "Examines statistical precision (sample power, effect-size intervals, multiple-comparison discipline) alongside external validity constraints across participant demographics, task modalities, and naturalistic decision environments.",
          lensEntries: [
            { name: "Power & Effect Precision", description: "Sample adequacy, effect magnitude, variance, and sensitivity analyses" },
            { name: "Boundary Moderators", description: "Task parameters or individual differences where the effect attenuates or reverses" },
            { name: "Ecological Transfer", description: "Extent to which laboratory task performance generalizes to real-world settings" },
          ],
        },
      ],
    },
    {
      id: "qualitative-phenomenology-rta",
      icon: "🪶",
      name: "Qualitative Phenomenology & Reflexive Thematic Analysis",
      discipline: "Qualitative Inquiry & Interpretive Social Science",
      summary: "Interpretive 9-slot palette + 2 pre-primed objectives for lived-experience meaning-making, positionality, thick description, and negative cases.",
      slots: [
        { num: "1", hex: "#FFD400", name: "Salient Lived Anchor", label: "Core experiential turning points and central interpretive insights" },
        { num: "2", hex: "#F19837", name: "Tensions & Reflexivity", label: "Ambivalence, researcher positionality, contradiction, and interpretive doubt" },
        { num: "3", hex: "#FF6666", name: "Rupture & Divergent Case", label: "Disconfirming accounts, negative cases, and structural breakdowns" },
        { num: "4", hex: "#5FB236", name: "Emergent Themes", label: "Developed thematic patterns, situated meanings, and cross-participant resonances" },
        { num: "5", hex: "#2EA8E5", name: "Sensitizing Concepts", label: "Phenomenological, hermeneutic, or sociocultural theoretical lenses" },
        { num: "6", hex: "#9956BE", name: "Elicitation & Analytic Craft", label: "Interview/ethnographic design, purposive sampling, coding, and bracketing" },
        { num: "7", hex: "#E56EEE", name: "Silences & Unasked Openings", label: "Unvoiced populations, temporal blind spots, and directions for deeper inquiry" },
        { num: "8", hex: "#7E8386", name: "Lifeworld & Archive Context", label: "Institutional setting, historical milieu, and situated background" },
        { num: "9", hex: "#FFFFFF", name: "Verbatim Voice Standout", label: "Vivid participant idioms, metaphors, and direct experiential expressions" },
      ],
      profiles: [
        {
          id: "preset_qual_lifeworld",
          name: "Lived Experience & Situated Meaning-Making",
          enabled: true,
          color: "#E56EEE",
          objective: "Explore how participants construct, negotiate, and narrate meaning within their concrete social and material lifeworlds.",
          contextBrief: "Focuses on rich experiential texture rather than variable reduction: how embodied routines, institutional encounters, and intersubjective norms shape participants' lived sense-making, identity work, and moments of aporia or transition.",
          lensEntries: [
            { name: "Embodied Lifeworld Texture", description: "Concrete sensory, temporal, and relational dimensions of participants' accounts" },
            { name: "Identity & Meaning Negotiation", description: "How participants interpret tensions between personal agency and social expectations" },
            { name: "Divergent & Negative Voices", description: "Accounts that complicate or resist the dominant thematic narrative" },
          ],
        },
        {
          id: "preset_qual_trustworthiness",
          name: "Methodological Integrity & Reflexive Depth",
          enabled: true,
          color: "#F19837",
          objective: "Examine analytic transparency, researcher reflexivity, and contextual transferability across qualitative interpretations.",
          contextBrief: "Evaluates qualitative rigor on constructivist terms: reflexive accounting of researcher positionality, clarity of theme development beyond topic summaries, and thick contextual grounding supporting reader transferability.",
          lensEntries: [
            { name: "Reflexivity & Bracketing", description: "Explicit reflection on how researcher standpoint and elicitation shaped data co-construction" },
            { name: "Analytic Depth vs. Topic Summary", description: "Whether themes capture shared latent meaning rather than surface interview questions" },
            { name: "Thick Contextual Grounding", description: "Sufficiency of setting and participant context to judge transferability" },
          ],
        },
      ],
    },
    {
      id: "legal-governance-policy",
      icon: "⚖️",
      name: "Legal, Governance & Policy Analysis",
      discipline: "Law, Regulation & Public Policy",
      summary: "Doctrinal & regulatory 9-slot palette + 2 pre-primed objectives for statutory rules, jurisdictional splits, enforcement, and distributional equity.",
      slots: [
        { num: "1", hex: "#FFD400", name: "Holding & Mandate", label: "Controlling legal holding, statutory command, or primary policy directive" },
        { num: "2", hex: "#F19837", name: "Doctrinal Friction", label: "Circuit splits, constitutional tensions, ambiguity, and competing canons" },
        { num: "3", hex: "#FF6666", name: "Prohibitions & Remedies", label: "Mandatory exclusions, sanctions, injunctive relief, and liability thresholds" },
        { num: "4", hex: "#5FB236", name: "Compliance & Policy Effects", label: "Empirical regulatory outcomes, institutional behavior, and enforcement yield" },
        { num: "5", hex: "#2EA8E5", name: "Doctrinal Test & Standard", label: "Multi-prong legal tests, standards of review, and statutory definitions" },
        { num: "6", hex: "#9956BE", name: "Jurisdiction & Posture", label: "Forum, standing, procedural posture, agency mandate, and evidentiary record" },
        { num: "7", hex: "#E56EEE", name: "Regulatory Gaps & Reform", label: "Statutory loopholes, emerging technology gaps, and de lege ferenda proposals" },
        { num: "8", hex: "#7E8386", name: "Precedent & Legislative History", label: "Foundational cases, treaty lineage, committee reports, and prior rulemaking" },
        { num: "9", hex: "#FFFFFF", name: "Operative Clause", label: "Exact statutory text, treaty article, or contractual provision" },
      ],
      profiles: [
        {
          id: "preset_law_doctrine",
          name: "Doctrinal Architecture & Institutional Authority",
          enabled: true,
          color: "#FFD400",
          objective: "Analyze the controlling legal standard, allocation of institutional competence, and remedial scope across authorities.",
          contextBrief: "Maps how courts, legislatures, and administrative agencies allocate interpretive authority, define multi-factor doctrinal tests, resolve jurisdictional overlaps, and structure enforceable remedies.",
          lensEntries: [
            { name: "Controlling Standard & Elements", description: "Exact legal test, burden allocation, and threshold definitions" },
            { name: "Institutional Competence", description: "Allocation of authority among courts, agencies, states, and private actors" },
            { name: "Enforcement & Remedies", description: "Sanctions, safe harbors, private rights of action, and compliance mechanisms" },
          ],
        },
        {
          id: "preset_law_equity",
          name: "Regulatory Implementation & Distributional Impact",
          enabled: true,
          color: "#FF6666",
          objective: "Examine administrative feasibility, compliance evasion risks, and distributional consequences across affected stakeholders.",
          contextBrief: "Bridges black-letter rules with real-world governance: administrative capacity bottlenecks, strategic regulatory arbitrage, and asymmetric compliance burdens on smaller or marginalized constituencies.",
          lensEntries: [
            { name: "Administrative Feasibility", description: "Agency monitoring capacity, evidentiary burdens, and implementation costs" },
            { name: "Arbitrage & Loophole Risk", description: "Where statutory drafting leaves room for formal compliance that defeats substantive intent" },
            { name: "Distributional & Civic Equity", description: "Differential effects across stakeholders, market entrants, and vulnerable groups" },
          ],
        },
      ],
    },
    {
      id: "cs-ai-hci",
      icon: "💻",
      name: "Computer Science, AI & Human-Computer Interaction (HCI)",
      discipline: "Computing, Machine Learning & Interactive Systems",
      summary: "Systems & HCI 9-slot palette + 2 pre-primed objectives for architectural novelty, ablation rigor, compute trade-offs, and human-AI calibration.",
      slots: [
        { num: "1", hex: "#FFD400", name: "Core Contribution", label: "Primary algorithmic, architectural, or interaction design breakthrough" },
        { num: "2", hex: "#F19837", name: "Failure Modes & Risks", label: "Hallucinations, adversarial fragility, overreliance, and socio-technical trade-offs" },
        { num: "3", hex: "#FF6666", name: "Hard Bounds & Safety", label: "Complexity lower bounds, threat models, privacy invariants, and critical constraints" },
        { num: "4", hex: "#5FB236", name: "Benchmarks & User Outcomes", label: "Quantitative metrics, ablation deltas, latency/throughput, and user study findings" },
        { num: "5", hex: "#2EA8E5", name: "Architecture & Formalism", label: "Model components, objective functions, data structures, and interaction abstractions" },
        { num: "6", hex: "#9956BE", name: "Evaluation & Baselines", label: "Datasets, baseline configurations, hyperparameters, and user-study protocols" },
        { num: "7", hex: "#E56EEE", name: "Scaling & Open Bottlenecks", label: "Out-of-distribution limits, deployment bottlenecks, and open research problems" },
        { num: "8", hex: "#7E8386", name: "Prior Systems & Baselines", label: "Comparative systems, prior SOTA benchmarks, and design lineage" },
        { num: "9", hex: "#FFFFFF", name: "Reproducibility Spec", label: "Exact loss terms, hardware budget, prompt/interface specs, and open-source artifacts" },
      ],
      profiles: [
        {
          id: "preset_cs_architecture",
          name: "Algorithmic Novelty & Ablation Rigor",
          enabled: true,
          color: "#2EA8E5",
          objective: "Separate genuine architectural or algorithmic gains from compute scaling, data leakage, or weak baseline tuning.",
          contextBrief: "Scrutinizes technical attribution: which specific component drives the ablation delta, whether baselines received matched tuning and compute budgets, and how memory, latency, and tail-case behavior scale under realistic workloads.",
          lensEntries: [
            { name: "Component Attribution (Ablations)", description: "Evidence isolating which module or design choice produces the observed gain" },
            { name: "Baseline Parity & Leakage Guards", description: "Fairness of baseline tuning, dataset contamination checks, and variance reporting" },
            { name: "Systems Efficiency & Scaling", description: "Compute, memory, latency, and cost trade-offs as input size or traffic grows" },
          ],
        },
        {
          id: "preset_cs_hci",
          name: "Human-Centered Interaction, Agency & Robustness",
          enabled: true,
          color: "#9956BE",
          objective: "Evaluate how interactive systems shape user mental models, error recovery, calibrated trust, and real-world workflow fit.",
          contextBrief: "Examines human-in-the-loop dynamics: how interface affordances communicate uncertainty, preserve user agency and inspectability, mitigate automation bias, and hold up outside short laboratory sessions.",
          lensEntries: [
            { name: "Mental Models & Inspectability", description: "How clearly users can inspect provenance, system state, and failure boundaries" },
            { name: "Calibrated Reliance & Recovery", description: "Support for detecting system errors and recovering gracefully without workflow lock-in" },
            { name: "Longitudinal Workflow Ecological Fit", description: "Evidence beyond novelty effects in realistic domain tasks" },
          ],
        },
      ],
    },
    {
      id: "biomedical-clinical-evidence",
      icon: "🩺",
      name: "Biomedical & Clinical Evidence Synthesis",
      discipline: "Medicine, Public Health & Translational Science",
      summary: "PICO & GRADE-aligned 9-slot palette + 2 pre-primed objectives for primary clinical endpoints, mechanistic biomarkers, risk of bias, and safety.",
      slots: [
        { num: "1", hex: "#FFD400", name: "Clinical Takeaway", label: "Practice-changing conclusion, guideline implication, or primary trial verdict" },
        { num: "2", hex: "#F19837", name: "Adverse Events & Bias", label: "Toxicity signals, attrition, unblinding, confounding, and risk-of-bias flags" },
        { num: "3", hex: "#FF6666", name: "Contraindications & Safety", label: "Severe adverse events, stopping rules, black-box warnings, and exclusion hazards" },
        { num: "4", hex: "#5FB236", name: "Clinical Endpoints", label: "Primary/secondary efficacy outcomes, hazard/odds ratios, CIs, and NNT/NNH" },
        { num: "5", hex: "#2EA8E5", name: "Mechanism & Biomarkers", label: "Pathophysiology, molecular target engagement, pharmacokinetics, and surrogates" },
        { num: "6", hex: "#9956BE", name: "PICO & Trial Design", label: "Cohort inclusion criteria, randomization, dosing regimen, comparator, and follow-up" },
        { num: "7", hex: "#E56EEE", name: "Translational & Follow-Up Gaps", label: "Long-term durability unknowns, underrepresented cohorts, and next-phase trial needs" },
        { num: "8", hex: "#7E8386", name: "Prior Trials & Standard of Care", label: "Historical standard-of-care benchmarks, prior phase results, and systematic reviews" },
        { num: "9", hex: "#FFFFFF", name: "Protocol & Dosing Threshold", label: "Exact assay cutoff, dosing schedule, staging criteria, or diagnostic threshold" },
      ],
      profiles: [
        {
          id: "preset_biomed_pico",
          name: "PICO Efficacy & Clinical Magnitude",
          enabled: true,
          color: "#5FB236",
          objective: "Evaluate clinical versus statistical significance across PICO elements, comparator fidelity, and prespecified subgroups.",
          contextBrief: "Distinguishes surrogate shifts from patient-centered clinical benefit: whether comparator arms reflect current standard of care, whether absolute risk reductions and confidence intervals cross minimal clinically important differences, and whether subgroup claims are prespecified.",
          lensEntries: [
            { name: "Cohort & Comparator Fidelity", description: "Representativeness of enrolled patients and appropriateness of the control arm" },
            { name: "Clinical Effect Magnitude", description: "Absolute risk difference, confidence interval precision, and patient-relevant endpoints" },
            { name: "Subgroup & Biomarker Stratification", description: "Credibility of responder heterogeneity and target-engagement biomarkers" },
          ],
        },
        {
          id: "preset_biomed_safety",
          name: "Risk of Bias, Safety & Translational Readiness",
          enabled: true,
          color: "#F19837",
          objective: "Assess internal risk of bias (randomization, attrition, selective reporting), adverse-event profile, and real-world care feasibility.",
          contextBrief: "Applies structured critical appraisal: completeness of follow-up, intention-to-treat vs. per-protocol divergence, grade 3+ or delayed adverse events, and practical monitoring requirements in routine clinical settings.",
          lensEntries: [
            { name: "Internal Risk of Bias", description: "Allocation concealment, blinding integrity, missing-data handling, and outcome switching" },
            { name: "Safety & Tolerability Profile", description: "Adverse-event incidence, treatment discontinuation, and dose-limiting toxicities" },
            { name: "Clinical Implementation Feasibility", description: "Diagnostic prerequisites, monitoring burden, and generalizability to routine care" },
          ],
        },
      ],
    },
  ];

  function getBuiltinDisciplinePacks() {
    return BUILTIN_DISCIPLINE_PACKS.map((p) => {
      const slots = p.slots.map((s) => ({
        num: String(s.num),
        id: `slot-${s.num}`,
        enabled: true,
        hex: validHex(s.hex, "#FFD400"),
        name: s.name,
        label: s.label,
      }));
      const profiles = p.profiles.map((pr) => ({
        id: pr.id,
        name: pr.name,
        enabled: true,
        archived: false,
        color: validHex(pr.color, "#FFD400"),
        objective: pr.objective,
        contextBrief: pr.contextBrief,
        lensEntries: pr.lensEntries.map((l) => ({ name: l.name, description: l.description })),
        lenses: pr.lensEntries.map((l) => l.name),
        sources: [],
      }));
      return {
        id: p.id,
        icon: p.icon,
        name: p.name,
        title: p.name,
        discipline: p.discipline,
        summary: p.summary,
        slots,
        taxonomy: {
          source: "preset",
          slots,
        },
        profiles,
        objectives: profiles,
      };
    });
  }

  function getDisciplinePackById(packId) {
    const id = String(packId || "").trim().toLowerCase();
    return getBuiltinDisciplinePacks().find((p) => p.id === id) || null;
  }

  function renderConstellationBentoBannerSVG({ theme = "dark" } = {}) {
    const isLight = theme === "light";
    const bg = isLight ? "#f8fafc" : "#0b101b";
    const cell = isLight ? "#ffffff" : "#111827";
    const cell2 = isLight ? "#f1f5f9" : "#162033";
    const stroke = isLight ? "#cbd5e1" : "#24324a";
    const muted = isLight ? "#64748b" : "#94a3b8";
    const acc = "#8b5cf6";
    const dots = ["#FFD400", "#F19837", "#FF6666", "#5FB236", "#2EA8E5", "#A28AE5", "#E56EEE", "#7E8386", "#E2E8F0"];
    const parts = [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 144 56" width="144" height="56" role="img" aria-label="Taxonomy Constellation graphic">`,
      `<rect x="0.5" y="0.5" width="143" height="55" rx="10" fill="${bg}" stroke="${stroke}" stroke-width="1"/>`,
      `<rect x="6" y="6" width="66" height="44" rx="6" fill="${cell}" stroke="${acc}" stroke-opacity="0.6"/>`,
      `<circle cx="24" cy="24" r="10" fill="none" stroke="#38bdf8" stroke-width="1" stroke-dasharray="2.5 2" opacity="0.55"/>`,
      `<circle cx="54" cy="34" r="10" fill="none" stroke="#34d399" stroke-width="1" stroke-dasharray="2.5 2" opacity="0.55"/>`,
      `<path d="M 24 24 Q 40 10 54 34" fill="none" stroke="#FFD400" stroke-width="1.6" stroke-dasharray="3 2"/>`,
      `<path d="M 24 24 Q 36 42 54 34" fill="none" stroke="#E56EEE" stroke-width="1.2" opacity="0.8"/>`,
      `<circle cx="24" cy="24" r="4.5" fill="${cell2}" stroke="#38bdf8" stroke-width="2"/>`,
      `<circle cx="54" cy="34" r="4.5" fill="${cell2}" stroke="#34d399" stroke-width="2"/>`,
      `<circle cx="38" cy="14" r="2.8" fill="#FFD400"/>`,
      `<circle cx="20" cy="40" r="3.2" fill="${cell2}" stroke="#a855f7" stroke-width="1.6"/>`,
      `<rect x="78" y="6" width="60" height="20" rx="5" fill="${cell2}" stroke="${stroke}"/>`,
      `<rect x="84" y="11" width="22" height="4" rx="2" fill="${acc}"/><rect x="110" y="11" width="22" height="4" rx="2" fill="#38bdf8" opacity="0.7"/>`,
      `<rect x="84" y="18" width="38" height="3.5" rx="1.75" fill="${muted}" opacity="0.6"/>`,
      `<rect x="78" y="30" width="60" height="20" rx="5" fill="${cell}" stroke="${stroke}"/>`,
    ];
    dots.forEach((c, i) => {
      parts.push(`<circle cx="${85 + i * 5.8}" cy="40" r="2.2" fill="${c}"/>`);
    });
    parts.push(`</svg>`);
    return parts.join("");
  }

  // ── ZotFlow Monolithic Multi-Note Detection & Individual .md Extraction ───

  function sanitizeNoteFileSegment(str, maxLen = 58) {
    const cleaned = String(str || "")
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, " ")
      .replace(/[“”"'‘’`]/g, "")
      .replace(/[\\/:*?"<>|#^\[\]]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/^\.+|\.+$/g, "")
      .trim();
    const out = cleaned.slice(0, maxLen).trim().replace(/[.,;:\-–—(\[]+$/, "").trim();
    return out || "Note";
  }

  function decodeHtmlEntitiesFull(str) {
    return unescapeHtml(String(str || ""))
      .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
        const cp = parseInt(hex, 16);
        return Number.isFinite(cp) ? String.fromCodePoint(cp) : "";
      })
      .replace(/&#(\d+);/g, (_, dec) => {
        const cp = parseInt(dec, 10);
        return Number.isFinite(cp) ? String.fromCodePoint(cp) : "";
      })
      .replace(/\u00A0/g, " ");
  }

  function buildZoteroPdfUriFromParts({ pdfAttachmentKey = "", pageLabel = "", annotationKey = "", libPath = "library" } = {}) {
    const att = String(pdfAttachmentKey || "").trim().toUpperCase();
    if (!att) return "";
    const params = [];
    const pg = String(pageLabel || "").trim();
    if (pg) params.push(`page=${encodeURIComponent(pg)}`);
    const ann = String(annotationKey || "").trim().toUpperCase();
    if (ann) params.push(`annotation=${encodeURIComponent(ann)}`);
    return `zotero://open-pdf/${libPath || "library"}/items/${encodeURIComponent(att)}${params.length ? `?${params.join("&")}` : ""}`;
  }

  function scrubZotFlowHtmlToCleanMarkdown(rawBody, { pdfAttachmentKey = "", zoteroParentKey = "", libPath = "library", preferZotFlow = false } = {}) {
    let text = String(rawBody || "").replace(/\r\n?/g, "\n");

    // 1. Remove ZotFlow marker & giant percent-encoded metadata HTML comments completely
    text = text.replace(/<!--\s*ZF_(?:NOTE|ANNO)_(?:BEG|END)_[A-Za-z0-9_-]+\s*-->/gi, "");
    text = text.replace(/<!--\s*ZF_NOTE_META[\s\S]*?-->/gi, "");

    // 2. Drop DarkReader inline-citation superscript chips from NotebookLM pastes (e.g. "2930", "1...", "89")
    text = text.replace(
      /\*{0,2}<span\b[^>]*style=["'][^"']*var\(\s*--darkreader-bg--v3-inline-citation[^"']*["'][^>]*>[\s\S]*?<\/span>\*{0,2}/gi,
      ""
    );

    // 3. Replace Zotero/ZotFlow citation spans with clean compact citation links
    text = text.replace(
      /<span\b[^>]*class=["'][^"']*\bcitation\b[^"']*["'][^>]*>([\s\S]*?)<\/span>(?=\s|$|[.,;:\n<])/gi,
      (full, inner) => {
        const label = decodeHtmlEntitiesFull(stripTags(inner)).replace(/\s+/g, " ").trim();
        if (!label) return "";
        const pgM = /\b(?:pp?\.|page)\s*([0-9]{1,5}|[ivxl]{1,7})\b(?!\.)/i.exec(label);
        const pg = pgM ? normalizeExtractedPageLabel(pgM[1]) : "";
        const pdfUri = buildZoteroPdfUriFromParts({ pdfAttachmentKey, pageLabel: pg, libPath });
        if (pdfUri && !preferZotFlow) return `[${label}](${pdfUri})`;
        const hrefM = /href=["']([^"']+)["']/i.exec(inner);
        if (preferZotFlow && hrefM) return `[${label}](${decodeHtmlEntitiesFull(hrefM[1])})`;
        if (zoteroParentKey) return `[${label}](zotero://select/${libPath || "library"}/items/${encodeURIComponent(zoteroParentKey)})`;
        return label;
      }
    );

    // 4. Unwrap giant <span class="highlight|underline" data-annotation="..."> wrappers
    text = text.replace(
      /<span\b[^>]*class=["'][^"']*\b(?:highlight|underline)\b[^"']*["'][^>]*data-annotation=["']([^"']+)["'][^>]*>([\s\S]*?)<\/span>/gi,
      (_, rawMeta, inner) => {
        let annKey = "";
        let pg = "";
        try {
          const parsed = JSON.parse(decodeURIComponent(rawMeta));
          if (parsed && parsed.annotationKey) annKey = String(parsed.annotationKey);
          if (parsed && parsed.pageLabel) pg = String(parsed.pageLabel);
          else if (parsed?.citationItem?.locator) pg = String(parsed.citationItem.locator);
        } catch (_) {}
        let cleanedInner = inner.replace(
          /<a\b[^>]*class=["'][^"']*\bzotflow-span-link\b[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi,
          "$1"
        );
        const pdfUri = buildZoteroPdfUriFromParts({ pdfAttachmentKey, pageLabel: pg, annotationKey: annKey, libPath });
        const suffix = pdfUri && pg && !/\(p\.\s*\d+\)/i.test(cleanedInner) ? ` [(p. ${pg})](${pdfUri})` : "";
        return `${cleanedInner}${suffix}`;
      }
    );

    // 5. Rewrite any remaining zotflow-span-link anchors cleanly
    text = text.replace(
      /<a\b[^>]*class=["'][^"']*\bzotflow-span-link\b[^"']*["'][^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,
      (_, href, inner) => {
        const plain = decodeHtmlEntitiesFull(stripTags(inner)).trim();
        if (plain.length > 140) return inner; // Never turn an entire multi-sentence passage into a single giant link
        const decHref = decodeHtmlEntitiesFull(href);
        if (!preferZotFlow && /^obsidian:\/\/zotflow\b/i.test(decHref)) {
          const pgM = /\b(?:pp?\.|page)\s*([0-9]{1,5}|[ivxl]{1,7})\b(?!\.)/i.exec(plain);
          const annM = /annotationID%22%3A%22([A-Za-z0-9]+)/i.exec(decHref) || /[?&]key=([A-Za-z0-9]+)/i.exec(decHref);
          const isOpenNote = /[?&]type=open-note\b/i.test(decHref);
          if (isOpenNote && zoteroParentKey) {
            return `[${plain}](zotero://select/${libPath || "library"}/items/${encodeURIComponent(zoteroParentKey)})`;
          }
          const pdfUri = buildZoteroPdfUriFromParts({
            pdfAttachmentKey,
            pageLabel: pgM ? normalizeExtractedPageLabel(pgM[1]) : "",
            annotationKey: annM ? annM[1] : "",
            libPath,
          });
          if (pdfUri) return `[${plain}](${pdfUri})`;
          return plain;
        }
        return `[${plain}](${decHref})`;
      }
    );

    // 6. Strip DarkReader / Zotero dark-mode body-text neutral span wrappers (iterate for nested spans)
    for (let pass = 0; pass < 6; pass++) {
      const before = text;
      // Unwrap neutral gray text (#7e8386 / rgb(126,131,134)) & dark-mode/none/DarkReader background spans
      text = text.replace(
        /<span\b[^>]*style=["']\s*(?:color:\s*(?:#7e8386|rgb\(\s*126\s*,\s*131\s*,\s*134\s*\))|background-color:\s*(?:none|transparent|rgb\(\s*29\s*,\s*31\s*,\s*33\s*\)|#1d1f21|#181a1b|var\(\s*--darkreader[^;"']*))\s*;?\s*["'][^>]*>([\s\S]*?)<\/span>/gi,
        "$1"
      );
      text = text.replace(/<span\b[^>]*class=["']citation-item["'][^>]*>([\s\S]*?)<\/span>/gi, "$1");
      if (text === before) break;
    }

    // 7. Convert basic HTML inline formatting tags & line breaks into crisp Markdown
    text = text.replace(/<br\s*\/?>/gi, "\n");
    text = text.replace(/<(?:strong|b)\b[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, "**$1**");
    text = text.replace(/<(?:em|i)\b[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, "*$1*");
    // Remove empty bold/italic wrappers left behind after stripping DarkReader citation chips
    text = text.replace(/\*{4,}/g, "").replace(/\*\*\s*\*\*/g, "");

    // 8. Rewrite inline markdown links pointing to obsidian://zotflow when ZotFlow isn't preferred
    if (!preferZotFlow) {
      text = text.replace(/\[([^\]]+)\]\((obsidian:\/\/zotflow\?[^)]+)\)/gi, (full, label, uri) => {
        const keyM = /[?&]key=([A-Za-z0-9]+)/i.exec(uri);
        const typeM = /[?&]type=([a-z-]+)/i.exec(uri);
        const type = typeM ? typeM[1].toLowerCase() : "";
        if (type === "open-annotation" && keyM && pdfAttachmentKey) {
          const pgM = /\b(?:pp?\.|page)\s*([0-9]{1,5}|[ivxl]{1,7})\b(?!\.)/i.exec(label);
          return `[${label}](${buildZoteroPdfUriFromParts({
            pdfAttachmentKey,
            pageLabel: pgM ? normalizeExtractedPageLabel(pgM[1]) : "",
            annotationKey: keyM[1],
            libPath,
          })})`;
        }
        if (type === "open-attachment" && keyM) {
          return `[${label}](${buildZoteroPdfUriFromParts({ pdfAttachmentKey: keyM[1], libPath })})`;
        }
        if (type === "open-note" && keyM) {
          return `[${label}](zotero://select/${libPath || "library"}/items/${encodeURIComponent(keyM[1])})`;
        }
        return full;
      });
    }

    // 9. Unescape ZotFlow's backslash-escaped headings/blockquotes (\### -> ###, \> -> >) & HTML entities
    text = decodeHtmlEntitiesFull(text);
    text = text.replace(/^\\(#{1,6}\s+)/gm, "$1");
    text = text.replace(/^\\(>\s*)/gm, "$1");

    // 10. Clean whitespace without stripping intentional markdown indentation
    text = text
      .split("\n")
      .map((ln) => ln.replace(/[ \t]+$/g, ""))
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    return text;
  }

  function deriveBlockTitleFromMarkdown(cleanMd, fallback = "Child Note") {
    const lines = String(cleanMd || "").split("\n");
    for (const raw of lines) {
      const stripped = stripTags(raw)
        .replace(/^#+\s*/, "")
        .replace(/^>+\s*/, "")
        .replace(/\[\(p\.?\s*[0-9ivxlcdm]+\)\]\([^)]+\)/gi, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/[*_`~]+/g, "")
        .replace(/^[“"'\u201C\s]+|[”"'\u201D\s]+$/g, "")
        .replace(/\s+/g, " ")
        .trim();
      if (!stripped || stripped.length < 3) continue;
      if (/^source\s*:/i.test(stripped)) continue;
      if (/^https?:\/\//i.test(stripped)) continue;
      const seg = sanitizeNoteFileSegment(stripped, 56);
      if (seg && seg.length >= 2) return seg;
    }
    return fallback;
  }

  function parseZotFlowIndividualBlocks(rawMarkdown, opts = {}) {
    const src = String(rawMarkdown || "").replace(/\r\n?/g, "\n");
    const { fm } = parseYamlFrontmatter(src);
    const lines = src.split("\n");
    const title = String(fm.title || opts.title || "Untitled").trim();
    const citekey = String(fm.citekey || fm.citationKey || fm.citation_key || opts.citekey || "")
      .replace(/^@/, "")
      .trim();
    const authors = parseAuthorsList(fm.authors || fm.author || fm.creators || fm.creator || opts.authors);
    const year = parseYearLoose(fm.year || fm.date || opts.year || citekey || title);
    const displayAuthorYear = formatDisplayAuthorYear(authors, year, title);
    const zoteroParentKey = String(fm.zotero_key || fm["zotero-key"] || fm.zoteroKey || opts.zoteroParentKey || "")
      .trim()
      .toUpperCase();
    const zotGroupId = String(fm.zotero_group_id || opts.zoteroGroupId || "").trim();
    const libPath = zotGroupId ? `groups/${zotGroupId}` : "library";

    let pdfAttachmentKey = String(fm.pdf_key || opts.pdfAttachmentKey || "").trim().toUpperCase();
    if (!pdfAttachmentKey) {
      const attM = /\[[^\]]*\.pdf[^\]]*\]\(obsidian:\/\/zotflow\?(?:[^)]*&)?type=open-attachment[^)]*&key=([A-Za-z0-9]{8})/i.exec(src);
      if (attM) pdfAttachmentKey = attM[1].toUpperCase();
      else {
        const zotM = /zotero:\/\/open-pdf\/(?:library|groups\/\d+)\/items\/([A-Za-z0-9]{8})/i.exec(src);
        if (zotM) pdfAttachmentKey = zotM[1].toUpperCase();
      }
    }

    const preferZotFlow = Boolean(opts.preferZotFlow);
    const childNotes = [];
    const annotations = [];

    // 1. Parse <!-- ZF_NOTE_BEG_<KEY> --> ... <!-- ZF_NOTE_END_<KEY> --> child notes
    for (let i = 0; i < lines.length; i++) {
      const begM = /^\s*<!--\s*ZF_NOTE_BEG_([A-Za-z0-9_-]+)\s*-->\s*$/i.exec(lines[i]);
      if (!begM) continue;
      const key = begM[1].toUpperCase();
      const startLine = i + 1;
      let endIdx = i + 1;
      const bodyLines = [];
      const endRe = new RegExp(`^\\s*<!--\\s*ZF_NOTE_END_${key}\\s*-->\\s*$`, "i");
      while (endIdx < lines.length) {
        if (endRe.test(lines[endIdx])) break;
        bodyLines.push(lines[endIdx]);
        endIdx++;
      }
      const rawBody = bodyLines.join("\n");
      const cleanMarkdown = scrubZotFlowHtmlToCleanMarkdown(rawBody, {
        pdfAttachmentKey,
        zoteroParentKey,
        libPath,
        preferZotFlow,
      });
      const noteTitle = deriveBlockTitleFromMarkdown(cleanMarkdown, `Child Note ${childNotes.length + 1}`);
      const words = cleanMarkdown.replace(/[#*_`>\[\]()]/g, " ").split(/\s+/).filter(Boolean).length;
      childNotes.push({
        kind: "child-note",
        key,
        title: noteTitle,
        lineStart: startLine,
        lineEnd: Math.min(lines.length, endIdx + 1),
        wordCount: words,
        cleanMarkdown,
        pageLabel: "",
        zoteroSelectUri: `zotero://select/${libPath}/items/${encodeURIComponent(key)}`,
      });
      i = endIdx;
    }

    // 2. Parse > [!zotflow-(highlight|underline|note)-#hex] ... ^<KEY> annotation callouts
    for (let i = 0; i < lines.length; i++) {
      const hdrM = /^>\s*\[!zotflow-(highlight|underline|note)-(#?[0-9a-f]{6})\][+-]?\s*(.*)$/i.exec(lines[i]);
      if (!hdrM) continue;
      const annoKind = hdrM[1].toLowerCase();
      const hex = validHex(hdrM[2], "#FFD400");
      const hdrRest = hdrM[3] || "";
      const loc = extractInlineLocators(hdrRest);
      let annoKey = String(loc.zoteroAnnotationKey || "").toUpperCase();
      const qLines = [];
      const cLines = [];
      const tagsFound = [];
      let j = i + 1;
      while (j < lines.length && (/^>/.test(lines[j]) || /^\^[A-Za-z0-9_-]+\s*$/.test(lines[j]))) {
        const blockIdM = /^\^([A-Za-z0-9_-]+)\s*$/.exec(lines[j]);
        if (blockIdM) {
          if (!annoKey) annoKey = blockIdM[1].toUpperCase();
          j++;
          break;
        }
        if (/^>\s*\[!/.test(lines[j])) break;
        const body = lines[j].replace(/^>\s?/, "");
        if (/^\s*<!--\s*ZF_ANNO_/.test(body)) {
          j++;
          continue;
        }
        if (/^>\s*/.test(body)) {
          const q = body.replace(/^>\s?/, "").trim();
          if (q) qLines.push(q);
        } else if (/^\s*(?:#[A-Za-z0-9_/-]+\s*)+$/.test(body)) {
          tagsFound.push(...body.trim().split(/\s+/));
        } else if (body.trim()) {
          cLines.push(body.trim());
        }
        j++;
      }
      if (!annoKey) annoKey = `A${i + 1}`;
      const quote = decodeHtmlEntitiesFull(qLines.join("\n")).trim();
      const comment = decodeHtmlEntitiesFull(cLines.join("\n")).trim();
      const pageLabel = loc.pageLabel || "";
      const firstTag = tagsFound.length ? tagsFound[0].replace(/^#/, "").replace(/_/g, " ") : "";
      const leadWords = stripTags(quote)
        .replace(/[*_`~#>\[\]()]+/g, " ")
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 6)
        .join(" ");
      const baseTitle = firstTag || leadWords || `Annotation ${annotations.length + 1}`;
      const annoTitle = sanitizeNoteFileSegment(pageLabel ? `p. ${pageLabel} — ${baseTitle}` : baseTitle, 56);
      const zoteroPdfUri =
        loc.zoteroPdfUri ||
        buildZoteroPdfUriFromParts({
          pdfAttachmentKey: loc.zoteroAttachmentKey || pdfAttachmentKey,
          pageLabel,
          annotationKey: annoKey,
          libPath,
        });

      annotations.push({
        kind: "annotation",
        annoKind,
        key: annoKey,
        title: annoTitle,
        hex,
        pageLabel,
        lineStart: i + 1,
        lineEnd: j,
        quote,
        comment,
        tags: tagsFound,
        zotflowUri: loc.zotflowUri || "",
        zoteroPdfUri,
      });
      i = j - 1;
    }

    const isMonolithic = childNotes.length >= 1 || annotations.length >= 4;
    return {
      isMonolithic,
      title,
      citekey,
      authors,
      year,
      displayAuthorYear,
      zoteroParentKey,
      libPath,
      pdfAttachmentKey,
      childNotes,
      annotations,
      allBlocks: [...childNotes, ...annotations],
    };
  }

  function isMonolithicMultiNote(rawMarkdown) {
    const s = String(rawMarkdown || "");
    if (/<!--\s*ZF_NOTE_BEG_[A-Za-z0-9_-]+\s*-->/i.test(s)) return true;
    const annoMatches = s.match(/^>\s*\[!zotflow-(?:highlight|underline|note)-/gim);
    return Array.isArray(annoMatches) && annoMatches.length >= 4;
  }

  function buildExtractedIndividualNote({
    rawMarkdown,
    sourcePath,
    atom = null,
    source = null,
    blockKey = "",
    blockKind = "",
    preferZotFlow = false,
    individualNotesFolder = "_Constellation_Exports/Individual_Notes",
  } = {}) {
    const parsed = parseZotFlowIndividualBlocks(rawMarkdown, {
      title: source?.title,
      citekey: source?.citekey,
      authors: source?.authors,
      year: source?.year,
      zoteroParentKey: source?.zotero?.parentKey,
      pdfAttachmentKey: source?.zotero?.attachmentKey || source?.zotero?.pdfAttachmentKeys?.[0] || "",
      preferZotFlow,
    });
    if (!parsed.isMonolithic || !parsed.allBlocks.length) {
      return { matched: false, parsed };
    }

    let target = null;
    const wantKey = String(blockKey || "").trim().toUpperCase();
    if (wantKey) {
      target = parsed.allBlocks.find(
        (b) => b.key === wantKey && (!blockKind || b.kind === blockKind)
      );
    }
    if (!target && atom?.locator?.lineStart) {
      const ln = Number(atom.locator.lineStart);
      target =
        parsed.childNotes.find((b) => ln >= b.lineStart && ln <= b.lineEnd) ||
        parsed.annotations.find((b) => ln >= b.lineStart && ln <= b.lineEnd) ||
        null;
    }
    if (!target && atom?.locator?.zoteroAnnotationKey) {
      const ak = String(atom.locator.zoteroAnnotationKey).trim().toUpperCase();
      target = parsed.annotations.find((b) => b.key === ak) || null;
    }
    if (!target && atom?.verbatimQuote) {
      const needle = String(atom.verbatimQuote).replace(/\s+/g, " ").trim().slice(0, 42).toLowerCase();
      if (needle.length >= 10) {
        target =
          parsed.childNotes.find((b) => b.cleanMarkdown.replace(/\s+/g, " ").toLowerCase().includes(needle)) ||
          parsed.annotations.find((b) => b.quote.replace(/\s+/g, " ").toLowerCase().includes(needle)) ||
          null;
      }
    }
    if (!target) return { matched: false, parsed };

    const cleanBaseFolder = String(individualNotesFolder || "_Constellation_Exports/Individual_Notes")
      .replace(/^\/+|\/+$/g, "")
      .trim() || "_Constellation_Exports/Individual_Notes";
    const sourceNoExt = String(sourcePath || "").replace(/\.md$/i, "");
    const paperFolder = sanitizeNoteFileSegment(
      parsed.displayAuthorYear || parsed.citekey || sourceNoExt.split("/").pop() || "Paper",
      52
    );
    const fileTitle = sanitizeNoteFileSegment(target.title, 54);
    const fileName = `${fileTitle} [${target.key}].md`;
    const folderPath = `${cleanBaseFolder}/${paperFolder}`;
    const filePath = `${folderPath}/${fileName}`;

    const yamlEscape = (v) => JSON.stringify(String(v || ""));
    const fmLines = [
      "---",
      `title: ${yamlEscape(`${parsed.displayAuthorYear} — ${target.title}`)}`,
      `source_title: ${yamlEscape(parsed.title)}`,
      `citekey: ${yamlEscape(parsed.citekey)}`,
      `year: ${parsed.year ? parsed.year : '""'}`,
      `parent_note: ${yamlEscape(`[[${sourceNoExt}|${parsed.displayAuthorYear}]]`)}`,
      `zotero_key: ${yamlEscape(parsed.zoteroParentKey)}`,
      `zotero_child_key: ${yamlEscape(target.key)}`,
      `note_kind: ${yamlEscape(target.kind === "child-note" ? "zotflow-child-note" : "zotflow-annotation")}`,
      `page: ${yamlEscape(target.pageLabel || atom?.pageLabel || "")}`,
      "constellation_extracted_child: true",
      "---",
    ];

    const navParts = [`[[${sourceNoExt}|Full Source Note]]`];
    if (target.kind === "child-note" && target.zoteroSelectUri) {
      navParts.push(`[📚 Open Note in Zotero](${target.zoteroSelectUri})`);
    } else if (parsed.zoteroParentKey) {
      navParts.push(`[📚 Open in Zotero](zotero://select/${parsed.libPath}/items/${encodeURIComponent(parsed.zoteroParentKey)})`);
    }
    const pdfJump =
      target.zoteroPdfUri ||
      buildZoteroPdfUriFromParts({
        pdfAttachmentKey: parsed.pdfAttachmentKey,
        pageLabel: target.pageLabel || atom?.pageLabel || "",
        annotationKey: target.kind === "annotation" ? target.key : "",
        libPath: parsed.libPath,
      });
    if (pdfJump) {
      navParts.push(`[📄 Open PDF${target.pageLabel || atom?.pageLabel ? ` (p. ${target.pageLabel || atom?.pageLabel})` : ""}](${pdfJump})`);
    }

    const headerCallout = [
      `> [!info] Individual Note — ${parsed.displayAuthorYear}`,
      `> **${parsed.title}**`,
      `> ${navParts.join(" · ")}`,
    ].join("\n");

    let bodyMd = "";
    if (target.kind === "child-note") {
      bodyMd = target.cleanMarkdown || "_Empty child note._";
    } else {
      const slotHex = target.hex || atom?.slotHex || "#FFD400";
      const quoteBlock = target.quote
        .split("\n")
        .map((ln) => `> ${ln}`)
        .join("\n");
      const parts = [
        `# ${target.title}`,
        "",
        `> [!quote] ${target.pageLabel ? `Page ${target.pageLabel} Highlight` : "PDF Highlight"} (${slotHex})`,
        quoteBlock,
      ];
      if (target.comment) {
        parts.push("", "## Annotation Note", "", target.comment);
      }
      if (target.tags && target.tags.length) {
        parts.push("", `**Tags:** ${target.tags.join(" ")}`);
      }
      parts.push("", "## Notes & Synthesis", "");
      bodyMd = parts.join("\n");
    }

    const markdownContent = `${fmLines.join("\n")}\n\n${headerCallout}\n\n${bodyMd}\n`;

    return {
      matched: true,
      parsed,
      block: target,
      folderPath,
      filePath,
      fileName,
      blockKey: target.key,
      blockKind: target.kind,
      blockTitle: target.title,
      markdownContent,
      targetQuote: String(atom?.verbatimQuote || target.quote || "").trim(),
    };
  }

  function buildExtractedAnnotationsDigestNote({
    rawMarkdown,
    sourcePath,
    source = null,
    preferZotFlow = false,
    individualNotesFolder = "_Constellation_Exports/Individual_Notes",
  } = {}) {
    const parsed = parseZotFlowIndividualBlocks(rawMarkdown, {
      title: source?.title,
      citekey: source?.citekey,
      authors: source?.authors,
      year: source?.year,
      zoteroParentKey: source?.zotero?.parentKey,
      pdfAttachmentKey: source?.zotero?.attachmentKey || source?.zotero?.pdfAttachmentKeys?.[0] || "",
      preferZotFlow,
    });
    if (!parsed.annotations.length) return { matched: false, parsed };

    const cleanBaseFolder = String(individualNotesFolder || "_Constellation_Exports/Individual_Notes")
      .replace(/^\/+|\/+$/g, "")
      .trim() || "_Constellation_Exports/Individual_Notes";
    const sourceNoExt = String(sourcePath || "").replace(/\.md$/i, "");
    const paperFolder = sanitizeNoteFileSegment(
      parsed.displayAuthorYear || parsed.citekey || sourceNoExt.split("/").pop() || "Paper",
      52
    );
    const fileName = `PDF Annotations (${parsed.annotations.length}) [ANNOTATIONS].md`;
    const folderPath = `${cleanBaseFolder}/${paperFolder}`;
    const filePath = `${folderPath}/${fileName}`;
    const yamlEscape = (v) => JSON.stringify(String(v || ""));

    const lines = [
      "---",
      `title: ${yamlEscape(`${parsed.displayAuthorYear} — PDF Annotations`)}`,
      `source_title: ${yamlEscape(parsed.title)}`,
      `citekey: ${yamlEscape(parsed.citekey)}`,
      `parent_note: ${yamlEscape(`[[${sourceNoExt}|${parsed.displayAuthorYear}]]`)}`,
      `zotero_key: ${yamlEscape(parsed.zoteroParentKey)}`,
      `note_kind: "zotflow-annotations-digest"`,
      "constellation_extracted_child: true",
      "---",
      "",
      `> [!info] Clean PDF Annotations Digest — ${parsed.displayAuthorYear}`,
      `> **${parsed.title}** · ${parsed.annotations.length} highlights · [[${sourceNoExt}|Full Source Note]]`,
      "",
    ];

    for (const a of parsed.annotations) {
      const link = a.zoteroPdfUri ? ` — [Open PDF${a.pageLabel ? ` p. ${a.pageLabel}` : ""}](${a.zoteroPdfUri})` : "";
      lines.push(`### ${a.title}${link}`);
      lines.push("");
      for (const ql of a.quote.split("\n")) lines.push(`> ${ql}`);
      if (a.comment) lines.push("", `**Note:** ${a.comment}`);
      if (a.tags.length) lines.push("", a.tags.join(" "));
      lines.push("");
    }

    return {
      matched: true,
      parsed,
      folderPath,
      filePath,
      fileName,
      markdownContent: lines.join("\n").trimEnd() + "\n",
    };
  }

  function normalizeMatrixFieldKind(fieldKey, propMap = null) {
    const fk = String(fieldKey || "").trim();
    if (!fk) return "";
    const low = fk.toLowerCase();
    if (low === "readingtier" || low === "reading_tier" || _aaListFmKeys("readingTier", propMap).indexOf(fk) !== -1) {
      return "readingTier";
    }
    if (low === "prismastatus" || low === "prisma_status" || low === "prisma") {
      return "prisma_status";
    }
    if (low === "stance" || _aaListFmKeys("stance", propMap).indexOf(fk) !== -1) {
      return "stance";
    }
    return fk;
  }

  function extractMatrixFieldsFromTags(rawTags) {
    const out = { readingTier: "", prismaStatus: "", stance: "" };
    const list = Array.isArray(rawTags)
      ? rawTags
      : typeof rawTags === "string"
      ? rawTags.split(/[\s,]+/)
      : [];
    for (const entry of list) {
      const raw = String(typeof entry === "string" ? entry : (entry && entry.tag) || "")
        .trim()
        .replace(/^#+/, "")
        .toLowerCase();
      if (!raw) continue;
      if (!out.readingTier && /^(?:reading[-_]?tier|tier)(?:\/|::)(.+)$/.test(raw)) {
        const sub = raw.replace(/^(?:reading[-_]?tier|tier)(?:\/|::)/, "").replace(/[_\s]+/g, "-");
        if (sub === "full-read" || sub === "1-full-read" || sub === "1" || sub === "full") out.readingTier = "1_Full_Read";
        else if (sub === "targeted-skim" || sub === "2-targeted-skim" || sub === "skim" || sub === "2") out.readingTier = "2_Targeted_Skim";
        else if (sub === "parked" || sub === "3-parked" || sub === "3") out.readingTier = "3_Parked";
      } else if (!out.prismaStatus && /^prisma(?:\/|::)(.+)$/.test(raw)) {
        const sub = raw.replace(/^prisma(?:\/|::)/, "").replace(/[_\s]+/g, "-");
        if (sub === "included" || sub === "include") out.prismaStatus = "Included";
        else if (sub === "screening" || sub === "screen") out.prismaStatus = "Screening";
        else if (sub === "excluded" || sub === "exclude") out.prismaStatus = "Excluded";
      } else if (!out.stance && /^stance(?:\/|::)(.+)$/.test(raw)) {
        const sub = raw.replace(/^stance(?:\/|::)/, "").replace(/[_\s]+/g, "-");
        if (sub === "supporting" || sub === "confirming" || sub === "support") out.stance = "Supporting";
        else if (sub === "contrasting" || sub === "discrepant" || sub === "contrast") out.stance = "Contrasting";
        else if (sub === "methodological" || sub === "method" || sub === "methods") out.stance = "Methodological";
        else if (sub === "neutral") out.stance = "Neutral";
      }
    }
    return out;
  }

  function matrixFieldValueToZoteroTag(fieldKey, rawValue, opts = {}) {
    const kind = normalizeMatrixFieldKind(fieldKey, opts && opts.propertyMap ? opts.propertyMap : null);
    const low = String(rawValue || "").trim().toLowerCase();
    if (!low) return "";
    if (kind === "readingTier") {
      if (low.includes("full")) return "#tier/full-read";
      if (low.includes("skim")) return "#tier/targeted-skim";
      if (low.includes("park")) return "#tier/parked";
      return "";
    }
    if (kind === "prisma_status") {
      if (low.includes("includ")) return "#prisma/included";
      if (low.includes("screen")) return "#prisma/screening";
      if (low.includes("exclud")) return "#prisma/excluded";
      return "";
    }
    if (kind === "stance") {
      if (low.includes("support") || low.includes("confirm")) return "#stance/supporting";
      if (low.includes("contrast") || low.includes("discrep")) return "#stance/contrasting";
      if (low.includes("method")) return "#stance/methodological";
      if (low.includes("neutral")) return "#stance/neutral";
      return "";
    }
    return "";
  }

  function isMatrixManagedZoteroTag(rawTag, fieldKey, opts = {}) {
    const kind = normalizeMatrixFieldKind(fieldKey, opts && opts.propertyMap ? opts.propertyMap : null);
    const clean = String(typeof rawTag === "string" ? rawTag : (rawTag && rawTag.tag) || "")
      .trim()
      .replace(/^#+/, "")
      .toLowerCase();
    if (!clean) return false;
    if (kind === "readingTier") return /^(?:reading[-_]?tier|tier)(?:\/|::)/.test(clean);
    if (kind === "prisma_status") return /^prisma(?:\/|::)/.test(clean);
    if (kind === "stance") return /^stance(?:\/|::)/.test(clean);
    return false;
  }

  function resolveMatrixFieldDisplayMeta(fieldKey, rawValue, opts = {}) {
    const v = String(rawValue || "").trim();
    if (!v) return { label: "—", tone: "unset" };
    const low = v.toLowerCase();
    const kind = normalizeMatrixFieldKind(fieldKey, opts && opts.propertyMap ? opts.propertyMap : null);
    if (kind === "readingTier") {
      if (low.includes("full") || low.startsWith("1")) return { label: "Full Read", tone: "emerald" };
      if (low.includes("skim") || low.startsWith("2")) return { label: "Skim", tone: "cyan" };
      if (low.includes("park") || low.startsWith("3")) return { label: "Parked", tone: "slate" };
      return { label: v, tone: "violet" };
    }
    if (kind === "prisma_status") {
      if (low.includes("includ")) return { label: "Included", tone: "emerald" };
      if (low.includes("screen")) return { label: "Screening", tone: "amber" };
      if (low.includes("exclud")) return { label: "Excluded", tone: "crimson" };
      return { label: v, tone: "violet" };
    }
    if (kind === "stance") {
      if (low.includes("support") || low.includes("confirm")) return { label: "Supporting", tone: "emerald" };
      if (low.includes("contrast") || low.includes("discrep")) return { label: "Contrasting", tone: "amber" };
      if (low.includes("method")) return { label: "Methods", tone: "cyan" };
      if (low.includes("neutral")) return { label: "Neutral", tone: "slate" };
      return { label: v, tone: "violet" };
    }
    return { label: v, tone: "violet" };
  }

  function nextMatrixFieldCycleValue(fieldKey, currentValue, opts = {}) {
    const cur = String(currentValue || "").trim();
    const propMap = opts && opts.propertyMap ? opts.propertyMap : null;
    const kind = normalizeMatrixFieldKind(fieldKey, propMap);
    let arr = null;
    if (kind === "readingTier") {
      arr = ["", "1_Full_Read", "2_Targeted_Skim", "3_Parked"];
    } else if (kind === "prisma_status") {
      arr = ["", "Included", "Screening", "Excluded"];
    } else if (kind === "stance") {
      arr = ["", "Supporting", "Contrasting", "Methodological", "Neutral"];
    }
    if (!arr) return cur;
    const idx = arr.findIndex((v) => v.toLowerCase() === cur.toLowerCase());
    return arr[(idx + 1) % arr.length];
  }

  function formatStudyDesignMeta(rawDesign) {
    const clean = String(rawDesign == null ? "" : rawDesign).trim();
    const low = clean.toLowerCase();
    const table = {
      "controlled-experiment": { key: "controlled-experiment", label: "Experiment", fullLabel: "Controlled Experiment", paradigm: "Quantitative", tone: "cyan" },
      "pilot-study": { key: "pilot-study", label: "Pilot Study", fullLabel: "Exploratory Pilot Study", paradigm: "Quantitative", tone: "cyan" },
      "longitudinal-field": { key: "longitudinal-field", label: "Longitudinal", fullLabel: "Longitudinal Field Study", paradigm: "Quantitative", tone: "cyan" },
      survey: { key: "survey", label: "Survey", fullLabel: "Survey / Questionnaire", paradigm: "Quantitative", tone: "cyan" },
      "benchmark-audit": { key: "benchmark-audit", label: "Benchmark", fullLabel: "Benchmark / Empirical Audit", paradigm: "Quantitative", tone: "cyan" },
      "quantitative-empirical": { key: "quantitative-empirical", label: "Quantitative", fullLabel: "Quantitative Empirical", paradigm: "Quantitative", tone: "cyan" },
      phenomenology: { key: "phenomenology", label: "Phenomenology", fullLabel: "Phenomenological Inquiry", paradigm: "Qualitative", tone: "fuchsia" },
      ethnography: { key: "ethnography", label: "Ethnography", fullLabel: "Ethnographic Fieldwork", paradigm: "Qualitative", tone: "fuchsia" },
      "grounded-theory": { key: "grounded-theory", label: "Grounded Theory", fullLabel: "Grounded Theory", paradigm: "Qualitative", tone: "fuchsia" },
      "case-study": { key: "case-study", label: "Case Study", fullLabel: "Qualitative Case Study", paradigm: "Qualitative", tone: "fuchsia" },
      "qualitative-interview": { key: "qualitative-interview", label: "Qualitative", fullLabel: "Qualitative Interview / RTA", paradigm: "Qualitative", tone: "fuchsia" },
      "mixed-methods": { key: "mixed-methods", label: "Mixed Methods", fullLabel: "Mixed-Methods Design", paradigm: "Mixed", tone: "emerald" },
      "meta-analysis": { key: "meta-analysis", label: "Meta-Analysis", fullLabel: "Quantitative Meta-Analysis", paradigm: "Synthesis", tone: "amber" },
      "systematic-review": { key: "systematic-review", label: "Syst. Review", fullLabel: "Systematic / Scoping Review", paradigm: "Synthesis", tone: "amber" },
      "conceptual-theoretical": { key: "conceptual-theoretical", label: "Theoretical", fullLabel: "Conceptual / Theoretical", paradigm: "Theoretical", tone: "violet" },
    };
    if (!low || low === "unknown" || low === "none" || low === "null") {
      return { key: "unclassified", label: "Unclassified", fullLabel: "Unclassified / General Note", paradigm: "Unclassified", tone: "slate", isEmpty: true };
    }
    if (table[low]) return Object.assign({ isEmpty: false }, table[low]);
    const pretty = clean
      .replace(/[_-]+/g, " ")
      .replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
    return {
      key: low,
      label: pretty.length > 16 ? pretty.slice(0, 15) + "…" : pretty,
      fullLabel: pretty,
      paradigm: "Custom",
      tone: "violet",
      isEmpty: false,
    };
  }

  function buildBasesSynthesisMatrixModel(rows = [], opts = {}) {
    const validModes = new Set(["slots", "objectives", "properties", "gaps", "methodology"]);
    const mode = validModes.has(opts.columnMode) ? opts.columnMode : "slots";
    const rowFilter = String(opts.rowFilter || "all").trim().toLowerCase();
    const sortMode = String(opts.sortMode || (mode === "gaps" ? "gaps" : mode === "methodology" ? "design" : "default")).trim().toLowerCase();
    const slotList = Array.isArray(opts.slots) && opts.slots.length ? opts.slots : DEFAULT_SLOTS;
    const objList = Array.isArray(opts.objectives) ? opts.objectives : [];
    const propMap = opts && opts.propertyMap ? opts.propertyMap : null;
    const inferredMap = (opts && opts.inferredMap && typeof opts.inferredMap === "object") ? opts.inferredMap : {};
    const slotByNum = new Map(slotList.map((sl) => [String(sl.num), sl]));

    const kCluster = _aaResolveFmKey("cluster", propMap);
    const kDesign = _aaResolveFmKey("studyDesign", propMap);
    const kSampleN = _aaResolveFmKey("sampleN", propMap);
    const kGaps = _aaResolveFmKey("openGaps", propMap);
    const kMaverick = _aaResolveFmKey("maverick", propMap);
    const kAudit = _aaResolveFmKey("auditStatus", propMap);

    let columns = [];
    if (mode === "slots") {
      columns = slotList.map((sl) => ({
        key: String(sl.num),
        label: `S${sl.num}`,
        fullLabel: sl.name || `Slot ${sl.num}`,
        hex: sl.hex || "#94a3b8",
        kind: "slot",
      }));
    } else if (mode === "objectives") {
      columns = objList.map((ob, i) => ({
        key: String(ob.id || `obj-${i}`),
        label: String(ob.shortName || ob.name || `Obj ${i + 1}`).slice(0, 14),
        fullLabel: ob.name || `Objective ${i + 1}`,
        hex: ob.color || "#38bdf8",
        keywords: Array.isArray(ob.keywords) ? ob.keywords.map((k) => String(k || "").toLowerCase()).filter(Boolean) : [],
        kind: "objective",
      }));
    } else if (mode === "gaps") {
      const s7 = slotByNum.get("7") || { hex: "#E56EEE", name: "Knowledge Gaps" };
      columns = [
        { key: "frontier_signal", label: "Signal", fullLabel: "Frontier & Outlier Signal", kind: "gap_signal" },
        { key: kCluster, fieldId: "cluster", label: "Cluster", fullLabel: "Thematic Cluster", kind: "prop_cluster" },
        { key: kGaps, fieldId: "openGaps", label: "Gaps (S7)", fullLabel: s7.name || "Open Knowledge Gaps", hex: s7.hex || "#E56EEE", kind: "gap_count" },
        { key: "gap_excerpt", label: "Primary Unresolved Gap / Tension Excerpt", fullLabel: "Verbatim Slot-7 Gap or Dissenting Passage", hex: s7.hex || "#E56EEE", kind: "gap_excerpt" },
        { key: kAudit, fieldId: "auditStatus", label: "L4 Audit", fullLabel: "Layer 4 Citation Provenance", kind: "prop_audit" },
      ];
    } else if (mode === "methodology") {
      const s6 = slotByNum.get("6") || { hex: "#9956BE", name: "Methods & Design" };
      const s4 = slotByNum.get("4") || { hex: "#5FB236", name: "Empirical Findings" };
      const s2 = slotByNum.get("2") || { hex: "#F19837", name: "Limitations & Tensions" };
      columns = [
        { key: kDesign, fieldId: "studyDesign", label: "Study Design", fullLabel: "Methodological Design Class", kind: "prop_design" },
        { key: kSampleN, fieldId: "sampleN", label: "Sample N", fullLabel: "Participant / Corpus Sample Size (N)", kind: "prop_sample" },
        { key: "meth_s6", slotKey: "6", label: "Methods (S6)", fullLabel: s6.name || "Methods & Procedures (Slot 6)", hex: s6.hex || "#9956BE", kind: "slot_ref" },
        { key: "find_s4", slotKey: "4", label: "Findings (S4)", fullLabel: s4.name || "Results & Assertions (Slot 4)", hex: s4.hex || "#5FB236", kind: "slot_ref" },
        { key: "lim_s23", slotKeys: ["2", "3"], label: "Cautions (S2/3)", fullLabel: s2.name || "Tensions, Limits & Cautions (Slots 2–3)", hex: s2.hex || "#F19837", kind: "slot_multi" },
        { key: kCluster, fieldId: "cluster", label: "Cluster", fullLabel: "Thematic Cluster", kind: "prop_cluster" },
        { key: kAudit, fieldId: "auditStatus", label: "L4 Audit", fullLabel: "Layer 4 Citation Provenance", kind: "prop_audit" },
      ];
    } else {
      columns = [
        { key: kCluster, fieldId: "cluster", label: "Cluster", fullLabel: "Louvain Thematic Cluster", kind: "prop" },
        { key: kDesign, fieldId: "studyDesign", label: "Design", fullLabel: "Methodological Study Design", kind: "prop" },
        { key: kSampleN, fieldId: "sampleN", label: "N", fullLabel: "Sample Size (N)", kind: "prop" },
        { key: kGaps, fieldId: "openGaps", label: "Gaps", fullLabel: "Open Knowledge Gaps (Slot 7)", hex: (slotByNum.get("7") && slotByNum.get("7").hex) || "#E56EEE", kind: "prop" },
        { key: kMaverick, fieldId: "maverick", label: "Mav", fullLabel: "Structural Maverick Bridge Outlier", kind: "prop" },
        { key: kAudit, fieldId: "auditStatus", label: "Audit", fullLabel: "Layer 4 Citation Provenance", kind: "prop" },
      ];
    }

    let totalCoded = 0;
    let codedSourcesCount = 0;
    let uncodedNotesCount = 0;
    let retractedCount = 0;
    let warnCount = 0;
    let passCount = 0;
    let supportingCount = 0;
    let contrastingCount = 0;
    let frontierCount = 0;
    let maverickCount = 0;
    let openGapTotal = 0;
    let hydratedCount = 0;
    let maxCellCount = 1;
    const clusterSet = new Set();
    const slotTotals = {};
    const designCounts = {};
    for (const sl of slotList) slotTotals[String(sl.num)] = 0;

    const allNormRows = (Array.isArray(rows) ? rows : []).map((r) => {
      const fm = (r && r.frontmatter) || {};
      const counts = (r && r.slotCounts) || {};
      const quotes = (r && r.slotQuotes) || {};
      const filePath = (r && r.filePath) || "";
      const inf = (filePath && inferredMap[filePath]) || (r && r.inferredProps) || {};

      // Always compute true total coded atoms across all slots regardless of active columnMode
      let rowSlotTotal = 0;
      for (const [sKey, rawCnt] of Object.entries(counts)) {
        const nCnt = Number(rawCnt || 0);
        if (nCnt > 0) {
          rowSlotTotal += nCnt;
          if (Object.prototype.hasOwnProperty.call(slotTotals, String(sKey))) {
            slotTotals[String(sKey)] += nCnt;
          } else {
            slotTotals[String(sKey)] = (slotTotals[String(sKey)] || 0) + nCnt;
          }
        }
      }
      totalCoded += rowSlotTotal;

      // Resolve frontmatter + live offline Constellation inference fallback
      const fmCluster = _aaReadFm(fm, "cluster", propMap);
      const fmDesign = _aaReadFm(fm, "studyDesign", propMap);
      const fmSampleN = _aaReadFm(fm, "sampleN", propMap);
      const fmGaps = _aaReadFm(fm, "openGaps", propMap);
      const fmMaverick = _aaReadFm(fm, "maverick", propMap);
      const hasHydratedFm = Boolean(
        (fmCluster != null && String(fmCluster).trim() !== "") ||
        (fmDesign != null && String(fmDesign).trim() !== "")
      );
      if (hasHydratedFm) hydratedCount++;

      const resolvedCluster = (fmCluster != null && String(fmCluster).trim() !== "")
        ? String(fmCluster).trim()
        : String(inf[kCluster] || inf.cluster || "").trim();
      const clusterInferred = !(fmCluster != null && String(fmCluster).trim() !== "") && Boolean(resolvedCluster);
      if (resolvedCluster) clusterSet.add(resolvedCluster);

      const resolvedDesignRaw = (fmDesign != null && String(fmDesign).trim() !== "")
        ? String(fmDesign).trim()
        : String(inf[kDesign] || inf.studyDesign || (r && r.inferredDesign) || "").trim();
      const designInferred = !(fmDesign != null && String(fmDesign).trim() !== "") && Boolean(resolvedDesignRaw && resolvedDesignRaw !== "unknown");
      const designMeta = formatStudyDesignMeta(resolvedDesignRaw);
      if (!designMeta.isEmpty || rowSlotTotal > 0) {
        const dBucket = designMeta.key;
        designCounts[dBucket] = (designCounts[dBucket] || 0) + 1;
      }

      const resolvedSampleN = (fmSampleN != null && String(fmSampleN).trim() !== "")
        ? String(fmSampleN).trim()
        : (inf[kSampleN] != null && String(inf[kSampleN]).trim() !== "" ? String(inf[kSampleN]).trim() : "");
      const sampleInferred = !(fmSampleN != null && String(fmSampleN).trim() !== "") && Boolean(resolvedSampleN);

      const s7Quotes = Array.isArray(quotes["7"]) ? quotes["7"] : [];
      const s23Quotes = [...(Array.isArray(quotes["2"]) ? quotes["2"] : []), ...(Array.isArray(quotes["3"]) ? quotes["3"] : [])];
      const fmGapsNum = fmGaps != null && String(fmGaps).trim() !== "" ? Number(fmGaps) : NaN;
      const infGapsNum = inf[kGaps] != null && String(inf[kGaps]).trim() !== "" ? Number(inf[kGaps]) : NaN;
      const resolvedGapsNum = Number.isFinite(fmGapsNum)
        ? fmGapsNum
        : Number.isFinite(infGapsNum)
        ? Math.max(infGapsNum, s7Quotes.length)
        : s7Quotes.length;
      const gapsInferred = !Number.isFinite(fmGapsNum) && resolvedGapsNum > 0;
      openGapTotal += resolvedGapsNum;

      const resolvedMaverick = (fmMaverick === true || String(fmMaverick).toLowerCase() === "true")
        ? true
        : Boolean(inf[kMaverick] === true || inf.maverick === true);
      const maverickInferred = !(fmMaverick === true || String(fmMaverick).toLowerCase() === "true") && resolvedMaverick;
      if (resolvedMaverick) maverickCount++;

      const auditRaw = String((r && r.auditHealth) || _aaReadFm(fm, "auditStatus", propMap) || "").toLowerCase();
      const audit = auditRaw === "healthy" && !(r && r.auditHealth) && !_aaReadFm(fm, "auditStatus", propMap) ? "" : auditRaw;
      if (audit === "retracted") retractedCount++;
      else if (audit === "concern" || audit === "erratum" || audit === "preprint-upgraded" || audit === "warn") warnCount++;
      else if (audit === "pass" || audit === "healthy") passCount++;

      const tagFallback = extractMatrixFieldsFromTags((r && Array.isArray(r.tags) && r.tags.length ? r.tags : fm.tags) || []);
      const citekey = (r && r.citekey) || String(_aaReadFm(fm, "citekey", propMap) || "");
      const readingTier = String((r && r.readingTier) || _aaReadFm(fm, "readingTier", propMap) || tagFallback.readingTier || "");
      const prismaStatus = String((r && r.prismaStatus) || fm.prisma_status || tagFallback.prismaStatus || "");
      const stance = String((r && r.stance) || _aaReadFm(fm, "stance", propMap) || tagFallback.stance || "");
      const stanceLow = stance.toLowerCase();
      if (stanceLow === "supporting" || stanceLow === "confirming") supportingCount++;
      else if (stanceLow === "contrasting" || stanceLow === "discrepant") contrastingCount++;

      const isLiteratureOrCoded = Boolean(
        rowSlotTotal > 0 ||
        citekey ||
        readingTier ||
        prismaStatus ||
        stance ||
        hasHydratedFm
      );
      if (rowSlotTotal > 0) codedSourcesCount++;
      else uncodedNotesCount++;

      const isGapOrMaverick = Boolean(
        resolvedGapsNum > 0 ||
        resolvedMaverick ||
        stanceLow === "contrasting" ||
        stanceLow === "discrepant" ||
        audit === "retracted" ||
        audit === "warn" ||
        audit === "concern"
      );
      if (isGapOrMaverick) frontierCount++;

      const slotSpectrum = [];
      if (rowSlotTotal > 0) {
        for (const sl of slotList) {
          const sk = String(sl.num);
          const sc = Number(counts[sk] || 0);
          if (sc > 0) {
            slotSpectrum.push({
              slotNum: sk,
              label: sl.name || `Slot ${sk}`,
              hex: sl.hex || "#a78bfa",
              count: sc,
              pct: Math.max(6, Math.round((sc / rowSlotTotal) * 1000) / 10),
            });
          }
        }
      }

      const cells = {};
      for (const col of columns) {
        if (col.kind === "slot") {
          const cnt = Number(counts[col.key] || 0);
          if (cnt > maxCellCount) maxCellCount = cnt;
          cells[col.key] = { count: cnt, quotes: Array.isArray(quotes[col.key]) ? quotes[col.key] : [] };
        } else if (col.kind === "slot_ref") {
          const sk = String(col.slotKey || "6");
          const cnt = Number(counts[sk] || 0);
          if (cnt > maxCellCount) maxCellCount = cnt;
          cells[col.key] = { count: cnt, quotes: Array.isArray(quotes[sk]) ? quotes[sk] : [] };
        } else if (col.kind === "slot_multi") {
          const sks = Array.isArray(col.slotKeys) ? col.slotKeys : ["2", "3"];
          let cnt = 0;
          const mQuotes = [];
          for (const sk of sks) {
            cnt += Number(counts[sk] || 0);
            if (Array.isArray(quotes[sk])) mQuotes.push(...quotes[sk]);
          }
          if (cnt > maxCellCount) maxCellCount = cnt;
          cells[col.key] = { count: cnt, quotes: mQuotes };
        } else if (col.kind === "objective") {
          const kws = col.keywords || [];
          const allText = String(r.searchText || r.title || "").toLowerCase();
          const matchedQuotes = [];
          for (const qArr of Object.values(quotes)) {
            if (!Array.isArray(qArr)) continue;
            for (const q of qArr) {
              const qt = String(q.quote || q.text || "").toLowerCase();
              if (!kws.length || kws.some((kw) => qt.includes(kw))) {
                matchedQuotes.push(q);
              }
            }
          }
          if (!matchedQuotes.length && kws.length && kws.some((kw) => allText.includes(kw))) {
            cells[col.key] = { count: 1, quotes: [] };
          } else {
            const cnt = kws.length ? matchedQuotes.length : 0;
            if (cnt > maxCellCount) maxCellCount = cnt;
            cells[col.key] = { count: cnt, quotes: matchedQuotes };
          }
        } else if (col.kind === "gap_signal") {
          const badges = [];
          if (resolvedMaverick) badges.push({ label: "Maverick", tone: "violet", icon: "star" });
          if (resolvedGapsNum > 0) badges.push({ label: `${resolvedGapsNum} Gap${resolvedGapsNum === 1 ? "" : "s"}`, tone: "fuchsia", icon: "sparkles" });
          if (stanceLow === "contrasting" || stanceLow === "discrepant") badges.push({ label: "Contrasting", tone: "amber", icon: "zap" });
          if (audit === "retracted" || audit === "warn" || audit === "concern") badges.push({ label: audit === "retracted" ? "Retracted" : "L4 Review", tone: "crimson", icon: "alert" });
          cells[col.key] = { badges };
        } else if (col.kind === "gap_count") {
          if (resolvedGapsNum > maxCellCount) maxCellCount = resolvedGapsNum;
          cells[col.key] = { count: resolvedGapsNum, quotes: s7Quotes.length ? s7Quotes : s23Quotes, inferred: gapsInferred };
        } else if (col.kind === "gap_excerpt") {
          const leadPool = s7Quotes.length ? s7Quotes : s23Quotes;
          const leadQuote = leadPool[0] ? String(leadPool[0].text || leadPool[0].quote || "").trim() : "";
          cells[col.key] = {
            excerpt: leadQuote,
            pageLabel: (leadPool[0] && leadPool[0].pageLabel) || "",
            quotes: leadPool,
            isTensionFallback: !s7Quotes.length && s23Quotes.length > 0,
          };
        } else if (col.kind === "prop_cluster") {
          cells[col.key] = { value: resolvedCluster, inferred: clusterInferred };
        } else if (col.kind === "prop_design") {
          cells[col.key] = { value: designMeta.isEmpty ? "" : designMeta.label, fullLabel: designMeta.fullLabel, tone: designMeta.tone, designKey: designMeta.key, inferred: designInferred };
        } else if (col.kind === "prop_sample") {
          cells[col.key] = { value: resolvedSampleN, inferred: sampleInferred };
        } else if (col.kind === "prop_audit") {
          cells[col.key] = { value: audit };
        } else {
          // Standard `properties` mode — keep exact `value` compatibility (prefer frontmatter, fall back to live inference)
          if (col.fieldId === "cluster") {
            cells[col.key] = { value: resolvedCluster, inferred: clusterInferred, propKind: "cluster" };
          } else if (col.fieldId === "studyDesign") {
            const rawFmD = fmDesign != null && String(fmDesign).trim() !== "" ? String(fmDesign).trim() : "";
            const dispVal = rawFmD || (designMeta.isEmpty ? "" : designMeta.label);
            cells[col.key] = {
              value: dispVal,
              displayLabel: designMeta.isEmpty ? rawFmD : designMeta.label,
              fullLabel: designMeta.fullLabel,
              tone: designMeta.tone,
              inferred: designInferred,
              propKind: "studyDesign",
            };
          } else if (col.fieldId === "sampleN") {
            cells[col.key] = { value: resolvedSampleN, inferred: sampleInferred, propKind: "sampleN" };
          } else if (col.fieldId === "openGaps") {
            const gapStr = resolvedGapsNum > 0 ? String(resolvedGapsNum) : (fmGaps != null && String(fmGaps).trim() !== "" ? String(fmGaps) : "");
            cells[col.key] = { value: gapStr, count: resolvedGapsNum, quotes: s7Quotes, inferred: gapsInferred, propKind: "openGaps" };
          } else if (col.fieldId === "maverick") {
            const mavStr = resolvedMaverick ? "true" : (fmMaverick === false || String(fmMaverick).toLowerCase() === "false" ? "false" : "");
            cells[col.key] = { value: mavStr, isMaverick: resolvedMaverick, inferred: maverickInferred, propKind: "maverick" };
          } else if (col.fieldId === "auditStatus") {
            cells[col.key] = { value: audit, propKind: "auditStatus" };
          } else {
            const rawPropVal = col.fieldId ? _aaReadFm(fm, col.fieldId, propMap) : fm[col.key];
            cells[col.key] = { value: rawPropVal == null ? "" : String(rawPropVal) };
          }
        }
      }

      return {
        sourceId: (r && r.sourceId) || "",
        filePath,
        title: (r && r.title) || filePath || "Untitled",
        displayAuthorYear: (r && r.displayAuthorYear) || "",
        venue: (r && r.venue) || "",
        citekey,
        year: (r && r.year) || fm.year || "",
        zotero: (r && r.zotero) || null,
        obsidian: (r && r.obsidian) || null,
        tags: Array.isArray(r && r.tags) ? r.tags : [],
        readingTier,
        prismaStatus,
        stance,
        cluster: resolvedCluster,
        clusterInferred,
        studyDesign: designMeta.label,
        studyDesignKey: designMeta.key,
        studyDesignFull: designMeta.fullLabel,
        studyDesignTone: designMeta.tone,
        studyDesignEmpty: designMeta.isEmpty,
        sampleN: resolvedSampleN,
        openGaps: resolvedGapsNum,
        gapQuotes: s7Quotes.length ? s7Quotes : s23Quotes,
        isMaverick: resolvedMaverick,
        auditHealth: audit,
        totalCoded: rowSlotTotal,
        isLiteratureOrCoded,
        isGapOrMaverick,
        hasHydratedFm,
        slotSpectrum,
        cells,
      };
    });

    // Apply rowFilter
    let filteredRows = allNormRows;
    if (rowFilter === "coded") {
      filteredRows = allNormRows.filter((r) => r.totalCoded > 0);
    } else if (rowFilter === "gaps_mavericks") {
      filteredRows = allNormRows.filter((r) => r.isGapOrMaverick);
    } else if (rowFilter === "stance") {
      filteredRows = allNormRows.filter((r) => Boolean(r.stance));
    } else if (rowFilter === "audited") {
      filteredRows = allNormRows.filter((r) => Boolean(r.auditHealth));
    } else if (rowFilter.startsWith("slot:")) {
      const wantSlot = rowFilter.slice(5);
      filteredRows = allNormRows.filter((r) => r.slotSpectrum.some((s) => s.slotNum === wantSlot));
    } else if (rowFilter.startsWith("design:")) {
      const wantDesign = rowFilter.slice(7);
      filteredRows = allNormRows.filter((r) => r.studyDesignKey === wantDesign);
    }

    // Apply sortMode (leave "default" preserving Base order unless sorting by gaps / design / coded)
    if (sortMode === "gaps") {
      filteredRows = [...filteredRows].sort((a, b) => {
        if (Number(b.isMaverick) !== Number(a.isMaverick)) return Number(b.isMaverick) - Number(a.isMaverick);
        if (b.openGaps !== a.openGaps) return b.openGaps - a.openGaps;
        return b.totalCoded - a.totalCoded;
      });
    } else if (sortMode === "design") {
      filteredRows = [...filteredRows].sort((a, b) => {
        if (a.studyDesignEmpty !== b.studyDesignEmpty) return a.studyDesignEmpty ? 1 : -1;
        if (a.studyDesign !== b.studyDesign) return a.studyDesign.localeCompare(b.studyDesign);
        const nA = Number(String(a.sampleN || "").replace(/[^\d.]/g, "")) || 0;
        const nB = Number(String(b.sampleN || "").replace(/[^\d.]/g, "")) || 0;
        if (nB !== nA) return nB - nA;
        return b.totalCoded - a.totalCoded;
      });
    } else if (sortMode === "coded") {
      filteredRows = [...filteredRows].sort((a, b) => b.totalCoded - a.totalCoded || String(a.title || "").localeCompare(String(b.title || "")));
    } else if (sortMode === "year_desc") {
      filteredRows = [...filteredRows].sort((a, b) => (Number(b.year) || 0) - (Number(a.year) || 0) || b.totalCoded - a.totalCoded);
    } else if (sortMode === "year_asc") {
      filteredRows = [...filteredRows].sort((a, b) => ((Number(a.year) || 9999) - (Number(b.year) || 9999)) || b.totalCoded - a.totalCoded);
    } else if (sortMode === "title") {
      filteredRows = [...filteredRows].sort((a, b) => String(a.title || "").localeCompare(String(b.title || "")));
    }

    return {
      columnMode: mode,
      rowFilter,
      sortMode,
      columns,
      rows: filteredRows,
      allRowsCount: allNormRows.length,
      summary: {
        totalPapers: allNormRows.length,
        visibleCount: filteredRows.length,
        codedSourcesCount,
        uncodedNotesCount,
        totalCoded,
        clusterCount: clusterSet.size,
        supportingCount,
        contrastingCount,
        frontierCount,
        maverickCount,
        openGapTotal,
        hydratedCount,
        retractedCount,
        warnCount,
        passCount,
        maxCellCount,
        slotTotals,
        designCounts,
      },
    };
  }

  function renderSynthesisMatrixReadinessGaugeSVG(summary = {}, opts = {}) {
    const isLight = opts && opts.theme === "light";
    const total = Math.max(0, Number(summary.totalPapers || 0));
    const coded = Math.max(0, Number(summary.codedSourcesCount || 0));
    const pct = total > 0 ? Math.min(100, Math.max(0, Math.round((coded / total) * 100))) : 0;
    const trackStroke = isLight ? "#cbd5e1" : "#1e293b";
    const arcColor =
      pct >= 75
        ? isLight ? "#059669" : "#34d399"
        : pct >= 40
        ? isLight ? "#6d28d9" : "#a78bfa"
        : isLight ? "#d97706" : "#fbbf24";
    const valColor = isLight ? "#0f172a" : "#f8fafc";
    const subColor = isLight ? "#475569" : "#94a3b8";

    const cx = 56;
    const cy = 50;
    const r = 37;
    const startAng = Math.PI;
    const endAng = Math.PI + (pct / 100) * Math.PI;
    const x1 = cx + r * Math.cos(startAng);
    const y1 = cy + r * Math.sin(startAng);
    const x2 = cx + r * Math.cos(endAng);
    const y2 = cy + r * Math.sin(endAng);
    const activeArc =
      pct <= 0
        ? ""
        : `<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${arcColor}" stroke-width="6.5" stroke-linecap="round"/>`;
    const needleAng = startAng + (pct / 100) * Math.PI;
    const nx = cx + (r - 8) * Math.cos(needleAng);
    const ny = cy + (r - 8) * Math.sin(needleAng);

    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 68" width="112" height="68" role="img" aria-label="Synthesis Matrix Coverage ${pct}%">`,
      `<path d="M ${(cx - r).toFixed(1)} ${cy} A ${r} ${r} 0 0 1 ${(cx + r).toFixed(1)} ${cy}" fill="none" stroke="${trackStroke}" stroke-width="6.5" stroke-linecap="round"/>`,
      activeArc,
      `<line x1="${cx}" y1="${cy}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="${arcColor}" stroke-width="1.8" stroke-linecap="round" opacity="0.85"/>`,
      `<circle cx="${cx}" cy="${cy}" r="3.2" fill="${arcColor}"/>`,
      `<text x="${cx}" y="42" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="14.5" font-weight="800" fill="${valColor}">${pct}%</text>`,
      `<text x="${cx}" y="62" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="7.8" font-weight="800" letter-spacing="0.08em" fill="${subColor}">CODED COVERAGE</text>`,
      `</svg>`,
    ].join("");
  }

  function buildSynthesisMatrixRowsFromCorpus(corpus, offlineGraph, opts = {}) {
    const safeCorpus = corpus && typeof corpus === "object" ? corpus : { sources: [], atoms: [] };
    const sources = Array.isArray(safeCorpus.sources) ? safeCorpus.sources : [];
    const atoms = Array.isArray(safeCorpus.atoms) ? safeCorpus.atoms : [];
    const graph = offlineGraph && typeof offlineGraph === "object" ? offlineGraph : {};
    const propMap = opts && opts.propertyMap ? opts.propertyMap : null;
    const fieldOverrides = (opts && opts.fieldOverrides && typeof opts.fieldOverrides === "object") ? opts.fieldOverrides : {};
    const auditByKey = (opts && opts.auditByKey && typeof opts.auditByKey === "object") ? opts.auditByKey : {};
    const searchQuery = String((opts && opts.searchQuery) || "").trim().toLowerCase();

    const kCluster = _aaResolveFmKey("cluster", propMap);
    const kDesign = _aaResolveFmKey("studyDesign", propMap);
    const kSampleN = _aaResolveFmKey("sampleN", propMap);
    const kGaps = _aaResolveFmKey("openGaps", propMap);
    const kMaverick = _aaResolveFmKey("maverick", propMap);

    const clusterById = new Map();
    for (const c of graph.communities || []) {
      const label = c.label || c.clusterId || c.id || "";
      for (const sid of c.memberSourceIds || c.sourceIds || []) {
        if (sid) clusterById.set(sid, label);
      }
    }
    const maverickSet = new Set(
      (graph.mavericks || []).map((m) => (typeof m === "string" ? m : m && m.sourceId)).filter(Boolean)
    );
    const openGapCount = new Map();
    for (const g of graph.openFrontiers || []) {
      const sid = g && (g.sourceId || g.gapSourceId);
      if (sid) openGapCount.set(sid, (openGapCount.get(sid) || 0) + 1);
    }
    for (const g of graph.gapMatches || []) {
      if (g && g.status === "persistent-open-frontier" && g.gapSourceId && !openGapCount.has(g.gapSourceId)) {
        openGapCount.set(g.gapSourceId, 1);
      }
    }

    const atomsBySource = new Map();
    for (const a of atoms) {
      if (!a || !a.sourceId) continue;
      if (!atomsBySource.has(a.sourceId)) atomsBySource.set(a.sourceId, []);
      atomsBySource.get(a.sourceId).push(a);
    }

    const outRows = [];
    for (const s of sources) {
      if (!s || !s.sourceId) continue;
      const myAtoms = atomsBySource.get(s.sourceId) || [];
      const slotCounts = {};
      const slotQuotes = {};
      const quoteSnippets = [];

      for (const a of myAtoms) {
        const sn = String(a.slotNum || a.slot || "1");
        slotCounts[sn] = (slotCounts[sn] || 0) + 1;
        if (!slotQuotes[sn]) slotQuotes[sn] = [];
        const txt = String(a.verbatimQuote || a.quote || a.text || "").trim();
        if (txt) quoteSnippets.push(txt);
        slotQuotes[sn].push({
          atomId: a.atomId || "",
          slotNum: sn,
          slotName: a.slotName || "",
          slotHex: a.slotHex || "",
          text: txt,
          quote: txt,
          pageLabel: a.pageLabel || (a.locator && a.locator.pageLabel) || "",
          userComment: a.userComment || "",
          aiRationale: a.aiRationale || "",
          zoteroPdfUri: (a.backlinks && a.backlinks.zoteroPdfUri) || "",
          zoteroSelectUri: (a.backlinks && a.backlinks.zoteroSelectUri) || "",
          zoteroAttachmentKey: (a.locator && a.locator.zoteroAttachmentKey) || "",
          zoteroAnnotationKey: (a.locator && a.locator.zoteroAnnotationKey) || "",
        });
      }

      const sm = (graph.sourceMetrics && graph.sourceMetrics[s.sourceId]) || {};
      const clusterLbl = clusterById.get(s.sourceId) || "";
      const designRaw = (s.methodProfile && s.methodProfile.designClass) || "";
      const sampleRaw = s.methodProfile && s.methodProfile.sampleN != null && s.methodProfile.sampleN !== "" ? String(s.methodProfile.sampleN) : "";
      const isMav = Boolean(sm.isMaverick || maverickSet.has(s.sourceId));
      const openGapsNum = openGapCount.get(s.sourceId) || (Array.isArray(slotQuotes["7"]) ? slotQuotes["7"].length : 0);

      const zKey = (s.zotero && s.zotero.parentKey) ? String(s.zotero.parentKey).toUpperCase() : "";
      const ov = fieldOverrides[s.sourceId] || (zKey ? fieldOverrides[zKey] : null) || {};
      const tagFields = extractMatrixFieldsFromTags(s.tags || []);
      const readingTier = ov.readingTier !== undefined ? String(ov.readingTier) : tagFields.readingTier;
      const prismaStatus = ov.prismaStatus !== undefined ? String(ov.prismaStatus) : tagFields.prismaStatus;
      const stance = ov.stance !== undefined ? String(ov.stance) : tagFields.stance;

      const extAudit = (zKey && auditByKey[zKey]) || auditByKey[s.sourceId] || "";
      const auditHealth = String(extAudit || (s.auditHealth && s.auditHealth !== "healthy" ? s.auditHealth : "") || "");
      const filePath =
        (s.obsidian && s.obsidian.primaryNotePath) ||
        (zKey ? `zotero://${(s.zotero && s.zotero.libPath) || "library"}/items/${zKey}` : s.sourceId);
      const searchBlob = [
        s.title,
        s.displayAuthorYear,
        s.citekey,
        s.venue,
        s.year,
        clusterLbl,
        designRaw,
        ...(Array.isArray(s.tags) ? s.tags : []),
        ...quoteSnippets,
      ]
        .filter(Boolean)
        .join(" ");

      if (searchQuery && !searchBlob.toLowerCase().includes(searchQuery)) {
        continue;
      }

      outRows.push({
        sourceId: s.sourceId,
        filePath,
        title: s.title || s.displayAuthorYear || "Untitled",
        displayAuthorYear: s.displayAuthorYear || "",
        venue: s.venue || "",
        citekey: s.citekey || "",
        year: s.year != null ? String(s.year) : "",
        zotero: s.zotero || null,
        obsidian: s.obsidian || null,
        tags: Array.isArray(s.tags) ? s.tags.slice() : [],
        readingTier,
        prismaStatus,
        stance,
        auditHealth,
        frontmatter: {},
        inferredProps: {
          [kCluster]: clusterLbl,
          cluster: clusterLbl,
          [kDesign]: designRaw && designRaw !== "unknown" ? designRaw : "",
          studyDesign: designRaw && designRaw !== "unknown" ? designRaw : "",
          [kSampleN]: sampleRaw,
          [kGaps]: openGapsNum,
          [kMaverick]: isMav,
          maverick: isMav,
        },
        slotCounts,
        slotQuotes,
        searchText: searchBlob,
      });
    }
    return outRows;
  }

  function formatSynthesisMatrixShareMarkdown(model, opts = {}) {
    const m = model || { columnMode: "slots", columns: [], rows: [], summary: {} };
    const scopeLabel = String((opts && opts.scopeLabel) || "Synthesis Matrix").trim();
    const s = m.summary || {};
    const mdCell = (v) => String(v == null ? "" : v).replace(/\|/g, "\\|").replace(/\r?\n+/g, " ").trim() || "—";
    const modeNames = {
      slots: "9-Slot Chromatic Matrix",
      objectives: "Research Objectives Alignment",
      properties: "Corpus Synthesis Dossier",
      gaps: "Open Knowledge Gaps & Mavericks",
      methodology: "Methodological Breakdown",
    };
    const lines = [
      `# ${scopeLabel} — ${modeNames[m.columnMode] || "Synthesis Matrix"}`,
      "",
      `- **Corpus Telemetry:** ${s.codedSourcesCount || 0}/${s.totalPapers || 0} coded sources · ${s.totalCoded || 0} verbatim passages · ${s.clusterCount || 0} thematic clusters · ${s.frontierCount || 0} open frontiers/mavericks`,
      `- **Epistemic Stance & Audit:** ${s.supportingCount || 0} supporting · ${s.contrastingCount || 0} contrasting · ${s.passCount || 0} L4 verified`,
      "",
    ];
    const headers = ["Source", "Year", "Citekey", "Tier", "PRISMA", "Stance", ...m.columns.map((c) => c.label)];
    lines.push(`| ${headers.map(mdCell).join(" | ")} |`);
    lines.push(`| ${headers.map(() => "---").join(" | ")} |`);
    for (const r of m.rows || []) {
      const dynVals = m.columns.map((c) => {
        const cell = (r.cells && r.cells[c.key]) || {};
        if (c.kind === "gap_signal") {
          return (cell.badges || []).map((b) => b.label).join(", ") || "—";
        }
        if (c.kind === "gap_excerpt") {
          return cell.excerpt ? `“${cell.excerpt.slice(0, 140)}${cell.excerpt.length > 140 ? "…" : ""}”` : "—";
        }
        if (typeof cell.count === "number" && (c.kind === "slot" || c.kind === "objective" || c.kind === "slot_ref" || c.kind === "slot_multi" || c.kind === "gap_count")) {
          return cell.count > 0 ? String(cell.count) : "·";
        }
        return cell.displayLabel || cell.value || "—";
      });
      const rowCells = [
        r.title,
        r.year || "—",
        r.citekey ? `@${String(r.citekey).replace(/^@/, "")}` : "—",
        resolveMatrixFieldDisplayMeta("readingTier", r.readingTier).label,
        resolveMatrixFieldDisplayMeta("prisma_status", r.prismaStatus).label,
        resolveMatrixFieldDisplayMeta("stance", r.stance).label,
        ...dynVals,
      ];
      lines.push(`| ${rowCells.map(mdCell).join(" | ")} |`);
    }
    lines.push("");
    return lines.join("\n");
  }

  // ── Sprint 2: Manual Cross-PDF Annotation-to-Annotation Links ─────────────

  function parseManualAnnotationLinks(text) {
    const src = String(text == null ? "" : text);
    const out = [];
    if (!src || src.indexOf("zotero://open-pdf/") === -1) return out;
    const re = /\[Link:\s*([A-Za-z]+)\s*(?:→|->)\s*([^\]]+)\]\((zotero:\/\/open-pdf\/(library|groups\/\d+)\/items\/([A-Za-z0-9]+)(?:\?([^)\s]*))?)\)/gi;
    let m;
    while ((m = re.exec(src)) !== null) {
      const rawRel = String(m[1] || "Related").trim();
      const relMap = { supports: "Supports", contrasts: "Contrasts", extends: "Extends", method: "Method", related: "Related" };
      const relation = relMap[rawRel.toLowerCase()] || "Related";
      const label = String(m[2] || "").trim();
      const uri = m[3];
      const libraryPath = m[4];
      const attachmentKey = m[5];
      const query = m[6] || "";
      let pageLabel = "";
      let annotationKey = "";
      if (query) {
        for (const part of query.split("&")) {
          const kv = part.split("=");
          const k = decodeURIComponent(kv[0] || "").toLowerCase();
          const v = kv.length > 1 ? decodeURIComponent(kv.slice(1).join("=")) : "";
          if (k === "page") pageLabel = v;
          else if (k === "annotation") annotationKey = v;
        }
      }
      out.push({ relation, label, uri, libraryPath, attachmentKey, pageLabel, annotationKey, raw: m[0] });
    }
    return out;
  }

  function _manualRelationToStance(relation) {
    const r = String(relation || "").toLowerCase();
    if (r === "contrasts") return "contrasting";
    if (r === "method") return "methodological-reuse";
    return "supporting";
  }

  function detectManualAnnotationLinkEdges(corpus) {
    const sources = Array.isArray(corpus && corpus.sources) ? corpus.sources : [];
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    const atomByAnnKey = new Map();
    const sourceByAttKey = new Map();
    const firstAtomBySource = new Map();

    for (const s of sources) {
      if (!s || !s.sourceId) continue;
      const attKeys = (s.zotero && Array.isArray(s.zotero.pdfAttachmentKeys)) ? s.zotero.pdfAttachmentKeys : [];
      for (const ak of attKeys) {
        if (ak) sourceByAttKey.set(String(ak).toUpperCase(), s.sourceId);
      }
    }
    for (const a of atoms) {
      if (!a || !a.sourceId) continue;
      if (!firstAtomBySource.has(a.sourceId)) firstAtomBySource.set(a.sourceId, a.atomId || "");
      const annKey = (a.locator && a.locator.zoteroAnnotationKey) || a.zoteroAnnotationKey || "";
      if (annKey) atomByAnnKey.set(String(annKey).toUpperCase(), { sourceId: a.sourceId, atomId: a.atomId || "" });
      const attKey = (a.locator && a.locator.zoteroAttachmentKey) || a.zoteroAttachmentKey || "";
      if (attKey && !sourceByAttKey.has(String(attKey).toUpperCase())) {
        sourceByAttKey.set(String(attKey).toUpperCase(), a.sourceId);
      }
    }

    const seen = new Set();
    const edges = [];
    for (const a of atoms) {
      if (!a || !a.sourceId) continue;
      const haystack = [a.comment, a.userComment, a.verbatimQuote].filter(Boolean).join("\n");
      if (!haystack || haystack.indexOf("zotero://open-pdf/") === -1) continue;
      const links = parseManualAnnotationLinks(haystack);
      for (const lk of links) {
        let targetSourceId = "";
        let targetAtomId = "";
        if (lk.annotationKey) {
          const hit = atomByAnnKey.get(lk.annotationKey.toUpperCase());
          if (hit) {
            targetSourceId = hit.sourceId;
            targetAtomId = hit.atomId;
          }
        }
        if (!targetSourceId && lk.attachmentKey) {
          const sid = sourceByAttKey.get(lk.attachmentKey.toUpperCase());
          if (sid) {
            targetSourceId = sid;
            targetAtomId = firstAtomBySource.get(sid) || "";
          }
        }
        if (!targetSourceId || targetSourceId === a.sourceId) continue;
        const [minS, maxS] = a.sourceId.localeCompare(targetSourceId) < 0
          ? [a.sourceId, targetSourceId]
          : [targetSourceId, a.sourceId];
        const dedupeKey = `${minS}|${maxS}|${lk.relation}`;
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);
        edges.push({
          edgeId: `man_${edges.length + 1}_${minS}_${maxS}_${lk.relation.toLowerCase()}`,
          kind: "manual-link",
          sourceA: minS,
          sourceB: maxS,
          isInvisible: true,
          tracks: ["objective", "epoche"],
          score: 0.99,
          relation: lk.relation,
          stance: _manualRelationToStance(lk.relation),
          title: `Manual Annotation Link (${lk.relation})`,
          summary: `Curated cross-PDF link (${lk.relation}): ${lk.label || lk.attachmentKey}`,
          atomIdA: minS === a.sourceId ? (a.atomId || "") : targetAtomId,
          atomIdB: maxS === a.sourceId ? (a.atomId || "") : targetAtomId,
        });
      }
    }
    edges.sort((x, y) => x.edgeId.localeCompare(y.edgeId));
    return edges;
  }

  // ── Wave 9: Stance Mapping, Toulmin Map, Timeline SVG & Open Snowballing ──

  function classifyEdgeStance(edge) {
    const kind = String((edge && edge.kind) || "").toLowerCase();
    if (kind === "manual-link") {
      const st = _manualRelationToStance(edge && edge.relation);
      if (st === "contrasting") return { stance: "contrasting", label: "Contrasting (Manual)", color: "#F59E0B" };
      if (st === "methodological-reuse") return { stance: "methodological-reuse", label: "Method (Manual)", color: "#F59E0B" };
      return { stance: "supporting", label: "Supporting (Manual)", color: "#F59E0B" };
    }
    if (kind === "contradicts" || kind === "friction") {
      return { stance: "contrasting", label: "Contrasting", color: "#F19837" };
    }
    if (kind === "swanson-abc") {
      return { stance: "swanson-bridge", label: "Swanson Bridge", color: "#FFD400" };
    }
    if (kind === "gap-resolved" || kind === "gap-partial") {
      return { stance: "gap-resolution", label: "Gap Resolution", color: "#E56EEE" };
    }
    if (kind === "methodological-reuse") {
      return { stance: "methodological-reuse", label: "Methodological Reuse", color: "#A78BFA" };
    }
    return { stance: "supporting", label: "Supporting", color: "#5FB236" };
  }

  function buildToulminArgumentMap(corpus, offlineGraph) {
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    const edges = Array.isArray(offlineGraph && offlineGraph.discoveryEdges) ? offlineGraph.discoveryEdges : [];
    const claims = [];
    const grounds = [];
    const warrants = [];
    const gaps = [];
    for (const a of atoms) {
      const sn = Number(a.slot || a.slotNum || 0);
      const item = {
        atomId: a.atomId,
        sourceId: a.sourceId,
        text: String(a.verbatimQuote || a.quote || "").slice(0, 180),
        pageLabel: a.pageLabel || "",
      };
      if (sn === 4) {
        claims.push(item);
        grounds.push(item);
      } else if (sn === 5 || sn === 6) {
        warrants.push(item);
      } else if (sn === 7) {
        gaps.push(item);
      }
    }
    const rebuttals = edges
      .filter((e) => e.kind === "contradicts" || e.kind === "friction")
      .map((e) => ({
        edgeId: e.edgeId,
        sourceA: e.sourceA,
        sourceB: e.sourceB,
        title: e.title || e.summary || "Empirical Tension",
      }));
    return { claims, grounds, warrants, rebuttals, gaps };
  }

  function xmlEscTimeline(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderParadigmTimelineSVG(corpus, offlineGraph, opts = {}) {
    const isLight = opts.theme === "light";
    const bg = isLight ? "#f8fafc" : "#05070a";
    const panel = isLight ? "#ffffff" : "#0b101b";
    const border = isLight ? "#cbd5e1" : "#24324a";
    const text = isLight ? "#0f172a" : "#f8fafc";
    const muted = isLight ? "#475569" : "#94a3b8";
    const sources = (Array.isArray(corpus && corpus.sources) ? corpus.sources : []).slice();
    const rawClusters = (Array.isArray(offlineGraph && offlineGraph.clusters) && offlineGraph.clusters.length)
      ? offlineGraph.clusters
      : (Array.isArray(offlineGraph && offlineGraph.communities) ? offlineGraph.communities : []);
    const clusters = rawClusters;
    const edges = Array.isArray(offlineGraph && offlineGraph.discoveryEdges) ? offlineGraph.discoveryEdges : [];
    const slots = (corpus && corpus.taxonomy && Array.isArray(corpus.taxonomy.slots) && corpus.taxonomy.slots.length)
      ? corpus.taxonomy.slots
      : DEFAULT_SLOTS;
    const slotHex = new Map(slots.map((s) => [String(s.num), s.hex || "#38bdf8"]));

    const years = sources.map((s) => Number(s.year)).filter((y) => Number.isFinite(y) && y > 1800 && y < 2200);
    const minY = years.length ? Math.min(...years) : 2018;
    const maxY = years.length ? Math.max(...years) : 2026;
    const spanY = Math.max(1, maxY - minY);

    const laneClusterIds = clusters.length ? clusters.map((c) => c.clusterId) : ["default"];
    const laneLabels = new Map(clusters.map((c) => [c.clusterId, c.label || c.clusterId]));
    if (!clusters.length) laneLabels.set("default", "Corpus");

    const sourceCluster = new Map();
    const smMap = (offlineGraph && offlineGraph.sourceMetrics) || {};
    for (const s of sources) {
      const m = smMap[s.sourceId];
      sourceCluster.set(s.sourceId, (m && m.clusterId && laneLabels.has(m.clusterId)) ? m.clusterId : laneClusterIds[0]);
    }

    const W = 1240;
    const padL = 236;
    const padR = 112;
    const padT = 88;
    const laneH = 132;
    const H = Math.max(380, padT + laneClusterIds.length * laneH + 76);
    const plotW = W - padL - padR;

    const xForYear = (yr) => {
      const safeYr = Number.isFinite(yr) ? yr : minY;
      return padL + ((safeYr - minY) / spanY) * plotW;
    };

    const parts = [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Paradigm-Shift Timeline">`,
      `<rect x="0" y="0" width="${W}" height="${H}" fill="${bg}"/>`,
      `<text x="28" y="38" fill="${text}" font-family="Inter, sans-serif" font-size="20" font-weight="700">Paradigm-Shift Timeline (${minY}–${maxY})</text>`,
      `<text x="28" y="58" fill="${muted}" font-family="Inter, sans-serif" font-size="12">${sources.length} source(s) · ${laneClusterIds.length} cluster swimlane(s) · Generated by Taxonomy Constellation</text>`,
    ];

    laneClusterIds.forEach((cid, idx) => {
      const yTop = padT + idx * laneH;
      const fullLaneLbl = String(laneLabels.get(cid) || cid);
      const lbl = fullLaneLbl.length > 30 ? `${fullLaneLbl.slice(0, 29)}…` : fullLaneLbl;
      parts.push(`<rect x="18" y="${yTop + 4}" width="${W - 36}" height="${laneH - 10}" rx="10" fill="${panel}" stroke="${border}" stroke-width="1"/>`);
      parts.push(`<text x="32" y="${yTop + laneH / 2 + 4}" fill="${text}" font-family="Inter, sans-serif" font-size="12" font-weight="600"><title>${xmlEscTimeline(fullLaneLbl)}</title>${xmlEscTimeline(lbl)}</text>`);
    });

    const tickStep = Math.max(1, Math.ceil(spanY / 8));
    for (let y = minY; y <= maxY; y += tickStep) {
      const tx = xForYear(y).toFixed(1);
      parts.push(`<line x1="${tx}" y1="${padT}" x2="${tx}" y2="${H - 46}" stroke="${border}" stroke-dasharray="3,4" stroke-width="1"/>`);
      parts.push(`<text x="${tx}" y="${H - 26}" fill="${muted}" font-family="Inter, sans-serif" font-size="11" text-anchor="middle">${y}</text>`);
    }

    // Group sources by (lane, year) so same-year and adjacent-year nodes stagger cleanly above/below with leader lines
    const laneYearBuckets = new Map();
    const sortedForTimeline = sources.slice().sort((a, b) => (Number(a.year) || minY) - (Number(b.year) || minY) || String(a.sourceId).localeCompare(String(b.sourceId)));
    for (const s of sortedForTimeline) {
      const cid = sourceCluster.get(s.sourceId);
      const yr = Number.isFinite(Number(s.year)) ? Number(s.year) : minY;
      const bKey = `${cid}::${yr}`;
      if (!laneYearBuckets.has(bKey)) laneYearBuckets.set(bKey, []);
      laneYearBuckets.get(bKey).push(s);
    }

    const posById = new Map();
    const laneYearStepParity = new Map();
    for (const [bKey, bucket] of laneYearBuckets.entries()) {
      const cid = bKey.split("::")[0];
      const lIdx = Math.max(0, laneClusterIds.indexOf(cid));
      const yMid = padT + lIdx * laneH + laneH / 2;
      const parity = laneYearStepParity.get(cid) || 0;
      laneYearStepParity.set(cid, parity + 1);
      const k = bucket.length;

      bucket.forEach((s, idx) => {
        const baseX = xForYear(Number(s.year));
        let x = baseX;
        let y = yMid;
        let labelY = yMid + 22;
        let labelX = baseX;
        let anchor = "middle";
        let hasLeader = false;

        if (k === 1) {
          const placeAbove = parity % 2 === 1;
          y = yMid + (placeAbove ? -7 : 7);
          labelY = placeAbove ? y - 16 : y + 23;
          labelX = x;
          hasLeader = true;
        } else if (k === 2) {
          const isTop = idx === 0;
          x = baseX + (isTop ? -9 : 9);
          y = yMid + (isTop ? -17 : 17);
          labelY = isTop ? y - 17 : y + 24;
          labelX = x;
          hasLeader = true;
        } else {
          const spread = Math.min(26, Math.floor((laneH - 54) / Math.max(1, k - 1)));
          const rel = idx - (k - 1) / 2;
          x = baseX + rel * 11;
          y = yMid + rel * spread;
          if (idx === 0) {
            labelY = y - 16;
            labelX = x;
          } else if (idx === k - 1) {
            labelY = y + 23;
            labelX = x;
          } else {
            labelY = y + 4;
            labelX = x + 15;
            anchor = "start";
          }
          hasLeader = true;
        }
        posById.set(s.sourceId, { x, y, labelX, labelY, anchor, hasLeader, s });
      });
    }

    for (const e of edges) {
      if (e.kind !== "gap-resolved" && e.kind !== "gap-partial" && e.kind !== "swanson-abc") continue;
      const pA = posById.get(e.sourceA);
      const pB = posById.get(e.sourceB);
      if (!pA || !pB) continue;
      const col = e.kind === "swanson-abc" ? "#FFD400" : "#E56EEE";
      const mx = ((pA.x + pB.x) / 2).toFixed(1);
      const my = (Math.min(pA.y, pB.y) - 24).toFixed(1);
      parts.push(`<path d="M ${pA.x.toFixed(1)} ${pA.y.toFixed(1)} Q ${mx} ${my} ${pB.x.toFixed(1)} ${pB.y.toFixed(1)}" fill="none" stroke="${col}" stroke-width="1.6" stroke-dasharray="5,4" opacity="0.72"/>`);
    }

    const maxLabelLen = opts.fullLabels ? 40 : 32;
    for (const { x, y, labelX, labelY, anchor, hasLeader, s } of posById.values()) {
      let domHex = "#38bdf8";
      let bestCnt = -1;
      for (const [k, v] of Object.entries(s.slotCounts || {})) {
        if (Number(v) > bestCnt) {
          bestCnt = Number(v);
          domHex = slotHex.get(String(k)) || "#38bdf8";
        }
      }
      const fullAuthorYr = String(s.displayAuthorYear || s.title || s.sourceId).trim();
      const fullTip = s.title && s.title !== fullAuthorYr ? `${fullAuthorYr} — ${s.title}` : fullAuthorYr;
      const shortLbl = fullAuthorYr.length > maxLabelLen ? `${fullAuthorYr.slice(0, maxLabelLen - 1)}…` : fullAuthorYr;
      parts.push(`<g class="tct-tl-node"><title>${xmlEscTimeline(fullTip)}</title>`);
      if (hasLeader) {
        const lStartY = labelY < y ? y - 9.5 : (anchor === "start" ? y : y + 9.5);
        const lStartX = anchor === "start" ? x + 9.5 : x;
        const lEndY = labelY < y ? labelY + 4 : (anchor === "start" ? y : labelY - 10);
        const lEndX = anchor === "start" ? labelX - 3 : labelX;
        parts.push(`<line x1="${lStartX.toFixed(1)}" y1="${lStartY.toFixed(1)}" x2="${lEndX.toFixed(1)}" y2="${lEndY.toFixed(1)}" stroke="${muted}" stroke-width="0.9" stroke-opacity="0.58"/>`);
      }
      const isRetracted = String(s.auditHealth || "").toLowerCase() === "retracted";
      if (isRetracted) {
        parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="13" fill="none" stroke="#EF4444" stroke-width="2"/>`);
      }
      parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="8.5" fill="${domHex}" stroke="${panel}" stroke-width="2"/>`);
      parts.push(`<text x="${labelX.toFixed(1)}" y="${labelY.toFixed(1)}" fill="${text}" font-family="Inter, sans-serif" font-size="10" font-weight="550" text-anchor="${anchor}">${xmlEscTimeline(shortLbl)}</text>`);
      parts.push(`</g>`);
    }

    parts.push(`<text x="28" y="${H - 10}" fill="${muted}" font-family="Inter, sans-serif" font-size="10.5">● Dominant taxonomy slot · Yellow dashed: Swanson A-B-C bridge · Magenta dashed: Gap→Finding resolution · Red ring: Retracted</text>`);
    parts.push(`</svg>`);
    return parts.join("");
  }

  function normalizeDoi(raw) {
    const s = String(raw || "").trim();
    if (!s) return "";
    const stripped = s
      .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "")
      .replace(/^doi:\s*/i, "")
      .replace(/[.,;)\]]+$/g, "")
      .trim()
      .toLowerCase();
    return /^10\.\d{4,9}\/\S+$/.test(stripped) ? stripped : "";
  }

  function extractSeedWorksForSnowball(corpus) {
    const sources = Array.isArray(corpus && corpus.sources) ? corpus.sources : [];
    const seen = new Set();
    const seeds = [];
    for (const s of sources) {
      const id = String(s.sourceId || s.citekey || s.title || "");
      if (!id || seen.has(id)) continue;
      seen.add(id);
      const fm = s.frontmatter || s.metadata || {};
      const doi = normalizeDoi(s.doi || fm.doi || fm.DOI || (s.zotero && s.zotero.doi) || "");
      seeds.push({
        sourceId: s.sourceId || id,
        title: String(s.title || s.displayAuthorYear || id),
        year: Number.isInteger(Number(s.year)) ? Number(s.year) : null,
        citekey: s.citekey || "",
        doi,
      });
    }
    return seeds;
  }

  function buildOpenAlexSnowballUrls(doiOrWorkId, opts = {}) {
    const raw = String(doiOrWorkId || "").trim();
    const mailto = opts.mailto ? `&mailto=${encodeURIComponent(String(opts.mailto).trim())}` : "";
    const mailtoFirst = opts.mailto ? `?mailto=${encodeURIComponent(String(opts.mailto).trim())}` : "";
    const cleanDoi = normalizeDoi(raw);
    const workPath = cleanDoi
      ? `https://api.openalex.org/works/https://doi.org/${encodeURIComponent(cleanDoi)}`
      : `https://api.openalex.org/works/${encodeURIComponent(raw)}`;
    const filterId = cleanDoi ? `doi:${encodeURIComponent(cleanDoi)}` : encodeURIComponent(raw);
    return {
      workUrl: `${workPath}${mailtoFirst}`,
      forwardUrl: `https://api.openalex.org/works?filter=cites:${filterId}&per-page=25&sort=cited_by_count:desc${mailto}`,
      batchRefUrl(refIds) {
        const ids = (Array.isArray(refIds) ? refIds : [])
          .map((id) => String(id || "").trim().replace(/^https?:\/\/openalex\.org\//i, ""))
          .filter(Boolean)
          .slice(0, 40);
        if (!ids.length) return "";
        return `https://api.openalex.org/works?filter=openalex_id:${ids.join("|")}&per-page=40${mailto}`;
      },
    };
  }

  function computeMissingPillarCandidates(seedWorks, fetchedRecords, opts = {}) {
    const seeds = Array.isArray(seedWorks) ? seedWorks : [];
    const recs = Array.isArray(fetchedRecords) ? fetchedRecords : [];
    const seedDois = new Set(seeds.map((s) => normalizeDoi(s.doi)).filter(Boolean));
    const seedTitleYears = new Set(
      seeds.map((s) => `${normalizeKey(s.title || "")}|${s.year || ""}`).filter((k) => !k.startsWith("|"))
    );

    const byKey = new Map();
    let backwardRaw = 0;
    let forwardRaw = 0;
    let duplicatesRemoved = 0;

    for (const rec of recs) {
      const dir = rec.direction === "forward" ? "forward" : "backward";
      if (dir === "forward") forwardRaw++;
      else backwardRaw++;

      const doi = normalizeDoi(rec.doi);
      const normTitle = normalizeKey(rec.title || "");
      const yr = rec.year ? Number(rec.year) : null;
      if (doi && seedDois.has(doi)) {
        duplicatesRemoved++;
        continue;
      }
      if (normTitle && seedTitleYears.has(`${normTitle}|${yr || ""}`)) {
        duplicatesRemoved++;
        continue;
      }
      const key = doi || `${normTitle}|${yr || ""}` || String(rec.id || "");
      if (!key) continue;

      let entry = byKey.get(key);
      if (!entry) {
        entry = {
          id: rec.id || key,
          title: String(rec.title || doi || key),
          authors: String(rec.authors || "Unknown"),
          year: yr,
          doi,
          citedByCount: Math.max(0, Number(rec.citedByCount || 0)),
          oaPdfUrl: rec.oaPdfUrl ? String(rec.oaPdfUrl) : "",
          directions: new Set(),
          linkedSeedIds: new Set(),
        };
        byKey.set(key, entry);
      } else {
        duplicatesRemoved++;
        if (Number(rec.citedByCount || 0) > entry.citedByCount) entry.citedByCount = Number(rec.citedByCount || 0);
        if (!entry.oaPdfUrl && rec.oaPdfUrl) entry.oaPdfUrl = String(rec.oaPdfUrl);
      }
      entry.directions.add(dir);
      if (rec.seedId) entry.linkedSeedIds.add(rec.seedId);
    }

    const candidates = [...byKey.values()].map((e) => {
      const hasBack = e.directions.has("backward");
      const hasFwd = e.directions.has("forward");
      const direction = hasBack && hasFwd ? "both" : hasFwd ? "forward" : "backward";
      const seedLinksCount = e.linkedSeedIds.size || 1;
      const pillarScore = Math.min(
        100,
        Math.round(
          seedLinksCount * 32 +
            Math.min(40, Math.log10(e.citedByCount + 1) * 14) +
            (e.oaPdfUrl ? 8 : 0) +
            (direction === "both" ? 12 : 0)
        )
      );
      return {
        id: e.id,
        title: e.title,
        authors: e.authors,
        year: e.year,
        doi: e.doi,
        citedByCount: e.citedByCount,
        oaPdfUrl: e.oaPdfUrl,
        direction,
        linkedSeedIds: [...e.linkedSeedIds],
        seedLinksCount,
        pillarScore,
      };
    });

    candidates.sort(
      (a, b) =>
        b.pillarScore - a.pillarScore ||
        b.seedLinksCount - a.seedLinksCount ||
        b.citedByCount - a.citedByCount ||
        a.title.localeCompare(b.title)
    );

    const limit = Math.max(1, Number(opts.limit || 20));
    return {
      seedsTotal: seeds.length,
      seedsWithDoi: seeds.filter((s) => Boolean(s.doi)).length,
      backwardRaw,
      forwardRaw,
      duplicatesRemoved,
      candidates: candidates.slice(0, limit),
    };
  }

  function buildDemoSnowballResult(corpus) {
    const seeds = extractSeedWorksForSnowball(corpus);
    const s0 = seeds[0]?.sourceId || "seed-0";
    const s1 = seeds[1]?.sourceId || s0;
    const s2 = seeds[2]?.sourceId || s1;
    const recs = [
      { id: "demo-w1", title: "Epistemic Trust and Algorithmic Provenance in Collaborative Review", authors: "Okonkwo & Lindholm", year: 2021, doi: "10.1000/demo.pillar1", citedByCount: 412, oaPdfUrl: "https://openalex.org/W0000001", direction: "backward", seedId: s0 },
      { id: "demo-w1", title: "Epistemic Trust and Algorithmic Provenance in Collaborative Review", authors: "Okonkwo & Lindholm", year: 2021, doi: "10.1000/demo.pillar1", citedByCount: 412, oaPdfUrl: "https://openalex.org/W0000001", direction: "forward", seedId: s1 },
      { id: "demo-w2", title: "Longitudinal Audits of Explainable Scoring Interfaces", authors: "Nakamura et al.", year: 2025, doi: "10.1000/demo.pillar2", citedByCount: 84, oaPdfUrl: "", direction: "forward", seedId: s0 },
      { id: "demo-w2", title: "Longitudinal Audits of Explainable Scoring Interfaces", authors: "Nakamura et al.", year: 2025, doi: "10.1000/demo.pillar2", citedByCount: 84, oaPdfUrl: "", direction: "forward", seedId: s2 },
      { id: "demo-w3", title: "Foundations of Qualitative Traceability Across Mixed Methods", authors: "Delgado", year: 2018, doi: "10.1000/demo.pillar3", citedByCount: 620, oaPdfUrl: "https://openalex.org/W0000003", direction: "backward", seedId: s1 },
    ];
    return Object.assign({ isDemo: true }, computeMissingPillarCandidates(seeds, recs));
  }

  function formatPrismaTarcisLogMD(snowballResult, opts = {}) {
    const sr = snowballResult || { seedsTotal: 0, seedsWithDoi: 0, backwardRaw: 0, forwardRaw: 0, duplicatesRemoved: 0, candidates: [] };
    const dateStr = opts.dateISO || new Date().toISOString().slice(0, 10);
    const scopeName = String(opts.scopeName || "Constellation Corpus");
    const lines = [
      "---",
      "prisma_tarcis: true",
      `snowball_date: ${dateStr}`,
      `scope: "${scopeName.replace(/"/g, '\\"')}"`,
      `database: "${sr.isDemo ? "Offline Demo Preview" : "OpenAlex"}"`,
      `seeds_total: ${sr.seedsTotal || 0}`,
      `candidates_ranked: ${(sr.candidates || []).length}`,
      "---",
      "",
      `# PRISMA 2020 + TARCiS Citation Snowballing Log — ${scopeName}`,
      "",
      `- **Date:** ${dateStr}`,
      `- **Source:** ${sr.isDemo ? "Offline Demo Preview (synthetic)" : "OpenAlex API (bare DOI queries only)"}`,
      `- **Seed Works:** ${sr.seedsTotal || 0} (${sr.seedsWithDoi || 0} with DOIs)`,
      `- **Backward References Identified:** ${sr.backwardRaw || 0}`,
      `- **Forward Citations Identified:** ${sr.forwardRaw || 0}`,
      `- **Duplicates / Existing Seeds Removed:** ${sr.duplicatesRemoved || 0}`,
      `- **Missing Pillar Candidates Retained:** ${(sr.candidates || []).length}`,
      "",
      "## Ranked Missing Pillars",
      "",
      "| Score | Title | Authors | Year | Direction | Seeds | Cited | DOI / OA |",
      "| ---: | --- | --- | :---: | :---: | ---: | ---: | --- |",
    ];
    for (const c of sr.candidates || []) {
      const cleanT = String(c.title || "").replace(/\|/g, "\\|");
      const cleanA = String(c.authors || "").replace(/\|/g, "\\|");
      const link = c.oaPdfUrl ? `[OA PDF](${c.oaPdfUrl})` : c.doi ? `\`${c.doi}\`` : "—";
      lines.push(`| ${c.pillarScore} | ${cleanT} | ${cleanA} | ${c.year || "—"} | ${c.direction} | ${c.seedLinksCount} | ${c.citedByCount} | ${link} |`);
    }
    lines.push(
      "",
      "## TARCiS Screening Checklist",
      "- [ ] Screen top-ranked Missing Pillars by title/abstract for inclusion.",
      "- [ ] Fetch legal OA PDFs into Zotero / Vault and tag `#snowball-iteration-1`.",
      "- [ ] Re-run snowballing if new core works are added (stop on theoretical saturation).",
      ""
    );
    return lines.join("\n");
  }

  // ── Exported API (Complete Spec §7 Contract) ──────────────────────────────

  return {
    // Constants & Visual Dot Helpers (Zero U+1F338 anywhere)
    SCHEMA_VERSION,
    ZOTERO_LOCAL_API_BASE,
    DEFAULT_SLOTS,
    MURAL_THEMES,
    ATELIER_THEME_IDS,
    SWANSON_MILESTONE_APHORISMS,
    BUILTIN_DISCIPLINE_PACKS,
    getBuiltinDisciplinePacks,
    getDisciplinePackById,
    normalizeMuralThemeName,
    getMuralTheme,
    ACADEMIC_STOPWORDS,
    EDGE_VISUAL_GRAMMAR,
    validHex,
    hexToRgb,
    rgbToHex,
    relativeLuminance,
    normalizeKey,
    fnv1a32,
    computeContentHash,
    extractGeneratedHash,
    isUntouchedAutoGenerated,
    renderSlotDotHtml,
    stripLegacySlotGlyphs,

    // Universal Ingestion & 2-Tier Deduplication (§1)
    harvestObsidianMarkdownNote,
    harvestTriageReportMeta,
    harvestVisualBookHeader,
    harvestZotFlowRecords,
    harvestZoteroApiRecords,
    resolveCanonicalSources,
    collapseWorkLineages,
    mergeDuplicateAtoms,
    classifyAtomAttribution,
    bindIntraPaperCaveats,
    classifyMethodologicalProfile,
    hydrateNoteBlockAnchors,
    harvestCorpus,

    // 100% Offline Pure-JS Graph Discovery Engine (§2 & §6)
    extractEpistemicConcepts,
    guardJingleJangleSemantics,
    buildCorpusGraphs,
    detectCommunitiesLouvain,
    computeBrandesBetweenness,
    detectSwansonBridges,
    matchGapsToFindings,
    detectOfflineFrictionCandidates,
    computeChronologicalDrift,
    computeMaverickOutliers,
    evaluateMethodologicalParity,
    enforceTemporalCoherenceGuard,
    countIndependentAuthorGroups,
    rollSerendipityCollision,
    runReviewer2DeterministicAudit,
    analyzeCorpusOffline,

    // Optional Dual-Track LLM Synthesis & Anti-Hallucination Verifiers (§3)
    isLocalLLM,
    callLLM,
    parseConstellationJson,
    selectGroundingPacket,
    buildTrackASynthesisPrompt,
    verifyTrackAResponse,
    computeLensSaturationScorecard,
    stripObjectivesForEpoche,
    buildTrackBEpochePrompt,
    verifyTrackBResponse,
    buildReviewer2Prompt,
    verifyReviewer2Response,

    // Bundled 60-Sec CC-BY Starter Demo & Deterministic Layout & Multi-Format Exporters (§4)
    buildStarterDemoCorpus,
    computeConstellationLayout,
    buildConstellationMuralLayout,
    assertZeroMuralOverlaps,
    renderConstellationMuralExcalidraw,
    renderConstellationMuralSVG,
    renderConstellationMuralPDF,
    formatDialecticalPairCalloutMD,
    formatLiteratureScaffoldMD,
    formatSynthesisReportMD,
    exportCorpusMatrixCSV,
    buildFrontmatterHydrationMap,
    exportObsidianBaseYAML,
    upgradeLegacyConstellationBaseYAML,
    formatStudyDesignMeta,
    normalizeExtractedPageLabel,
    extractMatrixFieldsFromTags,
    matrixFieldValueToZoteroTag,
    isMatrixManagedZoteroTag,
    resolveMatrixFieldDisplayMeta,
    buildBasesSynthesisMatrixModel,
    buildSynthesisMatrixRowsFromCorpus,
    renderSynthesisMatrixReadinessGaugeSVG,
    formatSynthesisMatrixShareMarkdown,
    nextMatrixFieldCycleValue,
    classifyEdgeStance,
    parseManualAnnotationLinks,
    detectManualAnnotationLinkEdges,
    buildToulminArgumentMap,
    renderParadigmTimelineSVG,
    normalizeDoi,
    extractSeedWorksForSnowball,
    buildOpenAlexSnowballUrls,
    computeMissingPillarCandidates,
    buildDemoSnowballResult,
    formatPrismaTarcisLogMD,
    renderStandaloneAdvisorBriefHTML,
    renderConstellationBentoBannerSVG,
    sanitizeNoteFileSegment,
    scrubZotFlowHtmlToCleanMarkdown,
    parseZotFlowIndividualBlocks,
    isMonolithicMultiNote,
    buildExtractedIndividualNote,
    buildExtractedAnnotationsDigestNote,
  };
});
