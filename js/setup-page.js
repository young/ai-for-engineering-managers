// setup.html: the form, then write the vault into a folder (Chrome, Edge) or
// build it as a zip (Safari, Firefox), then check it. Answers stay in this
// browser: localStorage for the form, and the files you write.
(function () {
  "use strict";
  var V = window.EMVault, P = window.EMPlan, F = window.EMFolder, Z = window.EMZip, UI = window.EMVaultUI;
  var $ = function (id) { return document.getElementById(id); };
  var STORE = "aiEmVaultAnswers";

  function answers() {
    var a = {};
    V.ANSWER_KEYS.forEach(function (k) {
      var el = $(k);
      if (!el) return;
      a[k] = el.type === "checkbox" ? el.checked : el.value.trim();
    });
    return a;
  }

  function today() {
    var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }

  function render() {
    var a = answers();
    var files = V.buildFiles(a, today());
    $("err").textContent = a.name ? "" : "Add your name to personalize the vault.";
    $("tree").textContent = "Your vault: " + files.length + " files from your answers (" + V.treeOf(files).join(" · ") +
      "), plus the workshop's " + window.EMKitFiles.length + " files.";
    try { localStorage.setItem(STORE, JSON.stringify(a)); } catch (e) {}
  }

  // The workshop's own files, fetched from this site as bytes. GET requests
  // for public files only: no answers go with them.
  var kitPromise = null;
  function kit() {
    if (!kitPromise) {
      kitPromise = Promise.all(window.EMKitFiles.map(function (p) {
        return fetch("ai-em-kit/" + encodeURI(p), { cache: "no-cache" }).then(function (r) {
          if (!r.ok) throw new Error("couldn't fetch " + p + " (" + r.status + ")");
          return r.arrayBuffer();
        }).then(function (b) { return { path: p, content: new Uint8Array(b) }; });
      }));
      kitPromise.catch(function () { kitPromise = null; });
    }
    return kitPromise;
  }

  function showMode(m) {
    $("pane-file").hidden = m !== "file";
    $("pane-pick").hidden = m !== "pick";
    $("pane-zip").hidden = m !== "zip";
  }

  async function writeVault() {
    var st = $("write-status");
    st.textContent = "";
    var picked;
    try { picked = await UI.pick("readwrite"); }       // first, while the click still counts
    catch (e) { if (e.name !== "AbortError") st.textContent = "Couldn't open that folder: " + e.message; return; }
    try {
      var entries = P.planVault(answers(), today(), await kit());
      var sub = P.chooseTarget(await F.names(picked));
      var dir = await F.child(picked, sub, true);
      var existing = await F.existingOf(dir, entries);
      var split = P.splitExisting(entries, existing, $("force").checked);
      var replaced = split.write.filter(function (f) { return existing[f.path]; }).length;
      await F.writeAll(dir, split.write, function (n, total) { st.textContent = "Writing " + n + " of " + total + "…"; });
      await F.saveHandle(dir);
      st.textContent = "Vault ready in " + picked.name + (sub ? "/" + sub : "") + ": " +
        (split.write.length - replaced) + " created, " + replaced + " replaced, " + split.keep.length + " already there and left alone." +
        (split.keep.length ? " To start over, tick Replace and write again." : "");
    } catch (e) {
      st.textContent = "Couldn't write the vault: " + e.message;
    }
  }

  async function downloadZip() {
    var st = $("zip-status");
    try {
      var bytes = Z.makeZip(P.planVault(answers(), today(), await kit()), { prefix: P.KIT_DIR });
      UI.download(bytes, P.KIT_DIR + ".zip");
      st.textContent = "Downloaded " + P.KIT_DIR + ".zip.";
    } catch (e) {
      st.textContent = "Couldn't build the zip: " + e.message;
    }
  }

  // Chrome and Edge: write the workshop-owned files into the vault folder.
  // Replaces only those files, adds missing ones, deletes nothing.
  async function updateFolder(forcePick) {
    var st = $("update-status"), list = $("update-list");
    st.textContent = ""; list.innerHTML = "";
    var dir;
    try { dir = await UI.vaultDir("readwrite", { forcePick: forcePick }); }
    catch (e) { st.textContent = "Couldn't open that folder: " + e.message; return; }
    if (!dir) return;
    try {
      if (!P.looksLikeKit(await F.existingOf(dir, P.KIT_MARKERS.map(function (p) { return { path: p }; })))) {
        st.textContent = "That folder doesn't look like your vault (it needs AGENTS.md and scripts/check.mjs). Nothing was changed. Pick your ai-em-kit folder.";
        $("update-other").hidden = false;
        return;
      }
      await F.saveHandle(dir);
      var files = P.planUpdate(await kit());
      var d = P.diffUpdate(files, await F.currentOf(dir, files));
      await F.writeAll(dir, d.added.concat(d.updated));
      $("update-other").hidden = false;
      st.textContent = "Updated " + dir.name + ": " + d.added.length + " added, " + d.updated.length + " updated, " +
        d.unchanged.length + " unchanged. Nothing else was touched.";
      d.updated.concat(d.added).forEach(function (f) {
        var li = document.createElement("li");
        li.textContent = (d.added.indexOf(f) !== -1 ? "Added: " : "Updated: ") + f.path;
        list.appendChild(li);
      });
    } catch (e) {
      st.textContent = "Couldn't update the folder: " + e.message;
    }
  }

  // Other browsers: the same files in a zip, inside one ai-em-kit-update/
  // folder, to merge into the vault by hand.
  async function downloadUpdate() {
    var st = $("update-status");
    try {
      var files = P.planUpdate(await kit());
      UI.download(Z.makeZip(files, { prefix: P.UPDATE_DIR }), P.UPDATE_DIR + ".zip");
      st.textContent = "Downloaded ai-em-kit-update.zip (" + files.length + " files).";
    } catch (e) {
      st.textContent = "Couldn't build the update: " + e.message;
    }
  }

  // The terminal path: the answers as JSON for setup.mjs --answers.
  function downloadAnswers() {
    UI.download(JSON.stringify(answers(), null, 2) + "\n", "vault-answers.json", "application/json");
  }

  try {
    var saved = JSON.parse(localStorage.getItem(STORE) || "null");
    if (saved) Object.keys(saved).forEach(function (k) {
      var el = $(k);
      if (!el) return;
      if (el.type === "checkbox") el.checked = !!saved[k]; else el.value = saved[k];
    });
  } catch (e) {}

  if (location.protocol === "file:") showMode("file");
  else { showMode(UI.canPick ? "pick" : "zip"); kit(); }
  $("update").disabled = $("update-folder").disabled = location.protocol === "file:";
  $("update-pick").hidden = !UI.canPick;
  $("update").textContent = UI.canPick ? "Download the update instead" : "Download the update";
  $("check-hint").hidden = UI.canPick;
  $("check-other").hidden = !UI.canPick;

  $("f").addEventListener("submit", function (e) { e.preventDefault(); });   // no inline handlers under the CSP
  $("f").addEventListener("input", render);
  $("f").addEventListener("change", render);
  $("write").addEventListener("click", writeVault);
  $("zip-instead").addEventListener("click", function () { showMode("zip"); });
  $("zip").addEventListener("click", downloadZip);
  $("update").addEventListener("click", downloadUpdate);
  $("update-folder").addEventListener("click", function () { updateFolder(false); });
  $("update-other").addEventListener("click", function () { updateFolder(true); });
  $("answers").addEventListener("click", downloadAnswers);
  UI.wireCheck({ which: "02", button: $("check"), other: $("check-other"), list: $("check-list"), status: $("check-status"), input: $("check-input") });
  render();
})();
