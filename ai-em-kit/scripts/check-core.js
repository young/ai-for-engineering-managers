// The exercise checks, shared by check.mjs (Node, loaded with require) and the
// workbook pages (loaded as a classic <script>, which "Check my vault" runs on
// a folder the attendee picks). Pure functions only: no DOM, no file system.
// Every check reads the vault through a small adapter:
//   { exists(rel) -> bool, read(rel) -> string | null, dirs(rel) -> [names] }
// with paths relative to the ai-em-kit folder, "/" separated.

(function (root) {
  "use strict";

  // Split a markdown file into its "## " sections: [{ title, body }]. A file
  // with no "## " headings counts as one section, titled by its "# " heading.
  function sections(markdown) {
    var text = markdown.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "");
    var out = [];
    var current = null;
    var h1 = null;
    var intro = [];
    text.split(/\r?\n/).forEach(function (line) {
      var m = /^##\s+(.+?)\s*$/.exec(line);
      if (m) { current = { title: m[1], body: [] }; out.push(current); return; }
      if (current) { current.body.push(line); return; }
      var t = /^#\s+(.+?)\s*$/.exec(line);
      if (t && h1 === null) h1 = t[1];
      else intro.push(line);
    });
    if (out.length === 0 && h1 !== null) return [{ title: h1, body: intro.join("\n") }];
    return out.map(function (s) { return { title: s.title, body: s.body.join("\n") }; });
  }

  // A section counts as filled in once it has real content: something beyond
  // hint comments, blank lines, table headers, empty table rows, and bullets
  // that are empty or end in a bare label ("- Standup:"). One plain sentence
  // right under the heading (the file's own description) doesn't count either,
  // so only sections with a list or table are checked for that.
  function isFilled(body) {
    var text = body.replace(/<!--[\s\S]*?-->/g, "");
    var lines = text.split(/\r?\n/).map(function (l) { return l.trim().replace(/\*\*|__/g, ""); }).filter(Boolean);
    var structured = lines.some(function (l) { return /^([-*]|\d+\.|\|)/.test(l); });
    var tableRow = 0;
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      if (line.charAt(0) === "|") {
        tableRow++;
        if (/^\|[\s:|-]+\|?$/.test(line)) continue;          // separator row
        if (tableRow === 1) continue;                         // header row
        var cells = line.split("|").slice(1, -1).map(function (c) { return c.trim(); });
        if (cells.some(Boolean)) return true;
        continue;
      }
      tableRow = 0;
      if (/^([-*]|\d+\.)\s*(\[ \])?\s*$/.test(line)) continue;   // empty bullet
      if (/^([-*]|\d+\.)\s+[^:]+:\s*$/.test(line)) continue;      // bare label
      if (structured && !/^([-*]|\d+\.)/.test(line)) continue;    // prose next to a list or table
      return true;
    }
    return false;
  }

  // What Exercise 2 asks you to fill in: the onboarding context for your team.
  var ONBOARDING_FILES = ["Reference/me.md", "Reference/team.md", "Reference/glossary.md"];

  // hint: what to do when the vault isn't written yet. check.mjs and the page
  // word it differently ("run scripts/setup.mjs first", "write the vault first").
  function check02(fs, hint) {
    hint = hint || "run scripts/setup.mjs first";
    var results = [];
    var add = function (ok, label) { results.push({ ok: ok, label: label }); };

    add(fs.exists(".obsidian/app.json"), "Obsidian settings (.obsidian/app.json)");
    ["AGENTS.md", "Home.md"].forEach(function (f) { add(fs.exists(f), f + " exists"); });

    ONBOARDING_FILES.forEach(function (rel) {
      var md = fs.exists(rel) ? fs.read(rel) : null;
      if (md === null) { add(false, rel + " exists (" + hint + ")"); return; }
      sections(md).forEach(function (s) { add(isFilled(s.body), rel + ": " + s.title); });
    });
    return results;
  }

  // Exercise 4: the skills written by new-skill.mjs, the skill builder page,
  // by hand, or by an agent.
  var SKILL_DIRS = [".claude/skills", ".agents/skills"];

  // The simple "key: value" lines of a YAML frontmatter block. Enough for
  // name and description; quoted values are unquoted.
  function frontmatter(markdown) {
    var m = /^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/.exec(markdown);
    if (!m) return null;
    var out = {};
    m[1].split(/\r?\n/).forEach(function (line) {
      var kv = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
      if (!kv) return;
      var v = kv[2].trim();
      if (/^".*"$/.test(v)) v = v.slice(1, -1).replace(/\\(["\\])/g, "$1");
      else if (/^'.*'$/.test(v)) v = v.slice(1, -1).replace(/''/g, "'");
      out[kv[1]] = v;
    });
    return out;
  }

  function hasText(body) {
    return body.split(/\r?\n/).some(function (l) { return l.trim() && !/^<!--.*-->$/.test(l.trim()); });
  }
  function hasBullet(body) {
    return body.split(/\r?\n/).some(function (l) { return /^\s*([-*]|\d+\.)\s+\S/.test(l) && !/\(fill in:/.test(l); });
  }

  // The checks for one SKILL.md, as [ok, label] pairs.
  function checkSkill(folder, markdown) {
    var out = [];
    var fm = frontmatter(markdown);
    out.push([!!fm, "has frontmatter (--- at the top)"]);
    out.push([!!fm && fm.name === folder, "name matches its folder (\"" + folder + "\")"]);
    var desc = (fm && fm.description) || "";
    var realDesc = !!desc && !/\(fill in:/.test(desc);
    out.push([realDesc, "has a description"]);
    out.push([realDesc && /\bwhen\b/i.test(desc), "description says when to use it (\"Use when…\")"]);
    var secs = sections(markdown);
    var find = function (re, test) { return secs.some(function (s) { return re.test(s.title) && test(s.body); }); };
    out.push([find(/step|process|instruction|workflow/i, hasText), "has a steps section (## Steps)"]);
    out.push([find(/output|stop|done|finish|summary|result/i, hasText), "has a stop or output section (## Output, ## Stop or ## When it's done)"]);
    out.push([find(/rule/i, hasBullet), "has at least one rule (a bullet under ## Rules)"]);
    return out;
  }

  function norm(s) { return s.replace(/\r\n/g, "\n"); }

  function check04(fs, hint) {
    hint = hint || "run scripts/new-skill.mjs first";
    var results = [];
    var add = function (ok, label) { results.push({ ok: ok, label: label }); };
    var seen = {};
    SKILL_DIRS.forEach(function (d) { fs.dirs(d).forEach(function (n) { seen[n] = true; }); });
    var names = Object.keys(seen).sort();
    if (!names.length) {
      add(false, "at least one skill in .claude/skills/ (" + hint + ")");
      return results;
    }
    names.forEach(function (name) {
      var copies = SKILL_DIRS.map(function (d) {
        var rel = d + "/" + name + "/SKILL.md";
        return fs.exists(rel) ? fs.read(rel) : null;
      });
      SKILL_DIRS.forEach(function (d, i) { add(copies[i] !== null, name + ": " + d + "/" + name + "/SKILL.md exists"); });
      var md = copies[0] !== null ? copies[0] : copies[1];
      if (md == null) return;
      checkSkill(name, md).forEach(function (r) { add(r[0], name + ": " + r[1]); });
      if (copies[0] !== null && copies[1] !== null) {
        add(norm(copies[0]) === norm(copies[1]), name + ": the .claude and .agents copies match");
      }
    });
    return results;
  }

  function report(results) {
    var lines = results.map(function (r) { return (r.ok ? "  ok " : "  -- ") + " " + r.label; });
    var missing = results.filter(function (r) { return !r.ok; }).length;
    lines.push(missing ? "\n" + missing + " to do. Fill those in, then run this again." : "\nAll set.");
    return { text: lines.join("\n"), code: missing ? 1 : 0 };
  }

  // An adapter over an in-memory map of { "rel/path": text }, for the pages.
  function mapReader(files) {
    var has = function (rel) { return Object.prototype.hasOwnProperty.call(files, rel); };
    return {
      exists: function (rel) {
        if (has(rel)) return true;
        var p = rel.replace(/\/$/, "") + "/";
        return Object.keys(files).some(function (k) { return k.indexOf(p) === 0; });
      },
      read: function (rel) { return has(rel) && typeof files[rel] === "string" ? files[rel] : null; },
      dirs: function (rel) {
        var p = rel.replace(/\/$/, "") + "/", out = {};
        Object.keys(files).forEach(function (k) {
          if (k.indexOf(p) !== 0) return;
          var rest = k.slice(p.length), i = rest.indexOf("/");
          if (i > 0) out[rest.slice(0, i)] = true;
        });
        return Object.keys(out);
      }
    };
  }

  var api = {
    sections: sections, isFilled: isFilled, frontmatter: frontmatter, checkSkill: checkSkill,
    check02: check02, check04: check04, report: report, mapReader: mapReader,
    ONBOARDING_FILES: ONBOARDING_FILES, SKILL_DIRS: SKILL_DIRS
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.EMCheck = api;
})(this);
