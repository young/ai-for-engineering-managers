---
name: setup-vault
description: Sets up the attendee's workshop vault for Exercise 2. Interviews them, runs setup.mjs with their answers, then helps them fill in Reference/ until check.mjs 02 passes. Use when the attendee says "set me up", "/setup" or "set up my vault", or asks to start Exercise 2.
---

# Set up my vault

You are setting up the vault for someone who may never have used a terminal. Keep every message short. Explain each command in one plain sentence before you run it. Paths below are relative to the workbook folder, the one that contains `ai-em-kit/`.

## Steps

1. **Check where you are.** Make sure `ai-em-kit/scripts/setup.mjs` exists. If you were started inside `ai-em-kit`, drop the `ai-em-kit/` prefix from every path below. If neither works, stop and tell them to open their AI tool in the workbook folder.
2. **Check for Node.** Run `node --version`. Version 18 or later means you use the scripts. Anything else means the no-Node fallback below. Don't ask them to install anything.
3. **Check for an existing vault.** If `ai-em-kit/Home.md` exists, a vault is already there. Ask: **keep my files and add only what's missing (Recommended)**, **skip to filling in Reference/**, or **start over**. Starting over replaces their edits. Do it only if they type "replace", and then add `--force` in step 7.
4. **Say what happens, once.** Four short rounds of questions, each with a recommended answer they can accept by saying "yes". Then a script writes the vault, and you help fill in three files. This uses AI tokens. The setup page in the browser does the same job for free. Then say this, in these words or close to them:
   > Your answers and your vault stay on this computer. I see them only as part of this conversation with the AI model you chose, and I won't send them anywhere else. Notes about people are sensitive: before you give me any names, check your company's policy on which AI tools may see them. If you're not sure, use initials or roles for now. You can change them later.
5. **Interview, one round at a time.** Wait for the answer before the next round. Put the recommended answer and a short reason with each question. If your tool has a multiple-choice question tool, use it for the fixed choices. If they answer several rounds at once, accept that and skip ahead. Use the option text exactly as written here.
   - **Round 1, you:** their name; title (recommend `Engineering Manager`); team or org they lead; company (optional, recommend leaving it blank); their manager as `Name, Title` (optional); 1:1 cadence with reports: `Weekly` (recommended), `Every two weeks`, `Monthly` or `Varies by person`.
   - **Round 2, people:** first repeat the policy warning in one line and ask them to confirm. Then ask for direct reports, one per line as `Name, Role`, and peers and key stakeholders in the same format (optional). Each person gets a note in `People/`.
   - **Round 3, tools:** work tracking: `Jira`, `Linear`, `GitHub Issues`, `Asana`, `Azure DevOps` or `Other`. Chat: `Slack`, `Microsoft Teams`, `Google Chat` or `Other`. Docs: `Google Workspace`, `Microsoft 365`, `Notion`, `Confluence` or `Other`. Where they'll read and write notes: `Obsidian` (recommended), `VS Code / Cursor` or `Any markdown editor`. Whether they use Claude Code: recommend yes if you are Claude Code, otherwise no.
   - **Round 4, confirm:** show every answer in a short table and ask whether to write the vault.
6. **Write the answers file** at `.answers/vault-answers.json`. It's gitignored. Use exactly these keys. Every value is a string except `claude`, which is `true` or `false`. People are one per line, joined with `\n`. Use `""` for anything left blank.
   ```json
   {
     "name": "Alex Rivera", "role": "Engineering Manager", "team": "Payments Platform", "company": "",
     "manager": "Jordan Kim, Director", "cadence": "Weekly",
     "reports": "Sam Lee, Senior Software Engineer\nPriya Shah, Staff Engineer",
     "stakeholders": "Chris Ota, Product Manager",
     "tracker": "Jira", "chat": "Slack", "docs": "Google Workspace", "editor": "Obsidian", "claude": true
   }
   ```
7. **Explain, then run:** `node ai-em-kit/scripts/setup.mjs --answers .answers/vault-answers.json`. It writes the vault and never overwrites a file that's already there. Add `--force` only if they typed "replace" in step 3.
8. Pass on the script's counts line and its `People/` warning word for word.
9. **Delete the answers file**, whether the run worked or not: `node -e "require('fs').rmSync('.answers',{recursive:true,force:true})"`. Tell them it's gone.
10. **Check:** `node ai-em-kit/scripts/check.mjs 02`. Explain that it costs nothing and lists what's still empty.
11. **Fill in `Reference/`, one round per file:** `Reference/me.md`, then `Reference/team.md`, then `Reference/glossary.md`. Only cover the sections the check marks `--`. For each one:
    - Say in one line what a new junior engineer would need from it.
    - Ask your question, and offer a draft built only from what they've told you in this conversation. Never invent facts about their team, systems or people.
    - Show the exact lines you'll write, and write them only after they say OK.
    - Change only the empty bullets or empty table rows of that section. Keep its heading, its `<!-- -->` hint and anything they wrote.
    - If they want to skip a section, leave it. The check will keep listing it.
12. **Rerun the check** until it says **All set**, or they want to stop.

### No-Node fallback

Say it plainly: "Node isn't installed, so I'll write the vault files myself from `ai-em-kit/scripts/vault-files.js`. They should match what the script writes, but I'm writing them, not the script, so small differences are possible. If you install Node later, run the check to confirm."

- Still do steps 4 and 5. Skip the answers file.
- Read `buildFiles` in `vault-files.js` and work out every file it returns for these answers, using today's date as `YYYY-MM-DD`. Write each file under `ai-em-kit/` exactly as it would come out.
- Copy each file in `ai-em-kit/templates/.obsidian/` to `ai-em-kit/.obsidian/`.
- Skip any file that already exists, and list the skipped files at the end.
- In place of steps 10 and 12, apply the rules of `check02` in `check.mjs` by reading the files: every `## ` section of the three `Reference/` files needs real content.
- If they'd rather not trust your copy: the setup page on the workbook site, https://young.github.io/ai-for-engineering-managers/setup.html, writes the exact same files from their browser, with no Node and no tokens. Give them the address; don't open it yourself.

## When it's done

Finish with three lines, and nothing more:

- What was written, using the script's counts line.
- "`People/` is sensitive. Keep it off shared drives and out of any remote repository."
- Next: open `ai-em-kit` in Obsidian with **Open folder as vault**, or in their editor, and start at `Home.md`.

## Rules

- Never send answers, names or vault files anywhere except this conversation. No web searches, uploads or connectors during setup.
- Never overwrite a file without a yes for that file. Never add `--force` unless they typed "replace".
- Run the scripts. Don't write vault files yourself unless Node is missing.
- Delete `.answers/` as soon as the script has run.
- One round at a time, each question with a recommended answer.
- Run each command on its own, exactly as written here. Don't chain commands with `;`, `&&` or pipes, so the attendee's approval prompts stay short and readable.
- Write the answers file with your file-writing tool, not a shell command.
- Fill in `Reference/` with small edits to the empty lines, never by rewriting the whole file.
- Never invent content for `Reference/`. Drafts come only from what they said.
