// What dist/hatex.core.js exports: the converter and nothing else.
(function () {
  'use strict';
  const HaTeX = {
    version: '__VERSION__',
    Error: hx.Error,
    toHTML: hx.toHTML,
    pageSetup: hx.pageSetup,
    // Hand in KaTeX / Prism where they aren't globals.
    use(libs) {
      if (libs && libs.katex) window.katex = libs.katex;
      if (libs && libs.Prism) window.Prism = libs.Prism;
      return HaTeX;
    },
  };
  if (!window.HaTeX) window.HaTeX = HaTeX; // the whole library has all of this too
  if (typeof module === 'object' && module && module.exports) module.exports = HaTeX;
  hx.core = HaTeX;
})();
