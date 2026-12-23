// Render a .tex file to one self-contained HTML file: images, fonts, styles,
// script and saved TikZ pictures are all inside, so the file can be mailed,
// put on any server or opened from disk.
//
//   npm install                     (installs KaTeX)
//   node examples/node/prerender.mjs [in.tex] [out.html]
//   default: examples/document/example.tex → examples/document/static.html
//
// Image paths and tikz/ are relative to the .tex file.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import katex from 'katex';
import HaTeX from '../../dist/hatex.mjs';

const input = process.argv[2] || 'examples/document/example.tex';
const output = process.argv[3] || 'examples/document/static.html';

HaTeX.use({ katex }); // Prism works the same way: HaTeX.use({ Prism }) with the prismjs package
const source = readFileSync(input, 'utf8');
for (const p of HaTeX.lint(source)) console.warn(`${input}:${p.line}: ${p.severity}: ${p.message}`);

const html = await HaTeX.standalone(source, {
  base: dirname(input),
  katexCss: fileURLToPath(new URL('katex.min.css', import.meta.resolve('katex'))),
});
writeFileSync(output, html);
console.log(`${input} → ${output} (${(Buffer.byteLength(html) / 1024).toFixed(0)} KB)`);
