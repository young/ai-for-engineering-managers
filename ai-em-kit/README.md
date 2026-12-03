# Workshop kit: AI for Engineering Managers

This folder is the part of the workbook you **work in**. The HTML pages one level up are for reading along with the lecture. Everything you or your AI tool reads or writes during exercises is in here.

## What's here

| Path | What it's for |
|---|---|
| `playbook.md` | Your team's plan for working with AI. Each exercise fills in one section. Keep it. |
| Your vault | `Home.md`, `Reference/`, `People/` and the rest, written by Exercise 2's setup. `Reference/` holds your team's onboarding. |
| `exercises/NN-name/exercise.md` | Step-by-step instructions for each multi-step exercise. Your AI tool can read these too. |
| `scripts/` | Small Node scripts: `setup.mjs` writes the vault, and `check.mjs` checks your work without using an AI tool. `vault-files.js` is the vault's file list, shared with `setup.html`. |
| `templates/` | The files `setup.mjs` copies in. Don't edit these. |
| `examples/` | Small demos from the lecture, with the prompts to copy and the data. See [examples/README.md](examples/README.md). |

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
