// HaTeX.create({ workdir }) → a paper: LaTeX in, HTML out, with every file the
// source names (\input, \includegraphics, .bib, saved TikZ pictures) read
// from the working directory: a folder in Node, a URL in a browser.
// HaTeX.open(file) → the same for a paper in one file (src/archive.js), with
// its files at hand: a main file, meta data, and pack() to write it again.
//
// hx.createPaper(options, api), hx.openPaper(source, options, api)
// api: { parse, enhance, standalone, lint, selfUrl, version } from the runtime.
(function () {
  'use strict';

  const inBrowser = typeof document !== 'undefined';
  const KATEX = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/';

  const isTexName = (s) => /^[^\n\\{}$%]+\.tex$/i.test(s.trim());
  const isUrlOrRoot = (p) => /^(?:[a-z][a-z0-9+.-]+:|[/#])/i.test(p);

  const { slash, argOf } = hx;
  const warn = (options, what, error) => hx.report(options, what, error);

  // ── KaTeX and the stylesheets, when the page hasn't loaded them ──
  const loading = new Map(); // url → promise, shared by all papers
  function load(url, make) {
    if (!loading.has(url)) {
      loading.set(url, new Promise((resolve, reject) => {
        const el = make(url);
        el.onload = resolve;
        el.onerror = () => { loading.delete(url); el.remove(); reject(new Error(`can't load ${url}`)); };
        // First in <head>, so that the page's own styles still win.
        document.head.prepend(el);
      }));
    }
    return loading.get(url);
  }
  const loadScript = (url) => load(url, src => Object.assign(document.createElement('script'), { src }));
  const loadStyle = (url) => load(url, href => Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));

  function hasStyle(className, test) {
    const probe = document.createElement('div');
    probe.className = className;
    probe.style.display = 'none';
    document.documentElement.appendChild(probe);
    const found = test(getComputedStyle(probe));
    probe.remove();
    return found;
  }

  // KaTeX as installed next to the project, or next to HaTeX. Node only.
  function nodeKatex(selfUrl) {
    const { createRequire } = process.getBuiltinModule('node:module');
    for (const from of [process.cwd() + '/', selfUrl]) {
      try {
        const require = createRequire(from);
        return { katex: require('katex'), css: require.resolve('katex').replace(/[^/\\]*$/, 'katex.min.css') };
      } catch (_) {}
    }
    return null;
  }

  // ── What a source says about itself ──
  // LaTeX → the words, with formulas as $…$. `first`: only the first paragraph.
  function plainText(tex, first) {
    const own = window.katex;
    window.katex = { renderToString: (t) => `<i>\u0003${t.replace(/&/g, '&amp;').replace(/</g, '&lt;')}\u0003</i>` };
    let html;
    try { html = hx.parseLatex(tex); } catch (_) { return ''; } finally { window.katex = own; }
    html = html.replace(/<(style|script|svg)\b[\s\S]*?<\/\1>/g, ' ').replace(/<sup class="latex-fn[\s\S]*?<\/sup>/g, '').split('<div class="latex-footnotes')[0];
    const words = (h) => hx.embed.unesc(h.replace(/<\/?(?:strong|em|b|i|code|sup|sub|span|a|u|mark)\b[^>]*>/g, '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' '))
      .replace(/\s+/g, ' ').replace(/ (?=[.,;:!?)\]])/g, '').replace(/\u0003([^\u0003]*)\u0003/g, (m, t) => `$${t.trim()}$`).trim();
    if (!first) return words(html);
    return [...html.matchAll(/<p[ >][\s\S]*?<\/p>/g)].map(m => words(m[0])).find(t => t.length > 20) || '';
  }

  // Front matter ("% ---" lines), then \title and the abstract, then item.json.
  function metaOf(raw, item) {
    const meta = {};
    const source = hx.expand(raw);
    const clean = (t) => t.replace(/%[^\n]*\n/g, '\n').replace(/\\(?:thanks|footnote|vspace\*?|label)\s*\{[^{}]*\}/g, '').replace(/\\\\(?:\[[^\]]*\])?|\\(?:newline|centering|bf|large|Large|LARGE)(?![a-zA-Z])|~/g, ' ').replace(/\s+/g, ' ').trim();
    const title = clean(argOf(source, 'title|icmltitle|aistatstitle'));
    if (title) meta.title = plainText(title);
    const m = hx.mask(source);
    const abs = /\\begin\s*\{abstract\}([\s\S]*?)\\end\s*\{abstract\}/.exec(m);
    const abstract = abs ? source.slice(abs.index + abs[0].indexOf('}') + 1, abs.index + abs[0].lastIndexOf('\\end')) : argOf(source, 'abstract');
    if (abstract) meta.abstract = plainText(abstract);
    for (const [k, v] of Object.entries(item || {})) if (!['item', 'main', 'sizes'].includes(k)) meta[k] = v;
    const front = /^%[ \t]*---[ \t]*\n((?:%.*\n)*?)%[ \t]*---/.exec(source.replace(/\r\n?/g, '\n'));
    if (front) {
      for (const l of front[1].split('\n')) {
        const kv = /^%[ \t]*([\w-]+)[ \t]*:[ \t]*(.*?)[ \t]*$/.exec(l);
        if (kv && kv[2]) meta[kv[1]] = kv[2].replace(/^(["'])(.*)\1$/, '$2');
      }
    }
    if (!meta.excerpt) {
      const text = meta.abstract || plainText(source, true);
      if (text) meta.excerpt = text.length > 240 ? text.slice(0, 240).replace(/\$[^$]*$/, (t, at, all) => ((all.match(/\$/g) || []).length % 2 ? '' : t)).replace(/\s+\S*$/, (t, at) => (at > 120 ? '' : t)) + '…' : text;
    }
    meta.slides = /\\documentclass\s*(?:\[[^\]]*\])?\s*\{beamer\}/.test(m);
    return meta;
  }

  // A paper over some files. `store` is where they are:
  //   { load(path) → Promise<text>, bytes(path) → Promise, onPage(path), text?: Map, names?() }
  function makePaper(defaults, store, api) {
    // Files a source names, read once: path → text, or null when missing.
    const files = new Map();
    const errors = new Map();
    const names = new Map(); // text handed out by `read` → its file name

    async function readFresh(path) {
      let text;
      try { text = await store.load(path); }
      catch (error) { throw hx.fail('not-found', `HaTeX: can't read ${path}${store.where ? ` in ${store.where}` : ''}: ${error.message}`, error); }
      names.set(text, path);
      return text;
    }

    // The document with the files it names, from what is loaded so far.
    // `wanted` collects those that aren't; an empty set means it is done.
    function assemble(source, file, options, wanted, onProblem) {
      return hx.assemble(source, file, Object.assign({}, defaults, options), {
        get: (path) => {
          const text = store.text ? store.lookup(path) : files.get(path);
          if (text === undefined) wanted.add(path);
          return text;
        },
        names: store.text ? [...store.text.keys()] : null,
        why: (path) => (errors.get(path) || { message: 'not in the paper' }).message,
      }, onProblem);
    }

    async function gather(latex, options) {
      let source = latex == null && store.main ? store.lookup(store.main) : String(latex == null ? '' : latex);
      let file = latex == null ? store.main : null;
      if (isTexName(source)) source = await readFresh((file = source.trim()));
      file = file || names.get(source) || null;
      for (;;) {
        const wanted = new Set();
        let problems = [];
        const got = assemble(source, file, options, wanted, (what, error) => problems.push([what, error]));
        if (!wanted.size) {
          problems.forEach(([what, error]) => warn(got.o, what, error));
          return got;
        }
        await Promise.all([...wanted].map(path => store.load(path).then(
          text => files.set(path, text), error => { errors.set(path, error); files.set(path, null); })));
      }
    }

    // ── Figures ──
    // LaTeX looks for a figure in the folders of \graphicspath and adds the
    // extension itself. `read` does the same for the paths in the HTML.
    let candidates = hx.figureNames('');
    const lookIn = (source) => { candidates = hx.figureNames(source); };
    const found = new Map(); // path as written → name of the file
    async function readAsset(path, onsize) {
      if (defaults.read) {
        const got = await defaults.read(path, onsize);
        if (got != null) return got;
      }
      if (isUrlOrRoot(path)) return null;
      if (found.has(path)) return store.bytes(found.get(path), onsize);
      let first = null;
      for (const name of store.names ? await store.pick(candidates(path)) : candidates(path)) {
        try {
          const bytes = await store.bytes(name, onsize);
          found.set(path, name);
          return bytes;
        } catch (error) { first = first || error; }
      }
      throw first || new Error('not in the paper');
    }
    // On a page image paths may carry the workdir.
    const readOnPage = (path, onsize) => readAsset(store.prefix && path.startsWith(store.prefix) ? path.slice(store.prefix.length) : path, onsize);

    function toHtml(got) {
      lookIn(got.source);
      return hx.finish(Object.assign({}, got, { o: Object.assign({}, got.o, { sizes: store.sizes }) }));
    }

    async function needKatex(o) {
      if (window.katex) return;
      if (!inBrowser) {
        const found = nodeKatex(api.selfUrl);
        if (found) window.katex = found.katex;
        else warn(o, 'formulas are left as source', new Error('KaTeX is not installed (npm install katex)'));
      } else if (o.katexBase !== null) {
        await loadScript((o.katexBase || KATEX) + 'katex.min.js').catch(error => warn(o, 'formulas are left as source', error));
      }
    }

    async function needStyles(o) {
      const jobs = [];
      if (o.katexBase !== null && !hasStyle('katex', s => s.fontFamily.includes('KaTeX_Main'))) jobs.push((o.katexBase || KATEX) + 'katex.min.css');
      if (!hasStyle('hatex', s => s.getPropertyValue('--hatex-css').trim())) {
        jobs.push((o.hatexBase != null ? o.hatexBase : api.selfUrl.replace(/[?#].*$/, '').replace(/[^/]*$/, '')) + 'hatex.css?v=' + api.version);
      }
      await Promise.all(jobs.map(url => loadStyle(url).catch(error => warn(o, 'a stylesheet is missing', error))));
    }

    // LaTeX (or the name of a .tex file) → HTML with the images inside.
    async function parse(latex, options) {
      const [got] = await Promise.all([gather(latex, options), needKatex(Object.assign({}, defaults, options))]);
      let html = toHtml(got);
      if (got.o.embedImages !== false) html = await hx.embed.embedInHtml(html, { read: readAsset, onError: got.o.onError, own: true });
      return inBrowser ? hx.embed.mapImages(html, store.onPage) : html;
    }

    // Straight onto the page. When calls overlap, the last one wins.
    const latest = new WeakMap();
    async function render(target, latex, options) {
      const root = typeof target === 'string' ? document.querySelector(target) : target;
      if (!root) throw hx.fail('no-target', `HaTeX: no element matches ${target}`);
      const turn = (latest.get(root) || 0) + 1;
      latest.set(root, turn);
      const early = Object.assign({}, defaults, options);
      const [got] = await Promise.all([gather(latex, options), needKatex(early), needStyles(early)]);
      if (latest.get(root) !== turn) return root;
      root.innerHTML = hx.embed.mapImages(toHtml(got), store.onPage);
      return api.enhance(root, pageOptions(got.o));
    }
    // The page that the class and the styles of a source ask for (src/layout.js).
    const styleOf = (name) => {
      for (const file of [name + '.sty', name + '.cls']) {
        if (!store.text) { if (files.get(file)) return files.get(file); continue; }
        const own = store.lookup(file) || [...store.text].filter(([n]) => n.endsWith('/' + file)).map(([, t]) => t)[0];
        if (own) return own;
      }
      return undefined;
    };
    // On printed pages, the text first and the figures as they come: a view, at
    // once (src/lazy.js). options.html: to show in place of the source's own.
    function pages(target, latex, options) {
      const box = typeof target === 'string' ? document.querySelector(target) : target;
      if (!box) throw hx.fail('no-target', `HaTeX: no element matches ${target}`);
      const o = pageOptions(options);
      const content = Promise.all([gather(latex, options), needKatex(o), needStyles(o)]).then(([got]) => {
        const html = hx.embed.mapImages(o.html === undefined ? toHtml(got) : o.html, store.onPage);
        return { html, page: hx.pageSetup(got.source, { style: styleOf, columns: html.includes('hatex-twocolumn') ? 2 : 1 }), enhance: api.enhance, files: { read: o.read, own: true, onError: o.onError } };
      });
      return hx.viewPages(box, content, o);
    }
    function pageOptions(options) {
      const o = Object.assign({}, defaults, options);
      const tikz = o.tikzSvgBase === undefined ? 'tikz/' : o.tikzSvgBase;
      return Object.assign(o, { base: undefined, read: readOnPage, own: true },
        store.names ? { tikzSvgBase: null, tikzRead: tikz === null ? undefined : readTikz } : { tikzSvgBase: tikz === null ? null : store.onPage(tikz) });
    }
    const readTikz = (hash) => store.pick([`tikz/${hash}.svg`]).then(([name]) => (name ? store.bytes(name).then(b => new TextDecoder().decode(b)) : null));

    // LaTeX → one HTML file with everything inside.
    async function standalone(latex, options) {
      const [got] = await Promise.all([gather(latex, options), needKatex(Object.assign({}, defaults, options))]);
      const { source, o } = got;
      lookIn(source);
      if (!o.katexCss && !inBrowser) {
        const found = nodeKatex(api.selfUrl);
        if (found) o.katexCss = found.css;
      }
      if (!o.title) o.title = metaOf(source, store.item).title;
      return api.standalone(source, Object.assign(o, { base: '', read: async (path) => (isUrlOrRoot(path) ? (defaults.read ? defaults.read(path) : null) : readAsset(path)) }));
    }

    // Problems, with the file and line each one is in.
    async function lint(latex, options) {
      const { source, lines, o } = await gather(latex, options);
      const problems = api.lint(source, Object.assign({}, options, { bib: o.bib, bbl: o.bbl }));
      if (store.names) {
        lookIn(source);
        for (const { path, line } of hx.referencedImages(source)) {
          if (!path.includes('#') && !(await store.pick(candidates(path))).length) problems.push({ line, severity: 'warning', message: `Figure "${path}" is not in the paper` });
        }
        problems.sort((a, b) => a.line - b.line);
      }
      return problems.map(p => { const { file, line } = lines[p.line - 1] || p; return Object.assign({}, p, { file, line }); });
    }

    return { paper: { read: readFresh, parse, render, pages, standalone, lint }, styleOf, assemble, toHtml, pageOptions, readAsset, found, forget: () => { hx.embed.forget(readAsset); hx.embed.forget(readOnPage); } };
  }

  function librariesOf(defaults) {
    if (defaults.katex) window.katex = defaults.katex;
    if (defaults.Prism) window.Prism = defaults.Prism;
  }

  function createPaper(settings, api) {
    const defaults = Object.assign({}, typeof settings === 'string' ? { workdir: settings } : settings);
    let workdir = String(defaults.workdir || '');
    if (workdir && !/[/\\]$/.test(workdir)) workdir += '/';
    librariesOf(defaults);
    const { paper } = makePaper(defaults, {
      where: workdir,
      prefix: workdir,
      onPage: (path) => (!workdir || !path || isUrlOrRoot(path) ? path : workdir + path),
      bytes: (path, onsize) => hx.embed.readBytes(path, { base: workdir }, onsize),
      load: async (path) => {
        const text = await hx.embed.readText(path, { base: workdir, read: defaults.read });
        // Some servers answer a missing file with their front page.
        if (/^\s*<(?:!doctype html|html)/i.test(text)) throw new Error('got an HTML page instead');
        return text;
      },
    }, api);
    return Object.assign({ workdir }, paper);
  }

  // ── A paper in one file ──
  async function openPaper(source, options, api) {
    const defaults = Object.assign({}, options);
    librariesOf(defaults);
    const archive = await hx.archive.open(source, defaults);
    const added = new Map(); // assets written since, name → bytes
    const removed = new Set();
    const { text, item } = archive;
    const names = async () => {
      const all = new Set((await archive.names()).filter(n => !removed.has(n)));
      for (const n of [...text.keys(), ...added.keys()]) all.add(n);
      all.delete('item.json');
      return [...all].sort();
    };
    const lookup = (path) => {
      if (text.has(path)) return text.get(path);
      const low = path.toLowerCase();
      for (const [n, t] of text) if (n.toLowerCase() === low) return t;
      return null;
    };
    const bytes = async (name) => {
      if (added.has(name)) return added.get(name);
      if (text.has(name)) return new TextEncoder().encode(text.get(name));
      const got = removed.has(name) ? null : await archive.read(name);
      if (!got) throw new Error('not in the paper');
      return got;
    };
    const store = {
      main: archive.main, text, item, lookup, names, bytes,
      sizes: item.sizes || {},
      onPage: (path) => path,
      load: async (path) => { const t = lookup(slash(path)); if (t === null) throw new Error('not in the paper'); return t; },
      pick: async (paths) => {
        const all = await names();
        const low = new Map(all.map(n => [n.toLowerCase(), n]));
        return paths.map(p => (all.includes(p) ? p : low.get(p.toLowerCase()))).filter(Boolean);
      },
    };
    const { paper, styleOf, assemble, toHtml, pageOptions, readAsset, found, forget } = makePaper(defaults, store, api);
    const now = (opts, onProblem) => assemble(lookup(store.main) || '', store.main, opts, new Set(), onProblem || (() => {}));

    return Object.assign(paper, {
      main: archive.main,
      head: archive.head,
      files: names,
      text: (name) => lookup(name || store.main),
      bytes,
      asset: readAsset,
      meta: () => metaOf(now().source, item),
      // Without waiting: the text is here already. For editors.
      source: (opts) => now(opts).source,
      pageSetup: (opts) => hx.pageSetup(now(opts).source, { style: styleOf, ...opts }),
      html: (opts) => toHtml(now(opts)),
      // The size of every figure, written into the HTML (sizeInHtml), or into
      // an element while it is on the page (sizeInElement).
      measure: (target, then) => (typeof target === 'string' ? hx.embed.sizeInHtml(target, { read: readAsset }, then) : hx.embed.sizeInElement(target, { read: readAsset }, then)),
      enhance: (root, opts) => api.enhance(root, pageOptions(opts)),
      write(name, content) {
        const path = slash(name);
        found.clear();
        removed.delete(path);
        if (typeof content === 'string' && hx.archive.isText(path)) text.set(path, content);
        else {
          forget();
          added.set(path, typeof content === 'string' ? new TextEncoder().encode(content) : content);
          delete store.sizes[path];
        }
      },
      remove(name) {
        found.clear();
        forget();
        text.delete(name); added.delete(name); removed.add(name);
      },
      // The paper as an item: { bytes, head }.
      async pack() {
        const all = new Map();
        for (const n of await names()) all.set(n, text.has(n) ? text.get(n) : await bytes(n));
        const meta = Object.fromEntries(Object.entries(item).filter(([k]) => !['item', 'main', 'sizes'].includes(k)));
        return hx.archive.pack(all, { main: store.main, meta });
      },
    });
  }

  hx.createPaper = createPaper;
  hx.openPaper = openPaper;
  hx.metaOf = metaOf;
})();
