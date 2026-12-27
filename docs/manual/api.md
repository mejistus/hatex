# JavaScript API

## Loading

| How | You get |
|---|---|
| `<script src="dist/hatex.js">` | `window.HaTeX` |
| `require('hatex')` (CommonJS) | `HaTeX`, from `dist/hatex.js` |
| `import HaTeX from 'hatex'` (ES module) | `HaTeX`, from `dist/hatex.mjs` |
| `<script src="dist/hatex.core.js">`, `require('hatex/core')`, `import HaTeX from 'hatex/core'` | `HaTeX` with only `toHTML`, `use`, `Error` and `version` |
| `import { render, toHTML } from 'hatex'` | The same functions as named exports: `toHTML`, `create`, `open`, `pack`, `use`, `parse`, `render`, `pages`, `enhance`, `layout`, `pageSetup`, `lint`, `images`, `embedImages`, `standalone`, `tikzSvgs` and `Bib` |

The stylesheet is `dist/hatex.css`, or `hatex/hatex.css` through the package's exports.

`HaTeX` is the only global the library sets (on `globalThis` outside a browser). Version 1 also exposed its internal modules (`window.parseLatex`, `window.Bib`, …); use `HaTeX.parse`, `HaTeX.Bib` and so on instead.

## Overview

| Function | Needs a DOM | Summary |
|---|---|---|
| [`HaTeX.toHTML(source, options?)`](#hatextohtml) | No | LaTeX → HTML string: the core |
| [`HaTeX.create(options?)`](#hatexcreate) | Only for `paper.render` | A paper that reads its files from a folder |
| [`HaTeX.open(source, options?)`](#hatexopen) | Only for `paper.render` | A paper in one file: a zip or an arXiv source |
| [`HaTeX.pack(files, options?)`](#hatexpack) | No | Files → one zip that `open` reads quickly |
| [`HaTeX.render(target, source, options?)`](#hatexrender) | Yes | Parse into an element and enhance it |
| [`HaTeX.pages(target, source, options?)`](#hatexpages) | Yes | Set on printed pages: the text first, the figures as they arrive |
| [`HaTeX.parse(source, options?)`](#hatextohtml) | No | Another name of `toHTML` |
| [`HaTeX.enhance(root, options?)`](#hatexenhance) | Yes | Page behaviour for HTML already on the page |
| [`HaTeX.layout(root)`](#hatexlayout) | Yes | Redo the width-dependent layout |
| [`HaTeX.pageSetup(source, options?)`](#hatexpagesetup) | No | The printed page of a document: paper, margins, columns, type |
| [`HaTeX.lint(source, options?)`](#hatexlint) | No | Problems in a source |
| [`HaTeX.images(source)`](#hateximages) | No | Local image paths in a source |
| [`HaTeX.standalone(source, options?)`](#hatexstandalone) | No | LaTeX → one HTML file with everything inside |
| [`HaTeX.embedImages(target, options?)`](#hatexembedimages) | No, for a string | Put the image files into the HTML as base64 |
| [`HaTeX.tikzSvgs(root)`](#hatextikzsvgs) | Yes | TikZ pictures compiled in this session, as files |
| [`HaTeX.use({ katex, Prism })`](#hatexuse) | No | Supply KaTeX and Prism |
| [`HaTeX.Bib`](#hatexbib) | No (lookup needs `fetch`) | BibTeX parsing, formatting and DOI lookup |
| [`HaTeX.Error`](#errors) | No | What HaTeX throws when there is nothing to render |
| `HaTeX.version` | No | The version string, e.g. `"3.10.0"` |

---

## `HaTeX.create`

```ts
HaTeX.create(options?: string | CreateOptions): Paper
```

The easy way to use HaTeX: a **paper** that knows its folder and finds its own files.

```js
const paper = HaTeX.create({ workdir: 'paper/' });
const latex = await paper.read('demo.tex');
const html  = await paper.parse(latex);
```

A string is short for `{ workdir }`. The options are all of the [options](#options) below, used by every call on the paper, and these:

| Option | Default | Description |
|---|---|---|
| `workdir` | the page; in Node, the current directory | The folder of the source: a URL, relative to the page, or a directory in Node. |
| `bib`, `bbl` | found in the source | The name of a file in the workdir, or its text. |
| `katex`, `Prism` | the globals | The libraries, as for [`use`](#hatexuse). |
| `katexBase` | KaTeX 0.16.9 on jsDelivr | The folder `katex.min.js` and `katex.min.css` are loaded from when the page has none. `null` loads nothing. |
| `hatexBase` | where `hatex.js` came from | The folder with `hatex.css` (and `hatex.js`, for `standalone`). |

Every method returns a promise, since the files have to be fetched. `latex` is a source, or just the name of a `.tex` file in the workdir. A last argument, `options`, overrides the paper's options for one call.

| Method | Fulfilled with |
|---|---|
| `paper.read(name)` | The text of a file in the workdir. Rejected if it can't be read. |
| `paper.parse(latex, options?)` | The HTML, with the images inside as base64. Show it in an element with the class `hatex`, with KaTeX's stylesheet and `hatex.css`. |
| `paper.render(target, latex, options?)` | The element, once the text is on the page. Images and TikZ pictures follow; [`HaTeX.embedImages(el)`](#hatexembedimages) waits for the images. If calls overlap, the last one wins. |
| `paper.pages(target, latex, options?)` | At once a view, not a promise: printed pages, the text first and the figures as they arrive. See [`HaTeX.pages`](#hatexpages). |
| `paper.standalone(latex, options?)` | One HTML file as text; see [`HaTeX.standalone`](#hatexstandalone). |
| `paper.lint(latex, options?)` | The problems as from [`HaTeX.lint`](#hatexlint), with `file` too: the `\input` file each is in, or `null` for a source that didn't come from `read`. |

### Which files are read

- **`\input{…}` and `\include{…}`** are put in place, also inside each other. As in LaTeX, paths are relative to the workdir and `.tex` may be left out.
- **Images** and **`tikzSvgBase`** (`tikz/`) are relative to the workdir.
- **The bibliography** is the `.bib` files named by `\bibliography` or `\addbibresource`. If there are none, a paper given by name or by `read` uses the `.bbl` of the same name (`main.tex`, `main.bbl`), as in an arXiv source. A `.bib` is formatted by the `.bst` that `\bibliographystyle` names.

- **Your own packages** (`\usepackage{ourmacros}` with `ourmacros.sty` in the workdir) are read for their macros.

### What if something is missing

HaTeX promises as little as it can and renders as much as it can:

| Missing or broken | What the reader sees |
|---|---|
| An `\input` file | Nothing: the line is skipped |
| A figure | A placeholder with the file's name, as wide as the figure would be |
| A formula KaTeX can't set | The formula's source, in red |
| An environment that can't be rendered | Its content, in plain layout |

Each is reported to `onError(what, error)`, or in the console if you give none. Only when there is nothing to render at all does a call fail, with a [`HaTeX.Error`](#errors).

The `\input` and bibliography files are read once per paper, so make a new paper to pick up changes. In a joined document, `data-line` counts lines after joining.

## `HaTeX.open`

```ts
HaTeX.open(source: string | Blob | ArrayBuffer | Uint8Array, options?: OpenOptions): Promise<PaperFile>
```

Opens a paper that is **one file**: an [item](items.md), any other zip with a paper in it (Overleaf's "Download source"), or an arXiv source as downloaded (`.tar.gz`, or a single gzipped `.tex`).

```js
const paper = await HaTeX.open('paper.zip');
await paper.render('#paper');
```

`source` is a URL (in Node, also a file name) or the bytes, for example a `File` from an `<input>`. From a URL, a zip is read in parts: first the text, then each figure when it is needed. If the server can't send parts, the whole file is fetched.

The main file is `item.json`'s `main`, or `main.tex`, or the `.tex` file with `\documentclass` and `\begin{document}`.

The options are those of [`create`](#hatexcreate), and:

| Option | Default | Description |
|---|---|---|
| `head` | found out | The length of the text part, as given by [`pack`](#hatexpack). With it, one request gets all of the text. |
| `fetch` | none | Options for the first `fetch`, such as `{ cache: 'no-cache' }`. |
| `embedImages` | `true` | `'lazy'` reads each figure when it comes near the screen. |

A `PaperFile` has the methods of a [paper](#hatexcreate). `latex` can be left out, and means the main file then: `paper.parse()`, `paper.render(target)`, `paper.standalone()`, `paper.lint()`. It also has:

| Member | What it is |
|---|---|
| `paper.main` | The name of the main file |
| `paper.head` | The length of the text part if the file, opened whole, is laid out as an item; otherwise 0 |
| `paper.meta()` | `{ title, date, tag, … }` from the front matter, or the title and abstract of the paper |
| `paper.html(options?)` | The HTML at once, not as a promise. Images are still paths; `paper.enhance(el)` loads them. `linesOf: 'sections/intro.tex'` makes `data-line` count the lines of that file instead of `main.tex`, for an editor that has it open |
| `paper.enhance(el, options?)` | [`HaTeX.enhance`](#hatexenhance) with this paper's files |
| `paper.source()` | The whole source, with the `\input` files in place |
| `paper.text(name?)` | The text of one file; of the main file without a name |
| `paper.files()`, `paper.bytes(name)` | Promises of the names of all files, and of the bytes of one |
| `paper.write(name, content)`, `paper.remove(name)` | Change a file in memory |
| `paper.pack()` | A promise of the changed paper as an item, `{ bytes, head, item }` |

## `HaTeX.pack`

```ts
HaTeX.pack(files: Map | Record<string, string | Uint8Array | Blob>, options?: { main?, meta? }): Promise<{ bytes, head, item }>
```

Makes an [item](items.md) of the files. `bytes` is the zip and `head` the length of its text part. The same files always give the same bytes.

## Errors

```js
try {
  await (await HaTeX.open('paper.zip')).render('#paper');
} catch (error) {
  if (error instanceof HaTeX.Error) show(error.code, error.message);
}
```

| `error.code` | Meaning |
|---|---|
| `'not-found'` | The paper itself can't be read |
| `'bad-archive'` | The file is damaged, or neither a zip nor a tar |
| `'no-source'` | There is no `.tex` file in it |
| `'no-target'` | `render` found no element |

`error.cause` is the error behind it, if there is one.

## `HaTeX.render`

```ts
HaTeX.render(target: Element | string, source: string, options?: Options): Element
```

Renders `source` into `target` and returns the element.

- `target` is an element or a CSS selector; a selector uses the first match. The element's content is replaced.
- The element gets the class `hatex`, which the stylesheet is scoped to.
- It is equivalent to `el.innerHTML = HaTeX.toHTML(source, options); HaTeX.enhance(el, options)`.

Calling `render` again on the same element replaces the document and is cheap: an editor can call it on every keystroke (debounced). TikZ pictures that were already compiled come back from the session cache without compiling again.

```js
const el = HaTeX.render('#post', tex, { zoom: false });
```

## `HaTeX.pages`

```ts
HaTeX.pages(target: string | Element, source: string, options?: PagesOptions): View
paper.pages(target: string | Element, latex: string, options?: PagesOptions): View
```

Sets a document on printed pages and compiles it lazily. The text is laid out first. Figures are downloaded meanwhile, and each joins the layout when it arrives.

```js
const paper = HaTeX.create({ workdir: 'paper/' });
const view = paper.pages('#paper', 'main.tex', {
  onchange: (view) => { count.textContent = `${view.count} pages`; },
});
await view.ready;   // the first pages can be read
await view.done;    // the last figure is in
```

What happens, in order:

1. The first pages are set and shown, then the rest in short steps, so the page stays responsive. Each figure has a stand-in.
2. Up to four figures are downloaded at once, those in view first. The first bytes of a file already tell its size. The pages are then set again from that figure on; those before it are not touched.
3. The figure is drawn into its place. PDF figures are drawn in workers, away from the page.

What the reader is looking at stays where it is while pages change. Fonts that arrive late are handled the same way.

Calling `pages` again on the same element compiles again, but only what changed: equal paragraphs keep their lines, and the pages before the first change stay as they are. An editor can call it after every edit. Documents with TikZ pictures or vertical text are set again as a whole.

The view:

| Member | Description |
|---|---|
| `ready` | Promise: the first pages are there |
| `done` | Promise: every page is set and every figure is in. `false` if the view was closed or replaced first |
| `count`, `setting` | How many pages there are so far; whether more are being set |
| `figures` | `{ done, total }` |
| `sheets()`, `page()` | The elements of the pages; the number of the one in view |
| `reach(element)` | Sets the pages up to this element, to scroll to it. Links inside the document do this themselves |
| `finish()` | Sets all remaining pages now |
| `refresh(element?)` | Sets the pages again, from this element on |
| `fit()` | Fits the pages to the width of the target |
| `close()` | Ends the view and empties the target's pages |

Its options, besides those of [`create`](#hatexcreate) and the [options](#options) below:

| Option | Default | Description |
|---|---|---|
| `onchange(view, what)` | | Called when pages (`'pages'`) or figures (`'figures'`) changed |
| `onrender(view)` | | Called when the HTML is in the target, before the first page is set |
| `scroller` | found | The element that scrolls the pages |
| `html` | | HTML to show in place of the source's own |
| `patch` | `true` | `false` compiles everything again |
| `step`, `pause` | `200`, `30` | How long pages are set at a time, and how long the browser then has for itself, in ms |
| `fontWait` | `4000` | The longest the text waits for its fonts, in ms |

`paper.pages` finds files, styles and KaTeX itself. `HaTeX.pages` takes a source as text and expects KaTeX, its stylesheet and `hatex.css` on the page. Printing the browser page prints the document's pages.

## `HaTeX.toHTML`

```ts
HaTeX.toHTML(source: string | null, options?): string
```

Converts a LaTeX source to an HTML string. It is pure: no DOM, no network, the same input always gives the same HTML, and it works in Node and in workers. `create`, `open` and `render` all go through it. `HaTeX.parse` is the same function under its older name.

| Option | What it is |
|---|---|
| `files` | The paper's files, `{ name: content }` or a `Map`: `\input` files, `.sty`, `.bib` or `.bbl`, and `tikz/<hash>.svg` pictures. Content is text or bytes. Names are found without regard to case. |
| `main` | With `files` and `source` `null`: the file to start from. Without it, HaTeX finds the main file. |
| `bib`, `bbl` | The bibliography as text, or the name of one of the files. |
| `figure` | `(name) => url`: the address to use for a figure. `name` is the file's name in `files` if it is there, and the path as written if not. Without it the path stays as written. |
| `sizes` | `{ name: [width, height] }`, so that the text doesn't move when figures load. |
| `titleBlock` | `false` leaves out the block of `\maketitle`. |
| `idPrefix` | Letters and digits for the element ids, for showing one source twice on a page. |
| `linesOf` | The file whose lines `data-line` counts. By default the main one. |
| `onError` | `(what, error)`: a part was left out, such as an `\input` that isn't in `files`. By default a console warning. |

With `files`, `source` may also be the name of one of them. If there is no `.tex` file at all, it throws a [`HaTeX.Error`](#errors) with the code `no-source`.

A paper that arrives as a zip, unzipped by your own code:

```js
const files = await unzip(blob);               // { 'main.tex': Uint8Array, … }
const html = HaTeX.toHTML(null, {
  files,
  figure: (name) => files[name] && URL.createObjectURL(new Blob([files[name]])),
});
```

[`HaTeX.open`](#hatexopen) does the unzipping too, reads arXiv's `.tar.gz`, and shows figures that browsers can't, such as PDF.

 KaTeX must be available (as a global, or through `use`) for maths, and Prism for highlighting; otherwise formulas come out as their source in `<code>` and code as plain text.

The HTML is the document body only. Put it in an element with the class `hatex`:

```js
article.className = 'hatex';
article.innerHTML = HaTeX.toHTML(tex);
HaTeX.enhance(article);        // optional: see below
```

Element ids start with a prefix made from the source, so two different documents on one page don't clash. For the same source twice, set `idPrefix`; see [Target ids](references.md#clicking-a-reference).

What `toHTML` alone does not do is listed under `enhance`. Without `enhance`, the HTML is a complete, readable document in one column, with no TikZ pictures (their boxes stay empty), and in-document links work as plain anchor jumps.

## `HaTeX.enhance`

```ts
HaTeX.enhance(root: Element, options?: Options): Element
```

Adds the page behaviour to HTML produced by `parse`, e.g. HTML rendered at build time. It returns `root` and:

1. adds the class `hatex` to `root` and remembers `options` for it;
2. sets up slide decks: the deck bar with the Present button (unless `deckBar: false`), double-click to present;
3. runs [`layout`](#hatexlayout): two columns, fitting `\resizebox` content and wide equations, and slide scaling; and runs it again once web fonts have loaded;
4. adds copy buttons to code blocks (unless `copyButtons: false`);
5. makes images and TikZ pictures zoomable (unless `zoom: false`);
6. loads TikZ pictures: from the session cache, from `tikzSvgBase`, or live ([TikZ](tikz.md#how-a-picture-gets-on-the-page));
7. puts the image files into the page as base64 (unless `embedImages: false`; see [`HaTeX.embedImages`](#hatexembedimages)).

Calling it again on the same root is safe. Decks, copy buttons, zoom handlers and pictures that are already set up are skipped.

A few things work for every `.hatex` element on the page, whether it was enhanced or not, because HaTeX listens on `document` from the moment it loads:

- clicks on `\ref`, `\eqref`, `\cite` and footnote links scroll to the target and flash it;
- window resizes re-run `layout` on every `.hatex` element;
- finished TikZJax compiles are picked up.

## `HaTeX.layout`

```ts
HaTeX.layout(root: Element): void
```

Recomputes everything that depends on the rendered width:

- the split into columns in [two-column documents and `multicols`](columns.md);
- the scale of display equations in columns;
- the scale of `\resizebox` and `adjustbox` content;
- the scale of slides, and the shrinking of slides whose content is too tall;
- the splitting of `\jiazhu` notes in `guji`.

It runs on the next animation frame, not synchronously. HaTeX runs it by itself after `render`/`enhance`, when fonts load, on window resize and when a TikZ picture arrives. Call it yourself when the element changes width in any other way:

```js
sidebarToggle.addEventListener('click', () => {
  document.body.classList.toggle('sidebar-open');
  HaTeX.layout(document.querySelector('#post'));
});
```

For a container whose size changes often, a `ResizeObserver` can do it:

```js
new ResizeObserver(() => HaTeX.layout(el)).observe(el);
```

## `HaTeX.pageSetup`

```ts
HaTeX.pageSetup(source: string, options?: { columns?: 1 | 2, style?: (name) => string }): PageSetup
paper.pageSetup(options?): PageSetup      // the same for a paper from create or open
```

The page that pdfLaTeX would print the document on, for an app that shows a paper as sheets. It reads the document class, the conference style, `geometry`, `fullpage`, the font packages, `\setlength`, `\linespread` and `\captionsetup`. All sizes are in CSS pixels. `style(name)` returns the text of a `.sty` or `.cls` file: conference styles keep the words of their running heads there. A paper from `create` or `open` passes its own.

| Field | Meaning |
|---|---|
| `name` | The style: `cvpr`, `neurips`, `corl`, `iclr`, `colm`, `tmlr`, `icml`, `aistats`, `uai`, `acl`, `aaai`, `ijcai`, `ieee`, `ieeejournal`, `ieeecs`, `ieeeconf`, `llncs`, `acm`, `jmlr`, `interspeech` or `icassp`; `article` for everything else |
| `columns`, `columnSep`, `columnWidth` | The columns of the text |
| `width`, `height` | The paper |
| `left`, `top`, `textWidth`, `textHeight` | The text block on it |
| `foot`, `numbered` | How far the page number stands below the text, and whether there is one |
| `floatText`, `floatGap`, `topFraction` | The white around floats, and how much of a column those at its top may fill |
| `floats` | LaTeX's rules for floats: `[\topfraction, \bottomfraction, \textfraction, \floatpagefraction, \dbltopfraction, topnumber, totalnumber, dbltopnumber, bottomnumber]` |
| `running` | What the class prints around the text; see below |
| `tex` | For breaking lines and pages as TeX does: `tolerance`, `hyphen`, `widow`, `club` and the other penalties, `emergency` (`\emergencystretch`), `micro` (microtype is on), `flush` (`\flushbottom`), `rows` (`\allowdisplaybreaks`: the penalty for a page that ends inside a formula), `lineHeight`, and the stretch of the white space |
| `fonts` | The fonts of the page, for `document.fonts.load(…)` before anything is measured |
| `classes`, `vars` | Classes and CSS variables (`--pg-…`) for an element with the class `latex-page` |

`running` holds the heads and feet as HTML: `first`, `odd` and `even`, each `{ head: [left, middle, right], foot: [left, middle, right] }`. `<i data-page></i>` stands for the page number, `<i data-mark="1"></i>` and `"2"` for the current section and subsection. `y` is the baseline of the heads from the top of the page, `rule` the line under them (`[thickness, distance]`, or nothing), and `font` a CSS `font`. `low` (`{ html, rule, extra }`) is the notice at the foot of the first column, such as the ACM permission block, and `notes` lists notices among the footnotes of page 1. They come from the conference style, `fancyhdr`, `\markboth` and `\pagestyle`.

With `latex-page`, `classes` and `vars` on an element inside `.hatex`, `hatex.css` sets the text in there like the PDF: type sizes, line spacing, headings, captions, lists and bibliography. Dealing the text out over sheets is up to the app. [mejistus.github.io](https://github.com/mejistus/mejistus.github.io) is an example: [`pages.js`](https://github.com/mejistus/mejistus.github.io/blob/main/assets/pages.js) fills the pages and places the floats, [`typeset.js`](https://github.com/mejistus/mejistus.github.io/blob/main/assets/typeset.js) breaks the paragraphs into lines. While an element has the attribute `data-hatex-pages`, `HaTeX.layout` leaves its columns to the app.

The text is set in the fonts pdfLaTeX uses, from `dist/fonts/` next to `hatex.css` (1.1 MB in 53 files; a page loads the few it needs).

`paper.measure(element, then?)` reads the size of every figure in an element that is on the page, in the order of the text, and writes it into the `<img>`; `then(images)` is called for each, so that an app can show the text first and make room as the sizes arrive. `paper.measure(html, wait?)` does the same to a string and returns `{ html, rest }`: `rest` is a promise of the HTML with the sizes that took longer than `wait` milliseconds, or `null`.

`\newpage`, `\clearpage`, `\onecolumn` and `\twocolumn` leave an empty `<div class="latex-break" data-break="column|page">`; the last two with `data-columns="1"` or `"2"`, the columns of the pages that follow. `HaTeX.fitDisplays(element | formulas)` scales the displayed formulas that are wider than their column.

## `HaTeX.lint`

```ts
HaTeX.lint(source: string, options?: { frontMatter?: boolean }): Problem[]
type Problem = { line: number, severity: 'error' | 'warning', message: string }
```

Returns the structural problems in a source, sorted by line, with errors before warnings on the same line. `frontMatter: true` also checks the `% ---` front-matter block. The checks and messages are listed in [Checking sources](checking.md).

```js
for (const p of HaTeX.lint(tex)) console.log(`${p.line}: ${p.severity}: ${p.message}`);
```

## `HaTeX.images`

```ts
HaTeX.images(source: string): { path: string, line: number }[]
```

Lists the paths of the `\includegraphics` in a source, with their lines, leaving out `http(s):` and `data:` URLs. Commented-out images and those in verbatim blocks are not listed. Use it to check that the files exist; see [Checking sources](checking.md#images).

## `HaTeX.standalone`

```ts
HaTeX.standalone(source: string, options?: StandaloneOptions): Promise<string>
```

Renders a source to the text of **one HTML file that needs nothing else**: images, KaTeX's stylesheet and fonts, `hatex.css`, `hatex.js` and the TikZ pictures are inside. It can be mailed, put on any server, or opened from disk without a connection. It works in a browser and in Node.

```js
// In a browser: a "save" button
const html = await HaTeX.standalone(tex);
const a = document.createElement('a');
a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
a.download = 'paper.html';
a.click();
```

For Node, see [One file to share](node.md#one-file-to-share).

It takes the options of `parse`, the page options `copyButtons`, `deckBar`, `zoom`, `animate`, `tikzSvgBase`, `tikzLive` and `tikzjaxBase`, and these:

| Option | Default | Description |
|---|---|---|
| `base` | the page; in Node, the working directory | What image paths and `tikzSvgBase` are relative to: a URL, or a folder in Node. |
| `title` | the front matter's `title`, or `\title` | The page title. |
| `lang` | `zh` if the source has Chinese text, else `en` | The page's `lang`. |
| `theme` | none | `'dark'` or `'auto'`; see [Theming](theming.md). |
| `css` | none | Extra CSS, after HaTeX's own. |
| `katexCss` | the page's own KaTeX stylesheet, or jsDelivr's | URL (or, in Node, path) of `katex.min.css`, with its `fonts/` next to it. |
| `hatexBase` | where `hatex.js` was loaded from | URL or folder, ending in `/`, that has `hatex.js` and `hatex.css`. Needed when a bundler has moved the library. |
| `read` | none | As for [`embedImages`](#hatexembedimages); it is asked for the other files too. |
| `onError` | a console warning | `(what, error) => void`, called for each image, font or picture that couldn't be embedded. The file then still links to it. |

The promise is rejected if one of the stylesheets or `hatex.js` can't be read. **TikZ pictures** are included if they were compiled in this session or are saved under `tikzSvgBase` ([Pre-rendering](tikz.md#pre-rendering)); any other is reported to `onError`, and the reader's browser compiles it, which needs a connection.

The KaTeX fonts and the script make a file about 570 KB before any images.

## `HaTeX.embedImages`

```ts
HaTeX.embedImages(target: Element | string, options?: { base?, read?, onError? }): Promise<Element | string>
```

Replaces the `src` of every `\includegraphics` image with the file as a base64 `data:` URI. `render` and `enhance` do this by themselves, so you need it for two things:

- **waiting** until a rendered page is complete: `await HaTeX.embedImages(root)`;
- **HTML strings**: `await HaTeX.embedImages(HaTeX.parse(tex), { base: 'posts/' })` returns a new string, also in Node.

A string that contains `<` is HTML; any other string is a selector. An image that can't be read keeps its path and is reported to `onError`, or in the console. For an element, `hatex:images` is fired at the end.

`read` lets you supply the files yourself, for example from an editor's unsaved uploads. It gets the path as written in the source and returns the file (a `Response`, `Blob`, `ArrayBuffer` or typed array, or a promise of one), or nothing to have HaTeX read it as usual. On a page, files are remembered per `read` function, so pass the same function each time.

## `HaTeX.tikzSvgs`

```ts
HaTeX.tikzSvgs(root: Element): { hash: string, file: string, svg: string }[]
```

Returns the TikZ pictures in `root` that were compiled live during this session, one entry per distinct picture: `file` is `<hash>.svg`, and `svg` is the file content (exactly what TeX produced, ending with a newline). Save them under your `tikzSvgBase` so that readers skip compiling; see [Pre-rendering](tikz.md#pre-rendering). Pictures that were loaded from files are not included.

## `HaTeX.use`

```ts
HaTeX.use(libs: { katex?: object, Prism?: object }): HaTeX
```

Supplies KaTeX and Prism when they aren't globals, as in Node or with a bundler. It sets `window.katex` and `window.Prism` (i.e. `globalThis` outside a browser) and returns `HaTeX`, so calls can be chained. Call it before `parse` or `render`.

```js
import katex from 'katex';
import Prism from 'prismjs';
import 'prismjs/components/prism-python.js';
import HaTeX from 'hatex';

HaTeX.use({ katex, Prism });
```

## `HaTeX.Bib`

Helpers for turning references into `\bibitem` lines. None of them needs a DOM.

### `Bib.parse(text)`

```ts
Bib.parse(text: string): { type: string, key: string, fields: Record<string, string> }[]
```

Parses BibTeX. Entry types and field names are lowercased, braces in values are removed and whitespace is collapsed.

```js
HaTeX.Bib.parse('@article{ho2020, author = {Ho, Jonathan and Jain, Ajay}, title = {{Denoising} Diffusion}, year = 2020}');
// → [{ type: 'article', key: 'ho2020', fields: { author: 'Ho, Jonathan and Jain, Ajay', title: 'Denoising Diffusion', year: '2020' } }]
```

### `Bib.format(entry)`

```ts
Bib.format(entry): string
```

Formats a parsed entry as a `\bibitem` line: `\bibitem{key} Authors. Title. In \emph{Venue}, Year.`

- Authors are abbreviated to initials ("J. Ho"). More than six authors become the first three and "et al.".
- The venue is the first of `booktitle`, `journal`, `journaltitle`, `school`, `institution` and `publisher` (unless the publisher is arXiv). For an arXiv paper without a venue, it is `arXiv:<id>`, found from `eprint`, the DOI or the URL.
- The key is the entry's own key, unless it is a URL or a DOI; then `Bib.key` makes one.

### `Bib.key(entry)`

Returns the entry's key, or makes a readable one from the first author's last name, the year and the first significant word of the title: `ho2020denoising`.

### `Bib.lookup(text)`

```ts
Bib.lookup(text: string): Promise<Entry[]>
```

Fetches BibTeX for a DOI or an arXiv id and parses it. It accepts `10.1000/xyz`, `https://doi.org/10.1000/xyz`, `2006.11239`, `arXiv:2006.11239v2` and `https://arxiv.org/abs/2006.11239`. Every lookup goes to `https://doi.org/<doi>` with `Accept: application/x-bibtex`; arXiv ids go through arXiv's DOIs (`10.48550/arXiv.<id>`), because browsers can reach doi.org but not arXiv's own API. It rejects with an `Error` when the text is neither a DOI nor an arXiv id, when nothing is found (404) or when the response isn't BibTeX.

```js
const [entry] = await HaTeX.Bib.lookup('10.48550/arXiv.2006.11239');
source += '\n' + HaTeX.Bib.format(entry);
```

### `Bib.isLookup(text)`

Returns true when the text looks like a DOI or an arXiv id and not like BibTeX (BibTeX contains `@`). Use it to decide whether pasted text should be looked up or parsed.

### `Bib.authorList(raw)`

Splits a BibTeX author field into names in reading order: `"Ho, Jonathan and Jain, Ajay"` → `["Jonathan Ho", "Ajay Jain"]`.

---

## Options

Options are passed to `render` and `enhance`, and apply to that root.

| Option | Default | Description |
|---|---|---|
| `tikzSvgBase` | `'tikz/'` | URL prefix of pre-rendered TikZ pictures, loaded as `<tikzSvgBase><hash>.svg`. Relative prefixes are relative to the page. `null` skips the lookup, and every picture is compiled live. |
| `tikzLive` | `true` | Compile pictures that have no SVG in the browser with TikZJax. `false` leaves them empty (`data-tikz-state="missing"`). |
| `tikzErrors` | `false` | Show TeX's error in place of a picture that fails to compile, and fire `hatex:tikz-error`. It works by wrapping `console.log`/`warn`/`error` (TikZJax prints TeX's log there), so it is meant for editors. |
| `tikzjaxBase` | `'https://cdn.jsdelivr.net/npm/@drgrice1/tikzjax@1.0.0-beta24/dist/'` | Where `tikzjax.js` and `fonts.css` come from, for self-hosting. Keep the trailing slash. |
| `embedImages` | `true` | Put the files of `\includegraphics` into the page as base64. `'lazy'` does it for each image when it comes near the screen. `false` leaves ordinary links that load lazily. |
| `base`, `read`, `onError` | none | How images are read; see [`HaTeX.embedImages`](#hatexembedimages). |
| `pdfjsBase` | PDF.js 4.10.38 on jsDelivr | The folder `pdf.min.mjs` comes from; it is loaded for PDF figures only, on the page and in the workers that draw them. |
| `tikzRead` | none | `(hash) => svg`, or a promise of it: supplies the pre-rendered TikZ pictures instead of `tikzSvgBase`. |
| `copyButtons` | `true` | Add a "copy" button to each code block. |
| `deckBar` | `true` | Show the bar above a slide deck (slide count, "double-click one to present from it", **Present** button). With `false` the deck starts with its first slide; a double-click on a slide still presents from it. |
| `zoom` | `true` | Open an image or TikZ picture in a full-window overlay when it is clicked. |
| `bib` | none | The text of a `.bib` file. `\bibliography{…}` becomes the list of the entries the text cites; see [Papers](papers.md#citations-and-the-bibliography). For `render` and `parse`. |
| `bst` | none | The text of the `.bst` file for `bib`. The common styles need none. For `render` and `parse`. |
| `bbl` | none | The text of a `.bbl` file, which replaces `\bibliography{…}` as it is. For `render` and `parse`. |
| `titleBlock` | `true` | `false` leaves out the title block that `\maketitle` shows ([Papers](papers.md#the-title-block)). For `render` and `parse`. |
| `animate` | `true` | `false` makes in-document links jump without smooth scrolling or flashing, and the zoom overlay open and close without a fade. The reader's `prefers-reduced-motion` setting has the same effect. |

## Events

The TikZ events are dispatched on the picture's box (`.latex-tikz`) and `hatex:images` on the root. They bubble, so they can be caught on the root or on `document`.

| Event | `detail` | When |
|---|---|---|
| `hatex:tikz` | `{ hash, svg }` | A picture has been compiled live. `svg` is the file content, as in `tikzSvgs`. |
| `hatex:tikz-error` | `{ hash, message }` | A picture failed to compile. Only with `tikzErrors: true`. |
| `hatex:images` | `{ failed }` | The images have been embedded. `failed` lists the paths that couldn't be. |

```js
el.addEventListener('hatex:tikz', (e) => saveFile(`tikz/${e.detail.hash}.svg`, e.detail.svg));
```

## Source lines

The output keeps track of where everything came from, so a preview can be linked back to the source:

- every block element (paragraph, heading, list, table, float, theorem, …) has `data-line`, the line in the source where it starts;
- list items, table rows, bibliography entries and captions have their own `data-line`;
- inside a block, an empty `<span class="latex-line" data-line="n">` marks where each later source line begins.

Lines count from 1, and they stay correct in two-column documents, slides and vertical text.

To find the source line of a click, take the last `[data-line]` element that starts at or before the clicked node:

```js
out.addEventListener('dblclick', (e) => {
  let line = null;
  for (const m of out.querySelectorAll('[data-line]')) {
    const before = m.contains(e.target) ||
      (m.compareDocumentPosition(e.target) & Node.DOCUMENT_POSITION_FOLLOWING);
    if (!before) break;
    line = Number(m.dataset.line);
  }
  if (line) goToLine(line);
});
```

## Building an editor

[`examples/editor.html`](../../examples/editor.html) is a complete editor in about 150 lines. Its core:

```js
let timer;
textarea.addEventListener('input', () => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    const keep = out.scrollTop;
    HaTeX.render(out, textarea.value, { tikzSvgBase: null, tikzErrors: true });
    out.scrollTop = keep;                        // re-rendering keeps the reader's place
    showProblems(HaTeX.lint(textarea.value));
  }, 300);
});
```

- `tikzSvgBase: null` compiles every picture live, so that you see your edits rather than an old SVG; the session cache means that each version of a picture compiles only once.
- `tikzErrors: true` shows TeX errors in place of broken pictures.
- `HaTeX.lint` gives the problem list, and the [source lines](#source-lines) let a double-click jump to the source.
- `HaTeX.tikzSvgs(out)` gives the compiled pictures to save for publishing.

## Several documents on one page

Each `render` or `parse` call is independent: numbering, labels, macros and footnotes don't leak from one document to another, and the ids can't clash. Options are remembered per root. The TikZ session cache is shared, so the same picture in two documents compiles once.

---
Previous: [Vertical Chinese](vertical-chinese.md) · [Contents](README.md) · Next: [Theming](theming.md)
