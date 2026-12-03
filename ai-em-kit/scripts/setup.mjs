#!/usr/bin/env node
// Exercise 2 setup: turns ai-em-kit/ into your vault. Node 18 or later,
// no npm installs, Mac and Windows. Writes the same files as setup.html.
//
// Usage (from the workbook folder):
//   node ai-em-kit/scripts/setup.mjs --answers ~/Downloads/vault-answers.json
//   node ai-em-kit/scripts/setup.mjs            no answers: placeholders you fill in by hand
//   add --force to replace files that already exist
//
// Safe to run twice: it never overwrites a file unless you pass --force.

import { existsSync, mkdirSync, copyFileSync, writeFileSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { buildFiles, ANSWER_KEYS } = require("./vault-files.js");

// True when this file is the script being run, not an import. Compares real
// paths, so it still works through symlinks (macOS /var, linked folders).
export function isMain(url) {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(fileURLToPath(url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

export const KIT = join(dirname(fileURLToPath(import.meta.url)), "..");

export const PEOPLE_WARNING = [
  "People/ holds sensitive notes. Keep it off shared drives and out of any remote repository.",
  "Your AI tool can read every file in this folder. Check your company's policy on which AI tools",
  "may see notes about people before you write real details.",
].join("\n");

export function parseArgs(argv) {
  const args = { force: false, answers: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--force") args.force = true;
    else if (a === "--answers") {
      args.answers = argv[++i];
      if (!args.answers) throw new Error("--answers needs a file path");
    } else if (a.startsWith("--answers=")) args.answers = a.slice(10);
    else throw new Error(`Unknown option: ${a}`);
  }
  return args;
}

export function readAnswers(path) {
  const p = path.startsWith("~") ? join(homedir(), path.slice(1)) : path;
  if (!existsSync(p)) throw new Error(`Can't find the answers file: ${path}`);
  let data;
  try {
    data = JSON.parse(readFileSync(p, "utf8"));
  } catch {
    throw new Error(`${path} isn't valid JSON. Download it again from setup.html.`);
  }
  const answers = {};
  for (const k of ANSWER_KEYS) if (k in data) answers[k] = data[k];
  return answers;
}

export function today(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function setup({ kit = KIT, answers = {}, force = false, date = today(), log = console.log } = {}) {
  const created = [], replaced = [], kept = [];
  const write = (rel, content) => {
    const dest = join(kit, rel);
    const exists = existsSync(dest);
    if (exists && !force) { kept.push(rel); return; }
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, content);
    (exists ? replaced : created).push(rel);
  };

  // Obsidian settings: standard markdown links, relative paths.
  const obsSrc = join(kit, "templates", ".obsidian");
  for (const name of readdirSync(obsSrc)) {
    write(join(".obsidian", name), readFileSync(join(obsSrc, name)));
  }

  // The vault itself.
  for (const f of buildFiles(answers, date)) write(f.path, f.content);

  log(`Vault ready in ${kit}`);
  log(`  ${created.length} created, ${replaced.length} replaced, ${kept.length} already there and left alone.`);
  if (kept.length && !force) log("  To start over, run again with --force (it replaces your edits).");
  if (!answers.name) log("\nNo answers file, so the vault has placeholders. Fill in Reference/me.md first.");
  log(`\n${PEOPLE_WARNING}`);
  log([
    "",
    "Next:",
    '  1. Open Obsidian, choose "Open folder as vault", and pick the ai-em-kit folder.',
    "  2. Fill in Reference/me.md, Reference/team.md and Reference/glossary.md.",
    "  3. From inside ai-em-kit, run: node scripts/check.mjs 02",
  ].join("\n"));
  return { created, replaced, kept };
}

// Run only when called directly, not when imported by check.mjs or the tests.
if (isMain(import.meta.url)) {
  try {
    const args = parseArgs(process.argv.slice(2));
    const answers = args.answers ? readAnswers(args.answers) : {};
    setup({ answers, force: args.force });
  } catch (err) {
    console.error(`setup: ${err.message}`);
    process.exit(2);
  }
}
