// What the setup page and the skill builder write, and where. Pure functions:
// no DOM, no file system, no network. Shared by the pages (classic <script>)
// and the Node tests (require). The vault's own content still comes only from
// vault-files.js and skill-files.js; this module only arranges it.

(function (root) {
  "use strict";
  var V = root.EMVault, S = root.EMSkills;
  if (typeof module === "object" && module.exports) {
    V = require("../ai-em-kit/scripts/vault-files.js");
    S = require("../ai-em-kit/scripts/skill-files.js");
  }

  // The folder name the vault gets when the attendee picks a folder that
  // already holds other things.
  var KIT_DIR = "ai-em-kit";
  var OBSIDIAN_SRC = "templates/.obsidian/";
  var SKILL_DIRS = [".claude/skills", ".agents/skills"];
  var JUNK = /^(\.DS_Store|Thumbs\.db|desktop\.ini|\.localized)$/;

  // Everything in a fresh vault, in the order setup.mjs writes it: the
  // workshop's own files (as a clone has them), the Obsidian settings copied
  // from templates/, then the vault files built from the answers.
  // kit: [{ path, content }] with paths relative to ai-em-kit/.
  function planVault(answers, date, kit) {
    var out = [];
    (kit || []).forEach(function (f) { out.push({ path: f.path, content: f.content }); });
    (kit || []).forEach(function (f) {
      if (f.path.indexOf(OBSIDIAN_SRC) === 0) out.push({ path: ".obsidian/" + f.path.slice(OBSIDIAN_SRC.length), content: f.content });
    });
    V.buildFiles(answers || {}, date).forEach(function (f) { out.push({ path: f.path, content: f.content }); });
    var seen = {};
    out.forEach(function (f) {
      if (seen[f.path]) throw new Error("Two files want the same path: " + f.path);
      seen[f.path] = true;
    });
    return out;
  }

  // Exercise 4: the two identical copies new-skill.mjs writes.
  function planSkill(answers) {
    var skill = S.buildSkill(answers || {});
    return {
      name: skill.name,
      entries: SKILL_DIRS.map(function (d) { return { path: d + "/" + skill.name + "/SKILL.md", content: skill.content }; }),
      warnings: S.lint(answers || {})
    };
  }

  // The update zip: only what the workshop owns. Never playbook.md (the
  // attendee writes in it) and never a vault file.
  var UPDATE_PATHS = ["README.md", "exercises/", "scripts/", "templates/", "examples/"];
  function planUpdate(kit) {
    return (kit || []).filter(function (f) {
      return UPDATE_PATHS.some(function (u) { return /\/$/.test(u) ? f.path.indexOf(u) === 0 : f.path === u; });
    }).map(function (f) { return { path: f.path, content: f.content }; });
  }

  var UPDATE_DIR = "ai-em-kit-update";

  // What "Update my folder" would do. current: { path: bytes or null } for
  // each update path, as the folder has it now. Files the folder doesn't
  // list are never looked at, so nothing else can be touched or deleted.
  function diffUpdate(entries, current) {
    var out = { added: [], updated: [], unchanged: [] };
    entries.forEach(function (f) {
      var now = current[f.path];
      if (now == null) out.added.push(f);
      else if (sameBytes(now, f.content)) out.unchanged.push(f);
      else out.updated.push(f);
    });
    return out;
  }

  function bytesOf(c) {
    if (c instanceof Uint8Array) return c;
    if (typeof ArrayBuffer !== "undefined" && c instanceof ArrayBuffer) return new Uint8Array(c);
    return new TextEncoder().encode(String(c));
  }
  function sameBytes(a, b) {
    a = bytesOf(a); b = bytesOf(b);
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  // A folder looks like a kit when it has the vault's AGENTS.md and the
  // workshop's scripts/check.mjs. names: what exists, as { path: true }.
  var KIT_MARKERS = ["AGENTS.md", "scripts/check.mjs"];
  function looksLikeKit(exists) {
    return KIT_MARKERS.every(function (p) { return !!exists[p]; });
  }

  // Never overwrite unless asked, like setup.mjs. existing: { path: true }.
  function splitExisting(entries, existing, force) {
    var write = [], keep = [];
    entries.forEach(function (f) { (existing[f.path] && !force ? keep : write).push(f); });
    return { write: write, keep: keep };
  }

  // Skills are all or nothing, like new-skill.mjs, so the copies never drift.
  function splitSkill(entries, existing, force) {
    var any = entries.some(function (f) { return existing[f.path]; });
    return any && !force ? { write: [], keep: entries.slice() } : { write: entries.slice(), keep: [] };
  }

  // Where to write, given the names in the folder the attendee picked:
  // the folder itself when it's empty or already a kit, otherwise an
  // ai-em-kit folder inside it. Picking Documents by mistake doesn't spill
  // forty files into Documents.
  function chooseTarget(names) {
    var real = (names || []).filter(function (n) { return !JUNK.test(n); });
    if (!real.length || real.indexOf("playbook.md") !== -1) return null;
    return KIT_DIR;
  }

  // Where the vault is, for "Check my vault": the picked folder if it looks
  // like a kit, else an ai-em-kit folder inside it.
  function locateKit(names) {
    names = names || [];
    if (names.indexOf("playbook.md") !== -1 || names.indexOf("AGENTS.md") !== -1) return null;
    return names.indexOf(KIT_DIR) !== -1 ? KIT_DIR : null;
  }

  var api = {
    planVault: planVault, planSkill: planSkill, planUpdate: planUpdate, UPDATE_PATHS: UPDATE_PATHS, UPDATE_DIR: UPDATE_DIR,
    diffUpdate: diffUpdate, looksLikeKit: looksLikeKit, KIT_MARKERS: KIT_MARKERS, splitExisting: splitExisting, splitSkill: splitSkill,
    chooseTarget: chooseTarget, locateKit: locateKit, KIT_DIR: KIT_DIR, SKILL_DIRS: SKILL_DIRS
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.EMPlan = api;
})(this);
