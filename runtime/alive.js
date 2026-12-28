// Acting for the play block (60-acting.md): a feeling that begins, peaks, settles and leaks; a gaze that goes to somebody, the eyes before the head; hands that meet a thing, a person, another hand.
// Everything is counted from the second alone (the frames may be drawn in any order). Pure, loads in plain Node: the stage gives the places of heads, hands and things.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./mimic.js'), require('./beats.js')); else root.Alive = factory(root.Mimic, root.Beats);
})(typeof self !== 'undefined' ? self : this, function (Mimic, Beats) {
'use strict';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, DEG = 180 / Math.PI;
/** Minimum jerk: starts slowly, is fastest in the middle, settles */
const mj = k => { k = clamp(k); return k * k * k * (10 - 15 * k + 6 * k * k); }, bump = (t, a, b) => t <= a || t >= b ? 0 : Math.sin((t - a) / (b - a) * Math.PI) ** 2;

// ---------------------------------------------------------------- the feeling in time
// on: seconds to the peak; keep: what is left of it when it has settled; settle: how fast it does; body: what the body does with it (degrees; up: the head in units)
const TIMING = {
  calm: { on: .6, keep: 1 }, joy: { on: .55, keep: .8, settle: 1.4, body: { pitch: -4, bend: -2, up: .02 } }, polite: { on: .26, keep: .9, settle: .5, fake: true, body: { roll: 4, pitch: 2 } }, sweet: { on: .35, keep: .9, settle: .8, fake: true, body: { roll: 9, pitch: 4, bend: 4 } },
  anger: { on: .32, keep: .85, settle: 1.2, body: { pitch: 7, bend: 4, up: -.03 } }, rage: { on: .22, keep: .8, settle: .9, body: { pitch: 2, bend: 9 } }, contempt: { on: .4, keep: .9, settle: 1, body: { pitch: -6, roll: -5, bend: -3 } }, disgust: { on: .3, keep: .7, settle: .9, body: { pitch: -5, yaw: 8, bend: -5 } },
  sad: { on: .95, keep: .95, settle: 2, body: { pitch: 11, bend: 6, up: -.05 } }, fear: { on: .2, keep: .75, settle: .8, body: { pitch: -3, bend: -7, up: .02 } }, surprise: { on: .15, keep: .22, settle: .45, body: { pitch: -6, bend: -5, up: .05 } }, sleepy: { on: .9, keep: 1, body: { pitch: 6, bend: 4, up: -.04 } }, drunk: { on: .8, keep: 1, body: { roll: 6 } },
  suspicion: { on: .4, keep: .9, settle: 1.2, body: { yaw: -7, roll: 4, pitch: 3 } }, smug: { on: .5, keep: .9, settle: 1, body: { pitch: -6, roll: 5, bend: -3 } },
  laugh: { on: .3, keep: .85, settle: 1, body: { pitch: -11, bend: -5, up: .03 } }, love: { on: .8, keep: 1, body: { roll: 8, pitch: 2, bend: 3 } }, evil: { on: .7, keep: 1, body: { pitch: 9, bend: 4 } }, shame: { on: .5, keep: .95, settle: 1.5, body: { pitch: 10, roll: 5, bend: 5, up: -.05 } }, cry: { on: .7, keep: .9, settle: 1.2, body: { pitch: 6, bend: 8, up: -.04 } }, pain: { on: .12, keep: .7, settle: .8, body: { pitch: 7, roll: -6, bend: 7, up: -.05 } }, bored: { on: .8, keep: 1, body: { pitch: 4, roll: 9, bend: 5, up: -.04 } }, doubt: { on: .4, keep: .95, settle: 1, body: { roll: -8, yaw: 5, pitch: -2 } },
  stare: { on: .3, keep: 1 },
};
// the parts of a face do not start together: the eyes, then the brows, the mouth, and the body last
const LAG = { lid: 0, under: .03, wink: 0, raise: .02, brow: .05, one: .08, mouth: .1, round: .1, smile: .13, side: .17, wide: .13, pout: .14, press: .12, sneer: .06, glee: 0, blush: .5, tear: .6 }, BODY_LAG = .2, UPPER = ['lid', 'under', 'raise', 'brow', 'one', 'wink'];
/** mood: [[second, feeling, how much 1, { hide: the feeling that is shown over it, with: { another: how much }, face: { muscle: how much } }], ...]: a feeling lasts until the next one. In the place of a feeling: a mask or a beat of beats.js */
function moodOf(mood) {
  const list = Beats.unfold(mood).map(([at, name, amount = 1, o = {}, from]) => { for (const n of [name, o.hide, ...Object.keys(o.with || {})].filter(Boolean)) if (!TIMING[n]) throw new Error(`alive: no feeling "${n}" (${Object.keys(TIMING).join(', ')}; masks: ${Object.keys(Beats.MASKS).join(', ')}; beats: ${Object.keys(Beats.BEATS).join(', ')})`); for (const m of Object.keys(o.face || {})) if (!Mimic.MUSCLES.includes(m)) throw new Error(`alive: no muscle "${m}" (${Mimic.MUSCLES.join(', ')})`); return { at, name, amount, hide: o.hide, with: o.with, face: o.face, ...(from ? { from } : {}) }; });
  list.forEach((e, i) => { if (i && e.at <= list[i - 1].at) throw new Error(`alive: the feelings go back in time: ${e.at} comes after ${list[i - 1].at}`); }); return list;
}
/** How much of a feeling there is, d seconds after it began: up to the peak and a little over it, then down to what stays */
const grow = (d, T) => { if (d <= 0) return 0; const up = mj(d / T.on), over = 1 + .1 * bump(d, T.on * .6, T.on * 2.2), fall = T.settle ? lerp(1, T.keep, mj((d - T.on * 1.3) / T.settle)) : 1; return up * over * fall; };
function feel(list, t, seed = 0) {
  const face = {}, body = { pitch: 0, yaw: 0, roll: 0, bend: 0, up: 0 }, put = (o, n, v) => { o[n] = (o[n] || 0) + v; };
  list.forEach((e, i) => {
    const next = list[i + 1], first = i === 0 && e.at <= 0, one = (name, k, muscles, delay = 0) => {
      const T = TIMING[name], F = Mimic.FEELINGS[name].face, live = 1 + .06 * Math.sin(t * 1.7 + seed * 2.1 + i) + .04 * Math.sin(t * 3.9 + seed);
      for (const [m, v] of Object.entries(F)) { if (m === 'blink' || (muscles && !muscles(m))) continue; const lag = LAG[m] ?? .1, on = first ? lerp(T.keep, 1, .3) : grow(t - e.at - lag - delay, T), off = next ? 1 - mj((t - next.at - lag * .6) / Math.max(.18, TIMING[next.name].on * .8)) : 1; put(face, m, v * k * on * off * live); }
      if (T.fake) put(face, 'side', .22 * k * (first ? 1 : grow(t - e.at - .1, T)) * (next ? 1 - mj((t - next.at) / .25) : 1)); // a smile that is not felt is not even
      const on = first ? T.keep : grow(t - e.at - BODY_LAG - delay, { ...T, on: T.on * 1.6 }), off = next ? 1 - mj((t - next.at - BODY_LAG * .5) / .5) : 1; for (const [n, v] of Object.entries(T.body || {})) put(body, n, v * k * on * off * (muscles ? .5 : 1)); };
    for (const [n, k] of Object.entries(e.with || {})) one(n, k); for (const [m, v] of Object.entries(e.face || {})) put(face, m, v * (first ? 1 : mj((t - e.at - (LAG[m] ?? .1)) / .45)) * (next ? 1 - mj((t - next.at) / .3) : 1)); if (!e.hide) one(e.name, e.amount); else { /* somebody hides it: a flash of the truth for a fifth of a second, then the mask; the brows and the lids keep telling */
      const flash = bump(t, e.at, e.at + .34) * e.amount, F = Mimic.FEELINGS[e.name].face; for (const [m, v] of Object.entries(F)) if (m !== 'blink') put(face, m, v * flash); one(e.hide, 1, m => m !== 'under' && !UPPER.includes(m), .24); one(e.hide, .4, m => m !== 'under' && UPPER.includes(m), .24); one(e.name, e.amount * .7, m => UPPER.includes(m), .24); }
  }); return { face, body };
}

// ---------------------------------------------------------------- the gaze
const REST = { aside: [24, -7], down: [6, -24], up: [16, 20], far: [0, 2], front: [0, 0] };
/** see: [[second, target, { hold: true }], ...] with target "camera", the id of somebody, "id.left" / "id.right" (a hand), the id of a thing, [x, y, z] of the stage, or aside, down, up, far, front.
 *  Nobody stares: a look at a person or at the lens is broken for a moment after about three seconds, unless hold is said */
function gazeOf(see, seed = 0, end = 60) {
  const raw = (Array.isArray(see) && Array.isArray(see[0]) ? see : [[0, see]]).map(([at, to, o = {}]) => ({ at, to, hold: o.hold })), out = [];
  raw.forEach((f, i) => { if (i && f.at <= raw[i - 1].at) throw new Error(`alive: the looks go back in time: ${f.at} comes after ${raw[i - 1].at}`); out.push(f); const stop = raw[i + 1] ? raw[i + 1].at : end, social = typeof f.to === 'string' && !(f.to in REST) && !f.to.includes('.'); if (!social || f.hold) return; let t = f.at, n = 0; for (;;) { const e = seed * 7 + i * 13 + n * 3, away = t + 3.3 + 1.3 * (rnd(e) - .5), back = away + .45 + .4 * rnd(e + 1); if (back > stop - .5) break; out.push({ at: away, to: rnd(e + 2) > .45 ? 'aside' : 'down', side: rnd(e + 4) > .5 ? 1 : -1, small: .7 }, { at: back, to: f.to }); t = back; n++; } }); return out;
}
/** dirTo(target) -> [yaw, elevation] in degrees from the front of the body, or null. Gives the eyes, the head and the chest, and the lids that close on the way */
/** Turned out to the lens: somebody who looks at a partner in full profile shows the white of the eye and no pupil. So a turn away from the lens is taken whole up to 38 degrees and then only by a third */
const cheat = (yaw, lens) => { const d = yaw - lens, a = Math.abs(d); return a < 38 || a > 125 ? yaw : lens + Math.sign(d) * (38 + (a - 38) * .34); };
/** How far round somebody looks, in degrees from the front of the body. What is behind is looked at over the shoulder, from the corner of the eye: a neck does not go round like that of an owl */
const NECK = 100;
function gaze(fix, t, dirTo, seed = 0, lens = null) {
  const dir = f => { const d = raw(f); return [clamp(lens === null ? d[0] : cheat(d[0], lens), -NECK, NECK), d[1]]; }, raw = f => { const r = typeof f.to === 'string' && REST[f.to]; if (r) return r.map((v, i) => v * (f.small || 1) * (i ? 1 : f.side || (rnd(seed + 5) > .5 ? 1 : -1))); return dirTo(f.to) || [0, 0]; };
  // the head does what is over 12 degrees, the chest helps when it is far
  const share = d => { const a = Math.abs(d[0]), s = Math.sign(d[0]), chest = Math.max(0, a - 48) * .5; return { chest: s * chest, yaw: s * Math.max(0, a - 12) * .72 - s * chest * .72, up: Math.sign(d[1]) * Math.max(0, Math.abs(d[1]) - 10) * .5 }; };
  let was = dir(fix[0]), h = share(was), eye = [...was], head = { ...h }, blink = 0; const jitter = [0, 0];
  for (let i = 1; i < fix.length && fix[i].at <= t + .001; i++) {
    const f = fix[i], d = dir(f), g = share(d), size = Math.hypot(d[0] - was[0], d[1] - was[1]), k = mj((t - f.at) / Math.max(.05, .021 + .0022 * size)), kh = mj((t - f.at - .06) / (.26 + .006 * size)), kc = mj((t - f.at - .16) / (.45 + .006 * size));
    eye[0] += (d[0] - was[0]) * k; eye[1] += (d[1] - was[1]) * k; head.yaw += (g.yaw - h.yaw) * kh; head.up += (g.up - h.up) * kh; head.chest += (g.chest - h.chest) * kc; if (size > 24) blink = Math.max(blink, bump(t, f.at - .02, f.at + .2)); was = d; h = g; }
  // the eyes never lie still: small jumps between the eyes and the mouth of the one they look at
  let at = 0, n = 0; while (at + .35 + .8 * rnd(seed + n * 2.7) < t && n < 400) { at += .35 + .8 * rnd(seed + n * 2.7); n++; } const spot = j => [(rnd(seed + j * 5.1) - .5) * 4.4, (rnd(seed + j * 9.7) - .6) * 3.2], a = n ? spot(n - 1) : [0, 0], b = spot(n), q = n ? mj((t - at) / .04) : 1; jitter[0] = lerp(a[0], b[0], q); jitter[1] = lerp(a[1], b[1], q);
  const ex = clamp(eye[0] - head.yaw - head.chest + jitter[0], -34, 34), ey = clamp(eye[1] - head.up + jitter[1], -24, 24); /* the iris never leaves the eye: a white eye is a fault and not a look */ const lx = ex / 35.5, ly = ey / 28.6, far = Math.min(1, .62 / (Math.hypot(lx, ly) || 1)); return { look: [lx * far, ly * far], yaw: head.yaw, pitch: -head.up, twist: head.chest, blink };
}
/** The blinks: some by themselves, one when a feeling changes, none while somebody is startled, and two after it */
function blinks(own, list, t) { let b = own; list.forEach((e, i) => { if (e.at <= 0 && !i) return; const s = e.name === 'surprise' || e.name === 'fear' || e.name === 'stare'; if (s) { if (t > e.at - .1 && t < e.at + .75) b = 0; b = Math.max(b, bump(t, e.at + .78, e.at + .94), bump(t, e.at + 1.02, e.at + 1.18)); } else b = Math.max(b, bump(t, e.at - .06, e.at + .14)); }); return b; }

// ---------------------------------------------------------------- what they do with each other and with things. at: the second of the contact, so that it falls on the beat
const ACTS = {
  take: { doc: 'the hand goes to a thing, opens on the way, closes on it and brings it to the body', need: ['who', 'thing'] },
  put: { doc: 'the thing is set down at place [x, y, z]; the hand lets go and comes back', need: ['who', 'thing', 'place'] },
  give: { doc: 'from hand to hand: the giver looks at the thing and then at the face, the other reaches a moment later, both hold it for an instant, then the first lets go', need: ['who', 'to', 'thing'] },
  touch: { doc: 'a hand on the shoulder, the head, the cheek or the hand of another (part), for: how long. The one who is touched gives way a little and looks', need: ['who', 'to'] },
  clink: { doc: 'two glasses meet and spring back', need: ['who', 'to'] },
  show: { doc: 'the thing is held up in front of another (to), who looks at it', need: ['who', 'to'] },
};
const LEAD = .62, sum = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)), len = a => Math.hypot(...a);
/** The looks that belong to an act: said only when the person has no "see" of their own */
function looks(acts, id) { const L = []; for (const a of acts || []) { const T = a.thing; if (a.who === id) { if (a.is === 'take') L.push([a.at - LEAD - .28, T], [a.at + .3, a.then || 'front']); if (a.is === 'put') L.push([a.at - LEAD - .1, a.place], [a.at + .25, a.then || 'front']); if (a.is === 'give') L.push([a.at - 1.15, T], [a.at - .55, a.to], [a.at - .02, T], [a.at + .35, a.to]); if (a.is === 'touch' || a.is === 'show') L.push([a.at - LEAD - .2, a.to]); if (a.is === 'clink') L.push([a.at - .5, a.to + '.right'], [a.at + .15, a.to]); } if (a.to === id) { if (a.is === 'give') L.push([a.at - .85, a.who], [a.at - .42, T], [a.at + .4, a.who]); if (a.is === 'touch') L.push([a.at + .22, a.who]); if (a.is === 'show') L.push([a.at - .15, T], [a.at + 1.1, a.who]); if (a.is === 'clink') L.push([a.at - .4, a.who + '.right'], [a.at + .2, a.who]); } } L.sort((a, b) => a[0] - b[0]); const out = []; for (const l of L) { if (l[0] < 0) l[0] = 0; if (out.length && l[0] - out[out.length - 1][0] < .12) out.pop(); out.push(l); } return out; }
/** Which hand does it, when it is not said: the one that has the thing; else the free one on the side of the other. on(id, other) is true when the other one (or the thing) is on the right of the picture for the body of id */
function sides(acts, held, on) { const has = {}; for (const [thing, who, side] of held) has[who + side] = thing; return (acts || []).slice().sort((a, b) => a.at - b.at).map(a => { const o = { ...a }, pick = (id, other, thing) => { const mine = ['left', 'right'].find(s => thing && has[id + s] === thing); if (mine) return mine; const near = on(id, other) ? 'right' : 'left', far = near === 'right' ? 'left' : 'right'; return has[id + near] && !has[id + far] ? far : near; };
  if (a.is === 'clink') { for (const [k, id, other] of [['side', a.who, a.to], ['toSide', a.to, a.who]]) o[k] = a[k] || ['left', 'right'].find(s => has[id + s]) || pick(id, other); return o; } o.side = a.side || pick(a.who, a.to || a.thing, a.is === 'touch' ? null : a.thing); if (a.is === 'give') o.toSide = a.toSide || pick(a.to, a.who); if (a.is === 'take') has[a.who + o.side] = a.thing; if (a.is === 'put') delete has[a.who + o.side]; if (a.is === 'give') { delete has[a.who + o.side]; has[a.to + o.toSide] = a.thing; } return o; }); }
/** Whose hand has the thing at a second: [[from, id, side], ...] */
function owners(acts, thing, start) { const o = start ? [[-1, ...start]] : []; for (const a of acts || []) if (a.thing === thing) { if (a.is === 'take') o.push([a.at, a.who, a.side || 'right']); if (a.is === 'put') o.push([a.at, null, a.place]); if (a.is === 'give') o.push([a.at + .1, a.to, a.toSide || 'right']); } return o; }
/** The hands of one person at a second. W: { own(side), rest(side), shoulder(side), arm, head(id), hand(id, side), shoulderOf(id, side), thing(id), size } gives places of the stage.
 *  -> { left?: { at: [x, y, z], k, curl, grip }, right?, push: [x, z] degrees } */
function hands(acts, id, t, W) {
  const out = { push: [0, 0] }, S = side => out[side] || (out[side] = { at: W.own(side), k: 0, curl: null, grip: 0 });
  const go = (side, goal, k, arc = .12) => { const h = S(side), d = len(sum(goal, h.at, -1)); h.at = sum(mix(h.at, goal, k), [0, arc * d * Math.sin(Math.PI * k), 0]); h.k = Math.max(h.k, k > 0 ? 1 : 0); return h; };
  const carry = {}; for (const a of acts || []) { const mine = a.who === id, side = mine ? a.side || (a.is === 'clink' ? 'right' : 'right') : a.toSide || 'right'; if (!mine && a.to !== id) continue; const lead = LEAD * clamp(.75 + .35 * (a.far || 1), .7, 1.3), d = t - a.at;
    const fingers = (h, from, to) => { h.curl = to; void from; };
    if (a.is === 'take' && mine) { if (d < -lead) continue; const spot = sum(W.place(a.thing), W.toPalm(a.thing), -1); if (d < 0) { const h = go(side, spot, mj((d + lead) / lead)); h.curl = lerp(.35, .06, mj((d + lead) / (lead * .6))); h.grip = mj((d + lead) / lead); } else { const h = go(side, spot, 1, 0); go(side, W.rest(side), mj((d - .14) / .6), .06); fingers(h, 0, lerp(.06, .74, mj(d / .1))); h.grip = 1; carry[side] = 1; } }
    if (a.is === 'put' && mine) { if (d < -lead) continue; const spot = sum(a.place, W.toPalm(a.thing), -1), h = go(side, spot, d < 0 ? mj((d + lead) / lead) : 1, .1); h.grip = 1; h.curl = d < .05 ? .74 : lerp(.74, .1, mj((d - .05) / .14)); if (d > .2) { const b = mj((d - .2) / .6); h.at = mix(h.at, W.own(side), b); h.grip = 1 - b; h.curl = lerp(.1, .35, b); if (b >= 1) delete out[side]; } }
    if (a.is === 'give') { const M = W.meet(a), late = mine ? -.12 : .06, L = mine ? lead + .1 : lead * .9, d2 = d - late, spot = sum(M, [0, 0, 0]); if (d2 < -L) continue; const h = go(side, mine ? spot : sum(spot, W.beside(a)), d2 < 0 ? mj((d2 + L) / L) : 1, mine ? .06 : .14);
      if (mine) { h.grip = 1; h.curl = d < .2 ? .74 : lerp(.74, .08, mj((d - .2) / .12)); h.at = sum(h.at, [0, .05 * bump(d, .1, .5) * (a.weight || .4), 0]); if (d > .36) { const b = mj((d - .36) / .65); h.at = mix(h.at, W.own(side), b); h.grip = 1 - b; h.curl = lerp(.08, .35, b); if (b >= 1) delete out[side]; } }
      else { h.grip = d2 < 0 ? mj((d2 + L) / L) : 1; h.curl = d < 0 ? lerp(.35, .05, mj((d2 + L) / (L * .6))) : lerp(.05, .74, mj(d / .12)); h.at = sum(h.at, [0, -.1 * bump(d, .16, .62) * (a.weight || .4), 0]); /* it is heavier than it looked */ if (d > .42) { const w = h.at; h.at = mix(w, W.rest(side), mj((d - .42) / .7)); } } }
    if (a.is === 'touch') { const hold = a.for ?? .9; if (mine) { if (d < -lead || d > hold + .7) continue; const k = d < 0 ? mj((d + lead) / lead) : 1 - mj((d - hold) / .6), h = go(side, W.part(a.to, a.part || 'shoulder', id), k); h.curl = lerp(.35, .22, k); h.bend = 48 * k; /* the palm comes down on it */ } else { const q = d < 0 ? 0 : (1 - Math.exp(-d * 14)) * (1 - mj((d - hold) / .5)), [x, z] = W.away(a.who); out.push[0] += x * 5 * q; out.push[1] += z * 5 * q; } }
    if (a.is === 'clink' || (a.is === 'show' && mine)) { const hold = a.is === 'clink' ? .22 : a.for ?? 1.2; if (d < -lead || d > hold + .8) continue; const k = d < 0 ? mj((d + lead) / lead) : 1 - mj((d - hold) / .7), M = a.is === 'clink' ? W.meet(a) : W.before(a.to), dir = W.beside({ ...a, clink: true }), h = go(side, a.is === 'clink' ? sum(M, dir, (mine ? -1 : 1) * (1 + .5 * bump(d, 0, .3))) : M, k, .05); h.grip = 1; h.curl = .74; }
  } for (const side of Object.keys(carry)) if (out[side] && out[side].curl === null) out[side].curl = .74; return out;
}

// ---------------------------------------------------------------- what makes a scene dead: said before the film is drawn
/** p: the picture of the play block. -> [{ message, fix }] */
function problems(p, seconds, more = {}) {
  const out = [], add = (message, fix) => out.push({ message, fix }), who = Array.isArray(p.who) ? p.who : [], ids = who.map(w => w.id || w.as), things = (p.props || []).map(o => o.id).filter(Boolean), acts = p.acts || [], known = to => Array.isArray(to) || to in REST || to === 'camera' || ids.includes(String(to).split('.')[0]) || things.includes(to), starts = [];
  for (const [i, a] of acts.entries()) { const two = more[a.is], A = two ? { need: ['at', 'who', 'to'] } : ACTS[a.is]; if (!A) { add(`acts[${i}]: no act "${a.is}"`, `one of: ${[...Object.keys(ACTS), ...Object.keys(more)].join(', ')}`); continue; } for (const n of A.need) if (a[n] === undefined) add(`acts[${i}] (${a.is}): "${n}" is not said`, `it needs: ${A.need.join(', ')}`); for (const n of ['who', 'to']) if (a[n] !== undefined && !ids.includes(a[n])) add(`acts[${i}]: nobody is called "${a[n]}"`, `one of: ${ids.join(', ')}`); if (a.thing !== undefined && !things.includes(a.thing)) add(`acts[${i}]: no thing has the id "${a.thing}"`, 'give the thing an "id" in props'); if (typeof a.at !== 'number') add(`acts[${i}]: "at" is the second of the contact`, 'a number'); else if (a.at < LEAD * .8 && a.is !== 'touch' && !two) add(`acts[${i}] (${a.is}) at ${a.at}: the hand has no time to get there`, `begin at ${LEAD} or later`); }
  for (const w of who) { const id = w.id || w.as; let mood = [], see = [];
    try { if (w.mood) { mood = moodOf(w.mood); out.push(...Beats.problems(w.mood, seconds).map(b => ({ ...b, message: `"${id}": ${b.message}` }))); } } catch (e) { add(e.message, 'see 60-acting.md'); } try { const all = w.mood ? Beats.sight(w.see, w.mood) : w.see; if (all) see = gazeOf(all, 0, 0); } catch (e) { add(e.message, 'see 60-acting.md'); }
    for (const f of see) if (!known(f.to)) add(`"${id}" looks at "${f.to}", which is not there`, `camera, ${[...ids, ...things].join(', ')}, a place [x, y, z] or ${Object.keys(REST).join(', ')}`);
    mood.forEach((e, i) => { if (e.at > 0) starts.push([e.at, id]); const d = (mood[i + 1] ? mood[i + 1].at : seconds ?? e.at) - e.at; if (mood[i + 1] && !(i === 0 && e.at <= 0) && d < TIMING[e.name].on * 1.2) add(`"${id}": ${e.name} at ${e.at} has ${d.toFixed(2)} s, and it needs ${(TIMING[e.name].on * 1.2).toFixed(2)} to be seen`, 'give it more time or take it out'); if (e.name === 'surprise' && d > 1.6) add(`"${id}": surprise at ${e.at} lasts ${d.toFixed(1)} s: a real one is over within a second`, 'say what comes after it: joy, fear, anger, suspicion'); }); see.forEach((f, i) => { if (i && f.at - see[i - 1].at < .2) add(`"${id}": a look at ${see[i - 1].at} lasts less than a fifth of a second`, 'a look needs .3 s or more to be read'); });
    if ((w.mood || acts.some(a => a.who === id || a.to === id)) && !see.length && !acts.some(a => a.who === id || a.to === id) && !w.look && !w.act) add(`"${id}" feels something and looks at nothing`, `say where: "see": [[0, "${ids.find(x => x !== id) || 'camera'}"]]`); }
  starts.sort((a, b) => a[0] - b[0]); starts.forEach(([t, id], i) => { const q = starts[i + 1]; if (q && q[1] !== id && q[0] - t < .1) add(`"${id}" and "${q[1]}" change their faces at the same moment (${t})`, 'one of them causes it and the other answers .2 to .5 s later'); }); return out;
}
return { TIMING, NECK, NAMES: [...Object.keys(TIMING), ...Beats.NAMES], sight: Beats.sight, ACTS, REST, LAG, moodOf, feel, gazeOf, gaze, cheat, blinks, looks, sides, owners, hands, problems, mj, bump, LEAD, DEG, rnd };
});
