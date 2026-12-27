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
// CORE is LaTeX → HTML by itself; the rest finds files and works on pages.
const CORE = ['src/tikz-nn.js', 'src/gullet.js', 'src/tex.js', 'src/packages.js', 'src/layout.js', 'src/running.js', 'src/latex.js', 'src/extend.js', 'src/bib.js', 'src/bst.js', 'src/styles.js', 'src/html.js'];
const MODULES = [...CORE, 'src/lint.js', 'src/embed.js', 'src/archive.js', 'src/cuts.js', 'src/typeset.js', 'src/pages.js', 'src/lazy.js', 'src/paper.js', 'src/runtime.js'];
const banner = `/*! hatex v${version} — LaTeX to HTML in the browser. MIT License. Built from src/ by scripts/build.mjs. */\n`;
const bundle = (list) => list.map(p => `// ── ${p} ──\n${read(p).trim()}\n`).join('\n').replace('__VERSION__', version);
const body = bundle(MODULES), core = bundle([...CORE, 'src/core.js']);

// KaTeX, Prism and HaTeX itself are on `window`; outside a browser that is globalThis.
const host = `typeof window !== 'undefined' ? window : globalThis`;
// Where this file was loaded from: HaTeX.standalone reads its neighbours.
const here = `typeof document !== 'undefined' ? (document.currentScript ? document.currentScript.src : '') : typeof __filename === 'string' ? __filename : ''`;
const script = `${banner}(function (window, hatexUrl) {\nconst hx = {};\n${body}}).call(this, ${host}, ${here});\n`;
const esm = `${banner}const HaTeX = (function (window, hatexUrl) {\nconst hx = {};\n${body}return window.HaTeX;\n}).call(undefined, ${host}, import.meta.url);\n` +
  `export default HaTeX;\nexport const { toHTML, create, open, pack, use, parse, render, pages, enhance, layout, lint, images, embedImages, standalone, tikzSvgs, Bib } = HaTeX;\n`;

const coreScript = `${banner}(function (window) {\nconst hx = {};\n${core}}).call(this, ${host});\n`;
const coreEsm = `${banner}const HaTeX = (function (window) {\nconst hx = {};\n${core}return hx.core;\n}).call(undefined, ${host});\nexport default HaTeX;\nexport const { toHTML, use } = HaTeX;\n`;

mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist/hatex.js'), script);
writeFileSync(join(root, 'dist/hatex.mjs'), esm);
writeFileSync(join(root, 'dist/hatex.core.js'), coreScript);
writeFileSync(join(root, 'dist/hatex.core.mjs'), coreEsm);
writeFileSync(join(root, 'dist/hatex.css'), banner + read('src/hatex.css'));
const kb = (s) => (Buffer.byteLength(s) / 1024).toFixed(0) + ' KB';
console.log(`hatex v${version}: dist/hatex.js ${kb(script)}, dist/hatex.mjs ${kb(esm)}, dist/hatex.core.js ${kb(coreScript)}, dist/hatex.css ${kb(read('src/hatex.css'))}`);
