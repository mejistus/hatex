// Everyday LaTeX, one small source at a time (cases.mjs), and what several
// of them do together.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import HaTeX, { toHTML } from '../dist/hatex.core.mjs';
import cases from './cases.mjs';

HaTeX.use({ katex: createRequire(import.meta.url)('katex') });
const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', emsp: ' ', ensp: ' ', thinsp: ' ' };
const textOf = (html) => html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '')
  .replace(/<(?:br|\/p|\/li|\/t[dhr]|\/h\d|\/d[dt]|\/div|\/figcaption|\/figure|\/pre)[^>]*>/g, ' ').replace(/<[^>]+>/g, '')
  .replace(/&(\w+);/g, (m, e) => ENTITY[e] ?? m).replace(/\u200b/g, '').replace(/[\s\u00a0\u2002\u2003\u2009]+/g, ' ').trim();
const quiet = (fn) => { const warn = console.warn; console.warn = () => {}; try { return fn(); } finally { console.warn = warn; } };

for (const group of new Set(cases.map(c => c[0]))) {
  test(`everyday LaTeX: ${group}`, () => {
    for (const [, source, want, html, not] of cases.filter(c => c[0] === group)) {
      const got = quiet(() => toHTML(source, { onError() {} })), text = textOf(got);
      if (want) assert.match(text, want, source);
      if (html) assert.match(got, html, source);
      if (not) assert.doesNotMatch(text, not, source);
      assert.doesNotMatch(got, /katex-error|#cc0000/, `KaTeX does not take: ${source}`);
    }
  });
}

test('the rule under a table runs below a cell that spans the last rows', () => {
  const got = toHTML('\\begin{tabular}{lcc}\\toprule A&B&C\\\\\\midrule\n\\multirow{3}{*}{x}&\\multirow{3}{*}{y}&1\\\\ &&2\\\\ &&3\\\\\n\\bottomrule\\end{tabular}');
  assert.equal((got.match(/<td rowspan="3" class="rule-bottom rule-heavy[^"]*"/g) || []).length, 2);
  assert.match(got, /<tr class="rule-bottom rule-heavy"/);
});

test('a comment takes the end of its line along; a line of its own leaves nothing', () => {
  assert.match(textOf(toHTML('wo% note\n  rd\n% gone\nnext')), /^word next$/);
  assert.equal((toHTML('one\n\\setlength{\\parskip}{1em}\ntwo\n\\iffalse\nx\n\\fi\nthree').match(/<p/g) || []).length, 1);
  assert.equal((toHTML('one\n\ntwo').match(/<p/g) || []).length, 2);
});

test('a number set in a figure, or a name in an environment, ends with it', () => {
  const text = textOf(toHTML('\\begin{figure}\\renewcommand\\thefigure{X}\\caption{a}\\end{figure}\\begin{figure}\\caption{b}\\end{figure}'));
  assert.match(text, /Figure X: a Figure 2: b/);
});

test('pageSetup: the page of the class, and what the document changes', () => {
  const at = (s) => HaTeX.pageSetup(s), near = (a, b) => assert.ok(Math.abs(a - b) < 0.6, `${a} is not ${b}`), PT = 96 / 72.27;
  const cvpr = at('\\documentclass[10pt,twocolumn,letterpaper]{article}\\usepackage{cvpr}');
  assert.equal(cvpr.name, 'cvpr');
  assert.equal(cvpr.columns, 2);
  near(cvpr.width, 816);
  near(cvpr.columnWidth, 237.13 * PT);
  const own = at('\\documentclass{article}\\usepackage[letterpaper,margin=1in]{geometry}');
  near(own.left, 96);
  near(own.textWidth, 624);
  assert.equal(at('\\documentclass[conference]{IEEEtran}').name, 'ieee');
  assert.equal(at('').columns, 1);
});
