// Builds dist/ from src/: one script (classic <script>, CommonJS) and one
// ES module holding the same code, plus the stylesheet. No dependencies.
//
//   node scripts/build.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const { version } = JSON.parse(read('package.json'));

// The modules share one private object, `hx`; only HaTeX is public. Order
// matters only for the runtime, which picks up hx.Bib when it loads.
const MODULES = ['src/tikz-nn.js', 'src/tex.js', 'src/latex.js', 'src/extend.js', 'src/lint.js', 'src/bib.js', 'src/embed.js', 'src/archive.js', 'src/paper.js', 'src/runtime.js'];
const banner = `/*! hatex v${version} — LaTeX to HTML in the browser. MIT License. Built from src/ by scripts/build.mjs. */\n`;
const body = MODULES.map(p => `// ── ${p} ──\n${read(p).trim()}\n`).join('\n').replace('__VERSION__', version);

// KaTeX, Prism and HaTeX itself are on `window`; outside a browser that is globalThis.
const host = `typeof window !== 'undefined' ? window : globalThis`;
// Where this file was loaded from: HaTeX.standalone reads its neighbours.
const here = `typeof document !== 'undefined' ? (document.currentScript ? document.currentScript.src : '') : typeof __filename === 'string' ? __filename : ''`;
const script = `${banner}(function (window, hatexUrl) {\nconst hx = {};\n${body}}).call(this, ${host}, ${here});\n`;
const esm = `${banner}const HaTeX = (function (window, hatexUrl) {\nconst hx = {};\n${body}return window.HaTeX;\n}).call(undefined, ${host}, import.meta.url);\n` +
  `export default HaTeX;\nexport const { create, open, pack, use, parse, render, enhance, layout, lint, images, embedImages, standalone, tikzSvgs, Bib } = HaTeX;\n`;

mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist/hatex.js'), script);
writeFileSync(join(root, 'dist/hatex.mjs'), esm);
writeFileSync(join(root, 'dist/hatex.css'), banner + read('src/hatex.css'));
const kb = (s) => (Buffer.byteLength(s) / 1024).toFixed(0) + ' KB';
console.log(`hatex v${version}: dist/hatex.js ${kb(script)}, dist/hatex.mjs ${kb(esm)}, dist/hatex.css ${kb(read('src/hatex.css'))}`);
