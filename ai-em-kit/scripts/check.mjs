#!/usr/bin/env node
// Exercise checks. No AI tool, no tokens. Node 18 or later, no npm installs.
// The rules live in check-core.js, shared with the workbook's "Check my vault"
// button, so the page and this script always agree.
//
// Usage (from inside ai-em-kit):
//   node scripts/check.mjs 02     is the vault set up, and is the Reference/ onboarding filled in?
//   node scripts/check.mjs 04     are your skills well formed, with matching .claude/ and .agents/ copies?
//
// Exit code 0 means everything passed; 1 means something is still to do.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isMain } from "./setup.mjs";

const require = createRequire(import.meta.url);
const core = require("./check-core.js");

const KIT = join(dirname(fileURLToPath(import.meta.url)), "..");

// The file system adapter check-core.js reads the vault through.
export function diskReader(kit) {
  return {
    exists: (rel) => existsSync(join(kit, rel)),
    read: (rel) => (existsSync(join(kit, rel)) ? readFileSync(join(kit, rel), "utf8") : null),
    dirs: (rel) => existsSync(join(kit, rel))
      ? readdirSync(join(kit, rel), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
      : [],
  };
}

export const { sections, isFilled, frontmatter, checkSkill, report, ONBOARDING_FILES, SKILL_DIRS } = core;
export const check02 = (kit = KIT) => core.check02(diskReader(kit));
export const check04 = (kit = KIT) => core.check04(diskReader(kit));
export const CHECKS = { "02": check02, "04": check04 };

if (isMain(import.meta.url)) {
  const which = (process.argv[2] ?? "").padStart(2, "0");
  const run = CHECKS[which];
  if (!run) {
    console.error(`check: no check for exercise "${process.argv[2] ?? ""}". Available: ${Object.keys(CHECKS).join(", ")}`);
    process.exit(2);
  }
  const { text, code } = report(run());
  console.log(text);
  process.exit(code);
}
