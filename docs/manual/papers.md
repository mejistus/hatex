# Papers

HaTeX is made for putting research papers on the web, in computer science and AI in particular. Hand it the LaTeX source of a paper written with a conference template and it renders the paper as it is: the title block, two columns where the template has them, numbered equations, tables, figures, algorithms, citations and the bibliography, and the appendix.

```js
HaTeX.create('paper/').render('#paper', 'main.tex');
```

The `\input` files, the figures and the bibliography are read from `paper/`; see [`HaTeX.create`](api.md#hatexcreate).

## Conference templates

The template's own packages and commands (`\usepackage[final]{neurips_2024}`, `\iclrfinalcopy`, `\icmltitlerunning`, `\pdfinfo`, `\def\paperID`, …) are read where they matter and otherwise skipped without leaving text behind.

| Template | Columns | Title block | Citations |
|---|---|---|---|
| NeurIPS | one | `\title`, `\author` with `\And` / `\AND`, `\thanks` | natbib, author–year |
| ICLR | one | `\title`, `\author` with `\And` / `\AND`, `\thanks` | natbib, author–year |
| ICML | two (`\twocolumn[…]`) | `\icmltitle`, `\icmlauthor`, `\icmlaffiliation`, `\icmlsetsymbol`, `\icmlcorrespondingauthor` | natbib, author–year |
| CVPR, ICCV | two (class option) | `\title`, `\author` with `\and` | numbers |
| ACL, EMNLP, NAACL | two (the `acl` style) | `\title`, `\author` with `\And` / `\AND` | natbib, author–year |
| AAAI | two (the `aaai…` style) | `\title`, `\author`, `\affiliations` | numbers |
| IJCAI | two (the `ijcai…` style) | `\title`, `\author` | numbers |
| IEEE (`IEEEtran`) | two, unless `onecolumn` | `\title`, `\author` | numbers |
| TMLR, JMLR, COLM, CoRL, AISTATS, UAI | as the template | `\title`, `\author`, `\aistatstitle`, `\name` / `\addr` | natbib, author–year |
| MICCAI, ECCV (`llncs`) | one | `\title`, `\author`, `\inst`, `\institute` | numbers |
| ICASSP, Interspeech, ICRA | two | `\title`, `\name`, `\address`, `\author` | numbers |
| ACM (`acmart`) | two with `sigconf` / `sigplan` | `\title`, `\author` | numbers |

The citation column is what the template asks for. As with natbib, a bibliography whose labels have no author and year (`plain`, `ieeetr`) is cited by numbers.

A paper that loads packages of its own may use commands HaTeX doesn't know: they [degrade](documents.md) to their text. Look through the rendered paper once, and see [Limitations](troubleshooting.md).

## The title block

`\maketitle` shows the title, the authors and, if set, the date (a bare `\today` is left out, as conference styles do):

- Authors separated by `\and`, `\And` or `\AND` are set side by side. Within an author, `\\` breaks the lines: name first, then affiliation and e-mail.
- `\thanks{…}` becomes a symbol (\*, †, ‡, …) after the name, and its text a note under the authors.
- ICML's authors are listed on one line with affiliation numbers and symbols, followed by the numbered affiliations, "Equal contribution" when `equal` is used, and the correspondence line. ICML has no `\maketitle`: the block stands where `\icmltitle` is.
- AAAI's `\affiliations{…}` is shown under the authors.

In a two-column paper the title block spans both columns, like the abstract. When the page already shows the title, leave the block out with `titleBlock: false`:

```js
HaTeX.render('#paper', tex, { titleBlock: false });
```

## Formulas, theorems and boxes

On the pages of a paper these follow TeX and the venue's style, since they decide where a page ends:

- **A wide formula** is treated as TeX does it. The formula moves left to make room for its number, then its spaces shrink a little; if that isn't enough, the number goes on a line of its own below. A formula that is wider than the column sticks out, as it does in the PDF.
- **The space around a formula** is the short one when the line above ends before the formula starts.
- **`\vspace` around a formula** works as in TeX: before `\begin{equation}` it changes the space above the formula, inside the environment the space below it, and inside `align` it does nothing.
- **A blank line before a formula** starts a paragraph, which leaves an empty line above the formula.
- **Theorems and proofs** have the spacing and the heads of the venue: those of `amsthm` if the paper loads it, otherwise those of LaTeX's own `\newtheorem` (all of the head bold, no full stop). A style's or a paper's own `proof` environment is used.
- **`tcolorbox`** with `float` or `float*` is a float, placed like a figure.
- **`\\` at the end of a paragraph** leaves an empty line.

## Citations and the bibliography

[`HaTeX.create`](api.md#hatexcreate) finds the bibliography by itself: the `.bib` files the source names, or else the `.bbl` with the paper's name. To choose, pass one as an option, by file name or as text (`HaTeX.render` and `HaTeX.parse` read no files and take only the text):

| Option | What it is | Where it comes from |
|---|---|---|
| `bib` | The `.bib` database | Your `refs.bib` |
| `bst` | The bibliography style's program | The `.bst` that `\bibliographystyle` names |
| `bbl` | The bibliography BibTeX produced | `main.bbl` next to the source; arXiv includes it in every source download |

A `.bib` or a `.bbl` takes the place of `\bibliography{…}` (or biblatex's `\printbibliography`) in the text:

- From a **`.bbl`**, the entries are exactly the ones in the file, formatted as the paper's `.bst` formatted them.
- From a **`.bib`**, HaTeX does what BibTeX does: it runs the `.bst` that `\bibliographystyle` names, with `@string`, `crossref` and `\nocite{*}`, and gets the same entries in the same order. The `.bst` is the paper's own if it has one. These need no file: `plain`, `abbrv`, `unsrt`, `alpha`, `acm`, `siam`, `ieeetr`, `apalike`, `plainnat`, `abbrvnat`, `unsrtnat`, `elsarticle-num`, `elsarticle-num-names`, `elsarticle-harv`, `splncs04`, `IEEEtran`, `IEEEtranN`, `ACM-Reference-Format`.
- **Without a style** (none is named, its `.bst` is missing, or the paper uses biblatex) the entries have one plain format: authors, title, venue, year.

With natbib labels (from a `.bbl`, or built from a `.bib`), citations are author–year, as natbib sets them:

| Command | Result |
|---|---|
| `\citet{vaswani2017}` | Vaswani et al. (2017) |
| `\citep{vaswani2017}` | (Vaswani et al., 2017) |
| `\citep{a,b}` | (Vaswani et al., 2017; He et al., 2016) |
| `\citep[see][Sec.~3]{a}` | (see Vaswani et al., 2017, Sec. 3) |
| `\citet[p.~5]{a}` | Vaswani et al. (2017, p. 5) |
| `\citealp{a}` | Vaswani et al., 2017 |
| `\citeauthor{a}`, `\citeyear{a}`, `\citeyearpar{a}` | Vaswani et al., 2017, (2017) |
| `\cite{a}` | as `\citet` |

Each citation links to its entry. Without a bibliography, `\bibliography{…}` produces nothing and citations show their keys; see [Cross-references, citations and footnotes](references.md).

## From an arXiv source

Download the source ("Other formats" → "Download source") and put the file, as it is, on your site:

```js
const paper = await HaTeX.open('2601.01234.tar.gz', { embedImages: 'lazy' });
await paper.render('#paper');
```

An [item](items.md) (`paper.pack()`) loads faster, since the figures are fetched one by one. A folder works too: `HaTeX.create('folder/').render('#paper', 'main.tex')`.

With `acmart`, the ACM Reference Format is printed under the abstract, the concepts and the keywords, unless the paper says `nonacm` or `\settopmatter{printacmref=false}`. The number of pages in it is filled in once the pages are made; a plain web page leaves it out.

HaTeX 3 was checked against 75 papers from arXiv, three from most of the venues above and from TMLR, JMLR, COLM, CoRL, AISTATS, UAI, ACM MM, MICCAI, ICASSP, Interspeech, ICRA, KDD and the Web Conference: every formula, reference and figure in them renders.

---
Previous: [Getting started](getting-started.md) · [Contents](README.md) · Next: [Items](items.md)
