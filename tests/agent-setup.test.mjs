// Deterministic half of direction D: the answers files the setup skills tell
// the agent to write go through the real scripts, give the same bytes as the
// scripted path, and pass the checks once Reference/ is filled in.
// Run: node --test test/   (from d-agent-setup/)
import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync, readdirSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const WORKBOOK = join(HERE, "..");
const require = createRequire(import.meta.url);

// Copy only the files git tracks (or would track), so a local vault in the
// working tree never leaks into the test.
function copy() {
  const dir = mkdtempSync(join(tmpdir(), "d-agent-"));
  const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { cwd: WORKBOOK, encoding: "utf8" })
    .split("\n").filter(Boolean);
  for (const f of files) {
    if (!existsSync(join(WORKBOOK, f))) continue;
    mkdirSync(dirname(join(dir, f)), { recursive: true });
    cpSync(join(WORKBOOK, f), join(dir, f));
  }
  return dir;
}
const node = (cwd, ...args) => spawnSync(process.execPath, args, { cwd, encoding: "utf8" });

// Pull the example JSON block straight out of the skill, so the test follows the doc.
function skillExample(dir) {
  const md = readFileSync(join(dir, ".agents/skills/setup-vault/SKILL.md"), "utf8");
  const m = /```json\n([\s\S]*?)```/.exec(md);
  assert.ok(m, "setup-vault SKILL.md has a json example");
  return JSON.parse(m[1]);
}

const FILL = {
  "Reference/me.md": [
    ["## What my team owns\n\n- ", "## What my team owns\n\n- Checkout and payment APIs"],
    ["## Current priorities\n\n<!-- A few lines. Link to the real goals or roadmap rather than copying them. -->\n\n- ",
      "## Current priorities\n\n<!-- A few lines. Link to the real goals or roadmap rather than copying them. -->\n\n- Cut checkout errors"],
    ["## How I like to work\n\n-", "## How I like to work\n\n- Written updates over meetings"],
  ],
  "Reference/team.md": [
    ["- Standup: ", "- Standup: daily, async in chat"],
    ["| Channel | What it's for | Watch or skim |\n|---|---|---|\n| | | |", "| Channel | What it's for | Watch or skim |\n|---|---|---|\n| #payments | team chat | watch |"],
    ["- Repos: ", "- Repos: payments-api"],
  ],
  "Reference/glossary.md": [["| Term | Meaning |\n|---|---|\n| | |", "| Term | Meaning |\n|---|---|\n| PSP | payment service provider |"]],
};

test("setup-vault: the skill's answers JSON gives byte-identical files to buildFiles, and check 02 passes once filled", () => {
  const dir = copy();
  try {
    const kit = join(dir, "ai-em-kit");
    const answers = skillExample(dir);
    mkdirSync(join(dir, ".answers"));
    writeFileSync(join(dir, ".answers/vault-answers.json"), JSON.stringify(answers, null, 2));

    const run = node(dir, "ai-em-kit/scripts/setup.mjs", "--answers", ".answers/vault-answers.json");
    assert.equal(run.status, 0, run.stderr);

    // Same bytes as the scripted path (buildFiles is what setup.html downloads feed).
    const { buildFiles } = require(join(kit, "scripts/vault-files.js"));
    const today = todayStr();
    for (const f of buildFiles(answers, today)) {
      assert.equal(readFileSync(join(kit, f.path), "utf8"), f.content, f.path);
    }
    assert.ok(existsSync(join(kit, "CLAUDE.md")), "claude: true writes CLAUDE.md");
    assert.ok(existsSync(join(kit, "People/Sam Lee.md")));

    // The cleanup command from the skill works and leaves nothing behind.
    const del = node(dir, "-e", "require('fs').rmSync('.answers',{recursive:true,force:true})");
    assert.equal(del.status, 0);
    assert.ok(!existsSync(join(dir, ".answers")));

    // Before filling in: check fails. After: passes.
    assert.equal(node(dir, "ai-em-kit/scripts/check.mjs", "02").status, 1);
    for (const [rel, edits] of Object.entries(FILL)) {
      let s = readFileSync(join(kit, rel), "utf8");
      for (const [from, to] of edits) { assert.ok(s.includes(from), `${rel} has: ${from.slice(0, 30)}`); s = s.replace(from, to); }
      writeFileSync(join(kit, rel), s);
    }
    const ok = node(dir, "ai-em-kit/scripts/check.mjs", "02");
    assert.equal(ok.status, 0, ok.stdout);

    // Second run without --force keeps every file (never overwrites).
    mkdirSync(join(dir, ".answers"));
    writeFileSync(join(dir, ".answers/vault-answers.json"), JSON.stringify(answers));
    const again = node(dir, "ai-em-kit/scripts/setup.mjs", "--answers", ".answers/vault-answers.json");
    assert.match(again.stdout, /0 created, 0 replaced/);
    assert.equal(node(dir, "ai-em-kit/scripts/check.mjs", "02").status, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

function todayStr() {
  const d = new Date(), p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

test("build-skill: a starter-based answers JSON goes through preview and new-skill.mjs, and check 04 passes", () => {
  const dir = copy();
  try {
    const S = require(join(dir, "ai-em-kit/scripts/skill-files.js"));
    const answers = { ...S.starterAnswers("one-on-one-prep"), ownRule: "Skip anything older than a quarter." };
    mkdirSync(join(dir, ".answers"));
    writeFileSync(join(dir, ".answers/skill.json"), JSON.stringify(answers, null, 2));

    // The preview one-liner from the skill, run as written there.
    const md = readFileSync(join(dir, ".agents/skills/build-skill/SKILL.md"), "utf8");
    const preview = /`(node -e "const S=[^`]+)`/.exec(md)[1];
    const pv = execFileSync("sh", ["-c", preview], { cwd: dir, encoding: "utf8" });
    assert.ok(pv.startsWith(S.buildSkill(answers).content));

    const run = node(dir, "ai-em-kit/scripts/new-skill.mjs", "--answers", ".answers/skill.json");
    assert.equal(run.status, 0, run.stderr);
    for (const d of [".claude/skills", ".agents/skills"]) {
      assert.equal(readFileSync(join(dir, "ai-em-kit", d, "one-on-one-prep/SKILL.md"), "utf8"), S.buildSkill(answers).content);
    }
    assert.equal(node(dir, "ai-em-kit/scripts/check.mjs", "04").status, 0);

    // Existing skill: refuses without --force.
    assert.equal(node(dir, "ai-em-kit/scripts/new-skill.mjs", "--answers", ".answers/skill.json").status, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the workbook's own skills: tracked paths, identical copies, well formed", async () => {
  const { checkSkill } = await import(join(WORKBOOK, "ai-em-kit/scripts/check.mjs"));
  const names = readdirSync(join(WORKBOOK, ".agents/skills"));
  assert.deepEqual(names.sort(), ["build-skill", "setup-vault"]);
  for (const name of names) {
    const a = readFileSync(join(WORKBOOK, ".agents/skills", name, "SKILL.md"), "utf8");
    const c = readFileSync(join(WORKBOOK, ".claude/skills", name, "SKILL.md"), "utf8");
    assert.equal(a, c, `${name}: .claude and .agents copies match`);
    for (const [ok, label] of checkSkill(name, a)) assert.ok(ok, `${name}: ${label}`);
  }
  // Not swallowed by the attendee-skill ignores (those are under ai-em-kit/ only).
  for (const p of [".agents/skills/setup-vault/SKILL.md", ".claude/skills/setup-vault/SKILL.md"]) {
    const ignored = spawnSync("git", ["check-ignore", "-q", "--no-index", p], { cwd: WORKBOOK });
    assert.equal(ignored.status, 1, `${p} is not gitignored`);
  }
  // The attendee-skill ignores still catch attendee skills.
  const att = spawnSync("git", ["check-ignore", "-q", "--no-index", "ai-em-kit/.agents/skills/x/SKILL.md"], { cwd: WORKBOOK });
  assert.equal(att.status, 0, "attendee skills stay ignored");
  const tmp = spawnSync("git", ["check-ignore", "-q", "--no-index", ".answers/vault-answers.json"], { cwd: WORKBOOK });
  assert.equal(tmp.status, 0, ".answers/ is gitignored");
  assert.equal(readFileSync(join(WORKBOOK, "CLAUDE.md"), "utf8").trim(), "@AGENTS.md");
});
