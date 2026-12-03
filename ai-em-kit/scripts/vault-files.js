// The vault's file list, shared by setup.html (loaded as a classic <script>,
// which works from file://) and setup.mjs (loaded with require). Pure
// functions only: no DOM, no file system.
//
// Adapted from Jem Young's EM Vault Kit for the workshop kit:
// - the vault is the ai-em-kit folder itself, next to playbook.md and exercises/
// - standard markdown links, not wikilinks, so any editor and AI tool can follow them
// - no git step (the kit already sits inside the cloned workbook repo)
// - Reference/team.md also holds the onboarding sections: channels, rituals, systems

(function (root) {
  "use strict";

  function parsePeople(text, relationship) {
    return String(text || "").split("\n").map(function (line) {
      line = line.trim();
      if (!line) return null;
      var m = line.match(/^(.*?)\s*(?:,|\s—\s|\s–\s|\s-\s|\t)\s*(.*)$/);
      var name = (m ? m[1] : line).trim();
      var role = (m ? m[2] : "").trim();
      var file = name.replace(/[\/\\:*?"<>|'`$#%\[\]]/g, "").replace(/\s+/g, " ").trim();
      if (!file) return null;
      return { name: name, role: role, file: file, relationship: relationship };
    }).filter(Boolean);
  }

  function dedupePeople(list) {
    var seen = {};
    return list.filter(function (p) {
      var k = p.file.toLowerCase();
      if (seen[k]) return false;
      seen[k] = true;
      return true;
    });
  }

  // A standard markdown link from a file in `fromDir` ("" for the kit root) to
  // a path relative to the kit root. Spaces are encoded so every tool can follow it.
  function mdLink(text, fromDir, target) {
    var href = (fromDir ? "../" : "") + target;
    return "[" + String(text).replace(/([\[\]])/g, "\\$1") + "](" + encodeURI(href) + ")";
  }

  function yamlValue(s) {
    if (!s) return "";
    return /[:#\[\]{}&*!|>'"%@`,]/.test(s) ? '"' + s.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"' : s;
  }

  function personNote(name, role, relationship, started, date) {
    return [
      "---",
      "type: person",
      "role: " + yamlValue(role),
      "relationship: " + relationship,
      "started: " + started,
      "tags: [person]",
      "---",
      "",
      "# " + name,
      "",
      "**Role:** " + role,
      "**Goals this half:**",
      "- ",
      "",
      "## Next time",
      "",
      "- ",
      "",
      "## Wins to remember",
      "",
      "- ",
      "",
      "## Feedback given",
      "",
      "- ",
      "",
      "## 1:1 log",
      "",
      "<!-- Newest entry first -->",
      "",
      "### " + date,
      "",
      "- "
    ].join("\n");
  }

  function buildFiles(a, today) {
    a = a || {};
    var name = a.name || "Your Name";
    var role = a.role || "Engineering Manager";
    var team = a.team || "";
    var company = a.company || "";
    var chat = a.chat || "Chat";
    var reports = parsePeople(a.reports, "report");
    var stakeholders = parsePeople(a.stakeholders, "stakeholder");
    var managerList = parsePeople(a.manager, "manager");
    var manager = managerList[0] || null;
    var people = dedupePeople(reports.concat(manager ? [manager] : [], stakeholders));
    var keep = function (p) { return people.indexOf(p) !== -1; };
    reports = reports.filter(keep);
    stakeholders = stakeholders.filter(keep);
    var roleLine = role + (team ? ", " + team : "") + (company ? " at " + company : "");
    var personLink = function (p, fromDir) { return mdLink(p.name, fromDir, "People/" + p.file + ".md"); };
    var files = [];
    var add = function (path, content) {
      files.push({ path: path, content: content.replace(/\n{3,}/g, "\n\n").trim() + "\n" });
    };

    add("AGENTS.md", [
      "# AGENTS.md",
      "",
      "Instructions for any AI agent (Claude Code, Codex, Cursor or others) working in this vault.",
      "",
      "## What this is",
      "",
      "A personal knowledge vault for " + name + ", " + roleLine + ". A person writes it by hand, and agents help. Before helping, read `Reference/me.md` and `Reference/team.md`.",
      "",
      "It's also the kit for the workshop AI for Engineering Managers, so it holds the workshop's files too.",
      "",
      "## Folders",
      "",
      "| Folder | What goes here |",
      "|---|---|",
      "| `Home.md` | Dashboard: what is active, people, the Friday review |",
      "| `Inbox.md` | Quick one-line captures, filed every Friday |",
      "| `Notes/` | Dated working notes and meeting notes (`YYYY-MM-DD-topic.md`) |",
      "| `People/` | One rolling note per person. **Sensitive**, see below |",
      "| `Projects/` | One file per active project; becomes a folder only when it grows |",
      "| `Reference/` | About me, my team (including channels, rituals and systems), glossary |",
      "| `Research/` | Research, analysis, reading notes |",
      "| `Career/` | My brag doc, feedback I have received, learnings |",
      "| `Archive/` | Finished or abandoned projects, people I no longer work with |",
      "| `_Templates/` | Note templates. Do not file notes here |",
      "| `_Prompts/` | Reusable task prompts for agents |",
      "| `playbook.md` | The workshop playbook: my team's plan for working with AI |",
      "| `exercises/` | Workshop exercise steps. Read them; don't edit them |",
      "| `scripts/`, `templates/` | Workshop setup and check scripts. Don't edit them |",
      "",
      "## Rules",
      "",
      "- Plain markdown. Keep YAML frontmatter intact when editing.",
      "- Use standard markdown links with relative paths, for example `[Inbox](Inbox.md)`. Don't use wikilinks.",
      "- Do not create new top-level folders. If unsure where something goes, use `Notes/` or append a line to `Inbox.md`.",
      "- Use the templates in `_Templates/` for new notes. Name notes `Notes/YYYY-MM-DD-topic.md`.",
      "- A project is one file in `Projects/`. When it has three or more supporting files, make it a folder `Projects/<Name>/` with `<Name>.md` as its main note.",
      "- Never delete, rename or move files without asking first. That includes archiving.",
      "- Never send, post or publish anything (email, chat, tickets, shared docs). Write drafts and wait.",
      "",
      "## People/ is sensitive",
      "",
      "- Read `People/` notes only when the task needs them, for example preparing a 1:1.",
      "- Ask before editing any `People/` note, and show the exact change.",
      "- Never copy `People/` content into drafts, tickets, shared docs or external services unless the user explicitly asks for that specific content.",
      "- `People/` is in `.gitignore`. Do not remove it from there or force-add it.",
      "",
      "## Prompts",
      "",
      'Reusable prompts live in `_Prompts/`. When the user asks for one by name (for example "draft" or "/draft"), read `_Prompts/<name>.md` and follow it.',
      "",
      "- `draft`: write 2-3 options for a message or document."
    ].join("\n"));

    if (a.claude) add("CLAUDE.md", "@AGENTS.md");

    add("Home.md", [
      "---",
      "type: home",
      "---",
      "",
      "# Home",
      "",
      "## Active projects",
      "",
      "- Add a link here when you start a project, for example `[My Project](Projects/My%20Project.md)`",
      "",
      "## People",
      "",
      (people.length
        ? people.map(function (p) { return "- " + personLink(p, "") + (p.role ? " (" + p.role + ")" : ""); }).join("\n")
        : "- Add people with the Person template in `_Templates/`"),
      "",
      "## Capture",
      "",
      "- Quick thought: one line in " + mdLink("Inbox", "", "Inbox.md"),
      "- Meeting or working session: new note in `Notes/` from the Meeting or Daily template",
      "- About a person: their note in `People/`, newest entry at the top",
      "",
      "## Friday review (15 minutes)",
      "",
      "- [ ] Empty " + mdLink("Inbox", "", "Inbox.md") + ": move each line into a note, project or person note, or delete it",
      "- [ ] Skim this week's `Notes/` and copy wins to " + mdLink("Career/brag-doc", "", "Career/brag-doc.md"),
      "- [ ] Update the status line on each active project",
      '- [ ] Add "Next time" topics to people notes',
      "- [ ] Move finished projects to `Archive/` and remove them from the list above"
    ].join("\n"));

    add("Inbox.md", [
      "# Inbox",
      "",
      "One line per thought. Don't organize anything here; empty it during the Friday review.",
      "",
      "- "
    ].join("\n"));

    add("Notes/README.md", [
      "# Notes",
      "",
      "Dated working notes: meetings, working sessions, things you figured out. Name them `YYYY-MM-DD-topic.md` (for example `" + today + "-planning-sync.md`) so they sort by date.",
      "",
      "Start from the **Daily** or **Meeting** template. A daily note is optional. Skip it on days you don't need one."
    ].join("\n"));

    add("Projects/README.md", [
      "# Projects",
      "",
      "Time-bound work with a goal and an end. One file per project, from the **Project** template.",
      "",
      "- Keep the **Status** line current. It's the first thing you or anyone else reads.",
      "- Log decisions in the project note as you make them (use the **Decision** template for big ones).",
      "- When a project gets three or more supporting files, make it a folder: `Projects/<Name>/<Name>.md`.",
      "- When it's done or dropped, set `status: complete` and move it to `Archive/`."
    ].join("\n"));

    add("Research/README.md", [
      "# Research",
      "",
      "Questions you investigated, analyses and reading notes. Start from the **Research** template. Unlike projects, these don't need an end date."
    ].join("\n"));

    add("Archive/README.md", [
      "# Archive",
      "",
      "Finished or abandoned projects, and people notes for people you no longer work with. Keep these files. They are your history and help with reviews."
    ].join("\n"));

    add("People/README.md", [
      "# People",
      "",
      "> [!warning] Sensitive information",
      "> These notes often hold performance, compensation, health or personal details. Treat them like HR records.",
      "> - Keep this folder off shared or company-wide drives, and never push it to a remote repository. It is listed in `.gitignore`.",
      "> - Write observations and facts, not speculation. Assume the person could read it one day.",
      "> - Check your company's policy on keeping notes about employees, and on which AI tools may read them.",
      "> - AI agents may read these to help you prepare, but they must ask before editing and never copy them anywhere else.",
      "",
      'One rolling note per person, from the **Person** template. Add new 1:1 entries at the top of the log so the latest is always first. Before a 1:1, read "Next time". After it, add what you discussed.'
    ].join("\n"));

    people.forEach(function (p) {
      add("People/" + p.file + ".md", personNote(p.name, p.role, p.relationship, p.relationship === "report" ? today : "", today));
    });

    add("Reference/me.md", [
      "---",
      "type: reference",
      "tags: [about]",
      "---",
      "",
      "# About me",
      "",
      "- **Name:** " + name,
      "- **Title:** " + role,
      "- **Team / org:** " + team,
      company ? "- **Company:** " + company : "",
      "- **Manager:** " + (manager ? personLink(manager, "Reference") + (manager.role ? ", " + manager.role : "") : ""),
      "- **1:1 cadence with reports:** " + (a.cadence || "Weekly"),
      "",
      "## Where work lives",
      "",
      "- **Work tracking:** " + (a.tracker || ""),
      "- **Chat:** " + (a.chat || ""),
      "- **Docs:** " + (a.docs || ""),
      "- **Notes:** this vault, edited in " + (a.editor || "a markdown editor"),
      "",
      "## What my team owns",
      "",
      "- ",
      "",
      "## Current priorities",
      "",
      "<!-- A few lines. Link to the real goals or roadmap rather than copying them. -->",
      "",
      "- ",
      "",
      "## How I like to work",
      "",
      "- "
    ].join("\n"));

    var row = function (p) { return "| " + personLink(p, "Reference") + " | " + (p.role || "").replace(/\|/g, "\\|") + " |"; };
    add("Reference/team.md", [
      "---",
      "type: reference",
      "tags: [team]",
      "---",
      "",
      "# Team" + (team ? ": " + team : ""),
      "",
      "Everything a new junior engineer would need in their first week. Your AI tool reads this too.",
      "",
      "## Direct reports",
      "",
      "| Name | Role |",
      "|---|---|",
      (reports.length ? reports.map(row).join("\n") : "| | |"),
      "",
      "## Manager, peers and stakeholders",
      "",
      "<!-- Add what to go to each of them for, if it isn't obvious from the role. -->",
      "",
      "| Name | Role |",
      "|---|---|",
      ((manager || stakeholders.length) ? (manager ? [manager] : []).concat(stakeholders).map(row).join("\n") : "| | |"),
      "",
      "## Team rituals",
      "",
      "<!-- How often each one happens, and what it's for. -->",
      "",
      "- Standup: ",
      "- Planning: ",
      "- Retro: ",
      "- Demos: ",
      "",
      "## Channels",
      "",
      "<!-- Each " + chat + " channel the team uses, what it's for, and whether a newcomer should watch it or just skim. -->",
      "",
      "| Channel | What it's for | Watch or skim |",
      "|---|---|---|",
      "| | | |",
      "",
      "## Systems and docs",
      "",
      "<!-- Where things live, and where decisions get written down. -->",
      "",
      "- Work tracking" + (a.tracker ? " (" + a.tracker + ")" : "") + ": ",
      "- Docs" + (a.docs ? " (" + a.docs + ")" : "") + ": ",
      "- Repos: ",
      "- Dashboards: ",
      "- Runbooks: ",
      "- Decisions are written down in: "
    ].join("\n"));

    add("Reference/glossary.md", [
      "---",
      "type: reference",
      "tags: [glossary]",
      "---",
      "",
      "# Glossary",
      "",
      "Acronyms, system names and team jargon. Write each in your own words.",
      "",
      "| Term | Meaning |",
      "|---|---|",
      "| | |"
    ].join("\n"));

    add("Career/brag-doc.md", [
      "---",
      "type: career",
      "tags: [career, wins]",
      "---",
      "",
      "# Brag doc",
      "",
      "Wins as they happen: yours and your team's. Add during the Friday review. Use it for self-reviews, promotion cases and updates to your manager. Newest first. Use the **Brag entry** template.",
      "",
      "## " + today.slice(0, 4),
      ""
    ].join("\n"));

    add("Career/feedback-received.md", [
      "---",
      "type: career",
      "tags: [career, feedback]",
      "---",
      "",
      "# Feedback I've received",
      "",
      "Write it down as soon as you hear it. Include who said it, when and the context. Newest first.",
      "",
      "- "
    ].join("\n"));

    add("Career/learnings.md", [
      "---",
      "type: career",
      "tags: [career, learnings]",
      "---",
      "",
      "# Learnings",
      "",
      "What you'd do differently next time, with one line on why. Newest first.",
      "",
      "- "
    ].join("\n"));

    add("_Templates/Daily.md", [
      "---", "type: daily", "date: {{date}}", "---", "",
      "# {{date}}", "", "## Today", "", "- ", "", "## Notes", "", "- "
    ].join("\n"));

    add("_Templates/Meeting.md", [
      "---", "type: meeting", "date: {{date}}", "attendees: []", "tags: [meeting]", "---", "",
      "# {{title}}", "", "## Decisions", "", "- ", "", "## Actions", "", "- [ ] ", "", "## Notes", "", "- "
    ].join("\n"));

    add("_Templates/Person.md", personNote("{{title}}", "", "report | peer | manager | stakeholder", "", "{{date}}"));

    add("_Templates/Project.md", [
      "---", "type: project", "status: active", "started: {{date}}", "tags: [project]", "---", "",
      "# {{title}}", "",
      "**Goal:** ", "**Why now:** ", "**Done when:** ", "**Status ({{date}}):** ", "",
      "## Decisions", "", "- {{date}}: ", "", "## Notes", "", "- "
    ].join("\n"));

    add("_Templates/Decision.md", [
      "---", "type: decision", "date: {{date}}", "tags: [decision]", "---", "",
      "# Decision: {{title}}", "",
      "**Context:** ", "",
      "**Options considered:**", "1. ", "2. ", "",
      "**Decision:** ", "", "**Why:** ", "", "**Revisit if:** "
    ].join("\n"));

    add("_Templates/Brag entry.md", [
      "### {{date}}: ", "", "- **What:** ", "- **Impact:** ", "- **Evidence:** "
    ].join("\n"));

    add("_Templates/Research.md", [
      "---", "type: research", "date: {{date}}", "tags: [research]", "---", "",
      "# {{title}}", "", "**Question:** ", "",
      "## Findings", "", "- ", "", "## So what", "", "- ", "", "## Sources", "", "- "
    ].join("\n"));

    add("_Prompts/README.md", [
      "# Prompts",
      "",
      'Reusable instructions any AI agent can follow. Ask your agent to "follow `_Prompts/<name>.md`", or say the name, for example "/draft". `AGENTS.md` tells agents to look here.',
      "",
      "| Prompt | What it does |",
      "|---|---|",
      "| `draft` | Writes 2-3 options for a message or document |"
    ].join("\n"));

    add("_Prompts/draft.md", [
      "# draft",
      "",
      "Write 2-3 options for a message, email or document.",
      "",
      "## Inputs",
      "",
      "Ask only for what's missing and can't be inferred:",
      "",
      "- What it is and where it goes (chat, email, doc)",
      "- Who reads it",
      "- What the reader should know or do afterwards",
      "- Rough length",
      "",
      "## Steps",
      "",
      "1. Read `Reference/me.md` for context. If the topic is a project, read its note in `Projects/`.",
      "2. Only read `People/` notes if the message is about or to that person. Never quote from them unless the user asks for that specific content.",
      "3. Write 2-3 options that differ in approach, for example direct, warmer, or shortest. Label each with a one-line description of its approach.",
      "4. In each option, lead with the point and say what changes for the reader. Cut filler.",
      "5. Stop. Don't send, post or save anything. If the user picks an option, offer to save it to the relevant note."
    ].join("\n"));

    add(".gitignore", [
      "# Sensitive: never commit people notes",
      "People/",
      ".DS_Store",
      ".obsidian/workspace*.json",
      ".trash/"
    ].join("\n"));

    return files;
  }

  // Short summary of the tree: top-level files, then each folder with a count.
  function treeOf(files) {
    var dirs = {};
    files.forEach(function (f) {
      var i = f.path.indexOf("/");
      var d = i === -1 ? "" : f.path.slice(0, i + 1);
      (dirs[d] = dirs[d] || []).push(i === -1 ? f.path : f.path.slice(i + 1));
    });
    var out = (dirs[""] || []).slice();
    Object.keys(dirs).filter(function (d) { return d; }).sort().forEach(function (d) {
      out.push(d + "  (" + dirs[d].length + ")");
    });
    return out;
  }

  // The prompt for people who'd rather have their AI agent write the files.
  function buildPrompt(files) {
    var steps = [
      "Set up my vault in the current folder.",
      "",
      "Instructions:",
      "1. Check that the current folder is the workshop's `ai-em-kit` folder: `playbook.md` and `scripts/setup.mjs` must both be here. If they aren't, stop and tell me.",
      '2. Create every file listed below with exactly the content shown. Don\'t add, rewrite or "improve" anything, and don\'t create other files.',
      "3. If a file already exists, leave it alone and list it as skipped at the end.",
      "",
      "When you finish, show me the folder tree and any skipped files. Remind me that `People/` holds sensitive notes, and tell me to run `node scripts/check.mjs 02`.",
      "",
      "Files:",
      ""
    ];
    files.forEach(function (f) {
      steps.push("=== FILE: " + f.path + " ===");
      steps.push("````");
      steps.push(f.content.replace(/\n$/, ""));
      steps.push("````");
      steps.push("");
    });
    return steps.join("\n");
  }

  var api = {
    buildFiles: buildFiles,
    buildPrompt: buildPrompt,
    treeOf: treeOf,
    parsePeople: parsePeople,
    mdLink: mdLink,
    ANSWER_KEYS: ["name", "role", "team", "company", "manager", "cadence", "reports", "stakeholders",
      "tracker", "chat", "docs", "editor", "claude"]
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.EMVault = api;
})(this);
