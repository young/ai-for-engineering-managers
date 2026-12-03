// Tests for the Exercise 2 vault setup: vault-files.js (shared by setup.html
// and setup.mjs), setup.mjs, check.mjs 02, and the site pages built so far.
// Node's built-in runner, no installs:
//   node --test tests/

import { test, describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const KIT = join(ROOT, "ai-em-kit");
const require = createRequire(import.meta.url);
const V = require(join(KIT, "scripts", "vault-files.js"));
const { sections, isFilled, ONBOARDING_FILES } = await import(join(KIT, "scripts", "check.mjs"));

const ANSWERS = {
  name: "Alex Rivera",
  role: "Engineering Manager",
  team: "Payments Platform",
  company: "Acme",
  manager: "Jordan Kim, Director",
  cadence: "Weekly",
  reports: "Sam Lee, Senior Engineer\nPriya Shah - Staff Engineer\n\n",
  stakeholders: "Chris Ota, Product Manager",
  tracker: "Linear",
  chat: "Slack",
  docs: "Notion",
  editor: "Obsidian",
  claude: true,
};

// Each test gets a fresh copy of the workbook in a temp folder, as an attendee would.
let work, kit;
beforeEach(() => {
  work = mkdtempSync(join(tmpdir(), "ai-em-test-"));
  cpSync(KIT, join(work, "ai-em-kit"), { recursive: true });
  kit = join(work, "ai-em-kit");
});
afterEach(() => rmSync(work, { recursive: true, force: true }));

function run(script, args = [], cwd = work) {
  const r = spawnSync(process.execPath, [join(kit, "scripts", script), ...args], {
    cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
  });
  return { code: r.status, out: r.stdout + r.stderr };
}
const read = (p) => readFileSync(join(kit, p), "utf8");
function answersFile(a = ANSWERS) {
  const p = join(work, "vault-answers.json");
  writeFileSync(p, JSON.stringify(a));
  return p;
}
function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}
const stripCode = (md) => md.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
function brokenLinks(file) {
  const bad = [];
  for (const [, href] of stripCode(readFileSync(file, "utf8")).matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^(https?:|mailto:|#)/.test(href)) continue;
    if (!existsSync(join(dirname(file), decodeURI(href.split("#")[0])))) bad.push(href);
  }
  return bad;
}
// Put real content into every section check.mjs 02 looks at.
function fillOnboarding() {
  for (const rel of ONBOARDING_FILES) {
    const md = read(rel)
      .replace(/^(## .+)$/gm, "$1\n\n- something real")
      .replace(/^\| \| \|$/m, "| ACME | A thing we say |");
    writeFileSync(join(kit, rel), md);
  }
}

describe("vault-files.js (the shared file list)", () => {
  const files = V.buildFiles(ANSWERS, "2026-12-03");
  const paths = files.map((f) => f.path);

  test("creates the vault's core files and folders", () => {
    for (const p of ["AGENTS.md", "CLAUDE.md", "Home.md", "Inbox.md", ".gitignore",
      "Reference/me.md", "Reference/team.md", "Reference/glossary.md", "People/README.md",
      "Notes/README.md", "Projects/README.md", "Research/README.md", "Archive/README.md",
      "Career/brag-doc.md", "_Templates/Person.md", "_Prompts/draft.md"]) {
      assert.ok(paths.includes(p), p);
    }
  });

  test("never writes over the workshop's own files", () => {
    for (const p of paths) {
      assert.ok(!/^(playbook\.md|README\.md|exercises\/|scripts\/|templates\/)/.test(p), p);
    }
  });

  test("one People note per person, with manager and stakeholders, no duplicates", () => {
    const people = paths.filter((p) => p.startsWith("People/") && p !== "People/README.md").sort();
    assert.deepEqual(people, ["People/Chris Ota.md", "People/Jordan Kim.md", "People/Priya Shah.md", "People/Sam Lee.md"]);
    const dup = V.buildFiles({ reports: "Sam Lee, A\nsam lee, B" }, "2026-12-03");
    assert.equal(dup.filter((f) => f.path.startsWith("People/") && f.path !== "People/README.md").length, 1);
  });

  test("uses standard markdown links, never wikilinks", () => {
    for (const f of files) assert.doesNotMatch(stripCode(f.content), /\[\[[^\]]+\]\]/, f.path);
    assert.match(files.find((f) => f.path === "Reference/team.md").content, /\[Sam Lee\]\(\.\.\/People\/Sam%20Lee\.md\)/);
    assert.match(files.find((f) => f.path === "Home.md").content, /\[Sam Lee\]\(People\/Sam%20Lee\.md\)/);
  });

  test("CLAUDE.md only when asked for", () => {
    assert.ok(!V.buildFiles({}, "2026-12-03").some((f) => f.path === "CLAUDE.md"));
    assert.equal(files.find((f) => f.path === "CLAUDE.md").content.trim(), "@AGENTS.md");
  });

  test("People/ is git-ignored and flagged as sensitive", () => {
    assert.match(files.find((f) => f.path === ".gitignore").content, /^People\/$/m);
    assert.match(files.find((f) => f.path === "People/README.md").content, /Sensitive/);
    assert.match(files.find((f) => f.path === "AGENTS.md").content, /People\/ is sensitive/);
  });

  test("team.md carries the onboarding sections, with the chosen tools named", () => {
    const team = files.find((f) => f.path === "Reference/team.md").content;
    for (const h of ["Direct reports", "Manager, peers and stakeholders", "Team rituals", "Channels", "Systems and docs"]) {
      assert.match(team, new RegExp(`^## ${h}$`, "m"), h);
    }
    assert.match(team, /Each Slack channel/);
    assert.match(team, /Work tracking \(Linear\)/);
  });

  test("quotes YAML values that need it", () => {
    const f = V.buildFiles({ reports: "Ana Ruiz, Lead: Platform" }, "2026-12-03");
    assert.match(f.find((x) => x.path === "People/Ana Ruiz.md").content, /^role: "Lead: Platform"$/m);
  });

  test("parsePeople accepts commas, dashes and tabs, and strips unsafe file characters", () => {
    const p = V.parsePeople("A One, Role\nB Two - Role\nC Three\tRole\nD/Four?\n", "report");
    assert.deepEqual(p.map((x) => x.file), ["A One", "B Two", "C Three", "DFour"]);
    assert.equal(p[3].role, "");
  });

  test("the agent prompt contains every file and refuses to run outside the kit", () => {
    const prompt = V.buildPrompt(files);
    for (const p of paths) assert.ok(prompt.includes(`=== FILE: ${p} ===`), p);
    assert.match(prompt, /playbook\.md` and `scripts\/setup\.mjs` must both be here/);
  });

  test("works with no answers at all", () => {
    const f = V.buildFiles({}, "2026-12-03");
    assert.match(f.find((x) => x.path === "Reference/me.md").content, /Your Name/);
  });
});

describe("setup.mjs", () => {
  test("with an answers file: writes the vault and the Obsidian settings", () => {
    const r = run("setup.mjs", ["--answers", answersFile()]);
    assert.equal(r.code, 0, r.out);
    const app = JSON.parse(read(".obsidian/app.json"));
    assert.equal(app.useMarkdownLinks, true);
    assert.equal(app.newLinkFormat, "relative");
    assert.match(read("Reference/me.md"), /\*\*Name:\*\* Alex Rivera/);
    assert.ok(existsSync(join(kit, "People", "Sam Lee.md")));
    assert.ok(existsSync(join(kit, "CLAUDE.md")));
    assert.match(r.out, /Check your company's policy/);
    assert.match(r.out, /check\.mjs 02/);
  });

  test("with no answers: placeholders, and says so", () => {
    const r = run("setup.mjs");
    assert.equal(r.code, 0, r.out);
    assert.match(read("Reference/me.md"), /Your Name/);
    assert.match(r.out, /No answers file/);
  });

  test("every link in the written vault points to a file that exists", () => {
    run("setup.mjs", ["--answers", answersFile()]);
    for (const f of walk(kit).filter((p) => p.endsWith(".md"))) {
      assert.deepEqual(brokenLinks(f), [], f);
    }
  });

  test("leaves the workshop files alone", () => {
    const before = read("playbook.md");
    run("setup.mjs", ["--answers", answersFile(), "--force"]);
    assert.equal(read("playbook.md"), before);
    assert.ok(existsSync(join(kit, "exercises", "02-instant-onboarding", "exercise.md")));
  });

  test("running twice keeps the attendee's edits", () => {
    run("setup.mjs", ["--answers", answersFile()]);
    writeFileSync(join(kit, "Reference", "me.md"), "my edits");
    const r = run("setup.mjs", ["--answers", answersFile()]);
    assert.equal(r.code, 0, r.out);
    assert.equal(read("Reference/me.md"), "my edits");
    assert.match(r.out, /0 created/);
    assert.match(r.out, /left alone/);
  });

  test("--force replaces existing files", () => {
    run("setup.mjs");
    writeFileSync(join(kit, "Reference", "me.md"), "my edits");
    const r = run("setup.mjs", ["--force", "--answers", answersFile()]);
    assert.equal(r.code, 0, r.out);
    assert.match(read("Reference/me.md"), /Alex Rivera/);
  });

  test("works from inside the kit as well as from the workbook folder", () => {
    const r = run("setup.mjs", ["--answers", answersFile()], kit);
    assert.equal(r.code, 0, r.out);
    assert.ok(existsSync(join(kit, "Home.md")));
    assert.ok(!existsSync(join(kit, "ai-em-kit")), "must not nest a second kit");
  });

  test("ignores unknown keys in the answers file", () => {
    const r = run("setup.mjs", ["--answers", answersFile({ name: "Alex", path: "/tmp/elsewhere", evil: 1 })]);
    assert.equal(r.code, 0, r.out);
    assert.ok(!existsSync("/tmp/elsewhere/Home.md"));
    assert.ok(existsSync(join(kit, "Home.md")));
  });

  test("clear errors for a missing or broken answers file, and unknown options", () => {
    let r = run("setup.mjs", ["--answers", join(work, "nope.json")]);
    assert.equal(r.code, 2);
    assert.match(r.out, /Can't find the answers file/);
    writeFileSync(join(work, "bad.json"), "{not json");
    r = run("setup.mjs", ["--answers", join(work, "bad.json")]);
    assert.equal(r.code, 2);
    assert.match(r.out, /isn't valid JSON/);
    r = run("setup.mjs", ["--answers"]);
    assert.equal(r.code, 2);
    r = run("setup.mjs", ["--team", "own"]);
    assert.equal(r.code, 2);
    assert.match(r.out, /Unknown option/);
    assert.ok(!existsSync(join(kit, "Home.md")));
  });
});

describe("check.mjs 02", () => {
  test("before setup: fails and says to run setup", () => {
    const r = run("check.mjs", ["02"], kit);
    assert.equal(r.code, 1);
    assert.match(r.out, /run scripts\/setup\.mjs first/);
  });

  test("right after setup: lists the onboarding sections still to fill in", () => {
    run("setup.mjs", ["--answers", answersFile()]);
    const r = run("check.mjs", ["02"], kit);
    assert.equal(r.code, 1);
    for (const s of ["What my team owns", "Current priorities", "Team rituals", "Channels", "Systems and docs", "Glossary"]) {
      assert.match(r.out, new RegExp(`-- +Reference/\\w+\\.md: ${s}`), s);
    }
    // Filled in from the answers, so already done:
    assert.match(r.out, /ok +Reference\/me\.md: Where work lives/);
    assert.match(r.out, /ok +Reference\/team\.md: Direct reports/);
  });

  test("passes once the onboarding is filled in", () => {
    run("setup.mjs", ["--answers", answersFile()]);
    fillOnboarding();
    const r = run("check.mjs", ["02"], kit);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /All set/);
  });

  test("flags missing Obsidian settings and AGENTS.md", () => {
    run("setup.mjs", ["--answers", answersFile()]);
    fillOnboarding();
    rmSync(join(kit, ".obsidian"), { recursive: true });
    rmSync(join(kit, "AGENTS.md"));
    const r = run("check.mjs", ["02"], kit);
    assert.equal(r.code, 1);
    assert.match(r.out, /-- +Obsidian settings/);
    assert.match(r.out, /-- +AGENTS\.md exists/);
  });

  test("accepts '2' as well as '02', and rejects unknown exercises", () => {
    run("setup.mjs", ["--answers", answersFile()]);
    fillOnboarding();
    assert.equal(run("check.mjs", ["2"], kit).code, 0);
    assert.equal(run("check.mjs", ["99"], kit).code, 2);
    assert.equal(run("check.mjs", [], kit).code, 2);
  });
});

describe("isFilled and sections", () => {
  test("hint comments, blank lines, empty bullets and checkboxes don't count", () => {
    assert.equal(isFilled("\n<!-- hint -->\n\n-\n- \n- [ ] \n"), false);
  });
  test("bare labels don't count, bold or not; labels with a value do", () => {
    assert.equal(isFilled("- Standup:\n- **Team / org:** "), false);
    assert.equal(isFilled("- Standup: daily, 10:00"), true);
    assert.equal(isFilled("- **Work tracking:** Linear"), true);
  });
  test("a table with only a header and empty rows doesn't count", () => {
    assert.equal(isFilled("| A | B |\n|---|---|\n| | |"), false);
    assert.equal(isFilled("| A | B |\n|---|---|\n| x |  |"), true);
  });
  test("a description next to an empty list or table doesn't count", () => {
    assert.equal(isFilled("Write each in your own words.\n\n| Term | Meaning |\n|---|---|\n| | |"), false);
  });
  test("plain prose on its own counts", () => {
    assert.equal(isFilled("We ship on Tuesdays."), true);
  });
  test("sections skips frontmatter, splits on ## and handles CRLF", () => {
    const s = sections("---\r\ntype: x\r\n---\r\n# Title\r\nintro\r\n## One\r\na\r\n## Two\r\nb\r\n");
    assert.deepEqual(s.map((x) => x.title), ["One", "Two"]);
    assert.equal(s[0].body.trim(), "a");
  });
  test("a file with no ## headings is one section, named by its # heading", () => {
    const s = sections("---\ntype: x\n---\n\n# Glossary\n\nIntro\n\n| T | M |\n|---|---|\n| | |\n");
    assert.deepEqual(s.map((x) => x.title), ["Glossary"]);
    assert.equal(isFilled(s[0].body), false);
  });
});

describe("workbook repo", () => {
  const pages = readdirSync(ROOT).filter((f) => f.endsWith(".html"));

  test("only setup.html and skill-builder.html use JavaScript, and nothing loads remotely", () => {
    for (const p of pages) {
      const html = readFileSync(join(ROOT, p), "utf8");
      if (p !== "setup.html" && p !== "skill-builder.html") assert.doesNotMatch(html, /<script/i, p);
      assert.doesNotMatch(html, /<(link|img|source|script)[^>]+(href|src)="https?:/i, p);
      assert.doesNotMatch(html, /\b\d+\s?min(ute)?s?\b/i, `${p}: no durations`);
    }
  });

  test("every local link and script on the pages points to a file that exists", () => {
    for (const p of pages) {
      const html = readFileSync(join(ROOT, p), "utf8");
      for (const [, href] of html.matchAll(/(?:href|src)="([^"#][^"]*)"/g)) {
        if (/^(https?:|obsidian:|mailto:)/.test(href)) continue;
        assert.ok(existsSync(join(ROOT, href.split("#")[0])), `${p} links to missing ${href}`);
      }
    }
  });

  test("setup.html has a form field for every answer the generator reads", () => {
    const html = readFileSync(join(ROOT, "setup.html"), "utf8");
    for (const k of V.ANSWER_KEYS) assert.match(html, new RegExp(`id="${k}"`), k);
    assert.match(html, /src="ai-em-kit\/scripts\/vault-files\.js"/);
  });

  test("the repo's .gitignore keeps every vault file out of its history", () => {
    const ignore = readFileSync(join(ROOT, ".gitignore"), "utf8").split(/\r?\n/);
    const tops = new Set(V.buildFiles(ANSWERS, "2026-12-03").map((f) => {
      const i = f.path.indexOf("/");
      return "ai-em-kit/" + (i === -1 ? f.path : f.path.slice(0, i + 1));
    }));
    tops.add("ai-em-kit/.obsidian/");
    for (const t of tops) assert.ok(ignore.includes(t), `${t} is not in .gitignore`);
  });

  test("markdown links in the kit resolve, and there are no wikilinks", () => {
    for (const f of walk(KIT).filter((p) => p.endsWith(".md"))) {
      assert.doesNotMatch(stripCode(readFileSync(f, "utf8")), /\[\[[^\]]+\]\]/, `${f}: wikilink`);
      assert.deepEqual(brokenLinks(f), [], f);
    }
  });
});
