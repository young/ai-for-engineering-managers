# AI for Engineering Managers: workbook

Companion repo for the Frontend Masters workshop **AI for Engineering Managers** (2026-12-03).

Pages (open `index.html` in a browser; they work offline from `file://`):

- `index.html`: the agenda, and what to do before and after the workshop.
- `introduction.html`: Introduction, AI fluency stages and The Age of AI. Brief for Exercise 01.
- `management.html`: Effective Management: How AI works, A mental model and Context is everything. Brief for Exercise 02.
- `teams.html`: Effective Teams (premise, Shared foundations, Leading change, Growing talent). Brief for Exercise 05.
- `organizations.html`: Effective Organizations (core metrics, roles, evaluating people, the six principles). Brief for Exercise 06.
- `wrap-up.html`: Wrap up.
- `optional.html`: the optional Exercises 03 and 04.
- `setup.html`: the Exercise 02 setup form. `skill-builder.html`: the Exercise 04 (optional) skill builder.

Pages carry only a short brief for each exercise. The steps live in `ai-em-kit/exercises/NN-*/exercise.md`, or in the playbook section for single-step reflections.

- `ai-em-kit/`: the kit. Exercise 2 turns it into your vault (`setup.html` plus `ai-em-kit/scripts/setup.mjs`). Open it as a vault and run your AI tool in it.

## Set up with your AI tool

Open your AI tool in this folder and type `set me up` (Exercise 2) or `build a skill` (Exercise 4). The root `AGENTS.md` (read by Codex, Cursor, Pi and others; `CLAUDE.md` points Claude Code at it) routes those requests to the skills in `.agents/skills/` and `.claude/skills/` (identical copies). The agent interviews the attendee, then runs the same scripts as the manual path, so the files are identical. It writes its answers to `.answers/`, which is gitignored and deleted after each run.

## Tests

```text
node --test tests/
```

Uses Node's built-in test runner, so there's nothing to install. The tests cover the Exercise 2 setup (`vault-files.js`, `setup.mjs` and `check.mjs 02`), the Exercise 4 skill builder (`skill-files.js`, `new-skill.mjs` and `check.mjs 04`, in `tests/skills.test.mjs`), the playbook and kit exercises (`tests/kit.test.mjs`), the agent setup path (`tests/agent-setup.test.mjs`), and the site pages and links. `tests/site.test.mjs` checks the page list, the links between pages, and one brief per exercise.
