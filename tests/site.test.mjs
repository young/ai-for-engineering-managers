// Tests for the workbook's section pages: the page list, the links between
// pages, and one brief per exercise. Page rules shared with setup.html (no JS,
// no remote assets, no durations, no broken links) are in setup.test.mjs.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");

// Section pages in day order, and the exercises each one briefs.
const PAGES = [
  ["introduction.html", ["01"]],
  ["management.html", ["02"]],
  ["teams.html", ["05"]],
  ["organizations.html", ["06"]],
  ["wrap-up.html", []],
  ["optional.html", ["03", "04", "07"]],
];
// Where each exercise's steps live: an exercise file, or a playbook section.
const STEPS = {
  "01": "ai-em-kit/playbook.md",
  "02": "ai-em-kit/exercises/02-instant-onboarding/exercise.md",
  "03": "ai-em-kit/playbook.md",
  "04": "ai-em-kit/exercises/04-skills/exercise.md",
  "05": "ai-em-kit/exercises/05-shared-foundations/exercise.md",
  "06": "ai-em-kit/exercises/06-org-principles/exercise.md",
  "07": "ai-em-kit/playbook.md",
};

const hrefs = (html) => [...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
const briefs = (html) => [...html.matchAll(/<section class="exercise" id="ex-(\d\d)">([\s\S]*?)<\/section>/g)];

describe("section pages", () => {
  test("every section page exists, and the old page name is gone", () => {
    for (const [p] of PAGES) assert.ok(existsSync(join(ROOT, p)), p);
    assert.ok(!existsSync(join(ROOT, "1a-mental-model.html")));
  });

  test("index.html links every section page, and no page links the old name", () => {
    const links = hrefs(read("index.html")).map((h) => h.split("#")[0]);
    for (const [p] of PAGES) assert.ok(links.includes(p), `index.html doesn't link ${p}`);
    for (const p of ["index.html", ...PAGES.map(([p]) => p)]) {
      assert.doesNotMatch(read(p), /1a-mental-model/, p);
    }
  });

  test("each page links the agenda and its neighbours in day order", () => {
    PAGES.forEach(([p], i) => {
      const links = hrefs(read(p));
      assert.ok(links.includes("index.html"), `${p} doesn't link index.html`);
      if (i > 0) assert.ok(links.includes(PAGES[i - 1][0]), `${p} doesn't link back to ${PAGES[i - 1][0]}`);
      if (i < PAGES.length - 1) assert.ok(links.includes(PAGES[i + 1][0]), `${p} doesn't link on to ${PAGES[i + 1][0]}`);
    });
  });

  test("every exercise 01-07 has exactly one brief, on its own page", () => {
    const seen = [];
    for (const [p, want] of PAGES) {
      const got = briefs(read(p)).map((m) => m[1]);
      assert.deepEqual(got, want, p);
      seen.push(...got);
    }
    assert.deepEqual([...seen].sort(), Object.keys(STEPS));
  });

  test("each brief names its exercise, points to where the steps live, and names its playbook section", () => {
    for (const [p] of PAGES) {
      for (const [, n, body] of briefs(read(p))) {
        assert.match(body, new RegExp(`<h2>Exercise ${n}:`), `${p} ex ${n}: title`);
        assert.ok(body.includes(`<code>${STEPS[n]}</code>`), `${p} ex ${n}: points to ${STEPS[n]}`);
        assert.match(body, new RegExp(`&sect;${Number(n)}</span>`), `${p} ex ${n}: playbook §${Number(n)}`);
      }
    }
  });

  test("briefs carry no numbered steps: the steps live in the kit", () => {
    for (const [p] of PAGES) {
      for (const [, n, body] of briefs(read(p))) assert.doesNotMatch(body, /<ol/, `${p} ex ${n}`);
    }
  });

  test("Exercise 01 uses the deck's staircase, not the old rubric stages", () => {
    const html = read("introduction.html");
    for (const s of ["1. Individual", "2. Team", "3. Organization", "4. Domain"]) assert.ok(html.includes(s), s);
    assert.doesNotMatch(html, /Zapier|Unacceptable|Adoptive|Transformative/);
  });

  test("Exercise 04 links the skill builder", () => {
    assert.ok(hrefs(read("optional.html")).includes("skill-builder.html"));
  });

  test("no page mentions the dropped exercises or the dropped practice data", () => {
    for (const p of ["index.html", ...PAGES.map(([p]) => p)]) {
      // The dropped practice names are split so this file passes kit.test.mjs's repo-wide scan.
      const dropped = new RegExp(["har", "bor|bright", "loom|Exercise 0?[89]\\b|18 months|mandate (&rarr;|→) plan"].join(""), "i");
      assert.doesNotMatch(read(p), dropped, p);
    }
  });
});
