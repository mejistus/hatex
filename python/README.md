# HaTeX for Python

LaTeX papers and beamer slides to HTML, with [HaTeX](https://mejistus.github.io/hatex/).

```sh
pip install git+https://github.com/mejistus/hatex
```

```python
import hatex

paper = hatex.create(workdir="/path/")
latex = paper.read("demo.tex")
html = paper.parse(latex)
```

A paper in one file, a zip or an arXiv source as downloaded:

```python
paper = hatex.open("2601.01234.tar.gz")
print(paper.meta["title"])
html = paper.standalone()
```

Only the conversion, with the paper's files handed in as text:

```python
html = hatex.to_html(latex, files={"intro.tex": intro, "refs.bib": bib})
```

With `create` and `open`, `\input` files, images, the `.bib` (or `.bbl`) and saved TikZ pictures are read from `workdir`. A missing file gives a Python warning, and the rest is rendered.

| Call | Returns |
|---|---|
| `hatex.to_html(latex, files=None)` | HTML from strings; reads no files, and images stay links |
| `paper.read(name)` | The text of a file in the workdir |
| `hatex.open(path)` | A paper in one file. `latex` can be left out below, and it has `main`, `meta` and `files` |
| `paper.parse(latex)` | The HTML of the document, images inside, for a page that has KaTeX's stylesheet and `hatex.css` |
| `paper.standalone(latex)` | One complete HTML file to open or share |
| `paper.lint(latex)` | A list of problems, each with `file`, `line`, `severity` and `message` |

`latex` can also be the name of a `.tex` file: `paper.parse("demo.tex")`. To save a file you can open:

```python
from pathlib import Path
Path("demo.html").write_text(paper.standalone("demo.tex"), encoding="utf-8")
```

The [options](https://mejistus.github.io/hatex/docs/api.html#options) are HaTeX's own in snake_case, for example `hatex.create("paper/", bib="refs.bib", embed_images=False)`.

It needs Python 3.9 and [Node.js](https://nodejs.org) 20.16 or later, which runs HaTeX. KaTeX is included (MIT License); nothing is installed from npm. Code blocks are not highlighted, and TikZ pictures without a saved SVG are compiled in the reader's browser.
