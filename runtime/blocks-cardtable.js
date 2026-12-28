// A sleight of hand at a table (63-hands.md): somebody shuffles, springs, shows two cards, and something goes on behind the door. The tricks are a list of names; the hands, the looks, the camera and the sounds come from it.
// needs: three-classic.js, vendor/three-0.160.1/three.min.js, tracks.js, klodik.js, puppets.js, light.js, finish.js, sets.js, cast.js, figure.js, pets.js, blocks-sketch.js, mouth.js, eyelids.js, expression.js, features.js, dolls.js, stages.js, folk.js, mimic.js, beats.js, alive.js, hands.js, arms.js, deck.js, tricks.js, table.js
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./blocks.js'), require('./tracks.js'), require('./blocks-sketch.js'), require('./dolls.js'), require('./mimic.js'), require('./alive.js'), require('./hands.js'), require('./arms.js'), require('./tricks.js'), require('./table.js'));
  else root.CardTable = factory(root.Blocks, root.Tracks, root.Sketch, root.Dolls, root.Mimic, root.Alive, root.Hands, root.Arms, root.Tricks, root.Table);
})(typeof self !== 'undefined' ? self : this, function (Blocks, Tracks, Sketch, Dolls, Mimic, Alive, Hands, Arms, Tricks, Table) {
'use strict';
const { clamp, lerp, step } = Hands.vec, RAD = Math.PI / 180, DEG = 180 / Math.PI, HEAD = [0, 4.6, -3.2], LENS = [0, 5.8, 13];
/** the framings: from, to, the angle of the lens. In all of them the face and both hands are inside */
const CAMS = {
  wide: { doc: 'the table, the man, the door', at: [.35, 5.7, 14.6], to: [.03, 2.85, -1.1], fov: 38 },
  close: { doc: 'the hands large, the face over them: for the tricks', at: [.1, 3.7, 10.9], to: [.1, 2.7, .1], fov: 39 },
  face: { doc: 'the face and the hands on the table: for a reaction', at: [.1, 5.7, 12.2], to: [.1, 3.2, -1.3], fov: 35 },
  high: { doc: 'from above: a riffle and a bridge', at: [0, 9, 10.4], to: [0, 1.9, -.8], fov: 37 },
};
const made = new Map(), routineOf = list => { const k = JSON.stringify(list); if (!made.has(k)) made.set(k, Tricks.routine(list)); return made.get(k); };
/** Where somebody who does tricks looks when nobody says it: at the cards, and at us when there is something to show; at the door when it makes a noise */
function looks(p, R) {
  if (p.see) return (Array.isArray(p.see) && Array.isArray(p.see[0]) ? p.see : [[0, p.see]]).map(([at, to]) => [at, to, { hold: true }]);
  const out = []; for (const x of R.pieces) { if (x.do === 'aces') out.push([x.start, 'cards'], [lerp(x.start, x.end, .28), 'camera'], [lerp(x.start, x.end, .84), 'cards']); else if (x.do === 'rest') out.push([x.start, 'camera']); else { out.push([x.start, 'cards']); if (x.do === 'bridge') out.push([lerp(x.start, x.end, .8), 'camera']); } } if (R.dur) out.push([R.dur, 'camera']);
  for (const at of p.door || []) { for (let i = out.length - 1; i >= 0; i--) if (out[i][0] > at - .1 && out[i][0] < at + .95) out.splice(i, 1); const back = [...out].filter(v => v[0] <= at).pop(); out.push([at + .14, 'door'], [at + .85, back && back[1] === 'cards' ? 'cards' : 'camera']); }
  out.sort((a, b) => a[0] - b[0]); return out.filter((v, i) => !i || v[0] > out[i - 1][0] + .02).map(v => [...v, { hold: true }]);
}
const plans = new Map(), planOf = p => { const k = JSON.stringify([p.tricks, p.see, p.door, p.mood]); if (!plans.has(k)) { const R = routineOf(p.tricks); plans.set(k, { R, see: Alive.gazeOf(p.mood ? Alive.sight(looks(p, R), p.mood) : looks(p, R), 3), mood: p.mood ? Alive.moodOf(p.mood) : [] }); } return plans.get(k); };
const dirTo = v => { const d = v.map((x, i) => x - HEAD[i]); return [Math.atan2(d[0], d[2]) * DEG, Math.atan2(d[1], Math.hypot(d[0], d[2])) * DEG]; };
/** the handle: somebody pulls it twice and shakes it */
const handle = (door, t) => (door || []).reduce((s, a) => { const f = (t - a) * 30; return f < 0 || f > 22 ? s : s + .5 * (step(0, 2.5, f) * step(6, 4, f) + 1.1 * step(7, 9, f) * step(13, 10.5, f) + .25 * Math.sin((f - 13) * 2) * step(13, 14, f) * step(21, 15, f)); }, 0);
/** One camera: a name, or a list of cuts [[second, name, how much closer it creeps until the next one]] */
function cameraAt(cam, t, end, W, H) {
  const cuts = typeof cam === 'string' ? [[0, cam]] : cam; let i = 0; while (i + 1 < cuts.length && cuts[i + 1][0] <= t) i++; const [a, name, creep = .05] = cuts[i], b = cuts[i + 1] ? cuts[i + 1][0] : Math.max(end, a + 1), C = CAMS[name], k = clamp((t - a) / (b - a)) * creep, n = (w, q) => Math.sin(t * w + q), at = C.at.map((v, j) => lerp(v, C.to[j], k));
  // a wide frame has room at the sides: the lens is counted for the height; a tall one is counted for the width of the arms
  const aspect = W / H, fov = aspect <= .7 ? C.fov * Math.min(1.35, .5625 / aspect) : C.fov * lerp(.94, .84, clamp((aspect - .7) / 1.1)), low = aspect > .7 ? .12 : 0;
  return { at: [at[0] + .018 * n(2.1, 0) + .012 * n(4.1, 1), at[1] + .015 * n(2.7, 2), at[2]], to: [C.to[0] + .005 * n(2.1, 0), C.to[1] + low, C.to[2]], fov, aspect, roll: .004 * n(1.5, 0) };
}
/** Everything at a second: the state for Table.pose. In Tricks.SIT every half of a frame of every trick is possible (test), so the body always has somewhere to give way to */
function stateAt(p, t, clock, W, H) {
  const P = planOf(p), s = actAt(p, t, clock, W, H); P.give = P.give || Arms.giveWay(Math.ceil(P.R.dur * 60) + 1, i => actAt(p, i / 60, 0), Tricks.SIT); return Arms.gate({ ...s, body: P.give(t * 60, s.body) }, `cardtable at ${t.toFixed(2)} s, ${s.piece}`);
}
function actAt(p, t, clock, W = 9, H = 16) {
  const { R, see, mood } = planOf(p), s = R.at(clamp(t, 0, R.dur - 1e-4)), L = s.L, H_ = s.R, c = [0, 1, 2].map(i => (L.p[i] + H_.p[i]) / 2), breath = Math.sin(t * 2), dy = L.p[1] - H_.p[1], f = Alive.feel(mood, t, 1), show = s.piece === 'aces' ? step(.9, 1.7, s.up) : 0;
  const g = Alive.gaze(see, t, to => to === 'cards' ? dirTo(s.look) : to === 'camera' ? dirTo(LENS) : to === 'door' ? [50, 3] /* the door is behind: over the shoulder, and we still see both eyes */ : Array.isArray(to) ? dirTo(to) : null, 3), q = [['R', -1, H_], ['L', 1, L]].map(([n, k, h]) => [n, h]), b = f.body;
  return { ...s, ...Object.fromEntries(q), body: { lean: .07 + .012 * breath - .05 * clamp((s.up - 1) / 2) + b.bend * RAD * .7, turn: .1 * g.yaw * RAD + g.twist * RAD * .5 + .05 * c[0], roll: -.021 * clamp(dy, -2.5, 2.5) + b.roll * RAD * .2, x: .12 * c[0], y: .012 * breath + b.up * .5, z: 0 },
    head: { yaw: (g.yaw + g.twist * .5 + b.yaw) * RAD, pitch: (g.pitch + b.pitch) * RAD + .02, roll: b.roll * RAD - .02 * clamp(dy, -2, 2) + .025 * Math.sin(t * .9) }, look: g.look, feel: f.face, blink: Math.max(Alive.blinks(Tracks.blink(clock, 2), mood, t), g.blink), lever: handle(p.door, t), slit: 1, cam: cameraAt(p.cam, t, R.dur, W, H) };
}
/** The muscles of a feeling over the face the doll was born with */
function faceOf(who, f) { const D = Dolls.DOLLS[who], E = D.eyes || {}, lid = E.lid ?? .2, under = E.under ?? .1, glad = clamp(f.smile || 0), o = { lid: lid + (f.lid > 0 ? (1 - lid) * f.lid : (f.lid || 0) * (lid + .12)), under: under + (1 - under) * .9 * (f.under || 0), mouth: (f.mouth || 0) * (1 - .65 * glad), grin: Math.min(.75, (f.mouth || 0) * glad * 2.4) + (f.wide || 0) * .8, oneBrow: f.one || 0, round: (f.round || 0) + (f.pout || 0) * .5 }; for (const m of ['brow', 'raise', 'smile', 'side', 'wink', 'press', 'sneer', 'blush', 'glee']) if (f[m]) o[m] = f[m]; return o; }
const stages = new Map(); let acc = null;
function render(p, W, H, t, clock) {
  const T3 = globalThis.THREE; if (!T3) throw new Error('cardtable: Three.js is not loaded (build the page with render/make.mjs)'); const R = Sketch.rendererOf(T3, W, H), key = JSON.stringify([p.who, p.look, p.colors, p.sign]); if (!stages.has(key)) stages.set(key, Table.stage(T3, R, { who: p.who, look: p.look, colors: p.colors, sign: p.sign })); const S = stages.get(key), n = Math.max(1, Math.round(p.shutter)), cuts = Array.isArray(p.cam) ? p.cam.map(c => c[0]) : [];
  const one = u => { const s = stateAt(p, u, clock + u - t, W, H); S.pose({ ...s, face: { ...faceOf(p.who, s.feel), look: s.look, blink: s.blink, clock } }); return S.render(W, H); }; if (n === 1) return one(t);
  // the moments inside a frame are added up. The shutter is short (a fifth of a frame): a longer one makes a comb of the flying cards
  if (!acc) acc = document.createElement('canvas'); if (acc.width !== W || acc.height !== H) { acc.width = W; acc.height = H; } const x = acc.getContext('2d'); for (let i = 0; i < n; i++) { let u = Math.max(0, t + (i / (n - 1) - .5) * .2 / 30); for (const c of cuts) if (t >= c - 1e-6 && u < c) u = c; else if (t < c - 1e-6 && u >= c) u = c - 1e-4; x.globalAlpha = 1 / (i + 1); x.drawImage(one(u), 0, 0, W, H); } x.globalAlpha = 1; return acc;
}
const at0 = (p, s) => p.clock === 'film' ? (s.g ?? s.t) : s.t;
Blocks.register('cardtable', {
  claim: 'identity, change',
  doc: 'A character at a table who does tricks with a real deck, with real hands (63-hands.md), and a door behind. For a caption joke ("when you have to distract the guests"), an intro, a wait. The list of tricks is the length of the scene.',
  params: {
    tricks: { type: 'array', required: true, doc: `names or { do, speed: 1 (.4 to 1.8), for: seconds (rest), cards: ["AC", "10H"] (aces) }. ${Object.entries(Tricks.PIECES).filter(([k]) => k !== 'split' && k !== 'join').map(([k, v]) => `${k} (${(v.dur / 30).toFixed(1)} s): ${v.doc.split('. ')[0]}`).join('; ')}` },
    who: { type: 'string', default: 'sleepy', doc: `a doll: ${Table.WHO().join(', ')}` },
    look: { type: 'string', default: 'wine', doc: `colours that go together: ${Object.keys(Table.LOOKS).join(', ')}` }, colors: { type: 'object', default: {}, doc: `your own over them, #RRGGBB: ${Object.keys(Table.LOOKS.wine).join(', ')}` },
    sign: { type: 'string', default: 'WC', doc: 'the word on the door' }, door: { type: 'array', default: [], doc: 'the seconds when somebody pulls the handle from the other side' },
    mood: { type: 'array', doc: `[[second, feeling, how much, { hide: feeling }]], as in 60-acting.md: ${Alive.NAMES.join(', ')}` },
    see: { type: 'array', doc: '[[second, "cards", "camera", "door", aside, down, up, far or [x, y, z]]]. Not said: at the cards, at us when there is something to show, at the door when it is pulled' },
    cam: { type: 'array', default: 'wide', doc: `a name or cuts [[second, name, how much closer it creeps .05]]: ${Object.entries(CAMS).map(([k, v]) => `${k} (${v.doc})`).join(', ')}` },
    shutter: { type: 'number', default: 1, doc: 'how many moments are added up in a frame: 4 gives soft fast hands and takes four times longer' }, clock: { type: 'string', default: 'shot', doc: 'whose seconds: shot, or film (one act over several shots)' }, sounds: { type: 'boolean', default: true, doc: 'false: the cards and the handle are not heard' },
  },
  sample: { block: 'cardtable', tricks: ['bridge', 'spring'], cam: 'close' },
  draw(ctx, s, f, p) { const bad = problems(p); if (bad.length) throw new Error('cardtable: ' + bad[0].message); ctx.drawImage(render(p, f.W, f.H, at0(p, s), s.g ?? s.t), 0, 0, f.W, f.H); },
});
function problems(p) {
  const out = Tricks.problems(p.tricks), add = (message, fix) => out.push({ message, fix }), one = (what, v, all) => { if (v !== undefined && !all.includes(v)) add(`there is no ${what} "${v}"`, `one of: ${all.join(', ')}`); };
  one('character at the table', p.who, Table.WHO()); one('look', p.look, Object.keys(Table.LOOKS)); for (const c of typeof p.cam === 'string' ? [[0, p.cam]] : p.cam || []) one('camera', c[1], Object.keys(CAMS)); for (const k of Object.keys(p.colors || {})) one('colour', k, Object.keys(Table.LOOKS.wine));
  try { if (p.mood) Alive.moodOf(p.mood); } catch (e) { add(e.message, 'see 60-acting.md'); } return out;
}
/** What the linter asks about a whole film: shots [{ id, dur, start, picture }] */
function review(shots) {
  const out = [], put = (level, shot, message, fix) => out.push({ level, rule: 'cardtable', shot, message, fix });
  for (const { id, dur, start = 0, picture: p } of shots) { const bad = problems(p); bad.forEach(b => put('error', id, b.message, b.fix)); if (bad.length) continue; const R = routineOf(p.tricks), a = p.clock === 'film' ? start : 0, b = a + (dur ?? R.dur), last = R.pieces.find(x => x.start < b - .05 && x.end > b + .1);
    if (last) put('warn', id, `the shot ends in the middle of "${last.do}" (it is over at ${(last.end - a).toFixed(2)} s, the shot at ${(b - a).toFixed(2)})`, `make the shot ${(last.end - a).toFixed(2)} s, take the trick out or give it a "speed"`); if (R.dur < b - 1.2) put('warn', id, `the tricks are over at ${(R.dur - a).toFixed(2)} s and the hands lie still until ${(b - a).toFixed(2)}`, 'add a trick, or { "do": "rest", "for": seconds }: the fingers drum');
    for (const d of p.door || []) if (d < a || d > b - .6) if (p.clock !== 'film') put('warn', id, `the handle is pulled at ${d} s and nobody sees it`, `between 0 and ${(b - a - .6).toFixed(1)}`); }
  return out;
}
/** What is heard: [{ at: seconds of the shot, kind, gain, dur }] */
function sounds(p, dur, start = 0) {
  if (p.sounds === false || problems(p).length) return []; const a = p.clock === 'film' ? start : 0, out = [], K = { riffle: ['riffle', .26], stream: ['flutter', .22], knock: ['pat', .3], show: ['snap', .2] }; for (const e of routineOf(p.tricks).heard()) out.push({ at: e.at - a, kind: K[e.kind][0], gain: K[e.kind][1], ...(e.for ? { dur: +e.for.toFixed(3) } : {}) }); for (const d of p.door || []) out.push({ at: d - a, kind: 'rattle', gain: .3 }); return out.filter(e => e.at >= -.01 && e.at < dur).map(e => ({ ...e, at: Math.max(0, e.at) })).sort((x, y) => x.at - y.at);
}
return { problems, review, sounds, stateAt, looks, handle, cameraAt, CAMS };
});
