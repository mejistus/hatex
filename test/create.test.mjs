// npm install && npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import HaTeX, { create } from '../dist/hatex.mjs';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const BIB = '@article{ho2020, author = {Ho, Jonathan}, title = {Denoising Diffusion}, year = 2020}';

function folder(files) {
  const dir = mkdtempSync(join(tmpdir(), 'hatex-'));
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(join(dir, name, '..'), { recursive: true });
    writeFileSync(join(dir, name), content);
  }
  return dir;
}
function paperOf(files, options) {
  const problems = [];
  const workdir = folder(files);
  const paper = create({ workdir, onError: (what) => problems.push(what), ...options });
  return { paper, problems, workdir };
}

test('create, read, parse: images, \\input and .bib come from the workdir', async () => {
  const { paper, problems } = paperOf({
    'demo.tex': '\\documentclass{article}\n\\input{macros}\n\\begin{document}\nOne \\cite{ho2020}.\n\\input{sec/intro}\n\\includegraphics{fig/a.png}\n\\bibliography{refs}\n\\end{document}\n',
    'macros.tex': '\\newcommand{\\who}{World}\n',
    'sec/intro.tex': '\\section{Intro}\nHello \\who{} and $x^2$. % the end',
    'fig/a.png': PNG,
    'refs.bib': BIB,
  });
  const html = await paper.parse(await paper.read('demo.tex'));
  assert.match(html, /Hello World/);
  assert.match(html, /Intro/);
  assert.match(html, /src="data:image\/png;base64,/);
  assert.match(html, /Denoising Diffusion/i);
  assert.match(html, /class="katex"/);
  assert.deepEqual(problems, []);
  const strip = (s) => s.replace(/tex[a-z0-9]{6}/g, 'ID');
  assert.equal(strip(await paper.parse('demo.tex')), strip(html), 'a file name does the same');
});

test('a string is the workdir', async () => {
  const dir = folder({ 'a.tex': 'From a file.' });
  assert.match(await HaTeX.create(dir).parse('\\input a'), /From a file/);
});

test('missing files are reported and left out', async () => {
  const { paper, problems } = paperOf({});
  const html = await paper.parse('Before \\input{gone} after. \\includegraphics{no.png}\n\\bibliography{none}');
  assert.match(html, /Before\s+after/);
  assert.equal(problems.length, 3);
  await assert.rejects(paper.read('gone.tex'), /can't read gone\.tex/);
  await assert.rejects(paper.parse('gone.tex'), /can't read gone\.tex/);
});

test('\\input in comments, verbatim and macro definitions is left alone; cycles end', async () => {
  const { paper, problems } = paperOf({ 'a.tex': 'AAA \\input{b}', 'b.tex': 'BBB \\input{a}', 'c.tex': 'CCC\n\\endinput\nDDD' });
  const html = await paper.parse('% \\input{x}\n\\newcommand{\\sec}[1]{\\input{#1}}\n\\begin{verbatim}\n\\input{y}\n\\end{verbatim}\n\\input{a} \\input{c}');
  assert.match(html, /AAA BBB/);
  assert.match(html, /CCC/);
  assert.doesNotMatch(html, /DDD/);
  assert.match(html, /\\input\{y\}/);
  assert.deepEqual(problems, ['a.tex']);
});

test('the .bbl next to the paper is used when there is no .bib', async () => {
  const { paper, problems } = paperOf({
    'main.tex': 'See \\cite{k}.\n\\bibliography{refs}',
    'main.bbl': '\\begin{thebibliography}{1}\n\\bibitem{k} From the bbl.\n\\end{thebibliography}',
    'other.bib': BIB,
  });
  assert.match(await paper.parse('main.tex'), /From the bbl/);
  assert.deepEqual(problems, []);
  assert.match(await paper.parse('See \\cite{ho2020}. \\bibliography{refs}', { bib: 'other.bib' }), /Denoising/);
});

test('lint names the file and the line', async () => {
  const { paper } = paperOf({
    'main.tex': 'One.\n\\input{part}\nSee \\ref{nowhere}.',
    'part.tex': 'Two.\n\nSee \\ref{lost}.\n',
  });
  const at = (await paper.lint('main.tex')).map(p => `${p.file}:${p.line}`);
  assert.deepEqual(at, ['part.tex:3', 'main.tex:3']);
});

test('a custom read gets paths as written', async () => {
  const asked = [];
  const paper = create({ workdir: 'nowhere', read: (p) => { asked.push(p); return p === 'x.tex' ? 'From read.' : PNG; } });
  const html = await paper.parse('\\input{x} \\includegraphics{i.png}');
  assert.match(html, /From read/);
  assert.match(html, /data:image\/png/);
  assert.deepEqual(asked, ['x.tex', 'i.png']);
});

test('standalone puts everything in one file', async () => {
  const { paper, problems } = paperOf({ 'm.tex': '\\title{T}\n\\input{p}', 'p.tex': '$x$ \\includegraphics{i.png}', 'i.png': PNG });
  const html = await paper.standalone('m.tex');
  assert.match(html, /^<!doctype html>/);
  assert.match(html, /<title>T<\/title>/);
  assert.match(html, /data:image\/png/);
  assert.match(html, /font\/woff2/);
  assert.deepEqual(problems, []);
});

test('the direct functions still work, and nothing but HaTeX is global', () => {
  assert.match(HaTeX.parse('\\section{A}'), /A/);
  for (const name of ['parseLatex', 'hatexExtend', 'lintSource', 'referencedImages', 'Bib', 'hatexEmbed', 'TIKZ_NN_PREAMBLE']) {
    assert.equal(globalThis[name], undefined, name);
  }
});
