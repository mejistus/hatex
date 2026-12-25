"""LaTeX papers to HTML.

    import hatex

    paper = hatex.create(workdir="/path/")
    latex = paper.read("demo.tex")
    html = paper.parse(latex)

    html = hatex.to_html(latex)                 # only the conversion, no files
    html = hatex.open("paper.zip").parse()      # or an arXiv source, .tar.gz

HaTeX itself is JavaScript; each call runs it with Node.js (20.16 or later).
"""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import warnings
from pathlib import Path
from typing import Any

__all__ = ["to_html", "create", "open", "Paper", "PaperFile", "HatexError"]

_HERE = Path(__file__).resolve().parent


class HatexError(RuntimeError):
    """HaTeX could not run, or could not render the paper."""


def _library() -> Path:
    # Inside the installed package, or in the repository's dist/.
    for folder in (_HERE / "dist", _HERE.parent.parent / "dist"):
        if (folder / "hatex.js").is_file():
            return folder / "hatex.js"
    raise HatexError("hatex.js is missing from the installation")


def _camel(name: str) -> str:
    return re.sub(r"_([a-z])", lambda m: m.group(1).upper(), name)


def _run(node: str | None, request: dict[str, Any]) -> Any:
    node = node or shutil.which("node")
    if not node:
        raise HatexError("Node.js was not found; install it (https://nodejs.org) or pass node='/path/to/node'")
    request = {"hatex": str(_library()), **request}
    done = subprocess.run([node, str(_HERE / "bridge.cjs")], input=json.dumps(request).encode(), capture_output=True)
    try:
        answer = json.loads(done.stdout)
    except ValueError:
        raise HatexError(done.stderr.decode(errors="replace").strip() or f"node ended with code {done.returncode}") from None
    if "error" in answer:
        raise HatexError(answer["error"])
    for problem in answer["problems"]:
        warnings.warn(f"HaTeX: {problem}", stacklevel=4)
    return answer["result"]


def to_html(
    latex: str | None,
    files: dict[str, str] | None = None,
    *,
    node: str | None = None,
    **options: Any,
) -> str:
    """LaTeX to HTML and nothing else: no file is read, images stay links.

    `files` maps names to the text of the paper's other files. With
    latex=None the main one is found among them.
    """
    options = {_camel(k): v for k, v in options.items()}
    return _run(node, {"method": "toHTML", "latex": latex, "options": {**options, **({"files": files} if files is not None else {})}})


class Paper:
    """A paper whose files (\\input, images, .bib, tikz/) are in `workdir`."""

    def __init__(self, workdir: str | os.PathLike[str] = ".", *, node: str | None = None, **options: Any):
        self.workdir = Path(workdir).expanduser().resolve()
        if not self.workdir.is_dir():
            raise NotADirectoryError(f"workdir is not a folder: {self.workdir}")
        self._node = node
        self._options = options
        self._names: dict[str, str] = {}  # text handed out by read() -> file name

    def __repr__(self) -> str:
        return f"hatex.create(workdir={str(self.workdir)!r})"

    def read(self, name: str | os.PathLike[str]) -> str:
        """The text of a file in the workdir."""
        text = (self.workdir / name).read_text(encoding="utf-8")
        if str(name).endswith(".tex"):
            self._names[text] = str(name)
        return text

    def parse(self, latex: str, **options: Any) -> str:
        """LaTeX (or the name of a .tex file in the workdir) to HTML, images inside."""
        return self._call("parse", latex, options)

    def standalone(self, latex: str, **options: Any) -> str:
        """LaTeX to one complete HTML file: styles, fonts, images and script inside."""
        return self._call("standalone", latex, options)

    def lint(self, latex: str, **options: Any) -> list[dict[str, Any]]:
        """Problems in the source: [{file, line, severity, message}]."""
        return self._call("lint", latex, options)

    def _call(self, method: str, latex: str, options: dict[str, Any]) -> Any:
        merged = {_camel(k): v for k, v in {**self._options, **options}.items()}
        return _run(self._node, {
            "method": method,
            "latex": latex,
            "name": self._names.get(latex),
            "options": {**merged, "workdir": str(self.workdir)},
        })


class PaperFile:
    """A paper in one file: a zip (a HaTeX item) or an arXiv source."""

    def __init__(self, path: str | os.PathLike[str], *, node: str | None = None, **options: Any):
        self.path = Path(path).expanduser().resolve()
        if not self.path.is_file():
            raise FileNotFoundError(f"no such file: {self.path}")
        self._node = node
        self._options = options
        self._about: dict[str, Any] | None = None

    def __repr__(self) -> str:
        return f"hatex.open({str(self.path)!r})"

    @property
    def main(self) -> str:
        """The name of the main .tex file."""
        return self._read()["main"]

    @property
    def meta(self) -> dict[str, Any]:
        """Title, authors, date and so on, as far as the source has them."""
        return self._read()["meta"]

    @property
    def files(self) -> list[str]:
        """The names of the files in it."""
        return self._read()["files"]

    def parse(self, latex: str | None = None, **options: Any) -> str:
        """The paper (or `latex`, with the paper's files) to HTML, images inside."""
        return self._call("parse", latex, options)

    def standalone(self, latex: str | None = None, **options: Any) -> str:
        """One complete HTML file: styles, fonts, images and script inside."""
        return self._call("standalone", latex, options)

    def lint(self, latex: str | None = None, **options: Any) -> list[dict[str, Any]]:
        """Problems in the source: [{file, line, severity, message}]."""
        return self._call("lint", latex, options)

    def _read(self) -> dict[str, Any]:
        if self._about is None:
            self._about = self._call("about", None, {})
        return self._about

    def _call(self, method: str, latex: str | None, options: dict[str, Any]) -> Any:
        merged = {_camel(k): v for k, v in {**self._options, **options}.items()}
        return _run(self._node, {"method": method, "latex": latex, "file": str(self.path), "options": merged})


def create(workdir: str | os.PathLike[str] = ".", **options: Any) -> Paper:
    """A paper in `workdir`.

    Options are HaTeX's own, in snake_case (embed_images=False, bib="refs.bib",
    theme="auto"), and `node`, the path of the node program.
    """
    return Paper(workdir, **options)


def open(path: str | os.PathLike[str], **options: Any) -> PaperFile:  # noqa: A001
    """A paper in one file: a zip, or an arXiv source as downloaded.

    The options are those of `create`.
    """
    return PaperFile(path, **options)
