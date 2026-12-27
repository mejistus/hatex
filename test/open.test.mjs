// A paper in one file, and what happens when something is missing or broken.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import HaTeX, { create, open, pack } from '../dist/hatex.mjs';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const FILES = {
  'main.tex': '% ---\n% title: A Title\n% date: 2026-01-02\n% ---\nOne $x$ \\input{sec/a}\n\\includegraphics{assets/i.png}\n',
  'sec/a.tex': 'inside',
  'assets/i.png': PNG,
};
const quiet = (list = []) => ({ onError: (what, error) => list.push(`${what}: ${error.message}`), problems: list });
const text = (html) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

function tar(files) {
  const blocks = [];
  for (const [name, content] of Object.entries(files)) {
    const body = Buffer.from(content), h = Buffer.alloc(512);
    h.write(name, 0); h.write('0000644\0', 100); h.write(body.length.toString(8).padStart(11, '0') + '\0', 124);
    h.write('        ', 148); h.write('0', 156); h.write('ustar\0' + '00', 257);
    h.write([...h].reduce((a, b) => a + b, 0).toString(8).padStart(6, '0') + '\0 ', 148);
    blocks.push(h, body, Buffer.alloc((512 - (body.length % 512)) % 512));
  }
  return gzipSync(Buffer.concat([...blocks, Buffer.alloc(1024)]));
}

test('pack: the text comes first, the same files give the same bytes', async () => {
  const a = await pack(FILES), b = await pack(new Map(Object.entries(FILES).reverse()));
  assert.deepEqual(a.bytes, b.bytes);
  assert.ok(Buffer.from(a.bytes.subarray(0, a.head)).includes('sec/a.tex'));
  assert.ok(!Buffer.from(a.bytes.subarray(0, a.head)).includes('assets/i.png\x89'));
  assert.deepEqual(a.item, { item: 1, main: 'main.tex', sizes: { 'assets/i.png': [1.3, 1.3] } });
});

test('open: a zip, a file name and an arXiv tar.gz', async () => {
  const { bytes } = await pack(FILES);
  const path = join(mkdtempSync(join(tmpdir(), 'hatex-')), 'p.zip');
  writeFileSync(path, bytes);
  assert.ok((await open(bytes)).head > 0);
  const { 'main.tex': main, ...rest } = FILES;
  for (const source of [bytes, path, tar({ 'ms.tex': '\\documentclass{article}\\begin{document}' + main + '\\end{document}', ...rest })]) {
    const o = quiet();
    const paper = await open(source, o);
    const html = await paper.parse();
    assert.match(text(html), /inside/);
    assert.match(html, /data:image\/png/);
    assert.deepEqual(o.problems, []);
  }
});

test('open: over HTTP only the text is fetched, an asset when it is asked for', async () => {
  const big = Buffer.concat([PNG, Buffer.alloc(300000, 7)]);
  const { bytes, head } = await pack({ ...FILES, 'assets/big.png': big });
  const sent = [];
  const server = createServer((q, r) => {
    const m = /bytes=(\d*)-(\d*)/.exec(q.headers.range || '');
    if (!m) { sent.push(bytes.length); return r.end(bytes); }
    const from = m[1] ? +m[1] : Math.max(0, bytes.length - m[2]), to = m[1] && m[2] ? Math.min(+m[2], bytes.length - 1) : bytes.length - 1;
    sent.push(to - from + 1);
    r.writeHead(206, { 'content-range': `bytes ${from}-${to}/${bytes.length}` });
    r.end(bytes.subarray(from, to + 1));
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  try {
    const paper = await open(`http://127.0.0.1:${server.address().port}/p.zip`, { head });
    assert.match(text(paper.html()), /inside/);
    assert.deepEqual(sent, [head]);
    assert.deepEqual(Buffer.from(await paper.bytes('assets/i.png')), PNG);
    assert.ok(sent.reduce((a, b) => a + b) < 100000, `sent ${sent}`);
    sent.length = 0;
    assert.match(text((await open(`http://127.0.0.1:${server.address().port}/p.zip`)).html()), /inside/);
    assert.ok(sent.length <= 3, `${sent.length} requests`);
  } finally { server.close(); }
});

test('an item can be edited and packed again', async () => {
  const paper = await open((await pack(FILES)).bytes);
  assert.equal(paper.meta().title, 'A Title');
  paper.write('main.tex', 'New \\includegraphics{assets/j.png}');
  assert.deepEqual((await paper.lint()).map(p => `${p.file}:${p.line} ${p.message}`), ['main.tex:1 Figure "assets/j.png" is not in the paper']);
  paper.write('assets/j.png', new Uint8Array(PNG));
  paper.remove('assets/i.png');
  const again = await open((await paper.pack()).bytes);
  assert.deepEqual(await again.files(), ['assets/j.png', 'main.tex', 'sec/a.tex']);
  assert.match(await again.parse(), /New[\s\S]*data:image\/png/);
});

test('least promised: what is missing is left out, a figure leaves its place', async () => {
  const o = quiet();
  const paper = await open((await pack({ 'main.tex': 'Before.\n\\input{table}\n\\begin{figure}\\includegraphics{no.pdf}\\caption{Cap}\\end{figure}\nAfter.' })).bytes, o);
  const html = await paper.parse();
  assert.match(text(html), /^Before\. .*Cap After\.$/);
  assert.match(html, /class="latex-missing" role="img" data-path="no\.pdf"/);
  assert.equal(o.problems.length, 2);
});

test('the worst case is a HaTeXError with a code', async () => {
  const code = (c) => (e) => e instanceof HaTeX.Error && e.code === c;
  await assert.rejects(open('/nowhere/p.zip'), code('not-found'));
  await assert.rejects(open(new Uint8Array([80, 75, 3, 4, 1])), code('bad-archive'));
  await assert.rejects(pack({ 'a.png': PNG }), code('no-source'));
  await assert.rejects(create('/nowhere').parse('x.tex'), code('not-found'));
});

test('macros, conditionals and environments of the preamble', () => {
  const p = (s) => text(HaTeX.parse(s));
  assert.equal(p('\\newcommand{\\ours}[1][Net]{Our#1\\xspace}\\ours is \\ours[X].'), 'OurNet is OurX.');
  assert.equal(p('a \\iffalse no \\else yes \\fi b'), 'a yes b');
  assert.equal(p('\\newenvironment{note}[1]{\\textbf{#1:}}{(end)}\\begin{note}{Hi}x\\end{note}'), 'Hi: x(end)');
  assert.equal(p('\\newcommand{\\t}{A% one\n  % two\n  B}\\t'), 'AB');
  assert.equal(p('\\newcommand{\\b}[1]{\\fontseries{b}\\selectfont#1}\\b{word}'), 'word');
  assert.match(p('\\begin{restatable}{theorem}{Main}\\label{t}Body.\\end{restatable}\\Main*'), /Theorem 1\. Body\. Theorem\. Body\./i);
});

test('tables inside table cells, list labels, labels of unnumbered rows', () => {
  const cells = HaTeX.parse('\\begin{tabular}{cc}\\begin{tabular}{c}a\\\\b\\end{tabular} & c \\\\ \\hline d & e\\end{tabular}');
  assert.equal((cells.match(/<t[dh][ >]/g) || []).length, 6);
  assert.match(text(HaTeX.parse('\\begin{enumerate}[label=(\\roman*)]\\item a\\item b\\end{enumerate}')), /\(i\) a \(ii\) b/);
  assert.match(text(HaTeX.parse('\\begin{align}\\label{e} a \\notag \\\\ b\\end{align} See \\eqref{e}.')), /See \( ?1 ?\)/);
});

test('linesOf: data-line counts the lines of the file that is open in an editor', async () => {
  const p = await open(await pack({ 'main.tex': 'One.\n\n\\input{a}\n\nLast.\n', 'a.tex': 'First here.\n\nSecond here.\n' }).then(m => m.bytes), quiet());
  const lines = (o) => [...new Set([...p.html(o).matchAll(/data-line="(\d+)"/g)].map(m => m[1]))].join(' ');
  assert.equal(lines(), '1 3 5');
  assert.equal(lines({ linesOf: 'a.tex' }), '1 3');
});

test('a % in a URL is not a comment, and rows may be short', async () => {
  const src = 'See {\\small \\url{https://x.org/a%2Fb}} here.\n\n\\begin{tabular}{|>{\\raggedright\\arraybackslash}m{0.1\\linewidth}|p{2cm}|}\na & b \\\\\nc \\\\\nd & e & f \\\\\n\\end{tabular}\n';
  assert.match(text(HaTeX.parse(src)), /a%2Fb here/);
  assert.deepEqual(HaTeX.lint(src).map(p => p.message), ['Row has 3 cells, but the table has 2 columns']);
});

test('a paper added to the .bib after the .bbl was made is found', async () => {
  const bbl = '\\begin{thebibliography}{1}\n\\bibitem{old} Old One. 2001.\n\\end{thebibliography}\n';
  const bib = '@article{old, title={Old}, author={A, B}, year={2001}}\n@article{new, title={Fresh Title}, author={C, D}, year={2026}}\n';
  const p = async (cites) => text(await (await open((await pack({ 'main.tex': `\\cite{${cites}}\n\\bibliography{r}\n`, 'main.bbl': bbl, 'r.bib': bib })).bytes, quiet())).parse());
  assert.match(await p('old'), /Old One/);
  assert.match(await p('old,new'), /Fresh Title/i);
});
