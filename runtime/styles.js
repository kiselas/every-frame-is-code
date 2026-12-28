// Style packs: a look as data. One JSON file in styles/ holds the colours, the fonts and the texture of a short; any spec of the short factory
// can wear any pack without a change to its shots. Pure functions, no DOM: used in the page that render/make.mjs writes (so film.html?pack=riso
// restyles a finished film) and in Node by make.mjs, lint-spec.mjs, styles.mjs and the tests. How to write and choose a pack: 39-style-packs.md.
//
//   pack = { id, title, use, avoid?, scripts: ['latin', 'cyrillic'], fonts: { display, mono, scale?, url? },
//            themes: { main: { bg, ink, muted, accent, card, ok, hud, texture, grain, vignette }, alt: { ... } }, sound?: { music?, voice? } }
//   Styles.apply(spec, pack)     a copy of the spec in that look: its first theme becomes `main`, its second `alt`, then main, alt, ...
//   Styles.lint(pack)            [{ level: 'error' | 'warn', message }]: missing tokens, colours that are not #rrggbb, text that is hard to read
//   Styles.contrast(a, b)        WCAG contrast ratio of two #rrggbb colours, 1 to 21
//   Styles.fontsHref(style)      the Google Fonts stylesheet for style.display and style.mono
//   Styles.fromBrand(brand)      { pack, notes }: a pack made of a brand's own colours and fonts (render/styles.mjs brand)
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
      // brand fonts that are not on Google Fonts come as a stylesheet of their own (@font-face rules): fonts.url, relative to the film page
      if (pack.fonts.url) style.fontsUrl = pack.fonts.url; else delete style.fontsUrl;
    }
    // a wide face needs a smaller statement than the condensed default the sizes were tuned for. The size the spec asked for is kept, so a second
    // pack applied to an already restyled spec (film.html?pack=...) scales from the original and not from the first pack's size
    style.statementBase = style.statementBase || style.statementSize || Math.round(((spec.format && spec.format.W) || 1080) * .087);
    style.statementSize = Math.round(style.statementBase * ((pack.fonts && pack.fonts.scale) || 1));
    return { ...spec, style };
  }

  // Ready mixtures (46-looks.md): a pack, the finish of the film, the light, what sketches are made of and what lives in the background, chosen to go together.
  // The packs with a dark main theme take the lights that need the dark. render/styles.mjs variants shows a film in them side by side
  const MIXES = {
    'morning-paper': { title: 'Morning paper', use: 'a dry joke, news, a story with facts', pack: 'newsprint', look: 'print', light: 'day', finish: 'paper' },
    'clay-studio': { title: 'Clay studio', use: 'warm stories, food, children', pack: 'riso', look: 'film', light: 'evening', finish: 'clay' },
    'toy-shop': { title: 'Toy shop', use: 'products, unboxing, cheerful sketches', pack: 'swiss', look: 'film', light: 'day', finish: 'vinyl' },
    'felt-evening': { title: 'Felt evening', use: 'calm tales, travel, nature', pack: 'atlas', look: 'film', light: 'evening', finish: 'felt', backdrop: { name: 'fog', amount: .8 } },
    'old-tape': { title: 'Old tape', use: 'nostalgia, internet legends, absurd sketches', pack: 'archive', look: 'vhs', light: 'evening', finish: 'blocks' },
    'arcade': { title: 'Arcade', use: 'games, technology, beat-driven clips', pack: 'terminal', look: 'neon', light: 'neon', finish: 'vinyl', backdrop: 'bokeh' },
    'night-class': { title: 'Night class', use: 'explainers, science, school jokes', pack: 'blackboard', look: { name: 'film', amount: .7 }, light: 'stage', finish: 'wood' },
    'deep-space': { title: 'Deep space', use: 'space, big ideas, quiet awe', pack: 'observatory', look: 'neon', light: 'night', finish: 'clay', backdrop: 'aurora' },
    'poster': { title: 'Poster', use: 'a strong thesis, history, a call to act', pack: 'constructivist', look: 'print', light: 'day', finish: 'wood', backdrop: 'rays' },
    'boardroom': { title: 'Boardroom', use: 'business, reports, interfaces', pack: 'report', look: { name: 'film', amount: .5 }, light: 'day', finish: 'blocks', backdrop: { name: 'aurora', amount: .6 } },
    'plasticine': { title: 'Plasticine', use: 'the whole frame is modelled, with its letters', pack: 'riso', look: 'clay', light: 'day', finish: 'clay' },
    'cartoon': { title: 'Drawn cartoon', use: 'dialogue jokes, dubbed scenes, tired people', pack: 'archive', light: 'day', finish: 'clay' },
    'cut-paper': { title: 'Cut paper', use: 'children, kind stories, explainers with people', pack: 'riso', look: { name: 'film', amount: .4 }, light: 'day', finish: 'paper', way: 'paper' },
    'sketchbook': { title: 'Sketchbook', use: 'diaries, quiet jokes, how it was', pack: 'atlas', light: 'day', finish: 'paper', way: 'pencil' },
    'shadow-theatre': { title: 'Shadow theatre', use: 'legends, fairy tales, a story at night', pack: 'observatory', look: { name: 'film', amount: .5 }, light: 'evening', finish: 'paper', way: 'shadow' },
    'dollhouse': { title: 'Doll film', use: 'remakes with latex and plush dolls, clay and knitwear', pack: 'riso', look: { name: 'film', amount: .6 }, light: 'evening', finish: 'clay' },
    'cyberpunk': { title: 'Cyberpunk', use: 'neon streets, chrome, rain, tough characters', pack: 'terminal', look: { name: 'neon', amount: .7 }, light: 'neon', finish: 'vinyl', weather: 'rain' },
    'pool-party': { title: 'Pool party', use: 'summer, music, light sketches', pack: 'swiss', look: 'film', light: 'evening', finish: 'vinyl', backdrop: 'water' },
  };
  const LIT = ['sketch', 'scene', 'teardown', 'voxel', 'play'];
  /** A copy of the spec with another look, backdrop, light, finish and weather. keep: what the spec itself says stays. 'none' takes a thing away. */
  function vary(spec, v = {}, keep = false) {
    const out = JSON.parse(JSON.stringify(spec)), put = (o, k, x) => { if (x === undefined || x === null || (keep && o[k] !== undefined)) return; if (x === 'none') delete o[k]; else o[k] = x; };
    out.style = out.style || {}; put(out.style, 'look', v.look); put(out.style, 'backdrop', v.backdrop);
    if (!keep && v.backdrop !== undefined) for (const s of out.shots || []) if (s.backdrop) delete s.backdrop;
    (function walk(p) {
      if (Array.isArray(p)) return p.forEach(walk); if (!p || typeof p !== 'object') return;
      if (LIT.includes(p.block)) put(p, 'light', v.light); if (['sketch', 'scene', 'play'].includes(p.block)) { put(p, 'finish', v.finish); put(p, 'weather', v.weather); } if (p.block === 'drawn') put(p, 'way', v.way);
      for (const x of Object.values(p)) if (x && typeof x === 'object') walk(x);
    })((out.shots || []).map(s => s && s.picture));
    return out;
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

  // ---- a pack from a brand's own colours
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  // the nearest shade of `c` with a contrast of at least `min` on `bg`: c itself when it has it, else c moved towards `to` in small steps
  function shade(c, bg, min, to) {
    for (let k = 0; k <= 1.0001; k += .02) { const x = mix(c, to, k); if (contrast(x, bg) >= min) return x; }
    return to;
  }

  // brand = { id?, name, colors: { primary, dark?, light?, secondary?, ok? }, fonts?: { display, mono, scale? }, texture?, scripts?, use?, avoid? }
  // -> { pack, notes }: a pack that passes lint(), and what was decided on the way. The brand's colours are used as given wherever text in them
  // stays readable; where it does not, the note says which shade stands in and where the colour itself is still shown.
  function fromBrand(brand) {
    const c = (brand && brand.colors) || {}, notes = [];
    if (!isHex(c.primary)) throw new Error('brand.colors.primary must be a #rrggbb colour');
    for (const k of ['dark', 'light', 'secondary', 'ok']) if (c[k] !== undefined && !isHex(c[k])) throw new Error(`brand.colors.${k} must be a #rrggbb colour`);
    const primary = c.primary.toLowerCase(), secondary = c.secondary && c.secondary.toLowerCase();
    const light = (c.light || mix(primary, '#ffffff', .95)).toLowerCase();
    // a brand colour dark enough to read is the text colour itself; a lighter one gives its hue to a near-black
    const dark = (c.dark || (contrast(primary, light) >= 7 ? primary : mix(primary, '#000000', .86))).toLowerCase();
    if (lum(dark) > lum(light)) throw new Error('brand.colors.dark is lighter than brand.colors.light');
    if (contrast(dark, light) < 7) throw new Error(`brand.colors: dark ${dark} on light ${light} has a contrast of ${contrast(dark, light).toFixed(1)} and text needs 7: give a darker "dark" or a lighter "light"`);
    const texture = brand.texture || 'none';
    const usable = (x, bg, ink) => x && contrast(x, bg) >= 3 && distance(x, ink) >= 90;

    function theme(role, bg, ink, accents) {
      const onDark = lum(bg) < lum(ink), far = onDark ? '#ffffff' : '#000000';
      let accent = accents.find(x => usable(x, bg, ink));
      // no colour of the brand works as it is: take the nearest shade of one that does. Away from the field when the colour is lost on it,
      // towards the field when it is too close to the text
      // (a colour that is lost on the field keeps its hue when shaded, so it is tried before one that is nearly the text colour)
      for (const want of accents.filter(Boolean).sort((x, y) => (contrast(x, bg) < 3 ? 0 : 1) - (contrast(y, bg) < 3 ? 0 : 1))) {
        if (accent) break;
        const faint = contrast(want, bg) < 3;
        for (let k = .02; k <= 1 && !accent; k += .02) { const x = mix(want, faint ? far : bg, k); if (usable(x, bg, ink)) accent = x; }
        if (accent) notes.push(`${role} theme: ${want} ${faint ? `has a contrast of ${contrast(want, bg).toFixed(1)} on the field ${bg} and an accented word needs 3` : `is too close to the text colour ${ink} to stand out`}. The accent is its ${lum(accent) > lum(want) ? 'lighter' : 'darker'} shade ${accent}`);
      }
      accent = accent || accents.find(Boolean);
      const green = shade(isHex(c.ok) ? c.ok.toLowerCase() : onDark ? '#7fe0b8' : '#12805c', bg, 3, ink);
      let card = onDark ? bg : lum(bg) > .9 ? mix(bg, ink, .035) : mix(bg, '#ffffff', .55);
      if (contrast(ink, card) < 7) card = bg;
      return { bg, ink, muted: shade(mix(ink, bg, .55), bg, 4, ink), accent, card, ok: green, hud: ink, texture, grain: texture === 'none' ? .02 : .06, vignette: onDark ? .14 : 0 };
    }

    const main = theme('main', light, dark, [primary, secondary]);
    // the second theme shows the brand colour as a field when text can be read on it, else it is the dark sheet with the colour as the accent
    const tint = [secondary, dark, light, mix(primary, '#ffffff', .6), mix(primary, '#000000', .6)];
    let alt = null;
    for (const ink of [light, dark]) {
      if (alt || contrast(ink, primary) < 7 || (ink === dark && contrast(primary, light) < 1.25)) continue;   // the second: it would repeat the main theme
      const accent = tint.find(x => x !== ink && usable(x, primary, ink));
      if (accent) { alt = theme('second', primary, ink, [accent]); notes.push(`second theme: the brand colour ${primary} is the field, with ${ink} text`); }
    }
    if (!alt) {
      alt = theme('second', dark, light, [primary, secondary]);
      notes.push(`second theme: the brand colour ${primary} cannot be its field (${contrast(primary, light) < 1.25 ? 'it would repeat the main theme' : 'text on it would have a contrast under 7'}), so the field is ${dark} and the accent is ${alt.accent}`);
    }
    const f = brand.fonts || {}, name = brand.name || brand.id || 'Brand';
    const id = brand.id || String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'brand';
    const pack = {
      id, title: name, use: brand.use || `Films of ${name}: its own colours and fonts.`, ...(brand.avoid ? { avoid: brand.avoid } : {}),
      scripts: brand.scripts || ['latin'],
      fonts: { display: f.display || 'Inter', mono: f.mono || 'Roboto Mono', scale: f.scale === undefined ? .8 : f.scale, ...(f.url ? { url: f.url } : {}) },
      themes: { main, alt },
    };
    return { pack, notes };
  }

  return { TOKENS, TEXTURES, PAIRS, contrast, scriptOf, fontsHref, themeNames, apply, vary, MIXES, lint, fromBrand };
});
