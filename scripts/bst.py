#!/usr/bin/env python3
"""src/styles.js: the bibliography styles of a TeX installation, unchanged and
compressed together, for papers that name one and do not bring it.

    python3 scripts/bst.py        (needs kpsewhich)
"""
import base64, subprocess, zlib
from pathlib import Path

# Neighbours are alike, which the 32 KB window of deflate needs.
NAMES = ['plain', 'abbrv', 'unsrt', 'alpha', 'acm', 'siam', 'ieeetr', 'apalike', 'plainnat', 'abbrvnat', 'unsrtnat',
         'elsarticle-num-names', 'elsarticle-num', 'elsarticle-harv', 'splncs04', 'IEEEtran', 'IEEEtranN', 'ACM-Reference-Format']
ROOT = Path(__file__).resolve().parent.parent

texts = []
for name in NAMES:
    path = subprocess.run(['kpsewhich', f'{name}.bst'], capture_output=True, text=True, check=True).stdout.strip()
    texts.append(Path(path).read_bytes().decode('utf-8', 'replace').replace('\r\n', '\n'))
raw = '\0'.join(texts).encode()
z = zlib.compressobj(9, zlib.DEFLATED, -15, 9)
data = base64.b64encode(z.compress(raw) + z.flush()).decode()
(ROOT / 'src/styles.js').write_text(f"""// Built by scripts/bst.py: BibTeX's styles as TeX Live has them, for papers that
// name one and do not bring it. Each holds its own copyright notice: plain,
// abbrv, unsrt, alpha, acm, siam, ieeetr and apalike may be copied freely
// unchanged; natbib's, Elsevier's, IEEEtran's, Springer's and ACM's are under
// the LaTeX Project Public License.
//
// hx.bstOf('plainnat') → its text, or null
(function () {{
  'use strict';
  const NAMES = {NAMES!r};
  const DATA = '{data}';
  let texts = null;

  // RFC 1951, at once: rendering does not wait for a stream.
  function inflate(b) {{
    const out = [];
    let at = 0, bit = 0;
    const bits = (n) => {{ let v = 0; for (let i = 0; i < n; i++) {{ v |= ((b[at] >> bit) & 1) << i; if (++bit === 8) {{ bit = 0; at++; }} }} return v; }};
    const tree = (lengths) => {{
      const count = new Array(16).fill(0), next = [0], codes = [];
      for (const n of lengths) if (n) count[n]++;
      for (let i = 1; i < 16; i++) next[i] = next[i - 1] + count[i - 1];
      lengths.forEach((n, s) => {{ if (n) codes[next[n]++] = s; }});
      return {{ count, codes }};
    }};
    const read = (t) => {{
      let code = 0, first = 0, index = 0;
      for (let n = 1; n < 16; n++) {{
        code |= bits(1);
        const c = t.count[n];
        if (code - c < first) return t.codes[index + code - first];
        index += c; first = (first + c) << 1; code <<= 1;
      }}
      throw new Error('bad data');
    }};
    const LEN = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
    const FAR = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
    for (let last = 0; !last;) {{
      last = bits(1);
      if (bits(2) !== 2) throw new Error('bad data');
      const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, c = new Array(19).fill(0);
      for (let i = 0; i < nc; i++) c[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = bits(3);
      const t = tree(c), l = [];
      while (l.length < nl + nd) {{
        const s = read(t);
        if (s < 16) l.push(s);
        else {{ const v = s === 16 ? l[l.length - 1] : 0; for (let n = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); n--;) l.push(v); }}
      }}
      const lit = tree(l.slice(0, nl)), dist = tree(l.slice(nl));
      for (;;) {{
        const s = read(lit);
        if (s < 256) {{ out.push(s); continue; }}
        if (s === 256) break;
        const k = s - 257, n = LEN[k] + (k < 8 || k === 28 ? 0 : bits((k >> 2) - 1)), d = read(dist), far = FAR[d] + (d < 4 ? 0 : bits((d >> 1) - 1));
        for (let i = 0; i < n; i++) out.push(out[out.length - far]);
      }}
    }}
    return new Uint8Array(out);
  }}

  hx.bstOf = (name) => {{
    const i = NAMES.findIndex(n => n.toLowerCase() === String(name).toLowerCase());
    if (i < 0) return null;
    if (!texts) texts = new TextDecoder().decode(inflate(Uint8Array.from(atob(DATA), c => c.charCodeAt(0)))).split('\\0');
    return texts[i];
  }};
}})();
""".replace('NAMES = [', 'NAMES = ['))
print(len(raw), 'bytes of styles,', len(data), 'in the script')
