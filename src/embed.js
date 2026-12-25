// Self-contained output: images as base64 data URIs, and whole documents as
// one HTML file with the stylesheets, fonts, TikZ pictures and script inside.
//
// Files come from fetch in a browser and from the file system (or fetch, for
// URLs) in Node. options.read replaces either: it gets the path as written
// and returns the file, or nothing to fall back to the normal way.
(function () {
  'use strict';

  const inBrowser = typeof document !== 'undefined';
  const URL_LIKE = /^(?:[a-z][a-z0-9+.-]+:|\/\/)/i; // two letters or more: C:\ is a path

  // ── Reading files ──
  function nodeModule(name) {
    const p = typeof process === 'object' && process;
    if (p && p.getBuiltinModule) return p.getBuiltinModule(name);
    throw new Error('reading files needs Node 20.16 or later, or a `read` option');
  }

  // Where `path` points: a URL, or a file path in Node.
  function resolvePath(path, base) {
    if (inBrowser) return new URL(path, new URL(base || '', document.baseURI)).href;
    if (path.startsWith('//')) return 'https:' + path;
    if (URL_LIKE.test(path)) return path;
    if (base && URL_LIKE.test(base)) return new URL(path, base).href;
    return nodeModule('node:path').resolve(base || '.', path);
  }

  async function fromResponse(resp) {
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    return { bytes: new Uint8Array(await resp.arrayBuffer()), type: resp.headers.get('content-type') || '' };
  }

  async function toFile(got) {
    if (typeof got === 'string') return { bytes: new TextEncoder().encode(got), type: '' };
    if (typeof Response !== 'undefined' && got instanceof Response) return fromResponse(got);
    if (typeof Blob !== 'undefined' && got instanceof Blob) return { bytes: new Uint8Array(await got.arrayBuffer()), type: got.type };
    if (ArrayBuffer.isView(got)) return { bytes: new Uint8Array(got.buffer, got.byteOffset, got.byteLength), type: '' };
    return { bytes: new Uint8Array(got), type: '' };
  }

  async function readFile(path, options) {
    const { base, read } = options || {};
    if (read) {
      const got = await read(path);
      if (got != null) return toFile(got);
    }
    const at = resolvePath(path, base);
    if (inBrowser || /^(?:https?|data|blob):/i.test(at)) return fromResponse(await fetch(at));
    const fs = nodeModule('node:fs/promises');
    const file = /^file:/i.test(at) ? new URL(at) : at;
    try {
      return toFile(await fs.readFile(file));
    } catch (e) {
      // A path written for the browser may be percent-encoded (my%20plot.png).
      if (typeof file !== 'string' || !/%[0-9a-f]{2}/i.test(path)) throw e;
      return toFile(await fs.readFile(resolvePath(decodeURI(path), base)));
    }
  }
  const readText = async (path, options) => new TextDecoder().decode((await readFile(path, options)).bytes);

  // ── Data URIs ──
  const TYPES = {
    png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif',
    svg: 'image/svg+xml', bmp: 'image/bmp', ico: 'image/x-icon',
  };

  // The content decides, then the server, then the extension: files are often
  // misnamed, and a missing file may come back as an HTML page with status 200.
  function imageType(path, file) {
    const head = String.fromCharCode(...file.bytes.subarray(0, 16));
    if (head.startsWith('\x89PNG')) return TYPES.png;
    if (head.startsWith('\xff\xd8\xff')) return TYPES.jpg;
    if (head.startsWith('GIF8')) return TYPES.gif;
    if (head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP') return TYPES.webp;
    if (/^ftypavi[fs]/.test(head.slice(4))) return TYPES.avif;
    if (head.startsWith('%PDF')) throw new Error('browsers can\'t show a PDF as an image; convert it to SVG or PNG');
    const text = new TextDecoder().decode(file.bytes.subarray(0, 4096)).replace(/^\ufeff/, '').trimStart();
    if (/^(?:<\?xml|<!--|<!doctype svg|<svg)/i.test(text) && /<svg[\s>]/i.test(new TextDecoder().decode(file.bytes))) return TYPES.svg;
    if (/^(?:<!doctype html|<html)/i.test(text)) throw new Error('got an HTML page instead of an image');
    const said = file.type.split(';')[0].trim().toLowerCase();
    if (said.startsWith('image/')) return said;
    const ext = (/\.([a-z0-9]+)(?:[?#].*)?$/i.exec(path) || [, ''])[1].toLowerCase();
    if (TYPES[ext]) return TYPES[ext];
    throw new Error('not an image');
  }

  function base64(bytes) {
    if (typeof Buffer === 'function' && Buffer.from) return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }
  const dataUri = (bytes, type) => `data:${type};base64,${base64(bytes)}`;

  async function imageUri(path, options) {
    const file = await readFile(path, options);
    if (!file.bytes.length) throw new Error('the file is empty');
    return dataUri(file.bytes, imageType(path, file));
  }

  function report(options, what, error) {
    if (options && options.onError) options.onError(what, error);
    else console.warn(`HaTeX: ${what} could not be embedded: ${error.message}`);
  }

  // ── Images ──
  const isData = (src) => /^data:/i.test(src);

  // On a page, images already read stay in memory, so that an editor that
  // renders on every keystroke swaps them in without a flicker. One cache per
  // `read`: two readers may give different files for one path.
  const caches = new WeakMap();
  function cacheFor(options) {
    const key = (options && options.read) || caches;
    if (!caches.has(key)) caches.set(key, new Map());
    return caches.get(key);
  }

  // Nothing is left to load later, and a lazy image could print as a blank.
  function setUri(img, uri) {
    img.removeAttribute('loading');
    img.src = uri;
  }

  async function embedInElement(root, options) {
    const cache = cacheFor(options);
    const jobs = new Map();
    const failed = [];
    root.querySelectorAll('img.latex-img').forEach(img => {
      const src = img.getAttribute('src') || '';
      if (!src || isData(src)) return;
      let key;
      try { key = resolvePath(src, options && options.base); } catch (_) { return; }
      const hit = cache.get(key);
      if (hit && hit.uri) { setUri(img, hit.uri); return; }
      if (!hit) {
        const entry = {};
        cache.set(key, entry);
        entry.ready = imageUri(src, options).then(uri => (entry.uri = uri), error => {
          cache.delete(key); // it may exist next time
          report(options, src, error);
          return null;
        });
      }
      const job = jobs.get(key) || { src, ready: cache.get(key).ready, imgs: [] };
      job.imgs.push(img);
      jobs.set(key, job);
    });
    await Promise.all([...jobs.values()].map(async ({ src, ready, imgs }) => {
      const uri = await ready;
      if (!uri) { failed.push(src); return; }
      // The page may have given the image another source in the meantime.
      imgs.forEach(img => { if (img.getAttribute('src') === src) setUri(img, uri); });
    }));
    return failed;
  }

  const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const IMG = /(<img class="latex-img" src=")([^"]*)("[^>]*>)/g;

  async function embedInHtml(html, options) {
    const uris = new Map();
    for (const m of html.matchAll(IMG)) if (m[2] && !isData(m[2])) uris.set(m[2], null);
    await Promise.all([...uris.keys()].map(async (src) => {
      try { uris.set(src, await imageUri(unesc(src), options)); }
      catch (error) { report(options, unesc(src), error); }
    }));
    return html.replace(IMG, (m, before, src, after) =>
      uris.get(src) ? before + uris.get(src) + after.replace(' loading="lazy"', '') : m);
  }

  // ── One file ──
  const dirOf = (url) => url.replace(/[?#].*$/, '').replace(/[^/\\]*$/, '');

  // @font-face rules with the WOFF2 file inside; faces `keep` turns down go.
  async function embedFonts(css, from, options, keep) {
    const faces = css.match(/@font-face\s*\{[^}]*\}/g) || [];
    const done = new Map(await Promise.all(faces.map(async (face) => {
      const family = (/font-family:\s*["']?([^;"'}]+)/.exec(face) || [, ''])[1].trim();
      if (keep && !keep(family)) return [face, ''];
      const url = (/url\(\s*["']?([^"')]+\.woff2)["']?\s*\)/.exec(face) || [])[1];
      if (!url) return [face, face];
      try {
        const at = URL_LIKE.test(url) ? url : dirOf(from) + url;
        const { bytes } = await readFile(at, options);
        return [face, face.replace(/([;{]\s*)src:[^;}]*/, `$1src:url("${dataUri(bytes, 'font/woff2')}") format("woff2")`)];
      } catch (error) {
        report(options, `the font ${family}`, error);
        return [face, face];
      }
    })));
    return css.replace(/@font-face\s*\{[^}]*\}/g, face => done.get(face));
  }

  function titleOf(source) {
    const front = /^%\s*title:\s*(.+)$/m.exec(source);
    if (front) return front[1].trim().replace(/^(["'])(.*)\1$/, '$2');
    const tex = /\\title\s*(?:\[[^\]]*\])?\s*\{([^{}]*)\}/.exec(source);
    return tex ? tex[1].replace(/\\\\|~|\s+/g, ' ').trim() : '';
  }

  // hatex.js inside a <script> must not contain what ends or nests one.
  const inScript = (js) => js.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');

  // tools: { parse, version, selfUrl, tikzDefaults, tikzCompiled, fixTikzFontFaces } from the runtime.
  async function standalone(source, options, tools) {
    const o = Object.assign({}, tools.tikzDefaults, options);
    let body = await embedInHtml(tools.parse(source, o), o);

    // hatex.css and hatex.js, from where this script was loaded.
    const home = o.hatexBase != null ? o.hatexBase : dirOf(tools.selfUrl || '');
    if (!home) throw new Error('HaTeX.standalone: pass `hatexBase`, the folder with hatex.js and hatex.css');
    // These come from the library's own folder, not from the document's.
    const lib = { read: o.read, onError: o.onError };
    const need = (path) => readText(path, lib).catch(error => {
      throw new Error(`HaTeX.standalone: can't read ${path}: ${error.message}`);
    });
    const katexLink = inBrowser && document.querySelector('link[href*="katex"][href*=".css"]');
    const katexCss = o.katexCss || (katexLink && katexLink.href) ||
      `https://cdn.jsdelivr.net/npm/katex@${(window.katex && window.katex.version) || '0.16.9'}/dist/katex.min.css`;
    const [css, js, maths] = await Promise.all([
      need(home + 'hatex.css'), need(home + 'hatex.js'),
      need(katexCss).then(text => embedFonts(text, katexCss, lib)),
    ]);

    // TikZ pictures: compiled in this session, or saved under tikzSvgBase.
    const svgs = new Map();
    const hashes = [...new Set([...body.matchAll(/data-tikz-hash="([^"]+)"/g)].map(m => m[1]))];
    await Promise.all(hashes.map(async (hash) => {
      let svg = tools.tikzCompiled.get(hash);
      let error = new Error('it has no saved SVG, so readers need a connection to see it');
      if (!svg && o.tikzSvgBase != null) {
        try { svg = await readText(o.tikzSvgBase + hash + '.svg', o); } catch (_) {}
      }
      if (svg && svg.trim().startsWith('<svg')) svgs.set(hash, svg.trim());
      else report(o, `the TikZ picture ${hash}`, error);
    }));
    body = body.replace(/(<div class="latex-tikz" data-tikz-hash="([^"]+)"[^>]*>)<script[\s\S]*?<\/script>/g,
      (m, open, hash) => svgs.has(hash) ? open + svgs.get(hash) : m);
    let tikzFonts = '';
    if (svgs.size) {
      const all = [...svgs.values()].join('');
      const used = new Set([...all.matchAll(/font-family(?:=|:)\s*["']?([\w-]+)/g)].map(m => m[1]));
      const from = o.tikzjaxBase + 'fonts.css';
      try {
        tikzFonts = tools.fixTikzFontFaces(await embedFonts(await readText(from, lib), from, lib, f => used.has(f)), from).trim();
      } catch (error) { report(o, 'the TikZ fonts', error); }
    }

    const pass = { embedImages: false, tikzSvgBase: null, tikzjaxBase: o.tikzjaxBase };
    for (const k of ['copyButtons', 'deckBar', 'zoom', 'animate', 'tikzLive']) if (o[k] !== undefined) pass[k] = o[k];
    const wide = /class="[^"]*\bhatex-deck\b/.test(body) ? '72rem' : /class="[^"]*\bhatex-cols/.test(body) ? '62rem' : '46rem';
    const lang = o.lang || (/[\u3400-\u9fff]/.test(source) ? 'zh' : 'en');
    return `<!doctype html>
<html lang="${esc(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="HaTeX ${tools.version}">
<title>${esc(o.title || titleOf(source) || 'Document')}</title>
<style>${maths}</style>
${tikzFonts ? `<style data-hatex-tikz-fonts>${tikzFonts}</style>\n` : ''}<style>${css}</style>
<style>
body { max-width: ${wide}; margin: 3rem auto; padding: 0 1.25rem; }
${o.css || ''}
</style>
</head>
<body>
<article class="hatex"${o.theme ? ` data-theme="${esc(o.theme)}"` : ''}>
${body}
</article>
<script>${inScript(js)}</script>
<script>HaTeX.enhance(document.querySelector('.hatex'), ${JSON.stringify(pass).replace(/</g, '\\u003c')});</script>
</body>
</html>
`;
  }

  // Every image path in an HTML string through `fn`.
  const mapImages = (html, fn) => html.replace(IMG, (m, before, src, after) => before + esc(fn(unesc(src))) + after);

  hx.embed = { embedInElement, embedInHtml, mapImages, readText, standalone };
})();
