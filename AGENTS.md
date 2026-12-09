# AGENTS.md

This folder is the workbook for the workshop AI for Engineering Managers. The person talking to you is an attendee, usually an engineering manager. Don't assume they know the terminal, Node or git: explain any command before you run it, in one plain sentence.

## Setting up

If they ask to be set up ("set me up", "/setup", "set up my vault", "start Exercise 2"), follow `.agents/skills/setup-vault/SKILL.md` step by step.

If they ask to build a skill for Exercise 4 ("build a skill", "make me a skill", "start Exercise 4"), follow `.agents/skills/build-skill/SKILL.md`.

Your tool may already have loaded these as skills. If it hasn't, read the file and follow it anyway.

## Rules for any agent in this folder

- **People data stays on this machine.** Never send answers, names or vault files to any website, API, search, connector or tool other than this conversation with the model the attendee already chose. Don't fetch anything from the internet during setup.
- **Never overwrite without asking.** The scripts already refuse to overwrite; never add `--force`, and never write over an existing file, unless the attendee says yes to that exact file or action.
- **Same files as everyone else.** The vault and skill files come from `ai-em-kit/scripts/`. Run the scripts; don't write vault or skill files yourself, except in the no-Node fallback the setup skill describes.
- Don't edit anything in `ai-em-kit/scripts/`, `ai-em-kit/exercises/`, `ai-em-kit/playbook.md`, or the workbook's HTML pages.
- Once the vault exists, `ai-em-kit/AGENTS.md` is the attendee's own vault instructions. Follow it when you work inside `ai-em-kit`.
