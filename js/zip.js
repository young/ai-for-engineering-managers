// A minimal zip writer for the browsers that can't write to a folder (Safari,
// Firefox). Stored entries (no compression), UTF-8 names, no dependencies.
// The zip is built in the page and handed to the browser as a download; it
// never goes over the network. Shared with the Node tests.

(function (root) {
  "use strict";

  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    var c = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function toBytes(content) {
    if (content instanceof Uint8Array) return content;
    if (content instanceof ArrayBuffer) return new Uint8Array(content);
    return new TextEncoder().encode(String(content));
  }

  function dosTime(d) {
    return {
      time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
      date: ((Math.max(d.getFullYear(), 1980) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()
    };
  }

  // entries: [{ path, content }]. prefix: a folder every entry goes inside
  // ("ai-em-kit"), so unzipping gives one folder, not a spill of files.
  // Folders get their own entries, which keeps every unzip tool happy.
  function makeZip(entries, opts) {
    opts = opts || {};
    var prefix = opts.prefix ? opts.prefix.replace(/\/?$/, "/") : "";
    var t = dosTime(opts.date || new Date());
    var enc = new TextEncoder();
    var items = [], dirs = {};
    var addDir = function (p) {
      var parts = p.split("/");
      for (var i = 1; i < parts.length; i++) {
        var d = parts.slice(0, i).join("/") + "/";
        if (!dirs[d]) { dirs[d] = true; items.push({ name: d, data: new Uint8Array(0) }); }
      }
    };
    if (prefix) addDir(prefix + "x");
    entries.forEach(function (f) {
      var name = prefix + f.path;
      addDir(name);
      items.push({ name: name, data: toBytes(f.content) });
    });

    var chunks = [], central = [], offset = 0;
    items.forEach(function (it) {
      var name = enc.encode(it.name), crc = crc32(it.data), size = it.data.length, isDir = /\/$/.test(it.name);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true);
      h.setUint16(4, 20, true);            // version needed
      h.setUint16(6, 0x0800, true);        // UTF-8 names
      h.setUint16(8, 0, true);             // stored
      h.setUint16(10, t.time, true);
      h.setUint16(12, t.date, true);
      h.setUint32(14, crc, true);
      h.setUint32(18, size, true);
      h.setUint32(22, size, true);
      h.setUint16(26, name.length, true);
      h.setUint16(28, 0, true);
      chunks.push(new Uint8Array(h.buffer), name, it.data);

      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true);
      c.setUint16(4, (3 << 8) | 20, true);  // made by Unix, so permissions below apply
      c.setUint16(6, 20, true);
      c.setUint16(8, 0x0800, true);
      c.setUint16(10, 0, true);
      c.setUint16(12, t.time, true);
      c.setUint16(14, t.date, true);
      c.setUint32(16, crc, true);
      c.setUint32(20, size, true);
      c.setUint32(24, size, true);
      c.setUint16(28, name.length, true);
      c.setUint16(30, 0, true);
      c.setUint16(32, 0, true);
      c.setUint16(34, 0, true);
      c.setUint16(36, 0, true);
      c.setUint32(38, ((isDir ? 0x41ed : 0x81a4) << 16) | (isDir ? 0x10 : 0), true); // rwxr-xr-x dir, rw-r--r-- file
      c.setUint32(42, offset, true);
      central.push(new Uint8Array(c.buffer), name);
      offset += 30 + name.length + size;
    });

    var cdSize = central.reduce(function (n, b) { return n + b.length; }, 0);
    var e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true);
    e.setUint16(8, items.length, true);
    e.setUint16(10, items.length, true);
    e.setUint32(12, cdSize, true);
    e.setUint32(16, offset, true);
    var all = chunks.concat(central, [new Uint8Array(e.buffer)]);
    var out = new Uint8Array(offset + cdSize + 22), at = 0;
    all.forEach(function (b) { out.set(b, at); at += b.length; });
    return out;
  }

  var api = { makeZip: makeZip, crc32: crc32 };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.EMZip = api;
})(this);
