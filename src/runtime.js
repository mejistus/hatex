// hatex runtime: puts parseLatex() output into a page and does what the HTML
// can't do by itself — \resizebox fitting, TikZ pictures (pre-rendered SVG or
// live TikZJax), in-document links (\ref, \eqref, \cite, footnotes), copy
// buttons on code and click-to-zoom figures.
//
// window.HaTeX = { version, toHTML, create, open, pack, use, parse, render, pages, enhance, layout, lint,
//                  images, embedImages, standalone, tikzSvgs, Bib }
(function () {
  'use strict';

  const DEFAULTS = {
    embedImages: true,    // \includegraphics files become base64 data URIs in the page
    tikzSvgBase: 'tikz/', // pre-rendered pictures live at <tikzSvgBase><hash>.svg; null skips the lookup
    tikzLive: true,       // compile pictures without an SVG in the browser (TikZJax, ~6 MB on first use)
    tikzErrors: false,    // show TeX errors in place of a failed picture (listens to the console)
    tikzjaxBase: 'https://cdn.jsdelivr.net/npm/@drgrice1/tikzjax@1.0.0-beta24/dist/',
    copyButtons: true,
    deckBar: true,        // the bar above a deck: slide count, double-click hint, Present button
    zoom: true,
    animate: true,        // false: links jump without scrolling or flashing, zoom has no fade
  };
  const selfUrl = typeof hatexUrl === 'string' ? hatexUrl : '';
  const hasDOM = typeof document !== 'undefined';
  const optionsOf = new WeakMap(); // root element → options it was enhanced with

  // The easy way in (src/paper.js): a paper that finds its own files.
  // options: a workdir, or { workdir, ...any other option }.
  function create(options) {
    return hx.createPaper(options, { parse, enhance, standalone, lint, selfUrl, version: HaTeX.version });
  }

  // A paper in one file: an item, a zip or an arXiv source (src/archive.js).
  // source: a URL (a path in Node), or a File, Blob or bytes.
  function open(source, options) {
    return hx.openPaper(source, options, { parse, enhance, standalone, lint, selfUrl, version: HaTeX.version });
  }

  // Files → an item. files: { name: text or bytes }; gives { bytes, head }.
  const pack = (files, options) => hx.archive.pack(files, options);

  // Hand in KaTeX / Prism where they aren't globals (Node, bundlers).
  function use(libs) {
    if (libs && libs.katex) window.katex = libs.katex;
    if (libs && libs.Prism) window.Prism = libs.Prism;
    return HaTeX;
  }

  // LaTeX → HTML: the core, src/html.js. `parse` is its older name.
  const { toHTML, inline } = hx;
  const parse = toHTML;

  function render(target, source, options) {
    const root = typeof target === 'string' ? document.querySelector(target) : target;
    if (!root) throw hx.fail('no-target', `no element matches ${target}`);
    root.classList.add('hatex');
    root.innerHTML = parse(source, options);
    return enhance(root, options);
  }

  function enhance(root, options) {
    const opts = Object.assign({}, DEFAULTS, options);
    root.classList.add('hatex');
    optionsOf.set(root, opts);
    if (opts.tikzErrors) root.setAttribute('data-hatex-tikz-errors', '');
    setupDecks(root);
    layout(root);
    if (hasDOM && document.fonts && document.fonts.ready) document.fonts.ready.then(() => layout(root));
    wrapCodeLines(root);
    if (opts.copyButtons) addCopyButtons(root);
    if (opts.zoom) makeZoomable(root);
    loadTikz(root, opts);
    if (opts.embedImages === 'lazy') embedWhenSeen(root, opts);
    else if (opts.embedImages) embedImages(root, opts);
    return root;
  }

  // ── Self-contained output (src/embed.js) ──
  // Puts the \includegraphics files into the document itself. An HTML string
  // gives a new string; an element is changed in place, and the promise is
  // fulfilled with it once every image that can be embedded is.
  function embedImages(target, options) {
    if (typeof target === 'string' && target.includes('<')) return hx.embed.embedInHtml(target, options);
    const root = typeof target === 'string' ? document.querySelector(target) : target;
    if (!root) return Promise.resolve(target);
    return hx.embed.embedInElement(root, Object.assign({}, optionsOf.get(root), options)).then(failed => {
      root.dispatchEvent(new CustomEvent('hatex:images', { bubbles: true, detail: { failed } }));
      return root;
    });
  }

  // embedImages: 'lazy' reads each image when the reader comes near it.
  function embedWhenSeen(root, opts) {
    if (!window.IntersectionObserver) { embedImages(root, opts); return; }
    const imgs = hx.embed.holdImages(root, opts);
    if (!imgs.length) return;
    const seen = new IntersectionObserver((entries) => {
      const only = entries.filter(e => e.isIntersecting).map(e => e.target);
      if (!only.length) return;
      only.forEach(img => seen.unobserve(img));
      hx.embed.embedInElement(root, Object.assign({}, opts, { only })).then(() => {
        const moved = only.some(img => !img.hasAttribute('height'));
        only.forEach(img => img.classList.remove('hatex-waiting'));
        if (moved) Promise.all(only.map(img => img.decode().catch(() => {}))).then(() => layout(root));
      });
    }, { rootMargin: '800px 0px' });
    imgs.forEach(img => seen.observe(img));
  }

  // A LaTeX source as the text of one HTML file that needs nothing else.
  function standalone(source, options) {
    return hx.embed.standalone(source, options, {
      parse, version: HaTeX.version, selfUrl,
      tikzDefaults: { tikzSvgBase: DEFAULTS.tikzSvgBase, tikzjaxBase: DEFAULTS.tikzjaxBase },
      tikzCompiled, fixTikzFontFaces,
    });
  }

  const rootOf = (el) => el.closest('.hatex');
  const optsFor = (el) => optionsOf.get(rootOf(el)) || DEFAULTS;
  const reducedMotion = () => hasDOM && window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const still = (el) => reducedMotion() || optsFor(el).animate === false;
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // ── Layout ──
  // Everything that depends on the rendered width: which wide items span
  // both columns, \resizebox fitting, and slide scaling. Runs again on
  // resize, when fonts arrive and when a TikZ picture lands.
  function layout(root) {
    if (!root || !hasDOM) return;
    requestAnimationFrame(() => {
      // An app that has dealt the text out over pages of its own marks the
      // element: nothing on them is moved or fitted again.
      if (root.hasAttribute('data-hatex-pages')) { root.querySelectorAll('.hatex-deck').forEach(fitDeck); return; }
      unpaginate(root);
      layoutNotes(root);
      paginate(root);
      columnize(root);
      fitDisplays(root);
      fitBoxesNow(root);
      hx.typeset.fills([root]);
      root.querySelectorAll('.hatex-deck').forEach(fitDeck);
    });
  }

  // ── Interlinear notes (\jiazhu) ──
  // A note is set in two small lines inside one line of text: its box is as
  // long as half its characters. In vertical guji text a note that doesn't
  // fit where it stands continues at the top of the next column, as in old
  // books, instead of leaving a gap: it is split into pieces that each fit.
  const isMark = (n) => n.parentElement && n.parentElement.matches('.hatex-ju, .hatex-dou');
  function noteChars(el) {
    let n = 0;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let t; (t = walker.nextNode());) if (!isMark(t)) n += [...t.data.replace(/\s/g, '')].length;
    return n;
  }
  const sizeNote = (j) => j.style.setProperty('--hx-jz', Math.max(1, Math.ceil(noteChars(j) / 2)));

  // The first `count` characters of a note move into a new piece before it.
  function splitNote(j, count) {
    const walker = document.createTreeWalker(j, NodeFilter.SHOW_TEXT);
    let seen = 0, end = null;
    for (let t; (t = walker.nextNode());) {
      if (isMark(t)) continue;
      const chars = [...t.data];
      for (let i = 0, off = 0; i < chars.length; off += chars[i].length, i++) {
        if (/\s/.test(chars[i])) continue;
        if (++seen === count) { end = { node: t, offset: off + chars[i].length }; break; }
      }
      if (end) break;
    }
    if (!end) return null;
    const range = document.createRange();
    range.setStart(j, 0);
    range.setEnd(end.node, end.offset);
    // A mark right after the cut belongs with the first piece.
    const next = end.node.nextSibling;
    if (end.offset === end.node.data.length && next && next.nodeType === 1 && next.matches('.hatex-ju, .hatex-dou')) range.setEndAfter(next);
    const piece = j.cloneNode(false);
    piece.appendChild(range.extractContents());
    j.before(piece);
    sizeNote(piece);
    sizeNote(j);
    return piece;
  }

  // ── Leaves (guji, vertical) ──
  // A vertical text wider than the page doesn't scroll sideways: it is cut
  // into leaves (頁) as wide as the page, stacked from top to bottom, the way
  // a thread-bound book turns a scroll into pages. Each cut falls between two
  // columns, never inside a note or beside a 句讀 mark. On the next layout
  // the leaves are joined again and cut for the new width.
  const LEAF = '.hatex-guji, .hatex-vertical';
  function unpaginate(root) {
    root.querySelectorAll('.hatex-leaves').forEach(wrap => {
      const [first, ...rest] = wrap.querySelectorAll(':scope > .hatex-guji, :scope > .hatex-vertical');
      rest.forEach(leaf => { joinInto(first, leaf); leaf.remove(); });
      if (first) { first.normalize(); first.style.width = ''; }
      wrap.classList.remove('hatex-leaves');
    });
  }
  // Moves b's content to the end of a, gluing back elements a cut split.
  function joinInto(a, b) {
    while (b.firstChild) {
      const n = b.firstChild, last = a.lastChild;
      if (n.nodeType === 1 && n.hasAttribute('data-hx-cont') && last && last.nodeType === 1 && last.tagName === n.tagName) {
        joinInto(last, n);
        n.remove();
      } else a.appendChild(n);
    }
  }
  function paginate(root) {
    root.querySelectorAll('.hatex-guji-wrap, .hatex-vertical-wrap').forEach(wrap => {
      let leaf = wrap.querySelector(LEAF);
      if (!leaf || !wrap.clientWidth) return;
      // guji leaves are sheets of --hx-guji-aspect (width to height; 4/3 by
      // default, a landscape page), set from right to left where the page
      // has room for more than one; plain vertical text uses leaves as wide
      // as the page.
      const cs = getComputedStyle(leaf);
      const frame = ['borderLeftWidth', 'borderRightWidth', 'paddingLeft', 'paddingRight'].reduce((n, k) => n + parseFloat(cs[k]), 0);
      const pitch = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.9;
      let sheet = wrap.clientWidth;
      if (leaf.classList.contains('hatex-guji')) {
        // A whole number of columns, as near the aspect as the page allows,
        // so that no part-column is left ruled at the edge.
        let cols = Math.round((leaf.getBoundingClientRect().height * aspectOf(leaf) - frame) / pitch);
        while (cols > 1 && cols * pitch + frame > wrap.clientWidth) cols--;
        sheet = Math.max(1, cols) * pitch + frame;
      }
      const leaves = [leaf];
      for (let guard = 0; guard < 400 && leaf.getBoundingClientRect().width > sheet + 1; guard++) {
        wrap.classList.add('hatex-leaves');
        const next = cutLeaf(leaf, sheet);
        if (!next) break;
        leaves.push(leaf = next);
      }
      // Every leaf has the frame of a full one, as in a book: the last is
      // not narrower, its text just ends, and the ruled columns after it
      // stay empty.
      // The width set is the content's: the frame's border and padding come on top.
      if (leaves.length > 1) leaves.forEach(l => { l.style.width = (sheet - frame) + 'px'; });
    });
  }
  // --hx-guji-aspect as a number: "4/3", "1.414" or "3 / 4".
  function aspectOf(el) {
    const v = getComputedStyle(el).getPropertyValue('--hx-guji-aspect').trim();
    const m = /^([\d.]+)\s*(?:\/\s*([\d.]+))?$/.exec(v);
    const a = m ? parseFloat(m[1]) / (m[2] ? parseFloat(m[2]) : 1) : NaN;
    return a > 0 ? a : 4 / 3;
  }

  // Cuts leaf after as many columns as fit in `width`; returns the new leaf.
  function cutLeaf(leaf, width) {
    const cs = getComputedStyle(leaf);
    const box = leaf.getBoundingClientRect();
    const right = box.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight);
    const extra = box.width - (box.right - box.left) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft) +
      parseFloat(cs.borderRightWidth) + parseFloat(cs.paddingRight);
    const pitch = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.9;
    const cols = Math.max(1, Math.floor((width - extra + 1) / pitch));
    const limit = right - cols * pitch + pitch / 2; // a unit whose right edge is left of this starts column cols + 1
    // Units: a note, or a character outside notes and marks.
    const walker = document.createTreeWalker(leaf, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: (n) => n.nodeType === 1
        ? (n.matches('.hatex-jiazhu') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP)
        : (n.parentElement.closest('.hatex-jiazhu, .hatex-ju, .hatex-dou') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    const range = document.createRange();
    let at = null;
    for (let n; !at && (n = walker.nextNode());) {
      if (n.nodeType === 1) {
        const r = n.getBoundingClientRect();
        if (r.width && r.right < limit) { range.setStartBefore(n); at = true; }
        continue;
      }
      const chars = [...n.data];
      for (let i = 0, off = 0; i < chars.length; off += chars[i].length, i++) {
        if (/\s/.test(chars[i])) continue;
        const cr = document.createRange();
        cr.setStart(n, off); cr.setEnd(n, off + chars[i].length);
        const r = cr.getBoundingClientRect();
        if (r.width && r.right < limit) { range.setStart(n, off); at = true; break; }
      }
    }
    if (!at) return null;
    range.setEndAfter(leaf.lastChild);
    // The elements cut in two are those around the cut. They are marked on the
    // new side, to be glued back later; what merely comes first there, such as
    // a whole note, is not, or it would be glued into the mark before it.
    let split = 0;
    for (let e = range.startContainer; e !== leaf; e = e.parentNode) if (e.nodeType === 1) split++;
    const frag = range.extractContents();
    for (let e = frag.firstElementChild; e && split > 0; e = e.firstElementChild, split--) e.setAttribute('data-hx-cont', '');
    const next = leaf.cloneNode(false);
    next.appendChild(frag);
    leaf.after(next);
    return next;
  }

  function layoutNotes(root) {
    root.querySelectorAll('.hatex-jiazhu').forEach(j => {
      // Put back pieces from an earlier layout, then size.
      if (j.dataset.jz) {
        const id = j.dataset.jz;
        let next = j.nextElementSibling;
        while (next && next.dataset && next.dataset.jz === id) { j.append(...next.childNodes); const n2 = next.nextElementSibling; next.remove(); next = n2; }
      }
      sizeNote(j);
    });
    root.querySelectorAll('.hatex-guji').forEach(g => {
      const cs = getComputedStyle(g);
      const box = g.getBoundingClientRect();
      const bottom = box.bottom - parseFloat(cs.borderBottomWidth) - parseFloat(cs.paddingBottom);
      const top = box.top + parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop);
      const pitch = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.9;
      let id = 0;
      for (const j of [...g.querySelectorAll('.hatex-jiazhu')]) {
        j.dataset.jz = ++id;
        let cur = j;
        for (let guard = 0; guard < 20; guard++) {
          const r = cur.getBoundingClientRect();
          const half = parseFloat(getComputedStyle(cur).fontSize);
          // A zero-size probe marks where the text before the note ends; if
          // that is in the previous column, the note should start there.
          const probe = document.createElement('span');
          cur.before(probe);
          const pen = probe.getBoundingClientRect();
          probe.remove();
          const wrapped = pen.right > r.right + pitch / 2 && bottom - pen.bottom >= half;
          const avail = wrapped ? bottom - pen.bottom : bottom - r.top;
          if (!wrapped && r.bottom <= bottom + 1) break; // fits where it is
          // Cut, then check the piece really landed where it should (in the
          // gap, or down to the foot of this column); if not, cut shorter.
          let placed = false;
          for (let perLine = Math.floor(avail / half); perLine >= 1 && !placed; perLine--) {
            const piece = splitNote(cur, perLine * 2);
            if (!piece) break;
            const pr = piece.getBoundingClientRect();
            placed = pr.bottom <= bottom + 1 && (wrapped ? Math.abs(pr.right - pen.right) < pitch / 2 : Math.abs(pr.right - r.right) < pitch / 2);
            if (placed) piece.dataset.jz = id;
            else { cur.prepend(...piece.childNodes); piece.remove(); sizeNote(cur); }
          }
          if (!placed) break;
        }
      }
    });
  }

  // ── Columns ──
  // Two-column documents and multicols. CSS multi-column layout misplaces
  // KaTeX's inline maths in Safari, so the runtime lays the columns out
  // itself: the flow is cut into chunks at every full-width item (section
  // headings, the abstract, figure* and table*), and each chunk is shared
  // out over side-by-side columns of about equal height. Everything else
  // stays in its column, as in LaTeX: an equation too wide for it is scaled
  // down to fit. A reader only ever goes down one short column and up to
  // the next. Below a minimum width it stays one column.
  function columnize(root) {
    root.querySelectorAll('.hatex-cols-flow').forEach(flow => {
      const box = flow.parentElement;
      const doc = box.classList.contains('hatex-twocolumn');
      flow.querySelectorAll(':scope > .hatex-cols-chunk').forEach(chunk => {
        chunk.querySelectorAll(':scope > .hatex-col').forEach(c => c.replaceWith(...c.childNodes));
        chunk.replaceWith(...chunk.childNodes);
      });
      const n = doc ? 2 : parseInt(getComputedStyle(box).getPropertyValue('--hx-cols'), 10) || 2;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const gap = (doc ? 2.4 : 2) * rem;
      const min = doc ? parseFloat(getComputedStyle(box).getPropertyValue('--hx-cols-min')) || 50 : 32;
      if (n < 2 || flow.clientWidth < min * rem) return;

      const chunks = [];
      let chunk = null;
      [...flow.childNodes].forEach(node => {
        if (node.nodeType === 1 && node.matches('h2, .latex-abstract, .hatex-span, .hatex-cols')) {
          chunk = null;
          return;
        }
        if (!chunk) {
          if (node.nodeType !== 1 && !node.textContent.trim()) return;
          chunk = document.createElement('div');
          chunk.className = 'hatex-cols-chunk';
          node.before(chunk);
          chunks.push(chunk);
        }
        chunk.appendChild(node);
      });
      chunks.forEach(c => balance(c, n, gap));
    });
  }

  // Share a chunk's content out over n side-by-side columns of about equal
  // height. A column can break before any block; inside a theorem, proof,
  // quote, list, bibliography or footnotes before any of its paragraphs or
  // items; and inside a
  // paragraph just before or after a displayed equation. The break closest
  // to an even share wins; a \columnbreak forces it, and a heading never
  // ends a column.
  function balance(chunk, n, gap) {
    const nodes = [...chunk.childNodes];
    const cols = [];
    for (let i = 0; i < n; i++) {
      const c = document.createElement('div');
      c.className = 'hatex-col';
      cols.push(c);
    }
    chunk.style.gap = gap + 'px';
    chunk.append(...cols);
    cols[0].append(...nodes);
    fitDisplays(cols[0]); // heights as they will be
    for (let c = 0; c < n - 1; c++) {
      const from = cols[c];
      const forced = from.querySelector(':scope > .hatex-colbreak');
      let node = forced ? forced.nextSibling : null;
      if (!forced) {
        const target = from.scrollHeight / (n - c);
        let best = null;
        for (const p of breakPoints(from)) {
          if (!best || Math.abs(p.y - target) < Math.abs(best.y - target)) best = p;
        }
        node = best && best.node;
      }
      if (!node) continue;
      node = splitUpTo(node, from);
      const move = [];
      for (let k = node; k; k = k.nextSibling) move.push(k);
      cols[c + 1].append(...move);
    }
  }

  // Candidate places to start the next column, with their height in the
  // column: [{ node, y }], where the column would start at `node`.
  function breakPoints(col) {
    const out = [];
    const total = col.scrollHeight;
    const add = (node, y) => {
      if (!node || y <= 0 || y >= total) return;
      const prev = node.previousElementSibling;
      if (prev && /^H[2-6]$/.test(prev.tagName)) return; // a heading never ends a column
      out.push({ node, y });
    };
    const walk = (el, depth) => {
      [...el.children].forEach((k, i) => {
        if (getComputedStyle(k).display.startsWith('inline')) return; // never inside a line
        if (i > 0 || el === col) add(k, k.offsetTop);
        if (depth > 3) return;
        if (k.matches('div.latex-theorem, blockquote, ul, ol, li, div.latex-center, div.latex-bib, div.latex-footnotes')) walk(k, depth + 1);
        else if (k.tagName === 'P') {
          k.querySelectorAll(':scope > .katex-display').forEach(d => {
            const prev = d.previousElementSibling;
            const start = prev && prev.classList.contains('latex-anchor') ? prev : d;
            if (start.previousSibling) add(start, d.offsetTop);
            if (d.nextSibling && d.nextSibling.textContent.trim()) add(d.nextSibling, d.offsetTop + d.offsetHeight);
          });
        }
      });
    };
    walk(col, 0);
    return out;
  }

  // Make `node` start a top-level block of `col` by splitting each element
  // between them: everything from `node` on moves into a copy of its parent.
  function splitUpTo(node, col) {
    while (node.parentElement && node.parentElement !== col) {
      const parent = node.parentElement;
      const rest = parent.cloneNode(false);
      rest.removeAttribute('id');
      rest.removeAttribute('data-line');
      rest.classList.add('hatex-split-after');
      if (parent.tagName === 'OL') {
        const before = [...parent.children].indexOf(node);
        rest.setAttribute('start', (parseInt(parent.getAttribute('start'), 10) || 1) + before);
      }
      for (let k = node; k;) { const next = k.nextSibling; rest.appendChild(k); k = next; }
      parent.classList.add('hatex-split-before');
      parent.after(rest);
      node = rest;
    }
    return node;
  }

  // KaTeX centres a formula across the full width and pins its number to
  // the right edge, so a numbered equation needs the number's width (and a
  // gap) clear on both sides of the formula.
  function displayWidth(d) {
    const html = d.querySelector('.katex-html');
    if (!html) return 0;
    let formula = 0, line = 0, tag = 0;
    for (const part of html.children) {
      const w = part.getBoundingClientRect().width;
      if (part.classList.contains('tag')) tag = w;
      else if (part.classList.contains('newline')) line = 0; // a \\ in the formula: the widest line counts
      else formula = Math.max(formula, line += w);
    }
    return formula + (tag ? 2 * (tag + 20) : 0);
  }

  // On pages TeX's own rule (tex.web, "finishing a displayed formula"; amsmath
  // goes row by row): a number that comes near moves the formula to the left.
  // One that is still too wide is squeezed a little, else its number goes on
  // a line of its own, and what then does not fit sticks out.
  const SQUEEZE = 0.955;
  function placeDisplays(all) {
    const todo = all.map(d => {
      const html = d.querySelector('.katex-html');
      if (!html) return null;
      const bases = [...html.children].filter(c => c.classList.contains('base')), tags = [...html.querySelectorAll(':scope > .tag .text, :scope > .tag > .mord')];
      let w = 0, line = 0;
      for (const part of html.children) {
        if (part.classList.contains('newline')) line = 0;
        else if (part.classList.contains('base')) w = Math.max(w, line += part.getBoundingClientRect().width);
      }
      const z = d.getBoundingClientRect().width, boxes = tags.map(t => t.getBoundingClientRect()).filter(r => r.width), em = parseFloat(getComputedStyle(html).fontSize), e = Math.max(0, ...boxes.map(r => r.width)), q = e ? e + em : 0;
      const it = { d, html };
      if (!z || !bases.length) return null;
      if (w + q <= z) return e && (z - w) / 2 < 2 * e ? { ...it, pad: e } : null;
      const rows = boxes.length && html.querySelector(':scope > .tag > .vlist-t') && bases.length === 1 && html.querySelectorAll(':scope > .base > .mtable > [class*="col-align"]:first-child > .vlist-t > .vlist-r:first-child > .vlist > span').length > 1;
      if (rows) {
        const left = Math.min(...bases.map(b => b.getBoundingClientRect().left));
        let right = 0;
        for (const l of html.querySelectorAll('.base .mord, .base .mclose, .base .mpunct, .base .mrel, .base .mbin')) {
          const r = l.getBoundingClientRect();
          if (r.right - left > right && r.height < 4 * em && boxes.some(b => r.top < b.bottom - 1 && r.bottom > b.top + 1)) right = r.right - left;
        }
        if (right + q <= z) return w <= z ? { ...it, pad: Math.max(0, z - w - 2 * Math.min((z - w) / 2, z - q - right)) } : null;
        return { ...it, zoom: z / (w + q), pad: e };
      }
      if (z / (w + q) >= SQUEEZE) return { ...it, zoom: z / (w + q), pad: e };
      if (!e) return null;
      const down = Math.max(...bases.flatMap(b => [...b.querySelectorAll(':scope > .strut')]).map(s => -(parseFloat(s.style.verticalAlign) || 0))) * em;
      return { ...it, below: Math.max(em * 1.2, down + em * 0.85), zoom: z / w >= SQUEEZE && w > z ? z / w : 0 };
    });
    all.forEach((d, i) => {
      const t = todo[i];
      d.classList.toggle('tag-below', !!(t && t.below));
      if (!t) return;
      if (t.zoom) d.style.zoom = (Math.floor(t.zoom * 1000) / 1000).toString();
      if (t.pad) t.html.style.paddingRight = t.pad.toFixed(2) + 'px';
      if (t.below) d.style.setProperty('--below', t.below.toFixed(2) + 'px');
    });
  }

  // ── \resizebox{\linewidth}{!}{...} ──
  // Scale the content down to the available width (not below 55%, after
  // which it scrolls instead).
  // A display equation too wide for its line (a column, or the page on a
  // narrow screen) is scaled down until it fits, number included. It never
  // scrolls: a typeset page has no scrollbars.
  // `from`: an element, or the equations themselves.
  function fitDisplays(from, paper) {
    // All are measured, then all are scaled: in turns, the browser would lay
    // the whole paper out again for every equation.
    const all = from.querySelectorAll ? [...from.querySelectorAll('.katex-display')] : from;
    all.forEach(d => { if (d.style.zoom) d.style.zoom = ''; });
    if (paper) return placeDisplays(all);
    // Both on screen, so a scaled slide or column measures alike.
    const sizes = all.map(d => [displayWidth(d), d.getBoundingClientRect().width]);
    all.forEach((d, i) => {
      const [need, room] = sizes[i];
      if (need > room && room > 0) d.style.zoom = (Math.floor(room / need * 1000) / 1000).toString();
    });
  }

  function fitBoxesNow(root) {
    const all = [...root.querySelectorAll('.latex-fit')].filter(box => box.firstElementChild);
    all.forEach(box => { if (box.firstElementChild.style.zoom) box.firstElementChild.style.zoom = ''; });
    const sizes = all.map(box => [box.clientWidth, box.firstElementChild.scrollWidth]);
    all.forEach((box, i) => {
      const inner = box.firstElementChild, [avail, need] = sizes[i];
      if (avail > 0 && need > avail) inner.style.zoom = Math.max(0.55, avail / need).toFixed(3);
    });
  }

  // ── Slides ──
  // A deck is a column of slide frames. Each slide is laid out at a fixed
  // design size (beamer's, e.g. 960x540 for 16:9, 768x576 for 4:3) and
  // scaled to its frame, so it looks the same at any width; content taller
  // than a slide is shrunk to fit. "Present" shows one slide at a time.
  function setupDecks(root) {
    const opts = optionsOf.get(root) || DEFAULTS;
    root.querySelectorAll('.hatex-deck:not([data-ready])').forEach(deck => {
      deck.dataset.ready = '1';
      const W = +deck.dataset.w, H = +deck.dataset.h;
      deck.querySelectorAll('.hatex-slide').forEach(s => { s.style.width = W + 'px'; s.style.height = H + 'px'; });
      const frames = [...deck.querySelectorAll('.hatex-slide-frame')];
      if (opts.deckBar) {
        const bar = document.createElement('div');
        bar.className = 'hatex-deck-bar';
        bar.innerHTML = `<span>${frames.length} slides · double-click one to present from it</span>` +
          '<button type="button" class="hatex-present">Present</button>';
        deck.prepend(bar);
        bar.querySelector('button').addEventListener('click', () => present(deck, 0));
      }
      frames.forEach((f, i) => f.addEventListener('dblclick', () => { if (!deck.classList.contains('hatex-presenting')) present(deck, i); }));
      if (window.ResizeObserver) new ResizeObserver(() => requestAnimationFrame(() => fitDeck(deck))).observe(deck);
    });
  }

  // A slide is never taller than the space it's seen in (the scrolling pane
  // around it, or the window), so a whole slide is always on screen.
  function viewHeight(el) {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const oy = getComputedStyle(p).overflowY;
      if ((oy === 'auto' || oy === 'scroll') && p.clientHeight > 0) return p.clientHeight;
    }
    return window.innerHeight;
  }

  function fitDeck(deck) {
    const W = +deck.dataset.w, H = +deck.dataset.h;
    const presenting = deck.classList.contains('hatex-presenting');
    const bar = deck.querySelector('.hatex-deck-bar');
    const maxW = Math.max(240, (viewHeight(deck) - (bar ? bar.offsetHeight : 0) - 40) * W / H);
    deck.querySelectorAll('.hatex-slide-frame').forEach(frame => {
      frame.style.maxWidth = presenting ? '' : Math.round(maxW) + 'px';
      if (!frame.offsetParent && !presenting) return;
      const slide = frame.firstElementChild;
      slide.style.transform = `scale(${frame.clientWidth / W})`;
      const body = slide.querySelector('.hatex-slide-body'), content = body && body.firstElementChild;
      if (!content) return;
      content.style.zoom = '';
      // Text rewraps as it shrinks, so the height at one zoom does not predict
      // the next: search for the largest zoom that fits, down to 0.5.
      const room = body.clientHeight;
      if (!(content.scrollHeight > room + 1)) return;
      let lo = 0.5, hi = 1;
      for (let k = 0; k < 7; k++) {
        const z = Math.floor((lo + hi) * 500) / 1000;
        content.style.zoom = z;
        if (content.scrollHeight * z <= room + 1) lo = z; else hi = z;
      }
      content.style.zoom = lo;
    });
  }

  function present(deck, start) {
    const frames = [...deck.querySelectorAll('.hatex-slide-frame')];
    let i = Math.max(0, Math.min(frames.length - 1, start));
    const show = () => {
      frames.forEach((f, k) => f.classList.toggle('current', k === i));
      fitDeck(deck);
    };
    const go = (d) => { i = Math.max(0, Math.min(frames.length - 1, i + d)); show(); };
    const onKey = (e) => {
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); go(1); }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); go(-1); }
      else if (e.key === 'Home') { i = 0; show(); }
      else if (e.key === 'End') { i = frames.length - 1; show(); }
      else if (e.key === 'Escape') stop();
    };
    const onClick = (e) => {
      if (e.target.closest('a, button')) return;
      go(e.clientX < window.innerWidth / 3 ? -1 : 1);
    };
    // The wheel: a notch turns one slide. A swipe on a trackpad sends a long
    // run of events that dies away, and turns one slide too.
    let heard = 0, turned = 0, sum = 0, last = 0, coasting = false;
    const onWheel = (e) => {
      if (e.ctrlKey) return; // zooming
      e.preventDefault();
      const by = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      const d = by * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
      const now = performance.now(), size = Math.abs(d), before = last;
      if (!size) return;
      if (now - heard > 120) { sum = 0; coasting = false; }
      heard = now;
      last = size;
      if (now - turned < 250 || (coasting && size < 100 && size <= before)) return;
      if (sum * d < 0) sum = 0;
      sum += d;
      if (Math.abs(sum) < 40) return;
      go(sum > 0 ? 1 : -1);
      sum = 0;
      turned = now;
      coasting = true;
    };
    const onFs = () => { if (!document.fullscreenElement) stop(); };
    // The double-click that started presenting selected a word; don't show it.
    if (window.getSelection) window.getSelection().removeAllRanges();
    function stop() {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFs);
      deck.removeEventListener('click', onClick);
      deck.removeEventListener('wheel', onWheel);
      deck.classList.remove('hatex-presenting');
      frames.forEach(f => f.classList.remove('current'));
      if (document.fullscreenElement === deck && document.exitFullscreen) document.exitFullscreen().catch(() => {});
      requestAnimationFrame(() => { fitDeck(deck); frames[i].scrollIntoView({ block: 'center' }); });
    }
    deck.classList.add('hatex-presenting');
    show();
    document.addEventListener('keydown', onKey);
    deck.addEventListener('click', onClick);
    deck.addEventListener('wheel', onWheel, { passive: false });
    if (deck.requestFullscreen) {
      deck.requestFullscreen().then(() => {
        document.addEventListener('fullscreenchange', onFs);
        fitDeck(deck);
      }).catch(() => {});
    }
  }

  // ── In-document links ──
  // \ref, \eqref, \cite and footnotes scroll to their target without touching
  // the URL, then flash it.
  function followLink(e) {
    const a = e.target.closest('.hatex a[href^="#tex"]');
    if (!a) return;
    const root = rootOf(a);
    let target = root.querySelector('#' + CSS.escape(a.getAttribute('href').slice(1)));
    if (!target) return;
    e.preventDefault();
    // Equation anchors are empty markers: flash the equation that follows.
    if (target.classList.contains('latex-anchor')) {
      const eq = target.nextElementSibling;
      if (eq && eq.classList.contains('katex-display')) target = eq;
    }
    if (still(a)) {
      target.scrollIntoView({ block: 'center' });
      return;
    }
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    target.classList.remove('latex-flash');
    void target.offsetWidth;
    target.classList.add('latex-flash');
  }

  // ── Code blocks ──
  // ── Code lines ──
  // Long code lines wrap (see hatex.css). So that a wrapped part isn't taken
  // for a line of its own, each line becomes a block with a hanging indent:
  // its continuation sits under the line's own indentation, one step in.
  // The newline stays at the end of each line, so copying is unchanged.
  // Prism's spans can run across lines (a long string or comment); they are
  // closed at the end of each line and opened again on the next.
  function wrapCodeLines(root) {
    root.querySelectorAll('pre > code:not([data-hatex-lines])').forEach(code => {
      code.setAttribute('data-hatex-lines', '');
      const parts = code.innerHTML.match(/<[^>]*>|[^<]+/g) || [];
      const lines = [];
      let open = [], line = '';
      const finish = () => { lines.push(line + '</span>'.repeat(open.length)); line = open.join(''); };
      for (const part of parts) {
        if (part[0] === '<') {
          if (part[1] === '/') open.pop(); else if (!part.endsWith('/>')) open.push(part);
          line += part;
          continue;
        }
        const pieces = part.split('\n');
        pieces.forEach((piece, k) => {
          if (k > 0) { line += '\n'; finish(); }
          line += piece;
        });
      }
      if (line.replace(/<[^>]*>/g, '')) finish();
      const first = +code.dataset.first || 0, every = +code.dataset.step || 1;
      code.innerHTML = lines.map((html, i) => {
        const lead = /^[ \t]*/.exec(html.replace(/<[^>]*>/g, ''))[0];
        const indent = [...lead].reduce((n, c) => n + (c === '\t' ? 8 - n % 8 : 1), 0);
        return `<span class="hatex-code-line" ${first && (first + i) % every === 0 ? ` data-n="${first + i}"` : ''} style="--hx-indent:${indent}">${html}</span>`;
      }).join('');
    });
  }

  function addCopyButtons(root) {
    root.querySelectorAll('pre').forEach(pre => {
      if (pre.querySelector('.hatex-copy')) return;
      const btn = document.createElement('button');
      btn.className = 'hatex-copy';
      btn.type = 'button';
      btn.textContent = 'copy';
      btn.addEventListener('click', async () => {
        const code = pre.querySelector('code') || pre;
        try { await navigator.clipboard.writeText(code.textContent); btn.textContent = 'copied'; }
        catch (_) { btn.textContent = 'press ⌘C'; }
        setTimeout(() => { btn.textContent = 'copy'; }, 1400);
      });
      pre.appendChild(btn);
    });
  }

  // ── Click to zoom ──
  // TikZ pictures arrive after the rest, so this also runs when one lands.
  function makeZoomable(scope) {
    scope.querySelectorAll('img, .latex-tikz svg').forEach(el => {
      if (el.dataset.zoom) return;
      el.dataset.zoom = '1';
      el.classList.add('hatex-zoomable');
      el.addEventListener('click', () => openZoom(el));
    });
  }

  function openZoom(el) {
    const overlay = document.createElement('div');
    overlay.className = 'hatex-zoom';
    const instant = still(el);
    if (instant) overlay.style.transition = 'none';
    // The overlay sits outside .hatex, so it borrows the page's paper colour.
    const paper = getComputedStyle(el).getPropertyValue('--hx-paper').trim();
    if (paper) overlay.style.setProperty('--hx-paper', paper);
    const copy = el.cloneNode(true);
    copy.classList.remove('hatex-zoomable');
    copy.removeAttribute('style');
    overlay.appendChild(copy);
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('open'));
    const close = () => {
      overlay.classList.remove('open');
      document.removeEventListener('keydown', onKey);
      setTimeout(() => overlay.remove(), instant ? 0 : 200);
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    overlay.addEventListener('click', close);
    document.addEventListener('keydown', onKey);
  }

  // ── TikZ ──
  // Each picture is <div class="latex-tikz" data-tikz-hash="…"> holding its
  // code in <script type="text/x-tikz">. A pre-rendered <hash>.svg is used
  // when there is one; otherwise TikZJax (real TeX in WebAssembly) compiles it.
  const tikzMissing = new Set(); // SVG URLs known not to exist
  const tikzFetched = new Map(); // SVG URL → its text, so a re-render puts it back without a flash
  const tikzCompiled = new Map(); // hash → SVG compiled in this session, so a re-render doesn't compile again
  const loaded = { fonts: false, script: false };

  // TikZJax's Computer Modern fonts claim an ascent of 0.1em (hhea), where
  // the glyphs reach 0.75em. Browsers that size text by those numbers (Chrome
  // and Safari on macOS) then think a label is a thin strip at its baseline
  // and may leave the top of it unpainted, e.g. half a word after going full
  // screen. So the faces are declared again with ascent-override and
  // descent-override (Chrome, Firefox); the transparent stroke on TikZ text
  // in hatex.css covers browsers without them (Safari).
  function loadTikzFonts(base) {
    if (loaded.fonts) return;
    loaded.fonts = true;
    if (document.querySelector('style[data-hatex-tikz-fonts]')) return; // a standalone file has them inside
    const link = () => {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = base + 'fonts.css';
      document.head.appendChild(css);
    };
    if (typeof fetch !== 'function') { link(); return; }
    const from = new URL(base + 'fonts.css', document.baseURI);
    fetch(from).then(r => r.ok ? r.text() : Promise.reject(new Error(r.status))).then(text => {
      const style = document.createElement('style');
      style.dataset.hatexTikzFonts = '';
      style.textContent = fixTikzFontFaces(text, from);
      document.head.appendChild(style);
    }).catch(link);
  }
  function fixTikzFontFaces(css, from) {
    return css
      .replace(/url\((['"]?)(?!data:)([^'")]+)\1\)/g, (m, q, u) => `url("${new URL(u, from).href}")`)
      .replace(/@font-face\s*\{/g, '@font-face { ascent-override: 75%; descent-override: 25%; line-gap-override: 0%;');
  }
  function loadTikzJaxScript(base) {
    loadTikzFonts(base);
    if (loaded.script) return;
    loaded.script = true;
    const js = document.createElement('script');
    js.src = base + 'tikzjax.js';
    document.head.appendChild(js);
  }

  // Put a picture on screen. TikZJax's viewBox ends exactly at the outline of
  // the drawing, cutting off the outer half of every line along its edges,
  // and TeX's default 0.4pt line comes out at about 0.64 CSS px here: a
  // horizontal edge that falls between two pixel rows all but disappears.
  // So on screen the viewBox gets 1pt of room on each side and every line
  // is drawn 0.2pt heavier (text is stroke="none" and stays as it is).
  // Saved SVG files are left exactly as TeX made them.
  function showTikzSvg(svg) {
    if (!svg || svg.hasAttribute('data-hatex-shown')) return;
    svg.setAttribute('data-hatex-shown', '');
    const vb = svg.viewBox && svg.viewBox.baseVal;
    if (vb && vb.width) {
      const pad = 1;
      svg.setAttribute('viewBox', [vb.x - pad, vb.y - pad, vb.width + 2 * pad, vb.height + 2 * pad].join(' '));
      ['width', 'height'].forEach(dim => {
        const v = svg.getAttribute(dim), n = parseFloat(v);
        if (n) svg.setAttribute(dim, (n + 2 * pad) + v.replace(/^[\d.]+/, ''));
      });
    }
    svg.querySelectorAll('[stroke-width]').forEach(el => {
      const w = parseFloat(el.getAttribute('stroke-width'));
      if (w >= 0) el.setAttribute('stroke-width', +(w + 0.2).toFixed(4));
    });
    scaleTikzSvg(svg);
  }

  // TeX sizes are in pt; show pictures 1.2× so their 10pt labels match the
  // body text (1.8× on a slide, whose text is larger).
  function scaleTikzSvg(svg) {
    const w = parseFloat(svg && svg.getAttribute('width'));
    if (!w) return;
    const k = svg.closest('.hatex-slide') ? 1.8 : 1.2;
    svg.style.width = (w * 4 / 3 * k).toFixed(1) + 'px';
    svg.style.height = 'auto';
    // Its width can change which items span columns or how a slide fits.
    layout(svg.closest('.hatex'));
  }

  async function prerenderedTikz(url) {
    if (tikzMissing.has(url)) return null;
    try {
      const resp = await fetch(url);
      const text = resp.ok ? await resp.text() : '';
      if (text.trim().startsWith('<svg')) {
        tikzFetched.set(url, text);
        return text;
      }
    } catch (_) {}
    tikzMissing.add(url);
    return null;
  }

  function loadTikz(root, opts) {
    root.querySelectorAll('.latex-tikz[data-tikz-hash]:not([data-tikz-state])').forEach(async (box) => {
      box.dataset.tikzState = 'loading';
      const pending = box.querySelector('script[type="text/x-tikz"]');
      const hash = box.dataset.tikzHash;
      // A standalone file has the picture in place already.
      const own = [...box.children].find(c => c.localName === 'svg');
      if (own) {
        showTikzSvg(own);
        box.dataset.tikzState = 'static';
        if (opts.zoom) makeZoomable(box);
        return;
      }
      const url = opts.tikzSvgBase != null ? opts.tikzSvgBase + hash + '.svg' : null;
      // Pictures seen before in this session go in synchronously.
      const svg = tikzCompiled.get(hash) || (url && tikzFetched.get(url)) ||
        (url ? await prerenderedTikz(url) : null) ||
        (opts.tikzRead ? await opts.tikzRead(hash).catch(() => null) : null);
      if (!box.isConnected) return;
      if (svg) {
        loadTikzFonts(opts.tikzjaxBase);
        box.innerHTML = svg;
        showTikzSvg(box.querySelector('svg'));
        box.dataset.tikzState = 'static';
        if (opts.zoom) makeZoomable(box);
        return;
      }
      if (!opts.tikzLive || !pending) {
        box.dataset.tikzState = 'missing';
        return;
      }
      // A fresh <script type="text/tikz"> is what TikZJax's observer picks up.
      box.appendChild(Object.assign(document.createElement('div'), { className: 'latex-tikz-status' }));
      const live = document.createElement('script');
      live.type = 'text/tikz';
      [...pending.attributes].forEach(a => { if (a.name !== 'type') live.setAttribute(a.name, a.value); });
      if (opts.tikzErrors) { live.setAttribute('data-show-console', 'true'); watchTikzConsole(); }
      live.textContent = pending.textContent;
      pending.replaceWith(live);
      box.dataset.tikzState = 'live';
      loadTikzJaxScript(opts.tikzjaxBase);
      updateTikzProgress();
    });
  }

  // TikZJax compiles one picture at a time and only on a reader's first
  // visit, so say how far along it is instead of showing bare spinners.
  function updateTikzProgress() {
    const boxes = [...document.querySelectorAll('.hatex .latex-tikz[data-tikz-state="live"]')];
    const done = document.querySelectorAll('.hatex .latex-tikz[data-tikz-state="compiled"]').length;
    const total = boxes.length + done;
    boxes.forEach((box, i) => {
      const label = box.querySelector('.latex-tikz-status');
      if (!label) return;
      label.textContent = total > 1
        ? `Compiling with TeX… ${done + 1} of ${total}${i ? ' (queued)' : ''}`
        : 'Compiling with TeX… (first time only)';
    });
  }

  function tikzFinished(e) {
    // Only pictures HaTeX rendered: a page may compile TikZ of its own.
    const box = e.target.closest && e.target.closest('.hatex .latex-tikz[data-tikz-hash]');
    if (!box) return;
    const hash = box.dataset.tikzHash;
    const svg = svgFile(e.target);
    tikzCompiled.set(hash, svg);
    // A re-render may have replaced this box while TeX was busy; its
    // successor, still waiting in the queue, takes the result now.
    const boxes = [...document.querySelectorAll(`.hatex .latex-tikz[data-tikz-hash="${hash}"][data-tikz-state="live"]`)];
    if (box.isConnected) {
      box.dataset.tikzState = 'compiled';
      delete box.dataset.tikzError;
      const label = box.querySelector('.latex-tikz-status');
      if (label) label.remove();
      showTikzSvg(e.target);
      if (optsFor(box).zoom) makeZoomable(box);
    }
    boxes.filter(b => b !== box).forEach(b => {
      b.innerHTML = svg;
      showTikzSvg(b.querySelector('svg'));
      b.dataset.tikzState = 'compiled';
      if (optsFor(b).zoom) makeZoomable(b);
    });
    updateTikzProgress();
    [...new Set([box, ...boxes])].filter(b => b.isConnected).forEach(b =>
      b.dispatchEvent(new CustomEvent('hatex:tikz', { bubbles: true, detail: { hash, svg } })));
  }

  // TeX prints its log to the console (data-show-console); pictures compile
  // one at a time, so a "!" line belongs to the picture still waiting.
  let consoleWatched = false;
  function watchTikzConsole() {
    if (consoleWatched) return;
    consoleWatched = true;
    ['log', 'error', 'warn'].forEach(kind => {
      const orig = console[kind].bind(console);
      console[kind] = (...args) => {
        try { noteTikzLog(args.map(a => (a && a.stack) || String(a)).join(' ')); } catch (_) {}
        orig(...args);
      };
    });
  }
  function noteTikzLog(line) {
    const failed = /^!\s?(.+)/m.exec(line);
    const crashed = line.includes('Could not find file input.dvi');
    if (!failed && !crashed) return;
    const box = document.querySelector('.hatex[data-hatex-tikz-errors] .latex-tikz[data-tikz-state="live"]');
    if (!box || box.dataset.tikzError) return;
    const message = failed ? failed[1].trim() : 'TeX could not produce the picture';
    // TeX stops at the first "!" error, so the picture will not appear.
    box.dataset.tikzError = message;
    box.dataset.tikzState = 'failed';
    box.innerHTML = `<div class="latex-tikz-error">TikZ: ${esc(message)}</div>`;
    updateTikzProgress();
    box.dispatchEvent(new CustomEvent('hatex:tikz-error', {
      bubbles: true, detail: { hash: box.dataset.tikzHash, message },
    }));
  }

  // The SVG file to save as <hash>.svg so the next visit skips compiling.
  function svgFile(svg) {
    const copy = svg.cloneNode(true);
    copy.removeAttribute('style');
    copy.removeAttribute('data-zoom');
    copy.removeAttribute('data-hatex-shown');
    copy.classList.remove('hatex-zoomable');
    if (!copy.getAttribute('class')) copy.removeAttribute('class');
    return copy.outerHTML + '\n';
  }

  // Pictures in `root` that were compiled live in this session, as the files
  // to put under tikzSvgBase: [{ hash, file: '<hash>.svg', svg }].
  function tikzSvgs(root) {
    const hashes = [...root.querySelectorAll('.latex-tikz[data-tikz-hash]')].map(box => box.dataset.tikzHash);
    return [...new Set(hashes)].filter(h => tikzCompiled.has(h))
      .map(hash => ({ hash, file: hash + '.svg', svg: tikzCompiled.get(hash) }));
  }

  // ── Checks ──
  // Structural problems in a source: [{ line, severity, message }]. The blog
  // front-matter checks are left out unless asked for.
  function lint(source, options) {
    const all = hx.lintSource(source);
    return options && options.frontMatter ? all : all.filter(p => !/front matter/i.test(p.message));
  }

  // Local image paths the source refers to: [{ path, line }].
  function images(source) {
    return hx.referencedImages(source);
  }

  if (hasDOM) {
    document.addEventListener('click', followLink);
    document.addEventListener('tikzjax-load-finished', tikzFinished);
    let queued = false;
    window.addEventListener('resize', () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        document.querySelectorAll('.hatex').forEach(layout);
      });
    });
  }

  // LaTeX as printed pages, the text first and the figures as they come
  // (src/lazy.js). The page has HaTeX's and KaTeX's stylesheets already;
  // paper.pages sees to them itself.
  function pages(target, source, options) {
    const box = typeof target === 'string' ? document.querySelector(target) : target;
    if (!box) throw hx.fail('no-target', `no element matches ${target}`);
    const o = Object.assign({}, options), html = o.html || parse(source, o);
    return hx.viewPages(box, Promise.resolve({ html, page: hx.pageSetup(source || '', { columns: html.includes('hatex-twocolumn') ? 2 : 1 }), enhance, files: o }), o);
  }

  hx.fitDisplays = fitDisplays;
  const HaTeX = {
    version: '__VERSION__',
    Error: hx.Error,
    toHTML, pageSetup: hx.pageSetup, create, open, pack, use, parse, render, pages, enhance, layout, lint, images, embedImages, standalone, tikzSvgs,
    Bib: hx.Bib,
  };
  window.HaTeX = HaTeX;
  if (typeof module === 'object' && module && module.exports) module.exports = HaTeX;
})();
