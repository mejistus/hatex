// Lazy compiling: the text is set on pages first, and every figure joins when
// it comes. A figure's size is known from the first bytes of its download; it
// moves the pages from there on, and no others. Then it is drawn, away from
// the page (src/embed.js), those in view first. Fonts and drawings that come
// late do the same. The reader's place is kept throughout.
//
//   HaTeX.pages(target, source, options), paper.pages(target, source, options)
//
// give a view at once:
//   { ready, done, count, setting, figures: { done, total }, sheets(), page(),
//     reach(element), finish(), refresh(element), fit(), close() }
//
// hx.viewPages(box, content, options): `content` is a promise of
//   { html, page (src/layout.js), enhance(box, options), files: { read, base, own } }
(function () {
  'use strict';

  const STEP = 200, PAUSE = 30; // milliseconds: setting pages, and leaving the browser to the reader
  const FONTS = 4000;           // the longest the text waits for its fonts
  const FACES = 250;            // and for those used only here and there
  const DOWNLOADS = 4;
  const views = new WeakMap();  // element → its view
  const pause = (ms) => new Promise(done => setTimeout(done, ms));
  const frame = () => Promise.race([new Promise(done => requestAnimationFrame(done)), pause(100)]);
  const idle = () => new Promise(done => (window.requestIdleCallback || setTimeout)(done, { timeout: 500 }));

  // What scrolls this element.
  function scrollerOf(box) {
    for (let e = box; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
      if (/auto|scroll|overlay/.test(getComputedStyle(e).overflowY)) return e;
    }
    return document.scrollingElement || document.documentElement;
  }

  function viewPages(box, content, options) {
    const o = options || {}, engine = hx.paging, before = views.get(box);
    if (before) before.retire();
    const scroller = o.scroller || scrollerOf(box), topOf = () => (scroller === document.scrollingElement ? 0 : scroller.getBoundingClientRect().top);
    const figures = { done: 0, total: 0 };
    let closed = false, standing = false; // the first pages are there
    let next = 0, soon = 0, cost = 0, moved = 0, width = 0, dirty = false, loaded = false, holding = null, patched = false;
    let finished;
    const done = new Promise(resolve => { finished = resolve; });
    const setting = () => standing && (engine.unfinished(box) || dirty);
    const tell = (what) => {
      if (closed) return;
      // An error in there is the app's; the pages go on.
      if (o.onchange) try { o.onchange(view, what); } catch (error) { setTimeout(() => { throw error; }); }
      if (loaded && !setting()) finished(true);
    };

    // ── The reader's place ──
    // The first things in view, and how far below the top they stand. Pages
    // are made of the same elements when they are set again; only the second
    // part of one that was cut may be gone, so there are a few to choose from.
    const place = () => {
      if (!(scroller.scrollTop > 0)) return null;
      const top = topOf(), all = engine.sheets(box), at = Math.max(0, engine.page(box, scroller) - 2), got = [];
      for (const s of all.slice(at, at + 3)) {
        for (const el of s.querySelectorAll('.a4-col > *, .a4-top > *, .a4-col > :is(ul, ol, .latex-bib) li')) {
          const r = el.getBoundingClientRect();
          if (r.bottom > top + 1 && r.height) got.push({ el, off: r.top - top });
          if (got.length > 7) return got;
        }
      }
      return got.length ? got : null;
    };
    const onSheet = (el) => el.isConnected && !!el.closest('.a4-sheet');
    const back = (got) => {
      const it = got && got.find(p => onSheet(p.el));
      if (it) scroller.scrollTop += it.el.getBoundingClientRect().top - topOf() - it.off;
    };

    // ── Setting pages ──
    // For a moment only, then the browser has a turn; `until` says when what
    // is needed at once is there.
    const lay = (until, from) => {
      clearTimeout(soon);
      clearTimeout(next);
      if (closed || !standing) return;
      const began = performance.now(), here = from || place(), host = box.querySelector('.a4-host');
      const on = !until && !dirty && engine.unfinished(box); // in the background: it may rest anywhere
      const enough = until || (here ? () => here.some(p => onSheet(p.el)) : () => true);
      if (host && !holding) holding = host.getBoundingClientRect().height; // or the scroll position would be cut off
      dirty = false;
      do {
        if (!engine.paginate(box, until === whole ? 0 : o.step || (here || on ? STEP / 4 : STEP), on)) { dirty = true; return; } // it can't be seen now
      } while (engine.unfinished(box) && !enough());
      const more = engine.unfinished(box);
      if (host) host.style.minHeight = more && here ? holding + 'px' : '';
      if (!more) holding = null;
      back(here);
      cost = performance.now() - began;
      if (more) next = setTimeout(() => lay(), o.pause === undefined ? PAUSE : o.pause);
      tell('pages');
    };
    const whole = () => false;
    // Something changed its size. Several changes are put right together, and a
    // very long paper less often.
    const changed = () => {
      if (closed || !standing) return;
      dirty = true;
      clearTimeout(soon);
      const now = performance.now(), wait = moved ? Math.max(120, 3 * cost) : 80;
      soon = setTimeout(() => { moved = performance.now(); lay(); }, Math.max(0, moved && now - moved > 1000 ? 80 : wait));
    };
    const touch = (el) => { if (engine.touched(box, el)) changed(); };

    // ── The figures ──
    async function loadFigures(files, imgs) {
      const jobs = new Map();
      for (const img of imgs) { const src = hx.embed.srcOf(img); if (jobs.has(src)) jobs.get(src).push(img); else jobs.set(src, [img]); }
      if (!jobs.size) return;
      const queue = [...jobs].map(([src, imgs]) => ({ src, imgs })), drawn = [];
      const inView = ({ imgs }) => imgs.some(img => {
        if (!onSheet(img)) return false;
        const r = img.getBoundingClientRect(), top = topOf();
        return r.bottom > top - 200 && r.top < top + scroller.clientHeight + 200;
      });
      const draw = async (imgs, given, known) => {
        await idle();
        if (closed) return;
        const homes = imgs.map(img => img.parentNode);
        await hx.embed.embedInElement(box, Object.assign({}, files, { only: imgs, given })).catch(() => {});
        // Its file did not say how large it is; now it shows.
        if (!known) {
          imgs.forEach(img => { img.style.aspectRatio = ''; });
          await Promise.all(imgs.map(img => (img.isConnected ? img.decode().catch(() => {}) : null)));
          imgs.forEach(touch);
        }
        if (closed) return;
        imgs.forEach((img, i) => {
          img.classList.remove('hatex-waiting');
          if (!img.isConnected) touch(homes[i]); // it is missing, and says so
        });
        figures.done++;
        tell('figures');
      };
      const load = async () => {
        while (queue.length && !closed) {
          const job = queue.splice(Math.max(0, queue.findIndex(inView)), 1)[0];
          let known = false, file;
          const sized = (size) => {
            if (known || closed || !size) return;
            known = true;
            hx.embed.sizesFor(files).set(job.src, size);
            job.imgs.filter(img => hx.embed.setSize(img, size)).forEach(touch);
          };
          try {
            file = await hx.embed.readFile(job.src, files, sized);
            if (!known) sized(await hx.embed.imageSize(file.bytes));
          } catch (_) { /* embedInElement says what is wrong */ }
          drawn.push(draw(job.imgs, file, known));
        }
      };
      await Promise.all(Array.from({ length: DOWNLOADS }, load));
      await Promise.all(drawn);
    }

    // ── From the start ──
    const start = async () => {
      const { html, page, enhance, files } = await content;
      if (closed) return false;
      // The stylesheet declares the fonts, so it comes before them, and both
      // before the figures, whose megabytes would hold them up.
      await Promise.race([engine.fonts(page, html.includes('class="katex')), pause(o.fontWait === undefined ? FONTS : o.fontWait)]);
      if (closed || !box.isConnected) return false;
      // The same paper again: the same place in it, and only what is different
      // is set anew.
      const again = !!before && box.classList.contains('a4'), at = scroller.scrollTop, here = again ? place() : null, tall = again ? box.firstElementChild.getBoundingClientRect().height : 0;
      if (again) box.firstElementChild.style.minHeight = (holding = tall) + 'px';
      patched = again && o.patch !== false && engine.patch(box, html, page, (img, asked) => hx.embed.isSame(img, asked, files));
      if (!patched) {
        engine.leave(box);
        box.classList.add('hatex');
        box.innerHTML = html;
      }
      if (o.onrender) o.onrender(view);
      if (!patched) engine.prepare(box, page);
      // Every figure has its place before the first page is set: those read
      // before are there at once, for the others an empty one stands in.
      const waiting = o.embedImages === false ? [] : hx.embed.holdImages(box, files);
      figures.total = new Set(waiting.map(hx.embed.srcOf)).size;
      enhance(box, Object.assign({}, o, { embedImages: false }));
      if (patched) {
        engine.faces(box); // they are the same, but for a word or two
        standing = true;
        if (patched === 'same') { box.querySelector('.a4-host').style.minHeight = ''; holding = null; tell('pages'); } else lay(here && here.some(p => box.contains(p.el)) ? () => here.some(p => onSheet(p.el)) : () => true, here);
        loadFigures(files, waiting).then(() => { loaded = true; tell('figures'); });
        return true;
      }
      await Promise.race([engine.faces(box), pause(FACES)]);
      if (closed) return false;
      // After HaTeX's own layout, in the same frame: nothing is painted before
      // the pages are set.
      await frame();
      if (closed) return false;
      // Drawings that are kept as SVG arrive in a moment; pages set without
      // them would jump.
      const drawing = () => box.querySelector('.latex-tikz[data-tikz-state="loading"]');
      if (!again && drawing()) {
        box.style.visibility = 'hidden';
        for (let i = 0; i < 40 && drawing() && !closed; i++) await pause(20);
        box.style.visibility = '';
        if (closed) return false;
      }
      standing = true;
      // The same place in a paper that is compiled again.
      if (again && at > 0) {
        const host = box.querySelector('.a4-host'), reach = at + scroller.clientHeight - (host.getBoundingClientRect().top - topOf() + scroller.scrollTop);
        host.style.minHeight = (holding = tall) + 'px';
        lay(() => box.querySelector('.a4-stack').getBoundingClientRect().height > reach);
        if (engine.unfinished(box)) host.style.minHeight = tall + 'px';
        scroller.scrollTop = at;
      } else lay(() => true);
      loadFigures(files, waiting).then(() => { loaded = true; tell('figures'); });
      return true;
    };

    // ── What else may happen ──
    const late = () => { if (engine.late(box)) changed(); };
    const sized = new ResizeObserver(() => {
      if (!standing || !box.clientWidth) return;
      if (dirty || !engine.sheets(box).length) { lay(); return; }
      if (box.clientWidth === width) return;
      // The pane has another width: the sheets are scaled, nothing is set again.
      const first = !width, at = scroller.scrollTop / Math.max(1, scroller.scrollHeight);
      width = box.clientWidth;
      if (first) return;
      engine.fit(box);
      scroller.scrollTop = at * scroller.scrollHeight;
      tell('pages');
    });
    // A link may lead to a page that isn't set yet.
    const follow = (e) => {
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || !engine.unfinished(box)) return;
      let id = a.getAttribute('href').slice(1);
      try { id = decodeURIComponent(id); } catch (_) { /* as it is */ }
      const to = id && box.querySelector('#' + CSS.escape(id));
      if (to) view.reach(to);
    };
    let paper = null;
    const print = () => {
      if (!standing || !box.clientWidth) return;
      view.finish();
      const s = engine.sheets(box)[0];
      if (s) document.head.append(paper = Object.assign(document.createElement('style'), { textContent: `@page { size: ${s.offsetWidth}px ${s.offsetHeight}px; margin: 0; }` }));
    };
    const printed = () => { if (paper) paper.remove(); paper = null; };
    const events = [[document.fonts, 'loadingdone', late], [box, 'click', follow, true], [window, 'beforeprint', print], [window, 'afterprint', printed]];
    events.forEach(([on, ...rest]) => { if (on && on.addEventListener) on.addEventListener(...rest); });
    sized.observe(box);

    const view = {
      done,
      get count() { return engine.sheets(box).length; },
      get setting() { return !closed && (!standing || setting()); },
      figures,
      sheets: () => [...engine.sheets(box)],
      page: () => engine.page(box, scroller),
      // Sets pages at once up to the one with this element, or all of them.
      reach: (el) => { if (setting() && !(!dirty && onSheet(el))) lay(() => onSheet(el)); },
      finish: () => { if (setting()) lay(whole); },
      // Something in this element has another size now; without one, all pages
      // are set anew.
      refresh: (el) => { if (el) touch(el); else if (standing) { engine.touched(box, engine.sheets(box)[0]); lay(whole); } },
      fit: () => engine.fit(box),
      close() { if (closed && views.get(box) !== view) return; view.retire(); views.delete(box); engine.leave(box); },
      retire() {
        closed = true;
        clearTimeout(next);
        clearTimeout(soon);
        sized.disconnect();
        printed();
        events.forEach(([on, ...rest]) => { if (on && on.removeEventListener) on.removeEventListener(...rest); });
        finished(false);
      },
      changed,
    };
    Object.defineProperty(view, 'retire', { enumerable: false });
    Object.defineProperty(view, 'changed', { enumerable: false });
    views.set(box, view);
    view.ready = start().catch(error => { view.retire(); throw error; });
    view.ready.catch(() => {});
    return view;
  }

  hx.paging.onchange = (box) => { const view = views.get(box); if (view) view.changed(); };
  hx.viewPages = viewPages;
})();
