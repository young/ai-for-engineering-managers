# AI for Engineering Managers: workbook

Companion repo for the Frontend Masters workshop **AI for Engineering Managers** (2026-12-03).

- `ai-em-kit/`: the kit. Exercise 2 turns it into your vault (`setup.html` plus `ai-em-kit/scripts/setup.mjs`). Open it as a vault and run your AI tool in it.

Status: scaffold. Files marked TODO aren't written yet.

## Tests

```text
node --test tests/
```

Uses Node's built-in test runner, so there's nothing to install. The tests cover the Exercise 2 setup (`vault-files.js`, `setup.mjs` and `check.mjs 02`), and they check the site pages and kit links.
