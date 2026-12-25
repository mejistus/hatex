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

test('\\twocolumn[…] spans both columns, with its picture numbered', () => {
  const body = '\\twocolumn[{\\maketitle\n\\begin{center}\n\\captionsetup{type=figure}\n\\includegraphics[width=1.\\linewidth]{head}\n\\caption{Over}\\label{fig:a}\n\\end{center}\n}]\n\\section{S}\nSee \\ref{fig:a}, \\ref{fig:b}.\n\\begin{figure}\\includegraphics{b}\\caption{Next}\\label{fig:b}\\end{figure}';
  const html = toHTML(doc('\\documentclass[twocolumn]{article}\n\\title{T}', body));
  const span = html.slice(html.indexOf('<div class="hatex-span">'), html.indexOf('<h2'));
  assert.match(span, /hatex-titleblock[\s\S]*src="head"[\s\S]*Figure 1:[\s\S]*Over/);
  assert.match(html, /See <a[^>]*>1<\/a>, <a[^>]*>2<\/a>/);
  assert.match(html, /Figure 2:<\/span> Next/);
  const recipe = toHTML(doc('\\documentclass[twocolumn]{article}\n\\title{T}', body.replace('\\maketitle', '\\renewcommand\\twocolumn[1][]{#1}\n\\maketitle')));
  assert.doesNotMatch(recipe, /#1|\[\]/);
  const acm = toHTML(doc('\\documentclass[sigconf]{acmart}\n\\title{T}', '\\begin{teaserfigure}\\includegraphics{t}\\caption{C}\\end{teaserfigure}\n\\maketitle\nText.'));
  assert.match(acm, /<div class="hatex-span">\s*<figure[\s\S]*src="t"/);
  const hook = toHTML(doc('\\documentclass[twocolumn]{article}\n\\title{T}\n\\apptocmd{\\@maketitle}{\\centering\\includegraphics{h}\\captionof{figure}{C}}{}{}', '\\maketitle\nText.'));
  assert.match(hook, /<div class="hatex-span">\s*<figure[\s\S]*src="h"[\s\S]*Figure 1:/);
});
