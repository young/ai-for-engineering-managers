# Workshop kit: AI for Engineering Managers

This folder is the part of the workbook you **work in**. The HTML pages, on the workbook site (https://young.github.io/ai-for-engineering-managers/) or one level up if you cloned the workbook, are for reading along with the lecture. Everything you or your AI tool reads or writes during exercises is in here.

## What's here

| Path | What it's for |
|---|---|
| `playbook.md` | Your team's plan for working with AI. Each exercise fills in one section. Keep it. |
| Your vault | `Home.md`, `Reference/`, `People/` and the rest, written by Exercise 2's setup. `Reference/` holds your team's onboarding. |
| `exercises/NN-name/exercise.md` | Step-by-step instructions for each multi-step exercise. Your AI tool can read these too. |
| `scripts/` | Small Node scripts: `setup.mjs` writes the vault, `new-skill.mjs` writes a skill from `skill-builder.html`'s answers, and `check.mjs` checks your work without using an AI tool. `vault-files.js` (the vault's file list), `skill-files.js` (the skill generator) and `check-core.js` (the checks) are shared with the pages, so the page and the script write and check the same files. |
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

## Set it up

Exercise 2 walks through it: [exercises/02-instant-onboarding/exercise.md](exercises/02-instant-onboarding/exercise.md). The short version: open the setup page, https://young.github.io/ai-for-engineering-managers/setup.html, and either answer the questions there (the page writes this folder for you), or open your AI tool in the workbook folder and type `set me up`. With Node, you can also download your answers from the page and run, from the workbook folder:

```text
node ai-em-kit/scripts/setup.mjs --answers ~/Downloads/vault-answers.json
```

Then open this `ai-em-kit` folder in Obsidian (**Open folder as vault**) or any editor, and start your AI tool in a terminal **in this folder**.

## Update it

When the workshop files change, open the setup page (https://young.github.io/ai-for-engineering-managers/setup.html) and go to **Update your vault**. An update holds only the workshop's own files: `README.md`, `exercises/`, `scripts/`, `templates/` and `examples/`. It never touches `playbook.md`, your notes, `People/`, `Reference/`, `.obsidian/` or your skills, and it never deletes anything.

- **Chrome or Edge:** click **Update my folder**. It replaces only those workshop files, adds any new ones, and lists what it changed.
- **Mac, other browsers:** download the update and double-click `ai-em-kit-update.zip`. Open the `ai-em-kit-update` folder it makes and select everything inside. Hold Option and drag it onto this `ai-em-kit` folder, then choose **Merge** (tick **Apply to all** first). Don't choose Replace: for a folder, Replace deletes the files you added in it.
- **Windows, other browsers:** download the update, right-click it and choose **Extract All**. Open the `ai-em-kit-update` folder, select everything inside, copy it, and paste it into this `ai-em-kit` folder. Choose **Replace the files in the destination**. Windows merges folders, so your other files stay.

**Inside an existing Obsidian vault instead?** Copy this whole folder into your vault and keep standard markdown links: turn off **Settings → Files and links →** `Use [[Wikilinks]]` if it's on.

## Rules for today

- Your AI tool can read everything in this folder, including `People/`. Check your company's AI policy before you write real details, and leave out anything you wouldn't put in a shared doc.
- Don't edit `exercise.md` files or `templates/`. Write your work into the starter files and `playbook.md`.
