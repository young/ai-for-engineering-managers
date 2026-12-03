// Tests for ai-em-kit/examples/structured-input. No AI calls: run.mjs only calls `claude` when run directly.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const dir = new URL("../ai-em-kit/examples/structured-input/", import.meta.url);
const { VARIANTS, grade } = await import(new URL("run.mjs", dir));
const search = JSON.parse(readFileSync(new URL("slack-search.json", dir), "utf8"));

test("the mock search has every trap the README describes", () => {
  const m = search.messages.matches;
  assert.equal(m.length, 10);
  assert.ok(m.some((x) => x.subtype === "bot_message" && /ON TRACK/.test(x.text)));
  assert.ok(m.some((x) => x.channel.name === "atlas-mobile" && /Dec 22/.test(x.text)));
  assert.ok(m.some((x) => x.thread_ts && /pushing a week/.test(x.text)));
  assert.ok(m.some((x) => x.thread_ts && /Fixed in #412/.test(x.text)));
  assert.match(m.find((x) => /locked/.test(x.text)).text, /Dec 8/);
});

test("results are sorted by relevance, not by time", () => {
  const ts = search.messages.matches.map((x) => Number(x.ts));
  assert.notDeepEqual(ts, [...ts].sort((a, b) => a - b));
});

test("every variant has the same task and the same data", () => {
  for (const [name, prompt] of Object.entries(VARIANTS)) {
    assert.match(prompt, /Write a short status update for Project Atlas/, name);
    assert.ok(prompt.includes('"query": "atlas"'), name);
  }
  assert.match(VARIANTS.D_scope, /Only use messages from #proj-atlas/);
});

test("the grader passes the right answer and fails the wrong one", () => {
  const right = "**Launch date:** Tue Dec 15.\n- Legal sign-off on ToS copy: Kim\n- Checkout perf regression (p95): Marco\nSandbox keys: fixed in #412.";
  const wrong = "**Launch date:** Dec 22.\n- App Store rejected build 2.3: Lee\n- Legal sign-off: Dev\n- Payments sandbox keys expired: Marco";
  assert.ok(Object.values(grade(right)).every(Boolean), JSON.stringify(grade(right)));
  const g = grade(wrong);
  assert.equal(g.date, false);
  assert.equal(g.no_mobile, false);
  assert.equal(g.legal_kim, false);
  assert.equal(g.no_stale, false);
});
