#!/usr/bin/env node
// Exercise checks. No AI tool, no tokens. Node 18 or later, no npm installs.
//
// Usage (from inside ai-em-kit):
//   node scripts/check.mjs 02     is the vault set up, and is the Reference/ onboarding filled in?
//
// Exit code 0 means everything passed; 1 means something is still to do.

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isMain } from "./setup.mjs";

const KIT = join(dirname(fileURLToPath(import.meta.url)), "..");

// Split a markdown file into its "## " sections: [{ title, body }]. A file
// with no "## " headings counts as one section, titled by its "# " heading.
export function sections(markdown) {
  const text = markdown.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "");
  const out = [];
  let current = null;
  let h1 = null;
  const intro = [];
  for (const line of text.split(/\r?\n/)) {
    const m = /^##\s+(.+?)\s*$/.exec(line);
    if (m) { current = { title: m[1], body: [] }; out.push(current); continue; }
    if (current) { current.body.push(line); continue; }
    const t = /^#\s+(.+?)\s*$/.exec(line);
    if (t && h1 === null) h1 = t[1];
    else intro.push(line);
  }
  if (out.length === 0 && h1 !== null) return [{ title: h1, body: intro.join("\n") }];
  return out.map((s) => ({ title: s.title, body: s.body.join("\n") }));
}

// A section counts as filled in once it has real content: something beyond
// hint comments, blank lines, table headers, empty table rows, and bullets
// that are empty or end in a bare label ("- Standup:"). One plain sentence
// right under the heading (the file's own description) doesn't count either,
// so only sections with a list or table are checked for that.
export function isFilled(body) {
  const text = body.replace(/<!--[\s\S]*?-->/g, "");
  const lines = text.split(/\r?\n/).map((l) => l.trim().replace(/\*\*|__/g, "")).filter(Boolean);
  const structured = lines.some((l) => /^([-*]|\d+\.|\|)/.test(l));
  let tableRow = 0;
  for (const line of lines) {
    if (line.startsWith("|")) {
      tableRow++;
      if (/^\|[\s:|-]+\|?$/.test(line)) continue;          // separator row
      if (tableRow === 1) continue;                         // header row
      const cells = line.split("|").slice(1, -1).map((c) => c.trim());
      if (cells.some(Boolean)) return true;
      continue;
    }
    tableRow = 0;
    if (/^([-*]|\d+\.)\s*(\[ \])?\s*$/.test(line)) continue;   // empty bullet
    if (/^([-*]|\d+\.)\s+[^:]+:\s*$/.test(line)) continue;      // bare label
    if (structured && !/^([-*]|\d+\.)/.test(line)) continue;    // prose next to a list or table
    return true;
  }
  return false;
}

// What Exercise 2 asks you to fill in: the onboarding context for your team.
export const ONBOARDING_FILES = ["Reference/me.md", "Reference/team.md", "Reference/glossary.md"];

export function check02(kit = KIT) {
  const results = [];
  const add = (ok, label) => results.push({ ok, label });

  add(existsSync(join(kit, ".obsidian", "app.json")), "Obsidian settings (.obsidian/app.json)");
  for (const f of ["AGENTS.md", "Home.md"]) add(existsSync(join(kit, f)), `${f} exists`);

  for (const rel of ONBOARDING_FILES) {
    const file = join(kit, rel);
    if (!existsSync(file)) {
      add(false, `${rel} exists (run scripts/setup.mjs first)`);
      continue;
    }
    for (const s of sections(readFileSync(file, "utf8"))) add(isFilled(s.body), `${rel}: ${s.title}`);
  }
  return results;
}

export const CHECKS = { "02": check02 };

export function report(results) {
  const lines = results.map((r) => `${r.ok ? "  ok " : "  -- "} ${r.label}`);
  const missing = results.filter((r) => !r.ok).length;
  lines.push(missing ? `\n${missing} to do. Fill those in, then run this again.` : "\nAll set.");
  return { text: lines.join("\n"), code: missing ? 1 : 0 };
}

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
