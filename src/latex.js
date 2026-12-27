// LaTeX → HTML renderer for blog posts.
//
// Covers the article-level subset people actually write in posts: sections,
// lists, tabular (booktabs / \hline / \multicolumn / \multirow), figures and
// tables with captions, theorem-like environments, footnotes, \label/\ref,
// \newcommand, verbatim/lstlisting/minted. Math goes to KaTeX, code to Prism.
// Unknown commands degrade to their argument text instead of failing.
//
// Exposes hx.parseLatex(source) → HTML string.
(function () {
  'use strict';

  const MATH_ENVS = [
    'equation', 'equation*', 'align', 'align*', 'gather', 'gather*',
    'multline', 'multline*', 'eqnarray', 'eqnarray*', 'alignat', 'alignat*',
    'flalign', 'flalign*', 'displaymath', 'math', 'IEEEeqnarray', 'IEEEeqnarray*',
  ];
  const TABULAR_ENVS = ['tabular', 'tabular*', 'tabularx', 'tabulary', 'longtable', 'longtable*', 'xltabular', 'supertabular', 'supertabular*', 'mpsupertabular', 'xtabular',
    'NiceTabular', 'NiceTabular*', 'NiceTabularX', 'tblr', 'longtblr', 'talltblr', 'tabu', 'longtabu', 'tabularray'];
  const FLOAT_ENVS = {
    figure: 'figure', 'figure*': 'figure', wrapfigure: 'figure', teaserfigure: 'figure', sidewaysfigure: 'figure', SCfigure: 'figure',
    table: 'table', 'table*': 'table', wraptable: 'table', sidewaystable: 'table', 'sidewaystable*': 'table',
    listing: 'listing', 'listing*': 'listing', algorithm: 'algorithm', 'algorithm*': 'algorithm', algorithm2e: 'algorithm', 'algorithm2e*': 'algorithm',
  };
  const LIST_ENVS = { itemize: 'ul', enumerate: 'ol', description: 'dl', tablenotes: 'ul', compactitem: 'ul', compactenum: 'ol', compactdesc: 'dl', asparaitem: 'ul', asparaenum: 'ol', inparaitem: 'ul', inparaenum: 'ol', list: 'ul', 'enumerate*': 'ol', 'itemize*': 'ul' };
  const QUOTE_ENVS = ['quote', 'quotation', 'verse', 'displayquote', 'displayquote*'];

  const NAMES = {
    en: {
      figure: 'Figure', table: 'Table', abstract: 'Abstract', proof: 'Proof',
      theorem: 'Theorem', lemma: 'Lemma', corollary: 'Corollary', proposition: 'Proposition',
      definition: 'Definition', remark: 'Remark', example: 'Example', section: 'Section', equation: 'Equation',
      references: 'References', algorithm: 'Algorithm', appendix: 'Appendix', listing: 'Listing', above: 'above', contents: 'Contents', part: 'Part', chapter: 'Chapter', footnote: 'Footnote', item: 'Item', and: ' and ', to: ' to ',
    },
    zh: {
      figure: '图', table: '表', abstract: '摘要', proof: '证明',
      theorem: '定理', lemma: '引理', corollary: '推论', proposition: '命题',
      definition: '定义', remark: '注', example: '例', section: '节', equation: '式',
      references: '参考文献', algorithm: '算法', appendix: '附录', listing: '代码', above: '上文', contents: '目录', part: '部分', chapter: '章', footnote: '脚注', item: '条目', and: '和', to: '至',
    },
  };

  // Of the size of the text; for a printed page as its class has them.
  let SIZES = {
    tiny: 0.6, scriptsize: 0.7, footnotesize: 0.8, small: 0.9, normalsize: 1,
    smaller: 0.9, larger: 1.2, large: 1.2, Large: 1.44, LARGE: 1.73, huge: 2.07, Huge: 2.49,
  };
  const WEB_SIZES = SIZES;
  const ofPaper = () => /\\documentclass/.test(hx.printing || ''); // not a post
  let leadOf = () => 1.15; // the line of a size, of that size
  const DECLARATIONS = {
    bf: ['<strong>', '</strong>'], bfseries: ['<strong>', '</strong>'],
    it: ['<em>', '</em>'], itshape: ['<em>', '</em>'], em: ['<em>', '</em>'],
    sl: ['<em>', '</em>'], slshape: ['<em>', '</em>'],
    tt: ['<code class="latex-tt">', '</code>'], ttfamily: ['<code class="latex-tt">', '</code>'],
    sc: ['<span class="latex-sc">', '</span>'], scshape: ['<span class="latex-sc">', '</span>'],
    sf: ['<span class="latex-sf">', '</span>'], sffamily: ['<span class="latex-sf">', '</span>'],
    rm: ['<span class="latex-up latex-md">', '</span>'], rmfamily: ['', ''], upshape: ['<span class="latex-up">', '</span>'], mdseries: ['<span class="latex-md">', '</span>'], normalfont: ['<span class="latex-up latex-md">', '</span>'],
  };
  const WRAPPERS = {
    textbf: ['<strong>', '</strong>'], textit: ['<em>', '</em>'], emph: ['<em>', '</em>'],
    textsl: ['<em>', '</em>'], underline: ['<u>', '</u>'], underbar: ['<u>', '</u>'], ul: ['<u>', '</u>'], uline: ['<u>', '</u>'],
    texttt: ['<code class="latex-tt">', '</code>'], textsc: ['<span class="latex-sc">', '</span>'],
    textsf: ['<span class="latex-sf">', '</span>'], sout: ['<s>', '</s>'], st: ['<s>', '</s>'],
    hl: ['<mark>', '</mark>'], textsuperscript: ['<sup>', '</sup>'], textsubscript: ['<sub>', '</sub>'],
    natexlab: ['', ''], textrm: ['', ''], textup: ['<span class="latex-up">', '</span>'], textmd: ['<span class="latex-md">', '</span>'], textnormal: ['<span class="latex-up latex-md">', '</span>'],
    mbox: ['', ''], hbox: ['', ''], text: ['', ''], fbox: ['<span class="latex-fbox">', '</span>'],
    smash: ['', ''], makecell: ['<span class="latex-stack">', '</span>'], shortstack: ['<span class="latex-stack">', '</span>'],
    thead: ['<span class="latex-stack">', '</span>'], Centerstack: ['<span class="latex-stack">', '</span>'],
    textls: ['', ''], uppercase: ['', ''], MakeUppercase: ['<span style="text-transform:uppercase">', '</span>'], MakeLowercase: ['<span style="text-transform:lowercase">', '</span>'],
    IEEEmembership: ['<em>', '</em>'], inst: ['<sup>', '</sup>'], textnumero: ['', ''], uwave: ['<u>', '</u>'], dashuline: ['<u>', '</u>'],
    IEEEtitleabstractindextext: ['', ''], IEEEraisesectionheading: ['', ''], textquote: ['“', '”'], enquote: ['“', '”'], 'enquote*': ['‘', '’'], say: ['“', '”'], textoverline: ['<span style="text-decoration:overline">', '</span>'],
  };
  const SYMBOLS = {
    ldots: '…', dots: '…', textellipsis: '…', textbackslash: '\\', textasciitilde: '~',
    textasciicircum: '^', textbar: '|', textless: '&lt;', textgreater: '&gt;', textbullet: '•',
    textendash: '–', textemdash: '—', textquoteleft: '‘', textquoteright: '’',
    textquotedblleft: '“', textquotedblright: '”', copyright: '©', textcopyright: '©',
    textregistered: '®', texttrademark: '™', S: '§', P: '¶', dag: '†', ddag: '‡',
    pounds: '£', euro: '€', texteuro: '€', textdegree: '°', textperiodcentered: '·',
    quad: '&emsp;', enskip: '&ensp;', thinspace: '&thinsp;', negthinspace: '', qquad: '&emsp;&emsp;', enspace: '&ensp;', thinspace: '&thinsp;',
    newblock: ' ', newline: '<br>', par: ' ', hfill: ' <span class="latex-fill"></span>', hfil: ' <span class="latex-fill fil"></span>', indent: '',
    noindent: '', centering: '', raggedright: '', raggedleft: '', 
    maketitle: '', newpage: '', clearpage: '', cleardoublepage: '',
    bigskip: '', medskip: '', smallskip: '', protect: '', relax: '', null: '',
    checkmark: '✓', cmark: '✓', xmark: '✗', dagger: '†', ddagger: '‡', degree: '°', space: ' ', textdagger: '†', textdaggerdbl: '‡',
    textminus: '−', textrightarrow: '→', textleftarrow: '←', textuparrow: '↑', textdownarrow: '↓', textasteriskcentered: '*',
    textquotesingle: "'", textquotedbl: '"', textunderscore: '_', textbraceleft: '{', textbraceright: '}', textdollar: '$', textpercent: '%',
    textalpha: 'α', textbeta: 'β', textmu: 'µ', texttimes: '×', textpm: '±', textonehalf: '½', textordfeminine: 'ª', i: 'ı', j: 'ȷ', DH: 'Ð', dh: 'ð', TH: 'Þ', th: 'þ',
    XSolidBrush: '✗', Checkmark: '✓', CheckmarkBold: '✔', Letter: '✉', faGithub: '', faEnvelope: '✉', Envelope: '✉', bigstar: '★',
    begingroup: '', endgroup: '', bgroup: '', egroup: '', selectfont: '', boldmath: '', unboldmath: '', global: '', ignorespaces: '', unskip: '',
    hss: '', vfil: '', vfill: '', strut: '', break: ' ', allowbreak: '', sloppy: '', fussy: '', flushbottom: '', raggedbottom: '', xspace: '', hrulefill: '<span class="latex-fill rule"></span>',
    onecolumn: '', balance: '', IEEEpeerreviewmaketitle: '', IEEEdisplaynontitleabstractindextext: '', IEEEoverridecommandlockouts: '', makeatletter: '', makeatother: '',
    singlespacing: '', doublespacing: '', onehalfspacing: '', justifying: '', landscape: '', footnoterule: '', FloatBarrier: '', listoffigures: '', listoftables: '',
    guillemotleft: '«', guillemotright: '»', guillemetleft: '«', guillemetright: '»', guilsinglleft: '‹', guilsinglright: '›', og: '«&nbsp;', fg: '&nbsp;»', flqq: '«', frqq: '»', flq: '‹', frq: '›',
    glqq: '„', grqq: '“', glq: '‚', grq: '‘', quotedblbase: '„', quotesinglbase: '‚', textquestiondown: '¿', textexclamdown: '¡', texttildelow: '˷', textbardbl: '‖', textcelsius: '°C', textperthousand: '‰', textpertenthousand: '‱',
    textestimated: '℮', textfractionsolidus: '⁄', textonequarter: '¼', textthreequarters: '¾', textonesuperior: '¹', texttwosuperior: '²', textthreesuperior: '³', textyen: '¥', textcent: '¢', textsterling: '£', textcurrency: '¤', textwon: '₩', textlira: '₤', textnumero: '№',
    textbrokenbar: '¦', textsection: '§', textparagraph: '¶', textlnot: '¬', textdiv: '÷', textohm: 'Ω', textmho: '℧', textopenbullet: '◦', textcircledP: '℗', textservicemark: '℠', textreferencemark: '※', textinterrobang: '‽', textmusicalnote: '♪', textblank: '␢',
    textlangle: '⟨', textrangle: '⟩', textlbrackdbl: '⟦', textrbrackdbl: '⟧', textordmasculine: 'º', textmacron: '¯', textacutedbl: '˝', textasciiacute: '´', textasciigrave: '`', textasciidieresis: '¨', textasciimacron: '¯', textasciibreve: '˘', textasciicaron: 'ˇ',
    textgamma: 'γ', textdelta: 'δ', textepsilon: 'ε', textlambda: 'λ', textpi: 'π', textsigma: 'σ', textomega: 'ω', textOmega: 'Ω', textDelta: 'Δ', textinfty: '∞', textapprox: '≈', textleq: '≤', textgeq: '≥', textneq: '≠', textcommaabove: '',
    guillemets: '', lbrack: '[', rbrack: ']', lq: '‘', rq: '’', ng: 'ŋ', NG: 'Ŋ', dj: 'đ', DJ: 'Đ', IJ: 'Ĳ', ij: 'ĳ', SS: 'ẞ', nobreakspace: '&nbsp;', hxpages: '<span class="latex-pages">, <span data-pages>10&nbsp;pages</span></span>', textvisiblespace: '␣', dotfill: '<span class="latex-fill dots"></span>', arraybackslash: '', tabularnewline: '<br>',
    blacksquare: '■', square: '□', Box: '□', blacktriangleright: '▸', triangleright: '▷', diamond: '⋄', ast: '∗', star: '⋆', circ: '∘', bullet: '•', cdot: '·', times: '×', pm: '±', rightarrow: '→', leftarrow: '←', Rightarrow: '⇒', to: '→', fi: '', else: '', and: ' ', notag: '', nonumber: '', hline: '', midrule: '', toprule: '', bottomrule: '', columnbreak: '', newpage: '',
    markdownRendererWarning: '', slash: '/', leavevmode: '', qed: '<span class="latex-qed">∎</span>', unskip: '', pubidadjcol: '', BIBentryALTinterwordspacing: '', BIBentrySTDinterwordspacing: '', begingroup: '', endgroup: '', rlap: '', sep: ', ',
    appendix: '', frontmatter: '', mainmatter: '', backmatter: '', item: '',
    o: 'ø', O: 'Ø', aa: 'å', AA: 'Å', ae: 'æ', AE: 'Æ', oe: 'œ', OE: 'Œ', ss: 'ß', l: 'ł', L: 'Ł',
    TeX: '<span class="latex-logo">T<span class="e">e</span>X</span>',
    LaTeX: '<span class="latex-logo">L<span class="a">a</span>T<span class="e">e</span>X</span>',
    LaTeXe: '<span class="latex-logo">L<span class="a">a</span>T<span class="e">e</span>X&thinsp;2<sub>ε</sub></span>',
    XeTeX: '<span class="latex-logo">X<span class="e">Ǝ</span>T<span class="e">e</span>X</span>',
  };
  // Commands whose arguments are consumed and dropped (preamble / layout noise).
  const DROP_ARGS = {
    crefformat: 2, Crefformat: 2, crefrangeformat: 2, Crefrangeformat: 2, crefmultiformat: 4, Crefmultiformat: 4, crefalias: 2, pdfbookmark: 2, addvspace: 1,
    Description: 1, ead: 1, twemoji: 1, copyrightclause: 1, conference: 1, cormark: 0, authormark: 1, doparttoc: 0, faketableofcontents: 0, etocdepthtag: 1, etocsettagdepth: 2,
    title: 1, author: 1, date: 1, thanks: 1, vspace: 1, 'vspace*': 1, hspace: 1, 'hspace*': 1,
    pagestyle: 1, thispagestyle: 1, pagenumbering: 1, setlength: 2, addtolength: 2,
    bibliographystyle: 1, pagebreak: 0, nopagebreak: 0, nolinebreak: 0, declaretheoremstyle: 1, newtheoremstyle: 9, DeclareSIUnit: 2, DeclareSIPrefix: 3, DeclareCaptionLabelFormat: 2, DeclareCaptionFont: 2, DeclareCaptionStyle: 2, DeclareCaptionFormat: 2,
    faIcon: 1, setstretch: 1, selectlanguage: 1, mathversion: 1, newfloat: 4, DeclareFloatingEnvironment: 1, DeclareNewFloatType: 2, restylefloat: 1, floatstyle: 1, floatplacement: 2, floatsetup: 1, hangindent: 0, obeylines: 0,
    AddToShipoutPictureFG: 1, 'AddToShipoutPictureFG*': 1, AddToShipoutPictureBG: 1, 'AddToShipoutPictureBG*': 1, AddToShipoutPicture: 1, pubid: 1, IEEEpubid: 1, setmainfont: 1, setsansfont: 1, setmonofont: 1, setCJKmainfont: 1, setCJKsansfont: 1, setCJKmonofont: 1, setmathfont: 1,
    WarningFilter: 2, PassOptionsToPackage: 2, RequirePackage: 1, theoremheaderfont: 1, theorembodyfont: 1, thickhline: 0, definecolorset: 4, tablehead: 1, tabletail: 1, tablefirsthead: 1, tablelasttail: 1, bottomcaption: 1, qedhere: 0, ContinuedFloat: 0, NiceMatrixOptions: 1, SetTblrInner: 1, SetTblrOuter: 1, UseTblrLibrary: 1,
 bibliography: 1,
    graphicspath: 1, hypersetup: 1, geometry: 1, lstset: 1, setminted: 1,
    hxlist: 1, setitemize: 1, setenumerate: 1, setdescription: 1,
    usetikzlibrary: 1, addbibresource: 1, printbibliography: 0,
    vskip: 0, kern: 0, index: 1, nocite: 1, input: 1, include: 1, usepackage: 1,
    documentclass: 1, newenvironment: 3, renewenvironment: 3, linespread: 1,
    fontsize: 2, fontseries: 1, fontfamily: 1, fontshape: 1, fontencoding: 1, usefont: 4, vphantom: 1, markboth: 2, markright: 1,
    authorrunning: 1, titlerunning: 1, orcidlink: 1, orcidID: 1, orcid: 1, institute: 1, affil: 1, arrayrulecolor: 1,
    addtocontents: 2, etocsettocstyle: 4, phantomsection: 0, enlargethispage: 1, looseness: 0, noalign: 1, vadjust: 1,
    theoremstyle: 1, sisetup: 1, tcbset: 1, tcbuselibrary: 1, urlstyle: 1, algsetup: 1, setlist: 1,
    newlength: 1, DeclareGraphicsExtensions: 1, DeclareUnicodeCharacter: 2, hyphenation: 1, bibliographyunit: 0, minitoc: 0,
    printacronyms: 0, printglossary: 0, acresetall: 0, balance: 0, lstdefinestyle: 2, lstdefinelanguage: 3, setcitestyle: 1, bibpunct: 6, etoctocstyle: 2, tag: 1,
  };
  const ACCENTS = {
    "'": '́', '`': '̀', '^': '̂', '"': '̈', '~': '̃',
    '=': '̄', '.': '̇', u: '̆', v: '̌', H: '̋', c: '̧', r: '̊', d: '̣', b: '̱', k: '̨', t: '͡',
  };

  // Source line markers: "\u0005<line>\u0005" is put at the start of every
  // non-blank source line and ends up as data-line attributes / anchors in the
  // HTML, which is what the editor's source ↔ preview jumps use.
  const MARK_RE = /\u0005(\d+)\u0005/g;
  const stripMarks = (t) => t.replace(MARK_RE, '');
  const lineAnchor = (n) => `<span class="latex-line" data-line="${n}"></span>`;

  const CJK = /[　-〿぀-ヿ㐀-鿿＀-￯]/;
  const SLOT = '\u0001';
  const REF = '\u0002';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // "Short(Year)Long" → { short, year }, or null for a plain label.
  function natbibLabel(label) {
    if (!label) return null;
    let l = stripMarks(label).trim();
    if (l[0] === '{' && l[l.length - 1] === '}') l = l.slice(1, -1).trim();
    // \citeauthoryear{Long}{Short}{Year} of named.bst and its kind.
    const c = /\\citeauthoryear\s*(?=\{)/.exec(l);
    if (c) {
      const parts = [];
      for (let g, at = c.index + c[0].length; (g = readGroup(l, at)); at = g.end) parts.push(g.content.trim());
      if (parts.length > 1) return { short: parts[parts.length - 2], year: parts[parts.length - 1] };
    }
    const m = /^([\s\S]*?)\(([^()]*)\)[\s\S]*$/.exec(l);
    // Without a year natbib still has the name: "GPT()".
    if (m && m[1].trim()) return { short: m[1].trim(), year: m[2].trim() };
    // apalike's "Rashid et al., 2018a"
    const a = /^([^]*\S)\s*,\s*(\d{4}[a-z]?|to appear|in press)$/i.exec(l);
    return a ? { short: a[1], year: a[2] } : null;
  }

  // ── Low-level scanning helpers ──

  // Read a balanced {...} group starting at or after i (skipping whitespace).
  function readGroup(s, i) {
    let j = i;
    for (; j < s.length; j++) {
      if (s[j] === '\u0005') j = s.indexOf('\u0005', j + 1); // a line marker
      else if (!/[ \t\n]/.test(s[j])) break;
    }
    if (s[j] !== '{') return null;
    let depth = 0;
    for (let k = j; k < s.length; k++) {
      const c = s[k];
      if (c === '\\') { k++; continue; }
      if (c === '{') depth++;
      else if (c === '}' && --depth === 0) return { content: s.slice(j + 1, k), end: k + 1 };
    }
    return { content: s.slice(j + 1), end: s.length };
  }

  // Read an optional [...] argument (brace-aware) at or after i.
  function readOptional(s, i) {
    let j = i;
    while (j < s.length && /[ \t]/.test(s[j])) j++;
    if (s[j] !== '[') return null;
    let depth = 0;
    for (let k = j + 1; k < s.length; k++) {
      const c = s[k];
      if (c === '\\') { k++; continue; }
      if (c === '{') depth++;
      else if (c === '}') depth--;
      else if (c === ']' && depth === 0) return { content: s.slice(j + 1, k), end: k + 1 };
    }
    return null;
  }

  // Read a mandatory argument: a {group} or a single token.
  function readArg(s, i) {
    const g = readGroup(s, i);
    if (g) return g;
    let j = i;
    for (; j < s.length; j++) {
      if (s[j] === '\u0005') j = s.indexOf('\u0005', j + 1);
      else if (!/[ \t\n]/.test(s[j])) break;
    }
    if (j >= s.length) return { content: '', end: j };
    if (s[j] === '\\') {
      const m = /^\\([a-zA-Z]+|.)/.exec(s.slice(j));
      return { content: m[0], end: j + m[0].length };
    }
    return { content: s[j], end: j + 1 };
  }

  // Find the \end{name} matching a \begin{name} whose body starts at i.
  function findEnd(s, name, i) {
    const b = '\\begin{' + name + '}', e = '\\end{' + name + '}';
    let depth = 1, k = i;
    while (k < s.length) {
      const nb = s.indexOf(b, k), ne = s.indexOf(e, k);
      if (ne < 0) break;
      if (nb >= 0 && nb < ne) { depth++; k = nb + b.length; continue; }
      if (--depth === 0) return { bodyEnd: ne, end: ne + e.length };
      k = ne + e.length;
    }
    return { bodyEnd: s.length, end: s.length };
  }

  // Split s at top-level occurrences of a separator matcher, ignoring
  // anything inside braces or nested environments.
  function splitTopLevel(s, matchAt) {
    const parts = [];
    let depth = 0, envDepth = 0, last = 0;
    for (let k = 0; k < s.length; k++) {
      const c = s[k];
      if (c === '{') { depth++; continue; }
      if (c === '}') { depth--; continue; }
      if (c === '\\') {
        if (s.startsWith('\\begin{', k)) { envDepth++; k += 5; continue; }
        if (s.startsWith('\\end{', k)) { envDepth--; k += 3; continue; }
      }
      if (depth === 0 && envDepth === 0) {
        const len = matchAt(s, k);
        if (len) {
          parts.push(s.slice(last, k));
          last = k + len;
          k = last - 1;
          continue;
        }
      }
      if (c === '\\') k++;
    }
    parts.push(s.slice(last));
    return parts;
  }

  // ── Renderer ──

  // The ids of a document start with a mark made from its text, so the same
  // source always gives the same HTML. idPrefix tells two copies apart.
  function idsFor(source) {
    const prefix = hx.current && hx.current.idPrefix;
    if (prefix) return 'tex' + (String(prefix).toLowerCase().replace(/[^a-z0-9]/g, '') || '0');
    let h = 0x811c9dc5;
    for (let i = 0; i < source.length; i++) h = Math.imul(h ^ source.charCodeAt(i), 0x01000193);
    return 'tex' + (h >>> 0).toString(36).padStart(7, '0').slice(-6);
  }

  function parseLatex(source) {
    const ctx = {
      uid: idsFor(String(source || '')),
      slots: [],
      footnotes: [],
      labels: {},
      macros: {},
      katexMacros: {},
      units: {},                       // \DeclareSIUnit
      formats: {},                     // \renewcommand{\thefigure}{…}, as TeX
      within: { chapter: 'part', subsection: 'section', subsubsection: 'subsection', paragraph: 'subsubsection' }, // what sets a counter back
      prefix: {},                      // what a counter's number starts with
      captions: {},                    // \captionsetup: { '' | type: { name, sep, bare } }
      citing: {},                      // how the numbers in one \cite are set
      dialect: {},                     // what the document class prints (src/layout.js)
      floats: {},                      // \newfloat
      colTypes: {},                    // \newcolumntype
      tab: { size: 1, sep: 6, stretch: 1 }, // font size, \tabcolsep in pt, \arraystretch
      tabs: [],
      crefNames: {},
      titles: {}, // section → { shape, format, label, sep, before, after, space }, from titlesec
      autoNames: {}, // \sectionautorefname and its kin
      toc: [],
      theorems: {
        theorem: { name: 'theorem', counter: 'theorem' }, lemma: { name: 'lemma', counter: 'lemma' },
        corollary: { name: 'corollary', counter: 'corollary' }, proposition: { name: 'proposition', counter: 'proposition' },
        definition: { name: 'definition', counter: 'definition' }, remark: { name: 'remark', counter: 'remark' },
        example: { name: 'example', counter: 'example' }, proof: { name: 'proof', counter: null },
      },
      counters: { part: 0, chapter: 0, section: 0, subsection: 0, subsubsection: 0, paragraph: 0, figure: 0, table: 0, equation: 0, algorithm: 0, listing: 0, footnote: 0, page: 1,
        enumi: 0, enumii: 0, enumiii: 0, enumiv: 0, secnumdepth: 3, tocdepth: 3 },
      bib: {},
      bibText: {}, // key → the label of \bibitem[label]{key}, where natbib isn't loaded
      bibNames: {}, // key → { short, year }, for \citet in numbered papers too
      quote: '&quot;',
      bibAY: {},  // key → { short, year } for natbib author-year entries
      inMath: [],
      tikzLibs: new Set(),
      tikzPreamble: [],
      tikzPgfplots: false,
      currentRef: null,
      listDepth: 0,
      subCounter: 0,
      names: NAMES.en,
      zh: false,
    };

    const sizes = ofPaper() && hx.sizesOf ? hx.sizesOf(hx.printing) : null;
    SIZES = sizes ? { ...WEB_SIZES, ...sizes } : WEB_SIZES;
    leadOf = sizes ? sizes.lead : () => 1.15;
    ctx.katexMacros = katexMacros(ctx, String(source || ''));
    const own = ctx.dialect = hx.dialectOf(source);
    if (own.captions) for (const k in own.captions) ctx.captions[k] = { ...own.captions[k] };
    if (own.formats) Object.assign(ctx.formats, own.formats);
    if (own.depth !== undefined) ctx.counters.secnumdepth = own.depth;
    for (const [how, set] of [['c', own.cref], ['C', own.Cref]]) for (const k in set) (ctx.crefNames[k] || (ctx.crefNames[k] = {}))[how] = set[k];
    let s = String(source || '').replace(/\r\n?/g, '\n');
    // Chinese words for "Figure" and the like when the text is Chinese, not
    // for a Chinese comment or an author's name in an English paper.
    const words = s.replace(/(^|[^\\])%[^\n]*/g, '$1');
    const cjk = (words.match(/[\u3400-\u9fff]/g) || []).length;
    if (cjk && cjk * 40 > (words.match(/[a-zA-Z]/g) || []).length) { ctx.names = NAMES.zh; ctx.zh = true; }
    s = s.split('\n').map((line, i) => line.trim() ? line.replace(/^[ \t]*/, (ws) => `${ws}\u0005${i + 1}\u0005`) : line).join('\n');

    // How large code is, of the text: \lstset{basicstyle=\scriptsize}, a style
    // of \lstdefinestyle, \setminted{fontsize=\small}, or its own option.
    const styles = {}, general = { listing: '', minted: '' };
    for (let m, re = /\\(lstdefinestyle|lstset|setminted|fvset)(?![a-zA-Z])\s*(?:\[[^\]]*\])?\s*(?=\{)/g; (m = re.exec(s));) {
      let g = readGroup(s, re.lastIndex);
      if (!g) continue;
      const said = (t) => stripMarks(t).replace(/(^|[^\\])%[^\n]*/g, '$1').replace(/\s*\n\s*/g, ' ');
      if (m[1] === 'lstdefinestyle') { const b = readGroup(s, g.end); if (b) styles[stripMarks(g.content).trim()] = said(b.content); }
      else general[m[1] === 'lstset' ? 'listing' : 'minted'] += ',' + said(g.content);
    }
    const codeSize = (env, opts) => {
      const listing = env === 'lstlisting', sizeIn = (t) => {
        let size = 0;
        for (const [, key, v] of t.matchAll(/(?:^|,)\s*(basicstyle|fontsize|style)\s*=\s*((?:\{(?:[^{}]|\{[^{}]*\})*\}|[^,{}]|\{[^{}]*\})*)/g)) {
          if (key === 'style') { const own = styles[v.replace(/[{}]/g, '').trim()]; size = own && sizeIn(own.replace(/(^|,)\s*style\s*=[^,]*/g, '$1')) || size; continue; }
          const w = /\\(tiny|scriptsize|footnotesize|small|normalsize|large)(?![a-zA-Z])/.exec(v);
          size = w ? (w[1] === 'tiny' && SIZES === WEB_SIZES ? 0.5 : SIZES[w[1]]) : key === 'basicstyle' ? 1 : size;
        }
        return size;
      };
      return sizeIn(stripMarks(opts)) || (/^verb/.test(env) ? 0 : sizeIn(general[listing ? 'listing' : 'minted']));
    };

    // \\tcbset{…}: for all boxes, and "name/.style={…}" for those that ask.
    ctx.boxStyles = { '': '' };
    for (let m, re = /\\tcbset\s*(?=\{)/g; (m = re.exec(s));) {
      const g = readGroup(s, re.lastIndex);
      if (!g) continue;
      for (const [k, v] of keysIn(stripMarks(g.content).replace(/(^|[^\\])%[^\n]*/g, '$1'))) {
        const own = /^(.*?)\/\.(?:append )?style(?: args| \d args| n args)?$/.exec(k);
        if (own) ctx.boxStyles[own[1].trim()] = v; else ctx.boxStyles[''] += `,${k}${v === null ? '' : `={${v}}`}`;
      }
    }

    const sizeName = (v) => { const w = /\\(tiny|scriptsize|footnotesize|small|normalsize|large)(?![a-zA-Z])/.exec(v); return w ? (w[1] === 'tiny' && SIZES === WEB_SIZES ? 0.5 : SIZES[w[1]]) : 0; };
    // What is around a listing and whether its lines break: backgroundcolor,
    // frame, breaklines and breakindent, from the same places.
    const codeLook = (env, opts) => {
      const flat = (t, deep = 0) => t.replace(/(^|,)\s*style\s*=\s*\{?([^,{}]*)\}?/g, (x, c, n) => (deep < 4 && styles[n.trim()] ? c + flat(styles[n.trim()], deep + 1) : c));
      const t = flat(general[env === 'lstlisting' ? 'listing' : 'minted']) + ',' + flat(stripMarks(opts)), last = (key) => { const all = [...t.matchAll(new RegExp(`(?:^|,)\\s*${key}\\s*(?:=\\s*((?:\\{(?:[^{}]|\\{[^{}]*\\})*\\}|[^,{}]|\\{[^{}]*\\})*))?(?=,|$)`, 'g'))]; return all.length ? (all[all.length - 1][1] === undefined ? 'true' : all[all.length - 1][1].trim()) : null; };
      const colour = (v) => { const c = /\\color\s*(?:\[([^\]]*)\]\s*)?\{([^{}]*)\}/.exec(v || ''); return c ? [c[2], c[1]] : v && !/\\/.test(v) ? [v.replace(/[{}]/g, '')] : null; };
      const frame = last('frame'), listing = env === 'lstlisting';
      if (/^verb/.test(env)) return { wrap: false };
      const kind = listing ? 'latex-lst' : env === 'minted' ? 'latex-minted' : '', bare = (v) => (v || '').replace(/^\{([^]*)\}$/, '$1').trim();
      const look = { kind, wrap: last('breaklines') === 'true', indent: listing ? last('breakindent') || '20pt' : '0pt', back: colour(last(listing ? 'backgroundcolor' : 'bgcolor')), frame: frame && frame !== 'none' ? frame.replace(/[{}]/g, '') : '', rule: colour(last('rulecolor')), sep: last('framesep') };
      const numbers = listing ? last('numbers') : last('linenos') === 'true' ? 'left' : last('numbers');
      if (numbers && /left|right/.test(numbers)) look.number = { side: bare(numbers), first: parseInt(last('firstnumber'), 10) || 1, step: parseInt(last('stepnumber') || last('stepnumber'), 10) || 1, sep: last('numbersep') || (listing ? '10pt' : '12pt'), size: sizeName(last('numberstyle') || '') || (listing ? 0 : SIZES.tiny), colour: colour(last('numberstyle')) };
      if (!listing) return look;
      Object.assign(look, { spaces: last('breakatwhitespace') === 'true', left: last('xleftmargin'), right: last('xrightmargin'), inLeft: last('framexleftmargin'), inRight: last('framexrightmargin') });
      const lang = /^\{?\s*(?:\[[^\]]*\])?\s*([\w+#-]+)/.exec(last('language') || '');
      if (lang) look.lang = lang[1];
      // Fixed columns: each letter stands in a box of basewidth.
      const columns = last('columns') || '', width = bare(last('basewidth')).split(',')[0];
      if (!/flexible/.test(columns) && last('flexiblecolumns') !== 'true') look.cell = /^[\d.]+(?:em|pt|ex)$/.test(width) ? width : '0.6em';
      look.styles = ['keywordstyle', 'commentstyle', 'stringstyle'].map(k => { const v = last(k); return v === null ? null : { colour: colour(v), bold: /\\(?:bfseries|textbf)/.test(v), italic: /\\(?:itshape|slshape|textit|em)(?![a-z])/.test(v) }; });
      // escapeinside, escapechar, mathescape: LaTeX within the code.
      const marks = last('escapeinside'), two = marks && /^\{(?:\{([^{}]+)\}\{([^{}]+)\}|([^{}]+)\}\{([^{}]+))\}$|^\{?([^{}\s])\s*([^{}\s])\}?$/.exec(marks), one = bare(last('escapechar') || '').replace(/^\\/, '');
      look.escapes = [...(two ? [[two[1] || two[3] || two[5], two[2] || two[4] || two[6]].map(x => x.replace(/\\([%#&_$\\])/g, '$1'))] : []), ...(one ? [[one, one]] : []), ...(last('mathescape') === 'true' ? [['$', '$', true]] : [])];
      return look;
    };

    // The colours a listing may ask for.
    userColors = {};
    for (const [, name, model, val] of s.matchAll(/\\(?:define|provide|xdefine)color\s*(?:\[[^\]]*\]\s*)?\{([^}]*)\}\s*\{([^}]*)\}\s*\{([^}]*)\}/g)) { const css = safeColor(val, model); if (css !== 'inherit') userColors[name.trim()] = css; }

    // 1. Verbatim-like content first, before comments or math touch it.
    s = s.replace(/\\begin\{([vV]erbatim\*?|lstlisting|minted)\}([\s\S]*?)\\end\{\1\}/g, (m, env, body) => {
      let lang = '', caption = '', label = '', place = '', size = codeSize(env, ''), look = codeLook(env, '');
      if (env === 'lstlisting') {
        const opt = readOptional(body, 0);
        if (opt) {
          body = body.slice(opt.end);
          opt.content = stripMarks(opt.content).replace(/\s*\n\s*/g, ' ');
          const l = /language\s*=\s*(?:\[[^\]]*\])?\s*\{?([\w+#-]+)/i.exec(opt.content);
          if (l) lang = l[1];
          size = codeSize(env, opt.content);
          look = codeLook(env, opt.content);
          caption = optionOf(opt.content, 'caption');
          label = optionOf(opt.content, 'label');
          const f = /(?:^|,)\s*float(\*)?\s*(?:=\s*\{?\s*(\*)?\s*([!htbpH]*)\s*\}?\s*)?(?=,|$)/.exec(opt.content);
          if (f) place = (f[1] || f[2] || '') + (f[3] || 'tbp');
        }
      } else if (/^V/.test(env)) body = body.replace(/^\s*\[([^\]]*)\]/, (o, x) => { size = codeSize(env, x); look = codeLook(env, x); return ''; });
      else if (env === 'minted') {
        const opt = /^\s*(\[[^\]]*\])?\s*\{([^}]*)\}/.exec(body);
        if (opt) { body = body.slice(opt[0].length); lang = opt[2]; size = codeSize(env, (opt[1] || '').slice(1, -1)); look = codeLook(env, (opt[1] || '').slice(1, -1)); }
      }
      body = stripMarks(body);
      const inner = [];
      for (const [from, to, maths] of look.escapes || []) {
        for (let at = 0, i, j; (i = body.indexOf(from, at)) >= 0 && (j = body.indexOf(to, i + from.length)) >= 0; at = i + 1) {
          const tex = body.slice(i + from.length, j);
          body = body.slice(0, i) + String.fromCharCode(0xE100 + inner.length) + body.slice(j + to.length);
          inner.push(maths ? `$${tex}$` : tex);
          if (inner.length > 3000) break;
        }
      }
      let code = slot(ctx, codeBlock(body.replace(/^[ \t]*\n/, '').replace(/\n[ \t]*$/, ''), lang || look.lang, size, look), true);
      if (inner.length) code = `\\begin{hxcode}${code}${inner.map(t => `{${t}}`).join('')}\\end{hxcode}`;
      if (!caption && !label && !place) return code;
      // A listing with a caption: numbered like a figure, once macros are known.
      return `\\begin{hxlisting}{${stripMarks(caption)}}{${stripMarks(label)}}{${place}}${code}\\end{hxlisting}`;
    });
    s = s.replace(/\\(?:verb\*?|lstinline)([^a-zA-Z\s{])([\s\S]*?)\1/g, (m, d, code) =>
      slot(ctx, '<code>' + esc(stripMarks(code)) + '</code>', false));
    s = s.replace(/\\mintinline\{[^}]*\}\{([^}]*)\}/g, (m, code) => slot(ctx, '<code>' + esc(code) + '</code>', false));

    // 2. Comments (this also removes the "% ---" front matter block).
    // TikZ code keeps its lines: saved pictures are found by its text.
    const bareLines = (m) => m.replace(/(^|[^\\])%.*$/gm, '$1');
    s = s.replace(/\\begin\{(tikzpicture|tikzcd)\}[\s\S]*?\\end\{\1\}/g, bareLines);
    for (let x, re = /\\(?:tikzset|pgfplotsset)\s*(?=\{)/g; (x = re.exec(s));) {
      const g = hx.groupAt(s, re.lastIndex);
      if (g) s = s.slice(0, x.index) + bareLines(s.slice(x.index, g.end)) + s.slice(g.end);
    }
    // A comment takes the end of its line along: "wo%\nrd" is one word.
    s = s.replace(/^[ \t]*\u0005\d+\u0005%[^\n]*\n/gm, '\u0006');
    s = s.replace(/(^|[^\\])((?:\\\\)*)%[^\n]*(?:\n[ \t]*(?=[^\s]))?/gm, '$1$2').replace(/\u0006/g, '');

    // A report or book: sections, figures and equations count per chapter.
    if (/\\chapter\s*(?:\[[^\]]*\])?\s*\{/.test(s)) {
      ctx.chapters = true;
      Object.assign(ctx.within, { chapter: '', section: 'chapter' });
      for (const c of ['figure', 'table', 'equation']) ctx.within[c] = ctx.prefix[c] = 'chapter';
    }
    for (const x of s.matchAll(/\\(?:newcounter|newtheorem)\*?\s*\{([^{}]+)\}/g)) if (!(x[1].trim() in ctx.counters)) ctx.counters[x[1].trim()] = 0;
    // \definecolor{name}{model}{value} and \colorlet{name}{red!40}.
    userColors = {};
    s = s.replace(/\\(?:(?:define|provide|xdefine)color\s*(?:\[[^\]]*\]\s*)?\{([^}]*)\}\s*\{([^}]*)\}\s*\{([^}]*)\}|colorlet\s*\{([^}]*)\}\s*(?:\[[^\]]*\]\s*)?\{([^}]*)\})/g, (m, name, model, val, alias, from) => {
      const css = alias === undefined ? safeColor(val, model) : safeColor(from);
      name = (alias === undefined ? name : alias).trim();
      if (css !== 'inherit') userColors[name] = css;
      ctx.tikzPreamble.push({ text: m, color: name });
      return '';
    });
    s = s.replace(/\\DeclareSIUnit\s*(?:\[[^\]]*\])?\s*\{?\s*\\([a-zA-Z]+)\s*\}?\s*\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g, (m, name, text) => { ctx.units[name] = plainText(ctx, text); return ''; });
    // \newcolumntype{C}[1]{>{\centering}p{#1}}; "$" around a column's cells
    // is no formula of its own.
    for (let x, re = /\\newcolumntype(?![a-zA-Z])/g; (x = re.exec(s));) {
      const n = readArg(s, re.lastIndex), o = readOptional(s, n.end), b = readGroup(s, o ? o.end : n.end);
      if (!b) continue;
      ctx.colTypes[n.content.trim()] = { n: o ? +o.content || 0 : 0, body: stripMarks(b.content) };
      s = s.slice(0, x.index) + s.slice(b.end);
      re.lastIndex = x.index;
    }
    const cellMath = (x) => x.replace(/>\s*\{((?:[^{}$]|\{[^{}]*\})*)\$\s*\}/g, '>{$1\\hxmath}').replace(/<\s*\{\s*\$((?:[^{}$]|\{[^{}]*\})*)\}/g, '<{$1}');
    for (const k in ctx.colTypes) ctx.colTypes[k].body = cellMath(ctx.colTypes[k].body);
    s = cellMath(s);
    for (const x of s.matchAll(/\\([cC])refname\s*\{([^{}]*)\}\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g)) {
      for (const k of x[2].split(',')) (ctx.crefNames[k.trim()] || (ctx.crefNames[k.trim()] = {}))[x[1]] = [x[3], x[4]];
    }
    for (const x of s.matchAll(/\\(?:newfloat\s*\{([a-zA-Z]+)\}|DeclareFloatingEnvironment\s*(?:\[([^\]]*)\])?\s*\{([a-zA-Z]+)\}|DeclareNewFloatType\s*\{([a-zA-Z]+)\}\s*\{([^{}]*)\})/g)) {
      const n = x[1] || x[3] || x[4];
      if (FLOAT_ENVS[n] || LIST_ENVS[n]) continue;
      ctx.floats[n] = n;
      ctx.counters[n] = 0;
      ctx.names = { ...ctx.names, [n]: ((x[2] || x[5]) && optionOf(x[2] || x[5], 'name')) || ctx.names[n] || n[0].toUpperCase() + n.slice(1) };
    }
    s = s.replace(/\\[cC]refname\s*\{[^{}]*\}\s*\{[^{}]*\}\s*\{[^{}]*\}/g, '');

    // TikZ setup commands feed the preamble of every tikzpicture.
    s = s.replace(/\\(tikzset|pgfplotsset|usepgfplotslibrary|tikzstyle)(?![a-zA-Z])/g, (m) => '\u0004' + m);
    {
      let out = '', i = 0, k;
      while ((k = s.indexOf('\u0004', i)) >= 0) {
        out += s.slice(i, k);
        const cmd = /^\u0004\\([a-zA-Z]+)/.exec(s.slice(k));
        let j = k + cmd[0].length;
        if (cmd[1] === 'tikzstyle') {
          // \tikzstyle{name}=[...]
          const g = readGroup(s, j); if (g) j = g.end;
          const eq = /^\s*=\s*/.exec(s.slice(j)); if (eq) j += eq[0].length;
          const o = readOptional(s, j); if (o) j = o.end;
        } else {
          const g = readGroup(s, j); if (g) j = g.end;
        }
        ctx.tikzPreamble.push({ text: stripMarks(s.slice(k + 1, j)) });
        if (cmd[1] !== 'tikzstyle' && cmd[1] !== 'tikzset') ctx.tikzPgfplots = true;
        i = j;
      }
      s = out + s.slice(i);
    }

    // Bibliography numbers are needed before any \cite is rendered. A natbib
    // label, \bibitem[Vaswani et~al.(2017)Vaswani, Shazeer, …]{key} (as in a
    // .bbl file, sometimes wrapped in braces), makes the entry author-year.
    const bibRe = /\\bibitem\s*(?:\[((?:[^[\]{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\])?\s*\{([^}]*)\}/g;
    for (let b; (b = bibRe.exec(s));) {
      const key = b[2].trim();
      if (ctx.bib[key]) continue;
      ctx.bib[key] = Object.keys(ctx.bib).length + 1;
      const ay = natbibLabel(b[1]);
      if (ay) ctx.bibNames[key] = ay; else if (b[1]) ctx.bibText[key] = b[1];
    }
    // Author and year only if the document cites by them, and all entries can.
    ctx.citing = hx.citeStyle(hx.printing || s);
    if (ctx.citing.nat) ctx.bibText = {};
    // The " of plain TeX's fonts is a closing quote; T1's and other engines' is straight.
    if (/\\documentclass/.test(hx.printing || s) && !/\\documentclass[^{}]*\{acmart\}|\\usepackage\s*\[[^\]]*T1[^\]]*\]\s*\{fontenc\}|\\usepackage\s*(?:\[[^\]]*\])?\s*\{(?:[^{}]*,)?\s*(?:fontspec|ctex|xeCJK|CJKutf8)/.test((hx.printing || s).replace(/(^|[^\\])%.*/g, '$1'))) ctx.quote = '”';
    if (ctx.citing.mode !== 'numbers' && (ctx.citing.mode !== 'authoryear' || Object.keys(ctx.bibNames).length === Object.keys(ctx.bib).length)) { ctx.bibAY = ctx.bibNames; if (!ctx.citing.mode) Object.assign(ctx.citing, { open: '(', close: ')' }); }

    s = collectTitles(ctx, s);

    // 3. Preamble: keep only the document body when there is one.
    const docStart = s.indexOf('\\begin{document}');
    if (docStart >= 0) {
      const pre = collectDefinitions(ctx, s.slice(0, docStart));
      counterCommands(ctx, pre);
      for (const m of pre.matchAll(/\\hxtab\{(\w+)\}\{([^{}]*)\}/g)) setTab(ctx, m[1], m[2]);
      ctx.links = linkColours(pre);
      const cref = /\\usepackage\s*(?:\[([^\]]*)\])?\s*\{(?:[^{}]*,)?\s*cleveref\s*(?:,[^{}]*)?\}/.exec(s.slice(0, docStart));
      if (cref) ctx.cleveref = { capital: /capitali[sz]e(?!\s*=\s*false)/i.test(cref[1] || ''), full: /noabbrev/.test(cref[1] || '') };
      const bodyStart = docStart + '\\begin{document}'.length;
      const docEnd = s.indexOf('\\end{document}', bodyStart);
      s = s.slice(bodyStart, docEnd < 0 ? s.length : docEnd);
    }
    s = s.replace(/\\hxauto\{(\w+)\}\{([^{}]*)\}/g, (m, k, v) => { ctx.autoNames[k] = v; return ''; });
    s = collectDefinitions(ctx, s);

    // TikZ is compiled by real TeX (TikZJax), so it leaves before math does.
    s = extractTikz(ctx, s);

    // 4. Math → KaTeX slots.
    s = extractMath(ctx, s);

    // 5. Line breaks between CJK characters vanish, as with ctex.
    s = s.replace(new RegExp('(' + CJK.source + ')[ \\t]*\\n[ \\t]*(?=(?:\\u0005\\d+\\u0005)?' + CJK.source + ')', 'g'), '$1');

    // Scaling wrappers around tables/figures only matter on paper.
    s = unwrapBoxes(s);

    // 6. Blocks + inline.
    let html = renderBlocks(ctx, s);

    if (ctx.footnotes.length) {
      const mark = (fn, n) => (fn.mark === String(n + 1) ? '' : /^\d+$/.test(fn.mark) ? ` value="${fn.mark}"` : ' class="latex-fn-own"');
      html += '<div class="latex-footnotes"><ol>' + ctx.footnotes.map((fn, n) =>
        `<li id="${ctx.uid}-fn${n + 1}"${mark(fn, n)}>${/^\d+$/.test(fn.mark) || !fn.mark ? '' : `<span class="latex-fn-mark">${esc(fn.mark)}</span> `}${fn.html} <a href="#${ctx.uid}-fnref${n + 1}" class="latex-fn-back">↩</a></li>`
      ).join('') + '</ol></div>';
    }

    // Resolve slots (they may nest) then cross-references.
    for (let pass = 0; pass < 4 && html.includes(SLOT); pass++) {
      html = html.replace(/\u0001(\d+)\u0001/g, (m, n) => ctx.slots[+n].html);
    }
    html = html.replace(IN_MATH, (m, n) => ctx.inMath[inMathIndex(n)] || m);
    html = html.replace(/\u0002([^\u0002]*)\u0002/g, (m, key) => {
      if (key.startsWith('@')) {
        const [, how, rest] = /^@(\w+):([^]*)$/.exec(key);
        if (how === 'toc') return contents(ctx);
        if (how === 'fn') { const n = ctx.footnotes.findIndex(f => f.mark === rest); return n < 0 ? '' : String(n + 1); }
        if (how === 'name' || how === 'sub') { const l = ctx.labels[rest]; return l ? (how === 'name' ? l.title : l.sub) || esc(l.num || ctx.names.above) : '??'; }
        return refer(ctx, how, rest);
      }
      const l = ctx.labels[key];
      return l ? esc(l.num || ctx.names.above) : '??';
    });
    if (ctx.links) {
      const { cite, link, url } = ctx.links, ink = (c) => `style="--author-color:${c}"`;
      html = html.replace(/<a class="latex-cite-link"/g, `$& ${ink(cite)}`);
      if (link) html = html.replace(/<a class="latex-ref"/g, `<a class="latex-ref latex-color" ${ink(link)}`);
      if (url) html = html.replace(/<a href="(?!#)([^"]*)"( class="latex-url)?"?/g, (m, u, c) => `<a href="${u}" class="${c ? 'latex-url ' : ''}latex-color" ${ink(url)}`);
    }
    return html;
  }

  // The colours hyperref is told to give to links, or null when it isn't:
  // \usepackage[colorlinks,citecolor=blue]{hyperref}, \hypersetup{…}.
  function linkColours(pre) {
    const re = /\\(?:(?:usepackage|RequirePackage)\s*\[((?:[^\[\]{}]|\{[^{}]*\})*)\]\s*\{[^{}]*\bhyperref\b[^{}]*\}|PassOptionsToPackage\s*\{((?:[^{}]|\{[^{}]*\})*)\}\s*\{hyperref\}|hypersetup\s*\{((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\})/g;
    const set = {};
    let told = false;
    for (const m of stripMarks(pre).matchAll(re)) {
      const opts = m[1] || m[2] || m[3] || '';
      for (const o of opts.matchAll(/(?:^|,)\s*(colorlinks|hidelinks|allcolors|citecolor|linkcolor|urlcolor)\s*(?:=\s*(?:\{([^{}]*)\}|([^,{}]*)))?/g)) {
        const v = (o[2] !== undefined ? o[2] : o[3] || '').trim();
        if (o[1] === 'colorlinks' || o[1] === 'hidelinks') { told = true; set.on = o[1] === 'colorlinks' && !/^false$/i.test(v); }
        else if (o[1] === 'allcolors') set.citecolor = set.linkcolor = set.urlcolor = v;
        else set[o[1]] = v;
      }
    }
    if (!told) return null;
    if (!set.on) return { cite: 'currentColor' };
    const css = (c, dflt) => { const x = inkColor(c || dflt); return x === 'inherit' ? 'currentColor' : x; };
    return { cite: css(set.citecolor, 'green'), link: css(set.linkcolor, 'red'), url: css(set.urlcolor, 'magenta') };
  }

  // \hxtab{sep}{4}, \hxtab{stretch}{1.2}: how the next tables are set.
  function setTab(ctx, what, value) {
    const v = parseFloat(value);
    if (v >= 0) ctx.tab = { ...ctx.tab, [what]: what === 'stretch' ? Math.min(4, v || 1) : Math.min(60, v) };
  }
  // Text that TeX would keep on one line but a page had better not.
  const isLong = (t) => stripMarks(t).replace(/\\[a-zA-Z]+|[{}$\\]/g, '').replace(/[\u2e80-\u9fff\uff00-\uffef]/g, 'xx').length > 60;

  // \autoref, \cref and \Cref: the word that belongs to a label, and its
  // number. Several labels of one kind share the word: "Figures 1 and 2".
  function refer(ctx, how, list) {
    const keys = list.split(',').map(k => k.trim()).filter(Boolean);
    const link = (k, t) => `<a class="latex-ref" href="#${esc(ctx.uid + '-' + k)}">${t}</a>`;
    const kindOf = (l) => (l.type === 'equation' && l.appendix ? 'equation' : l.type);
    const word = (l, many) => {
      const own = ctx.crefNames[kindOf(l)];
      const set = own && how !== 'auto' && (own[how === 'Cref' ? 'C' : 'c'] || own.c || own.C);
      if (set) { const w = plainText(ctx, set[many ? 1 : 0]); return how === 'Cref' && !own.C ? w[0].toUpperCase() + w.slice(1) : w; }
      const def = ctx.theorems[l.type];
      let one = (def && def.title) || ctx.names[l.type];
      if (one && how !== 'auto' && ctx.cleveref && !ctx.zh) { // the words of the cleveref package
        const cut = how === 'cref' && !ctx.cleveref.full && { figure: 'fig.', equation: 'eq.' }[l.type];
        if (cut) { const w = many ? cut.replace('.', 's.') : cut; return ctx.cleveref.capital ? w[0].toUpperCase() + w.slice(1) : w; }
        if (how === 'cref' && !ctx.cleveref.capital) one = one[0].toLowerCase() + one.slice(1);
      }
      if (how === 'auto' && !ctx.zh) { // hyperref's words, or what \sectionautorefname says
        const given = ctx.autoNames[l.type];
        if (given !== undefined) return plainText(ctx, given);
        if (/^(?:sub)*section$|^(?:sub)?paragraph$|^item$|^footnote$|^part$/.test(l.type) && one) return one.toLowerCase();
      }
      if (!one || !many || ctx.zh) return one || '';
      return /y$/.test(one) ? one.slice(0, -1) + 'ies' : /ma$|x$/.test(one) ? one + (/x$/.test(one) ? 'es' : 's') : one + 's';
    };
    const num = (k, l) => link(k, l ? (how !== 'auto' && l.type === 'equation' && !/^\(/.test(l.num) && l.num ? `(${esc(l.num)})` : esc(l.num || ctx.names.above)) : '??');
    const groups = [];
    for (const k of keys) {
      const l = ctx.labels[k], type = l ? kindOf(l) : null, g = groups.find(x => x.type === type);
      if (g && type) g.keys.push(k); else groups.push({ type, l, keys: [k] });
    }
    const join = (parts) => (parts.length < 2 ? parts.join('') : (parts.length > 2 ? parts.slice(0, -1).join(', ') + (ctx.zh ? '' : ',') : parts[0]) + ctx.names.and + parts[parts.length - 1]);
    return join(groups.map(g => {
      const w = g.l ? word(g.l, g.keys.length > 1) : '';
      return (w ? esc(w) + '&nbsp;' : '') + join(g.keys.map(k => num(k, ctx.labels[k])));
    }));
  }

  // \tableofcontents
  function contents(ctx) {
    const list = ctx.toc.filter(e => e.level <= ctx.counters.tocdepth);
    if (!list.length) return '';
    const least = Math.min(...list.map(e => e.level));
    // On pages the title is a heading of the paper, and each entry ends with
    // dots and the number of its page, which the pages fill in.
    const title = ofPaper() ? `<h${ctx.chapters ? 3 : 2} class="latex-toc-title">${esc(ctx.names.contents)}</h${ctx.chapters ? 3 : 2}>` : `<p class="latex-toc-title">${esc(ctx.names.contents)}</p>`;
    const end = (e) => (ofPaper() ? `<span class="latex-fill latex-toc-dots"></span><span class="latex-toc-page" data-page-of="${esc(e.id)}"></span>` : '');
    return `<div class="latex-toc" role="navigation">${title}` + list.map(e =>
      `<p class="latex-toc-entry latex-toc-${Math.min(4, e.level - least + 1)}"><a href="#${esc(e.id)}">${e.num ? `<span class="latex-toc-num">${esc(e.num)}</span>` : ''}${e.html}</a>${end(e)}</p>`).join('') + '</div>';
  }

  // ── Counters ──
  // ctx.counters holds the values, ctx.formats what a paper made of \the…,
  // ctx.within which counter sets another one back, and ctx.prefix whose
  // number a number starts with ("2.3").
  const counterName = (n) => { n = n.trim(); return n === 'lstlisting' ? 'listing' : n; };
  function step(ctx, name, by) {
    ctx.counters[name] = (ctx.counters[name] || 0) + (by === undefined ? 1 : by);
    const back = (of, depth) => {
      for (const k in ctx.within) if (ctx.within[k] === of && k !== of) { ctx.counters[k] = 0; if (depth < 8) back(k, depth + 1); }
    };
    back(name, 0);
  }
  // Counters in a piece of TeX, as their numbers: \Alph{section}.\arabic{figure}
  function withNumbers(ctx, tex, depth) {
    return tex.replace(/\\the([a-zA-Z]+)\s*/g, (m, c) => (c === 'parentequation' ? ctx.parentEquation || '' : counterName(c) in ctx.counters ? theOf(ctx, c, (depth || 0) + 1) : m))
      .replace(/\\(arabic|alph|Alph|roman|Roman|fnsymbol)\s*(?:\{\s*(?:\\value\s*\{)?([a-zA-Z@]+)\}?\s*\}|\\value\s*\{([a-zA-Z@]+)\})/g, (m, how, a, b) => hx.packages.countAs(how, ctx.counters[counterName(a || b)]))
      .replace(/\\value\s*\{([a-zA-Z@]+)\}/g, (m, c) => String(ctx.counters[counterName(c)] || 0));
  }
  function theOf(ctx, name, depth) {
    name = counterName(name);
    const own = ctx.formats[name], n = ctx.counters[name] || 0;
    if (own !== undefined && !(depth > 8)) return plainText(ctx, withNumbers(ctx, own, depth).replace(/\$/g, ''));
    if (name === 'part') return hx.packages.countAs('Roman', n);
    if (name === (ctx.chapters ? 'chapter' : 'section') && ctx.appendix) return hx.packages.countAs('Alph', n || 1);
    if (name === 'section' && ctx.chapters) return `${theOf(ctx, 'chapter', depth)}.${n}`;
    if (name === 'subsection' || name === 'subsubsection' || name === 'paragraph') return `${theOf(ctx, ctx.within[name], depth)}.${n}`;
    if (/^enumi+v?$/.test(name)) return hx.packages.countAs({ enumi: 'arabic', enumii: 'alph', enumiii: 'roman', enumiv: 'Alph' }[name] || 'arabic', n);
    // Before the first section, a number has no "0." in front of it.
    if (ctx.prefix[name] && ctx.counters[ctx.prefix[name]]) return `${theOf(ctx, ctx.prefix[name], depth)}.${n}`;
    return String(n);
  }
  const COUNTER_CMD = 'hxthe|setcounter|addtocounter|stepcounter|refstepcounter|newcounter|numberwithin|counterwithin|counterwithout|hxreset|hxname';
  // Carries out the command that starts at `end` of s; where it stops.
  function counterCommand(ctx, name, s, end) {
    const star = s[end] === '*';
    if (star) end++;
    const a = readArg(s, end);
    if (!a || !a.content) return end;
    const c = counterName(a.content);
    if (name === 'stepcounter' || name === 'refstepcounter') {
      step(ctx, c);
      if (name === 'refstepcounter') ctx.currentRef = { num: theOf(ctx, c), type: c };
      return a.end;
    }
    if (name === 'newcounter') {
      const o = readOptional(s, a.end);
      if (!ctx.counters[c]) ctx.counters[c] = 0;
      if (o) ctx.within[c] = counterName(o.content);
      return o ? o.end : a.end;
    }
    const o = name.startsWith('number') || name.startsWith('counter') ? readOptional(s, a.end) : null;
    const b = readGroup(s, (o || a).end);
    if (!b) return a.end;
    if (name === 'hxname') rename(ctx, c, b.content);
    else if (name === 'hxthe') ctx.formats[c] = b.content;
    else if (name === 'counterwithout') { delete ctx.within[c]; delete ctx.prefix[c]; delete ctx.formats[c]; }
    else if (name === 'hxreset') ctx.within[c] = counterName(b.content);
    else if (name === 'numberwithin' || name === 'counterwithin') {
      ctx.within[c] = counterName(b.content);
      if (!star) { ctx.prefix[c] = ctx.within[c]; delete ctx.formats[c]; }
    } else {
      const v = withNumbers(ctx, stripMarks(b.content)).replace(/\s+/g, '').match(/[-+]?\d+/g);
      const sum = v ? v.reduce((x, y) => x + +y, 0) : 0;
      ctx.counters[c] = name === 'setcounter' ? sum : (ctx.counters[c] || 0) + sum;
    }
    return b.end;
  }
  // Carries out all of them in s, and leaves them out.
  function counterCommands(ctx, s) {
    const re = new RegExp(`\\\\(${COUNTER_CMD})(?![a-zA-Z])`, 'g');
    let out = '', last = 0;
    for (let m; (m = re.exec(s));) {
      out += s.slice(last, m.index);
      last = re.lastIndex = Math.max(re.lastIndex, counterCommand(ctx, m[1], s, re.lastIndex));
    }
    return out + s.slice(last);
  }
  const HEAD_LEVEL = { part: 0, chapter: 0, section: 1, subsection: 2, subsubsection: 3, paragraph: 4 };
  // The number of the next heading of this kind, or ''.
  function stepHeading(ctx, kind) {
    if (HEAD_LEVEL[kind] > ctx.counters.secnumdepth) return '';
    if (kind === 'chapter' && !ctx.chapters) return '';
    step(ctx, kind);
    return theOf(ctx, kind);
  }
  function startAppendix(ctx) {
    ctx.appendix = true;
    ctx.counters[ctx.chapters ? 'chapter' : 'section'] = 0;
    ctx.counters.subsection = ctx.counters.subsubsection = 0;
    delete ctx.formats[ctx.chapters ? 'chapter' : 'section'];
  }

  // \captionsetup[figure]{name=Fig., labelsep=period, labelformat=empty}
  function captionSetup(ctx, type, opts) {
    const at = ctx.captions[type] = { ...ctx.captions[type] };
    const name = optionOf(opts, 'name'), sep = optionOf(opts, 'labelsep'), fmt = optionOf(opts, 'labelformat');
    if (name) at.name = name;
    if (sep) at.sep = { period: '.', colon: ':', endash: ' –', none: '', space: '', quad: '', newline: '' }[sep];
    if (fmt) at.bare = fmt === 'empty';
    const just = optionOf(opts, 'justification'), single = optionOf(opts, 'singlelinecheck') || optionOf(opts, 'slc');
    if (just) at.just = /^cent(?:ering|erfirst)$/i.test(just) ? 'center' : /^raggedright$/i.test(just) ? 'left' : /^raggedleft$/i.test(just) ? 'right' : '';
    if (single) at.flush = /^(?:false|off|no|0)$/i.test(single);
  }

  // How a caption is set. As in LaTeX one that fits on a line is centred and a
  // longer one is a justified block (hatex.css); these are the exceptions.
  function capClasses(ctx, kind, tex) {
    const own = { ...ctx.captions[''], ...ctx.captions[kind] };
    const said = /^\s*(?:\u0005\d+\u0005\s*)?\{?\s*\\(centering|raggedright)(?![a-zA-Z])/.exec(tex);
    const just = said ? (said[1] === 'centering' ? 'center' : 'left') : own.just;
    return (just ? ` latex-cap-${just}` : '') + (own.flush ? ' latex-cap-flush' : '');
  }
  const capAttr = (ctx, kind, tex) => { const c = capClasses(ctx, kind, tex).trim(); return c ? ` class="${c}"` : ''; };

  // What a scaling comes to, for a printed page: w=0.9 of the line, m=1 at
  // most the line, s=0.8 times, p=291 or h=113 pixels wide or high.
  function scaleOf(name, said, other) {
    const line = (v) => { const x = /^\s*([\d.]*)\s*\\(?:line|text|column|h)(?:width|size)\s*$/.exec(v); return x && +(x[1] || 1); };
    const px = (v) => { const x = /^\s*([\d.]+)\s*(pt|bp|in|cm|mm|pc)\s*$/.exec(v); return x && +(x[1] * { pt: 1.3284, bp: 1.3333, in: 96, cm: 37.795, mm: 3.7795, pc: 15.94 }[x[2]]).toFixed(2); };
    if (name === 'scalebox') return parseFloat(said) > 0 ? `s=${parseFloat(said)}` : '';
    if (name !== 'adjustbox') return line(said) ? `w=${line(said)}` : px(said) ? `p=${px(said)}` : px(other) ? `h=${px(other)}` : '';
    const key = (k) => (new RegExp(`(?:^|,)\\s*${k}\\s*=\\s*([^,]*)`).exec(said) || [])[1] || '';
    const w = key('width'), most = key('max\\s+width'), by = key('scale');
    return line(w) ? `w=${line(w)}` : px(w) ? `p=${px(w)}` : line(most) ? `m=${line(most)}` : parseFloat(by) > 0 ? `s=${parseFloat(by)}` : px(key('height')) ? `h=${px(key('height'))}` : '';
  }
  // \resizebox{w}{h}{X}, \scalebox{s}{X}, \adjustbox{opts}{X}, \rotatebox{a}{X} → X
  function unwrapBoxes(s) {
    const re = /\\(resizebox\*?|scalebox|adjustbox|rotatebox)(?![a-zA-Z])/g;
    const skip = { resizebox: 2, 'resizebox*': 2, scalebox: 1, adjustbox: 1, rotatebox: 1 };
    let m;
    while ((m = re.exec(s))) {
      let i = m.index + m[0].length;
      const o = readOptional(s, i); if (o) i = o.end;
      for (let k = 0; k < skip[m[1]]; k++) { const g = readGroup(s, i); if (!g) break; i = g.end; }
      const body = readGroup(s, i);
      if (!body) continue;
      if (/^(?:rotatebox|scalebox)$/.test(m[1]) && !/\\(?:includegraphics|begin|input|item)(?![a-zA-Z])/.test(body.content)) continue; // words: renderCommand
      const fit = m[1].startsWith('resizebox') || m[1] === 'adjustbox';
      // What the scaling comes to, for a printed page: w=0.9 of the line, s=0.8.
      const arg = readGroup(s, m.index + m[0].length), other = m[1].startsWith('resizebox') && arg && readGroup(s, arg.end);
      const by = m[1] !== 'scalebox' || /\\begin\s*\{(?:tabular|tabu|array)/.test(body.content) ? scaleOf(m[1], arg ? arg.content : '', other ? other.content : '') : '';
      s = s.slice(0, m.index) +
        (fit || by ? `\\begin{latexfit}[${by}]` + body.content + '\\end{latexfit}' : body.content) + s.slice(body.end);
      re.lastIndex = m.index;
    }
    return s;
  }

  // TikZ libraries a picture needs, guessed from what it uses, so posts don't
  // have to remember \usetikzlibrary.
  const TIKZ_LIBS = [
    [/(?:above|below|left|right)\s*=\s*(?:[^,\]\n]*\s+)?of\s|node distance|(?:above|below) (?:left|right)=/, 'positioning'],
    [/-\{|\}-|Stealth|Latex\[|\bTo\[|Circle\]|Bar\]|Square\]|arrows\.meta/, 'arrows.meta'],
    [/\(\$|\$\)|let\s+\\p|\\pgfextra|\bcalc\b/, 'calc'],
    [/\bfit\s*=/, 'fit'],
    [/on background layer|background rectangle|framed\]|show background/, 'backgrounds'],
    [/\b(?:ellipse|diamond|trapezium|regular polygon|star|cylinder|semicircle|kite|dart)\b/, 'shapes.geometric'],
    [/rounded rectangle|cross out|strike out|forbidden sign|\bchamfered rectangle\b/, 'shapes.misc'],
    [/\bcloud\b|\bstarburst\b|\bsignal\b|\btape\b|\bmagnifying glass\b/, 'shapes.symbols'],
    [/rectangle split/, 'shapes.multipart'],
    [/single arrow|double arrow|arrow box/, 'shapes.arrows'],
    [/\bcallout\b/, 'shapes.callouts'],
    [/\bstart chain\b|\bon chain\b|\bjoin\s*=|\bchain\b/, 'chains'],
    [/\\matrix|matrix of (?:nodes|math nodes)/, 'matrix'],
    [/decoration\s*=\s*\{?\s*(?:brace|mirror|bracket)|\bdecorate\b/, 'decorations.pathreplacing'],
    [/decoration\s*=\s*\{?\s*(?:snake|coil|zigzag|bumps|random steps|wave)/, 'decorations.pathmorphing'],
    [/decoration\s*=\s*\{?\s*(?:markings|text along path|text effects)/, 'decorations.markings'],
    [/pattern\s*=/, 'patterns'],
    [/name path|name intersections/, 'intersections'],
    [/canvas is |plane origin|\bz\s*=\s*\{/, '3d'],
    [/drop shadow|copy shadow|circular drop shadow/, 'shadows'],
    [/spy using|spy scope/, 'spy'],
    [/\bedge node\b|\bto\s*\[[^\]]*"/, 'quotes'],
    [/\\tikzmath|\bevaluate\s*=/, 'math'],
    [/\bmindmap\b|\bconcept\b/, 'mindmap'],
    [/\bfolder\b|\bgrow via three points\b/, 'trees'],
    [/\bbarchart\b|\bdatavisualization\b/, 'datavisualization'],
    [/\bpin\b|\blabel distance\b|\bcoordinate label\b/, 'positioning'],
  ];

  function tikzLibrariesFor(code) {
    const found = new Set();
    TIKZ_LIBS.forEach(([re, lib]) => { if (re.test(code)) found.add(lib); });
    return found;
  }

  // tikzpicture / tikzcd → <script type="text/tikz">, which TikZJax (loaded
  // on demand by the page) compiles to SVG in the browser.
  function extractTikz(ctx, s) {
    // One pass in document order: a \usetikzlibrary applies to the pictures
    // after it (as in LaTeX), so adding one later doesn't change the earlier
    // pictures — and their pre-rendered SVGs stay valid.
    return s.replace(/\\usetikzlibrary\s*\{([^}]*)\}|\\begin\{(tikzpicture|tikzcd)\}[\s\S]*?\\end\{\2\}/g, (whole, declared, env) => {
      if (declared !== undefined) {
        declared.split(',').map(x => x.trim()).filter(Boolean).forEach(l => ctx.tikzLibs.add(l));
        return '';
      }
      let m = stripMarks(whole).replace(/\\hxtab\{\w+\}\{[^{}]*\}/g, '');
      const packages = {};
      if (env === 'tikzcd') packages['tikz-cd'] = '';
      if (ctx.tikzPgfplots || /\\begin\{(axis|semilogxaxis|semilogyaxis|loglogaxis|polaraxis)\}|\\addplot/.test(m)) {
        packages.pgfplots = '';
      }
      // Only colours and macros this picture uses go into its preamble, so an
      // unrelated \definecolor elsewhere doesn't change the hash (and thereby
      // invalidate the pre-rendered SVG).
      const preamble = ctx.tikzPreamble.filter(p =>
        p.color ? new RegExp('(^|[^a-zA-Z0-9])' + p.color.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-zA-Z0-9]|$)').test(m)
        : p.macro ? new RegExp('\\\\' + p.macro + '(?![a-zA-Z])').test(m)
        : true).map(p => p.text);
      if (/\\(mathbb|mathfrak|text|operatorname|boldsymbol)\b|\\begin\{(align|pmatrix|bmatrix|cases)/.test(m + preamble.join(''))) {
        packages.amsmath = ''; packages.amssymb = '';
      }
      const libs = new Set([...ctx.tikzLibs, ...tikzLibrariesFor(m)]);
      // Neural-network styles ship with the site; pull them in when used.
      if (/\\usennstyles|\bnn(?:conv|pool|fc|act|norm|attn|embed|out|data|loss|enc|dec|codec|feat|sum|flow|skip|back|label|group|grouplabel|brace|box|featmap|fm)\b|\[\s*nn\s*[,\]]/.test(m) && hx.nnPreamble) {
        preamble.unshift(hx.nnPreamble);
        ['positioning', 'arrows.meta', 'calc', 'fit', 'backgrounds', 'shapes.geometric', 'decorations.pathreplacing'].forEach(l => libs.add(l));
      }
      const attrs = [
        libs.size ? `data-tikz-libraries="${esc([...libs].sort().join(','))}"` : '',
        Object.keys(packages).length ? `data-tex-packages="${esc(JSON.stringify(packages))}"` : '',
        preamble.length ? `data-add-to-preamble="${esc(preamble.join('\n'))}"` : '',
      ].filter(Boolean).join(' ');
      const code = m.replace(/\\usennstyles\b/g, '').replace(/<\/(script)/gi, '<\\/$1');
      // The page looks for a pre-rendered notes/tikz/<hash>.svg first and only
      // hands the (inert) script to TikZJax when there is none.
      const hash = fnv1a(attrs + '\n' + code);
      return slot(ctx, `<div class="latex-tikz" data-tikz-hash="${hash}"><script type="text/x-tikz" ${attrs}>${code}</script></div>`, true);
    });
  }

  function fnv1a(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, '0');
  }

  function slot(ctx, html, block) {
    ctx.slots.push({ html, block });
    return SLOT + (ctx.slots.length - 1) + SLOT;
  }

  function codeBlock(code, lang, size, look = {}) {
    lang = String(lang || '').toLowerCase();
    const P = window.Prism;
    const grammar = P && P.languages[lang];
    // breakatwhitespace: no line ends at the hyphen of a word.
    const body = grammar ? P.highlight(code, grammar, lang) : look.spaces ? esc(code).replace(/[^\s<>&;]{1,30}-[^\s<>&;]{1,30}/g, '<span class="latex-code-word">$&</span>') : esc(code);
    const cls = 'language-' + (grammar ? lang : 'plaintext');
    const css = [], paint = (c) => { const v = c && safeColor(c[0], c[1]); return v && v !== 'inherit' ? v : ''; }, dim = (v, or) => (/^-?[\d.]+(?:pt|em|ex|cm|mm|in)$/.test(v || '') ? v : or);
    if (size && size !== 1) css.push(`--hx-code:${size}`, `--hx-code-line:${leadOf(size)}`);
    if (look.wrap && look.indent && dim(look.indent, '')) css.push(`--hx-hang:${dim(look.indent, '0pt')}`);
    if (paint(look.back)) css.push(`--hx-code-back:${paint(look.back)}`);
    if (look.frame) css.push(`--hx-code-rule:${paint(look.rule) || 'currentColor'}`);
    if (look.sep || look.frame || look.back) css.push(`--hx-code-sep:${dim(look.sep, '3pt')}`);
    const sides = /^(?:single|shadowbox|TRBL|trbl)$/.test(look.frame) ? 'box' : /^(?:lines|tb|bt)$/.test(look.frame) ? 'lines' : look.frame === 'leftline' || look.frame === 'l' ? 'left' : look.frame ? 'box' : '';
    for (const [k, v] of [['left', look.left], ['right', look.right], ['in-left', look.inLeft], ['in-right', look.inRight]]) if (dim(v, '')) css.push(`--hx-code-${k}:${v}`);
    if (look.cell) css.push(`--hx-cell:${look.cell}`);
    ['key', 'note', 'text'].forEach((k, i) => {
      const how = look.styles && look.styles[i];
      if (how) css.push(`--hx-${k}:${paint(how.colour) || 'inherit'}`, `--hx-${k}-w:${how.bold ? 700 : 400}`, `--hx-${k}-s:${how.italic ? 'italic' : 'normal'}`);
    });
    const n = look.number, right = n && n.side === 'right';
    if (n) css.push(`--hx-num-sep:${dim(n.sep, '10pt')}`, ...(n.size ? [`--hx-num-size:${+(n.size / (size || 1)).toFixed(3)}em`, `--hx-num-top:${+(0.87 * ((size || 1) / n.size - 1)).toFixed(3)}em`] : []), ...(paint(n.colour) ? [`--hx-num-ink:${paint(n.colour)}`] : []));
    const kinds = [look.kind, look.wrap === false ? 'latex-code-long' : '', sides && `latex-code-${sides}`, paint(look.back) && 'latex-code-back', look.cell && 'latex-code-fixed', n && 'latex-code-num', right && 'right'].filter(Boolean).join(' ');
    return `<pre class="${cls}${kinds ? ' ' + kinds : ''}"${css.length ? ` style="${css.join(';')}"` : ''}><code class="${cls}"${n ? ` data-first="${n.first}" data-step="${n.step}"` : ''}>${body}</code></pre>`;
  }

  const joined = (tokens) => tokens.map(t => (/^\\[a-zA-Z]+$/.test(t.text) ? t.text + ' ' : t.text)).join('');
  // What a KaTeX macro reads: opt() a [bracket], arg() a {group}, star(), more()
  // whether another {group} follows, and paired() a "( … )" with its mates.
  function reader(c) {
    const next = () => { c.consumeSpaces(); return c.future().text; };
    const MATE = { '(': ')', '[': ']', '|': '|', '\\{': '\\}' };
    return {
      opt(dflt) {
        if (next() !== '[') return dflt;
        c.popToken();
        return joined(c.consumeArg([']']).tokens.slice().reverse());
      },
      arg: () => { next(); return joined(c.consumeArg().tokens.slice().reverse()); },
      star: () => next() === '*' && !!c.popToken(),
      more: () => next() === '{',
      paired() {
        const open = next(), close = MATE[open];
        if (!close) return null;
        c.popToken();
        const got = [];
        for (let depth = 1, braces = 0; ;) {
          const t = c.future();
          if (t.text === 'EOF' || (t.text === '}' && !braces)) break;
          c.popToken();
          if (t.text === '{') braces++;
          else if (t.text === '}') braces--;
          else if (!braces && t.text === close && --depth === 0) break;
          else if (!braces && t.text === open && open !== close) depth++;
          got.push(t);
        }
        return { open, text: joined(got), close };
      },
    };
  }
  const macro = (fn) => (c) => fn(reader(c));
  // A KaTeX macro whose first argument is optional.
  function withDefault(body, dflt) {
    // The rest are KaTeX's to read: #2 is its #1.
    return macro((r) => { const first = r.opt(dflt); return body.replace(/#(\d)/g, (m, n) => (n === '1' ? first : '#' + (n - 1))); });
  }
  // \DeclarePairedDelimiter: \abs{x}, \abs*{x} grows, \abs[\big]{x}.
  function delimiter(left, right, nargs, body) {
    return macro((r) => {
      const star = r.star(), size = r.opt('').trim(), args = [];
      for (let k = 0; k < nargs; k++) args.push(r.arg());
      const big = /^\\([bB]igg?)[lr]?$/.exec(size);
      const [a, b, mid] = star ? ['\\left', '\\right', '\\middle'] : big ? [`\\${big[1]}l`, `\\${big[1]}r`, `\\${big[1]}`] : ['\\mathopen{', '\\mathclose{', ''];
      const inner = body.replace(/#(\d)/g, (m, n) => args[n - 1] || '').replace(/\\delimsize(?![a-zA-Z])/g, mid);
      return star || big ? `${a}${left || '.'}${inner}${b}${right || '.'}` : `${a}${left}}${inner}${b}${right}}`;
    });
  }
  const around = (l, r2) => macro((r) => {
    const star = r.star(), size = r.opt('').trim(), x = r.arg();
    return star && !size ? `${l}${x}${r2}` : /^\\[bB]igg?$/.test(size) ? `${size}l${l}${x}${size}r${r2}` : `\\left${l}${x}\\right${r2}`;
  });
  const D = '\\mathrm{d}';
  const derivative = (d) => macro((r) => {
    r.star();
    const n = r.opt(''), f = r.arg();
    const p = n ? `^{${n}}` : '';
    if (!r.more()) return `\\frac{${d}${p}}{${d} ${f}${p}}`;
    const x = r.arg();
    if (d !== D && r.more()) { const y = r.arg(); return `\\frac{${d}^{2} ${f}}{${d} ${x}\\,${d} ${y}}`; }
    return `\\frac{${d}${p} ${f}}{${d} ${x}${p}}`;
  });
  const pair = (l, m, r2) => macro((r) => { r.star(); const a = r.arg(), b = r.more() ? r.arg() : a; return `\\left${l} ${a}${m}${b}\\right${r2}`; });
  const units = (t, own) => hx.packages.unit(t, own);
  const num = (t) => hx.packages.number(t);
  // number and unit; "%" and "°" of an angle stand right behind.
  const quantity = (n, u, own) => `${num(n)}${/^\s*\\(?:degree|arcminute|arcsecond)\s*$/.test(u) ? '' : '\\,'}${units(u, own)}`;
  const series = (list, u, own) => {
    const all = list.split(';').map(x => num(x.trim()) + (u ? '\\,' + units(u, own) : ''));
    return all.length < 2 ? all.join('') : `${all.slice(0, -1).join(',\\ ')}\\text{ and }${all[all.length - 1]}`;
  };
  // siunitx and mhchem, in a formula or in running text: name → fn(reader).
  const SI = (own) => ({
    num: (r) => { r.opt(''); return num(r.arg()); },
    SI: (r) => { r.opt(''); const n = r.arg(), pre = r.opt(''); return (pre ? units(pre, own) : '') + quantity(n, r.arg(), own); },
    qty: (r) => { r.opt(''); const n = r.arg(); return quantity(n, r.arg(), own); },
    si: (r) => { r.opt(''); return units(r.arg(), own); },
    unit: (r) => { r.opt(''); return units(r.arg(), own); },
    ang: (r) => { r.opt(''); return r.arg().split(';').map((x, k) => (x.trim() ? num(x) + ['^{\\circ}', "'", "''"][k] : '')).join(''); },
    numrange: (r) => { r.opt(''); const a = r.arg(); return `${num(a)}\\text{–}${num(r.arg())}`; },
    SIrange: (r) => { r.opt(''); const a = r.arg(), b = r.arg(); return `${num(a)}\\text{–}${quantity(b, r.arg(), own)}`; },
    qtyrange: (r) => { r.opt(''); const a = r.arg(), b = r.arg(); return `${num(a)}\\text{–}${quantity(b, r.arg(), own)}`; },
    numlist: (r) => { r.opt(''); return series(r.arg(), '', own); },
    SIlist: (r) => { r.opt(''); const a = r.arg(); return series(a, r.arg(), own); },
    qtylist: (r) => { r.opt(''); const a = r.arg(); return series(a, r.arg(), own); },
    numproduct: (r) => { r.opt(''); return r.arg().split('x').map(num).join('\\times '); },
    qtyproduct: (r) => { r.opt(''); const a = r.arg(); return a.split('x').map(num).join('\\times ') + '\\,' + units(r.arg(), own); },
    ce: (r) => hx.packages.chem(r.arg()),
    pu: (r) => { const m = /^\s*([-+\d.eE]*)\s*([^]*)$/.exec(r.arg()); return (m[1] ? num(m[1]) + '\\,' : '') + units(m[2], own); },
  });

  // Commands of common packages that KaTeX lacks.
  const MATH_MACROS = {
    '\\mbox': '\\text{#1}', '\\emph': '\\textit{#1}', '\\mathlarger': '#1', '\\larger': '', '\\smaller': '', '\\textglotstop': 'ʔ', '\\Bar': '\\bar',
'\\Hat': '\\hat', '\\Tilde': '\\tilde', '\\Vec': '\\vec', '\\Dot': '\\dot', '\\Ddot': '\\ddot', '\\Check': '\\check',
    '\\ensuremath': '#1', '\\xspace': '', '\\mathds': '\\mathbb{#1}', '\\mathbbm': '\\mathbb{#1}', '\\mathbbmss': '\\mathbb{#1}',
    '\\nicefrac': '{#1}/{#2}', '\\sfrac': '{#1}/{#2}', '\\textsc': '\\text{#1}', '\\textsl': '\\textit{#1}', '\\boldmath': '', '\\unboldmath': '',
    '\\mathpzc': '\\mathcal{#1}', '\\mathbold': '\\boldsymbol{#1}',
    '\\intertext': '\\text{#1}', '\\eqdef': '\\stackrel{\\text{def}}{=}', '\\triangleq': '\\mathrel{\\stackrel{\\tiny\\triangle}{=}}',
    '\\protect': '', '\\relax': '', '\\displaylimits': '', '\\hfill': '\\quad', '\\allowdisplaybreaks': '', '\\linebreak': '', '\\medspace': '\\:', '\\checkmark': '✓', '\\mathsmaller': '#1',
    '\\scaleobj': '#2', '\\hdots': '\\ldots',
    // amsmath, mathtools and their neighbours
    '\\cancelto': '{\\cancel{#2}}^{#1}', '\\sideset': '\\mathop{\\vphantom{#3}#1#3\\nolimits#2}\\limits', '\\shoveright': '#1', '\\shoveleft': '#1', '\\shortintertext': '\\text{#1}',
    '\\hdotsfor': macro((r) => { r.opt(''); return Array(Math.min(40, Math.max(1, parseInt(r.arg(), 10) || 1))).fill('\\cdots').join('&'); }),
    '\\strut': '\\vphantom{(}', '\\prescript': '{\\vphantom{#3}}^{#1}_{#2}#3', '\\adjustlimits': '', '\\splitfrac': '{\\genfrac{}{}{0pt}{}{#1\\hfill}{\\hfill #2}}', '\\splitdfrac': '{\\genfrac{}{}{0pt}{0}{#1}{#2}}',
    '\\tensor': macro((r) => { r.star(); return `{${r.arg()}}${staggered(r.arg())}`; }), '\\indices': macro((r) => staggered(r.arg())),
    '\\shortleftarrow': '\\leftarrow', '\\shortrightarrow': '\\rightarrow', '\\widebar': '\\overline{#1}', '\\dddot': '\\overset{\\textstyle ...}{#1}', '\\ddddot': '\\overset{\\textstyle ....}{#1}', '\\vv': '\\overrightarrow{#1}',
    '\\centernot': '\\not', '\\notiff': '\\not\\iff', '\\bordermatrix': '\\begin{pmatrix}#1\\end{pmatrix}', '\\bigtimes': '\\mathop{\\vcenter{\\Large\\times}}', '\\bigast': '\\mathop{\\vcenter{\\Large\\ast}}',
    '\\indep': '\\mathrel{\\perp\\!\\!\\!\\perp}', '\\given': '\\mid ', '\\defeq': '\\coloneqq', '\\eqdefU': '\\coloneqq', '\\coloneq': '\\coloneqq', '\\lcm': '\\operatorname{lcm}', '\\textnumero': '№', '\\mathbbold': '\\mathbb{#1}', '\\bbmone': '\\mathbb{1}',
    '\\underbracket': '\\underbrace{#1}', '\\overbracket': '\\overbrace{#1}', '\\stackunder': '\\underset{#2}{#1}', '\\stackon': '\\overset{#2}{#1}', '\\underaccent': '\\underset{#1{}}{#2}', '\\accentset': '\\overset{#1}{#2}', '\\overunderset': '\\overset{#1}{\\underset{#2}{#3}}', '\\underoverset': '\\underset{#1}{\\overset{#2}{#3}}',
    '\\idotsint': '\\int\\cdots\\int', '\\mathversion': macro((r) => { r.arg(); return ''; }), '\\ooalign': macro((r) => { const p = r.arg().replace(/\\(?:hidewidth|hfil|hss)\s*/g, '').split(/\\(?:crcr|cr)\s*/).filter(x => x.trim()); return p.map((x, k) => (k < p.length - 1 ? `\\mathrlap{${x.replace(/\$/g, '')}}` : x.replace(/\$/g, ''))).join(''); }),
    '\\mathup': '\\mathrm{#1}', '\\symbf': '\\mathbf{#1}', '\\symbfit': '\\boldsymbol{#1}', '\\symbb': '\\mathbb{#1}', '\\symcal': '\\mathcal{#1}', '\\symscr': '\\mathscr{#1}', '\\symfrak': '\\mathfrak{#1}', '\\symup': '\\mathrm{#1}', '\\symrm': '\\mathrm{#1}', '\\symit': '\\mathit{#1}', '\\symsf': '\\mathsf{#1}', '\\symtt': '\\mathtt{#1}',
    '\\textsuperscript': '^{\\text{#1}}', '\\textsubscript': '_{\\text{#1}}', '\\textmd': '\\text{#1}', '\\textup': '\\text{#1}', '\\enquote': '\\text{“#1”}', '\\texorpdfstring': '#1', '\\uline': '\\underline{#1}', '\\ding': '', '\\nobreak': '', '\\nolinebreak': '', '\\allowbreak': '', '\\noindent': '', '\\centering': '', '\\par': '', '\\xmark': '✗', '\\cmark': '✓', '\\textdegree': '^{\\circ}', '\\E': '\\operatorname{E}', '\\Var': '\\operatorname{Var}', '\\Cov': '\\operatorname{Cov}',
    ...Object.fromEntries('alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi pi rho sigma tau upsilon phi chi psi omega'.split(' ').map((n, k) => ['\\up' + n, `\\text{${'αβγδεζηθικλμνξπρστυφχψω'[k]}}`])),
    '\\hxotextbf': '{\\bf\\text{#1}}', '\\hxotextit': '{\\it\\text{#1}}', '\\hxotextsl': '{\\it\\text{#1}}', '\\hxoemph': '{\\it\\text{#1}}', '\\hxotexttt': '{\\tt\\text{#1}}', '\\hxotextsc': '\\text{#1}', '\\hxotextsf': '{\\sf\\text{#1}}', '\\hxounderline': '\\underline{#1}',
    // physics
    '\\dv': derivative(D), '\\derivative': derivative(D), '\\odv': derivative(D), '\\pdv': derivative('\\partial'), '\\partialderivative': derivative('\\partial'), '\\fdv': derivative('\\delta'),
    '\\dd': macro((r) => { const n = r.opt(''); const p = n ? `^{${n}}` : ''; if (r.more()) return `\\,${D}${p}${r.arg()}`; const g = r.paired(); return `\\,${D}${p}${g ? `\\left${g.open}${g.text}\\right${g.close}` : ''}`; }),
    '\\abs': around('|', '|'), '\\norm': around('\\|', '\\|'), '\\eval': macro((r) => { r.star(); const g = r.more() ? null : r.paired(); return `\\left.${g ? g.text : r.arg()}\\right|`; }), '\\order': '\\mathcal{O}\\left(#1\\right)',
    '\\comm': pair('[', ',', ']'), '\\commutator': pair('[', ',', ']'), '\\acomm': pair('\\{', ',', '\\}'), '\\anticommutator': pair('\\{', ',', '\\}'), '\\pb': pair('\\{', ',', '\\}'), '\\poissonbracket': pair('\\{', ',', '\\}'),
    '\\ip': pair('\\langle', '\\middle|', '\\rangle'), '\\innerproduct': pair('\\langle', '\\middle|', '\\rangle'), '\\op': macro((r) => ketbra(r)), '\\dyad': macro((r) => ketbra(r)), '\\ketbra': macro((r) => ketbra(r)), '\\outerproduct': macro((r) => ketbra(r)),
    '\\expval': macro((r) => expval(r)), '\\ev': macro((r) => expval(r)), '\\expectationvalue': macro((r) => expval(r)), '\\mel': macro((r) => mel(r)), '\\matrixel': macro((r) => mel(r)), '\\matrixelement': macro((r) => mel(r)),
    '\\vb': macro((r) => `${r.star() ? '\\boldsymbol' : '\\mathbf'}{${r.arg()}}`), '\\va': macro((r) => { r.star(); return `\\vec{\\mathbf{${r.arg()}}}`; }), '\\vu': macro((r) => { r.star(); return `\\hat{\\mathbf{${r.arg()}}}`; }), '\\vdot': '\\cdot', '\\cross': '\\times',
    '\\grad': '\\nabla ', '\\curl': '\\nabla\\times ', '\\laplacian': '\\nabla^{2}', '\\divergence': '\\nabla\\cdot ', '\\flatfrac': '\\left.#1\\middle/#2\\right.', '\\qq': macro((r) => { r.star(); return `\\quad\\text{${r.arg()}}\\quad`; }), '\\qand': '\\quad\\text{and}\\quad', '\\qif': '\\quad\\text{if}\\quad',
    '\\tr': '\\operatorname{tr}', '\\Tr': '\\operatorname{Tr}', '\\rank': '\\operatorname{rank}', '\\Res': '\\operatorname{Res}', '\\erf': '\\operatorname{erf}',
  };
  for (const [name, sign] of Object.entries(hx.packages.UNIT)) { // \second in a formula, outside \si
    if (name.length > 3 && !/^(?:degree|gray|barn|knot|percent)$/.test(name)) MATH_MACROS['\\' + name] = `\\mathrm{${sign === '°C' ? '^{\\circ}C' : sign}}`;
  }
  function ketbra(r) { r.star(); const a = r.arg(), b = r.more() ? r.arg() : a; return `\\left|${a}\\right\\rangle\\!\\left\\langle ${b}\\right|`; }
  function expval(r) { r.star(); const a = r.arg(); return r.more() ? ((p) => `\\left\\langle ${p}\\middle|${a}\\middle|${p}\\right\\rangle`)(r.arg()) : `\\left\\langle ${a}\\right\\rangle`; }
  function mel(r) { r.star(); const a = r.arg(), b = r.arg(), c = r.arg(); return `\\left\\langle ${a}\\middle|${b}\\middle|${c}\\right\\rangle`; }
  // ^a_b, each index after the other
  const staggered = (t) => t.replace(/([_^])\s*(\{(?:[^{}]|\{[^{}]*\})*\}|\\[a-zA-Z]+\s*|[^\s_^{}])/g, '{}$1{$2}');
  function katexMacros(ctx, source) {
    const all = Object.assign({}, MATH_MACROS), si = SI(ctx.units);
    for (const k in si) all['\\' + k] = macro(si[k]);
    // physics' \qty(x) against siunitx's \qty{1}{\metre}
    all['\\qty'] = macro((r) => { const star = r.star(), g = star ? null : r.paired(); return g ? `\\left${g.open}${g.text}\\right${g.close}` : si.qty(r); });
    all['\\quantity'] = all['\\qty'];
    if (/\\usepackage\s*(?:\[[^\]]*\])?\s*\{[^}]*\bphysics\b/.test(source)) {
      all['\\div'] = '\\nabla\\cdot ';
      all['\\braket'] = pair('\\langle', '\\middle|', '\\rangle');
    }
    return all;
  }

  // The value of `name` in "a=1, name={x, y}".
  // [key, value] of each "key=value"; null for a key alone.
  function keysIn(text) {
    const out = [];
    let depth = 0, at = 0;
    for (let i = 0; i <= text.length; i++) {
      const c = text[i];
      if (c === '\\') { i++; continue; }
      if (c === '{') depth++; else if (c === '}') depth--;
      if (i < text.length && (c !== ',' || depth > 0)) continue;
      const part = text.slice(at, i).trim(), eq = part.indexOf('=');
      at = i + 1;
      if (!part) continue;
      let v = eq < 0 ? null : part.slice(eq + 1).trim();
      if (v && v[0] === '{') { const g = readGroup(v, 0); if (g && g.end === v.length) v = g.content; }
      out.push([(eq < 0 ? part : part.slice(0, eq)).trim().replace(/\s+/g, ' '), v]);
    }
    return out;
  }
  function optionOf(opts, name) {
    const h = new RegExp(`(?:^|,)\\s*${name}\\s*=\\s*`).exec(opts);
    if (!h) return '';
    const rest = opts.slice(h.index + h[0].length);
    const g = rest[0] === '{' ? readGroup(rest, 0) : null;
    return (g ? g.content : rest.split(',')[0]).trim();
  }

  function rename(ctx, what, tex) {
    const text = plainText(ctx, stripMarks(tex).replace(/\$?\\(?:black)?square\$?/, (m) => (/black/.test(m) ? '■' : '□')).replace(/\$/g, ''));
    ctx.names = { ...ctx.names, [what]: text };
  }

  // \newcommand / \def / \DeclareMathOperator / \newtheorem → registries.
  function collectDefinitions(ctx, s) {
    const re = /\\(theoremstyle|newcommand|renewcommand|providecommand|DeclareMathOperator|DeclarePairedDelimiterXPP|DeclarePairedDelimiterX|DeclarePairedDelimiter|DeclareRobustCommand|def|newtheorem|@addtoreset|floatname)(?![a-zA-Z])(\*?)/g;
    let out = '', last = 0, m;
    while ((m = re.exec(s))) {
      let i = m.index + m[0].length;
      const kind = m[1];
      if (kind === 'theoremstyle') {
        const g = readGroup(s, i); if (!g) continue;
        ctx.theoremStyle = g.content.trim();
        i = g.end;
      } else if (kind === 'newtheorem') {
        const env = readGroup(s, i); if (!env) continue;
        i = env.end;
        const shared = readOptional(s, i); if (shared) i = shared.end;
        const title = readGroup(s, i); if (!title) continue;
        i = title.end;
        const within = readOptional(s, i); if (within) i = within.end;
        ctx.theorems[env.content.trim()] = {
          title: title.content.trim(),
          style: ctx.theoremStyle || 'plain',
          counter: m[2] ? null : counterName(shared ? shared.content : env.content),
        };
        if (within && !m[2]) { const c = env.content.trim(); ctx.within[c] = ctx.prefix[c] = counterName(within.content); }
        if (!shared && !m[2]) ctx.counters[env.content.trim()] = 0;
      } else if (kind === '@addtoreset' || kind === 'floatname') {
        const a = readGroup(s, i), b = a && readGroup(s, a.end); if (!b) continue;
        out += s.slice(last, m.index) + `\\hx${kind === 'floatname' ? 'name' : 'reset'}{${a.content}}{${b.content}}`;
        last = re.lastIndex = b.end;
        continue;
      } else if (kind.startsWith('DeclarePaired')) {
        const n = readArg(s, i), o = kind === 'DeclarePairedDelimiter' ? null : readOptional(s, n.end);
        const g = [];
        for (let e = (o || n).end, k = kind.endsWith('XPP') ? 5 : kind.endsWith('X') ? 3 : 2; k > 0; k--) { const a = readArg(s, e); g.push(a); e = a.end; }
        const own = kind.endsWith('XPP') ? g.slice(1, 3).concat(g[4]) : g;
        const main = delimiter(stripMarks(own[0].content).trim(), stripMarks(own[1].content).trim(), o ? +o.content || 1 : 1, own[2] ? stripMarks(own[2].content) : '#1');
        ctx.katexMacros[n.content.trim()] = kind.endsWith('XPP') ? (c) => `${stripMarks(g[0].content)}${main(c)}${stripMarks(g[3].content)}` : main;
        i = g[g.length - 1].end;
      } else {
        let name, defArgs = 0;
        if (kind === 'def') {
          const nm = /^\s*\\([a-zA-Z]+)/.exec(s.slice(i)); if (!nm) continue;
          name = nm[1]; i += nm[0].length;
          const from = i;
          while (s[i] && s[i] !== '{') i++;
          defArgs = (s.slice(from, i).match(/#\d/g) || []).length;
        } else {
          const g = readArg(s, i); if (!g) continue;
          name = g.content.trim().replace(/^\\/, ''); i = g.end;
        }
        let nargs = defArgs;
        const n = readOptional(s, i);
        if (n && /^\d$/.test(n.content.trim())) { nargs = +n.content.trim(); i = n.end; }
        const dflt = readOptional(s, i); if (dflt) i = dflt.end;
        const body = readGroup(s, i); if (!body) continue;
        i = body.end;
        // How a number or a word like "Figure" is written, from here on.
        const the = /^(?:the([a-zA-Z]+)|(labelenumi{1,3}v?|labelitemi{1,3}v?))$/.exec(name);
        if (the && (the[2] || counterName(the[1]) in ctx.counters || /^(?:lstlisting|sub(?:figure|table)|tcbcounter|ALG@line)$/.test(the[1]))) {
          out += s.slice(last, m.index) + (/\\(?:if|csname|ifnum)/.test(body.content) ? '' : `\\hxthe{${the[2] || the[1]}}{${body.content}}`);
          last = re.lastIndex = i;
          continue;
        }
        if (name === 'arraystretch') {
          out += s.slice(last, m.index) + (/^\s*[\d.]+\s*$/.test(body.content) ? `\\hxtab{stretch}{${body.content.trim()}}` : '');
          last = re.lastIndex = i;
          continue;
        }
        const word = /^(figure|table|abstract|proof|contents|ref|bib|appendix|part|chapter|algorithm|lstlisting)name$/.exec(name) || (name === 'qedsymbol' ? [0, 'qed'] : null);
        if (word) {
          out += s.slice(last, m.index) + `\\hxname{${{ ref: 'references', bib: 'references', lstlisting: 'listing' }[word[1]] || word[1]}}{${body.content}}`;
          last = re.lastIndex = i;
          continue;
        }
        const expansion = stripMarks(kind === 'DeclareMathOperator'
          ? `\\operatorname${m[2] ? '*' : ''}{${body.content}}` : body.content);
        // The usual "independent of" sign is drawn with \mathpalette.
        if (/\\mathpalette/.test(body.content)) { ctx.katexMacros['\\' + name] = /\\perp|\\bot/.test(body.content) ? '\\mathrel{\\perp\\!\\!\\!\\perp}' : ''; out += s.slice(last, m.index); last = i; re.lastIndex = i; continue; }
        // Redefining a sectioning or reference command must not undo it here.
        if (kind === 'newcommand' || kind === 'DeclareMathOperator' || !/^(?:the[a-zA-Z]+|arraystretch|baselinestretch|(?:sub)*(?:section|paragraph)|cite[a-z]*|ref|label|caption|footnote)$/.test(name)) ctx.macros[name] = { nargs, body: expansion };
        // \let\old\x \renewcommand{\x}{…\x…} would never end.
        // In a formula \textbf stays KaTeX's own: \oldtextbf isn't known there.
        if (!new RegExp(`\\\\${name}(?![a-zA-Z])`).test(expansion) && !/^(?:text(?:bf|it|sl|tt|sc|sf)|emph|underline)$/.test(name)) ctx.katexMacros['\\' + name] = dflt ? withDefault(expansion, stripMarks(dflt.content)) : expansion;
        if (kind !== 'DeclareMathOperator') ctx.tikzPreamble.push({ text: stripMarks(s.slice(m.index, i)), macro: name });
      }
      out += s.slice(last, m.index);
      if (/[a-zA-Z]/.test(s[i] || '') && /\\[a-zA-Z]+$/.test(out)) out += ' '; // \begingroup\def\a{…}text
      last = i;
      re.lastIndex = i;
    }
    s = out + s.slice(last);
    return s;
  }

  // Marks for them that KaTeX takes in text mode: Armenian letters as digits.
  const IN_MATH = /\u0553([\u0531-\u053a]+)\u0554/g;
  const inMathMark = (n) => '\u0553' + String(n).replace(/\d/g, (d) => String.fromCharCode(0x531 + +d)) + '\u0554';
  const inMathIndex = (t) => +t.replace(/[\s\S]/g, (c) => c.charCodeAt(0) - 0x531);

  // What TeX would stop at and a reader wouldn't mind: "$" inside a formula,
  // and "&" with no alignment around it.
  function forgive(tex, display) {
    let out = '', depth = 0, env = 0, loose = false;
    const text = [];
    for (let i = 0; i < tex.length; i++) {
      const c = tex[i];
      if (c === '\\') {
        const m = /^\\(?:([a-zA-Z]+)|[\s\S])/.exec(tex.slice(i, i + 40)) || [c];
        if (m[1] === 'tag' && depth) { // a \tag that got inside a \substack
          const g = readGroup(tex, i + 4);
          if (g) { i = g.end - 1; continue; }
        }
        if (m[1] === 'begin') env++;
        else if (m[1] === 'end') env--;
        else if (m[1] && /^(?:text[a-z]*|mbox|hbox|fbox|intertext|tag|mathrlap|[rlc]lap)$/.test(m[1])) {
          const g = readGroup(tex, i + m[0].length);
          if (g) { out += tex.slice(i, g.end); i = g.end - 1; continue; }
        }
        out += m[0]; i += m[0].length - 1;
        continue;
      }
      if (c === '$') continue;
      if (c === '{') depth++;
      else if (c === '}') depth--;
      else if (c === '&' && !env && !depth) loose = true;
      out += c;
    }
    return loose ? (display ? `\\begin{align*}${out}\\end{align*}` : out.replace(/(^|[^\\])&/g, '$1')) : out;
  }

  function renderMath(ctx, tex, display) {
    const K = window.katex;
    if (!K) return '<code>' + esc(tex) + '</code>';
    // References inside \text{…} travel as one private character each, and
    // become links when the formula is done.
    tex = tex.replace(/\\(?:eq|auto|c|C|page|name|sub|v|labelc)?ref\*?\s*\{[^{}]*\}|\\includegraphics\*?\s*(?:\[[^\]]*\])?\s*\{[^{}]*\}|\\[cC]ite[a-z]*\*?\s*(?:\[[^\]]*\]\s*){0,2}\{[^{}]*\}/g, (m) => {
      ctx.inMath.push(renderInline(ctx, m));
      return `\\text{${inMathMark(ctx.inMath.length - 1)}}`;
    });
    const under = display ? skipsIn(tex) : [];
    // What only matters on paper, and boxes around a formula.
    tex = tex.replace(/\\hxtab\{(\w+)\}\{([^{}]*)\}/g, (m, k, v) => (k === 'stretch' ? `\\def\\arraystretch{${v}}` : ''));
    tex = tex.replace(/\\(?:setlength|addtolength)\s*(?:\{[^{}]*\}|\\[a-zA-Z]+)\s*\{[^{}]*\}|\\(?:vspace|vskip|label|MoveEqLeft(?:\[[^\]]*\])?|belowdisplayskip|abovedisplayskip)\*?(?:\s*\{[^{}]*\})?(?![a-zA-Z])/g, (m) => (m.startsWith('\\MoveEqLeft') ? '&' : ''));
    for (let k = 0, x; k < 20 && (x = /\\(resizebox|scalebox)\*?(?![a-zA-Z])/.exec(tex)); k++) {
      let at = x.index + x[0].length;
      for (let n = x[1] === 'resizebox' ? 2 : 1; n > 0; n--) { const g = readGroup(tex, at); if (g) at = g.end; }
      const g = readGroup(tex, at);
      tex = tex.slice(0, x.index) + (g ? g.content.replace(/^\s*\$+|\$+\s*$/g, '').replace(/^\s*\\displaystyle/, '') + tex.slice(g.end) : tex.slice(at));
    }
    tex = plainTeX(tex);
    tex = tex.replace(/\\(begin|end)\{flalign(\*?)\}/g, '\\$1{align$2}').replace(/\\qedhere(?![a-zA-Z])/g, '');
    tex = tex.replace(/\\(begin|end)\{([pbBvV])smallmatrix\*?\}(?:\[[^\]]*\])?/g, (m, be, k) => {
      const [l, r] = { p: '()', b: '[]', B: ['\\{', '\\}'], v: '||', V: ['\\|', '\\|'] }[k];
      return be === 'begin' ? `\\left${l}\\begin{smallmatrix}` : `\\end{smallmatrix}\\right${r}`;
    });
    tex = tex.replace(/\\(begin|end)\{([pbBvV]?)NiceMatrix\}(?:\[[^\]]*\])?/g, '\\$1{$2matrix}').replace(/\\(begin|end)\{NiceArray\}/g, '\\$1{array}')
      .replace(/\\(?:raise|lower)\s*-?[\d.]+\s*[a-z]{2}\s*/g, '')
      .replace(/\\l?eqno\s*(?:\{\s*(?:\\(?:rm|hbox|mbox|text)\s*)?\{?\(?([^{}()]*)\)?\}?\s*\}|\(([^()]*)\))/g, (m, a, b) => `\\tag{${a || b}}`);
    for (let x, k = 0; k < 50 && (x = /\\begin\{([dr]?cases)\*\}/.exec(tex)); k++) { // the second column is text
      const end = tex.indexOf(`\\end{${x[1]}*}`, x.index);
      if (end < 0) break;
      const rows = splitRows(tex.slice(x.index + x[0].length, end)).map(r => { const c = splitTopLevel(r, (s, k) => (s[k] === '&' ? 1 : 0)); return c.length > 1 ? `${c[0]}&\\text{${c.slice(1).join(' ').trim()}}` : r; });
      tex = tex.slice(0, x.index) + `\\begin{${x[1]}}${rows.join('\\\\')}\\end{${x[1]}}` + tex.slice(end + x[1].length + 7);
    }
    if (/\\begin\{array\}/.test(tex)) tex = plainArrays(ctx, tex);
    if (/\\char(?![a-zA-Z])/.test(tex)) tex = tex.replace(/\\char\s*("[0-9A-F]+|'[0-7]+|`\\?.|\d+)/g, (m, c) => `\\text{${charOf(c)}}`);
    // KaTeX knows CSS colours, not the paper's own.
    tex = tex.replace(/\\(textcolor|mathcolor|color|colorbox|fcolorbox|cellcolor|rowcolor|columncolor)\s*(\[[^\]]*\])?\s*\{([^{}]*)\}(?:(\s*)\{([^{}]*)\}(?=\s*\{))?/g, (m, cmd, model, col, sp, second) => {
      if (/^(?:cell|row|column)color$/.test(cmd)) return second === undefined ? '' : `{${second}}`;
      if (cmd === 'mathcolor') cmd = 'textcolor';
      const css = safeColor(col, model && model.slice(1, -1));
      const rgb = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(css);
      const tail = second === undefined ? '' : cmd === 'fcolorbox' ? `{${/^(?:#[0-9a-f]{3,8}|[a-z]+)$/i.test(safeColor(second)) ? safeColor(second) : 'white'}}` : `{${second}}`;
      return `\\${cmd}{${rgb ? '#' + rgb.slice(1).map(n => (+n).toString(16).padStart(2, '0')).join('') : /^(?:#[0-9a-f]{3,8}|[a-z]+)$/i.test(css) ? css : 'black'}}${tail}`;
    });
    try {
      // KaTeX writes every formula twice: the visual HTML and a hidden MathML
      // copy for screen readers. The MathML costs about three quarters of the
      // layout time of a maths-heavy post, so it is dropped and the source is
      // handed to assistive tech as a label instead.
      const draw = (t, strictly) => K.renderToString(t, {
        displayMode: display, throwOnError: strictly, macros: ctx.katexMacros, output: 'html', strict: 'ignore',
      });
      let html;
      try { html = draw(tex, true); } catch (e) { html = draw(forgive(tex, display), false); }
      const label = esc(tex.replace(IN_MATH, '').replace(/\s+/g, ' ').trim());
      return under.reduce((h, v) => skipAt(h, 'below', v), html).replace('<span class="katex">', () => `<span class="katex" role="math" aria-label="${label}">`);
    } catch (e) {
      return '<code>' + esc(tex) + '</code>';
    }
  }

  // \pmatrix{a&b\cr c&d\cr} and \cases{…} of plain TeX.
  function plainTeX(tex) {
    if (!/\\(?:cr|cases|p?matrix|eqalign(?:no)?|displaylines)(?![a-zA-Z])/.test(tex)) return tex;
    const ENV = { cases: 'cases', matrix: 'matrix', pmatrix: 'pmatrix', eqalign: 'aligned', eqalignno: 'aligned', displaylines: 'gathered' };
    for (let x, k = 0, re = /\\(cases|p?matrix|eqalign(?:no)?|displaylines)\s*(?=\{)/g; k < 200 && (x = re.exec(tex)); k++) {
      const g = readGroup(tex, x.index + x[0].length);
      if (!g) break;
      const rows = splitTopLevel(g.content, (s, i) => (/^\\cr(?![a-zA-Z])/.test(s.slice(i, i + 4)) ? 3 : 0)).map(r => r.trim());
      if (!rows[rows.length - 1]) rows.pop();
      const at = x[1] === 'eqalignno' ? rows.map(r => { const c = r.split('&'); return c.length > 2 ? `${c.slice(0, 2).join('&')}\\quad ${c.slice(2).join('')}` : r; }) : rows;
      tex = `${tex.slice(0, x.index)}\\begin{${ENV[x[1]]}}${at.join('\\\\ ')}\\end{${ENV[x[1]]}}${tex.slice(g.end)}`;
      re.lastIndex = x.index;
    }
    return tex.replace(/\\cr(?![a-zA-Z])/g, '\\\\ ');
  }

  // KaTeX's array knows l, c, r and rules: the hooks of the array package go,
  // and \multicolumn becomes a cell and empty ones.
  function plainArrays(ctx, tex) {
    for (let x, re = /\\begin\{array\}\s*(?:\[[^\]]*\])?\s*(?=\{)/g; (x = re.exec(tex));) {
      const g = readGroup(tex, re.lastIndex);
      const cols = parseColumnSpec(g.content, ctx);
      if (!/[@!<>*pmbXSwW]/.test(g.content) && !/[A-Z]/.test(g.content)) continue;
      const spec = cols.map(c => (c.left ? '|' : '') + c.align[0] + (c.right ? '|' : '')).join('') || 'c';
      tex = tex.slice(0, re.lastIndex) + `{${spec}}` + tex.slice(g.end);
    }
    for (let x, k = 0; k < 200 && (x = /\\multicolumn\s*\{(\d+)\}\s*(?=\{)/.exec(tex)); k++) {
      const a = readGroup(tex, x.index + x[0].length), b = a && readGroup(tex, a.end);
      if (!b) break;
      tex = tex.slice(0, x.index) + `{${b.content}}` + '&'.repeat(Math.max(0, x[1] - 1)) + tex.slice(b.end);
    }
    return tex.replace(/\\multirow\s*\{[^{}]*\}\s*(?:\{[^{}]*\}|\*)/g, '').replace(/\\(?:top|mid|bottom)rule(?![a-zA-Z])/g, '\\hline').replace(/\\(?:cline|cmidrule(?:\([lr]*\))?)\s*\{[^{}]*\}/g, '');
  }
  // \char65, \char"41, \char'101, \char`A
  const charOf = (c) => { const n = c[0] === '"' ? parseInt(c.slice(1), 16) : c[0] === "'" ? parseInt(c.slice(1), 8) : c[0] === '`' ? c.slice(-1).codePointAt(0) : +c; return n > 31 && n < 0x10ffff ? String.fromCodePoint(n) : ''; };

  // Split an alignment body into its rows: "\\\\" at the top level only, so a
  // nested matrix or cases keeps its own row breaks.
  function splitRows(body) {
    const rows = [];
    let depth = 0, start = 0;
    for (let i = 0; i < body.length; i++) {
      if (body[i] !== '\\') continue;
      if (/^\\begin\b/.test(body.slice(i))) { depth++; i += 5; continue; }
      if (/^\\end\b/.test(body.slice(i))) { depth = Math.max(0, depth - 1); i += 3; continue; }
      if (body[i + 1] === '\\') {
        if (!depth) { rows.push(body.slice(start, i)); start = i + 2; }
        i++;
      } else i++;                                  // skip the escaped character
    }
    rows.push(body.slice(start));
    return rows;
  }

  // One display environment, numbered; its labels are noted.
  function display(ctx, env, body) {
    const plain = env.replace('*', '');
    // \intertext between the rows is a paragraph of its own.
    if (/^(?:align|alignat|gather|flalign|eqnarray)$/.test(plain) && /\\(?:short)?intertext(?![a-zA-Z])/.test(body)) {
      const lead = plain === 'alignat' ? readGroup(body, 0) : null, arg = lead ? `{${lead.content}}` : '';
      const re = /\\(?:short)?intertext(?![a-zA-Z])\s*/g;
      let out = '', last = lead ? lead.end : 0;
      const piece = (t) => { t = t.replace(/^\s*(?:\\\\(?:\[[^\]]*\])?\s*)?/, '').replace(/\\\\(?:\[[^\]]*\])?\s*$/, ''); return t.trim() ? display(ctx, env, arg + t) : ''; };
      for (let x; (x = re.exec(body));) {
        const g = readGroup(body, re.lastIndex);
        if (!g) continue;
        out += piece(body.slice(last, x.index)) + `\n\n${g.content}\n\n`;
        last = re.lastIndex = g.end;
      }
      return out + piece(body.slice(last));
    }
    const name = (key, num) => {
      ctx.labels[key] = { num, type: 'equation' };
      anchors += `<span class="latex-anchor" id="${esc(ctx.uid + '-' + key)}"></span>`;
    };
    const TAG = /\\tag(\*?)\s*\{((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\}/;
    const numbered = !env.endsWith('*') && env !== 'displaymath' && env !== 'math';
    body = body.replace(/\\IEEE(?:eqnarray)?nonumber(?![a-zA-Z])/g, '\\nonumber');
    const rows = /^(multline|equation|equation\*|displaymath)$/.test(env) ? [body] : splitRows(body);
    let anchors = '', latest = '';
    const waiting = [];
    const numbers = rows.map(row => {
      const tag = TAG.exec(row);
      const own = tag ? plainText(ctx, tag[2].replace(/\$/g, '')) : null;
      if (!tag && !((numbered || /\\IEEEyesnumber/.test(row)) && row.trim() && !/\\(nonumber|notag)\b/.test(row))) { // its label goes to the next number there is
        for (const l of row.matchAll(/\\label\{([^}]*)\}/g)) waiting.push(l[1].trim());
        return null;
      }
      if (!tag) step(ctx, 'equation');
      latest = tag ? own : theOf(ctx, 'equation');
      for (const l of row.matchAll(/\\label\{([^}]*)\}/g)) name(l[1].trim(), latest);
      for (const key of waiting.splice(0)) name(key, latest);
      return tag ? null : latest;
    });
    for (const key of waiting) name(key, latest);
    // Show the number the way LaTeX does; KaTeX takes \tag per row.
    body = rows.map((row, i) => (numbers[i] ? `${row}\\tag{${numbers[i]}}` : row)).join('\\\\').replace(/\\label\{[^}]*\}|\\IEEEyesnumber(?:sub)?\*?/g, '');
    let tex;
    // Three columns, the middle one a relation: aligned at it.
    const relation = (t) => splitRows(t).map(r => { const c = splitTopLevel(r, (s, k) => (s[k] === '&' ? 1 : 0)); return c.length > 2 ? `${c[0]}&${c[1]}{}${c.slice(2).join('')}` : r; }).join('\\\\');
    if (/^multline/.test(env)) {
      const n = TAG.exec(body);
      const parts = splitRows(n ? body.replace(n[0], '') : body);
      return slot(ctx, anchors + renderMath(ctx, `\\begin{aligned}${parts.map((p, k) => (k ? '&\\qquad ' : '&') + p).join('\\\\')}\\end{aligned}${n ? n[0] : ''}`, true), false);
    }
    if (env === 'math') return slot(ctx, renderMath(ctx, body, false), false);
    if (env === 'displaymath') tex = body;
    else if (env.startsWith('IEEEeqnarray')) {
      const g = readGroup(body, 0);
      const plain3 = !g || /^\s*(?:[rlcRLC]\s*){3}$/.test(g.content.replace(/[{}'"?!.:;,/\\\s]/g, ''));
      tex = `\\begin{align*}${plain3 ? relation(g ? body.slice(g.end) : body) : g ? body.slice(g.end) : body}\\end{align*}`;
    } else if (env.startsWith('eqnarray')) tex = `\\begin{align*}${relation(body)}\\end{align*}`;
    else tex = `\\begin{${env}}${body}\\end{${env}}`;
    return slot(ctx, anchors + renderMath(ctx, tex, true), false);
  }

  function extractMath(ctx, s) {
    // Another way to write the same.
    s = s.replace(/\\(begin|end)\{dmath(\*?)\}/g, '\\$1{equation$2}')
      .replace(/\\begin\{(?:sub)?numcases\}/g, '\\begin{hxnumcases}').replace(/\\end\{(?:sub)?numcases\}/g, '\\end{cases}\\end{equation}');
    for (let x, re = /\\begin\{hxnumcases\}/g; (x = re.exec(s));) {
      const g = readGroup(s, re.lastIndex);
      s = s.slice(0, x.index) + `\\begin{equation}${g ? g.content : ''}\\begin{cases}` + s.slice(g ? g.end : re.lastIndex);
      re.lastIndex = x.index;
    }
    for (let x, re = /\\begin\{empheq\}/g; (x = re.exec(s));) {
      const o = readOptional(s, re.lastIndex), g = readGroup(s, o ? o.end : re.lastIndex), end = s.indexOf('\\end{empheq}', re.lastIndex);
      if (!g || end < 0) continue;
      const env = g.content.replace(/=.*$/, '').trim(), left = o ? optionOf(o.content, 'left') : '';
      let body = s.slice(g.end, end);
      if (left) {
        const inner = /^(align|gather)/.test(env) ? RegExp.$1 + 'ed' : 'aligned';
        const label = /\\label\{[^}]*\}/.exec(body);
        body = `\\begin{equation${env.endsWith('*') ? '*' : ''}}${label ? label[0] : ''}${left.replace(/\\empheqlbrace/g, '\\left\\{').replace(/\\empheqlbrack/g, '\\left[')}${/empheql/.test(left) ? '' : '\\left.'}\\begin{${inner}}${body.replace(/\\label\{[^}]*\}/g, '')}\\end{${inner}}\\right.\\end{equation${env.endsWith('*') ? '*' : ''}}`;
      } else body = `\\begin{${env}}${body}\\end{${env}}`;
      s = s.slice(0, x.index) + body + s.slice(end + 12);
      re.lastIndex = x.index;
    }

    // Numbered display environments, in order with what their numbers depend
    // on: sections, \setcounter, \appendix, theorems that count along.
    const before = { counters: { ...ctx.counters }, formats: { ...ctx.formats }, within: { ...ctx.within }, prefix: { ...ctx.prefix }, appendix: ctx.appendix, currentRef: ctx.currentRef, names: ctx.names };
    const along = (env) => { const d = ctx.theorems[env]; return d && d.counter === 'equation'; };
    const subs = [];
    const walk = new RegExp(`\\\\begin\\{([^{}]+)\\}|\\\\end\\{(subequations|appendices)\\}|\\\\(part|chapter|section|subsection|subsubsection)(\\*?)(?=\\s*[\\[{])|\\\\appendix(?![a-zA-Z])|\\\\(${COUNTER_CMD})(?![a-zA-Z])`, 'g');
    let done = '', from = 0;
    for (let m; (m = walk.exec(s));) {
      const env = m[1];
      if (env && MATH_ENVS.includes(env)) {
        const close = s.indexOf(`\\end{${env}}`, walk.lastIndex);
        if (close < 0) continue;
        done += s.slice(from, m.index) + display(ctx, env, stripMarks(s.slice(walk.lastIndex, close)));
        from = walk.lastIndex = close + env.length + 6;
      } else if (env === 'subequations') {
        step(ctx, 'equation');
        const parent = theOf(ctx, 'equation');
        subs.push({ n: ctx.counters.equation, format: ctx.formats.equation });
        ctx.parentEquation = parent;
        ctx.formats.equation = '\\theparentequation\\alph{equation}';
        ctx.counters.equation = 0;
        const l = /^\s*(?:\u0005\d+\u0005)?\s*\\label\{([^}]*)\}/.exec(s.slice(walk.lastIndex, walk.lastIndex + 300));
        if (l) ctx.labels[l[1].trim()] = { num: parent, type: 'equation' };
      } else if (m[2] === 'subequations') {
        const was = subs.pop();
        if (was) { ctx.counters.equation = was.n; if (was.format === undefined) delete ctx.formats.equation; else ctx.formats.equation = was.format; }
      } else if (env === 'appendices' || m[0] === '\\appendix') startAppendix(ctx);
      else if (env && along(env)) {
        step(ctx, 'equation');
        done += s.slice(from, walk.lastIndex) + `\\hxnum{${theOf(ctx, 'equation')}}`;
        from = walk.lastIndex;
      } else if (m[3] && !m[4]) stepHeading(ctx, m[3]);
      else if (m[5]) counterCommand(ctx, m[5], s, walk.lastIndex);
    }
    s = done + s.slice(from);
    Object.assign(ctx, before);

    return inlineMath(ctx, s);
  }

  // \[..\], \(..\), $$..$$, $..$ — scanned so that \$ is left alone.
  function inlineMath(ctx, s) {
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === '\\' && (s[i + 1] === '[' || s[i + 1] === '(')) {
        const close = s[i + 1] === '[' ? '\\]' : '\\)';
        const j = s.indexOf(close, i + 2);
        if (j >= 0) {
          const tex = stripMarks(s.slice(i + 2, j)), big = s[i + 1] === '[';
          out += big && /\\label\s*\{/.test(tex) ? display(ctx, 'displaymath', tex) : slot(ctx, renderMath(ctx, tex.replace(/\\label\{[^}]*\}/g, ''), big), false);
          i = j + 1;
          continue;
        }
      }
      if (c === '\\') { out += c + (s[i + 1] || ''); i++; continue; }
      if (c === '$') {
        const both = s[i + 1] === '$';
        const open = both ? 2 : 1;
        const j = hx.mathEnd(s, i + open, both ? '$$' : '$');
        if (j >= 0) {
          const tex = stripMarks(s.slice(i + open, j));
          out += both && /\\label\s*\{/.test(tex) ? display(ctx, 'displaymath', tex) : slot(ctx, renderMath(ctx, tex, both), false);
          i = j + open - 1;
          continue;
        }
      }
      out += c;
    }
    return out;
  }

  // ── Block level ──

  const BLOCK_RE = /\\begin\{([^}]+)\}|\\(part|chapter|section|subsection|subsubsection|paragraph|subparagraph)(\*?)|\n[ \t]*\n|\\par\b|\\hxcolumns\{[12]\}|\\vspace\*?\s*\{[^{}]*\}|\\(?:small|med|big)skip(?![a-zA-Z])|\\appendix(?![a-zA-Z])|\\pagenumbering\s*\{[^{}]*\}|\\setcounter\s*\{page\}\s*\{\d+\}|\\(?:hrule|noindent|maketitle|tableofcontents|newpage|clearpage|cleardoublepage|pagebreak(?!\s*\[))\b|\\(?:hxthe|setcounter|addtocounter|stepcounter|refstepcounter|numberwithin|counterwithin|counterwithout|hxreset|hxname)(?![a-zA-Z])|\\rule\s*(?:\[[^\]]*\])?\s*\{[^}]*\}\s*\{[^}]*\}/g;

  // \vspace{-2mm}: nothing on a web page, some room on a printed one.
  function vspaceOf(tex) {
    const own = { smallskip: 3, medskip: 6, bigskip: 12 }[tex.slice(1)];
    const m = own ? [0, own, 'pt'] : /\{\s*(-?[\d.]*)\s*(pt|bp|in|cm|mm|em|ex|pc|\\baselineskip|\\parskip)/.exec(tex);
    const n = m && (m[1] === '' ? 1 : m[1] === '-' ? -1 : parseFloat(m[1]));
    if (!n || !isFinite(n) || m[2] === '\\parskip') return '';
    return +n.toFixed(3) + ({ bp: 'pt', '\\baselineskip': 'lh' }[m[2]] || m[2]);
  }
  function vskip(tex) {
    const v = vspaceOf(tex);
    return v && `<div class="latex-vskip latex-vskip-${v[0] === '-' ? 'up' : 'down'}" style="--v:${v}"></div>`;
  }
  // In a paragraph \vspace is a \vadjust: it goes under the line it stands in,
  // above a formula that follows, or under the formula it stands in (tex.web
  // §1205). Within an alignment it does nothing.
  const skipAt = (html, side, v) => html.replace(/<span class="katex-display"(?: style="([^"]*)")?/, (m, css = '') => {
    const at = `--v-${side}:calc(`;
    return `<span class="katex-display" style="${css.includes(at) ? css.replace(at, () => `${at}${v} + `) : `${css}${at}${v});`}"`;
  });
  const isShown = (ctx, n) => /katex-display/.test((ctx.slots[+n] || {}).html || '');
  function skipsIn(tex) {
    const out = [], re = /\\(begin|end)\s*\{(?!(?:equation|displaymath)\*?\})[^{}]*\}|\\(?:begin|end)\s*\{[^{}]*\}|\\vspace\*?\s*\{[^{}]*\}|\\[^]|[{}]/g;
    for (let m, deep = 0; (m = re.exec(tex));) {
      if (m[1]) deep += m[1] === 'begin' ? 1 : -1;
      else if (m[0] === '{') deep++;
      else if (m[0] === '}') deep--;
      else if (!deep && /^\\vspace/.test(m[0])) out.push(vspaceOf(m[0]));
    }
    return out.filter(Boolean);
  }

  const LAYOUT_GLUE = /\\(?:hfill|hfil|quad|qquad|centering|par|medskip|bigskip|smallskip|vfill|noindent)(?![a-zA-Z])|\\[hv]space\*?\s*\{[^}]*\}|~|\\\\/g;

  // Boxes that stand side by side: minipages, subfigures. TeX sets them like
  // words: on one line while they fit, \hfill taking what is left of it.
  const BOX = /^<(?:div|figure)[^>]* class="latex-(?:minipage|subfloat|table-wrap)/;
  // A tabular (or a scaled one) is a box in the line as well: with another
  // before or after it, and no paragraph between them, they stand side by side.
  const LINE_BOX = /^(?:tabular|NiceTabular|latexfit)$/, BEFORE_BOX = /^(?:[ \t]|\n(?![ \t]*\n)|\\(?:hfill|hfil|quad|qquad|[;, ])(?![a-zA-Z])|\\hspace\*?\s*\{[^}]*\}|~)*\\begin\{(tabular|NiceTabular|latexfit|minipage|subfigure|subtable)\}/;
  function besideBox(ctx, para, s, end) {
    const before = /(?:^|\s|\u0001)\u0001(\d+)\u0001$/.exec(stripMarks(para).replace(BOX_TAIL, ''));
    if (before && ctx.slots[+before[1]].block && BOX.test(ctx.slots[+before[1]].html)) return true;
    return BEFORE_BOX.test(stripMarks(s.slice(end, end + 300)));
  }
  const BOX_TAIL = /(?:\s|~|\\(?:hfill|hfil|quad|qquad|[;, ])(?![a-zA-Z])|\\hspace\*?\s*\{[^}]*\})*$/;
  const BOX_GLUE = /\\(?:hfill|hfil|quad|qquad|centering|noindent)(?![a-zA-Z])|\\hspace\*?\s*\{[^}]*\}|~|\\\\(?:\s*\[[^\]]*\])?|\u0005\d+\u0005|\u0001\d+\u0001|\s+/y;
  // The boxes at the start of a paragraph, and where the rest of it begins.
  function boxRows(ctx, text) {
    let at = 0, end = 0, html = '', line = '', row = [], glue = { gap: 0, fill: false };
    const close = () => {
      if (!row.length) return;
      const inner = row.slice(1).some(b => b.fill), ends = row[0].fill && glue.fill, gap = Math.max(0, ...row.slice(1).map(b => (b.fill ? 0 : b.gap)));
      const cls = inner ? (ends ? ' even' : ' spread') : row[0].fill && !ends ? ' right' : glue.fill && !ends ? ' left' : '';
      html += `<div class="latex-row${cls}"${gap ? ` style="column-gap:${+gap.toFixed(2)}em"` : ''}>${row.map(b => b.html).join('')}</div>`;
      row = [];
    };
    for (let m; (BOX_GLUE.lastIndex = at, m = BOX_GLUE.exec(text)); at = BOX_GLUE.lastIndex) {
      const t = m[0];
      if (t[0] === '\u0005') line = t.slice(1, -1);
      else if (t[0] === '\u0001') {
        const box = ctx.slots[+t.slice(1, -1)];
        if (!box.block || !BOX.test(box.html)) break;
        row.push({ ...glue, html: line && !/^<[^>]* data-line=/.test(box.html) ? box.html.replace(/^<\w+/, x => `${x} data-line="${line}"`) : box.html });
        glue = { gap: 0, fill: false }; line = '';
        end = BOX_GLUE.lastIndex;
      } else if (/^\\\\/.test(t)) { close(); glue = { gap: 0, fill: false }; }
      else if (/^\\hfil|\\(?:fill|stretch)(?![a-zA-Z])/.test(t)) glue.fill = true;
      else if (/^\\hspace/.test(t)) {
        const w = /\{\s*(-?[\d.]+)\s*(pt|em|ex|cm|mm|in)/.exec(t);
        if (w) glue.gap += w[1] * { pt: 0.1, em: 1, ex: 0.45, cm: 2.85, mm: 0.285, in: 7.2 }[w[2]];
      } else if (/^(?:\s|~)/.test(t)) glue.gap += 0.17; // a space, shrunk as far as TeX does
      else if (/quad$/.test(t)) glue.gap += t === '\\qquad' ? 2 : 1;
    }
    if (!end) return null;
    close();
    return { html, rest: text.slice(end) };
  }

  // What sets nothing yet: a \vspace after it is still above the text.
  const BEFORE_TEXT = /\\(?:centering|raggedright|raggedleft|noindent|tiny|scriptsize|footnotesize|small|normalsize|large)(?![a-zA-Z])/g;
  const FULL_PICTURE = /\\includegraphics\s*\[(?:[^\]]*,)?\s*width\s*=\s*(?:1(?:\.0*)?)?\s*\\(?:linewidth|textwidth|columnwidth|hsize)\s*(?:,[^\]]*)?\]\s*\{[^{}]*\}\s+$/;
  const FULL_BOX = /^\s*(?:\[w=1(?:\.0*)?\]|\{\s*width\s*=\s*(?:1(?:\.0*)?)?\s*\\(?:linewidth|textwidth|columnwidth)\s*\})/;

  // text {\small \begin{equation} … \end{equation}} text: TeX breaks the lines
  // so far when the formula begins, with the \baselineskip of \small.
  function tightened(ctx, line, cls, html) {
    const GAP = '(?:\\s|<span class="latex-line"[^>]*><\\/span>)*';
    const x = ofPaper() && new RegExp(`<span style="font-size:(0?\\.\\d+)em">${GAP}\u0001(\\d+)\u0001`).exec(html);
    const shown = (n) => isShown(ctx, n);
    if (!x || !shown(x[2])) return '';
    const end = x.index + x[0].length, before = [...html.slice(0, x.index).matchAll(/\u0001(\d+)\u0001/g)].filter(m => shown(m[1])).pop();
    // What stands before an earlier formula was broken with that one.
    const from = before ? before.index + before[0].length : 0, text = (h) => h.replace(/<[^>]*>/g, '').trim();
    if (!text(html.slice(from, x.index))) return '';
    const tight = ` style="--tight:${+(x[1] * leadOf(+x[1]) / leadOf(1)).toFixed(3)}"`, closed = new RegExp(`^${GAP}<\\/span>`), rest = html.slice(end);
    const more = closed.test(rest) ? rest.replace(closed, '') : `<span style="font-size:${x[1]}em">` + rest, own = (/class="([^"]*)"/.exec(cls) || [])[1];
    return (before ? `<p${line}${cls}>${html.slice(0, from)}</p><p class="latex-noindent latex-goes-on latex-tight"${tight}>` : `<p${line} class="latex-tight${own ? ' ' + own : ''}"${tight}>`)
      + html.slice(from, end) + '</span></p>' + (text(more) ? `<p class="latex-noindent latex-goes-on">${more.trim()}</p>` : '');
  }

  function renderBlocks(ctx, s) {
    const shown = (n) => isShown(ctx, n);
    // joined: what follows goes on in the same paragraph, so it has no indent
    // of its own ('first': it is the one under a heading).
    let out = '', para = '', joined = '', later = '', wide = 0; // wide: where such a picture ended in out
    // A picture as wide as the line, a space, \vspace, and the paragraph ends:
    // TeX has begun another line for the space, and it stays empty.
    const emptyLine = (before, after) => {
      const t = stripMarks(before), own = /\u0001(\d+)\u0001\s*$/.exec(t);
      // So it has under a formula, where the \\vspace is all that is left.
      if (!(own && shown(own[1])) && (!/\s$/.test(t) || !(t.trim() ? FULL_PICTURE.test(t) : wide && wide === out.length))) return false;
      wide = 0;
      return /^(?:[ \t]*\n?[ \t]*\\vspace\*?\s*\{[^{}]*\})*\s*(?:\n[ \t]*\n|\\par(?![a-zA-Z])|$)/.test(stripMarks(after));
    };
    const flush = () => { paragraph(); out += later; later = ''; };
    const paragraph = () => {
      let text = para.trim();
      para = '';
      if (!text) return;
      // \\ at the end of a paragraph: TeX has begun another line, and it stays
      // empty (not where text is centred: \@centercr; the style sheet knows).
      const over = /\\\\\*?\s*(?:\[\s*([^\]\n]*)\])?((?:\s|\u0005\d+\u0005)*)$/.exec(text);
      if (over && text[over.index - 1] !== '\\' && stripMarks(text.slice(0, over.index)).trim()) {
        text = text.slice(0, over.index) + over[2];
        later = '<div class="latex-vskip latex-vskip-down latex-emptyline" style="--v:1lh"></div>' + (over[1] ? vskip(`\\vspace{${over[1]}}`) : '') + later;
      }
      const boxes = boxRows(ctx, text);
      if (boxes) {
        out += boxes.html;
        joined = 'noindent';
        text = boxes.rest.trim();
        if (!text) return;
      }
      let cls = joined ? ` class="latex-${joined}"` : '';
      // A paragraph made only of block-level slots is emitted bare.
      // Layout glue between them (\hfill, \quad, ...) is dropped, as on paper.
      const glueless = text.replace(LAYOUT_GLUE, '');
      const bare = stripMarks(glueless).trim();
      const onlySlots = /^(\u0001\d+\u0001\s*)+$/.test(bare) &&
        bare.match(/\u0001(\d+)\u0001/g).every(t => ctx.slots[+t.slice(1, -1)].block);
      if (onlySlots) { joined = joined || 'noindent'; out += glueless.replace(MARK_RE, (x, n) => lineAnchor(n)).trim(); return; }
      const first = /^\s*\u0005(\d+)\u0005/.exec(text);
      const html = renderInline(ctx, first ? text.slice(first[0].length) : text).trim();
      if (html.startsWith('<span class="latex-drop')) cls = ' class="latex-noindent"';
      if (html.replace(/<(?!img|hr|br|\u0001|span class="latex-fill (?:rule|dots))[^>]*>/g, '').trim()) {
        out += tightened(ctx, `${first ? ` data-line="${first[1]}"` : ''}`, cls, html) || `<p${first ? ` data-line="${first[1]}"` : ''}${cls}>` + html + '</p>';
        joined = '';
      } else if (/ id="[^"]*-fnref/.test(html)) out += html; // \footnotetext by itself
    };

    // The marker of the line a block starts on tags that block's element.
    const takeLine = () => {
      const t = /\u0005(\d+)\u0005[ \t]*$/.exec(para);
      if (!t) return null;
      para = para.slice(0, t.index);
      return t[1];
    };
    const tagLine = (html, line) => line ? html.replace(/^<([a-zA-Z][\w-]*)/, `<$1 data-line="${line}"`) : html;

    const re = new RegExp(BLOCK_RE.source, 'g');
    let last = 0, m;
    while ((m = re.exec(s))) {
      para += s.slice(last, m.index);
      last = re.lastIndex;
      const tok = m[0];
      const command = /^\\(hxthe|setcounter|addtocounter|stepcounter|refstepcounter|numberwithin|counterwithin|counterwithout|hxreset|hxname)$/.exec(tok);
      if (command) { // between paragraphs: now. In a sentence: when it is set.
        if (stripMarks(para).trim()) para += tok;
        else last = re.lastIndex = counterCommand(ctx, command[1], s, re.lastIndex);
        continue;
      }
      const line = /^\\/.test(tok) ? takeLine() : null;
      if (m[1]) {
        const env = m[1].trim();
        const { bodyEnd, end } = findEnd(s, env, re.lastIndex);
        const body = s.slice(re.lastIndex, bodyEnd);
        if (SUBFLOAT_ENVS.includes(env) || (LINE_BOX.test(env) && besideBox(ctx, para, s, end))) {
          if (stripMarks(para).replace(LAYOUT_GLUE, '').replace(/\u0001(\d+)\u0001/g, (x, n) => (ctx.slots[n].block ? '' : x)).trim()) flush();
          // \resizebox{0.48\linewidth}{!}{…}: a box of that width, which it fills.
          const part = env === 'latexfit' && /^\s*\[w=(0?\.\d+)\]/.exec(body);
          const box = part ? `<div class="latex-minipage" style="width:${+(part[1] * 100).toFixed(2)}%">${renderEnvironment(ctx, env, body.replace(part[1], '1'))}</div>` : renderEnvironment(ctx, env, body);
          para += slot(ctx, tagLine(box, line), true);
          last = re.lastIndex = end;
          continue;
        }
        const inText = para.trim(), was = joined;
        flush();
        const made = renderEnvironment(ctx, env, body), floats = /^<(?:div class="hatex-span"><)?figure class="latex-float latex-float-box/.test(made);
        out += tagLine(made, line);
        wide = (env === 'latexfit' || env === 'adjustbox') && FULL_BOX.test(stripMarks(body)) ? out.length : 0;
        // A float only interrupts the text around it.
        joined = floats || FLOAT_ENVS[env.replace(/\*$/, '')] || ctx.floats[env.replace(/\*$/, '')] ? (inText ? 'noindent' : was) : 'noindent';
        last = end;
        re.lastIndex = end;
      } else if (m[2]) {
        let i = re.lastIndex;
        const short = readOptional(s, i); if (short) i = short.end;
        const title = readGroup(s, i);
        if (!title) continue;
        last = re.lastIndex = title.end;
        if (m[2] === 'paragraph' || m[2] === 'subparagraph') {
          flush();
          joined = 'runin';
          if (line) para += `\u0005${line}\u0005`;
          const own = ctx.titles[m[2]];
          para += slot(ctx, own && own.format !== undefined ? `<span class="latex-paragraph" style="font-weight:inherit">${titled(ctx, m[2], '', title.content).html}</span> `
            : '<strong class="latex-paragraph">' + renderInline(ctx, title.content) + '</strong> ', false);
          continue;
        }
        flush();
        out += tagLine(renderHeading(ctx, m[2], !!m[3], title.content, s.slice(last)), line);
        joined = 'first';
      } else if (/^\\(?:pagenumbering|setcounter\s*\{page)/.test(tok)) {
        // The number of this page, and how the pages are numbered from here.
        flush();
        const n = /(\d+)\}$/.exec(tok), how = /^\\pagenumbering\s*\{\s*(\w+)/.exec(tok);
        out += `<div class="latex-break" data-break="number" data-page="${n ? n[1] : 1}"${how ? ` data-style="${esc(how[1])}"` : ''}></div>`;
      } else if (/^\\hxcolumns/.test(tok)) {
        // \onecolumn, \twocolumn (extend.js): a new page, set in so many columns.
        flush();
        out += `<div class="latex-break" data-break="page" data-columns="${tok.slice(-2, -1)}"></div>`;
      } else if (/^\\(?:new|clear|cleardouble)page|^\\pagebreak/.test(tok)) {
        // For an app that shows pages; nothing in the normal view.
        flush();
        out += `<div class="latex-break" data-break="${tok[1] === 'c' ? 'page' : 'column'}"></div>`;
      } else if (/^\\(hrule|rule)/.test(tok)) {
        // A tall one is a box of ink, as in the place of a picture.
        const box = /\{\s*([\d.]+)\s*(pt|cm|mm|in|em|ex|\\(?:line|text|column)width)\s*\}\s*\{\s*([\d.]+)\s*(pt|cm|mm|in|em|ex)\s*\}$/.exec(tok);
        if (box && +box[1] && +box[3] * { pt: 1, cm: 28, mm: 2.8, in: 72, em: 10, ex: 4 }[box[4]] > 4) {
          para += slot(ctx, `<span class="latex-ink" style="width:${/width/.test(box[2]) ? +box[1] * 100 + '%' : box[1] + box[2]};height:${box[3]}${box[4]}"></span>`, false);
          continue;
        }
        flush();
        out += tagLine('<hr class="latex-rule">', line);
      } else if (tok === '\\tableofcontents') {
        flush();
        ctx.wantsContents = true;
        out += `${REF}@toc:${REF}`;
      } else if (tok === '\\appendix') {
        flush();
        startAppendix(ctx);
      } else if (/^\n|^\\par/.test(tok)) {
        flush();
        if (joined === 'noindent') joined = '';
      } else if (/^\\(?:vspace|(?:small|med|big)skip)/.test(tok)) {
        const text = stripMarks(para).replace(BEFORE_TEXT, '').trim(), v = (!/1lh/.test(later) && emptyLine(para, s.slice(re.lastIndex)) ? '<div class="latex-vskip latex-vskip-down" style="--v:1lh"></div>' : '') + vskip(tok);
        const next = v && text && /^\s*\u0001(\d+)\u0001/.exec(stripMarks(s.slice(re.lastIndex)).replace(/^(?:\s*\\vspace\*?\s*\{[^{}]*\})+/, ''));
        if (next && shown(next[1])) { const at = ctx.slots[+next[1]]; at.html = skipAt(at.html, 'above', vspaceOf(tok)); }
        else if (v && text) later += v; // under the line it stands in
        else out += v;
        if (line) para += `\u0005${line}\u0005`;
      } else if (tok === '\\noindent' && !stripMarks(para).trim()) {
        if (line) para += `\u0005${line}\u0005`;
        joined = joined || 'noindent';
      }
      // \noindent, \maketitle, ... are dropped (their line marker stays with the text).
      else if (line) para += `\u0005${line}\u0005`;
    }
    para += s.slice(last);
    flush();
    return out;
  }

  const plainText = (ctx, tex) => renderInline(ctx, tex).replace(/<[^>]*>|[\u0001\u0002\u0005][^\u0001\u0002\u0005]*[\u0001\u0002\u0005]/g, '')
    .replace(/&(amp|lt|gt|quot|nbsp|#39);/g, (m, k) => ({ amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', '#39': "'" })[k]).trim();

  // ── titlesec ──
  // \titleformat{\section}[block]{format}{label}{sep}{before}[after],
  // \titleformat*, \titlespacing, \titlelabel; sectsty's \sectionfont.
  const TITLE_FONT = { part: '\\huge\\bfseries', chapter: '\\huge\\bfseries', section: '\\Large\\bfseries', subsection: '\\large\\bfseries' };
  function collectTitles(ctx, s) {
    if (!/\\(?:title(?:format|spacing|label)|(?:(?:sub)*section|allsections|paragraph|chapter)font)(?![a-zA-Z])/.test(s)) return s;
    const re = /\\(titleformat|titlespacing|titlelabel|((?:sub)*section|allsections|paragraph|chapter)font)(?![a-zA-Z])\s*(\*?)/g, clean = (g) => stripMarks(g.content).trim();
    let out = '', last = 0;
    for (let m; (m = re.exec(s));) {
      let i = m.index + m[0].length;
      const need = m[1] === 'titleformat' ? (m[3] ? 2 : 5) : m[1] === 'titlespacing' ? 4 : 1, args = [], opts = {};
      while (args.length <= need) { // an optional argument may stand before each, and after the last
        const o = readOptional(s, i);
        if (o && args.length) { opts[args.length] = clean(o); i = o.end; }
        if (args.length === need) break;
        const g = readArg(s, i);
        if (!g || g.end <= i) break;
        args.push(clean(g)); i = g.end;
      }
      if (args.length < need) continue;
      const kinds = m[2] ? [m[2]] : [args[0].replace(/^\\/, '')], at = (k) => ctx.titles[k] || (ctx.titles[k] = {});
      if (m[1] === 'titlelabel') ctx.titles.label = args[0];
      else if (m[2]) for (const k of m[2] === 'allsections' ? ['part', 'chapter', 'section', 'subsection', 'subsubsection', 'paragraph'] : kinds) at(k).format = (TITLE_FONT[k] || '\\bfseries') + args[0];
      else if (m[1] === 'titlespacing') at(kinds[0]).space = args.slice(1);
      else if (m[3]) at(kinds[0]).format = args[1];
      else Object.assign(at(kinds[0].split(/[,\s]/)[0]), { shape: opts[1] || 'hang', format: args[1], label: args[2], sep: args[3], before: args[4], after: opts[5] || '' });
      out += s.slice(last, m.index);
      last = re.lastIndex = i;
    }
    return out + s.slice(last);
  }
  // A heading (or the title of a paragraph) in the format it was given.
  function titled(ctx, kind, num, title) {
    const t = ctx.titles[kind], RULE = /\\titlerule\*?(?:\s*\[[^\]]*\])?/g;
    const label = t.label !== undefined ? t.label : ctx.titles.label !== undefined ? ctx.titles.label : '\\thetitle';
    const before = t.before || '', after = t.after || '', format = t.format || '';
    const align = /\\(?:centering|filcenter|center)(?![a-zA-Z])/.test(format) ? 'center' : /\\(?:raggedleft|filleft)(?![a-zA-Z])/.test(format) ? 'right' : 'left';
    const bare = (x) => x.replace(RULE, '').replace(/\\(?:centering|raggedright|raggedleft|fil(?:center|left|right|last|inner)|vspace\*?\s*\{[^{}]*\})(?![a-zA-Z])/g, '');
    const sep = t.sep === undefined ? (ctx.titles.label !== undefined ? '0pt' : '1em') : cssWidth(t.sep.replace(/\s*(?:plus|minus)[^]*/, '')) || '0pt';
    const own = t.shape === 'display';
    const words = /#1/.test(before) ? bare(before).replace(/#1/g, () => title) : `${bare(before)}{${title}}`;
    const mark = num && t.label === undefined && ctx.titles.label === undefined ? numberAs(ctx, kind, num) : num && label.trim() ? renderInline(ctx, bare(label).replace(/\\thetitle(?![a-zA-Z])/g, `\\the${kind}`)) : '';
    const inner = (mark ? `<span class="latex-secnum" style="${own ? `display:block;margin:0 0 ${sep}` : `margin-right:${sep}`}">${mark}</span>` : '') + renderInline(ctx, words) + (bare(after).trim() ? renderInline(ctx, bare(after)) : '');
    const rule = (x) => ((x.match(RULE) || []).length ? '<span class="latex-title-rule"></span>' : '');
    const html = rule(format) + rule(before + label) + renderInline(ctx, `${bare(format)}\uE000`).replace('\uE000', () => inner) + rule(after);
    let style = t.format === undefined ? '' : `font:inherit;line-height:1.25;text-transform:none;text-align:${align}`;
    if (t.space && kind !== 'paragraph') {
      const len = (x) => { const star = /^\*\s*([\d.]+)/.exec(x || ''); return star ? `${star[1]}ex` : signedWidth((x || '').replace(/\s*(?:plus|minus|\\@?plus|\\@?minus)[^]*/, '')); };
      const [left, above, below] = t.space.map(len);
      if (above) style += `;margin-top:${above}`;
      if (below) style += `;margin-bottom:${below}`;
      if (left && parseFloat(left)) style += `;margin-left:${left}`;
    }
    return { html, style: style.replace(/^;/, '') };
  }

  // The number of a heading as the paper's class writes it.
  const numberAs = (ctx, kind, num) => (ctx.dialect.number && !(ctx.appendix && ctx.dialect.formats && kind === 'section') ? ctx.dialect.number(num, kind, ctx.counters[kind]) : num);
  function renderHeading(ctx, kind, starred, title, rest) {
    const deep = ctx.chapters ? 1 : 0;
    const level = { part: 2, chapter: 2, section: 2 + deep, subsection: 3 + deep, subsubsection: 4 + deep }[kind];
    const num = starred ? '' : stepHeading(ctx, kind);
    const type = ctx.appendix && kind === (ctx.chapters ? 'chapter' : 'section') ? 'appendix' : /section/.test(kind) ? 'section' : kind;
    // A \label right after the heading names it.
    const lbl = /^\s*\\label\{([^}]*)\}/.exec(rest);
    const id = lbl ? `${ctx.uid}-${lbl[1].trim()}` : ctx.wantsContents || /\\tableofcontents/.test(rest) ? `${ctx.uid}-toc-${ctx.toc.length + 1}` : '';
    const words = renderInline(ctx, title);
    if (!starred) ctx.toc.push({ level: HEAD_LEVEL[kind], num, id, html: words.replace(/<sup class="latex-fn-ref"[^]*?<\/sup>/g, '').replace(/ id="[^"]*"/g, '').replace(/<\/?a\b[^>]*>/g, '') });
    // The heading carries the id itself, so the same \label must not also
    // render its own anchor further down — that would be a duplicate id.
    if (lbl) (ctx.headingLabels || (ctx.headingLabels = new Set())).add(lbl[1].trim());
    // Without a number, a reference to it shows its title.
    if (lbl) ctx.labels[lbl[1].trim()] = num ? { num, type, title: words } : { num: plainText(ctx, title), type: 'title', title: words };
    ctx.currentRef = num ? { num, type, title: words } : null;
    let space = '';
    if (ctx.titles[kind] || (ctx.titles.label !== undefined && num)) {
      if (!ctx.titles[kind]) ctx.titles[kind] = { format: TITLE_FONT[kind] || '\\bfseries' };
      const t = titled(ctx, kind, num, title);
      if (ctx.titles[kind].format !== undefined) return `<h${level}${id ? ` id="${esc(id)}"` : ''} class="latex-titled" style="${t.style}">${t.html}</h${level}>`;
      space = t.style ? ` style="${t.style}"` : '';
    }
    return `<h${level}${id ? ` id="${esc(id)}"` : ''}${space}>` +
      (num ? `<span class="latex-secnum">${numberAs(ctx, kind, num)}</span>` : '') +
      words + `</h${level}>`;
  }

  // The keys of a tcolorbox (and of mdframed): its colours, rules and room, as
  // a style that printed pages use. The numbers are those of the packages.
  const BOX_SIZES = {
    normal: 'boxrule=0.5mm,boxsep=1mm,left=4mm,right=4mm,top=2mm,bottom=2mm,toptitle=0pt,bottomtitle=0pt,arc=1mm',
    title: 'boxrule=0.4mm,boxsep=1mm,left=2mm,right=2mm,top=0.25mm,bottom=0.25mm,toptitle=0pt,bottomtitle=0pt,arc=0.75mm',
    small: 'boxrule=0.3mm,boxsep=1mm,left=1mm,right=1mm,top=0pt,bottom=0pt,toptitle=0pt,bottomtitle=0pt,arc=0.5mm',
    fbox: 'boxrule=0.4pt,boxsep=3pt,left=0pt,right=0pt,top=0pt,bottom=0pt,toptitle=0pt,bottomtitle=0pt,arc=1pt',
    tight: 'boxrule=0.4pt,boxsep=0pt,left=0pt,right=0pt,top=0pt,bottom=0pt,toptitle=0pt,bottomtitle=0pt,arc=0pt',
    minimal: 'boxrule=0pt,boxsep=0pt,left=0pt,right=0pt,top=0pt,bottom=0pt,toptitle=0pt,bottomtitle=0pt,arc=0pt',
  };
  function boxLook(ctx, env, opts) {
    const set = new Map(), styles = ctx.boxStyles || {}, tcb = env === 'tcolorbox' || env === 'mybox';
    const read = (text, deep) => keysIn(text).forEach(([k, v]) => {
      if (k === 'size' && BOX_SIZES[v]) read(BOX_SIZES[v], deep);
      else if (deep < 6 && k && styles[k]) read(styles[k].replace(/#1/g, v || ''), deep + 1);
      else if (/^(?:sharp|sharpish) corners$/.test(k)) set.set('arc', '0pt');
      else if (/^(?:top|bottom|left|right)rule$/.test(k)) set.set(k, v);
      else if (k === 'boxrule') { ['toprule', 'bottomrule', 'leftrule', 'rightrule'].forEach(r => set.delete(r)); set.set(k, v); }
      else if (k === 'frame hidden') set.set('hidden', true);
      else if (k === 'center title') set.set('center title', true);
      else set.set(k, v === null ? true : v);
    });
    if (tcb) read(`size=normal,colback=black!5!white,colframe=black!75!white,coltitle=white${styles[''] || ''}`, 0);
    read(opts, 0);
    const get = (...names) => { for (const n of names) if (typeof set.get(n) === 'string') return set.get(n).trim(); return ''; };
    const css = [], ink = (v) => { const c = v && safeColor(v); return c && c !== 'inherit' ? c : ''; };
    const size = (v) => { const m = /^(-?[\d.]+)\s*(pt|bp|mm|cm|in|em|ex|pc|\\baselineskip)$/.exec(v || ''); return m ? (m[2] === '\\baselineskip' ? `calc(${m[1]} * var(--pg-line))` : m[1] + ({ bp: 'px', pc: 'pc' }[m[2]] === 'px' ? 'pt' : m[2])) : /^0+$/.test(v || '') ? '0pt' : ''; };
    const put = (name, v) => { if (v) css.push(`--bx-${name}:${v}`); };
    if (tcb) {
      const sep = size(get('boxsep')), hidden = set.get('hidden') || set.get('frame empty');
      put('back', set.get('interior hidden') || set.get('interior empty') ? 'transparent' : ink(get('colback', 'colbackback')));
      put('frame', ink(get('colframe')));
      put('ink', ink(get('coltext', 'colupper')));
      put('title-ink', ink(get('coltitle')));
      put('title-back', ink(get('colbacktitle')));
      for (const side of ['top', 'right', 'bottom', 'left']) put('rule-' + side, hidden ? '0pt' : size(get(side + 'rule', 'boxrule')));
      put('arc', size(get('arc')));
      put('sep', sep);
      for (const side of ['left', 'right', 'top', 'bottom', 'toptitle', 'bottomtitle']) put(side, size(get(side)));
      put('above', size(get('before skip', 'beforeafter skip', 'beforeafter skip balanced')));
      put('below', size(get('after skip', 'beforeafter skip', 'beforeafter skip balanced')));
      const wide = cssWidth(get('width'));
      if (wide && wide !== '100%') css.push(`width:${wide}`);
    } else if (env === 'mdframed') {
      put('back', ink(get('backgroundcolor')));
      put('frame', ink(get('linecolor')) || 'currentColor');
      for (const side of ['top', 'right', 'bottom', 'left']) put('rule-' + side, set.get('hidealllines') === 'true' || get(side + 'line') === 'false' ? '0pt' : size(get('linewidth')) || '0.4pt');
      put('arc', size(get('roundcorner')));
      for (const [side, or] of [['left', '10pt'], ['right', '10pt'], ['top', '5pt'], ['bottom', '5pt']]) put(side, size(get(`inner${side}margin`)) || or);
      put('above', size(get('skipabove')));
      put('below', size(get('skipbelow')));
    } else if (env === 'framed') css.push('--bx-frame:currentColor;--bx-rule-top:0.8pt;--bx-rule-right:0.8pt;--bx-rule-bottom:0.8pt;--bx-rule-left:0.8pt;--bx-top:9pt;--bx-bottom:9pt;--bx-left:9pt;--bx-right:9pt');
    else { css.push('--bx-top:3pt;--bx-bottom:3pt;--bx-left:3pt;--bx-right:3pt'); put('back', ink('shadecolor')); }
    const breaks = env !== 'tcolorbox' && env !== 'mybox' ? true : set.has('breakable') && set.get('breakable') !== 'false';
    return {
      style: css.join(';').replace(/"/g, "'"), kind: get('hxbox'), label: get('label'), title: get('title', 'adjusted title', 'frametitle'), fontTitle: get('fonttitle', 'frametitlefont'),
      // float=htb: \begin{tcolorbox} is a float of its own kind.
      float: ['float', 'float*'].filter(k => tcb && set.has(k)).map(k => [k === 'float*', (/^[htbpH!]+$/.exec(set.get(k) || '') || ['htb'])[0]]).pop(),
      fontUpper: get('fontupper') ? get('fontupper') + ' ' : '',
      classes: `${tcb ? ' tcb' : ''}${breaks ? '' : ' whole'}${set.has('enhanced') || set.has('enhanced jigsaw') ? ' open' : ''}${set.get('center title') || /center/.test(get('halign title')) ? ' mid' : ''}${/center/.test(get('halign', 'halign upper')) || set.has('center upper') ? ' latex-centered' : ''}`,
    };
  }
  function fitBox(ctx, by, body) {
    const x = /^([wsmph])=([\d.]+)$/.exec(by), name = x && { w: 'width', s: 'scale', m: 'most', p: 'wide', h: 'high' }[x[1]];
    return `<div class="latex-fit"${x ? ` data-${name}="${x[2]}"` : ''}><div>` + renderBlocks(ctx, body) + '</div></div>';
  }

  // One environment that can't be rendered must not take the page with it:
  // its words are shown instead.
  function renderEnvironment(ctx, env, body) {
    const tab = ctx.tab, tabs = ctx.tabs;
    ctx.tabs = [];
    try { return environment(ctx, env, body); }
    catch (error) {
      hx.report(hx.current, `the environment ${env}`, error);
      return `<p>${esc(stripMarks(body).replace(/\u0001\d+\u0001/g, ' ').replace(/\\[a-zA-Z]+\*?|[{}]/g, ' ').replace(/\s+/g, ' ').trim())}</p>`;
    } finally { ctx.tab = tab; ctx.tabs = tabs; }
  }

  function environment(ctx, env, body) {
    const base = env.replace(/\*$/, '');
    if (LIST_ENVS[env]) return renderList(ctx, env, body);
    if (env === 'tabbing') return renderTabbing(ctx, body);
    if (env === 'hxgroup') { // what is renamed in an environment ends with it
      const was = { names: ctx.names, formats: ctx.formats };
      ctx.formats = { ...ctx.formats };
      const html = renderBlocks(ctx, body);
      Object.assign(ctx, was);
      return html;
    }
    if (DECLARATIONS[env] || SIZES[env]) { // \begin{small}
      const css = SIZES[env] ? `font-size:${SIZES[env]}em` : /^bf/.test(env) ? 'font-weight:600' : /^(?:em|it|sl)/.test(env) ? 'font-style:italic' : /^sc/.test(env) ? 'font-variant:small-caps' : /^tt/.test(env) ? 'font-family:var(--hx-font-mono)' : '';
      return `<div${css ? ` style="${css}"` : ''}>${renderBlocks(ctx, body)}</div>`;
    }
    if (TABULAR_ENVS.includes(env)) return renderTabular(ctx, env, body);
    const float = FLOAT_ENVS[env] || ctx.floats[base];
    if (float) return renderFloat(ctx, float, env, body);
    if (env === 'subfigure' || env === 'subtable') {
      return renderSubfloat(ctx, env === 'subtable' ? 'table' : 'figure', String(ctx.counters[env === 'subtable' ? 'table' : 'figure'] + 1), body);
    }
    if (QUOTE_ENVS.includes(env)) return '<blockquote class="latex-quote">' + renderBlocks(ctx, body) + '</blockquote>';
    if (env === 'center') return '<div class="latex-center">' + renderBlocks(ctx, body) + '</div>';
    if (env === 'flushright') return '<div class="latex-right">' + renderBlocks(ctx, body) + '</div>';
    if (env === 'flushleft') return '<div>' + renderBlocks(ctx, body) + '</div>';
    if (env === 'abstract') {
      return '<div class="latex-abstract"><p class="latex-abstract-title">' + ctx.names.abstract + '</p>' +
        renderBlocks(ctx, body) + '</div>';
    }
    if (env === 'hxlisting') {
      const c = readGroup(body, 0), l = readGroup(body, c.end), p = readGroup(body, l.end), key = l.content.trim(), place = p.content.trim();
      if (c.content.trim() || key) step(ctx, 'listing');
      const num = theOf(ctx, 'listing');
      if (key) ctx.labels[key] = { num, type: 'listing' };
      return `<figure class="latex-float latex-listing"${place[0] === '*' ? ' data-wide=""' : ''}${place ? ` data-place="${esc(place.replace('*', ''))}"` : ''}${key ? ` id="${esc(ctx.uid + '-' + key)}"` : ''}>` +
        (c.content.trim() ? `<figcaption><span class="latex-cap-label">${ctx.names.listing} ${num}${ctx.zh ? '' : ':'}</span> ${renderInline(ctx, c.content)}</figcaption>` : '') +
        `${/\\begin\{hxcode\}/.test(body) ? renderBlocks(ctx, body.slice(p.end).trim()) : body.slice(p.end).trim()}</figure>`;
    }
    if (env === 'hxcode') { // the LaTeX in a listing, once the macros are known
      const at = /\u0001(\d+)\u0001/.exec(body), inner = [];
      for (let g, k = at.index + at[0].length; (g = readGroup(body, k)); k = g.end) inner.push(g.content);
      const code = ctx.slots[+at[1]];
      code.html = code.html.replace(/[\ue100-\uf000]/g, (c) => { const t = inner[c.charCodeAt(0) - 0xE100]; return t === undefined ? c : `<span class="latex-code-tex">${renderInline(ctx, t)}</span>`; });
      return at[0];
    }
    if (env === 'appendices') return renderBlocks(ctx, '\\appendix ' + body);
    if (/^(?:acks?|acknowledg(?:e)?ments?)$/i.test(env)) return `<h2>${esc(ctx.zh ? '致谢' : 'Acknowledgments')}</h2>` + renderBlocks(ctx, body);
    if (env === 'IEEEkeywords') return `<div class="latex-indexterms">${renderBlocks(ctx, `\\textbf{\\textit{Index Terms}}---${body.trim()}`)}</div>`;
    if (/^(?:keywords?|CCSdesc)$/i.test(env)) return `<div class="latex-keywords">` + renderBlocks(ctx, `\\textbf{${ctx.zh ? '关键词：' : 'Keywords:'}} ` + body.trim().replace(/\s*\\(?:sep|and|quad|qquad)(?![a-zA-Z])\s*/g, ', ')) + '</div>';
    if (env === 'tcolorbox' || env === 'mdframed' || env === 'framed' || env === 'shaded' || env === 'mybox') {
      const o = readOptional(body, 0), look = boxLook(ctx, env, o ? stripMarks(o.content).replace(/\s*\n\s*/g, ' ') : '');
      let { title, label } = look;
      if (look.kind && (label || /\\thetcbcounter/.test(title))) {
        const num = ctx.counters['box-' + look.kind] = (ctx.counters['box-' + look.kind] || 0) + 1;
        title = title.replace(/\\thetcbcounter(?![a-zA-Z])/g, () => String(num));
        if (label) ctx.labels[label] = { num: String(num), type: 'box' };
      }
      // The size of fontupper holds to the end of the box, so its lines are as close.
      let small = '';
      const upper = look.fontUpper.replace(/\\(tiny|scriptsize|footnotesize|small|large)(?![a-zA-Z])\s*/, (x, n) => { small = ` style="font-size:${SIZES[n]}em;line-height:${leadOf(SIZES[n])}"`; return ''; });
      const bare = title.trim() && look.fontTitle ? `{${look.fontTitle} ${title}}` : title;
      const boxed = `<div class="latex-box${look.classes}"${label ? ` id="${esc(ctx.uid + '-' + label)}"` : ''}${look.style ? ` style="${look.style}"` : ''}>${title.trim() ? `<div class="latex-box-title">${renderInline(ctx, bare)}</div>` : ''}<div class="latex-box-body"${small}>${renderBlocks(ctx, upper + (o ? body.slice(o.end) : body))}</div></div>`;
      if (!look.float || !ofPaper()) return boxed;
      const float = `<figure class="latex-float latex-float-box" data-place="${look.float[1]}">${boxed}</figure>`;
      return look.float[0] ? `<div class="hatex-span">${float}</div>` : float;
    }
    if (env === 'overpic') return renderOverpic(ctx, body);
    if (ENV_ARGS[base]) { // lengths, before the text
      let i = 0;
      const o = readOptional(body, i); if (o) i = o.end;
      for (let k = 0; k < ENV_ARGS[base]; k++) { const g = readGroup(body, i); if (g) i = g.end; }
      return renderBlocks(ctx, body.slice(i));
    }
    if (env === 'thebibliography') return renderBibliography(ctx, body);
    if (env === 'algorithmic' || env === 'algorithmic*') {
      const opt = readOptional(body, 0);
      return renderAlgorithmic(ctx, opt ? body.slice(opt.end) : body, !!opt);
    }
    if (env === 'adjustbox') {
      const g = readGroup(body, 0);
      return fitBox(ctx, scaleOf('adjustbox', g ? g.content : ''), g ? body.slice(g.end) : body);
    }
    if (env === 'latexfit') {
      const o = readOptional(body, 0);
      return fitBox(ctx, o ? o.content.trim() : '', o ? body.slice(o.end) : body);
    }
    if (env === 'minipage') {
      const w = readGroup(body, afterOptions(body, 0));
      const width = w ? cssWidth(w.content) : '';
      return `<div class="latex-minipage${boxAt(body)}${/\\(?:centering|centerline)(?![a-zA-Z])/.test(body) ? ' latex-centered' : ''}"${width ? ` style="width:${width}"` : ''}>` +
        renderBlocks(ctx, w ? body.slice(w.end) : body) + '</div>';
    }
    if (ctx.theorems[env] || ctx.theorems[base]) return renderTheorem(ctx, ctx.theorems[env] || ctx.theorems[base], env, body);
    // document, unknown environments, ...: just their content.
    return renderBlocks(ctx, body);
  }

  const ENV_ARGS = { otherlanguage: 1, adjustwidth: 2, changemargin: 2, addmargin: 1, spacing: 1 };
  const afterOptions = (s, i) => { for (let o; (o = readOptional(s, i));) i = o.end; return i; };

  // \= sets a tab stop and \> moves to the next: rows of cells.
  function renderTabbing(ctx, body) {
    const rows = splitTopLevel(body, (s, k) => (s.startsWith('\\\\', k) ? 2 : s.startsWith('\\kill', k) ? 5 : 0));
    const kept = [];
    let at = 0;
    for (const r of rows) { at += r.length; if (body.startsWith('\\kill', at)) at += 5; else { at += 2; kept.push(r); } }
    const html = kept.filter(r => stripMarks(r).trim()).map(r => {
      const cells = stripMarks(r).split(/\\[=>]/).map(c => c.replace(/\\[+\-<']/g, ''));
      return `<tr>${cells.map(c => `<td>${renderInline(ctx, c.trim())}</td>`).join('')}</tr>`;
    }).join('');
    return `<div class="latex-table-wrap latex-tabbing"><table class="latex-table"><tbody>${html}</tbody></table></div>`;
  }

  // A picture with words on it; \put counts in hundredths of its width.
  function renderOverpic(ctx, body) {
    const o = readOptional(body, 0), p = readGroup(body, o ? o.end : 0);
    if (!p) return renderBlocks(ctx, body);
    const opts = o ? o.content : '', unit = /permil/.test(opts) ? 10 : 1, labels = [];
    for (let x, re = /\\put\s*\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)\s*(?=\{)/g; (x = re.exec(body));) {
      const g = readGroup(body, re.lastIndex);
      if (g) labels.push(`<span style="left:${x[1] / unit}%;bottom:${x[2] / unit}cqw">${renderInline(ctx, stripMarks(g.content))}</span>`);
    }
    const img = imageTag(stripMarks(p.content).trim(), opts), width = /style="([^"]*width:[^;"]+)/.exec(img);
    return `<span class="latex-overpic"${width ? ` style="${width[1]}"` : ''}>${img.replace(/ style="[^"]*"/, '')}${labels.join('')}</span>`;
  }

  // How a list is spaced on a page, from the options of enumitem ("nosep",
  // "leftmargin=*", …) and lengths set inside it: a style attribute, which only
  // printed pages use.
  function listStyle(env, depth, opts, inside, label) {
    const kind = { compactitem: 'itemize', compactenum: 'enumerate', compactdesc: 'description' }[env] || env;
    const all = hx.listSettings ? hx.listSettings(hx.printing).filter(d => !d.names.length || (d.names.some(n => n === kind || (/^\d$/.test(n) && +n === depth && d.names.length === 1)) && d.names.every(n => !/^\d$/.test(n) || +n === depth))).map(d => d.keys) : [];
    if (env.startsWith('compact')) all.push('nosep');
    const text = [...all, opts, inside].filter(Boolean).join(',');
    if (!text) return '';
    const css = (v) => {
      const m = /^\s*([-+]?[\d.]*)\s*(pt|bp|in|cm|mm|pc|em|ex|\\[a-zA-Z]+)/.exec(v);
      if (!m) return /^\s*-?0*\.?0*\s*$/.test(v) && v.trim() ? '0px' : null;
      const n = m[1] === '' || m[1] === '+' ? 1 : m[1] === '-' ? -1 : parseFloat(m[1]);
      if (Number.isNaN(n)) return null;
      if (m[2] === 'em') return `${n}em`;
      if (m[2] === 'ex') return `${+(n * 0.44).toFixed(3)}em`;
      const one = { pt: 1.3284, bp: 1.3333, in: 96, cm: 37.795, mm: 3.7795, pc: 15.94 }[m[2]];
      if (one) return `${+(n * one).toFixed(2)}px`;
      const own = { '\\parindent': '--pg-indent', '\\baselineskip': '--pg-line', '\\parskip': '--pg-skip', '\\leftmargini': '--pg-list-inset', '\\labelsep': '' }[m[2]];
      return own === undefined ? null : own ? `calc(${n} * var(${own}, 0px))` : `${n * 0.5}em`;
    };
    const HALF = 'calc(var(--pg-item-gap) / 2)';
    const set = {};
    for (const m of text.matchAll(/(?:^|,)\s*([a-zA-Z]+\*?)\s*(?:=\s*(\{[^{}]*\}|(?:\{[^{}]*\}|[^,{])*))?/g)) {
      const k = m[1], v = (m[2] || '').replace(/^\{|\}\s*$/g, '').trim();
      if (k === 'nosep') Object.assign(set, { top: '0px', item: '0px', par: '0px' });
      else if (k === 'noitemsep') Object.assign(set, { item: '0px', par: '0px' });
      else if (k === 'topsep' || k === 'itemsep' || k === 'parsep' || k === 'labelsep') { const c = css(v); if (c) set[k.slice(0, -3).replace('label', 'sep')] = c; }
      else if (k === 'leftmargin' || k === 'left') {
        if (v === '*' || k === 'left' || v === '!') set.in = `${k === 'left' ? css(v.split('..')[0]) || '0px' : '0px'}|*`;
        else { const c = css(v); if (c) set.in = c; }
        if (k === 'left' && / *\.\. */.test(v)) { const c = css(v.split('..')[1]); if (c) set.in = c; }
      } else if (k === 'wide') set.wide = true;
    }
    const out = [];
    if (set.top !== undefined) out.push(`--li-top:${set.top}`);
    if (set.item !== undefined || set.par !== undefined) out.push(`--li-gap:${set.item === '0px' && set.par === '0px' ? '0px' : `calc(${set.item || HALF} + ${set.par || HALF})`}`);
    if (set.wide) out.push('--li-in:0px');
    else if (set.in) {
      const [a, star] = set.in.split('|');
      let w = 0;
      for (const c of label) w += /[.,:;']/.test(c) ? 0.25 : /[ijlt]/.test(c) ? 0.28 : /[()[\]rfI]/.test(c) ? 0.333 : /[A-Zm]/.test(c) ? 0.7 : 0.5;
      out.push(`--li-in:${star ? `calc(${a} + ${+w.toFixed(3)}em + ${set.sep || '0.5em'})` : a}`);
    }
    return out.length ? ` style="${out.join(';')}"${set.wide ? ' data-wide' : ''}` : '';
  }

  function renderList(ctx, env, body) {
    const tag = LIST_ENVS[env];
    const chunks = splitTopLevel(body, (s, k) => {
      if (!s.startsWith('\\item', k) || /[a-zA-Z]/.test(s[k + 5] || '')) return 0;
      return 5;
    });
    // The line marker in front of each \item trails the previous chunk.
    const lines = [];
    for (let k = 0; k < chunks.length - 1; k++) {
      const t = /\u0005(\d+)\u0005[ \t]*$/.exec(chunks[k]);
      lines.push(t ? t[1] : null);
      if (t) chunks[k] = chunks[k].slice(0, t.index);
    }
    const items = chunks.slice(1);
    // [label=(\roman*), start=3] of enumitem, [(a)] of enumerate.
    let head = stripMarks(chunks[0]).trim();
    const lead = env === 'list' ? null : readOptional(head, 0);
    const opts = lead ? lead.content : '';
    if (lead) head = head.slice(lead.end);
    let pattern = optionOf(opts, 'label');
    if (env === 'list') { // \begin{list}{label}{settings}
      const g = readGroup(head, 0), set = g && readGroup(head, g.end);
      pattern = g ? g.content.trim() : '';
      const own = set && /\\usecounter\s*\{([^{}]*)\}/.exec(set.content);
      if (own) ctx.counters[own[1].trim()] = 0;
      const inside = [...(set ? set.content : '').matchAll(/\\hxlist\{([^{}]*)\}/g)].map(m => m[1]).join(',');
      return `<ul class="latex-list"${listStyle('list', 0, '', inside, '')}>${items.map((raw, n) => {
        const o = readOptional(raw, 0);
        if (own) step(ctx, own[1].trim());
        return listItem(ctx, o ? raw.slice(o.end) : raw, lines[n], o ? o.content : withNumbers(ctx, pattern));
      }).join('')}</ul>`;
    }
    const inline = env.endsWith('*') || env.startsWith('inpara');
    if (!inline) ctx.listDepth++;
    const kind = tag === 'ol' ? 'enum' : 'item';
    const depth = Math.min(4, Math.max(1, (ctx.depths = ctx.depths || { enum: 0, item: 0 })[kind] += 1));
    const counter = 'enum' + ['i', 'ii', 'iii', 'iv'][depth - 1];
    if (!pattern && tag === 'ol' && opts && !/=|(?:^|,)\s*(?:wide|no(?:item)?sep|resume\*?|inline|unboxed|compact|sepanswers)\s*(?:,|$)/.test(opts)) {
      pattern = opts.replace(/(?<![a-zA-Z\\])[1aAiI](?![a-zA-Z])/, (c) => ({ 1: '\\arabic*', a: '\\alph*', A: '\\Alph*', i: '\\roman*', I: '\\Roman*' })[c]);
    }
    const fromFormat = !pattern && tag !== 'dl' && ctx.formats[`label${kind}${['i', 'ii', 'iii', 'iv'][depth - 1]}`] !== undefined;
    if (!pattern && tag !== 'dl') pattern = ctx.formats[`label${kind}${['i', 'ii', 'iii', 'iv'][depth - 1]}`] || (tag === 'ol' && ctx.formats[counter] !== undefined ? `\\the${counter}.` : '');
    const saved = ctx.savedLists || (ctx.savedLists = {});
    const again = /(?:^|,)\s*resume(\*?)(?:\s*=\s*([^,]*))?/.exec(opts), key = again && again[2] ? again[2].trim() : counter;
    const series = optionOf(opts, 'series');
    if (again && again[1] && !pattern && saved[key]) pattern = saved[key].pattern;
    if (tag === 'dl' || /^\\arabic\*\.?$/.test(pattern)) pattern = '';
    const numbered = tag === 'ol' || /\\(?:arabic|[aA]lph|[rR]oman)\s*\*/.test(pattern);
    if (numbered) {
      ctx.counters[counter] = again && saved[key] ? saved[key].n : optionOf(opts, 'start') ? (parseInt(withNumbers(ctx, optionOf(opts, 'start')), 10) || 1) - 1 : 0;
      if (depth < 4) ctx.counters['enum' + ['i', 'ii', 'iii', 'iv'][depth]] = 0;
    }
    counterCommands(ctx, head);
    const labelOf = () => withNumbers(ctx, pattern.replace(/\\(arabic|alph|Alph|roman|Roman|fnsymbol)\s*\*/g, `\\$1{${counter}}`));
    // What \ref to a \label in this item shows: 2, (ii), or 2a one level down.
    const nameIt = (label) => {
      const own = ctx.formats[counter] !== undefined || !pattern ? theOf(ctx, counter) : plainText(ctx, optionOf(opts, 'ref') ? withNumbers(ctx, optionOf(opts, 'ref').replace(/\\(arabic|alph|Alph|roman|Roman)\s*\*/g, `\\$1{${counter}}`)) : label).replace(/\.$/, '');
      if (fromFormat) ctx.currentRef = { num: theOf(ctx, counter), type: 'item' };
      else ctx.currentRef = { num: (!pattern && depth > 1 ? theOf(ctx, 'enum' + ['i', 'ii', 'iii'][depth - 2]) : '') + own, type: 'item' };
    };
    const before = ctx.currentRef;
    let html;
    if (inline) { // inside the sentence
      html = items.map((raw) => {
        const own = readOptional(raw, 0);
        if (!own && numbered) step(ctx, counter);
        const label = own ? own.content : pattern ? labelOf() : tag === 'ol' ? `(${ctx.counters[counter]})` : '•';
        if (numbered) nameIt(label);
        return `${renderInline(ctx, label)} ${renderInline(ctx, own ? raw.slice(own.end) : raw).trim()}`;
      }).join(' ');
    } else {
      const types = ['1', 'a', 'i', 'A'];
      let first = 1, next = 1;
      const inner = items.map((raw, n) => {
        const own = readOptional(raw, 0);
        let label = own ? own.content : null, value = '';
        if (own) { raw = raw.slice(own.end); next++; } // the browser counts it, LaTeX does not
        else if (numbered) {
          step(ctx, counter);
          const at = ctx.counters[counter];
          if (!n) first = next = at;
          if (pattern) label = labelOf(); else if (at !== next) value = ` value="${at}"`;
          next = at + 1;
          nameIt(label);
        } else if (pattern) label = pattern;
        return listItem(ctx, raw, lines[n], label, tag, value);
      }).join('');
      const type = tag === 'ol' ? ` type="${types[depth - 1]}" data-level="${depth}"` : '';
      const inside = [...(chunks[0] + (items[0] || '').split('\\begin')[0]).matchAll(/\\hxlist\{([^{}]*)\}/g)].map(m => m[1]).join(',');
      const widest = tag === 'dl' ? '' : pattern ? plainText(ctx, numbered ? labelOf() : pattern) || '•' : tag === 'ol' ? `${numbered ? ctx.counters[counter] : 1}.` : '•';
      html = `<${tag} class="latex-list"${listStyle(env, ctx.listDepth, opts, inside, widest)}${type}${tag === 'ol' && first !== 1 && !pattern ? ` start="${first}"` : ''}>${inner}</${tag}>`;
      ctx.listDepth--;
    }
    ctx.depths[kind]--;
    if (numbered) for (const k of [counter, series].filter(Boolean)) saved[k] = { n: ctx.counters[counter], pattern };
    ctx.currentRef = before;
    return html;
  }
  function listItem(ctx, raw, line, label, tag, value) {
    const dl = line ? ` data-line="${line}"` : '';
    let html = renderBlocks(ctx, raw);
    // A single paragraph stays tight inside its list item.
    if (/^<p[ >][\s\S]*<\/p>$/.test(html) && html.indexOf('<p', 1) < 0) html = html.replace(/^<p[^>]*>/, '').slice(0, -4);
    if (tag === 'dl') return `<dt${dl}>${label != null ? renderInline(ctx, label) : ''}</dt><dd>${html}</dd>`;
    if (label != null) return `<li${dl} class="latex-custom-label"><span class="latex-item-label">${renderInline(ctx, label)}</span>${html}</li>`;
    return `<li${dl}${value || ''}>${html}</li>`;
  }

  const SUBFLOAT_ENVS = ['subfigure', 'subtable', 'minipage'];

  // [t], [b]: the first or the last lines of the boxes in a row are level.
  const boxAt = (body, or = 'c') => { const o = /^\s*\[\s*([tbcTB])\s*\]/.exec(body), at = (o ? o[1] : or).toLowerCase(); return at === 'c' ? '' : ` at-${at}`; };

  // \caption{...} → a block slot rendered in place (above or below the content).
  function replaceCaptions(ctx, body, label, kind) {
    const bare = []; // \caption*{…} has no number
    let seen = 0, done = 0;
    body = body.replace(/\\caption(of\*?\s*\{[^}]*\}|\*)?\s*(?:\[(?:[^\[\]]|\[[^\]]*\])*\])?\s*(?=\{)/g, (m, x) => { if (x && x.includes('*')) bare.push(seen); seen++; return '\\caption'; });
    let out = '', i = 0, k;
    while ((k = body.indexOf('\\caption', i)) >= 0) {
      const g = readGroup(body, k + 8);
      if (!g) break;
      out += body.slice(i, k);
      // The caption's own source line goes on the <figcaption>.
      const t = /\u0005(\d+)\u0005[ \t]*$/.exec(out);
      if (t) out = out.slice(0, t.index);
      const tab = ctx.tab;
      const words = renderInline(ctx, g.content);
      ctx.tab = tab;
      if (ctx.currentRef) ctx.currentRef.title = words;
      const cap = `<figcaption${capAttr(ctx, kind, g.content)}${t ? ` data-line="${t[1]}"` : ''}>${label && !bare.includes(done++) ? `<span class="latex-cap-label">${label}</span> ` : ''}` +
        words + '</figcaption>';
      out += '\n\n' + slot(ctx, cap, true) + '\n\n';
      i = g.end;
    }
    return out + body.slice(i);
  }

  function takeLabels(ctx, body, num, type) {
    let id = '';
    body = body.replace(/\\label\{([^}]*)\}/g, (m, key) => {
      key = key.trim();
      if (num) ctx.labels[key] = { num, type, title: ctx.currentRef && ctx.currentRef.title, sub: ctx.currentRef && ctx.currentRef.sub };
      if (!id) id = `${ctx.uid}-${key}`;
      return '';
    });
    return { body, id };
  }

  function capLabel(ctx, kind, num) {
    const own = { ...ctx.captions[''], ...ctx.captions[kind] };
    if (own.bare) return '';
    return `${own.name ? plainText(ctx, own.name) : ctx.names[kind]} ${num}${own.sep !== undefined ? own.sep : ctx.zh ? '' : ':'}`;
  }

  // Like LaTeX, a float is numbered by its own \caption; sub-figures inside it
  // are rendered first so their captions and labels stay theirs.
  function renderFloat(ctx, kind, env, body) {
    const prev = ctx.currentRef;
    // What is set in a float ends with it.
    const state = { captions: ctx.captions, rowColors: ctx.rowColors, tab: ctx.tab, formats: ctx.formats, names: ctx.names };
    ctx.formats = { ...ctx.formats };
    let wrap = '', wide = '', place = '';
    if (env === 'wrapfigure' || env === 'wraptable') { // [lines]{r}[overhang]{width}
      let j = afterOptions(body, 0);
      const side = readGroup(body, j); if (side) j = afterOptions(body, side.end);
      const w = side && readGroup(body, j); if (w) j = w.end;
      body = body.slice(j);
      const width = w ? cssWidth(w.content) : '';
      // \\textwidth and \\columnwidth are still the page's in there.
      if (/%$/.test(width) && parseFloat(width) > 0) body = body.replace(/(?<=(?:width\s*=|\\resizebox\s*\{|\\begin\{(?:minipage|subfigure|subtable)\}(?:\s*\[[^\]]*\])*\s*\{)\s*)([\d.]*)\s*\\(?:textwidth|columnwidth)(?![a-zA-Z])/g, (m, x) => `${+Math.min(1, parseFloat(x || '1') * 100 / parseFloat(width)).toFixed(4)}\\linewidth`);
      wrap = side ? ` latex-wrap latex-wrap-${/^[lLiI]/.test(side.content.trim()) ? 'l' : 'r'}` : '';
      wide = parseFloat(width) > 0 ? ` style="width:${width}"` : '';
    } else if (env === 'SCfigure') body = body.slice(afterOptions(body, 0));
    else {
      const o = readOptional(body, 0); // placement like [htbp]
      if (o && /^[!htbpHtLRl]*$/.test(o.content.trim())) { body = body.slice(o.end); place = o.content.trim(); }
    }
    body = body.replace(/\\captionsetup\s*(?:\[([^\]]*)\])?\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g, (m, type, opts) => {
      ctx.captions = { ...ctx.captions };
      captionSetup(ctx, type || '', opts);
      return '';
    });

    // Mask nested sub-floats so the top-level caption check sees only ours.
    const nested = [];
    let top = '', i = 0;
    const openRe = new RegExp('\\\\begin\\{(' + SUBFLOAT_ENVS.join('|') + ')\\}', 'g');
    let m;
    while ((m = openRe.exec(body))) {
      const { bodyEnd, end } = findEnd(body, m[1], m.index + m[0].length);
      top += body.slice(i, m.index) + `\u0003${nested.length}\u0003`;
      nested.push({ env: m[1], body: body.slice(m.index + m[0].length, bodyEnd) });
      i = end;
      openRe.lastIndex = end;
    }
    top += body.slice(i);

    const hasCaption = /\\caption(?!\*|setup|of\*)/.test(top), of = /\\caption(?!\*|setup)(?:of\s*\{\s*(figure|table|algorithm)\s*\})?/.exec(top), kind0 = kind;
    if (of && of[1]) kind = of[1];
    if (/\\ContinuedFloat(?![a-zA-Z])/.test(top)) ctx.counters[kind] = Math.max(0, ctx.counters[kind] - 1);
    else ctx.subCounter = 0;
    if (/\\(?:hxthe|setcounter|addtocounter|stepcounter)(?![a-zA-Z])/.test(top.split('\\caption')[0])) top = counterCommands(ctx, top.split('\\caption')[0]) + top.slice(top.split('\\caption')[0].length);
    if (hasCaption) step(ctx, kind);
    const n = hasCaption ? theOf(ctx, kind) : null;
    ctx.currentRef = n ? { num: n, type: kind } : prev;
    const upcoming = () => { ctx.counters[kind]++; const x = theOf(ctx, kind); ctx.counters[kind]--; return x; };

    top = top.replace(/\u0003(\d+)\u0003/g, (x, idx) => {
      const { env: e, body: b } = nested[+idx];
      if (e === 'minipage' && !/\\caption/.test(b)) return slot(ctx, renderEnvironment(ctx, e, b), true);
      if (e === 'minipage') return slot(ctx, renderMinipageFloat(ctx, kind, b), true);
      return slot(ctx, renderSubfloat(ctx, e === 'subtable' ? 'table' : kind, n || upcoming(), b), true);
    });

    // More than one \caption: each has its number, and the \label after it.
    const more = [...top.matchAll(/\\caption(?!\*|setup|of\*)(?:of\s*\{\s*(\w+)\s*\})?(?![a-zA-Z])/g)].slice(1);
    let rest = '';
    if (n && more.length) {
      const first = ctx.currentRef, state = { ...ctx.captions };
      const parts = more.map((m, k) => {
        return { own: ctx.names[m[1]] && ctx.counters[m[1]] !== undefined ? m[1] : kind0, from: m.index, end: more[k + 1] ? more[k + 1].index : top.length };
      });
      const whole = top;
      top = whole.slice(0, more[0].index);
      const head = parts.map(p => () => {
        step(ctx, p.own);
        const num = theOf(ctx, p.own);
        ctx.currentRef = { num, type: p.own };
        const l = takeLabels(ctx, replaceCaptions(ctx, whole.slice(p.from, p.end), capLabel(ctx, p.own, num), p.own), num, p.own);
        return (l.id ? `\n\n${slot(ctx, `<span id="${esc(l.id)}"></span>`, true)}` : '') + l.body;
      });
      rest = () => { const x = head.map(f => f()).join(''); ctx.currentRef = first; ctx.captions = state; return x; };
    }

    const lab = takeLabels(ctx, n || /\\caption(?:of)?\*/.test(top) ? replaceCaptions(ctx, top, n ? capLabel(ctx, kind, n) : '', kind) : top, n, kind);
    if (rest) lab.body += rest();
    const html = kind === 'algorithm' && ALG2E.test(lab.body) && !/\\begin\{algorithmic/.test(lab.body)
      ? renderAlgorithm2e(ctx, lab.body) : renderBlocks(ctx, lab.body);
    ctx.currentRef = prev;
    Object.assign(ctx, state);
    return `<figure class="latex-float latex-float-${kind}${wrap}"${wide}${place ? ` data-place="${place}"` : ''}${lab.id ? ` id="${esc(lab.id)}"` : ''}>${html}</figure>`;
  }

  // A captioned minipage inside a float is a float of its own (side-by-side figures).
  function renderMinipageFloat(ctx, kind, body) {
    const w = readGroup(body, afterOptions(body, 0));
    const width = w ? cssWidth(w.content) : '';
    const of = /\\captionof\s*\{\s*(figure|table|algorithm)\s*\}/.exec(body);
    if (of) kind = of[1];
    const inner = renderFloat(ctx, kind, 'minipage', w ? body.slice(w.end) : body);
    return inner.replace('<figure class="latex-float', `<figure${width ? ` style="width:${width}"` : ''} class="latex-subfloat${boxAt(body)} latex-float`);
  }

  // subfigure / subtable: "(a) caption", referenced as "1a".
  function renderSubfloat(ctx, kind, parentNum, body) {
    const w = readGroup(body, afterOptions(body, 0));
    const width = w ? cssWidth(w.content) : '';
    const at = boxAt(body, 'b');
    body = w ? body.slice(w.end) : body;
    const n = ++ctx.subCounter, own = ctx.formats['sub' + kind];
    ctx.counters['sub' + kind] = n;
    const letter = own !== undefined ? plainText(ctx, withNumbers(ctx, own).replace(/\$/g, '')).replace(/^\((.*)\)$/, '$1') : String.fromCharCode(97 + ((n - 1) % 26));
    const prev = ctx.currentRef;
    ctx.currentRef = { num: parentNum + letter, type: kind, sub: `(${letter})` };
    body = replaceCaptions(ctx, body, `(${letter})`, 'sub' + kind);
    const lab = takeLabels(ctx, body, parentNum + letter, kind);
    const html = renderBlocks(ctx, lab.body);
    ctx.currentRef = prev;
    return `<figure class="latex-subfloat${at}"${width ? ` style="width:${width}"` : ''}${lab.id ? ` id="${esc(lab.id)}"` : ''}>${html}</figure>`;
  }

  // "0.45\linewidth" → "45%", "5cm" → "5cm"
  function cssWidth(w) {
    const rel = /^\s*([\d.]*)\s*\\(linewidth|textwidth|columnwidth|hsize)/.exec(w);
    if (rel) return Math.floor(parseFloat(rel[1] || '1') * 1000 + 1e-6) / 10 + '%';
    const abs = /^\s*([\d.]+)\s*(cm|mm|in|pt|em|ex|pc|px)\s*$/.exec(w);
    return abs ? abs[1] + abs[2] : '';
  }

  // \hspace{0.5\parindent}, \hspace{-2pt}: what it is in CSS, or ''.
  function skipOf(w) {
    const x = /^\s*(-?)\s*([\d.]*)\s*\\(parindent|tabcolsep|columnsep|labelsep|baselineskip)\s*$/.exec(w);
    if (!x) { const v = /^\s*-/.test(w) ? '-' + cssWidth(w.replace(/^\s*-/, '')) : cssWidth(w); return parseFloat(v) ? v : ''; }
    const of = { parindent: 'var(--pg-indent, 1.5em)', tabcolsep: '6pt', columnsep: '10pt', labelsep: '0.5em', baselineskip: 'var(--pg-line, 1.2em)' }[x[3]], by = (x[1] ? -1 : 1) * (x[2] ? +x[2] : 1);
    return by === 1 ? of : by < 0 ? `-${of}`.replace(/^-var.*/, `calc(${by} * ${of})`) : `calc(${by} * ${of})`;
  }
  const signedWidth = (w) => { const m = /^\s*-/.test(w), v = cssWidth(w.replace(/^\s*[-+]/, '')); return v && !/%/.test(v) ? (m ? '-' : '') + v : ''; };
  // \makebox[w][l]{…} and its kin around words.
  function boxed(name, dim, opts, inner) {
    const span = (cls, style, x) => `<span class="${cls}"${style ? ` style="${style}"` : ''}>${x}</span>`;
    if (name === 'raisebox') { const up = signedWidth(dim); return up && parseFloat(up) ? span('latex-raise', `bottom:${up}`, inner) : inner; }
    if (name === 'reflectbox') return span('latex-reflect', '', inner);
    if (name === 'scalebox') { const by = parseFloat(dim); return by > 0 && by !== 1 ? span('latex-scale', `font-size:${by}em`, inner) : inner; }
    if (name === 'rotatebox') {
      const by = ((Math.round(parseFloat(dim)) || 0) % 360 + 360) % 360;
      return by === 90 ? span('latex-turn latex-turn-up', '', inner) : by === 270 ? span('latex-turn', '', inner) : by ? span('latex-reflect', `transform:rotate(${-by}deg)`, inner) : inner;
    }
    if (name === 'parbox') return inner;
    const w = opts[0] ? cssWidth(opts[0]) : '', cls = name === 'framebox' ? 'latex-fbox' : '';
    if (!w) return cls ? span(cls, '', inner) : inner;
    return span(`latex-mbox${{ l: ' latex-mbox-l', r: ' latex-mbox-r' }[opts[1]] || ''}${cls && ' ' + cls}`, `width:${w}`, inner);
  }

  // algorithmicx / algpseudocode: \State, \If{…}, \For{…}, \Function{…}{…} …
  // Rendered as indented, optionally numbered lines with bold keywords.
  const ALG_OPEN = {
    If: ['if', 'then', 1], ElsIf: ['else if', 'then', 0], For: ['for', 'do', 1],
    ForAll: ['for all', 'do', 1], While: ['while', 'do', 1], Until: ['until', '', -1],
    Function: ['function', '', 1], Procedure: ['procedure', '', 1],
  };
  const ALG_PLAIN = {
    Else: ['else', 0], Loop: ['loop', 1], Repeat: ['repeat', 1],
    EndIf: ['end if', -1], EndFor: ['end for', -1], EndWhile: ['end while', -1],
    EndLoop: ['end loop', -1], EndFunction: ['end function', -1], EndProcedure: ['end procedure', -1],
  };
  const ALG_LABELLED = {
    Require: 'Require', Ensure: 'Ensure', Input: 'Input', Output: 'Output', Initialize: 'Initialize',
  };

  // The algorithmic package writes \STATE, \IF, \ENDIF …
  const ALG_CAPS = {
    STATE: 'State', IF: 'If', ELSIF: 'ElsIf', ELSE: 'Else', ENDIF: 'EndIf', FOR: 'For', FORALL: 'ForAll', ENDFOR: 'EndFor',
    WHILE: 'While', ENDWHILE: 'EndWhile', REPEAT: 'Repeat', UNTIL: 'Until', LOOP: 'Loop', ENDLOOP: 'EndLoop',
    REQUIRE: 'Require', ENSURE: 'Ensure', INPUT: 'Input', OUTPUT: 'Output', RETURN: 'Return', COMMENT: 'Comment', PRINT: 'Print', STATEX: 'Statex',
  };

  function renderAlgorithmic(ctx, body, numbered) {
    body = body.replace(/\\([A-Z]{2,})(?![a-zA-Z])/g, (m, w) => (ALG_CAPS[w] ? '\\' + ALG_CAPS[w] : m))
      .replace(/\\(?:LComment|Comment\*)(?![a-zA-Z])/g, '\\Comment').replace(/\\Print(?![a-zA-Z])/g, '\\State \\textbf{print} ');
    const kw = (t) => `<span class="latex-alg-kw">${t}</span>`;
    const lines = [];
    let indent = 0, i = 0;
    const push = (html, opts = {}) => lines.push({ indent: Math.max(0, indent), html, numbered: opts.plain !== true });

    while (i < body.length) {
      const m = /^\\([A-Za-z]+)\*?/.exec(body.slice(i));
      if (!m) { i++; continue; }
      const name = m[1];
      i += m[0].length;
      const arg = () => { const g = readGroup(body, i); if (g) { i = g.end; return renderInline(ctx, g.content); } return ''; };
      const rest = () => {
        // text up to the next algorithmic command on its own
        const next = /\\(State|Statex|If|ElsIf|Else|EndIf|For|ForAll|EndFor|While|EndWhile|Repeat|Until|Loop|EndLoop|Function|EndFunction|Procedure|EndProcedure|Require|Ensure|Input|Output|Initialize|Return|Comment)\b/.exec(body.slice(i));
        const chunk = body.slice(i, next ? i + next.index : body.length);
        i = next ? i + next.index : body.length;
        return renderInline(ctx, chunk.trim());
      };
      if (name === 'State' || name === 'Statex') {
        // "\State \Return x" is one line, so an empty \State adds nothing.
        const text = rest();
        if (text) push(text, { plain: name === 'Statex' });
      } else if (ALG_LABELLED[name]) {
        push(`${kw(ALG_LABELLED[name] + ':')} ${rest()}`, { plain: true });
      } else if (ALG_OPEN[name]) {
        const [open, close, delta] = ALG_OPEN[name];
        // \ElsIf and \Until sit one level out, like \Else.
        if (delta < 0 || name === 'ElsIf') indent -= 1;
        if (name === 'Function' || name === 'Procedure') {
          const fn = arg(), args = arg();
          push(`${kw(open)} ${fn}(${args})`);
        } else {
          const cond = arg();
          push(`${kw(open)} ${cond}${close ? ' ' + kw(close) : ''}${rest()}`);
        }
        if (name === 'ElsIf') indent += 1;
        if (delta > 0) indent += delta;
      } else if (ALG_PLAIN[name]) {
        const [text, delta] = ALG_PLAIN[name];
        if (delta < 0) indent += delta;
        if (name === 'Else') { indent -= 1; push(kw(text)); indent += 1; }
        else push(kw(text) + rest());
        if (delta > 0) indent += delta;
      } else if (name === 'Return') {
        push(`${kw('return')} ${rest()}`);
      } else if (name === 'Comment') {
        const c = arg();
        const last = lines[lines.length - 1];
        const note = `<span class="latex-alg-comment">▷ ${c}</span>`;
        if (last) last.html += ' ' + note; else push(note);
      } else if (name === 'Call') {
        const fn = arg(), args = arg();
        const last = lines[lines.length - 1];
        const call = `${fn}(${args})`;
        if (last) last.html += call; else push(call);
      } else if (name === 'algstore' || name === 'algrestore' || name === 'algsetup') {
        readGroup(body, i);
      }
    }

    return algLines(lines, numbered);
  }

  function algLines(lines, numbered) {
    const items = lines.map((l, n) =>
      `<div class="latex-alg-line" style="padding-left:${l.indent * 1.4}em">` +
      (numbered ? `<span class="latex-alg-num">${l.numbered ? lines.slice(0, n + 1).filter(x => x.numbered).length : ''}</span>` : '') +
      `<span>${l.html}</span></div>`).join('');
    return `<div class="latex-alg${numbered ? ' numbered' : ''}">${items}</div>`;
  }

  // ── algorithm2e: \KwIn{…}, \For{…}{…}, statements that end with \; ──
  const ALG2E = /\\(?:;|Kw[A-Z]|SetK|SetAlgo|DontPrintSemicolon|For(?:Each|All)?\s*\{|If\s*\{|eIf|While\s*\{|Repeat\s*\{|LinesNumbered)/;
  function renderAlgorithm2e(ctx, body) {
    const kw = (t) => `<span class="latex-alg-kw">${t}</span>`;
    const lines = [], captions = [];
    const inputs = { KwIn: 'Input', KwOut: 'Output', KwData: 'Data', KwResult: 'Result', Input: 'Input', Output: 'Output', KwInput: 'Input', KwOutput: 'Output' };
    const words = { KwTo: 'to', KwRet: 'return', Return: 'return', KwBy: 'by', KwAnd: 'and' };
    const fns = {}, progs = { Fn: 'function', Function: 'function', Procedure: 'procedure' }, comments = new Set(['tcp', 'tcc', 'Comment', 'tcm']);
    body = body.replace(/\u0001(\d+)\u0001/g, (m, n) => (/^<figcaption/.test(ctx.slots[+n].html) ? (captions.push(m), '') : m));
    // \SetKwInOut{Input}{Input}, \SetKwFunction{F}{Name}, …
    for (let x, re = /\\SetKw(InOut|Input|Function|Prog|Comment|Data|For|Repeat|IF|Switch|)(?![a-zA-Z])/g; (x = re.exec(body));) {
      const a = readGroup(body, re.lastIndex), b = a && readGroup(body, a.end);
      if (!b) continue;
      let end = b.end;
      if (/^(?:InOut|Input)$/.test(x[1])) inputs[a.content.trim()] = b.content;
      else if (x[1] === '') words[a.content.trim()] = b.content;
      else if (x[1] === 'Comment') { comments.add(a.content.trim()); }
      else if (x[1] === 'Prog') progs[a.content.trim()] = b.content;
      else a.content.split(',').forEach((n, k) => { fns[n.trim()] = b.content.split(',')[k] || n; });
      for (let k = { Comment: 1, Prog: 2, For: 4, Repeat: 1, IF: 6, Switch: 7 }[x[1]] || 0; k > 0; k--) { const g = readGroup(body, end); if (!g) break; end = g.end; }
      body = body.slice(0, x.index) + body.slice(end);
      re.lastIndex = x.index;
    }
    const numbered = /\\LinesNumbered|\\nl(?![a-zA-Z])/.test(body);
    const OPEN = { If: ['if', 'then'], uIf: ['if', 'then'], lIf: ['if', 'then'], ElseIf: ['else if', 'then'], uElseIf: ['else if', 'then'], lElseIf: ['else if', 'then'],
      For: ['for', 'do'], lFor: ['for', 'do'], ForEach: ['for each', 'do'], lForEach: ['for each', 'do'], ForAll: ['for all', 'do'], lForAll: ['for all', 'do'],
      While: ['while', 'do'], lWhile: ['while', 'do'], Switch: ['switch', 'do'], Case: ['case', 'do'], uCase: ['case', 'do'] };
    const block = (s, indent) => {
      let text = '';
      const push = (html, plain) => lines.push({ indent, html, numbered: !plain });
      const inline = (t) => renderInline(ctx, t.replace(/\\([a-zA-Z]+)(?![a-zA-Z])\s*(\{)?/g, (m, n, g) => (words[n] && !(n in WRAPPERS) ? `\\textbf{${words[n]}} ${g || ''}` : m))
        .replace(/\\([a-zA-Z]+)\s*\{/g, (m, n) => (fns[n] ? `\\texttt{${fns[n]}}(\u0007{` : m)).replace(/\u0007(\{(?:[^{}]|\{[^{}]*\})*\})/g, '$1)').replace(/\\([a-zA-Z]+)(?![a-zA-Z])/g, (m, n) => (fns[n] ? `\\texttt{${fns[n]}}` : m)));
      const flush = () => { const t = text.trim(); text = ''; if (stripMarks(t).trim()) { const h = inline(stripMarks(t).trim()); if (h.trim()) push(h); } };
      for (let i = 0; i < s.length;) {
        const m = s[i] === '\\' && /^\\([a-zA-Z]+|.)/.exec(s.slice(i, i + 60));
        if (!m) { text += s[i++]; continue; }
        const n = m[1];
        let j = i + m[0].length;
        const arg = () => { const g = readGroup(s, j); if (g) j = g.end; return g ? g.content : ''; };
        const side = () => { // \If(\tcp*[h]{note}){…}
          const p = /^\s*\(((?:[^()]|\([^()]*\))*)\)/.exec(s.slice(j));
          if (!p) return '';
          j += p[0].length;
          const g = /\{([\s\S]*)\}\s*$/.exec(p[1]);
          return g ? ` <span class="latex-alg-comment">▷ ${inline(g[1])}</span>` : '';
        };
        if (n === ';') { flush(); i = j; continue; }
        if (inputs[n] && /^\s*\{/.test(s.slice(j))) { flush(); push(`${kw(inline(inputs[n]) + ':')} ${inline(arg())}`, true); i = j; continue; }
        if (OPEN[n]) {
          flush();
          const note = side(), [a, b] = OPEN[n], cond = arg(), inner = arg();
          push(`${kw(a)} ${inline(cond)} ${kw(b)}${note}`);
          block(inner, indent + 1); i = j; continue;
        }
        if (n === 'eIf') {
          flush();
          const note = side(), cond = arg(), yes = arg(), no = arg();
          push(`${kw('if')} ${inline(cond)} ${kw('then')}${note}`); block(yes, indent + 1);
          push(kw('else')); block(no, indent + 1); i = j; continue;
        }
        if (/^[ul]?Else$/.test(n)) { flush(); const note = side(); push(kw('else') + note); block(arg(), indent + 1); i = j; continue; }
        if (n === 'Repeat') { flush(); const note = side(), cond = arg(); push(kw('repeat') + note); block(arg(), indent + 1); push(`${kw('until')} ${inline(cond)}`); i = j; continue; }
        if (n === 'Begin') { flush(); push(kw('begin')); block(arg(), indent + 1); push(kw('end')); i = j; continue; }
        if (progs[n] && /^\s*\{/.test(s.slice(j))) { flush(); push(`${kw(inline(progs[n]))} ${inline(arg())}`); block(arg(), indent + 1); i = j; continue; }
        if (comments.has(n) && /^\*?\s*(?:\[[^\]]*\])?\s*\{/.test(s.slice(j))) {
          j += /^\*?\s*(?:\[[^\]]*\])?/.exec(s.slice(j))[0].length;
          const own = stripMarks(text).trim() === '';
          flush();
          const note = `<span class="latex-alg-comment">▷ ${inline(arg())}</span>`;
          // \tcp* stands at the end of the line before it.
          if (own && lines.length && /^\\[a-zA-Z]+\*/.test(s.slice(i))) lines[lines.length - 1].html += ' ' + note; else push(note);
          i = j; continue;
        }
        if (/^(?:SetAlgo[A-Z]|DontPrintSemicolon|LinesNumbered|LinesNotNumbered|SetNlSty|SetArgSty|SetFuncSty|SetKwSty|SetCommentSty|SetInd|IncMargin|DecMargin|SetSideCommentRight|SetSideCommentLeft|SetAlCap|SetAlFnt|ResetInOut|PrintSemicolon|BlankLine|nl|SetNoFillComment|AlgoDontDisplayBlockMarkers|RestyleAlgo|label)/.test(n)) {
          while (/^\s*\{/.test(s.slice(j)) && n !== 'BlankLine') arg();
          i = j; continue;
        }
        text += m[0]; i = j;
      }
      flush();
    };
    block(body.replace(/^\s*\[[^\]]*\]/, ''), 0);
    return captions.join('') + algLines(lines, numbered);
  }

  function renderBibliography(ctx, body) {
    const w = readGroup(body, 0); // widest-label argument
    const items = splitTopLevel(w ? body.slice(w.end) : body, (s, k) =>
      s.startsWith('\\bibitem', k) && !/[a-zA-Z]/.test(s[k + 8] || '') ? 8 : 0);
    // As with \item: the marker before each \bibitem trails the previous chunk.
    const lines = items.map((c, k) => {
      const t = /\u0005(\d+)\u0005[ \t]*$/.exec(c);
      if (t) items[k] = c.slice(0, t.index);
      return t && t[1];
    });
    const lis = items.slice(1).map((raw, n) => {
      const o = readOptional(raw, 0);
      const key = readGroup(raw, o ? o.end : 0);
      if (!key) return '';
      const k = key.content.trim();
      const num = ctx.bibAY[k] ? (ctx.citing.mode === 'named' ? `[${renderInline(ctx, ctx.bibAY[k].short)}, ${renderInline(ctx, ctx.bibAY[k].year)}] ` : '') : `<span class="latex-bib-num">[${ctx.bibText[k] ? renderInline(ctx, ctx.bibText[k]) : ctx.bib[k]}]</span>`;
      return `<li id="${esc(ctx.uid + '-bib-' + k)}"${lines[n] ? ` data-line="${lines[n]}"` : ''}>${num}` +
        renderInline(ctx, raw.slice(key.end).trim()) + '</li>';
    }).join('');
    const ay = Object.keys(ctx.bibAY).length === Object.keys(ctx.bib).length && Object.keys(ctx.bib).length > 0;
    return `<div class="latex-bib${ay ? ' latex-bib-ay' : ''}"><h2>${ctx.names.references}</h2><ol>${lis}</ol></div>`;
  }

  function renderTheorem(ctx, def, env, body) {
    const key = env.replace(/\*$/, '');
    const isProof = key === 'proof', before = ctx.currentRef;
    let title = esc(def.title ? plainText(ctx, def.title) : ctx.names[def.name || key] || key);
    let num = '';
    const given = /^\s*\\hxnum\{([^{}]*)\}/.exec(body); // counted with the equations
    if (given) body = body.slice(given[0].length);
    if (def.counter && !env.endsWith('*')) {
      if (!given) step(ctx, def.counter);
      num = given ? given[1] : ctx.formats[key] !== undefined ? theOf(ctx, key) : theOf(ctx, def.counter);
      ctx.currentRef = { num, type: key };
    }
    let note = '';
    const opt = readOptional(stripMarks(body.slice(0, 40)).trim()[0] === '[' ? body.replace(/^\s*\u0005\d+\u0005/, '') : body, 0);
    if (opt) {
      note = renderInline(ctx, opt.content);
      body = body.replace(/^\s*\u0005\d+\u0005(?=\s*\[)/, '').slice(opt.end);
      if (isProof) { title = note.replace(/[.:]\s*$/, ''); note = ''; } // \begin{proof}[Proof of Theorem 1]
    }
    let id = '';
    body = body.replace(/\\label\{([^}]*)\}/, (m, k) => {
      k = k.trim();
      if (num) ctx.labels[k] = { num, type: key, title: note || undefined };
      id = `${ctx.uid}-${k}`;
      return '';
    });
    const head = `<span class="latex-thm-head">${title}${num ? ' ' + num : ''}` +
      (note ? ` <span class="latex-thm-note">(${note})</span>` : '') +
      (isProof ? '.' : ctx.zh ? '' : ofPaper() ? '<span class="latex-thm-dot">.</span>' : '.') + '</span> ';
    // \emph in italic text is upright.
    const slanted = ctx.italic;
    ctx.italic = !isProof && !/^(?:definition|remark)$/.test(def.style || '');
    let html = renderBlocks(ctx, body);
    ctx.italic = slanted;
    ctx.currentRef = before;
    if (/^<p[ >]/.test(html)) html = html.replace(/^(<p[^>]*>)/, (m) => m + head);
    else html = '<p>' + head + '</p>' + html;
    if (isProof) {
      const qed = `<span class="latex-qed">${esc(ctx.names.qed || '□')}</span>`;
      // After a formula it stands on a line of its own, as amsthm's \qed does.
      const end = /\u0001(\d+)\u0001(?:\s|<[^>]*>)*$/.exec(html), shown = end && /katex-display/.test((ctx.slots[+end[1]] || {}).html || '');
      html = shown && ofPaper() ? html + `<p class="latex-noindent latex-goes-on latex-qed-line">${qed}</p>` : html.endsWith('</p>') ? html.slice(0, -4) + qed + '</p>' : html + qed;
    }
    const look = isProof ? 'proof' : `thm${/^(?:definition|remark)$/.test(def.style || '') ? ` latex-thm-${def.style}` : ''}`;
    return `<div class="latex-theorem latex-${look}"${id ? ` id="${esc(id)}"` : ''}>${html}</div>`;
  }

  // ── Tables ──

  // "l|>{\bfseries}c@{ ± }p{3cm}" → { align, left, right (rules), pre, post,
  // lead, tail (what @{} and !{} set beside it), tightL, tightR, width }
  function parseColumnSpec(spec, ctx) {
    const cols = [], types = (ctx && ctx.colTypes) || {};
    let rule = false, pre = '', lead = '', tight = false, steps = 0;
    for (let i = 0; i < spec.length && steps < 2000; i++) {
      const c = spec[i], last = cols[cols.length - 1];
      const arg = () => { const g = readArg(spec, i + 1); i = g.end - 1; return g.content; };
      if (/\s/.test(c)) continue;
      steps++;
      if (types[c]) { // \newcolumntype
        const args = [];
        let end = i + 1;
        for (let k = 0; k < types[c].n; k++) { const g = readArg(spec, end); args.push(g.content); end = g.end; }
        spec = spec.slice(0, i) + types[c].body.replace(/#(\d)/g, (m, n) => args[n - 1] || '') + spec.slice(end);
        i--;
        continue;
      }
      if (c === '|' || c === ':') { if (last && !rule) last.right = true; else rule = true; continue; }
      if (c === 'V') { arg(); if (last && !rule) last.right = true; else rule = true; continue; }
      if (c === '@' || c === '!') {
        const t = arg();
        const text = t.replace(/\\(?:hspace|hskip|kern)\*?\s*(?:\{[^{}]*\}|-?[\d.]+\s*[a-z]{2})|\\extracolsep\s*\{(?:[^{}]|\{[^{}]*\})*\}|\\(?:[,;:! ]|quad|qquad|enspace|enskip|hfill|fill|space)(?![a-zA-Z])|~/g, '');
        if (/\\vrule|\\vline/.test(text)) { if (last) last.right = true; else rule = true; continue; }
        if (text.trim()) lead += text;
        if (c === '@' && !/\\(?:hspace|hskip|quad|qquad|extracolsep)/.test(t)) { tight = true; if (last) last.tightR = true; }
        continue;
      }
      if (c === '>') { pre = arg() + pre; continue; }
      if (c === '<') { const t = arg(); if (last) last.post = t + (last.post || ''); continue; }
      if (c === '*') {
        const n = readGroup(spec, i + 1), sub = n && readArg(spec, n.end);
        if (!sub) continue;
        spec = spec.slice(0, i) + sub.content.repeat(Math.min(200, Math.max(0, parseInt(n.content, 10) || 0))) + spec.slice(sub.end);
        i--;
        continue;
      }
      let align = { l: 'left', L: 'left', c: 'center', C: 'center', r: 'right', R: 'right', S: 'right', s: 'left', X: 'left', J: 'left', P: 'left', M: 'left', Q: 'left' }[c] || null, width = '';
      if (c === 'D') { arg(); arg(); arg(); align = 'right'; }
      else if (/[pmbPM]/.test(c)) { align = 'left'; width = cssWidth(arg()); }
      else if (c === 'w' || c === 'W') { align = { c: 'center', r: 'right' }[arg().trim()] || 'left'; width = cssWidth(arg()); }
      else if (/[SsXQ]/.test(c)) {
        const o = readOptional(spec, i + 1);
        if (o) {
          i = o.end - 1;
          const a = /(?:^|[,\s])([lcrj])(?=[,\s]|$)/.exec(o.content), w = /wd\s*=\s*([^,]+)/.exec(o.content);
          if (/[XQ]/.test(c) && a) align = { l: 'left', c: 'center', r: 'right', j: 'left' }[a[1]];
          if (w) width = cssWidth(w[1]);
        }
      }
      if (!align) continue;
      if (/\\centering(?![a-zA-Z])|\\Centering/.test(pre)) align = 'center';
      else if (/\\raggedleft(?![a-zA-Z])|\\RaggedLeft/.test(pre)) align = 'right';
      else if (/\\raggedright(?![a-zA-Z])|\\RaggedRight/.test(pre)) align = 'left';
      const color = /\\columncolor\s*(?:\[([^\]]*)\])?\s*\{([^{}]*)\}(?:\s*\[[^\]]*\]){0,2}/.exec(pre);
      if (color) pre = pre.replace(color[0], '');
      pre = pre.replace(/\\(?:centering|raggedleft|raggedright|arraybackslash|Centering|RaggedLeft|RaggedRight|collectcell\s*\S*|hspace\*?\s*\{[^}]*\})(?![a-zA-Z])/g, '').trim();
      cols.push({ align, left: rule, right: false, pre, post: '', lead, tail: '', tightL: tight, tightR: false, width, wrap: /[pmbPMXQJ]/.test(c), mid: /[mM]/.test(c), bg: color ? safeColor(color[2], color[1]) : null });
      rule = tight = false; pre = lead = '';
    }
    if (lead && cols.length) cols[cols.length - 1].tail = lead;
    return cols;
  }

  const RULE_RE = /^\s*\\(hline|toprule|midrule|bottomrule|cline|cmidrule|specialrule|addlinespace|morecmidrules|hhline|Xcline|thickhline|Hline|Cline|RowStyle|endhead|endfirsthead|endfoot|endlastfoot|Xhline|hlineB|hdashline|cdashline|firsthline|lasthline|noalign|arrayrulecolor|pagebreak|nopagebreak)\b/;

  function renderTabular(ctx, env, body) {
    let i = 0, captionHtml = null;
    const line = () => { const m = /^\s*(?:\u0005\d+\u0005\s*)*/.exec(body.slice(i)); return i + m[0].length; };
    if (/^(?:tabular\*|tabularx|tabulary|xltabular|supertabular\*|NiceTabular\*|NiceTabularX)$/.test(env)) {
      const pos = readOptional(body, i); if (pos && env === 'xltabular') i = pos.end;
      const w = readGroup(body, i); if (w) i = w.end;
    }
    const to = /^\s*(?:to|spread)\s*[\d.]*\s*(?:\\[a-zA-Z]+|[a-z]{2})\s*/.exec(body.slice(i)); // tabu
    if (/tabu$/.test(env) && to) i += to[0].length;
    for (let pos; (pos = readOptional(body, i));) i = pos.end;
    const specG = readGroup(body, i);
    let spec = specG ? specG.content : '', grid = {};
    body = specG ? body.slice(specG.end) : body.slice(i);
    if (/tblr$|^tabularray$/.test(env)) {
      if (/=|(?:^|,)\s*[hv]lines/.test(spec)) {
        const o = stripMarks(spec);
        grid = { h: /(?:^|,)\s*hlines/.test(o), v: /(?:^|,)\s*vlines/.test(o), opts: o };
        spec = optionOf(o, 'colspec') || '';
        if (!spec) {
          const n = Math.max(1, ...splitTopLevel(body, (s, k) => (s.startsWith('\\\\', k) ? 2 : 0)).map(r => splitTopLevel(r, (s, k) => (s[k] === '&' ? 1 : 0)).length));
          const all = /(?:^|,)\s*c(?:ells|olumns)\s*=\s*\{([^{}]*)\}/.exec(o);
          spec = ((all && (/(?:^|,)\s*([lcr])\s*(?:,|$)/.exec(all[1]) || [])[1]) || 'l').repeat(n);
        }
      }
    }
    if (/^Nice/.test(env)) {
      const o = readOptional(body, 0); if (o) { grid.v = grid.h = /hvlines/.test(o.content); body = body.slice(o.end); }
      body = body.replace(/\\CodeBefore[\s\S]*?\\Body(?![a-zA-Z])/, '').replace(/\\CodeAfter[\s\S]*$/, '');
    }
    const cols = parseColumnSpec(stripMarks(spec), ctx);

    // longtable: the head and foot of its pages, once each.
    if (/\\end(?:first)?(?:head|foot)|\\endlastfoot/.test(body)) {
      const part = {};
      let last = 0;
      for (const x of body.matchAll(/\\(endfirsthead|endhead|endfoot|endlastfoot)(?![a-zA-Z])/g)) { part[x[1]] = body.slice(last, x.index); last = x.index + x[0].length; }
      const row = (t) => (t && stripMarks(t).trim() ? t : '');
      let rest = body.slice(last);
      const foot = part.endlastfoot !== undefined ? part.endlastfoot : part.endfoot;
      if (row(foot) && !/\\\\\s*(?:\[[^\]]*\]\s*)?(?:\\(?:hline|bottomrule|midrule|addlinespace)\s*)*$/.test(stripMarks(rest))) rest += '\\\\';
      body = row(part.endfirsthead !== undefined ? part.endfirsthead : part.endhead) + rest + row(foot);
    }
    // It may carry its own caption.
    const capAt = /\\caption(\*?)\s*(?:\[[^\]]*\])?\s*(?=\{)/.exec(body);
    const capText = capAt && readGroup(body, capAt.index + capAt[0].length);
    if (capText) {
      const cap = capText.content;
      const before = ctx.currentRef;
      if (!capAt[1]) { step(ctx, 'table'); ctx.currentRef = { num: theOf(ctx, 'table'), type: 'table' }; }
      const label = capAt[1] ? '' : capLabel(ctx, 'table', ctx.currentRef.num);
      captionHtml = `<figcaption${capAttr(ctx, 'table', cap)}>${label ? `<span class="latex-cap-label">${label}</span> ` : ''}${renderInline(ctx, cap)}`;
      const lab = takeLabels(ctx, body.slice(0, capAt.index) + body.slice(capText.end).replace(/^\s*((?:\\label\{[^}]*\})?)\s*\\\\/, '$1'), capAt[1] ? null : ctx.currentRef.num, 'table');
      body = lab.body;
      captionHtml = [captionHtml + '</figcaption>', lab.id];
      if (capAt[1]) ctx.currentRef = before;
    }

    const rawRows = splitTopLevel(body, (s, k) => {
      if (s.startsWith('\\\\', k)) {
        const opt = /^\\\\\*?\s*(\[[^\]]*\])?/.exec(s.slice(k));
        return opt[0].length;
      }
      if (s.startsWith('\\tabularnewline', k)) return 15;
      return 0;
    });

    const rows = [], colors = ctx.rowColors;
    let pending = [], ruleColor = null, booktabs = false; // \arrayrulecolor{…}: from here on
    rawRows.forEach(raw => {
      const lm = /\u0005(\d+)\u0005/.exec(raw);
      let rest = stripMarks(raw).replace(/^\s*(?:\\par(?![a-zA-Z])\s*)+/, '');
      let m;
      while ((m = RULE_RE.exec(rest))) {
        let j = m[0].length;
        const kind = { Xhline: 'toprule', hlineB: 'toprule', thickhline: 'toprule', Hline: 'hline', Cline: 'cline', Xcline: 'cline', hhline: 'hline', hdashline: 'hline', cdashline: 'cline', firsthline: 'hline', lasthline: 'hline' }[m[1]] || m[1];
        if (m[1] === 'arrayrulecolor') {
          const o = readOptional(rest, j), g = readGroup(rest, o ? o.end : j);
          if (g) { ruleColor = /^\s*black\s*$/.test(g.content) ? null : safeColor(g.content.trim(), o && o.content); rest = rest.slice(g.end); continue; }
        }
        if (/^(?:Xhline|hlineB|noalign|RowStyle)$/.test(m[1])) { while (m[1] === 'RowStyle' && readOptional(rest, j)) j = readOptional(rest, j).end; const g = readGroup(rest, j); if (g) j = g.end; }
        if (/^(?:hdashline|cdashline|toprule|midrule|bottomrule|cmidrule|arrayrulecolor)$/.test(m[1])) { const o = readOptional(rest, j); if (o) j = o.end; }
        if (/^(?:toprule|midrule|bottomrule|cmidrule)$/.test(m[1])) booktabs = true; // white at the rules
        let trim = '';
        if (kind === 'cmidrule') {
          const t = /^\s*\(([^)]*)\)/.exec(rest.slice(j));
          if (t) { j += t[0].length; trim = t[1]; }
        }
        let range = null;
        if (kind === 'cline' || kind === 'cmidrule') {
          const g = readGroup(rest, j);
          if (g) { j = g.end; const r = /(\d+)\s*-\s*(\d+)/.exec(g.content); if (r) range = [+r[1], +r[2]]; }
          if (m[1] === 'Xcline') { const w = readGroup(rest, j); if (w) j = w.end; }
          if (/^c/.test(m[1])) { const o = readOptional(rest, j); if (o) j = o.end; }
        }
        if (m[1] === 'hhline') { // "|-|~|=": a line, none, or two, for each column
          const g = readGroup(rest, j);
          if (g) {
            j = g.end;
            const cell = g.content.replace(/\*\s*\{?(\d+)\}?\s*\{?([-~=])\}?/g, (x, n, c) => c.repeat(+n)).replace(/>\s*\{(?:[^{}]|\{[^{}]*\})*\}|[^-~=]/g, '');
            if (cell.includes('~')) { for (const r of cell.matchAll(/[-=]+/g)) pending.push({ kind: 'cline', range: [r.index + 1, r.index + r[0].length], trim: '' }); rest = rest.slice(j); continue; }
            if (cell.includes('=')) pending.push({ kind: 'hline', range: null, trim: '' });
          }
        }
        if (kind === 'specialrule') { for (let a = 0; a < 3; a++) { const g = readGroup(rest, j); if (g) j = g.end; } }
        if (kind === 'addlinespace') { const o = readOptional(rest, j); if (o) j = o.end; }
        if (!/^(addlinespace|endhead|endfirsthead|endfoot|endlastfoot|morecmidrules|noalign|arrayrulecolor|RowStyle|pagebreak|nopagebreak)$/.test(kind)) pending.push({ kind, range, trim, color: ruleColor });
        rest = rest.slice(j);
      }
      // \rowcolor must open the row.
      let bg = null;
      const rc = /^\s*\\rowcolor\s*(?:\[([^\]]*)\])?\s*\{([^}]*)\}(?:\s*\[[^\]]*\]){0,2}/.exec(rest) || /^\s*\\SetRow\s*\{[^{}]*?(?:bg|back)\s*=\s*(){0}([^,{}]*)[^{}]*\}/.exec(rest);
      if (rc) { bg = safeColor(rc[2], rc[1]); rest = rest.slice(rc[0].length); }
      rest = rest.replace(/^\s*\\(?:SetRow|SetHline)\s*\{[^{}]*\}/, '');
      if (!bg && colors && rest.trim() && rows.length + 1 >= colors.from) bg = (rows.length + 1) % 2 ? colors.odd : colors.even;
      if (rest.trim()) {
        if (grid.h) pending.push({ kind: 'hline', range: null, trim: '' });
        rows.push({ cells: splitTopLevel(rest, (s, k) => (s[k] === '&' ? 1 : 0)), rules: pending, bg, line: lm && lm[1] });
        pending = [];
      }
    });
    if (grid.h) pending.push({ kind: 'hline', range: null, trim: '' });
    const bottomRules = pending;
    if (grid.v) cols.forEach((c, k) => { c.right = true; if (!k) c.left = true; });
    // \Block{2-1}{…}, \SetCell[r=2,c=1]{c} … as \multirow and \multicolumn.
    rows.forEach(row => {
      row.cells = row.cells.map(cell => {
        const x = /^\s*\\(Block|SetCell)(?![a-zA-Z])\s*(\[[^\]]*\])?\s*/.exec(cell);
        const g = x && readGroup(cell, x[0].length);
        if (!g) return cell;
        const o = x[2] || '', block = x[1] === 'Block';
        const [r, c] = block ? g.content.split('-').map(n => parseInt(n, 10) || 1) : ['r', 'c'].map(k => +((new RegExp(`${k}\\s*=\\s*(\\d+)`).exec(o) || [])[1] || 1));
        const own = block ? readGroup(cell, afterOptions(cell, g.end).valueOf()) : null;
        let text = block ? (own ? own.content : '') : cell.slice(g.end);
        const align = (block ? /[\[,\s]([lcr])[\],\s]/.exec(o) : /(?:^|,)\s*([lcr])\s*(?:,|$)/.exec(g.content)) || [0, 'c'];
        const bg = !block && /bg\s*=\s*([^,]+)/.exec(g.content);
        text = r > 1 ? `\\multirow{${r}}{*}{${text.trim()}}` : text.trim();
        return (bg ? `\\cellcolor{${bg[1]}}` : '') + `\\multicolumn{${c}}{${align[1]}}{${text}}`;
      });
    });
    // \multirow{-2}{*}{…}, as colortbl wants it, stands in the last of its rows.
    const startOf = (row) => { let at = 0; return row.cells.map(c => { const x = /^\s*(?:\\cellcolor\s*(?:\[[^\]]*\])?\{[^}]*\}\s*)?\\multicolumn\s*\{(\d+)\}/.exec(c), was = at; at += x ? +x[1] : 1; return was; }); };
    rows.forEach((row, r) => row.cells.forEach((cell, k) => {
      const x = /\\multirow\s*(?:\[[^\]]*\])?\s*\{\s*-(\d+)\s*\}/.exec(cell);
      if (!x) return;
      const n = Math.min(+x[1], r + 1), top = rows[r - n + 1], at = startOf(row)[k], up = startOf(top).indexOf(at);
      const straight = cell.replace(x[0], x[0].replace(/-\d+/, String(n)));
      if (n < 2 || up < 0 || top.cells[up].replace(/\\cellcolor\s*(?:\[[^\]]*\])?\{[^}]*\}/, '').trim()) { row.cells[k] = straight; return; }
      top.cells[up] = straight + ' ';
      row.cells[k] = ' ';
    }));

    // Header rows: everything before the first \midrule, or the first row
    // when the table opens with a rule and has one right after row 1.
    let headerCount = 0;
    const mid = rows.findIndex((r, k) => k > 0 && r.rules.some(x => x.kind === 'midrule'));
    if (mid > 0) headerCount = mid;
    else if (rows.length > 1 && rows[0].rules.length && rows[1].rules.some(x => x.kind === 'hline' || x.kind === 'midrule')) headerCount = 1;

    // The size of the text is on the table already, for one inside a cell.
    const tab = ctx.tab;
    ctx.tab = { ...tab, size: 1 };
    const rowspanLeft = [];
    const lastRules = ruleClass(bottomRules).replace(/rule-top/g, 'rule-bottom');
    const bare = (rules) => rules.length > 0 && rules.every(x => x.kind === 'hline' || x.kind === 'cline'); // no white at them
    const covered = (raw) => !raw.replace(/\\cellcolor\s*(?:\[[^\]]*\])?\s*\{[^}]*\}/g, '').trim();
    const tint = (rules) => (rules.find(x => !x.range && x.color) || {}).color;
    const styled = (row, r) => {
      const all = [row.bg && `background-color:${row.bg}`, tint(row.rules) && `--hx-rule:${tint(row.rules)}`, r === rows.length - 1 && tint(bottomRules) && `--hx-rule-low:${tint(bottomRules)}`].filter(Boolean);
      return all.length ? ` style="${all.join(';')}"` : '';
    };
    const trHtml = rows.map((row, r) => {
      const isHead = r < headerCount;
      const tag = isHead ? 'th' : 'td';
      const topClass = ruleClass(row.rules);
      const partial = row.rules.filter(x => x.range);
      let col = 0;
      const cells = [];
      row.cells.forEach(raw => {
        const blank = /^\s*\\multicolumn\s*\{(\d+)\}\s*\{(?:[^{}]|\{[^{}]*\})*\}\s*\{\s*\}\s*$/.exec(raw);
        if (blank && rowspanLeft[col] > 0) { // \multicolumn{2}{c}{} under a \multirow
          let free = 0;
          for (let k = 0; k < +blank[1]; k++, col++) { if (rowspanLeft[col] > 0) rowspanLeft[col]--; else free++; }
          if (free) cells.push(`<${tag}${free > 1 ? ` colspan="${free}"` : ''}></${tag}>`);
          return;
        }
        if (rowspanLeft[col] > 0 && covered(raw)) { rowspanLeft[col]--; col++; return; }
        let span = 1, rowspan = 1, align = cols[col] ? cols[col].align : 'left', content = raw.trim();
        let colSpec = cols[col];
        let cellBg = null, wraps = false;
        const takeBg = () => {
          content = content.replace(/\\cellcolor\s*(?:\[([^\]]*)\])?\s*\{([^}]*)\}(?:\s*\[[^\]]*\]){0,2}/, (m, model, c) => {
            cellBg = safeColor(c, model);
            return '';
          }).trim();
        };
        takeBg();
        const mc = /^\\multicolumn\s*\{(\d+)\}\s*/.exec(content);
        if (mc) {
          span = +mc[1];
          const spec = readGroup(content, mc[0].length);
          const inner = spec && readGroup(content, spec.end);
          if (spec) {
            const c = parseColumnSpec(spec.content, ctx)[0];
            if (c) { align = c.align; colSpec = c; }
          }
          content = inner ? inner.content.trim() : '';
          takeBg();
        }
        const mr = /^\\multirow\s*(?:\[[^\]]*\])?\s*(?:\{\s*(-?[\d.]+)\s*\}|(\d))\s*/.exec(content);
        if (mr) {
          // A negative count (with colortbl) is written in the last row.
          rowspan = Math.max(1, Math.min(rows.length - r, Math.floor(+(mr[1] || mr[2])) || 1));
          const w = readArg(content, mr[0].length);
          if (/\d/.test(w.content)) wraps = true;
          const o = readOptional(content, w.end);
          const inner = readGroup(content, o ? o.end : w.end);
          content = inner ? inner.content : '';
          for (let k = 0; k < span; k++) rowspanLeft[col + k] = rowspan - 1;
        }
        takeBg();
        if (!cellBg && !row.bg && !mc && colSpec && colSpec.bg) cellBg = colSpec.bg;
        // What the column puts around its cells: >{\bfseries}, @{ ± }.
        if (colSpec && !/^\s*$/.test(content) && !isBraced(content, colSpec)) {
          const math = /\\hxmath(?![a-zA-Z])/.test(colSpec.pre);
          const pre = colSpec.pre.replace(/\\hxmath(?![a-zA-Z])/g, '');
          if (math) content = slot(ctx, renderMath(ctx, content.replace(/\u0001(\d+)\u0001/g, ''), false), false);
          if (pre || colSpec.post) content = `${pre} ${content}${colSpec.post}`;
        }
        if (colSpec && colSpec.lead) content = `${inlineMath(ctx, colSpec.lead)}${content}`;
        if (colSpec && colSpec.tail) content += inlineMath(ctx, colSpec.tail);
        const cls = [];
        if (lastRules && rowspan > 1 && r + rowspan >= rows.length) cls.push(lastRules);
        if (colSpec && colSpec.tightL) cls.push('np-l');
        if (colSpec && colSpec.tightR) cls.push('np-r');
        if (colSpec && colSpec.left) cls.push('vl');
        const lastCol = cols[col + span - 1];
        if ((mc ? colSpec && colSpec.right : lastCol && lastCol.right)) cls.push('vr');
        // \cmidrule(lr) is trimmed only at the ends of its range.
        const cl = partial.find(p => col + 1 <= p.range[1] && col + span >= p.range[0]);
        if (cl) {
          cls.push('cline');
          if (cl.trim && cl.trim.includes('l') && col + 1 <= cl.range[0]) cls.push('cl-l');
          if (cl.trim && cl.trim.includes('r') && col + span >= cl.range[1]) cls.push('cl-r');
        }
        if (align !== 'left') cls.push('a-' + align);
        const text = renderInline(ctx, content);
        if (rowspan > 1 || (colSpec && colSpec.mid) || /latex-minipage/.test(text)) cls.push('mid');
        if (wraps || (colSpec && colSpec.wrap) || isLong(content) || /<(?:p|div|ul|ol|dl|figure)\b/.test(text)) cls.push('wraps');
        cells.push(`<${tag}${span > 1 ? ` colspan="${span}"` : ''}${rowspan > 1 ? ` rowspan="${rowspan}"` : ''}` +
          `${cls.length ? ` class="${cls.join(' ')}"` : ''}${cellBg ? ` style="background-color:${cellBg}"` : ''}>` +
          `${text}</${tag}>`);
        col += span;
      });
      // class stays first: the bottom-rule pass below merges into it.
      const next = r === rows.length - 1 ? bottomRules : rows[r + 1].rules;
      const near = [topClass, rows[r + 1] && next.length && 'rule-next', booktabs && bare(row.rules) && 'top-line', booktabs && bare(next) && 'low-line'].filter(Boolean).join(' ');
      return `<tr${near ? ` class="${near}"` : ''}${row.line ? ` data-line="${row.line}"` : ''}${styled(row, r)}>${cells.join('')}</tr>`;
    });

    ctx.tab = tab;
    const own = [tab.size !== 1 && `font-size:${tab.size}em`, tab.size !== 1 && ofPaper() && `--pg-row:${leadOf(tab.size)}`, (tab.sep !== 6 || tab.size !== 1) && `--hx-tabcolsep:${+(tab.sep / 10 / tab.size).toFixed(3)}em`, tab.stretch !== 1 && `--hx-arraystretch:${tab.stretch}`].filter(Boolean).join(';');
    const bottom = lastRules;
    const head = trHtml.slice(0, headerCount).join('');
    const bodyRows = trHtml.slice(headerCount);
    if (bottom && bodyRows.length) bodyRows[bodyRows.length - 1] = bodyRows[bodyRows.length - 1].replace(/^<tr( class="([^"]*)")?/, (m, a, c) => `<tr class="${c ? c + ' ' : ''}${bottom}"`);
    const sized = cols.some(c => c.width) ? `<colgroup>${cols.map(c => `<col${c.width ? ` style="width:${c.width}"` : ''}>`).join('')}</colgroup>` : '';
    const table = `<div class="latex-table-wrap"${own ? ` style="${own}"` : ''}><table class="latex-table${booktabs ? ' booktabs' : ''}">` + sized +
      (head ? '<thead>' + head + '</thead>' : '') + '<tbody>' + bodyRows.join('') + '</tbody></table></div>';
    return captionHtml ? `<figure class="latex-float latex-table-float"${captionHtml[1] ? ` id="${esc(captionHtml[1])}"` : ''}>${captionHtml[0]}${table}</figure>` : table;
  }

  // {Name} in an S column is a word, not a number.
  const isBraced = (t, col) => /\\hxmath/.test(col.pre) && /^\{[^]*\}$/.test(t);

  function ruleClass(rules) {
    const full = rules.filter(x => !x.range);
    if (!full.length) return '';
    const heavy = full.some(x => x.kind === 'toprule' || x.kind === 'bottomrule' || x.kind === 'specialrule');
    const double = full.length > 1;
    return 'rule-top' + (heavy ? ' rule-heavy' : '') + (double ? ' rule-double' : '');
  }

  // ── Inline ──

  function renderInline(ctx, s) {
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === '\u0005') {
        const j = s.indexOf('\u0005', i + 1);
        if (j < 0) continue;
        out += lineAnchor(s.slice(i + 1, j));
        i = j;
        continue;
      }
      if (c === SLOT) {
        const j = s.indexOf(SLOT, i + 1);
        out += s.slice(i, j + 1);
        i = j;
        continue;
      }
      if (c === '\\') {
        const tab = ctx.tab, r = renderCommand(ctx, s, i);
        if (r.rest == null && !r.sets) ctx.tab = tab;
        if (r.rest != null) return out + r.html + renderInline(ctx, r.rest) + r.close;
        out += r.html;
        i = r.end - 1;
        continue;
      }
      if (c === '{') {
        const g = readGroup(s, i), colors = ctx.rowColors, tab = ctx.tab;
        out += renderInline(ctx, g.content);
        if (g.end >= s.length && g.content.length === s.length - s.indexOf('{', i) - 1) ctx.tabs.push(tab); // closed after a table
        else { ctx.rowColors = colors; ctx.tab = tab; }
        i = g.end - 1;
        continue;
      }
      if (c === '}') { if (ctx.tabs.length) ctx.tab = ctx.tabs.pop(); continue; }
      if (c === '~') { out += '&nbsp;'; continue; }
      if (c === '-' && s[i + 1] === '-') {
        if (s[i + 2] === '-') { out += '—'; i += 2; } else { out += '–'; i += 1; }
        continue;
      }
      if ((c === '?' || c === '!') && s[i + 1] === '`') { out += c === '?' ? '¿' : '¡'; i++; continue; }
      if (c === '`') { if (s[i + 1] === '`') { out += '“'; i++; } else out += '‘'; continue; }
      if (c === "'") { if (s[i + 1] === "'") { out += '”'; i++; } else out += '’'; continue; }
      if (c === '\n') { out += ' '; continue; }
      if (c === '&') { out += '&amp;'; continue; }
      if (c === '<') { out += '&lt;'; continue; }
      if (c === '>') { out += '&gt;'; continue; }
      if (c === '"') { out += ctx.quote; continue; }
      out += c;
    }
    return out;
  }

  // The first letter gets the mark; a dotless i has its dot back below it.
  function accent(ctx, tex, name) {
    const t = renderInline(ctx, stripMarks(tex)), under = /[cdbk]/.test(name);
    const m = /^(&\w+;|[^])([^]*)$/u.exec(t);
    if (!m || m[1] === SLOT || m[1] === '<') return t;
    const letter = under ? m[1] : ({ 'ı': 'i', 'ȷ': 'j' })[m[1]] || m[1];
    return (letter + ACCENTS[name]).normalize('NFC') + m[2];
  }
  const inkColor = (c, model) => { const css = safeColor(c, model); return css === '#000000' ? 'currentColor' : css; };
  // The arguments of a siunitx or mhchem command in running text.
  function siReader(s, end) {
    const r = {
      end,
      opt: (dflt) => { const o = readOptional(s, r.end); if (o) r.end = o.end; return o ? o.content : dflt; },
      arg: () => { const a = readArg(s, r.end); r.end = a.end; return stripMarks(a.content); },
      star: () => false, paired: () => null, more: () => /^\s*\{/.test(s.slice(r.end)),
    };
    return r;
  }

  // Returns { html, end } or, for declarations like \bfseries that affect
  // the rest of the group, { html, rest, close }.
  function renderCommand(ctx, s, i) {
    const m = /^\\([a-zA-Z]+\*?|.)/.exec(s.slice(i));
    if (!m) return { html: '\\', end: i + 1 };
    const name = m[1];
    let end = i + m[0].length;

    // Control symbols.
    if (name.length === 1 && !/[a-zA-Z]/.test(name)) {
      if (name === '\\') {
        const opt = /^\*?\s*\[[^\]]*\]/.exec(s.slice(end));
        return { html: '<br>', end: end + (opt ? opt[0].length : 0) };
      }
      if (ACCENTS[name]) { const a = readArg(s, end); return { html: accent(ctx, a.content, name), end: a.end }; }
      const map = { ',': '&thinsp;', ';': '&ensp;', ':': '&ensp;', '!': '', ' ': ' ', '\n': ' ', '-': '', '/': '', '@': '', '&': '&amp;', '%': '%', '$': '$', '#': '#', '_': '_', '{': '{', '}': '}' };
      return { html: map[name] != null ? map[name] : esc(name), end };
    }

    // Letter accents like \c{c}, \v{s}.
    if (ACCENTS[name] && name.length === 1) { const a = readArg(s, end); return { html: accent(ctx, a.content, name), end: a.end }; }

    if (DECLARATIONS[name]) {
      const [open, close] = name === 'em' && ctx.italic ? ['<em class="latex-up">', '</em>'] : DECLARATIONS[name];
      return { html: open, rest: s.slice(end), close };
    }
    if (name.startsWith('hxo') && WRAPPERS[name.slice(3)]) { // \let\oldtextbf\textbf, from tex.js
      const g = readArg(s, end), [open, close] = WRAPPERS[name.slice(3)];
      return { html: open + renderInline(ctx, g.content) + close, end: g.end };
    }
    if (name === 'fontseries') {
      const g = readGroup(s, end);
      if (g && /^(?:[sue]?bx?|sb|bf)$/.test(g.content.trim())) return { html: '<strong>', rest: s.slice(g.end), close: '</strong>' };
    }
    if (SIZES[name] != null) {
      ctx.tab = { ...ctx.tab, size: SIZES[name] };
      return { html: `<span style="font-size:${SIZES[name]}em">`, rest: s.slice(end), close: '</span>' };
    }
    if (name === 'color') {
      const o = readOptional(s, end), g = readGroup(s, o ? o.end : end);
      if (g) return { html: `<span class="latex-color" style="--author-color:${inkColor(g.content, o && o.content)}">`, rest: s.slice(g.end), close: '</span>' };
    }

    if (WRAPPERS[name]) {
      if (/^(?:makecell|shortstack|thead|Centerstack)$/.test(name)) { if (s[end] === '*') end++; const o = readOptional(s, end); if (o) end = o.end; }
      const a = readArg(s, end);
      const [open, close] = name === 'emph' && ctx.italic ? ['<em class="latex-up">', '</em>'] : WRAPPERS[name];
      const body = renderInline(ctx, a.content);
      return { html: open + (name === 'texttt' ? body.replace(/”/g, '&quot;') : body) + close, end: a.end };
    }
    if (SYMBOLS[name] != null) {
      // TeX drops the spaces after a control word: "\textbackslash hline" → "\hline".
      if (/[a-zA-Z]$/.test(name)) while (s[end] === ' ' || s[end] === '\t') end++;
      return { html: SYMBOLS[name], end };
    }
    if (name === 'today') {
      return { html: esc(new Date().toLocaleDateString(ctx.zh ? 'zh-CN' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' })), end };
    }

    if (new RegExp(`^(?:${COUNTER_CMD})$`).test(name.replace('*', ''))) {
      return { html: '', end: counterCommand(ctx, name.replace('*', ''), s, end) };
    }
    const si = SI(ctx.units)[name];
    if (si && !ctx.macros[name]) {
      const r = siReader(s, end), tex = si(r);
      return { html: window.katex ? slot(ctx, renderMath(ctx, tex, false), false) : esc(tex.replace(/\\,/g, ' ').replace(/\\(?:text|mathrm)\{([^{}]*)\}/g, '$1').replace(/\\times /g, '×').replace(/\^\{\\circ\}/g, '°').replace(/\\%/g, '%')), end: r.end };
    }
    if (/^the[a-zA-Z]+$/.test(name) && !ctx.macros[name] && counterName(name.slice(3)) in ctx.counters) return { html: name === 'thepage' ? '' : esc(theOf(ctx, name.slice(3))), end };

    switch (name) {
      case 'arabic': case 'alph': case 'Alph': case 'roman': case 'Roman': case 'fnsymbol': case 'value': {
        const g = readGroup(s, end); if (!g) break;
        return { html: esc(withNumbers(ctx, `\\${name}{${g.content}}`)), end: g.end };
      }
      case 'char': {
        const c = /^\s*("[0-9A-F]+|'[0-7]+|`\\?.|\d+)\s?/.exec(s.slice(end)); if (!c) break;
        return { html: esc(charOf(c[1])), end: end + c[0].length };
      }
      case 'symbol': {
        const g = readGroup(s, end); if (!g) break;
        return { html: esc(charOf(g.content.trim())), end: g.end };
      }
      case 'foreignlanguage': case 'textlang': {
        const o = readOptional(s, end), a = readGroup(s, o ? o.end : end), b = a && readGroup(s, a.end); if (!b) break;
        return { html: renderInline(ctx, b.content), end: b.end };
      }
      case 'number': case 'romannumeral': case 'the': {
        const x = /^\s*(?:(\d+)\s?|\\(year|month|day)(?![a-zA-Z])\s*|\\value\s*\{([a-zA-Z@]+)\}|\\[a-zA-Z@]+)/.exec(s.slice(end)); if (!x) break;
        const d = new Date(), n = x[1] ? +x[1] : x[2] ? { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() }[x[2]] : x[3] ? ctx.counters[counterName(x[3])] || 0 : null;
        return { html: n === null ? '' : hx.packages.countAs(name === 'romannumeral' ? 'roman' : 'arabic', n), end: end + x[0].length };
      }
      case 'linebreak': case 'nolinebreak': case 'pagebreak': case 'nopagebreak': {
        const o = readOptional(s, end);
        return { html: name === 'linebreak' ? '<br>' : '', end: o ? o.end : end };
      }
      case 'hypertarget': case 'hyperlink': {
        const a = readGroup(s, end), b = a && readGroup(s, a.end); if (!b) break;
        const id = esc(`${ctx.uid}-to-${a.content.trim()}`), text = renderInline(ctx, b.content);
        return { html: name === 'hypertarget' ? `<span id="${id}">${text}</span>` : `<a class="latex-ref" href="#${id}">${text}</a>`, end: b.end };
      }
      case 'hyperref': {
        const o = readOptional(s, end), g = readGroup(s, o ? o.end : end); if (!g) break;
        const text = renderInline(ctx, g.content);
        return { html: o ? `<a class="latex-ref" href="#${esc(ctx.uid + '-' + o.content.trim())}">${text}</a>` : text, end: g.end };
      }
      case 'rowcolors': case 'rowcolors*': {
        const o = readOptional(s, end), a = readGroup(s, o ? o.end : end), b = a && readGroup(s, a.end), c = b && readGroup(s, b.end); if (!c) break;
        const css = (t) => { const v = t.trim() ? safeColor(t) : 'inherit'; return v === 'inherit' || v === '#ffffff' ? null : v; };
        ctx.rowColors = { from: parseInt(a.content, 10) || 1, odd: css(b.content), even: css(c.content) };
        return { html: '', end: c.end };
      }
      case 'hxtab': {
        const a = readGroup(s, end), b = a && readGroup(s, a.end); if (!b) break;
        setTab(ctx, a.content, b.content);
        return { html: '', end: b.end, sets: true };
      }
      case 'phantom': case 'hphantom': { // \phantom{0} before a digit, to align it
        const g = readGroup(s, end); if (!g) break;
        const t = plainText(ctx, g.content);
        return { html: t ? `<span class="latex-phantom" data-text="${t.replace(/"/g, '&quot;')}"></span>` : '', end: g.end };
      }
      case 'captionsetup': case 'captionsetup*': {
        const o = readOptional(s, end), g = readGroup(s, o ? o.end : end); if (!g) break;
        ctx.captions = { ...ctx.captions };
        captionSetup(ctx, o ? o.content.trim() : '', g.content);
        return { html: '', end: g.end };
      }
      case 'addcontentsline': {
        const a = readGroup(s, end), b = a && readGroup(s, a.end), c = b && readGroup(s, b.end); if (!c) break;
        const id = `${ctx.uid}-toc-${ctx.toc.length + 1}`;
        if (a.content.trim() !== 'toc') return { html: '', end: c.end };
        ctx.toc.push({ level: HEAD_LEVEL[b.content.trim()] || 1, num: '', id, html: renderInline(ctx, c.content) });
        return { html: ctx.wantsContents ? `<span id="${id}"></span>` : '', end: c.end };
      }
      case 'fcolorbox': {
        const o = readOptional(s, end), a = readGroup(s, o ? o.end : end), o2 = a && readOptional(s, a.end), b = a && readGroup(s, o2 ? o2.end : a.end), c = b && readArg(s, b.end); if (!c) break;
        return { html: `<span class="latex-colorbox" style="background:${safeColor(b.content, (o2 || o) && (o2 || o).content)};border:1px solid ${safeColor(a.content, o && o.content)}">${renderInline(ctx, c.content)}</span>`, end: c.end };
      }
      case 'multirow': case 'multicolumn': { // not where a table expects it
        const a = readArg(s, end), b = readArg(s, a.end), o = readOptional(s, b.end), c = readGroup(s, o ? o.end : b.end); if (!c) break;
        return { html: renderInline(ctx, c.content), end: c.end };
      }
      case 'cellcolor': case 'rowcolor': case 'columncolor': case 'cline': case 'cdashline': {
        const o = readOptional(s, end), g = readGroup(s, o ? o.end : end); if (!g) break;
        const o2 = readOptional(s, g.end);
        return { html: '', end: o2 ? o2.end : g.end };
      }
      case 'tnote': {
        const g = readGroup(s, end); if (!g) break;
        return { html: `<sup>${renderInline(ctx, g.content)}</sup>`, end: g.end };
      }
      case 'textcolor': {
        const o = readOptional(s, end); if (o) end = o.end;
        const col = readGroup(s, end); const txt = col && readArg(s, col.end);
        if (!txt) break;
        // The colour travels as a variable so the page can adapt it to a dark
        // theme without losing what the author wrote.
        return { html: `<span class="latex-color" style="--author-color:${inkColor(col.content, o && o.content)}">${renderInline(ctx, txt.content)}</span>`, end: txt.end };
      }
      case 'eg': case 'Eg': case 'ie': case 'Ie': case 'cf': case 'Cf': case 'etc': case 'wrt': case 'dof': case 'etal': case 'vs': case 'aka': case 'viz': {
        // The Latin of cvpr.sty; its \onedot adds the last full stop.
        const word = { eg: 'e.g', Eg: 'E.g', ie: 'i.e', Ie: 'I.e', cf: 'cf', Cf: 'Cf', etc: 'etc', wrt: 'w.r.t', dof: 'd.o.f', etal: 'et al', vs: 'vs', aka: 'a.k.a', viz: 'viz' }[name];
        const it = /^(?:eg|ie|cf|etal)$/i.test(name);
        const skip = s.startsWith('{}', end) ? 2 : 0;
        return { html: (it ? `<em>${word}</em>` : word) + (s[end + skip] === '.' ? '' : '.'), end: end + skip };
      }
      case 'onedot': return { html: s[end] === '.' ? '' : '.', end };
      case 'crefrange': case 'Crefrange': {
        const a = readGroup(s, end), b = a && readGroup(s, a.end); if (!b) break;
        return { html: renderInline(ctx, `\\cref{${a.content}}–\\ref{${b.content}}`), end: b.end };
      }
      case 'epigraph': {
        const a = readGroup(s, end), b = a && readGroup(s, a.end); if (!b) break;
        return { html: slot(ctx, `<blockquote class="latex-epigraph"><p>${renderInline(ctx, a.content)}</p><p>${renderInline(ctx, b.content)}</p></blockquote>`, true), end: b.end };
      }
      case 'diagbox': case 'backslashbox': {
        const a = readGroup(s, end), b = a && readGroup(s, a.end); if (!b) break;
        return { html: `${renderInline(ctx, a.content)} \\ ${renderInline(ctx, b.content)}`, end: b.end };
      }
      case 'nth': {
        const g = readGroup(s, end); if (!g) break;
        const n = g.content.trim(), t = /1\d$/.test(n) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[n.slice(-1)] || 'th';
        return { html: `${esc(n)}<sup>${t}</sup>`, end: g.end };
      }
      case 'textcircled': {
        const g = readGroup(s, end); if (!g) break;
        const n = +g.content.trim();
        return { html: n > 0 && n < 21 ? String.fromCharCode(0x245f + n) : `(${renderInline(ctx, g.content)})`, end: g.end };
      }
      case 'rule': {
        const o = readOptional(s, end), a = readGroup(s, o ? o.end : end), b = a && readGroup(s, a.end); if (!b) break;
        const w = cssWidth(a.content), h = cssWidth(b.content), up = o ? signedWidth(o.content) : '';
        if (!parseFloat(w) || !parseFloat(h) || /%/.test(h)) return { html: '', end: b.end }; // a strut
        return { html: `<span class="latex-rulebox" style="width:${w};height:${h}${up ? `;vertical-align:${up}` : ''}"></span>`, end: b.end };
      }
      case 'doi': case 'Url': {
        const g = readGroup(s, end); if (!g) break;
        const id = unescapeUrl(g.content.trim()).replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i, '');
        const url = /^10\.\d/.test(id) ? `https://doi.org/${encodeURI(id)}` : /^https?:/.test(id) ? id : '';
        return { html: url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(id)}</a>` : esc(id), end: g.end };
      }
      case 'ding': {
        const g = readGroup(s, end); if (!g) break;
        const n = +g.content;
        const at = n >= 182 && n <= 191 ? 0x2776 + n - 182 : n >= 172 && n <= 181 ? 0x2460 + n - 172 : n >= 192 && n <= 201 ? 0x2780 + n - 192 : n >= 33 && n <= 126 ? 0x2701 + n - 33 : 0;
        return { html: at ? String.fromCodePoint(at) : '', end: g.end };
      }
      case 'raisebox': case 'parbox': case 'makebox': case 'framebox': case 'rotatebox': case 'scalebox': case 'reflectbox': {
        const opts = [];
        const options = () => { for (let o; (o = readOptional(s, end));) { opts.push(o.content.trim()); end = o.end; } };
        options();
        let dim = '';
        if (/^(?:raise|par|rotate|scale)box$/.test(name)) { const g = readGroup(s, end); if (!g) break; dim = g.content.trim(); end = g.end; }
        options();
        const g = readGroup(s, end); if (!g) return { html: '', end };
        const inner = renderInline(ctx, g.content);
        return { html: boxed(name, dim, opts, inner), end: g.end };
      }
      case 'marginpar': case 'marginnote': {
        const o = readOptional(s, end), g = readGroup(s, o ? o.end : end); if (!g) break;
        return { html: `<span class="latex-marginpar">${renderInline(ctx, g.content)}</span>`, end: g.end };
      }
      case 'footnotemark': {
        const o = readOptional(s, end);
        const mark = footMark(ctx, o ? o.content : null, true);
        return { html: `<sup class="latex-fn-ref"><a href="#${ctx.uid}-fn${REF}@fn:${mark}${REF}">${esc(mark)}</a></sup>`, end: o ? o.end : end };
      }
      case 'footnotetext': case 'blfootnote': {
        const o = readOptional(s, end);
        const a = readGroup(s, o ? o.end : end); if (!a) break;
        ctx.footnotes.push({ html: renderInline(ctx, a.content), mark: name === 'blfootnote' ? '' : footMark(ctx, o ? o.content : null, false) });
        return { html: `<span id="${ctx.uid}-fnref${ctx.footnotes.length}"></span>`, end: a.end };
      }
      case 'IEEEPARstart': case 'lettrine': {
        const o = readOptional(s, end);
        const a = readGroup(s, o ? o.end : end), b = a && readGroup(s, a.end); if (!b) break;
        // A large letter, two lines deep. IEEE's hangs 1.1 lines down and is
        // bold with capitals behind it; compsoc and lettrine have small caps.
        const ieee = name === 'IEEEPARstart', soc = !ieee || /\\documentclass\s*\[[^\]]*compsoc/.test(hx.printing || '');
        const n = ieee ? 2 : Math.max(1, Math.min(9, +(/lines\s*=\s*(\d+)/.exec(o ? o.content : '') || [0, 2])[1]));
        const word = b.content.trim() ? `<span ${soc ? 'class="latex-sc"' : 'style="text-transform:uppercase"'}>${renderInline(ctx, b.content)}</span>` : '';
        return { html: `<span class="latex-drop${soc ? '' : ' bold'}${ieee ? '' : ' lettrine'}" style="--n:${n};--d:${ieee ? 1.1 : n - 1}"><span>${renderInline(ctx, a.content)}</span></span>${word}`, end: b.end };
      }
      case 'texorpdfstring': {
        const a = readGroup(s, end), b = a && readGroup(s, a.end); if (!b) break;
        return { html: renderInline(ctx, a.content), end: b.end };
      }
      case 'captionof': {
        const t = readGroup(s, end), o = t && readOptional(s, t.end), c = t && readGroup(s, o ? o.end : t.end); if (!c) break;
        const kind = ctx.counters[t.content.trim()] != null ? t.content.trim() : 'figure';
        step(ctx, kind);
        const n = theOf(ctx, kind);
        ctx.currentRef = { num: n, type: kind };
        return { html: `<span class="latex-caption${capClasses(ctx, kind, c.content)}"><span class="latex-cap-label">${capLabel(ctx, kind, n)}</span> ${renderInline(ctx, c.content)}</span>`, end: c.end };
      }
      case 'colorbox': {
        const o = readOptional(s, end), col = readGroup(s, o ? o.end : end); const txt = col && readArg(s, col.end);
        if (!txt) break;
        return { html: `<span class="latex-colorbox" style="background:${safeColor(col.content, o && o.content)}">${renderInline(ctx, txt.content)}</span>`, end: txt.end };
      }
      case 'href': {
        const u = readGroup(s, end); const t = u && readArg(s, u.end);
        if (!t) break;
        return { html: `<a href="${esc(safeUrl(unescapeUrl(u.content)))}">${renderInline(ctx, t.content)}</a>`, end: t.end };
      }
      case 'url': {
        const u = readGroup(s, end); if (!u) break;
        const url = unescapeUrl(u.content);
        return { html: `<a href="${esc(safeUrl(url))}" class="latex-url">${esc(url)}</a>`, end: u.end };
      }
      case 'footnote': case 'tablefootnote': {
        const o = readOptional(s, end); if (o) end = o.end;
        const a = readArg(s, end);
        const mark = footMark(ctx, o ? o.content : null, true);
        const was = ctx.currentRef;
        ctx.currentRef = { num: mark, type: 'footnote' };
        const words = renderInline(ctx, a.content);
        ctx.currentRef = was;
        ctx.footnotes.push({ html: words, mark });
        const n = ctx.footnotes.length;
        return { html: `<sup class="latex-fn-ref" id="${ctx.uid}-fnref${n}"><a href="#${ctx.uid}-fn${n}">${esc(mark)}</a></sup>`, end: a.end };
      }
      case 'includegraphics':
      case 'includegraphics*': {
        const o = readOptional(s, end); if (o) end = o.end;
        const p = readGroup(s, end); if (!p) break;
        return { html: imageTag(p.content.trim(), o ? o.content : ''), end: p.end };
      }
      case 'label': {
        const a = readGroup(s, end); if (!a) break;
        const key = a.content.trim();
        if (ctx.currentRef && !ctx.labels[key]) ctx.labels[key] = { ...ctx.currentRef };
        if (ctx.headingLabels && ctx.headingLabels.has(key)) return { html: '', end: a.end };
        return { html: `<span id="${esc(ctx.uid + '-' + key)}"></span>`, end: a.end };
      }
      case 'ref': case 'eqref': case 'autoref': case 'cref': case 'Cref': case 'pageref': case 'nameref': case 'footref': case 'labelcref': case 'vref': case 'Autoref': case 'thref': case 'subref': case 'ref*': case 'subref*': case 'autoref*': case 'cref*': case 'Cref*': case 'nameref*': case 'pageref*': case 'vref*': case 'namecref': case 'nameCref': case 'labelcref*': case 'fullref': {
        const a = readGroup(s, end); if (!a) break;
        if (/^(?:autoref|cref|Cref|vref|Autoref|thref)\*?$/.test(name)) return { html: `${REF}@${/^[aA]uto|^thref|^vref/.test(name) ? 'auto' : name.replace('*', '')}:${a.content.trim()}${REF}`, end: a.end };
        const keys = a.content.split(',').map(k => k.trim()).filter(Boolean);
        const html = keys.map(key => {
          const link = `<a class="latex-ref" href="#${esc(ctx.uid + '-' + key)}">${REF}${key}${REF}</a>`;
          if (name === 'eqref') return `(${link})`;
          if (/^(?:nameref|subref)/.test(name)) return `<a class="latex-ref" href="#${esc(ctx.uid + '-' + key)}">${REF}@${name.startsWith('n') ? 'name' : 'sub'}:${key}${REF}</a>`;
          return link;
        }).join(', ');
        return { html, end: a.end };
      }
      case 'yrcite': case 'citeyear*': case 'citeauthoryear': case 'smartcite': case 'cites': case 'onlinecite': case 'cite': case 'citep': case 'citet': case 'parencite': case 'textcite': case 'autocite':
      case 'citealp': case 'citealt': case 'citeauthor': case 'citeyear': case 'citeyearpar':
      case 'Citet': case 'Citep': case 'Citealp': case 'Citealt': case 'Citeauthor':
      case 'citealp*': case 'citealt*': case 'citeauthor*': case 'citenum': case 'supercite': case 'footcite': case 'fullcite': case 'shortcite': case 'citeA': case 'Cite': case 'cite*': case 'citep*': case 'citet*': case 'Citet*': case 'Citep*': {
        const o = readOptional(s, end); if (o) end = o.end;
        const o2 = readOptional(s, end); if (o2) end = o2.end;
        const a = readGroup(s, end); if (!a) break;
        const keys = a.content.split(',').map(k => k.trim()).filter(Boolean);
        const href = (k) => esc(ctx.uid + '-bib-' + k);
        const post = (o2 || o) && (o2 || o).content.trim() ? renderInline(ctx, (o2 || o).content) : '';
        const star = name.endsWith('*'), base = name.replace(/\*$/, '').toLowerCase(), how = ctx.citing;
        const kind = { yrcite: 'citeyear', citea: 'citep', smartcite: 'citep', cites: 'citep', parencite: 'citep', autocite: 'citep', footcite: 'citep', textcite: 'citet', shortcite: 'citeyearpar', cite: how.short ? 'citep' : 'citet' }[base] || base;
        const names = (k) => renderInline(ctx, star && ctx.bibNames[k].long || ctx.bibNames[k].short), yearOf = (k) => renderInline(ctx, ctx.bibNames[k].year);
        // natbib author-year, when every key has a label like Vaswani et~al.(2017).
        if (keys.length && keys.every(k => ctx.bibAY[k])) {
          const pre = o2 && o.content.trim() ? renderInline(ctx, o.content) + ' ' : '', { open, close } = how;
          const L = (k, inner) => `<a class="latex-cite-link" href="#${href(k)}">${inner}</a>`;
          const N = post ? ', ' + post : '', sep = how.sep + ' ', ay = how.aysep + ' ';
          if (how.sort) keys.sort((x, y) => ctx.bib[x] - ctx.bib[y]);
          // Works of the same authors in a row share the names: 2020a,b; 2020, 2021.
          const groups = [];
          for (const k of keys) {
            const g = groups[groups.length - 1];
            if (g && ctx.bibNames[g[0]].short === ctx.bibNames[k].short && how.mode !== 'named') g.push(k); else groups.push([k]);
          }
          const years = (g) => g.map((k, n) => {
            const plain = (x) => ctx.bibNames[x].year.replace(/\\natexlab|[{}\s]/g, ''), y = plain(k), was = n ? plain(g[n - 1]) : '', same = n && /^\d{4}[a-z]$/.test(y) && was.slice(0, 4) === y.slice(0, 4);
            return (n ? how.yysep + (same ? '' : ' ') : '') + L(k, same ? y.slice(4) : yearOf(k));
          }).join('');
          const both = (g, between) => (g.length > 1 ? `${L(g[0], names(g[0]))}${between}${years(g)}` : L(g[0], `${names(g[0])}${between}${yearOf(g[0])}`));
          const last = groups.length - 1;
          let html;
          if (kind === 'citet') html = groups.map((g, n) => (g.length > 1 ? `${L(g[0], names(g[0]))} ${open}${years(g)}${n === last ? N : ''}${close}` : L(g[0], `${names(g[0])} ${open}${n === last && pre}${yearOf(g[0])}${n === last ? N : ''}${close}`.replace('false', '')))).join(sep);
          else if (kind === 'citep') html = `${open}${pre}${groups.map(g => both(g, ay)).join(sep)}${N}${close}`;
          else if (kind === 'citealp') html = `${pre}${groups.map(g => both(g, ay)).join(sep)}${N}`;
          else if (kind === 'citealt') html = `${pre}${groups.map(g => both(g, ' ')).join(sep)}${N}`;
          else if (kind === 'citeauthor') html = keys.map(k => L(k, names(k))).join(sep);
          else if (kind === 'citeyear') html = keys.map(k => L(k, yearOf(k))).join(sep);
          else html = `${open}${pre}${keys.map(k => L(k, yearOf(k))).join(sep)}${N}${close}`; // citeyearpar
          return { html: `<span class="latex-cite latex-cite-ay">${html}</span>`, end: a.end };
        }
        const link = (k) => `<a class="latex-cite-link" href="#${href(k)}">${ctx.bibText[k] ? renderInline(ctx, ctx.bibText[k]) : ctx.bib[k] || esc(k)}</a>`;
        const note = post ? ', ' + post : '', before = o2 && how.nat && o.content.trim() ? renderInline(ctx, o.content) + ' ' : '';
        const known = how.sort ? keys.filter(k => ctx.bib[k]).sort((x, y) => ctx.bib[x] - ctx.bib[y]).concat(keys.filter(k => !ctx.bib[k])) : keys;
        // Three numbers in a row or more are a range.
        const parts = [];
        for (let i = 0; i < known.length;) {
          let j = i;
          while (how.compress && !ctx.bibText[known[j]] && ctx.bib[known[j + 1]] === ctx.bib[known[j]] + 1) j++;
          if (j - i > 1) { parts.push([link(known[i]), link(known[j])]); i = j + 1; } else parts.push([link(known[i++])]);
        }
        // \citet and its kind name the authors in numbered papers too.
        const named = keys.length && keys.every(k => ctx.bibNames[k]), number = (k) => `${how.open}${link(k)}${how.close}`;
        if (named && (base === 'citet' || base === 'textcite')) return { html: `<span class="latex-cite">${keys.map((k, n) => `${names(k)} ${n === keys.length - 1 && note ? number(k).replace(/([^>])$/, `${note}$1`) : number(k)}`).join(', ')}</span>`, end: a.end };
        if (named && /^citeauthor$/.test(base)) return { html: `<span class="latex-cite">${keys.map(names).join(', ')}</span>`, end: a.end };
        if (named && /^citeyear(?:par)?$/.test(base)) return { html: `<span class="latex-cite">${base === 'citeyear' ? '' : how.open}${keys.map(yearOf).join(', ')}${base === 'citeyear' ? '' : how.close}</span>`, end: a.end };
        if (/^cite(?:alp|alt|num)$/.test(base)) return { html: `<span class="latex-cite">${parts.map(p => p.join('–')).join(', ')}${note}</span>`, end: a.end };
        const html = how.apart ? parts.map((p, i) => p.map((x, k) => `[${x}${note && i === parts.length - 1 && k === p.length - 1 ? note : ''}]`).join('–')).join(', ')
          : `${how.mode === 'numbers' ? how.open : '['}${before}${parts.map(p => p.join('–')).join(', ')}${note}${how.mode === 'numbers' ? how.close : ']'}`;
        return { html: `<span class="latex-cite">${html}</span>`, end: a.end };
      }
      case 'caption': {
        const a = readArg(s, end);
        return { html: renderInline(ctx, a.content), end: a.end };
      }
      case 'begin': {
        // Inline environment (e.g. tabular inside a paragraph or cell).
        const g = readGroup(s, end); if (!g) break;
        const env = g.content.trim();
        const { bodyEnd, end: e } = findEnd(s, env, g.end);
        return { html: renderEnvironment(ctx, env, s.slice(g.end, bodyEnd)), end: e };
      }
      case 'end': {
        const g = readGroup(s, end);
        return { html: '', end: g ? g.end : end };
      }
    }

    // User macros from \newcommand / \def.
    const macro = ctx.macros[name];
    if (macro) {
      let body = macro.body;
      for (let k = 1; k <= macro.nargs; k++) {
        const a = readArg(s, end);
        if (body.length + a.content.length < 1e5) body = body.split('#' + k).join(a.content);
        end = a.end;
      }
      if (ctx.nested > 60 || (ctx.ran = (ctx.ran || 0) + 1) > 20000) return { html: '', end }; // it calls itself
      ctx.nested = (ctx.nested || 0) + 1;
      try { return { html: renderInline(ctx, body), end }; } finally { ctx.nested--; }
    }

    if (/^hspace\*?$/.test(name)) { const a = readGroup(s, end); if (a && /^\s*\\(?:fill|stretch)(?![a-zA-Z])/.test(a.content)) return { html: ' '+SYMBOLS.hfill.trim(), end: a.end };
      const w = a && skipOf(a.content);
      if (w) return { html: `<span class="latex-skip" style="${/^(?:calc\()?-/.test(w) ? `margin-left:${w}` : `width:${w}`}"></span>`, end: a.end };
    }
    if (DROP_ARGS[name] != null) {
      const o = readOptional(s, end); if (o) end = o.end;
      for (let k = 0; k < DROP_ARGS[name]; k++) {
        const g = readGroup(s, end); if (!g) break;
        end = g.end;
      }
      return { html: '', end };
    }

    if (/^fa[A-Z]/.test(name)) return { html: '', end }; // Font Awesome
    // Unknown: keep the text of any immediately following {arguments}.
    let html = '';
    const o = readOptional(s, end);
    if (o && s[end] === '[') end = o.end;
    while (s[end] === '{') {
      const g = readGroup(s, end);
      html += renderInline(ctx, g.content);
      end = g.end;
    }
    return { html, end };
  }

  // The mark of a footnote: the next one, or the one asked for by number.
  function footMark(ctx, given, next) {
    if (given && /^\s*\d+\s*$/.test(given)) {
      const was = ctx.counters.footnote;
      ctx.counters.footnote = +given;
      const mark = theOf(ctx, 'footnote');
      ctx.counters.footnote = was;
      return mark;
    }
    if (given) return plainText(ctx, given);
    if (next) step(ctx, 'footnote');
    return theOf(ctx, 'footnote');
  }

  function unescapeUrl(u) {
    return u.trim().replace(/\\([#%&_~$])/g, '$1');
  }

  let userColors = {};
  const safeColor = (c, model) => hx.packages.colour(c, model, userColors);

  // A post is the author's own, but a link should still only be able to point
  // somewhere — not run something.
  function safeUrl(u) {
    const v = String(u || '').trim();
    return /^(?:https?:|mailto:|tel:|#|\/|\.{0,2}\/|[^:]*$)/i.test(v) ? v : '#';
  }

  function imageTag(path, opts) {
    const style = [];
    const width = /(?:^|,)\s*width\s*=\s*([\d.]*)\s*\\(linewidth|textwidth|columnwidth|hsize)/.exec(opts);
    if (width) style.push(`width:${Math.floor(parseFloat(width[1] || '1') * 1000 + 1e-6) / 10}%`);
    else {
      const abs = /(?:^|,)\s*width\s*=\s*([\d.]+)\s*(cm|mm|in|pt|em|px)/.exec(opts);
      if (abs) style.push(`width:${abs[1]}${abs[2]}`);
    }
    const height = /(?:^|,)\s*height\s*=\s*([\d.]+)\s*(cm|mm|in|pt|em|px)/.exec(opts);
    if (height) style.push(`height:${height[1]}${height[2]}`);
    else {
      // Of the page's height or width: those of letter paper.
      const part = /(?:^|,)\s*height\s*=\s*([\d.]*)\s*\\(textheight|textwidth|linewidth|columnwidth)/.exec(opts);
      const own = part && width && /keepaspectratio(?!\s*=\s*false)/.test(opts); // at most so high, and so wide
      if (part) style.push(`${own ? 'max-' : ''}height:${Math.round(parseFloat(part[1] || '1') * { textheight: 9, textwidth: 6.5 }[part[2]] * 100 || parseFloat(part[1] || '1') * 330) / 100}in`);
    }
    const scale = /(?:^|,)\s*scale\s*=\s*([\d.]+)/.exec(opts);
    if (scale && !width) style.push(`width:${Math.min(100, Math.round(parseFloat(scale[1]) * 100))}%`);
    const scaled = scale && !width ? ` data-scale="${scale[1]}"` : '';
    const alt = path.split('/').pop();
    return `<img class="latex-img" src="${esc(path)}" alt="${esc(alt)}" loading="lazy"${scaled}${style.length ? ` style="${style.join(';')}"` : ''}>`;
  }

  hx.parseLatex = parseLatex;
})();
