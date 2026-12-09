# Exercise 4: Build your own skills

Section: Optional exercises.

A skill is where your judgment becomes repeatable. It's a short file, `SKILL.md`, that tells your AI tool how to do one recurring task your way. The template is the easy part. The value is in the rules: "draft only, never send", "every claim quotes its source", "a failed source is reported, never smoothed over". Those are the things you learned the hard way.

You'll build a 1:1 prep skill, run it on your vault, fix one thing it got wrong, then build a second skill of a different type.

This file holds the full steps. Paths are relative to the `ai-em-kit` folder unless a step says otherwise.

## Before you start

You need the vault from Exercise 2, with at least one note in `People/`. A few lines in that person's "Next time" and "1:1 log" sections are enough for the 1:1 prep skill to work with.

> A skill tells your AI tool which files to read. Before you point one at notes about people, check your company's policy on which AI tools may see them.

**Shortcut, if you have the workbook folder:** open your AI tool in it and type `build a skill`. It interviews you, writes the skill with `new-skill.mjs` and runs `check.mjs 04`. That covers Steps 1 and 4 to 5; you still run the skill and improve it yourself (Steps 2 and 3). This uses AI tokens.

## Step 1. Build the 1:1 prep starter

Open the skill builder on the workbook site: https://young.github.io/ai-for-engineering-managers/skill-builder.html. It opens on the **Artifact** type with the **1:1 prep** starter. Read the blanks and change anything that doesn't match how you prep a 1:1. Watch the preview of `SKILL.md` change as you type.

Two lines matter most:

- **`description`** is how your AI tool decides when to use the skill. Say what it does, then when to use it: "Use when…". The page checks for it.
- **Only when I type its name** (`disable-model-invocation: true`) stops the tool from running the skill on its own. Keep it ticked for any skill that reads `People/`.

Then write the skill:

- **Chrome or Edge:** click **Write to my vault**. It uses the folder you picked on the setup page, or asks you for your `ai-em-kit` folder.
- **Safari or Firefox:** click **Download skill (zip)** and move the two folders it holds into your `ai-em-kit` folder. The page says how.
- **Terminal:** under **Prefer the terminal?**, download answers for `new-skill.mjs`. Then, inside `ai-em-kit`, run:

  ```text
  node scripts/new-skill.mjs --answers ~/Downloads/skill-one-on-one-prep.json
  ```

  On Windows (PowerShell):

  ```text
  node scripts\new-skill.mjs --answers $HOME\Downloads\skill-one-on-one-prep.json
  ```

Each way writes the same `SKILL.md` to two places, one for each family of tools:

| File | Read by |
|---|---|
| `.claude/skills/one-on-one-prep/SKILL.md` | Claude Code |
| `.agents/skills/one-on-one-prep/SKILL.md` | Codex, and other tools that read `.agents/` |

It never overwrites a skill that's already there. To replace one, tick **Replace** on the page (or add `--force` to the script), which replaces your edits.

## Step 2. Run it on your vault

Start your AI tool **inside `ai-em-kit`**, so it finds the skill. Ask it to prep a 1:1 with someone who has a note in `People/`, or call the skill by name (in Claude Code, type `/one-on-one-prep` and their name).

Read what it gives you. Does every follow-up quote a line from your notes? Did it stop where you told it to?

## Step 3. Fix one thing, and run it again

Find one thing it got wrong or left out: a follow-up it missed, a claim with no source, a list that ran too long. Turn it into a rule. Either:

- edit `SKILL.md` and add a bullet under `## Rules` (edit both copies, or edit one and copy it over the other), or
- add the rule on the page, tick **Replace** and write it again (or rerun `new-skill.mjs` with `--force`).

Run the skill again. This is the loop: run it, see what breaks, write the rule.

## Step 4. Build a second skill of a different type

Back on the page, pick the **Interview** type. Start from **Devil's advocate** or **Pre-mortem**, or start blank. Interview skills need no data, so they work for everyone: they change how the AI talks to you, one round at a time, with a recommended answer each round.

Write it as in Step 1, and try it on a real plan. A third skill is optional.

Picked a connector such as Slack or Calendar? The skill now starts by checking that the connector is available and signed in, and stops if it isn't. It also carries the rule "Report any source that failed; never smooth over a gap."

## Step 5. Check your skills

On the skill builder, click **Check my skills**. Or, from inside `ai-em-kit`:

```text
node scripts/check.mjs 04
```

For each skill, it checks that `name` matches its folder, that the `description` says when to use it, that there's a steps section, an output or stop section and at least one rule, and that the `.claude` and `.agents` copies match. It doesn't use an AI tool, so it costs nothing. Run it again until it says **All set**.

## Step 6. Fill in your playbook

Open `playbook.md` and fill in **§4**: the skills you built, one line each; the next recurring task you'll turn into a skill; and who on your team would use one of these, and where it would live.

## Stuck?

- **No terminal, or a chat-only AI tool:** on the page, click **Copy SKILL.md** and paste it in as your first message, or into your project's instructions. Then ask for the task. Skip Step 5.
- **No browser, or JavaScript is off:** run `node scripts/new-skill.mjs --starter one-on-one-prep` (or `meeting-recap`, `devils-advocate`, `pre-mortem`) and edit the `SKILL.md` it writes by hand.
- **You'd rather your AI agent interviewed you:** type `build a skill` in the workbook folder, or use the skill builder's "Use my AI tool instead" tab, which has a prompt to paste in your `ai-em-kit` folder. Both cost tokens; the page doesn't.
- **The tool doesn't find the skill:** start it inside `ai-em-kit`, not the outer workbook folder. If it still doesn't, paste `SKILL.md` in as above.
- **"already there, so nothing was written":** the skill exists. Edit it by hand, give the new one another name, or add `--force`.
- **Your browser saved the answers somewhere else:** change the path after `--answers`.
- **Wrong folder:** run both `new-skill.mjs` and `check.mjs` from inside `ai-em-kit`.
