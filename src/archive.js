// Papers in one file: an item (a zip with the text first and the assets after
// it), any other zip, or an arXiv source (.tar, .tar.gz, or one gzipped .tex).
//
// hx.archive = { open(source, options) → Archive, pack(files, options) → { bytes, head }, isText }
// Archive: { names, text: Map, read(name) → Promise<bytes>, item }
//
// On a server that answers range requests, opening a zip by its URL fetches
// only the text part; an asset is fetched when `read` asks for it.
(function () {
  'use strict';

  const TEXT = /\.(?:tex|ltx|bib|bbl|sty|cls|bst|bbx|cbx|clo|def|cfg|tikz|pgf|txt|md|csv|dat|json)$/i;
  // What HaTeX reads as text. The TeX packages in a paper's folder are not used.
  const isText = (name) => TEXT.test(name) || /(?:^|\/)[^.\/]+$/.test(name);
  const isJunk = (name) => /\/$|(?:^|\/)(?:__MACOSX\/|\.)|(?:^|\/)Thumbs\.db$/i.test(name);
  const utf8 = new TextEncoder();
  const decode = (bytes) => {
    try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
    catch (_) { return new TextDecoder('windows-1252').decode(bytes); } // papers from before UTF-8
  };
  const view = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);

  async function pipe(bytes, stream) {
    return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
  }
  const inflate = (bytes) => pipe(bytes, new DecompressionStream('deflate-raw'));
  const deflate = (bytes) => pipe(bytes, new CompressionStream('deflate-raw'));

  // ── Zip: reading ──
  // Entries from the central directory at the end of the file.
  function directory(tail, size) {
    const v = view(tail);
    let end = tail.length - 22;
    while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
    if (end < 0) return null;
    const count = v.getUint16(end + 10, true);
    let at = v.getUint32(end + 16, true) - (size - tail.length);
    if (at < 0) return { from: size - tail.length + at }; // starts before this tail
    const entries = [];
    for (let i = 0; i < count; i++) {
      if (v.getUint32(at, true) !== 0x02014b50) throw hx.fail('bad-archive', 'the zip file is damaged');
      const n = v.getUint16(at + 28, true);
      entries.push({
        name: decode(tail.subarray(at + 46, at + 46 + n)),
        method: v.getUint16(at + 10, true), size: v.getUint32(at + 20, true), at: v.getUint32(at + 42, true),
      });
      at += 46 + n + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
    }
    return { entries };
  }

  async function unpackEntry(bytes, e) {
    const v = view(bytes);
    if (v.getUint32(0, true) !== 0x04034b50) throw hx.fail('bad-archive', 'the zip file is damaged');
    const from = 30 + v.getUint16(26, true) + v.getUint16(28, true);
    const data = bytes.subarray(from, from + e.size);
    if (data.length < e.size) return null; // the name field was longer than expected
    if (e.method === 0) return data;
    if (e.method === 8) return inflate(data);
    throw new Error(`${e.name} is compressed in a way browsers can't read`);
  }

  // The entries at the front, read in order, as an item stores its text.
  // null when the file is not laid out like that.
  async function front(bytes) {
    const v = view(bytes);
    const out = new Map();
    let at = 0;
    while (at + 30 <= bytes.length && v.getUint32(at, true) === 0x04034b50) {
      const size = v.getUint32(at + 18, true), n = v.getUint16(at + 26, true);
      if (v.getUint16(at + 6, true) & 8) return null; // sizes come after the data
      const end = at + 30 + n + v.getUint16(at + 28, true) + size;
      if (end > bytes.length) return null;
      const name = decode(bytes.subarray(at + 30, at + 30 + n));
      out.set(name, decode(await unpackEntry(bytes.subarray(at, end), { name, size, method: v.getUint16(at + 8, true) })));
      at = end;
    }
    return at === bytes.length && out.size ? out : null;
  }

  // The length of the text part, when a zip is laid out as an item: all text
  // first, then the assets, stored as they are. Otherwise 0.
  function headOf(bytes, entries) {
    const list = entries.slice().sort((a, b) => a.at - b.at);
    const n = list.findIndex(e => !isText(e.name)), v = view(bytes);
    const rest = n < 0 ? [] : list.slice(n);
    if (!list.length || list[0].at || list[0].name !== 'item.json' || n === 0 || rest.some(e => isText(e.name) || e.method)) return 0;
    if (list.some(e => v.getUint16(e.at + 6, true) & 8)) return 0;
    if (n > 0) return list[n].at;
    const last = list[list.length - 1];
    return last.at + 30 + v.getUint16(last.at + 26, true) + v.getUint16(last.at + 28, true) + last.size;
  }

  // bytes of [from, to) of a file on a server, or the whole file if it
  // doesn't do ranges: { bytes, whole, size }.
  async function fetchRange(url, from, to, init) {
    const range = from < 0 ? `bytes=${from}` : `bytes=${from}-${to - 1}`;
    const resp = await fetch(url, Object.assign({}, init, { headers: { Range: range } }));
    if (resp.status === 416) return fetchAll(url, init);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const bytes = new Uint8Array(await resp.arrayBuffer());
    if (resp.status !== 206) return { bytes, whole: true, size: bytes.length };
    const total = +(/\/(\d+)$/.exec(resp.headers.get('content-range') || '') || [])[1];
    return { bytes, whole: false, size: total || 0 };
  }
  async function fetchAll(url, init) {
    const resp = await fetch(url, init);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const bytes = new Uint8Array(await resp.arrayBuffer());
    return { bytes, whole: true, size: bytes.length };
  }

  async function openZipUrl(url, head, init) {
    let text = null;
    if (head) {
      const got = await fetchRange(url, 0, head, init);
      if (got.whole) return fromBytes(got.bytes);
      text = await front(got.bytes);
    }
    let listed = null;
    const list = () => (listed = listed || (async () => {
      let got = await fetchRange(url, -66000);
      if (got.whole) return { whole: got.bytes, entries: directory(got.bytes, got.size).entries };
      let dir = directory(got.bytes, got.size);
      if (dir && dir.from !== undefined) {
        got = await fetchRange(url, dir.from, got.size);
        dir = directory(got.bytes, got.size);
      }
      if (!dir) throw hx.fail('bad-archive', 'not a zip file');
      return { entries: dir.entries };
    })().catch(error => { listed = null; throw error; }));
    const readEntry = async (e, whole) => {
      if (whole) return unpackEntry(whole.subarray(e.at), e);
      // The local header may carry more than the directory says; 300 bytes cover it.
      const { bytes } = await fetchRange(url, e.at, e.at + 30 + utf8.encode(e.name).length + 300 + e.size);
      return (await unpackEntry(bytes, e)) || unpackEntry((await fetchAll(url)).bytes.subarray(e.at), e);
    };
    if (!text) {
      const { entries, whole } = await list();
      const wanted = entries.filter(e => isText(e.name) && !isJunk(e.name));
      // Text that lies together, as in an item, comes in one request.
      const from = Math.min(...wanted.map(e => e.at)), to = Math.max(...wanted.map(e => e.at + 330 + e.name.length * 3 + e.size));
      const near = !whole && wanted.length > 1 && to - from < 200000 + 2 * wanted.reduce((n, e) => n + e.size, 0) ? (await fetchRange(url, from, to)) : null;
      const readText = async (e) => {
        const got = near && (near.whole ? near.bytes.subarray(e.at) : near.bytes.subarray(e.at - from));
        return decode((got && await unpackEntry(got, e)) || await readEntry(e, whole));
      };
      text = new Map(await Promise.all(wanted.map(async e => [e.name, await readText(e)])));
    }
    return {
      text,
      names: async () => (await list()).entries.map(e => e.name).filter(n => !isJunk(n)),
      read: async (name) => {
        const { entries, whole } = await list();
        const e = entries.find(x => x.name === name);
        return e ? readEntry(e, whole) : null;
      },
    };
  }

  // ── Whole files ──
  function untar(bytes) {
    const files = new Map();
    const str = (at, n) => decode(bytes.subarray(at, at + n)).replace(/\0[\s\S]*$/, '');
    let long = '';
    for (let at = 0; at + 512 <= bytes.length && bytes[at];) {
      const size = parseInt(str(at + 124, 12).trim() || '0', 8) || 0;
      const type = String.fromCharCode(bytes[at + 156] || 48);
      const data = bytes.subarray(at + 512, at + 512 + size);
      const prefix = str(at + 257, 5) === 'ustar' ? str(at + 345, 155) : '';
      if (type === 'L') long = decode(data).replace(/\0[\s\S]*$/, '');
      else if (type === 'x') long = (/\d+ path=([^\n]*)\n/.exec(decode(data)) || [, ''])[1];
      else {
        const name = long || (prefix ? prefix + '/' : '') + str(at, 100);
        if (type === '0' || type === '7') files.set(name.replace(/^\.\//, ''), data);
        long = '';
      }
      at += 512 + Math.ceil(size / 512) * 512;
    }
    return files;
  }

  async function fromBytes(bytes) {
    if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
      const inner = await pipe(bytes, new DecompressionStream('gzip'));
      // A single file from arXiv has no name of its own.
      return isTar(inner) ? fromFiles(untar(inner)) : fromFiles(new Map([['main.tex', inner]]));
    }
    if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
      const dir = directory(bytes, bytes.length);
      if (!dir || !dir.entries) throw hx.fail('bad-archive', 'the zip file is damaged');
      const files = await Promise.all(dir.entries.filter(e => !isJunk(e.name)).map(async e => [e.name, await unpackEntry(bytes.subarray(e.at), e)]));
      return Object.assign(fromFiles(new Map(files)), { head: headOf(bytes, dir.entries) });
    }
    if (isTar(bytes)) return fromFiles(untar(bytes));
    if (String.fromCharCode(...bytes.subarray(0, 4)) === '%PDF') throw hx.fail('no-source', 'this is a PDF; HaTeX needs the LaTeX source');
    throw hx.fail('bad-archive', 'not a zip or tar file');
  }
  const isTar = (b) => b.length > 512 && String.fromCharCode(...b.subarray(257, 262)) === 'ustar';

  function fromFiles(files) {
    const text = new Map();
    for (const [name, bytes] of files) {
      if (isJunk(name)) files.delete(name);
      else if (isText(name)) text.set(name, decode(bytes));
    }
    return { text, names: async () => [...files.keys()], read: async (name) => files.get(name) || null };
  }

  // ── The item in the archive ──
  // Everything in one folder counts as being at the top.
  function commonFolder(names) {
    const first = /^[^/]+\//.exec(names[0] || '');
    return first && names.every(n => n.startsWith(first[0])) ? first[0] : '';
  }
  function mainOf(text, said) {
    if (said && text.has(said)) return said;
    if (text.has('main.tex')) return 'main.tex';
    const depth = (n) => n.split('/').length;
    const body = (n) => hx.mask(text.get(n));
    const all = [...text.keys()].filter(n => /\.(?:tex|ltx)$/i.test(n) || !/\./.test(n))
      .sort((a, b) => depth(a) - depth(b) || text.get(b).length - text.get(a).length);
    const whole = all.filter(n => /\\document(?:class|style)\b/.test(body(n)) && /\\begin\s*\{document\}/.test(body(n)));
    // Several documents: not the supplement, the rebuttal or a template's sample.
    return whole.find(n => !/supp|rebuttal|response|template|sample|cover|poster|checklist/i.test(n)) || whole[0] ||
      all.find(n => /\.tex$/i.test(n)) || null;
  }

  async function open(source, options) {
    try { return await openAny(source, options); }
    catch (error) {
      throw hx.fail(/^HTTP |ENOENT|fetch|Failed|NetworkError|not the same/i.test(error.message) || error.code === 'ENOENT' ? 'not-found' : 'bad-archive',
        `HaTeX: can't open ${typeof source === 'string' ? source : 'the file'}: ${error.message}`, error);
    }
  }
  async function openAny(source, options) {
    const o = options || {};
    let got;
    if (typeof source === 'string') {
      if (/\.(?:zip)(?:[?#]|$)/i.test(source) && (typeof document !== 'undefined' || /^https?:/i.test(source))) {
        const url = typeof document !== 'undefined' ? new URL(source, document.baseURI).href : source;
        got = await openZipUrl(url, o.head, o.fetch);
      } else got = await fromBytes(await hx.embed.readBytes(source));
    } else got = await fromBytes(await hx.embed.toBytes(source));

    let folder = commonFolder([...got.text.keys()]);
    if (folder && (await got.names()).some(n => !n.startsWith(folder))) folder = '';
    const text = new Map([...got.text].map(([n, t]) => [n.slice(folder.length), t]));
    let item = {};
    try { item = JSON.parse(text.get('item.json') || '{}') || {}; } catch (_) {}
    const main = mainOf(text, item.main);
    if (!main) throw hx.fail('no-source', 'there is no .tex file in it');
    return {
      text, item, main,
      head: folder ? 0 : got.head || 0,
      names: async () => (await got.names()).map(n => n.slice(folder.length)),
      read: (name) => got.read(folder + name),
    };
  }

  // ── Zip: writing ──
  let crcTable = null;
  function crc32(bytes) {
    if (!crcTable) {
      crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
        for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
        return n;
      });
    }
    let c = -1;
    for (let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 255] ^ (c >>> 8);
    return (c ^ -1) >>> 0;
  }

  // Width and height of a PNG, JPEG, GIF or WebP, or null.
  function imageSize(b) {
    const v = view(b);
    const tag = (at, n) => String.fromCharCode(...b.subarray(at, at + n));
    if (b.length < 30) return null;
    if (tag(1, 3) === 'PNG') return [v.getUint32(16), v.getUint32(20)];
    if (tag(0, 3) === 'GIF') return [v.getUint16(6, true), v.getUint16(8, true)];
    if (tag(8, 4) === 'WEBP') {
      const kind = tag(12, 4);
      if (kind === 'VP8 ') return [v.getUint16(26, true) & 0x3fff, v.getUint16(28, true) & 0x3fff];
      if (kind === 'VP8L') { const n = v.getUint32(21, true); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
      return [1 + (v.getUint32(24, true) & 0xffffff), 1 + (v.getUint32(26, true) >>> 8)];
    }
    if (b[0] === 0xff && b[1] === 0xd8) {
      for (let at = 2; at + 9 < b.length && b[at] === 0xff;) {
        const m = b[at + 1];
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [v.getUint16(at + 7), v.getUint16(at + 5)];
        at += 2 + v.getUint16(at + 2);
      }
    }
    return null;
  }

  // files: a Map or object, name → string or bytes. The text goes first,
  // compressed; the assets follow as they are, so that a browser can read
  // each one by its place in the file. `head` is the length of the text part.
  // The same files always give the same bytes.
  async function pack(files, options) {
    const all = new Map(files instanceof Map ? files : Object.entries(files));
    const texts = [], assets = [];
    const sizes = {};
    for (const [name, content] of all) {
      if (isJunk(name) || name === 'item.json') continue;
      const bytes = typeof content === 'string' ? utf8.encode(content) : await hx.embed.toBytes(content);
      if (isText(name)) texts.push([name, bytes]);
      else {
        assets.push([name, bytes]);
        const size = imageSize(bytes);
        if (size) sizes[name] = size;
      }
    }
    const byName = (a, b) => (a[0] < b[0] ? -1 : 1);
    const main = mainOf(new Map(texts.map(([n, b]) => [n, decode(b)])), options && options.main);
    if (!main) throw hx.fail('no-source', 'an item needs a .tex file');
    texts.sort((a, b) => (b[0] === main) - (a[0] === main) || byName(a, b));
    assets.sort(byName);
    const item = Object.assign({ item: 1, main }, options && options.meta, Object.keys(sizes).length ? { sizes } : null);
    texts.unshift(['item.json', utf8.encode(JSON.stringify(item) + '\n')]);

    const parts = [], dir = [];
    let at = 0, head = 0;
    const put = (b) => { parts.push(b); at += b.length; };
    const entry = async ([name, bytes], squeeze) => {
      const id = utf8.encode(name);
      const small = squeeze ? await deflate(bytes) : bytes;
      const h = new Uint8Array(30), v = view(h);
      v.setUint32(0, 0x04034b50, true);
      v.setUint16(4, 20, true);
      v.setUint16(6, 0x800, true); // names are UTF-8
      v.setUint16(8, squeeze ? 8 : 0, true);
      v.setUint16(12, 0x21, true); // 1980-01-01: no clock, so equal files pack equally
      v.setUint32(14, crc32(bytes), true);
      v.setUint32(18, small.length, true);
      v.setUint32(22, bytes.length, true);
      v.setUint16(26, id.length, true);
      const c = new Uint8Array(46);
      c.set([0x50, 0x4b, 1, 2, 20, 0]);
      c.set(h.subarray(4, 30), 6);
      view(c).setUint32(42, at, true);
      dir.push(c, id);
      put(h); put(id); put(small);
    };
    for (const t of texts) await entry(t, true);
    head = at;
    for (const a of assets) await entry(a, false);
    const from = at;
    dir.forEach(put);
    const e = new Uint8Array(22), v = view(e);
    v.setUint32(0, 0x06054b50, true);
    v.setUint16(8, dir.length / 2, true);
    v.setUint16(10, dir.length / 2, true);
    v.setUint32(12, at - from, true);
    v.setUint32(16, from, true);
    put(e);
    const bytes = new Uint8Array(at);
    parts.reduce((n, p) => { bytes.set(p, n); return n + p.length; }, 0);
    return { bytes, head, item };
  }

  hx.archive = { open, pack, isText };
})();
