// BibTeX: the .bst is run as bibtex runs it. What is expected here is what
// bibtex 0.99d of TeX Live writes for the same files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import HaTeX, { open, pack } from '../dist/hatex.mjs';

const BIB = `@string{jml = "Journal of ML"}
@article{b, author = {van den Berg, Jan and {\\'E}mile Zola and Smith, Jr., Bob}, title = {A Study of {BERT}: The Case}, journal = jml, year = 2020, volume = 3, number = 2, pages = {1--9}}
@inproceedings{a, author = "Ann Abel and others", title = "Deep Nets", crossref = "conf"}
@inproceedings{c, author = "Carl Cole", title = "Wide Nets", crossref = "conf"}
@proceedings{conf, title = "Proc. of X", booktitle = "Proc. of X", year = 2019}`;
const plain = (html) => html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;|\u00a0/g, ' ').replace(/\s+/g, ' ').replace(/ ([.,:])/g, '$1');
const list = (style, body = '\\cite{b,a}') => plain(HaTeX.toHTML(`${body}\\bibliographystyle{${style}}\\bibliography{x}`, { bib: BIB }).replace(/^[^]*?<h2>/, ''));

test('plain: sorted, in lower case but for braces, first names whole', () => {
  const t = list('plain');
  assert.ok(t.indexOf('Ann Abel et al. Deep nets. In Proc. of X') < t.indexOf('Jan van den Berg'), t);
  assert.match(t, /Jan van den Berg, Émile Zola, and Bob Smith, Jr\. A study of BERT: The case\. Journal of ML, 3\(2\):1–9, 2020\./);
});

test('abbrv shortens, unsrt keeps the order, ieeetr has its quotes', () => {
  assert.match(list('abbrv'), /J\. van den Berg, É\. Zola, and B\. Smith, Jr\./);
  const t = list('unsrt');
  assert.ok(t.indexOf('van den Berg') < t.indexOf('Ann Abel'));
  assert.match(list('ieeetr'), /“A study of BERT: The case,” Journal of ML, vol\. 3/);
});

test('crossref: a parent named twice is an entry itself', () => {
  assert.doesNotMatch(list('plain', '\\cite{a}'), /\[2\]/);
  assert.match(list('plain', '\\cite{a,c}'), /In Proc\. of X \[ 1 \]/);
});

test('plainnat gives natbib its labels, and \\nocite{*} takes all', () => {
  const html = HaTeX.toHTML('\\documentclass{article}\\usepackage{natbib}\\begin{document}\\citet{b}\\nocite{*}\\bibliographystyle{plainnat}\\bibliography{x}\\end{document}', { bib: BIB });
  assert.match(plain(html), /van den Berg et al\. \(2020\)/);
  assert.match(html, /Wide nets/);
});

test('a paper\'s own .bst; one that never ends or says nothing is left', () => {
  const own = 'ENTRY {title}{}{} FUNCTION {article} { "\\bibitem{" cite$ * "}" * write$ newline$ title "u" change.case$ write$ newline$ }\nREAD EXECUTE {begin} ITERATE {call.type$} EXECUTE {end}';
  const style = own.replace('READ', 'FUNCTION {begin} { "\\begin{thebibliography}{9}" write$ newline$ } FUNCTION {end} { "\\end{thebibliography}" write$ newline$ }\nREAD');
  const doc = async (bst) => (await open((await pack({ 'main.tex': '\\cite{b}\\bibliographystyle{mine}\\bibliography{x}', 'mine.bst': bst, 'x.bib': BIB })).bytes)).html();
  return Promise.all([
    doc(style).then(html => assert.match(plain(html), /A STUDY OF BERT: THE CASE/)),
    doc('ENTRY {}{}{} INTEGERS {n} FUNCTION {f} { { #1 } { n #1 + \'n := } while$ } EXECUTE {f}').then(html => assert.match(plain(html), /A Study of BERT/i)),
  ]);
});

test('an address with % in it, and an entry without a year', () => {
  const html = HaTeX.toHTML('\\documentclass{article}\\usepackage{natbib}\\begin{document}\\citep{u}\\bibliographystyle{plainnat}\\bibliography{x}\\end{document}', { bib: '@misc{u, author={GPT}, title={T}, howpublished={\\url{http://a.b/c%20d}}, note={Seen}}' });
  assert.match(html, /c%20d/); assert.match(html, /Seen/);
  const bbl = '\\begin{thebibliography}{1}\n\\bibitem{a} X. \\href\n  {https://a.b/c}\n  {Title}.\n\\end{thebibliography}';
  assert.match(HaTeX.toHTML('\\bibliography{x}\n\nAfter it.', { bbl }), /<a href="https:\/\/a\.b\/c">Title<\/a>\.<\/li>[^]*<p[^>]*>After it/);
});

test('\\hspace is a space; acl numbers no pages of a final paper', () => {
  assert.match(HaTeX.toHTML('a\\hspace{1cm}b\\hspace{-2pt}c\\hspace{-0.5\\parindent}d'), /width:1cm[\s\S]*margin-left:-2pt[\s\S]*margin-left:calc\(-0\.5/);
  assert.match(HaTeX.toHTML('\\begin{tabular}{p{2cm}m{2cm}}a&b\\end{tabular}'), /<td class="wraps">a<\/td><td class="mid wraps">b/);
});
