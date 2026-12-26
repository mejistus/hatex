// References: parse BibTeX, fetch it for a DOI or arXiv id, and turn entries
// into the \bibitem lines the site's renderer shows.
//
// Browsers can reach doi.org's content negotiation (which also covers arXiv
// through its 10.48550 DOIs) but not arXiv's own API, so every lookup goes
// through https://doi.org/<doi> asking for application/x-bibtex.
//
// hx.Bib = { parse, format, key, lookup, isLookup }
(function () {
  'use strict';

  // ── BibTeX ──
  function parse(text) {
    const entries = [];
    const re = /@(\w+)\s*\{\s*([^,\s]*)\s*,/g;
    for (let m; (m = re.exec(text));) {
      const fields = {};
      let i = m.index + m[0].length, depth = 1, key = '', value = '', inKey = true, quote = false;
      for (; i < text.length; i++) {
        const c = text[i];
        if (inKey) {
          if (c === '=') { inKey = false; value = ''; continue; }
          if (c === '}' && !key.trim()) { depth--; break; }
          if (c === ',') { key = ''; continue; }
          key += c;
          continue;
        }
        if (c === '{') { depth++; if (depth === 2) continue; }
        else if (c === '}') { depth--; if (depth === 1) continue; if (depth === 0) break; }
        else if (c === '"' && depth === 1) { quote = !quote; continue; }
        else if (c === ',' && depth === 1 && !quote) {
          fields[key.trim().toLowerCase()] = clean(value);
          key = ''; value = ''; inKey = true;
          continue;
        }
        value += c;
      }
      if (!inKey && key.trim()) fields[key.trim().toLowerCase()] = clean(value);
      entries.push({ type: m[1].toLowerCase(), key: m[2], fields });
      re.lastIndex = i;
    }
    return entries;
  }

  // Accents and ligatures as Unicode, before the braces that hold them go.
  const MARKS = { "'": '\u0301', '`': '\u0300', '^': '\u0302', '"': '\u0308', '~': '\u0303', '=': '\u0304', '.': '\u0307', u: '\u0306', v: '\u030c', H: '\u030b', c: '\u0327', r: '\u030a', k: '\u0328', d: '\u0323' };
  const LETTERS = { ss: 'ß', o: 'ø', O: 'Ø', l: 'ł', L: 'Ł', ae: 'æ', AE: 'Æ', oe: 'œ', OE: 'Œ', aa: 'å', AA: 'Å', i: 'i', j: 'j' };
  const unTex = (t) => t
    .replace(/\\([`'^"~=.])\s*(?:\{\s*\\?([a-zA-Z])\s*\}|\\?([a-zA-Z]))/g, (m, a, x, y) => ((x || y) + MARKS[a]).normalize('NFC'))
    .replace(/\\([uvHcrkd])\s*(?:\{\s*\\?([a-zA-Z])\s*\}|\s([a-zA-Z]))/g, (m, a, x, y) => ((x || y) + MARKS[a]).normalize('NFC'))
    .replace(/\\(ss|o|O|l|L|ae|AE|oe|OE|aa|AA|i|j)(?![a-zA-Z])\s?/g, (m, n) => LETTERS[n])
    .replace(/\\(?:url|emph|textit|textbf|texttt|textsc|textrm|text|mathrm|natexlab|href\s*\{[^{}]*\})\s*\{([^{}]*)\}/g, '$1');

  function clean(v) {
    // Formulas keep their braces.
    return String(v).split(/(\$[^$]*\$)/).map((t, i) => (i % 2 ? t : unTex(t).replace(/[{}]/g, ''))).join('').replace(/\s+/g, ' ').trim().replace(/,$/, '');
  }

  // "Ho, Jonathan and Jain, Ajay" → ["Jonathan Ho", "Ajay Jain"]
  function authorList(raw) {
    if (!raw) return [];
    return raw.split(/\s+and\s+/i).map(a => {
      a = a.trim();
      if (a.includes(',')) {
        const [last, first] = a.split(',', 2);
        return `${first.trim()} ${last.trim()}`.trim();
      }
      return a;
    }).filter(Boolean);
  }

  // "Jonathan Ho" → "J. Ho"
  function abbreviate(name) {
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length < 2) return name;
    const last = parts.pop();
    return parts.map(p => (p.length > 1 && !p.endsWith('.') ? p[0] + '.' : p)).join(' ') + ' ' + last;
  }

  function venueOf(e) {
    const f = e.fields;
    const arxiv = arxivIdOf(e);
    const venue = f.booktitle || f.journal || f.journaltitle || f.school || f.institution ||
      (/^arxiv$/i.test(f.publisher || '') ? '' : f.publisher);
    if (venue) return venue;
    return arxiv ? `arXiv:${arxiv}` : (f.howpublished || '');
  }

  function arxivIdOf(e) {
    const f = e.fields;
    if (f.eprint && /^\d{4}\.\d{4,5}/.test(f.eprint)) return f.eprint;
    const doi = f.doi || '';
    const m = /10\.48550\/arxiv\.(.+)$/i.exec(doi);
    if (m) return m[1];
    const url = /arxiv\.org\/(?:abs|pdf)\/([^\s/]+)/i.exec(f.url || '');
    return url ? url[1].replace(/v\d+$/, '') : '';
  }

  // A stable, readable citation key: ho2020denoising
  function key(e) {
    if (e.key && !/^https?:/i.test(e.key) && !/^10\./.test(e.key)) return e.key;
    const first = authorList(e.fields.author)[0] || '';
    const last = (first.split(/\s+/).pop() || 'ref').toLowerCase().replace(/[^a-z]/g, '');
    const year = (e.fields.year || (e.fields.date || '').slice(0, 4) || '').replace(/\D/g, '');
    const word = (e.fields.title || '').split(/\s+/)
      .map(w => w.toLowerCase().replace(/[^a-z]/g, ''))
      .find(w => w.length > 3 && !['the', 'and', 'for', 'with', 'from', 'into', 'this', 'that', 'towards'].includes(w)) || '';
    return `${last}${year}${word}` || 'ref';
  }

  // → "\bibitem{key} J. Ho, A. Jain. Title. In \emph{NeurIPS}, 2020."
  function format(e) {
    const f = e.fields;
    const authors = authorList(f.author).map(abbreviate);
    const people = authors.length > 6
      ? authors.slice(0, 3).join(', ') + ' et al.'
      : authors.join(', ');
    const title = (f.title || 'Untitled').replace(/\.$/, '');
    const venue = venueOf(e);
    const year = (f.year || (f.date || '').slice(0, 4) || '').replace(/\D/g, '');
    // Join with ". " without doubling a period ("et al." already ends with one).
    const bits = [people, title].filter(Boolean).map(x => x.replace(/\.$/, ''));
    let tail = '';
    // "In" for proceedings only: a journal is named as it is, a publisher plainly.
    if (venue) tail = /^arXiv:/i.test(venue) ? venue : f.booktitle ? `In \\emph{${venue}}` :
      (f.journal || f.journaltitle) && venue === (f.journal || f.journaltitle) ? `\\emph{${venue}}` : venue;
    if (tail && year) tail += `, ${year}`;
    else if (year) tail = year;
    return `\\bibitem{${key(e)}} ${bits.join('. ')}${tail ? '. ' + tail : ''}.`;
  }

  // An entry of a document's list, as BibTeX's own styles write it: all the
  // authors, a title in lower case but for what stands in braces, and where
  // it appeared. abbrv and its like shorten the first names.
  function entry(e, style) {
    const f = e.fields, all = (v) => (v || '').replace(/\s+/g, ' ').trim();
    const short = /abbrv|^ieee(?:tr|bib)?$|IEEEtran|splncs|siam|^acm/i.test(style || '');
    const list = authorList(all(f.author || f.editor)).map(a => (short ? abbreviate(a) : a));
    const others = /^others$/i.test(list[list.length - 1] || '') && list.pop();
    const people = others ? `${list.join(', ')}${list.length > 1 ? ',' : ''} et al` : list.length < 3 ? list.join(' and ') : `${list.slice(0, -1).join(', ')}, and ${list[list.length - 1]}`;
    const book = /^(?:book|proceedings|phdthesis|manual)$/i.test(e.type || '');
    const raw = all(f.title || 'Untitled').replace(/\.$/, '');
    const title = book ? `\\emph{${raw}}` : lower(raw);
    const year = (f.year || (f.date || '').slice(0, 4) || '').replace(/\D/g, ''), when = year ? `, ${year}` : '';
    const pages = all(f.pages).replace(/\s*[-–—]+\s*/g, '–'), arxiv = arxivIdOf(e);
    const pp = pages ? (/–|,/.test(pages) ? 'pages ' : 'page ') + pages : '';
    const journal = all(f.journal || f.journaltitle);
    let where;
    if (all(f.booktitle)) where = `In \\emph{${all(f.booktitle)}}${pp ? ', ' + pp : ''}${all(f.publisher) && !/^arxiv$/i.test(f.publisher) ? `. ${all(f.publisher).replace(/\.$/, '')}` : ''}${when}`;
    else if (journal) {
      const at = `${all(f.volume)}${f.number && !/arxiv/i.test(journal) ? `(${all(f.number)})` : ''}`;
      where = `\\emph{${journal}}${at ? ', ' + at : ''}${pages ? (at ? ':' + pages : ', ' + pp) : ''}${when}`;
    } else {
      const who = all(f.school || f.institution || (/^arxiv$/i.test(f.publisher || '') ? '' : f.publisher) || (arxiv ? `arXiv preprint arXiv:${arxiv}` : f.howpublished));
      where = who ? (/^arXiv/.test(who) ? `\\emph{${who}}` : who) + when : year;
    }
    return [people, title, where].filter(Boolean).map(x => x.replace(/\.$/, '')).join('. ') + '.';
  }
  // BibTeX's change.case$: the first letter and the one after a colon stay.
  function lower(t) {
    let depth = 0, out = '', keep = true;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (c === '\\') { const cmd = /^\\(?:[a-zA-Z]+|[^])/.exec(t.slice(i))[0]; out += cmd; i += cmd.length - 1; continue; }
      if (c === '$') { const j = t.indexOf('$', i + 1); if (j > 0) { out += t.slice(i, j + 1); i = j; keep = false; continue; } }
      if (c === '{') depth++; else if (c === '}') depth--;
      out += depth || keep ? c : c.toLowerCase();
      if (/\S/.test(c) && c !== '{') keep = c === ':';
    }
    return out;
  }

  // ── Lookups ──
  const ARXIV = /(?:arxiv\.org\/(?:abs|pdf)\/|arxiv[:\s]+)?(\d{4}\.\d{4,5})(v\d+)?/i;
  const DOI = /(10\.\d{4,9}\/[^\s"'<>]+)/;

  function isLookup(text) {
    const t = text.trim();
    if (t.includes('@')) return false; // looks like BibTeX already
    return ARXIV.test(t) || DOI.test(t);
  }

  async function lookup(text) {
    const t = text.trim();
    let doi = (DOI.exec(t) || [])[1];
    if (!doi) {
      const a = ARXIV.exec(t);
      if (!a) throw new Error('Not a DOI or arXiv id');
      doi = `10.48550/arXiv.${a[1]}`;
    }
    doi = doi.replace(/[.,;]+$/, '');
    const resp = await fetch(`https://doi.org/${doi}`, { headers: { Accept: 'application/x-bibtex' } });
    if (!resp.ok) throw new Error(resp.status === 404 ? `Nothing found for ${doi}` : `Lookup failed (${resp.status})`);
    const bibtex = await resp.text();
    const entries = parse(bibtex);
    if (!entries.length) throw new Error('Could not read the returned BibTeX');
    return entries;
  }

  hx.Bib = { parse, format, entry, key, lookup, isLookup, authorList };
})();
