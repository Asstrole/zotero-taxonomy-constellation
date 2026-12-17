// Zero-PII & Zero-Flower-Vestige gate.
// Scans all tracked source/docs for local paths, non-noreply emails, API keys,
// retired flower vestiges (U+1F338), and optional private patterns from process.env.PII_PATTERNS_FILE.
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SKIP_DIRS = new Set([".git", "node_modules", "__pycache__"]);
const SKIP_FILES = new Set(["package-lock.json", ".pii-patterns"]);

const patterns = [
  ["home path", /\/home\/[a-z0-9_.-]+/i],
  ["user path", /\/Users\/[A-Za-z0-9_.-]+/],
  ["windows path", /[A-Z]:\\Users\\/],
  ["non-noreply email", /[A-Za-z0-9._%+-]+@(?!users\.noreply\.github\.com|b\.example|example\.(?:org|com))[A-Za-z0-9.-]+\.[a-z]{2,}/i],
  ["api key", /(?:sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{30,}|ghp_[A-Za-z0-9]{30,})/],
  ["retired flower vestige", /\u{1F338}/u],
];

const extFile = process.env.PII_PATTERNS_FILE;
if (extFile && fs.existsSync(extFile)) {
  const lines = fs.readFileSync(extFile, "utf8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    try {
      patterns.push(["external pattern", new RegExp(line, "i")]);
    } catch {
      // Ignore malformed pattern line cleanly.
    }
  }
}

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (!SKIP_FILES.has(e.name)) yield p;
  }
}

let hits = 0;
for (const file of walk(ROOT)) {
  if (/\.(png|jpg|jpeg|gif|woff2?|zip|pdf|xpi)$/i.test(file)) continue;
  const lines = fs.readFileSync(file, "utf8").split("\n");
  lines.forEach((line, i) => {
    for (const [name, re] of patterns) {
      if (re.test(line)) {
        hits++;
        console.log(`${path.relative(ROOT, file)}:${i + 1}: ${name}`);
      }
    }
  });
}
console.log(`[pii-gate] ${hits} hit(s)`);
process.exit(hits ? 1 : 0);
