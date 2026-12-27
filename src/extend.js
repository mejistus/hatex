// Document classes and environments the core renderer (latex.js) doesn't
// know, added around it: two-column documents and multicols, beamer slide
// decks (frames, blocks, columns, title page), and vertical Chinese text
// (guji, vertical) with two-line interlinear notes (\jiazhu).
//
// The source is rewritten so that each boundary becomes an unnumbered
// heading holding a marker, \subsubsection*{@@HX…@@}. The core then renders
// the whole document as usual, so labels, citations and equation numbers
// stay document-wide, and the marker headings in its HTML are finally
// turned into wrappers. Rewrites keep the line count, so data-line
// attributes still point at the right source lines.
//
// hx.extend = { prepare(source, options) → { source, info }, finish(html, info, inline) → html }
(function () {
  'use strict';

  const MONTHS = ' January February March April May June July August September October November December'.split(' ');
  const JOURNALS = { TOG: 'ACM Trans. Graph.', TOIS: 'ACM Trans. Inf. Syst.', TKDD: 'ACM Trans. Knowl. Discov. Data.', TIST: 'ACM Trans. Intell. Syst. Technol.', TOMM: 'ACM Trans. Multimedia Comput. Commun. Appl.', TOCHI: 'ACM Trans. Comput.-Hum. Interact.', CSUR: 'ACM Comput. Surv.', JACM: 'J. ACM', TODS: 'ACM Trans. Datab. Syst.', TOSEM: 'ACM Trans. Softw. Eng. Methodol.', TOPLAS: 'ACM Trans. Program. Lang. Syst.', TOCS: 'ACM Trans. Comput. Syst.', TALLIP: 'ACM Trans. Asian Low-Resour. Lang. Inf. Process.', TWEB: 'ACM Trans. Web', TORS: 'ACM Trans. Recomm. Syst.', TELO: 'ACM Trans. Evol. Learn. Optim.', PACMHCI: 'Proc. ACM Hum.-Comput. Interact.', IMWUT: 'Proc. ACM Interact. Mob. Wearable Ubiquitous Technol.', PACMMOD: 'Proc. ACM Manag. Data', PACMPL: 'Proc. ACM Program. Lang.', PACMSE: 'Proc. ACM Softw. Eng.' };
  // A title or a name without its notes.
  const bare = (t) => t.replace(/\\(?:footnote|thanks|titlenote|authornote|authornotemark|footnotemark|orcidlink|textsuperscript|vspace|includegraphics)(?![a-zA-Z])\*?\s*(?:\[[^\]]*\])?\s*(?:\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\})?/g, '').replace(/\\\\\s*(?:\[[^\]]*\])?/g, ' ').replace(/\s+/g, ' ').trim();
  const mark = (kind, arg, text) => `\\subsubsection*{@@HX${kind}${arg ? ' ' + arg : ''}@@${text || ''}}`;
  const lines = (s) => (s.match(/\n/g) || []).length;

  // Comments and verbatim-like content blanked to spaces, positions kept, so
  // searches never match inside them while edits still apply to the source.
  function masked(src) {
    const blank = (m) => m.replace(/[^\n]/g, ' ');
    return src
      .replace(/\\begin\{(verbatim\*?|lstlisting|minted)\}[\s\S]*?\\end\{\1\}/g, blank)
      .replace(/\\(?:verb\*?|lstinline)([^a-zA-Z\s{])[\s\S]*?\1/g, blank)
      .replace(/\\(?:url|href|path|nolinkurl)\s*\{[^{}\n]*\}/g, m => m.replace(/%/g, '_')) // %2F is no comment
      .replace(/(^|[^\\])(%[^\n]*)/g, (m, p, c) => p + blank(c));
  }

  // {…} starting at i (after optional spaces and at most one line break).
  function group(m, src, i) {
    const ws = /^[ \t]*\n?[ \t]*/.exec(m.slice(i))[0];
    let j = i + ws.length;
    if (m[j] !== '{') return null;
    for (let k = j, depth = 0; k < m.length; k++) {
      const c = m[k];
      if (c === '\\') { k++; continue; }
      if (c === '{') depth++;
      else if (c === '}' && --depth === 0) return { text: src.slice(j + 1, k), end: k + 1 };
    }
    return null;
  }
  // […] or <…> starting at i (after optional spaces).
  function bracket(m, src, i, open, close) {
    const ws = /^[ \t]*/.exec(m.slice(i))[0];
    const j = i + ws.length;
    if (m[j] !== open) return null;
    for (let k = j + 1, depth = 0; k < m.length; k++) {
      const c = m[k];
      if (c === '{') depth++;
      else if (c === '}') depth--;
      else if (c === close && depth <= 0) return { text: src.slice(j + 1, k), end: k + 1 };
    }
    return null;
  }

  function prepare(source, options) {
    options = options || {};
    let src = String(source || '').replace(/\r\n?/g, '\n');
    // \frame{\titlepage} is the short form of a title frame.
    src = src.replace(/\\frame\s*\{\s*\\(titlepage|maketitle)\s*\}/g, '\\begin{frame}\\$1\\end{frame}');
    // \renewcommand\twocolumn[1][]{#1}: the usual recipe for a head picture.
    src = src.replace(/\\(?:re)?newcommand\*?\s*(?:\{\s*\\twocolumn\s*\}|\\twocolumn)\s*\[1\]\s*(?:\[[^\]]*\])?\s*\{\s*#1\s*\}/g, t => '\n'.repeat(lines(t)));
    const m = masked(src);
    const info = { twocolumn: false, beamer: false, meta: {}, sections: [], size: [768, 576], paper: null, titleBlock: options.titleBlock !== false };
    const edits = []; // [start, end, replacement]
    const edit = (start, end, repl) => {
      const orig = src.slice(start, end);
      edits.push([start, end, repl + '\n'.repeat(Math.max(0, lines(orig) - lines(repl)))]);
    };
    const each = (re, fn) => { re.lastIndex = 0; for (let x; (x = re.exec(m));) fn(x); };

    // ── Document class ──
    const cls = /\\documentclass\s*(?:\[([^\]]*)\])?\s*\{([^}]*)\}/.exec(m);
    if (cls) {
      const opts = src.slice(cls.index, cls.index + cls[0].length).match(/\[([^\]]*)\]/);
      const list = opts ? opts[1].split(',').map(s => s.trim()) : [];
      info.beamer = cls[2].trim() === 'beamer';
      const name = cls[2].trim();
      info.twocolumn = !info.beamer && (list.includes('twocolumn') ||
        // IEEE's class is two-column unless told otherwise; ACM's in its
        // proceedings formats.
        (/^(?:IEEEtran|ieeeconf)$/.test(name) && !list.includes('onecolumn') && !list.includes('draftcls')) ||
        /^(?:interspeech|uai\d*)$/i.test(name) ||
        (name === 'acmart' && list.some(o => /^(sigconf|sigplan)$/.test(o))));
      // Slide sizes are beamer's own (in mm, 6px per mm), so text keeps the
      // same proportion to the slide in every format; W:H (for example
      // aspectratio=1:1) gives a slide about 560px tall.
      const ar = list.map(o => /^aspectratio\s*=\s*([\d.]+)(?::([\d.]+))?$/.exec(o)).find(Boolean);
      const SIZES = { 169: [160, 90], 1610: [160, 100], 149: [140, 90], 141: [148.5, 105], 54: [125, 100],
        43: [128, 96], 32: [135, 90], 219: [210, 90], 2013: [200, 130], 1: [96, 96] };
      let mm = ar && !ar[2] && SIZES[ar[1]];
      if (ar && ar[2] && +ar[1] > 0 && +ar[2] > 0) mm = [93 * ar[1] / ar[2], 93];
      mm = mm || SIZES[43];
      info.size = [Math.round(mm[0] * 6), Math.round(mm[1] * 6)];
      edit(cls.index, cls.index + cls[0].length, '');
    }
    if (!info.beamer && /\\begin\{frame\}/.test(m)) info.beamer = true;
    // Conference styles that set the paper in two columns themselves: ACL
    // (and EMNLP, NAACL, which use it), AAAI, IJCAI, ICASSP/Interspeech.
    each(/\\usepackage\s*(?:\[[^\]]*\])?\s*\{([^}]*)\}/g, (x) => {
      if (!info.beamer && x[1].split(',').some(p => /^(acl|aaai\d*|ijcai\d*|spconf)$/.test(p.trim()))) info.twocolumn = true;
    });
    if (!info.beamer && options.classIsTwoColumn && !(cls && /\bonecolumn\b/.test(cls[1] || ''))) info.twocolumn = true;
    // \onecolumn and \twocolumn: before any text they say how the paper is
    // set; later on they start a new page that is set in the other way.
    const body = Math.max(0, m.indexOf('\\begin{document}')), TEXT = /\\(?:maketitle|(?:sub)*section|chapter|title)(?![a-zA-Z])|\\begin\s*\{(?!document)|[a-z]{3,} [a-z]{3,} [a-z]{3,}/;
    let started = false;
    const switches = []; // [where, two columns from here on]
    each(/\\(twocolumn|onecolumn)(?![a-zA-Z])/g, (x) => {
      const to = x[1] === 'twocolumn' && !info.beamer;
      let turn = '';
      started = started || (x.index > body && TEXT.test(m.slice(body, x.index)));
      if (started && !info.beamer) {
        turn = `\\hxcolumns{${to ? 2 : 1}} `;
        // One column so far, and now two: the start has to say so.
        if (to && !info.twocolumn) { const at = body && m.indexOf('}', body) + 1; edit(at, at, '\\hxcolumns{1} '); switches.unshift([0, false]); }
        switches.push([x.index, to]);
      }
      info.twocolumn = started ? info.twocolumn || to : to;
      // \twocolumn[…] sets its argument across both columns: keep what is in
      // it, drop the brackets.
      const b = bracket(m, src, x.index + x[0].length, '[', ']');
      if (b) {
        const open = src.indexOf('[', x.index + x[0].length);
        // One-column papers have no columns to span.
        const span = info.twocolumn && x[1] === 'twocolumn';
        edit(x.index, open + 1, turn + (span ? mark('SPAN') + ' ' : ''));
        edit(b.end - 1, b.end, span ? ' ' + mark('SPANEND') : '');
      } else edit(x.index, x.index + x[0].length, turn);
    });
    const inOne = (at) => { const s = switches.filter(([from]) => from <= at).pop(); return !!s && !s[1]; };
    // \captionsetup{type=figure} makes the \caption after it, outside a
    // float, a figure's: the same as \captionof{figure}.
    each(/\\captionsetup\s*\{[^{}]*\btype\*?\s*=\s*(figure|table)\b[^{}]*\}/g, (x) => {
      const next = /\\(begin|end)\s*\{([^{}]*)\}|\\caption(?=\s*[\[{])/g;
      next.lastIndex = x.index + x[0].length;
      const inside = [];
      for (let t; (t = next.exec(m));) {
        if (t[1] === 'begin') inside.push(t[2]);
        else if (t[1] === 'end') { if (!inside.length) break; inside.pop(); }
        else if (inside.every(e => /^(?:center|minipage)$/.test(e))) edit(t.index, t.index + t[0].length, `\\captionof{${x[1]}}`);
      }
    });
    // \vskip 0.3in: the core drops the command; the length goes too.
    each(/\\vskip\s*(-?[\d.]+\s*(?:pt|in|cm|mm|em|ex|bp|pc|sp))(?:\s*(?:plus|minus)\s*-?[\d.]+\s*(?:pt|in|cm|mm|em|ex|fil+))*/g,
      (x) => edit(x.index, x.index + x[0].length, ''));
    if (!info.beamer) preparePaper(src, m, info, edit, each, edits);
    if (!info.beamer && (options.bib || options.bbl)) prepareBibliography(src, m, info, edit, each, options);

    // ── multicols, and figure*/table* spanning both columns ──
    each(/\\begin\{multicols\*?\}/g, (x) => {
      const n = group(m, src, x.index + x[0].length);
      const pre = n && bracket(m, src, n.end, '[', ']');
      const end = pre ? pre.end : n ? n.end : x.index + x[0].length;
      const cols = Math.min(4, Math.max(1, parseInt(n && n.text, 10) || 2));
      edit(x.index, end, (pre ? '\\par ' + pre.text + '\\par ' : '') + mark('COLS', String(cols)));
    });
    each(/\\end\{multicols\*?\}/g, (x) => edit(x.index, x.index + x[0].length, mark('COLSEND')));
    each(/\\columnbreak(?![a-zA-Z])/g, (x) => edit(x.index, x.index + x[0].length, mark('COLBREAK')));
    each(/\\begin\{(?:(?:figure|table)\*|teaserfigure)\}/g, (x) => edit(x.index, x.index, mark('SPAN') + ' '));
    each(/\\end\{(?:(?:figure|table)\*|teaserfigure)\}/g, (x) => edit(x.index + x[0].length, x.index + x[0].length, ' ' + mark('SPANEND')));

    // In a float that fills one column, \textwidth is still the whole page:
    // two pictures of 0.24\textwidth fill the column, not half of it.
    if (info.twocolumn) {
      const share = (w) => Math.min(1, Math.round(parseFloat(w || '1') * 2070) / 1000) + '\\linewidth';
      each(/\\begin\{(figure|table)\}([\s\S]*?)\\end\{\1\}/g, (x) => {
        if (inOne(x.index)) return;
        const from = x.index + x[0].indexOf(x[2], x[1].length + 8);
        // Inside a minipage or subfigure \textwidth is that box's own width.
        const inner = [];
        const boxes = /\\(begin|end)\{(?:minipage|subfigure|subtable)\}(?:\s*\[[^\]]*\])*(?:\s*\{[^{}]*\})?/g;
        for (let b, depth = 0, at = 0; (b = boxes.exec(x[2]));) {
          if (b[1] === 'begin') { if (!depth++) at = b.index + b[0].length; }
          else if (depth && !--depth) inner.push([at, b.index]);
        }
        const widths = /(\bwidth\s*=\s*|\\resizebox\*?\s*\{\s*|\\begin\{(?:minipage|subfigure|subtable)\}(?:\s*\[[^\]]*\])*\s*\{\s*)([\d.]*)\s*\\textwidth/g;
        for (let w; (w = widths.exec(x[2]));) {
          if (inner.some(([a, b]) => w.index >= a && w.index < b)) continue;
          const start = from + w.index + w[1].length;
          edit(start, from + w.index + w[0].length, share(w[2]));
        }
      });
    }

    // ── Blocks and columns (beamer's, usable anywhere) ──
    each(/\\begin\{(block|alertblock|exampleblock)\}/g, (x) => {
      const t = group(m, src, x.index + x[0].length);
      const kind = { block: 'plain', alertblock: 'alert', exampleblock: 'example' }[x[1]];
      edit(x.index, t ? t.end : x.index + x[0].length, mark('BLOCK', kind, t ? t.text : ''));
    });
    each(/\\end\{(block|alertblock|exampleblock)\}/g, (x) => edit(x.index, x.index + x[0].length, mark('BLOCKEND')));
    each(/\\begin\{columns\}/g, (x) => {
      const o = bracket(m, src, x.index + x[0].length, '[', ']');
      const top = o && /\b[tT]\b/.test(o.text);
      edit(x.index, o ? o.end : x.index + x[0].length, mark('COLUMNS', top ? 'top' : ''));
    });
    each(/\\end\{columns\}/g, (x) => edit(x.index, x.index + x[0].length, mark('COLUMNSEND')));
    each(/\\begin\{column\}/g, (x) => {
      const o = bracket(m, src, x.index + x[0].length, '[', ']');
      const w = group(m, src, o ? o.end : x.index + x[0].length);
      const f = w && /^\s*([\d.]*)\s*\\(?:textwidth|linewidth|columnwidth|paperwidth)/.exec(w.text);
      const pct = f ? Math.round(parseFloat(f[1] || '1') * 1000) / 10 : 0;
      edit(x.index, w ? w.end : x.index + x[0].length, mark('COLUMN', pct ? String(pct) : ''));
    });
    each(/\\end\{column\}/g, (x) => edit(x.index, x.index + x[0].length, mark('COLUMNEND')));

    // ── Vertical text: guji (a manuscript-scroll page) and vertical ──
    each(/\\begin\{(guji|vertical)\}/g, (x) => {
      const o = bracket(m, src, x.index + x[0].length, '[', ']');
      const chars = o && parseInt(o.text, 10);
      edit(x.index, o ? o.end : x.index + x[0].length, mark(x[1] === 'guji' ? 'GUJI' : 'VERT', chars > 0 ? String(chars) : ''));
    });
    each(/\\end\{(guji|vertical)\}/g, (x) => edit(x.index, x.index + x[0].length, mark(x[1] === 'guji' ? 'GUJIEND' : 'VERTEND')));
    // \jiazhu{…}: a two-line interlinear note. It rides through the core
    // renderer as small caps with a marker, and becomes its own span later.
    each(/\\jiazhu(?![a-zA-Z])/g, (x) => {
      const g = group(m, src, x.index + x[0].length);
      if (g) edit(x.index, g.end, '\\textsc{@@HXJZ@@' + g.text + '}');
    });

    if (info.beamer) prepareBeamer(src, m, info, edit, each);

    // An edit inside of another one is void: what it would change is gone.
    edits.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    let from = -1, to = -1;
    for (let i = 0; i < edits.length; i++) {
      const [a, b] = edits[i];
      if (a < to && b <= to && (a > from || a < b)) edits.splice(i--, 1); else if (b > to) [from, to] = [a, b];
    }
    edits.sort((a, b) => b[0] - a[0] || b[1] - a[1]);
    for (const [s, e, r] of edits) src = src.slice(0, s) + r + src.slice(e);
    // Appended, not prepended, so every line keeps its number.
    if (info.beamer) src += '\n\\definecolor{hxalert}{HTML}{B3261E}';
    return { source: src, info };
  }

  // ── Papers: the title block ──
  // \title, \author (\and, \And, \AND, \thanks), \date, AAAI's \affiliations,
  // and ICML's \icmltitle / \icmlauthor / \icmlaffiliation, shown where
  // \maketitle (or \icmltitle) stands. The core drops them all otherwise.
  function preparePaper(src, m, info, edit, each, edits) {
    const p = { title: null, author: null, date: null, affiliations: null, icml: null, at: -1 };
    const arg = (x) => {
      const short = bracket(m, src, x.index + x[0].length, '[', ']');
      return group(m, src, short ? short.end : x.index + x[0].length);
    };
    // authblk: \author[1]{…} … \affil[1]{…}; Springer: \inst and \institute.
    const affil = [], marks = []; // marks: acmart's notes to the title and the authors
    each(/\\(aistatstitle|aistatsauthor|aistatsaddress|runningtitle|runningauthor|cortext|titlenote|authornote|authornotemark|subtitle)(?![a-zA-Z])/g, (x) => {
      const o = bracket(m, src, x.index + x[0].length, '[', ']');
      const g = group(m, src, o ? o.end : x.index + x[0].length);
      if (g && /^aistats/.test(x[1])) {
        if (x[1] === 'aistatstitle') { if (!p.title) { p.title = g.text; p.at = x.index; } }
        else if (x[1] === 'aistatsauthor') p.author = p.author || g.text;
        else p.address = p.address || g.text;
      }
      if (/note/.test(x[1])) marks.push({ at: x.index, kind: x[1], text: g ? g.text : '', n: o ? +o.text || 1 : 1 });
      edit(x.index, g ? g.end : o ? o.end : x.index + x[0].length, '');
    });
    each(/\\affil(?![a-zA-Z])/g, (x) => {
      const o = bracket(m, src, x.index + x[0].length, '[', ']');
      const g = group(m, src, o ? o.end : x.index + x[0].length); if (!g) return;
      affil.push((o ? `\\textsuperscript{${o.text}}` : '') + g.text);
      edit(x.index, g.end, '');
    });
    each(/\\institute(?![a-zA-Z])/g, (x) => {
      const g = group(m, src, x.index + x[0].length); if (!g) return;
      const all = g.text.split(/\\and(?![a-zA-Z])/).map(t => t.trim()).filter(Boolean);
      if (!info.beamer) affil.push(...all.map((t, n) => (all.length > 1 ? `\\textsuperscript{${n + 1}}` : '') + t.replace(/\\email\s*(?=\{)/g, '\\texttt').replace(/\\\\/g, ' ')));
      edit(x.index, g.end, '');
    });
    // ICASSP and Interspeech: \name{A, B} \address{…}
    each(/\\(name|address)(?=\s*\{)/g, (x) => {
      if (!/\\(?:usepackage[^\n]*(?:spconf|interspeech)|documentclass[^\n]*interspeech)/i.test(m)) return;
      const g = group(m, src, x.index + x[0].length); if (!g) return;
      if (x[1] === 'name') p.author = g.text; else affil.push(...g.text.split(/\\\\/).map(t => t.trim()).filter(Boolean));
      edit(x.index, g.end, '');
    });
    const speech = /\\documentclass[^\n{]*\{interspeech\}/i.test(m) && /\\author\s*(?:\[[^\]]*\])?\s*\{[^{}]*\}\s*\{/.test(m);
    if (speech) {
      const names = [], mails = [], args = (x) => { const o = bracket(m, src, x.index + x[0].length, '[', ']'), got = []; for (let i = o ? o.end : x.index + x[0].length, g; got.length < 3 && /^\s*\{/.test(m.slice(i, i + 40)) && (g = group(m, src, i)); i = got.end) { got.push(g.text.trim()); got.end = g.end; } got.o = o ? o.text : ''; return got; };
      each(/\\(author|affiliation|email|keywords)(?![a-zA-Z])/g, (x) => {
        const g = args(x); if (!g.length) return;
        const n = /affiliation\s*=\s*\{?([^{}]*)\}?/.exec(g.o);
        if (x[1] === 'author') names.push(`${g.join(' ')}${n ? `\\textsuperscript{${n[1]}}` : ''}`);
        else if (x[1] === 'affiliation') affil.push((/nocounter/.test(g.o) ? '' : `\\textsuperscript{${affil.length + 1}}`) + g.filter(Boolean).join(', '));
        else if (x[1] === 'email') mails.push(g[0]);
        else p.index = g[0];
        edit(x.index, g.end, '');
      });
      p.author = names.join(', ');
      if (mails.length) p.mail = mails.join(', ');
      if (p.index) each(/\\end\s*\{abstract\}/g, (x) => edit(x.index, x.index + x[0].length, `${x[0]}\\par\\noindent\\textbf{Index Terms}: ${p.index.replace(/\s*\n\s*/g, ' ')}\\par `));
    }
    p.affil = affil;
    const authors = []; // every \author, for ACM's one-per-author style
    const acm = p.acm = /\\documentclass[^\n{]*\{(?:acmart|sig-alternate)/.test(m);
    each(/\\(title|author|date|affiliations)(?![a-zA-Z])/g, (x) => {
      if (speech && x[1] === 'author') return;
      const g = arg(x); if (!g) return;
      const o = x[1] === 'author' && bracket(m, src, x.index + x[0].length, '[', ']');
      const mark = o && /^[\s\d,*†‡a-z]{1,12}$/.test(o.text) && /\\affil(?![a-zA-Z])/.test(m) ? `\\textsuperscript{${o.text.trim()}}` : '';
      const text = g.text.replace(/(^|[^\\])%[^\n]*(?:\n[ \t]*)?/g, '$1');
      p[x[1]] = text + mark;
      if (x[1] === 'author') authors.push({ at: x.index, name: text + mark, lines: [] });
      edit(x.index, g.end, '');
    });
    // ACM: \email, \affiliation{\institution{…}\city{…}…} and \orcid follow
    // the \author they belong to.
    if (!speech) each(/\\(email|affiliation|additionalaffiliation|orcid)(?![a-zA-Z])/g, (x) => {
      // Inside an \author or \institute it belongs to that text.
      if (edits.some(e => x.index >= e[0] && x.index < e[1])) return;
      const g = group(m, src, x.index + x[0].length); if (!g) return;
      const owner = authors.filter(a => a.at < x.index).pop();
      if (owner && x[1] !== 'orcid') {
        if (x[1] !== 'email') owner.placed = true;
        // acmart: the institution and the department on lines of their own,
        // then city, state and country together.
        const text = g.text.replace(/(^|[^\\])%[^\n]*/g, '$1'), own = [], place = [];
        text.replace(/\\(institution|department|city|state|country)\s*(?:\[[^\]]*\]\s*)?\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g, (all, k, v) => { if (v.trim()) (/^[id]/.test(k) ? own : place).push(...(/^[id]/.test(k) ? v.split(/\\\\/) : [v]).map(t => t.trim()).filter(Boolean)); return ''; });
        if (x[1] === 'email') owner.lines.push(acm ? text.trim().replace(/(^|[^\\])_/g, '$1\\_') : `\\texttt{${text.trim()}}`);
        else if (own.length || place.length) owner.lines.push(...own, ...(place.length ? [place.join(', ')] : []));
        else owner.lines.push(text.trim());
      }
      edit(x.index, g.end, '');
    });
    if (acm) {
      const plainly = (t) => t.replace(/\\(?:titlenote|authornote|authornotemark)(?![a-zA-Z])\s*(?:\[[^\]]*\])?\s*(?:\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\})?/g, '').trim();
      if (p.title) p.title = plainly(p.title);
      authors.forEach(a => { a.name = plainly(a.name); });
      for (const { at, kind, text, n } of marks) {
        const owner = authors.filter(a => a.at < at).pop();
        if (kind === 'titlenote') { if (p.title) p.title += `\\thanks{${text}}`; } else if (owner) owner.name += kind === 'authornote' ? `\\thanks{${text}}` : `\\textsuperscript{${SYM[(n - 1) % SYM.length]}}`;
      }
      if (authors.length === 1) p.author = authors[0].name;
    }
    if (authors.length > 1 || authors.some(a => a.lines.length)) p.authors = authors;
    each(/\\begin\{CCSXML\}[\s\S]*?\\end\{CCSXML\}/g, (x) => edit(x.index, x.index + x[0].length, ''));
    // acmart prints the concepts under a heading: 500 bold, 300 italic.
    const concepts = [];
    each(/\\ccsdesc(?![a-zA-Z])/g, (x) => {
      const o = bracket(m, src, x.index + x[0].length, '[', ']'), g = group(m, src, o ? o.end : x.index + x[0].length); if (!g) return;
      const [area, ...rest] = g.text.replace(/\s*\n\s*/g, ' ').split('~'), weight = o ? +o.text : 100;
      const set = (t) => (weight >= 500 ? `\\textbf{${t}}` : weight >= 300 ? `\\textit{${t}}` : t), last = concepts[concepts.length - 1];
      const topic = rest.map(set).join(' $\\rightarrow$ ');
      if (last && last.area === area) last.topics.push(topic); else concepts.push({ area, topics: [topic], at: x.index, name: set(area) });
      if (concepts.length > 1 || concepts[0].topics.length > 1) edit(x.index, g.end, ''); else concepts.end = g.end;
    });
    if (concepts.length) edit(concepts[0].at, concepts.end, acm ? `\\section*{CCS Concepts}\\noindent ${concepts.map(c => `• ${c.name}${c.topics[0] ? ` $\\rightarrow$ ${c.topics.join('; ')}` : ''}`).join('; ')}.\\par` : '');
    each(/\\(acmBooktitle|acmConference|acmDOI|acmISBN|acmPrice|acmYear|copyrightyear|setcopyright|received|settopmatter|shortauthors)(?![a-zA-Z])\*?/g, (x) => {
      let i = x.index + x[0].length;
      for (let n = 0; n < 4; n++) {
        const o = bracket(m, src, i, '[', ']'); if (o) { i = o.end; continue; }
        const g = /^\s*\{/.test(m.slice(i, i + 40)) ? group(m, src, i) : null; if (g) { i = g.end; continue; }
        break;
      }
      edit(x.index, i, '');
    });
    if (!speech) each(/\\keywords(?![a-zA-Z])/g, (x) => {
      const g = group(m, src, x.index + x[0].length); if (!g) return;
      if (acm) { edit(x.index, g.end, `\\section*{Keywords}\\noindent ${g.text.replace(/\s*\n\s*/g, ' ')}\\par`); return; }
      edit(x.index, g.end, `\\par\\noindent\\textbf{Keywords:} ${g.text.replace(/\s*\n\s*/g, ' ')}\\par`);
    });
    if (acm) reference();
    // ACM Reference Format, under what stands before the text (\\@mkbibcitation).
    function reference() {
      const all = [...m.matchAll(/\\(?:documentclass|settopmatter)(?![a-zA-Z])[^{}]*(?:\{[^{}]*\})?/g)].map(x => x[0]).join(' ');
      const said = [...all.matchAll(/printacmref\s*(?:=\s*(\w+))?/g)].pop(), nonacm = /[[,]\s*nonacm\s*(?:=\s*true\s*)?[,\]]/.test(all);
      if (!/\{acmart\}/.test(all) || (said ? said[1] === 'false' : nonacm)) return;
      const get = (name) => {
        let last = null;
        each(new RegExp(`\\\\${name}(?![a-zA-Z])`, 'g'), (x) => {
          const o = bracket(m, src, x.index + x[0].length, '[', ']'), got = [o ? o.text : ''];
          for (let i = o ? o.end : x.index + x[0].length, g; got.length < 5 && /^\s*\{/.test(m.slice(i, i + 40)) && (g = group(m, src, i)); i = g.end) got.push(g.text.trim());
          last = got;
        });
        return last || [''];
      };
      const one = (name, or) => { const g = get(name); return g.length > 1 ? g[1] : or; };
      const conf = get('acmConference'), year = one('acmYear', String(new Date().getFullYear()));
      const [C, short, date, venue] = conf.length > 3 ? [conf[1], conf[0] || conf[1], conf[2], conf[3]] : ['ACM Conference', "Conference'17", 'July 2017', 'Washington, DC, USA'];
      const options = (/\\documentclass\s*\[([^\]]*)\]/.exec(m) || [0, ''])[1].split(',').map(o => o.trim());
      const journal = !options.some(o => /^(?:sig|acmengage)/.test(o)) && !(options.includes('manuscript') && conf.length > 3);
      const doi = one('acmDOI', '10.1145/nnnnnnn.nnnnnnn').replace(/^https?:\/\/(?:dx\.)?doi\.org\//, '').trim(), article = one('acmArticle', ''), pages = '\\hxpages ';
      const names = (authors.length ? authors.map(a => a.name) : [p.author || '']).map(n => bare(n)).filter(Boolean), sub = one('subtitle', '');
      const list = names.length < 3 ? names.join(' and ') : `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`;
      const title = bare(p.title || '') + (sub ? ': ' + bare(sub) : '');
      const where = nonacm ? '' : journal
        ? `\\textit{${JOURNALS[one('acmJournal', '').toUpperCase()] || one('acmJournal', '')}} ${one('acmVolume', '1')}, ${one('acmNumber', '1')}${article ? `, Article~${article}` : ''} (${MONTHS[+one('acmMonth', '1')] || 'January'} ${year})${pages}.`
        : `In \\textit{${one('acmBooktitle', `Proceedings of ${C}${short === C ? '' : ` (${short})`}, ${date}, ${venue}`)}}${/\.\s*$/.test(one('acmBooktitle', '')) ? '' : '.'} ACM, New York, NY, USA${article ? `, Article~${article}` : ''}${pages}.`;
      const text = `\\par\\vspace{9pt}\\noindent{\\small\\textbf{ACM Reference Format:}}\\par\\noindent{\\small ${list}. ${year}. ${title}. ${where}${doi ? ` \\url{https://doi.org/${doi}}` : ''}}\\par `.replace(/\s*\n\s*/g, ' ');
      // After the last of the abstract, the concepts and the keywords.
      let at = -1;
      each(/\\end\s*\{abstract\}|\\ccsdesc(?![a-zA-Z])|\\keywords(?![a-zA-Z])/g, (x) => {
        const o = /ccsdesc/.test(x[0]) ? bracket(m, src, x.index + x[0].length, '[', ']') : null, g = /end/.test(x[0]) ? null : group(m, src, o ? o.end : x.index + x[0].length);
        at = Math.max(at, g ? g.end : x.index + x[0].length);
      });
      if (at < 0) { const x = /\\maketitle(?![a-zA-Z])/.exec(m); if (!x) return; at = x.index + x[0].length; }
      const e = edits.find(e => e[1] === at && e[2].trim());
      if (e) e[2] = e[2].replace(/\n*$/, nl => text + nl); else edits.push([at, at, text]);
    }
    // ICML
    const icml = { authors: [], affils: [], symbols: {}, corr: [] };
    each(/\\icmltitle(?![a-zA-Z])/g, (x) => {
      const g = group(m, src, x.index + x[0].length); if (!g) return;
      p.title = g.text; if (p.at < 0) p.at = x.index;
      edit(x.index, g.end, '');
    });
    each(/\\icmlauthor(?![a-zA-Z])/g, (x) => {
      const a = group(m, src, x.index + x[0].length), b = a && group(m, src, a.end); if (!b) return;
      icml.authors.push({ name: a.text, keys: b.text.split(',').map(k => k.trim()).filter(Boolean) });
      edit(x.index, b.end, '');
    });
    each(/\\icmlaffiliation(?![a-zA-Z])/g, (x) => {
      const a = group(m, src, x.index + x[0].length), b = a && group(m, src, a.end); if (!b) return;
      icml.affils.push({ key: a.text.trim(), text: b.text });
      edit(x.index, b.end, '');
    });
    each(/\\icmlsetsymbol(?![a-zA-Z])/g, (x) => {
      const a = group(m, src, x.index + x[0].length), b = a && group(m, src, a.end); if (!b) return;
      icml.symbols[a.text.trim()] = b.text.trim();
      edit(x.index, b.end, '');
    });
    each(/\\icmlcorrespondingauthor(?![a-zA-Z])/g, (x) => {
      const a = group(m, src, x.index + x[0].length), b = a && group(m, src, a.end); if (!b) return;
      icml.corr.push(`${a.text.trim()} \\textless{}${b.text.trim()}\\textgreater{}`);
      edit(x.index, b.end, '');
    });
    // The rest of ICML's title-block commands carry nothing to show.
    each(/\\(icmltitlerunning|icmlkeywords|printAffiliationsAndNotice)(?![a-zA-Z])/g, (x) => {
      const g = group(m, src, x.index + x[0].length);
      edit(x.index, g ? g.end : x.index + x[0].length, '');
    });
    each(/\\(begin|end)\{icmlauthorlist\}/g, (x) => edit(x.index, x.index + x[0].length, ''));
    if (icml.authors.length) p.icml = icml;
    // IEEE's Computer Society: the abstract and the index terms belong to the
    // title, as wide as the page, with a line and a diamond under them.
    if (/\\documentclass[^\n{]*compsoc[^\n{]*\{IEEEtran/i.test(m)) each(/\\IEEEtitleabstractindextext(?=\s*\{)/g, (x) => {
      const g = group(m, src, x.index + x[0].length); if (!g || p.at >= 0) return;
      p.at = x.index;
      p.abstract = true;
      edit(x.index, src.indexOf('{', x.index) + 1, mark('SPAN'));
      edit(g.end - 1, g.end, `${mark('DIAMOND')}${mark('SPANEND')}`);
    });
    each(/\\maketitle(?![a-zA-Z])/g, (x) => {
      if (p.at < 0) {
        // ACM writes the abstract before \maketitle; the title still comes first.
        const doc = m.indexOf('\\begin{document}');
        const abs = m.indexOf('\\begin{abstract}', doc < 0 ? 0 : doc);
        p.at = abs >= 0 && abs < x.index ? abs : x.index;
        // Inside \twocolumn[…] TeX loses the notes of \thanks.
        p.boxed = /\\twocolumn\s*\[(?:(?!\\begin\{document\}|\][^{}]*\n)[^])*$/.test(m.slice(Math.max(0, x.index - 300), x.index));
      }
      edit(x.index, x.index + x[0].length, '');
    });
    each(/\\maketitlesupplementary(?![a-zA-Z])/g, (x) => edit(x.index, x.index + x[0].length,
      `\\newpage ${mark('SPAN')} \\begin{center}\\Large\\textbf{${(p.title || '').replace(/\\thanks\s*\{[^{}]*\}/g, '').replace(/\s*\n\s*/g, ' ')}}\\\\[0.5em]Supplementary Material\\\\[1em]\\end{center} ${mark('SPANEND')} `));
    if (/\\usepackage\s*\[[^\]]*\baccepted\b[^\]]*\]\s*\{tmlr\}/.test(m) && !/\\usepackage\s*\[[^\]]*\bpreprint\b[^\]]*\]\s*\{tmlr\}/.test(m)) { const r = /\\(?:def\s*\\openreview|(?:re)?newcommand\s*\*?\s*\{?\\openreview\}?)\s*(?=\{)/.exec(m), g = r && group(m, src, r.index + r[0].length); p.review = g ? g.text : ' '; }
    if (p.at >= 0 && info.titleBlock && (p.title || p.author || p.icml || p.authors)) {
      info.paper = p;
      edit(p.at, p.at, mark('TITLEBLOCK'));
    }
  }

  // Top-level {…} after position i in plain text (no masking needed here).
  function braced(t, i) {
    if (t[i] !== '{') return null;
    for (let k = i, d = 0; k < t.length; k++) {
      if (t[k] === '\\') { k++; continue; }
      if (t[k] === '{') d++;
      else if (t[k] === '}' && --d === 0) return { text: t.slice(i + 1, k), end: k + 1 };
    }
    return null;
  }

  // The rows of a tabular: at each \\ of its own, with the space of \\[2pt].
  // An empty one is a line too, but not after the last \\.
  function rowsIn(t) {
    const rows = [], re = /\\(begin|end)\s*\{[^{}]*\}|\\\\\*?(?:[ \t]*\[([^\]]*)\])?|\\[^]|[{}]/g;
    let depth = 0, from = 0, skip = '';
    for (let x; (x = re.exec(t));) {
      if (x[1]) depth += x[1] === 'begin' ? 1 : -1; else if (x[0] === '{') depth++; else if (x[0] === '}') depth--;
      else if (/^\\\\/.test(x[0]) && depth <= 0) { rows.push({ text: t.slice(from, x.index).trim(), skip }); skip = x[2] || ''; from = re.lastIndex; }
    }
    const last = t.slice(from).trim();
    if (last || !rows.length) rows.push({ text: last, skip });
    return rows;
  }
  const apart = (skip) => { const k = /^\s*(-?[\d.]+)\s*(pt|bp|em|ex|cm|mm|in|pc)\s*$/.exec(skip); return k ? ` style="margin-top:${+k[1]}${k[2] === 'bp' ? 'pt' : k[2]}"` : ''; };

  // IEEE: \IEEEauthorblockN{name}\IEEEauthorblockA{affiliation} → name \\ affiliation
  function ieee(t) {
    for (const [cmd, after] of [['\\IEEEauthorblockN', '\\\\ '], ['\\IEEEauthorblockA', '']]) {
      let out = '', i = 0;
      for (let k; (k = t.indexOf(cmd, i)) >= 0;) {
        const g = braced(t, k + cmd.length + (/^\s*/.exec(t.slice(k + cmd.length))[0].length));
        if (!g) break;
        out += t.slice(i, k) + g.text + after;
        i = g.end;
      }
      t = out + t.slice(i);
    }
    return t;
  }

  const SYM = ['*', '†', '‡', '§', '¶', '‖'];
  function titleBlock(p, inline) {
    // JMLR's \name, \email and \addr, and IEEE's lists inside \thanks.
    const venue = hx.venueOf(hx.printing) || '', lined = /^(?:tmlr|jmlr)$/.test(venue);
    const plain = (t) => t && (lined ? t : t.replace(/\\email(?=\s*\{)/g, '\\texttt').replace(/\\(?:name|addr|email)(?![a-zA-Z{])/g, ' ')).replace(/\\(?:orcidlink\s*\{[^{}]*\}|orcidID\s*\{[^{}]*\}|hfil|break)(?![a-zA-Z])/g, ' ').replace(/\\IEEEcompsocitemizethanks(?![a-zA-Z])/g, '\\thanks');
    // As \maketitle does: a control space at the end of a line is a space, and
    // \footnotemark[1] is the first of the symbols. In front of \thanks both
    // marks are set in one place.
    const markOf = (n) => SYM[(n - 1) % SYM.length];
    const marks = (t) => t && t.replace(/(^|[^\\])((?:\\\\)*)\\(?=\s)/g, '$1$2 ')
      .replace(/\\footnotemark\s*\[(\d+)\](?!\s*\\thanks(?![a-zA-Z]))/g, (m, n) => `\\textsuperscript{${markOf(+n)}}`)
      .replace(/\\footnotemark\s*\[\d+\]/g, '');
    p = Object.assign({}, p, { author: marks(plain(p.author)), authors: p.authors && p.authors.map(a => Object.assign({}, a, { name: marks(plain(a.name)) })) });
    const notes = [], ieeeLook = /^ieee/.test(venue) || /\\IEEEcompsoc/.test(p.author || '');
    // \thanks{…} becomes a symbol, and its text a note under the authors.
    const thanks = (t) => {
      let out = '', i = 0;
      for (let k; (k = t.indexOf('\\thanks', i)) >= 0;) {
        const g = braced(t, k + 7 + (/^\s*/.exec(t.slice(k + 7))[0].length));
        if (!g) break;
        const items = g.text.split(/\\IEEEcompsocthanksitem(?![a-zA-Z])/);
        if (ieeeLook) { // without marks; or a list
          if (items[0].trim()) notes.push(inline(items[0].trim()));
          items.slice(1).forEach(t => notes.push(`<span class="hatex-dot">•</span>${inline(t.replace(/^\s*\[[^\]]*\]/, '').trim())}`));
          out += t.slice(i, k);
          i = g.end;
          continue;
        }
        const sym = SYM[notes.length % SYM.length];
        notes.push(`<span class="hatex-sym">${sym}</span>${inline(g.text)}`);
        out += t.slice(i, k) + `\\textsuperscript{${sym}}`;
        i = g.end;
      }
      return out + t.slice(i);
    };
    const sized = /^\s*\\(small|normalsize|large|Large|LARGE|huge|Huge)(?![a-zA-Z])/.exec(p.title || '');
    if (sized) p.title = p.title.slice(sized[0].length);
    const headline = thanks(p.title || ''); // its marks come first
    let authors = '', affils = '';
    if (p.icml) {
      const order = [];
      p.icml.authors.forEach(a => a.keys.forEach(k => { if (!p.icml.symbols[k] && !order.includes(k)) order.push(k); }));
      const used = new Set();
      authors = p.icml.authors.map(a => {
        const marks = a.keys.map(k => { if (p.icml.symbols[k]) { used.add(k); return p.icml.symbols[k]; } const n = order.indexOf(k); return n >= 0 ? String(n + 1) : ''; })
          .filter(Boolean).join(',');
        return `<span class="hatex-author-name">${inline(a.name)}</span>${marks ? `<sup>${marks}</sup>` : ''}`;
      }).join(' <span class="hatex-author-sep"></span>');
      authors = `<div class="hatex-authors hatex-authors-inline">${authors}</div>`;
      affils = order.map((k, n) => {
        const af = p.icml.affils.find(a => a.key === k);
        return af ? `<div><sup>${n + 1}</sup>${inline(af.text)}</div>` : '';
      }).join('');
      if (used.has('equal') || Object.keys(p.icml.symbols).some(k => used.has(k))) {
        Object.keys(p.icml.symbols).filter(k => used.has(k)).forEach(k =>
          notes.push(`<span class="hatex-sym">${p.icml.symbols[k]}</span>${k === 'equal' ? 'Equal contribution' : inline(k)}`));
      }
      if (p.icml.corr.length) notes.push('Correspondence to: ' + p.icml.corr.map(c => inline(c)).join(', ') + '.');
    } else if (p.authors && !p.acm && p.affil && p.affil.length && p.authors.every(a => !a.lines.length)) {
      // authblk: the names in one paragraph; UAI sets them apart.
      const names = p.authors.map(a => `<span class="hatex-author-name">${inline(thanks(a.name))}</span>`), k = names.length;
      authors = `<div class="hatex-authors${venue === 'uai' ? '' : ' hatex-authors-inline'}">${venue === 'uai' ? names.join('') : names.map((n, i) => n + (i < k - 2 ? ', ' : i === k - 2 ? (k > 2 ? ', and ' : ' and ') : '')).join('')}</div>`;
    } else if (p.authors) {
      // acmart: authors that share an affiliation share a box; one, two or
      // three boxes in a row, four in two rows.
      const boxes = [];
      p.authors.forEach(a => { const last = boxes[boxes.length - 1]; if (p.acm && last && !last.placed) { last.name += ' \\\\ ' + a.name; last.lines = [...last.lines, ...a.lines]; last.placed = a.placed; } else boxes.push(Object.assign({}, a)); });
      const row = boxes.length === 4 ? 2 : Math.min(3, boxes.length);
      authors = `<div class="hatex-authors${p.acm ? ` hatex-authors-grid" style="--hx-row:${row}` : ''}">` + boxes.map(a =>
        `<div class="hatex-author"><div class="hatex-author-name">${inline(thanks(a.name))}</div>` +
        (a.lines.length ? `<div class="hatex-author-affil">${a.lines.map(l => inline(l)).join('<br>')}</div>` : '') + '</div>').join('') + '</div>';
    } else if (p.author && /\\affiliations(?![a-zA-Z{])/.test(p.author)) {
      // IJCAI: \author{A \and B \affiliations … \emails …}
      const [names, rest] = p.author.split(/\\affiliations(?![a-zA-Z])/);
      const [aff, emails] = rest.split(/\\emails(?![a-zA-Z])/);
      authors = `<div class="hatex-authors hatex-authors-inline">${thanks(names).split(/\\(?:and|And|AND)(?![a-zA-Z])/).map(n => `<span class="hatex-author-name">${inline(n.trim())}</span>`).join('<span class="hatex-author-sep">, </span>')}</div>`;
      affils = aff.split(/\\\\(?:\s*\[[^\]]*\])?/).map(l => l.trim()).filter(Boolean).map(l => `<div>${inline(l)}</div>`).join('') +
        (emails && emails.trim() ? `<div>${inline(emails.trim())}</div>` : '');
    } else if (p.author && lined) {
      // \name, \addr and \email change the type from there on; \email also
      // goes to the right end of its line. \AND starts anew.
      const small = (t, how) => (t.trim() ? `<span class="${how}">${inline(t.trim())}</span>` : '');
      const people = thanks(p.author.replace(/\\orcidlink\s*\{[^{}]*\}/g, '') + (p.review ? ' \\\\ \\\\ \\hxreview{}' : '')).split(/\\AND(?![a-zA-Z])/);
      authors = people.map(t => {
        let how = 'hatex-au-name';
        return '<div class="hatex-authors hatex-authors-lines">' + rowsIn(t.trim()).map(r => {
          const parts = r.text.split(/\\(name|addr|email|hxreview)(?![a-zA-Z])/);
          let out = small(parts[0], how);
          for (let i = 1; i < parts.length; i += 2) {
            if (parts[i] === 'hxreview') { out += `<span class="hatex-au-plain">${inline(`\\textbf{Reviewed on OpenReview:} ${p.review}`)}</span>`; continue; }
            how = `hatex-au-${parts[i]}`;
            out += small(parts[i + 1], how) || (parts[i] === 'email' ? '' : '');
          }
          return `<div${apart(r.skip)}>${out || '&nbsp;'}</div>`;
        }).join('') + '</div>';
      }).join('');
    } else if (p.author) {
      // Each author is a tabular: its rows never break. \And puts the next one
      // beside it, \AND below.
      const table = (t) => rowsIn(t.trim()).map((r, i) => {
        const text = inline(r.text) || '&nbsp;';
        return i ? `<div${apart(r.skip)}>${text}</div>` : `<div class="hatex-author-name">${text}</div>`;
      });
      const box = (t) => { const [name, ...rest] = table(t); return `<div class="hatex-author">${name}${rest.length ? `<div class="hatex-author-affil">${rest.join('')}</div>` : ''}</div>`; };
      const side = /^(?:acl|aistats)$/.test(venue) ? /\\And(?![a-zA-Z])/ : /\\(?:and|And)(?![a-zA-Z])/;
      const lines = (t) => t.split(/\\AND(?![a-zA-Z])/).map(l => l.split(side).map(b => b.trim()).filter(Boolean)).filter(l => l.length);
      const said = thanks(ieee(p.author)).replace(/\\ANDD(?![a-zA-Z])/g, '\\AND');
      authors = lines(side.test('\\and') ? said : said.replace(/\s*\\and(?![a-zA-Z])\s*/g, ' \\textmd{and} ')).map(l => `<div class="hatex-authors">${l.map(box).join('')}</div>`).join('');
      // AISTATS: the addresses are a line of tables below the names.
      if (p.address) authors += lines(thanks(p.address)).map(l => `<div class="hatex-authors hatex-addresses">${l.map(b => `<div class="hatex-author"><div class="hatex-author-affil">${rowsIn(b).map(r => `<div${apart(r.skip)}>${inline(r.text) || '&nbsp;'}</div>`).join('')}</div></div>`).join('')}</div>`).join('');
      if (p.affiliations) affils = p.affiliations.split(/\\\\(?:\s*\[[^\]]*\])?/).map(l => l.trim()).filter(Boolean).map(l => `<div>${inline(l)}</div>`).join('');
    }
    if (p.affil && p.affil.length) affils += p.affil.map(a => `<div>${inline(plain(venue === 'uai' ? a.replace(/\s*\\\\\s*/g, ' , ') : a))}</div>`).join('');
    if (p.mail) affils += `<div class="hatex-mail">${inline(`\\texttt{${p.mail}}`)}</div>`;
    if (p.boxed) notes.length = 0;
    // \title{\LARGE \bf …}: a size of its own.
    const own = sized ? ` style="--hx-title:${{ small: 0.9, normalsize: 1, large: 1.2, Large: 1.4, LARGE: 1.7, huge: 2, Huge: 2.4 }[sized[1]]}"` : '';
    const title = p.title ? `<div class="hatex-title${sized ? ' sized' : ''}"${own} role="heading" aria-level="1">${inline(headline.trim().replace(/(?:\\\\(?:\s*\[[^\]]*\])?\s*)+$/, ''))}</div>` : '';
    // Without a \date LaTeX's own classes print today's, on a printed page only.
    // Those of a conference or a journal have no place for it.
    if (venue) p.date = '';
    const today = !p.icml && (p.date == null || /^\\today\s*$/.test(p.date.trim()));
    const date = today ? `<div class="hatex-date hatex-today">${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</div>` : p.date && p.date.trim() && !/^\\today\s*$/.test(p.date.trim()) ? `<div class="hatex-date">${inline(p.date)}</div>` : '';
    return `<div class="hatex-span hatex-titleblock${p.abstract ? ' with-abstract' : ''}">${title}${authors}` +
      (affils ? `<div class="hatex-affiliations">${affils}</div>` : '') + date +
      (notes.length ? `<div class="hatex-title-notes">${notes.map(n => `<div>${n}</div>`).join('')}</div>` : '') + '</div>';
  }

  // ── Papers: the bibliography from a .bbl or a .bib ──
  // \bibliography{…} (or biblatex's \printbibliography) is replaced by the
  // .bbl as given, or by what BibTeX makes of the .bib and the .bst. Without
  // a style it is a thebibliography with the entries the text cites: author-year labels for natbib's \citep/\citet
  // styles, numbers otherwise. It is set on one line, so the lines after it
  // keep their numbers.
  function prepareBibliography(src, m, info, edit, each, options) {
    const at = /\\(?:bibliography\s*\{[^}]*\}|printbibliography(?:\s*\[[^\]]*\])?)/.exec(m);
    if (!at) return;
    let bib = '';
    const put = () => { if (bib) edit(at.index, at.index + at[0].length, bib.replace(/\s*\n\s*/g, ' ').trim()); };
    if (options.bbl) {
      bib = listOf(options.bbl, options);
    } else if (hx.Bib) {
      const cites = [], cited = [];
      let all = false;
      each(/\\(?:no)?cite[a-zA-Z]*\*?\s*(?:\[[^\]]*\]\s*){0,2}\{([^}]*)\}/g, (x) => { cites.push([x.index, x[1]]); });
      // \IEEEtitleabstractindextext is set before the notes of the \author.
      const front = /\\IEEEtitleabstractindextext(?=\s*\{)/.exec(m), people = front && /\\author(?![a-zA-Z])/.exec(m);
      if (people && people.index < front.index) {
        const end = (group(m, src, front.index + front[0].length) || { end: front.index }).end;
        cites.forEach(c => { if (c[0] > people.index && c[0] < front.index) c[0] = end + c[0] / src.length; });
        cites.sort((a, b) => a[0] - b[0]);
      }
      for (const [, keys] of cites) keys.split(',').map(k => k.trim()).filter(Boolean).forEach(k => {
        if (k === '*') all = true; else if (!cited.includes(k)) cited.push(k);
      });
      const style = (/\\bibliographystyle\s*\{([^}]*)\}/.exec(m) || [])[1] || '';
      const program = options.bst || (options.bst === undefined && !/^\\print/.test(at[0]) ? hx.bstOf(style.trim()) : '');
      if (program && !/^\\print/.test(at[0])) {
        // As BibTeX does it; what it cannot do is done below.
        try { bib = listOf(hx.bibtex(program, options.bib, cited, { all }).bbl, options); } catch (e) { bib = ''; }
        if (/\\bibitem/.test(bib)) { put(); return; }
        bib = '';
      }
      const entries = hx.Bib.parse(String(options.bib));
      const byKey = new Map(entries.map(e => [e.key, e]));
      const keys = (all ? cited.concat(entries.map(e => e.key).filter(k => !cited.includes(k))) : cited).filter(k => byKey.has(k));
      const how = hx.citeStyle(hx.printing || src), aaai = hx.venueOf(hx.printing || src) === 'aaai';
      const numeric = how.mode ? how.mode === 'numbers' || (how.mode === 'authoryear' && how.nat && hx.numbersOnly(style.trim())) : /\\usepackage\s*(?:\[[^\]]*\])?\s*\{(?:cvpr|iccv|wacv)\}/.test(m) || !/\\cite[pt]\b|\\citeauthor\b|\\citealp\b/.test(m) ||
        /^(plain|unsrt|abbrv|alpha)$|^(ieee|IEEE|splncs|ACM-Reference-Format)/.test(style.trim());
      const last = (a) => a.replace(/[{}]/g, '').trim().split(/\s+/).pop() || '';
      const year = (e) => (e.fields.year || (e.fields.date || '').slice(0, 4) || '').replace(/[^\d]/g, '') || 'n.d.';
      const shortOf = (e) => {
        const a = hx.Bib.authorList(e.fields.author || e.fields.editor || '').map(last);
        return a.length === 0 ? (e.fields.title || e.key).split(/\s+/).slice(0, 3).join(' ') :
          a.length === 1 ? a[0] : a.length === 2 ? `${a[0]} and ${a[1]}` : aaai && a.length === 3 ? `${a[0]}, ${a[1]}, and ${a[2]}` : `${a[0]} et~al.`;
      };
      let list = keys.map(k => byKey.get(k));
      if (!numeric) list.sort((a, b) => shortOf(a).localeCompare(shortOf(b)) || year(a).localeCompare(year(b)));
      else if (!/unsrt|ieeetr|IEEEtran|IEEEbib|iclr|corlabbrvnat/.test(style) && !/sorting\s*=\s*none/.test(m)) {
        // "von Last First", as BibTeX sorts them.
        const name = (a) => {
          const t = a.replace(/[{}\\"'`^~.-]/g, '').trim();
          if (t.includes(',')) return t.replace(/\s*,\s*/g, ' ');
          const w = t.split(/\s+/), von = w.findIndex((x, i) => i > 0 && i < w.length - 1 && /^[a-z]/.test(x)), at = von > 0 ? von : w.length - 1;
          return [...w.slice(at), ...w.slice(0, at)].join(' ');
        };
        const key = (e) => [String(e.fields.author || e.fields.editor || e.fields.title || '').split(/\s+and\s+/i).map(name).join('  '), year(e), e.fields.title || ''].join('   ').toLowerCase();
        const keyed = new Map(list.map(e => [e, key(e)]));
        list.sort((a, b) => (keyed.get(a) < keyed.get(b) ? -1 : keyed.get(a) > keyed.get(b) ? 1 : 0));
      }
      const seen = {};
      list.forEach(e => { const t = shortOf(e) + '|' + year(e); seen[t] = (seen[t] || 0) + 1; });
      const n = {};
      const items = list.map(e => {
        const text = hx.Bib.entry(e, style);
        let label = '';
        if (!numeric || how.nat) {
          const t = shortOf(e) + '|' + year(e);
          const suffix = seen[t] > 1 ? String.fromCharCode(97 + (n[t] = (n[t] || 0) + 1) - 1) : '';
          label = `[${shortOf(e)}(${year(e)}${suffix})]`;
        }
        return `\\bibitem${label}{${e.key}} ${text}`;
      });
      if (items.length) bib = `\\begin{thebibliography}{${items.length}} ${items.join(' ')} \\end{thebibliography}`;
    }
    put();
  }
  // The entries of a .bbl. The definitions before the first are for BibTeX's
  // own page.
  function listOf(bbl, options) {
    const text = hx.expand(String(bbl), options).replace(/(^|[^\\])%[^\n]*/g, '$1');
    const list = /\\begin\{thebibliography\}\s*\{[^{}]*\}/.exec(text), first = text.indexOf('\\bibitem');
    return list && first > 0 ? list[0] + text.slice(first) : text;
  }

  function prepareBeamer(src, m, info, edit, each) {
    // Title page data; the core drops \title and friends, so they are kept here.
    each(/\\(title|subtitle|author|institute|date)(?![a-zA-Z])/g, (x) => {
      const short = bracket(m, src, x.index + x[0].length, '[', ']');
      const g = group(m, src, short ? short.end : x.index + x[0].length);
      if (!g) return;
      info.meta[x[1]] = g.text;
      if (short) info.meta[x[1] + 'Short'] = short.text;
      edit(x.index, g.end, '');
    });
    // Sections live between frames: they feed \tableofcontents.
    each(/\\(section|subsection)\*?(?![a-zA-Z])/g, (x) => {
      const short = bracket(m, src, x.index + x[0].length, '[', ']');
      const g = group(m, src, short ? short.end : x.index + x[0].length);
      if (!g) return;
      if (x[1] === 'section') info.sections.push(short ? short.text : g.text);
      edit(x.index, g.end, '');
    });
    // Frames.
    let n = 0;
    each(/\\begin\{frame\}/g, (x) => {
      let i = x.index + x[0].length;
      const ov = bracket(m, src, i, '<', '>'); if (ov) i = ov.end;
      const opt = bracket(m, src, i, '[', ']'); if (opt) i = opt.end;
      const title = group(m, src, i); if (title) i = title.end;
      const sub = title && group(m, src, i); if (sub) i = sub.end;
      const flags = [];
      if (opt) {
        const o = opt.text.split(',').map(s => s.trim());
        if (o.includes('plain')) flags.push('plain');
        if (o.includes('t')) flags.push('top');
        if (o.includes('b')) flags.push('bottom');
      }
      n++;
      edit(x.index, i, mark('SLIDE', [n].concat(flags).join(' ')) +
        (title ? mark('TITLE', '', title.text) : '') + (sub ? mark('SUBTITLE', '', sub.text) : ''));
    });
    each(/\\end\{frame\}/g, (x) => edit(x.index, x.index + x[0].length, mark('SLIDEEND')));
    each(/\\(frametitle|framesubtitle)(?![a-zA-Z])/g, (x) => {
      const ov = bracket(m, src, x.index + x[0].length, '<', '>');
      const g = group(m, src, ov ? ov.end : x.index + x[0].length);
      if (g) edit(x.index, g.end, mark(x[1] === 'frametitle' ? 'TITLE' : 'SUBTITLE', '', g.text));
    });
    each(/\\(titlepage|maketitle)(?![a-zA-Z])/g, (x) => edit(x.index, x.index + x[0].length, mark('TITLEPAGE')));
    each(/\\tableofcontents(?![a-zA-Z])(\s*\[[^\]]*\])?/g, (x) => edit(x.index, x.index + x[0].length, mark('TOC')));
    // Overlays: every step is shown at once.
    each(/\\pause(?![a-zA-Z])(\s*\[[^\]]*\])?/g, (x) => edit(x.index, x.index + x[0].length, ''));
    each(/(\\(?:item|only|onslide|uncover|visible|invisible|alt|temporal|alert|structure|action|textbf|textit|emph|color|textcolor|includegraphics|frametitle|framesubtitle|begin\{(?:block|alertblock|exampleblock|itemize|enumerate)\})\*?)\s*<[^<>{}\n$\\]*>/g,
      (x) => edit(x.index + x[1].length, x.index + x[0].length, ''));
    each(/\\onslide(?![a-zA-Z])(?!\s*[<{])/g, (x) => edit(x.index, x.index + x[0].length, ''));
    each(/\\(note)(?![a-zA-Z])/g, (x) => {
      const o = bracket(m, src, x.index + x[0].length, '[', ']');
      const g = group(m, src, o ? o.end : x.index + x[0].length);
      if (g) edit(x.index, g.end, '');
    });
    each(/\\alert(?![a-zA-Z])/g, (x) => edit(x.index, x.index + x[0].length, '\\textcolor{hxalert}'));
    each(/\\structure(?![a-zA-Z])/g, (x) => edit(x.index, x.index + x[0].length, '\\textbf'));
  }

  // ── HTML ──
  const MARK_RE = /<h4\b[^>]*>\s*(?:<span class="latex-line"[^>]*><\/span>\s*)*@@HX([A-Z]+)(?: ([^@]*))?@@\s*([\s\S]*?)<\/h4>/g;

  function wrappers(html) {
    return html.replace(MARK_RE, (all, kind, arg = '', text) => {
      switch (kind) {
        case 'COLS': return `<div class="hatex-cols hatex-multicols" style="--hx-cols:${+arg || 2}"><div class="hatex-cols-flow">`;
        case 'COLSEND': return '</div></div>';
        case 'COLBREAK': return '<div class="hatex-colbreak"></div>';
        case 'SPAN': return '<div class="hatex-span">';
        case 'SPANEND': return '</div>';
        case 'DIAMOND': return '<div class="hatex-diamond"><span>✦</span></div>';
        case 'BLOCK': return `<div class="hatex-block ${arg}">` + (text.trim() ? `<div class="hatex-block-title">${text}</div>` : '') + '<div class="hatex-block-body">';
        case 'BLOCKEND': return '</div></div>';
        case 'COLUMNS': return `<div class="hatex-columns${arg ? ' ' + arg : ''}">`;
        case 'COLUMN': return `<div class="hatex-column"${+arg ? ` style="flex:0 1 ${+arg}%"` : ''}>`;
        case 'COLUMNEND': case 'COLUMNSEND': return '</div>';
        case 'GUJI': return `<div class="hatex-guji-wrap"><div class="hatex-guji"${+arg ? ` style="--hx-guji-chars:${+arg}"` : ''}>`;
        case 'GUJIEND': return '</div></div>';
        case 'VERT': return `<div class="hatex-vertical-wrap"><div class="hatex-vertical"${+arg ? ` style="--hx-guji-chars:${+arg}"` : ''}>`;
        case 'VERTEND': return '</div></div>';
        default: return all; // slide markers, handled by deck()
      }
    });
  }

  // Old books have no modern punctuation: a reader marks a full stop with a
  // small circle beside the character (句) and a pause with a dot (讀), and
  // there are no quotation or title marks. Inside guji, punctuation becomes
  // those marks (the original character stays in the text for copying).
  const HEAD = '<h4\\b[^>]*>\\s*(?:<span class="latex-line"[^>]*><\\/span>\\s*)*';
  const GUJI_RE = new RegExp('(' + HEAD + '@@HXGUJI(?: [^@]*)?@@[\\s\\S]*?<\\/h4>)([\\s\\S]*?)(' + HEAD + '@@HXGUJIEND@@)', 'g');
  function judou(body) {
    return body.replace(/(<[^>]*>)|([，、；：,;:])|([。！？.!?])|([「」『』《》〈〉“”‘’·])/g, (all, tag, dou, ju) =>
      tag ? tag : dou ? `<span class="hatex-dou">${dou}</span>` : ju ? `<span class="hatex-ju">${ju}</span>` : '');
  }

  function finish(html, info, inline) {
    html = html.replace(MARK_RE, (all, kind) => kind === 'TITLEBLOCK' ? (info.paper ? titleBlock(info.paper, inline) : '') : all);
    html = html.replace(GUJI_RE, (all, open, body, close) => open + judou(body) + close);
    html = html.replace(/<span class="latex-sc">@@HXJZ@@/g, '<span class="hatex-jiazhu">');
    html = wrappers(html);
    if (info.beamer) return deck(html, info, inline);
    if (!info.twocolumn) return html;
    const cols = (part) => (part.trim() ? `<div class="hatex-cols hatex-twocolumn"><div class="hatex-cols-flow">${part}</div></div>` : '');
    // What follows \onecolumn stands outside the columns.
    let out = '', two = true, depth = 0, from = 0;
    const TAG = /<div class="latex-break" data-break="page" data-columns="([12])"><\/div>|<(\/?)(?:div|section|figure|blockquote|ul|ol|li|table|details)\b[^>]*>/g;
    for (let t; (t = TAG.exec(html));) {
      if (!t[1]) { depth += t[2] ? -1 : 1; continue; }
      if (depth) continue;
      const part = html.slice(from, t.index);
      out += (two ? cols(part) : part) + t[0];
      two = t[1] === '2';
      from = t.index + t[0].length;
    }
    return out + (two ? cols(html.slice(from)) : html.slice(from));
  }

  function deck(html, info, inline) {
    const [W, H] = info.size;
    const meta = {};
    for (const k of ['title', 'subtitle', 'author', 'institute', 'date', 'titleShort', 'authorShort']) {
      if (info.meta[k] != null) meta[k] = inline(info.meta[k].replace(/\s*\\and(?![a-zA-Z])\s*/g, ', ').replace(/\\inst\s*\{([^}]*)\}/g, '\\textsuperscript{$1}'));
    }
    const parts = html.split(/<h4\b[^>]*>\s*(?:<span class="latex-line"[^>]*><\/span>\s*)*@@HXSLIDE ([^@]*)@@\s*<\/h4>/);
    let before = parts[0], after = '';
    const slides = [];
    for (let i = 1; i < parts.length; i += 2) {
      const flags = parts[i].split(' ');
      let body = parts[i + 1] || '';
      const end = body.search(/<h4\b[^>]*>\s*(?:<span class="latex-line"[^>]*><\/span>\s*)*@@HXSLIDEEND@@/);
      if (end >= 0) {
        const rest = body.slice(end).replace(/^<h4\b[^>]*>[\s\S]*?<\/h4>/, '');
        body = body.slice(0, end);
        if (i + 2 >= parts.length) after = rest; else if (rest.trim()) body += rest;
      }
      let title = '', subtitle = '', titlepage = false;
      body = body.replace(MARK_RE, (all, kind, arg, text) => {
        if (kind === 'TITLE') { if (!title) title = text; return ''; }
        if (kind === 'SUBTITLE') { if (!subtitle) subtitle = text; return ''; }
        if (kind === 'TITLEPAGE') { titlepage = true; return titlePage(meta); }
        if (kind === 'TOC') return '<ul class="hatex-toc">' + info.sections.map(s => `<li>${inline(s)}</li>`).join('') + '</ul>';
        return all;
      });
      slides.push({ flags, title, subtitle, titlepage, body });
    }
    const N = slides.length;
    const foot = meta.authorShort || meta.author || '';
    const shortTitle = meta.titleShort || meta.title || '';
    const out = slides.map((s, k) => {
      const cls = ['hatex-slide'].concat(s.flags.slice(1)).concat(s.titlepage ? ['titlepage'] : []).join(' ');
      // Classed divs rather than header/footer/section/h1, so a page's own
      // element styles can't leak into the slides.
      const head = s.title ? `<div class="hatex-slide-title" role="heading" aria-level="2">${s.title}${s.subtitle ? `<small>${s.subtitle}</small>` : ''}</div>` : '';
      const plain = s.flags.includes('plain') || s.titlepage;
      const footer = plain ? '' : `<div class="hatex-slide-foot"><span>${foot}</span><span>${shortTitle}</span><span>${k + 1} / ${N}</span></div>`;
      return `<div class="hatex-slide-frame"><div class="${cls}" role="group" aria-roledescription="slide" aria-label="${k + 1} / ${N}" data-slide="${k + 1}">${head}` +
        `<div class="hatex-slide-body"><div class="hatex-slide-content">${s.body}</div></div>${footer}</div></div>`;
    }).join('');
    return (before.trim() ? before : '') +
      `<div class="hatex-deck" data-w="${W}" data-h="${H}" style="--hx-ratio:${W}/${H}">${out}</div>` + after;
  }

  function titlePage(meta) {
    const row = (k, attrs) => meta[k] ? `<div class="hatex-tp-${k}"${attrs || ''}>${meta[k]}</div>` : '';
    return '<div class="hatex-titlepage">' + row('title', ' role="heading" aria-level="1"') + row('subtitle') + row('author') +
      row('institute') + row('date') + '</div>';
  }

  hx.extend = { prepare, finish };
  hx.mask = masked;
})();
