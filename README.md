# AI for Engineering Managers: workbook

Companion repo for the Frontend Masters workshop **AI for Engineering Managers** (2026-12-03).

Pages (open `index.html` in a browser; they work offline from `file://`):

- `index.html`: the agenda, and what to do before and after the workshop.
- `introduction.html`: Introduction, AI fluency stages and The Age of AI. Brief for Exercise 01.
- `management.html`: Effective Management: How AI works, A mental model and Context is everything. Brief for Exercise 02.
- `teams.html`: Effective Teams (premise, Shared foundations, Leading change, Growing talent). Brief for Exercise 05.
- `organizations.html`: Effective Organizations (core metrics, roles, evaluating people, the six principles). Brief for Exercise 06.
- `wrap-up.html`: Wrap up.
- `optional.html`: the optional Exercises 03, 04 and 07.
- `setup.html`: the Exercise 02 setup form. `skill-builder.html`: the Exercise 04 (optional) skill builder.

Pages carry only a short brief for each exercise. The steps live in `ai-em-kit/exercises/NN-*/exercise.md`, or in the playbook section for single-step reflections.

- `ai-em-kit/`: the kit. Exercise 2 turns it into your vault (`setup.html` plus `ai-em-kit/scripts/setup.mjs`). Open it as a vault and run your AI tool in it.

## Tests

```text
node --test tests/
```

Uses Node's built-in test runner, so there's nothing to install. The tests cover the Exercise 2 setup (`vault-files.js`, `setup.mjs` and `check.mjs 02`), the Exercise 4 skill builder (`skill-files.js`, `new-skill.mjs` and `check.mjs 04`, in `tests/skills.test.mjs`), the playbook and kit exercises (`tests/kit.test.mjs`), and the site pages and links. `tests/site.test.mjs` checks the page list, the links between pages, and one brief per exercise.
