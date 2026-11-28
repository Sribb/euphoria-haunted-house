/**
 * stop-checks.mjs
 *
 * What it checks (and why):
 *   The PostFileSave hooks only see files Kiro saves with its file tools. A file changed through a shell
 *   command slips past them. So when Kiro finishes a turn (the Stop hook), this script runs every check on
 *   the whole repo: the typecheck, the lesson check, the 500-line limit and the property tests.
 *
 *   All pass: it prints one summary line and exits 0, and the turn ends.
 *   One fails: it prints {"decision": "block", "reason": ...} with the failing output, which tells Kiro
 *   to keep working on it. That happens at most twice per session, so a check Kiro cannot fix never loops.
 *   The count of failures is kept in a small file in the system temp folder, named after the session_id
 *   in the hook's STDIN JSON.
 *
 * Usage:
 *   node scripts/stop-checks.mjs   (run by .kiro/hooks/checks-on-stop.json; works by hand too)
 */

import { execSync } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";

const MAX_BLOCKS = 2;
const checks = [
  { name: "typecheck", cmd: "npm run typecheck --silent" },
  { name: "lesson check", cmd: "npm run check:lessons --silent" },
  { name: "500-line limit", cmd: "node scripts/check-length.mjs --all" },
  { name: "property tests", cmd: "npm run test:unit --silent" },
];

/** The hook event arrives on STDIN; when run by hand there is none. */
const readEvent = () => {
  if (process.stdin.isTTY) return {};
  try {
    return JSON.parse(fs.readFileSync(0, "utf8") || "{}");
  } catch {
    return {};
  }
};

const event = readEvent();
const session = String(event.session_id ?? "manual").replace(/[^\w-]/g, "_");
const counterFile = path.join(os.tmpdir(), `kiro-stop-checks-${session}.count`);
const blocked = (() => {
  try {
    return Number(fs.readFileSync(counterFile, "utf8")) || 0;
  } catch {
    return 0;
  }
})();

for (const check of checks) {
  try {
    execSync(check.cmd, { stdio: "pipe", encoding: "utf8" });
  } catch (err) {
    const output = `${err.stdout ?? ""}${err.stderr ?? ""}`.trim().split("\n").slice(-30).join("\n");
    if (blocked >= MAX_BLOCKS) {
      console.error(`stop-checks: ${check.name} still fails, but this session already went back twice, so the turn ends.\n${output}`);
      process.exit(0);
    }
    fs.writeFileSync(counterFile, String(blocked + 1));
    console.log(JSON.stringify({ decision: "block", reason: `The ${check.name} failed after your changes. Fix it before you finish.\n${output}` }));
    process.exit(0);
  }
}

console.log("stop-checks: typecheck, lesson check, 500-line limit and property tests all pass.");
