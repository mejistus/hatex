// What common packages compute before anything is set: colours (xcolor),
// numbers and units (siunitx), chemical formulas (mhchem) and counters.
// Used by the renderer in latex.js. Nothing here knows about HTML.
//
// hx.packages = { colour, modelColour, number, unit, chem, countAs, UNIT }
(function () {
  'use strict';

  // ── xcolor ──
  const BASE = {
    red: [255, 0, 0], green: [0, 255, 0], blue: [0, 0, 255], cyan: [0, 255, 255], magenta: [255, 0, 255], yellow: [255, 255, 0],
    black: [0, 0, 0], white: [255, 255, 255], gray: [128, 128, 128], darkgray: [64, 64, 64], lightgray: [191, 191, 191],
    brown: [191, 128, 64], lime: [191, 255, 0], olive: [128, 128, 0], orange: [255, 128, 0], pink: [255, 191, 191],
    purple: [191, 0, 64], teal: [0, 128, 128], violet: [128, 0, 128],
  };
  const DVIPS = Object.fromEntries(('Apricot FBB982 Aquamarine 00B5BE Bittersweet C04F17 Black 221E1F Blue 2D2F92 BlueGreen 00B3B8 BlueViolet 473992 ' +
    'BrickRed B6321C Brown 792500 BurntOrange F7921D CadetBlue 74729A CarnationPink F282B4 Cerulean 00A2E3 CornflowerBlue 41B0E4 Cyan 00AEEF ' +
    'Dandelion FDBC42 DarkOrchid A4538A Emerald 00A99D ForestGreen 009B55 Fuchsia 8C368C Goldenrod FFDF42 Gray 949698 Green 00A64F ' +
    'GreenYellow DFE674 JungleGreen 00A99A Lavender F49EC4 LimeGreen 8DC73E Magenta EC008C Mahogany A9341F Maroon AF3235 Melon F89E7B ' +
    'MidnightBlue 006795 Mulberry A93C93 NavyBlue 006EB8 OliveGreen 3C8031 Orange F58137 OrangeRed ED135A Orchid AF72B0 Peach F7965A ' +
    'Periwinkle 7977B8 PineGreen 008B72 Plum 92268F ProcessBlue 00B0F0 Purple 99479B RawSienna 974006 Red ED1B23 RedOrange F26035 ' +
    'RedViolet A1246B Rhodamine EF559F RoyalBlue 0071BC RoyalPurple 613F99 RubineRed ED017D Salmon F69289 SeaGreen 3FBC9D Sepia 671800 ' +
    'SkyBlue 46C5DD SpringGreen C6DC67 Tan DA9D76 TealBlue 00AEB3 Thistle D883B7 Turquoise 00B4CE Violet 58429B VioletRed EF58A0 White FFFFFF ' +
    'WildStrawberry EE2967 Yellow FFF200 YellowGreen 98CC70 YellowOrange FAA21A').split(' ').reduce((all, w, i, a) => (i % 2 ? all : [...all, [w, a[i + 1]]]), []));
  const hex = (rgb) => '#' + rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const fromHex = (h) => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));

  // {model}{value} → [r, g, b], or null.
  function rgbOf(model, value) {
    const text = String(value).trim().replace(/^#/, ''), v = text.split(/[\s,]+/).map(Number);
    if (model.trim() === 'HTML' || /^html$/i.test(model.trim())) return /^[0-9a-f]{6}$/i.test(text) ? fromHex(text) : null;
    if (v.some(Number.isNaN)) return null;
    switch (model.trim()) {
      case 'rgb': return v.length === 3 ? v.map(x => x * 255) : null;
      case 'RGB': return v.length === 3 ? v : null;
      case 'gray': return [v[0] * 255, v[0] * 255, v[0] * 255];
      case 'Gray': return [v[0] * 17, v[0] * 17, v[0] * 17];
      case 'cmy': return v.length === 3 ? v.map(x => (1 - x) * 255) : null;
      case 'cmyk': return v.length === 4 ? v.slice(0, 3).map(x => (1 - Math.min(1, x + v[3])) * 255) : null;
      case 'hsb': case 'HSB': {
        const [h, s, b] = model.trim() === 'HSB' ? v.map(x => x / 240) : v;
        const f = (n) => { const k = (n + h * 6) % 6; return (b - b * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255; };
        return [f(5), f(3), f(1)];
      }
      default: return null;
    }
  }
  const modelColour = (model, value) => { const c = rgbOf(model, value); return c && hex(c); };

  // An xcolor expression, "red!60!black", as CSS. own: the paper's colours.
  function colour(text, model, own) {
    text = String(text || '').trim();
    if (model) return modelColour(model, text) || 'inherit';
    const known = (n) => {
      n = n.trim();
      if (own && own[n]) return /^#[0-9a-f]{6}$/i.test(own[n]) ? fromHex(own[n].slice(1)) : own[n];
      return BASE[n] || (DVIPS[n] && fromHex(DVIPS[n])) || (/^[a-zA-Z]+$/.test(n) ? n : null);
    };
    const parts = text.replace(/^-/, '').split('!');
    let now = known(parts[0]);
    if (!now) return 'inherit';
    for (let i = 1; i < parts.length; i += 2) {
      const share = parseFloat(parts[i]);
      if (Number.isNaN(share)) break;
      const other = parts[i + 1] ? known(parts[i + 1]) : BASE.white;
      if (!other) break;
      if (Array.isArray(now) && Array.isArray(other)) now = now.map((v, k) => (v * share + other[k] * (100 - share)) / 100);
      else now = `color-mix(in srgb, ${Array.isArray(now) ? hex(now) : now} ${share}%, ${Array.isArray(other) ? hex(other) : other})`;
    }
    return Array.isArray(now) ? hex(now) : now;
  }

  // ── siunitx ── as a formula: "3\,\mathrm{km}\,\mathrm{s}^{-1}"
  const PREFIX = { yocto: 'y', zepto: 'z', atto: 'a', femto: 'f', pico: 'p', nano: 'n', micro: 'µ', milli: 'm', centi: 'c', deci: 'd', deca: 'da', hecto: 'h',
    kilo: 'k', mega: 'M', giga: 'G', tera: 'T', peta: 'P', exa: 'E', zetta: 'Z', yotta: 'Y', kibi: 'Ki', mebi: 'Mi', gibi: 'Gi', tebi: 'Ti' };
  const UNIT = { metre: 'm', meter: 'm', gram: 'g', second: 's', ampere: 'A', kelvin: 'K', mole: 'mol', candela: 'cd', hertz: 'Hz', newton: 'N', pascal: 'Pa',
    joule: 'J', watt: 'W', coulomb: 'C', volt: 'V', farad: 'F', ohm: 'Ω', siemens: 'S', weber: 'Wb', tesla: 'T', henry: 'H', lumen: 'lm', lux: 'lx',
    becquerel: 'Bq', gray: 'Gy', sievert: 'Sv', radian: 'rad', steradian: 'sr', celsius: '°C', degreeCelsius: '°C', degree: '°', arcminute: '′', arcsecond: '″',
    percent: '%', minute: 'min', hour: 'h', day: 'd', litre: 'l', liter: 'L', tonne: 't', hectare: 'ha', electronvolt: 'eV', bit: 'bit', byte: 'B', decibel: 'dB',
    bel: 'B', neper: 'Np', dalton: 'Da', astronomicalunit: 'au', angstrom: 'Å', bar: 'bar', barn: 'b', knot: 'kn', kg: 'kg', g: 'g', mg: 'mg', ug: 'µg',
    m: 'm', km: 'km', cm: 'cm', mm: 'mm', um: 'µm', nm: 'nm', s: 's', ms: 'ms', us: 'µs', ns: 'ns', h: 'h', Hz: 'Hz', kHz: 'kHz', MHz: 'MHz', GHz: 'GHz',
    N: 'N', kN: 'kN', Pa: 'Pa', kPa: 'kPa', MPa: 'MPa', J: 'J', kJ: 'kJ', eV: 'eV', keV: 'keV', MeV: 'MeV', GeV: 'GeV', W: 'W', mW: 'mW', kW: 'kW', MW: 'MW',
    kWh: 'kWh', V: 'V', mV: 'mV', kV: 'kV', A: 'A', mA: 'mA', K: 'K', mol: 'mol', dB: 'dB', TB: 'TB', GB: 'GB', MB: 'MB', kB: 'kB', l: 'l', ml: 'ml', L: 'L', mL: 'mL' };
  function unit(text, own) {
    const out = [];
    let pre = '', per = false, power = 0;
    const re = /\\([a-zA-Z]+)\s*(?:\{([^{}]*)\})?|\^\s*(?:\{([^{}]*)\}|(-?\d))|([^\\^]+)|\\?./g;
    const add = (sym) => { out.push({ sym: pre + sym, n: (power || 1) * (per ? -1 : 1) }); pre = ''; power = 0; };
    for (let m; (m = re.exec(String(text)));) {
      const w = m[1], last = out[out.length - 1];
      if (w) {
        if (w === 'per') per = true;
        else if (w === 'square') power = 2;
        else if (w === 'cubic') power = 3;
        else if (/^(?:squared|cubed|tothe|raiseto)$/.test(w)) { if (last) last.n *= w === 'squared' ? 2 : w === 'cubed' ? 3 : parseFloat(m[2]) || 1; }
        else if (PREFIX[w]) pre += PREFIX[w];
        else if (own && own[w]) add(own[w]);
        else if (UNIT[w]) add(UNIT[w]);
        else if (w === 'text' || w === 'mathrm') add(m[2] || '');
        else if (w !== 'of' && w !== 'highlight' && w !== 'cancel') add(w);
        if (w !== 'per' && out[out.length - 1] !== last) per = false;
      } else if (m[3] !== undefined || m[4] !== undefined) { if (last) last.n = parseFloat(m[3] || m[4]) || last.n; }
      else if (m[5]) m[5].split(/([./~\s])/).forEach(part => { if (part === '/') per = true; else if (/[^./~\s,]/.test(part)) { add(part.replace(/[{}$]/g, '')); per = false; } });
    }
    return out.filter(u => u.sym).map(u => `\\mathrm{${u.sym.replace(/%/g, '\\%')}}${u.n !== 1 ? `^{${u.n}}` : ''}`).join('\\,');
  }
  function number(text, comma) {
    let t = String(text).replace(/\\,|[\s~{}]/g, '').replace(/,(?=\d{3}(?:\D|$))/g, '');
    const group = (n) => n.replace(/\d+/g, (d, at) => (d.length < 5 || n[at - 1] === '.' ? d : d.replace(/\B(?=(\d{3})+$)/g, comma ? '{,}' : '\\,')));
    const m = /^([^eEdDx]*)(?:[eEdD]([+-]?\d+))?$/.exec(t);
    if (!m) return t.replace(/x/g, '\\times ');
    const base = group(m[1]).replace(/\+-|\\pm/g, '\\pm ').replace(/^>=/, '\\geq ').replace(/^<=/, '\\leq ');
    return base + (m[2] ? `${base ? '\\times ' : ''}10^{${m[2].replace(/^\+/, '')}}` : '');
  }

  // ── mhchem ── \ce{SO4^2- + H2O -> …} as a formula
  function chem(text) {
    let out = '', after = false; // after: something an index can hang on
    const s = String(text).trim();
    for (let i = 0; i < s.length;) {
      const rest = s.slice(i);
      let m;
      if ((m = /^(<=>>|<<=>|<=>|<->|<-->|->|<-)(?:\[((?:[^[\]]|\[[^\]]*\])*)\])?(?:\[((?:[^[\]]|\[[^\]]*\])*)\])?/.exec(rest))) {
        const to = { '->': '\\xrightarrow', '<-': '\\xleftarrow', '<->': '\\xleftrightarrow', '<-->': '\\xleftrightarrow' }[m[1]] || '\\xrightleftharpoons';
        const over = (t) => (t ? (/^[$\\]/.test(t) ? t.replace(/\$/g, '') : `\\text{${t}}`) : '\\ \\ ');
        out += `\\;${to}${m[3] ? `[${over(m[3])}]` : ''}{${over(m[2])}}\\;`;
        after = false;
      } else if ((m = /^\^(?:\{([^{}]*)\}|(\d*[+-]|\d+|\.|\*))/.exec(rest))) out += `^{${(m[1] !== undefined ? m[1] : m[2]).replace(/\./g, '\\bullet')}}`;
      else if ((m = /^_(?:\{([^{}]*)\}|(\w))/.exec(rest))) out += `_{${m[1] !== undefined ? m[1] : m[2]}}`;
      else if (after && (m = /^\d+(?:\.\d+)?/.exec(rest))) out += `_{${m[0]}}`;
      else if (after && (m = /^[+-](?=\s|$|[)\]])/.exec(rest))) { out += `^{${m[0]}}`; after = false; }
      else if ((m = /^\$([^$]*)\$/.exec(rest))) out += m[1];
      else if ((m = /^\\[a-zA-Z]+\s*/.exec(rest))) out += m[0];
      else if ((m = /^[A-Za-z]+/.exec(rest))) { out += m[0] === 'v' && !after ? '\\downarrow ' : `\\mathrm{${m[0]}}`; after = true; }
      else if ((m = /^\s*\+\s*/.exec(rest)) && /\s/.test(m[0])) { out += ' + '; after = false; }
      else if ((m = /^\s+/.exec(rest))) { out += '\\,'; after = false; }
      else if ((m = /^\*|^\./.exec(rest))) { out += '\\cdot '; after = false; }
      else if ((m = /^[)\]]/.exec(rest))) { out += m[0]; after = true; }
      else if ((m = /^\d+\/\d+/.exec(rest))) { const [a, b] = m[0].split('/'); out += `\\tfrac{${a}}{${b}}`; }
      else if ((m = /^-/.exec(rest))) { out += '\\text{–}'; after = false; }
      else if ((m = /^=/.exec(rest))) { out += '{=}'; after = false; }
      else if ((m = /^#/.exec(rest))) { out += '{\\equiv}'; after = false; }
      else { m = [s[i]]; out += s[i]; if (s[i] === '(' || s[i] === '[') after = false; }
      i += m[0].length;
    }
    return out;
  }

  // ── Counters ── 4 as arabic, roman, Roman, alph, Alph, fnsymbol
  function countAs(how, n) {
    n = Math.trunc(n) || 0;
    if (how === 'alph' || how === 'Alph') return n > 0 ? String.fromCharCode((how === 'alph' ? 97 : 65) + ((n - 1) % 26)) : '';
    if (how === 'fnsymbol') return ['', '*', '†', '‡', '§', '¶', '‖', '**', '††', '‡‡'][n] || String(n);
    if (/^roman$/i.test(how)) {
      let t = '';
      for (const [v, r] of [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]) while (n >= v) { t += r; n -= v; }
      return how === 'Roman' ? t.toUpperCase() : t;
    }
    return String(n);
  }

  hx.packages = { colour, modelColour, number, unit, chem, countAs, UNIT };
})();
