// The workshop files the setup page copies into the attendee's folder, next to
// the vault files from vault-files.js. Paths are relative to ai-em-kit/, and the
// page fetches each one from this site. tests/hosted.test.mjs fails when this
// list and the ai-em-kit folder drift apart.
(function (root) {
  "use strict";
  var KIT_FILES = [
    "examples/README.md",
    "examples/structured-input/make-data.mjs",
    "examples/structured-input/README.md",
    "examples/structured-input/RESULTS.md",
    "examples/structured-input/run.mjs",
    "examples/structured-input/slack-search.json",
    "exercises/02-instant-onboarding/exercise.md",
    "exercises/04-skills/exercise.md",
    "exercises/05-shared-foundations/exercise.md",
    "exercises/06-org-principles/exercise.md",
    "playbook.md",
    "README.md",
    "scripts/check-core.js",
    "scripts/check.mjs",
    "scripts/new-skill.mjs",
    "scripts/setup.mjs",
    "scripts/skill-files.js",
    "scripts/vault-files.js",
    "templates/.obsidian/app.json"
  ];
  if (typeof module === "object" && module.exports) module.exports = KIT_FILES;
  else root.EMKitFiles = KIT_FILES;
})(this);
