// Render a .tex file to one self-contained HTML file: images, fonts, styles,
// script and saved TikZ pictures are all inside, so the file can be mailed,
// put on any server or opened from disk.
//
//   npm install                     (installs KaTeX)
//   node examples/node/prerender.mjs [in.tex] [out.html]
//   default: examples/document/example.tex → examples/document/static.html
//
// \input files, images, the .bib and tikz/ are read from the .tex file's folder.
import { writeFileSync } from 'node:fs';
import { basename, dirname } from 'node:path';
import HaTeX from '../../dist/hatex.mjs';

const input = process.argv[2] || 'examples/document/example.tex';
const output = process.argv[3] || 'examples/document/static.html';

const paper = HaTeX.create({ workdir: dirname(input) }); // add Prism here to highlight code: { workdir, Prism }
const latex = await paper.read(basename(input));
for (const p of await paper.lint(latex)) console.warn(`${p.file}:${p.line}: ${p.severity}: ${p.message}`);

const html = await paper.standalone(latex);
writeFileSync(output, html);
console.log(`${input} → ${output} (${(Buffer.byteLength(html) / 1024).toFixed(0)} KB)`);
