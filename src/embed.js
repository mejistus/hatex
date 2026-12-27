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

  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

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

  // onsize({ w, h }): told as soon as enough of a picture is there to say how
  // large it will be, while the rest is still on its way.
  async function fromResponse(resp, onsize) {
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    if (onsize && resp.body && typeof TransformStream === 'function') {
      let head = new Uint8Array(0), size = null;
      const watch = new TransformStream({
        async transform(chunk, out) {
          out.enqueue(chunk);
          if (size || head.length > 262144) return;
          const more = new Uint8Array(head.length + chunk.length);
          more.set(head);
          more.set(chunk, head.length);
          head = more;
          size = head[0] === 0x25 ? null : await imageSize(head, true).catch(() => null);
          if (size) onsize(size);
        },
      });
      resp = new Response(resp.body.pipeThrough(watch), { headers: resp.headers });
    }
    return { bytes: new Uint8Array(await resp.arrayBuffer()), type: resp.headers.get('content-type') || '' };
  }

  async function toFile(got, onsize) {
    if (typeof got === 'string') return { bytes: new TextEncoder().encode(got), type: '' };
    if (typeof Response !== 'undefined' && got instanceof Response) return fromResponse(got, onsize);
    if (typeof Blob !== 'undefined' && got instanceof Blob) return { bytes: new Uint8Array(await got.arrayBuffer()), type: got.type };
    if (ArrayBuffer.isView(got)) return { bytes: new Uint8Array(got.buffer, got.byteOffset, got.byteLength), type: '' };
    return { bytes: new Uint8Array(got), type: '' };
  }

  async function readFile(path, options, onsize) {
    const { base, read } = options || {};
    if (read) {
      const got = await read(path, onsize);
      if (got != null) return toFile(got, onsize);
    }
    const at = resolvePath(path, base);
    if (inBrowser || /^(?:https?|data|blob):/i.test(at)) return fromResponse(await fetch(at), onsize);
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
  const readBytes = async (path, options, onsize) => (await readFile(path, options, onsize)).bytes;
  const toBytes = async (got) => (await toFile(got)).bytes;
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

  // ── PDF and EPS figures ──
  // Browsers can't show them as images. In a browser PDF.js draws the first
  // page; in Node the usual command-line tools do, if they are installed.
  const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/';
  let pdfjs = null;
  async function drawPdf(bytes, options, onpart) {
    if (!inBrowser) {
      const run = (cmd, args) => new Promise((resolve, reject) => {
        const child = nodeModule('node:child_process').execFile(cmd, args, { encoding: 'buffer', maxBuffer: 1 << 28 },
          (error, out) => (error || !out.length ? reject(error || new Error('no output')) : resolve(new Uint8Array(out))));
        child.stdin.on('error', () => {});
        child.stdin.end(bytes);
      });
      const eps = bytes[0] !== 0x25 || bytes[1] !== 0x50 || bytes[2] !== 0x44; // not %PD(F)
      try {
        if (eps) return dataUri(await run('gs', ['-q', '-dSAFER', '-dBATCH', '-dNOPAUSE', '-dEPSCrop', '-r200', '-sDEVICE=png16m', '-dTextAlphaBits=4', '-dGraphicsAlphaBits=4', '-sOutputFile=-', '-']), TYPES.png);
        const svg = await run('pdftocairo', ['-svg', '-f', '1', '-l', '1', '-', '-']);
        if (svg.length < 1.5e6) return dataUri(svg, TYPES.svg);
        return dataUri(await run('pdftocairo', ['-png', '-singlefile', '-r', '200', '-', '-']), TYPES.png);
      } catch (error) {
        throw new Error(error.code === 'ENOENT' ? `drawing it needs ${eps ? 'gs (Ghostscript)' : 'pdftocairo (Poppler)'}` : `it can't be drawn: ${error.message}`);
      }
    }
    if (bytes[1] !== 0x50 || bytes[2] !== 0x44) throw new Error('browsers can\'t show EPS figures; convert it to PDF, SVG or PNG');
    const base = new URL((options && options.pdfjsBase) || PDFJS, document.baseURI).href;
    let got = await inWorker(bytes, base, onpart);
    if (!got) got = await onPage(bytes, base);
    naturalWidth.set(got.uri, got.width);
    return got.uri;
  }
  const helpers = (base) => ({ isEvalSupported: false, cMapUrl: base.replace(/legacy\/build\/$/, 'cmaps/'), cMapPacked: true, standardFontDataUrl: base.replace(/legacy\/build\/$/, 'standard_fonts/') });
  // 1600 pixels across, or all there are; never more than a canvas can hold.
  const sizeOf = (page) => {
    const { width, height } = page.getViewport({ scale: 1 }), scale = Math.min(4, Math.max(Math.min(1, 2000 / width), 1600 / width), Math.sqrt(16e6 / (width * height)));
    return { width, viewport: page.getViewport({ scale }), small: page.getViewport({ scale: scale * Math.min(0.5, 480 / (width * scale)) }) };
  };

  // On the page itself, where there are no canvases for workers.
  async function onPage(bytes, base) {
    pdfjs = pdfjs || import(/* @vite-ignore */ /* webpackIgnore: true */ base + 'pdf.min.mjs').then(lib => {
      lib.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.mjs';
      return lib;
    });
    pdfjs.catch(() => { pdfjs = null; });
    // PDF.js takes the bytes over, so it gets a copy.
    const task = (await pdfjs).getDocument({ data: bytes.slice(), ...helpers(base) });
    try {
      const page = await (await task.promise).getPage(1), { width, viewport } = sizeOf(page);
      const canvas = Object.assign(document.createElement('canvas'), { width: Math.ceil(viewport.width), height: Math.ceil(viewport.height) });
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      return { uri: canvas.toDataURL('image/png'), width };
    } finally { task.destroy(); }
  }

  // In a worker, so that the page never waits for a figure: some have
  // thousands of transparent layers and take a minute. One that takes long is
  // shown small first; onpart(uri) gets that. null: the worker can't do it.
  const PDF_SLOW = 2500, PDF_LIMIT = 180000;
  function pdfWorker(base, config, sizeOf, slow) {
    let mask = null; // how the next picture drawn is to become a mask
    const draw = OffscreenCanvasRenderingContext2D.prototype.drawImage;
    OffscreenCanvasRenderingContext2D.prototype.drawImage = function (...args) {
      if (!mask) return draw.apply(this, args);
      // What PDF.js does with an SVG filter, which a worker doesn't have.
      const [image, x, y, w, h, ...to] = args, { map, light } = mask, copy = new OffscreenCanvas(w, h), pen = copy.getContext('2d', { willReadFrequently: true });
      mask = null;
      draw.call(pen, image, x, y, w, h, 0, 0, w, h);
      const pixels = pen.getImageData(0, 0, w, h), d = pixels.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = light ? Math.round(0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) : d[i + 3];
        d[i + 3] = map ? map[v] : v;
      }
      pen.putImageData(pixels, 0, 0);
      return draw.call(this, copy, 0, 0, w, h, ...to);
    };
    class Canvases {
      create(w, h) { const canvas = new OffscreenCanvas(w, h); return { canvas, context: canvas.getContext('2d') }; }
      reset(c, w, h) { c.canvas.width = w; c.canvas.height = h; }
      destroy(c) { c.canvas.width = c.canvas.height = 0; c.canvas = c.context = null; }
    }
    class Filters {
      addFilter(map) { if (map) throw new Error('needs the page'); return 'none'; }
      addHCMFilter() { return 'none'; }
      addHighlightHCMFilter() { return 'none'; }
      addAlphaFilter(map) { mask = { map }; return 'none'; }
      addLuminosityFilter(map) { mask = { map, light: true }; return 'none'; }
      destroy() {}
    }
    const ownerDocument = { fonts: self.fonts, baseURI: base, createElement: () => new OffscreenCanvas(1, 1) };
    const say = (message) => postMessage(Object.assign({ hatex: true }, message));
    const ready = Promise.all([import(base + 'pdf.min.mjs'), import(base + 'pdf.worker.min.mjs')]);
    const uriOf = async (canvas) => new FileReaderSync().readAsDataURL(await canvas.convertToBlob({ type: 'image/png' }));
    addEventListener('message', async ({ data }) => {
      if (!data || !data.pdf) return;
      let lib, task;
      try { [lib] = await ready; } catch (_) { say({ cannot: true }); return; }
      try {
        task = lib.getDocument(Object.assign({ data: data.pdf, ownerDocument, CanvasFactory: Canvases, FilterFactory: Filters, disableFontFace: true, useWorkerFetch: true, verbosity: 0 }, config));
        const page = await (await task.promise).getPage(1), { width, viewport, small } = sizeOf(page), began = performance.now();
        const paint = (viewport, pause) => {
          const canvas = new OffscreenCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height)), job = page.render({ canvasContext: canvas.getContext('2d'), viewport });
          if (pause) job.onContinue = pause;
          return job.promise.then(() => canvas);
        };
        let shown = false;
        const canvas = await paint(viewport, (go) => {
          if (shown || performance.now() - began < slow) { go(); return; }
          shown = true;
          paint(small).then(uriOf).then(uri => { say({ part: uri, width }); go(); }, go);
        });
        say({ uri: await uriOf(canvas), width });
      } catch (error) { say(/needs the page/.test(error.message) ? { cannot: true } : { error: error.message || String(error) }); }
      if (task) task.destroy();
    });
  }
  // A few workers, kept for a while; each draws one figure at a time.
  const pool = { idle: [], count: 0, queue: [], broken: false };
  const mostWorkers = () => Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) >> 1));
  function inWorker(bytes, base, onpart) {
    if (pool.broken || typeof OffscreenCanvas !== 'function' || typeof Worker !== 'function' || !OffscreenCanvas.prototype.convertToBlob) return Promise.resolve(null);
    return new Promise((resolve, reject) => { pool.queue.push({ bytes, base, onpart, resolve, reject }); nextPdf(); });
  }
  function nextPdf() {
    if (!pool.queue.length) return;
    const { base } = pool.queue[0];
    let at = pool.idle.findIndex(w => w.base === base);
    if (at < 0) {
      if (pool.count >= mostWorkers()) return;
      const code = `const config = ${JSON.stringify(helpers(base))}, sizeOf = ${sizeOf};\n(${pdfWorker})(${JSON.stringify(base)}, config, sizeOf, ${PDF_SLOW});`;
      const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
      try { pool.idle.push(Object.assign(new Worker(url, { type: 'module' }), { base })); } catch (_) { pool.broken = true; pool.queue.splice(0).forEach(j => j.resolve(null)); return; }
      pool.count++;
      at = pool.idle.length - 1;
    }
    const worker = pool.idle.splice(at, 1)[0], job = pool.queue.shift();
    clearTimeout(worker.rest);
    const end = (drop) => {
      clearTimeout(limit);
      worker.onmessage = worker.onerror = null;
      const stop = () => { worker.terminate(); pool.count--; };
      if (drop) stop(); else {
        pool.idle.push(worker);
        worker.rest = setTimeout(() => { pool.idle.splice(pool.idle.indexOf(worker), 1); stop(); }, 10000);
      }
      nextPdf();
    };
    let part = null;
    const limit = setTimeout(() => { end(true); if (part) job.resolve(part); else job.reject(new Error('drawing it takes too long')); }, PDF_LIMIT);
    worker.onmessage = ({ data }) => {
      if (!data || !data.hatex) return; // PDF.js talks to itself
      if (data.part) {
        part = { uri: data.part, width: data.width };
        naturalWidth.set(part.uri, part.width);
        if (job.onpart) job.onpart(part.uri);
        return;
      }
      end(false);
      if (data.uri) job.resolve(data); else if (data.cannot) job.resolve(null); else job.reject(new Error(data.error));
    };
    // It could not start: no workers from here, or an old browser.
    worker.onerror = () => { pool.broken = true; end(true); job.resolve(null); pool.queue.splice(0).forEach(j => j.resolve(null)); };
    const copy = job.bytes.slice();
    worker.postMessage({ pdf: copy }, [copy.buffer]);
    nextPdf();
  }
  const isPdfOrEps = (b) => /^(?:%PDF|%!PS|\xc5\xd0\xd3\xc6)/.test(String.fromCharCode(...b.subarray(0, 4)));

  const naturalWidth = new Map(); // drawn PDF → its width in points

  async function imageUri(path, options, onpart) {
    const file = (options && options.given) || await readFile(path, options);
    if (!file.bytes.length) throw new Error('the file is empty');
    if (isPdfOrEps(file.bytes)) return drawPdf(file.bytes, options, onpart);
    return dataUri(file.bytes, imageType(path, file));
  }

  const report = (options, what, error) => hx.report(options, what, error);

  // ── Missing figures ──
  // A box with the file's name stands where the figure would be, as wide as
  // the figure, so that the caption and the text around it keep their place.
  const nameOf = (path) => path.split(/[?#]/)[0].split('/').pop() || path;
  function placeholder(path, style) {
    const name = nameOf(path);
    const width = (/(?:^|;)\s*(width:[^;"]+)/.exec(style || '') || [])[1];
    return `<span class="latex-missing" role="img" data-path="${esc(path)}" aria-label="Missing figure: ${esc(name)}"${width ? ` style="${width}"` : ''}><span>${esc(name)}</span></span>`;
  }
  function showMissing(img, path) {
    const holder = document.createElement('div');
    holder.innerHTML = placeholder(path, img.getAttribute('style'));
    img.replaceWith(holder.firstChild);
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

  // For files that change while the page is open.
  const forget = (read) => { caches.delete(read); sizes.delete(read); };
  // How large the files are, kept in the same way: path → { w, h }.
  const sizes = new WeakMap();
  const sizesFor = (options) => { const key = (options && options.read) || caches; if (!sizes.has(key)) sizes.set(key, new Map()); return sizes.get(key); };
  // Puts an image that was read before in at once; false when it wasn't.
  function fromCache(img, options) {
    let hit;
    try { hit = cacheFor(options).get(resolvePath(srcOf(img), options && options.base)); } catch (_) { /* not a path */ }
    const size = sizesFor(options).get(srcOf(img));
    if (hit && hit.uri && size) setSize(img, size);
    if (hit && hit.uri) setUri(img, hit.uri);
    return !!(hit && hit.uri);
  }

  // Whether an image on the page still shows what this one asks for: its file
  // may have been written anew.
  function isSame(img, asked, options) {
    if (img.classList.contains('hatex-waiting')) return srcOf(img) === srcOf(asked);
    let hit;
    try { hit = cacheFor(options).get(resolvePath(srcOf(asked), options && options.base)); } catch (_) { /* not a path */ }
    return !!hit && !!hit.uri && hit.uri === img.src;
  }

  // Nothing is left to load later, and a lazy image could print as a blank.
  // An image that waits to be read has its path in data-src.
  const srcOf = (img) => img.dataset.src || img.getAttribute('src') || '';
  function setUri(img, uri) {
    delete img.dataset.src;
    // scale=0.3 of a page 468 points wide, as in most papers.
    if (img.dataset.scale && !img.hasAttribute('width') && naturalWidth.has(uri)) img.style.width = `${Math.min(100, Math.round(naturalWidth.get(uri) * img.dataset.scale / 4.68))}%`;
    img.src = uri; // before the next line, or the browser goes for the path
    img.removeAttribute('loading');
  }

  // A small version stands there while the figure is still being drawn.
  function showPart(img, src, uri) {
    if (srcOf(img) !== src) return;
    img.dataset.src = src;
    img.src = uri;
  }

  // options.only: just these images, for loading them as they come into view;
  // options.given: their file, when it has been read already.
  async function embedInElement(root, options) {
    const cache = cacheFor(options);
    const jobs = new Map();
    const failed = [];
    ((options && options.only) || root.querySelectorAll('img.latex-img')).forEach(img => {
      const src = srcOf(img);
      if (!src || isData(src)) return;
      let key;
      try { key = resolvePath(src, options && options.base); } catch (_) { return; }
      const hit = cache.get(key);
      if (hit && hit.uri) { setUri(img, hit.uri); return; }
      if (!hit) {
        const entry = { imgs: [] };
        cache.set(key, entry);
        entry.ready = imageUri(src, options, uri => { entry.part = uri; entry.imgs.forEach(img => showPart(img, src, uri)); }).then(uri => (entry.uri = uri), error => {
          cache.delete(key); // it may exist next time
          report(options, src, error);
          return null;
        });
      }
      const job = jobs.get(key) || { src, ready: cache.get(key).ready, imgs: [] };
      job.imgs.push(img);
      cache.get(key).imgs.push(img);
      if (cache.get(key).part) showPart(img, src, cache.get(key).part);
      jobs.set(key, job);
    });
    await Promise.all([...jobs.values()].map(async ({ src, ready, imgs }) => {
      const uri = await ready;
      if (!uri) {
        failed.push(src);
        imgs.forEach(img => {
          if (!img.isConnected) return;
          // Another site may let the page show an image it can't read.
          if (options && options.own && !URL_LIKE.test(src)) { showMissing(img, src); return; }
          img.onerror = () => showMissing(img, src);
          delete img.dataset.src;
          img.src = src;
        });
        return;
      }
      // The page may have given the image another source in the meantime.
      imgs.forEach(img => { if (srcOf(img) === src) setUri(img, uri); });
    }));
    return failed;
  }

  const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  const IMG = /(<img class="latex-img" src=")([^"]*)("[^>]*>)/g;

  async function embedInHtml(html, options) {
    const uris = new Map();
    for (const m of html.matchAll(IMG)) if (m[2] && !isData(m[2])) uris.set(m[2], null);
    await Promise.all([...uris.keys()].map(async (src) => {
      try { uris.set(src, await imageUri(unesc(src), options)); }
      catch (error) { report(options, unesc(src), error); }
    }));
    return html.replace(IMG, (m, before, src, after) =>
      uris.get(src) ? before + uris.get(src) + after.replace(' loading="lazy"', '')
        : !src || isData(src) || URL_LIKE.test(unesc(src)) ? m : placeholder(unesc(src), (/style="([^"]*)"/.exec(after) || [])[1]));
  }

  // ── How large a picture is before it is drawn ──
  // In CSS pixels, as pdfLaTeX counts: a PDF by its CropBox, a bitmap by the
  // resolution it names, or 72 dots per inch. null when the file doesn't say.
  // `begun`: only its beginning is there.
  async function imageSize(bytes, begun) {
    const at = (i) => (bytes[i] << 8) | bytes[i + 1], long = (i) => at(i) * 65536 + at(i + 2);
    const latin = (b) => { let t = ''; for (let i = 0; i < b.length; i += 0x8000) t += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return t; };
    const sized = (w, h, x, y) => (w > 0 && h > 0 ? { w: w * 96 / (x || 72), h: h * 96 / (y || x || 72) } : null);
    if (bytes[0] === 0x89 && bytes[1] === 0x50) {
      let x = 0, y = 0, known = !begun;
      for (let i = 8; i + 12 < bytes.length;) {
        const type = latin(bytes.subarray(i + 4, i + 8));
        if (type === 'pHYs' && bytes[i + 16] === 1) { x = Math.round(long(i + 8) * 0.0254); y = Math.round(long(i + 12) * 0.0254); }
        if (type === 'IDAT') { known = true; break; }
        i += 12 + long(i);
      }
      return known ? sized(long(16), long(20), x, y) : null;
    }
    if (bytes[0] === 0xff && bytes[1] === 0xd8) {
      let x = 0, y = 0;
      for (let i = 2; i + 9 < bytes.length;) {
        if (bytes[i] !== 0xff) { i++; continue; }
        const m = bytes[i + 1];
        if (m === 0xff || (m >= 0xd0 && m <= 0xd9)) { i += m === 0xff ? 1 : 2; continue; }
        if (m === 0xe0 && latin(bytes.subarray(i + 4, i + 8)) === 'JFIF') { const k = { 1: 1, 2: 2.54 }[bytes[i + 11]]; if (k) { x = at(i + 12) * k; y = at(i + 14) * k; } }
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return sized(at(i + 7), at(i + 5), x, y);
        i += 2 + at(i + 2);
      }
      return null;
    }
    if (bytes[0] === 0x47 && bytes[1] === 0x49) return sized(bytes[6] | (bytes[7] << 8), bytes[8] | (bytes[9] << 8));
    if (bytes[0] === 0x25 && bytes[1] === 0x50) {
      const text = latin(bytes);
      const box = (t) => {
        const num = '\\s*(-?[\\d.]+)', find = (name) => new RegExp(`/${name}\\s*\\[${num}${num}${num}${num}`).exec(t), m = find('CropBox') || find('MediaBox');
        if (!m) return null;
        const w = Math.abs(m[3] - m[1]), h = Math.abs(m[4] - m[2]);
        return /\/Rotate\s+-?(?:90|270)\b/.test(t) ? sized(h, w) : sized(w, h);
      };
      const got = box(text);
      if (got) return got;
      // The page is in a compressed part of the file.
      for (const m of text.matchAll(/\/Type\s*\/ObjStm\b[^]{0,400}?stream\r?\n/g)) {
        const from = m.index + m[0].length, to = text.indexOf('endstream', from);
        if (to < 0) break;
        const inner = new DecompressionStream('deflate'), out = inner.readable.getReader(), pen = inner.writable.getWriter();
        pen.write(bytes.slice(from, to)).catch(() => {});
        pen.close().catch(() => {});
        // Bytes after the end of the data are an error, but what came before
        // them is good.
        let plain = '';
        try { for (let part; !(part = await out.read()).done;) plain += latin(part.value); } catch (_) { /* its end */ }
        const size = plain && box(plain);
        if (size) return size;
      }
      return null;
    }
    const svg = /<svg\b[^>]*>/.exec(latin(bytes.subarray(0, 6000)));
    if (svg) {
      const view = /viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(svg[0]);
      const side = (k) => { const m = new RegExp(`\\s${k}\\s*=\\s*["']([\\d.]+)(px|pt|in|cm|mm)?["']`).exec(svg[0]); return m ? m[1] * { px: 1, pt: 4 / 3, in: 96, cm: 37.795, mm: 3.7795 }[m[2] || 'px'] : 0; };
      const w = side('width'), h = side('height');
      if (w && h) return { w, h };
      if (view) return { w: +view[1], h: +view[2] };
    }
    return null;
  }
  // Writes the size of each picture into its tag, so that a page can be laid
  // out before the pictures are drawn. `wait`: at most so many milliseconds;
  // the promise is fulfilled with { html, rest }, rest being a promise of the
  // same with those that took longer, or null.
  async function sizeInHtml(html, options, wait) {
    const sizes = new Map();
    for (const m of html.matchAll(IMG)) if (m[2] && !isData(m[2])) sizes.set(m[2], undefined);
    if (!sizes.size) return { html, rest: null };
    const all = Promise.all([...sizes.keys()].map(async (src) => {
      let size = null;
      try { size = await imageSize((await readFile(unesc(src), options)).bytes); } catch (_) { /* shown as missing later */ }
      sizes.set(src, size);
    }));
    const write = () => html.replace(IMG, (m, before, src, after) => {
      const size = sizes.get(src);
      if (!size) return m;
      const scale = /data-scale="([\d.]+)"/.exec(after);
      let tail = after.replace(/ (?:width|height)="[\d.]+"/g, '').replace(/>$/, ` width="${+size.w.toFixed(1)}" height="${+size.h.toFixed(1)}">`);
      if (scale) tail = tail.replace(/width:[\d.]+%/, `width:${+(size.w * scale[1]).toFixed(1)}px`);
      else tail = tail.replace(/style="(height:[^";]+)"/, 'style="$1;width:auto"');
      return before + src + tail;
    });
    if (wait) await Promise.race([all, new Promise(done => setTimeout(done, wait))]); else await all;
    const open = [...sizes.values()].includes(undefined);
    return { html: write(), rest: open ? all.then(() => ({ html: write(), rest: null })) : null };
  }

  // The same for pictures on a page: each gets its size as soon as it is known,
  // in the order of the text, and onsize(images) is told. A few at a time, so
  // that the first figures don't wait for the last ones.
  // Its shape is that of the file, as in TeX: the pixels it is drawn with are
  // whole numbers, and a line may break elsewhere for less than one.
  const keepShape = (img, w, h) => { if (w > 0 && h > 0) img.style.aspectRatio = `${+(w / h).toFixed(5)}`; };
  function setSize(img, size) {
    const was = img.outerHTML, w = +size.w.toFixed(1), h = +size.h.toFixed(1);
    img.setAttribute('width', w);
    img.setAttribute('height', h);
    keepShape(img, size.w, size.h);
    if (img.dataset.scale && /%$/.test(img.style.width)) img.style.width = `${+(size.w * img.dataset.scale).toFixed(1)}px`;
    else if (img.style.height && !img.style.width) img.style.width = 'auto';
    if (img.classList.contains('hatex-waiting')) img.src = blankOf(w, h);
    return img.outerHTML !== was;
  }
  // The pictures that are still to be read, each with an empty one of its size
  // in its place, and class hatex-waiting.
  function holdImages(root, options) {
    const all = [...root.querySelectorAll('img.latex-img')];
    all.forEach(i => keepShape(i, i.getAttribute('width'), i.getAttribute('height')));
    const imgs = all.filter(i => srcOf(i) && !isData(srcOf(i)) && !fromCache(i, options));
    imgs.forEach(img => {
      img.dataset.src = srcOf(img);
      const w = img.getAttribute('width') || 320, h = img.getAttribute('height') || 180;
      keepShape(img, w, h);
      img.src = blankOf(w, h);
      img.classList.add('hatex-waiting');
    });
    return imgs;
  }
  const blankOf = (w, h) => `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'/%3E`;
  async function sizeInElement(root, options, onsize) {
    const jobs = new Map();
    root.querySelectorAll('img.latex-img').forEach(img => { const src = srcOf(img); if (src && !isData(src)) jobs.set(src, [...(jobs.get(src) || []), img]); });
    const queue = [...jobs];
    const next = async () => {
      for (let job; (job = queue.shift());) {
        const [src, imgs] = job;
        let size = null;
        try { size = await imageSize((await readFile(src, options)).bytes); } catch (_) { /* shown as missing later */ }
        if (!size) continue;
        imgs.forEach(img => setSize(img, size));
        if (onsize) onsize(imgs);
      }
    };
    await Promise.all([next(), next(), next(), next()]);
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
    if (!home) throw hx.fail('not-found', 'HaTeX.standalone: pass `hatexBase`, the folder with hatex.js and hatex.css');
    // These come from the library's own folder, not from the document's.
    const lib = { read: o.read, onError: o.onError };
    const need = (path) => readText(path, lib).catch(error => {
      throw hx.fail('not-found', `HaTeX.standalone: can't read ${path}: ${error.message}`, error);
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
${tikzFonts ? `<style data-hatex-tikz-fonts>${tikzFonts}</style>\n` : ''}<style>${css.replace(/@font-face\s*\{[^}]*url\("fonts\/[^}]*\}\n?/g, '')}</style>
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

  hx.embed = { imageSize, blankOf, sizeInHtml, sizeInElement, setSize, sizesFor, holdImages, isSame, readFile, forget, fromCache, embedInElement, embedInHtml, mapImages, srcOf, readText, readBytes, toBytes, unesc, standalone };
})();
