# Items: a paper in one file

An **item** is a paper, post or slide deck in one zip file: the text first, the figures after it. A page can show the text at once and load each figure when the reader gets to it, all from the one file.

```js
const paper = await HaTeX.open('items/my-paper.zip', { embedImages: 'lazy' });
await paper.render('#paper');
```

## What is in it

```
my-paper.zip
├─ item.json        text     written by the tool; optional
├─ main.tex         text     the paper
├─ sections/*.tex   text     \input files, .bib, .bbl, .sty: as you like
├─ assets/…         assets   figures: .png .jpg .svg .webp .gif .pdf
└─ tikz/<hash>.svg  assets   compiled TikZ pictures; optional
```

- **`main.tex`** is the only file an item must have. A paper with a conference template works as it is.
- **Paths** in `\includegraphics` and `\input` start at the top of the zip: `\includegraphics{assets/plot.pdf}`.
- **The title, date and tag** are in the front matter, comment lines at the top of `main.tex` that LaTeX ignores:

  ```latex
  % ---
  % title: What I learned
  % date: 2026-01-31
  % tag: Math
  % excerpt: One sentence for lists and link previews.
  % ---
  ```

  Without it, the title is `\title{…}` and the excerpt is the start of the abstract.

A zip you make by hand is fine: the order of the files and `item.json` only make it faster.

## What makes it fast

A zip has a list of its files at the end, and each file can be read by its place. The writer (`HaTeX.pack`) uses this:

1. All text files come first, compressed. The length of this part is called `head`. A page that knows `head` gets the whole text with one [range request](https://developer.mozilla.org/docs/Web/HTTP/Range_requests), `bytes=0-(head-1)`.
2. The assets follow, stored as they are. The reader fetches the list at the end once, then the bytes of each figure as it comes near the screen.
3. `item.json` has the size of every image, so the page doesn't jump when one arrives:

   ```json
   { "item": 1, "main": "main.tex", "sizes": { "assets/plot.png": [1200, 800] } }
   ```

   `item` is the version of the format. Any other fields are free for your own site.

GitHub Pages, nginx, Apache, Caddy and the CDNs answer range requests. With a server that doesn't, such as `python -m http.server`, HaTeX gets the whole file and everything still works.

## Making one

In JavaScript, in a browser or in Node:

```js
const { bytes, head } = await HaTeX.pack({
  'main.tex': source,
  'assets/plot.png': pngBytes,
});
```

An existing paper, such as an arXiv download, becomes an item with `(await HaTeX.open('2601.01234.tar.gz')).pack()`. Or zip the folder with any program.

A site with many items needs a list with the title and `head` of each. HaTeX leaves its form to you; [mejistus.github.io](https://github.com/mejistus/mejistus.github.io) keeps one in `items/index.json` and has a GitHub Action that rebuilds it.

---
Previous: [Papers](papers.md) · [Contents](README.md) · Next: [How HaTeX reads a document](documents.md)
