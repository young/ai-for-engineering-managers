#!/usr/bin/env node
// Exercise checks. No AI tool, no tokens. Node 18 or later, no npm installs.
//
// Usage (from inside ai-em-kit):
//   node scripts/check.mjs 02     is the vault set up, and is the Reference/ onboarding filled in?
//   node scripts/check.mjs 04     are your skills well formed, with matching .claude/ and .agents/ copies?
//
// Exit code 0 means everything passed; 1 means something is still to do.

import { existsSync, readFileSync, readdirSync } from "node:fs";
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

// Exercise 4: the skills written by new-skill.mjs (or by hand, or by an agent).
export const SKILL_DIRS = [".claude/skills", ".agents/skills"];

// The simple "key: value" lines of a YAML frontmatter block. Enough for
// name and description; quoted values are unquoted.
export function frontmatter(markdown) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/.exec(markdown);
  if (!m) return null;
  const out = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (!kv) continue;
    let v = kv[2].trim();
    if (/^".*"$/.test(v)) v = v.slice(1, -1).replace(/\\(["\\])/g, "$1");
    else if (/^'.*'$/.test(v)) v = v.slice(1, -1).replace(/''/g, "'");
    out[kv[1]] = v;
  }
  return out;
}

const hasText = (body) => body.split(/\r?\n/).some((l) => l.trim() && !/^<!--.*-->$/.test(l.trim()));
const hasBullet = (body) => body.split(/\r?\n/).some((l) => /^\s*([-*]|\d+\.)\s+\S/.test(l) && !/\(fill in:/.test(l));

// The checks for one SKILL.md, as [ok, label] pairs.
export function checkSkill(folder, markdown) {
  const out = [];
  const fm = frontmatter(markdown);
  out.push([!!fm, "has frontmatter (--- at the top)"]);
  out.push([!!fm && fm.name === folder, `name matches its folder ("${folder}")`]);
  const desc = (fm && fm.description) || "";
  const realDesc = !!desc && !/\(fill in:/.test(desc);
  out.push([realDesc, "has a description"]);
  out.push([realDesc && /\bwhen\b/i.test(desc), 'description says when to use it ("Use when…")']);
  const secs = sections(markdown);
  const find = (re, test) => secs.some((s) => re.test(s.title) && test(s.body));
  out.push([find(/step|process|instruction|workflow/i, hasText), "has a steps section (## Steps)"]);
  out.push([find(/output|stop|done|finish|summary|result/i, hasText), "has a stop or output section (## Output, ## Stop or ## When it's done)"]);
  out.push([find(/rule/i, hasBullet), "has at least one rule (a bullet under ## Rules)"]);
  return out;
}

const subfolders = (dir) => existsSync(dir)
  ? readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
  : [];
const norm = (s) => s.replace(/\r\n/g, "\n");

export function check04(kit = KIT) {
  const results = [];
  const add = (ok, label) => results.push({ ok, label });
  const names = [...new Set(SKILL_DIRS.flatMap((d) => subfolders(join(kit, d))))].sort();
  if (!names.length) {
    add(false, "at least one skill in .claude/skills/ (run scripts/new-skill.mjs first)");
    return results;
  }
  for (const name of names) {
    const copies = SKILL_DIRS.map((d) => {
      const file = join(kit, d, name, "SKILL.md");
      return existsSync(file) ? readFileSync(file, "utf8") : null;
    });
    for (let i = 0; i < SKILL_DIRS.length; i++) {
      add(copies[i] !== null, `${name}: ${SKILL_DIRS[i]}/${name}/SKILL.md exists`);
    }
    const md = copies.find((c) => c !== null);
    if (md == null) continue;
    for (const [ok, label] of checkSkill(name, md)) add(ok, `${name}: ${label}`);
    if (copies.every((c) => c !== null)) {
      add(norm(copies[0]) === norm(copies[1]), `${name}: the .claude and .agents copies match`);
    }
  }
  return results;
}

export const CHECKS = { "02": check02, "04": check04 };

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
