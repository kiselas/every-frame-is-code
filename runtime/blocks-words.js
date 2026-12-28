// Words over the picture, the way they are written in shorts (52-remake.md): each has its second, its place and its style. "words": [...] at the top of a spec lays them over the whole film.
// needs: tracks.js
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./blocks.js'), require('./tracks.js')); else root.WordsBlock = factory(root.Blocks, root.Tracks);
})(typeof self !== 'undefined' ? self : this, function (Blocks, Tracks) {
'use strict';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const STYLES = {
  caps: { doc: 'white capitals with a black edge', wt: 700, upper: true, edge: .13, fill: '#ffffff', lead: 1.16 },
  bold: { doc: 'white bold letters with a black edge', wt: 700, edge: .16, fill: '#ffffff', lead: 1.2 },
  label: { doc: 'black letters on a white plate with round corners, a plate for a line', wt: 700, plate: '#ffffff', fill: '#111111', lead: 1.36 },
  dark: { doc: 'white letters on a black plate', wt: 700, plate: 'rgba(0,0,0,.72)', fill: '#ffffff', lead: 1.36 },
  plain: { doc: 'white letters with a soft shadow', wt: 700, soft: .16, fill: '#ffffff', lead: 1.24 },
  flat: { doc: 'letters without an edge and a shadow, for a clean ground', wt: 700, fill: '#111111', lead: 1.24 },
  neon: { doc: 'letters that glow in the accent of the theme', wt: 700, glow: .35, fill: 'accent', lead: 1.2 },
};
const COMES = { none: 'is there', pop: 'jumps out', type: 'letter by letter', word: 'word by word', rise: 'comes from below' };
/** The words at a second -> what is drawn: [{ item, k: 0..1 how much of it has come }] */
const seen = (items, t) => items.filter(w => t >= (w.from || 0) - 1e-6 && t < (w.to ?? 1e9) - 1e-6);
Blocks.register('words', {
  claim: 'typographic, identity',
  doc: 'Words over a picture with an exact second, place and style: the captions of a remake, the title of a meme.',
  params: {
    items: { type: 'array', required: true, doc: `[{ text (a line break breaks it), from, to: seconds, y: 0..1 the middle of the words, x: .5, size: in thousandths of the width (56), wide: .9 how much of the width a line may take, style, comes, color, rot, sway }]. style: ${Object.entries(STYLES).map(([k, v]) => `${k} (${v.doc})`).join(', ')}. comes: ${Object.entries(COMES).map(([k, v]) => `${k} (${v})`).join(', ')}` },
    clock: { type: 'string', default: 'shot', doc: 'whose seconds: shot or film' }, font: { type: 'string', doc: 'a family; default: the display font of the film' },
  },
  sample: { block: 'words', items: [{ text: 'When it works', y: .5, style: 'label' }] },
  draw(ctx, s, f, p) {
    const t = p.clock === 'film' ? (s.g ?? s.t) : s.t, face = p.font ? `"${p.font}", sans-serif` : f.type.display;
    for (const w of seen(p.items, t)) {
      const S = STYLES[w.style || 'caps']; if (!S) throw new Error(`words: no style "${w.style}" (${Object.keys(STYLES).join(', ')})`); const u = Math.min(f.W, f.H), d = t - (w.from || 0), text = S.upper ? w.text.toUpperCase() : w.text; let size = (w.size || 56) / 1000 * u; const max = (w.wide || .9) * u, font = () => { ctx.font = `${w.weight || S.wt} ${size}px ${face}`; };
      ctx.save(); font(); let lines = []; const split = () => { lines = []; for (const part of text.split('\n')) { let l = ''; for (const q of part.split(' ')) { const n = l ? l + ' ' + q : q; if (l && ctx.measureText(n).width > max) { lines.push(l); l = q; } else l = n; } lines.push(l); } }; split(); for (let i = 0; i < 12 && lines.some(l => ctx.measureText(l).width > max * 1.02); i++) { size *= .94; font(); split(); }
      const lh = size * S.lead, h = lh * lines.length, x = Tracks.at(w.x ?? .5, d, t) * f.W, y = Tracks.at(w.y ?? .8, d, t) * f.H, how = w.comes || 'none', wide = Math.max(...lines.map(l => ctx.measureText(l).width)); if (!COMES[how]) throw new Error(`words: "${how}" is no way to come (${Object.keys(COMES).join(', ')})`);
      ctx.translate(x, y); ctx.rotate((Tracks.at(w.rot || 0, d, t) + (w.sway ? w.sway * Math.sin(t * 5) : 0)) * Math.PI / 180); if (how === 'pop') { const k = clamp(d / .16); ctx.scale(1 + .3 * (1 - k) * (d > .06 ? 1 : -1.6), 1 + .3 * (1 - k) * (d > .06 ? 1 : -1.6)); } if (how === 'rise') { const k = 1 - clamp(d / .25); ctx.translate(0, k * k * size); ctx.globalAlpha *= 1 - k; }
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; const fill = (w.color || S.fill) === 'accent' ? s.T.accent : w.color || S.fill; let n = how === 'type' ? Math.floor(d * (w.pace || 26)) : how === 'word' ? text.split(/\s+/).slice(0, 1 + Math.floor(d * (w.pace || 5))).join(' ').length : 1e9;
      lines.forEach((l, i) => {
        const q = l.slice(0, Math.max(0, n)); n -= l.length + 1; if (!q) return; const lw = ctx.measureText(l).width, lx = -lw / 2, ly = (i + .5) * lh - h / 2;
        if (S.plate) { const m = size * .36; ctx.save(); ctx.fillStyle = S.plate; ctx.beginPath(); ctx.roundRect(lx - m, ly - lh / 2 - size * .06, ctx.measureText(q).width + m * 2, lh + size * .12, size * .22); ctx.fill(); ctx.restore(); }
        if (S.edge) { ctx.strokeStyle = 'rgba(0,0,0,.92)'; ctx.lineWidth = size * S.edge; ctx.strokeText(q, lx, ly + size * .04); } if (S.soft) { ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = size * S.soft; ctx.shadowOffsetY = size * .04; } ctx.fillStyle = fill;
        if (S.glow) for (const b of [1, .4]) { ctx.shadowColor = fill; ctx.shadowBlur = size * S.glow * b; ctx.fillText(q, lx, ly + size * .04); } ctx.fillText(q, lx, ly + size * .04); ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      });
      ctx.restore(); if (f.box && !w.free) f.box('words', x - wide / 2, y - h / 2, x + wide / 2, y + h / 2, w.text);
    }
  },
});
return { STYLES, COMES, seen };
});
