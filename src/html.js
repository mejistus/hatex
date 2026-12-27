// The core of HaTeX: LaTeX in, an HTML string out. It reads no files and
// touches no page; everything it needs is handed in. Finding files (paper.js),
// unzipping (archive.js) and page behaviour (runtime.js) are built on this.
// dist/hatex.core.js has this and nothing above it.
//
// hx.toHTML(source, options) → string
// hx.assemble(source, file, options, find, onProblem) → { source, lines, file, o }
//   find: { get(name) → text, null (there is none) or undefined (not loaded
//   yet), names: list or null, why(name) → what is wrong with it }
(function () {
  'use strict';

  // \input of these is for pdfTeX; no paper ships the file.
  const TEX_OWN = /^glyphtounicode(?:\.tex)?$/;
  const FIGURE_TYPES = ['pdf', 'png', 'jpg', 'jpeg', 'svg', 'webp', 'gif', 'eps', 'ps'];

  // ── \input ──
  const FILE_COMMANDS = new RegExp([
    /\\(input|include|subfile|subfileinclude)(?![a-zA-Z])\s*(?:\{([^{}]*)\}|([^\s{}\\]+))/,
    /\\(import|subimport|includefrom|subincludefrom|inputfrom|subinputfrom)\*?\s*\{([^{}]*)\}\s*\{([^{}]*)\}/,
    /\\(lstinputlisting|verbatiminput|inputminted)\s*(\[[^\]]*\])?\s*(?:\{([^{}]*)\})\s*(?:\{([^{}]*)\})?/,
    /\\(usepackage|RequirePackage)\s*(?:\[[^\]]*\])?\s*\{([^{}]*)\}/,
  ].map(r => r.source).join('|'), 'g');
  // Style files that lay out the page: HaTeX has its own way of doing that.
  const LAYOUT_STYLE = /^(?:neurips|nips|iclr|icml|cvpr|iccv|eccv|wacv|acl|emnlp|naacl|coling|aaai|ijcai|colm|corl|aistats|uai|jmlr|tmlr|interspeech|spconf|icassp|miccai|llncs|splncs|acmart|ieee|conference|natbib|fancyhdr|algorithm|algpseudo|times|subfig|subcaption|booktabs|multirow|hyperref|cleveref|caption|titlesec|geometry|microtype|xcolor|enumitem|tcolorbox|graphicx|ams|math(?:tools|rsfs)|bbm|bm|arxiv|preprint)/i;
  // Of a venue's style only the colours of its links matter, the answers of
  // its checklist (\answerYes, \justificationTODO), and its theorems and proofs.
  const VENUE_STYLE = /^(?:neurips|nips|iclr|icml|cvpr|iccv|eccv|wacv|acl|emnlp|naacl|aaai|ijcai|colm|corl|aistats|uai|jmlr|tmlr|arxiv|preprint)/i;
  function linkColoursOf(sty) {
    const src = hx.mask(sty.replace(/\r\n?/g, '\n'));
    const set = [...src.matchAll(/\\hypersetup\s*\{((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\}/g)]
      .map(m => [...m[1].matchAll(/(?:^|[,\s])((?:colorlinks|hidelinks|allcolors|(?:cite|link|url)color)\s*(?:=\s*(?:\{[^{}]*\}|[^,{}\s]+))?)/g)].map(x => x[1]).join(',')).filter(Boolean);
    const answers = [...src.matchAll(/^[ \t]*(\\newcommand\*?\s*\{?\\(?:(?:answer|justification)[A-Za-z]+|BlackBox)\}?.*\}|\\newtheorem\*?\{\w+\}(?:\[\w+\])?\{[^{}]*\}(?:\[\w+\])?|\\renewenvironment\{proof\}.*\})[ \t]*$/gm)].map(m => m[1]).join(' ');
    if (!set.length) return answers;
    const used = [...src.matchAll(/\\definecolor\s*\{([^{}]*)\}\s*\{[^{}]*\}\s*\{[^{}]*\}/g)].filter(m => set.some(s => s.includes(m[1]))).map(m => m[0]);
    return answers + used.join(' ') + set.map(s => `\\hypersetup{${s}}`).join('');
  }
  const base = (n) => n.replace(/^.*\//, ''); // ext/icml/icml2026 → icml2026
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
    const own = (t) => (/@/.test(t) ? `\\makeatletter ${t}\\makeatother ` : t);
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
    const re = /\\(newcommand|renewcommand|providecommand|DeclareRobustCommand|DeclareMathOperator|[gex]?def|let|newif|newcounter|newcommandx|(?:New|Renew|Provide|Declare)DocumentCommand|(?:New|Renew|Provide|Declare)DocumentEnvironment|(?:re)?newenvironment|newtheorem|definecolor|colorlet|DeclarePairedDelimiter|titleformat|titlespacing)\*?(?![a-zA-Z@])/g;
    for (let x; (x = re.exec(m));) {
      let i = re.lastIndex;
      const def = /def$/.test(x[1]), one = /^(?:let|newif)/.exec(x[1]);
      if (one) { // no braces: up to the end of what it names
        const h = (x[1] === 'let' ? /^\s*\\[a-zA-Z@]+\s*=?\s*\\(?:[a-zA-Z@]+|[^a-zA-Z])/ : /^\s*\\if[a-zA-Z@]+/).exec(m.slice(i));
        if (h) { out.push(own(`\\${x[1]}${h[0]} `)); re.lastIndex = i + h[0].length; }
        continue;
      }
      const groups = { definecolor: 3, DeclarePairedDelimiter: 2, newcounter: 1, titleformat: /\*$/.test(x[0]) ? 2 : 5, titlespacing: 4 }[x[1]] || (/Environment$/.test(x[1]) ? 4 : /environment$|DocumentCommand$/.test(x[1]) ? 3 : def ? 1 : 2);
      let n = 0;
      const name = /^\s*\\[a-zA-Z@]+/.exec(m.slice(i));
      if (name) { i += name[0].length; if (!def) n++; }
      if (def) i += /^[^{]*/.exec(m.slice(i))[0].length;
      while (n < groups && i > 0) {
        const opt = /^\s*\[[^\]]*\]/.exec(m.slice(i));
        if (opt) { i += opt[0].length; continue; }
        i = group(i); n++;
      }
      if (i < 0) continue;
      const text = src.slice(x.index, i);
      re.lastIndex = i;
      if (!/\\@(?:startsection|maketitle|oddhead|evenhead|oddfoot|evenfoot|outputpage)/.test(text) || /^\\renewcommand\s*\{?\\(?:sub)*section/.test(text)) out.push(own(text.replace(/%[^\n]*\n\s*/g, '').replace(/\n+/g, ' ')));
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
        const own = m[12].split(',').map(n => n.trim()).filter(n => n && !/[#\\]/.test(n) && (!LAYOUT_STYLE.test(base(n)) || VENUE_STYLE.test(base(n))));
        const defs = own.map(n => [n, get(n + '.sty', file, true)]).filter(x => x[1]).map(([n, t]) => (LAYOUT_STYLE.test(base(n)) ? linkColoursOf(t) : definitionsOf(t))).filter(Boolean);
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
  // ── The document and the files it names, as one source ──
  function assemble(source, file, options, find, onProblem) {
    const o = Object.assign({}, options);
    const said = new Set();
    const problem = (what, message) => { if (!said.has(what)) { said.add(what); onProblem(what, new Error(message)); } };
    const get = (path, from, quiet) => {
      const near = folderOf(from);
      for (const p of near && !path.startsWith(near) ? [path, slash(near + path)] : [path]) {
        const text = find.get(p);
        if (text !== null) return text;
      }
      if (!quiet) problem(path, `${find.why(path)}; it is left out`);
      return null;
    };
    const pieces = join(source, file, [], get, path => problem(path, 'it includes itself, so it is left out here'));
    const joined = pieces.map(p => p.text).join('');
    // A class that comes with the paper says itself that it is two-column.
    const cls = find.names && /\\documentclass\s*(?:\[[^\]]*\])?\s*\{([^{}]*)\}/.exec(hx.mask(joined));
    const own = cls && find.get(cls[1].trim() + '.cls');
    if (own && /\\LoadClass\s*\[[^\]]*\btwocolumn\b/.test(hx.mask(own))) o.classIsTwoColumn = true;
    bibliography(joined, file, o, find, get, problem);
    if (o.bib && o.bst === undefined) o.bst = styleOf(joined, file, find, get);
    return { source: joined, lines: lineMap(pieces), file, o };
  }

  // The \bibliographystyle's program: the paper's own .bst, or TeX's. A class
  // or package that comes with the paper can name it too.
  function styleOf(source, file, find, get) {
    const named = (t) => (/\\bibliographystyle\s*\{([^{}#\\]+)\}/.exec(hx.mask(t)) || [])[1];
    let name = named(source);
    if (!name && find.names) {
      const used = [...hx.mask(source).matchAll(/\\(?:documentclass|usepackage|RequirePackage)\s*(?:\[[^\]]*\])?\s*\{([^{}]*)\}/g)].flatMap(x => x[1].split(',').map(n => n.trim().split('/').pop()));
      for (const n of find.names) {
        const x = /([^/]+)\.(?:sty|cls)$/i.exec(n);
        if (x && used.includes(x[1])) name = name || named(find.get(n) || '');
      }
    }
    if (!name) return '';
    name = name.trim().replace(/\.bst$/i, '');
    const last = name.split('/').pop() + '.bst';
    const own = !find.names ? null : get(name + '.bst', file, true) || find.names.filter(n => n.split('/').pop() === last).map(n => find.get(n)).find(Boolean);
    return own || hx.bstOf(name) || (find.names ? '' : get(name + '.bst', file, true) || '');
  }

  // `bib` and `bbl` may be file names. Without them, the .bib files that
  // the source names are read, or else the paper's .bbl, as arXiv ships it.
  function bibliography(source, file, o, find, get, problem) {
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
    if (find.names) {
      const bbls = [own, ...wanted.map(w => w.replace(/bib$/i, 'bbl')), ...find.names.filter(n => /\.bbl$/i.test(n))];
      const bbl = bbls.map(n => n && find.get(n)).find(usable);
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
    wanted.forEach((path, i) => { if (texts[i] === null) problem(path, `the bibliography is missing (${find.why(path)})`); });
  }

  // The paper among several .tex files. text: Map of name → text.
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

  // ── Figures ──
  // LaTeX looks for a figure in the folders of \graphicspath and adds the
  // extension itself: the names a path may stand for, best first.
  function figureNames(source) {
    const list = argOf(source, 'graphicspath').match(/\{([^{}]*)\}/g) || [];
    const folders = ['', ...new Set(list.map(g => slash(g.slice(1, -1).trim()).replace(/\/?$/, '/')))];
    return (path) => {
      const plain = path.replace(/[{}"]/g, '').trim();
      const exts = new RegExp(`\\.(?:${FIGURE_TYPES.join('|')})$`, 'i').test(plain) ? [''] : FIGURE_TYPES.map(e => '.' + e);
      return folders.flatMap(f => exts.map(e => slash(f + plain + e)));
    };
  }

  // ── To HTML ──
  // One source, nothing left to look up.
  function convert(source, options) {
    const X = hx.extend;
    const before = hx.current;
    const printing = hx.printing;
    hx.current = options || {};
    hx.printing = source; // with the class and styles that src/layout.js asks for
    try {
      const expanded = hx.expand(source, options);
      try {
        const { source: prepared, info } = X.prepare(expanded, options);
        return X.finish(hx.parseLatex(prepared), info, inline);
      } catch (error) {
        // The document's own layout failed: the text without it.
        hx.report(options, 'the document layout', error);
        return hx.parseLatex(expanded);
      }
    } finally { hx.current = before; hx.printing = printing; }
  }

  // A fragment (a title, an author line) rendered without its paragraph.
  function inline(tex) {
    return hx.parseLatex(tex).trim()
      .replace(/<span class="latex-line"[^>]*><\/span>/g, '')
      .replace(/^<p\b[^>]*>([\s\S]*)<\/p>$/, '$1').trim();
  }

  // The same with the document's own macros at hand, for src/running.js.
  hx.inlineIn = (macros, tex) => {
    const before = hx.printing;
    hx.printing = '';
    try { return inline(hx.expand(`${macros}\n\\begin{document}\n${tex}\n\\end{document}`, {})); } finally { hx.printing = before; }
  };

  // An assembled document → HTML. o.sizes: { figure: [width, height] };
  // o.figure(name) → the URL to use for it.
  const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  function finish({ source, lines, file, o }, has) {
    const to = mainLines(lines, o.linesOf || file, file);
    const names = figureNames(source);
    const sizes = Object.fromEntries(Object.entries(o.sizes || {}).map(([n, size]) => [n.toLowerCase(), size]));
    return convert(source, o)
      .replace(/(<img class="latex-img" src=")([^"]*)"/g, (tag, start, src) => {
        const all = names(unesc(src));
        const size = sizes[(all.find(n => sizes[n.toLowerCase()]) || '').toLowerCase()];
        const name = o.figure && ((has && all.map(has).find(Boolean)) || unesc(src));
        const url = name && o.figure(name);
        return `${url ? `${start}${esc(url)}"` : tag}${size ? ` width="${size[0]}" height="${size[1]}"` : ''}`;
      })
      .replace(/ data-line="(\d+)"/g, (m, n) => (to[n - 1] === 0 ? '' : ` data-line="${to[n - 1] || n}"`));
  }

  // source: LaTeX, or with `files` the name of one of them, or null for the
  // main one. options:
  //   files      { name: text } (or a Map): \input files, .bib, .bbl, .sty, and
  //              tikz/<hash>.svg. Bytes are read as UTF-8 text when needed.
  //   main       the file to start from, when source is null
  //   bib, bbl   the bibliography's text, without files
  //   figure     (name) → URL for a figure; without it the path stays as written
  //   sizes      { figure: [width, height] }
  //   titleBlock false leaves out \maketitle's block
  //   idPrefix   for the same document twice on one page
  //   linesOf    the file that data-line counts in (the main one)
  //   onError    (what, error): something was left out
  function toHTML(source, options) {
    const o = options || {};
    if (!o.files) return convert(source == null ? '' : source, o);
    const files = o.files instanceof Map ? o.files : new Map(Object.entries(o.files));
    const text = (name) => {
      const t = files.get(name);
      return t === undefined ? null : typeof t === 'string' ? t : new TextDecoder().decode(t);
    };
    let low = null;
    const has = (name) => {
      if (files.has(name)) return name;
      low = low || new Map([...files.keys()].map(n => [n.toLowerCase(), n]));
      return low.get(name.toLowerCase()) || null;
    };
    const get = (name) => { const n = has(name); return n === null ? null : text(n); };
    let file = null;
    if (source == null) {
      file = o.main && has(o.main);
      if (!file) file = mainOf(new Map([...files.keys()].filter(n => /\.(?:tex|ltx)$|(?:^|\/)[^.\/]+$/i.test(n)).map(n => [n, text(n)])));
      if (!file) throw hx.fail('no-source', 'HaTeX: there is no .tex file in it');
    } else if (/^[^\n\\{}$%]+\.tex$/i.test(source.trim()) && has(source.trim())) file = has(source.trim());
    const problems = [];
    const got = assemble(file ? text(file) : source, file, o, { get, names: [...files.keys()], why: () => 'not in the paper' }, (...p) => problems.push(p));
    problems.forEach(([what, error]) => hx.report(o, what, error));
    return finish(got, has).replace(/(<div class="latex-tikz" data-tikz-hash="([^"]+)"[^>]*>)<script[\s\S]*?<\/script>/g, (m, open, hash) => {
      const svg = get(`tikz/${hash}.svg`);
      return svg && svg.trim().startsWith('<svg') ? open + svg.trim() : m;
    });
  }

  Object.assign(hx, { toHTML, assemble, finish, inline, mainOf, figureNames, argOf, slash });
})();
