// Exercise 4: turns skill-builder answers into a SKILL.md. Shared by
// skill-builder.html (loaded as a classic <script>, which works from file://)
// and new-skill.mjs (loaded with require), so both write the same file.
// Pure functions only: no DOM, no file system.

(function (root) {
  "use strict";

  // Skill types. Only the core two are built; the rest show as "coming later".
  var TYPES = [
    { id: "artifact", label: "Artifact", what: "Turns context into a document", available: true },
    { id: "interview", label: "Interview", what: "Changes how the AI talks to you", available: true },
    { id: "measurement", label: "Measurement", what: "A script counts, the model explains", available: false },
    { id: "handoff", label: "Handoff", what: "Packages context for someone else", available: false },
    { id: "connector", label: "Connector research", what: "Gathers evidence across tools", available: false }
  ];

  // The blanks each type asks for: [key, label, hint].
  var BLANKS = {
    artifact: [
      ["job", "The job", "One sentence: what the skill produces, from what."],
      ["inputs", "Files to read", "Which files, and how to pick them."],
      ["output", "Output shape", "Sections, lists or a table, and what each item must carry."],
      ["audience", "Who reads it", "You, your manager, the team?"],
      ["stop", "Where it stops", "What it must not go on to do."]
    ],
    interview: [
      ["target", "What to test", "The kind of plan, decision or idea."],
      ["ask", "How to ask", "One round at a time, with a recommended answer."],
      ["done", "When it's done", "Finish the sentence: keep going until..."],
      ["summary", "What to write at the end", "The shape of the summary."]
    ]
  };

  var RULES = [
    { id: "draft-only", text: "Draft only; never send or post anything." },
    { id: "options", text: "Give 2–3 options, not one answer." },
    { id: "quote-source", text: "Every claim quotes its source, or is labelled \"inferred\"." },
    { id: "scripts-count", text: "Numbers come from scripts; never estimate." },
    { id: "method-first", text: "State the method and assumptions, then wait for my approval." },
    { id: "ask-before-delete", text: "Ask before moving or deleting anything." },
    { id: "people-scope", text: "Read `People/` only when the task is about that person." },
    { id: "report-failed", text: "Report any source that failed; never smooth over a gap." }
  ];

  // Vault folders are files in this folder; connectors are tools the AI must
  // be signed in to, so each one adds an availability check.
  var SOURCES = [
    { id: "reference", label: "Reference/", kind: "vault", about: "you, your team and the glossary" },
    { id: "people", label: "People/", kind: "vault", about: "one note per person; sensitive" },
    { id: "notes", label: "Notes/", kind: "vault", about: "dated working and meeting notes" },
    { id: "projects", label: "Projects/", kind: "vault", about: "one note per project" },
    { id: "inbox", label: "Inbox.md", kind: "vault", about: "one-line captures" },
    { id: "slack", label: "Slack", kind: "connector" },
    { id: "calendar", label: "Calendar", kind: "connector" },
    { id: "jira", label: "Jira", kind: "connector" },
    { id: "github", label: "GitHub", kind: "connector" },
    { id: "drive", label: "Google Drive", kind: "connector" },
    { id: "email", label: "Email (Gmail, Outlook)", kind: "connector" },
    { id: "other", label: "Other", kind: "connector" }
  ];

  var STARTERS = {
    "one-on-one-prep": {
      type: "artifact",
      label: "1:1 prep",
      title: "1:1 prep",
      answers: {
        name: "one-on-one-prep",
        description: "Prepares my next 1:1 from my vault notes: follow-ups and topics, each with a quoted source line. Use when I ask to prep a 1:1 with someone, or say \"1:1 prep\" and a name.",
        disableModelInvocation: true,
        job: "Prepare my next 1:1 with one person, from my notes about them.",
        inputs: "`People/<name>.md` for the person I name, then the notes in `Notes/` that mention them, newest first.",
        output: "Two short lists. **Follow-ups:** things promised or left open last time. **Topics:** things worth raising this time. Each item quotes the line it came from, with the file name.",
        audience: "Me, right before the 1:1. Short enough to read at a glance.",
        stop: "Stop after the two lists. Don't draft messages to the person and don't edit any file.",
        rules: ["quote-source", "people-scope", "draft-only"],
        ownRule: "",
        sources: ["people", "notes"],
        otherSource: ""
      }
    },
    "devils-advocate": {
      type: "interview",
      label: "Devil's advocate",
      title: "Devil's advocate",
      answers: {
        name: "devils-advocate",
        description: "Argues against a plan or decision so I can see its weak points before I commit. Use when I say \"play devil's advocate\" or want the case against something.",
        disableModelInvocation: false,
        target: "A plan or decision I'm leaning toward.",
        ask: "Make the strongest case against it, one point at a time. After each point, ask how I'd answer it. Concede a point when my answer holds.",
        done: "you're out of strong objections, or I say stop",
        summary: "The objections that stuck, the ones I answered, and what I'd change.",
        rules: ["draft-only"],
        ownRule: "Argue the case you believe is strongest, not the easiest one to knock down.",
        sources: [],
        otherSource: ""
      }
    },
    "pre-mortem": {
      type: "interview",
      label: "Pre-mortem",
      title: "Pre-mortem",
      answers: {
        name: "pre-mortem",
        description: "Runs a pre-mortem: imagines a plan has already failed, works out why with me one round at a time, then writes the risks and mitigations. Use when I'm about to start a project or launch and want to find what could go wrong.",
        disableModelInvocation: false,
        target: "A project or launch that hasn't started yet. Imagine it has already failed.",
        ask: "One round at a time: name one likely cause of the failure, give your recommended mitigation, and ask me whether the cause is real. Wait for my answer before the next round.",
        done: "we've covered people, scope, dependencies and technical risk, or I say stop",
        summary: "A table of risks with columns for cause, likelihood, early warning sign, mitigation and owner. Then the top three to act on first.",
        rules: ["options"],
        ownRule: "",
        sources: [],
        otherSource: ""
      }
    },
    "meeting-recap": {
      type: "artifact",
      label: "Meeting recap",
      title: "Meeting recap",
      answers: {
        name: "meeting-recap",
        description: "Turns the notes from one meeting, wherever they are (my vault, Gmail, Outlook, a doc, or text I paste in), into a short summary and a list of action items with owners, then offers to draft a follow-up email to the attendees. Use when I say \"recap this meeting\" or point you at meeting notes.",
        disableModelInvocation: false,
        anySource: true,
        job: "Turn the notes from one meeting into a recap I can share.",
        inputs: "The meeting notes I point you to: a note in `Notes/`, an email in Gmail or Outlook, a doc, or text I paste in. Only that one meeting.",
        output: "Three parts. **Summary:** what was decided and why, in a few lines. **Action items:** a table with the action, the owner and the due date, taken only from the notes. **Open questions:** anything left unresolved. Then ask whether I want a follow-up email to the attendees. If I say yes, draft it here in the chat: a short subject line, the summary and the action items, in plain language.",
        audience: "Me first, then the attendees if I send the email.",
        stop: "Stop after the email draft, or after the recap if I don't want one. Never send the email, and don't change the notes.",
        rules: ["draft-only"],
        ownRule: "Never invent an owner or a due date. Write \"no owner\" or \"no date\" when the notes don't say.",
        sources: ["notes", "email", "drive", "other"],
        otherSource: "Any other tool I point you to"
      }
    },
    "blank-artifact": {
      type: "artifact",
      label: "Blank",
      title: "",
      answers: { name: "", description: "", disableModelInvocation: false, anySource: false, job: "", inputs: "", output: "", audience: "", stop: "", rules: [], ownRule: "", sources: [], otherSource: "" }
    },
    "blank-interview": {
      type: "interview",
      label: "Blank",
      title: "",
      answers: {
        name: "", description: "", disableModelInvocation: false, target: "",
        ask: "One question per round, with your recommended answer. Wait for my answer before the next round.",
        done: "", summary: "", rules: [], ownRule: "", sources: [], otherSource: ""
      }
    }
  };

  var SKILL_KEYS = ["type", "starter", "name", "description", "disableModelInvocation", "anySource",
    "job", "inputs", "output", "audience", "stop", "target", "ask", "done", "summary",
    "rules", "ownRule", "sources", "otherSource"];

  function byId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function startersFor(type) {
    return Object.keys(STARTERS).filter(function (k) { return STARTERS[k].type === type; });
  }

  // A full answers object for a starter: what the page fills in when you pick one.
  function starterAnswers(id) {
    var s = STARTERS[id];
    if (!s) return null;
    var a = { type: s.type, starter: id };
    Object.keys(s.answers).forEach(function (k) {
      var v = s.answers[k];
      a[k] = Array.isArray(v) ? v.slice() : v;
    });
    return a;
  }

  // Skill names: lowercase letters, digits and hyphens, as the Agent Skills
  // format asks. Also makes the name safe to use as a folder.
  function slugify(name) {
    return String(name || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64).replace(/-+$/, "");
  }

  function str(v) { return typeof v === "string" ? v.trim() : ""; }

  // Keep only known keys and known values, so a hand-edited answers file
  // can't add anything the page couldn't.
  function normalize(input) {
    var a = input || {};
    var type = byId(TYPES, a.type);
    var out = {
      type: type && type.available ? type.id : "artifact",
      starter: STARTERS[a.starter] ? a.starter : "",
      name: slugify(a.name),
      disableModelInvocation: a.disableModelInvocation === true,
      anySource: a.anySource === true
    };
    ["description", "job", "inputs", "output", "audience", "stop", "target", "ask", "done", "summary", "ownRule", "otherSource"].forEach(function (k) {
      out[k] = str(a[k]);
    });
    var pick = function (list, vals) {
      vals = Array.isArray(vals) ? vals : [];
      return list.filter(function (x) { return vals.indexOf(x.id) !== -1; }).map(function (x) { return x.id; });
    };
    out.rules = pick(RULES, a.rules);
    out.sources = pick(SOURCES, a.sources);
    return out;
  }

  function yamlValue(s) {
    if (!s) return '""';
    return /[:#\[\]{}&*!|>'"%@`,]|^[-?\s]|\s$/.test(s) ? '"' + s.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"' : s;
  }

  function title(a) {
    var s = STARTERS[a.starter];
    if (s && s.title && s.answers.name === a.name) return s.title;
    var t = (a.name || "my-skill").replace(/-/g, " ");
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  function blank(v, what) { return v || "(fill in: " + what + ")"; }
  function sentence(v) { return /[.!?]$/.test(v) ? v : v + "."; }

  function connectorsOf(a) {
    return a.sources.map(function (id) { return byId(SOURCES, id); }).filter(function (s) { return s.kind === "connector"; })
      .map(function (s) { return s.id === "other" ? (a.otherSource || "the other source") : s.label; });
  }

  function rulesOf(a) {
    var ids = a.rules.slice();
    if (connectorsOf(a).length && ids.indexOf("report-failed") === -1) ids.push("report-failed");
    var lines = RULES.filter(function (r) { return ids.indexOf(r.id) !== -1; }).map(function (r) { return r.text; });
    if (a.ownRule) lines.push(a.ownRule);
    return lines;
  }

  // The SKILL.md for a set of answers: { name, content }.
  function buildSkill(input) {
    var a = normalize(input);
    var name = a.name || "my-skill";
    var L = [];
    L.push("---");
    L.push("name: " + name);
    L.push("description: " + yamlValue(a.description || "(fill in: what it does.) Use when (fill in: when to use it)."));
    if (a.disableModelInvocation) L.push("disable-model-invocation: true");
    L.push("---", "", "# " + title(a), "");

    // "Any source" skills read from the one source the attendee points to, so
    // one missing connector mustn't stop the run: check only the chosen one.
    var oneOf = a.anySource && a.sources.length > 1;
    var steps = oneOf
      ? (connectorsOf(a).length ? ["Ask me where to read from, unless I've said or pasted the text in. If it's a connector, check that it's available and signed in. If it isn't, stop and say so."] : ["Ask me where to read from, unless I've said or pasted the text in."])
      : connectorsOf(a).map(function (c) {
          return "Check that " + c + " is available and signed in. If it isn't, stop and say so.";
        });

    if (a.type === "artifact") {
      L.push(sentence(blank(a.job, "the job")), "");
    } else {
      L.push("An interview. What we test: " + sentence(lowerFirst(blank(a.target, "what to test"))), "");
    }

    if (a.sources.length) {
      L.push("## Sources", "", oneOf ? "Read only from the one of these I point you to, or from text I paste in." : "Read only these sources.", "");
      a.sources.forEach(function (id) {
        var s = byId(SOURCES, id);
        if (s.kind === "vault") L.push("- `" + s.label + "` in this vault: " + s.about);
        else L.push("- " + (s.id === "other" ? (a.otherSource || "(fill in: the other source)") : s.label) + " (connector)");
      });
      L.push("");
    }

    if (a.type === "artifact") {
      steps.push("If my request leaves out something you need, such as which person or project, ask for it before you start.");
      steps.push("Read " + sentence(lowerFirst(blank(a.inputs, "the files to read"))));
      steps.push("Write the output below for its reader.");
      steps.push("Before you show it to me, check it against every rule below and fix what breaks one.");
    } else {
      steps.push("If I haven't told you what to test, ask me for it first.");
      steps.push("How to ask: " + sentence(blank(a.ask, "how to ask")));
      steps.push("Keep going until " + sentence(blank(a.done, "when it's done")));
      steps.push("Then write the summary below.");
    }
    L.push("## Steps", "");
    steps.forEach(function (s, i) { L.push((i + 1) + ". " + s); });
    L.push("");

    if (a.type === "artifact") {
      L.push("## Output", "", blank(a.output, "the output shape"), "", "Who reads it: " + sentence(lowerFirst(blank(a.audience, "who reads it"))), "");
      L.push("## Stop", "", sentence(blank(a.stop, "where it stops")), "");
    } else {
      L.push("## When it's done", "", "Write " + sentence(lowerFirst(blank(a.summary, "what to write at the end"))), "",
        "Stop after the summary. Don't start acting on the plan.", "");
    }

    var rules = rulesOf(a);
    L.push("## Rules", "");
    if (rules.length) rules.forEach(function (r) { L.push("- " + r); });
    else L.push("- (fill in: at least one rule, the thing you learned the hard way)");
    L.push("");
    return { name: name, content: L.join("\n") };
  }

  // "A short summary" reads better mid-sentence as "a short summary". Leaves
  // "I", acronyms and code alone.
  function lowerFirst(s) { return /^(?!I\b)[A-Z](?![A-Z])/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s; }

  // Does a description say when to use the skill? The page asks for "Use when…".
  function saysWhen(description) {
    return /\buse\b[^.]*\bwhen\b/i.test(String(description || ""));
  }

  // What the page warns about before you download.
  function lint(input) {
    var a = normalize(input);
    var w = [];
    if (!a.name) w.push("Give the skill a name.");
    if (!a.description) w.push("Write a description. It's how your AI tool decides when to use the skill.");
    else if (!saysWhen(a.description)) w.push("Say when to use the skill in the description: add a sentence that starts \"Use when…\".");
    if (a.sources.indexOf("people") !== -1 && !a.disableModelInvocation)
      w.push("This skill reads People/. Consider ticking \"Only when I type its name\" (disable-model-invocation).");
    if (!rulesOf(a).length) w.push("Add at least one rule. The rules are where your judgment goes.");
    (BLANKS[a.type] || []).forEach(function (b) { if (!a[b[0]]) w.push("Fill in \"" + b[1] + "\"."); });
    if (a.sources.indexOf("other") !== -1 && !a.otherSource) w.push("Name the other source.");
    return w;
  }

  // Tab 2: a prompt that has the AI interview you, then write the skill.
  function buildAgentPrompt(input) {
    var a = normalize(input);
    var t = byId(TYPES, a.type);
    var have = [["Type", t.label + " (" + t.what.toLowerCase() + ")"], ["Name", a.name], ["Description", a.description]];
    (BLANKS[a.type] || []).forEach(function (b) { have.push([b[1], a[b[0]]]); });
    have.push(["Rules", rulesOf(a).join(" / ")]);
    have.push(["Sources", a.sources.map(function (id) { var s = byId(SOURCES, id); return s.id === "other" ? (a.otherSource || "Other") : s.label; }).join(", ")]);

    var L = [
      "Interview me to build an AI skill, then write it.",
      "",
      "How to interview me:",
      "- Ask one question per round. With each question, give your recommended answer and the reason for it, so I can just say yes.",
      "- Wait for my answer before the next round. If an answer is vague, push once for something concrete.",
      "- Cover, in order: the job, " + (BLANKS[a.type] || []).map(function (b) { return b[1].toLowerCase(); }).join(", ") + ", the rules, the data sources, the name and the description.",
      "- The rules matter most. Ask me what has gone wrong when I did this task before, or when an AI did it, and turn each answer into a rule.",
      "- Offer these rules as a checklist: " + RULES.map(function (r) { return r.text; }).join(" | "),
      "",
      "What I have so far (from the skill builder; a blank means we haven't decided):"
    ];
    have.forEach(function (h) { L.push("- " + h[0] + ": " + (h[1] || "")); });
    L.push(
      "",
      "The SKILL.md format (it must pass `node scripts/check.mjs 04`):",
      "- YAML frontmatter with `name` (lowercase letters, digits and hyphens; the same as its folder) and `description` (what it does, then a sentence starting \"Use when…\").",
      "- Add `disable-model-invocation: true` if the skill reads `People/`, so it runs only when I type its name.",
      "- Sections: `## Steps` (numbered), then `## Output` and `## Stop` (or `## When it's done`), then `## Rules` with at least one bullet.",
      "- For each connector source (Slack, Calendar, Jira and so on), make the first steps \"Check that <source> is available and signed in. If it isn't, stop and say so.\" and add the rule \"Report any source that failed; never smooth over a gap.\"",
      "",
      "When we're done:",
      "1. Check that the current folder is the workshop's `ai-em-kit` folder: `playbook.md` and `scripts/new-skill.mjs` must both be here. If they aren't, stop and tell me.",
      "2. Show me the full SKILL.md and wait for my OK.",
      "3. Write identical copies to `.claude/skills/<name>/SKILL.md` and `.agents/skills/<name>/SKILL.md`. If either file already exists, stop and ask me before replacing it.",
      "4. Tell me to run `node scripts/check.mjs 04`."
    );
    return L.join("\n");
  }

  var api = {
    TYPES: TYPES,
    BLANKS: BLANKS,
    RULES: RULES,
    SOURCES: SOURCES,
    STARTERS: STARTERS,
    SKILL_KEYS: SKILL_KEYS,
    startersFor: startersFor,
    starterAnswers: starterAnswers,
    slugify: slugify,
    normalize: normalize,
    buildSkill: buildSkill,
    saysWhen: saysWhen,
    lint: lint,
    buildAgentPrompt: buildAgentPrompt
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.EMSkills = api;
})(this);
