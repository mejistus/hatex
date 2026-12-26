// The core: LaTeX in, HTML out, with nothing around it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import HaTeX, { toHTML } from '../dist/hatex.core.mjs';
import Whole, { open, pack } from '../dist/hatex.mjs';

const katex = createRequire(import.meta.url)('katex');
HaTeX.use({ katex });
const text = (html) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const FILES = {
  'main.tex': '\\documentclass{article}\\graphicspath{{fig/}}\\usepackage{own}\n\\begin{document}\n\\input{sec/a}\n\nSee \\cite{k} and \\me.\n\\includegraphics{Plot}\n\\begin{tikzpicture}\\draw (0,0)--(1,1);\\end{tikzpicture}\n\\input{gone}\n\\bibliography{r}\n\\end{document}\n',
  'sec/a.tex': 'Inside $x^2$.',
  'own.sty': '\\newcommand{\\me}{My Name}',
  'r.bib': '@article{k, title={A Title}, author={B, C}, year={2020}}',
  'fig/plot.png': new Uint8Array([1]),
};

test('the same source gives the same HTML, in the core and in the whole library', () => {
  const src = '\\section{A}\\label{a}\nSee \\ref{a}, $x$.';
  assert.equal(toHTML(src), toHTML(src));
  assert.equal(toHTML(src), Whole.toHTML(src));
  assert.equal(Whole.parse, Whole.toHTML);
  const ids = (o) => /id="(tex[^"]*)"/.exec(toHTML(src, o))[1];
  assert.notEqual(ids({ idPrefix: 'left' }), ids({ idPrefix: 'right' }));
  assert.equal(toHTML(null), '');
});

test('files are handed in, and what is missing is left out', () => {
  const left = [];
  const html = toHTML(null, { files: FILES, sizes: { 'fig/plot.png': [30, 20] }, figure: (name) => `blob:${name}`, onError: (what) => left.push(what) });
  assert.match(text(html), /Inside/);
  assert.match(text(html), /My Name/);
  assert.match(text(html), /A Title/i);
  assert.match(html, /src="blob:fig\/plot\.png" width="30" height="20"/);
  assert.deepEqual(left, ['gone.tex']);
  assert.equal(toHTML('main.tex', { files: new Map(Object.entries(FILES)), onError() {} }), toHTML(null, { files: FILES, onError() {} }));
  assert.throws(() => toHTML(null, { files: { 'a.png': new Uint8Array(1) } }), { code: 'no-source' });
});

test('a saved TikZ picture goes in', () => {
  const hash = /data-tikz-hash="(\w+)"/.exec(toHTML(null, { files: FILES, onError() {} }))[1];
  assert.match(toHTML(null, { files: { ...FILES, [`tikz/${hash}.svg`]: '<svg id="pic"></svg>' }, onError() {} }), /<svg id="pic">/);
});

test('a zip renders through the core', async () => {
  const paper = await open((await pack(FILES)).bytes, { onError() {} });
  const files = {};
  for (const n of await paper.files()) if (paper.text(n) !== null) files[n] = paper.text(n);
  const words = (h) => text(h);
  assert.equal(words(paper.html()), words(toHTML(null, { files, onError() {} })));
});
