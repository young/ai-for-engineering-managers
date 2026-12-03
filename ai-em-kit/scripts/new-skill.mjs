#!/usr/bin/env node
// Exercise 4: writes a skill from skill-builder.html's answers. Node 18 or
// later, no npm installs, Mac and Windows. Writes the same SKILL.md as the page.
//
// Usage (from inside ai-em-kit):
//   node scripts/new-skill.mjs --answers ~/Downloads/skill-one-on-one-prep.json
//   node scripts/new-skill.mjs --starter one-on-one-prep     no page needed: a starter as it comes
//   add --force to replace a skill that already exists
//
// Writes two identical copies, one for each tool family:
//   .claude/skills/<name>/SKILL.md     (Claude Code)
//   .agents/skills/<name>/SKILL.md     (Codex and other tools that read .agents/)
// It never overwrites either one unless you pass --force.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isMain } from "./setup.mjs";

const require = createRequire(import.meta.url);
const S = require("./skill-files.js");

export const KIT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const SKILL_DIRS = [".claude/skills", ".agents/skills"];

export function parseArgs(argv) {
  const args = { force: false, answers: null, starter: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--force") args.force = true;
    else if (a === "--answers" || a === "--starter") {
      const v = argv[++i];
      if (!v) throw new Error(`${a} needs a value`);
      args[a.slice(2)] = v;
    } else if (a.startsWith("--answers=")) args.answers = a.slice(10);
    else if (a.startsWith("--starter=")) args.starter = a.slice(10);
    else throw new Error(`Unknown option: ${a}`);
  }
  if (!args.answers && !args.starter) {
    throw new Error("Pass --answers <file> (downloaded from skill-builder.html) or --starter <name>. "
      + `Starters: ${Object.keys(S.STARTERS).join(", ")}`);
  }
  return args;
}

function readJson(path) {
  const p = path.startsWith("~") ? join(homedir(), path.slice(1)) : path;
  if (!existsSync(p)) throw new Error(`Can't find the answers file: ${path}`);
  try {
    return JSON.parse(readFileSync(p, "utf8"));
  } catch {
    throw new Error(`${path} isn't valid JSON. Download it again from skill-builder.html.`);
  }
}

export function loadAnswers(args) {
  if (args.answers) {
    const data = readJson(args.answers);
    const answers = {};
    for (const k of S.SKILL_KEYS) if (k in data) answers[k] = data[k];
    return answers;
  }
  const a = S.starterAnswers(args.starter);
  if (!a) throw new Error(`No starter called "${args.starter}". Starters: ${Object.keys(S.STARTERS).join(", ")}`);
  return a;
}

// Returns { name, written, existing }. Writes nothing when a copy already
// exists and force is off, so the two copies never drift apart.
export function newSkill({ kit = KIT, answers = {}, force = false, log = console.log } = {}) {
  const skill = S.buildSkill(answers);
  const rels = SKILL_DIRS.map((d) => `${d}/${skill.name}/SKILL.md`);
  const existing = rels.filter((r) => existsSync(join(kit, r)));
  if (existing.length && !force) {
    log(`A skill called "${skill.name}" is already there, so nothing was written:`);
    for (const r of existing) log(`  ${r}`);
    log("Edit that SKILL.md by hand, give the new one another name, or run again with --force (it replaces your edits).");
    return { name: skill.name, written: [], existing };
  }
  for (const r of rels) {
    const dest = join(kit, r);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, skill.content);
  }
  log(`Skill "${skill.name}" ${existing.length ? "replaced" : "written"}:`);
  for (const r of rels) log(`  ${r}`);
  const warnings = S.lint(answers);
  if (warnings.length) {
    log("\nStill to do:");
    for (const w of warnings) log(`  - ${w}`);
  }
  log([
    "",
    "Next:",
    "  1. Start your AI tool in this folder (ai-em-kit) and ask for the skill by name (in Claude Code: /" + skill.name + ").",
    "  2. Find one thing it got wrong or left out, add a rule, and run it again.",
    "  3. Run: node scripts/check.mjs 04",
  ].join("\n"));
  return { name: skill.name, written: rels, existing };
}

if (isMain(import.meta.url)) {
  try {
    const args = parseArgs(process.argv.slice(2));
    const { written } = newSkill({ answers: loadAnswers(args), force: args.force });
    process.exit(written.length ? 0 : 1);
  } catch (err) {
    console.error(`new-skill: ${err.message}`);
    process.exit(2);
  }
}
