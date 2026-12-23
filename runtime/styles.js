// Style packs: a look as data. One JSON file in styles/ holds the colours, the fonts and the texture of a short; any spec of the short factory
// can wear any pack without a change to its shots. Pure functions, no DOM: used in the page that render/make.mjs writes (so film.html?pack=riso
// restyles a finished film) and in Node by make.mjs, lint-spec.mjs, styles.mjs and the tests. How to write and choose a pack: 39-style-packs.md.
//
//   pack = { id, title, use, avoid?, scripts: ['latin', 'cyrillic'], fonts: { display, mono, scale? },
//            themes: { main: { bg, ink, muted, accent, card, ok, hud, texture, grain, vignette }, alt: { ... } }, sound?: { music?, voice? } }
//   Styles.apply(spec, pack)     a copy of the spec in that look: its first theme becomes `main`, its second `alt`, then main, alt, ...
//   Styles.lint(pack)            [{ level: 'error' | 'warn', message }]: missing tokens, colours that are not #rrggbb, text that is hard to read
//   Styles.contrast(a, b)        WCAG contrast ratio of two #rrggbb colours, 1 to 21
//   Styles.fontsHref(style)      the Google Fonts stylesheet for style.display and style.mono
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Styles = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TOKENS = ['bg', 'ink', 'muted', 'accent', 'card', 'ok', 'hud'];
  const TEXTURES = ['paper', 'grid', 'stars', 'dots', 'ruled', 'scan', 'none'];
  // what has to be readable against what, and how well. Statements are huge (3:1 would do) but captions, labels and the HUD are small.
  const PAIRS = [['ink', 'bg', 7], ['ink', 'card', 7], ['hud', 'bg', 4.5], ['muted', 'bg', 3.5], ['accent', 'bg', 3], ['ok', 'bg', 3]];
  const SCRIPT_OF = { ru: 'cyrillic', uk: 'cyrillic', be: 'cyrillic', bg: 'cyrillic', sr: 'cyrillic', mk: 'cyrillic', kk: 'cyrillic', el: 'greek', vi: 'vietnamese' };

  const isHex = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
  const lum = hex => {
    const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
    return .2126 * v[0] + .7152 * v[1] + .0722 * v[2];
  };
  // how far apart two colours are, 0 to 441: luminance alone calls a chalk yellow and a chalk white the same
  const distance = (a, b) => Math.hypot(...[1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)));
  function contrast(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }

  // The script a language is written in, as Google Fonts names its subsets. Latin for everything this table does not know.
  const scriptOf = lang => SCRIPT_OF[String(lang || 'en').toLowerCase().split('-')[0]] || 'latin';

  function fontsHref(style) {
    style = style || {};
    if (style.fontsUrl) return style.fontsUrl;
    // the weights the runtime draws with: display 700 (500 for a lighter line), mono 500 and 600
    const fam = (n, w) => `family=${encodeURIComponent(n).replace(/%20/g, '+')}:wght@${w}`;
    return `https://fonts.googleapis.com/css2?${fam(style.display || 'Oswald', '500;700')}&${fam(style.mono || 'IBM Plex Mono', '500;600')}&display=block`;
  }

  // The names of the themes a spec uses, in the order it lists them.
  function themeNames(spec) {
    const list = [].concat((spec.style && spec.style.themes) || ['paper']);
    return list.flatMap(t => typeof t === 'string' ? [t] : Object.keys(t));
  }

  function apply(spec, pack) {
    if (!pack || !pack.themes || !pack.themes.main) throw new Error('not a style pack: it has no themes.main');
    const roles = [pack.themes.main, pack.themes.alt || pack.themes.main];
    const themes = {};
    themeNames(spec).forEach((n, i) => { themes[n] = { ...roles[i % 2] }; });
    const style = { ...(spec.style || {}), pack: pack.id, themes: [themes] };
    if (pack.fonts) {
      if (pack.fonts.display) style.display = pack.fonts.display;
      if (pack.fonts.mono) style.mono = pack.fonts.mono;
      delete style.fontsUrl;
    }
    // a wide face needs a smaller statement than the condensed default the sizes were tuned for. The size the spec asked for is kept, so a second
    // pack applied to an already restyled spec (film.html?pack=...) scales from the original and not from the first pack's size
    style.statementBase = style.statementBase || style.statementSize || Math.round(((spec.format && spec.format.W) || 1080) * .087);
    style.statementSize = Math.round(style.statementBase * ((pack.fonts && pack.fonts.scale) || 1));
    return { ...spec, style };
  }

  function lint(pack, file) {
    const out = [], err = m => out.push({ level: 'error', message: m }), warn = m => out.push({ level: 'warn', message: m });
    if (!pack || typeof pack !== 'object') { err('the pack is not an object'); return out; }
    if (!/^[a-z][a-z0-9-]*$/.test(pack.id || '')) err('"id" must be lower-case letters, digits and dashes');
    if (file && pack.id && file !== pack.id) err(`the file is ${file}.json but the id is "${pack.id}"`);
    for (const k of ['title', 'use']) if (!pack[k] || typeof pack[k] !== 'string') err(`"${k}" is missing: say in a sentence ${k === 'use' ? 'what films this look is for' : 'what the look is'}`);
    if (!Array.isArray(pack.scripts) || !pack.scripts.includes('latin')) err('"scripts" must list the scripts both fonts have, "latin" at least');
    const f = pack.fonts || {};
    if (!f.display || !f.mono) err('"fonts" needs "display" and "mono" (Google Fonts families with weights 500 and 700, and 500 and 600)');
    if (f.scale !== undefined && !(f.scale >= .5 && f.scale <= 1.3)) err('"fonts.scale" must be between 0.5 and 1.3');
    const th = pack.themes || {};
    for (const role of ['main', 'alt']) {
      const T = th[role];
      if (!T) { err(`themes.${role} is missing`); continue; }
      const bad = TOKENS.filter(k => !isHex(T[k]));
      if (bad.length) { err(`themes.${role}: ${bad.join(', ')} must be #rrggbb colours`); continue; }
      if (!TEXTURES.includes(T.texture)) err(`themes.${role}.texture "${T.texture}" is not one of ${TEXTURES.join(', ')}`);
      if (!(T.grain >= 0 && T.grain <= .15)) err(`themes.${role}.grain must be 0 to 0.15`);
      if (!(T.vignette >= 0 && T.vignette <= .6)) err(`themes.${role}.vignette must be 0 to 0.6`);
      for (const [a, b, min] of PAIRS) {
        const c = contrast(T[a], T[b]);
        if (c < min) err(`themes.${role}: ${a} ${T[a]} on ${b} ${T[b]} has a contrast of ${c.toFixed(1)}, under ${min}`);
      }
      if (distance(T.accent, T.ink) < 90) warn(`themes.${role}: the accent ${T.accent} is close to the ink ${T.ink}: an accented word will not stand out`);
    }
    if (th.main && th.alt && [th.main.bg, th.alt.bg, th.main.ink, th.alt.ink].every(isHex) && contrast(th.main.bg, th.alt.bg) < 1.25 && distance(th.main.ink, th.alt.ink) < 90)
      warn('themes.alt has almost the same background and ink as themes.main: a change of theme will not read as a change');
    for (const k of Object.keys(th)) if (k !== 'main' && k !== 'alt') warn(`themes.${k} is not used: a pack has two roles, main and alt`);
    return out;
  }

  return { TOKENS, TEXTURES, PAIRS, contrast, scriptOf, fontsHref, themeNames, apply, lint };
});
