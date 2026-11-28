/**
 * check-length.mjs
 *
 * What it checks (and why):
 *   The project rule is that every file under src/ must stay under 500 lines.
 *   Long files are a signal that a module is doing too much.
 *
 *   When called by the PostFileSave hook, the event JSON arrives on stdin and
 *   this script checks only the saved file.
 *
 *   When called with --all it scans all .ts, .tsx, and .css files under src/
 *   and reports every file over the limit.
 *
 * Usage:
 *   node scripts/check-length.mjs           (hook mode — reads path from stdin JSON)
 *   node scripts/check-length.mjs --all     (scan all of src/)
 */

import { readFileSync, readdirSync, statSync } from "fs";
import { resolve, relative, dirname } from "path";
import { fileURLToPath } from "url";

const LIMIT = 500;
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function countLines(filePath) {
  try {
    const text = readFileSync(filePath, "utf8");
    return text.split("\n").length;
  } catch {
    return -1;
  }
}

/** Recursively collect .ts, .tsx, .css files under a directory. */
function collect(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = resolve(dir, entry.name);
    if (entry.isDirectory()) {
      collect(full, out);
    } else if (/\.(tsx?|css)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function reportOver(filePath) {
  const lines = countLines(filePath);
  if (lines < 0) {
    process.stderr.write(`check-length: cannot read ${filePath}\n`);
    return false;
  }
  if (lines > LIMIT) {
    const rel = relative(ROOT, filePath);
    process.stderr.write(`${rel}: ${lines} lines (limit is ${LIMIT})\n`);
    return true;
  }
  return false;
}

// ── --all mode ─────────────────────────────────────────────────────────────

if (process.argv.includes("--all")) {
  const srcDir = resolve(ROOT, "src");
  const files = collect(srcDir);
  const over = files.filter(reportOver);
  if (over.length === 0) {
    console.log(`check-length --all: all ${files.length} files in src/ are within the ${LIMIT}-line limit.`);
    process.exit(0);
  } else {
    process.exit(1);
  }
}

// ── Hook mode: read the saved file path from stdin JSON ───────────────────

else {
  let raw = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk) => { raw += chunk; });
  process.stdin.on("end", () => {
    let filePath;
    try {
      const event = JSON.parse(raw || "{}");
      // The hook event supplies the saved path; try common field names.
      filePath = event.file_path ?? event.path ?? event.filePath ?? null;
    } catch {
      filePath = null;
    }

    if (!filePath) {
      // No path in stdin — nothing to check.
      process.exit(0);
    }

    const over = reportOver(resolve(ROOT, filePath));
    process.exit(over ? 1 : 0);
  });
}
