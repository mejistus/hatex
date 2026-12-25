"""LaTeX papers to HTML.

    import hatex

    paper = hatex.create(workdir="/path/")
    latex = paper.read("demo.tex")
    html = paper.parse(latex)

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

__all__ = ["create", "Paper", "HatexError"]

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
        node = self._node or shutil.which("node")
        if not node:
            raise HatexError("Node.js was not found; install it (https://nodejs.org) or pass node='/path/to/node'")
        merged = {_camel(k): v for k, v in {**self._options, **options}.items()}
        request = {
            "hatex": str(_library()),
            "method": method,
            "latex": latex,
            "name": self._names.get(latex),
            "options": {**merged, "workdir": str(self.workdir)},
        }
        done = subprocess.run([node, str(_HERE / "bridge.cjs")], input=json.dumps(request).encode(), capture_output=True)
        try:
            answer = json.loads(done.stdout)
        except ValueError:
            raise HatexError(done.stderr.decode(errors="replace").strip() or f"node ended with code {done.returncode}") from None
        if "error" in answer:
            raise HatexError(answer["error"])
        for problem in answer["problems"]:
            warnings.warn(f"HaTeX: {problem}", stacklevel=3)
        return answer["result"]


def create(workdir: str | os.PathLike[str] = ".", **options: Any) -> Paper:
    """A paper in `workdir`.

    Options are HaTeX's own, in snake_case (embed_images=False, bib="refs.bib",
    theme="auto"), and `node`, the path of the node program.
    """
    return Paper(workdir, **options)
