// Tests for the kit's content: playbook.md sections, exercise links, link
// style, and the dropped practice data. Node's built-in runner, no installs:
//   node --test tests/

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const KIT = join(ROOT, "ai-em-kit");
const playbook = readFileSync(join(KIT, "playbook.md"), "utf8");

const SKIP_DIRS = new Set([".git", "node_modules", "fonts"]);
const TEXT = /\.(md|mjs|js|json|html|css|txt)$/;

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

const mdLinks = (text) => [...text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)].map((m) => m[1]);

test("the playbook has sections 1 to 7, in order, and no others", () => {
  const headings = [...playbook.matchAll(/^## (\d+)\. /gm)].map((m) => Number(m[1]));
  assert.deepEqual(headings, [1, 2, 3, 4, 5, 6, 7]);
});

test("the playbook keeps the warning line at the top", () => {
  const firstQuote = playbook.split("\n").find((l) => l.startsWith(">"));
  assert.match(firstQuote, /sits where your AI tool can read it/);
  assert.match(firstQuote, /Leave out names/);
});

test("§1 uses the deck's staircase, not the old stages", () => {
  const s1 = playbook.split(/^## 2\. /m)[0];
  for (const stage of ["Individual", "Team", "Organization", "Domain"]) assert.match(s1, new RegExp(`\\| \\d\\. ${stage} \\|`));
  assert.doesNotMatch(s1, /Zapier|Unacceptable|Transformative/);
});

test("§2 is titled Context", () => {
  assert.match(playbook, /^## 2\. Context$/m);
});

test("§5 and §6 link to their exercise.md", () => {
  assert.ok(mdLinks(playbook).includes("exercises/05-shared-foundations/exercise.md"));
  assert.ok(mdLinks(playbook).includes("exercises/06-org-principles/exercise.md"));
});

test("every exercise folder linked from the playbook and kit README exists", () => {
  for (const file of ["playbook.md", "README.md"]) {
    const text = readFileSync(join(KIT, file), "utf8");
    const targets = mdLinks(text).filter((l) => l.startsWith("exercises/"));
    assert.ok(targets.length > 0, file);
    for (const t of targets) {
      const path = join(KIT, decodeURIComponent(t));
      assert.ok(existsSync(dirname(path)), `${file}: folder for ${t}`);
      assert.ok(existsSync(path), `${file}: ${t}`);
    }
  }
});

test("kit markdown uses standard links, never wikilinks", () => {
  // Inline code is skipped: the README names Obsidian's "Use [[Wikilinks]]" setting.
  for (const p of walk(KIT).filter((f) => f.endsWith(".md"))) {
    const prose = readFileSync(p, "utf8").replace(/`[^`\n]*`/g, "");
    assert.doesNotMatch(prose, /\[\[[^\]]+\]\]/, relative(ROOT, p));
  }
});

test("the dropped practice company appears nowhere in the repo", () => {
  const banned = new RegExp(["har", "bor"].join(""), "i");
  for (const p of walk(ROOT).filter((f) => TEXT.test(f))) {
    assert.doesNotMatch(readFileSync(p, "utf8"), banned, relative(ROOT, p));
  }
});

test("exercise files have no times or durations", () => {
  const files = [join(KIT, "playbook.md"), ...walk(join(KIT, "exercises")).filter((f) => f.endsWith(".md"))];
  for (const p of files) {
    assert.doesNotMatch(readFileSync(p, "utf8"), /\b\d+\s*(min|mins|minutes|hours?)\b/i, relative(ROOT, p));
  }
});

test("Exercise 5 has steps, a chat-only fallback and a worked example with human gates", () => {
  const ex = readFileSync(join(KIT, "exercises", "05-shared-foundations", "exercise.md"), "utf8");
  for (const s of ["Step 1. Audit", "Step 2.", "Step 3.", "Chat-only fallback", "Worked example", "**[H]**", "Trigger:"]) {
    assert.ok(ex.includes(s), s);
  }
});

test("Exercise 6 has steps, the six reference principles and an example", () => {
  const ex = readFileSync(join(KIT, "exercises", "06-org-principles", "exercise.md"), "utf8");
  const principles = ex.split("## Step 1.")[0].match(/^\d\. \*\*/gm) || [];
  assert.equal(principles.length, 6);
  for (const s of ["Step 1.", "Step 2.", "## Example", "How I'll know it's being followed"]) assert.ok(ex.includes(s), s);
});
