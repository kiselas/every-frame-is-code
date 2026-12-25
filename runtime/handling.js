// What the actors of a scene do with things (50-things.md): take, give, throw, catch, drop, put, snatch, eat, kick, show, hide, knock off the table, tease, stroke.
// One act of the script is enough. Who walks up, which hand reaches out, where the other one catches it, who looks where, what breaks and what is heard follow from it.
//
// While the script is compiled (blocks-stage.js) every act is planned once, in order: steps for the bodies (go), hands that have to be at a point at a second (reach),
// and the track of every thing: at rest, held, in the air, broken, on a face. After that everything is a pure function of the second of the scene:
//   thingAt(book, i, u) -> { pos, ry, rx, rz, scale, state, k }; armed(book, k, u, q) -> the pose with the arms where they have to be. Loads in plain Node.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./sets.js'), require('./figure.js'), require('./pets.js'), require('./things.js')); else root.Handling = factory(root.Sets, root.Figure, root.Pets, root.Things);
})(typeof self !== 'undefined' ? self : this, function (Sets, Figure, Pets, Things) {
'use strict';
const { GROUND, rnd } = Sets, { THINGS } = Things, SIZE = Figure.SIZE, RAD = Math.PI / 180, TAU = Math.PI * 2, G = 22, near = d => ((d + 180) % 360 + 360) % 360 - 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, smooth = x => (x = clamp(x), x * x * (3 - 2 * x)), mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)), flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

const VERBS = {
  take: { doc: 'walks up and takes "what": from the floor, from the table, from a hand; a cat or a dog too', to: false },
  give: { doc: 'hands "what" over "to" somebody', to: 'who' },
  throw: { doc: 'throws "what" "to" somebody, who catches it; "hit": true: it lands in the face; "to" a mark or [x, z]: on the floor', to: true },
  drop: { doc: 'lets "what" fall; a cup, a vase, a plate, a phone break', to: false },
  put: { doc: 'puts "what" down: "to" a top of the staging, a mark or [x, z]', to: false },
  snatch: { doc: 'tears "what" out of the hand of "from", or off the table; with "to" runs away there', to: false },
  eat: { doc: 'eats "what", bite by bite; with a "bites" of its own', to: false },
  kick: { doc: 'kicks "what" "to" somebody or somewhere', to: false },
  show: { doc: 'holds "what" up for everybody to see', to: false },
  hide: { doc: 'hides "what" behind the back and keeps it there', to: false },
  knock: { doc: 'pushes "what" to the edge of the table with looks at "to", until it falls: what cats are for', to: false },
  tease: { doc: 'offers "what" "to" somebody and pulls it away, "times" times', to: 'who' },
  stroke: { doc: 'strokes the pet "what"', to: false },
};
const PET_CANNOT = ['throw', 'show', 'hide', 'kick', 'stroke'], OWNED = ['give', 'throw', 'drop', 'put', 'show', 'hide', 'tease'];
const HOLD = { hold: [.3, -.4, .64], up: [.3, .72, .42], back: [-.12, -.62, -.5] };
const isPet = (book, k) => !!book.cast[k].pet, last = (book, i, u) => { const s = book.tracks[i]; let j = s.length - 1; while (j > 0 && u < s[j].t) j--; return j; };

// ---------------------------------------------------------------- where everything is
/** What actor k holds at u: [{ i, s }], s the piece of the track. */
function heldBy(book, k, u) { const out = []; for (let i = 0; i < book.tracks.length; i++) if (book.tracks[i].length) { const s = book.tracks[i][last(book, i, u)]; if (s.kind === 'held' && s.k === k) out.push({ i, s }); } return out; }
/** The middle of a thing in the hands of a body. */
function inHands(book, i, s, b) {
  const H = book.things[i].half, f = (b.face + (b.pose.yaw || 0)) * RAD, fwd = [Math.sin(f), 0, Math.cos(f)];
  if (s.hands === 'mouth') { const e = Math.min(H[0], .3); return [b.mouth[0] + fwd[0] * .04, b.mouth[1] - H[1] * .3, b.mouth[2] + fwd[2] * .04 * e]; }
  if (book.things[i].pet !== undefined) { const m = mix(b.hand[0], b.hand[1], .5); return [m[0] + fwd[0] * .1, m[1], m[2] + fwd[2] * .1]; }
  if (s.hands.length > 1) { const m = mix(b.hand[0], b.hand[1], .5); return [m[0] + fwd[0] * (H[2] * SIZE * .45), m[1] + H[1] * SIZE * .55, m[2] + fwd[2] * (H[2] * SIZE * .45)]; }
  const h = b.hand[s.hands[0] < 0 ? 0 : 1], up = s.pose === 'back' ? 0 : 1; return [h[0] + fwd[0] * .12, h[1] + up * (Math.min(H[1], .7) * SIZE + .13), h[2] + fwd[2] * .12];
}
/** body(k, u): where the body is (blocks-stage.js); a render gives the real hands of the picture instead. */
function thingAt(book, i, u, body = book.body) {
  const T = book.tracks[i]; if (!T.length) return null; const j = last(book, i, u), s = T[j], d = u - s.t, o = { state: s.kind, k: s.k, ry: s.ry || 0, rx: 0, rz: 0, scale: 1, seg: s };
  if (s.kind === 'held') {
    const b = body(s.k, u); o.pos = inHands(book, i, s, b); o.ry = (b.face + (b.pose.yaw || 0)) * RAD; if (s.eat) { const n = s.eat.times.filter(t => u >= t).length; o.scale = 1 - n / s.eat.times.length * .86; }
    const w = s.soft === false ? 1 : smooth(d / .14); if (j && w < 1) { const was = thingAt(book, i, s.t - 1e-4, body); if (was && was.pos) { o.pos = mix(was.pos, o.pos, w); o.ry = was.ry + near((o.ry - was.ry) / RAD) * RAD * w; } }
  } else if (s.kind === 'fly') { const k = clamp(d / s.T); o.pos = mix(s.from, s.to, k); o.pos[1] += .5 * (s.g ?? G) * s.T * s.T * k * (1 - k); o.rx = (s.turns || 0) * TAU * k; o.ry = lerp(s.ry0 || 0, s.ry || 0, k); if (s.tip) { o.rx = s.tip * smooth(k * 1.3); } if (s.eaten) o.scale = s.eaten; }
  else if (s.kind === 'slide') { o.pos = mix(s.from, s.to, smooth(d / s.T)); o.rx = (s.turns || 0) * TAU * smooth(d / s.T); }
  else if (s.kind === 'rest') { o.pos = s.pos.slice(); if (s.eat) { const n = s.eat.times.filter(t => u >= t).length; o.scale = 1 - n / s.eat.times.length * .86; } }
  else o.pos = s.pos ? s.pos.slice() : s.k !== undefined ? body(s.k, u).head : [0, -50, 0];
  if (s.top && book.S.ride && book.S.rides !== 'cast') { const r = book.S.ride(u); o.pos[0] += r.x || 0; o.pos[1] += r.y || 0; o.pos[2] += r.z || 0; }
  return o;
}
/** The arms: a held thing takes its hand, a reach brings the hand to its point. */
function armed(book, k, u, q) {
  if (!book.tracks || isPet(book, k)) return q.pose; const S = book.sizes[k], held = []; let p = q.pose, mine = false;
  book.tracks.forEach((T, i) => T.forEach((s, j) => { if (s.kind === 'held' && s.k === k) { const end = T[j + 1] ? T[j + 1].t : Infinity, w = smooth((u - s.t) / .16 + .02) * smooth((end + .22 - u) / .22); if (u >= s.t && w > 0) held.push({ i, s, w }); } }));
  const reach = book.reach.filter(r => r.k === k && u > r.t - r.pre && u < r.t + r.post); if (!held.length && !reach.length) return p;
  p = { ...p }; const put = (side, v, w) => { const n = side < 0 ? 'al' : 'ar'; ['o', 'u', 'f'].forEach((c, i) => { p[n + c] = lerp(p[n + c], v[i], w); }); }, free = 1 - clamp(p.own);
  for (const { i, s, w } of held) { const H = book.things[i], two = s.hands.length > 1; for (const side of s.hands) put(side, two ? (H.pet !== undefined ? [-.2, -.16, .78] : [(H.half[0] + .2 - S.shoulder[0]) / S.arm, -.34, .84]) : HOLD[s.pose || 'hold'], w * free); }
  for (const r of reach) { const w = smooth((u - r.t + r.pre) / r.pre) * smooth((r.t + r.post - u) / Math.min(.4, r.post)); p.bend += (r.bend || 0) * w; const to = typeof r.to === 'function' ? r.to(u) : r.to; for (const side of r.hands) { const off = r.hands.length > 1 ? side * (r.wide || .3) : 0, f = (q.face + p.yaw) * RAD; put(side, Figure.aim(p, S, q, GROUND, side, [to[0] + off * Math.cos(f), to[1], to[2] - off * Math.sin(f)]), w); } mine = Math.max(mine || 0, w); }
  if (mine) p.own = Math.max(p.own, mine); return p;
}
/** The hands that a gesture must leave alone. */
const busy = (book, k, u) => { const out = new Set(); if (book.tracks && !isPet(book, k)) { for (const { s } of heldBy(book, k, u)) for (const h of s.hands) out.add(h); for (const r of book.reach) if (r.k === k && u > r.t - r.pre && u < r.t + r.post) r.hands.forEach(h => out.add(h)); } return out; };
/** What a face says by itself about what has just happened: { raise, smile, brow, mouth, blink } with weights. */
function moodAt(book, k, u) { let m = null; for (const q of book.moods || []) if (q.k === k && u > q.t && u < q.end) { const w = smooth((u - q.t) / .1) * smooth((q.end - u) / .4); m = m || {}; for (const [c, v] of Object.entries(q.face)) m[c] = lerp(m[c] || 0, v, w); m.w = Math.max(m.w || 0, w); } return m; }

// ---------------------------------------------------------------- the plan
/**
 * book: { cast, S, sizes, timelines, marks, ... } while it is being compiled; go(k, step) adds a step to the timeline of k and returns it; where(name, t, k): a point [x, z, height] by the name of a mark.
 * -> { plan(act) -> how long it takes, travel(k, to, t, move) -> when it arrives, fallen(k, hit, move), pointOf(id, t) }
 */
function planner(book, p, { go, who, marks }) {
  const { cast, S } = book, tops = Object.fromEntries(Object.entries(S.tops || {}).map(([n, v]) => [n, { x: v[0], h: v[1], z: v[2], w: v[3] || 1.6, d: v[4] || 1.2 }])), used = {}; Object.assign(book, { things: [], tracks: [], reach: [], moods: [], glances: [], bangs: [], stars: [], joys: [], noises: [], tops }); let it = -1;
  const ids = [], at = (k, t) => book.body(k, t), others = k => cast.map((_, j) => j).filter(j => j !== k), pet = k => isPet(book, k), H = i => book.things[i].half, floorOf = i => GROUND + H(i)[1] * SIZE, sorted = i => book.tracks[i].sort((a, b) => a.t - b.t);
  const seg = (i, s) => { const T = book.tracks[i]; while (T.length && T[T.length - 1].t >= s.t) T.pop(); T.push(s); return s; }, state = (i, t) => { const T = book.tracks[i]; return T.length ? T[last(book, i, t)] : null; }, spot = (i, t) => thingAt(book, i, t).pos;
  const look = (k, t, to) => book.glances.push({ k, t, to }), mood = (k, t, dur, face) => { if ((cast[k].manner || {}).react !== 'deadpan') book.moods.push({ k, t, end: t + dur, face }); }, noise = (t, kind, gain, more) => book.noises.push({ t, kind, gain, ...more });
  const SHOCK = { raise: 1, smile: -.3, mouth: .55, brow: -.4 }, GLEE = { smile: 1, raise: .5, brow: .2 }, SAD = { smile: -.8, brow: -.9, raise: .3 };
  const topAt = q => { const t = Object.entries(tops).find(([, t]) => Math.abs(q[0] - t.x) < t.w / 2 + .1 && Math.abs(q[2] - t.z) < t.d / 2 + .1); return t && q[1] > GROUND + t[1].h - .25 ? t[1] : null; };
  const declare = (id, v) => { const o = typeof v === 'string' ? { is: v } : v || {}, name = o.is || id, T = THINGS[name]; if (!T) throw new Error(`there is no thing "${name}" (${Object.keys(THINGS).join(', ')})`); ids.push(id); book.things.push({ ...T, id, is: name, at: o.at }); book.tracks.push([]); return ids.length - 1; };
  // a cat can be carried, so it is a thing as well
  cast.forEach((c, k) => { if (c.pet) { ids.push(c.id); const s = book.sizes[k]; book.things.push({ id: c.id, is: 'pet', pet: k, big: true, half: [.4 * s.k, .5 * s.k, .4 * s.k], doc: '', bounce: 0 }); book.tracks.push([]); } });
  for (const [id, v] of Object.entries(p.things || {})) declare(id, v);
  for (const a of p.acts || []) if (a && typeof a.to === 'string' && THINGS[a.to] && !ids.includes(a.to) && !tops[a.to] && !marks[a.to] && who(a.to) < 0) declare(a.to, a.to);
  // what a ready character holds may change hands: then it is a thing like any other
  cast.forEach((c, k) => { const first = c.holds && (p.acts || []).find(a => a && VERBS[a.do] && a.what === c.holds); if (first && (first.who === c.id || !OWNED.includes(first.do)) && !ids.includes(c.holds)) { const i = declare(c.holds, c.holds); hold(i, k, -Infinity); cast[k] = { ...c, holds: null }; } });
  function handsFor(i, k, t) { if (pet(k)) return at(k, Math.max(t, 0)).pose.pitch > 60 && !['sit', 'beg'].includes(at(k, Math.max(t, 0)).seg.move) ? [-1, 1] : 'mouth'; if (book.things[i].big) return [-1, 1]; const outer = k % 2 ? 1 : -1, taken = t === -Infinity ? [] : heldBy(book, k, t - 1e-3).filter(h => h.i !== i).flatMap(h => h.s.hands); return cast[k].holds || taken.includes(outer) ? [-outer] : [outer]; }
  function hold(i, k, t, more = {}) { if (book.things[i].big && !pet(k) && cast[k].holds) cast[k] = { ...cast[k], holds: null };                     /* both hands are needed: the radio stays at home */ return seg(i, { t, kind: 'held', k, hands: handsFor(i, k, t), ...more }); }
  function rest(i, t, pos, more = {}) { return seg(i, { t, kind: 'rest', pos, ry: (rnd(i, 3) - .5) * .5, ...more }); }
  const onTop = (i, name, by) => { const q = { ...tops[name] }; if (by !== undefined && q.w > 2) q.x = clamp(by, q.x - q.w / 2 + .5, q.x + q.w / 2 - .5); const n = used[name] = (used[name] ?? -1) + 1, side = n ? (n % 2 ? 1 : -1) * Math.ceil(n / 2) * .85 : 0; return [clamp(q.x + side, tops[name].x - q.w / 2 + .3, tops[name].x + q.w / 2 - .3), GROUND + q.h + H(i)[1] * SIZE, q.z + q.d * .12]; };
  /** Where a thing is before the first act that touches it: where the author said, else where this act makes sense. */
  function ensure(i, a, k) {
    if (book.tracks[i].length || book.things[i].pet !== undefined) return; const said = book.things[i].at ?? (a.do === 'snatch' || a.do === 'take' || a.do === 'eat' ? a.from : undefined), T0 = -Infinity, me = at(k, a.at);
    if (typeof said === 'string' && who(said) >= 0) return hold(i, who(said), T0); if (typeof said === 'string' && tops[said]) return rest(i, T0, onTop(i, said), { top: true });
    const point = Array.isArray(said) ? said : typeof said === 'string' ? marks[said] : null; if (said !== undefined && !point) throw new Error(`nobody knows where "${said}" is: a character, ${[...Object.keys(tops), ...Object.keys(marks)].join(', ')} or [x, z]`);
    if (point) return rest(i, T0, [point[0], floorOf(i), point[1]]);
    if (OWNED.includes(a.do) || (a.do === 'eat' && !pet(k))) return hold(i, k, T0);
    if (a.do === 'snatch') { const j = others(k).sort((x, y) => (pet(x) - pet(y)) || flat(at(x, a.at).head, me.head) - flat(at(y, a.at).head, me.head))[0]; if (j !== undefined && !Object.keys(tops).length || (j !== undefined && !pet(j))) return hold(i, j, T0); }
    if (['take', 'knock', 'snatch'].includes(a.do) && Object.keys(tops).length && !book.things[i].box) return rest(i, T0, onTop(i, Object.keys(tops)[0]), { top: true });
    const f = me.face * RAD, d = a.do === 'eat' ? 1.5 * (book.sizes[k].k || 1) : 1.9; rest(i, T0, [clamp(me.x + Math.sin(f) * d, -4.4, 4.4), floorOf(i), me.z + Math.max(.2, Math.cos(f)) * d * .7]);
  }
  const seated = (k, t) => at(k, t).pose.seat > .5, stuck = (k, t) => seated(k, t) || ['lie', 'prone', 'floor', 'flat'].includes((Figure.MOVES[at(k, t).seg.move] || {}).then);
  // actors of a stage never stand in pure profile or with the back to the hall: half a turn to the audience, the arms find the other one anyway
  const open = a => { const d = near(a), s = Math.sign(d) || 1; return Math.abs(d) > 60 && Math.abs(d) < 135 ? s * 60 : d; };
  function face(k, q, t, force) { if (stuck(k, t)) return t; const b = at(k, t), a0 = Math.atan2(q[0] - b.x, q[q.length - 1] - b.z) / RAD, a = !pet(k) || force === 'open' ? open(a0) : a0; if (force !== true && Math.abs(near(a - b.face)) < (a === a0 ? 28 : 12)) return t; go(k, { at: t, move: 'hold', face: b.face + near(a - b.face) }); return t + .2; }
  /** On the way somewhere, with the jumps of a pet from one height to another. to: [x, z, height?] */
  function travel(k, to, t, move) {
    const b = at(k, t), level = to[2] || 0, dx = to[0] - b.x, dz = to[1] - b.z, d = Math.hypot(dx, dz), up = level - b.y; if (!pet(k)) return end(go(k, { at: t, move: move || 'walk', to: [to[0], to[1]], y: level || (b.pose.seat > .5 ? 0 : b.y) }));
    if (Math.abs(up) < .4 && move !== 'leap') return d < .05 ? t : end(go(k, { at: t, move: move || 'walk', to: [to[0], to[1]], y: level }));
    const jump = Math.min(d, up > 0 ? 2.5 : 2.2), rest = d - jump, u = d > 1e-3 ? [dx / d, dz / d] : [0, 0]; let now = t; if (move === 'leap') return end(go(k, { at: t, move: 'leap', to: [to[0], to[1]], y: level }));
    if (up > 0) { if (rest > .3) now = end(go(k, { at: now, move: move || 'walk', to: [b.x + u[0] * rest, b.z + u[1] * rest], y: b.y })); return end(go(k, { at: now, move: 'leap', to: [to[0], to[1]], y: level })); }
    now = end(go(k, { at: now, move: 'leap', to: [b.x + u[0] * jump, b.z + u[1] * jump], y: level })); return rest > .3 ? end(go(k, { at: now, move: move || 'walk', to: [to[0], to[1]], y: level })) : now;
  }
  const end = s => s.at + s.dur;
  /** Close enough to touch q, a point of the scene. gap: how far from it to stop. */
  function approach(k, q, t, { gap, fast, top = null } = {}) {
    const b = at(k, t), S1 = book.sizes[k], stop = gap ?? (pet(k) ? (top ? .95 : 1.42) * S1.k : 1.7), d = Math.hypot(q[0] - b.x, q[2] - b.z), level = pet(k) && top ? top.h : 0; if (!pet(k) && stuck(k, t)) return t;
    if (d <= stop + .3 && Math.abs((pet(k) ? b.y : 0) - level) < .4) return face(k, q, t); let ux = (b.x - q[0]) / (d || 1), uz = (b.z - q[2]) / (d || 1); if (d < .3) { ux = b.x > 0 ? 1 : -1; uz = 0; }
    let to = [q[0] + ux * stop, q[2] + uz * stop]; if (top) to = [clamp(to[0], top.x - top.w / 2 + .35, top.x + top.w / 2 - .35), clamp(to[1], top.z - top.d / 2 + .2, top.z + top.d / 2 - .2)]; const now = travel(k, [...to, level], t, fast ? 'run' : pet(k) && !fast ? 'trot' : 'walk'); return face(k, q, now);
  }
  const reach = (k, t, to, hands, more = {}) => { if (!pet(k)) book.reach.push({ k, t, to, hands: Array.isArray(hands) ? hands : [k % 2 ? 1 : -1], pre: .36, post: .5, bend: 8, ...more }); };
  /** From the air to the floor or to a top: a bounce, a roll, or pieces. */
  function land(i, t, from, to, { up = 0, turns = 0, spread } = {}) {
    const T = book.things[i], over = topAt([to[0], from[1], to[2]]), ground = over ? GROUND + over.h + H(i)[1] * SIZE : floorOf(i), h = Math.max(.05, from[1] - ground), time = (up + Math.sqrt(up * up + 2 * G * h)) / G, down = [to[0], ground, to[2]];
    seg(i, { t, kind: 'fly', from, to: down, T: time, turns, ry: .2 }); let now = t + time; const broken = T.shards && h + up * up / 2 / G > .75;
    if (broken) { seg(i, { t: now, kind: 'broken', pos: down }); book.bangs.push({ t: now, i, pos: down, kind: 'crash' }); noise(now, 'crash', .5); cast.forEach((_, k) => { look(k, now + .1 + .06 * k, { thing: i }); mood(k, now + .08, 1.6, SHOCK); }); return now; }
    if (T.pet === undefined) noise(now, T.food || T.half[0] < .3 ? 'pat' : 'thud', clamp(.12 + h * .06, .1, .32)); let pos = down, hop = h + up * up / 2 / G; const dir = [to[0] - from[0], to[2] - from[2]], far = Math.hypot(...dir) || 1, s = spread ?? Math.min(1, far) * .5;
    for (let n = 0; n < 4 && T.bounce && hop * T.bounce ** 2 > .05; n++) { hop *= T.bounce ** 2; const d = Math.sqrt(8 * hop / G), next = [pos[0] + dir[0] / far * s * .8, ground, pos[2] + dir[1] / far * s * .8]; seg(i, { t: now, kind: 'fly', from: pos, to: next, T: d, turns: T.rolls ? .4 : 0 }); now += d; pos = next; noise(now, 'pat', .08); }
    if (T.rolls && far > .4) { const next = [clamp(pos[0] + dir[0] / far * 1.1, -4.8, 4.8), ground, pos[2] + dir[1] / far * 1.1]; seg(i, { t: now, kind: 'slide', from: pos, to: next, T: .9, turns: .5 }); now += .9; pos = next; }
    rest(i, now, pos, { top: !!over }); return now;
  }
  /** Out of one hand into another. mover: who goes to whom. */
  function pass(i, a, b, t, mover, { pretend = false } = {}) {
    const o = mover === a ? b : a, pets = pet(a) || pet(b), q0 = at(o, t); let now = approach(mover, [q0.x, 0, q0.z], t, { gap: pets ? .9 + 1.5 * Math.max(...[a, b].filter(pet).map(k => book.sizes[k].k)) : 2.95 }); const m = at(mover, now); face(o, [m.x, 0, m.z], Math.max(t, now - .25), 'open'); now = Math.max(now, t + .1);
    const small = [a, b].filter(pet)[0], tall = [a, b].filter(k => !pet(k))[0], low = small !== undefined && at(small, now).head[1] < GROUND + 2.6; if (low && tall !== undefined && !stuck(tall, now)) go(tall, { at: now, move: 'pick' }); const c = now + (low ? .44 : .5);
    const A = at(a, c), B = at(b, c), P = small !== undefined ? at(small, c).mouth : [...mix(A.chest, B.chest, .5)]; if (small === undefined) P[1] -= .1; const hb = handsFor(i, b, c), big = book.things[i].big, w = H(i)[0] * SIZE + .16;
    reach(a, c, P, big ? [-1, 1] : (state(i, c) || {}).hands, { wide: w, post: pretend ? .2 : .42, bend: low ? 0 : 9 }); reach(b, c + (pretend ? .06 : 0), P, hb, { wide: w, pre: .32, post: .5, bend: low ? 0 : 9 }); for (const k of [a, b]) { look(k, c - .4, { thing: i }); look(k, c + .5, k === a ? b : a); }
    if (!pretend) { const from = spot(i, c - 1e-3), gap = far(from, inHands(book, i, { hands: hb }, B)); if (gap > .9) { const T = .14 + .07 * gap; seg(i, { t: c, kind: 'fly', from, to: inHands(book, i, { hands: hb }, at(b, c + T)), T }); hold(i, b, c + T); } else hold(i, b, c); } return c;
  }
  /** Through the air, and what happens where it arrives. */
  function send(i, k, t, a, from, low) {
    const j = typeof a.to === 'string' ? who(a.to) : -1, T = book.things[i]; if (j < 0) { const top = typeof a.to === 'string' && tops[a.to], b = at(k, t), f = b.face * RAD, q = Array.isArray(a.to) ? a.to : top ? [top.x, top.z] : marks[a.to] || [b.x + Math.sin(f) * 5, b.z + Math.cos(f) * 3], d = Math.hypot(q[0] - from[0], q[1] - from[2]); cast.forEach((_, n) => look(n, t + .05, { thing: i })); return land(i, t, from, [q[0], 0, q[1]], { up: (low ? 3.5 : 3) + d * (low ? .35 : .55), turns: Math.round(1 + d / 4), spread: .8 }); }
    const guess = .3 + .055 * flat(from, at(j, t).head), tc = t + guess, B = at(j, tc), f = B.face * RAD, hit = a.hit || a.catch === false, head = [B.head[0] + Math.sin(f) * (pet(j) ? .5 : .95), B.head[1] - (T.splat ? .05 : 0), B.head[2] + Math.cos(f) * (pet(j) ? .5 : .95)]; cast.forEach((_, n) => look(n, t + .04, { thing: i })); const spin = T.splat ? 0 : Math.round(1 + guess * 2);
    if (hit) {
      seg(i, { t, kind: 'fly', from, to: head, T: guess, turns: spin, g: low ? 14 : G, ...(T.splat ? { tip: 1.45, ry: Math.atan2(head[0] - from[0], head[2] - from[2]), ry0: Math.atan2(head[0] - from[0], head[2] - from[2]) } : {}) }); if (!stuck(j, tc)) go(j, { at: tc, move: pet(j) ? 'startle' : 'bonk' }); book.bangs.push({ t: tc, i, pos: head, kind: T.splat ? 'splat' : 'bonk', k: j }); look(k, tc + .3, j);
      if (T.splat) { seg(i, { t: tc, kind: 'face', k: j }); noise(tc, 'splat', .5); mood(k, tc + .2, 1.6, GLEE); return tc + .7; } noise(tc, 'bonk', .45); book.stars.push({ k: j, t: tc, end: tc + 1.7 }); const s = Math.sign(from[0] - head[0]) || 1; land(i, tc, head, [clamp(head[0] + s * 1.1, -4.6, 4.6), 0, head[2] + .7], { up: 3.4, turns: 1 }); return tc + .8;
    }
    const hands = handsFor(i, j, tc), P = pet(j) ? null : [B.chest[0] + Math.sin(f) * 1.25, B.chest[1] + .45, B.chest[2] + Math.cos(f) * 1.25]; face(j, [from[0], 0, from[2]], Math.max(0, t - .2)); if (pet(j)) go(j, { at: tc - .42, move: 'jump' }); else reach(j, tc, P, hands, { pre: Math.min(.4, guess), post: .45, wide: H(i)[0] * SIZE + .16, bend: 0 });
    seg(i, { t, kind: 'fly', from, to: inHands(book, i, { hands }, at(j, tc)), T: guess, turns: spin, g: low ? 14 : G }); hold(i, j, tc); noise(tc, 'pat', .16); mood(j, tc, .9, GLEE); look(k, tc + .3, j); look(j, tc + .45, k); return tc + .35;
  }
  const mouthOf = k => u => { const b = book.bare(k, u), f = b.face * RAD; return [b.head[0] + Math.sin(f) * 1.02, b.head[1] - .98, b.head[2] + Math.cos(f) * 1.02]; };

  const DO = {
    take(i, k, a, t) {
      const T = book.things[i], ends = book.tracks[i][book.tracks[i].length - 1], s = ends && ends.t > t && ends.kind === 'rest' ? ends : state(i, t); if (T.pet !== undefined) return lift(i, k, t); if (s.kind === 'held' && s.k === k) return t; if (s.kind === 'held') return pass(i, s.k, k, t, k) + .45;
      // what is still in the air is waited for where it comes down
      const q = s === ends ? s.pos.slice() : spot(i, t), top = s.top ? topAt(q) : null, now = Math.max(approach(k, q, t, { top, fast: a.fast }), s === ends ? s.t - .2 : 0), low = q[1] < GROUND + 1.15; let c = now + .4; if (pet(k)) { go(k, { at: now, move: 'nab' }); c = now + .3; } else if (low && !stuck(k, now)) { go(k, { at: now, move: 'pick' }); c = now + .44; }
      reach(k, c, q, handsFor(i, k, c), { wide: H(i)[0] * SIZE + .14, bend: low ? 2 : 13 }); look(k, t, { thing: i }); hold(i, k, c); return c + .5;
    },
    give(i, k, a, t) { mine(i, k, t); const j = who(a.to); if (book.things[i].pet !== undefined) throw new Error('a pet is put down, not handed over: "put"'); const c = pass(i, k, j, t, k); mood(j, c + .1, 1.2, GLEE); return c + .5; },
    tease(i, k, a, t) {
      mine(i, k, t); const j = who(a.to); let now = t; for (let n = 0; n < (a.times || 2); n++) { const c = pass(i, k, j, now, k, { pretend: true }); if (pet(k)) go(k, { at: c - .04, move: 'refuse' }); else { hold(i, k, c - .02, { pose: 'up', soft: false, hands: state(i, c).hands }); hold(i, k, c + .62, { hands: state(i, c).hands, soft: false }); if (pet(j)) go(j, { at: c + .02, move: 'jump' }); } noise(c, 'whoosh', .08, { dur: .3 }); mood(k, c, 1, GLEE); mood(j, c + .3, .8, SAD); now = c + (n ? .75 : .95); } return now;
    },
    throw(i, k, a, t) {
      mine(i, k, t); const big = book.things[i].big, j = typeof a.to === 'string' ? who(a.to) : -1, top = typeof a.to === 'string' && tops[a.to], q = j >= 0 ? at(j, t) : null, m = Array.isArray(a.to) ? a.to : top ? [top.x, top.z] : marks[a.to]; const now = q ? face(k, [q.x, 0, q.z], t) : m ? face(k, [m[0], 0, m[1]], t) : t, move = big ? 'heave' : 'throw', s = state(i, now); if (s.pose) hold(i, k, now, { hands: s.hands, soft: false });
      go(k, { at: now, move, mirror: !big && s.hands[0] < 0 }); const c = now + Figure.MOVES[move].release; noise(c - .12, 'whoosh', .12, { dur: .4 }); return Math.max(send(i, k, c, a, spot(i, c - 1e-3)), c + .5);
    },
    kick(i, k, a, t) { const q = spot(i, t), now = approach(k, q, t, { gap: 1.25 }), j = typeof a.to === 'string' ? who(a.to) : -1; if (state(i, now).kind !== 'rest') throw new Error(`"${a.what}" is not on the floor: nobody can kick it`); go(k, { at: now, move: 'kick' }); const c = now + .34; noise(c, 'thud', .3); look(k, t, { thing: i }); return Math.max(send(i, k, c, a, q, true), c + .5); },
    drop(i, k, a, t) { mine(i, k, t); const c = t + .16, from = spot(i, c - 1e-3), T = book.things[i]; if (T.pet !== undefined) return setDown(i, k, t); look(k, c + .12, { thing: i }); const e = land(i, c, from, [from[0], 0, from[2]]); if (!pet(k) && T.shards && !stuck(k, e)) go(k, { at: e + .04, move: 'flinch' }); return e + .5; },
    put(i, k, a, t) {
      mine(i, k, t); if (book.things[i].pet !== undefined) return setDown(i, k, t, a.to); const names = Object.keys(tops), me = at(k, t), name = typeof a.to === 'string' && tops[a.to] ? a.to : a.to === undefined && names.length && !book.things[i].box ? names[0] : null, f = me.face * RAD, m = Array.isArray(a.to) ? a.to : typeof a.to === 'string' && !name ? marks[a.to] : [me.x + Math.sin(f) * 1.6, me.z + Math.cos(f) * 1.6];
      if (!name && !m) throw new Error(`"put" to "${a.to}": there is no such place`); const q = name ? onTop(i, name, pet(k) ? undefined : me.x + (me.x < tops[name].x ? 1.6 : -1.6)) : [m[0], floorOf(i), m[1]], now = approach(k, q, t, { top: name && tops[name] }), low = !name; let c = now + .42; if (pet(k)) { go(k, { at: now, move: 'nab' }); c = now + .3; } else if (low && !stuck(k, now)) { go(k, { at: now, move: 'pick' }); c = now + .44; }
      reach(k, c, [q[0], q[1] - (book.things[i].big ? H(i)[1] * .5 : 0), q[2]], (state(i, c) || {}).hands, { wide: H(i)[0] * SIZE + .14, bend: low ? 2 : 13 }); const from = spot(i, c - 1e-3); seg(i, { t: c, kind: 'slide', from, to: q, T: .1 }); rest(i, c + .1, q, { top: !!name }); noise(c + .08, 'pat', .1); return c + .45;
    },
    snatch(i, k, a, t) {
      const s = state(i, t), q = spot(i, t); if (s.kind === 'held' && s.k === k) return t; const j = s.kind === 'held' ? s.k : -1, top = s.top ? topAt(q) : null, now = approach(k, j < 0 ? q : [at(j, t).x, 0, at(j, t).z], t, { fast: true, top, gap: j < 0 ? undefined : pet(k) ? .95 + 1.45 * book.sizes[k].k : 2.6 }); let c = now + .2; const P = spot(i, c), high = pet(k) && j >= 0 && P[1] - GROUND > 2.1;
      if (pet(k)) { go(k, { at: now, move: high ? 'jump' : 'nab' }); c = now + (high ? .42 : .3); } reach(k, c, spot(i, c), handsFor(i, k, c), { pre: .2, post: .3 }); hold(i, k, c); noise(c - .1, 'whoosh', .12, { dur: .3 }); look(k, t, { thing: i }); mood(k, c + .1, 1.4, GLEE);
      if (j >= 0) { reach(j, c + .42, u => spot(i, u), [k % 2 ? -1 : 1], { pre: .24, post: .55, bend: 12 }); mood(j, c + .04, 2, SHOCK); look(j, c + .05, { thing: i }); if (!stuck(j, c)) face(j, [at(k, c).x, 0, at(k, c).z], c + .12); } let e = c + .3; if (a.to !== undefined) { const m = place(a.to, c, k); let t1 = c + (high ? .42 : .22);
        // round the one who was robbed, in front of him, not through him
        if (j >= 0) { const A = at(k, t1), B = at(j, t1), dx = m[0] - A.x, dz = m[1] - A.z, L = dx * dx + dz * dz || 1, w = clamp(((B.x - A.x) * dx + (B.z - A.z) * dz) / L); if (w > .02 && w < 1 && Math.hypot(A.x + dx * w - B.x, A.z + dz * w - B.z) < 1.5) t1 = travel(k, [B.x, B.z + (pet(k) ? 1.7 : 2.3)], t1, 'run'); } e = travel(k, m, t1, 'run'); } return e;
    },
    eat(i, k, a, t) {
      let s = state(i, t), now = t; const n = a.bites || (pet(k) ? 4 : 3); if (s.kind === 'held' && s.k !== k) { now = pass(i, s.k, k, t, k) + .5; s = state(i, now); } look(k, now, { thing: i });
      if (s.kind === 'rest' && !pet(k)) { now = DO.take(i, k, a, now); s = state(i, now); }
      if (pet(k)) { if (s.kind === 'rest') { const q = spot(i, now); now = approach(k, q, now, { top: s.top ? topAt(q) : null, gap: 1.42 * book.sizes[k].k }); } else { const q = spot(i, now), f = at(k, now).face * RAD, y = at(k, now).y; seg(i, { t: now + .25, kind: 'rest', pos: [q[0] + Math.sin(f) * .05, y + floorOf(i), q[2] + Math.cos(f) * .05], ry: 0 }); } go(k, { at: now, move: 'munch', dur: .3 + n * .42 }); const times = Array.from({ length: n }, (_, j) => now + .5 + j * .4); state(i, now + .3).eat = { times }; times.forEach(x => noise(x, 'munch', .2)); const e = times[n - 1] + .16; seg(i, { t: e, kind: 'gone' }); go(k, { at: e, move: 'stand' }); mood(k, e, 1.2, GLEE); return e + .2; }
      const times = Array.from({ length: n }, (_, j) => now + .5 + j * .72); state(i, now).eat = { times }; for (const x of times) { reach(k, x, mouthOf(k), s.hands, { pre: .32, post: .36, bend: 4, wide: .3 }); noise(x, 'munch', .22); book.moods.push({ k, t: x - .22, end: x + .06, face: { mouth: .8 } }, { k, t: x + .05, end: x + .5, face: { chew: 1 } }); } const e = times[n - 1] + .06; seg(i, { t: e, kind: 'gone' }); mood(k, e, 1.2, GLEE); return e + .5;
    },
    show(i, k, a, t) { mine(i, k, t); const h = state(i, t).hands, d = a.dur || 1.5; hold(i, k, t, { pose: 'up', soft: false, hands: h }); if (h.length > 1) reach(k, t + .3, u => { const b = at0(k, u), f = b.face * RAD; return [b.x + Math.sin(f) * .9, GROUND + b.y + 5, b.z + Math.cos(f) * .9]; }, h, { pre: .3, post: d, wide: H(i)[0] * SIZE + .1, bend: 0 }); hold(i, k, t + d, { soft: false, hands: h }); others(k).forEach(j => look(j, t + .2, { thing: i })); mood(k, t, d, GLEE); return t + d; },
    hide(i, k, a, t) { mine(i, k, t); if (book.things[i].big) throw new Error(`"${a.what}" is too big to hide behind a back`); hold(i, k, t, { pose: 'back', soft: false, hands: state(i, t).hands }); return t + .5; },
    knock(i, k, a, t) {
      const q = spot(i, t), s = state(i, t); if (s.kind !== 'rest') throw new Error(`"${a.what}" does not lie anywhere: nobody can push it`); const top = s.top ? topAt(q) : null, n = a.times ?? 3, j = a.to !== undefined ? who(a.to) : others(k).filter(x => !pet(x))[0], stare = j === undefined || j < 0 ? 'camera' : j; let now = t;
      // the pet stands behind the thing with its face to the audience: what falls, falls in front of the camera
      if (pet(k)) { const b = at(k, t), to = top ? [q[0], Math.max(top.z - top.d / 2 + .1, q[2] - .98 * book.sizes[k].k), top.h] : [q[0], q[2] - 1.2, 0]; if (Math.hypot(b.x - to[0], b.z - to[1]) > .5 || Math.abs(b.y - to[2]) > .4) now = travel(k, to, t, 'trot'); go(k, { at: now, move: 'sit' }); now = Math.max(face(k, [q[0], 0, q[2] + 1], now + .02, true), now + .3); } else now = approach(k, q, t);
      const edge = top ? Math.max(q[2] + .1, top.z + top.d / 2 - .06) : q[2] + 1.6; let z = q[2]; look(k, now, { thing: i }); now += .35;
      for (let m = 0; m < n; m++) { const next = lerp(q[2], edge, (m + 1) / n), final = m === n - 1; if (pet(k)) go(k, { at: now, move: 'nudge' }); else reach(k, now + .3, [q[0], q[1], z - .2], [k % 2 ? 1 : -1], { pre: .25, post: .3 }); seg(i, { t: now + .2, kind: 'slide', from: [q[0], q[1], z], to: [q[0], q[1], next], T: .2, top: !!top, ry: s.ry }); noise(now + .22, 'scrape', .09, { dur: .22 }); if (!final) { rest(i, now + .41, [q[0], q[1], next], { top: !!top, ry: s.ry }); look(k, now + .5, stare); look(k, now + 1.1, { thing: i }); now += 1.28; } z = next; }
      if (j !== undefined && j >= 0) look(j, t + .3, { thing: i }); look(k, now + .75, stare); if (!top) { rest(i, now + .41, [q[0], q[1], z]); return now + .7; } return land(i, now + .4, [q[0], q[1], z], [q[0], 0, z + .5], { up: .3, turns: book.things[i].shards ? .3 : 0 }) + .6;
    },
    stroke(i, k, a, t) {
      const j = book.things[i].pet, b = at(j, t); let now = approach(k, [b.x, 0, b.z], t, { gap: 1.9 }); const low = at(j, now).head[1] < GROUND + 2.4, d = a.dur || 1.9; if (low && !stuck(k, now)) go(k, { at: now, move: 'crouch', dur: d + .5 }); const hand = [k % 2 ? 1 : -1]; face(j, [at(k, now).x, 0, at(k, now).z], now, 'open');
      reach(k, now + .4, u => { const h = at(j, u).head, S1 = book.sizes[j]; return [h[0], h[1] + .62 * S1.k * S1.hs, h[2] - .1 + .22 * Math.sin((u - now) * 6)]; }, hand, { pre: .4, post: d, bend: low ? 0 : 10 }); book.joys.push({ k: j, t: now + .4, end: now + .4 + d }); book.moods.push({ k: j, t: now + .4, end: now + d + .4, face: { blink: 1, smile: 1, raise: 0 } }); look(k, now, j); look(j, now, k); mood(k, now + .4, d, { smile: .9 }); noise(now + .5, 'purr', .16, { dur: d }); return now + d + .5;
    },
  };
  // ---- a pet in the arms
  function lift(i, k, t) { const j = book.things[i].pet; if (pet(k)) throw new Error('a pet does not carry a pet'); const b = at(j, t), now = approach(k, [b.x, 0, b.z], t, { gap: 1.6 }), low = b.y < 1; if (low && !stuck(k, now)) go(k, { at: now, move: 'pick' }); const c = now + .44, q = at(j, c); reach(k, c, q.chest, [-1, 1], { wide: .42 * book.sizes[j].k, bend: low ? 4 : 12 }); look(k, t, j); if (!book.tracks[i].length) seg(i, { t: -Infinity, kind: 'free' }); hold(i, k, c, { hands: [-1, 1], soft: false }); go(j, { at: c, move: 'dangle' }); return c + .55; }
  function setDown(i, k, t, to) { const j = book.things[i].pet, me = at(k, t), f = me.face * RAD, top = typeof to === 'string' && tops[to], m = Array.isArray(to) ? to : top ? [top.x, top.z] : marks[to] || [me.x + Math.sin(f) * 1.5, me.z + Math.cos(f) * 1.5], now = approach(k, [m[0], 0, m[1]], t, { gap: 1.6 }); if (!top && !stuck(k, now)) go(k, { at: now, move: 'pick' }); const c = now + .44; reach(k, c, [m[0], GROUND + (top ? top.h : 0) + 1.3, m[1]], [-1, 1], { wide: .4, bend: 6 }); seg(i, { t: c, kind: 'free' }); go(j, { at: c, move: 'stand', pos: [m[0], m[1], top ? top.h : 0], face: f / RAD }); return c + .5; }
  const at0 = (k, t) => book.timelines[k].at(t);
  function mine(i, k, t) { const s = state(i, t); if (!s || s.kind !== 'held' || s.k !== k) throw new Error(`${cast[k].id} does not hold "${book.things[i].id}" at that moment: "take" or "snatch" it first`); }
  /** A point by its name: a mark, a top, a thing, a character or [x, z]. -> [x, z, height] */
  function place(v, t, k) { if (Array.isArray(v)) return [v[0], v[1], 0]; if (tops[v]) return [tops[v].x, tops[v].z, tops[v].h]; if (marks[v]) return [marks[v][0], marks[v][1], 0]; const j = who(v); if (j >= 0 && j !== k) { const q = at(j, t); return [q.x, q.z, 0]; } const i = ids.indexOf(v); if (i >= 0 && !book.tracks[i].length && book.things[i].pet === undefined) rest(i, -Infinity, [0, floorOf(i), 1.9], { ry: 0 }); if (i >= 0 && book.tracks[i].length) { const q = spot(i, t), top = state(i, t).top && topAt(q); return [q[0], q[2], top ? top.h : 0, book.things[i]]; } throw new Error(`nobody knows where "${v}" is`); }
  const known = v => typeof v === 'string' && (!!tops[v] || ids.includes(v));
  function find(a, k) { if (a.what === undefined) { const h = heldBy(book, k, a.at)[0]; const i = h ? h.i : it; if (i < 0) throw new Error(`"${a.do}" needs "what": ${Object.keys(THINGS).join(', ')}`); return i; } const i = ids.indexOf(a.what); return i >= 0 ? i : declare(a.what, a.what); }
  function plan(a) { const k = a.k, i = find(a, k); if (a.do === 'stroke' && book.things[i].pet === undefined) throw new Error(`"stroke" needs a pet: "what": ${cast.filter(c => c.pet).map(c => `"${c.id}"`).join(' or ') || 'nobody in the cast is one'}`); ensure(i, a, k); it = book.things[i].pet === undefined ? i : it; if (['broken', 'gone', 'face'].includes((state(i, a.at) || {}).kind)) throw new Error(`"${book.things[i].id}" is ${{ broken: 'broken', gone: 'eaten', face: 'on a face' }[state(i, a.at).kind]} by then`); return Math.max(.2, DO[a.do](i, k, a, a.at) - a.at); }
  /** Whoever falls lets go: up it goes, and a cake knows where to come down. */
  function fallen(k, hit, move) { const t = hit - .34; for (const { i, s } of heldBy(book, k, t)) { const from = spot(i, t), T = book.things[i]; if (T.pet !== undefined) { seg(i, { t, kind: 'free' }); go(T.pet, { at: t, move: 'startle', pos: [clamp(from[0] + 1.4, -4.4, 4.4), from[2] + .8, 0] }); continue; } if (T.splat && move === 'slip') { const c = hit + .95, q = at(k, c), to = [q.head[0], q.head[1] + .95, q.head[2]], d = c - t; seg(i, { t, kind: 'fly', from, to, T: d, turns: 1.5, g: 13 }); seg(i, { t: c, kind: 'face', k }); book.bangs.push({ t: c, i, pos: to, kind: 'splat', k }); noise(c, 'splat', .5); } else land(i, t, from, [clamp(from[0] + (rnd(i, k) > .5 ? 1.5 : -1.5), -4.6, 4.6), 0, from[2] + 1.1], { up: 7, turns: 2 }); cast.forEach((_, j) => { if (j !== k) look(j, t + .7, { thing: i }); }); } }
  /** "carry": the thing is in the hands from the start. */
  function carry(k, what) { const i = ids.indexOf(what) >= 0 ? ids.indexOf(what) : declare(what, what); if (!book.tracks[i].length) hold(i, k, -Infinity); it = i; }
  return { plan, travel, fallen, carry, place, known, ids, finish() { ids.forEach((id, i) => { if (book.things[i].pet === undefined && !book.tracks[i].length) ensure(i, { do: 'take', at: 0 }, 0); if (book.tracks[i].length) sorted(i); }); } };
}

// ---------------------------------------------------------------- the picture
const HEART = [[-.2, .1], [.2, .1], [0, -.02], [-.12, -.14], [.12, -.14], [0, -.28]];
function build(tools, scene, book, figures) {
  const { group, box, cyl, n } = tools, nodes = book.things.map(T => { if (T.pet !== undefined) return null; const g = group(scene); g.scale.setScalar(SIZE); T.build(tools, g); g.visible = false; return g; }), quiet = g => { g.traverse(m => { m.castShadow = false; }); return g; };
  const wrecks = book.things.map((T, i) => { if (!T.shards || !book.tracks[i].some(s => s.kind === 'broken')) return null; const g = group(scene), bits = Array.from({ length: 15 }, (_, j) => box(g, n(T.shards[j % T.shards.length]), 0, 0, 0, .1 + .2 * rnd(i + 1, j) * (1 + T.half[1]), .06 + .1 * rnd(j, i + 2), .08 + .2 * rnd(j, i + 3))), pool = T.spill ? cyl(g, n(T.spill), 0, 0, 0, .7, .02, false, 20) : null; if (pool) pool.castShadow = false; g.visible = false; return { g, bits, pool }; });
  const messes = book.things.map((T, i) => { const s = book.tracks[i].find(s => s.kind === 'face'); if (!s) return null; const f = figures[s.k], pet = !!book.cast[s.k].pet, q = pet ? book.sizes[s.k].hs * .47 : 1, g = group(f.actor.head, 0, 0, pet ? book.sizes[s.k].hd : 1); g.scale.setScalar(q); const bits = []; for (let j = 0; j < 22; j++) { const a = j / 22 * TAU * 3.1, r = Math.sqrt((j + .5) / 22) * 1.1, b = box(g, n(T.splat[j % T.splat.length]), Math.cos(a) * r, Math.sin(a) * r * .84 + .05, .1 + .16 * (1 - r) + .08 * rnd(j, 2), .5 + .22 * rnd(j, 3), .36 + .24 * rnd(j, 4), .3); b.rotation.z = rnd(j, 5) * 1.5; bits.push(b); } g.visible = false; return { g, bits, k: s.k, t: s.t }; });
  const stars = book.stars.map(() => { const g = quiet(group(scene)); for (let j = 0; j < 5; j++) { const s = group(g); box(s, '#ffd23c', 0, 0, 0, .34, .12, .1, true); box(s, '#ffd23c', 0, 0, 0, .12, .34, .1, true); box(s, '#ffe98a', 0, 0, .02, .16, .16, .1, true).rotation.z = Math.PI / 4; } return g; });
  const hearts = book.joys.map(() => Array.from({ length: 4 }, () => { const g = group(scene); for (const [x, y] of HEART) box(g, '#ff4f6d', x, y, 0, .22, .2, .14, true); return g; }));
  const meals = book.tracks.flatMap((T, i) => T.filter(s => s.eat).map(s => ({ i, times: s.eat.times, bits: Array.from({ length: 8 }, (_, j) => { const m = box(scene, n(['#e9c48a', '#d9a05a', '#fff1d8'][j % 3]), 0, -50, 0, .1, .1, .1); m.castShadow = false; return m; }) }))), clouds = book.bangs.filter(b => b.kind !== 'crash').map(b => ({ b, bits: Array.from({ length: 10 }, (_, j) => { const T = book.things[b.i], m = box(scene, n((T.splat || ['#fff2c4'])[j % (T.splat || [1]).length]), 0, -50, 0, .16, .16, .16); m.castShadow = false; return m; }) }));
  return function draw(u, body) {
    book.things.forEach((T, i) => { const g = nodes[i]; if (!g) return; const q = thingAt(book, i, u, body); g.visible = !!q && !['broken', 'gone', 'face', 'free'].includes(q.state); if (g.visible) { g.position.set(...q.pos); g.rotation.set(q.rx, q.ry, q.rz); g.scale.setScalar(SIZE * q.scale); } const w = wrecks[i]; if (w) { w.g.visible = q.state === 'broken'; if (w.g.visible) { const d = u - q.seg.t, p = q.pos, floor = p[1] - T.half[1] * SIZE; w.bits.forEach((m, j) => { const a = rnd(j, i + 7) * TAU, v = .6 + 2.6 * rnd(j, i + 8), vy = 2 + 3.4 * rnd(j, i + 9), T1 = (vy + Math.sqrt(vy * vy + 2 * G * .3)) / G, e = Math.min(d, T1), k = e + .12 * smooth((d - T1) / .3); m.position.set(p[0] + Math.cos(a) * v * k * 1.6, Math.max(floor + .05, floor + .3 + vy * e - G / 2 * e * e), p[2] + Math.sin(a) * v * k * 1.3); m.rotation.set(j + e * 9 * (d < T1 ? 1 : 0), a, d < T1 ? e * 12 : 0); }); if (w.pool) { w.pool.position.set(p[0] + .1, floor + .02, p[2] + .1); w.pool.scale.set(.2 + .9 * smooth(d / .6), 1, .15 + .7 * smooth(d / .7)); } } } const m = messes[i]; if (m) { const d = u - m.t; m.g.visible = d >= 0; if (d >= 0) m.bits.forEach((b, j) => { b.position.y = Math.sin(j / 22 * TAU * 3.1) * Math.sqrt((j + .5) / 22) * .92 + .05 - Math.min(.5, .05 * d * (1 + 2 * rnd(j, 6))); b.scale.z = .3 + .5 * Math.exp(-d * 9); }); } });
    book.stars.forEach((s, j) => { const g = stars[j], on = u >= s.t && u < s.end; g.visible = on; if (!on) return; const b = body(s.k, u), w = smooth((u - s.t) / .12) * smooth((s.end - u) / .3), r = book.cast[s.k].pet ? .75 : 1.5; g.position.set(b.head[0], b.head[1] + (book.cast[s.k].pet ? .8 : 1.55), b.head[2]); g.children.forEach((c, m) => { const a = m / 5 * TAU + (u - s.t) * 5; c.position.set(Math.cos(a) * r, .12 * Math.sin(a * 2), Math.sin(a) * r * .8); c.scale.setScalar(Math.max(.001, w)); c.rotation.z = u * 4 + m; }); });
    book.joys.forEach((s, j) => hearts[j].forEach((g, m) => { const d = (u - s.t) / .95 - m * .38, on = u >= s.t && u < s.end + .5 && d > 0, k = on ? d % 1.5 : 9; g.visible = k < 1.1; if (!g.visible) return; const b = body(s.k, u); g.position.set(b.head[0] + (m % 2 ? .75 : -.75) * (.6 + .5 * k) + .12 * Math.sin(k * 6 + m), b.head[1] + .6 + 1.7 * k, b.head[2] + .4); g.scale.setScalar(Math.max(.001, .62 * smooth(k / .2) * smooth((1.1 - k) / .3))); }));
    for (const { i, times, bits } of meals) { const t = times.filter(t => u >= t).pop(), d = t === undefined ? 9 : u - t, q = d < .6 && (thingAt(book, i, t - 1e-3, book.body) || {}).pos; bits.forEach((m, j) => { m.visible = !!q; if (q) { const a = rnd(j, i + 3) * TAU; m.position.set(q[0] + Math.cos(a) * d * 1.3, Math.max(GROUND + .05, q[1] + .3 + (1.5 + rnd(j, 4)) * d - 11 * d * d), q[2] + .3 + Math.sin(a) * d); m.scale.setScalar(.1 * smooth((.6 - d) / .2) + .001); } }); }
    for (const { b, bits } of clouds) { const d = u - b.t; bits.forEach((m, j) => { m.visible = d >= 0 && d < .7; if (m.visible) { const a = j / 10 * TAU + rnd(j, 1), v = 2 + 2.4 * rnd(j, 2); m.position.set(b.pos[0] + Math.cos(a) * v * d, Math.max(GROUND + .05, b.pos[1] + Math.sin(a) * v * d + 1.4 * d - 9 * d * d), b.pos[2] + .3 + 1.4 * d); m.scale.setScalar(.2 * smooth((.7 - d) / .3) + .001); } }); }
  };
}
return { VERBS, PET_CANNOT, planner, thingAt, armed, heldBy, busy, moodAt, build };
});
