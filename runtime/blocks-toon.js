// The drawn cartoon as a picture of the short factory (53-cartoon.md): people, things and places of toon.js, moved by the tracks of tracks.js.
// needs: tracks.js, toon.js
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./blocks.js'), require('./tracks.js'), require('./toon.js')); else root.ToonBlock = factory(root.Blocks, root.Tracks, root.Toon);
})(typeof self !== 'undefined' ? self : this, function (Blocks, Tracks, Toon) {
'use strict';
const list = o => Object.entries(o).map(([k, v]) => v.doc ? `${k} (${v.doc})` : k).join(', '), W = 1080, H = 1920, KEEP = ['as', 'is', 'talk', 'arms', 'at'];
/** What a person does by itself: it breathes, blinks, and speaks with the voice of the film when it is the one who talks */
function alive(w, i, t, film) {
  const s = Tracks.all(w, t, film, KEEP), talk = Tracks.at(w.talk, t, film); if (typeof w.arms === 'string' || Tracks.isKeys(w.arms)) s.arms = Tracks.at(w.arms, t, film); else if (Array.isArray(w.arms)) s.arms = w.arms.map(a => a && Tracks.all(a, t, film, ['hand']));
  if (w.blink === undefined) s.blink = Tracks.blink(film, i + 1); if (w.breath === undefined) s.breath = Math.sin(film * 1.9 + i * 1.7);
  if (talk) { const v = Tracks.heard(film) * (talk === true ? 1 : talk); s.mouth = Math.max(s.mouth || 0, Math.min(1, v)); /* the sound changes the shape: a round one, a wide one, a one-sided one, eight times a second */ { const n = Math.floor(film * 8), q = Math.abs(Math.sin(n * 91.7 + i * 13.3) * 43758.5) % 1; if (w.round === undefined) s.round = q < .3 ? 1.15 : q < .5 ? .5 : 0; if (w.mouthX === undefined) s.mouthX = q < .3 ? 5 : q > .75 ? -6 : 0; if (w.smile === undefined && q > .75) s.smile = (s.smile || 0) + .25; } s.nod = (s.nod || 0) + 5 * v; s.tilt = (s.tilt || 0) + 1.6 * Math.sin(film * 3.1) * Math.min(1, v * 2); s.raise = (s.raise || 0) + .25 * v; }
  return s;
}
Blocks.register('toon', {
  claim: 'identity, change, comparison',
  doc: 'A drawn cartoon: people with tired eyes, thick lines, flat colours, painted places. The field is 1080 x 1920 whatever the size of the film; every number may be a track (52-remake.md).',
  params: {
    set: { type: 'string', required: true, doc: `the place: ${Object.keys(Toon.PLACES).join(', ')}` },
    who: { type: 'array', required: true, doc: `what is drawn, from the back to the front: a person { as, x, y: the bottom of the neck, k: size, dir: -1 looks to the left, talk: true speaks with the voice of the film, arms, mouth, smile, look: [x, y], lid, brow, raise, oneBrow, tilt, nod, lean, squash, legs } or a thing { is, x, y, k, rot }. as: ${list(Toon.PEOPLE)}. is: ${Object.keys(Toon.THINGS).join(', ')}. arms: ${Object.keys(Toon.ARMS).join(', ')}, or [left, right], each { at: [x, y] of the wrist from the neck, rot, hand: ${Object.keys(Toon.HANDS).join(' | ')} }` },
    view: { type: 'track', default: [540, 960, 1], doc: 'the camera over the field: [x, y of the middle, how close]' }, shake: { type: 'number', default: 0, doc: 'a hand holds the camera: pixels' },
    blur: { type: 'number', default: 0, doc: 'how soft the place is behind a close-up, in pixels of the field' }, back: { type: 'array', doc: '[x, y of the middle, how close] of the place alone, when it is not the one of the view' },
    frame: { type: 'string', default: 'none', doc: 'none, glow (a pale burning edge: somebody imagines it)' }, step: { type: 'number', default: 0, doc: 'drawings a second: 12 is a cartoon on twos; 0: every frame' },
    box: { type: 'array', doc: 'the part of the frame with the picture [left, top, right, bottom] in fractions; the rest is black' },
  },
  sample: { block: 'toon', set: 'wall', who: [{ as: 'mate', x: 540, y: 1000, k: 1.6, legs: true, arms: 'down', smile: .6 }] },
  draw(ctx, s, f, p) {
    const film = (s.g ?? s.t), t = p.step ? Math.floor(s.t * p.step + 1e-6) / p.step : s.t, g = film - s.t + t, B = Tracks.at(p.box, s.t, film) || [0, 0, 1, 1], x0 = B[0] * f.W, y0 = B[1] * f.H, w = (B[2] - B[0]) * f.W, h = (B[3] - B[1]) * f.H, u = Math.max(w / W, h / H);
    ctx.save(); if (p.box) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, f.W, f.H); } ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
    const V = Tracks.at(p.view, s.t, film), q = p.shake || 0, look = ([x, y, z]) => { ctx.translate(x0 + w / 2 + q * Math.sin(film * 2.3) * u, y0 + h / 2 + q * Math.sin(film * 1.7 + 1) * u); ctx.scale(u * z, u * z); ctx.translate(-x, -y); };
    ctx.save(); look(p.back || V); Toon.place(ctx, p.set, [0, 0, W, H], { blur: p.blur }); ctx.restore(); look(V);
    p.who.forEach((o, i) => { if (o.is) Toon.thing(ctx, o.is, Tracks.all(o, t, g, KEEP)); else { const q = alive(o, i, t, g); if (q.show !== 0) Toon.person(ctx, o.as, q); } }); ctx.restore();
    if (p.frame === 'glow') { ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip(); ctx.shadowColor = '#fff6d8'; ctx.strokeStyle = '#fff6d8'; for (const [b, l] of [[70, 10], [34, 10], [14, 8]]) { ctx.shadowBlur = b * f.u; ctx.lineWidth = l * f.u; ctx.strokeRect(x0, y0, w, h); } ctx.restore(); }
  },
});
return { alive };
});
