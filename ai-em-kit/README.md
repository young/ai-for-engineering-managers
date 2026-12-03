# Workshop kit: AI for Engineering Managers

This folder is the part of the workbook you **work in**. The HTML pages one level up are for reading along with the lecture. Everything you or your AI tool reads or writes during exercises is in here.

## What's here

| Path | What it's for |
|---|---|
| `playbook.md` | Your team's plan for working with AI. Each exercise fills in one section. Keep it. |
| Your vault | `Home.md`, `Reference/`, `People/` and the rest, written by Exercise 2's setup. `Reference/` holds your team's onboarding. |
| `exercises/NN-name/exercise.md` | Step-by-step instructions for each multi-step exercise. Your AI tool can read these too. |
| `scripts/` | Small Node scripts: `setup.mjs` writes the vault, `new-skill.mjs` writes a skill from `skill-builder.html`'s answers, and `check.mjs` checks your work without using an AI tool. `vault-files.js` (the vault's file list) and `skill-files.js` (the skill generator) are shared with the pages, so the page and the script write the same files. |
| `templates/` | The files `setup.mjs` copies in. Don't edit these. |
| `examples/` | Small demos from the lecture, with the prompts to copy and the data. See [examples/README.md](examples/README.md). |

## The exercises

Exercise *n* fills playbook §*n*. Single-step reflections carry their prompt in the playbook; multi-step exercises have an `exercise.md`.

| Ex | Exercise | Where the steps live | Playbook |
|---|---|---|---|
| 01 | Measure your AI fluency | [playbook.md](playbook.md), §1 | §1 |
| 02 | Build an onboarding guide | [exercises/02-instant-onboarding/exercise.md](exercises/02-instant-onboarding/exercise.md) | §2 |
| 03 | Two fundamentals, one shift (optional) | [playbook.md](playbook.md), §3 | §3 |
| 04 | Build your own skills (optional) | [exercises/04-skills/exercise.md](exercises/04-skills/exercise.md) | §4 |
| 05 | Audit, then sketch a pipeline | [exercises/05-shared-foundations/exercise.md](exercises/05-shared-foundations/exercise.md) | §5 |
| 06 | Write your org's AI principles | [exercises/06-org-principles/exercise.md](exercises/06-org-principles/exercise.md) | §6 |
| 07 | 30/60/90 (optional) | [playbook.md](playbook.md), §7 | §7 |

## Set it up

Exercise 2 walks through it: [exercises/02-instant-onboarding/exercise.md](exercises/02-instant-onboarding/exercise.md). The short version: open `setup.html` (next to `index.html`), answer the questions, download your answers, then from the workbook folder run:

```text
node ai-em-kit/scripts/setup.mjs --answers ~/Downloads/vault-answers.json
```

Then open this `ai-em-kit` folder in Obsidian (**Open folder as vault**) or any editor, and start your AI tool in a terminal **in this folder**.

**Inside an existing Obsidian vault instead?** Copy this whole folder into your vault and keep standard markdown links: turn off **Settings → Files and links →** `Use [[Wikilinks]]` if it's on.

## Rules for today

- Your AI tool can read everything in this folder, including `People/`. Check your company's AI policy before you write real details, and leave out anything you wouldn't put in a shared doc.
- Don't edit `exercise.md` files or `templates/`. Write your work into the starter files and `playbook.md`.
