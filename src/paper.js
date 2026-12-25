// HaTeX.create({ workdir }) → a paper: LaTeX in, HTML out, with every file the
// source names (\input, \includegraphics, .bib, saved TikZ pictures) read
// from the working directory: a folder in Node, a URL in a browser.
//
// hx.createPaper(options, api) → { workdir, read, parse, render, standalone, lint }
// api: { parse, enhance, standalone, lint, selfUrl, version } from the runtime.
(function () {
  'use strict';

  const inBrowser = typeof document !== 'undefined';
  const KATEX = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/';
  // \input of these is for pdfTeX; no paper ships the file.
  const TEX_OWN = /^glyphtounicode(?:\.tex)?$/;

  const isTexName = (s) => /^[^\n\\{}$%]+\.tex$/i.test(s.trim());
  const isUrlOrRoot = (p) => /^(?:[a-z][a-z0-9+.-]+:|[/#])/i.test(p);

  function warn(options, what, error) {
    if (options.onError) options.onError(what, error);
    else console.warn(`HaTeX: ${what}: ${error.message}`);
  }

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

  // ── \input ──
  // The source with its \input and \include files in place, as pieces that
  // remember where they came from: [{ text, file, line }].
  async function join(source, file, open, readFile) {
    let src = source.replace(/\r\n?/g, '\n');
    if (open.length) {
      const end = /\\endinput(?![a-zA-Z])/.exec(hx.mask(src));
      if (end) src = src.slice(0, end.index);
      src = src.replace(/\s+$/, '');
      // Its last comment must not swallow what follows the \input.
      if (/%.*$/.test(src)) src += '\n';
    }
    const jobs = [];
    const lineAt = (i) => src.slice(0, i).split('\n').length;
    const piece = (from, to) => ({ text: src.slice(from, to), file, line: lineAt(from) });
    let at = 0;
    for (const m of hx.mask(src).matchAll(/\\(?:input|include)(?![a-zA-Z])\s*(?:\{([^{}]*)\}|([^\s{}\\]+))/g)) {
      const name = (m[1] || m[2] || '').trim();
      if (!name || /[#\\]/.test(name)) continue; // inside a macro definition
      jobs.push([piece(at, m.index)]);
      at = m.index + m[0].length;
      if (TEX_OWN.test(name)) continue;
      const path = /\.[a-z]{2,5}$/i.test(name) ? name : name + '.tex';
      jobs.push(readFile(path, open).then(text => (text == null ? [] : join(text, path, [...open, path], readFile))));
    }
    jobs.push([piece(at, src.length)]);
    return (await Promise.all(jobs)).flat();
  }

  // Where each line of the joined source starts.
  function lineMap(pieces) {
    const lines = [];
    let fresh = true;
    for (const { text, file, line } of pieces) {
      if (!text) continue;
      text.split('\n').forEach((_, i) => {
        if (i || fresh) lines.push({ file, line: line + i });
      });
      fresh = false;
    }
    return lines;
  }

  function createPaper(settings, api) {
    const defaults = Object.assign({}, typeof settings === 'string' ? { workdir: settings } : settings);
    let workdir = String(defaults.workdir || '');
    if (workdir && !/[/\\]$/.test(workdir)) workdir += '/';
    if (defaults.katex) window.katex = defaults.katex;
    if (defaults.Prism) window.Prism = defaults.Prism;

    const { read } = defaults;
    const inWorkdir = (path) => (!workdir || !path || isUrlOrRoot(path) ? path : workdir + path);
    // On a page image paths carry the workdir; a custom `read` gets them as written.
    const readOnPage = read && ((path) => read(workdir && path.startsWith(workdir) ? path.slice(workdir.length) : path));

    async function readText(path) {
      const text = await hx.embed.readText(path, { base: workdir, read });
      // Some servers answer a missing file with their front page.
      if (/^\s*<(?:!doctype html|html)/i.test(text)) throw new Error('got an HTML page instead');
      return text;
    }

    // The files a source names are read once; `paper.read` always reads anew.
    const files = new Map();
    const remembered = (path) => {
      if (!files.has(path)) files.set(path, readText(path));
      return files.get(path);
    };
    const names = new Map(); // text handed out by `read` → its file name

    async function readFresh(path) {
      let text;
      try { text = await readText(path); }
      catch (error) { throw new Error(`HaTeX: can't read ${path}${workdir ? ` in ${workdir}` : ''}: ${error.message}`); }
      names.set(text, path);
      return text;
    }

    // Everything `parse` needs: the joined source and the bibliography.
    async function gather(latex, options) {
      const o = Object.assign({}, defaults, options);
      let source = String(latex == null ? '' : latex);
      if (isTexName(source)) source = await readFresh(source.trim());
      const file = names.get(source) || null;
      const readInput = (path, open) => {
        if (open.includes(path) || path === file) {
          warn(o, path, new Error('it includes itself, so it is left out here'));
          return Promise.resolve(null);
        }
        return remembered(path).catch(error => { warn(o, `${path} is left out`, error); return null; });
      };
      const pieces = await join(source, file, [], readInput);
      source = pieces.map(p => p.text).join('');
      await bibliography(source, file, o);
      return { source, lines: lineMap(pieces), o };
    }

    // `bib` and `bbl` may be file names. Without them, the .bib files that
    // the source names are read, or else the paper's .bbl, as arXiv ships it.
    async function bibliography(source, file, o) {
      for (const kind of ['bib', 'bbl']) {
        const given = o[kind];
        if (typeof given === 'string' && new RegExp(`^[^\\n@{}\\\\]+\\.${kind}$`).test(given.trim())) o[kind] = await remembered(given.trim());
      }
      if (o.bib || o.bbl) return;
      const wanted = [];
      for (const m of hx.mask(source).matchAll(/\\(?:bibliography|addbibresource)\s*(?:\[[^\]]*\])?\s*\{([^{}]*)\}/g)) {
        for (const name of m[1].split(',').map(s => s.trim()).filter(Boolean)) wanted.push(/\.bib$/i.test(name) ? name : name + '.bib');
      }
      if (!wanted.length) return;
      const missing = [];
      const texts = await Promise.all(wanted.map(path => remembered(path).catch(error => { missing.push([path, error]); return ''; })));
      if (texts.some(Boolean)) o.bib = texts.join('\n');
      else if (file) {
        const bbl = await remembered(file.replace(/\.tex$/i, '') + '.bbl').catch(() => '');
        if (bbl.includes('\\begin{thebibliography}')) { o.bbl = bbl; return; }
      }
      missing.forEach(([path, error]) => warn(o, `the bibliography ${path} is missing`, error));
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

    // LaTeX (or the name of a .tex file in the workdir) → HTML with the
    // images inside.
    async function parse(latex, options) {
      const [{ source, o }] = await Promise.all([gather(latex, options), needKatex(Object.assign({}, defaults, options))]);
      let html = api.parse(source, o);
      if (o.embedImages !== false) html = await hx.embed.embedInHtml(html, { base: workdir, read, onError: o.onError });
      return inBrowser ? hx.embed.mapImages(html, inWorkdir) : html;
    }

    // Straight onto the page. When calls overlap, the last one wins.
    const latest = new WeakMap();
    async function render(target, latex, options) {
      const root = typeof target === 'string' ? document.querySelector(target) : target;
      if (!root) throw new Error(`HaTeX: no element matches ${target}`);
      const turn = (latest.get(root) || 0) + 1;
      latest.set(root, turn);
      const early = Object.assign({}, defaults, options);
      const [{ source, o }] = await Promise.all([gather(latex, options), needKatex(early), needStyles(early)]);
      if (latest.get(root) !== turn) return root;
      root.innerHTML = hx.embed.mapImages(api.parse(source, o), inWorkdir);
      const tikz = o.tikzSvgBase === undefined ? 'tikz/' : o.tikzSvgBase;
      return api.enhance(root, Object.assign({}, o, {
        base: undefined, read: readOnPage, tikzSvgBase: tikz === null ? null : inWorkdir(tikz),
      }));
    }

    // LaTeX → one HTML file with everything inside.
    async function standalone(latex, options) {
      const [{ source, o }] = await Promise.all([gather(latex, options), needKatex(Object.assign({}, defaults, options))]);
      if (!o.katexCss && !inBrowser) {
        const found = nodeKatex(api.selfUrl);
        if (found) o.katexCss = found.css;
      }
      return api.standalone(source, Object.assign(o, { base: workdir }));
    }

    // Problems, with the file and line each one is in.
    async function lint(latex, options) {
      const { source, lines } = await gather(latex, options);
      return api.lint(source, options).map(p => Object.assign({}, p, lines[p.line - 1]));
    }

    return { workdir, read: readFresh, parse, render, standalone, lint };
  }

  hx.createPaper = createPaper;
})();
