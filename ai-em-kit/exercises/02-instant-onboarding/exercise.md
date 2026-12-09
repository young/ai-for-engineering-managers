# Exercise 2: Build an onboarding guide

Section: Effective Management, Context is everything.

Every agent is a first-day junior engineer: capable, but with no context about your team. Onboard your AI tool the way you'd onboard a new junior engineer: write down the team, the channels, the people, the rituals, the systems and the jargon, once, in your vault. Every later exercise relies on this context.

This file holds the full steps. Paths are relative to the `ai-em-kit` folder unless a step says otherwise.

## Two ways to set up

The setup page, https://young.github.io/ai-for-engineering-managers/setup.html, starts with the same two choices.

- **Use your AI tool.** Get the workbook (clone it, or download and unzip [the zip](https://github.com/young/ai-for-engineering-managers/archive/refs/heads/main.zip)). Open your AI tool (Claude Code, Codex, Cursor or Pi) in the workbook folder, the one that contains `ai-em-kit`, and type `set me up`. It asks you four short rounds of questions, runs the setup script for you, then helps you fill in `Reference/` until the check passes. It covers Steps 1 to 5 below. This uses AI tokens, and your answers, including names, go to your AI model provider, so check your company's AI policy before you give it names.
- **Use your browser.** Answer the questions on the setup page, and it writes your vault into a folder you pick, or gives it to you as a zip. No workbook download, no terminal and no AI tokens. Follow Steps 1 to 5 below.

Either way, finish with Step 6. Prefer the terminal? The page still gives you an answers file for `setup.mjs`: see Step 2.

## Before you start

You need a browser, and optionally Obsidian. The AI tool path also needs the workbook folder (cloned or unzipped). Only the terminal path needs Node, version 18 or later. If you skipped the pre-work, see "Before the workshop" on the workbook site: https://young.github.io/ai-for-engineering-managers/

## Step 1. Answer the setup questions

Open the setup page on the workbook site: https://young.github.io/ai-for-engineering-managers/setup.html. Choose **Use your browser**, then answer the questions about you, your people and your tools.

Your answers stay in your browser. The page sends nothing anywhere.

> Your AI tool can read every file in this vault, including notes about people. Before you add real names or details, check your company's policy on which AI tools may see them.

## Step 2. Write the vault

- **Chrome or Edge:** click **Choose a folder and write the vault**. Pick an empty folder, or make one called `ai-em-kit` in Documents, and let the page edit files in it. If the folder already holds other files, the page makes an `ai-em-kit` folder inside it.
- **Safari or Firefox:** click **Download the vault (zip)**. Double-click the zip on a Mac, or use **Extract All** on Windows, then move the `ai-em-kit` folder to Documents.
- **Terminal:** under **Prefer the terminal?** on the page, download answers for `setup.mjs`. Then, in the workbook folder (the one that contains `ai-em-kit`), run:

  ```text
  node ai-em-kit/scripts/setup.mjs --answers ~/Downloads/vault-answers.json
  ```

  On Windows (PowerShell):

  ```text
  node ai-em-kit\scripts\setup.mjs --answers $HOME\Downloads\vault-answers.json
  ```

Every way gives you the same `ai-em-kit` folder, your vault:

| File or folder | What it's for |
|---|---|
| `Home.md` | Your dashboard: active projects, people, the Friday review |
| `Inbox.md` | One-line captures, emptied every Friday |
| `AGENTS.md` | Rules for any AI agent working in the vault |
| `Reference/` | About you, your team, and a glossary: the onboarding |
| `People/` | One note per person. **Sensitive** |
| `Notes/`, `Projects/`, `Research/`, `Career/`, `Archive/` | Where your work goes from here |
| `_Templates/`, `_Prompts/` | Note templates, and reusable prompts for agents |

It never overwrites a file that's already there. To start again, tick **Replace** on the page (or add `--force` to the script), which replaces your edits.

## Step 3. Open the kit as a vault

In Obsidian, choose **Open folder as vault** and pick your `ai-em-kit` folder. If you cloned the workbook, that's the folder inside it, not the outer workbook folder. If Obsidian asks about Restricted mode, leave it on; the vault needs no plugins.

No Obsidian? Open `ai-em-kit` in any editor. Start at `Home.md`.

## Step 4. Fill in the onboarding

Fill in the three files in `Reference/`. Write what a new junior engineer would need in their first week. Short lists are fine.

- `Reference/me.md`: what your team owns, the current priorities, how you like to work.
- `Reference/team.md`: rituals, channels, systems and docs.
- `Reference/glossary.md`: the acronyms and jargon a newcomer wouldn't know.

## Step 5. Check it

On the setup page, click **Check my vault**. It reads your vault in the browser; nothing is uploaded. Or, from inside `ai-em-kit`:

```text
node scripts/check.mjs 02
```

Either one lists any section that's still empty. It doesn't use an AI tool, so it costs nothing. Run it again until it says **All set**.

## Step 6. Fill in your playbook

Open `playbook.md` and fill in **§2. Context**.

## Stuck?

- **`node` isn't found:** you don't need it. Use the setup page in your browser.
- **Chrome or Edge won't let you pick a folder:** some system folders are off limits. Make a new folder inside Documents and pick that.
- **The page says it's open from a file:** open it on the workbook site instead, https://young.github.io/ai-for-engineering-managers/setup.html.
- **No browser, or JavaScript is off:** run `node ai-em-kit/scripts/setup.mjs` with no `--answers`. You get placeholders to fill in by hand.
- **Your browser saved the answers somewhere else:** change the path after `--answers`.
- **The workshop files changed after you set up:** on the setup page, click **Update my folder** (Chrome, Edge), or **Download the update** and merge it in as the page says. It changes only the workshop's own files, never your notes or `playbook.md`, and deletes nothing. The kit's `README.md` has the same steps.
- **Wrong folder:** run `setup.mjs` from the workbook folder, and `check.mjs` from inside `ai-em-kit`.
