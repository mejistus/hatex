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
  // \input of these is for pdfTeX; no paper ships the file.
  const TEX_OWN = /^glyphtounicode(?:\.tex)?$/;

  const isTexName = (s) => /^[^\n\\{}$%]+\.tex$/i.test(s.trim());
  const isUrlOrRoot = (p) => /^(?:[a-z][a-z0-9+.-]+:|[/#])/i.test(p);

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

  // ── \input ──
  const FILE_COMMANDS = new RegExp([
    /\\(input|include|subfile|subfileinclude)(?![a-zA-Z])\s*(?:\{([^{}]*)\}|([^\s{}\\]+))/,
    /\\(import|subimport|includefrom|subincludefrom|inputfrom|subinputfrom)\*?\s*\{([^{}]*)\}\s*\{([^{}]*)\}/,
    /\\(lstinputlisting|verbatiminput|inputminted)\s*(\[[^\]]*\])?\s*(?:\{([^{}]*)\})\s*(?:\{([^{}]*)\})?/,
    /\\(usepackage|RequirePackage)\s*(?:\[[^\]]*\])?\s*\{([^{}]*)\}/,
  ].map(r => r.source).join('|'), 'g');
  // Style files that lay out the page: HaTeX has its own way of doing that.
  const LAYOUT_STYLE = /^(?:neurips|nips|iclr|icml|cvpr|iccv|eccv|wacv|acl|emnlp|naacl|coling|aaai|ijcai|colm|corl|aistats|uai|jmlr|tmlr|interspeech|spconf|icassp|miccai|llncs|splncs|acmart|ieee|conference|natbib|fancyhdr|algorithm|algpseudo|times|subfig|subcaption|booktabs|multirow|hyperref|cleveref|caption|titlesec|geometry|microtype|xcolor|enumitem|tcolorbox|graphicx|ams|math(?:tools|rsfs)|bbm|bm|arxiv|preprint)/i;
  const slash = (p) => p.replace(/\\/g, '/').split('/').reduce((out, part) => {
    if (part === '..' && out.length && out[out.length - 1] !== '..') out.pop();
    else if (part !== '.' && (part || !out.length)) out.push(part);
    return out;
  }, []).join('/');
  const folderOf = (p) => (p || '').replace(/[^/]*$/, '');

  // The definitions in a paper's own style file.
  function definitionsOf(sty) {
    const src = sty.replace(/\r\n?/g, '\n').replace(/\\make@?at(?:letter|other)/g, '');
    const m = hx.mask(src);
    const out = [];
    const group = (i) => {
      while (/\s/.test(m[i] || '')) i++;
      if (m[i] !== '{') return -1;
      for (let depth = 0; i < m.length; i++) {
        if (m[i] === '\\') i++;
        else if (m[i] === '{') depth++;
        else if (m[i] === '}' && --depth === 0) return i + 1;
      }
      return -1;
    };
    const re = /\\(newcommand|renewcommand|providecommand|DeclareRobustCommand|DeclareMathOperator|def|newtheorem|definecolor|colorlet|DeclarePairedDelimiter)\*?(?![a-zA-Z@])/g;
    for (let x; (x = re.exec(m));) {
      let i = re.lastIndex;
      const groups = { definecolor: 3, DeclarePairedDelimiter: 2 }[x[1]] || (x[1] === 'def' ? 1 : 2);
      let n = 0;
      const name = /^\s*\\[a-zA-Z@]+/.exec(m.slice(i));
      if (name) { i += name[0].length; if (x[1] !== 'def') n++; }
      if (x[1] === 'def') i += /^[^{]*/.exec(m.slice(i))[0].length;
      while (n < groups && i > 0) {
        const opt = /^\s*\[[^\]]*\]/.exec(m.slice(i));
        if (opt) { i += opt[0].length; continue; }
        i = group(i); n++;
      }
      if (i < 0) continue;
      const text = src.slice(x.index, i);
      re.lastIndex = i;
      if (!/\\[a-zA-Z]*@/.test(text)) out.push(text.replace(/%[^\n]*\n\s*/g, '').replace(/\n+/g, ' '));
    }
    return out.join(' ');
  }

  // The source with its \input files in place, as pieces that remember where
  // they came from: [{ text, file, line }]. `get(path, from)` gives a file's
  // text, null if there is none, or undefined if it isn't loaded yet.
  function join(source, file, open, get, onCycle) {
    let src = source.replace(/\r\n?/g, '\n');
    if (open.length) {
      const doc = /\\begin\s*\{document\}([\s\S]*?)\\end\s*\{document\}/.exec(hx.mask(src));
      if (doc) { // a \subfile: only its body, on its own lines
        const from = doc.index + doc[0].indexOf('}') + 1;
        src = src.slice(0, from).replace(/[^\n]/g, '') + src.slice(from, doc.index + doc[0].length - doc[0].length + doc[0].lastIndexOf('\\end'));
      }
      const end = /\\endinput(?![a-zA-Z])/.exec(hx.mask(src));
      if (end) src = src.slice(0, end.index);
      src = src.replace(/\s+$/, '');
      // Its last comment must not swallow what follows the \input.
      if (/%.*$/.test(src)) src += '\n';
    }
    const lineAt = (i) => src.slice(0, i).split('\n').length;
    const piece = (from, to) => ({ text: src.slice(from, to), file, line: lineAt(from) });
    const out = [];
    let at = 0;
    const replace = (m, pieces) => {
      out.push(piece(at, m.index), ...pieces);
      at = m.index + m[0].length;
    };
    for (const m of hx.mask(src).matchAll(FILE_COMMANDS)) {
      const line = lineAt(m.index);
      if (m[1] || m[4]) {
        const name = (m[1] ? m[2] || m[3] || '' : `${m[5]}/${m[6]}`).trim().replace(/^"(.*)"$/, '$1');
        if (!name || /[#\\@]/.test(name)) continue; // inside a macro definition
        if (TEX_OWN.test(name)) { replace(m, []); continue; }
        const path = slash(/\.[a-z]{2,5}$/i.test(name) ? name : name + '.tex');
        if (open.includes(path) || (open.length && path === open[0])) { onCycle(path); replace(m, []); continue; }
        const text = get(path, file);
        replace(m, text == null ? [] : join(text, path, [...(open.length ? open : [file]), path], get, onCycle));
      } else if (m[7]) {
        const minted = m[7] === 'inputminted';
        const path = (minted ? m[10] : m[9] || '').trim();
        if (!path || /[#\\]/.test(path)) continue;
        const text = get(slash(path), file);
        if (text == null) { replace(m, []); continue; }
        const [open_, close] = minted ? [`\\begin{minted}{${m[9]}}`, '\\end{minted}']
          : m[7] === 'verbatiminput' ? ['\\begin{verbatim}', '\\end{verbatim}']
            : [`\\begin{lstlisting}${src.slice(m.index, m.index + m[0].length).match(/\[[^\]]*\]/) || ''}`, '\\end{lstlisting}'];
        replace(m, [{ text: `${open_}\n${text.replace(/\s+$/, '')}\n${close}`, file, line, still: true }]);
      } else {
        const own = m[12].split(',').map(n => n.trim()).filter(n => n && !/[#\\]/.test(n) && !LAYOUT_STYLE.test(n));
        const defs = own.map(n => get(n + '.sty', file, true)).filter(Boolean).map(definitionsOf).filter(Boolean);
        if (defs.length) {
          out.push(piece(at, m.index), { text: defs.join(' '), file, line, still: true });
          at = m.index;
        }
      }
    }
    out.push(piece(at, src.length));
    return out;
  }

  // The file and line of each line of the joined source. An \input at the
  // start of a line gives that line to its file, `within` the one it is in.
  function lineMap(pieces) {
    const lines = [];
    let fresh = true, blank = true;
    for (const { text, file, line, still } of pieces) {
      if (!text) continue;
      text.split('\n').forEach((part, i) => {
        if (i || fresh) lines.push({ file, line: still ? line : line + i });
        else if (blank && file !== lines[lines.length - 1].file) lines.push({ file, line, within: lines.pop() });
        blank = (i || fresh || blank) && !part.trim();
      });
      fresh = false;
    }
    return lines;
  }

  // The lines of the main file that each joined line belongs to: text from
  // an \input file counts as the line of the \input.
  // For any other file (`linesOf`) only its own lines count.
  function mainLines(lines, file, main) {
    if (file !== main) return lines.map(l => (l.file === file ? l.line : 0));
    let last = 1;
    return lines.map(l => {
      while (l && l.file !== file) l = l.within;
      return l ? (last = l.line) : last;
    });
  }

  // ── What a source says about itself ──
  function braced(src, m, i) {
    while (/\s/.test(m[i] || '')) i++;
    if (m[i] === '[') { i = m.indexOf(']', i) + 1; while (/\s/.test(m[i] || '')) i++; }
    if (m[i] !== '{') return '';
    for (let k = i, depth = 0; k < m.length; k++) {
      if (m[k] === '\\') k++;
      else if (m[k] === '{') depth++;
      else if (m[k] === '}' && --depth === 0) return src.slice(i + 1, k);
    }
    return '';
  }
  function argOf(src, names) {
    const m = hx.mask(src);
    const x = new RegExp(`\\\\(?:${names})(?![a-zA-Z])`).exec(m);
    return x ? braced(src, m, x.index + x[0].length) : '';
  }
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

  const FIGURE_TYPES = ['pdf', 'png', 'jpg', 'jpeg', 'svg', 'webp', 'gif', 'eps', 'ps'];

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

    // Joins a source with everything it names, from what is loaded so far.
    // `wanted` collects the paths that aren't; an empty set means it is done.
    function assemble(source, file, options, wanted, onProblem) {
      const o = Object.assign({}, defaults, options);
      const said = new Set();
      const problem = (what, message) => { if (!said.has(what)) { said.add(what); onProblem(what, new Error(message)); } };
      const get = (path, from, quiet) => {
        const near = folderOf(from);
        for (const p of near && !path.startsWith(near) ? [path, slash(near + path)] : [path]) {
          const text = store.text ? store.lookup(p) : files.get(p);
          if (text === undefined) { wanted.add(p); return undefined; }
          if (text !== null) return text;
        }
        if (!quiet) problem(path, `${(errors.get(path) || { message: 'not in the paper' }).message}; it is left out`);
        return null;
      };
      const pieces = join(source, file, [], get, path => problem(path, 'it includes itself, so it is left out here'));
      const joined = pieces.map(p => p.text).join('');
      bibliography(joined, file, o, get, problem);
      return { source: joined, lines: lineMap(pieces), file, o };
    }

    // `bib` and `bbl` may be file names. Without them, the .bib files that
    // the source names are read, or else the paper's .bbl, as arXiv ships it.
    function bibliography(source, file, o, get, problem) {
      for (const kind of ['bib', 'bbl']) {
        const given = o[kind];
        if (typeof given === 'string' && new RegExp(`^[^\\n@{}\\\\]+\\.${kind}$`).test(given.trim())) o[kind] = get(given.trim()) || '';
      }
      if (o.bib || o.bbl) return;
      const m = hx.mask(source);
      const wanted = [];
      for (const x of m.matchAll(/\\(?:bibliography|addbibresource)\s*(?:\[[^\]]*\])?\s*\{([^{}]*)\}/g)) {
        for (const name of x[1].split(',').map(s => s.trim()).filter(Boolean)) wanted.push(/\.bib$/i.test(name) ? name : name + '.bib');
      }
      if (!wanted.length) return;
      const usable = (t) => t && t.includes('\\begin{thebibliography}');
      const own = file && file.replace(/\.tex$/i, '') + '.bbl';
      // In an archive looking is free, and the .bbl has the paper's own style.
      if (store.text) {
        const bbls = [own, ...wanted.map(w => w.replace(/bib$/i, 'bbl')), ...[...store.text.keys()].filter(n => /\.bbl$/i.test(n))];
        const bbl = bbls.map(n => n && store.lookup(n)).find(usable);
        // An older .bbl can lack a paper that was added to the .bib since.
        const bib = wanted.map(path => get(path, file, true)).filter(Boolean).join('\n');
        const has = (text, key) => text.includes(`{${key}`);
        const late = bbl && [...m.matchAll(/\\[a-zA-Z]*cite[a-zA-Z]*\*?\s*(?:\[[^\]]*\]\s*)*\{([^{}]*)\}/g)]
          .some(x => x[1].split(',').map(k => k.trim()).some(k => k && !has(bbl, k) && has(bib, k)));
        if (late) { o.bib = bib; return; }
        if (bbl) { o.bbl = bbl; return; }
      }
      const texts = wanted.map(path => get(path, file, true));
      if (texts.some(Boolean)) o.bib = texts.filter(Boolean).join('\n');
      else if (texts.every(t => t === null) && own) {
        const bbl = get(own, null, true);
        if (bbl === undefined) return;
        if (usable(bbl)) { o.bbl = bbl; return; }
      }
      wanted.forEach((path, i) => { if (texts[i] === null) problem(path, `the bibliography is missing (${(errors.get(path) || { message: 'not in the paper' }).message})`); });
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
    let folders = [''];
    function lookIn(source) {
      const list = argOf(source, 'graphicspath').match(/\{([^{}]*)\}/g) || [];
      folders = ['', ...new Set(list.map(g => slash(g.slice(1, -1).trim()).replace(/\/?$/, '/')))];
    }
    const found = new Map(); // path as written → name of the file
    const candidates = (path) => {
      const plain = path.replace(/[{}"]/g, '').trim();
      const exts = new RegExp(`\\.(?:${FIGURE_TYPES.join('|')})$`, 'i').test(plain) ? [''] : FIGURE_TYPES.map(e => '.' + e);
      return folders.flatMap(f => exts.map(e => slash(f + plain + e)));
    };
    async function readAsset(path) {
      if (defaults.read) {
        const got = await defaults.read(path);
        if (got != null) return got;
      }
      if (isUrlOrRoot(path)) return null;
      if (found.has(path)) return store.bytes(found.get(path));
      let first = null;
      for (const name of store.names ? await store.pick(candidates(path)) : candidates(path)) {
        try {
          const bytes = await store.bytes(name);
          found.set(path, name);
          return bytes;
        } catch (error) { first = first || error; }
      }
      throw first || new Error('not in the paper');
    }
    // On a page image paths may carry the workdir.
    const readOnPage = (path) => readAsset(store.prefix && path.startsWith(store.prefix) ? path.slice(store.prefix.length) : path);

    // Known sizes keep the text still while images arrive.
    function sized(html) {
      const sizes = store.sizes;
      if (!sizes) return html;
      return html.replace(/<img class="latex-img" src="([^"]*)"/g, (tag, src) => {
        const name = candidates(hx.embed.unesc(src)).find(n => sizes[n]);
        return name ? `${tag} width="${sizes[name][0]}" height="${sizes[name][1]}"` : tag;
      });
    }
    function toHtml({ source, lines, file, o }) {
      lookIn(source);
      const to = mainLines(lines, o.linesOf || file, file);
      return sized(api.parse(source, o)).replace(/ data-line="(\d+)"/g, (m, n) => (to[n - 1] === 0 ? '' : ` data-line="${to[n - 1] || n}"`));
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

    return { paper: { read: readFresh, parse, render, standalone, lint }, assemble, toHtml, pageOptions, readAsset, found, forget: () => { hx.embed.forget(readAsset); hx.embed.forget(readOnPage); } };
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
      bytes: (path) => hx.embed.readBytes(path, { base: workdir }),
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
    const { paper, assemble, toHtml, pageOptions, readAsset, found, forget } = makePaper(defaults, store, api);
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
      html: (opts) => toHtml(now(opts)),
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
