"""python -m unittest discover python/tests   (with hatex installed, or PYTHONPATH=python)"""
import base64
import tempfile
import unittest
import warnings
import zipfile
from pathlib import Path

import hatex

PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==")


class HatexTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.dir = Path(tmp.name)
        self.write("demo.tex", "\\title{题目}\n\\input{part}\n\\includegraphics{a.png}\nSee \\cite{k}.\n\\bibliography{refs}")
        self.write("part.tex", "你好 $x^2$")
        self.write("demo.bbl", "\\begin{thebibliography}{1}\\bibitem{k} From the bbl.\\end{thebibliography}")
        (self.dir / "a.png").write_bytes(PNG)

    def write(self, name, text):
        (self.dir / name).write_text(text, encoding="utf-8")

    def test_to_html(self):
        files = {"main.tex": "\\input{part} \\includegraphics{a}", "part.tex": "你好 $x^2$"}
        html = hatex.to_html(None, files)
        self.assertIn("你好", html)
        self.assertIn('class="katex"', html)
        self.assertIn('src="a"', html)
        self.assertEqual(html, hatex.to_html("main.tex", files=files))
        with self.assertWarnsRegex(UserWarning, "part.tex"):
            hatex.to_html("\\input{part}", files={})

    def test_three_lines(self):
        with warnings.catch_warnings():
            warnings.simplefilter("error")
            paper = hatex.create(workdir=self.dir)
            latex = paper.read("demo.tex")
            html = paper.parse(latex)
        for part in ("你好", 'class="katex"', "data:image/png;base64,", "From the bbl"):
            self.assertIn(part, html)

    def test_options(self):
        self.assertIn('src="a.png"', hatex.create(self.dir, embed_images=False).parse("demo.tex"))

    def test_standalone(self):
        html = hatex.create(self.dir).standalone("demo.tex")
        self.assertTrue(html.startswith("<!doctype html>"))
        self.assertIn("font/woff2", html)
        self.assertNotIn("url(fonts/", html)

    def test_lint(self):
        self.write("part.tex", "One\n\\ref{lost}")
        problem = hatex.create(self.dir).lint("demo.tex")[0]
        self.assertEqual((problem["file"], problem["line"]), ("part.tex", 2))

    def test_open(self):
        with zipfile.ZipFile(self.dir / "p.zip", "w") as z:
            for name in ("demo.tex", "part.tex", "demo.bbl", "a.png"):
                z.write(self.dir / name, name)
        paper = hatex.open(self.dir / "p.zip")
        html = paper.parse()
        for part in ("你好", "data:image/png;base64,", "From the bbl"):
            self.assertIn(part, html)
        self.assertEqual((paper.main, paper.meta["title"]), ("demo.tex", "题目"))
        self.assertIn("a.png", paper.files)
        (self.dir / "bad.zip").write_bytes(b"PK\x03\x04 broken")
        with self.assertRaises(hatex.HatexError):
            hatex.open(self.dir / "bad.zip").parse()

    def test_missing(self):
        paper = hatex.create(self.dir)
        with self.assertWarnsRegex(UserWarning, "gone.tex"):
            self.assertIn("after", paper.parse("\\input{gone} after"))
        with self.assertRaisesRegex(hatex.HatexError, "gone.tex"):
            paper.parse("gone.tex")
        with self.assertRaises(FileNotFoundError):
            paper.read("gone.tex")
        with self.assertRaises(NotADirectoryError):
            hatex.create("/no/such/folder")
        with self.assertRaisesRegex(hatex.HatexError, "Node.js"):
            import unittest.mock
            with unittest.mock.patch("shutil.which", return_value=None):
                paper.parse("x")


if __name__ == "__main__":
    unittest.main()
