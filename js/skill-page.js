// skill-builder.html: the form, then write the skill into your vault (Chrome,
// Edge) or download it as a zip (Safari, Firefox), then check it.
(function () {
  "use strict";
  var S = window.EMSkills;
  var $ = function (id) { return document.getElementById(id); };
  var mode = "script";
  var STORE = "aiEmSkillAnswers";
  var TEXT_KEYS = ["name", "description", "job", "inputs", "output", "audience", "stop", "target", "ask", "done", "summary", "ownRule", "otherSource"];

  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (html) e.innerHTML = html;
    return e;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function code(s) { return esc(s).replace(/`([^`]+)`/g, "<code>$1</code>"); }

  // Build the type cards, rule checkboxes and source checkboxes from the shared module.
  S.TYPES.forEach(function (t) {
    var card = el("label", { "class": "type-card" + (t.available ? "" : " soon") });
    card.innerHTML = '<input type="radio" name="type" value="' + t.id + '"' + (t.available ? "" : " disabled") + '>' +
      "<strong>" + esc(t.label) + "</strong>" + (t.available ? "" : ' <span class="later">Coming later</span>') +
      '<span class="hint">' + esc(t.what) + "</span>";
    $("type").appendChild(card);
  });
  S.RULES.forEach(function (r) {
    $("rules").appendChild(el("label", { "class": "check" },
      '<input type="checkbox" name="rules" value="' + r.id + '"> <span>' + code(r.text) + "</span>"));
  });
  [["vault", "In your vault"], ["connector", "Connectors"]].forEach(function (g) {
    $("sources").appendChild(el("div", { "class": "group-label" }, g[1]));
    var box = el("div", { "class": "checks" });
    S.SOURCES.filter(function (s) { return s.kind === g[0]; }).forEach(function (s) {
      box.appendChild(el("label", { "class": "check" },
        '<input type="checkbox" name="sources" value="' + s.id + '"> <span>' + (s.kind === "vault" ? "<code>" + esc(s.label) + "</code>" : esc(s.label)) +
        (s.about ? ' <span class="hint">' + esc(s.about) + "</span>" : "") + "</span>"));
    });
    $("sources").appendChild(box);
  });

  function checked(name) {
    return Array.prototype.slice.call(document.querySelectorAll('input[name="' + name + '"]:checked')).map(function (i) { return i.value; });
  }

  function answers() {
    var a = { type: (checked("type")[0] || "artifact"), starter: $("starter").value, disableModelInvocation: $("disableModelInvocation").checked, anySource: $("anySource").checked };
    TEXT_KEYS.forEach(function (k) { a[k] = $(k).value.trim(); });
    a.rules = checked("rules");
    a.sources = checked("sources");
    return a;
  }

  function fill(a) {
    document.querySelectorAll('input[name="type"]').forEach(function (i) { i.checked = i.value === a.type; });
    fillStarters(a.type, a.starter);
    TEXT_KEYS.forEach(function (k) { $(k).value = a[k] || ""; });
    $("disableModelInvocation").checked = !!a.disableModelInvocation;
    $("anySource").checked = !!a.anySource;
    document.querySelectorAll('input[name="rules"]').forEach(function (i) { i.checked = (a.rules || []).indexOf(i.value) !== -1; });
    document.querySelectorAll('input[name="sources"]').forEach(function (i) { i.checked = (a.sources || []).indexOf(i.value) !== -1; });
  }

  function fillStarters(type, selected) {
    var sel = $("starter");
    sel.innerHTML = "";
    S.startersFor(type).forEach(function (id) {
      var o = el("option", { value: id });
      o.textContent = S.STARTERS[id].label;
      sel.appendChild(o);
    });
    if (selected && S.STARTERS[selected] && S.STARTERS[selected].type === type) sel.value = selected;
  }

  function render() {
    var a = answers();
    var n = S.normalize(a);
    var skill = S.buildSkill(a);
    $("blanks-artifact").hidden = n.type !== "artifact";
    $("blanks-interview").hidden = n.type !== "interview";

    var v = $("desc-verdict");
    if (!n.description) { v.textContent = "Write a description."; v.className = "verdict bad"; }
    else if (S.saysWhen(n.description)) { v.textContent = "Says when to use it."; v.className = "verdict ok"; }
    else { v.textContent = "Add a sentence that starts “Use when…”."; v.className = "verdict bad"; }

    var ul = $("warnings");
    ul.innerHTML = "";
    S.lint(a).forEach(function (w) { ul.appendChild(el("li", {}, code(w))); });

    var file = "skill-" + skill.name + ".json";
    $("fname").textContent = file;
    $("cmd-mac").textContent = "node scripts/new-skill.mjs --answers ~/Downloads/" + file;
    $("cmd-win").textContent = "node scripts\\new-skill.mjs --answers $HOME\\Downloads\\" + file;
    $("preview-path").textContent = ".claude/skills/" + skill.name + "/SKILL.md";
    $("preview").textContent = skill.content;
    $("prompt").textContent = mode === "agent" ? S.buildAgentPrompt(a) : "";
    $("prompt-wrap").hidden = mode !== "agent";
    try { localStorage.setItem(STORE, JSON.stringify(a)); } catch (e) {}
  }

  function setMode(m) {
    mode = m;
    $("tab-script").setAttribute("aria-selected", String(m === "script"));
    $("tab-agent").setAttribute("aria-selected", String(m === "agent"));
    $("pane-script").hidden = m !== "script";
    $("pane-agent").hidden = m !== "agent";
    $("primary").textContent = m === "script" ? PRIMARY : "Copy prompt";
    $("status").textContent = "";
    render();
  }

  function flash(msg) {
    $("status").textContent = msg;
    setTimeout(function () { $("status").textContent = ""; }, 2500);
  }

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { flash("Copied."); }, function () { fallback(text); });
    } else fallback(text);
  }
  function fallback(text) {
    var t = document.createElement("textarea");
    t.value = text; t.style.position = "fixed"; t.style.opacity = "0";
    document.body.appendChild(t); t.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) {}
    t.remove();
    flash(ok ? "Copied." : "Couldn't copy. Select the text and copy it yourself.");
  }

  var P = window.EMPlan, F = window.EMFolder, Z = window.EMZip, UI = window.EMVaultUI;
  var PRIMARY = UI.canPick ? "Write to my vault" : "Download skill (zip)";

  // Write both copies into the vault, all or nothing, like new-skill.mjs.
  async function writeSkill(forcePick) {
    var plan = P.planSkill(answers());
    var dir;
    try { dir = await UI.vaultDir("readwrite", { forcePick: forcePick }); }
    catch (e) { flash("Couldn't open that folder: " + e.message); return; }
    if (!dir) return;
    try {
      var names = await F.names(dir);
      if (names.indexOf("AGENTS.md") === -1) {
        $("status").textContent = "That folder isn't your vault (no AGENTS.md). Pick the ai-em-kit folder you wrote on the setup page.";
        $("choose-other").hidden = false;
        return;
      }
      var existing = await F.existingOf(dir, plan.entries);
      var split = P.splitSkill(plan.entries, existing, $("force").checked);
      if (!split.write.length) {
        $("status").textContent = "A skill called \"" + plan.name + "\" is already there, so nothing was written. Edit that SKILL.md, give this one another name, or tick Replace.";
        return;
      }
      await F.writeAll(dir, split.write);
      await F.saveHandle(dir);
      $("choose-other").hidden = false;
      $("status").textContent = "Skill \"" + plan.name + "\" written to " + dir.name + ": " +
        plan.entries.map(function (f) { return f.path; }).join(" and ") +
        ". Start your AI tool in that folder and ask for it by name (in Claude Code: /" + plan.name + ").";
    } catch (e) {
      $("status").textContent = "Couldn't write the skill: " + e.message;
    }
  }

  // The terminal path: the answers as JSON for new-skill.mjs --answers.
  function download() {
    var a = answers();
    var data = {};
    S.SKILL_KEYS.forEach(function (k) { data[k] = a[k]; });
    var name = S.buildSkill(a).name;
    UI.download(JSON.stringify(data, null, 2) + "\n", "skill-" + name + ".json", "application/json");
  }

  function downloadSkill() {
    var plan = P.planSkill(answers());
    UI.download(Z.makeZip(plan.entries), "skill-" + plan.name + ".zip");
    flash("Downloaded skill-" + plan.name + ".zip.");
  }

  var saved = null;
  try { saved = JSON.parse(localStorage.getItem(STORE) || "null"); } catch (e) {}
  fill(saved && saved.type ? S.normalize(saved) : S.starterAnswers("one-on-one-prep"));
  if (saved && saved.starter) $("starter").value = saved.starter;

  $("type").addEventListener("change", function () {
    var type = checked("type")[0];
    fill(S.starterAnswers(S.startersFor(type)[0]));
    render();
  });
  $("starter").addEventListener("change", function () { fill(S.starterAnswers($("starter").value)); render(); });
  $("f").addEventListener("submit", function (e) { e.preventDefault(); });   // no inline handlers under the CSP
  $("f").addEventListener("input", render);
  $("f").addEventListener("change", render);
  $("tab-script").onclick = function () { setMode("script"); };
  $("tab-agent").onclick = function () { setMode("agent"); };
  $("primary").onclick = function () {
    if (mode !== "script") copy($("prompt").textContent);
    else if (UI.canPick) writeSkill(false);
    else downloadSkill();
  };
  $("answers").onclick = download;
  $("choose-other").onclick = function () { writeSkill(true); };
  $("script-pick").hidden = !UI.canPick;
  $("script-zip").hidden = UI.canPick;
  $("primary").textContent = PRIMARY;
  $("check-hint").hidden = UI.canPick;
  $("check-other").hidden = !UI.canPick;
  UI.wireCheck({ which: "04", button: $("check"), other: $("check-other"), list: $("check-list"), status: $("check-status"), input: $("check-input") });
  $("copy-skill").onclick = function () { copy($("preview").textContent); };
  render();
})();
