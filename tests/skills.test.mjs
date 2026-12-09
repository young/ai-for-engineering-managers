// Tests for Exercise 4: skill-files.js (shared by skill-builder.html and
// new-skill.mjs), new-skill.mjs, check.mjs 04, and the skill-builder page.
//   node --test tests/

import { test, describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const KIT = join(ROOT, "ai-em-kit");
const require = createRequire(import.meta.url);
const S = require(join(KIT, "scripts", "skill-files.js"));
const { checkSkill, frontmatter } = await import(join(KIT, "scripts", "check.mjs"));

let work, kit;
beforeEach(() => {
  work = mkdtempSync(join(tmpdir(), "ai-em-skills-"));
  cpSync(KIT, join(work, "ai-em-kit"), {
    recursive: true,
    filter: (src) => !/[\\/]\.(claude|agents)([\\/]|$)/.test(src.slice(KIT.length)),
  });
  kit = join(work, "ai-em-kit");
});
afterEach(() => rmSync(work, { recursive: true, force: true }));

function run(script, args = [], cwd = kit) {
  const r = spawnSync(process.execPath, [join(kit, "scripts", script), ...args], {
    cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
  });
  return { code: r.status, out: r.stdout + r.stderr };
}
function answersFile(a, name = "skill.json") {
  const p = join(work, name);
  writeFileSync(p, JSON.stringify(a));
  return p;
}
const read = (p) => readFileSync(join(kit, p), "utf8");
const skillPaths = (name) => [`.claude/skills/${name}/SKILL.md`, `.agents/skills/${name}/SKILL.md`];

describe("skill-files.js (the shared generator)", () => {
  test("every starter builds a SKILL.md that passes check 04", () => {
    for (const id of Object.keys(S.STARTERS).filter((k) => !k.startsWith("blank"))) {
      const skill = S.buildSkill(S.starterAnswers(id));
      for (const [ok, label] of checkSkill(skill.name, skill.content)) assert.ok(ok, `${id}: ${label}`);
      assert.deepEqual(S.lint(S.starterAnswers(id)), [], id);
    }
  });

  test("1:1 prep reads People/ and Notes/, quotes sources, and runs only when called", () => {
    const { name, content } = S.buildSkill(S.starterAnswers("one-on-one-prep"));
    assert.equal(name, "one-on-one-prep");
    const fm = frontmatter(content);
    assert.equal(fm.name, "one-on-one-prep");
    assert.equal(fm["disable-model-invocation"], "true");
    assert.ok(S.saysWhen(fm.description));
    assert.match(content, /`People\/<name>\.md`/);
    assert.match(content, /`Notes\/` in this vault/);
    assert.match(content, /quotes its source/);
    assert.match(content, /^## Output$/m);
    assert.match(content, /^## Stop$/m);
  });

  test("the meeting recap starter reads from any one source, never invents owners, and only drafts the email", () => {
    const a = S.starterAnswers("meeting-recap");
    assert.equal(a.type, "artifact");
    assert.equal(a.anySource, true);
    assert.deepEqual(a.sources, ["notes", "email", "drive", "other"]);
    const { content } = S.buildSkill(a);
    assert.ok(S.saysWhen(frontmatter(content).description));
    assert.match(content, /Read the meeting notes I point you to: a note in `Notes\/`, an email in Gmail or Outlook/);
    assert.match(content, /Read only from the one of these I point you to/);
    assert.match(content, /- Email \(Gmail, Outlook\) \(connector\)/);
    // One check for the chosen source, not a stop for every connector.
    assert.equal((content.match(/is available and signed in/g) || []).length, 0);
    assert.equal((content.match(/check that it's available and signed in/g) || []).length, 1);
    const all = S.buildSkill({ ...a, anySource: false }).content;
    assert.match(all, /Check that Email \(Gmail, Outlook\) is available/);
    assert.match(content, /\*\*Action items:\*\*/);
    assert.match(content, /Never invent an owner or a due date/);
    assert.match(content, /Never send the email/);
    assert.match(content, /Draft only; never send or post anything\./);
  });

  test("interview starters need no data and ask one round at a time", () => {
    for (const id of ["devils-advocate", "pre-mortem"]) {
      const a = S.starterAnswers(id);
      assert.deepEqual(a.sources, []);
      const { content } = S.buildSkill(a);
      assert.doesNotMatch(content, /^## Sources$/m);
      assert.match(content, /one (round|point) at a time/);
      assert.match(content, /^## When it's done$/m);
    }
  });

  test("each connector adds an availability step and the failed-source rule", () => {
    const a = { ...S.starterAnswers("one-on-one-prep"), sources: ["people", "slack", "other"], otherSource: "Wiki", rules: [] };
    const { content } = S.buildSkill(a);
    assert.match(content, /^1\. Check that Slack is available and signed in\. If it isn't, stop and say so\.$/m);
    assert.match(content, /^2\. Check that Wiki is available and signed in/m);
    assert.match(content, /- Report any source that failed; never smooth over a gap\./);
    assert.equal(content.match(/Report any source that failed/g).length, 1);
    const noConn = S.buildSkill({ ...a, sources: ["people"] }).content;
    assert.doesNotMatch(noConn, /Report any source that failed/);
  });

  test("ticked rules and my own rule end up under ## Rules", () => {
    const a = { ...S.starterAnswers("devils-advocate"), rules: ["options", "method-first"], ownRule: "Attendance means an accepted RSVP." };
    const rules = S.buildSkill(a).content.split("## Rules")[1];
    assert.match(rules, /- Give 2–3 options/);
    assert.match(rules, /- State the method/);
    assert.match(rules, /- Attendance means an accepted RSVP\./);
  });

  test("names become safe folder names", () => {
    assert.equal(S.slugify("My 1:1 Prep!"), "my-1-1-prep");
    assert.equal(S.slugify("../../etc/passwd"), "etc-passwd");
    assert.equal(S.buildSkill({ name: "" }).name, "my-skill");
  });

  test("quotes descriptions that YAML would misread, and check 04 reads them back", () => {
    const desc = 'Does "this": a thing. Use when I ask.';
    const { content } = S.buildSkill({ ...S.starterAnswers("blank-artifact"), name: "x", description: desc });
    assert.equal(frontmatter(content).description, desc);
  });

  test("lint asks for Use when, a rule, and disable-model-invocation for People/", () => {
    const w = S.lint({ type: "artifact", name: "x", description: "Does a thing.", sources: ["people"] }).join("\n");
    assert.match(w, /Use when/);
    assert.match(w, /disable-model-invocation/);
    assert.match(w, /at least one rule/);
  });

  test("unavailable types and unknown values are dropped", () => {
    const n = S.normalize({ type: "measurement", rules: ["draft-only", "bogus"], sources: ["slack", "/etc"], path: "/tmp" });
    assert.equal(n.type, "artifact");
    assert.deepEqual(n.rules, ["draft-only"]);
    assert.deepEqual(n.sources, ["slack"]);
    assert.ok(!("path" in n));
  });

  test("the agent prompt interviews one round at a time and writes both copies", () => {
    const p = S.buildAgentPrompt(S.starterAnswers("one-on-one-prep"));
    assert.match(p, /one question per round/i);
    assert.match(p, /recommended answer/);
    assert.match(p, /\.claude\/skills\/<name>\/SKILL\.md/);
    assert.match(p, /\.agents\/skills\/<name>\/SKILL\.md/);
    assert.match(p, /check\.mjs 04/);
    assert.match(p, /Use when/);
  });
});

describe("new-skill.mjs", () => {
  test("writes identical copies to .claude/skills and .agents/skills", () => {
    const a = S.starterAnswers("one-on-one-prep");
    const r = run("new-skill.mjs", ["--answers", answersFile(a)]);
    assert.equal(r.code, 0, r.out);
    const [c, g] = skillPaths("one-on-one-prep").map(read);
    assert.equal(c, g);
    assert.equal(c, S.buildSkill(a).content, "same output as the page");
    assert.match(r.out, /check\.mjs 04/);
  });

  test("never overwrites without --force, and writes neither copy", () => {
    const f = answersFile(S.starterAnswers("devils-advocate"));
    run("new-skill.mjs", ["--answers", f]);
    const [claude] = skillPaths("devils-advocate");
    writeFileSync(join(kit, claude), "my edits");
    rmSync(join(kit, skillPaths("devils-advocate")[1]));
    const r = run("new-skill.mjs", ["--answers", f]);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /already there/);
    assert.equal(read(claude), "my edits");
    assert.ok(!existsSync(join(kit, skillPaths("devils-advocate")[1])));
  });

  test("--force replaces both copies", () => {
    const f = answersFile(S.starterAnswers("devils-advocate"));
    run("new-skill.mjs", ["--answers", f]);
    writeFileSync(join(kit, skillPaths("devils-advocate")[0]), "my edits");
    const r = run("new-skill.mjs", ["--answers", f, "--force"]);
    assert.equal(r.code, 0, r.out);
    assert.match(read(skillPaths("devils-advocate")[0]), /^name: devils-advocate$/m);
  });

  test("--starter works with no answers file", () => {
    const r = run("new-skill.mjs", ["--starter", "pre-mortem"]);
    assert.equal(r.code, 0, r.out);
    assert.ok(existsSync(join(kit, skillPaths("pre-mortem")[1])));
  });

  test("writes under the kit even when run from the workbook folder", () => {
    const r = run("new-skill.mjs", ["--starter", "pre-mortem"], work);
    assert.equal(r.code, 0, r.out);
    assert.ok(existsSync(join(kit, skillPaths("pre-mortem")[0])));
    assert.ok(!existsSync(join(work, ".claude")));
  });

  test("a hostile name can't escape the skills folder", () => {
    const r = run("new-skill.mjs", ["--answers", answersFile({ ...S.starterAnswers("pre-mortem"), name: "../../../evil" })]);
    assert.equal(r.code, 0, r.out);
    assert.ok(existsSync(join(kit, ".claude", "skills", "evil", "SKILL.md")));
    assert.ok(!existsSync(join(work, "evil")));
  });

  test("clear errors for missing or broken files, bad starters and unknown options", () => {
    let r = run("new-skill.mjs", []);
    assert.equal(r.code, 2);
    assert.match(r.out, /--answers/);
    r = run("new-skill.mjs", ["--answers", join(work, "nope.json")]);
    assert.equal(r.code, 2);
    assert.match(r.out, /Can't find the answers file/);
    writeFileSync(join(work, "bad.json"), "{not json");
    r = run("new-skill.mjs", ["--answers", join(work, "bad.json")]);
    assert.equal(r.code, 2);
    assert.match(r.out, /isn't valid JSON/);
    r = run("new-skill.mjs", ["--starter", "nope"]);
    assert.equal(r.code, 2);
    assert.match(r.out, /No starter/);
    r = run("new-skill.mjs", ["--bogus"]);
    assert.equal(r.code, 2);
    assert.match(r.out, /Unknown option/);
    assert.ok(!existsSync(join(kit, ".claude")));
  });
});

describe("check.mjs 04", () => {
  test("with no skills: fails and says to run new-skill.mjs", () => {
    const r = run("check.mjs", ["04"]);
    assert.equal(r.code, 1);
    assert.match(r.out, /run scripts\/new-skill\.mjs first/);
  });

  test("passes for skills written by new-skill.mjs, and accepts '4'", () => {
    run("new-skill.mjs", ["--starter", "one-on-one-prep"]);
    run("new-skill.mjs", ["--starter", "devils-advocate"]);
    const r = run("check.mjs", ["4"]);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /All set/);
  });

  test("flags a name that doesn't match its folder, and copies that differ", () => {
    run("new-skill.mjs", ["--starter", "one-on-one-prep"]);
    const [c] = skillPaths("one-on-one-prep");
    writeFileSync(join(kit, c), read(c).replace("name: one-on-one-prep", "name: prep"));
    const r = run("check.mjs", ["04"]);
    assert.equal(r.code, 1);
    assert.match(r.out, /-- +one-on-one-prep: name matches its folder/);
    assert.match(r.out, /-- +one-on-one-prep: the \.claude and \.agents copies match/);
  });

  test("flags a missing copy", () => {
    run("new-skill.mjs", ["--starter", "pre-mortem"]);
    rmSync(join(kit, ".agents"), { recursive: true });
    const r = run("check.mjs", ["04"]);
    assert.equal(r.code, 1);
    assert.match(r.out, /-- +pre-mortem: \.agents\/skills\/pre-mortem\/SKILL\.md exists/);
  });

  test("flags a hand-written skill with no when, no steps, no output and no rules", () => {
    for (const d of [".claude/skills/bare", ".agents/skills/bare"]) {
      mkdirSync(join(kit, d), { recursive: true });
      writeFileSync(join(kit, d, "SKILL.md"), "---\nname: bare\ndescription: Does things.\n---\n\n# Bare\n\nJust do it.\n");
    }
    const r = run("check.mjs", ["04"]);
    assert.equal(r.code, 1);
    for (const s of ["says when to use it", "steps section", "stop or output section", "at least one rule"]) {
      assert.match(r.out, new RegExp(`-- +bare: [^\\n]*${s}`), s);
    }
    assert.match(r.out, /ok +bare: name matches its folder/);
  });

  test("a blank starter's placeholders don't pass", () => {
    run("new-skill.mjs", ["--starter", "blank-artifact"]);
    const r = run("check.mjs", ["04"]);
    assert.equal(r.code, 1);
    assert.match(r.out, /-- +my-skill: has a description/);
    assert.match(r.out, /-- +my-skill: has at least one rule/);
  });

  test("CRLF line endings (Windows editors) still pass and still match", () => {
    run("new-skill.mjs", ["--starter", "devils-advocate"]);
    const [c] = skillPaths("devils-advocate");
    writeFileSync(join(kit, c), read(c).replace(/\n/g, "\r\n"));
    assert.equal(run("check.mjs", ["04"]).code, 0);
  });
});

describe("skill-builder.html", () => {
  // The page's script lives in js/skill-page.js (the CSP allows no inline scripts).
  const html = readFileSync(join(ROOT, "skill-builder.html"), "utf8") + readFileSync(join(ROOT, "js", "skill-page.js"), "utf8");

  test("has a field for every answer the generator reads", () => {
    for (const k of S.SKILL_KEYS) assert.match(html, new RegExp(`id="${k}"`), k);
    for (const keys of Object.values(S.BLANKS)) for (const [k] of keys) assert.match(html, new RegExp(`id="${k}"`), k);
    assert.match(html, /src="ai-em-kit\/scripts\/skill-files\.js"/);
  });

  test("builds its type, rule and source choices from the shared module", () => {
    assert.match(html, /S\.TYPES\.forEach/);
    assert.match(html, /S\.RULES\.forEach/);
    assert.match(html, /S\.SOURCES\.filter/);
    assert.match(html, /S\.SKILL_KEYS\.forEach/);
    assert.ok(S.TYPES.some((t) => !t.available), "later types show as coming later");
    assert.match(html, /Coming later/);
  });

  test("downloads skill-<name>.json, marks the agent tab as costing tokens, and offers the chat fallback", () => {
    assert.match(html, /"skill-" \+ name \+ "\.json"/);
    assert.match(html, /costs tokens/i);
    assert.match(html, /Copy SKILL\.md/);
    assert.match(html, /disable-model-invocation/);
    assert.match(html, /Use when/);
  });

  test("keeps page CSS in the page and prints cleanly", () => {
    assert.match(html, /<link rel="stylesheet" href="style\.css">/);
    assert.match(html, /@media print/);
  });
});

describe("repo", () => {
  test(".gitignore keeps attendee skills out of history", () => {
    const ignore = readFileSync(join(ROOT, ".gitignore"), "utf8").split(/\r?\n/);
    assert.ok(ignore.includes("ai-em-kit/.claude/skills/"));
    assert.ok(ignore.includes("ai-em-kit/.agents/skills/"));
  });

  test("the exercise has the six steps and a chat-only fallback", () => {
    const md = readFileSync(join(KIT, "exercises", "04-skills", "exercise.md"), "utf8");
    for (let i = 1; i <= 6; i++) assert.match(md, new RegExp(`^## Step ${i}\\. `, "m"), `Step ${i}`);
    assert.match(md, /first message/);
    assert.match(md, /new-skill\.mjs --answers/);
    assert.match(md, /check\.mjs 04/);
    assert.doesNotMatch(md, /\b\d+\s?min(ute)?s?\b/i);
  });
});
