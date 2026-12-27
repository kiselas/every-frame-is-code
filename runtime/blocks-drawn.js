// Drawn people who live on the common skeleton (65-drawn.md): the bodies of body.js, the feelings of alive.js, the pens of drawn.js.
// needs: tracks.js, puppets.js, acting.js, mimic.js, beats.js, alive.js, dance.js, body.js, drawn.js
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./blocks.js'), require('./tracks.js'), require('./alive.js'), require('./body.js'), require('./drawn.js')); else root.DrawnBlock = factory(root.Blocks, root.Tracks, root.Alive, root.Body, root.Drawn);
})(typeof self !== 'undefined' ? self : this, function (Blocks, Tracks, Alive, Body, Drawn) {
'use strict';
const list = o => Object.entries(o).map(([k, v]) => v.doc ? `${k} (${v.doc})` : typeof v === 'string' ? `${k} (${v})` : k).join(', '), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), DEG = 180 / Math.PI, nameOf = w => w.id || w.as, casts = new WeakMap();
/** Everybody of a picture, worked out once: the measures, the script of the body, the mood and where they look */
function castOf(p, film0) {
  const key = p.who; if (casts.has(key)) return casts.get(key); const W = p.who.map((w, i) => { const D = Drawn.PEOPLE[w.as], k = w.size || 1; if (!D) throw new Error(`drawn: nobody is called "${w.as}" (${Object.keys(Drawn.PEOPLE).join(', ')})`); const design = { ...D, ...(w.own || {}) }; return { w, i, k, design, form: Body.form({ ...design.body, head: { y: 2.12, r: [.42, .5, .44], ...((design.body || {}).head || {}), y: ((design.body || {}).head || { y: 2.12 }).y - .13 }, foot: (design.body || {}).foot || .46, sole: .15 }), x: w.x || 0, z: w.z || 0 }; }), find = n => W.find(q => nameOf(q.w) === n);
  const placeOf = (q, t) => { if (q.body) { const s = q.body.at(t); return [s.x * q.k, s.z * q.k]; } return [q.x, q.z]; };
  for (const q of W) { let from = [q.x, q.z]; const script = (q.w.body || [[0, 'easy']]).map(([t, n, o = {}]) => { o = { ...o }; const spot = v => { if (Array.isArray(v)) return v; const e = find(v); if (!e) throw new Error(`drawn: "body": nobody is called "${v}"`); const [x, z] = placeOf(e, t); return [x, e.form.leg * e.k + e.form.head.y * e.k, z]; }; if (o.to !== undefined) { const v = spot(o.to); let to = [v[0], v[v.length - 1]]; if (!Array.isArray(o.to)) { const d = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1, stop = Math.min(d, o.near ?? 2.5); to = to.map((c, i) => c + (from[i] - c) / d * stop); } from = to; o.to = to.map(c => c / q.k); } if (o.path) o.path = o.path.map(c => c.map(v => v / q.k)); if (o.at !== undefined) o.at = spot(o.at).map(c => c / q.k); if (o.seat) o.seat /= q.k; return [t, n, o]; });
    const beats = q.w.talk ? Body.stresses(f => Tracks.heard(f) * (t => t === true ? 1 : t || 0)(Tracks.at(q.w.talk, f - film0, f)), film0, film0 + 20) : []; q.body = Body.of(script, q.form, { x: q.x / q.k, z: q.z / q.k, face: q.w.face || 0, seat: q.w.sits ? q.w.sits / q.k : 0, seed: q.i + 1, beats, until: 12 }); q.mood = q.w.mood ? Alive.moodOf(q.w.mood) : []; let see = q.w.see; if (q.mood.length && see) see = Alive.sight(see, q.w.mood); q.see = see ? Alive.gazeOf(see, q.i + 1) : null; }
  casts.set(key, W); return W;
}
/** What one person is at a second: a state of the body with the face, the look and the voice in it */
function stateOf(all, q, t, film, V) {
  const s = q.body.at(t), w = q.w, f = { blink: Tracks.blink(film, q.i + 1) }; if (q.mood.length) { const e = Alive.feel(q.mood, t, q.i); Object.assign(f, e.face); f.lid = clamp(.16 + (e.face.lid || 0) * (e.face.lid > 0 ? .8 : .5)); for (const [a, b] of [['pitch', 'pitch'], ['yaw', 'yaw'], ['roll', 'roll'], ['bend', 'bend']]) s[a] += e.body[b] || 0; f.blink = Math.max(Alive.blinks(f.blink, q.mood, t) || 0, 0); }
  if (q.see) { const me = [s.x * q.k, (q.form.leg + s.hip[1] + q.form.head.y) * q.k, s.z * q.k], dirTo = n => { let to; if (Array.isArray(n)) to = n; else if (n === 'camera') to = [me[0] + 9 * Math.sin(V.yaw / DEG), me[1], me[2] + 9 * Math.cos(V.yaw / DEG)]; else { const o = all.find(e => nameOf(e.w) === n); if (!o) throw new Error(`drawn: "see": nobody is called "${n}"`); const e = o.body.at(t); to = [e.x * o.k, (o.form.leg + e.hip[1] + o.form.head.y) * o.k, e.z * o.k]; } const d = to.map((v, i) => v - me[i]), a = Math.atan2(d[0], d[2]) * DEG - s.face; return [((a + 180) % 360 + 360) % 360 - 180, Math.atan2(d[1], Math.hypot(d[0], d[2])) * DEG]; }, g = Alive.gaze(q.see, t, dirTo, q.i + 1, null); if (g) { s.yaw += g.yaw + g.twist; s.pitch += g.pitch; s.twist += g.twist; f.look = g.look; f.blink = Math.max(f.blink || 0, g.blink || 0); } }
  const talk = Tracks.at(w.talk, t, film); if (talk) { const v = clamp(Tracks.heard(film) * (talk === true ? 1 : talk)), n = Math.floor(film * 9), r = Math.abs(Math.sin(n * 91.7 + q.i * 13.3) * 43758.5) % 1; f.mouth = Math.max((f.mouth || 0) * .3, v); f.pout = (f.pout || 0) + (r < .3 ? .8 : 0) * v; f.wide = (f.wide || 0) + (r > .7 ? .8 : 0) * v; s.pitch += 4 * v; f.raise = (f.raise || 0) + .3 * v; }
  for (const n of ['smile', 'brow', 'mouth', 'raise', 'lid', 'blush']) if (w[n] !== undefined) f[n] = Tracks.at(w[n], t, film); return { s, f };
}
const scaled = (j, k) => { if (k === 1) return j; const o = { ...j }; for (const [n, v] of Object.entries(j)) if (n === 'spine') o.spine = v.map(p => p.map(c => c * k)); else if (Array.isArray(v) && n !== 'headTurn') o[n] = v.map(c => c * k); return o; }, sizeOf = (b, k) => k === 1 ? b : { ...b, hips: b.hips * k, leg: b.leg * k, arm: b.arm * k, foot: b.foot * k, shoulder: b.shoulder.map(v => v * k), waist: b.waist.map(v => v * k), head: { ...b.head, y: b.head.y * k, r: b.head.r.map(v => v * k) } };
Blocks.register('drawn', {
  claim: 'identity, change, comparison',
  doc: 'Drawn people on a real skeleton: one script of what they do, and a way of drawing: cut paper, a living pencil line, a shadow theatre (65-drawn.md). They walk, stand, gesture and feel as those of "play" do.',
  params: {
    way: { type: 'string', default: 'paper', doc: list(Drawn.WAYS) }, set: { type: 'string', default: 'street', doc: list(Drawn.PLACES) },
    who: { type: 'array', required: true, doc: `[{ as, id?, x, z (0: the middle, minus is further), face: degrees (0 looks at us, 90 to the right), size, body: [[second, what, options]] (64-body.md), mood and see as in 60-acting.md, talk: true, held: { left / right: ${Object.keys(Drawn.HELD).join(' | ')} }, sits: the height of the seat, cut: true (the shot ends in the middle of a movement on purpose), own: other choices of dress }]. as: ${list(Drawn.PEOPLE)}` },
    cam: { type: 'object', doc: '{ at: [x, y] of the middle of the frame, wide: how many units the shorter side shows (a person is 4.7 high), yaw: from the side, shake }: every one a track' }, step: { type: 'number', doc: 'pictures a second: paper and pencil move on twos (12), the shadows every frame (0)' },
  },
  sample: { block: 'drawn', way: 'paper', set: 'street', who: [{ as: 'lady', face: 20, body: [[0, 'easy'], [.6, 'wave']] }] },
  draw(ctx, s, f, p) {
    const bad = problems(p); if (bad.length) throw new Error('drawn: ' + bad[0].message); const film = s.g ?? s.t, pre = Drawn.pen(p.way, ctx, { u: f.u, t: 0 }), step = p.step ?? pre.step, t = step ? Math.floor(s.t * step + 1e-6) / step : s.t, g = film - s.t + t, C = { at: [0, 2.6], wide: 8, yaw: 0, shake: 0, ...Tracks.all(p.cam || {}, s.t, film) }, q = C.shake || 0; C.at = [C.at[0] + q * .05 * Math.sin(film * 2.1), C.at[1] + q * .04 * Math.sin(film * 2.9 + 1)];
    const V = Drawn.view(C, [0, 0, f.W, f.H]), pen = Drawn.pen(p.way, ctx, { u: f.u, t: g }), all = castOf(p, film - s.t); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, f.W, f.H); ctx.clip(); Drawn.place({ ...pen, set: L => pen.set(L, V) }, V, p.set);
    const seen = all.map(q => { const { s, f } = stateOf(all, q, t, g, V), j = scaled(Body.joints(s, q.form), q.k), before = scaled(Body.joints(q.body.at(t - .12), q.form), q.k); return { q, s, f, j, before, z: V.flat(j.hips)[2] }; }).sort((a, b) => a.z - b.z); for (const { q, s, f, j, before } of seen) Drawn.person({ ...pen, group: (n, z, L, P) => pen.group(n, z, L, P, V) }, V, nameOf(q.w), q.design, sizeOf(q.form, q.k), s, j, before, f, q.w.held); pen.end(V); ctx.restore();
  },
});
/** What the linter asks */
function problems(p) {
  const out = [], one = (what, v, all) => { if (v !== undefined && !all.includes(v)) out.push({ message: `unknown ${what} "${v}"`, fix: `one of: ${all.join(', ')}` }); }; one('way of drawing', p.way, Object.keys(Drawn.WAYS)); one('place', p.set, Object.keys(Drawn.PLACES)); for (const w of p.who || []) { one('character', w.as, Object.keys(Drawn.PEOPLE)); for (const h of Object.values(w.held || {})) one('thing in a hand', h, Object.keys(Drawn.HELD)); } return out;
}
/** What the linter says about a film: shots [{ id, dur, pictures }] */
function review(shots) {
  const out = []; for (const { id, dur, pictures } of shots) for (const p of pictures) { const put = (level, message, fix) => out.push({ level, rule: 'drawn', shot: id, message, fix }), bad = problems(p); bad.forEach(b => put('error', b.message, b.fix)); if (bad.length) continue; let all; try { all = castOf({ who: JSON.parse(JSON.stringify(p.who)) }, 0); } catch (e) { put('error', e.message.replace(/^(drawn|body): /, ''), 'the names are in 64-body.md and 65-drawn.md'); continue; }
    for (const q of all) { const name = nameOf(q.w); for (const m of q.body.check().bad) put('warn', `"${name}": ${m}`, 'give it more time, or take a calmer word (64-body.md)'); const last = dur && !q.w.cut && q.body.marks.find(m => m.t < dur && m.to > dur + .25); if (last) put('warn', `"${name}": "${last.name}" at ${last.t.toFixed(1)} s needs until ${last.to.toFixed(1)} s, and the shot ends at ${dur} s`, 'begin it earlier, make the shot longer, or go on with it in the next shot'); } }
  return out;
}
return { castOf, stateOf, problems, review };
});
