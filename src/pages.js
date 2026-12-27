// Articles as printed pages: the paper size, margins, columns and
// type of the document class, from HaTeX's pageSetup() (src/layout.js).
//
// The rendered blocks are laid out once in a single flow as wide as a column,
// and then dealt out: each column takes blocks until it is full. A paragraph,
// list, theorem, code block or bibliography is cut between two lines, never
// leaving a single line behind; a heading stays with what follows it. Figures
// and tables go where LaTeX puts them: to the top of the column, to its foot,
// where they stand ([h]), or to the next column (or page, when they are as
// wide as the page) while the text runs on. Footnotes stand at the foot of the
// column that refers to them.
//
// \onecolumn and \twocolumn start a page that is set in the other way.
//
// Nothing is copied, only moved, so line links, figures that are still
// loading and compiled TikZ pictures all keep working. What has yet to come is
// kept at the start of every page: when a figure arrives and changes a height,
// only the pages from there on are set again.
//
// The lines are broken by src/typeset.js; src/cuts.js cuts the blocks.
//
//   hx.paging.fonts(setup, maths)     loads the fonts of these pages: a promise
//   hx.paging.faces(box)              loads the others that are used: a promise
//   hx.paging.late(box)               true if fonts have come since its pages were set
//   hx.paging.prepare(box, setup)     wraps freshly rendered HTML (before HaTeX.enhance)
//   hx.paging.patch(box, html, setup, keep) the same paper with changes: keeps what is equal
//   hx.paging.paginate(box, ms, pause) deals it out over sheets; with ms, stops after that time:
//                                     at the end of a page, or with `pause` in the middle of one
//   hx.paging.unfinished(box)         true if it stopped: the next paginate goes on from there
//   hx.paging.touched(box, el)        el changed its size: the next paginate starts from there
//   hx.paging.onchange = (box) => {}  asked when a height changed
//   hx.paging.fit(box)                scales the sheets to the box's width
//   hx.paging.sheets(box), .page(box, scroller) the sheets; the number of the one in view
hx.paging = (() => {
  'use strict';
  const WHOLE = '.hatex-cols, .hatex-guji, .hatex-vertical, .hatex-jiazhu, .latex-tikz'; // HaTeX lays these out itself
  const NOT_PICTURES = 'table, svg, canvas, figure, figcaption, .latex-minipage, .latex-subfloat, .katex'; // what a line of pictures has not
  const INLINE = /^(?:#text|SPAN|A|EM|STRONG|B|I|U|S|SUB|SUP|CODE|SMALL|BR|MARK)$/;
  const states = new WeakMap();
  const make = (cls, tag = 'div') => Object.assign(document.createElement(tag), { className: cls });
  const { HEADING, FLOAT, rect, blank, px, split, glueIn, badness } = hx.cuts;

  // The blocks of rendered HTML, as pages are made of them. cols: it has two
  // columns, at least somewhere. sigs: what each of them was rendered as,
  // without the lines of the source it came from.
  function blocksOf(box, page) {
    const isDoc = (n) => n.nodeType === 1 && n.matches('.hatex-twocolumn'), cols = [...box.childNodes].some(isDoc);
    const nodes = [...box.childNodes].flatMap(n => (isDoc(n) ? [...n.childNodes].flatMap(f => (f.nodeType === 1 && f.matches('.hatex-cols-flow') ? [...f.childNodes] : [f])) : [n]));
    // Loose text between blocks gets a block of its own.
    const blocks = [];
    let run = null;
    nodes.forEach(n => {
      if (n.nodeType === 8 || (blank(n) && !run)) return;
      if (INLINE.test(n.nodeName)) {
        if (!run) blocks.push(run = make('a4-run'));
        run.appendChild(n);
      } else { run = null; blocks.push(n); }
    });
    // A heading that runs in with the text is the first of its words.
    if (page.classes.includes('h3-run')) for (let i = blocks.length - 2; i >= 0; i--) {
      const h = blocks[i], p = blocks[i + 1];
      if (h.nodeName !== 'H4' || p.nodeName !== 'P' || p.matches('.latex-runin, .pg-runin')) continue;
      p.prepend(h, ' ');
      p.classList.add('pg-runin');
      blocks.splice(i, 1);
    }
    const sigs = blocks.map(b => b.outerHTML.replace(/ data-line="\d+"/g, ''));
    blocks.forEach(b => b.nodeType === 1 && b.querySelectorAll('p').forEach(p => { if (!p.textContent.trim() && p.querySelector('.latex-img') && !p.querySelector(NOT_PICTURES)) p.classList.add('pg-pics'); }));
    return { blocks, cols, sigs };
  }
  const countBib = (b) => { if (b.nodeType === 1) b.querySelectorAll('.latex-bib ol').forEach(ol => ol.style.setProperty('--pg-bib-digits', String(ol.children.length).length)); };
  // The mark that the ids of a document start with (src/latex.js).
  const markOf = (html) => (/\bid="(tex[a-z0-9]{6,})-/.exec(html) || [])[1];

  function prepare(box, setup) {
    const page = setup, mark = markOf(box.innerHTML), { blocks, cols, sigs } = blocksOf(box, setup);
    const old = states.get(box);
    if (old) old.watch.disconnect();
    const host = make('a4-host'), stack = make(`a4-stack latex-page ${page.classes.filter(c => c !== 'two').join(' ')}`), flow = make('a4-flow'), bench = make('a4-bench'), store = make('a4-flow');
    store.hidden = true;
    for (const [k, v] of Object.entries(page.vars)) stack.style.setProperty(k, v);
    const px2 = (v) => v.toFixed(2) + 'px';
    for (const [k, v] of Object.entries({ w: page.width, h: page.height, top: page.top, left: page.left, low: page.height - page.top - page.textHeight, tw: page.textWidth, cw: page.columnWidth, sep: page.columnSep, foot: page.height - page.top - page.textHeight - page.foot })) stack.style.setProperty('--a4-' + k, px2(v));
    if (page.running) for (const [k, v] of Object.entries({ head: px2(page.running.y), 'head-font': page.running.font, rule: px2((page.running.rule || [0])[0]), 'rule-gap': px2((page.running.rule || [0, 0])[1]) })) stack.style.setProperty('--a4-' + k, v);
    if (!page.zh && !stack.lang) stack.lang = 'en';
    flow.append(...blocks);
    // Notes for the foot of a column: \footnote, and \thanks on the first page.
    const notes = [], notesBox = flow.querySelector('.latex-footnotes');
    const take = (el, ref) => notes.push({ el, home: el.parentNode, ref });
    const own = [...flow.querySelectorAll('.hatex-title-notes > div')];
    if (page.name === 'icml') { // \\printAffiliationsAndNotice: one paragraph
      const places = [...flow.querySelectorAll('.hatex-affiliations > div')], all = [...own.filter(e => e.querySelector('.hatex-sym')), ...places, ...own.filter(e => !e.querySelector('.hatex-sym'))];
      if (all.length) {
        const el = make('pg-run');
        all.forEach((d, i) => { d.querySelectorAll('.hatex-sym').forEach(s => { const sup = make('', 'sup'); sup.append(...s.childNodes); s.replaceWith(sup); }); if (i) el.append(' '); el.append(...d.childNodes); if (places.includes(d) && !/[.!?]\s*$/.test(el.textContent) && !places.includes(all[i + 1])) el.append('.'); d.remove(); });
        (flow.querySelector('.hatex-title-notes') || flow.querySelector('.hatex-affiliations')).append(el);
        take(el, null);
      }
    } else own.forEach(el => take(el, null));
    // What the conference prints there: a note, or a box below all notes.
    const extras = page.running || {}, spare = make('a4-notes latex-footnotes'), note = (html, cls) => { const el = make(cls); el.innerHTML = html; spare.append(el); return el; };
    (extras.notes || []).forEach(html => take(note(html, 'pg-venue'), null));
    const low = extras.low ? note(extras.low.html, `pg-low pg-low-${extras.low.rule || 'plain'}`) : null;
    if (notesBox) {
      let n = 0;
      notesBox.querySelectorAll('ol > li').forEach(li => {
        n = +li.getAttribute('value') || n + 1;
        if (!li.matches('.latex-fn-own')) li.dataset.n = n;
        take(li, li.id.replace(/-fn(\d+)$/, '-fnref$1'));
      });
      notesBox.hidden = true;
    }
    blocks.forEach(countBib);
    // Nothing is laid out before its turn comes; except columns and vertical
    // text inside the paper, which HaTeX lays out as a whole, and drawings.
    const whole = !!flow.querySelector(WHOLE);
    flow.hidden = !whole;
    box.toggleAttribute('data-hatex-pages', !whole);
    bench.append(flow);
    stack.append(bench, store);
    host.append(stack);
    box.replaceChildren(host);
    box.classList.add('a4');
    const two = cols && !(blocks[0] && turnOf(blocks[0]) === 1);
    const state = { whole, mark, cols, sigs, host, stack, flow, bench, store, run: null, two, page, notes, low, blocks, tails: [], glued: [], sheets: [], saves: [], fed: new Map(), fitted: new WeakSet(), heights: new Map() };
    // A note is set as wide as the column its reference stands in.
    let wide = !two;
    const where = new Map();
    if (cols && notes.some(n => n.ref)) for (const b of blocks) { if (b.nodeType !== 1) continue; if (turnOf(b)) wide = turnOf(b) === 1; b.querySelectorAll('[id*="-fnref"]').forEach(e => where.set(e.id, wide)); }
    notes.forEach(n => { n.wide = where.has(n.ref) ? where.get(n.ref) : !two; });
    state.watch = new ResizeObserver((entries) => {
      if (!box.clientWidth || !state.host.isConnected) return;
      for (const { target: el } of entries) {
        if (state.heights.has(el) && Math.abs(el.offsetHeight - state.heights.get(el)) > 1) { touched(box, el); if (api.onchange) api.onchange(box); return; }
      }
    });
    states.set(box, state);
  }
  // The paper was compiled again: the blocks that are as before stay, with all
  // that was found out about them, and the pages up to the first change stand.
  // The next paginate goes on from there. 'same' if nothing is different, and
  // false if too much is.
  // keep(old, new): whether a figure still shows the same file.
  function patch(box, html, setup, keep) {
    const st = states.get(box);
    if (!st || st.whole || !st.sheets.length || JSON.stringify(setup) !== JSON.stringify(st.page)) return false;
    halt(st);
    const mark = markOf(html), fresh = make('');
    fresh.innerHTML = mark && st.mark ? html.split(mark + '-').join(st.mark + '-') : html;
    const next = blocksOf(fresh, setup), all = (b, sel) => (b.nodeType === 1 ? [...(b.matches(sel) ? [b] : []), ...b.querySelectorAll(sel)] : []);
    const own = (b) => all(b, '.latex-footnotes, .hatex-title-notes, .hatex-affiliations').length > 0;
    if (next.cols !== st.cols || next.blocks.some(b => all(b, WHOLE).length)) return false;
    // Equal blocks, whichever place they have.
    const there = new Map();
    st.sigs.forEach((s, i) => { if (there.has(s)) there.get(s).push(i); else there.set(s, [i]); });
    const from = next.sigs.map((s, i) => {
      const some = there.get(s), old = some && (some[0] === i || !some.includes(i) ? some[0] : i);
      if (old === undefined) return -1;
      const b = all(next.blocks[i], 'img.latex-img'), a = b.length ? all(st.blocks[old], 'img.latex-img') : b;
      if (a.length !== b.length || b.some((img, k) => !keep(a[k], img))) return -1;
      some.splice(some.indexOf(old), 1);
      if (!some.length) there.delete(s);
      return old;
    });
    // The title and the notes are taken apart for the first page.
    const kept = new Set(from);
    if (st.blocks.some((b, i) => !kept.has(i) && own(b)) || next.blocks.some((b, i) => from[i] < 0 && own(b))) return false;
    let k = 0;
    while (k < from.length && from[k] === k) k++;
    const same = k === from.length && k === st.blocks.length;
    // The pages that saw neither the first change nor what stands before it.
    const seen = (b) => (b && st.fed.has(b) ? st.fed.get(b) : Infinity), last = st.unfinished ? st.sheets.length : st.sheets.length - 1;
    const at = Math.min(last, seen(st.blocks[k]), seen(st.blocks[k - 1]), st.from === undefined ? Infinity : st.from);
    if (!same) {
      const saved = st.saves[at];
      if (!saved) return false;
      undo(st, at);
      const cut = k < st.blocks.length ? saved.rest.indexOf(st.blocks[k]) : saved.rest.length;
      const blocks = from.map((o, i) => (o < 0 ? next.blocks[i] : st.blocks[o]));
      const gone = st.blocks.filter((b, i) => !kept.has(i));
      if (cut >= 0) st.saves[at] = { ...saved, rest: [...saved.rest.slice(0, cut), ...blocks.slice(k)] };
      gone.forEach(b => { b.remove(); st.fed.delete(b); });
      blocks.slice(k).forEach(b => st.fed.delete(b));
      const added = blocks.filter((b, i) => from[i] < 0);
      added.forEach(countBib);
      st.flow.append(...added); // in the document, so that they can be filled in
      st.blocks = blocks;
      st.from = cut < 0 ? 0 : at;
      st.unfinished = false;
    }
    // Lines above may have been added: every block knows its own again.
    const lines = (parts) => parts.flatMap(p => all(p, '[data-line]')).filter(e => !e.hasAttribute('data-a4-cont'));
    const tails = new Map(st.tails.map(({ head, tail }) => [head, tail]));
    from.forEach((o, i) => {
      if (o < 0) return;
      const now = lines([next.blocks[i]]), parts = [st.blocks[i]];
      if (!now.length) return;
      while (tails.has(parts[parts.length - 1])) parts.push(tails.get(parts[parts.length - 1]));
      const was = lines(parts);
      if (was.length === now.length) was.forEach((e, n) => { if (e.dataset.line !== now[n].dataset.line) e.dataset.line = now[n].dataset.line; });
    });
    st.sigs = next.sigs;
    return same && st.from === undefined ? 'same' : 'changed';
  }
  // Text is measured with its fonts, so they come first: a promise. Those of
  // the maths are asked for if there is any.
  function fonts(page, maths) {
    const math = maths ? ['KaTeX_Main', 'italic 10px KaTeX_Math', 'KaTeX_Size1', 'KaTeX_Size2', 'KaTeX_Size3', 'KaTeX_Size4', 'KaTeX_AMS', 'KaTeX_Caligraphic', 'bold 10px KaTeX_Main'].map(f => (f.includes(' ') ? f : `10px ${f}`)) : [];
    return Promise.all([...page.fonts, ...(page.running && page.running.font ? [page.running.font] : []), ...math].map(f => document.fonts.load(f).catch(() => {})));
  }

  // Every other face that this paper uses, asked of the browser and loaded
  // together: one that came by itself would have the pages set once more. An
  // element looks like the others with its class in a parent of that class.
  function faces(box) {
    const seen = new Set(), found = new Map(), walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    for (let t; (t = walk.nextNode());) {
      if (!/\S/.test(t.data)) continue;
      const e = t.parentNode, up = e.parentNode, key = `${e.nodeName}.${e.className}|${up.nodeName}.${up.className}|${up.parentNode && up.parentNode.className}`;
      if (seen.has(key) || e.closest('.katex-mathml, style, svg')) continue;
      seen.add(key);
      const cs = getComputedStyle(e), font = `${cs.fontStyle} ${cs.fontWeight} 10px ${cs.fontFamily}`;
      if (!found.has(font)) found.set(font, t.data.trim().slice(0, 20));
    }
    return Promise.all([...found].map(([font, text]) => document.fonts.load(font, text).catch(() => {})));
  }

  // The paragraphs among these blocks, broken into lines as TeX does.
  const TEXT = 'p, li, figcaption, .latex-caption, h1, h2, h3, h4, h5, .hatex-title, .hatex-title-notes > div, .a4-notes > *';
  const NOT = '.latex-table, .latex-alg, pre, .hatex-guji, .hatex-vertical, .hatex-cols, .katex, .latex-cell';
  // \@IEEEdynamictitlevspace: the space under the title is such that a whole
  // number of lines fits under it.
  function underTitle(el, page) {
    if (!page.title) return;
    const next = el.nextElementSibling, last = el.matches('.with-abstract') && next && next.matches('.hatex-span') ? next : el;
    const { line, norm, least, skip, first } = page.title, tall = rect(last).bottom - rect(el).top + skip;
    const main = page.textHeight - tall - norm - page.title.topskip, less = Math.floor(main / line) * line - main + line;
    let space = norm - less;
    let head = last.nextElementSibling;
    while (head && !heightOn(head)) head = head.nextElementSibling;
    if (page.title.raised && head && head.nodeName === 'H2') { head.classList.add('pg-raised'); head.style.top = -page.title.raised + 'px'; }
    if (less >= line / 2 || space < least) space += line;
    last.style.marginBottom = px(space + skip + first);
  }
  // Times has small capitals of its own, wider than those a browser makes.
  function smallCaps(blocks) {
    for (const b of blocks) for (const el of [b, ...b.querySelectorAll('.hatex-title, h1, h2, h3, h4, .latex-sc, figcaption')]) {
      if (el.matches('.pg-tex') || el.querySelector('.pg-sc')) continue;
      const cs = getComputedStyle(el);
      if (cs.fontVariantCaps !== 'small-caps' || !/^"?HaTeX Times/.test(cs.fontFamily)) continue;
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), all = [];
      for (let n; (n = walk.nextNode());) if (/[a-z\u00df-\u00ff]/.test(n.data) && !n.parentElement.closest('.katex, code, .pg-sc') && getComputedStyle(n.parentElement).fontVariantCaps === 'small-caps') all.push(n);
      for (const n of all) {
        const parts = n.data.split(/([a-z\u00df-\u00ff]+)/).map((t, i) => (i % 2 ? Object.assign(make('pg-sc', 'span'), { textContent: t }) : t));
        n.replaceWith(...parts.filter(Boolean));
      }
    }
  }
  // ICLR's \And: tables one after another, a line of them ended where it is
  // full. TeX does not end one after a single table (nothing there stretches).
  function lineAuthors(el) {
    for (const line of el.querySelectorAll('.authors-last .hatex-authors')) {
      const kids = [...line.children], room = line.clientWidth;
      let at = line, sum = 0, count = 0;
      kids.forEach((k) => {
        const w = k.offsetWidth;
        if (count > 1 && sum + w > room) { const next = make('hatex-authors'); at.after(next); at = next; sum = count = 0; }
        if (at !== line) at.append(k);
        sum += w;
        count++;
      });
    }
  }
  // A title in a box of a set height: its white space gives, as TeX's glue.
  function boxTitle(el, page) {
    const box = page.titleBox, kids = box && [...el.children].filter(k => k.offsetHeight > 0 && !k.matches('.hatex-title-notes'));
    if (!kids || kids.length < 2) return;
    const glue = kids.slice(1).map((k, i) => box[k.matches('.hatex-mail') ? 'mail' : k.matches('.hatex-affiliations') ? 'affil' : k.matches('.hatex-addresses') && !kids[i].matches('.hatex-addresses') ? 'none' : kids[i].matches('.hatex-title') ? 'author' : 'and'] || [0, 0, 0]);
    const tall = kids.reduce((n, k) => n + k.offsetHeight, 0) + px(getComputedStyle(el).paddingTop), all = [box.top, ...glue, box.end], sum = (i) => all.reduce((n, g) => n + g[i], 0);
    const high = box.grows ? Math.max(box.high, tall + sum(0)) : box.high, free = high - tall - sum(0), k = free < 0 ? Math.max(-1, free / (sum(2) || 1)) : 0, by = free > 0 ? free / (sum(1) || 1) : 0;
    kids.forEach((e, i) => { e.style.marginBottom = 0; if (i) e.style.marginTop = glue[i - 1][0] + by * glue[i - 1][1] + k * glue[i - 1][2] + 'px'; else e.style.marginTop = k * box.top[2] + 'px'; });
    el.style.height = high + 'px';
  }
  function typeset(blocks, page, between) {
    // The figure beside these lines may have come since, and be of another height.
    blocks.forEach(b => { if (b.beside && b.classList.contains('pg-tex')) { hx.typeset.clear(b); delete b.dataset.wide; } });
    const all = blocks.flatMap(b => [...(b.matches(TEXT) ? [b] : []), ...b.querySelectorAll(TEXT)])
      .filter(e => !e.closest(NOT) && !e.matches('.pg-runin > h4') && !e.classList.contains('pg-tex') && [...e.childNodes].some(n => n.nodeType === 3 ? n.data.trim() : INLINE.test(n.nodeName)));
    const bib = [], text = [];
    all.forEach(e => (e.closest('.latex-bib') ? bib : text).push(e));
    hx.typeset.lines(text, page.tex, between);
    if (bib.length) hx.typeset.lines(bib, { ...page.tex, tolerance: 9999, emergency: 3 * page.tex.size, french: true });
    hx.typeset.fills(blocks);
  }

  // The number of columns that start here (\onecolumn, \twocolumn), or 0.
  const turnOf = (el) => (el.nodeType === 1 && +el.dataset.columns) || 0;

  // ── Undoing a layout ──
  // Takes the pages from number `from` on apart again: what was cut since is
  // whole, and what was stretched is as it was.
  function undo(st, from) {
    const save = st.saves[from] || { tails: 0, glued: 0 };
    st.watch.disconnect();
    for (const { head, tail } of st.tails.splice(save.tails).reverse()) {
      glue(head, tail);
      tail.remove();
      head.normalize();
    }
    for (const { el, side, old, how } of st.glued.splice(save.glued).reverse()) el.style.setProperty('margin-' + side, old, how);
    for (const s of st.sheets.splice(from)) {
      s.querySelectorAll('.a4-top, .a4-col').forEach(el => st.heights.delete(el));
      s.remove();
    }
    st.saves.length = from;
    // What was first looked at on these pages may now come on others.
    for (const [b, at] of st.fed) if (at >= from) st.fed.delete(b);
  }
  // A block as it was before it was put on a page. The second part of one
  // that was cut keeps what it has from the first.
  function clean(block) {
    if (block.nodeType !== 1) return;
    const all = (sel, fn) => { if (block.matches(sel)) fn(block); block.querySelectorAll(sel).forEach(fn); };
    all('.pg-top, .pg-bottom', e => { e.classList.remove('pg-top', 'pg-top-last', 'pg-bottom'); e.style.marginTop = ''; });
    all('.hatex-split-before', e => e.classList.remove('hatex-split-before', 'pg-cut'));
    if (block.matches('.hatex-split-after')) return;
    all('[data-a4-w]', e => { e.style.width = ''; e.removeAttribute('data-a4-w'); });
    all('[data-a4-zoom]', e => { e.style.zoom = e.getAttribute('data-a4-zoom'); if (e.nodeName !== 'TABLE') e.style.width = e.style.marginInline = ''; e.removeAttribute('data-a4-zoom'); });
  }
  // The whole flow as it was first rendered.
  function join(st) {
    undo(st, 0);
    st.heights.clear();
    st.fed.clear();
    st.notes.forEach(n => n.home.append(n.el));
    if (st.low) st.low.remove();
    st.flow.append(...st.blocks);
    st.blocks.forEach(clean);
  }
  function glue(a, b) {
    while (b.firstChild) {
      const n = b.firstChild, last = a.lastChild;
      if (n.nodeType === 1 && n.hasAttribute('data-a4-cont') && last && last.nodeName === n.nodeName) { glue(last, n); n.remove(); }
      else a.appendChild(n);
    }
  }
  function zoom(el, z) {
    if (!el.hasAttribute('data-a4-zoom')) el.setAttribute('data-a4-zoom', el.style.zoom);
    el.style.zoom = z.toFixed(3);
  }
  // A block made smaller as a whole: its width is held, or pictures as wide
  // as the column would stay as they are.
  function shrink(el, room) {
    const own = px(el.style.zoom), z = Math.max(0.5, Math.min(1, room) * 0.98); // a wide formula may be scaled already
    if (!own) {
      const w = el.offsetWidth;
      el.style.width = w + 'px';
      el.style.marginInline = 'auto';
    }
    zoom(el, (own || 1) * z);
  }

  // Fonts may come after the pages were set: a slow connection, or a face used
  // only here and there. The widths measured without them are wrong.
  let measured = 0;
  const loaded = () => [...(document.fonts || [])].filter(f => f.status === 'loaded' && /HaTeX|KaTeX/.test(f.family)).length;
  const late = (box) => { const st = states.get(box); return !!st && st.faces !== undefined && st.faces !== loaded(); };

  // ── Dealing the blocks out ──
  const isFloat = (n) => n.matches(FLOAT) ||
    (n.matches('.hatex-span') && n.children.length > 0 && [...n.children].every(c => c.matches(FLOAT) || !rect(c).height));
  const isSpan = (n) => n.matches('.hatex-span');
  const heightOn = (n) => rect(n).height;

  // A figure in this block changed its size: pages before the one where the
  // block was first looked at stay as they are.
  // false: it is not on a page yet.
  function touched(box, el) {
    const st = states.get(box);
    if (!st) return false;
    if ((st.unfinished && st.flow.contains(el) || st.run && (st.flow.contains(el) || st.store.contains(el))) && ![...st.fed.keys()].some(b => b.contains(el))) return false;
    const at = (n) => { for (let e = n; e && e !== st.stack; e = e.parentNode) if (st.fed.has(e)) return st.fed.get(e); return 0; };
    const from = el.matches('.a4-col, .a4-top') ? Math.min(...[...el.children].filter(c => st.fed.has(c)).map(at), st.sheets.indexOf(el.closest('.a4-sheet'))) : at(el);
    st.from = Math.min(st.from === undefined ? Infinity : st.from, Math.max(0, from));
    return true;
  }

  // Pages are made by a generator (`making`), which may rest between two
  // lots of blocks: a page full of formulas has tens of thousands of elements,
  // and laying them out at once would hold up the reader. What has been laid
  // out stays in the flow, out of sight, until it goes on.
  function paginate(box, ms, pause) {
    const st = states.get(box);
    if (!st || !st.host.isConnected || !box.clientWidth) return false;
    const { stack } = st, until = ms ? performance.now() + ms : Infinity;
    st.host.style.height = rect(st.host).height + 'px'; // the scroll position stays valid meanwhile
    stack.style.transform = 'none';
    st.bench.classList.add('ready');
    // New ones have come. With others still on their way, all are used at once.
    const faces = loaded(), anew = st.faces !== undefined && st.faces !== faces && document.fonts.status !== 'loading';
    if (anew || st.from !== undefined) halt(st);
    if (anew || st.faces === undefined) st.faces = faces;
    if (faces !== measured) hx.typeset.forget();
    measured = faces;
    const run = st.run || { make: making(st, anew) };
    st.run = null;
    run.until = until;
    st.clock = run;
    let step;
    do step = run.make.next(); while (!step.done && !(pause && performance.now() > until));
    if (!step.done) { st.run = run; run.rest(); }
    box.setAttribute('data-hatex-pages', ''); // HaTeX.layout leaves them alone
    fit(box);
    if (step.done) st.heights.forEach((h, el) => st.watch.observe(el));
    return true;
  }
  // Something else happens before a page is done: it is taken apart again,
  // and set from its start later.
  function halt(st) {
    if (!st.run) return;
    const at = st.sheets.length - 1, saved = st.saves[at];
    st.run = null;
    undo(st, at);
    st.saves[at] = saved;
    [...saved.rest, ...saved.waiting, ...saved.waitingWide].forEach(clean);
    st.flow.replaceChildren(...saved.waiting, ...saved.waitingWide, ...saved.rest);
    st.flow.hidden = true;
    st.store.replaceChildren();
    st.unfinished = true;
    st.from = Math.min(st.from === undefined ? Infinity : st.from, at);
  }
  function* making(st, anew) {
    const { stack, flow, page } = st;

    // Only from the page on that something changed on, if that is known.
    const first = anew || !st.from || !st.saves[st.from] ? 0 : st.from, saved = first ? st.saves[first] : null;
    const on = st.unfinished && first === st.sheets.length; // just going on
    st.from = undefined;
    st.unfinished = false;
    if (saved) { undo(st, first); if (!on) [...saved.rest, ...saved.waiting, ...saved.waitingWide].forEach(clean); } else join(st);
    if (anew) resetLines(st);
    stack.append(st.bench, st.store);
    flow.hidden = false;

    // ── What the page builder knows between two pages ──
    let two = saved ? saved.two : st.two;
    // Only the next page or two is laid out at a time: each cut moves what
    // follows it, and measuring a long paper anew for every column is slow.
    const rest = saved ? [...saved.rest] : [...flow.children];
    const waiting = saved ? [...saved.waiting] : [], waitingWide = saved ? [...saved.waitingWide] : []; // floats on their way to a column, to a page top
    st.store.replaceChildren(...rest); // in the document, for the figures that come
    flow.replaceChildren();
    const noteOf = saved ? new Map(saved.noteOf) : new Map(); // the notes still to come, by the id of their reference
    let carried = saved ? [...saved.carried] : [];            // those that found no room in their column
    let number = saved ? saved.number : 0, digits = saved ? saved.digits : 'arabic';
    let turn = saved ? saved.turn : 0;
    const turns = saved ? new Map(saved.turns) : new Map();   // the order in which floats began to wait
    let clear = saved ? saved.clear : false;                  // after \clearpage the waiting floats come first, on pages of their own
    const save = () => {
      st.saves[st.sheets.length] = {
        rest: [...flow.children, ...rest], waiting: [...waiting], waitingWide: [...waitingWide], noteOf: new Map(noteOf), carried: [...carried],
        number, digits, turn, turns: new Map(turns), clear, two, tails: st.tails.length, glued: st.glued.length,
      };
    };
    const textLeft = () => !!flow.firstElementChild || rest.length > 0;
    flow.classList.toggle('two', two);
    if (saved && waiting.length + waitingWide.length) { // these are not laid out again
      flow.append(...waiting, ...waitingWide);
      fitTables([...flow.children]);
      flow.replaceChildren();
    }

    let sheet, room, full;
    const newSheet = () => {
      sheet = make(`a4-sheet${two ? ' two' : ''}`, 'section');
      sheet.innerHTML = '<div class="a4-head"></div><div class="a4-body"><div class="a4-top"></div><div class="a4-cols"></div></div><div class="a4-num"></div>';
      sheet.number = ++number;
      sheet.digits = digits;
      stack.insertBefore(sheet, st.bench);
      st.sheets.push(sheet);
      full = room = sheet.querySelector('.a4-body').clientHeight;
    };
    // \pagenumbering and \setcounter{page}: of this page and the next ones.
    const renumber = (node) => { sheet.number = number = +node.dataset.page; if (node.dataset.style) digits = node.dataset.style; sheet.digits = digits; node.remove(); };

    // Lays out the next blocks, up to where the number of columns changes.
    // A few at a time, by the number of their elements.
    const LOT = 1500, weigh = (b) => b.getElementsByTagName('*').length;
    function* feed() {
      const goal = rect(flow).top + 1.3 * (full || page.height);
      let took = false;
      while (rest.length && (!took || rect(flow.lastElementChild).bottom < goal)) {
        took = true;
        let n = rest.slice(0, 6).findIndex(turnOf);
        if (n === 0) { if (!flow.firstElementChild) flow.append(rest.shift()); break; }
        if (n < 0) n = 6;
        // A very long block comes in parts, as if it were cut there already.
        for (let k = 0, sum = 0; k < Math.min(n, rest.length); k++) {
          const tail = hx.cuts.chop(rest[k], 8, LOT);
          if (tail) { st.tails.push({ head: rest[k], tail }); rest.splice(k + 1, 0, tail); n = k + 1; }
          if ((sum += weigh(rest[k])) > LOT) n = k + 1;
        }
        const more = rest.splice(0, n);
        flow.append(...more);
        const at = Math.max(0, st.sheets.length - 1);
        more.forEach(b => { if (!st.fed.has(b)) st.fed.set(b, at); });
        yield* setLot(more);
        yield;
      }
    }
    // Everything in new blocks that depends on the width: tables, formulas, lines.
    function* setLot(more) {
      hangHeadings(more);
      smallCaps(more);
      fitTables(more);
      const maths = more.flatMap(b => [...(b.matches('.katex-display') ? [b] : []), ...b.querySelectorAll('.katex-display')]).filter(d => !d.matches('.pg-still'));
      const fresh = maths.filter(d => !st.fitted.has(d));
      if (!st.whole && fresh.length) hx.fitDisplays(fresh, true);
      if (fresh.some(d => d.style.zoom && weigh(d) > 2 * LOT)) yield; // it is laid out once more now
      // Measured once, before the lines are set: what comes after must not make
      // the browser look into the formulas again.
      let rows = [];
      typeset(more, page, () => { if (page.tex.rows !== undefined) rows = fresh.map(d => [d, hx.cuts.rowsIn(d)]).filter(([, how]) => how); freeze(maths); });
      more.forEach(b => { const was = b.previousElementSibling, title = b.matches('.hatex-titleblock') ? b : was && was.matches('.with-abstract') ? was : null; if (b.matches('.hatex-titleblock')) { lineAuthors(b); boxTitle(b, page); } if (title) underTitle(title, page); });
      const parts = rows.flatMap(([d, how]) => hx.cuts.divide(d, how));
      [...fresh, ...parts].forEach(d => st.fitted.add(d));
    }

    // The notes, measured in a column of their own.
    const NOTES = measureNotes(st);
    if (!saved) {
      st.notes.forEach(n => n.el.remove()); // out of the title they came with
      st.notes.forEach(n => { if (n.ref) noteOf.set(n.ref, n); });
      // Those of the title, and any that nothing on the pages refers to.
      const held = new Set(rest.flatMap(b => [...b.querySelectorAll('[id*="-fnref"]')]).map(e => e.id));
      carried = st.notes.filter(n => !n.ref || !held.has(n.ref));
    }
    const refsIn = (el) => (noteOf.size ? [...(el.matches('[id*="-fnref"]') ? [el] : []), ...el.querySelectorAll('[id*="-fnref"]')].filter(e => noteOf.has(e.id)) : []);
    const notesIn = (el) => refsIn(el).map(e => noteOf.get(e.id));

    // ── LaTeX's rules for floats ──
    // Figures and tables that wait keep their order among their own kind;
    // rules: [\topfraction, \bottomfraction, \textfraction, \floatpagefraction,
    // \dbltopfraction, topnumber, totalnumber, dbltopnumber, bottomnumber].
    const rules = page.floats || [0.7, 0.3, 0.2, 0.5, 0.7, 2, 3, 2, 1], FPSEP = 8 * 96 / 72.27;
    const inner = (el) => (el.matches(FLOAT) ? el : el.querySelector(FLOAT) || el);
    const placeOf = (el) => { const p = inner(el).dataset.place || 'tbp'; return /[tbpH]/.test(p) ? p : p + 't'; };
    const kindOf = (el) => (/latex-float-(\w+)/.exec(inner(el).className) || [0, 'other'])[1];
    const wait = (list, el) => { turns.set(el, turn++); list.push(el); el.remove(); };
    const overtakes = (el, others) => others.some(o => kindOf(o) === kindOf(el) && !(turns.get(o) > (turns.has(el) ? turns.get(el) : Infinity)));
    const out = (list, got) => got.forEach(el => list.splice(list.indexOf(el), 1));
    // \@tryfcolumn: which of them make a page or a column of floats alone.
    // flush: at a \clearpage and at the end, whatever is left does.
    const alone = (list, others, tall, flush) => {
      const can = (el) => (flush || /p/.test(placeOf(el))) && !overtakes(el, others), h = (el) => Math.min(tall, heightOn(el));
      for (let i = 0; i < list.length; i++) {
        if (!can(list[i]) || list.slice(0, i).some(o => kindOf(o) === kindOf(list[i]))) continue;
        const got = [list[i]], failed = new Set();
        let sum = h(list[i]);
        for (const el of list.slice(i + 1)) {
          if (!failed.has(kindOf(el)) && can(el) && sum + FPSEP + h(el) <= tall + 0.5) { got.push(el); sum += FPSEP + h(el); } else failed.add(kindOf(el));
        }
        if (flush || sum > rules[3] * tall) return got;
      }
      return [];
    };
    // \@addtonextcol, \@addtodblcol: which go to the top, with text below.
    const onTop = (list, others, tall, fraction, most) => {
      const got = [], failed = new Set();
      let left = fraction * tall;
      for (const el of list) {
        const h = heightOn(el), has = left + (/!/.test(placeOf(el)) ? tall * (1 - fraction) : 0);
        if (failed.has(kindOf(el)) || overtakes(el, others) || !/[th]/.test(placeOf(el)) || got.length >= most || h > has) { failed.add(kindOf(el)); continue; }
        got.push(el);
        left -= h + page.floatGap;
      }
      return got;
    };

    // ── The top of a page ──
    // The wide floats that waited.
    const placeWide = (flush) => {
      if (!waitingWide.length) return;
      const top = sheet.querySelector('.a4-top'), some = waitingWide.slice(0, 16);
      top.append(...some);
      let got = alone(some, waiting, full, flush);
      const only = got.length > 0;
      if (!only) got = onTop(some, waiting, full, rules[4], rules[7]);
      some.forEach(el => { if (!got.includes(el)) el.remove(); });
      out(waitingWide, got);
      if (only) {
        if (got.length === 1 && heightOn(got[0]) > most()) shrink(got[0], most() / heightOn(got[0]));
        top.classList.add('pg-fp');
        top.style.height = full + 'px';
      }
      room = full - top.offsetHeight;
    };
    // LaTeX lets a float that is too tall stick out; only what would leave the
    // sheet is made smaller.
    const most = () => Math.max(full, Math.min(full * 1.12, page.height - page.top - 12));
    // Into the top of this sheet, across it. false: no room left there.
    const across = (el) => {
      const top = sheet.querySelector('.a4-top');
      top.append(el);
      if (top.offsetHeight > full && top.children.length > 1) { flow.prepend(el); return false; }
      if (top.offsetHeight > most()) shrink(el, most() / top.offsetHeight);
      room = Math.max(0, full - top.offsetHeight);
      return true;
    };
    // The title of the paper, and one that starts a page further on. A figure*
    // after it goes to the next page, as LaTeX's \@addtocurcol has it; one that
    // \@maketitle prints itself ([!H!], tex.js) stays.
    const placeTitles = function* () {
      const head = (el) => (turnOf(el) ? false : el.matches('.latex-break') ? el.dataset.break === 'number' || (!clear && !waiting.length) : st.sheets.length === 1 ? (isSpan(el) && !(isFloat(el) && placeOf(el) !== '!H!' && sheet.querySelector('.a4-top .hatex-titleblock'))) || !heightOn(el) : isSpan(el) && !isFloat(el) && !clear);
      while (flow.firstElementChild && head(flow.firstElementChild) && !waitingWide.length) {
        const el = flow.firstElementChild;
        if (el.matches('.latex-break')) { if (el.dataset.break === 'number') renumber(el); else el.remove(); if (rest.length) yield* feed(); continue; }
        if (!across(el)) break;
        if (!flow.firstElementChild && rest.length) yield* feed();
      }
    };

    // ── One column ──
    // c: { col, all: its height, room: that without what stands at its foot,
    //   notes, noteRoom, tops, bottoms, mids: floats in it, here: how many,
    //   used: what its top floats take, taken: the blocks chosen from the flow,
    //   noted: the notes these brought, limit: how far down they may reach,
    //   more: the text goes on after this column, open: so does this page }
    const addNote = (c, n) => { c.noteRoom += n.h + (c.notes.length ? 0 : NOTES); c.notes.push(n); };
    const openColumn = (col) => {
      const c = { col, all: room, low: null, notes: [], noteRoom: 0, tops: [], bottoms: [], mids: [], here: 0, only: false, used: 0, taken: [], noted: 0, limit: 0, open: true, ended: false };
      if (st.low && st.sheets.length === 1 && !col.previousElementSibling) { // the notice of the conference
        const low = c.low = make('a4-notes latex-footnotes a4-low'), { extra } = page.running.low;
        low.append(st.low);
        col.append(low);
        typeset([st.low], page);
        const h = low.offsetHeight;
        low.style.top = c.all + extra - h + 'px';
        c.all -= Math.max(0, h + page.floatLow - extra);
        low.remove();
      }
      const left = carried;
      carried = [];
      left.forEach(n => { if (!c.notes.length || c.noteRoom + n.h < full * 0.5) addNote(c, n); else carried.push(n); });
      c.room = c.all - c.noteRoom;
      return c;
    };
    const topped = (c) => c.tops.forEach((t, i) => { t.classList.add('pg-top'); t.classList.toggle('pg-top-last', i === c.tops.length - 1); });
    // The floats that waited for a column.
    const placeWaiting = (c, flush) => {
      const { col } = c, some = waiting.slice(0, 12);
      some.forEach(el => el.classList.add('pg-top'));
      col.append(...some);
      const head = some[0], h = heightOn(head);
      let got = [];
      if (h > c.room && c.room > full * 0.7 && !overtakes(head, waitingWide)) {
        // Longer than the column: a long table goes on in the next one.
        some.slice(1).forEach(el => el.remove());
        const tail = h > c.room / 0.7 && split(head, rect(col).top + c.room, 'open');
        got = [head];
        out(waiting, got);
        if (tail) { cutInTwo(head, tail); turns.set(tail, -1); waiting.unshift(tail); } else shrink(head, c.room / h);
        c.only = true;
      } else {
        got = alone(some, waitingWide, c.room, flush);
        c.only = got.length > 0;
        if (!c.only) got = onTop(some, waitingWide, c.room, rules[0], rules[5]);
        out(waiting, got);
        if (c.only) { col.classList.add('pg-fp'); col.style.height = c.room + 'px'; }
      }
      some.forEach(el => { if (!got.includes(el)) { el.remove(); el.classList.remove('pg-top', 'pg-top-last'); } });
      c.tops.push(...got);
      if (!c.only) topped(c);
    };
    const cutInTwo = (head, tail) => { st.tails.push({ head, tail }); st.fed.set(tail, st.fed.get(head) || 0); };
    const setLimit = (c) => {
      const el = flow.firstElementChild;
      if (el) c.limit = rect(el).top + c.room - c.noted - c.used - (c.used ? px(getComputedStyle(el).marginTop) : 0);
    };
    // What the notes of a block leave of the column: down to where it may
    // reach, and the notes that then belong to this column.
    const withNotes = (c, el) => {
      const got = [];
      let end = c.limit, extra = 0;
      for (const ref of refsIn(el)) {
        const n = noteOf.get(ref.id), at = rect(ref.parentNode && !rect(ref).height ? ref.parentNode : ref), h = n.h + (c.notes.length + got.length ? 0 : NOTES);
        if (at.bottom <= c.limit - extra - h) { extra += h; end = c.limit - extra; got.push(n); } else if (n.h < full * 0.5) {
          // Its line goes to the next column, unless the note is all there is.
          end = Math.min(end, at.top + 2);
          break;
        }
      }
      return { end, got };
    };
    const settle = (c, got) => got.forEach(n => { noteOf.delete(n.ref); addNote(c, n); const h = n.h + (c.notes.length === 1 ? NOTES : 0); c.limit -= h; c.noted += h; });

    // LaTeX's order for a float: here, the top, the foot of this column, the
    // next one.
    const placeFloat = (c, node, own, fits, next) => {
      const h = heightOn(node), place = placeOf(node), bang = /!/.test(place), before = c.taken.filter(heightOn).pop();
      const text = before ? rect(before).bottom - rect(flow.firstElementChild).top : 0, kind = kindOf(node);
      // \@addtocurcol: the column holds the text so far, or at least
      // \textfraction of text and the floats that stand in it.
      const least = (bang ? 0 : rules[2] * c.all) + c.mids.reduce((n, m) => n + heightOn(m), 0), has = c.room - c.used - Math.max(c.noted + text, least);
      const free = !overtakes(node, [...waiting, ...waitingWide]) && h < has && (bang || c.tops.length + c.bottoms.length + c.here < rules[6]);
      const low = c.bottoms.some(b => kindOf(b) === kind);
      const sum = c.tops.reduce((n, t) => n + heightOn(t) + page.floatGap, 0);
      if (free && !low && /h/i.test(place) && fits && (before || !next)) {
        c.here++;
        c.mids.push(node);
        c.taken.push(node);
        settle(c, own.got);
      } else if (free && /t/.test(place) && (bang || (c.tops.length < rules[5] && sum + h <= rules[0] * c.all)) && h + (c.tops.length ? page.floatGap : page.floatText) <= has && !low && !c.mids.some(m => kindOf(m) === kind)) {
        settle(c, own.got);
        c.tops.push(node);
        c.col.append(node);
        topped(c);
        c.used = c.col.offsetHeight;
        if (next) setLimit(c);
      } else if (free && /b/.test(place) && (bang || (c.bottoms.length < rules[8] && h <= rules[1] * c.all)) && h + (c.bottoms.length ? page.floatGap : page.floatLow) <= has) {
        settle(c, own.got);
        c.bottoms.push(node);
        node.remove();
        c.room -= h + (c.bottoms.length > 1 ? page.floatGap : page.floatLow);
        if (next) setLimit(c);
      } else {
        wait(waiting, node);
        if (next) setLimit(c);
      }
    };

    // The page builder: of the lines near the end, the one that needs the least
    // stretching or shrinking of the white space above it, or none of this
    // block. Returns { cut }: 'before' for none, null for all of it.
    const bestEnd = (c, node, own) => {
      const text = c.taken.filter(t => !c.tops.includes(t) && !c.bottoms.includes(t)), top = rect(node).top, bottom = rect(node).bottom;
      const above = glueIn([...text, node], page).filter(g => g.el !== node.nextElementSibling && rect(g.el).top <= own.end), topped_ = c.tops.length || c.used;
      const S = above.reduce((s, g) => s + g.st, 0) + (topped_ ? 2.7 : 0) + (c.notes.length ? 5.3 : 0), K = above.reduce((s, g) => s + g.sh, 0) + (topped_ ? 5.3 : 0) + (c.notes.length ? 2.7 : 0);
      const bad = (y) => (y <= own.end + 0.5 ? badness(own.end - y, S) : y - own.end > K ? Infinity : badness(y - own.end, K));
      const hi = own.end + (own.got.length === refsIn(node).length ? K : 0), found = hx.cuts.near(node, hi, page.tex.lineHeight, page.tex).filter(x => x.y > top + 4 && x.cost < 10000);
      if (bottom <= hi) found.unshift({ cut: null, y: bottom, cost: 0 });
      const last = text.filter(heightOn).pop();
      if (last && !last.matches(HEADING)) found.push({ cut: 'before', y: rect(last).bottom, cost: node.matches(HEADING) ? -300 : 0 });
      let best = null;
      for (const x of found) { x.total = bad(x.y) + x.cost; if (!best || x.total < best.total) best = x; }
      return best && best.total < Infinity ? best : { cut: 'before' };
    };
    // A block that goes past the end of the column: cut, moved on, or, if it
    // is longer than a page, made to fit.
    const endInside = (c, node, own) => {
      const { top, height } = rect(node), notesOf = () => settle(c, notesIn(node));
      const empty = !c.taken.some(t => heightOn(t) && !t.matches(HEADING)) && !c.used; // headings alone don't fill a column
      // A long table is cut between rows; a short one is moved.
      const whole = node.matches(FLOAT) || (node.matches('.latex-box.whole') && height < full) || (node.matches('.latex-table-wrap, .latex-center') && height < full * 0.6);
      let tail = null;
      if (!whole && !node.matches('.hatex-span')) {
        const best = bestEnd(c, node, own);
        if (!best.cut) { settle(c, own.got); c.taken.push(node); return; }
        if (best.cut !== 'before') tail = split(node, own.end, true, best.cut);
      }
      // Nothing fits under a wide figure: leave the rest of this sheet.
      if (!tail && empty && c.all < full * 0.7) return;
      // Longer than a page: a listing or a table goes on over the next.
      if (!tail && empty) tail = split(node, own.end > top + 15 ? own.end : c.limit, isFloat(node) ? 'open' : true);
      // One formula or picture in it is longer than the page: only that shrinks.
      if (!tail && empty && !isFloat(node)) {
        const big = (hx.cuts.findCut(node, c.limit, true) || {}).node, b = big && big !== node && big.nodeType === 1 && rect(big);
        if (b && b.bottom > c.limit && b.height > full * 0.5) {
          shrink(big, (c.limit - b.top) / b.height);
          tail = rect(node).bottom > c.limit && split(node, c.limit, true);
          if (!tail) { c.taken.push(node); notesOf(); return; }
        }
      }
      if (tail) cutInTwo(node, tail);
      else if (empty) shrink(node, (c.limit - top) / height);
      else return;
      c.taken.push(node);
      notesOf();
    };
    // \newpage ends the column, \clearpage the page, unless that is empty.
    // Returns true if the column ends here.
    const atBreak = (c, node) => {
      if (node.dataset.break === 'number') { renumber(node); return false; }
      const whole = node.dataset.break === 'page', text = c.taken.some(heightOn), turns = turnOf(node);
      if (!turns) node.remove();
      if (turns || (whole && (text || c.used || c.col.previousElementSibling || sheet.querySelector('.a4-top').offsetHeight))) { clear = true; c.open = false; return true; }
      if (!whole && text) { c.ended = true; return true; }
      return false;
    };

    // Takes blocks from the flow until the column is full. What is left over
    // stays in the flow.
    const takeText = function* (c) {
      let node = flow.firstElementChild;
      if (node) setLimit(c);
      while (node) {
        if (!node.nextElementSibling && rest.length) yield* feed();
        const next = node.nextElementSibling;
        if (node.matches('.latex-break')) {
          if (atBreak(c, node)) break;
        } else {
          const r = rect(node), float = isFloat(node) && !/H/.test(placeOf(node)) && !node.matches('.latex-wrap');
          const own = withNotes(c, node), fits = r.height === 0 || r.bottom <= own.end ||
            (r.bottom <= own.end + 6 && node.nodeName === 'P' && !hx.cuts.findCut(node, own.end, true)); // its last line fits, only the line's leading does not
          if (two && isSpan(node)) {
            if (!float) { c.open = false; break; }
            wait(waitingWide, node);
          } else if (float && r.height) placeFloat(c, node, own, fits, next);
          else if (fits) { settle(c, own.got); c.taken.push(node); } else { endInside(c, node, own); break; }
        }
        if (next && !c.taken.length) setLimit(c); // what was first is gone
        node = next;
      }
      // The text ends here, or its columns do.
      if (!node && rest.length && turnOf(rest[0])) { clear = true; c.open = false; }
      c.more = !!node || rest.length > 0;
    };

    // Puts everything in its place: the text, the floats at the foot, the notes.
    const closeColumn = (c) => {
      const { col, tops, bottoms } = c, text = c.taken.filter(t => !tops.includes(t) && !bottoms.includes(t));
      if (c.more && c.open && !c.ended) { // a heading does not end a column
        let k = text.length;
        while (k > 0 && (text[k - 1].matches(HEADING) || !heightOn(text[k - 1]))) k--;
        if (k > 0 || c.used || tops.length) text.length = k;
      }
      bottoms.forEach(b => b.classList.add('pg-bottom'));
      col.append(...text);
      let base = c.all;
      if (c.notes.length) {
        const foot = make('a4-notes latex-footnotes');
        foot.append(...c.notes.map(n => n.el));
        col.append(foot);
        foot.style.top = Math.max(0, base -= foot.offsetHeight) + 'px';
        base -= 12;
      }
      if (bottoms.length) {
        col.append(...bottoms);
        const push = base - col.offsetHeight;
        if (push > 0) bottoms[0].style.setProperty('margin-top', px(getComputedStyle(bottoms[0]).marginTop) + push + 'px', 'important');
      } else flush(c, text, base);
      if (c.low) col.append(c.low);
    };
    // \flushbottom: the white space gives until the last line stands at the
    // foot. A column that ends with the text, or at a \clearpage, stays.
    const flush = (c, text, base) => {
      const last = text[text.length - 1];
      if (!last || !heightOn(last)) return;
      const gap = base - (rect(last).bottom - rect(c.col).top), glue = glueIn(text, page), more = (c.more || flow.firstElementChild) && c.open && !c.ended;
      if (c.tops.length) glue.push({ el: c.tops[c.tops.length - 1], side: 'bottom', st: 2 * 1.33, sh: 4 * 1.33 });
      if (!(gap < -0.3 || (more && page.tex.flush && gap > 0.3))) return;
      const give = (g) => (gap > 0 ? g.st : g.sh), sum = glue.reduce((s, g) => s + give(g), 0), ratio = sum > 0 ? Math.max(gap / sum, -1) : 0;
      if (!ratio) return;
      const set = glue.filter(g => g.el && give(g)).map(g => {
        const prop = 'margin-' + g.side;
        st.glued.push({ el: g.el, side: g.side, old: g.el.style.getPropertyValue(prop), how: g.el.style.getPropertyPriority(prop) });
        return [g.el, prop, px(getComputedStyle(g.el)[g.side === 'top' ? 'marginTop' : 'marginBottom']) + ratio * give(g)];
      });
      for (const [el, prop, by] of set) el.style.setProperty(prop, by.toFixed(2) + 'px', 'important');
    };
    // Fills one column. Returns false when the rest of the page stays empty.
    const fill = function* (col, floatsOnly) {
      yield* feed();
      const c = openColumn(col);
      if (waiting.length) placeWaiting(c, floatsOnly || !textLeft());
      c.used = col.offsetHeight;
      if (floatsOnly || c.only) c.more = textLeft();
      else yield* takeText(c);
      closeColumn(c);
      return c.open;
    };

    // ── Page after page ──
    let last = -1, settled = first;
    // At rest in the middle of a page: those before it are done.
    st.clock.rest = () => {
      st.store.append(...[...waiting, ...waitingWide, ...rest].filter(b => !b.isConnected));
      sheet.classList.add('a4-part');
      if (st.sheets.length - 1 <= settled) return;
      print(st);
      settleSheets(st, settled, full, st.sheets.length - 1);
      settled = st.sheets.length - 1;
    };
    while (textLeft() || waiting.length || waitingWide.length || carried.length) {
      save();
      if (st.sheets.length > first && performance.now() > st.clock.until) { st.unfinished = true; break; }
      const left = carried.length * 1e-3 + rest.length + flow.childElementCount + waiting.length + waitingWide.length + st.tails.length * 1e4;
      newSheet();
      if (left === last || st.sheets.length > 1500) { // cannot happen; but never loop, and never lose anything
        sheet.querySelector('.a4-top').append(...waitingWide.splice(0), ...waiting.splice(0), ...flow.children, ...rest.splice(0));
        break;
      }
      last = left;
      yield* feed();
      const front = () => flow.firstElementChild, waits = waiting.length + waitingWide.length > 0;
      const floats = waits && (clear || !!(front() && turnOf(front())));
      clear = floats;
      // A break at the start of a page ends nothing; \onecolumn sets this one.
      while (!waits && front() && front().matches('.latex-break')) {
        const el = front(), turns = turnOf(el);
        if (el.dataset.break === 'number') renumber(el); else el.remove();
        if (turns) { two = turns === 2; for (const e of [sheet, flow]) e.classList.toggle('two', two); }
        if (rest.length) yield* feed();
      }
      if (!textLeft() && !waits && !carried.length && st.sheets.length > 1) { st.sheets.pop().remove(); break; }
      placeWide(floats || !textLeft());
      if (two) yield* placeTitles();
      sheet.querySelectorAll('.a4-top [id*="-fnref"]').forEach(e => { const n = noteOf.get(e.id); if (n) { carried.push(n); noteOf.delete(e.id); } });
      if (room < 60) continue;
      const cols = sheet.querySelector('.a4-cols');
      for (let k = 0, open = true; k < (two ? 2 : 1); k++) {
        const col = make('a4-col');
        cols.append(col);
        if (open) open = yield* fill(col, floats);
      }
    }
    if (!st.sheets.length) newSheet();
    flow.hidden = true;
    if (st.unfinished) { flow.append(...waiting, ...waitingWide, ...rest); st.from = st.sheets.length; }
    st.sheets.forEach(s => s.classList.remove('a4-part'));
    st.store.replaceChildren();
    // The ACM reference says how many pages there are.
    if (!st.unfinished) st.sheets[0].querySelectorAll('[data-pages]').forEach(e => { e.textContent = `${st.sheets.length}\u00a0page${st.sheets.length === 1 ? '' : 's'}`; });
    if (!st.unfinished) numberContents(st);
    print(st);
    settleSheets(st, settled, full);
  }

  // The list of contents says on which page each heading came to stand.
  function numberContents(st) {
    const entries = st.sheets.flatMap(s => [...s.querySelectorAll('[data-page-of]')]);
    if (!entries.length) return;
    const on = new Map();
    st.sheets.forEach((s, i) => s.querySelectorAll('[id]').forEach(e => { if (!on.has(e.id)) on.set(e.id, i + 1); }));
    entries.forEach(e => { e.textContent = on.get(e.dataset.pageOf) || ''; });
  }

  // Once measured, a formula keeps its size and the browser leaves out what is
  // in it: a proof with a hundred of them moves on from page to page, and
  // would be laid out again on each. `thaw` shows them.
  function freeze(maths) {
    maths.map(d => { const cs = getComputedStyle(d); return [d, `${cs.width} ${cs.height}`]; })
      .forEach(([d, size]) => { d.classList.add('pg-still'); d.style.containIntrinsicSize = size; d.style.contentVisibility = 'hidden'; });
  }
  function thaw(root) {
    root.querySelectorAll('.pg-still').forEach(d => { d.classList.remove('pg-still'); d.style.containIntrinsicSize = d.style.contentVisibility = ''; });
  }
  // Fonts have come: every line is set again.
  function resetLines(st) {
    thaw(st.flow);
    hx.cuts.unrow(st.flow);
    st.fitted = new WeakSet();
    for (const part of [st.flow, ...st.notes.map(n => n.el), ...(st.low ? [st.low] : [])]) {
      for (const e of [part, ...part.querySelectorAll('.pg-tex')]) if (e.classList.contains('pg-tex')) { hx.typeset.clear(e); delete e.dataset.wide; }
      part.querySelectorAll(HEADING).forEach(h => { if (h.firstElementChild?.matches('.latex-secnum')) h.style.paddingLeft = h.style.textIndent = ''; });
    }
  }
  // The lines of a numbered heading hang behind its number.
  function hangHeadings(blocks) {
    blocks.filter(b => b.matches(HEADING) && b.firstElementChild?.matches('.latex-secnum') && !b.style.textIndent && getComputedStyle(b).textAlign !== 'center')
      .map(b => [b, rect(b.firstElementChild).width + px(getComputedStyle(b.firstElementChild).marginRight)])
      .forEach(([b, w]) => { b.style.paddingLeft = w + 'px'; b.style.textIndent = -w + 'px'; });
    // jmlr2e sets a caption longer than its line as a list, beside its label.
    blocks.flatMap(b => [...b.querySelectorAll('figcaption')]).filter(c => !c.classList.contains('hang') && c.closest('.captions-list') && c.firstElementChild?.matches('.latex-cap-label') && c.offsetHeight > 1.6 * px(getComputedStyle(c).lineHeight))
      .map(c => [c, rect(c.firstElementChild).width + 5 * 96 / 72.27])
      .forEach(([c, w]) => { c.classList.add('hang'); c.style.paddingLeft = w.toFixed(2) + 'px'; c.style.textIndent = -w.toFixed(2) + 'px'; });
  }
  function fitTables(blocks) {
    const all = (sel) => blocks.flatMap(b => [...(b.matches(sel) ? [b] : []), ...b.querySelectorAll(sel)]);
    // Paper has no scrollbars: a table wider than its column is scaled.
    all('.latex-table-wrap').filter(t => !t.closest('.latex-fit') && t.firstElementChild)
      .map(t => [t.firstElementChild, t.clientWidth / t.scrollWidth]).filter(([, z]) => z > 0 && z < 0.995)
      .forEach(([t, z]) => zoom(t, Math.max(0.3, z - 0.004)));
    // \resizebox and \scalebox make a table larger as well as smaller.
    all('.latex-fit').filter(f => f.firstElementChild).map(f => {
      const inner = f.firstElementChild, table = inner.querySelector('table');
      inner.style.zoom = '';
      const has = f.clientWidth, need = table && !(f.scrollWidth > has + 1) ? rect(table).width / rect(f).width * has : f.scrollWidth;
      const { scale, width, most, wide, high } = f.dataset;
      const z = scale ? Math.min(+scale, has / need) : !table ? Math.min(1, has / need) : width ? width * has / need : wide ? wide / need : high ? high / (table.offsetHeight || 1) : Math.min(1, (most || 1) * has / need);
      return [inner, Math.max(0.25, Math.min(4, z)) - 0.003];
    }).filter(([, z]) => Math.abs(z - 1) > 0.005).forEach(([t, z]) => { t.style.zoom = z.toFixed(3); });
  }
  // Sets the notes and measures them, once. Returns what the line above them
  // and the white around it take.
  function measureNotes(st) {
    if (!st.notes.length) return 0;
    if (st.noteSpace && st.notes.every(n => n.faces === st.faces)) return st.noteSpace;
    for (const wide of [false, true]) {
      const some = st.notes.filter(n => n.wide === wide);
      if (!some.length) continue;
      const list = make('a4-notes latex-footnotes'), col = make('a4-col');
      list.style.position = 'static';
      if (wide) col.style.width = 'var(--a4-tw)';
      list.append(...some.map(n => n.el));
      col.append(list);
      st.stack.append(col);
      typeset(some.map(n => n.el), st.page);
      st.noteSpace = rect(some[0].el).top - rect(col).top + 12;
      some.forEach(n => { n.h = heightOn(n.el); n.faces = st.faces; });
      col.remove();
    }
    return st.noteSpace;
  }
  // Remembers how tall everything is, to notice when something changes.
  function settleSheets(st, from, full, to) {
    const size = (s) => [...s.querySelectorAll('.a4-top, .a4-col')].map(el => [el, el.offsetHeight]);
    st.sheets.slice(from, to).map(s => [s, size(s)]).forEach(([s, all]) => {
      let top = 0, most = 0;
      for (const [el, h] of all) {
        st.heights.set(el, h);
        if (el.classList.contains('a4-top')) top = h; else most = Math.max(most, h);
      }
      // Something that could neither be cut nor made small enough: rather a
      // longer sheet than lost lines. (A few pixels go into the margin.)
      if (top + most > full + 28) s.querySelector('.a4-body').style.height = top + most + 'px';
      thaw(s);
      // Out of view a page is not laid out at all, unless a drawing on it may
      // still change its size.
      s.classList.toggle('a4-far', !st.whole);
    });
  }

  // The running heads and the page numbers, as the class prints them.
  const roman = (n) => [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']].reduce((s, [v, t]) => { while (n >= v) { s += t; n -= v; } return s; }, '');
  const DIGITS = { roman, Roman: (n) => roman(n).toUpperCase(), alph: (n) => String.fromCharCode(96 + n), Alph: (n) => String.fromCharCode(64 + n), gobble: () => '' };
  function print(st) {
    const { page } = st, run = page.running;
    if (!run) { st.sheets.forEach(s => { s.querySelector('.a4-num').textContent = page.numbered ? s.number : ''; }); return; }
    const marks = ['', ''];
    st.sheets.forEach((s, i) => {
      const side = i === 0 ? run.first : s.number % 2 ? run.odd : run.even, head = s.querySelector('.a4-head'), foot = s.querySelector('.a4-num');
      // \\leftmark is the last section on a page, \\rightmark its first subsection.
      const heads = [...s.querySelectorAll('.a4-body h2, .a4-body h3')];
      const text = (h) => { const c = h.cloneNode(true); c.querySelectorAll('.latex-secnum, .katex-mathml, br').forEach(e => e.remove()); const n = h.querySelector('.latex-secnum'); return `${n ? n.textContent.trim() + '\u2002' : ''}${c.textContent.trim()}`; };
      let sub = null;
      heads.forEach(h => { if (h.nodeName === 'H2') { marks[0] = text(h); if (sub === null) marks[1] = ''; } else if (sub === null) marks[1] = sub = text(h); else sub = text(h); });
      const put = (box, cells) => {
        box.replaceChildren(...(cells.some(Boolean) ? cells.map(html => { const c = make('', 'span'); c.innerHTML = html; return c; }) : []));
        box.classList.toggle('mid', !!cells[1]);
        box.querySelectorAll('[data-page]').forEach(e => e.replaceWith((DIGITS[s.digits] || String)(s.number)));
        box.querySelectorAll('[data-mark]').forEach(e => { const t = marks[e.dataset.mark - 1]; e.replaceWith(e.dataset.case ? t.toUpperCase() : t); });
      };
      put(head, side.head);
      put(foot, side.foot);
      if (sub !== null) marks[1] = sub;
      if (side.font) head.style.fontSize = foot.style.fontSize = side.font[0] * 96 / 72.27 + 'px';
      head.classList.toggle('ruled', !!run.rule && side.head.some(Boolean));
    });
  }

  // The sheets fill the pane's width, up to their real size and a little more.
  function fit(box) {
    const st = states.get(box);
    if (!st || !box.clientWidth) return;
    const cs = getComputedStyle(box);
    const scale = Math.min(1.25, (box.clientWidth - px(cs.paddingLeft) - px(cs.paddingRight)) / st.page.width);
    st.scale = scale;
    st.stack.style.transform = `scale(${scale})`;
    st.host.style.width = st.page.width * scale + 'px';
    st.host.style.height = st.stack.offsetHeight * scale + 'px';
  }

  // Without the one that is being made.
  const sheets = (box) => { const st = states.get(box); return !st ? [] : st.run ? st.sheets.slice(0, -1) : st.sheets; };
  // The sheet that crosses the middle of what scrolls the box.
  function page(box, scroller = box) {
    const all = sheets(box), mid = (scroller === document.scrollingElement ? 0 : rect(scroller).top) + scroller.clientHeight / 2;
    let lo = 0, hi = all.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (rect(all[m]).bottom < mid) lo = m + 1; else hi = m; }
    return all.length ? lo + 1 : 0;
  }
  function leave(box) {
    const st = states.get(box);
    if (st) st.watch.disconnect();
    states.delete(box);
    box.classList.remove('a4');
    box.removeAttribute('data-hatex-pages');
  }

  const unfinished = (box) => { const st = states.get(box); return !!st && (st.unfinished || !!st.run); };
  const api = { fonts, faces, late, prepare, patch, paginate, unfinished, touched, fit, sheets, page, leave, onchange: null };
  return api;
})();
