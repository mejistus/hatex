// The page a document is printed on, as its class and style files set it:
// paper, text block, columns, type sizes, headings, the space around floats.
//
// hx.venueOf(source)   → 'cvpr', 'ieee', … or '' for LaTeX's own classes
// hx.pageSetup(source) → { name, width, height, columns, top, left, …, vars,
//                          classes } for a page of its text, in CSS pixels
//
// The numbers are measured from pdfLaTeX's own output, in TeX points:
// distances go from one baseline to the next, as TeX counts them, and are
// turned into the margins that give the same distances in a browser.
(function () {
  'use strict';

  const PT = 96 / 72.27; // CSS pixels in a TeX point
  const A4 = [597.5, 845.05], LETTER = [614.3, 794.97];

  // Fonts: the ones pdfLaTeX embeds, by the names they have elsewhere.
  const SERIF = '"Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", "SimSun", serif';
  const FONTS = {
    times: `"HaTeX Times", "Times New Roman", "Nimbus Roman", "TeX Gyre Termes", "Liberation Serif", Times, ${SERIF}`,
    palatino: `"HaTeX Palatino", "Palatino Linotype", Palatino, "TeX Gyre Pagella", "P052", ${SERIF}`,
    libertine: `"HaTeX Libertine", "Linux Libertine O", "Libertinus Serif", "Times New Roman", ${SERIF}`,
    helvetica: '"HaTeX Helvetica", Helvetica, "Nimbus Sans", "TeX Gyre Heros", Arial, "Liberation Sans", sans-serif',
    biolinum: '"HaTeX Biolinum", "Linux Biolinum O", Helvetica, Arial, sans-serif',
    courier: '"HaTeX Courier", "Courier New", Courier, monospace',
    inconsolata: '"HaTeX Inconsolata", Inconsolata, monospace',
  };
  // Computer Modern has a drawing for each size.
  const nearest = (sizes, n) => sizes.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) - 0.01 ? b : a));
  const DRAWN = {
    cm: (n) => `"HaTeX Roman ${n > 14.5 ? 17 : nearest([5, 6, 7, 8, 9, 10, 12], n)}", "Latin Modern Roman", KaTeX_Main, ${SERIF}`,
    cmss: (n) => `"HaTeX Sans ${n > 14.5 ? 17 : nearest([8, 9, 10, 12], n)}", "Latin Modern Sans", KaTeX_SansSerif, sans-serif`,
    cmtt: (n) => `"HaTeX Mono ${nearest([8, 9, 10], n)}", "Latin Modern Mono", KaTeX_Typewriter, monospace`,
  };
  const fontAt = (name, n) => (DRAWN[name] ? DRAWN[name](n) : FONTS[name]);

  // ── Classes and styles ──
  // Styles of type: b bold, i italic, c small capitals, u capitals, m centred,
  // l at the left, r run in with the text, s sans serif, n indented.
  //   size  [type, line]             title, author  [size, line, style]
  //   text  [width, height]          at   [left, top] of the text on the page
  //   head  title: from the top of the text to its baseline, to the authors,
  //         and from the last of them to the abstract
  //   box   the least distance from the top of the text to the abstract
  //   abs   [head size, line, style, → text, size, line, inset, text style]
  //   h1…h3 [size, line, style, from the text above, to the text below]
  //   par   [style, from the text above]
  //   list  [first item, between items, inset]
  //   cap   [size, line, from the picture, style, style of the label]
  //   bib   [size, line, between entries], note [size, line]
  //   rules [above the title, below it, from the first to the title, from it to
  //         the second]
  //   floats [to the text, between two, in the text]
  const article = (n) => ({
    10: { size: [10, 12], indent: 15, title: [17.28, 22, ''], author: [12, 14, ''], head: [52, 29, 33], abs: [9, 11, 'bm', 16, 9, 11, 25, 'n'], h1: [14.4, 18, 'b', 33.1, 21.9], h2: [12, 14, 'b', 28, 18.5], h3: [10, 12, 'b', 26, 18.5], par: ['b', 26], list: [20, 20, 25], cap: [10, 12, 22], bib: [10, 12, 20], note: [8, 9.5], tables: 17 },
    11: { size: [10.95, 13.6], indent: 17, title: [17.28, 22, ''], author: [12, 14, ''], head: [54.9, 30.4, 35], abs: [10, 12, 'bm', 17, 10, 12, 27.4, 'n'], h1: [14.4, 18, 'b', 34.5, 24.4], h2: [12, 14, 'b', 29.3, 20.7], h3: [10.95, 13.6, 'b', 28.9, 20.7], par: ['b', 28.9], list: [22.6, 22.6, 27.4], cap: [10.95, 13.6, 23.6], bib: [10.95, 13.6, 22.6], note: [9, 11], tables: 19.1 },
    12: { size: [12, 14.5], indent: 17.6, title: [20.74, 25, ''], author: [14.4, 18, ''], head: [60.5, 35.6, 40], abs: [10.95, 13.6, 'bm', 19, 10.95, 13.6, 29.4, 'n'], h1: [17.28, 22, 'b', 40.1, 26.4], h2: [14.4, 18, 'b', 34.8, 22.2], h3: [12, 14.5, 'b', 31.3, 22.2], par: ['b', 31.3], list: [24.5, 24.5, 29.4], cap: [12, 14.5, 24.5], bib: [12, 14.5, 24.5], note: [10, 12], tables: 20.5 },
  }[n]);
  // The text block of article, report and book.
  const TEXT = { 10: { w: 345, a4: [598, 126.3], letter: [550, 125.3] }, 11: { w: 360, a4: [595.8, 127.3], letter: [541.4, 130.3] }, 12: { w: 390, a4: [592, 129.3], letter: [548.5, 126.3] } };

  const CVPR = {
    page: LETTER, text: [496.9, 641.4], at: [58.7, 72.3], sep: 22.6, columns: 2, font: 'times', size: [10, 12], indent: 12, foot: 30,
    title: [14.4, 18, 'b'], author: [12, 14, ''], head: [45.1, 38, 40], abs: [12, 14, 'bm', 25, 10, 12, 0, 'i'],
    h1: [12, 14, 'b', 24, 19], h2: [10.95, 12, 'b', 20, 17], h3: [10, 12, 'b', 18, 15], par: ['b', 26.6], list: [12, 12, 10],
    cap: [9, 11, 18], bib: [9, 11, 12], note: [8, 9.5], subcap: [8, 9.5], tables: 17, compact: true,
  };
  const IEEE = {
    page: LETTER, text: [516, 672], at: [49.1, 50.4], topskip: 12, sep: 12, columns: 2, font: 'times', size: [10, 12], indent: 10, foot: 0,
    title: [24, 28, ''], author: [11, 13.4, ''], head: [21.1, 31.5, 39], abs: [9, 10, 'birn', 0, 9, 10, 0, 'b'],
    h1: [10, 12, 'cm', 18.7, 15.1], h2: [10, 12, 'i', 18.7, 15.1], h3: [10, 12, 'irn', 12, 0], par: ['in', 12], list: [14, 12, 20],
    cap: [8, 9, 18], bib: [8, 9, 9], note: [8, 9], floats: [18.6, 10.2, 12], tables: 14.2, tableSize: [8, 9], first: 10,
  };
  const NEURIPS = {
    page: LETTER, text: [397.5, 650.4], at: [108.4, 72.3], font: 'times', size: [10, 10.95], indent: 0, skip: 5.5, foot: 30,
    title: [17.28, 20, 'b'], author: [10, 10.95, 'B'], head: [41.2, 56, 40], rules: [4, 1, 31, 20], abs: [12, 14, 'bm', 25, 10, 10.95, 36, ''],
    h1: [12, 14, 'b', 28.5, 23.2], h2: [10, 10.95, 'b', 24.5, 20], h3: [10, 10.95, 'b', 23.2, 18.7], par: ['b', 23.2], list: [20.4, 14.9, 36],
    cap: [10, 10.95, 17.9], bib: [9, 10, 15.5], note: [9, 10], tables: 16,
  };
  const ICLR = {
    ...NEURIPS, at: [108.4, 82.2], size: [10, 11], skip: 6, title: [17.28, 20, 'cl'], author: [10, 11, 'Bl'], head: [11.7, 31.2, 41], rules: null,
    abs: [12, 14, 'cm', 25, 10, 11, 36, ''], h1: [12, 14, 'c', 29, 23.7], h2: [10, 11, 'c', 25.1, 20.6], h3: [10, 11, 'c', 23.7, 19.2],
    par: ['b', 23.7], list: [21, 15, 36], cap: [10, 11, 21], bib: [10, 11, 19],
  };
  const LLNCS = {
    page: LETTER, text: [347.1, 549.1], at: [135.3, 116.3], font: 'cm', size: [10, 12], indent: 15, foot: 0,
    title: [14.4, 17, 'b'], author: [10, 12, ''], affil: [9, 11, ''], head: [10, 38, 41], abs: [9, 11, 'br', 0, 9, 11, 28.5, ''],
    h1: [12, 14, 'b', 32, 24], h2: [10, 12, 'b', 30, 20], h3: [10, 12, 'br', 30, 0], par: ['i', 24], list: [20, 12, 17], dash: true,
    cap: [9, 11, 21, '', 'b'], bib: [9, 11, 11], note: [9, 11], floats: [22.1, 12, 22.8], tables: 16, tableSize: [9, 11], numbers: '.',
  };
  const ACL = {
    page: A4, text: [455.2, 704.6], at: [71.1, 71.1], sep: 17.1, columns: 2, font: 'times', size: [10.95, 13.6], indent: 11, foot: 30,
    title: [14.4, 16, 'b'], author: [12, 14, 'B'], box: 161, head: [19, 49, 40], abs: [12, 14, 'bm', 21, 10, 12, 17, ''],
    h1: [12, 14, 'b', 23.9, 21], h2: [10.95, 13.6, 'b', 22.5, 17.5], h3: [10.95, 13.6, 'b', 21, 16.1], par: ['b', 21], list: [22.6, 22.6, 21.9],
    cap: [10, 12, 18.4], bib: [10, 11, 15.5], note: [9, 10], tables: 19.1,
  };
  const AISTATS = {
    page: LETTER, text: [487.8, 668.5], at: [63.2, 72.3], sep: 18.1, columns: 2, font: 'cm', size: [10, 12], indent: 0, skip: 6, foot: 30,
    title: [14.4, 16.3, 'b'], author: [10, 12, 'B'], head: [32.5, 62, 37], rules: [4, 1, 27, 22], abs: [12, 14, 'bm', 27, 10, 12, 20, ''],
    h1: [12, 14, 'b', 28.6, 24.5], h2: [10, 12, 'b', 25.7, 21.4], h3: [10, 12, 'b', 24.5, 20.2], par: ['b', 24.5], list: [26, 20, 20],
    cap: [10, 12, 22], bib: [10, 12, 20], note: [9, 10], tables: 17,
  };
  const VENUES = {
    cvpr: CVPR,
    neurips: NEURIPS,
    corl: { ...NEURIPS, size: [10, 12], head: [24.6, 34, 47], rules: null, abs: [10, 12, 'br', 0, 10, 10.95, 36, ''], h1: [12, 14, 'b', 28.8, 24.2], h2: [10, 12, 'b', 24.5, 21.1], h3: [10, 12, 'b', 23.2, 19.7], par: ['b', 24.2], list: [21.5, 16, 36], cap: [9, 11, 17.9] },
    iclr: ICLR,
    colm: { ...ICLR, font: 'palatino', title: [14.4, 16, 'bl'], head: [10.3, 34.7, 40], abs: [12, 14, 'bm', 25, 10, 11, 36, ''], h1: [12, 14, 'b', 29.4, 24], h2: [10, 11, 'b', 25.4, 20.8], h3: [10, 11, 'bi', 24, 19.3], par: ['b', 24], list: [21, 15, 36] },
    tmlr: { ...ICLR, font: 'cm', sans: 'cmss', text: [469.8, 650.4], at: [72.3, 82.2], size: [10, 12], title: [17.28, 22, 'bls'], author: [10, 12, 'Bl'], head: [12, 39.7, 40], abs: [12, 14, 'bms', 25, 10, 12, 36, ''], h1: [12, 14, 'bs', 28.6, 24.5], h2: [10, 12, 'bs', 25.7, 21.4], h3: [10, 12, 'bs', 24.5, 20.2], par: ['b', 24.5], list: [26, 20, 36], cap: [10, 12, 22], bib: [10, 12, 20], note: [8, 9.5], tables: 17 },
    icml: { ...AISTATS, font: 'times', text: [487.8, 650.4], at: [55.6, 67.3], foot: 25, rules: [1, 1, 26, 19], head: [37, 50, 13], abs: [12, 14, 'bm', 19, 10, 12, 20, ''], h1: [12, 14, 'b', 28.7, 19.4], h2: [10, 12, 'b', 25.2, 18.7], h3: [10, 12, 'c', 23.8, 18.7], par: ['b', 24.7], cap: [9, 11, 21, '', 'i'] },
    aistats: AISTATS,
    uai: { ...AISTATS, font: 'times', at: [54.8, 63.2], head: [39, 56, 40], abs: [12, 14, 'bm', 36, 10, 12, 18, ''], h1: [12, 14, 'bu', 30, 24.5], h2: [10, 12, 'bu', 26.5, 22], h3: [10, 12, 'b', 24, 23.9], par: ['b', 23.9], list: [21.9, 15.9, 20], cap: [10, 12, 18.4] },
    acl: ACL,
    aaai: { ...ACL, page: LETTER, text: [505.9, 650.4], at: [54.2, 54.2], sep: 27.1, size: [10, 11], indent: 10, foot: 0, box: 172, head: [55.1, 33.3, 40], affil: [10, 12, ''], abs: [10, 11, 'bm', 17.5, 9, 10, 10, ''], h1: [12, 14, 'bm', 23, 14], h2: [10.95, 12, 'b', 21, 14], h3: [10, 11, 'br', 17, 0], par: ['b', 17], list: [15, 13.5, 13], cap: [10, 11, 21], bib: [9, 10, 12.5], tables: 16 },
    ijcai: { ...ACL, page: LETTER, text: [505.9, 650.4], at: [54.2, 54.2], sep: 18.1, size: [10, 11], indent: 10, foot: 0, box: 172, head: [46.1, 46.1, 40], abs: [12, 14, 'bm', 20, 10, 11, 20, ''], h1: [12, 14, 'b', 24, 15], h2: [10.95, 12, 'b', 20, 14], h3: [10, 11, 'b', 17, 12], par: ['b', 15], list: [15, 15, 20], cap: [10, 11, 21], bib: [9, 10, 12], floats: [16, 12, 12], tables: 16 },
    ieee: IEEE,
    ieeejournal: { ...IEEE, text: [516, 696], at: [49.1, 56], head: [21.1, 23.4, 47], h1: [10, 12, 'cm', 25.5, 15.1], h2: [10, 12, 'i', 27.7, 15.1] },
    ieeecs: { ...IEEE, font: 'palatino', sans: 'helvetica', text: [517.9, 706.6], at: [48.2, 44.1], topskip: 11.58, size: [9.54, 11.58], indent: 14.3, first: 0, title: [24.1, 28.1, 's'], author: [11, 13.5, 's'], head: [30.3, 28.9, 92], abs: [8, 9, 'brs', 0, 8, 9, 0, 's'], h1: [11, 13.5, 'bcs', 29.2, 14.7], h2: [9.54, 11.58, 'bs', 27.2, 14.7], h3: [9.54, 11.58, 'is', 22.8, 13.8], par: ['n', 11.6], list: [17.6, 11.6, 19.1], cap: [8, 9, 20.3, 's', 's'], bib: [8, 9, 9] },
    ieeeconf: { ...IEEE, text: [505.9, 684], at: [54.2, 50.3], sep: 14.5, title: [16, 20, ''], head: [35, 31.5, 40], floats: [20.4, 12, 12] },
    llncs: LLNCS,
    acm: {
      page: LETTER, text: [506.3, 626], at: [54, 84], sep: 24, columns: 2, font: 'libertine', sans: 'biolinum', size: [9, 11], indent: 10, foot: 0,
      title: [17.28, 20, 'bs'], author: [12, 14, ''], affil: [10, 12, ''], head: [12, 23.8, 20], abs: [10.95, 13, 'b', 13.8, 9, 11, 0, ''],
      h1: [10.95, 13, 'b', 21.2, 13.8], h2: [10.95, 13, 'b', 21.2, 13.8], h3: [9, 11, 'ir', 16.4, 0], par: ['in', 16.4], list: [12.9, 11, 28.7],
      topskip: 10, cap: [9, 11, 19.7, 'b', 'b'], bib: [7, 8, 8], note: [7, 8], floats: [15, 12, 12], tables: 15.5,
    },
    jmlr: { page: LETTER, text: [433.6, 614.3], at: [90.3, 91.2], font: 'cm', size: [10.95, 13.6], indent: 17, foot: 30, title: [14.4, 18, 'b'], author: [10.95, 13.6, 'Bl'], head: [22, 32.8, 38], abs: [12, 14, 'bm', 16, 10, 12, 20, ''], h1: [12, 14, 'b', 31.3, 20.8], h2: [10.95, 13.6, 'b', 28.1, 19.4], h3: [10.95, 13.6, 'c', 26.6, 19.4], par: ['b', 20.7], list: [22.6, 22.6, 27.4], cap: [10.95, 13.6, 23.6], bib: [10.95, 13.6, 22.6], note: [9, 11], tables: 19.1 },
    interspeech: { page: A4, text: [483.7, 668.6], at: [57.8, 74.3], sep: 28.5, columns: 2, font: 'times', size: [9, 11], indent: 15, foot: 0, title: [14.4, 18, 'b'], author: [12, 14, 'i'], affil: [10, 12, ''], head: [45.7, 26, 34], abs: [12, 14, 'bm', 18, 9, 11, 0, ''], h1: [12, 14, 'bm', 23.7, 15.7], h2: [9, 11, 'b', 20.9, 15.7], h3: [9, 11, 'i', 20.9, 15.7], par: ['i', 23.6], list: [12.4, 12.4, 9], topskip: 10, cap: [9, 10.4, 18, 'i', ''], bib: [8, 9.5, 11], note: [8, 9.5], tables: 15.5 },
    icassp: { page: LETTER, text: [505.9, 650.4], at: [54.2, 72.3], sep: 17.3, columns: 2, font: 'times', size: [9, 10.8], indent: 15, foot: 0, title: [14.4, 18, 'bmu'], author: [12, 14, 'im'], affil: [12, 14, ''], head: [40, 28, 40], abs: [9, 11, 'bmu', 16, 9, 10.8, 0, ''], h1: [9, 11, 'bmu', 27, 17], h2: [9, 11, 'b', 24, 15], h3: [9, 11, 'i', 22, 14], par: ['b', 22], list: [18, 18, 20], topskip: 10, cap: [9, 10.8, 19, '', 'b'], bib: [9, 10.8, 14], note: [8, 9.5], tables: 15 },
  };

  // How \\maketitle sets the authors. table: each is a tabular whose rows do
  // not break; row: from one row of authors to the next, less a line; side: how
  // those of one row stand; pad: the white at both sides of a tabular.
  const AUTHORS = {
    neurips: { row: 17.3, side: 'space-evenly', pad: 6 }, corl: { row: 17.3, side: 'space-evenly', pad: 6 },
    iclr: { row: 17.3, side: 'space-between', pad: 6, last: true }, colm: { row: 17.3, side: 'space-between', pad: 6, last: true },
    acl: { row: 19, side: 'space-evenly', pad: 0, points: true }, aistats: { row: 19, side: 'space-evenly', pad: 0, points: true },
    cvpr: { row: 7, side: 'center', pad: 6, between: 10 }, '': { row: 7, side: 'center', pad: 6, between: 10 },
    tmlr: { row: 8.3 }, jmlr: { row: 5.8 },
  };
  // \\vbox to \\titlebox: a title of a set height, whose white space gives.
  // From baseline to baseline [natural, stretch, shrink]: the title to the
  // authors, a row of them to the next, to the affiliations, to the addresses,
  // and under the last line to the end.
  const BOXES = {
    acl: { high: 149.6, top: 9, author: [28.05, 1, 7.2], and: [33, 1, 9], affil: [14, 0, 0], mail: [14, 0, 0], end: [22.9, 2, 7.2] },
    ijcai: { high: 162.6, grows: true, author: [28.4, 1, 7.2], and: [14, 0, 0], affil: [17.6, 0, 3.6], mail: [17.6, 0, 3.6], end: [22.9, 2, 7.2] },
    uai: { high: 186.6, author: [28, 1, 7.2], and: [14, 0, 0], affil: [24, 0, 0], mail: [14, 0, 0], end: [28, 2, 7.2] },
    interspeech: { high: 142.3, author: [28, 0, 0], and: [14, 0, 0], affil: [25, 0, 0], mail: [14.3, 0, 0], end: [0, 1, 0] },
  };

  // From the last line of the abstract to the first heading.
  const AFTER = { cvpr: 36, neurips: 33.5, iclr: 34, icml: 37.7, acl: 24, aaai: 28, ieee: 18.7, ieeejournal: 31.1, ieeecs: 34.8, ieeeconf: 18.7, ijcai: 29, llncs: 34, acm: 23.7, jmlr: 31.3, tmlr: 32, colm: 34.4, corl: 28.5, aistats: 37.6, uai: 37.6, interspeech: 34.2, icassp: 30 };
  // From a caption above a table to the table's first row.
  const ABOVE = { cvpr: 22.6, neurips: 18.7, iclr: 11.7, icml: 12.3, acl: 24.4, aaai: 11.7, ieee: 19.4, ieeejournal: 19.4, ieeecs: 23.6, ieeeconf: 20.9, ijcai: 11.7, llncs: 19.8, acm: 23.8, jmlr: 11.9, tmlr: 12.1, colm: 12.5, corl: 18.6, aistats: 12.1, uai: 22.8, interspeech: 21.2, icassp: 14 };

  // Classes that put \\abovecaptionskip above the caption of a table as well.
  const FIRST = /^(?:aaai|aistats|iclr|colm|icml|ijcai|jmlr|tmlr)$/;
  // The caption package starts and ends each caption with a strut.
  const STRUTS = /^(?:cvpr|acl|acm|uai|interspeech)$/;
  // The white above and below the center environment.
  const CENTER = { aaai: 5, ijcai: 5, acl: 5, acm: 2, aistats: 11, icml: 11, iclr: 11, colm: 11, tmlr: 11, corl: 10, neurips: 10, cvpr: 10, llncs: 10, ieee: 6, ieeejournal: 6, ieeeconf: 6, ieeecs: 5.8, interspeech: 9, icassp: 9, jmlr: 12.4, uai: 16 };

  // What TeX's paragraph builder goes by: tolerance, \\emergencystretch in ems,
  // \\hyphenpenalty, \\lineskip, widow and club penalty, and the white around a
  // displayed formula [above, below; after a short line: above, below].
  const TEX = { tolerance: 9999, emergency: 3, hyphen: 50, lineskip: 1, widow: 150, club: 150 };
  const TIGHT = [7, 7, 0, 4];
  const SETTING = {
    neurips: { widow: 1e4, club: 1e4, display: TIGHT }, corl: { widow: 1e4, club: 1e4, display: TIGHT }, iclr: { widow: 1e4, club: 1e4, display: TIGHT }, colm: { widow: 1e4, club: 1e4, display: TIGHT },
    tmlr: { widow: 1e4, club: 1e4 }, aaai: { display: TIGHT }, ijcai: { display: TIGHT }, interspeech: { display: [8.5, 8.5, 0, 4] },
    ieee: { hyphen: 750, lineskip: 0, widow: 1000, club: 1000, space: [0.35, 0.15, 0.12, 0.06], display: [6.75, 6.75, 0, 6.75] },
    ieeecs: { hyphen: 500, lineskip: 0, widow: 1000, club: 1000, space: [0.28, 0.19, 0.07, 0.06], display: [6.7, 6.7, 0, 6.7] },
    acm: { tolerance: 200, emergency: 0, widow: 1e4, club: 1e4, micro: true, display: [3.85, 3.85, 0, 1.92] },
    jmlr: { tolerance: 200, emergency: 0, widow: 1e4, club: 1e4 }, llncs: { tolerance: 200, emergency: 0, widow: 1e4, club: 1e4 }, uai: { micro: true },
  };
  SETTING.ieeejournal = SETTING.ieeeconf = SETTING.ieee;

  // \topsep and \partopsep as the venue's style leaves them.
  const TOPSEP = { cvpr: [8, 2], llncs: [8, 2], ieee: [6, 0], ieeeconf: [6, 0], ieeejournal: [6, 0], ieeecs: [6, 0], jmlr: [9, 3], acm: [5.5, 0], icassp: [8, 2] };
  // How far white space gives, [stretch, shrink] in points: above and below
  // the three levels of heading, above a run-in one, above a list, between its
  // items; and LaTeX's float rules: [\topfraction, \bottomfraction,
  // \textfraction, \floatpagefraction, \dbltopfraction, topnumber, totalnumber,
  // dbltopnumber, bottomnumber].
  const NONE = [0, 0], NIPS = [[2.25, 0.9], [1.35, 0.9], [2.25, 0.9], [0.9, 0], [2.25, 0.9], [0.9, 0], [2.25, 0.9], [1, 2], [2, 1]];
  const TRANS = [[6.75, 2.25], [4.5, 0], [6.75, 2.25], [2.25, 0], [0.45, 0.45], NONE, [0.45, 0.45], [1, 1], NONE];
  const GLUE = {
    cvpr: [[2, 2], NONE, [2, 2], NONE, [2, 2], NONE, [4.5, 0.9], [2, 4], [4, 2]],
    neurips: NIPS, corl: NIPS, iclr: NIPS, colm: NIPS, tmlr: NIPS, aistats: NIPS, acl: NIPS,
    aaai: [[2.25, 0.9], [2, 1], [2.25, 0.9], [2, 1], [2, 1], NONE, [2, 1], [1, 2], [2, 1]],
    ijcai: [[3, 2], [2, 1], [2, 2], [2, 1], [2, 1], [1, 1], [2, 1], [1, 2], [2, 1]],
    icml: [NONE, NONE, NONE, NONE, NONE, NONE, [2.25, 0.9], [1, 2], [2, 1]], jmlr: [NONE, NONE, NONE, NONE, NONE, NONE, [2.35, 0.9], [3, 5], [4, 2]],
    ieee: TRANS, ieeeconf: TRANS, ieeejournal: [[6.75, 6.75], [4.5, 0], [6.75, 6.75], [2.25, 0], [0.45, 0.45], NONE, [0.45, 0.45], [1, 1], NONE],
    ieeecs: [[8.6, 6.4], [4.3, 0], [6.4, 6.4], [2.1, 0], [4.3, 4.3], [2.1, 0], [0.45, 0.45], [1, 1], NONE],
    llncs: [[4, 4], [4, 4], [4, 4], [4, 4], [4, 4], NONE, [4, 4], [2, 4], [1, 1]], acm: [[2, 0.2], NONE, [2, 0.2], NONE, [2, 0.2], NONE, [2, 0.2], [1.9, 0], NONE],
    interspeech: [NONE, NONE, NONE, NONE, NONE, NONE, [4, 0.9], [2, 2], [2, 2]],
  };
  const FLOATS = { cvpr: [0.99, 0.99, 0.01, 0.99, 0.99, 99, 99, 2, 99], neurips: [0.85, 0.4, 0.1, 0.7, 0.7, 2, 3, 2, 1], corl: [0.85, 0.4, 0.1, 0.7, 0.7, 2, 3, 2, 1], iclr: [0.95, 0.3, 0.05, 0.5, 0.7, 2, 3, 2, 1], colm: [0.95, 0.3, 0.05, 0.5, 0.7, 2, 3, 2, 1], tmlr: [0.95, 0.3, 0.05, 0.5, 0.7, 2, 3, 2, 1], jmlr: [0.95, 0.3, 0.05, 0.5, 0.7, 2, 3, 2, 1], ieee: [0.9, 0.4, 0.1, 0.8, 0.8, 2, 4, 4, 2], ieeejournal: [0.9, 0.4, 0.1, 0.8, 0.8, 2, 4, 4, 2], ieeecs: [0.9, 0.4, 0.1, 0.8, 0.8, 2, 4, 4, 2], ieeeconf: [1, 0.4, 0.2, 0.8, 1, 2, 4, 4, 2], acm: [0.97, 0.97, 0.03, 0.9, 0.97, 4, 4, 4, 4] };

  // The line above the footnotes; LaTeX's own is 0.4\columnwidth.
  const NOTE_RULE = { neurips: 144, iclr: 144, colm: 144, corl: 144, tmlr: 144, aaai: 60, acl: 60, ijcai: 60, aistats: 60, uai: 60, icml: 57.8, acm: 48, llncs: 56.9, ieee: 0, ieeejournal: 0, ieeeconf: 0, ieeecs: 0 };

  // Which of them a source uses. The class is asked first, then its styles.
  const settled = new Map();
  const preamble = (source) => {
    const text = String(source || '');
    if (settled.has(text)) return settled.get(text);
    const m = hx.mask(text.replace(/\r\n?/g, '\n')), end = m.indexOf('\\begin{document}');
    let pre = end < 0 ? (/\\documentclass/.test(m) ? m : '') : m.slice(0, end);
    // A paper may choose its style by a toggle or a flag.
    if (/\\(?:if[a-zA-Z@]*|@ifundefined)(?![a-zA-Z])[^]*\\usepackage/.test(pre)) pre = hx.expand(pre, { onError() {} });
    if (settled.size > 20) settled.clear();
    settled.set(text, pre);
    return pre;
  };
  function classOf(pre) {
    const c = /\\documentclass\s*(?:\[([^\]]*)\])?\s*\{([^}]*)\}/.exec(pre);
    return { name: c ? c[2].trim() : '', options: c ? (c[1] || '').split(',').map(o => o.trim()).filter(Boolean) : [] };
  }
  const stylesOf = (pre) => [...pre.matchAll(/\\(?:usepackage|RequirePackage)\s*(?:\[([^\]]*)\])?\s*\{([^}]*)\}/g)]
    .flatMap(m => m[2].split(',').map(n => ({ name: n.trim().replace(/^.*\//, ''), options: m[1] || '' })));
  function venueOf(source) {
    const pre = preamble(source), { name, options } = classOf(pre);
    if (/^IEEEtran$/i.test(name)) return options.includes('compsoc') ? 'ieeecs' : options.some(o => /^(?:conference|technote)$/.test(o)) ? 'ieee' : 'ieeejournal';
    if (/^ieeeconf$/i.test(name)) return 'ieeeconf';
    if (/^(?:llncs|svproc)$/i.test(name)) return 'llncs';
    if (/^acmart$/i.test(name)) return 'acm';
    if (/^interspeech/i.test(name)) return 'interspeech';
    if (/^uai\d*/i.test(name)) return 'uai';
    if (/^jmlr/i.test(name)) return 'jmlr';
    for (const { name: s } of stylesOf(pre)) {
      const v = /^(cvpr|iccv|wacv|3dv|neurips|nips|iclr|icml|acl|emnlp|naacl|eacl|coling|aaai|ijcai|colm|corl|aistats|uai|jmlr|tmlr|spconf|interspeech)(?![a-z])/i.exec(s.replace(/^jmlr2e.*/, 'jmlr'));
      if (v) return { iccv: 'cvpr', wacv: 'cvpr', '3dv': 'cvpr', nips: 'neurips', emnlp: 'acl', naacl: 'acl', eacl: 'acl', coling: 'acl', spconf: 'icassp' }[v[1].toLowerCase()] || v[1].toLowerCase();
    }
    return '';
  }

  // "1.5in", "2\\baselineskip", ".9\\textwidth" → TeX points, or null.
  function length(text, at) {
    const m = /^\s*(-?[\d.]+|-?(?=\\))\s*(?:true\s*)?(pt|bp|in|cm|mm|pc|em|ex|px|sp|\\[a-zA-Z]+)/.exec(String(text || ''));
    if (!m) return /^\s*0+\.?0*\s*$/.test(text) ? 0 : null;
    const n = m[1] === '' ? 1 : m[1] === '-' ? -1 : parseFloat(m[1]);
    const one = { pt: 1, bp: 1.00375, in: 72.27, cm: 28.4528, mm: 2.84528, pc: 12, px: 1.00375, sp: 1 / 65536, em: at.size[0], ex: at.size[0] * 0.43, '\\baselineskip': at.size[1], '\\textwidth': at.text[0], '\\linewidth': at.text[0], '\\paperwidth': at.page[0], '\\paperheight': at.page[1], '\\textheight': at.text[1], '\\parindent': at.indent, '\\parskip': at.skip || 0 }[m[2]];
    return one === undefined || Number.isNaN(n) ? null : n * one;
  }
  const keysOf = (text) => {
    const out = {};
    for (const m of String(text || '').matchAll(/([a-zA-Z4-5]+)\s*(?:=\s*(\{[^{}]*\}|[^,]*))?(?:,|$)/g)) out[m[1]] = m[2] === undefined ? true : m[2].replace(/^\{|\}$/g, '').trim();
    return out;
  };

  // The geometry package: what is given decides, the rest is shared out.
  function geometry(at, text, whole) {
    const o = keysOf(text), L = (k) => (typeof o[k] === 'string' ? length(o[k], at) : null);
    if (o.a4paper || o.paper === 'a4paper') at.page = A4;
    if (o.letterpaper || o.paper === 'letterpaper') at.page = LETTER;
    for (const [k, i] of [['paperwidth', 0], ['paperheight', 1]]) if (L(k) > 0) at.page = at.page.map((v, j) => (j === i ? L(k) : v));
    const [pw, ph] = at.page;
    const pair = (k) => { const v = typeof o[k] === 'string' ? o[k].split(/[,:]/).map(x => length(x, at)) : []; return [v[0] ?? null, v[1] ?? v[0] ?? null]; };
    const first = (...v) => { for (const x of v) if (x != null) return x; return null; };
    const [ml, mr] = pair('hmargin'), [mt, mb] = pair('vmargin'), all = L('margin');
    const total = typeof (o.total || o.body || o.text) === 'string' ? (o.total || o.body || o.text).split(',').map(x => length(x, at)) : [];
    let left = first(L('left'), L('lmargin'), L('inner'), L('innermargin'), ml, all), right = first(L('right'), L('rmargin'), L('outer'), L('outermargin'), mr, all);
    let top = first(L('top'), L('tmargin'), mt, all), bottom = first(L('bottom'), L('bmargin'), mb, all);
    const scale = parseFloat(o.scale) || 0.7;
    let w = first(L('textwidth'), L('width'), total[0]), h = first(L('textheight'), L('height'), total[1]);
    if (typeof o.lines === 'string' && +o.lines) h = +o.lines * at.size[1];
    if (w == null && left != null && right == null) right = left; else if (w == null && left == null && right != null) left = right;
    if (w == null) w = left != null ? pw - left - right : (parseFloat(o.hscale) || scale) * pw;
    if (left == null) left = right != null ? pw - w - right : (pw - w) / 2;
    if (h == null) {
      if (top != null && bottom != null) h = ph - top - bottom;
      else if (top == null && bottom == null) h = (parseFloat(o.vscale) || scale) * ph;
      else { if (top == null) top = bottom * 2 / 3; else bottom = top * 3 / 2; h = ph - top - bottom; }
    }
    if (top == null) top = bottom != null ? ph - h - bottom : (ph - h) * 2 / 5;
    if (!(w > 60 && h > 60) || (whole && !Object.keys(o).length)) return;
    at.text = [w, h];
    at.at = [left, top];
    if (L('columnsep') != null) at.sep = L('columnsep');
    if (L('footskip') != null) at.foot = L('footskip');
    if (o.twocolumn) at.columns = 2;
  }

  // What \tiny … \Huge are, in points: as the class or the style defines them.
  const NAMES = ['tiny', 'scriptsize', 'footnotesize', 'small', 'normalsize', 'large', 'Large', 'LARGE', 'huge', 'Huge'];
  const SMALL9 = [6, 7, 9, 9, 10, 12, 14.4, 17.28, 20.74, 24.88], POINTS = {
    10: [5, 7, 8, 9, 10, 12, 14.4, 17.28, 20.74, 24.88], 11: [6, 8, 9, 10, 10.95, 12, 14.4, 17.28, 20.74, 24.88], 12: [6, 8, 10, 10.95, 12, 14.4, 17.28, 20.74, 24.88, 24.88],
    neurips: SMALL9, corl: SMALL9, iclr: SMALL9, colm: SMALL9, icml: SMALL9, aistats: SMALL9, acl: [6, 7, 9, 9, 10.95, 12, 14.4, 17.28, 20.74, 24.88],
    aaai: [6, 7, 9, 9, 10, 10.95, 12, 14.4, 17.28, 20.74], ijcai: [6, 7, 9, 9, 10, 10.95, 12, 14.4, 17.28, 20.74],
    ieee: [5, 7, 8, 9, 10, 12, 14, 17, 20, 24], ieeecs: [5.02, 7.03, 8.03, 9.03, 9.54, 11.04, 12.05, 14.05, 17.06, 20.08],
    acm: [5, 6, 7, 8, 9, 10, 10.95, 12, 14.4, 17.28], 'acm-10': [6, 7, 8, 9, 10, 10.95, 12, 14.4, 17.28, 20.74], icassp: [5, 7, 8, 9, 9, 12, 14.4, 17.28, 20.74, 24.88],
  };
  // { small: 0.9 … }: of the text's size.
  function sizesOf(source) {
    const pre = preamble(source), venue = venueOf(source), { options } = classOf(pre), at = venue && VENUES[venue], size = at ? at.size[0] : options.includes('12pt') ? 12 : options.includes('11pt') ? 11 : 10;
    const own = POINTS[venue === 'acm' && size > 9.5 ? 'acm-10' : /^ieee(?!cs)/.test(venue) ? 'ieee' : venue] || POINTS[Math.min(12, Math.round(size))] || POINTS[10];
    const all = Object.fromEntries(NAMES.map((n, i) => [n, +(own[i] / own[4]).toFixed(4)]));
    // Their \baselineskip, as a part of the size itself.
    const lead = own[2] === own[3] && own[0] === 6 ? [7 / 6, 8 / 7, 10 / 9, 10 / 9, 1.1] : /^ieee/.test(venue) ? [1.2, 8 / 7, 9 / 8, 10 / 9, 1.2] : venue === 'acm' ? [1.2, 7 / 6, 8 / 7, 1.25, 11 / 9] : size > 11.5 ? [7 / 6, 9.5 / 8, 1.2, 1.242, 1.21] : size > 10.5 ? [7 / 6, 9.5 / 8, 11 / 9, 1.2, 1.242] : [1.2, 8 / 7, 9.5 / 8, 11 / 9, 1.2];
    Object.defineProperty(all, 'lead', { value: (by) => { const i = own.findIndex(p => Math.abs(p / own[4] - by) < 0.001); return +(lead[i] || 1.2).toFixed(4); } });
    return all;
  }

  function pageSetup(source, options) {
    const pre = preamble(source), cls = classOf(pre), styles = stylesOf(pre), venue = venueOf(source);
    const has = (re) => styles.some(s => re.test(s.name));
    const zh = /^ctex/.test(cls.name) || has(/^ctex$/) || (options && options.zh);
    let at;
    if (venue) at = { columns: 1, skip: 0, sep: 10, ...VENUES[venue] };
    else {
      const o = cls.options.join(',');
      const n = /\b12pt\b/.test(o) ? 12 : /\b11pt\b/.test(o) ? 11 : 10;
      at = { ...article(n), font: 'cm', skip: 0, sep: 10, foot: 30, columns: cls.options.includes('twocolumn') ? 2 : 1, page: /letterpaper/.test(o) ? LETTER : A4 };
      const t = TEXT[n], [h, top] = at.page === A4 ? t.a4 : t.letter;
      const w = at.columns === 2 ? at.page[0] - 146 : t.w;
      at.text = [w, h];
      at.at = [(at.page[0] - w) / 2, top];
      if (at.columns === 2) Object.assign(at, { indent: n === 10 ? 10 : 11, list: [at.list[0], at.list[1], n === 10 ? 20 : 21.9], head: [42, at.head[1], at.head[2]], abs: [at.h1[0], at.h1[1], 'b', at.h1[4], ...at.size, 0, ''] });
      if (cls.name === 'elsarticle') Object.assign(at, { title: [17.28, 22, ''], numbers: '.' });
      if (/^ctex/.test(cls.name) && /\\section|\\begin/.test(source)) at.h1 = [at.h1[0], at.h1[1], 'bm', at.h1[3], at.h1[4]];
    }
    if (venue === 'acm' && !cls.options.some(o => /^(?:sigconf|sigplan|sigchi)$/.test(o))) Object.assign(at, { columns: 1, text: [395.8, 595.8], at: [109.2, 84], size: [10, 12] });
    // The class of 2025: \baselinestretch 0.95, the addresses as large as the names.
    if (venue === 'interspeech' && /^interspeech$/i.test(cls.name)) Object.assign(at, { size: [9, 10.45], title: [14.4, 16.6, 'b'], author: [12, 14, 'i'], affil: [12, 14.3, ''], head: [30.7, 26, 34], abs: [12, 14, 'bm', 17.4, 9, 10.45, 0, ''], after: 10.45, cap: [9, 9.9, 18, 'i', ''], bib: [8, 9, 10.5] });
    if (/\bonecolumn\b/.test(cls.options.join(','))) at.columns = 1;
    if (options && options.columns) at.columns = options.columns;
    if (venue === 'cvpr' && !styles.some(s => /^(?:cvpr|iccv|wacv|3dv)/i.test(s.name) && /pagenumbers|review/.test(s.options))) at.foot = 0;

    // ── What the document sets itself ──
    if (has(/^(?:times|mathptmx|newtxtext|txfonts|stix2?|tgtermes)$/)) at.font = 'times';
    else if (has(/^(?:mathpazo|palatino|newpxtext|pxfonts|tgpagella)$/)) at.font = 'palatino';
    else if (has(/^(?:libertine|libertinus|newlibertine)$/)) at.font = 'libertine';
    else if (has(/^(?:helvet|lmodern)$/) && !venue) at.font = 'cm';
    if (has(/^parskip$/)) Object.assign(at, { indent: 0, skip: at.size[1] / 2 });
    if (has(/^fullpage$/)) Object.assign(at, { text: at.page.map(v => v - 144.54), at: [72.27, 72.27] });
    const geo = styles.find(s => s.name === 'geometry');
    if (geo) geometry(at, [geo.options, at.page === LETTER ? '' : ''].filter(Boolean).join(','), !!venue);
    for (const m of pre.matchAll(/\\geometry\s*\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g)) geometry(at, m[1], !!venue);
    const width = at.text[0], dbl = [...(at.floats || [20, 12])]; // floats across both columns have lengths of their own
    const set = { dbltextfloatsep: v => { dbl[0] = v; }, dblfloatsep: v => { dbl[1] = v; }, textwidth: v => { if (v > 60) at.text = [v, at.text[1]]; }, textheight: v => { if (v > 60) at.text = [at.text[0], v]; }, columnsep: v => { at.sep = v; }, parindent: v => { at.indent = v; at.first = at.first && v; }, parskip: v => { at.skip = v; }, oddsidemargin: v => { at.at = [72.27 + v, at.at[1]]; at.side = true; },
      textfloatsep: v => { at.floats = [v, ...(at.floats || [20, 12, 12]).slice(1)]; }, floatsep: v => { const f = at.floats || [20, 12, 12]; at.floats = [f[0], v, f[2]]; }, intextsep: v => { at.floats = [...(at.floats || [20, 12, 12]).slice(0, 2), v]; },
      abovecaptionskip: v => { at.cap = [at.cap[0], at.cap[1], at.cap[2] - 10 + v, ...at.cap.slice(3)]; } };
    for (const m of pre.matchAll(/\\(?:setlength\s*\{?\s*\\([a-zA-Z]+)\s*\}?\s*\{([^{}]*)\}|(textwidth|textheight|columnsep|parindent|parskip|oddsidemargin)\s*=?\s*(-?[\d.]+\s*(?:pt|in|cm|mm|em|ex|pc)))/g)) {
      const v = set[m[1] || m[3]] && length(m[2] || m[4], at);
      if (v != null && set[m[1] || m[3]]) set[m[1] || m[3]](v);
    }
    if (at.text[0] !== width && !at.side && !geo) at.at = [Math.max(20, at.at[0] - (venue ? 0 : (at.text[0] - width) / 2)), at.at[1]];
    const own = /\\setlength\s*\{?\s*\\titlebox\s*\}?\s*\{?\s*([^{}\n]+)/.exec(pre.replace(/(^|[^\\])%[^\n]*/g, '$1')), box = BOXES[venue] && !(venue === 'uai' && has(/^uai/)) ? { ...BOXES[venue] } : null;
    if (box && own && length(own[1], at) > 0) box.high = length(own[1], at);
    const people = venue in AUTHORS ? AUTHORS[venue] : !venue ? AUTHORS[''] : {};
    let stretch = 1;
    for (const m of pre.matchAll(/\\(?:linespread|setstretch)\s*\{([\d.]+)\}|\\renewcommand\s*\{?\\baselinestretch\}?\s*\{([\d.]+)\}|\\(onehalfspacing|doublespacing)/g)) stretch = m[3] ? (m[3][0] === 'o' ? 1.25 : 1.667) : parseFloat(m[1] || m[2]) || 1;
    if (zh) { stretch *= /^ctex/.test(cls.name) || has(/^ctex$/) ? 1.3 : 1.15; at.indent = at.first = 2 * at.size[0]; }
    // \captionsetup and the options of the caption package.
    const capKeys = [...styles.filter(s => s.name === 'caption').map(s => s.options), ...[...pre.matchAll(/\\captionsetup\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)].map(m => m[1])].map(keysOf);
    let [cs, cl, cd, cstyle = '', cname = ''] = at.cap;
    if (has(/^eccv$/)) cd -= 3.5;
    // The caption package sets captions its own way, whatever the class does:
    // in the type of the text, 10pt from the picture.
    if (plainCaptions(venue, styles)) [cs, cl, cd, cstyle, cname] = [at.size[0], at.size[1], 10 + 0.7 * at.size[1], '', ''];
    for (const k of capKeys) {
      for (const s of ['small', 'footnotesize', 'scriptsize', 'normalsize', 'large']) if (k[s] === true) k.font = s;
      const { tiny, scriptsize, footnotesize, small, normalsize, large } = sizesOf(source), sizes = { tiny, scriptsize, footnotesize, small, normalsize, large }, f = String(k.font || '');
      for (const s in sizes) if (new RegExp(`\\b${s}\\b`).test(f)) { cs = at.size[0] * sizes[s]; cl = cs * 1.2; }
      const kind = (t) => (/\b(?:bf|bold|bfseries)\b/.test(t) ? 'b' : '') + (/\bit/.test(t) ? 'i' : '') + (/\bsc\b/.test(t) ? 'c' : '');
      if (kind(f)) cname = cstyle = kind(f);
      if (k.labelfont !== undefined) cname = kind(String(k.labelfont));
      if (k.textfont !== undefined) cstyle = kind(String(k.textfont));
      const skip = k.skip && length(k.skip, at);
      if (skip != null && skip !== undefined && k.skip) cd += skip - 10;
    }

    // ── To CSS ──
    const [size, line] = [at.size[0], at.size[1] * stretch];
    const px = (v) => `${+(v * PT).toFixed(3)}px`;
    // From one baseline to the next, less what the two lines take themselves.
    const gap = (d, a, b) => d - (a[1] + b[1]) / 2 - 0.335 * (b[0] - a[0]);
    const body = [size, line], plain = [size, at.size[1]];
    const wide = (d) => d * (0.5 + 0.5 * stretch);
    const family = fontAt(at.font, size);
    const font = (s, l, style = '') => `${/i/.test(style) ? 'italic' : 'normal'} ${/c/.test(style) ? 'small-caps' : 'normal'} ${/b/.test(style) ? 700 : 400} ${px(s)}/${+(l / s).toFixed(4)} ${fontAt(/s/.test(style) ? at.sans || 'cmss' : at.font, s)}`;
    const align = (style, other = 'left') => (/m/.test(style) ? 'center' : /l/.test(style) ? 'left' : other);
    const rows = at.tableSize || plain, tableGap = plainCaptions(venue, styles) ? cl + 10.1 : venue ? ABOVE[venue] + (has(/^eccv$/) ? 3.3 : 0) : at.cap[1] + 0.1 + (has(/^(?:sub)?caption$/) ? 10 : 0);
    const rules = at.rules || [0, 0, 0, 0], below = at.title[1] / 2 - 0.335 * at.title[0];
    const disp = (SETTING[venue] || {}).display || [size, size, 0, size < 10.5 ? 6 : 6.5];
    // Where the baseline is in a line of CSS, over its middle; what is left
    // under a last line; and from a float to the first baseline (\topskip).
    const mid = at.font === 'cm' && size < 10.5 ? 0.375 : at.font === 'palatino' && !at.sans ? 0.2 : 0.335;
    const under = (f) => f[1] / 2 - mid * f[0], over = (f) => f[1] / 2 + mid * f[0];
    const floats = at.floats || [20, 12, size > 11.5 ? 14 : 12], skip0 = (at.topskip || Math.round(size)) - over(body), floatText = floats[0] + skip0;
    const pack = has(/^(?:sub)?caption$/), eccv = has(/^eccv$/), strut = pack || eccv || STRUTS.test(venue), first = /^ieee/.test(venue) ? 3.3 : !pack && (!venue || FIRST.test(venue)) ? cd - cl : 0;
    // The white around theorems. amsthm: \topsep above, and \parskip below too.
    // LaTeX's own: a trivlist, with \partopsep and \parskip on both sides.
    // amsthm's proof is one with a \topsep of 6pt.
    const ams = venue === 'acm' || has(/^(?:amsthm|ntheorem|thmtools|newtxthm)$/) || /^ams(?:art|book|proc)$/.test(cls.name) || /\\theoremstyle(?![a-zA-Z])/.test(source) || (!/^(?:jmlr|llncs)$/.test(venue) && /\\begin\s*\{proof\}/.test(source));
    const [topsep, partop] = TOPSEP[venue] || (venue ? [4, 1] : size > 11.5 ? [10, 3] : size > 10.5 ? [9, 3] : [8, 2]), skips = at.skip || 0;
    const thm = {
      'thm-above': px(ams ? topsep : topsep + partop + skips), 'thm-below': px(topsep + (ams ? 0 : partop) + skips),
      'rem-above': px(ams ? topsep / 2 : topsep + partop + skips), 'rem-below': px(ams ? topsep / 2 + skips : topsep + partop + skips), 'proof-gap': px(6 + partop + skips),
    };
    const vars = {
      'font': font(size, line), 'family': family, 'sans': fontAt(at.sans || 'cmss', size), 'mono': fontAt(has(/^(?:inconsolata|zi4)$/) ? 'inconsolata' : at.mono || (at.font === 'times' && has(/^(?:times|courier|aaai\d*|ijcai\d*|icml\d*|cvpr|iccv|wacv|acl)$/) ? 'courier' : 'cmtt'), size), 'size': px(size), 'line': px(line),
      'indent': px(at.indent), 'first': px(at.first || 0), 'skip': px(at.skip || 0),
      'title-font': font(...at.title), 'title-align': /l/.test(at.title[2]) ? 'justify' : align(at.title[2], 'center'), 'title-case': /u/.test(at.title[2]) ? 'uppercase' : 'none',
      // TeX puts a big first line higher than CSS does: above the text's top.
      'title-top': px(Math.max(0, at.head[0] - (at.rules ? rules[0] + rules[2] : at.title[1] / 2 + 0.335 * at.title[0]))),
      'title-rise': px(venue === 'tmlr' ? Math.min(0, at.head[0] - at.title[1] / 2 - 0.335 * at.title[0]) : 0),
      'title-gap': px(at.rules ? at.head[1] - rules[3] - rules[1] - at.author[1] / 2 - 0.335 * at.author[0] : gap(at.head[1], at.title, at.author)),
      'author-font': font(...at.author.slice(0, 2), at.author[2].toLowerCase()), 'author-align': align(at.author[2], 'center'),
      'affil-font': font(...(at.affil ? at.affil : [at.author[0], at.author[1], at.author[2].replace(/B/, '').toLowerCase()])),
      'abs-gap': px(box ? (at.box || box.high + 11.4) - (at.box ? BOXES[venue].high : box.high) - at.abs[1] / 2 - 0.335 * at.abs[0] : gap(at.head[2], at.affil || at.author, at.abs)),
      'author-row': px(people.row || 0.6 * at.author[0]), 'author-side': people.side || align(at.author[2], 'center'), 'author-pad': px(people.pad || 0), 'author-between': px(people.between || (people.side ? 0 : 2 * at.author[0])),
      'title-box': px(box ? 0 : at.box ? at.box - at.abs[1] / 2 - 0.335 * at.abs[0] - gap(at.head[2], at.affil || at.author, at.abs) : 0),
      'abs-head': font(...at.abs.slice(0, 3)), 'abs-align': align(at.abs[2]), 'abs-case': /u/.test(at.abs[2]) ? 'uppercase' : 'none',
      'abs-font': font(at.abs[4], at.abs[5] * stretch, at.abs[7]), 'abs-inset': px(at.abs[6]), 'abs-below': px(/r/.test(at.abs[2]) ? 0 : gap(at.abs[3], at.abs, at.abs.slice(4))),
      'abs-after': px(Math.max(0, gap(at.after || AFTER[venue] || at.h1[3], at.abs.slice(4), at.h1))),
      'abs-first': px(/n/.test(at.abs[7] + at.abs[2]) ? at.indent : 0),
      'par-gap': px(Math.max(0, gap(wide(at.par[1]), body, body))), 'par-font': `${/i/.test(at.par[0]) ? 'italic' : 'normal'} normal ${/b/.test(at.par[0]) ? 700 : 400} 1em/1 ${family}`, 'par-indent': px(/n/.test(at.par[0]) ? at.indent : 0),
      'list-gap': px(Math.max(0, gap(at.list[0], plain, plain))), 'item-gap': px(Math.max(0, gap(at.list[1], plain, plain))), 'list-inset': px(at.list[2]), 'bullet': at.dash ? '"–"' : at.font === 'times' ? '"•"' : '"\u2219"',
      ...thm,
      // \u2219 in KaTeX_Main is the bullet of Computer Modern, which most fonts leave as it is.
      'bullet-font': at.font === 'times' || at.dash ? '"Times New Roman", "Nimbus Roman", serif' : 'KaTeX_Main, serif',
      'cap-font': font(cs, cl, cstyle), 'cap-label': font(cs, cl, cname), 'cap-gap': px(cd - over([cs, cl])), 'cap-low': px((strut ? 0.3 * cl : 0.2 * cs) - under([cs, cl])), 'cap-first': px(first + (strut ? 0.7 * cl : 0.69 * cs) - over([cs, cl])), 'cap-below': px(tableGap - under([cs, cl]) - 0.75 - 0.7 * rows[1]), 'row-low': px(mid * rows[0] - 0.2 * rows[1]), 'row': +(rows[1] / rows[0]).toFixed(4),
      'center': px(venue ? CENTER[venue] : size > 11.5 ? 13.5 : size > 10.5 ? 12.4 : 10), 'subcap-font': font(...(at.subcap || [cs, cl])),
      'bib-font': font(at.bib[0], at.bib[1]), 'bib-gap': px(Math.max(0, at.bib[2] - at.bib[1])),
      'note-font': font(...at.note), 'note-rule': NOTE_RULE[venue] === undefined ? '40%' : px(NOTE_RULE[venue]), 'float-text': px(floatText), 'float-low': px(floats[0]), 'float-gap': px(floats[1]), 'wide-text': px((at.columns === 2 ? dbl[0] : floats[0]) + skip0), 'wide-gap': px(at.columns === 2 ? dbl[1] : floats[1]), 'float-in': px(floats[2]),
      'table-font': at.tableSize ? font(...at.tableSize) : 'inherit', 'eq-gap': px(disp[0]), 'eq-below': px(disp[1]), 'eq-short': px(disp[2]), 'eq-short-below': px(disp[3]),
      'rule-top': px(rules[0]), 'rule-low': px(rules[1]), 'rule-up': px(Math.max(0, rules[2] - at.title[1] / 2 - 0.335 * at.title[0])), 'rule-down': px(Math.max(0, rules[3] - below)),
    };
    for (const [k, h] of [['h1', at.h1], ['h2', at.h2], ['h3', at.h3]]) {
      const run = /r/.test(h[2]);
      Object.assign(vars, {
        [k + '-font']: font(...h), [k + '-align']: align(h[2]), [k + '-case']: /u/.test(h[2]) ? 'uppercase' : 'none',
        [k + '-above']: px(Math.max(0, gap(wide(h[3]), body, h))), [k + '-below']: px(run ? 0 : gap(wide(h[4]), h, body)), [k + '-indent']: px(/n/.test(h[2]) ? at.indent : 0),
      });
    }
    // \IEEEraisesectionheading: above the columns, a line and a half over the text.
    const raised = venue === 'ieeecs' && /(?:^|[^\\])\\IEEEraisesectionheading\s*\{/m.test(String(source).replace(/(^|[^\\])%[^\n]*/g, '$1')) ? 21.8 + (at.h1[1] - line) / 2 : 0;
    const classes = [`latex-look-${venue || 'article'}`, at.columns === 2 && 'two', at.rules && 'title-rules', /r/.test(at.abs[2]) && 'abs-run', /r/.test(at.h3[2]) && 'h3-run', at.compact && 'lists-flush', plainCaptions(venue, styles) && 'captions-plain', venue === 'jmlr' && !plainCaptions(venue, styles) && 'captions-list', !ams && !/^(?:llncs|ieee)/.test(venue) && 'theorems-plain', people.side && 'authors-tables', people.points && 'authors-points', people.last && 'authors-last', box && 'title-boxed', plainUrls(venue, pre) && 'urls-plain'].filter(Boolean);
    // ── For breaking paragraphs into lines ──
    const micro = styles.filter(s => s.name === 'microtype');
    const tex = {
      size: size * PT, pretolerance: 100, exhyphen: 50, line: 10, rel: 500, bin: 700,
      ...TEX, ...(venue || at.columns === 2 ? {} : { tolerance: 200, emergency: 0 }), ...SETTING[venue],
    };
    if (micro.length) tex.micro = !micro.some(m => /(?:expansion|protrusion|activate)\s*=\s*(?:false|\{?none)|\b(?:draft|disable)\b/.test(m.options));
    // \frenchspacing: no wider space after a full stop.
    tex.french = /^(?:llncs|ieee\w*|acm|uai)$/.test(venue) ? !/\\nonfrenchspacing/.test(pre) : /\\frenchspacing(?![a-zA-Z])/.test(pre);
    // \allowdisplaybreaks[1…4]: what it costs to end a page between two rows of
    // a formula (amsmath's \@getpen); without it none does.
    const between = /\\allowdisplaybreaks(?![a-zA-Z])\s*(?:\[\s*([0-4])\s*\])?/.exec(hx.mask(source));
    if (between) tex.rows = [10000, 9999, 6999, 2999, 0][between[1] === undefined ? 4 : between[1]];
    if (/\\sloppy(?![a-zA-Z])/.test(pre)) Object.assign(tex, { tolerance: 9999, emergency: 3 });
    for (const [re, k] of [[/\\tolerance\s*=?\s*(\d+)/, 'tolerance'], [/\\hyphenpenalty\s*=?\s*(\d+)/, 'hyphen'], [/\\exhyphenpenalty\s*=?\s*(\d+)/, 'exhyphen'], [/\\widowpenalty\s*=?\s*(\d+)/, 'widow'], [/\\clubpenalty\s*=?\s*(\d+)/, 'club']]) { const m = re.exec(pre); if (m) tex[k] = +m[1]; }
    const es = /\\(?:emergencystretch\s*=?|setlength\s*\{?\\emergencystretch\}?)\s*\{?\s*([\d.]+\s*[a-z]+)/.exec(pre);
    tex.emergency = (es ? length(es[1], at) : tex.emergency * size) * PT;
    tex.lineskip *= PT;
    tex.lineHeight = line * PT;
    tex.display = disp.map(v => v * PT);
    // What that white gives, [stretch, shrink]: above, after a short line, below, below that.
    const IEEEQ = [[3, 1], [3, 0], [3, 1], [3, 1]], give = /^ieee/.test(venue) ? IEEEQ : venue === 'acm' ? [[1.3, 1.3], [0, 0], [1.3, 1.3], [0.6, 0.6]] : size < 9.5 ? [[3, 4], [2, 0], [3, 4], [2, 2]]
      : size < 10.5 || disp[0] === 7 ? [[2, 5], [3, 0], [2, 5], [3, 3]] : [[3, size > 11.5 ? 7 : 6], [3, 0], [3, size > 11.5 ? 7 : 6], [3.5, 3]];
    tex.eq = give.map(g => g.map(v => v * PT));
    const ex = at.size[0] * 0.43, normal = [[ex, ex * 0.2], [ex * 0.2, 0], [ex, ex * 0.2], [ex * 0.2, 0], [ex, ex * 0.2], [ex * 0.2, 0], [ex, ex * 0.2], [at.size[0] > 11.5 ? 4 : at.size[0] > 10.5 ? 3 : 2, 4], [4, 2]];
    const scaled = (l) => l.map(g => g.map(v => v * PT));
    Object.assign(tex, {
      heads: scaled(GLUE[venue] || normal), parskip: at.skip ? 0 : (venue === 'acm' ? 0 : 1) * PT,
      // \flushbottom: all columns end at the same height.
      flush: at.columns === 2 || (!!venue && venue !== 'interspeech') ? !/\\raggedbottom/.test(pre) : /\\flushbottom/.test(pre) || cls.options.includes('twoside') || /^book$/.test(cls.name),
    });
    const frac = [...(FLOATS[venue] || [0.7, 0.3, 0.2, 0.5, 0.7, 2, 3, 2, 1])];
    ['topfraction', 'bottomfraction', 'textfraction', 'floatpagefraction', 'dbltopfraction'].forEach((k, i) => { const m = new RegExp('\\\\' + k + '\\}?\\s*\\{\\s*([\\d.]+)').exec(pre); if (m) frac[i] = +m[1]; });
    [['topnumber', 5], ['totalnumber', 6], ['dbltopnumber', 7], ['bottomnumber', 8]].forEach(([k, i]) => { const m = new RegExp('\\\\setcounter\\s*\\{' + k + '\\}\\s*\\{(\\d+)').exec(pre); if (m) frac[i] = +m[1]; });

    const face = (v) => /^(\S+) \S+ (\S+) \S+ ("[^"]+")/.exec(v);
    const fonts = [...new Set(Object.values(vars).map(face).filter(Boolean).map(m => `${m[1]} ${m[2]} 10px ${m[3]}`)
      .concat(['italic 400', 'normal 700', 'normal 400'].map(k => `${k} 10px ${family.split(',')[0]}`)))];
    const run = hx.runningOf(source, { venue, pre, options: cls.options, styles, zh: !!zh, at, style: options && options.style });
    const running = { ...run, y: run.y * PT, rule: run.rule && run.rule.map(v => v * PT), font: run.sans ? font(run.font[0], run.font[1], '').replace(/"[^]*$/, fontAt(run.sans, run.font[0])) : font(...run.font), low: run.low && { ...run.low, extra: run.low.extra * PT } };
    return {
      name: venue || 'article', columns: at.columns, running, zh: !!zh, tex, fonts,
      width: at.page[0] * PT, height: at.page[1] * PT,
      left: at.at[0] * PT, top: at.at[1] * PT, textWidth: at.text[0] * PT, textHeight: at.text[1] * PT,
      columnSep: at.sep * PT, columnWidth: (at.columns === 2 ? (at.text[0] - at.sep) / 2 : at.text[0]) * PT,
      foot: at.foot * PT, numbered: at.foot > 0 && !/\\pagestyle\s*\{empty\}/.test(pre),
      floatText: floatText * PT, floatLow: floats[0] * PT, floatGap: floats[1] * PT,
      topFraction: frac[0], floats: frac,
      titleBox: box && {
        high: box.high * PT, top: [0, 0, (box.top || 0) * PT], grows: box.grows, end: box.end.map((v, i) => (i === 1 ? v : v * PT)),
        ...Object.fromEntries([['author', at.title, at.author], ['and', at.author, at.author], ['affil', at.affil || at.author, at.affil || at.author], ['mail', at.affil || at.author, at.affil || at.author]].map(([k, a, b]) => [k, [gap(box[k][0], a, b) * PT, box[k][1], box[k][2] * PT]])),
      },
      title: /^ieee/.test(venue) && at.columns === 2 ? { line: line * PT, norm: (/journal|cs/.test(venue) ? 2.5 : 1) * line * PT, least: (/journal|cs/.test(venue) ? 2 : 0.75) * line * PT, topskip: at.topskip * PT, skip: 5.4 * PT, raised: raised * PT, first: (at.topskip - over(raised ? body : venue === 'ieeecs' ? at.h1 : at.abs)) * PT } : null,
      classes, vars: Object.fromEntries(Object.entries(vars).map(([k, v]) => ['--pg-' + k, v])),
    };
  }

  // ── What a class prints in place of LaTeX's own words and numbers ──
  // number: how the number of a heading is written in front of it.
  const dot = (n) => n + '.';
  const DIALECT = {
    cvpr: { number: dot, captions: { '': { sep: '.' } }, cref: { section: ['Sec.', 'Secs.'], table: ['Tab.', 'Tabs.'], figure: ['Fig.', 'Figs.'], equation: ['Eq.', 'Eqs.'] }, Cref: { section: ['Section', 'Sections'], table: ['Table', 'Tables'], figure: ['Figure', 'Figures'], equation: ['Equation', 'Equations'] } },
    icml: { number: dot, captions: { '': { sep: '.' } } },
    ieee: { captions: { figure: { name: 'Fig.', sep: '.' }, table: { name: 'TABLE', sep: '' } }, depth: 4 },
    llncs: { captions: { figure: { name: 'Fig.', sep: '.' }, table: { sep: '.' } }, depth: 2 },
    interspeech: { number: dot }, icassp: { number: dot, captions: { figure: { name: 'Fig.', sep: '.' }, table: { sep: '.' } } },
    ijcai: { depth: 2 }, aaai: { depth: 0 },
  };
  DIALECT.ieeecs = DIALECT.ieee;
  DIALECT.ieee = DIALECT.ieeejournal = DIALECT.ieeeconf = {
    ...DIALECT.ieee,
    formats: { section: '\\Roman{section}', subsection: '\\thesection-\\Alph{subsection}', subsubsection: '\\thesubsection\\arabic{subsubsection}', table: '\\Roman{table}' },
    number: (n, kind, count) => (kind === 'section' ? `${n}.` : kind === 'subsection' ? `${String.fromCharCode(64 + ((count - 1) % 26) + 1)}.` : kind === 'subsubsection' ? `${count})` : n),
  };
  const MEASURED = /^(?:|cvpr|acl|acm|uai|interspeech|aaai|ijcai)$/; // these load it themselves, or are measured with it
  // \url is set in typewriter, unless \urlstyle or the class says otherwise.
  const plainUrls = (venue, pre) => {
    const own = [...pre.matchAll(/\\urlstyle\s*\{(\w+)\}|\\UrlFont\}?\s*\{(?:[^{}]|\{[^{}]*\})*?\\(rm|sf)/g)].pop();
    return own ? (own[1] || own[2]) !== 'tt' : /^(?:aaai|acm|corl|ijcai)$/.test(venue);
  };
  const plainCaptions = (venue, styles) => !MEASURED.test(venue) && styles.some(s => /^(?:sub)?caption$/.test(s.name) && !/caption\s*=\s*false|compatibility\s*=\s*true/.test(s.options)) && !styles.some(s => s.name === 'eccv');
  function dialectOf(source) {
    const from = hx.printing || source, venue = venueOf(from), own = DIALECT[venue] || {}, styles = stylesOf(preamble(from));
    if (!own.captions || !(styles.some(s => s.name === 'eccv') || plainCaptions(venue, styles))) return own;
    return { ...own, captions: Object.fromEntries(Object.entries(own.captions).map(([k, v]) => [k, { ...v, sep: ':' }])) };
  }

  // How a document cites, by the packages, class and style it loads:
  //   mode   'numbers', 'authoryear' (natbib), 'named' (IJCAI), or '' when
  //          nothing says so and the bibliography itself has to
  //   open, close, sep, aysep, yysep   natbib's punctuation
  //   sort, compress, apart            how several numbers are set
  //   short  \cite means \citep
  const NAT = { neurips: {}, iclr: {}, icml: {}, tmlr: {}, colm: {}, jmlr: {}, acl: { short: true }, aaai: { short: true, aysep: '' }, corl: { mode: 'numbers' }, cvpr: { mode: 'numbers', sort: true, compress: true }, acm: { mode: 'numbers', sort: true, compress: true, yysep: ',' } };
  function citeStyle(source) {
    const pre = preamble(source), venue = venueOf(source), cls = classOf(pre), styles = stylesOf(pre), has = (n) => styles.find(s => s.name === n);
    const how = { mode: '', open: '(', close: ')', sep: ';', aysep: ',', yysep: ',', sort: false, compress: false, apart: /^(?:IEEEtran|ieeeconf)$/i.test(cls.name) || !!has('spconf'), short: false, nat: false };
    if (venue === 'ijcai' || has('named')) return { ...how, mode: 'named', open: '[', close: ']', short: true };
    const bl = has('biblatex');
    if (bl) return { ...how, mode: /style\s*=\s*(?:authoryear|apa|chicago|mla|bath|ext-authoryear)/.test(bl.options) ? 'authoryear' : 'numbers', apart: /style\s*=\s*ieee/.test(bl.options), nat: true, sort: /sortcites/.test(bl.options), open: /style\s*=\s*(?:authoryear|apa)/.test(bl.options) ? '(' : '[', close: /style\s*=\s*(?:authoryear|apa)/.test(bl.options) ? ')' : ']' };
    const own = NAT[venue] && !styles.some(s => /nonatbib/.test(s.options)), loaded = has('natbib');
    const passed = [...pre.matchAll(/\\PassOptionsToPackage\s*\{([^{}]*)\}\s*\{natbib\}/g)].map(m => m[1]).join(',');
    if (!own && !loaded) {
      const cite = !!has('cite') || venue === 'llncs', opt = has('cite') ? has('cite').options : '';
      return { ...how, open: '[', close: ']', mode: venue || cite ? 'numbers' : '', sort: cite && !/nosort/.test(opt), compress: cite && !/nocompress/.test(opt) };
    }
    Object.assign(how, { mode: 'authoryear', nat: true }, own ? NAT[venue] : null);
    if (how.mode === 'numbers') Object.assign(how, { open: '[', close: ']', sep: ',' });
    const options = (text) => {
      for (const o of text.split(/,(?![^{}]*\})/).map(x => x.trim())) {
        const v = /^(open|close|citesep|aysep|yysep)\s*=\s*\{?([^{}]*)\}?$/.exec(o);
        if (v) how[v[1] === 'citesep' ? 'sep' : v[1]] = v[2].trim();
        else if (/^(?:numbers|super)$/.test(o)) Object.assign(how, { mode: 'numbers', ...(how.set ? null : { open: '[', close: ']', sep: ',' }) });
        else if (o === 'authoryear') { if (how.mode !== 'authoryear') Object.assign(how, { mode: 'authoryear', sep: ';', open: '(', close: ')' }); }
        else if (o === 'round') Object.assign(how, { open: '(', close: ')', set: true });
        else if (o === 'square') Object.assign(how, { open: '[', close: ']', set: true });
        else if (o === 'comma') how.sep = ','; else if (o === 'semicolon' || o === 'colon') how.sep = ';';
        else if (o === 'sort') how.sort = true; else if (/^sort&compress$/.test(o)) how.sort = how.compress = true; else if (o === 'compress') how.compress = true;
      }
    };
    options(passed);
    if (loaded) options(loaded.options);
    for (const m of pre.matchAll(/\\setcitestyle\s*\{((?:[^{}]|\{[^{}]*\})*)\}|\\(?:bibpunct|setcitepunct)\s*(?:\[[^\]]*\])?\s*\{([^{}]*)\}\s*\{([^{}]*)\}\s*\{([^{}]*)\}\s*\{([^{}]*)\}\s*\{([^{}]*)\}\s*\{([^{}]*)\}|\\citestyle\s*\{(\w+)\}/g)) {
      if (m[1] !== undefined) options(m[1]);
      else if (m[8]) { if (/authoryear|nature|agsm|plainnat/.test(m[8])) options(/authoryear/.test(m[8]) ? 'authoryear' : ''); } else Object.assign(how, { open: m[2], close: m[3], sep: m[4], mode: /[ns]/.test(m[5]) ? 'numbers' : 'authoryear', aysep: m[6], yysep: m[7] });
    }
    // \let\cite\citep
    const alias = /\\(?:let\s*\\cite\s*=?\s*|renewcommand\s*\*?\s*\{?\\cite\}?\s*\{\s*)\\cite(p|t|alp)(?![a-z])/.exec(pre);
    if (alias) how.short = alias[1] !== 't';
    delete how.set;
    return how;
  }
  // Of those bibliography styles the entries have no author-year label, and
  // natbib falls back to numbers.
  const LABELLED = /nat|IEEEtranN|apalike|iclr|icml|aaai|acl|colm|tmlr|jmlr|harv|apa|named|chicago|agsm|neurips|ACM-Reference|ims|spbasic|sn-/i;
  const numbersOnly = (style) => !!style && !LABELLED.test(style);

  // \setlist[itemize,1]{nosep, …} of enumitem: [{ names, keys }].
  let asked, lists = [];
  function listSettings(source) {
    if (source === asked) return lists;
    asked = source;
    lists = [...preamble(source).matchAll(/\\set(list|itemize|enumerate|description)\*?\s*(?:\[([^\]]*)\])?\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)]
      .map(m => ({ names: [...(m[1] === 'list' ? [] : [m[1]]), ...(m[2] || '').split(',').map(n => n.trim()).filter(Boolean)], keys: m[3] }));
    return lists;
  }

  Object.assign(hx, { sizesOf, venueOf, pageSetup, dialectOf, listSettings, citeStyle, numbersOnly });
})();
