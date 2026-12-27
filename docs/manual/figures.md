# Figures and images

## Images

```latex
\includegraphics[width=0.6\linewidth]{assets/plot.png}
```

`\includegraphics` becomes an `<img>`, and its `alt` text is the file name. On the page, the file itself is then put into the HTML as a base64 `data:` URI ([below](#images-inside-the-html)). The options are:

| Option | Result |
|---|---|
| `width=0.6\linewidth` (also `\textwidth`, `\columnwidth`, `\hsize`) | `width: 60%` of the containing block |
| `width=5cm` (`cm`, `mm`, `in`, `pt`, `em`, `px`) | That width |
| `height=3cm` | That height |
| `scale=0.5` | `width: 50%`, if there is no `width`. The largest is 100%. |
| Anything else (`angle`, `trim`, `clip`, `keepaspectratio`, `page`) | Ignored |

Without options, an image is shown at its natural size, but never wider than its container.

**Paths are relative to the page, not to the `.tex` file.** HaTeX doesn't know where the source came from. If the page is `/posts/a.html` and it fetches `/posts/src/a.tex`, then `\includegraphics{fig.png}` loads `/posts/fig.png`. Absolute URLs (`https://…`) and `data:` URIs work too.

**The file extension** can be left out in a paper from [`HaTeX.create`](api.md#hatexcreate) or [`HaTeX.open`](api.md#hatexopen): the paper looks for `plot.pdf`, `plot.png` and so on, also in the folders of `\graphicspath`. With `HaTeX.render` alone, write it out.

**On printed pages** ([`HaTeX.pages`](api.md#hatexpages)) the text doesn't wait for figures: each one joins the layout when it has been downloaded.

**PDF figures** are drawn by [PDF.js](https://mozilla.github.io/pdf.js/), loaded from jsDelivr when a paper has one (option `pdfjsBase`). In Node, `pdftocairo` (Poppler) draws them. EPS figures need Ghostscript in Node and can't be shown in a browser.

**A missing figure** leaves a placeholder with its name (class `latex-missing`), so the caption and the text keep their place.

`HaTeX.images(source)` lists the local image paths in a source, so a build step can check that they exist; see [Checking sources](checking.md#images).

Clicking an image opens it full-size in an overlay, and a click or Esc closes it. The `zoom: false` [option](api.md#options) turns this off.

### Images inside the HTML

You write an ordinary `\includegraphics`; `HaTeX.render` and `HaTeX.enhance` read the file and replace the image's `src` with its content, `data:image/png;base64,…`. The document then no longer depends on the image files.

- To get **one HTML file to share**, with the images, fonts, styles and TikZ pictures all inside, use [`HaTeX.standalone`](api.md#hatexstandalone).
- An image that can't be read keeps its path, and the console says why: the file is missing, it is an EPS, the page was opened from disk (`file://`, where browsers forbid reading other files), or it is on another site that doesn't allow it (CORS).
- Base64 is a third larger than the file, and all images are read at once rather than as the reader scrolls. `embedImages: 'lazy'` reads each one as it comes near the screen. For a page with many large images that nobody needs to save, `embedImages: false` ([option](api.md#options)) keeps ordinary links with lazy loading.

## Figures

```latex
\begin{figure}[htbp]
  \centering
  \includegraphics[width=0.6\linewidth]{assets/plot.png}
  \caption{Training loss.}\label{fig:loss}
\end{figure}
```

- A float becomes a `<figure>` with centred content, and its caption becomes a `<figcaption>`.
- **It is numbered only if it has a `\caption`.** Figures, tables and algorithms each have their own counter ("Figure 1", "Table 1", "Algorithm 1").
- The caption appears where you wrote it, above or below the content.
- `\caption[short]{…}` shows the long caption. `\caption*{…}` has no number, and `\captionof{figure}{…}` gives a caption outside a float.
- `\captionsetup{…}` sets `labelsep`, `labelformat=empty`, `name`, `justification` and `singlelinecheck`, and `\renewcommand{\figurename}{Fig.}` changes the word.
- `\ContinuedFloat` keeps the number of the float before, and `\DeclareNewFloatType` or `\newfloat` makes a new kind of float with its own counter.
- As in LaTeX, a caption that fits on one line is centred, and a longer one fills the width and is justified. `\captionsetup{justification=centering}`, or `\centering` at the start of the caption, centres all of its lines.
- `\label` inside the float, before or after the caption, makes the float the target of `\ref`.
- The placement (`[htbp]`, `[H]`) changes nothing in the normal view. Floats stay where they are in the source, unless an app lays the paper out in pages: the placement is kept as `data-place` for that ([`HaTeX.pageSetup`](api.md#hatexpagesetup)).
- `wrapfigure` and `wraptable` stand at the side they ask for (`{r}{0.4\textwidth}`), and the text flows around them. On a narrow screen, in columns and in slides they are ordinary figures. `\textwidth` and `\columnwidth` in there are the page's, `\linewidth` is the box's, as in LaTeX.
- A float with more than one `\caption` has a number for each, and a `\label` names the caption before it.
- `overpic` puts its `\put(x,y){…}` texts over the picture.
- `figure*` is the same as `figure`, except that in a [two-column layout](columns.md) it spans both columns.

A figure can hold anything: images, [TikZ pictures](tikz.md), tables, code, several of them side by side.

## Sub-figures

```latex
\begin{figure}
  \centering
  \begin{subfigure}[b]{0.45\linewidth}
    \includegraphics[width=\linewidth]{a.png}
    \caption{Before}\label{fig:before}
  \end{subfigure}
  \hfill
  \begin{subfigure}[b]{0.45\linewidth}
    \includegraphics[width=\linewidth]{b.png}
    \caption{After}\label{fig:after}
  \end{subfigure}
  \caption{Before and after.}\label{fig:both}
\end{figure}
```

- `subfigure` and `subtable` get the captions (a), (b), (c), … in order within their float.
- `\ref{fig:after}` gives "1b", and `\ref{fig:both}` gives "1". `\autoref{fig:after}` gives "Figure 1b".
- The width argument sets the sub-figure's width, e.g. `0.45\linewidth` gives 45%. The position option (`[b]`, `[t]`) is dropped, and sub-figures are aligned at the top.
- Sub-figures sit side by side while they fit, and wrap otherwise. `\hfill` and `\quad` between them are dropped. The space between them is fixed by the stylesheet.

## Minipages

```latex
\begin{figure}
  \begin{minipage}{0.48\linewidth}
    \includegraphics[width=\linewidth]{a.png}
    \caption{First}\label{fig:first}
  \end{minipage}\hfill
  \begin{minipage}{0.48\linewidth}
    \includegraphics[width=\linewidth]{b.png}
    \caption{Second}\label{fig:second}
  \end{minipage}
\end{figure}
```

- A **captioned `minipage` inside a float** is a float of its own, as in LaTeX: the example gives "Figure 1" and "Figure 2" side by side. The outer figure needs no caption.
- A `minipage` **without a caption**, inside or outside a float, is just a box of the given width. Two minipages side by side are an easy way to put an image next to a table.
- Widths are read as for sub-figures: `0.48\linewidth` gives 48%, `5cm` gives 5cm.
- Boxes that follow each other form a **row** (`<div class="latex-row">`). They stay on one line while they fit; a blank line or `\\` starts a new row. `\hfill` between them takes the rest of the line, so the outer boxes touch the margins.
- `[t]` puts the first lines of the boxes level (a picture counts as a line, so the feet of the pictures are level), `[b]` the last lines, `[c]` the middles. Sub-figures are `[b]` unless told otherwise.

## Floats in slides and columns

In [slides](slides.md), floats have smaller margins and captions, and their content is scaled with the slide. In [two columns](columns.md), a `figure` stays in its column and its pictures shrink to the column width, while `figure*` spans the page.

---
Previous: [Tables](tables.md) · [Contents](README.md) · Next: [TikZ](tikz.md)
