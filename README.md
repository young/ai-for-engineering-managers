# AI for Engineering Managers: workbook

Companion repo for the Frontend Masters workshop **AI for Engineering Managers** (2026-12-03).

Pages (open `index.html` in a browser; they work offline from `file://`):

- `index.html`: introduction, agenda, and what to do before the workshop.
- `management.html`: Effective Management, with How AI works, A mental model and Context is everything. Briefs for Exercises 01–04.
- `teams.html`: Effective Teams (premise, Shared foundations, Leading change, Growing talent). Brief for Exercise 05.
- `organizations.html`: Effective Organizations. Brief for Exercise 06.
- `wrap-up.html`: Wrap up. Brief for Exercise 07.
- `setup.html`: the Exercise 02 setup form. `skill-builder.html`: the Exercise 04 skill builder.

Pages carry only a short brief for each exercise. The steps live in `ai-em-kit/exercises/NN-*/exercise.md`, or in the playbook section for single-step reflections.

- `ai-em-kit/`: the kit. Exercise 2 turns it into your vault (`setup.html` plus `ai-em-kit/scripts/setup.mjs`). Open it as a vault and run your AI tool in it.

Status: scaffold. Files marked TODO aren't written yet.

## Tests

```text
node --test tests/
```

Uses Node's built-in test runner, so there's nothing to install. The tests cover the Exercise 2 setup (`vault-files.js`, `setup.mjs` and `check.mjs 02`), and they check the site pages and kit links. `tests/site.test.mjs` checks the page list, the links between pages, and one brief per exercise.
