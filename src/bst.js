// BibTeX: a .bib and a .bst (the style's own program) → the .bbl.
//
// A port of bibtex.web's behaviour: the same reading of the .bib (@string,
// #, @preamble, crossref), the same stack language and built-in functions,
// the same sorting. Two things differ on purpose. Text is Unicode and not
// bytes, so "É" shortens to "É." and not to half a letter; and the output is
// not broken at column 79, which TeX does not see.
//
// hx.bibtex(bst, bib, keys, { all }) → { bbl, warnings }
(function () {
  'use strict';

  const WHITE = /\s/, ALPHA = /[A-Za-z\u0080-\uffff]/, UPPER = /[A-Z]/, LOWER = /[a-z]/;
  const white = (c) => c === ' ' || c === '\n' || (c !== undefined && WHITE.test(c) && c !== '\u00a0');
  const alpha = (c) => c !== undefined && ALPHA.test(c);
  const digit = (c) => c >= '0' && c <= '9';
  const lower = (s) => s.replace(/[A-Z]+/g, x => x.toLowerCase());
  const upper = (s) => s.replace(/[a-z]+/g, x => x.toUpperCase());
  const FOREIGN = new Set(['i', 'j', 'o', 'O', 'oe', 'OE', 'ae', 'AE', 'aa', 'AA', 'l', 'L', 'ss']);
  // The widths of cmr10 from the space to the tilde, as BibTeX has them.
  const WIDTHS = [278, 278, 500, 833, 500, 833, 778, 278, 389, 389, 500, 778, 278, 333, 278, 500, 500, 500, 500, 500, 500, 500, 500, 500, 500, 500, 278, 278, 278, 778, 472, 472, 778, 750, 708, 722, 764, 681, 653, 785, 750, 361, 514, 778, 625, 917, 750, 778, 681, 778, 736, 556, 722, 750, 750, 1028, 750, 750, 611, 278, 500, 278, 500, 278, 278, 500, 556, 444, 556, 444, 306, 500, 556, 278, 306, 528, 278, 833, 556, 500, 556, 528, 392, 394, 389, 556, 528, 722, 528, 528, 444, 500, 1000, 500, 500];
  const widthOf = (c) => WIDTHS[c.charCodeAt(0) - 32] || 0;
  const ENTRY_MAX = 500, GLOBAL_MAX = 200000, STEPS = 4e7;

  // ── The built-in functions on text ──
  // From the "{" of a special character ({\'e}) to after its "}".
  function pastSpecial(s, i) {
    let level = 1;
    for (i++; i < s.length && level > 0; i++) { if (s[i] === '}') level--; else if (s[i] === '{') level++; }
    return i;
  }

  function changeCase(s, how) {
    const conv = how === 'u' ? upper : lower;
    let out = '', level = 0, colon = false;
    for (let i = 0; i < s.length;) {
      const c = s[i], stays = how === 't' && (i === 0 || (colon && white(s[i - 1])));
      if (c === '{') {
        level++;
        if (level === 1 && i + 4 <= s.length && s[i + 1] === '\\' && !stays) {
          out += c; i++;
          while (i < s.length && level > 0) {
            let j = i + 1;
            while (alpha(s[j])) j++;
            const name = s.slice(i + 1, j);
            if (FOREIGN.has(name) && how === 'u' && /^(?:i|j|ss)$/.test(name)) { out += upper(name); while (white(s[j])) j++; }
            else if (FOREIGN.has(name) && name !== 'i' && name !== 'j' && name !== 'ss') out += '\\' + conv(name);
            else out += '\\' + name;
            i = j;
            while (i < s.length && level > 0 && s[i] !== '\\') { if (s[i] === '}') level--; else if (s[i] === '{') level++; i++; }
            out += conv(s.slice(j, i));
          }
          colon = false;
          continue;
        }
        colon = false; out += c;
      } else if (c === '}') { if (level > 0) level--; colon = false; out += c; }
      else if (level === 0) {
        out += stays ? c : conv(c);
        if (c === ':') colon = true; else if (!white(c)) colon = false;
      } else out += c;
      i++;
    }
    return out;
  }

  function purify(s) {
    let out = '', level = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (white(c) || c === '~' || c === '-') out += ' ';
      else if (alpha(c) || digit(c)) out += c;
      else if (c === '{') {
        level++;
        if (level === 1 && s[i + 1] === '\\') {
          i++;
          while (i < s.length && level > 0) {
            const x = ++i;
            while (alpha(s[i])) i++;
            const name = s.slice(x, i);
            if (FOREIGN.has(name)) out += /^(?:oe|ae|ss)$/i.test(name) ? name : name[0];
            for (; i < s.length && level > 0 && s[i] !== '\\'; i++) {
              if (alpha(s[i]) || digit(s[i])) out += s[i]; else if (s[i] === '}') level--; else if (s[i] === '{') level++;
            }
          }
          i--;
        }
      } else if (c === '}' && level > 0) level--;
    }
    return out;
  }

  // The letters of a text, where {\'e} is one and braces are none: how many
  // there are, or the index after the first n.
  function letters(s, n) {
    let count = 0, level = 0, i = 0;
    while (i < s.length && count < n) {
      const c = s[i++];
      if (c === '{') { level++; if (level === 1 && s[i] === '\\') { i = pastSpecial(s, i - 1); level = 0; count++; } }
      else if (c === '}') { if (level > 0) level--; } else count++;
    }
    return { count, at: i, level };
  }

  function width(s) {
    let sum = 0, level = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === '{') {
        level++;
        if (level === 1 && s[i + 1] === '\\') {
          i++;
          while (i < s.length && level > 0) {
            const x = ++i;
            while (alpha(s[i])) i++;
            if (i < s.length && i === x) i++;
            else { const name = s.slice(x, i); if (FOREIGN.has(name)) sum += { ss: 500, ae: 722, oe: 778, AE: 903, OE: 1014 }[name] || widthOf(name[0]); }
            while (white(s[i])) i++;
            for (; i < s.length && level > 0 && s[i] !== '\\'; i++) { if (s[i] === '}') level--; else if (s[i] === '{') level++; else sum += widthOf(s[i]); }
          }
          i--;
        } else sum += 500;
      } else if (c === '}') { if (level > 0) level--; sum += 500; } else sum += widthOf(c);
    }
    return sum;
  }

  // ── Names ──
  const namesIn = new Map();
  function names(list) {
    let out = namesIn.get(list);
    if (out) return out;
    out = [];
    let level = 0, from = 0;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (c === '{') level++; else if (c === '}') { if (level > 0) level--; }
      else if (level === 0 && white(c) && /^and\s/i.test(list.substr(i + 1, 4))) { out.push(list.slice(from, i)); from = i + 4; i += 3; }
    }
    out.push(list.slice(from));
    if (namesIn.size > 400) namesIn.clear();
    namesIn.set(list, out);
    return out;
  }

  // Does the token begin in lower case ("van", "{\'e}lan")?
  function isVon(t) {
    for (let i = 0; i < t.length;) {
      if (UPPER.test(t[i])) return false;
      if (LOWER.test(t[i])) return true;
      if (t[i] !== '{') { i++; continue; }
      if (t[i + 1] === '\\') {
        const name = /^[A-Za-z]*/.exec(t.slice(i + 2))[0];
        if (FOREIGN.has(name)) return LOWER.test(name[0]);
        const rest = /[A-Za-z]/.exec(t.slice(i + 2 + name.length, pastSpecial(t, i)));
        return !!rest && LOWER.test(rest[0]);
      }
      i = pastSpecial(t, i);
    }
    return false;
  }

  function partsOf(name) {
    const s = name.trim().replace(/[\s,]+$/, '');
    const tok = [], sep = [], commas = [];
    let starting = true;
    for (let i = 0; i < s.length;) {
      const c = s[i];
      if (c === ',') { if (commas.length < 2) { commas.push(tok.length); sep[tok.length] = ','; } starting = true; i++; }
      else if (white(c)) { if (!starting) sep[tok.length] = ' '; starting = true; i++; }
      else if (c === '~' || c === '-') { if (!starting) sep[tok.length] = c; starting = true; i++; }
      else if (c === '}') i++;
      else {
        if (starting) tok.push('');
        starting = false;
        const j = c === '{' ? pastSpecial(s, i) : i + 1;
        tok[tok.length - 1] += s.slice(i, j); i = j;
      }
    }
    const n = tok.length, p = { tok, sep };
    let von = 0, vonEnd, first, firstEnd, last, jr;
    const lastOf = () => { vonEnd = last - 1; while (vonEnd > von && !isVon(tok[vonEnd - 1])) vonEnd--; if (vonEnd < von) vonEnd = von; };
    if (!commas.length) {
      first = 0; last = jr = n;
      while (von < last - 1 && !isVon(tok[von])) von++;
      if (von < last - 1) lastOf();
      else { while (von > 0 && sep[von] === '-') von--; vonEnd = von; }
      firstEnd = von;
    } else {
      last = commas[0]; jr = commas.length > 1 ? commas[1] : last;
      first = jr; firstEnd = n;
      lastOf();
    }
    p.f = [first, firstEnd]; p.v = [von, vonEnd]; p.l = [vonEnd, last]; p.j = [last, jr];
    return p;
  }

  // At least n characters; BibTeX counts the braces here.
  function enough(s, n) {
    let level = 0, count = 0;
    for (let i = 0; i < s.length && count < n; count++) {
      const c = s[i++];
      if (c === '{') { level++; if (level === 1 && s[i] === '\\') { i = pastSpecial(s, i - 1); level = 0; } }
      else if (c === '}') level--;
    }
    return count >= n;
  }

  const layouts = new Map(); // "{ff~}{vv~}{ll}" → its pieces
  function layoutOf(f) {
    let out = layouts.get(f);
    if (out) return out;
    out = [];
    for (let i = 0; i < f.length;) {
      if (f[i] === '}') { i++; continue; }
      if (f[i] !== '{') { out.push(f[i++]); continue; }
      const end = pastSpecial(f, i), s = f.slice(i + 1, end - 1);
      i = end;
      let level = 0, at = -1;
      for (let k = 0; k < s.length && at < 0; k++) { if (s[k] === '{') level++; else if (s[k] === '}') level--; else if (!level && /[A-Za-z]/.test(s[k])) at = k; }
      if (at < 0) { out.push({ before: s }); continue; }
      const which = s[at].toLowerCase(), full = (s[at + 1] || '').toLowerCase() === which;
      let k = at + (full ? 2 : 1), between = null;
      if (s[k] === '{') { const e = pastSpecial(s, k); between = s.slice(k + 1, e - 1); k = e; }
      out.push({ before: s.slice(0, at), which, full, between, after: s.slice(k) });
    }
    layouts.set(f, out);
    return out;
  }

  function initial(t) {
    for (let i = 0; i < t.length; i++) {
      if (alpha(t[i])) return String.fromCodePoint(t.codePointAt(i));
      if (t[i] === '{' && t[i + 1] === '\\') return t.slice(i, pastSpecial(t, i));
    }
    return '';
  }

  function formatName(list, n, f) {
    const all = names(list);
    if (n < 1 || n > all.length) return '';
    const p = partsOf(all[n - 1]);
    let out = '';
    for (const x of layoutOf(f)) {
      if (typeof x === 'string') { out += x; continue; }
      let s = x.before;
      if (x.which) {
        const part = p[x.which];
        if (!part || part[0] >= part[1]) continue;
        for (let k = part[0]; k < part[1];) {
          s += x.full ? p.tok[k] : initial(p.tok[k]);
          if (++k >= part[1]) break;
          if (x.between !== null) { s += x.between; continue; }
          if (!x.full) s += '.';
          const c = p.sep[k];
          s += c === '-' || c === '~' ? c : k === part[1] - 1 || !enough(s, 3) ? '~' : ' ';
        }
        s += x.after;
      }
      // A tie at the end is one only after something short, or when doubled.
      if (s.endsWith('~')) { s = s.slice(0, -1); if (!s.endsWith('~')) s += enough(s, 3) ? ' ' : '~'; }
      out += s;
    }
    return out;
  }

  // ── The style ──
  function tokens(text) {
    const out = [];
    const re = /%[^\n]*|\s+|"([^"\n]*)"|#([+-]?\d+)|'([^\s"#%'(){}]+)|([{}])|([^\s"#%'{}]+)|[^]/g;
    for (let m; (m = re.exec(text));) {
      if (m[1] !== undefined) out.push({ text: m[1] });
      else if (m[2] !== undefined) out.push({ number: +m[2] });
      else if (m[3] !== undefined) out.push({ quote: m[3].toLowerCase() });
      else if (m[4]) out.push(m[4]);
      else if (m[5]) out.push({ name: m[5].toLowerCase() });
    }
    return out;
  }

  // ── The database ──
  function readBib(text, bst, cites, all, warn) {
    const { fields, macros, types } = bst;
    const list = [], at = new Map(); // the entries wanted, and by key in lower case
    const add = (key, parent) => {
      const k = lower(key);
      let e = at.get(k);
      if (!e) { e = { key, fields: Object.create(null), type: null, asked: !parent, children: 0, strings: Object.create(null), numbers: Object.create(null) }; at.set(k, e); list.push(e); }
      return e;
    };
    for (const k of cites) add(k, false);
    let preamble = '', i = 0;
    const n = text.length;
    const space = () => { while (i < n && white(text[i])) i++; };
    const word = /[^\s"#%'(),={}]*/y, mark = /[{}"]/g;
    const ident = () => { word.lastIndex = i; const w = word.exec(text)[0]; i += w.length; return lower(w); };
    // {…}, "…", a number or a @string's name, joined by #; null: an error.
    const value = () => {
      let v = '';
      for (;;) {
        space();
        const c = text[i];
        if (c === '{' || c === '"') {
          const x = ++i;
          let level = 0;
          for (;; i++) {
            mark.lastIndex = i;
            const at = mark.exec(text), d = at && at[0];
            i = at ? at.index : n;
            if (!at) break;
            if (d === '{') level++;
            else if (d === '}') { if (level === 0) { if (c === '{') break; return null; } level--; }
            else if (d === '"' && c === '"' && level === 0) break;
          }
          if (i >= n) return null;
          v += text.slice(x, i++);
        } else if (c !== undefined && digit(c)) { const x = i; while (digit(text[i])) i++; v += text.slice(x, i); }
        else {
          const name = ident();
          if (!name) return null;
          if (name in macros) v += macros[name]; else warn(`string name "${name}" is undefined`);
        }
        space();
        if (text[i] !== '#') return v.replace(/\s+/g, ' ').trim();
        i++;
      }
    };
    while ((i = text.indexOf('@', i)) >= 0) {
      i++; space();
      const type = ident();
      if (type === 'comment' || !type) continue;
      space();
      const open = text[i];
      if (open !== '{' && open !== '(') { warn(`@${type}: a { or ( is missing`); continue; }
      const close = open === '{' ? '}' : ')';
      i++; space();
      if (type === 'preamble') { const v = value(); if (v !== null) { preamble += v; space(); if (text[i] === close) i++; } continue; }
      if (type === 'string') {
        const name = ident(); space();
        if (text[i] !== '=') { warn('@string without ='); continue; }
        i++;
        const v = value();
        if (v !== null && name) macros[name] = v;
        space(); if (text[i] === close) i++;
        continue;
      }
      const x = i;
      while (i < n && text[i] !== ',' && !white(text[i]) && !(open === '{' && text[i] === '}')) i++;
      const key = text.slice(x, i);
      const known = at.get(lower(key));
      let e = known || (all ? add(key, false) : null);
      if (e && e.type !== null) { warn(`repeated entry ${key}`); e = null; }
      if (e) { e.type = types.has(type) ? type : ''; if (!e.type) warn(`entry type for "${key}" isn't style-file defined`); }
      const skip = !e;
      if (skip) e = { fields: Object.create(null) };
      for (;;) {
        space();
        if (text[i] === close) { i++; break; }
        if (text[i] !== ',') { if (!skip) warn(`I was expecting a , or a ${close} in ${key}`); break; }
        i++; space();
        if (text[i] === close) { i++; break; }
        const name = ident(); space();
        if (!name || text[i] !== '=') { if (!skip) warn(`I was expecting an = in ${key}`); break; }
        i++;
        const v = value();
        if (v === null) { if (!skip) warn(`a field of ${key} does not end`); break; }
        if (skip || !fields.has(name) || name in e.fields) continue;
        e.fields[name] = v;
        if (name === 'crossref') {
          const had = at.has(lower(v)), p = add(v, true);
          p.children++; e.parent = p;
          if (had) e.fields[name] = p.key;
        }
      }
    }
    // What a child lacks its parent has.
    for (const e of list) if (e.parent && e.parent.type !== null) for (const f in e.parent.fields) if (!(f in e.fields)) e.fields[f] = e.parent.fields[f];
    const kept = list.filter(e => {
      if (e.type === null) { if (e.asked) warn(`I didn't find a database entry for "${e.key}"`); return false; }
      return e.asked || e.children >= 2;
    });
    const stays = new Set(kept);
    for (const e of kept) if (e.parent && !stays.has(e.parent)) delete e.fields.crossref;
    return { entries: kept, preamble };
  }

  // ── The program ──
  function bibtex(style, bib, cites, { all = false } = {}) {
    const warnings = [], warn = (w) => { if (warnings.length < 200) warnings.push(w); };
    const toks = tokens(String(style));
    const fns = new Map(), fields = new Set(['crossref']), macros = Object.create(null), types = new Set();
    const strings = Object.create(null), numbers = Object.create(null);
    const stack = [];
    let entry = null, entries = [], preamble = '', steps = 0;
    const out = [];
    const MISSING = { missing: true };

    const pop = () => { if (!stack.length) { warn('you can\'t pop an empty literal stack'); return MISSING; } return stack.pop(); };
    const text = () => { const v = pop(); if (typeof v === 'string') return v; if (v !== MISSING) warn('a string was expected'); return ''; };
    const int = () => { const v = pop(); return typeof v === 'number' ? v : (warn('an integer was expected'), 0); };
    const run = (f) => { if (++steps > STEPS) throw new Error('the bibliography style does not end'); f(); };
    const call = (v) => { if (typeof v === 'function') run(v); else warn('a function was expected'); };
    const push = (v) => { stack.push(v); };
    const words = {
      '>': () => { const b = int(), a = int(); push(a > b ? 1 : 0); },
      '<': () => { const b = int(), a = int(); push(a < b ? 1 : 0); },
      '=': () => { const b = pop(), a = pop(); push(a === b && a !== MISSING ? 1 : 0); },
      '+': () => { const b = int(), a = int(); push(a + b); },
      '-': () => { const b = int(), a = int(); push(a - b); },
      '*': () => { const b = text(), a = text(); push(a + b); },
      ':=': () => { const to = pop(), v = pop(); if (to && to.set) to.set(v); else warn('you can\'t assign to that'); },
      'add.period$': () => { const s = text(), c = s.replace(/\}+$/, '').slice(-1); push(!s || /[.?!]/.test(c) ? s : s + '.'); },
      'call.type$': () => { const f = fns.get(entry.type || 'default.type') || fns.get('default.type'); if (f) run(f); },
      'change.case$': () => { const how = text().toLowerCase(), s = text(); push(/^[tlu]$/.test(how) ? changeCase(s, how) : s); },
      'chr.to.int$': () => { push(text().charCodeAt(0) || 0); },
      'cite$': () => { push(entry.key); },
      'duplicate$': () => { const v = pop(); push(v); push(v); },
      'empty$': () => { const v = pop(); push(v === MISSING || (typeof v === 'string' && !v.trim()) ? 1 : 0); },
      'format.name$': () => { const f = text(), n = int(), s = text(); push(formatName(s, n, f)); },
      'if$': () => { const no = pop(), yes = pop(); call(int() > 0 ? yes : no); },
      'int.to.chr$': () => { push(String.fromCharCode(int())); },
      'int.to.str$': () => { push(String(int())); },
      'missing$': () => { push(pop() === MISSING ? 1 : 0); },
      'newline$': () => { out.push('\n'); },
      'num.names$': () => { const s = text(); push(s ? names(s).length : 0); },
      'pop$': () => { pop(); },
      'preamble$': () => { push(preamble); },
      'purify$': () => { push(purify(text())); },
      'quote$': () => { push('"'); },
      'skip$': () => {},
      'stack$': () => { stack.length = 0; },
      'substring$': () => {
        const len = int(), at = int(), s = text(), n = s.length;
        if (len <= 0 || at === 0 || at > n || at < -n) push('');
        else if (at > 0) push(s.substr(at - 1, len));
        else { const end = n + at + 1; push(s.slice(Math.max(0, end - len), end)); }
      },
      'swap$': () => { const b = pop(), a = pop(); push(b); push(a); },
      'text.length$': () => { push(letters(text(), Infinity).count); },
      'text.prefix$': () => { const n = int(), s = text(); if (n <= 0) { push(''); return; } const x = letters(s, n); push(s.slice(0, x.at) + '}'.repeat(x.level)); },
      'top$': () => { warn(String(pop())); },
      'type$': () => { push(entry.type); },
      'warning$': () => { warn(text()); },
      'while$': () => { const body = pop(), test = pop(); for (;;) { call(test); if (int() <= 0) break; call(body); } },
      'width$': () => { push(width(text())); },
      'write$': () => { out.push(text()); },
    };
    for (const name in words) fns.set(name, words[name]);
    const variable = (name, get, set) => { get.set = set; fns.set(name, get); };
    const number = (name, box) => { variable(name, () => push(box()[name] || 0), v => { box()[name] = typeof v === 'number' ? v : 0; }); };
    const string = (name, box, max) => { variable(name, () => push(box()[name] || ''), v => { box()[name] = typeof v === 'string' ? v.slice(0, max) : ''; }); };
    const ownStrings = () => entry.strings, ownNumbers = () => entry.numbers;
    string('sort.key$', ownStrings, ENTRY_MAX);
    fns.set('entry.max$', () => push(ENTRY_MAX)); fns.set('global.max$', () => push(GLOBAL_MAX));
    const field = (name) => { fields.add(name); fns.set(name, () => { const v = entry.fields[name]; push(v === undefined ? MISSING : v); }); };
    field('crossref');

    let p = 0;
    const group = () => { const list = []; if (toks[p] !== '{') return list; for (p++; p < toks.length && toks[p] !== '}'; p++) if (toks[p].name) list.push(toks[p].name); p++; return list; };
    // From after a "{" to its "}": one function.
    const body = () => {
      const code = [];
      for (; p < toks.length && toks[p] !== '}'; p++) {
        const t = toks[p];
        if (t === '{') { p++; const f = body(); code.push(() => { stack.push(f); }); }
        else if (t.text !== undefined) code.push(() => { stack.push(t.text); });
        else if (t.number !== undefined) code.push(() => { stack.push(t.number); });
        else {
          const name = t.name || t.quote, f = fns.get(name);
          if (!f) { warn(`${name} is an unknown function`); continue; }
          code.push(t.quote ? () => { stack.push(f); } : f);
        }
      }
      if (code.length === 1) return code[0].set ? () => code[0]() : code[0];
      return () => { if ((steps += code.length) > STEPS) throw new Error('the bibliography style does not end'); for (let i = 0; i < code.length; i++) code[i](); };
    };
    const one = () => { const f = fns.get(group()[0]); return f || (() => {}); };
    while (p < toks.length) {
      const t = toks[p++], command = t.name;
      if (command === 'entry') { group().forEach(field); group().forEach(x => number(x, ownNumbers)); group().forEach(x => string(x, ownStrings, ENTRY_MAX)); }
      else if (command === 'integers') group().forEach(x => number(x, () => numbers));
      else if (command === 'strings') group().forEach(x => string(x, () => strings, GLOBAL_MAX));
      else if (command === 'function') { const name = group()[0]; if (toks[p] === '{') { p++; const f = body(); p++; fns.set(name, f); types.add(name); } }
      else if (command === 'macro') { const name = group()[0]; if (toks[p] === '{') { p++; if (toks[p].text !== undefined) macros[name] = toks[p].text; while (p < toks.length && toks[p] !== '}') p++; p++; } }
      else if (command === 'read') { const db = readBib(String(bib), { fields, macros, types }, cites, all, warn); entries = db.entries; preamble = db.preamble; }
      else if (command === 'execute') run(one());
      else if (command === 'iterate' || command === 'reverse') {
        const f = one();
        for (const e of command === 'reverse' ? entries.slice().reverse() : entries) { entry = e; run(f); if (stack.length) { stack.length = 0; warn(`the literal stack isn't empty for entry ${e.key}`); } }
        entry = null;
      } else if (command === 'sort') {
        const key = (e) => e.strings['sort.key$'] || '';
        entries.sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
      }
    }
    return { bbl: out.join(''), warnings };
  }

  // An editor asks for the same list again with every key that is pressed.
  let last = null;
  hx.bibtex = (style, bib, cites, { all = false } = {}) => {
    const id = cites.join('\n');
    if (last && last.all === all && last.id === id && last.style === style && last.bib === bib) return last.made;
    const made = bibtex(style, bib, cites, { all });
    last = { all, id, style, bib, made };
    return made;
  };
})();
