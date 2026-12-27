// Where a block may be cut between two lines, and the white space that gives:
// what TeX's page builder weighs. src/pages.js decides, this file measures
// and cuts.
//
//   hx.cuts.findCut(el, limit, must)          the last line of el that ends above limit
//   hx.cuts.near(el, limit, line, tex)        the lines near it, with TeX's penalties
//   hx.cuts.split(el, limit, must, at)        cuts there; returns the second part
//   hx.cuts.chop(el, most)                    divides a block with very many formulas
//   hx.cuts.rowsIn(d), .divide(d, rows), .unrow(root)   \allowdisplaybreaks: one formula per row, and back
//   hx.cuts.glueIn(blocks, page)              the space that stretches and shrinks
//   hx.cuts.badness(t, s)                     TeX's badness of filling t with s
hx.cuts = (() => {
  'use strict';
  const HEADING = 'h1, h2, h3, h4, h5, h6';
  // A listing with a caption stands in the text, unless it asks to float.
  const FLOAT = '.latex-float:not(.latex-listing:not([data-place]))';
  // Never cut open.
  const ATOMIC = `img, svg, .katex, .katex-display, .latex-tikz, ${FLOAT}, .latex-fit, .latex-row, .latex-minipage, .latex-subfloat, ` +
    '.hatex-cols, .hatex-guji, .hatex-vertical, .hatex-titleblock, tr, hr, button, iframe, video, canvas';
  const rect = (n) => n.getBoundingClientRect();
  const blank = (n) => n.nodeType === 3 ? !n.data.trim() : n.nodeType !== 1;
  const px = (v) => parseFloat(v) || 0;

  // ── Cutting a block between two lines ──
  // The things that stand on its lines, in order: words, formulas, pictures.
  function unitsOf(el) {
    const out = [];
    const walk = (n) => {
      if (n.nodeType === 3) {
        const re = /[\u2e80-\u9fff\uf900-\uffef]|[^\s\u2e80-\u9fff\uf900-\uffef]+/g;
        for (let m; (m = re.exec(n.data));) out.push({ node: n, from: m.index, to: m.index + m[0].length });
      } else if (n.nodeType === 1 && !n.matches('.hatex-copy, script, style')) {
        if (n.matches(ATOMIC)) out.push({ node: n });
        else n.childNodes.forEach(walk);
      }
    };
    el.childNodes.forEach(walk);
    return out;
  }
  const probe = typeof document === 'undefined' ? null : document.createRange();
  function place(u) {
    let r;
    if (u.node.nodeType === 3) {
      probe.setStart(u.node, u.from);
      probe.setEnd(u.node, u.to);
      const all = probe.getClientRects();   // a hyphenated word is on two lines
      r = all[all.length - 1];
    } else r = rect(u.node);
    return r || { top: 0, bottom: 0, height: 0 };
  }
  // ── White space that gives ──
  // The places in these blocks where TeX's space can stretch or shrink:
  // { el, side, st, sh }, with el's margin on that side.
  function glueIn(blocks, page) {
    const { heads, parskip, display } = page.tex, out = [];
    const add = (el, side, g) => { if (g[0] || g[1]) out.push({ el, side, st: g[0], sh: g[1] }); };
    const PT = 96 / 72.27, eq = [[2 * PT, 5 * PT], [3 * PT, 0], [2 * PT, 5 * PT], [3 * PT, 3 * PT]];
    const inside = (el) => {
      el.querySelectorAll('.katex-display').forEach(d => { const s = d.dataset.short !== undefined; if (!d.matches('.pg-next')) add(d, 'top', eq[s ? 1 : 0]); if (!d.matches('.pg-row') || !d.nextElementSibling?.matches('.pg-next')) add(d, 'bottom', eq[s ? 3 : 2]); });
      const items = el.matches('ul, ol, dl') ? el.children : el.querySelectorAll('li + li, dd + dt');
      for (const li of items) if (li.previousElementSibling && !li.classList.contains('hatex-split-after')) add(li, 'top', heads[8]);
      if (parskip) el.querySelectorAll('.latex-theorem > p + p').forEach(p => add(p, 'top', [parskip, 0]));
    };
    blocks.forEach((b, i) => {
      if (i > 0 && !b.classList.contains('hatex-split-after')) {
        const h = { H1: 0, H2: 0, H3: 2, H4: 4, H5: 6 }[b.classList.contains('pg-runin') ? 'H4' : b.nodeName];
        if (blocks[i - 1].matches(HEADING) && (h !== undefined || b.classList.contains('latex-runin'))) add(b, 'top', heads[{ H1: 1, H2: 1, H3: 3, H4: 5, H5: 5 }[blocks[i - 1].nodeName]] || [0, 0]);
        else if (h !== undefined) add(b, 'top', heads[h]);
        else if (b.classList.contains('latex-runin')) add(b, 'top', heads[6]);
        else if (b.matches('ul, ol, dl')) add(b, 'top', heads[7]);
        else if (b.matches('.latex-float, .hatex-span')) add(b, 'top', [2 * PT, 2 * PT]);
        else if (b.matches('.latex-theorem')) add(b, 'top', heads[7]);
        else if (b.nodeName === 'P') {
          const p = blocks[i - 1], g = { H1: 1, H2: 1, H3: 3, H4: 5 }[p.nodeName];
          add(b, 'top', g !== undefined ? heads[g] : p.matches('ul, ol, dl, .latex-theorem') ? heads[7] : [parskip, 0]);
        }
      }
      if (b.matches('p, ul, ol, dl, .latex-theorem, blockquote, .latex-bib')) inside(b);
      if (b.matches('.latex-bib')) b.querySelectorAll('li + li').forEach(li => { if (!out.some(o => o.el === li)) add(li, 'top', heads[8]); });
    });
    return out;
  }
  const badness = (t, s) => (t <= 0 ? 0 : s <= 0 ? 10000 : Math.min(10000, Math.floor(100 * (t / s) ** 3 + 0.5)));

  // The lines of a block near `limit` where the page may end, as TeX sees
  // them: [{ cut, y: the bottom of the line before it, cost }].
  function near(el, limit, line, tex) {
    const out = [];
    let lim = limit;
    for (let k = 0; k < 5; k++) {
      const c = findCut(el, lim, true);
      if (!c || c.node === el || !c.y) { if (c && c.y) lim = c.y; break; }
      let cost = 0;
      if (c.node.nodeType === 1 && c.node.matches('.pg-next')) cost = tex.rows;
      else if (c.display) cost = 10000;
      else if (c.lines) { if (c.first) cost += tex.club; if (c.last) cost += c.last === 'display' ? 50 : tex.widow; if (c.hyphen) cost += 100; }
      out.push({ cut: c, y: c.y, cost });
      lim = c.y - 2;
      if (c.y < limit - 6 * line) break;
    }
    return out;
  }

  // Where to cut so that all before it ends above `limit`: { node, from }.
  function findCut(el, limit, must) {
    if (el.matches(ATOMIC) && must !== 'open') return { node: el };
    if (must === 'open' && !el.matches('.hatex-span')) must = true;
    const kids = [...el.childNodes].filter(n => !blank(n) && !(n.matches && n.matches('.hatex-copy, script, style, colgroup')));
    const inline = kids.some(n => n.nodeType === 3 || (getComputedStyle(n).display.startsWith('inline') && rect(n).height));
    if (!inline) {
      const over = kids.findIndex(n => rect(n).height && rect(n).bottom > limit);
      if (over < 0) return null;
      // Only the white space below its last line is over: cut after it.
      const cut = findCut(kids[over], limit, must) || (kids[over + 1] ? { node: kids[over + 1], y: rect(kids[over]).bottom } : null);
      if (cut && cut.node === kids[over] && !cut.y && over > 0) { let p = over - 1; while (p > 0 && !rect(kids[p]).height) p--; cut.y = rect(kids[p]).height ? rect(kids[p]).bottom : 0; }
      return cut;
    }
    const units = unitsOf(el);
    let lo = 0, hi = units.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (place(units[mid]).bottom > limit) hi = mid; else lo = mid + 1;
    }
    if (lo === units.length) return null;
    // Back to the first thing on that line.
    const lineStart = (i) => {
      const top = place(units[i]).top;
      while (i > 0) {
        const p = place(units[i - 1]);
        if ((p.top + p.bottom) / 2 <= top) break;
        i--;
      }
      return i;
    };
    let at = lineStart(lo);
    if (!must) {
      // At least two lines on either side.
      const lineOf = (i) => { let k = i; const top = place(units[i]).bottom; while (k < units.length && place(units[k]).top < top) k++; return k; };
      if (at > 0 && lineOf(at) >= units.length && !units[at].node.matches?.('.katex-display')) at = lineStart(at - 1);
      if (at === 0 || lineStart(at - 1) === 0) return { node: el };
    }
    const u = units[at];
    if (at === 0) return { node: el };
    // For TeX's page builder: where the line before ends, and what it is.
    const half = px(getComputedStyle(el).lineHeight) / 2, b = place(units[at - 1]), before = units[at - 1].node;
    const shown = before.nodeType === 1 && before.matches('.katex-display');
    let k = at;
    const low = place(u).bottom;
    while (k < units.length && place(units[k]).top < low - 2) k++;
    const start = lineStart(at - 1), br = before.nodeType === 3 && (before.nextSibling || (before.parentNode.matches('.pg-x') && before.parentNode.nextSibling));
    return { ...u, y: shown ? b.bottom : (b.top + b.bottom) / 2 + half, lines: !shown, first: start === 0 || !!units[start - 1].node.matches?.('.katex-display'), last: k >= units.length || (units[k].node.matches?.('.katex-display') ? 'display' : false), display: !!u.node.matches?.('.katex-display'), hyphen: !!(br && br.classList && br.classList.contains('pg-hy')) };
  }
  // Moves what comes after the cut into a copy of the block, and returns that.
  // must: even if that leaves a single line; 'open': even a float.
  function split(el, limit, must, at) {
    const cs = getComputedStyle(el);
    const cut = at || findCut(el, limit - px(cs.paddingBottom) - px(cs.borderBottomWidth), must);
    if (!cut) return null;
    const range = document.createRange();
    let { node, from } = cut;
    if (from && node.data.slice(0, from).trim()) range.setStart(node, from);
    else {
      // At the start of its parent the cut belongs before the parent; and a
      // heading or an empty marker right before it goes along.
      for (let guard = 0; guard < 200; guard++) {
        if (node === el) return null;
        let prev = node.previousSibling;
        while (prev && blank(prev)) prev = prev.previousSibling;
        if (!prev) { node = node.parentNode; continue; }
        if (prev.nodeType === 1 && !prev.matches('br, .pg-hy, .pg-sf, .pg-up, .pg-fill') && (prev.matches(HEADING) || !rect(prev).height)) { node = prev; continue; }
        break;
      }
      range.setStartBefore(node);
    }
    range.setEnd(el, el.childNodes.length);
    // Rows held together by a cell that spans them stay on one page.
    if (node.nodeName === 'TR') {
      let row = node;
      const held = (r) => { let n = 0; for (let p = r.previousElementSibling; p; p = p.previousElementSibling) { n++; if ([...p.cells].some(c => c.rowSpan > n)) return true; } return false; };
      while (row && held(row)) row = row.previousElementSibling;
      if (row && row !== node && row.previousElementSibling) { node = row; range.setStartBefore(row); }
    }
    if (node.nodeName === 'TR') {
      // Both parts keep the columns of the whole table.
      for (const tr of [node, node.closest('table').querySelector('tr')]) {
        const widths = [...tr.cells].map(c => rect(c).width);
        [...tr.cells].forEach((c, i) => { if (!c.style.width) { c.style.width = widths[i] + 'px'; c.setAttribute('data-a4-w', ''); } });
      }
    }
    // A line that goes on in the next column is a full one.
    const inText = from || (node.previousSibling && node.parentNode !== el.parentNode), last = range.startContainer.nodeType === 3 ? range.startContainer.parentNode.closest('p') : range.startContainer.nodeName === 'P' && inText ? range.startContainer : null;
    if (last && el.contains(last) && !last.querySelector('.katex-display, br')) last.classList.add('pg-cut');
    const tail = takeOff(el, range);
    el.after(tail);
    return tail;
  }
  // The same before anything is laid out: a proof with a hundred formulas is
  // divided after the first few of them. null if it is not that long.
  // With `weight`: or after so many elements.
  function chop(el, most, weight) {
    if (!el.matches('p, .latex-theorem, div:not([class])')) return null;
    const maths = el.querySelectorAll('.katex-display');
    let k = 0, sum = 0;
    while (k < maths.length && k < most && sum < weight) sum += maths[k++].getElementsByTagName('*').length;
    if (k === maths.length || (sum < weight && maths.length < 2 * most)) return null;
    const at = maths[k - 1];
    for (let e = at.parentNode; e !== el; e = e.parentNode) if (!e.matches('p, div:not([class]), .latex-theorem')) return null;
    const range = document.createRange();
    range.setStartAfter(at);
    range.setEnd(el, el.childNodes.length);
    return takeOff(el, range);
  }
  // \allowdisplaybreaks: a formula of several rows becomes a formula for every
  // row, each where it stood. The first of them is the old one.
  // KaTeX puts the rows of a column at `top: …em`, equal in all columns.
  const listsOf = (d) => [...d.querySelectorAll('.katex-html > .base > .mtable > [class*="col-align"] > .vlist-t > .vlist-r:first-child > .vlist, .katex-html > .tag > .vlist-t > .vlist-r:first-child > .vlist')];
  const level = (span) => parseFloat(span.style.top);
  // rowsIn(d) measures, divide(d, rows) does it and gives the new ones.
  function rowsIn(d) {
    if (d.matches('.pg-row')) return null;
    const lists = listsOf(d), inside = lists.filter(l => !l.closest('.tag')), levels = [];
    for (const l of inside) for (const s of l.children) if (!levels.some(v => Math.abs(v - level(s)) < 0.01)) levels.push(level(s));
    levels.sort((a, b) => a - b);
    if (levels.length < 2 || levels.some(v => !(v < 1e9))) return null;
    const z = px(d.style.zoom) || 1, box = rect(d), of = (s) => levels.reduce((k, v, i) => (Math.abs(v - level(s)) < Math.abs(levels[k] - level(s)) ? i : k), 0);
    const ink = levels.map(() => [Infinity, -Infinity]), spans = lists.map(l => [...l.children].map(s => [of(s), s]));
    lists.forEach((l, i) => { if (!l.closest('.tag')) for (const [k, s] of spans[i]) for (const e of s.querySelectorAll(':scope > :not(.pstrut), .vlist-t, .delimsizing')) { const r = rect(e); ink[k][0] = Math.min(ink[k][0], r.top); ink[k][1] = Math.max(ink[k][1], r.bottom); } });
    if (ink.some(([a, b]) => !(b >= a))) return null;
    const ends = [box.top, ...levels.slice(1).map((v, i) => (ink[i][1] + ink[i + 1][0]) / 2), box.bottom].map(y => (y - box.top) / z);
    return ends.some((y, i) => i && y <= ends[i - 1]) ? null : { lists, levels, spans, ends, wide: box.width / z, widths: lists.map(l => rect(l.closest('.vlist-t')).width / z) };
  }
  function divide(d, { lists, levels, spans, ends, wide, widths }) {
    lists.forEach((l, i) => { l.closest('.vlist-t').style.minWidth = widths[i].toFixed(3) + 'px'; });
    for (const l of lists) l.replaceChildren();
    const below = d.style.getPropertyValue('margin-bottom'), pieces = [d, ...levels.slice(1).map(() => d.cloneNode(true))];
    pieces.forEach((piece, k) => {
      listsOf(piece).forEach((l, i) => l.append(...spans[i].filter(([at]) => at === k).map(([, s]) => s)));
      piece.classList.add('pg-row');
      piece.style.height = (ends[k + 1] - ends[k]).toFixed(3) + 'px';
      if (piece.style.containIntrinsicSize) piece.style.containIntrinsicSize = `${wide}px ${piece.style.height}`;
      if (k) { piece.removeAttribute('id'); piece.classList.add('pg-next'); piece.style.setProperty('margin-top', '0px', 'important'); piece.querySelector('.katex').style.cssText += `;position:relative;top:${(-ends[k]).toFixed(3)}px`; }
      piece.style.setProperty('margin-bottom', k < pieces.length - 1 ? '0px' : below, 'important');
      if (k) pieces[k - 1].after(piece);
    });
    return pieces;
  }
  // And back.
  function unrow(root) {
    root.querySelectorAll('.pg-row:not(.pg-next)').forEach(d => {
      const lists = listsOf(d);
      let below = d.style.getPropertyValue('margin-bottom');
      for (let n; (n = d.nextElementSibling) && n.matches('.pg-next');) {
        listsOf(n).forEach((l, i) => lists[i].append(...l.children));
        below = n.style.getPropertyValue('margin-bottom');
        n.remove();
      }
      d.classList.remove('pg-row');
      d.style.height = '';
      d.style.setProperty('margin-bottom', below, 'important');
    });
  }
  // Moves what is in the range, up to the end of el, into a second part of it.
  function takeOff(el, range) {
    let depth = 0;
    for (let e = range.startContainer; e !== el; e = e.parentNode) if (e.nodeType === 1) { depth++; e.classList.add('hatex-split-before'); }
    el.classList.add('hatex-split-before');
    const items = (list) => [...list.children].filter(c => c.tagName === 'LI').length;
    const tail = el.cloneNode(false);
    tail.appendChild(range.extractContents());
    for (let t = tail, h = el; t && depth >= 0; t = t.firstChild, h = h.lastChild, depth--) {
      t.removeAttribute('id');
      t.removeAttribute('data-line');
      t.classList.remove('hatex-split-before', 'pg-cut');
      t.classList.add('hatex-split-after');
      if (t !== tail) t.setAttribute('data-a4-cont', '');
      if (t.tagName === 'OL') t.setAttribute('start', (+h.getAttribute('start') || 1) + items(h) - (depth > 0 ? 1 : 0));
    }
    return tail;
  }

  return { HEADING, FLOAT, rect, blank, px, findCut, near, split, chop, rowsIn, divide, unrow, glueIn, badness };
})();
