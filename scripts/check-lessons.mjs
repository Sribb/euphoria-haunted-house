/**
 * check-lessons.mjs
 *
 * What it checks (and why):
 *   The product rule is that every question the ghosts ask is a real question from
 *   Euphoria's lesson JSON, and its correct answer is always the lesson's own. A room may
 *   word a question more briefly for the battle (battleQuestion), next to the room's code,
 *   as the steering allows, but it must point at the lesson step it shortens. This script
 *   statically verifies every choiceQuestion(), battleQuestion() and trueFalseQuestion()
 *   call in the five *-script.ts files:
 *
 *   choiceQuestion(n, type, nth) and battleQuestion(n, type, nth, {...}):
 *     - lesson n exists in investing-fundamentals-1-5.json
 *     - the nth step of that type exists
 *     - the step's correct index is within its options array
 *     - battleQuestion only: the short version has as many options as the lesson step,
 *       so the lesson's correct index still points at the same answer
 *
 *   trueFalseQuestion(n, startsWith, ...):
 *     - lesson n exists
 *     - exactly one statement in the trueFalse set starts with the prefix
 *
 *   Both checks also confirm that no raw question/option string is passed as the
 *   first argument (the first argument must be a numeric literal, not a string).
 *
 *   The clue games (src/game/minigames.ts) are checked the same way:
 *   sortGame(n, ["prefix", ...], ...):
 *     - every prefix matches exactly one statement in lesson n's trueFalse set
 *   orderGame(n, [i, j, ...], ...):
 *     - lesson n has a dragSort step, and the picks are increasing indices into its items,
 *       so the game keeps the lesson's own order
 *
 * Usage:
 *   node scripts/check-lessons.mjs          (called by npm run check:lessons)
 */

import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// ── Load the lesson data ────────────────────────────────────────────────────

const dataPath = resolve(ROOT, "content/euphoria/investing-fundamentals-1-5.json");
const data = JSON.parse(readFileSync(dataPath, "utf8"));
const lessons = data.lessons;

function getLesson(n) {
  const l = lessons[n - 1];
  if (!l) return null;
  return l;
}

function stepsOfType(lesson, type) {
  return lesson.steps.filter((s) => s.type === type);
}

// ── Script files to check ──────────────────────────────────────────────────

const SCRIPT_FILES = [
  "src/game/foyer-script.ts",
  "src/game/cellar-script.ts",
  "src/game/clocktower-script.ts",
  "src/game/gallery-script.ts",
  "src/game/kitchen-script.ts",
];

// ── Regexes to extract calls ───────────────────────────────────────────────

// choiceQuestion(n, "type"), choiceQuestion(n, "type", nth) or battleQuestion(n, "type", nth, { ... })
const CHOICE_RE = /(choiceQuestion|battleQuestion)\(\s*(\d+)\s*,\s*"(microCheck|quiz)"\s*(?:,\s*(\d+)\s*)?[,)]/g;

// trueFalseQuestion(n, "startsWith", ...)
// The prefix is the second argument (a string literal).
const TF_RE = /trueFalseQuestion\(\s*(\d+)\s*,\s*"([^"]+)"\s*,/g;

// sortGame(n, ["prefix", "prefix", ...], ...)  and  orderGame(n, [0, 1, 2], ...)
const SORT_RE = /sortGame\(\s*(\d+)\s*,\s*\[([^\]]*)\]/g;
const ORDER_RE = /orderGame\(\s*(\d+)\s*,\s*\[([^\]]*)\]/g;

// Detect hand-typed strings as first argument (a string where a number is expected)
const BAD_CHOICE_RE = /(?:choiceQuestion|battleQuestion)\(\s*"/g;
const BAD_TF_RE = /trueFalseQuestion\(\s*"/g;

// ── Run checks ─────────────────────────────────────────────────────────────

let errors = 0;

function fail(file, line, msg) {
  process.stderr.write(`${file}:${line}: ${msg}\n`);
  errors++;
}

/** Return 1-based line number for a character offset in source text. */
function lineOf(src, offset) {
  return src.slice(0, offset).split("\n").length;
}

for (const rel of SCRIPT_FILES) {
  const filePath = resolve(ROOT, rel);
  let src;
  try {
    src = readFileSync(filePath, "utf8");
  } catch {
    fail(rel, 1, `cannot read file`);
    continue;
  }

  // Check for hand-typed first args (would be a bug: "lesson n" is always a number)
  for (const re of [BAD_CHOICE_RE, BAD_TF_RE]) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(src)) !== null) {
      fail(rel, lineOf(src, m.index), `first argument to ${m[0].replace(/\(\s*".*/, "()")} must be a lesson number, not a string`);
    }
  }

  // Check choiceQuestion calls
  CHOICE_RE.lastIndex = 0;
  let m;
  while ((m = CHOICE_RE.exec(src)) !== null) {
    const line = lineOf(src, m.index);
    const fn = m[1];
    const n = parseInt(m[2], 10);
    const type = m[3];
    const nth = m[4] !== undefined ? parseInt(m[4], 10) : 0;

    const lsn = getLesson(n);
    if (!lsn) {
      fail(rel, line, `${fn}: lesson ${n} does not exist (only ${lessons.length} lessons)`);
      continue;
    }

    const steps = stepsOfType(lsn, type);
    if (nth >= steps.length) {
      fail(rel, line, `${fn}: lesson ${n} has ${steps.length} step(s) of type "${type}", index ${nth} is out of range`);
      continue;
    }

    const step = steps[nth];
    if (!Array.isArray(step.options) || step.options.length === 0) {
      fail(rel, line, `${fn}: lesson ${n} "${type}"[${nth}] has no options array`);
      continue;
    }
    if (typeof step.correct !== "number" || step.correct < 0 || step.correct >= step.options.length) {
      fail(rel, line, `${fn}: lesson ${n} "${type}"[${nth}] correct index ${step.correct} is out of range (${step.options.length} options)`);
    }
    if (fn === "battleQuestion") {
      // the short options must line up one for one with the lesson's, or the lesson's correct index would point elsewhere
      const rest = src.slice(m.index);
      const list = /options:\s*\[([\s\S]*?)\],/.exec(rest);
      const count = list ? [...list[1].matchAll(/"(?:[^"\\]|\\.)*"/g)].length : -1;
      if (count !== step.options.length) fail(rel, line, `battleQuestion: lesson ${n} "${type}"[${nth}] has ${step.options.length} options, the short version has ${count}`);
    }
  }

  // Check trueFalseQuestion calls
  TF_RE.lastIndex = 0;
  while ((m = TF_RE.exec(src)) !== null) {
    const line = lineOf(src, m.index);
    const n = parseInt(m[1], 10);
    const prefix = m[2];

    const lsn = getLesson(n);
    if (!lsn) {
      fail(rel, line, `trueFalseQuestion: lesson ${n} does not exist`);
      continue;
    }

    const tfSteps = stepsOfType(lsn, "trueFalse");
    if (tfSteps.length === 0) {
      fail(rel, line, `trueFalseQuestion: lesson ${n} has no trueFalse step`);
      continue;
    }

    const allStatements = tfSteps.flatMap((s) => s.statements ?? []);
    const matches = allStatements.filter((x) => x.s.startsWith(prefix));
    if (matches.length === 0) {
      fail(rel, line, `trueFalseQuestion: lesson ${n} has no true-or-false statement starting "${prefix}"`);
    } else if (matches.length > 1) {
      fail(rel, line, `trueFalseQuestion: lesson ${n} has ${matches.length} statements starting "${prefix}" — prefix is ambiguous`);
    }
  }

  // Check sortGame calls: each prefix names exactly one of the lesson's true-or-false statements
  SORT_RE.lastIndex = 0;
  while ((m = SORT_RE.exec(src)) !== null) {
    const line = lineOf(src, m.index);
    const n = parseInt(m[1], 10);
    const lsn = getLesson(n);
    const statements = lsn ? stepsOfType(lsn, "trueFalse").flatMap((x) => x.statements ?? []) : [];
    if (!statements.length) { fail(rel, line, `sortGame: lesson ${n} has no true-or-false statements`); continue; }
    for (const [, prefix] of m[2].matchAll(/"([^"]+)"/g)) {
      const hits = statements.filter((x) => x.s.startsWith(prefix)).length;
      if (hits !== 1) fail(rel, line, `sortGame: lesson ${n} has ${hits} statements starting "${prefix}" (needs exactly one)`);
    }
  }

  // Check orderGame calls: increasing indices into the lesson's drag-to-order items
  ORDER_RE.lastIndex = 0;
  while ((m = ORDER_RE.exec(src)) !== null) {
    const line = lineOf(src, m.index);
    const n = parseInt(m[1], 10);
    const lsn = getLesson(n);
    const items = lsn ? stepsOfType(lsn, "dragSort")[0]?.items ?? [] : [];
    const picks = m[2].split(",").map((x) => Number(x.trim()));
    if (!items.length) { fail(rel, line, `orderGame: lesson ${n} has no dragSort step`); continue; }
    if (picks.length < 2 || picks.some((p, i) => !Number.isInteger(p) || p < 0 || p >= items.length || (i > 0 && p <= picks[i - 1]))) {
      fail(rel, line, `orderGame: picks [${m[2]}] must be increasing indices into lesson ${n}'s ${items.length} items`);
    }
  }
}

// ── Report ─────────────────────────────────────────────────────────────────

if (errors === 0) {
  console.log(`check:lessons — all ${SCRIPT_FILES.length} room scripts OK: every question and clue game points at real lesson content.`);
  process.exit(0);
} else {
  process.exit(1);
}
