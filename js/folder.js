// Reading and writing a folder the attendee picked, through the File System
// Access API (Chrome and Edge). Works on any object shaped like a
// FileSystemDirectoryHandle, so the Node tests drive it with a fake and the
// browser test with the Origin Private File System. No network.

(function (root) {
  "use strict";

  var SKIP = /^(\.git|node_modules|\.trash)$/;
  var MAX_TEXT = 1 << 20;   // read files up to 1 MB as text; larger ones only count as present

  function isNotFound(e) { return e && (e.name === "NotFoundError" || e.name === "TypeMismatchError"); }

  async function dirAt(rootDir, parts, create) {
    var d = rootDir;
    for (var i = 0; i < parts.length; i++) d = await d.getDirectoryHandle(parts[i], { create: create });
    return d;
  }

  async function fileExists(rootDir, rel) {
    var parts = rel.split("/"), name = parts.pop();
    try {
      var d = await dirAt(rootDir, parts, false);
      await d.getFileHandle(name);
      return true;
    } catch (e) {
      if (isNotFound(e)) return false;
      throw e;
    }
  }

  async function existingOf(rootDir, entries) {
    var out = {};
    for (var i = 0; i < entries.length; i++) if (await fileExists(rootDir, entries[i].path)) out[entries[i].path] = true;
    return out;
  }

  // A file's bytes, or null when it isn't there.
  async function readBytes(rootDir, rel) {
    var parts = rel.split("/"), name = parts.pop();
    try {
      var d = await dirAt(rootDir, parts, false);
      var f = await (await d.getFileHandle(name)).getFile();
      return new Uint8Array(await f.arrayBuffer());
    } catch (e) {
      if (isNotFound(e)) return null;
      throw e;
    }
  }

  async function currentOf(rootDir, entries) {
    var out = {};
    for (var i = 0; i < entries.length; i++) out[entries[i].path] = await readBytes(rootDir, entries[i].path);
    return out;
  }

  async function writeFile(rootDir, rel, content) {
    var parts = rel.split("/"), name = parts.pop();
    var d = await dirAt(rootDir, parts, true);
    var fh = await d.getFileHandle(name, { create: true });
    var w = await fh.createWritable();
    await w.write(content);
    await w.close();
  }

  // Writes every entry; the caller has already dropped the ones to keep.
  async function writeAll(rootDir, entries, onProgress) {
    for (var i = 0; i < entries.length; i++) {
      await writeFile(rootDir, entries[i].path, entries[i].content);
      if (onProgress) onProgress(i + 1, entries.length);
    }
  }

  async function names(dir) {
    var out = [];
    for await (var entry of dir.values()) out.push(entry.name);
    return out;
  }

  async function child(dir, name, create) {
    return name ? dir.getDirectoryHandle(name, { create: !!create }) : dir;
  }

  // The vault as { "rel/path": text }, for check-core.js. Folders are listed
  // as "rel/path/": null, so an empty skill folder still shows up.
  async function readTree(dir, opts) {
    opts = opts || {};
    var max = opts.maxFiles || 2000, out = {}, count = 0;
    async function walk(d, prefix, depth) {
      for await (var entry of d.values()) {
        if (SKIP.test(entry.name) || count >= max) continue;
        var rel = prefix + entry.name;
        if (entry.kind === "directory") {
          out[rel + "/"] = null;
          if (depth < 8) await walk(entry, rel + "/", depth + 1);
        } else {
          count++;
          var file = await entry.getFile();
          out[rel] = file.size <= MAX_TEXT ? await file.text() : "";
        }
      }
    }
    await walk(dir, "", 0);
    return out;
  }

  // The same map from an <input type="file" webkitdirectory> pick, for the
  // browsers without showDirectoryPicker. Read-only. Paths arrive as
  // "picked-folder/sub/file"; the first segment is dropped.
  async function readFileList(files) {
    var out = {};
    for (var i = 0; i < files.length; i++) {
      var f = files[i], rel = (f.webkitRelativePath || f.name).split("/").slice(1).join("/");
      if (!rel || rel.split("/").some(function (p) { return SKIP.test(p); })) continue;
      var parts = rel.split("/");
      for (var j = 1; j < parts.length; j++) out[parts.slice(0, j).join("/") + "/"] = null;
      out[rel] = (f.size === undefined || f.size <= MAX_TEXT) ? await f.text() : "";
    }
    return out;
  }

  // Drop a top-level "ai-em-kit/" from a tree map, when the attendee picked
  // the folder around the vault.
  function subtree(map, dir) {
    if (!dir) return map;
    var p = dir + "/", out = {};
    Object.keys(map).forEach(function (k) { if (k.indexOf(p) === 0 && k.length > p.length) out[k.slice(p.length)] = map[k]; });
    return out;
  }

  function topNames(map) {
    var out = {};
    Object.keys(map).forEach(function (k) { out[k.split("/")[0]] = true; });
    return Object.keys(out);
  }

  // Remember the folder between visits and pages (setup.html -> skill-builder.html),
  // in this browser's IndexedDB. Chrome asks again for permission after a
  // restart; ensurePermission does that inside the click.
  var DB = "aiEmVault", STORE = "handles";
  function idb() {
    return new Promise(function (resolve, reject) {
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(STORE); };
      r.onsuccess = function () { resolve(r.result); };
      r.onerror = function () { reject(r.error); };
    });
  }
  async function saveHandle(h) {
    try {
      var db = await idb();
      await new Promise(function (res, rej) {
        var tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).put(h, "vault");
        tx.oncomplete = res; tx.onerror = function () { rej(tx.error); };
      });
    } catch (e) { /* private windows: the page still works, it just asks again */ }
  }
  async function loadHandle() {
    try {
      var db = await idb();
      return await new Promise(function (res) {
        var r = db.transaction(STORE).objectStore(STORE).get("vault");
        r.onsuccess = function () { res(r.result || null); };
        r.onerror = function () { res(null); };
      });
    } catch (e) { return null; }
  }
  async function ensurePermission(h, mode) {
    if (!h.queryPermission) return true;
    var o = { mode: mode };
    if ((await h.queryPermission(o)) === "granted") return true;
    return (await h.requestPermission(o)) === "granted";
  }

  var api = {
    fileExists: fileExists, existingOf: existingOf, readBytes: readBytes, currentOf: currentOf, writeAll: writeAll, names: names, child: child,
    readTree: readTree, readFileList: readFileList, subtree: subtree, topNames: topNames,
    saveHandle: saveHandle, loadHandle: loadHandle, ensurePermission: ensurePermission
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.EMFolder = api;
})(this);
