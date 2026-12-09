// Browser glue shared by setup.html and skill-builder.html: get the vault
// folder, run a check on it, download bytes. Needs folder.js, vault-plan.js
// and check-core.js loaded first. Nothing here makes a network request.

(function (root) {
  "use strict";
  var F = root.EMFolder, P = root.EMPlan, C = root.EMCheck;

  var canPick = typeof root.showDirectoryPicker === "function";
  var PICK = { id: "ai-em-vault", startIn: "documents" };

  function pick(mode) {
    return root.showDirectoryPicker({ id: PICK.id, startIn: PICK.startIn, mode: mode });
  }

  // The vault folder, for reading or writing. Uses the folder this browser
  // remembers when it can, else asks. Call it straight from a click: the
  // picker and the permission prompt both need one. Returns null if the
  // attendee cancels. It doesn't remember the folder: callers do that with
  // EMFolder.saveHandle once they know it's a vault, so a wrong pick is
  // never remembered.
  async function vaultDir(mode, opts) {
    opts = opts || {};
    var h = opts.forcePick ? null : await F.loadHandle();
    if (h && !(await F.ensurePermission(h, mode))) h = null;
    if (!h) {
      try { h = await pick(mode); } catch (e) { if (e.name === "AbortError") return null; throw e; }
    }
    var sub = P.locateKit(await F.names(h));
    var dir = sub ? await F.child(h, sub, false) : h;
    return dir;
  }

  function render(list, results) {
    list.innerHTML = "";
    results.forEach(function (r) {
      var li = document.createElement("li");
      li.className = r.ok ? "ok" : "todo";
      li.textContent = (r.ok ? "Done: " : "To do: ") + r.label;
      list.appendChild(li);
    });
    var missing = results.filter(function (r) { return !r.ok; }).length;
    return missing ? missing + " to do. Fill those in, then check again." : "All set.";
  }

  var HINTS = { "02": "write the vault first", "04": "write a skill first" };
  function runCheck(which, map) {
    var fs = C.mapReader(map);
    return which === "04" ? C.check04(fs, HINTS["04"]) : C.check02(fs, HINTS["02"]);
  }

  // Wire a "Check" button. With showDirectoryPicker it reads the folder
  // directly; without it, a read-only folder pick (<input webkitdirectory>)
  // that reads the files into this page, which every current browser has.
  function wireCheck(opts) {
    var btn = opts.button, list = opts.list, status = opts.status, input = opts.input;
    async function finish(map) {
      status.textContent = render(list, runCheck(opts.which, map));
    }
    async function onClick(forcePick) {
      status.textContent = "";
      try {
        if (canPick) {
          var dir = await vaultDir("read", { forcePick: forcePick });
          if (!dir) return;
          await finish(await F.readTree(dir));
        } else {
          input.click();
        }
      } catch (e) {
        status.textContent = "Couldn't read that folder: " + e.message;
      }
    }
    btn.addEventListener("click", function () { onClick(false); });
    if (opts.other) opts.other.addEventListener("click", function () { onClick(true); });
    input.addEventListener("change", async function () {
      var raw = await F.readFileList(input.files);
      await finish(F.subtree(raw, P.locateKit(F.topNames(raw))));
      input.value = "";
    });
  }

  function download(bytes, name, type) {
    var url = URL.createObjectURL(new Blob([bytes], { type: type || "application/zip" }));
    var a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  root.EMVaultUI = { canPick: canPick, vaultDir: vaultDir, pick: pick, wireCheck: wireCheck, runCheck: runCheck, download: download };
})(this);
