// What a class prints around the text: the running heads, the page numbers,
// and the notice of the conference on the first page.
//
// hx.runningOf(source, at) → {
//   y        the baseline of the heads, in TeX points from the top of the page
//   font     [size, line, style] of the heads
//   rule     [thickness, distance below the baseline] of the line under them
//   first, odd, even   { head: [left, middle, right], foot: [left, middle, right] },
//            as HTML; <i data-page></i> stands for the page number and
//            <i data-mark="1"></i>, "2" for the section and subsection
//   low      a notice at the foot of the first column, below its footnotes:
//            { html, rule: 'full' | 'short' | '', extra: how far below the text }
//   notes    notices among the footnotes of page 1
// }
// at: { venue, pre, options, styles, has, at, style(name) }, from pageSetup().
(function () {
  'use strict';

  const PAGE = '<i data-page></i>', NONE = ['', '', ''];
  const nth = (n) => n + (/1[1-3]$/.test(n) ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th');
  const TIMES = { neurips: 1986, icml: 1983, aistats: 1997, uai: 1984, corl: 2016 }; // the year before the first
  const WHERE = {
    neurips: {}, icml: { 2024: ['Vienna, Austria', 235], 2025: ['Vancouver, Canada', 267], 2026: ['Seoul, South Korea', 306] },
    aistats: { 2024: ['Valencia, Spain', 238], 2025: ['Mai Khao, Thailand', 258], 2026: ['Tangier, Morocco', 300] },
    corl: { 2023: ['Atlanta, USA'], 2024: ['Munich, Germany'], 2025: ['Seoul, Korea'] },
  };

  function runningOf(source, { venue, pre, options, styles, zh, at, style }) {
    const m = hx.mask(source);
    // The arguments of the last \name in the source: [optional, first, second, …].
    const args = (name, count = 1, text = source, masked = m) => {
      let got = null;
      for (const x of masked.matchAll(new RegExp('\\\\' + name + '(?![a-zA-Z@])\\s*\\*?', 'g'))) {
        if (/\\(?:def|let|newcommand|renewcommand|providecommand)\*?\s*\{?\s*$/.test(masked.slice(Math.max(0, x.index - 24), x.index))) continue;
        let i = x.index + x[0].length;
        const out = [null];
        const skip = () => { while (/\s/.test(masked[i] || '')) i++; };
        const take = (open, close) => {
          skip();
          if (masked[i] !== open) return null;
          for (let k = i, d = 0; k < masked.length; k++) {
            if (masked[k] === '\\') { k++; continue; }
            if (masked[k] === '{') d++; else if (masked[k] === '}') d--;
            if (masked[k] === close && d === 0) { const t = text.slice(i + 1, k); i = k + 1; return t; }
          }
          return null;
        };
        out[0] = take('[', ']');
        for (let k = 0; k < count; k++) { const g = take('{', '}'); if (g === null) break; out.push(g); }
        if (out.length > 1 || count === 0) got = out;
      }
      return got;
    };
    const defined = (name) => { const x = new RegExp('\\\\(?:def\\s*\\\\' + name + '|(?:re)?newcommand\\*?\\s*\\{?\\s*\\\\' + name + '\\s*\\}?)\\s*\\{([^{}]*(?:\\{[^{}]*\\}[^{}]*)*)\\}').exec(m); return x ? source.slice(x.index + x[0].length - 1 - x[1].length, x.index + x[0].length - 1) : null; };
    const defs = pre.replace(/\\documentclass[^{}]*\{[^{}]*\}|\\usepackage\s*(?:\[[^\]]*\])?\s*\{[^{}]*\}/g, '');
    const html = (tex) => {
      const t = String(tex || '').replace(/(^|[^\\])%[^\n]*\n?/g, '$1').replace(/\\(?:thanks|footnote|footnotemark|footnotetext)\s*(?:\[[^\]]*\])?\s*(?:\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\})?/g, '').replace(/\\\\(?:\s*\[[^\]]*\])?|\\(?:newline|linebreak)(?![a-zA-Z])/g, ' ').replace(/\s+/g, ' ').trim();
      if (!t) return '';
      if (!/[\\${}~`'"-]/.test(t)) return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      try { return hx.inlineIn(defs, t.replace(/\\thepage(?![a-zA-Z])/g, 'HXPAGE').replace(/\\leftmark(?![a-zA-Z])/g, 'HXMARKA').replace(/\\rightmark(?![a-zA-Z])/g, 'HXMARKB')).replace(/HXPAGE/g, PAGE).replace(/HXMARKA/g, '<i data-mark="1"></i>').replace(/HXMARKB/g, '<i data-mark="2"></i>'); } catch { return ''; }
    };
    const name = (re) => (styles.find(s => re.test(s.name)) || { name: '', options: '' });
    const pkg = name({ neurips: /^(?:neurips|nips)/i, icml: /^icml/i, iclr: /^iclr/i, colm: /^colm/i, corl: /^corl/i, tmlr: /^tmlr/i, aistats: /^aistats/i, jmlr: /^jmlr/i }[venue] || /^$/);
    const opts = (pkg.options || '').split(',').map(o => o.trim()), on = (o) => opts.includes(o) || options.includes(o);
    const file = (pkg.name && style && style(pkg.name)) || '';
    const year = +(/20\d\d/.exec(pkg.name || '') || /\\@(?:neuripsyear|conferenceyear)\}\s*\{?(20\d\d)/.exec(file)?.slice(1) || [0])[0];
    // A string of the style file itself, when the paper brings one.
    const own = (re) => { const x = re.exec(file); return x && !/\\@|\\if/.test(x[1]) ? x[1].replace(/\s+/g, ' ').trim() : ''; };
    const [place, volume] = (WHERE[venue] || {})[year] || [];
    const count = year ? nth(year - TIMES[venue]) : '';

    const size = at.size[0], both = (head, foot) => ({ head, foot });
    const number = at.foot > 0 ? ['', PAGE, ''] : NONE;
    const out = { y: 0, font: [size, at.size[1], ''], rule: null, first: both(NONE, number), odd: both(NONE, number), even: both(NONE, number), low: null, notes: [], numberFont: [size, at.size[1], ''] };
    const all = (head, foot) => { out.odd = both(head, foot || out.odd.foot); out.even = both(head, foot || out.even.foot); };
    // From the baseline of the head to the first of the text.
    const above = (d) => { out.y = at.at[1] + Math.max(10, size) - d; };
    const title = () => { const t = args('title') || args('aistatstitle') || args('icmltitle'); return t ? html(t[0] && venue !== 'aistats' ? t[0] : t[1]) : ''; };
    const list = (names) => (names.length < 3 ? names.join(' and ') : `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`);
    let fancy = false;

    if (venue === 'iclr' || venue === 'colm') {
      const V = venue.toUpperCase(), done = venue === 'iclr' ? /\\iclrfinalcopy(?![a-zA-Z])/.test(m) : on('final');
      const t = venue === 'colm' && on('preprint') ? 'Preprint. Under review.' : `${done ? 'Published' : 'Under review'} as a conference paper at ${V} ${year || ''}`.trim();
      const heads = [...file.matchAll(/\\lhead\{([^{}]*)\}/g)].map(x => x[1]);
      const line = [html(heads.find(h => (/^Published|^Accepted|^To appear/i.test(h) ? 'done' : /^Preprint/i.test(h) ? 'pre' : 'review') === (/^Preprint/.test(t) ? 'pre' : done ? 'done' : 'review')) || t), '', ''];
      all(line);
      out.first = both(line, number);
      out.rule = [venue === 'colm' ? 1.5 : 0.4, 3.6];
      above(56.7);
      fancy = true;
    } else if (venue === 'tmlr') {
      const month = defined('month') || 'MM', when = `${month}/${defined('year') || 'YYYY'}`;
      const line = [on('preprint') ? '' : on('accepted') ? `Published in Transactions on Machine Learning Research (${when})` : 'Under review as submission to TMLR', '', ''];
      all(line);
      out.first = both(line, number);
      out.rule = [0.4, 3.6];
      above(56.7);
      fancy = true;
    } else if (venue === 'neurips' || venue === 'corl') {
      const N = venue === 'neurips', C = N ? 'Conference on Neural Information Processing Systems' : 'Conference on Robot Learning', ab = N ? 'NeurIPS' : 'CoRL';
      const final = on('final') || on('neuripsfinal');
      const shop = args('workshoptitle'), track = on('position') ? ' Position Paper Track' : on('dandb') || on('datasets') ? ' Track on Datasets and Benchmarks' : on('creativeai') ? ' Creative AI Track' : '';
      if (on('preprint')) out.low = N ? own(/\\if@preprint\s*\\newcommand\{\\@noticestring\}\{%?\s*([^\\{}%]*)/) || (year && year < 2025 ? 'Preprint. Under review.' : 'Preprint.') : '';
      else if (final) {
        const dot = /\(NeurIPS \\@neuripsyear\)(\.?) Workshop/.exec(file);
        out.low = N ? `${count} ${C} (${ab} ${year})${/workshop/.test(opts.join()) || shop ? `${dot ? dot[1] : ''} Workshop: ${html(shop ? shop[1] : '')}.` : track + '.'}` : `${count} ${C} (${ab} ${year})${place ? ', ' + place : ''}.`;
      } else if (year) out.low = `Submitted to ${N ? '' : 'the '}${count} ${C} (${ab} ${year}). Do not distribute.`;
      if (out.low) out.low = { html: out.low, rule: '', extra: 22 };
      out.first = both(NONE, NONE);
    } else if (venue === 'icml') {
      const t = args('icmltitlerunning'), line = ['', t ? html(t[1]) : title(), ''];
      const done = on('accepted');
      all(line);
      out.font = [9, 10, 'b'];
      out.rule = [1, 3];
      above(23);
      const said = own(/\\newcommand\{\\ICML@appearing\}\{((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\}/);
      if (on('preprint')) out.notes.push(`<em>Preprint. ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}.</em>`);
      else out.notes.push(done ? (said && html(said.replace(/\$?\\mathit\s*\{(\d+)\}\s*\^\s*\{(\w+)\}\$?/, '$1\\textsuperscript{$2}'))) || `<em>Proceedings of the ${count.replace(/(\d+)(\w+)/, '$1<sup>$2</sup>')} International Conference on Machine Learning</em>, ${place ? place + '. ' : ''}${volume ? `PMLR ${volume}, ` : ''}${year}. Copyright ${year} by the author(s).`
        : own(/\\newcommand\{\\Notice@String\}\{((?:[^{}]|\{[^{}]*\})*)\}/).replace(/\\@/g, '') || 'Preliminary work. Under review by the International Conference on Machine Learning (ICML). Do not distribute.');
      fancy = true;
    } else if (venue === 'aistats') {
      const done = on('accepted'), t = args('runningtitle'), a = args('runningauthor'), who = args('aistatsauthor') || args('author');
      const names = () => html(((who || [])[1] || '').split(/\\(?:And|AND|and)(?![a-zA-Z])/).map(x => x.trim().replace(/\\textsuperscript\s*\{[^{}]*\}|\$[^$]*\$|\\\\[^]*$/g, '').trim()).filter(Boolean).join(', '));
      const review = `Manuscript under review by AISTATS ${year || ''}`.trim();
      out.even.head = ['', done ? (t ? html(t[1]) : title()) : review, ''];
      out.odd.head = ['', done ? (a ? html(a[1]) : names()) : review, ''];
      out.font = [9, 11, 'b'];
      out.rule = [0.5, 3];
      above(28);
      out.first.foot = out.odd.foot = out.even.foot = NONE;
      const extra = own(/\\newcommand\{\\AISTATS@appearing\}\{[^]*?by the author\(s\)\.\s*\\newline\s*((?:[^{}])*?)\}/);
      out.low = done ? `Proceedings of the ${count} International Conference on Artificial Intelligence and Statistics (AISTATS) ${year}${place ? ', ' + place : ''}. ${volume ? `PMLR: Volume ${volume}. ` : ''}Copyright ${year} by the author(s).${extra ? '<br>' + html(extra) : ''}` : `Preliminary work. Under review by AISTATS ${year || ''}. Do not distribute.`;
      out.low = { html: out.low, rule: 'short', extra: 0 };
      fancy = true;
    } else if (venue === 'uai') {
      if (!on('accepted') && year === 0) { const y = /uai(20\d\d)/i.exec(pre); if (y) out.notes.push(`<em>Submitted to the ${nth(+y[1] - TIMES.uai)} Conference on Uncertainty in Artificial Intelligence</em> (UAI ${y[1]}). <strong>To be used for reviewing only</strong>.`); }
    } else if (venue === 'aaai') {
      const y = /aaai(20)?(\d\d)/i.exec(pre), yr = y ? 2000 + +y[2] : 0;
      if (yr && !/\\nocopyright(?![a-zA-Z])/.test(m) && !/\\usepackage\s*\[[^\]]*submission[^\]]*\]\s*\{aaai/.test(pre)) out.notes.push(`Copyright © ${yr}, Association for the Advancement of Artificial Intelligence (www.aaai.org). All rights reserved.`);
    } else if (venue === 'jmlr') {
      const s = args('ShortHeadings', 2), h = args('jmlrheading', 7);
      out.odd.head = ['', s ? html(s[1]) : '', ''];
      out.even.head = ['', s && s[2] ? html(s[2]) : '', ''];
      out.font = [10, 12, 'c'];
      above(54);
      if (h && h.length > 7) {
        const pre_ = on('preprint'), lic = `© ${html(h[2])} ${html(h[7])}.<br>License: CC-BY 4.0, see https://creativecommons.org/licenses/by/4.0/.${pre_ ? '' : ` Attribution requirements are provided at http://jmlr.org/papers/v${html(h[1])}/${html(h[6])}.html.`}`;
        if (!/\\thispagestyle\s*\{plain\}/.test(m)) {
          out.first = both(pre_ ? NONE : [`Journal of Machine Learning Research ${html(h[1])} (${html(h[2])}) ${html(h[3])}`, '', `Submitted ${html(h[4])}; Published ${html(h[5])}`], [lic, '', '']);
          out.first.font = [8, 9.5, ''];
        }
      }
    } else if (venue === 'llncs') {
      out.first = both(NONE, NONE);
      out.odd = both(NONE, NONE);
      out.even = both(NONE, NONE);
      if (options.includes('runningheads') || /\\pagestyle\s*\{headings\}/.test(m)) {
        const t = args('titlerunning'), a = args('authorrunning');
        const names = ((args('author') || [])[1] || '').split(/\\and(?![a-zA-Z])|,/).map(n => html(n.replace(/\\(?:inst|orcidID|thanks|email)\s*\{[^{}]*\}/g, ''))).filter(Boolean);
        const short = (n) => { const w = n.replace(/<[^>]*>/g, '').trim().split(/\s+/); return w.length > 1 ? `${w.slice(0, -1).map(x => x[0] + '.').join(' ')} ${w[w.length - 1]}` : n; };
        const T = t ? html(t[1]) : title(), GAP = '<span style="display:inline-block;width:3em"></span>';
        out.even.head = [PAGE + GAP + (a ? html(a[1]) : names.length > 2 ? `${short(names[0])} et al.` : names.map(short).join(' and ')), '', ''];
        // A longer title does not fit into the line, and llncs says so.
        out.odd.head = ['', '', (T.replace(/<[^>]*>/g, '').length > 78 ? 'Title Suppressed Due to Excessive Length' : T) + GAP + PAGE];
        out.font = [9, 11, ''];
        above(26);
      }
    } else if (/^ieee(?:journal|cs)$/.test(venue)) {
      const k = args('markboth', 2), left = k ? html(k[1]) : '', right = k && k[2] ? html(k[2]) : '';
      const two = options.includes('twoside'), up = (t) => (t ? `<span style="text-transform:uppercase">${t}</span>` : '');
      out.first = both([up(left), '', PAGE], NONE);
      out.odd = both([up(two ? right : left), '', PAGE], NONE);
      out.even = two ? both([PAGE, '', up(left)], NONE) : out.odd;
      out.font = [7, 9, venue === 'ieeecs' ? 's' : ''];
      above(18.3);
    } else if (venue === 'acm') {
      const conf = args('acmConference', 3), plain = options.includes('nonacm');
      const journal = options.find(o => /^(?:acmsmall|acmlarge|acmtog|acmsmall-draft)$/.test(o)) || (!options.some(o => /^(?:sig|manuscript|acm)/.test(o)));
      const where = plain || journal ? '' : conf ? [conf[0] || conf[1], conf[2], conf[3]].map(html).filter(Boolean).join(', ') : 'Conference’17, July 2017, Washington, DC, USA';
      const people = [];
      for (const x of m.matchAll(/\\author(?![a-zA-Z])\s*(?:\[[^\]]*\])?\s*\{/g)) { const g = /^[^{}]*(?:\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}[^{}]*)*/.exec(m.slice(x.index + x[0].length)); if (g) people.push(html(source.substr(x.index + x[0].length, g[0].length))); }
      const short = defined('shortauthors'), who = short !== null ? html(short) : list(people), folio = /printfolios\s*=\s*true/.test(m);
      const T = title();
      out.odd = both([T, '', where], out.odd.foot);
      out.even = both([where, '', who], out.even.foot);
      if (folio) { out.first = both(NONE, ['', PAGE, '']); out.odd.foot = out.even.foot = out.first.foot; }
      out.font = [7, 8, 's'];
      out.sans = 'biolinum';
      above(26.4);
      const rights = (args('setcopyright') || [])[1] || 'acmlicensed';
      if (!plain && conf && !journal) {
        const cy = html((args('copyrightyear') || args('acmYear') || [])[1] || (/20\d\d/.exec(conf[2] || '') || [''])[0]), isbn = html((args('acmISBN') || [0, ''])[1]), doi = html((args('acmDOI') || [0, ''])[1]).trim();
        const holder = 'Copyright held by the owner/author(s).', lines = [];
        const permit = 'Permission to make digital or hard copies of all or part of this work for personal or classroom use is granted without fee provided that copies are not made or distributed for profit or commercial advantage and that copies bear this notice and the full citation on the first page. ';
        const end = 'To copy otherwise, or republish, to post on servers or to redistribute to lists, requires prior specific permission and/or a fee. Request permissions from permissions@acm.org.';
        if (/^(?:acmcopyright|acmlicensed)$/.test(rights)) lines.push(permit + `Copyrights for components of this work owned by others than ${rights === 'acmcopyright' ? 'ACM' : 'the author(s)'} must be honored. Abstracting with credit is permitted. ` + end);
        else if (rights === 'rightsretained') lines.push(permit + 'Copyrights for third-party components of this work must be honored. For all other uses, contact the owner/author(s).');
        else if (rights === 'cc') lines.push('This work is licensed under a Creative Commons Attribution 4.0 International License.');
        if (rights !== 'none') {
          lines.push(`<em>${[conf[0] || conf[1], conf[3]].map(html).filter(Boolean).join(', ')}</em>`);
          lines.push(`© ${cy} ${rights === 'acmcopyright' ? 'Association for Computing Machinery.' : holder}${rights === 'acmlicensed' ? ' Publication rights licensed to ACM.' : ''}`);
          if (isbn) lines.push(/^ACM/.test(isbn) || !/^97/.test(isbn) ? isbn : 'ACM ISBN ' + isbn);
          if (doi) lines.push(doi.startsWith('http') ? doi : 'https://doi.org/' + doi);
        }
        if (lines.length) out.low = { html: lines.join('<br>'), rule: 'full', extra: 0 };
      }
    } else if (!venue || venue === 'interspeech' || venue === 'icassp') {
      fancy = !venue;
      const kind = (/\\pagestyle\s*\{(\w+)\}/.exec(m) || [])[1];
      if (!venue && /^(?:my)?headings$/.test(kind || '')) {
        const k = args('markboth', 2), r = args('markright'), twoside = options.includes('twoside');
        const mark = (n, t) => (kind === 'myheadings' ? html(t || '') : `<i data-mark="${n}" data-case="upper"></i>`);
        const right = `<em>${mark(1, r ? r[1] : k ? k[2] : '')}</em>`;
        out.odd = both([right, '', PAGE], NONE);
        out.even = twoside ? both([PAGE, '', `<em>${mark(1, k && k[1])}</em>`], NONE) : out.odd;
        above(25 + size);
      }
    }

    // fancyhdr, by the paper itself or over what its class prints.
    const loaded = styles.some(s => s.name === 'fancyhdr') || fancy && venue;
    if (loaded && (venue ? fancy : /\\(?:this)?pagestyle\s*\{fancy\}/.test(m))) {
      const cells = { head: { O: [...out.odd.head], E: [...out.even.head] }, foot: { O: [...out.odd.foot], E: [...out.even.foot] } };
      if (!venue) {
        cells.head = { O: ['<em><i data-mark="2" data-case="upper"></i></em>', '', '<em><i data-mark="1" data-case="upper"></i></em>'], E: ['', '', ''] };
        cells.head.E = [...cells.head.O];
        out.rule = [0.4, 0.3 * at.size[1]];
        above(25 + size + 0.3 * at.size[1]);
      }
      let touched = false;
      const re = /\\(?:([lcr])(head|foot)|fancy(head|foot|hf)|headrulewidth\s*\}\s*\{\s*([\d.]+)\s*pt)(?![a-zA-Z])/g;
      for (const x of m.matchAll(re)) {
        if (x[4] !== undefined) { out.rule = +x[4] ? [+x[4], (out.rule || [0, 0.3 * at.size[1]])[1]] : null; touched = true; continue; }
        if (/\\(?:def|newcommand|renewcommand)\*?\s*\{?\s*$/.test(m.slice(Math.max(0, x.index - 20), x.index))) continue;
        const rest = source.slice(x.index + x[0].length), mr = m.slice(x.index + x[0].length);
        const o = /^\s*\[([^\]]*)\]/.exec(mr), g = /^\s*\{((?:[^{}\\]|\\[^]|\{(?:[^{}\\]|\\[^]|\{(?:[^{}\\]|\\[^]|\{[^{}]*\})*\})*\})*)\}/.exec(mr.slice(o ? o[0].length : 0));
        if (!g) continue;
        const from = (o ? o[0].length : 0) + g[0].length - 1 - g[1].length, value = html(rest.slice(from, from + g[1].length));
        const kinds = x[3] === 'hf' ? ['head', 'foot'] : [x[2] || x[3]];
        touched = true;
        for (const k of kinds) {
          if (x[1]) { const i = 'lcr'.indexOf(x[1]); cells[k].O[i] = value; cells[k].E[i] = o ? html(o[1]) : value; continue; }
          const spots = o ? o[1].toUpperCase().split(',') : [''];
          for (const s of spots) for (const side of 'OE') {
            if (/[OE]/.test(s) && !s.includes(side)) continue;
            [0, 1, 2].forEach(i => { if (!/[LCR]/.test(s) || s.includes('LCR'[i])) cells[k][side][i] = value; });
          }
        }
      }
      const two = options.includes('twoside') || venue === 'aistats';
      if (touched || !venue) {
        const same = out.first.head.join() === out.odd.head.join();
        out.odd = both(cells.head.O, cells.foot.O);
        out.even = both(two ? cells.head.E : cells.head.O, two ? cells.foot.E : cells.foot.O);
        // \maketitle makes the first page plain, unless told otherwise.
        if (venue ? same : /\\thispagestyle\s*\{fancy\}/.test(m) || !/\\maketitle/.test(m)) out.first = out.odd;
      }
    }

    // \pagestyle and \thispagestyle{empty}; plain takes the heads away.
    // acl.sty numbers the pages of a submission and of a preprint only.
    const acl = styles.find(s => s.name === 'acl'), bare = acl && !/review|preprint/.test(acl.options);
    const later = (/\\pagestyle\s*\{(\w+)\}/.exec(m) || [])[1] || (bare ? 'empty' : ''), here = (/\\thispagestyle\s*\{(\w+)\}/.exec(m) || [])[1];
    if (later === 'empty') { out.first = out.odd = out.even = both(NONE, NONE); }
    if (later === 'plain' && venue !== 'acm') { const f = ['', PAGE, '']; all(NONE, f); }
    if (here === 'empty') out.first = both(NONE, NONE);
    if (here === 'plain' && !/^(?:iclr|colm|tmlr)$/.test(venue)) out.first = both(NONE, ['', PAGE, '']);
    if (zh && !venue && !styles.some(s => s.name === 'fancyhdr')) { out.rule = null; }
    return out;
  }

  hx.runningOf = runningOf;
})();
