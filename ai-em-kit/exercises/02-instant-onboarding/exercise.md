# Exercise 2: Build an onboarding guide

Section: Effective Management, Context is everything.

Every agent is a first-day junior engineer: capable, but with no context about your team. Onboard your AI tool the way you'd onboard a new junior engineer: write down the team, the channels, the people, the rituals, the systems and the jargon, once, in your vault. Every later exercise relies on this context.

This file holds the full steps. Paths are relative to the `ai-em-kit` folder unless a step says otherwise.

## Two ways to set up

- **Let your AI tool do it.** Open your AI tool (Claude Code, Codex, Cursor or Pi) in the workbook folder, the one that contains `ai-em-kit`, and type `set me up`. It asks you four short rounds of questions, runs the setup script for you, then helps you fill in `Reference/` until the check passes. It covers Steps 1 to 5 below. This uses AI tokens, and your answers go to the AI model you chose, so check your company's AI policy before you give it names.
- **Do it yourself,** with the browser and one command. Follow Steps 1 to 6 below. No AI tokens needed.

Either way, finish with Step 6.

## Before you start

You need the workbook folder (cloned or unzipped), Node, and optionally Obsidian. If you skipped the pre-work, see "Before the workshop" on the workbook's landing page (`index.html`).

Check Node in a terminal:

```text
node --version
```

Any version from 18 up works.

## Step 1. Answer the setup questions

Open `setup.html` (in the workbook folder, next to `index.html`) in your browser. Answer the questions about you, your people and your tools, then click **Download answers**.

Your answers stay in your browser until you download them.

> Your AI tool can read every file in this vault, including notes about people. Before you add real names or details, check your company's policy on which AI tools may see them.

## Step 2. Run the setup script

Open a terminal in the workbook folder (the one that contains `ai-em-kit`), then run:

```text
node ai-em-kit/scripts/setup.mjs --answers ~/Downloads/vault-answers.json
```

On Windows (PowerShell):

```text
node ai-em-kit\scripts\setup.mjs --answers $HOME\Downloads\vault-answers.json
```

The script turns `ai-em-kit` into your vault:

| File or folder | What it's for |
|---|---|
| `Home.md` | Your dashboard: active projects, people, the Friday review |
| `Inbox.md` | One-line captures, emptied every Friday |
| `AGENTS.md` | Rules for any AI agent working in the vault |
| `Reference/` | About you, your team, and a glossary: the onboarding |
| `People/` | One note per person. **Sensitive** |
| `Notes/`, `Projects/`, `Research/`, `Career/`, `Archive/` | Where your work goes from here |
| `_Templates/`, `_Prompts/` | Note templates, and reusable prompts for agents |

It never overwrites a file that's already there. To start again, add `--force`, which replaces your edits.

## Step 3. Open the kit as a vault

In Obsidian, choose **Open folder as vault** and pick the `ai-em-kit` folder, not the outer workbook folder. If Obsidian asks about Restricted mode, leave it on; the vault needs no plugins.

No Obsidian? Open `ai-em-kit` in any editor. Start at `Home.md`.

## Step 4. Fill in the onboarding

Fill in the three files in `Reference/`. Write what a new junior engineer would need in their first week. Short lists are fine.

- `Reference/me.md`: what your team owns, the current priorities, how you like to work.
- `Reference/team.md`: rituals, channels, systems and docs.
- `Reference/glossary.md`: the acronyms and jargon a newcomer wouldn't know.

## Step 5. Check it

From inside `ai-em-kit`:

```text
node scripts/check.mjs 02
```

It lists any section that's still empty. It doesn't use an AI tool, so it costs nothing. Run it again until it says **All set**.

## Step 6. Fill in your playbook

Open `playbook.md` and fill in **§2. Context**.

## Stuck?

- **`node` isn't found, and you can't install it:** use the "Use my AI agent instead" tab in `setup.html`. Your AI tool writes the same files. In a chat-only tool, paste the prompt and save the files it gives you into `ai-em-kit/`. Then skip Step 5 and read the three `Reference/` files yourself.
- **No browser, or JavaScript is off:** run `node ai-em-kit/scripts/setup.mjs` with no `--answers`. You get placeholders to fill in by hand.
- **Your browser saved the answers somewhere else:** change the path after `--answers`.
- **You'd rather your AI agent wrote the files:** `setup.html` has a "Use my AI agent instead" tab with a prompt to paste. It costs tokens; the script doesn't.
- **Wrong folder:** run `setup.mjs` from the workbook folder, and `check.mjs` from inside `ai-em-kit`.
