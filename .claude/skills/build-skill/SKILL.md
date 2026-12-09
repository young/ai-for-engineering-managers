---
name: build-skill
description: Builds one of the attendee's own skills for Exercise 4. Interviews them from a starter, writes the skill with new-skill.mjs, then runs check.mjs 04. Use when the attendee says "build a skill", "make me a skill" or "/build-skill", or asks to start Exercise 4.
---

# Build a skill

The attendee is building their own skill for Exercise 4. Keep messages short, and explain each command in one plain sentence before you run it. Paths are relative to the workbook folder, the one that contains `ai-em-kit/`. If you were started inside `ai-em-kit`, drop the `ai-em-kit/` prefix.

## Steps

1. **Check the basics.** `ai-em-kit/scripts/new-skill.mjs` must exist, and `node --version` must be 18 or later. If Node is missing, use the no-Node fallback below. If `ai-em-kit/Home.md` is missing, say the vault comes first and offer to run the setup-vault steps (`.agents/skills/setup-vault/SKILL.md`).
2. **Say what happens.** A few rounds of questions, each with a recommended answer. Then a script writes the same `SKILL.md` that `skill-builder.html` would. This uses AI tokens; the skill builder page is free. If the skill will read `People/`, add: "Check your company's policy on which AI tools may see notes about people before you point a skill at them."
3. **Pick a starter.** Read `STARTERS` in `ai-em-kit/scripts/skill-files.js`. Offer `one-on-one-prep` (Recommended for the first skill), `meeting-recap`, `devils-advocate`, `pre-mortem`, `blank-artifact` or `blank-interview`. The starter's answers become your recommended answers from here on.
4. **Interview, one round at a time,** using the blanks in `BLANKS` for the starter's type. Wait for each answer.
   - **Round A:** the name (lowercase letters, digits and hyphens) and the description. The description says what the skill does, then "Use when…". Also ask whether it should run only when they type its name (`disableModelInvocation`). Recommend yes if it reads `People/`.
   - **Round B:** each blank for the type, with the starter's text as the recommendation.
   - **Round C, the rules:** these matter most. Ask what has gone wrong before, when they did this task or an AI did it, and turn each answer into a rule. Offer the `RULES` list as a checklist, and take at most one rule in their own words (`ownRule`).
   - **Round D, sources:** the `SOURCES` ids, vault folders or connectors. Each connector adds an availability check automatically.
5. **Write the answers** to `.answers/skill.json`, which is gitignored. Use only keys from `SKILL_KEYS`. `rules` and `sources` are arrays of ids. `disableModelInvocation` and `anySource` are `true` or `false`; set `anySource` to `true` when the skill reads from whichever one source the attendee points to. Set `type` and `starter`.
6. **Preview, then wait.** Print the skill and any warnings without writing anything, and wait for their OK:
   `node -e "const S=require('./ai-em-kit/scripts/skill-files.js'),a=JSON.parse(require('fs').readFileSync('.answers/skill.json','utf8'));console.log(S.buildSkill(a).content);console.log(S.lint(a).join('\n'))"`
   If they want changes, edit the answers file and preview again.
7. **Write it:** `node ai-em-kit/scripts/new-skill.mjs --answers .answers/skill.json`. If it says a skill with that name already exists, ask: **pick another name (Recommended)**, or **replace it**. Replacing loses their edits, so add `--force` only if they type "replace".
8. **Delete the answers file:** `node -e "require('fs').rmSync('.answers',{recursive:true,force:true})"`.
9. **Check:** `node ai-em-kit/scripts/check.mjs 04`. Fix any `--` line by editing both copies the same way, then rerun until **All set**.

### No-Node fallback

Say: "Node isn't installed, so I'll write the skill myself from `skill-files.js`. It should match, but small differences are possible." Work out `buildSkill(answers).content`. Show it, wait for their OK, then write identical copies to `ai-em-kit/.claude/skills/<name>/SKILL.md` and `ai-em-kit/.agents/skills/<name>/SKILL.md`. Never replace an existing copy without a yes. Check it against `checkSkill` in `check.mjs` by reading it.

## When it's done

Tell them where the two copies are. Then tell them how to try the skill. Start the AI tool inside `ai-em-kit` and ask for it by name: `/<name>` in Claude Code and Cursor, `$<name>` in Codex, `/skill:<name>` in Pi. Then the Exercise 4 loop: run it, find one thing it got wrong, add a rule.

## Rules

- Never send answers or vault files anywhere except this conversation. No web searches, uploads or connectors while building the skill.
- Run `new-skill.mjs`. Don't write `SKILL.md` yourself unless Node is missing.
- Never add `--force` unless they typed "replace".
- Delete `.answers/` as soon as the script has run.
- One round at a time, each question with a recommended answer.
- Run each command on its own, exactly as written here. Don't chain commands with `;`, `&&` or pipes, so the attendee's approval prompts stay short and readable.
- Write the answers file with your file-writing tool, not a shell command.
