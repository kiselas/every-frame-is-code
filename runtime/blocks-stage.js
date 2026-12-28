// The scene block: whole characters who walk, sit, talk and fall in a place, on one clock, filmed by a camera of its own in every shot (48-scene.md).
// needs: three-classic.js, vendor/three-0.160.1/three.min.js, klodik.js, puppets.js, acting.js, speech.js, light.js, finish.js, sets.js, cast.js, figure.js, pets.js, things.js, blocks-sketch.js, staging.js, handling.js, gags.js, foley.js
//
// The scene is written once, in `scene` of the spec: the place, the staging, the cast and what happens (`acts`, in seconds of the scene). A shot says from which
// second it looks, how fast the time goes and where the camera is. So a fall can be shown whole, and then again, slowly, from the floor.
// A pure function of the time. The file loads in plain Node: compile(), clock(), controlsAt(), cameraAt(), problems() and review() need no DOM.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./blocks.js'), require('./puppets.js'), require('./acting.js'), require('./speech.js'), require('./light.js'), require('./finish.js'), require('./sets.js'), require('./cast.js'), require('./blocks-sketch.js'), require('./figure.js'), require('./staging.js'), require('./pets.js'), require('./things.js'), require('./handling.js'), require('./gags.js'));
  else root.Stage = factory(root.Blocks, root.Puppets, root.Acting, root.SpeechTrack, root.Light, root.Finish, root.Sets, root.Cast, root.Sketch, root.Figure, root.Staging, root.Pets, root.Things, root.Handling, root.Gags);
})(typeof self !== 'undefined' ? self : this, function (Blocks, Puppets, Acting, Speech, Light, Finish, Sets, Cast, Sketch, Figure, Staging, Pets, Things, Handling, Gags) {
'use strict';
const { GROUND, SETS, WEATHER, rnd } = Sets, { STAGINGS, HOME, MARKS } = Staging, { MOVES } = Figure, RAD = Math.PI / 180, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, smooth = x => (x = clamp(x), x * x * (3 - 2 * x)), near = d => ((d + 180) % 360 + 360) % 360 - 180;
const PAUSE = .15, BEAT = .7, HOLD = .1, CATCH = .16;                    // between two acts; the stillness before a punchline; the stop on a landing, and how long the time takes to catch up
const FALLS = { trip: 3.6, topple: 2.6, launch: -4.8 };                      // how far a fall carries the head, forwards or backwards
const UPRIGHT = ['getup', 'jump', 'flinch', 'wave', 'stomp', 'shiver'];      // moves that end on the feet
const HIDDEN = ['pick', 'throw', 'heave', 'kick', 'crouch', 'dangle', 'nab', 'munch', 'nudge', 'flat', 'refuse'];                              // parts of what is done with a thing: they are not acts of their own
const movesOf = c => c && c.pet ? Pets.MOVES : MOVES, libOf = c => c && c.pet ? Pets : Figure, open = M => Object.fromEntries(Object.entries(M).filter(([k]) => !HIDDEN.includes(k)));
const gesture = name => name && !MOVES[name] && Sketch.ACTS[name] ? Sketch.ACTS[name] : null, isMove = (name, c) => !!open(movesOf(c))[c && c.pet ? Pets.ALSO[name] || name : name] || name === 'turn', isVerb = name => !!Handling.VERBS[name];
/** The acts with the gags written out. */
const script = p => Gags.expand(p.acts, id => Pets.isPet((p.cast || {})[id]));
const stagingOf = p => STAGINGS[p.staging || HOME[p.set || 'plain'] || 'stand'];

// ---------------------------------------------------------------- the script on the clock of the scene
/** { cast, acts, staging } -> who is where and does what at any second. Remembered for as long as the page lives. */
const books = new Map();
function compile(p) {
  const key = JSON.stringify([p.cast, p.acts, p.staging, p.set, p.start, p.things]); if (books.has(key)) return books.get(key); p = { ...p, acts: script(p) };
  const cast = Sketch.castOf(p.cast, [1, 4]), S = stagingOf(p), ids = cast.map(c => c.id), who = id => ids.indexOf(id), marks = { ...MARKS, ...(S.marks || {}) }, tops = S.tops || {};
  const spots = cast.map((c, k) => { let q = ((cast.length > 2 && S.many) || S.spots)[k] || { x: 3.4 + k, z: -1.6, face: -30 }; const own = (p.start || {})[c.id]; if (typeof own === 'string' && tops[own]) q = { x: tops[own][0], z: tops[own][2], y: tops[own][1], face: 0, pose: 'sit' }; else if (typeof own === 'string') { const [x, z] = marks[own] || [q.x, q.z]; q = { x, z, face: x < 0 ? 90 : x > 0 ? -90 : 0 }; } else if (own) q = { ...(own.x !== undefined || own.z !== undefined ? { z: q.z } : {}), ...(own.pose ? {} : q), ...own, x: own.x ?? q.x, z: own.z ?? q.z }; q = { y: 0, ...q }; if (c.pet) { if (q.seat) q = { ...q, y: q.y + q.seat, seat: 0 }; if (!Pets.MOVES[Pets.ALSO[q.pose] || q.pose || 'stand'] && !['lounge', 'drive', 'jog'].includes(q.pose)) q.pose = 'sit'; } return q; });
  // the times: an act without "at" follows the one before it
  let end = .35, last = .35; const acts = (p.acts || []).map((a, i) => {
    const says = typeof a.say === 'string', need = says ? Sketch.need(a.say) : 0, k = who(a.who), pet = k >= 0 && cast[k].pet, verb = isVerb(a.do) ? a.do : null, name = pet && !verb ? Pets.ALSO[a.do] && !Pets.MOVES[a.do] ? Pets.ALSO[a.do] : a.do : a.do, M = verb ? null : movesOf(cast[k])[name], g = gesture(a.do) || gesture(a.act);
    const at = typeof a.at === 'number' ? a.at : (a.with ? last : end) + (a.after || 0) + (a.punch ? BEAT - PAUSE : 0);
    return { ...a, do: name, i, at, k, need, says, M, g, verb };
  });
  acts.forEach((a, i) => { last = a.at; if (a.k >= 0 && !a.verb && isMove(a.do, cast[a.k])) a.move = a.do === 'turn' ? (cast[a.k].pet ? 'hold' : 'stand') : a.do; a.span = Math.max(a.need, a.dur || (a.M ? a.M.dur || 0 : a.g ? 1.3 : 0)); });
  // the places: who walks where. An act is placed after the earlier ones of the same actor, so "to": "ann" is where ann stands by then
  const lines = cast.map(() => []), timelines = spots.map((s, k) => libOf(cast[k]).timeline(s, [])), sizes = cast.map(c => libOf(c).sizes(c.profile));
  const book = { cast, S, spots, timelines, marks, sizes, things: [], tracks: [], reach: [], moods: [], glances: [], bangs: [], stars: [], joys: [], noises: [] }; book.body = (k, u) => bodyAt(book, k, u); book.bare = (k, u) => { const q = timelines[k].at(u); return { ...q, ...libOf(cast[k]).joints(q.pose, sizes[k], q, GROUND) }; };
  const steps = (k, step) => { const L = lines[k]; while (step.over && L.length && L[L.length - 1].at >= step.at) L.pop(); L.push(step); timelines[k] = libOf(cast[k]).timeline(spots[k], L); return timelines[k].segs.filter(s => s.at === step.at).pop(); };
  const H = Handling.planner(book, p, { go: steps, who, marks }); const drafts = acts.filter(a => a.carry); for (const a of drafts) if (a.k >= 0) H.carry(a.k, a.carry);
  const placeOf = (id, t, me) => { const j = who(id), q = j >= 0 && j !== me ? timelines[j].at(t) : null; return q && [q.x, q.z]; };
  // times again, now that the length of a walk is known
  let prev = null; end = .35; last = .35;
  for (const a of acts) {
    if (typeof a.at !== 'number' || typeof (p.acts[a.i] || {}).at !== 'number') a.at = (a.with ? last : end) + (a.after || 0) + (a.punch ? BEAT - PAUSE : 0);
    // who comes in and slips does not stop first: the fall takes over from the last step
    if (typeof (p.acts[a.i] || {}).at !== 'number' && !a.after && !a.with && a.M && a.M.hit && prev && prev.k === a.k && prev.M && prev.M.travel) a.at = end - PAUSE - .1;
    if (a.verb) { try { a.span = Math.max(a.need, H.plan(a)); } catch (e) { throw new Error(`act ${a.i + 1} ("${a.do}"): ${e.message}`); } }
    else if (a.move && cast[a.k].pet) petMove(a);
    else if (a.move) {
      const me = timelines[a.k].at(a.at), go = { at: a.at, move: a.move, dur: a.dur };
      const target = Array.isArray(a.to) ? a.to : typeof a.to === 'string' ? marks[a.to] || placeOf(a.to, a.at + 1, a.k) || (H.known(a.to) ? (([x, z]) => { const d = Math.hypot(x - me.x, z - me.z) || 1, stop = Math.max(0, d - 1.9) / d; return [lerp(me.x, x, stop), lerp(me.z, z, stop)]; })(H.place(a.to, a.at, a.k)) : null) : null, person = typeof a.to === 'string' && who(a.to) >= 0;
      const angle = target && Math.atan2(target[0] - me.x, target[1] - me.z) / RAD;
      if (MOVES[a.move].travel && target) { const far = Math.hypot(target[0] - me.x, target[1] - me.z), stop = person ? Math.max(0, far - (cast[who(a.to)].pet ? 2.2 : 2.7)) / (far || 1) : 1; go.to = [lerp(me.x, target[0], stop), lerp(me.z, target[1], stop)]; if (!(me.seat && me.pose.seat > .5) && a.y === undefined) go.y = me.y; if (me.pose.seat > .5) go.y = 0; }
      else if (typeof a.face === 'number') go.face = a.face; else if (typeof a.face === 'string') { const q = placeOf(a.face, a.at, a.k); if (q) go.face = Math.atan2(q[0] - me.x, q[1] - me.z) / RAD; else if (a.face === 'camera') go.face = 0; } else if (target) go.face = angle;
      // flat on the face towards the lens is a picture of a hat: a fall forwards or backwards turns to the side where there is more room. Whoever sat falls off the seat, not into its back
      if (MOVES[a.move].hit > .5) {
        const reach = FALLS[a.move], before = timelines[a.k].segs.filter(s => s.at <= a.at).pop(), running = before && (MOVES[before.move] || {}).travel;
        if (reach && go.face === undefined && !(running && Math.abs(Math.sin(me.face * RAD)) > .8)) {
          const bad = side => { const x = me.x + side * reach, z = me.z; return Math.max(0, Math.abs(x) - 3.6) + (S.middle && Math.min(me.x, x) < 0 && Math.max(me.x, x) > 0 ? 4 : 0) + spots.reduce((s, q, j) => { if (j === a.k) return s; const o = timelines[j].at(a.at + .5), d = Math.min(...[.5, 1].map(k => Math.hypot(o.x - lerp(me.x, x, k), o.z - z))); return s + Math.max(0, 2.4 - d); }, 0); };
          const now = Math.sin(me.face * RAD) < 0 ? -1 : 1; go.face = (bad(now) <= bad(-now) + .2 ? now : -now) * 74; if (S.front && me.z > 0) go.out = .7;
        }
        if (me.seat && me.pose.seat > .5 && !S.water) go.out = 1.7;
      }
      if (a.move === 'sit' && !me.seat) { /* there is no seat here: on the floor */ go.move = 'situp'; }
      if (MOVES[a.move].travel && !go.to) throw new Error(`scene: act ${a.i + 1} ("${a.do}") needs "to": a mark (${Object.keys(marks).join(', ')}), the id of another character or [x, z]`);
      lines[a.k].push(go); timelines[a.k] = Figure.timeline(spots[a.k], lines[a.k]); const seg = timelines[a.k].segs.find(s => s.at === a.at && s.move === go.move); a.span = Math.max(a.need, seg ? seg.dur : 0); if (MOVES[a.move].hit) { a.lands = a.at + MOVES[a.move].hit; if (MOVES[a.move].hit > .5) H.fallen(a.k, a.lands, a.move); }
    }
    // whoever speaks with the back to the audience turns half round: a line without a face is lost
    if (a.says && !a.move && a.k >= 0 && a.face === undefined) { const pet = cast[a.k].pet, me = timelines[a.k].at(a.at), was = near(me.face), seg = timelines[a.k].segs.filter(s => s.at <= a.at).pop(), upright = pet || !seg || seg.move === 'stand' || MOVES[seg.move].travel || (UPRIGHT.includes(seg.move) && a.at >= seg.at + seg.dur - .01); if (upright && Math.abs(was) > 66 && !(me.pose.seat > .5)) { steps(a.k, { at: a.at, move: pet ? 'hold' : 'stand', face: was < 0 ? -58 : 58 }); } }
    last = a.at; end = Math.max(a.at + a.span + PAUSE, a.with ? end : 0); prev = a;
  }
  /** A step of a cat or a dog: from the floor to the table it jumps by itself. */
  function petMove(a) {
    const M = movesOf(cast[a.k]), me = timelines[a.k].at(a.at), travels = (M[a.move] || {}).travel, q = a.to === undefined ? null : H.place(a.to, a.at + (who(a.to) >= 0 ? 1 : 0), a.k), person = typeof a.to === 'string' && who(a.to) >= 0;
    if (travels) { if (!q) throw new Error(`act ${a.i + 1} ("${a.do}") needs "to": a mark, a top (${Object.keys(tops).join(', ') || 'none here'}), a thing, the id of another character or [x, z]`); let [x, z, y = 0] = q; const d = Math.hypot(x - me.x, z - me.z) || 1, stop = person ? 1.2 + 1.5 * sizes[a.k].k : a.near ? 2.1 : 0; if (stop) { const k = Math.max(0, d - stop) / d; x = lerp(me.x, x, k); z = lerp(me.z, z, k); } if (q[3] && q[3].box && !a.near) y = .05; const e = H.travel(a.k, [x, z, y], a.at, a.move), n = timelines[a.k].segs.length - 1; if (a.dur && timelines[a.k].segs[n].to) { const L = lines[a.k][lines[a.k].length - 1]; L.dur = a.dur; timelines[a.k] = Pets.timeline(spots[a.k], lines[a.k]); a.span = a.dur; } else a.span = Math.max(a.need, e - a.at); const L = timelines[a.k].segs.at(-1), f = near(timelines[a.k].at(L.at + L.dur).face); if (Math.abs(f) > 62 && Math.abs(f) < 135) steps(a.k, { at: L.at + L.dur + .02, move: 'hold', face: Math.sign(f) * 52 }); return; }     // there, and half round to the audience
    const face = typeof a.face === 'number' ? a.face : a.face === 'camera' ? 0 : typeof a.face === 'string' ? (([x, z]) => Math.atan2(x - me.x, z - me.z) / RAD)(H.place(a.face, a.at, a.k)) : q ? Math.atan2(q[0] - me.x, q[1] - me.z) / RAD : undefined, seg = steps(a.k, { at: a.at, move: a.move, dur: a.dur, face }); a.span = Math.max(a.need, seg.dur || 0); if ((M[a.move] || {}).hit) { a.lands = a.at + M[a.move].hit; H.fallen(a.k, a.lands, a.move); }
  }
  H.finish();
  // what is said: until the next line, or until it has been read and a little more
  const says = acts.filter(a => a.says && a.k >= 0).sort((a, b) => a.at - b.at);
  says.forEach((l, i) => {
    const next = says[i + 1]; l.end = Math.min(next ? next.at - .06 : Infinity, l.at + l.need + (l.punch ? 1.2 : .45)); l.text = l.say; l.mouth = Sketch.mouthTrack(l.say, l.need * .92);
    const ready = cast[l.k].ready, words = Sketch.words(l.say), [act] = Sketch.inferActs({ ...l, text: l.say }, ready ? Cast.CAST[ready].manner : {}, {}, !!ready && Cast.isOwn(ready, l.say)); l.act = l.act || (gesture(l.do) ? l.do : act); l.words = words;
  });
  const hits = acts.filter(a => a.lands).map(a => { const q = timelines[a.k].at(a.lands); return { t: a.lands, k: a.k, x: q.x, z: q.z, y: q.y, big: a.do === 'stomp' || cast[a.k].pet ? .3 : 1 }; }).sort((a, b) => a.t - b.t);
  // who looks at whom: at the one who speaks, at the one who falls
  const looks = cast.map((c, k) => {
    const mate = spots.map((s, j) => ({ j, d: j === k ? 1e9 : Math.hypot(s.x - spots[k].x, s.z - spots[k].z) })).sort((a, b) => a.d - b.d)[0], ev = [{ t: -9, to: cast.length > 1 ? mate.j : 'camera' }];
    for (const l of says) ev.push(l.k !== k ? { t: l.at + .12, to: l.k } : { t: l.at - .1, to: l.look !== undefined ? target(l.look) : (gesture(l.act) || {}).gaze === 'viewer' ? 'camera' : (says[says.indexOf(l) - 1] || {}).k ?? (cast.length > 1 ? mate.j : 'camera') });
    for (const h of hits) if (h.k !== k) ev.push({ t: h.t + .14, to: h.k });
    for (const g of book.glances) if (g.k === k) ev.push({ t: g.t, to: g.to });
    for (const a of acts) if (a.look !== undefined && !a.says && a.k === k) ev.push({ t: a.at, to: target(a.look) });
    return ev.filter(e => e.to !== k && e.to !== undefined).sort((a, b) => a.t - b.t);
  });
  function target(v) { return typeof v === 'string' && who(v) >= 0 ? who(v) : Array.isArray(v) ? v : H.ids.includes(v) ? { thing: H.ids.indexOf(v) } : marks[v] || 'camera'; }
  const cues = acts.filter(a => a.cue).map(a => ({ t: a.lands || a.at + .1, on: a.cue === 'on' ? 1 : 0 })), done = acts.reduce((m, a) => Math.max(m, a.at + a.span), 0);
  // whoever starts behind the edge of the frame is not there until the first step: a wide lens would see them waiting
  const enters = cast.map((c, k) => /^off-/.test(String((p.start || {})[c.id])) ? Math.min(...lines[k].filter(l => l.to).map(l => l.at)) : -Infinity);
  // a cat that opens its mouth is heard before it is read
  for (const l of says) if (cast[l.k].pet && l.voice !== false) { const S1 = sizes[l.k], w = l.words.length; for (let n = 0; n < Math.min(3, Math.ceil(w / 3)); n++) book.noises.push({ t: l.at + .04 + n * .74, kind: S1.dog ? 'bark' : 'meow', gain: .3, pitch: +(1 / S1.k ** .8 * (1 + .1 * (rnd(l.at * 10 | 0, n) - .5))).toFixed(2) }); }
  for (const a of acts) if (cast[a.k] && cast[a.k].pet && a.do === 'startle') book.noises.push({ t: a.at + .05, kind: sizes[a.k].dog ? 'bark' : 'meow', gain: .34, pitch: +(1.35 / sizes[a.k].k).toFixed(2), dur: .4 });
  Object.assign(book, { enters, acts, says, hits, looks, cues, length: Math.max(done, ...book.noises.map(n => n.t + .3)) });
  books.set(key, book); return book;
}
/** The second of the scene at t seconds of the shot. from, speed; freeze: { at, hold }, in seconds of the scene; a landing stops the time for a moment. */
function clock(p, book, t) {
  const from = p.from || 0, speed = p.speed ?? 1, z = p.freeze; let u = from + speed * t;
  if (z && typeof z.at === 'number' && u > z.at) u = z.at >= from ? Math.max(z.at, u - (z.hold ?? 1) * speed) : u;
  for (const h of book.hits) { const d = u - h.t, all = HOLD + CATCH; if (d > 0 && d < all && h.big === 1) return h.t + Math.max(0, d - HOLD) / CATCH * all; }
  return u;
}
const onAt = (p, book, u) => { let v = p.on ? 1 : 0; for (const c of book.cues) v = lerp(v, c.on, smooth((u - c.t) / .55)); return v; };

// ---------------------------------------------------------------- the bodies
/** Where the ride has carried everybody by u. */
const rideAt = (book, u) => ({ x: 0, y: 0, z: 0, rx: 0, rz: 0, ...(book.S.ride ? book.S.ride(u) : {}) });
/** Who has the pet k in the arms at u: { k, t }. */
function carriedAt(book, k, u) { const i = book.things.findIndex(T => T.pet === k), T = i < 0 ? [] : book.tracks[i]; let j = T.length - 1; while (j > 0 && u < T[j].t) j--; return j >= 0 && T[j].kind === 'held' && u >= T[j].t ? T[j] : null; }
/** Actor k at u: the place, the pose, the head, the hands and the hips in the scene. */
function bodyAt(book, k, u) {
  const q = book.timelines[k].at(u), seg = book.timelines[k].segs.filter(s => s.at <= u), left = seg.find(s => s.to || (MOVES[s.move] || {}).then), carried = book.S.rides === 'cast' ? 1 : left ? 1 - smooth((u - left.at) / .3) : 1, r = rideAt(book, u);
  const at = { ...q, x: q.x + carried * (r.x - r.rz * q.y), y: q.y + carried * (r.y + r.rz * q.x), z: q.z + carried * r.z }; at.tip = carried * r.rz;
  const lib = libOf(book.cast[k]), held = book.cast[k].pet && carriedAt(book, k, u); if (held) { const h = bodyAt(book, held.k, u), m = [0, 1, 2].map(i => (h.hand[0][i] + h.hand[1][i]) / 2), f = h.face * RAD, w = smooth((u - held.t) / .2), y = m[1] - GROUND - 1.72 * book.sizes[k].k; at.x = lerp(at.x, m[0] + Math.sin(f) * .12, w); at.z = lerp(at.z, m[2] + Math.cos(f) * .12, w); at.y = lerp(at.y, y, w); at.face = at.face + near(h.face - at.face) * w; at.held = held.k; }
  at.pose = Handling.armed(book, k, u, at); const small = book.sizes[k].pet ? book.sizes[k].k * .62 : 1; return { ...at, small, crown: small < 1 ? 1.15 * book.sizes[k].k : 1.5, ...lib.joints(at.pose, book.sizes[k], at, GROUND) };
}
/** The controls of the face and the gestures of actor k at u: who they look at, what they say, who they are. */
function controlsAt(book, k, u, bodies) {
  const me = bodies[k], M = book.cast[k].manner || {}, tempo = M.tempo || 1, sway = M.sway ?? 1, ph = k * 1.9 + .6, own = clamp(me.pose.own), flying = clamp(Math.abs(Math.sin(me.pose.pitch * RAD)) * 1.3), going = me.seg.to && me.u < me.seg.dur ? 1 : 0;
  const aim = to => { const q = to === 'camera' ? [me.head[0] * .3, 3, 15] : Array.isArray(to) ? [to[0], 2.5, to[1]] : to.thing !== undefined ? (Handling.thingAt(book, to.thing, u) || { pos: [0, 2, 8] }).pos : bodies[to].head, dx = q[0] - me.head[0], dz = q[2] - me.head[2], flat = Math.hypot(dx, dz) || 1; return [near(Math.atan2(dx, dz) / RAD - me.face - me.pose.yaw), Math.atan2(me.head[1] - q[1], flat) / RAD, to]; };
  // an actor who looks at a neighbour keeps the face for the audience: the head goes no further from the camera than this, the eyes do the rest
  const turned = near(me.face + me.pose.yaw), cheat = a => { const all = near(turned + a); return Math.abs(turned) < 75 ? (Math.abs(all) > 135 ? (turned < 0 ? -52 : 52) : clamp(all, -52, 52)) - turned : a; };
  const ev = book.looks[k]; let i = ev.length - 1; while (i > 0 && u < ev[i].t) i--; const [y1, p1] = aim(ev[i].to), w = smooth((u - ev[i].t) / .3), [y0, p0] = i && w < 1 ? aim(ev[i - 1].to) : [y1, p1], want = near(lerp(y0, y0 + near(y1 - y0), w)), turn = cheat(want), down = lerp(p0, p1, w), calm = (1 - flying) * (1 - .7 * going);
  const yaw = clamp(turn, -66, 66), side = want < 0 ? -1 : 1;
  let still = 0; for (const l of book.says) if (l.punch) still = Math.max(still, smooth((u - l.at + BEAT) / .15) * smooth((l.at + .1 - u) / .15));
  let pose = { yaw: yaw * RAD * calm * .9, look: clamp((want - yaw) / 40 + yaw / 160, -1, 1) * calm, up: -clamp((down - 12) / 22, -1, 1), pitch: (clamp(down, book.cast[k].pet ? -46 : -28, typeof ev[i].to === 'number' && !book.cast[ev[i].to].pet ? 32 : 15) * RAD * .85) * calm + (M.pitch || 0), smile: M.smile ?? .12, brow: M.brow || 0, raise: M.raise || 0, tilt: M.tilt || 0, lean: side * (M.lean || 0) }, mouth = null, viewer = 0; const cues = [];
  const run = (a, from, long, power) => { const w = smooth((u - from) / .2) * smooth((from + long + .3 - u) / .3); if (w <= 0) return; still = Math.max(still, w * (a.still || 0)); if (a.gaze === 'viewer') viewer = Math.max(viewer, w); for (const [c, v] of Object.entries(a.hold || {})) { const name = c.replace('near', side > 0 ? 'right' : 'left'); pose[name] = lerp(pose[name] || 0, v * (c === 'lean' || c === 'roll' ? side : 1), w); } if (a.cue) cues.push([a.cue, (u - from) / Math.max(1.3, long), { side, duration: Math.max(1.3, long), intensity: (a.k ?? 1) * power }]); };
  for (const l of book.says) {
    if (l.k === k) { const a = Sketch.actOf(l.act); if (a) run(a, l.at - .06, Math.max(1.3, l.need + .4), 1 - .6 * own); if (u >= l.at && u < l.at + l.need) mouth = Speech.at(l.mouth, u - l.at); }
    else if (book.cast.length > 1) { const [, react] = Sketch.inferActs({ ...l, text: l.say }, {}, M), a = Sketch.actOf(l.react || react); if (a) run(a, l.at + .18, Math.max(1.3, l.need), .7 * (1 - own)); }
  }
  for (const a of book.acts) if (a.k === k && !a.says && gesture(a.do)) run(gesture(a.do), a.at, a.dur || 1.4, 1);
  // somebody has fallen: a start, unless nothing in the world can surprise this one
  if (M.react !== 'deadpan') for (const h of book.hits) if (h.k !== k && h.big === 1) { const d = u - h.t - .1; if (d > 0 && d < 2.4) { const w = smooth(d / .1) * smooth((2.4 - d) / .7); pose.raise = lerp(pose.raise, 1, w); pose.smile = lerp(pose.smile, -.2, w); pose.lift = (pose.lift || 0) + .16 * Math.sin(clamp(d / .3) * Math.PI); if (!mouth) mouth = { open: .5 * w * smooth((1.1 - d) / .5), round: .8 }; } }
  const felt = Handling.moodAt(book, k, u); if (felt) { for (const c of ['raise', 'smile', 'brow', 'blink']) if (felt[c]) pose[c] = lerp(pose[c] || 0, felt[c] < 0 ? -1 : 1, Math.abs(felt[c])); if (!mouth && (felt.mouth > .02 || felt.chew > .02)) mouth = { open: Math.max(felt.mouth || 0, (felt.chew || 0) * (.22 + .2 * Math.sin(u * 22))), round: felt.chew ? 0 : .6 }; }
  if (viewer) { const [yc, pc] = aim('camera'); pose.yaw = lerp(pose.yaw, clamp(yc, -66, 66) * RAD * .9, viewer * calm); pose.look = lerp(pose.look, 0, viewer); pose.pitch = lerp(pose.pitch, clamp(pc, -20, 20) * RAD, viewer * calm); }
  const live = 1 - still, b = u * 2.4 * tempo + ph;
  pose.breath = (pose.breath || 0) + live * .5 * Math.sin(b); pose.lift = (pose.lift || 0) + live * .035 * Math.sin(b - .4); pose.roll = (pose.roll || 0) + live * .03 * sway * Math.sin(u * 1.3 * tempo + ph); pose.yaw += live * .035 * sway * Math.sin(u * .9 * tempo + ph);
  if (M.scan) pose.yaw += live * (mouth ? .3 : 1) * calm * M.scan * Math.sin(u * .8 * tempo + ph); if (M.nod) pose.pitch += live * M.nod * Math.sin(u * 3.1 + ph);
  const every = k % 2 ? 3.3 : 2.7; pose.blink = Math.max(pose.blink || 0, still > .5 ? 0 : clamp(Puppets.blink((u + k * 1.3 + .9) % every, [every / 2])));
  for (const [cue, v, o] of cues) pose = Acting.apply(pose, cue, v, o);
  for (const h of Handling.busy(book, k, u)) for (const q of ['', 'Reach', 'In']) pose[(h < 0 ? 'left' : 'right') + q] = 0;                        // the hand that has something in it takes no part in a gesture
  pose.clock = u; pose.yaw = clamp(pose.yaw, -1.25, 1.25); if (mouth) { pose.mouth = mouth; pose.lift += .035 * (mouth.open || 0); }
  return pose;
}

// ---------------------------------------------------------------- the camera
const SHOTS = {
  detail: 'one thing, or a face, very near: "on" may name a thing', wide: 'everybody and the place around them', two: 'everybody from the knees up', full: 'one of them from head to feet', close: 'one face', low: 'from the floor, the one in the picture is a hero', floor: 'the lens lies on the floor beside the one who fell',
  top: 'from above', cctv: 'the security camera in the corner of the ceiling', over: 'over the shoulder of one at the other', pov: 'what one of them sees', profile: 'from the side',
};
const CAMERA_MOVES = { still: 'does not move', drift: 'comes a hair closer, the default', push: 'comes closer', pull: 'goes away', orbit: 'goes around', rise: 'goes up', drop: 'comes down', follow: 'goes along with a walker', vertigo: 'comes closer while the lens gets wider: the place runs away behind', handheld: 'is in the hands of somebody who saw it by accident', whip: 'arrives with a jerk from the side' };
const turnTo = (az, el) => [Math.sin(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), Math.cos(az * RAD) * Math.cos(el * RAD)], plus = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), mixV = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
/** The view of a shot: { pos, look, fov, roll, dist, soft }. local: seconds of the shot; u: the second of the scene; aspect: width / height */
function cameraAt(p, book, local, dur, u, aspect, hint = {}) {
  let list = [].concat(p.camera ?? 'auto').map(c => typeof c === 'string' ? { shot: c } : c); const ids = book.cast.map(c => c.id);
  let i = 0; list.forEach((c, j) => { if (j && local >= (c.at || 0)) i = j; });
  const start = list[i].at && i ? list[i].at : 0, stop = list[i + 1] ? list[i + 1].at : dur, view = view1(list[i], start, stop, local);
  if (i && list[i].glide) { const k = smooth((local - start) / list[i].glide); if (k < 1) { const a = view1(list[i - 1], list[i - 1].at || 0, start, local); return { ...view, pos: mixV(a.pos, view.pos, k), look: mixV(a.look, view.look, k), fov: lerp(a.fov, view.fov, k), roll: lerp(a.roll, view.roll, k), dist: lerp(a.dist, view.dist, k), soft: lerp(a.soft, view.soft, k) }; } }
  return view;
  function view1(c, t0, t1, now) {
    const uAt = t => clock(p, book, t), first = uAt(t0), last = uAt(Math.max(t0, t1 - .01)), falls = book.hits.filter(h => h.t >= first && h.t <= last && h.big === 1), talk = book.says.filter(l => l.end > first + .2 && l.at < last - .2), only = new Set(talk.map(l => l.k));
    let shot = c.shot || 'auto', on = ids.indexOf(c.on), move = c.move; const thing = on < 0 && c.on !== undefined ? book.things.findIndex(T => T.id === c.on) : -1; if (thing >= 0 && shot === 'auto') shot = 'detail'; if (thing >= 0 && shot !== 'detail') on = 0;
    if (shot === 'auto') { shot = falls.length ? 'full' : hint.first || !talk.length ? 'wide' : only.size === 1 && on < 0 ? 'close' : on >= 0 ? 'close' : 'two'; if (falls.length && on < 0) on = falls[0].k; if (shot === 'close' && on < 0) on = [...only][0]; if (!move && talk.some(l => l.punch)) move = 'push'; }
    if (on < 0) on = falls.length ? falls[0].k : talk.length ? talk[talk.length - 1].k : 0;
    move = move || (['cctv', 'pov'].includes(shot) ? 'still' : 'drift'); const amount = c.amount ?? 1, k = clamp((now - t0) / Math.max(.1, t1 - t0)), e = smooth(k), all = ids.map((_, j) => j), group = ['wide', 'two', 'top', 'cctv'].includes(shot) && c.on === undefined ? all : [on];
    // a fall is funnier with a witness: whoever stands near is in the picture whole, not cut by its edge
    if (shot === 'full' && falls.length) for (const j of all) if (j !== on) { const A = bodyAt(book, on, first), B = bodyAt(book, j, first); if (Math.abs(B.x) < 5.4 && Math.hypot(A.x - B.x, A.z - B.z) < 6) group.push(j); }
    // the camera looks at where they are on average during the shot, and goes along with those who go somewhere
    const way = [0, .125, .25, .375, .5, .625, .75, .875, 1].map(q => lerp(first, last, q)), far = j => { const x = way.map(v => clamp(bodyAt(book, j, v).x, -5.2, 5.2)); return Math.max(...x) - Math.min(...x); };
    // a camera that stands still and sees the whole way shows a fall best; it goes along only when it is told to, or when the way does not fit
    const live = move === 'follow' || (['close', 'low', 'profile', 'floor', 'detail'].includes(shot) && group.some(j => far(j) > 1.2)), when = live ? [-.12, 0, .12, .3].map(d => clamp(u + d, first, Math.max(first, last))) : way, seen = when.map(v => group.map(j => bodyAt(book, j, v)));
    const mean = f => seen.reduce((s, g) => s + g.reduce((q, b) => q + f(b), 0) / g.length, 0) / seen.length, lo = f => Math.min(...seen.flat().map(f)), hi = f => Math.max(...seen.flat().map(f));
    const inside = x => clamp(x, -5.2, 5.2), x0 = lo(b => inside(Math.min(b.head[0], b.hip[0]))), x1 = hi(b => inside(Math.max(b.head[0], b.hip[0]))), top = hi(b => b.head[1] + b.crown), base = lo(b => Math.min(b.hip[1], b.head[1]) - (b.small < 1 ? .7 : 1.3)), mid = [(x0 + x1) / 2, 0, mean(b => b.z)], span = x1 - x0;
    const face = bodyAt(book, on, live ? u : lerp(first, last, .5)), head = [mean(b => b.head[0]), mean(b => b.head[1]), mean(b => b.head[2])]; const size = lerp(1, bodyAt(book, on, u).small, .8); let look, w, h, az = c.az ?? -5, el = c.el ?? 9, fov = 34, roll = c.roll || 0, dist = null, soft = 0;
    if (shot === 'wide') { look = [mid[0] * .8, lerp(GROUND, top, .56), mid[2]]; w = span + 4.2; h = (top - GROUND) * 1.62; }
    else if (shot === 'two') { look = [mid[0], (GROUND + top) / 2 + .25, mid[2]]; w = span + 4; h = (top - GROUND) * 1.12; el = c.el ?? 6; }
    else if (shot === 'full') { look = [mid[0], Math.max(GROUND + 1.6, (base + top) / 2), mid[2]]; w = span + 4.4; h = Math.max(5.4, top - base) * 1.3; el = c.el ?? 11; }
    else if (shot === 'close') { look = [head[0], head[1] - .3 * size, head[2]]; w = 4.6 * size; h = 5.6 * size; el = c.el ?? 4; az = c.az ?? clamp(near(face.face) * .4, -26, 26); soft = 3.2; }
    else if (shot === 'detail') { const at = thing >= 0 ? when.map(v => (Handling.thingAt(book, thing, v) || { pos: head }).pos) : [head], T = thing >= 0 ? book.things[thing] : null; look = [0, 1, 2].map(i => at.reduce((s, q) => s + q[i], 0) / at.length); w = h = T ? 2.6 + 2.4 * Math.max(T.half[0], T.half[1]) : 3.1 * size; el = c.el ?? 7; soft = 2.6; }
    else if (shot === 'low') { look = [head[0], lerp(GROUND, head[1], .7), head[2]]; w = 4.8 * size; h = 7 * size; el = c.el ?? -12; az = c.az ?? (near(face.face) < -20 ? -1 : 1) * clamp(Math.abs(near(face.face)) * .35, 14, 30); soft = 7; }
    else if (shot === 'floor') { look = [head[0], Math.max(GROUND + .9, head[1] - .1), head[2]]; w = 5 * size; h = 5 * size; el = c.el ?? 3; az = c.az ?? 24; soft = 4; }
    else if (shot === 'top') { look = [mid[0], GROUND + 1, mid[2] - 1.8]; w = span + 5.4; h = 9; el = c.el ?? 58; }
    else if (shot === 'cctv') { look = [mid[0] * .7, GROUND + 3.7, mid[2] - 1.2]; w = Math.max(9, span + 4.4); h = 10; az = c.az ?? 24; el = c.el ?? 33; fov = 52; }
    else if (shot === 'profile') { look = [head[0], lerp(GROUND, head[1], .72), head[2]]; w = 5.4 * size; h = 6.6 * size; az = c.az ?? clamp(near(face.face) - (near(face.face) < 0 ? -80 : 80), -38, 38); el = c.el ?? 5; soft = 5; }
    else {
      const other = c.from !== undefined ? ids.indexOf(c.from) : all.find(j => j !== on) ?? on, b = bodyAt(book, other, u), to = face.head, d = plus(to, b.head, -1), n = Math.hypot(d[0], d[2]) || 1, s = d[0] > 0 ? 1 : -1;
      if (shot === 'over') { const pos = [b.head[0] - d[0] / n * 4.3 + d[2] / n * 1.9 * s, Math.max(b.head[1], to[1]) + 1, Math.max(b.head[2] - d[2] / n * 4.3, b.head[2]) + 3.6]; return shaken({ pos, look: mixV(b.head, to, .72), fov: 42, roll, dist: Math.hypot(...plus(to, pos, -1)), soft: 5, empty: other }, 1); }
      return shaken({ pos: plus(b.head, [0, .15, 0]), look: c.on !== undefined || other !== on ? to : [0, 3, 15], fov: 62, roll: roll || 6 * Math.sin(now * 1.1), dist: Math.hypot(...d), soft: 6, hide: other }, 1);
    }
    if (c.fov) fov = c.fov;
    const tv = Math.tan(fov * RAD / 2), room = hint.low ? 1.16 : 1; dist = Math.max(w / 2 / (tv * aspect), h / 2 / tv * room) / (c.zoom || 1);
    // a picture of one face with the back of another in front of it: the camera steps aside until it sees the face
    if (soft && shot !== 'detail' && c.az === undefined && all.length > 1) {
      const others = way.flatMap(v => all.filter(j => j !== on && v >= book.enters[j]).flatMap(j => { const b = bodyAt(book, j, v), back = Math.min(...book.sizes[j].trunk.map(q => q[2])) * Figure.SIZE + .8, a = b.face * RAD; return back < -.4 ? [b, { head: [b.head[0] + Math.sin(a) * back, b.head[1], b.head[2] + Math.cos(a) * back] }] : [b]; }));
      const hidden = a => { const d = turnTo(a, el), pos = plus(look, d, dist); return others.reduce((m, b) => { const s = (b.head[0] - look[0]) * d[0] + (b.head[1] - look[1]) * d[1] + (b.head[2] - look[2]) * d[2]; if (s < 1 || s > dist + 1.5) return m; const y = lerp(look[1], pos[1], s / dist); if (b.head[1] + 1.2 < y - 1) return m; return Math.max(m, 2.3 - Math.hypot(b.head[0] - look[0] - d[0] * s, b.head[2] - look[2] - d[2] * s)); }, 0); };
      if (hidden(az) > 0) { const to = near(face.face) < 0 ? -1 : 1; let best = az, least = hidden(az); for (const step of [12, 24, 36, 48, 60]) for (const side of [to, -to]) { const a = az + side * step, h = Math.abs(a) > 70 ? 9 : hidden(a); if (h < least - .05) { best = a; least = h; } if (least <= 0) break; } az = best; }
    }
    // a tall frame shows more than the figures: the room goes over their heads, not under their feet
    if (['wide', 'two', 'full'].includes(shot)) look[1] = Math.max(look[1], (base > GROUND + 3 ? base : GROUND) + (hint.low ? .62 : .5) * dist * tv);
    let near_ = 1; if (move === 'drift') near_ = 1 - .05 * k; if (move === 'push') near_ = lerp(1.12, 1 - .26 * amount, e); if (move === 'pull') near_ = lerp(1 - .22 * amount, 1.14, e);
    if (move === 'orbit') az += lerp(-22, 22, e) * amount; if (move === 'rise') el += lerp(-4, 20, e) * amount; if (move === 'drop') el += lerp(26, 0, e) * amount; if (move === 'vertigo') { const q = lerp(1, .42, e * clamp(amount)); fov = 2 * Math.atan(tv / q) / RAD; near_ = q; }
    if (move === 'whip') az += -46 * amount * Math.exp(-(now - t0) * 9);
    const pos = plus(look, turnTo(az, el), dist * near_); pos[1] = Math.max(GROUND + .32, pos[1]);
    return shaken({ pos, look, fov, roll, dist: dist * near_, soft }, dist / 14, move === 'handheld' ? amount : 0);
  }
  function shaken(v, size, hand = 0) {
    let x = 0, y = 0; const speed = Math.max(.25, p.speed ?? 1); for (const h of book.hits) { const d = (u - h.t) / speed; if (d >= 0 && d < .7) { const a = .3 * h.big * size * Math.exp(-d * 7) * (p.shake ?? 1); x += a * .5 * Math.sin(d * 67); y += a * Math.sin(d * 83 + 1); } } for (const h of book.bangs) { const d = (u - h.t) / speed; if (d >= 0 && d < .4) y += .07 * size * Math.exp(-d * 10) * (p.shake ?? 1) * Math.sin(d * 90); }
    if (hand) { x += hand * size * .13 * (Math.sin(local * 2.3) + .6 * Math.sin(local * 5.1 + 1)); y += hand * size * .11 * (Math.sin(local * 2.9 + 2) + .5 * Math.sin(local * 6.3)); v.roll += hand * .9 * Math.sin(local * 1.7); }
    return { ...v, pos: plus(v.pos, [x * .4, y * .4, 0]), look: plus(v.look, [x, y, 0]) };
  }
}

// ---------------------------------------------------------------- Three.js
const built = new Map();
function sceneOf(T3, renderer, p, book, T, font) {
  const key = JSON.stringify([book.cast.map(c => [c.profile, c.holds]), p.acts, p.things, p.start, p.set, p.staging, p.light, p.finish, p.weather, p.sign || '', T.bg, T.ink, T.muted, T.accent, T.card, T.ok]); if (built.has(key)) return built.get(key);
  const { scene, finish, kit, tools, c, skip } = Sketch.workshop(T3, p, T, font), set = SETS[p.set], S = book.S, ride = kit.group(scene); tools.ride = ride;
  const lamps = [...(set.lamps || []), ...(S.always ? [{ ...S.always, always: true }] : [])].map(l => ({ color: c.glow, ...l })), rig = Light.rig(T3, scene, { mood: p.light, theme: { ...T, accent: Sets.mix(T.accent, '#ffffff', .6) }, lamps, studio: finish.studio, wall: set.wall, span: Math.max(12, set.span || 0) });
  if (finish.studio) scene.environment = Light.studio(T3, renderer, p.light);
  const ground = Staging.floor(tools, p.set), move = set.build(tools), stage = S.build({ ...tools, word: p.sign, busy: book.tracks.some(T => T.some(s => s.top)) }) || {}, snowed = p.weather === 'snow' && Staging.snow(tools, p.set), sky = Sets.weather(T3, scene, p.weather); if (sky) skip.push(sky.mesh);
  const figures = book.cast.map(a => libOf(a).build(kit, scene, a.profile)), things = Handling.build(tools, scene, book, figures);
  // what they hold: in the outer hand; a fall throws it away, so there is a second one in the air
  const holds = book.cast.map((a, i) => { if (!a.holds) return null; const s = i % 2 ? 1 : -1, hand = figures[i].actor.root.getObjectByName(s > 0 ? 'rightHand' : 'leftHand'), had = new Set(hand.children); Cast.HOLDS[a.holds](tools, hand, s); const inHand = hand.children.filter(o => !had.has(o)), air = kit.group(scene); air.scale.setScalar(Figure.SIZE); Cast.HOLDS[a.holds](tools, air, s); air.visible = false; return { inHand, air, s, long: a.holds === 'broom' }; });
  const puffs = Array.from({ length: 14 }, () => { const m = tools.box(scene, tools.n('#efe9dc'), 0, -50, 0, 1, 1, 1); m.castShadow = false; return m; });
  const loose = (stage.loose || []).map(g => ({ g, y: g.position.y, r: g.rotation.z, live: false }));
  Object.assign(rig, { skip, round: finish.round, mirror: (([a, b, from]) => [a, Math.max(a, b), from])([Math.max(p.weather === 'rain' ? .8 : 0, snowed ? 0 : finish.mirror), ...(set.water || [0, 0])]) });
  const made = { scene, move, ground, water: p.set === 'fishing' ? 0 : (set.water || [])[1], stage, sky, figures, things, holds, puffs, loose, ride, rig, far: set.far || 0, camera: new T3.PerspectiveCamera() }; built.set(key, made); return made;
}
function render3d(p, book, T, W, H, u, view, font, lift) {
  const T3 = globalThis.THREE; if (!T3) throw new Error('scene: Three.js is not loaded (build the page with render/make.mjs)');
  const renderer = Sketch.rendererOf(T3, W, H), S = sceneOf(T3, renderer, p, book, T, font), bodies = book.cast.map((_, k) => bodyAt(book, k, u)), on = onAt(p, book, u), g = u + 3, hits = book.hits.filter(h => u >= h.t && u < h.t + 1.2);
  S.move(on, g); if (S.sky) S.sky.move(g); const r = rideAt(book, u); if (book.S.rides !== 'cast') { S.ride.position.set(r.x, r.y, r.z); S.ride.rotation.set(r.rx, 0, r.rz); }
  for (const q of S.loose) q.g.position.y = q.y;                                              // back to the shelf first: a frame knows nothing of the one before it
  if (S.stage.move) S.stage.move(u, on); if (S.ground) S.ground(u);
  for (const [i, q] of S.loose.entries()) { let y = 0, a = 0; for (const h of hits) { const d = u - h.t - .02 - .03 * rnd(i, 1); if (d > 0) { const v = 3.4 + 2 * rnd(i, 2); y += Math.max(0, v * d - 12 * d * d); a += .16 * (rnd(i, 3) - .5) * Math.exp(-d * 5) * Math.sin(d * 24); } } q.g.position.y += y * h1(hits); q.g.rotation.z = q.r + a; }
  S.figures.forEach((f, k) => {
    const b = bodies[k], c = controlsAt(book, k, u, bodies), w = S.holds[k], fell = book.hits.find(h => h.k === k && h.big === 1 && u >= h.t - .34);
    const pose = { ...b.pose, roll: b.pose.roll }; if (w && !fell) { const s = w.s < 0 ? 'al' : 'ar', q = b.seg.move === 'lounge' ? 1 : clamp(1 - b.pose.own); pose[s + 'o'] = lerp(pose[s + 'o'], .42, q); pose[s + 'u'] = lerp(pose[s + 'u'], -.42, q); pose[s + 'f'] = lerp(pose[s + 'f'], .5, q); }
    // a broom is as tall as its owner: the hand that holds it takes no part in a gesture, or the stick goes through the face
    if (w && w.long && !fell) for (const q of ['', 'Reach', 'In']) c[(w.s < 0 ? 'left' : 'right') + q] = 0;
    f.set(pose, b.x, GROUND + b.y, b.z, b.face, c, b.seat); f.place.rotation.z = b.tip || 0; f.place.visible = view.hide !== k && u >= book.enters[k];
    if (w) { w.inHand.forEach(o => { o.visible = !fell && view.empty !== k; }); w.air.visible = !!fell; if (fell) { const t0 = fell.t - .34, d = u - t0, a = bodyAt(book, k, t0), v = 7.4, floor = GROUND + .28, y0 = a.chest[1], land = (v + Math.sqrt(v * v + 4 * 11 * (y0 - floor))) / 22, e = Math.min(d, land), q = clamp(d / land); w.air.position.set(a.chest[0] + w.s * 1.3 * e + 1.2 * e * (rnd(k, 5) - .3), Math.max(floor, y0 + v * e - 11 * e * e), a.chest[2] + 1.5 * e); w.air.rotation.set(1.5 * q, 0, w.s * (q * 8.6 + .2)); } }
  });
  S.scene.updateMatrixWorld(true); const v3 = new T3.Vector3(), real = (k, v) => { if (Math.abs(v - u) > 1e-6) return bodyAt(book, k, v); const b = bodies[k]; if (b.real) return b; const root = S.figures[k].actor.root, hand = ['leftHand', 'rightHand'].map((n, i) => { const o = !S.figures[k].pet && root.getObjectByName(n); return o ? o.getWorldPosition(v3).toArray() : b.hand[i]; }); let mouth = b.mouth; if (S.figures[k].pet) { const Z = S.figures[k].sizes; mouth = S.figures[k].actor.head.localToWorld(v3.set(0, -.3 * Z.hs, Z.hd + Z.snout * .8 + .1)).toArray(); } b.real = true; return Object.assign(b, { hand, mouth }); };
  S.things(u, real);
  S.puffs.forEach((m, i) => { const h = hits.filter(h => h.big === 1).pop(), d = h ? u - h.t : 9; m.visible = d < .8; if (d >= .8) return; const a = i / S.puffs.length * TAU + rnd(i, 1), q = 1 - Math.exp(-d * 5), s = (.16 + .3 * rnd(i, 2)) * smooth(d / .06) * smooth((.8 - d) / .5); m.position.set(h.x + Math.cos(a) * (.8 + 2 * q * (.6 + rnd(i, 3) * .6)), GROUND + h.y + .16 + .8 * q * rnd(i, 4), h.z + Math.sin(a) * (.5 + 1.5 * q)); m.scale.setScalar(Math.max(.001, s)); m.rotation.set(i, i * 2 + d * 3, 0); });
  const talk = book.says.filter(l => u >= l.at - .1 && u < l.end), l = talk[talk.length - 1], focus = l && l.punch ? smooth((u - l.at) / .4) * .8 : p.light === 'stage' ? .62 : 0, x = l ? bodies[l.k].x : 0; S.rig.set({ on, focus, x: focus ? x : 0 });
  const cam = S.camera; cam.fov = view.fov; cam.aspect = W / H; cam.near = .3; cam.far = 110; cam.position.set(...view.pos); cam.up.set(0, 1, 0); cam.lookAt(...view.look); if (view.roll) cam.rotateZ(view.roll * RAD); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); cam.projectionMatrix.elements[9] += lift; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  S.rig.soft = Math.max(0, view.soft ? view.dist + view.soft : S.far ? view.dist + S.far - 15 : 0);
  if (S.water !== undefined) { S.rig.mirror[2] = S.water ? S.water + view.dist - 15 : 0; if (!S.water) S.rig.mirror[1] = .42; }                      // where the water of the place begins, from this camera
  const at = project(cam, T3, [view.look[0], 2, view.look[2]], W, H);
  return { image: Light.render(T3, renderer, S.scene, cam, S.rig, { x: at[0], y: at[1], r: W * .62 }), far: 2 * view.dist * Math.tan(view.fov * RAD / 2) * W / H > 6.4, project: v => project(cam, T3, v, W, H), bodies };
}
const h1 = hits => hits.length ? Math.max(...hits.map(h => h.big)) : 0;
/** A family of the film as it goes into a canvas font. */
const family = name => { const s = String(name || 'sans-serif'); return /["',]/.test(s) ? s : `"${s}"`; };
const project = (cam, T3, v, W, H) => { const q = new T3.Vector3(...v).project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H, q.z]; };

// ---------------------------------------------------------------- the words and the marks over the picture
function captions(ctx, f, T, l, u) {
  const k = f.u || 1, face = (f.type && f.type.display) || 'sans-serif', all = l.text.trim().split(/\s+/), room = f.H > f.W ? f.W * .76 : f.W - f.margin.x * 2, box = (s, size) => { ctx.font = `800 ${size}px ${family(face)}, sans-serif`; return ctx.measureText(s).width; };
  ctx.save(); const W = Sketch.wrap(l.text, (s, size) => box(s, size * k) / k, room / k, 330, { max: l.punch ? 112 : 88, min: 44, lead: 1.14 }), size = W.size * k, lh = size * 1.14, y0 = f.H - (f.margin.yb || f.margin.y) - lh * W.lines.length - (f.H > f.W ? f.H * .055 : 0);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; let n = 0; const pace = Math.min(.24, l.need * .7 / all.length);
  W.lines.forEach((s, i) => { let x = f.W / 2 - box(s, size) / 2; for (const word of s.split(' ')) { const d = u - l.at - n * pace, w = box(word + ' ', size); if (d > 0) { const q = 1 + .22 * Math.exp(-d * 16), hot = l.punch && n === all.length - 1; ctx.save(); ctx.globalAlpha = smooth(d / .06) * smooth((l.end - u) / .08); ctx.translate(x + w / 2, y0 + lh * (i + .5)); ctx.scale(q, q); ctx.textAlign = 'center'; ctx.strokeStyle = '#17131c'; ctx.lineWidth = size * .2; ctx.strokeText(word, 0, 0); ctx.fillStyle = hot ? '#ffd23c' : '#ffffff'; ctx.fillText(word, 0, 0); ctx.restore(); } x += w; n++; } });
  const wide = Math.max(...W.lines.map(s => box(s, size))); ctx.restore(); if (f.box) f.box('subtitle', (f.W - wide) / 2, y0, (f.W + wide) / 2, y0 + lh * W.lines.length, l.text);
}
/** A bubble over the speaker: it stands still, and its tail follows the head. */
function bubble(ctx, f, T, l, u, head, room) {
  const k = f.u || 1, o = { face: 'display', wt: 700, track: 0 }, pad = 34 * k, W = Sketch.wrap(l.text, (s, size) => Blocks.measure(ctx, f, s, { ...o, size }), Math.min(room.w * .8, room.w - 2 * pad), 300, { max: l.punch ? 84 : 72 }), w = W.width + pad * 2, h = W.height * k + pad * 1.5;
  const x = clamp(head[0] - w / 2, room.x, room.x + room.w - w), y = clamp(head[1] - h - 70 * k, room.y, f.H * .6), tip = clamp(head[0], x + 60 * k, x + w - 60 * k), a = smooth((u - l.at) / .1) * smooth((l.end - u) / .08), r = 30 * k, below = head[1] > y + h; if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; const g = lerp(.76, 1, 1 - (1 - clamp((u - l.at) / .2)) ** 3); ctx.translate(tip, y + h); ctx.scale(g, g); ctx.translate(-tip, -y - h); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); if (below) { ctx.lineTo(tip + 24 * k, y + h); ctx.lineTo(head[0], Math.min(head[1], y + h + 90 * k)); ctx.lineTo(tip - 24 * k, y + h); } ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  ctx.fillStyle = l.punch ? T.ink : T.card; ctx.fill(); ctx.strokeStyle = T.ink; ctx.lineWidth = 6 * k; ctx.stroke(); const lh = W.size * W.lead * k; W.lines.forEach((s, i) => Blocks.label(ctx, f, 'label', s, x + w / 2, y + pad * .75 + lh * (i + .5), { ...o, size: W.size, align: 'center', color: l.punch ? T.bg : T.ink })); ctx.restore();
}
const OVERLAYS = { none: 'nothing', cctv: 'the security camera: its name, the clock, REC', replay: 'the replay of a sports broadcast: a badge, the way of the head of the one who falls' };
function overlay(ctx, f, p, book, u, t, shot) {
  const k = f.u || 1, x = f.margin.x, y = f.margin.y, ru = /^ru/.test((f.lang || '')) || /[а-яё]/i.test(JSON.stringify([p.acts, p.label])), text = (s, X, Y, size, color, align = 'left') => { ctx.font = `600 ${size * k}px ${family(f.type && f.type.mono)}, monospace`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(12,16,14,.8)'; ctx.lineWidth = size * k * .2; ctx.strokeText(s, X, Y); ctx.fillStyle = color; ctx.fillText(s, X, Y); };
  ctx.save();
  if (p.overlay === 'cctv') {
    ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = 'rgba(128,128,128,.4)'; ctx.fillRect(0, 0, f.W, f.H); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#c3cdc6'; ctx.fillRect(0, 0, f.W, f.H); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(0,0,0,.055)'; for (let i = 0; i < f.H; i += 6 * k) ctx.fillRect(0, i, f.W, 2 * k);
    ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 10 * k; const n = v => String(Math.floor(v)).padStart(2, '0'), s = 47 + Math.max(0, u); const tall = f.H > f.W, name = p.label || (ru ? 'КАМ 03' : 'CAM 03'), time = `13:${n(27 + s / 60)}:${n(s % 60)}:${n((s % 1) * 25)}`;
    // the statement of the film stands at the top left: the camera signs elsewhere
    if (tall) text(`${name}  ${time}`, x, f.H - (f.margin.yb || y) - 16 * k, 32, '#fff'); else { text(name, f.W - x, y + 66 * k, 32, '#fff', 'right'); text(time, f.W - x, y + 108 * k, 32, '#fff', 'right'); } if (t % 1 < .6) { ctx.beginPath(); ctx.fillStyle = '#ff4334'; ctx.arc(f.W - x - 96 * k, y + 18 * k, 11 * k, 0, 7); ctx.fill(); } text('REC', f.W - x, y + 18 * k, 36, '#fff', 'right');
    ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 4 * k; const a = 46 * k, m = x * .5, b = f.H - m, c = m; for (const [X, Y, i, j] of [[m, c, 1, 1], [f.W - m, c, -1, 1], [m, b, 1, -1], [f.W - m, b, -1, -1]]) { ctx.beginPath(); ctx.moveTo(X + a * i, Y); ctx.lineTo(X, Y); ctx.lineTo(X, Y + a * j); ctx.stroke(); }
  }
  if (p.overlay === 'replay') {
    const h = book.hits.find(h => h.t >= (p.from || 0) - .1) || book.hits[0]; if (h && shot.far) { ctx.setLineDash([3 * k, 20 * k]); ctx.lineCap = 'round'; ctx.lineWidth = 11 * k; ctx.strokeStyle = '#ffd23c'; ctx.beginPath(); let on = false; for (let v = Math.max(p.from || 0, h.t - 1.1); v <= Math.min(u, h.t); v += .02) { const q = shot.project(bodyAt(book, h.k, v).head); on ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); on = true; } if (on) ctx.stroke(); ctx.setLineDash([]); }
    const s = p.label || (ru ? 'ПОВТОР' : 'REPLAY'); ctx.font = `800 ${44 * k}px ${family(f.type && f.type.display)}, sans-serif`; const w = ctx.measureText(s).width + 118 * k, H = 76 * k, q = smooth(t / .2); ctx.translate(x - (1 - q) * w, y); ctx.fillStyle = '#e2331f'; ctx.beginPath(); ctx.moveTo(16 * k, 0); ctx.lineTo(w, 0); ctx.lineTo(w - 16 * k, H); ctx.lineTo(0, H); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(s, 34 * k, H * .54); if (t % .8 < .5) { ctx.beginPath(); ctx.arc(w - 46 * k, H / 2, 12 * k, 0, 7); ctx.fill(); }
  }
  ctx.restore();
}

const list = o => Object.entries(o).map(([k, v]) => `${k} (${v.doc || v})`).join(', ');
Blocks.register('scene', {
  claim: 'identity, change, comparison',
  doc: 'Whole characters in a place: they walk, sit, talk, slip and fall on one clock, and every shot films them with a camera of its own, at its own speed. Write the place, the cast and the acts once in "scene" of the spec; a picture adds the camera.',
  params: {
    cast: { type: 'object', required: true, doc: `{ id: design }, one to four: a ready character (${Object.keys(Cast.CAST).join(', ')}: 47-cast.md), a preset of puppets.js or { preset, holds?, ...fields }; a pet (${Object.keys(Pets.PETS).join(', ')}: 49-pets.md). The first one takes the first spot of the staging` },
    acts: { type: 'array', doc: `what happens, in order: [{ who, do?, what?, to?, face?, say?, act?, react?, punch?, look?, cue?: "on" | "off", at?: seconds of the scene, after?: seconds of a pause, with?: true, together with the act before }]. do: ${list(open(MOVES))}; with "what", a thing: ${list(Handling.VERBS)}; a cat or a dog: ${list(open(Pets.MOVES))}; turn (to "face": degrees, "camera" or an id); or a gesture of a sketch (${Object.keys(Sketch.ACTS).join(', ')}). to: an id, [x, z] or a mark (${Object.keys(MARKS).join(', ')}). A ready joke instead of "do": "gag": ${list(Gags.GAGS)} (51-gags.md)` },
    things: { type: 'object', doc: `{ name: thing } or { name: { is: thing, at: who holds it, a top, a mark or [x, z] } }. Only when a place has to be said: a thing named in "what" is there by itself. Things: ${Object.keys(Things.THINGS).join(', ')} (50-things.md)` },
    set: { type: 'string', default: 'plain', doc: `the place: ${Object.keys(SETS).join(', ')} (45-places.md)` },
    staging: { type: 'string', doc: `what they stand at, sit on or ride in, in any place: ${list(STAGINGS)}. Default: what the place is known for (${Object.entries(HOME).map(([k, v]) => k + ' ' + v).join(', ')})` },
    start: { type: 'object', doc: '{ id: a mark, or { x, z, face, pose } }: somebody starts elsewhere, for example "off-left"' },
    camera: { type: 'string | object | array', default: 'auto', doc: `where this shot looks from: a name or { shot, on?: id, from?: id, move?, amount?, az?, el?, roll?, fov?, zoom?, at?, glide? }, or a list of them with "at" (seconds of the shot; glide: seconds of the way, else a cut). shot: ${list(SHOTS)}. move: ${list(CAMERA_MOVES)}` },
    from: { type: 'number', doc: 'the second of the scene at which the shot starts. Default: where the shot before it has stopped' },
    speed: { type: 'number', default: 1, doc: 'how fast the time of the scene goes: .3 is slow motion' },
    freeze: { type: 'object', doc: '{ at: second of the scene, hold: seconds }: the picture stops there' },
    overlay: { type: 'string', default: 'none', doc: list(OVERLAYS) }, label: { type: 'string', doc: 'the words of the overlay' },
    talk: { type: 'string', default: 'captions', doc: 'how the lines are written: captions (big words at the bottom), bubbles (over the speaker), none' },
    sounds: { type: 'boolean', default: true, doc: 'false: a landing makes no sound of its own' }, shake: { type: 'number', default: 1, doc: 'how much a landing shakes the camera' },
    on: { type: 'boolean', default: false, doc: 'the moving part of the place at the start; an act with "cue" changes it, a fall with "cue" at the moment of the landing' },
    light: { type: 'string', default: 'day', doc: `the light: ${Object.keys(Light.MOODS).join(', ')} (44-light.md)` }, finish: { type: 'string', default: 'blocks', doc: `the material: ${Object.keys(Finish.FINISHES).join(', ')}` }, weather: { type: 'string', default: 'none', doc: `in the air: ${Object.keys(WEATHER).join(', ')}` }, sign: { type: 'string', doc: 'the word on the sign of the place' },
  },
  sample: { block: 'scene', cast: { bob: 'guard', ann: 'cashier' }, set: 'supermarket', start: { bob: 'off-left' }, acts: [{ who: 'bob', do: 'walk', to: [-2.6, 2] }, { who: 'bob', do: 'slip', cue: 'on' }, { who: 'ann', say: 'Need a bag?', punch: true }], camera: 'wide' },
  draw(ctx, s, f, p, area) {
    p = { set: 'plain', light: 'day', finish: 'blocks', weather: 'none', overlay: 'none', talk: 'captions', ...p }; const bad = problems(p); if (bad.length) throw new Error('scene: ' + bad[0].message);
    const book = compile(p), t = s.t, u = clock(p, book, t), says = (s.shot && s.shot.says) || [], view = cameraAt(p, book, t, s.dur, u, f.W / f.H, { first: !!says.length, low: says.length }), font = f.type && f.type.display;
    const made = render3d(p, book, s.T, f.W, f.H, u, view, font, says.length ? .13 : f.H > f.W && p.talk === 'captions' && book.says.length ? -.05 : 0);
    ctx.save(); if (p.area && area) { ctx.beginPath(); ctx.rect(area.x, area.y, area.w, area.h); ctx.clip(); } ctx.drawImage(made.image, 0, 0, f.W, f.H); ctx.restore();
    Sketch.veil(ctx, f, s.T, s.shot);
    if (p.overlay !== 'none') overlay(ctx, f, p, book, u, t, made);
    const l = book.says.filter(l => u >= l.at && u < l.end).pop(); if (l && p.talk === 'captions') captions(ctx, f, s.T, l, u); if (l && p.talk === 'bubbles') { const h = made.bodies[l.k].head, q = made.project([h[0], h[1] + 1.5, h[2]]), top = says.length ? f.H * .3 : f.margin.y; bubble(ctx, f, s.T, l, u, q, { x: f.margin.x, y: top, w: f.W - f.margin.x * 2 }); }
  },
});

// ---------------------------------------------------------------- what the linter asks
function problems(p) {
  const out = [], add = (message, fix) => out.push({ message, fix }), one = (what, v, all) => { if (v !== undefined && !all.includes(v)) add(`unknown ${what} "${v}"`, `one of: ${all.join(', ')}`); };
  let ids = null; try { ids = Sketch.castOf(p.cast, [1, 4]).map(c => c.id); } catch (e) { add(`the cast: ${e.message.replace(/^(scene|sketch): /, '')}`, `ready characters: ${Object.keys(Cast.CAST).join(', ')}`); }
  one('set', p.set, Object.keys(SETS)); one('staging', p.staging, Object.keys(STAGINGS)); one('light', p.light, Object.keys(Light.MOODS)); one('finish', p.finish, Object.keys(Finish.FINISHES)); one('weather', p.weather, Object.keys(WEATHER)); one('overlay', p.overlay, Object.keys(OVERLAYS)); one('talk', p.talk, ['captions', 'bubbles', 'none']);
  const seen = ids && [...ids, ...Object.keys(p.things || {}), ...(Array.isArray(p.acts) ? (() => { try { return script(p); } catch { return []; } })() : []).filter(a => a && (a.what || a.carry)).map(a => a.what || a.carry)];
  for (const c of [].concat(p.camera ?? [])) { const o = typeof c === 'string' ? { shot: c } : c || {}; one('camera', o.shot, ['auto', ...Object.keys(SHOTS)]); one('camera move', o.move, Object.keys(CAMERA_MOVES)); if (ids) { one('camera "on"', o.on, seen); one('camera "from"', o.from, ids); } }
  if (p.speed !== undefined && !(p.speed > 0)) add('"speed" must be more than 0', 'slow motion is .3; to stop the picture use "freeze"'); if (p.acts !== undefined && !Array.isArray(p.acts)) add('"acts" must be a list', '[{ "who": "bob", "do": "slip" }]');
  const S = STAGINGS[p.staging || HOME[p.set || 'plain']] || {}, marks = Object.keys({ ...MARKS, ...(S.marks || {}) }), tops = Object.keys(S.tops || {}); let own = []; const castAt = id => ({ pet: Pets.isPet((p.cast || {})[id]) });
  if (p.things !== undefined && (typeof p.things !== 'object' || Array.isArray(p.things))) add('"things" is { name: thing }', '{ "cup": "cup" } or { "cup": { "is": "cup", "at": "table" } }'); else for (const [id, v] of Object.entries(p.things || {})) { const is = typeof v === 'string' ? v : (v || {}).is || id; if (!Things.THINGS[is]) add(`things: there is no "${is}"`, `one of: ${Object.keys(Things.THINGS).join(', ')}`); if (ids && ids.includes(id)) add(`things: "${id}" is the name of a character`, 'give the thing another name'); own.push(id); }
  if (ids && Array.isArray(p.acts)) { try { p = { ...p, acts: script(p) }; } catch (e) { add(e.message, `gags: ${Object.keys(Gags.GAGS).join(', ')}`); return out; } own = [...own, ...p.acts.filter(a => a && (a.what || a.carry)).map(a => a.what || a.carry), ...p.acts.filter(a => a && Things.THINGS[a.to]).map(a => a.to)]; }
  if (ids && Array.isArray(p.acts)) p.acts.forEach((a, i) => {
    const n = `act ${i + 1}`; if (!a || typeof a !== 'object') return add(`${n} is not an object`, '{ "who": "bob", "do": "slip" }'); if (!ids.includes(a.who)) return add(`${n}: "${a.who}" is not in the cast`, `who: ${ids.join(' or ')}`);
    if (a.do === undefined && a.say === undefined && a.cue === undefined && a.look === undefined) add(`${n} does nothing`, 'give it "do", "say", "look" or "cue"');
    const pet = castAt(a.who).pet, verb = isVerb(a.do); if (a.do !== undefined && !verb && !isMove(a.do, castAt(a.who)) && (pet || !gesture(a.do))) add(`${n}: ${pet ? 'a pet does not know how to' : 'unknown "do":'} "${a.do}"`, `one of: ${[...Object.keys(Handling.VERBS).filter(v => !pet || !Handling.PET_CANNOT.includes(v)), ...Object.keys(open(pet ? Pets.MOVES : MOVES)), 'turn', ...(pet ? [] : Object.keys(Sketch.ACTS))].join(', ')}`);
    if (verb) { const V = Handling.VERBS[a.do]; if (pet && Handling.PET_CANNOT.includes(a.do)) add(`${n}: a pet has no hands to "${a.do}"`, 'give, drop, take, snatch, eat, knock, tease'); if (V.to && a.to === undefined) add(`${n}: "${a.do}" needs "to"`, V.to === 'who' ? `somebody: ${ids.filter(x => x !== a.who).join(', ')}` : 'an id, a mark or [x, z]'); if (V.to === 'who' && a.to !== undefined && (!ids.includes(a.to) || a.to === a.who)) add(`${n}: "${a.do}" to "${a.to}": it is somebody else of the cast`, `one of: ${ids.filter(x => x !== a.who).join(', ')}`); }
    for (const k of ['what', 'carry']) if (a[k] !== undefined && !own.filter((v, j) => p.things && p.things[v]).includes(a[k]) && !Things.THINGS[a[k]] && !castAt(a[k]).pet) add(`${n}: there is no thing "${a[k]}"`, `one of: ${Object.keys(Things.THINGS).join(', ')}`); for (const k of ['act', 'react']) if (a[k] !== undefined && !Sketch.actOf(a[k])) add(`${n}: unknown ${k} "${a[k]}"`, `one of: ${Object.keys(Sketch.ACTS).join(', ')}`);
    if ((movesOf(castAt(a.who))[a.do] || {}).travel && a.to === undefined) add(`${n}: "${a.do}" needs "to"`, `an id, [x, z] or a mark: ${marks.join(', ')}`); if (typeof a.to === 'string' && !marks.includes(a.to) && !tops.includes(a.to) && !own.includes(a.to) && !(ids.includes(a.to) && a.to !== a.who)) add(`${n}: nobody knows where "${a.to}" is`, `an id, [x, z]${tops.length ? ', a top (' + tops.join(', ') + ')' : ''} or a mark: ${marks.join(', ')}`);
    if (a.at !== undefined && typeof a.at !== 'number') add(`${n}: "at" is a number: seconds of the scene`, 'or leave it out: the act follows the one before it'); if (a.cue !== undefined && !['on', 'off'].includes(a.cue)) add(`${n}: "cue" is "on" or "off"`, `it moves the place: ${(SETS[p.set] || { moves: 'nothing' }).moves}`);
  });
  const point = (n, v) => { if (Array.isArray(v) && !(v.length === 2 && v.every(Number.isFinite))) add(`${n}: a place is [x, z], two numbers`, 'x from -5 to 5, z grows towards the camera'); };
  if (ids && Array.isArray(p.acts)) p.acts.forEach((a, i) => { if (!a || typeof a !== 'object') return; const n = `act ${i + 1}`; point(n, a.to); for (const k of ['look', 'face']) if (typeof a[k] === 'string' && a[k] !== 'camera' && !ids.includes(a[k]) && !own.includes(a[k]) && !(k === 'look' && marks.includes(a[k]))) add(`${n}: "${k}" is "${a[k]}", and there is nobody of that name`, `"camera" or one of: ${ids.join(', ')}`); });
  if (ids && p.start && typeof p.start === 'object') for (const [id, v] of Object.entries(p.start)) {
    if (!ids.includes(id)) { add(`"start": "${id}" is not in the cast`, `one of: ${ids.join(', ')}`); continue; } if (typeof v === 'string' && !marks.includes(v) && !tops.includes(v)) add(`"start" of ${id}: no mark "${v}"`, `one of: ${[...tops, ...marks].join(', ')}`);
    if (v && typeof v === 'object') { point(`"start" of ${id}`, v); if (v.pose !== undefined && !movesOf(castAt(id))[v.pose]) add(`"start" of ${id}: unknown pose "${v.pose}"`, `one of: ${Object.keys(MOVES).filter(k => !MOVES[k].travel).join(', ')}`); }
  }
  [].concat(p.camera ?? []).forEach((c, i, all) => { if (!c || typeof c !== 'object') return; for (const k of ['amount', 'az', 'el', 'roll', 'fov', 'zoom', 'at', 'glide']) if (c[k] !== undefined && typeof c[k] !== 'number') add(`camera "${k}" is a number`, k === 'amount' ? '1 is the usual strength of the move, .5 is half of it' : 'degrees, or seconds of the shot for "at" and "glide"'); if (i && !((c.at || 0) > ((all[i - 1] || {}).at || 0))) add('the cameras of a shot follow one another: every next "at" is later', '[{ "shot": "wide" }, { "shot": "close", "at": 1.5 }]'); });
  if (p.freeze !== undefined && !(p.freeze && typeof p.freeze.at === 'number')) add('"freeze" is { "at": second of the scene, "hold": seconds }', '"freeze": { "at": 2.4, "hold": 1 }'); if (p.from !== undefined && !(p.from >= 0)) add('"from" is a second of the scene, 0 or later', 'leave it out: the shot goes on from the one before it');
  if (!out.length) try { compile(p); } catch (e) { add(e.message.replace(/^scene: /, ''), ''); }
  return out;
}
/** shots: [{ id, pictures }] with "from" filled in; durs: seconds or null. -> [{ level, rule, shot?, message, fix }] */
function review(shots, durs = null) {
  const out = [], put = (level, rule, shot, message, fix) => out.push({ level, rule, shot, message, fix }), windows = []; let book = null;
  shots.forEach((s, i) => s.pictures.forEach(p => { const bad = problems(p); bad.forEach(b => put('error', 'scene', s.id, b.message, b.fix)); if (bad.length) return; book = compile(p); if (durs) windows.push({ id: s.id, a: clock(p, book, 0), b: clock(p, book, durs[i]), speed: p.speed ?? 1, book }); }));
  if (book) for (const l of book.says) if (!/TODO/.test(l.say)) {
    if (l.words.length > 10) put('error', 'scene-line', null, `the line has ${l.words.length} words (at most 10): "${l.say}"`, 'cut it, or give half of it to another');
    if (durs) { const seen = windows.filter(w => w.book === book && w.speed >= .8), up = seen.reduce((m, w) => m + Math.max(0, Math.min(w.b, l.end) - Math.max(w.a, l.at)), 0); if (up < l.need - .05) put(up ? 'error' : 'warn', 'scene-read', (seen.find(w => w.b > l.at) || {}).id, up ? `"${l.say}" is up for ${up.toFixed(1)} s and takes ${l.need.toFixed(1)} s to read` : `no shot shows the line "${l.say}" (second ${l.at.toFixed(1)} of the scene)`, `the shots show the seconds ${seen.map(w => `${w.a.toFixed(1)}-${w.b.toFixed(1)} (${w.id})`).join(', ')}: make a shot longer or move "from"`); }
  }
  if (book && durs) for (const h of book.hits) if (h.big === 1 && !windows.some(w => w.a <= h.t - .4 && w.b >= h.t + .3)) put('warn', 'scene-fall', null, `no shot shows the fall at second ${h.t.toFixed(1)} of the scene whole`, 'a fall needs its start and its landing in one shot');
  return out;
}
/** Where the sounds of the scene are in a shot: [{ at: seconds of the shot, kind, gain }]. */
function sounds(p, dur) {
  const book = compile({ set: 'plain', ...p }), out = []; for (const h of book.hits) for (let t = 0, was = clock(p, book, 0); t < dur; t += 1 / 60) { const u = clock(p, book, t + 1 / 60); if (was < h.t && u >= h.t) { out.push({ at: +t.toFixed(3), kind: 'impact', gain: .42 * h.big }); if (h.big === 1 && t > .5) out.push({ at: +(t - .42 / (p.speed ?? 1)).toFixed(3), kind: 'whoosh', gain: .14, dur: .45 }); break; } was = u; }
  // what things and animals sound like. In slow motion only the loud ones are heard
  const speed = p.speed ?? 1; for (const n of book.noises) for (let t = 0, was = clock(p, book, 0); t < dur; t += 1 / 60) { const u = clock(p, book, t + 1 / 60); if (was < n.t && u >= n.t) { if (speed > .6 || ['crash', 'splat', 'bonk', 'meow', 'bark'].includes(n.kind)) out.push({ at: +t.toFixed(3), kind: n.kind, gain: n.gain, ...(n.pitch ? { pitch: n.pitch } : {}), ...(n.dur ? { dur: n.dur } : {}) }); break; } was = u; }
  return out.filter(e => e.at >= 0);
}
return { moves: pet => open(pet ? Pets.MOVES : MOVES), compile, clock, controlsAt, bodyAt, cameraAt, onAt, problems, review, sounds, SHOTS, CAMERA_MOVES, OVERLAYS };
});
