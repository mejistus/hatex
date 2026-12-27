# HaTeX

**HaTeX = HTML + LaTeX.** A LaTeX renderer for research papers on the web, made for computer science and AI. Give it the source of a NeurIPS, ICML, ICLR, CVPR, ACL or AAAI paper and it renders in the browser as the paper it is: title and authors, two columns where the template has them, numbered equations, tables and figures, TikZ, algorithms, natbib citations and the bibliography from your `.bib` (or the `.bbl` in an arXiv source). Readers get links, search and any screen size instead of a PDF viewer, and the same source also works for blog posts, notes and beamer slides.

The project page, with a playground, is at [mejistus.github.io/hatex](https://mejistus.github.io/hatex/). The demos are at [mejistus.github.io/hatex/demo](https://mejistus.github.io/hatex/demo/): a two-column paper, a Chinese document and a slide deck, each typeset from a single `.tex` file. It has no build-time dependencies. [KaTeX](https://katex.org) typesets the maths, [Prism](https://prismjs.com) highlights code (optional), and [TikZJax](https://github.com/drgrice1/tikzjax) compiles TikZ pictures (loaded only when a picture needs it).

```
.tex source ──toHTML()──▶ HTML string ──render()/enhance()──▶ live page
                          (runs in Node too)   (TikZ, \ref links, fitting, zoom)
```

## The core: LaTeX in, HTML out

```js
const html = HaTeX.toHTML(latex);
```

`toHTML` is the one thing everything else is built on. It fetches nothing and touches no page, and the same input always gives the same HTML. A paper of several files is handed in as data, for example what you got from unzipping an arXiv source:

```js
const html = HaTeX.toHTML(null, {               // null: find the main .tex file
  files: { 'main.tex': '…', 'sections/intro.tex': '…', 'refs.bib': '…' },
  figure: (name) => urlOf(name),                // optional: where a figure is
});
```

If this is all you need, load `dist/hatex.core.js` (about 480 KB instead of 750), which has only `toHTML` and `use`. `dist/hatex.js` adds two layers: finding a paper's files (`create`, `open`) and page behaviour (`enhance`, `render`).

## Quick start

```js
const paper = HaTeX.create({ workdir: 'paper/' });
const latex = await paper.read('demo.tex');
const html  = await paper.parse(latex);
```

`workdir` is the folder your `.tex` lives in: a URL in the browser, a directory in Node. Everything the source names is read from there: `\input` files, images (put into the HTML as base64), the `.bib` or `.bbl`, and saved TikZ pictures.

The same in Python, which runs HaTeX with the Node.js on your computer ([python/](python/README.md)):

```python
import hatex                                   # pip install git+https://github.com/mejistus/hatex

paper = hatex.create(workdir="/path/")
latex = paper.read("demo.tex")
html = paper.parse(latex)
```

To put the paper on a page, this is a whole one:

```html
<script src="dist/hatex.js"></script>
<article id="post"></article>
<script>
  HaTeX.create('paper/').render('#post', 'demo.tex');
</script>
```

A paper can also be **one file**, a zip with the text and the figures ([an item](docs/manual/items.md)) or an arXiv source as you download it. The text shows at once, and each figure is fetched when the reader gets to it:

```js
const paper = await HaTeX.open('paper.zip', { embedImages: 'lazy' });
await paper.render('#post');
```

On printed pages, as the PDF has them, with the text first and each figure joining the layout when it arrives:

```js
const view = paper.pages('#post');
await view.ready;   // readable; view.done: the last figure is in
```

See [`HaTeX.pages`](docs/manual/api.md#hatexpages).

If a file is missing, HaTeX goes on: an `\input` is skipped, a figure leaves a placeholder, and `onError` hears of it. Only when there is nothing to show does a call throw, a [`HaTeX.Error`](docs/manual/api.md#errors).

`render` loads KaTeX and the stylesheets if the page hasn't. For highlighted code, load [Prism](https://prismjs.com) too (no theme needed).

The source can be any LaTeX body, with or without `\documentclass … \begin{document}`. The preamble is read for `\newcommand`, `\definecolor`, `\newtheorem` and `\usetikzlibrary`, and everything else in it is ignored.

To try the examples, run `npm start` and open <http://localhost:8000/examples/>. A local server is needed because `.tex` sources and TikZ SVGs are fetched, and browsers block that on `file://`.

| Example | Shows |
|---|---|
| [`basic.html`](examples/basic.html) | The smallest setup: LaTeX in a `<script type="text/x-latex">` block and one `render` call || 
| [`editor.html`](examples/editor.html) | A live editor: re-renders as you type, lists problems, double-click jumps to the source line, adds a `\bibitem` from a DOI or arXiv id, dark mode || 
| [`tikz.html`](examples/tikz.html) | TikZ, the built-in `nn` styles and pgfplots; pre-rendered SVGs vs. compiling live (`?live`) || 
| [`document/`](examples/document/) | A full article (`example.tex`) that uses every feature, with images and TikZ || 
| [`node/prerender.mjs`](examples/node/prerender.mjs) | Renders a `.tex` file to one self-contained HTML file in Node (`npm install && npm run prerender`) || 

## What it renders

This is the subset of LaTeX that articles and blog posts use. **Commands it doesn't know degrade to their argument text instead of failing.** Each item links to its chapter in the [manual](docs/manual/README.md), and [docs/syntax.md](docs/syntax.md) is a one-page cheat sheet.

- **Structure:** `\section`/`\subsection`/`\subsubsection` (numbered; `*` for unnumbered), `\paragraph`, `abstract`, `itemize`/`enumerate`/`description` (nested), `quote`, `center`, footnotes. See [How HaTeX reads a document](docs/manual/documents.md).
- **Maths:** `$…$`, `\(…\)`, `\[…\]`, `$$…$$`, and `equation`/`align`/`gather`/`multline`/… with numbering, `\label`/`\eqref` and `\nonumber`/`\notag`. `\newcommand` and `\DeclareMathOperator` work inside maths too. See [Maths](docs/manual/maths.md).
- **Tables:** `tabular` with booktabs rules, `\hline`, `|` column rules, `\multicolumn`, `\multirow`, `\cline`/`\cmidrule(lr)`, `\rowcolor`/`\cellcolor`. `\resizebox{\linewidth}{!}{…}` scales a wide table down to fit the column. See [Tables](docs/manual/tables.md).
- **Figures:** `\includegraphics[width=0.5\linewidth]`, `subfigure` (numbered (a), (b), …), `minipage` side by side, `\caption` and `\label`. Image files are put into the page as base64, and `HaTeX.standalone` makes a single HTML file to share. See [Figures](docs/manual/figures.md).
- **TikZ:** `tikzpicture`, `tikzcd` and pgfplots `axis`, compiled by real TeX in the browser or loaded as pre-rendered SVGs, plus built-in styles for neural-network diagrams. See [TikZ](docs/manual/tikz.md).
- **Theorems and algorithms:** `theorem`/`lemma`/`definition`/… and `proof` with ∎, `\newtheorem`, and `algorithm` + `algorithmic` (algpseudocode). See [Theorems, proofs and algorithms](docs/manual/theorems.md).
- **Code:** `lstlisting[language=…]`, `minted{…}`, `verbatim`, `\verb|…|`, `\lstinline`, highlighted by Prism. See [Code](docs/manual/code.md).
- **References:** `\ref`, `\eqref`, `\autoref`, `\cref`, `\cite` (several keys at once), `thebibliography`/`\bibitem`. Clicking a reference scrolls to its target and flashes it. See [References](docs/manual/references.md).
- **Text:** `\textbf`, `\emph`, `\underline`, `\texttt`, `\sout`, `\hl`, `\textcolor`, `\colorbox`, `\definecolor`, `\href`, `\url`, the size commands, accents, `---`/`--`, ``` ``quotes'' ```, `\LaTeX`.
- **Chinese:** when the source contains CJK text, captions and labels switch to 图/表/定理/证明/参考文献, and a line break between CJK characters doesn't add a space.
- **Layout:** `\documentclass[twocolumn]`, two-column conference styles (ICML, CVPR, ACL, AAAI, IJCAI, IEEE, ACM) and `multicols`, balanced by the runtime. See [Two columns](docs/manual/columns.md).
- **Papers:** the title block (`\maketitle`, ICML's `\icmltitle`), natbib author–year citations, and the bibliography from a `.bib` or `.bbl`. See [Papers](docs/manual/papers.md).
- **Slides:** `\documentclass{beamer}` with frames, title page, outline, blocks and columns, every aspect ratio, and a full-screen presenter. See [Slides](docs/manual/slides.md).
- **Vertical Chinese:** `guji` (a manuscript-scroll page read from right to left, with 句讀 marks), `vertical`, and `\jiazhu` two-line interlinear notes. See [Vertical Chinese](docs/manual/vertical-chinese.md).

## Compared with

| Method | Maths | Document structure | Two columns | TikZ | Beamer | Runs in browser |
|:--|:-:|:-:|:-:|:-:|:-:|:-:|
| [KaTeX](https://katex.org) | ✔ | | | | | ✔ |
| [MathJax](https://www.mathjax.org) | ✔ | | | | | ✔ |
| [LaTeX.js](https://latex.js.org) | ✔ | ✔ | | | | ✔ |
| [Pandoc](https://pandoc.org) | ✔ | ✔ | | | | |
| [TeX4ht](https://tug.org/tex4ht/) | ✔ | ✔ | | ✔ | | |
| **HaTeX (Ours)** | **✔** | **✔** | **✔** | **✔** | **✔** | **✔** |

Document structure: sections, numbering, cross-references and citations. Two columns: a two-column paper is shown in two balanced columns, not reflowed into one. Beamer: beamer slide decks shown as slides. Runs in browser: the `.tex` source is rendered in the reader's browser, with no build step. HaTeX typesets its maths with KaTeX.

## Documentation

The **[HaTeX manual](docs/manual/README.md)** describes everything in detail:

| | |
|---|---|
| **Using HaTeX** | [Getting started](docs/manual/getting-started.md) · [How HaTeX reads a document](docs/manual/documents.md) · [Maths](docs/manual/maths.md) · [Tables](docs/manual/tables.md) · [Figures and images](docs/manual/figures.md) · [TikZ](docs/manual/tikz.md) · [Theorems, proofs and algorithms](docs/manual/theorems.md) · [Code](docs/manual/code.md) · [References](docs/manual/references.md) · [Two columns](docs/manual/columns.md) · [Slides](docs/manual/slides.md) · [Vertical Chinese](docs/manual/vertical-chinese.md) |
| **Integrating HaTeX** | [JavaScript API](docs/manual/api.md) · [Theming](docs/manual/theming.md) · [The HTML output](docs/manual/html-output.md) · [Node, bundlers and static sites](docs/manual/node.md) · [Checking sources](docs/manual/checking.md) |
| **Reference** | [Limitations and troubleshooting](docs/manual/troubleshooting.md) · [Developing HaTeX](docs/manual/development.md) · [Syntax cheat sheet](docs/syntax.md) |

## API at a glance

Everything is on `window.HaTeX`. In Node or a bundler it is the default export. The [API chapter](docs/manual/api.md) has the details, the options and the events.

**The paper object.** `HaTeX.create(workdir or options)` returns it, and all its methods return promises. `latex` is the source, or the name of a `.tex` file in the workdir.

| Call | What it does |
|---|---|
| `paper.read(name)` | The text of a file in the workdir. |
| `paper.parse(latex)` | LaTeX → HTML string, with the images inside. |
| `paper.render(target, latex)` | Puts the paper on the page, with columns, TikZ, links and zoom. |
| `paper.standalone(latex)` | One HTML file with everything inside, for sharing. |
| `paper.lint(latex)` | Lists the problems, each with its file and line. |

**Direct functions.** These take a source string and read no files for it; `toHTML` and `render` return at once, which suits live editors. They work as in version 1.

| Call | What it does |
|---|---|
| `HaTeX.render(target, source, options?)` | Parses `source` into `target` (an element or a selector) and enhances it. |
| `HaTeX.toHTML(source, options?)` | LaTeX → HTML string. Pure: no DOM, no network, works in Node. `options.files` holds the paper's other files; `options.bib` / `options.bbl` give the bibliography. `HaTeX.parse` is the same function. |
| `HaTeX.enhance(root, options?)` | Page behaviour for HTML already on the page: columns, TikZ, `\resizebox` fitting, slides, copy buttons, zoom. |
| `HaTeX.layout(root)` | Redoes the width-dependent layout when the element changes width without a window resize. |
| `HaTeX.lint(source, { frontMatter? })` | Lists structural problems: unclosed environments, unbalanced braces or `$`, unknown `\ref`/`\cite`, duplicate labels, wrong cell counts, non-ASCII TikZ text. |
| `HaTeX.images(source)` | Lists the local image paths the source uses. |
| `HaTeX.standalone(source, options?)` | LaTeX → one HTML file with images, fonts, styles and TikZ pictures inside, for sharing. Async; works in Node. |
| `HaTeX.embedImages(target, options?)` | Puts image files into the HTML as base64. `render` and `enhance` already do. |
| `HaTeX.tikzSvgs(root)` | Lists the TikZ pictures compiled in this session, as files to save for pre-rendering. |
| `HaTeX.use({ katex, Prism })` | Supplies KaTeX and Prism when they aren't globals. |
| `HaTeX.Bib` | BibTeX `parse`, `format` → `\bibitem`, and `lookup(doiOrArxiv)`. |

The options are `embedImages`, `tikzSvgBase`, `tikzLive`, `tikzErrors`, `tikzjaxBase`, `copyButtons`, `deckBar`, `zoom` and `animate`, and they are described in [Options](docs/manual/api.md#options). Styling is done with `--hx-*` CSS variables and `data-theme="dark"` or `"auto"`; see [Theming](docs/manual/theming.md).

## License

HaTeX is released under the [MIT License](LICENSE): use, copy, modify and sell it for any purpose, as long as the copyright notice travels with it. It is original code, not a modification of another project. KaTeX and Prism (MIT) and TikZJax (GPL-3.0-or-later) are loaded from a CDN at runtime, and none of them is bundled into `dist/`, so their licenses apply to them alone. If you bundle any of them yourself, keep its license with it.

The fonts in `dist/fonts/` have licenses of their own: Latin Modern and TeX Gyre are under the GUST Font License, Linux Libertine, Biolinum and Inconsolata under the SIL Open Font License. They were changed (subset, TeX's metrics) and renamed, as both ask; the texts are in that folder. `src/styles.js` holds BibTeX's common styles unchanged, each with its own notice: free to copy unmodified, public domain, or the LaTeX Project Public License.

Nothing more is required. If HaTeX is useful to you, a ⭐ on [GitHub](https://github.com/mejistus/hatex) is the nicest way to say thanks.


## Limitations

HaTeX is not a TeX engine: there is no page layout, maths is whatever KaTeX supports, and the input is assumed to be trusted. [Limitations and troubleshooting](docs/manual/troubleshooting.md) has the full list and fixes for common problems.

## Development

| Command | |
|---|---|
| `npm test` | Runs the tests (after `npm install`). |
| `python -m unittest discover python/tests` | Tests the Python package (after `pip install .`). |
| `npm run build` | Builds `src/` into `dist/hatex.js` (a classic script, also usable from CommonJS), `dist/hatex.mjs` (an ES module), `dist/hatex.core.js` and `.mjs` (only `toHTML`) and `dist/hatex.css`. |
| `npm start` | Serves the repo at <http://localhost:8000/examples/>. |
| `npm run docs [-- path/to/out]` | Builds the manual into HTML pages for the project site (default `../mejistus.github.io/hatex/docs`). |
| `npm run prerender` | Renders `examples/document/example.tex` to `static.html` (after `npm install`). |

[Developing HaTeX](docs/manual/development.md) explains the source layout, how the renderer works and how to add commands.
