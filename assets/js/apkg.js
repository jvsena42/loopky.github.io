/* Reads an Anki .apkg in the browser and writes it out as CSV or tab-separated text.
 *
 * The file is never uploaded: it is a zip with an SQLite database inside, and both are
 * read here. Only the database is unpacked, through File.slice, so a deck with a
 * gigabyte of audio costs no more than its text. The reader covers what the notes
 * table needs, a walk over one table's b-tree, and nothing else of SQLite.
 *
 * Every word shown comes from the page's data attributes, in its language, and card
 * text only ever reaches textContent.
 */
(function () {
  var box = document.getElementById('apkg');
  if (!box) return;
  var input = document.getElementById('apkg-file');
  var status = document.getElementById('apkg-status');
  var out = document.getElementById('apkg-out');
  var preview = document.getElementById('apkg-preview');
  var say = function (key) { return box.getAttribute('data-' + key); };
  var utf8 = new TextDecoder('utf-8');
  var PREVIEW_ROWS = 10;
  var result = null;
  var turn = 0;

  /* ---- zip ---- */

  function bytes(blob) { return blob.arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function view(u8) { return new DataView(u8.buffer, u8.byteOffset, u8.byteLength); }

  /* The central directory as { name: { method, size, at } }. */
  function zipEntries(file) {
    var tailSize = Math.min(file.size, 65557);
    return bytes(file.slice(file.size - tailSize)).then(function (tail) {
      var v = view(tail);
      var end = tail.length - 22;
      while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
      if (end < 0) throw new Error('not a zip');
      var size = v.getUint32(end + 12, true), at = v.getUint32(end + 16, true);
      if (at + size > file.size) throw new Error('zip64 or truncated');
      return bytes(file.slice(at, at + size));
    }).then(function (dir) {
      var v = view(dir), entries = {}, p = 0;
      while (p + 46 <= dir.length && v.getUint32(p, true) === 0x02014b50) {
        var n = v.getUint16(p + 28, true);
        entries[utf8.decode(dir.subarray(p + 46, p + 46 + n))] = {
          method: v.getUint16(p + 10, true), size: v.getUint32(p + 20, true), at: v.getUint32(p + 42, true),
        };
        p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
      }
      return entries;
    });
  }

  function inflate(blob, format) {
    return new Response(blob.stream().pipeThrough(new DecompressionStream(format))).arrayBuffer()
      .then(function (b) { return new Uint8Array(b); });
  }

  function unpack(file, e) {
    return bytes(file.slice(e.at, e.at + 30)).then(function (head) {
      var v = view(head);
      var from = e.at + 30 + v.getUint16(26, true) + v.getUint16(28, true);
      var body = file.slice(from, from + e.size);
      if (e.method === 0) return bytes(body);
      if (e.method === 8) return inflate(body, 'deflate-raw');
      throw new Error('zip method ' + e.method);
    });
  }

  /* ---- SQLite ---- */

  function Database(u8) {
    if (utf8.decode(u8.subarray(0, 15)) !== 'SQLite format 3') throw new Error('not SQLite');
    this.u8 = u8;
    this.v = view(u8);
    this.page = this.v.getUint16(16) === 1 ? 65536 : this.v.getUint16(16);
    this.usable = this.page - u8[20];
  }
  /* A varint as [value, next offset]. */
  function varint(u8, p) {
    var n = 0;
    for (var i = 0; i < 8; i++) {
      n = n * 128 + (u8[p] & 127);
      if (!(u8[p++] & 128)) return [n, p];
    }
    return [n * 256 + u8[p], p + 1];
  }
  /* A cell's payload, its overflow pages joined on. */
  Database.prototype.payload = function (size, p) {
    var U = this.usable, max = U - 35;
    if (size <= max) return this.u8.subarray(p, p + size);
    var min = Math.floor((U - 12) * 32 / 255) - 23;
    var local = min + (size - min) % (U - 4);
    if (local > max) local = min;
    var whole = new Uint8Array(size);
    whole.set(this.u8.subarray(p, p + local));
    var next = this.v.getUint32(p + local), at = local;
    while (next && at < size) {
      var base = (next - 1) * this.page, take = Math.min(U - 4, size - at);
      whole.set(this.u8.subarray(base + 4, base + 4 + take), at);
      at += take;
      next = this.v.getUint32(base);
    }
    return whole;
  };
  /* A record's columns. Only text is decoded; a number comes back as null unless it
     is a small integer, which is all a root page or a note type needs to be told apart. */
  function columns(rec) {
    var h = varint(rec, 0), p = h[1], at = h[0], cols = [];
    while (p < h[0]) {
      var t = varint(rec, p);
      p = t[1];
      var type = t[0];
      var len = type >= 12 ? Math.floor((type - 12) / 2) : [0, 1, 2, 3, 4, 6, 8, 8, 0, 0][type] || 0;
      if (type >= 13 && type % 2) cols.push(utf8.decode(rec.subarray(at, at + len)));
      else if (type >= 1 && type <= 6) {
        var n = 0;
        for (var i = 0; i < len; i++) n = n * 256 + rec[at + i];
        cols.push(n);
      } else cols.push(type === 9 ? 1 : type === 8 ? 0 : null);
      at += len;
    }
    return cols;
  }
  Database.prototype.each = function (root, visit) {
    var stack = [root], seen = {};
    while (stack.length) {
      var n = stack.pop();
      if (seen[n]) throw new Error('page loop');
      seen[n] = true;
      var base = (n - 1) * this.page, h = base + (n === 1 ? 100 : 0);
      var kind = this.u8[h], cells = this.v.getUint16(h + 3), i, p;
      if (kind === 5) {
        stack.push(this.v.getUint32(h + 8));
        for (i = cells - 1; i >= 0; i--) stack.push(this.v.getUint32(base + this.v.getUint16(h + 12 + i * 2)));
      } else if (kind === 13) {
        for (i = 0; i < cells; i++) {
          p = base + this.v.getUint16(h + 8 + i * 2);
          var size = varint(this.u8, p);
          visit(columns(this.payload(size[0], varint(this.u8, size[1])[1])));
        }
      } else throw new Error('page kind ' + kind);
    }
  };
  Database.prototype.table = function (name) {
    var root = 0;
    this.each(1, function (c) { if (c[0] === 'table' && c[1] === name) root = c[3]; });
    return root;
  };

  /* ---- notes ---- */

  /* A field is HTML. A line break is a space here, so a card stays on one row. */
  function plain(html) {
    if (!/[<&[]/.test(html)) return html.replace(/\s+/g, ' ').trim();
    var doc = new DOMParser().parseFromString(
      html.replace(/\[sound:[^\]]*\]/g, ' ').replace(/<(br|\/div|\/p|\/li|\/tr|\/td)\b[^>]*>/gi, ' $&'), 'text/html');
    doc.querySelectorAll('style, script').forEach(function (n) { n.remove(); });
    return doc.body.textContent.replace(/\s+/g, ' ').trim();
  }

  function readNotes(u8) {
    var db = new Database(u8);
    var root = db.table('notes');
    if (!root) throw new Error('no notes table');
    var rows = [], width = 0, types = {};
    /* notes: id, guid, mid, mod, usn, tags, flds … with the fields split by 0x1f. */
    db.each(root, function (c) {
      var fields = String(c[6] || '').split('\x1f').map(plain);
      types[c[2]] = true;
      width = Math.max(width, fields.length);
      rows.push({ fields: fields, tags: String(c[5] || '').trim() });
    });
    /* The field names, when one note type covers the whole deck. */
    var names = null, mid = Object.keys(types);
    var col = db.table('col');
    if (mid.length === 1 && col) {
      db.each(col, function (c) {
        try {
          var model = JSON.parse(c[9])[mid[0]];
          names = model.flds.map(function (f) { return f.name; });
        } catch (e) { /* newer files keep the names elsewhere; the columns are numbered */ }
      });
    }
    var head = [];
    for (var i = 0; i < width; i++) head.push((names && names[i]) || say('field').replace('{n}', i + 1));
    var tagged = rows.some(function (r) { return r.tags; });
    if (tagged) head.push(say('tags'));
    return {
      head: head,
      rows: rows.map(function (r) {
        var line = r.fields.slice();
        while (line.length < width) line.push('');
        if (tagged) line.push(r.tags);
        return line;
      }),
    };
  }

  /* An .apkg from a recent Anki holds its notes zstd-compressed and, beside them, an
     old-format database with a single card asking for an update. Reading that one would
     look like success, so the new file is tried first and never fallen back from. */
  function collection(file) {
    return zipEntries(file).then(function (z) {
      if (z['collection.anki21b']) {
        return unpack(file, z['collection.anki21b'])
          .then(function (u8) { return inflate(new Blob([u8]), 'zstd'); })
          .catch(function () { throw { key: 'new' }; });
      }
      var e = z['collection.anki21'] || z['collection.anki2'];
      if (!e) throw new Error('no collection');
      return unpack(file, e);
    });
  }

  /* ---- page ---- */

  function draw(t) {
    var table = document.createElement('table');
    table.className = 'dtable';
    var row = function (cells, tag) {
      var tr = document.createElement('tr');
      cells.forEach(function (c) {
        var td = document.createElement(tag);
        if (tag === 'th') td.scope = 'col';
        td.dir = 'auto';
        td.textContent = c;
        tr.appendChild(td);
      });
      return tr;
    };
    var head = document.createElement('thead'), body = document.createElement('tbody');
    head.appendChild(row(t.head, 'th'));
    t.rows.slice(0, PREVIEW_ROWS).forEach(function (r) { body.appendChild(row(r, 'td')); });
    table.appendChild(head);
    table.appendChild(body);
    preview.replaceChildren(table);
  }

  function save(text, type, ext) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' }));
    a.download = result.name + ext;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
  }

  document.getElementById('apkg-csv').addEventListener('click', function () {
    var cell = function (c) { return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; };
    /* The mark at the start is how Excel knows the file is UTF-8. */
    save('\ufeff' + [result.head].concat(result.rows).map(function (r) { return r.map(cell).join(','); }).join('\r\n') + '\r\n',
      'text/csv', '.csv');
  });
  document.getElementById('apkg-txt').addEventListener('click', function () {
    /* No header: a list is pasted into an app as it is, and a header would become a card. */
    save(result.rows.map(function (r) { return r.join('\t'); }).join('\n') + '\n', 'text/plain', '.txt');
  });

  input.addEventListener('change', function () {
    var file = input.files[0];
    if (!file) return;
    var mine = ++turn;
    out.hidden = preview.hidden = true;
    status.textContent = say('reading');
    collection(file).then(readNotes).then(function (t) {
      if (mine !== turn) return;
      result = t;
      result.name = file.name.replace(/\.(apkg|colpkg)$/i, '');
      draw(t);
      status.textContent = say('found').replace('{n}', t.rows.length.toLocaleString(document.documentElement.lang));
      out.hidden = preview.hidden = false;
    }).catch(function (e) {
      if (mine === turn) status.textContent = say(e && e.key === 'new' ? 'new' : 'bad');
    });
  });
})();
