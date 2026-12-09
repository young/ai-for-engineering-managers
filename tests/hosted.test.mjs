// Tests for the hosted flow: setup.html writes the vault into a folder the
// attendee picks (or builds a zip), and "Check my vault" runs check-core.js
// in the browser. The browser half runs against a fake folder handle here;
// tests/browser.test.mjs drives the real pages in headless Chrome.
//   node --test tests/

import { test, describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const KIT = join(ROOT, "ai-em-kit");
const require = createRequire(import.meta.url);
const V = require(join(KIT, "scripts", "vault-files.js"));
const S = require(join(KIT, "scripts", "skill-files.js"));
const C = require(join(KIT, "scripts", "check-core.js"));
const P = require(join(ROOT, "js", "vault-plan.js"));
const F = require(join(ROOT, "js", "folder.js"));
const Z = require(join(ROOT, "js", "zip.js"));
const KIT_FILES = require(join(ROOT, "js", "kit-manifest.js"));
const checkMjs = await import(join(KIT, "scripts", "check.mjs"));

const ANSWERS = {
  name: "Alex Rivera", role: "Engineering Manager", team: "Payments Platform", company: "Acme",
  manager: "Jordan Kim, Director", cadence: "Weekly",
  reports: "Sam Lee, Senior Engineer\nPriya Shah - Staff Engineer\n\n", stakeholders: "Chris Ota, Product Manager",
  tracker: "Linear", chat: "Slack", docs: "Notion", editor: "Obsidian", claude: true,
};
const today = () => { const d = new Date(), p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };

function walk(dir, out = {}, base = dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out, base);
    else out[relative(base, p).split(sep).join("/")] = readFileSync(p);
  }
  return out;
}
const kitFromDisk = () => KIT_FILES.map((p) => ({ path: p, content: readFileSync(join(KIT, p)) }));
const asMap = (entries) => Object.fromEntries(entries.map((f) => [f.path, Buffer.from(f.content)]));

let work;
beforeEach(() => { work = mkdtempSync(join(tmpdir(), "ai-em-hosted-")); });
afterEach(() => rmSync(work, { recursive: true, force: true }));

// A clone of the kit plus setup.mjs, the way the workbook does it today.
function cloneAndSetup(answers) {
  const kit = join(work, "clone", "ai-em-kit");
  for (const p of KIT_FILES) { mkdirSync(dirname(join(kit, p)), { recursive: true }); cpSync(join(KIT, p), join(kit, p)); }
  const args = [join(kit, "scripts", "setup.mjs")];
  if (answers) { writeFileSync(join(work, "a.json"), JSON.stringify(answers)); args.push("--answers", join(work, "a.json")); }
  const r = spawnSync(process.execPath, args, { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  return kit;
}

// An in-memory stand-in for FileSystemDirectoryHandle: the calls folder.js makes.
class FakeFile {
  constructor(name) { this.kind = "file"; this.name = name; this.data = new Uint8Array(0); }
  async getFile() { const d = this.data; return { size: d.length, text: async () => new TextDecoder().decode(d), arrayBuffer: async () => d.slice().buffer }; }
  async createWritable() {
    const f = this; let buf = new Uint8Array(0);
    return {
      write: async (c) => { buf = typeof c === "string" ? new TextEncoder().encode(c) : new Uint8Array(c); },
      close: async () => { f.data = buf; },
    };
  }
}
class FakeDir {
  constructor(name) { this.kind = "directory"; this.name = name; this.kids = new Map(); }
  async getDirectoryHandle(n, o = {}) { return this.#get(n, o, FakeDir); }
  async getFileHandle(n, o = {}) { return this.#get(n, o, FakeFile); }
  #get(n, o, Kind) {
    const k = this.kids.get(n);
    if (k) { if (!(k instanceof Kind)) throw Object.assign(new Error(n), { name: "TypeMismatchError" }); return k; }
    if (!o.create) throw Object.assign(new Error(n), { name: "NotFoundError" });
    const made = new Kind(n); this.kids.set(n, made); return made;
  }
  async *values() { yield* this.kids.values(); }
  flat(prefix = "", out = {}) {
    for (const [n, k] of this.kids) k.kind === "directory" ? k.flat(prefix + n + "/", out) : (out[prefix + n] = Buffer.from(k.data));
    return out;
  }
}

describe("kit-manifest.js", () => {
  test("lists exactly the workshop files in ai-em-kit, leaving out what the vault writes", () => {
    const ignore = readFileSync(join(ROOT, ".gitignore"), "utf8").split(/\r?\n/)
      .filter((l) => l.startsWith("ai-em-kit/"))
      .map((l) => new RegExp("^" + l.slice(10).replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]+") + (l.endsWith("/") ? "" : "$")));
    const onDisk = Object.keys(walk(KIT)).filter((p) => !/(^|\/)\.DS_Store$/.test(p) && !ignore.some((r) => r.test(p))).sort();
    assert.deepEqual([...KIT_FILES].sort(), onDisk, "regenerate js/kit-manifest.js from the ai-em-kit folder");
  });
});

describe("vault-plan.js", () => {
  for (const [label, answers] of [["with answers", ANSWERS], ["with no answers", null]]) {
    test(`planVault ${label} gives byte for byte what a clone plus setup.mjs gives`, () => {
      const kit = cloneAndSetup(answers);
      const planned = asMap(P.planVault(answers || {}, today(), kitFromDisk()));
      assert.deepEqual(Object.keys(planned).sort(), Object.keys(walk(kit)).sort());
      for (const [p, b] of Object.entries(walk(kit))) assert.ok(b.equals(planned[p]), p);
    });
  }

  test("planSkill writes what new-skill.mjs writes, to both folders", () => {
    const kit = cloneAndSetup(ANSWERS);
    for (const id of Object.keys(S.STARTERS)) {
      const r = spawnSync(process.execPath, [join(kit, "scripts", "new-skill.mjs"), "--starter", id, "--force"], { cwd: kit, encoding: "utf8" });
      assert.equal(r.status, 0, r.stdout + r.stderr);
      const plan = P.planSkill(S.starterAnswers(id));
      assert.deepEqual(plan.entries.map((e) => e.path), [`.claude/skills/${plan.name}/SKILL.md`, `.agents/skills/${plan.name}/SKILL.md`]);
      for (const e of plan.entries) assert.equal(readFileSync(join(kit, e.path), "utf8"), e.content, e.path);
    }
  });

  test("never overwrites unless forced; skills are all or nothing", () => {
    const e = [{ path: "a" }, { path: "b" }];
    assert.deepEqual(P.splitExisting(e, { a: true }, false), { write: [e[1]], keep: [e[0]] });
    assert.deepEqual(P.splitExisting(e, { a: true }, true), { write: e, keep: [] });
    assert.deepEqual(P.splitSkill(e, { b: true }, false), { write: [], keep: e });
    assert.deepEqual(P.splitSkill(e, {}, false), { write: e, keep: [] });
  });

  test("writes into the picked folder only when it's empty or already a kit", () => {
    assert.equal(P.chooseTarget([]), null);
    assert.equal(P.chooseTarget([".DS_Store", "desktop.ini"]), null);
    assert.equal(P.chooseTarget(["playbook.md", "AGENTS.md"]), null);
    assert.equal(P.chooseTarget(["Taxes 2025.pdf", "Photos"]), "ai-em-kit");
    assert.equal(P.chooseTarget(["ai-em-kit"]), "ai-em-kit");
    assert.equal(P.locateKit(["AGENTS.md"]), null);
    assert.equal(P.locateKit(["ai-em-kit", "other.txt"]), "ai-em-kit");
  });
});

describe("folder.js on a fake folder handle", () => {
  test("writes the same tree setup.mjs writes, and check 02 agrees with check.mjs", async () => {
    const picked = new FakeDir("Documents");
    await (await picked.getFileHandle("notes.txt", { create: true })).createWritable().then((w) => w.write("x").then(() => w.close()));
    const entries = P.planVault(ANSWERS, today(), kitFromDisk());
    const sub = P.chooseTarget(await F.names(picked));
    assert.equal(sub, "ai-em-kit", "Documents isn't empty, so the vault goes in a subfolder");
    const dir = await F.child(picked, sub, true);
    await F.writeAll(dir, P.splitExisting(entries, await F.existingOf(dir, entries), false).write);

    const kit = cloneAndSetup(ANSWERS);
    const written = dir.flat();
    assert.deepEqual(Object.keys(written).sort(), Object.keys(walk(kit)).sort());
    for (const [p, b] of Object.entries(walk(kit))) assert.ok(b.equals(written[p]), p);

    const inBrowser = C.check02(C.mapReader(await F.readTree(dir)));
    assert.deepEqual(inBrowser, checkMjs.check02(kit));
    assert.ok(inBrowser.some((r) => !r.ok), "onboarding not filled in yet");
  });

  test("a second write keeps the attendee's edits", async () => {
    const dir = new FakeDir("ai-em-kit");
    const entries = P.planVault(ANSWERS, today(), kitFromDisk());
    await F.writeAll(dir, entries);
    const me = await (await dir.getDirectoryHandle("Reference")).getFileHandle("me.md");
    const w = await me.createWritable(); await w.write("# me\n\n## Owns\n\n- Payments\n"); await w.close();
    const split = P.splitExisting(entries, await F.existingOf(dir, entries), false);
    assert.equal(split.write.length, 0);
    await F.writeAll(dir, split.write);
    assert.match(await (await me.getFile()).text(), /Payments/);
  });

  test("check 02 and 04 in the browser match check.mjs before setup, after setup, filled in, and with skills", async () => {
    const kit = join(work, "k");
    const compare = async () => {
      // The map readTree builds: files with their text, folders as "dir/": null.
      const map = {};
      const scan = (dir, prefix) => {
        for (const e of readdirSync(dir, { withFileTypes: true })) {
          if (e.isDirectory()) { map[prefix + e.name + "/"] = null; scan(join(dir, e.name), prefix + e.name + "/"); }
          else map[prefix + e.name] = readFileSync(join(dir, e.name), "utf8");
        }
      };
      if (existsSync(kit)) scan(kit, "");
      assert.deepEqual(C.check02(C.mapReader(map)), checkMjs.check02(kit));
      assert.deepEqual(C.check04(C.mapReader(map)), checkMjs.check04(kit));
    };
    await compare();
    mkdirSync(kit, { recursive: true });
    for (const f of P.planVault(ANSWERS, today(), kitFromDisk())) { mkdirSync(dirname(join(kit, f.path)), { recursive: true }); writeFileSync(join(kit, f.path), f.content); }
    await compare();
    for (const rel of C.ONBOARDING_FILES) {
      const secs = C.sections(readFileSync(join(kit, rel), "utf8"));
      writeFileSync(join(kit, rel), "# " + rel + "\n\n" + secs.map((x) => `## ${x.title}\n\n- Filled in by the test\n`).join("\n"));
    }
    await compare();
    assert.equal(C.report(checkMjs.check02(kit)).code, 0);
    const plan = P.planSkill(S.starterAnswers("one-on-one-prep"));
    for (const e of plan.entries) { mkdirSync(dirname(join(kit, e.path)), { recursive: true }); writeFileSync(join(kit, e.path), e.content); }
    await compare();
    writeFileSync(join(kit, plan.entries[1].path), plan.entries[1].content + "\n- drift\n");
    mkdirSync(join(kit, ".claude/skills/empty"), { recursive: true });
    await compare();
  });

  test("readFileList (the Safari and Firefox check) drops the picked folder's name and finds the kit", async () => {
    const files = [
      { webkitRelativePath: "Documents/ai-em-kit/AGENTS.md", name: "AGENTS.md", text: async () => "# AGENTS.md" },
      { webkitRelativePath: "Documents/ai-em-kit/.obsidian/app.json", name: "app.json", text: async () => "{}" },
      { webkitRelativePath: "Documents/ai-em-kit/.git/config", name: "config", text: async () => "" },
    ];
    const raw = await F.readFileList(files);
    const map = F.subtree(raw, P.locateKit(F.topNames(raw)));
    assert.deepEqual(Object.keys(map).sort(), [".obsidian/", ".obsidian/app.json", "AGENTS.md"]);
    const r = C.check02(C.mapReader(map), "write the vault first");
    assert.deepEqual(r.slice(0, 3).map((x) => x.ok), [true, true, false]);
    assert.match(r[3].label, /write the vault first/);
  });
});

describe("zip.js (the Safari and Firefox fallback)", () => {
  test("crc32 matches the standard check value", () => {
    assert.equal(Z.crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
  });

  const unzippers = [
    ["python zipfile", (zip, out) => spawnSync("python3", ["-I", "-m", "zipfile", "-e", zip, out])],
    ["unzip", (zip, out) => spawnSync("unzip", ["-q", zip, "-d", out])],
  ];
  if (process.platform === "darwin") unzippers.push(["ditto (what a double-click uses on a Mac)", (zip, out) => spawnSync("ditto", ["-x", "-k", zip, out])]);

  for (const [label, unzip] of unzippers) {
    test(`unzips with ${label} to the same ai-em-kit folder a clone plus setup.mjs gives`, () => {
      const zip = join(work, "ai-em-kit.zip");
      writeFileSync(zip, Z.makeZip(P.planVault(ANSWERS, today(), kitFromDisk()), { prefix: "ai-em-kit" }));
      const out = join(work, "out");
      mkdirSync(out);
      const r = unzip(zip, out);
      assert.equal(r.status, 0, String(r.stderr));
      assert.deepEqual(readdirSync(out), ["ai-em-kit"]);
      const kit = cloneAndSetup(ANSWERS);
      const got = walk(join(out, "ai-em-kit"));
      assert.deepEqual(Object.keys(got).sort(), Object.keys(walk(kit)).sort());
      for (const [p, b] of Object.entries(walk(kit))) assert.ok(b.equals(got[p]), p);
    });
  }

  test("python's zip tester passes, and names with spaces and accents survive", () => {
    const zip = join(work, "t.zip");
    writeFileSync(zip, Z.makeZip([{ path: "People/Zoë Ávila.md", content: "# Zoë" }, { path: ".claude/skills/x/SKILL.md", content: "hi" }]));
    const t = spawnSync("python3", ["-I", "-m", "zipfile", "-t", zip], { encoding: "utf8" });
    assert.equal(t.status, 0, t.stderr);
    const l = spawnSync("python3", ["-I", "-m", "zipfile", "-l", zip], { encoding: "utf8" });
    assert.match(l.stdout, /People\/Zoë Ávila\.md/);
  });
});

describe("the update zip", () => {
  test("holds every workshop-owned kit file and nothing else: no playbook, no vault file", () => {
    const update = P.planUpdate(kitFromDisk());
    const paths = update.map((f) => f.path).sort();
    const vault = V.buildFiles({ ...ANSWERS }, today()).map((f) => f.path);
    for (const p of paths) {
      assert.ok(P.UPDATE_PATHS.some((u) => (u.endsWith("/") ? p.startsWith(u) : p === u)), p);
      assert.notEqual(p, "playbook.md");
      assert.ok(!vault.includes(p), p + " is a vault file");
      assert.doesNotMatch(p, /^(People|Reference|Notes|Projects|Research|Career|Archive|_Templates|_Prompts|\.obsidian|\.claude|\.agents)\//, p);
      assert.doesNotMatch(p, /^(AGENTS|CLAUDE|Home|Inbox)\.md$|^\.gitignore$/, p);
    }
    assert.deepEqual(paths, KIT_FILES.filter((p) => p !== "playbook.md").sort());
  });

  test("unzips to exactly one top folder, ai-em-kit-update/, holding those files byte for byte", () => {
    const update = P.planUpdate(kitFromDisk());
    const zip = join(work, "ai-em-kit-update.zip");
    writeFileSync(zip, Z.makeZip(update, { prefix: P.UPDATE_DIR }));
    const out = join(work, "out");
    mkdirSync(out);
    assert.equal(spawnSync("python3", ["-I", "-m", "zipfile", "-e", zip, out]).status, 0);
    assert.deepEqual(readdirSync(out), ["ai-em-kit-update"]);
    const names = spawnSync("python3", ["-I", "-m", "zipfile", "-l", zip], { encoding: "utf8" }).stdout
      .split("\n").slice(1).map((l) => l.split(/\s{2,}/)[0]).filter(Boolean);
    assert.ok(names.every((n) => n.startsWith("ai-em-kit-update/")), names.join(", "));
    const got = walk(join(out, "ai-em-kit-update"));
    assert.deepEqual(Object.keys(got).sort(), update.map((f) => f.path).sort());
    for (const f of update) assert.ok(got[f.path].equals(Buffer.from(f.content)), f.path);
  });
});

// A vault in a fake folder handle, as setup.html writes it, with the
// attendee's own work on top.
async function fakeVault() {
  const dir = new FakeDir("ai-em-kit");
  await F.writeAll(dir, P.planVault(ANSWERS, today(), kitFromDisk()));
  const put = async (rel, text) => {
    const parts = rel.split("/"), name = parts.pop();
    let d = dir;
    for (const p of parts) d = await d.getDirectoryHandle(p, { create: true });
    const w = await (await d.getFileHandle(name, { create: true })).createWritable();
    await w.write(text); await w.close();
  };
  await put("playbook.md", "# my playbook\n");
  await put("Reference/me.md", "# mine\n");
  await put("exercises/02-instant-onboarding/my-notes.md", "mine\n");
  await put(".claude/skills/mine/SKILL.md", "mine\n");
  return { dir, put };
}

describe("Update my folder (Chrome and Edge)", () => {
  async function update(dir, kit = kitFromDisk()) {
    const files = P.planUpdate(kit);
    const d = P.diffUpdate(files, await F.currentOf(dir, files));
    await F.writeAll(dir, d.added.concat(d.updated));
    return d;
  }

  test("writes only manifest files, adds what's missing, replaces what changed, and deletes nothing", async () => {
    const { dir, put } = await fakeVault();
    await put("exercises/04-skills/exercise.md", "an old copy\n");
    await put("README.md", "an old README\n");
    const before = dir.flat();
    // An older kit was missing one file: simulate by removing it from the fake.
    (await dir.getDirectoryHandle("examples")).kids.delete("README.md");

    const d = await update(dir);
    assert.deepEqual(d.updated.map((f) => f.path).sort(), ["README.md", "exercises/04-skills/exercise.md"]);
    assert.deepEqual(d.added.map((f) => f.path), ["examples/README.md"]);
    assert.equal(d.added.length + d.updated.length + d.unchanged.length, P.planUpdate(kitFromDisk()).length);

    const after = dir.flat();
    const manifest = new Set(P.planUpdate(kitFromDisk()).map((f) => f.path));
    for (const [p, b] of Object.entries(after)) {
      if (manifest.has(p)) assert.ok(b.equals(readFileSync(join(KIT, p))), p + " is the kit's copy");
      else assert.ok(before[p] && b.equals(before[p]), p + " was touched");
    }
    assert.deepEqual(Object.keys(before).filter((p) => !(p in after)), [], "nothing was deleted");
    for (const p of ["playbook.md", "Reference/me.md", "AGENTS.md", "Home.md", ".obsidian/app.json",
      "exercises/02-instant-onboarding/my-notes.md", ".claude/skills/mine/SKILL.md"]) {
      assert.ok(after[p].equals(before[p]), p + " must not change");
    }
  });

  test("a second run reports everything unchanged and writes nothing", async () => {
    const { dir } = await fakeVault();
    await update(dir);
    let writes = 0;
    const spy = (d) => { for (const k of d.kids.values()) k.kind === "directory" ? spy(k) : (k.createWritable = ((orig) => async () => { writes++; return orig.call(k); })(k.createWritable)); };
    spy(dir);
    const d = await update(dir);
    assert.equal(d.added.length + d.updated.length, 0);
    assert.equal(d.unchanged.length, P.planUpdate(kitFromDisk()).length);
    assert.equal(writes, 0);
  });

  test("refuses a folder that isn't a kit: needs AGENTS.md and scripts/check.mjs", async () => {
    const has = async (dir) => P.looksLikeKit(await F.existingOf(dir, P.KIT_MARKERS.map((p) => ({ path: p }))));
    const { dir } = await fakeVault();
    assert.equal(await has(dir), true);
    assert.equal(await has(new FakeDir("Documents")), false);
    const half = new FakeDir("half");
    await F.writeAll(half, [{ path: "AGENTS.md", content: "# x" }]);
    assert.equal(await has(half), false, "AGENTS.md alone isn't enough");
    const page = readFileSync(join(ROOT, "js", "setup-page.js"), "utf8");
    assert.match(page, /if \(!P\.looksLikeKit\([\s\S]*?return;/, "the page stops before writing");
  });
});

describe("setup.html: two equal ways in", () => {
  const html = readFileSync(join(ROOT, "setup.html"), "utf8");
  test("an AI tool card (set me up, tokens, names go to the provider, the zip) and a browser card", () => {
    const ai = /<section class="path-card" id="path-ai">([\s\S]*?)<\/section>/.exec(html);
    const br = /<section class="path-card" id="path-browser">([\s\S]*?)<\/section>/.exec(html);
    assert.ok(ai && br);
    assert.match(ai[1], /Use your AI tool/);
    assert.match(ai[1], /set me up/);
    assert.match(ai[1], /tokens/);
    assert.match(ai[1], /model provider/);
    assert.match(ai[1], /archive\/refs\/heads\/main\.zip/);
    assert.match(br[1], /Use your browser/);
    assert.doesNotMatch(html, /Recommended/i, "neither path is ranked above the other");
  });
  test("the paste-a-prompt agent tab is gone; the terminal path stays as a small link", () => {
    assert.doesNotMatch(html, /tab-agent|Use my AI agent instead/);
    assert.doesNotMatch(readFileSync(join(ROOT, "js", "setup-page.js"), "utf8"), /buildPrompt/);
    assert.match(html, /download answers for <code>setup\.mjs<\/code>/);
    assert.match(readFileSync(join(ROOT, "js", "setup-page.js"), "utf8"), /"vault-answers\.json"/);
    assert.match(html, /id="update">Download the update</);
    assert.match(html, /id="update-folder">Update my folder</);
    assert.match(html, /<strong>Merge<\/strong>/);
    assert.match(html, /Replace the files in the destination/);
  });
});

describe("hosted pages", () => {
  const PAGES = ["setup.html", "skill-builder.html"];
  const JS = readdirSync(join(ROOT, "js")).map((f) => "js/" + f);

  test("each page locks itself to this site with a Content-Security-Policy", () => {
    for (const p of PAGES) {
      const html = readFileSync(join(ROOT, p), "utf8");
      const csp = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html);
      assert.ok(csp, p);
      assert.match(csp[1], /default-src 'none'/);
      assert.match(csp[1], /connect-src 'self'/);
      assert.match(csp[1], /script-src 'self';/, "no inline scripts");
      assert.doesNotMatch(html, /<script>(?!<\/script>)/, p + " has an inline script");
      assert.doesNotMatch(html, /\son[a-z]+="/, p + " has an inline event handler, which the CSP blocks");
    }
  });

  test("no script names another site, and only setup-page.js fetches, from this site's ai-em-kit/", () => {
    for (const f of [...JS, "ai-em-kit/scripts/check-core.js"]) {
      const src = readFileSync(join(ROOT, f), "utf8");
      assert.doesNotMatch(src, /https?:\/\//, f);
      assert.doesNotMatch(src, /XMLHttpRequest|sendBeacon|WebSocket|EventSource|navigator\.share/, f);
      const fetches = [...src.matchAll(/\bfetch\(([^,]+),/g)].map((m) => m[1]);
      if (f === "js/setup-page.js") assert.deepEqual(fetches, ['"ai-em-kit/" + encodeURI(p)']);
      else assert.deepEqual(fetches, [], f);
    }
  });

  test("the pages load every module they use, and GitHub Pages serves dotfiles as they are", () => {
    for (const p of PAGES) {
      for (const m of readFileSync(join(ROOT, p), "utf8").matchAll(/<script src="([^"]+)"/g)) assert.ok(existsSync(join(ROOT, m[1])), m[1]);
    }
    assert.ok(existsSync(join(ROOT, ".nojekyll")), "without .nojekyll, Jekyll drops templates/.obsidian/ and _-prefixed paths");
  });
});
