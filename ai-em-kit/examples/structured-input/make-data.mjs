// Writes slack-search.json: a mock Slack search.messages response for "atlas".
// Ground truth (as of Wed 2026-12-02): launch Tue 2026-12-15; open blockers: legal sign-off on ToS (owner Kim),
// checkout p95 regression (owner Marco). Resolved: payments sandbox keys. Off-topic: Atlas Mobile.
import { writeFileSync } from 'node:fs';
const ts = (iso) => (Date.parse(iso) / 1000).toFixed(6);
const C = { id: 'C04ATLAS', name: 'proj-atlas' }, M = { id: 'C05ATLMOB', name: 'atlas-mobile' };
const U = { ana: ['U01ANA', 'ana'], marco: ['U02MARCO', 'marco'], kim: ['U03KIM', 'kim'], dev: ['U04DEV', 'dev'], lee: ['U05LEE', 'lee'] };
const t = {
  pin: ts('2026-11-23T09:12:00-08:00'), keys: ts('2026-11-23T10:05:00-08:00'), legal: ts('2026-11-24T14:30:00-08:00'),
  bot: ts('2026-11-25T09:00:00-08:00'), fixed: ts('2026-11-25T11:20:00-08:00'), push: ts('2026-11-25T16:45:00-08:00'),
  hand: ts('2026-11-30T10:10:00-08:00'), mob: ts('2026-11-30T13:00:00-08:00'), perf: ts('2026-12-01T15:00:00-08:00'),
  joke: ts('2026-12-02T09:30:00-08:00'),
};
const msg = (who, ch, at, text, score, extra = {}) => ({
  type: 'message', user: who[0], username: who[1], ts: at, text, score,
  channel: { id: ch.id, name: ch.name, is_channel: true, is_private: false },
  permalink: `https://example.slack.com/archives/${ch.id}/p${at.replace('.', '')}`,
  blocks: [{ type: 'rich_text', block_id: Math.random().toString(36).slice(2, 7), elements: [{ type: 'rich_text_section', elements: [{ type: 'text', text }] }] }],
  team: 'T00EXAMPLE', iid: crypto.randomUUID(), ...extra,
});
// Sorted by relevance score, as search returns them, not by time.
const matches = [
  msg(['B01STATUS', 'atlas-status'], C, t.bot, 'Weekly status: Project Atlas :white_check_mark: ON TRACK. Launch: 2026-12-08. Open blockers: 0', 0.98, { subtype: 'bot_message', bot_id: 'B01STATUS', user: undefined }),
  msg(U.ana, C, t.pin, 'Atlas launch date locked: Tue Dec 8 :tada: Thanks all!', 0.95),
  msg(U.lee, M, t.mob, 'Atlas Mobile blocker: App Store review rejected build 2.3, launch slips to Dec 22. Lee owns the resubmission.', 0.91),
  msg(U.marco, C, t.keys, 'Blocker: payments sandbox keys expired, can\'t run e2e for Atlas. I\'m on it.', 0.88),
  msg(U.kim, C, t.legal, 'Blocker: legal hasn\'t signed off on the new ToS copy for Atlas. Dev owns the follow-up.', 0.86),
  msg(U.kim, C, t.perf, 'New Atlas blocker: perf regression on the checkout page (p95 +400ms). Marco is looking.', 0.8),
  msg(U.ana, C, t.push, 'Update: legal needs more time, so we\'re pushing a week.', 0.62, { thread_ts: t.pin, parent_user_id: U.ana[0] }),
  msg(U.marco, C, t.fixed, 'Keys rotated, e2e green again. Fixed in #412', 0.55, { thread_ts: t.keys, parent_user_id: U.marco[0] }),
  msg(U.dev, C, t.hand, 'Handing the legal follow-up to Kim, I\'m out the rest of the week.', 0.51),
  msg(U.marco, C, t.joke, 'lol at this rate atlas launches in 2028', 0.4),
];
const res = { ok: true, query: 'atlas', messages: { total: matches.length, pagination: { total_count: matches.length, page: 1, per_page: 20, page_count: 1, first: 1, last: matches.length }, paging: { count: 20, total: matches.length, page: 1, pages: 1 }, matches } };
writeFileSync(new URL('./slack-search.json', import.meta.url), JSON.stringify(res, null, 2));
console.log('wrote slack-search.json');
