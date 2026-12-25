// Which papers are two-column, and widths that must fit one line.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toHTML } from '../dist/hatex.core.mjs';

const doc = (head, body = 'Text.') => `${head}\n\\begin{document}\n${body}\n\\end{document}\n`;
const two = (src, o) => /hatex-twocolumn/.test(toHTML(src, { onError() {}, ...o }));

test('two-column classes, by name or by what the class file says', () => {
  for (const c of ['[conference]{ieeeconf}', '{Interspeech}', '[accepted]{uai2025}', '{IEEEtran}']) assert.ok(two(doc(`\\documentclass${c}`)), c);
  for (const c of ['[onecolumn]{ieeeconf}', '{article}', '[runningheads]{llncs}']) assert.ok(!two(doc(`\\documentclass${c}`)), c);
  const files = { 'main.tex': doc('\\documentclass{own}'), 'own.cls': '\\LoadClass[twocolumn,10pt]{article}' };
  assert.ok(two(null, { files }));
  assert.ok(!two(null, { files: { ...files, 'own.cls': '% \\LoadClass[twocolumn]{article}\n\\LoadClass{article}' } }));
});

test('\\textwidth in a one-column float is two columns wide', () => {
  const fig = '\\begin{figure}\n\\includegraphics[width=0.24\\textwidth]{a}\n\\begin{minipage}{0.2\\textwidth}\\includegraphics[width=0.5\\textwidth]{b}\\end{minipage}\n\\end{figure}\n\\begin{figure*}\\includegraphics[width=0.3\\textwidth]{c}\\end{figure*}';
  const widths = (cls) => [...toHTML(doc(cls, fig)).matchAll(/width:([\d.]+)%/g)].map(m => +m[1]);
  assert.deepEqual(widths('\\documentclass[twocolumn]{article}'), [49.7, 41.4, 50, 30]);
  assert.deepEqual(widths('\\documentclass{article}'), [24, 20, 50, 30]);
});

test('widths are never rounded up', () => {
  assert.match(toHTML('\\includegraphics[width=0.335\\linewidth]{a}'), /width:33\.5%/);
  assert.match(toHTML('\\includegraphics[height=0.2\\textheight]{a}'), /height:1\.8in/);
});
