// The teardown block: an exploded view of an object as data, for the short factory (40-teardown.md). The parts sit on one vertical axis. The object
// comes apart along it, each part is named in turn with a leader that touches it, and it closes again. Registers `teardown` into Blocks.
// With a "light" the same parts are solid things in a scene (teardown-3d.js, 44-light.md).
// needs: three-classic.js, vendor/three-0.160.1/three.min.js, light.js, teardown-3d.js
// Loads in plain Node without a DOM; there the module also exports the pure parts: plan, pose, spans, callTimes, SHAPES.
// Anatomy.stack and Anatomy.camera (24-anatomy.md) keep every section clear of the others along the axis at all times,
// so a battery cannot start inside a case; here a part may start inside a host. runtime/test/teardown.test.mjs checks the path with Anatomy.intersections.
//
//   plan(parts)            validates the parts and lays out the closed and the open object, in model units, z up. Throws with the id of a bad part
//   pose(plan, progress)   0 closed .. 1 open -> [{ id, z, ... }] in the order of the list (top to bottom)
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./blocks.js'), require('./light.js'), require('./teardown-3d.js')); else root.Teardown = factory(root.Blocks, root.Light, root.Teardown3D);
})(typeof self !== 'undefined' ? self : this, function (Blocks, Light, Solid) {
'use strict';
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, p) => a + (b - a) * p;
const seg = (t, a, b) => b > a ? clamp((t - a) / (b - a)) : (t >= a ? 1 : 0);
const inOut = p => p < .5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
const outCubic = p => 1 - (1 - p) ** 3;
const num = v => typeof v === 'number' && Number.isFinite(v);

// ---------------------------------------------------------------- the shapes. d: diameter (or width), h: height along the axis
const SHAPES = {
  disc: { tone: 'card', doc: 'a solid round slab: a coin cell, a lid, a wheel' },
  ring: { tone: 'muted', bore: .7, doc: 'a short band with a hole: a washer, a bezel, a gasket' },
  tube: { tone: 'card', bore: .82, doc: 'a hollow body; other parts can start inside it' },
  cap: { tone: 'muted', bore: .8, doc: 'a cylinder with a rounded top; round 0..1 (1: a dome); flip: a cup, rounded below and open above' },
  cone: { tone: 'card', bore: .86, doc: 'd at the top, d2 at the bottom, hollow: a reflector, a funnel, a flared head' },
  lens: { tone: 'glass', doc: 'a glass disc with a bulging face' },
  plate: { tone: 'muted', doc: 'a thin rectangular slab, d by d2: a circuit board, a cover' },
  box: { tone: 'card', doc: 'a rectangular block, d by d2: a motor, a 9 V battery, a charger' },
  spring: { tone: 'ink', doc: 'a wire coil; coils: the number of turns' },
  screw: { tone: 'muted', doc: 'a head and a threaded shaft, point down' },
  cell: { tone: 'ink', doc: 'a round battery with a contact on top' },
};
const TONES = ['card', 'muted', 'ink', 'glass'];
const HOLLOW = new Set(['ring', 'tube', 'cone']);
const isHollow = q => HOLLOW.has(q.shape) || (q.shape === 'cap' && q.flip);
// the outer radius of a part at a height: f = 0 the bottom, 1 the top
function radiusAt(q, f) {
  if (q.shape === 'cone') return lerp(q.d2, q.d, f) / 2;
  if (q.shape === 'box' || q.shape === 'plate') return Math.hypot(q.d, q.d2) / 2;
  if (q.shape === 'screw') return f > .8 ? q.d / 2 : q.d * .24;
  return q.d / 2;
}
const maxRadius = q => Math.max(radiusAt(q, 0), radiusAt(q, 1));

const WIDER = 1.25;                                   // the part being named is at most this much wider than the widest part
function plan(parts) {
  if (!Array.isArray(parts) || parts.length < 2) throw new Error('teardown: "parts" needs at least two parts, listed from the top to the bottom');
  const byId = new Map(), bad = (q, why) => { throw new Error(`teardown: part "${(q && q.id) ?? '?'}": ${why}`); };
  const items = parts.map((raw, i) => {
    if (!raw || typeof raw.id !== 'string' || !raw.id) throw new Error(`teardown: part #${i} has no "id"`);
    if (byId.has(raw.id)) bad(raw, 'the id is used twice');
    const S = Object.hasOwn(SHAPES, raw.shape) ? SHAPES[raw.shape] : bad(raw, `unknown shape ${JSON.stringify(raw.shape)}; one of ${Object.keys(SHAPES).join(', ')}`);
    const q = { ...raw, i, tone: raw.tone ?? S.tone, d2: raw.d2 ?? (raw.shape === 'cone' ? raw.d * .5 : raw.d), bore: raw.bore ?? S.bore ?? 0 };
    if (![q.d, q.d2, q.h].every(v => num(v) && v > 0)) bad(q, '"d" (width) and "h" (height) must be positive numbers');
    if (!TONES.includes(q.tone)) bad(q, `unknown tone ${JSON.stringify(q.tone)}; one of ${TONES.join(', ')} (the accent belongs to the part being named)`);
    if (q.mat !== undefined && !Object.hasOwn(Light.MATERIALS, q.mat)) bad(q, `unknown material ${JSON.stringify(q.mat)}; one of ${Object.keys(Light.MATERIALS).join(', ')}`);
    if (isHollow(q) && !(num(q.bore) && q.bore > 0 && q.bore < 1)) bad(q, '"bore" is the hole as a share of the diameter, between 0 and 1');
    byId.set(q.id, q);
    return q;
  });
  // ---- the closed object: the parts with no host are stacked, the others start inside their host, at the end they leave from
  const outside = items.filter(q => q.inside === undefined);
  if (!outside.length) throw new Error('teardown: every part is inside another one');
  let z = 0;
  for (const q of [...outside].reverse()) { q.rest = z + q.h / 2; z += q.h; }
  for (const q of items) if (q.inside !== undefined) {
    const host = byId.get(q.inside);
    if (!host) bad(q, `it is inside "${q.inside}", which is not a part`);
    if (host.inside !== undefined) bad(q, `its host "${host.id}" is itself inside a part; name the outer one`);
    if (!isHollow(host)) bad(q, `its host "${host.id}" is a ${host.shape}, which is not hollow (use a tube, a ring, a cone or a cap with flip)`);
    if (host.shape === 'cap' && q.i > host.i) bad(q, `"${host.id}" is open at the top only: list the part above it`);
  }
  for (const host of outside) {
    const above = items.filter(q => q.inside === host.id && q.i < host.i), below = items.filter(q => q.inside === host.id && q.i > host.i).reverse();
    const need = [...above, ...below].reduce((a, q) => a + q.h, 0);
    if (need > host.h + 1e-9) bad(host, `the parts inside it are ${+need.toFixed(2)} high together and it is ${host.h}`);
    let top = host.rest + host.h / 2, bottom = host.rest - host.h / 2;
    for (const q of above) { q.rest = top - q.h / 2; top -= q.h; }
    for (const q of below) { q.rest = bottom + q.h / 2; bottom += q.h; }
    for (const q of [...above, ...below]) for (const f of [0, 1]) {
      const at = (q.rest - q.h / 2 + q.h * f - (host.rest - host.h / 2)) / host.h, room = radiusAt(host, at) * host.bore;
      if (radiusAt(q, f) > room + 1e-9) bad(q, `it is ${+(radiusAt(q, f) * 2).toFixed(2)} wide and the hole of "${host.id}" is ${+(room * 2).toFixed(2)} there`);
    }
  }
  // ---- the open object: every part clear of the next one; the gap grows with the parts, so that an upper part never covers the face of the lower one
  const total = items.reduce((a, q) => a + q.h, 0), base = total * .035;
  z = 0;
  for (let i = items.length - 1; i >= 0; i--) {
    const q = items[i]; q.open = z + q.h / 2; z += q.h;
    if (i) z += base + .3 * Math.max(maxRadius(q), maxRadius(items[i - 1]));
  }
  // ---- who stays: the host-less part nearest the middle. The outermost parts leave first, so no part catches up with its neighbour
  const mid = z / 2, pin = outside.reduce((a, q) => Math.abs(q.open - mid) < Math.abs(a.open - mid) ? q : a);
  const n = Math.max(pin.i, items.length - 1 - pin.i, 1), move = q => q.open - pin.open + pin.rest - q.rest;
  for (const q of items) { q.travel = move(q); q.start = q === pin ? 0 : .5 * (q.i < pin.i ? q.i : items.length - 1 - q.i) / n; }
  // ---- the part being named grows. Every part spends the same extra height, so the object as a whole keeps its scale from one name to the next
  const width = 2 * Math.max(...items.map(maxRadius)), extra = total * .13;
  for (const q of items) { q.room = q.h + .6 * maxRadius(q); q.grow = clamp(Math.min(1 + extra / q.room, WIDER * width / (2 * maxRadius(q))), 1, 1.9); }
  return { items, byId, pin: pin.id, width, extra };
}
function pose(P, progress) {
  return P.items.map(q => ({ ...q, z: q.rest + q.travel * inOut(seg(progress, q.start, q.start + .5)) }));
}
// makes room around the parts that grow: grown = { id: 0..1 }. Only for the open object
function swell(P, posed, grown) {
  let up = 0; const out = [];
  for (let i = posed.length - 1; i >= 0; i--) {
    const q = posed[i], m = lerp(1, q.grow, grown.get(q.id) || 0), e = q.room * (m - 1);
    out[i] = { ...q, z: q.z + up + e / 2, m }; up += e;
  }
  return out;
}
const spans = posed => ({ top: Math.max(...posed.map(q => q.z + q.h / 2)), bottom: Math.min(...posed.map(q => q.z - q.h / 2)) });

// when each part is named: [{ part, at }] in the order of time. No `calls`: every named part from the top down, after the object is open
function callTimes(P, p, openAt, dur) {
  const named = P.items.filter(q => q.name);
  let calls;
  if (Array.isArray(p.calls)) calls = p.calls.map((c, k) => {
    const o = typeof c === 'string' ? { part: c } : c, q = o && P.byId.get(o.part);
    if (!q) throw new Error(`teardown: calls[${k}] names the part ${JSON.stringify(o && o.part)}, which is not in "parts"`);
    if (!q.name) throw new Error(`teardown: calls[${k}]: the part "${q.id}" has no "name" to write`);
    return { part: q.id, at: o.at };
  });
  else calls = openAt === null ? [] : named.map(q => ({ part: q.id }));
  return calls.map((c, k) => ({ ...c, at: num(c.at) ? c.at : (openAt ?? 0) + dur + .2 + k * 1.8 })).sort((a, b) => a.at - b.at);
}

// ---------------------------------------------------------------- colours: mixes of the theme's tokens
function rgb(c) {
  if (typeof c !== 'string' || c[0] !== '#') return null;
  let h = c.slice(1); if (h.length === 3) h = [...h].map(x => x + x).join('');
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
}
function mix(a, b, p) {
  const A = rgb(a), B = rgb(b); if (!A || !B) return p < .5 ? a : b;
  return '#' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(p))).toString(16).padStart(2, '0')).join('');
}
const lum = c => { const q = rgb(c); return q ? (.2126 * q[0] + .7152 * q[1] + .0722 * q[2]) / 255 : .5; };
function palette(T, tone, accent, cur, recede) {
  const dark = lum(T.bg) < lum(T.ink), light = dark ? T.ink : T.card, shade = dark ? T.bg : T.ink;
  let base = tone === 'ink' ? mix(T.card, T.ink, dark ? .62 : .74) : tone === 'muted' ? mix(T.card, T.muted, .62) : tone === 'glass' ? mix(T.card, T.ink, .12) : mix(T.card, T.ink, dark ? .16 : .05);
  base = mix(base, accent, cur);
  const far = c => mix(c, T.bg, (dark ? .4 : .5) * recede), line = Math.abs(lum(base) - lum(T.ink)) < .2 ? mix(T.ink, T.bg, dark ? .85 : .0) : T.ink;
  return { base: far(base), hi: far(mix(base, light, dark ? .22 : .5)), lo: far(mix(base, shade, dark ? .4 : .26)), face: far(mix(base, light, dark ? .12 : .3)), bore: far(mix(base, shade, dark ? .72 : .58)),
    line: far(line), detail: far(mix(base, line, .55)), glass: tone === 'glass' };
}

// ---------------------------------------------------------------- drawing: a part between yT (its top) and yB (its bottom) on the axis x = 0, in pixels
// k: how far the round faces open (the view from slightly above); a: the turn of the object around its axis
const HALF = Math.PI;
function wall(ctx, r1, r2, yT, yB, k) {             // the visible outside of a cylinder or a cone, without its top face
  ctx.beginPath(); ctx.moveTo(-r1, yT); ctx.lineTo(-r2, yB); ctx.ellipse(0, yB, r2, r2 * k, 0, HALF, 0, true); ctx.lineTo(r1, yT); ctx.ellipse(0, yT, r1, r1 * k, 0, 0, HALF); ctx.closePath();
}
function shaded(ctx, C, r, y0, y1, path) {          // fills the path with the base, a lit band on the left and a shadow on the right, then outlines it
  path(); ctx.fillStyle = C.base; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = C.lo; ctx.fillRect(r * .42, y0, r, y1 - y0);
  ctx.fillStyle = C.hi; ctx.fillRect(-r * .72, y0, r * .26, y1 - y0);
  ctx.restore();
}
const outline = (ctx, C, lw, path) => { path(); ctx.strokeStyle = C.line; ctx.lineWidth = lw; ctx.stroke(); };
const oval = (ctx, r, y, k) => { ctx.beginPath(); ctx.ellipse(0, y, r, r * k, 0, 0, TAU); };
function grip(ctx, q, C, r1, r2, yT, yB, k, a, lw) {  // ribs along the wall; they turn with the object
  const n = q.grip === true ? 28 : Math.max(4, Math.round(q.grip)), m = (yB - yT) * .16;
  ctx.strokeStyle = C.detail; ctx.lineWidth = lw * .8; ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const f = a + i / n * TAU, c = Math.cos(f); if (c < .06) continue;
    ctx.moveTo(lerp(r1, r2, .16) * Math.sin(f), yT + m + r1 * k * c); ctx.lineTo(lerp(r1, r2, .84) * Math.sin(f), yB - m + r2 * k * c);
  }
  ctx.stroke();
}
function button(ctx, C, r1, r2, yT, yB, k, a, lw) {   // a switch on the wall, a little to the left of the viewer at rest
  const f = a - .35, c = Math.cos(f); if (c < .15) return;
  const r = lerp(r1, r2, .35), x = r * Math.sin(f), y = lerp(yT, yB, .35) + r * k * c, w = r * .3 * c, h = Math.min((yB - yT) * .17, r * .5);
  ctx.beginPath(); ctx.roundRect(x - w, y - h, w * 2, h * 2, Math.min(w, h) * .8); ctx.fillStyle = C.lo; ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = lw; ctx.stroke();
  ctx.beginPath(); ctx.roundRect(x - w * .5, y - h * .6, w, h * 1.2, Math.min(w, h) * .4); ctx.fillStyle = C.face; ctx.fill();
}
// the front of a hollow part closes over what is inside it; the back is drawn before
function hollow(ctx, q, C, g, lw, phase) {
  const { r1, r2, yT, yB, k, a } = g, hole = r1 * q.bore, rim = () => { oval(ctx, r1, yT, k); ctx.moveTo(hole, yT); ctx.ellipse(0, yT, hole, hole * k, 0, TAU, 0, true); };
  const face = () => { rim(); ctx.fillStyle = C.face; ctx.fill('evenodd'); ctx.strokeStyle = C.line; ctx.lineWidth = lw; ctx.stroke(); };
  if (phase !== 'front') {
    oval(ctx, hole, yT, k); ctx.fillStyle = C.bore; ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = C.lo; ctx.beginPath(); ctx.ellipse(0, yT + hole * k * .55, hole, hole * k, 0, 0, TAU); ctx.fill(); ctx.restore();
    face();
  }
  if (phase !== 'back') {
    const cup = q.shape === 'cap', rb = cup ? r2 * (1 - .45 * (q.round ?? .4)) : r2, rs = cup ? Math.min((yB - yT) * .7, r2 * (q.round ?? .4) * .8) : 0;
    const path = cup
      ? () => { ctx.beginPath(); ctx.moveTo(-r1, yT); ctx.lineTo(-r1, yB - rs); ctx.quadraticCurveTo(-r1, yB + rb * k * .3, -rb, yB + rb * k * .35); ctx.quadraticCurveTo(0, yB + rb * k * 1.5, rb, yB + rb * k * .35); ctx.quadraticCurveTo(r1, yB + rb * k * .3, r1, yB - rs); ctx.lineTo(r1, yT); ctx.ellipse(0, yT, r1, r1 * k, 0, 0, HALF); ctx.closePath(); }
      : () => wall(ctx, r1, r2, yT, yB, k);
    shaded(ctx, C, Math.max(r1, r2), yT - r1, yB + r1, path);
    if (q.grip) grip(ctx, q, C, r1, r2, yT, cup ? yB - rs * .6 : yB, k, a, lw);
    if (q.button) button(ctx, C, r1, r2, yT, yB, k, a, lw);
    outline(ctx, C, lw, path);
    ctx.save(); ctx.beginPath(); ctx.rect(-r1 - lw, yT, 2 * r1 + 2 * lw, r1 * k + lw); ctx.clip(); face(); ctx.restore();   // the near half of the rim
  }
}
function block3(ctx, q, C, g, lw) {                  // box and plate: a rectangle turned around the axis, its near sides, its top
  const { yT, yB, k, a, S } = g, w = q.d * S / 2, d = q.d2 * S / 2, f = .5 - a, c = Math.cos(f), s = Math.sin(f);   // it turns the way the ribs do
  const P = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, y]) => [x * c - y * s, (x * s + y * c) * k]);
  for (let i = 0; i < 4; i++) {
    const A = P[i], B = P[(i + 1) % 4]; if (A[0] <= B[0]) continue;            // a side that faces away
    ctx.beginPath(); ctx.moveTo(A[0], yT + A[1]); ctx.lineTo(B[0], yT + B[1]); ctx.lineTo(B[0], yB + B[1]); ctx.lineTo(A[0], yB + A[1]); ctx.closePath();
    ctx.fillStyle = (A[0] + B[0]) / 2 > 0 ? C.lo : C.base; ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = lw; ctx.stroke();
  }
  ctx.beginPath(); P.forEach(([x, y], i) => i ? ctx.lineTo(x, yT + y) : ctx.moveTo(x, yT + y)); ctx.closePath(); ctx.fillStyle = C.face; ctx.fill(); ctx.stroke();
}
function coil(ctx, q, C, g, lw) {
  const { r1, yT, yB, k } = g, n = Math.max(2, Math.round(q.coils ?? 5)), wire = clamp((yB - yT) / n * .34, lw * 1.6, r1 * .3), r = r1 - wire / 2, top = yT + wire / 2, bot = yB - wire / 2;
  const turn = (front) => {
    for (const [w, col] of [[wire + lw * 1.4, C.line], [Math.max(1, wire - lw * .6), front ? C.base : C.lo]]) {
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
      for (let j = 0; j < n; j++) for (let i = 0; i <= 14; i++) {
        const f = (front ? 0 : HALF) + i / 14 * HALF, y = lerp(top, bot, (j + f / TAU) / n) + r * k * Math.sin(f), x = r * Math.cos(f); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
  };
  turn(false); turn(true);
}
function solid(ctx, q, C, g, lw) {
  const { r1, r2, yT, yB, k, a } = g, h = yB - yT;
  const cyl = (ra, rb, y0, y1, CC = C, top = true) => {
    const p = () => wall(ctx, ra, rb, y0, y1, k); shaded(ctx, CC, Math.max(ra, rb), y0 - ra, y1 + rb, p);
    if (q.grip && CC === C && top) grip(ctx, q, C, ra, rb, y0, y1, k, a, lw);
    outline(ctx, CC, lw, p);
    if (top) { oval(ctx, ra, y0, k); ctx.fillStyle = CC.face; ctx.fill(); ctx.strokeStyle = CC.line; ctx.lineWidth = lw; ctx.stroke(); }
  };
  if (q.shape === 'cap') {
    const ro = clamp(q.round ?? .4), rt = r1 * (1 - ro), hs = Math.min(h * .9, r1 * ro * .9), ys = yT + hs, yE = yT - rt * k * .75 - ro * hs * .06, yC = lerp(yT - rt * k * .4, yE, ro);
    const p = () => {
      ctx.beginPath(); ctx.moveTo(-r1, ys); ctx.lineTo(-r1, yB); ctx.ellipse(0, yB, r1, r1 * k, 0, HALF, 0, true); ctx.lineTo(r1, ys);
      ctx.bezierCurveTo(r1, lerp(ys, yT, .6), lerp(r1, rt, .45), yC, rt * .8, yE);
      ctx.quadraticCurveTo(0, yE - rt * k * .45, -rt * .8, yE);
      ctx.bezierCurveTo(-lerp(r1, rt, .45), yC, -r1, lerp(ys, yT, .6), -r1, ys); ctx.closePath();
    };
    shaded(ctx, C, r1, yT - r1, yB + r1, p); if (q.grip) grip(ctx, q, C, r1, r1, ys, yB, k, a, lw); outline(ctx, C, lw, p);
    ctx.beginPath(); ctx.ellipse(0, ys, r1, r1 * k, 0, .12, HALF - .12); ctx.strokeStyle = C.detail; ctx.lineWidth = lw * .7; ctx.stroke();
  } else if (q.shape === 'lens') {
    const rimT = yT + h * .4, bulge = h * .4 + r1 * k * .35, p = () => { ctx.beginPath(); ctx.moveTo(-r1, rimT); ctx.lineTo(-r1, yB); ctx.ellipse(0, yB, r1, r1 * k, 0, HALF, 0, true); ctx.lineTo(r1, rimT); ctx.bezierCurveTo(r1, rimT - r1 * k - bulge, -r1, rimT - r1 * k - bulge, -r1, rimT); ctx.closePath(); };
    ctx.save(); ctx.globalAlpha *= .8; p(); ctx.fillStyle = C.base; ctx.fill(); ctx.restore();
    outline(ctx, C, lw, p);
    ctx.beginPath(); ctx.ellipse(0, rimT, r1, r1 * k, 0, 0, HALF); ctx.strokeStyle = C.line; ctx.lineWidth = lw * .8; ctx.stroke();
    ctx.strokeStyle = C.detail; ctx.lineWidth = lw * 1.3; ctx.beginPath();                               // two glints: it is glass
    for (const [x, l] of [[-.42, .3], [-.2, .42]]) { ctx.moveTo(r1 * (x - l * .3), rimT + r1 * k * l); ctx.lineTo(r1 * (x + l * .3), rimT - r1 * k * l); } ctx.stroke();
  } else if (q.shape === 'screw') {
    const yH = yT + h * .2, rs = r1 * .48, tip = yB - h * .14, p = () => { ctx.beginPath(); ctx.moveTo(-rs, yT); ctx.lineTo(-rs, tip); ctx.lineTo(0, yB + rs * k); ctx.lineTo(rs, tip); ctx.lineTo(rs, yT); ctx.closePath(); };
    shaded(ctx, C, rs, yT, yB + rs, p);
    const n = Math.max(4, Math.round((tip - yH) / (rs * .5))); ctx.strokeStyle = C.line; ctx.lineWidth = lw * .8; ctx.beginPath();
    for (let i = 1; i < n; i++) { const y = lerp(yH, tip, i / n); ctx.moveTo(-rs * 1.14, y - rs * .12); ctx.quadraticCurveTo(0, y + rs * k * 1.6, rs * 1.14, y + rs * .2); } ctx.stroke();
    outline(ctx, C, lw, p); cyl(r1, r1 * .82, yT, yH);
    const c = Math.cos(a + .6) * r1 * .62, s = Math.sin(a + .6) * r1 * .62 * k; ctx.beginPath(); ctx.moveTo(-c, yT - s); ctx.lineTo(c, yT + s); ctx.strokeStyle = C.line; ctx.lineWidth = Math.max(lw * 1.6, r1 * .12); ctx.stroke();
  } else if (q.shape === 'cell') {
    const nub = Math.min(h * .07, r1 * .3), y0 = yT + nub, band = y0 + (yB - y0) * .24;
    cyl(r1, r1, y0, yB);
    const p = () => wall(ctx, r1, r1, y0, band, k), light = { ...C, base: C.face, hi: C.hi, lo: C.base };
    shaded(ctx, light, r1, y0 - r1, band + r1, p); outline(ctx, C, lw, p);
    oval(ctx, r1, y0, k); ctx.fillStyle = C.face; ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = lw; ctx.stroke();
    const m = r1 * .2, my = lerp(band, yB, .42) + r1 * k; ctx.strokeStyle = C.hi; ctx.lineWidth = Math.max(lw * 1.5, r1 * .09); ctx.beginPath(); ctx.moveTo(-m, my); ctx.lineTo(m, my); ctx.moveTo(0, my - m); ctx.lineTo(0, my + m); ctx.stroke();
    cyl(r1 * .34, r1 * .34, yT, y0, { ...C, base: C.face });
  } else cyl(r1, r2, yT, yB);
}
function drawPart(ctx, q, C, g, lw, phase = 'all') {
  if (isHollow(q)) hollow(ctx, q, C, g, lw, phase);
  else if (phase === 'front') return;
  else if (q.shape === 'box' || q.shape === 'plate') block3(ctx, q, C, g, lw);
  else if (q.shape === 'spring') coil(ctx, q, C, g, lw);
  else solid(ctx, q, C, g, lw);
}
// a point of the part's own surface for the leader, on its left (-1) or right (1) side
function touch(q, g, side) {
  const { yT, yB, k, a, S } = g;
  if (q.shape === 'spring') { const n = Math.max(2, Math.round(q.coils ?? 5)), m = Math.floor(n / 2) + (side < 0 ? .5 : 0); return [side * g.r1 * .94, lerp(yT, yB, clamp(m / n, .1, .9))]; }
  if (q.shape === 'box' || q.shape === 'plate') { const f = a - .5; return [side * (q.d * S / 2 * Math.abs(Math.cos(f)) + q.d2 * S / 2 * Math.abs(Math.sin(f))) * .8, (yT + yB) / 2 + (side > 0 ? 0 : .1) * q.d * S * k]; }
  const f = q.shape === 'screw' ? .9 : .5, r = radiusAt(q, f) * S;
  return [side * r * .88, lerp(yB, yT, f) + r * k * .47];
}

function wrap(ctx, f, text, size, width, maxLines) {
  for (let sz = size; ; sz -= 2) {
    const lines = []; let cur = '';
    for (const w of String(text).split(/\s+/).filter(Boolean)) { const next = cur ? cur + ' ' + w : w; if (cur && Blocks.measure(ctx, f, next, { size: sz, track: .02 }) > width) { lines.push(cur); cur = w; } else cur = next; }
    if (cur) lines.push(cur);
    if ((lines.length <= maxLines && lines.every(l => Blocks.measure(ctx, f, l, { size: sz, track: .02 }) <= width)) || sz <= 22) return { lines: lines.slice(0, maxLines), size: sz };
  }
}

const plans = new WeakMap();                          // the parts of a picture do not change between frames
let veil = null;
Blocks.register('teardown', {
  claim: 'structure, mechanism, identity',
  doc: 'An object as parts on one vertical axis, listed from the top to the bottom. It stands closed, comes apart along the axis (the outer parts first), and every part is named in turn: its label has a leader that touches it, it grows and is the only one in the accent color, the others fade back. It holds, or closes again. 4 to 9 named parts.',
  params: {
    parts: { type: 'array', required: true, doc: `[{ id, shape, d, h, name?, job?, tone?, inside?, d2?, bore?, round?, flip?, grip?, button?, coils? }] from the top to the bottom. shape: ${Object.keys(SHAPES).join(' | ')}; d, h: width and height in any one unit; name: the label; job: what it does, a few words; tone: ${TONES.join(' | ')}; inside: the id of the hollow part it starts in; mat: with a light, what it is made of: ${Object.keys(Light.MATERIALS).join(' | ')} (default: by its shape and tone)` },
    real: { type: 'seconds', doc: 'until then the object is a drawing, then a line of light goes up it and the parts under the line are solid, in the light of "light" (default day). It takes 1.3 s' },
    light: { type: 'string', doc: `solid parts in a lit scene instead of the drawing: ${Object.keys(Light.MOODS).join(', ')} (44-light.md). Without it the object is drawn with lines` },
    calls: { type: 'array', doc: '[{ part: id, at: seconds }] when each part is named, in any order (default: every named part from the top down, 1.8 s apart, after the object is open); []: no labels' },
    open: { type: 'seconds', doc: 'when the object starts to come apart (default: at); false: it stays closed; a negative number: it is already open at the first frame' },
    close: { type: 'seconds', doc: 'when it starts to close again; the labels leave first (default: it stays open)' },
    dur: { type: 'seconds', default: 1.8, doc: 'how long the opening takes, and the closing' },
  },
  sample: { block: 'teardown', open: .3, dur: 1.4, calls: [{ part: 'lid', at: 2 }, { part: 'cell', at: 3.2 }, { part: 'spring', at: 4.4 }, { part: 'case', at: 5.6 }], parts: [
    { id: 'lid', shape: 'cap', d: 44, h: 14, name: 'LID', job: 'keeps the dust out', grip: true },
    { id: 'cell', shape: 'cell', d: 26, h: 34, inside: 'case', name: 'BATTERY', job: 'stores the energy' },
    { id: 'spring', shape: 'spring', d: 22, h: 12, inside: 'case', name: 'SPRING', job: 'holds the contact' },
    { id: 'case', shape: 'tube', d: 40, h: 52, name: 'CASE', job: 'holds it together' },
    { id: 'foot', shape: 'ring', d: 44, h: 6 }] },
  draw(ctx, s, f, p, area) {
    const T = s.T, u = f.u || 1, t = s.t, dur = Math.max(.1, p.dur), accent = p.tone === 'ok' ? T.ok : p.tone === 'ink' ? T.ink : T.accent;
    let P = plans.get(p.parts); if (!P) plans.set(p.parts, P = plan(p.parts));
    const openAt = p.open === false ? null : num(p.open) ? p.open : p.at, closeAt = num(p.close) ? p.close : Infinity;
    const calls = callTimes(P, p, openAt, dur);
    // ---- the state at this time: how open, which part is named
    const already = openAt !== null && openAt < 0;
    const opened = openAt === null ? 0 : already ? 1 : seg(t, openAt, openAt + dur), progress = opened * (1 - seg(t, closeAt + .25, closeAt + .25 + dur));
    const labels = seg(progress, .85, 1) * (1 - seg(t, closeAt, closeAt + .25));
    const cur = new Map(), first = calls.length ? calls[0].at : Infinity;
    calls.forEach((c, k) => cur.set(c.part, Math.max(cur.get(c.part) || 0, seg(t, c.at, c.at + .25) * (1 - (calls[k + 1] ? seg(t, calls[k + 1].at, calls[k + 1].at + .25) : 0)) * labels)));
    const focus = seg(t, first, first + .35) * labels;
    // ---- the view: slightly from above, a slow sway on the film's clock, so that a cut between two shots of one object does not jump
    const g = s.g ?? t, turn = .55 * Math.sin(g * TAU / 9), K = .27, k = K + .035 * Math.sin(g * TAU / 7 + .6);
    const posed = swell(P, pose(P, progress), cur), sp = spans(pose(P, progress)), now = spans(posed), full = spans(pose(P, 1)), wide = P.width / 2, over = 2 * wide * (K + .035);
    const fit = (q, h, w) => Math.min(h / (q.top - q.bottom + over), w / P.width);
    const eased = inOut(progress), reserve = q => ({ top: q.top + P.extra * eased, bottom: q.bottom }), S = fit(reserve(sp), area.h * lerp(.86, .985, eased), area.w * lerp(.6, .36, eased)), S1 = fit({ top: full.top + P.extra, bottom: full.bottom }, area.h * .985, area.w * .36);
    const seat = t > closeAt + .25 + dur ? t - closeAt - .25 - dur : 0, bump = seat ? 1 + .035 * Math.exp(-seat * 7) * Math.sin(seat * 26) : 1;     // it clicks shut
    const cx = area.x + area.w / 2, cy = area.y + area.h / 2, zm = (now.top + now.bottom) / 2, lw = clamp(S * .55, 2.4 * u, 4.5 * u), Y = z => -(z - zm) * S;
    const geo = q => { const M = S * q.m, r = maxRadius(q); return { S: M, k, a: turn, yT: Y(q.z) - q.h / 2 * M, yB: Y(q.z) + q.h / 2 * M, r1: (q.shape === 'cone' ? q.d / 2 : r) * M, r2: (q.shape === 'cone' ? q.d2 / 2 : r) * M }; };
    const col = q => palette(T, q.tone, accent, cur.get(q.id) || 0, focus * (1 - (cur.get(q.id) || 0)));
    ctx.save(); ctx.translate(cx, cy); ctx.scale(bump, bump);
    if (progress > 0) {                                // the axis, seen in the gaps
      ctx.save(); ctx.globalAlpha *= .8 * eased; ctx.strokeStyle = T.muted; ctx.lineWidth = 2.5 * u; ctx.setLineDash([14 * u, 7 * u, 3 * u, 7 * u]);
      ctx.beginPath(); ctx.moveTo(0, Y(now.top)); ctx.lineTo(0, Y(now.bottom)); ctx.stroke(); ctx.restore();
    }
    // from the bottom up: a higher part covers a lower one. What is still (partly) inside its host is drawn between the host's back and front
    const hosted = q => { if (q.inside === undefined) return false; const h = posed.find(x => x.id === q.inside); return Math.abs(q.z - h.z) < (q.h + h.h) / 2 - 1e-6; };
    const up = [...posed].sort((a, b) => a.z - b.z);
    // real: the drawing becomes the thing. A line of light goes up the object: under it the parts are solid, over it they are still drawn
    const mood = p.light || (num(p.real) ? 'day' : null), solid = !mood ? 0 : num(p.real) ? inOut(seg(t, p.real, p.real + 1.3)) : 1;
    if (mood && !Light.MOODS[mood]) throw new Error(`block "teardown": no light "${mood}" (${Object.keys(Light.MOODS).join(', ')})`);
    const reach = P.width / 2 * S * .5 + 60 * u, low = Y(now.bottom) + reach, front = lerp(low + 40 * u, Y(now.top) - reach, solid);
    if (solid < 1) {
      ctx.save(); if (solid > 0) { ctx.beginPath(); ctx.rect(-f.W, -f.H * 2, f.W * 2, f.H * 2 + front + 3 * u); ctx.clip(); }
      for (const q of up) {
        if (hosted(q)) continue;
        const guests = up.filter(x => x.inside === q.id && hosted(x));
        if (!guests.length) { drawPart(ctx, q, col(q), geo(q), lw); continue; }
        drawPart(ctx, q, col(q), geo(q), lw, 'back');
        for (const x of guests) drawPart(ctx, x, col(x), geo(x), lw);
        drawPart(ctx, q, col(q), geo(q), lw, 'front');
      }
      ctx.restore();
    }
    if (solid > 0) {
      const named = posed.reduce((o, q) => { const c = cur.get(q.id) || 0; return [o[0] + c, o[1] + c * Y(q.z)]; }, [0, 0]);
      const img = Solid.draw({ W: f.W, H: f.H, plan: P, mood, theme: T, hollow: isHollow, cx, cy, size: S, scale: bump, k, turn, focus: focus * .55, u, pool: { x: cx, y: cy + (named[0] ? named[1] * focus / named[0] : 0), r: Math.min(area.w, area.h) * .6 },
        parts: posed.map(q => ({ q, S: S * q.m, y: Y(q.z), colors: col(q), cur: cur.get(q.id) || 0, recede: focus * (1 - (cur.get(q.id) || 0)) })) });
      ctx.restore(); ctx.save();
      if (solid >= 1) ctx.drawImage(img, 0, 0, f.W, f.H);
      else {
        const y = cy + front * bump, half = Math.max(cx, f.W - cx), core = Math.min(.45, (P.width / 2 * S + 60 * u) / half / 2), glow = Math.sin(solid * Math.PI) ** .35;
        // the scene is let in under the line, its shadow on the wall comes softly
        if (!veil || veil.width !== f.W || veil.height !== f.H) veil = Object.assign(document.createElement('canvas'), { width: f.W, height: f.H });
        const v = veil.getContext('2d'), m = v.createLinearGradient(0, y - 2 * u, 0, y + 5 * u); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, '#000');
        v.globalCompositeOperation = 'copy'; v.drawImage(img, 0, 0, f.W, f.H); v.globalCompositeOperation = 'destination-in'; v.fillStyle = m; v.fillRect(0, 0, f.W, f.H); ctx.drawImage(veil, 0, 0);
        const beam = ctx.createLinearGradient(cx - half, 0, cx + half, 0), hot = lum(T.bg) < lum(T.ink) ? T.ink : accent; for (const [at, c] of [[0, T.muted], [.5 - core, accent], [.5, hot], [.5 + core, accent], [1, T.muted]]) beam.addColorStop(at, c);
        ctx.globalAlpha *= glow; ctx.fillStyle = beam; ctx.fillRect(cx - half, y - 3 * u, half * 2, 6 * u); ctx.globalAlpha *= .14; ctx.fillRect(cx - half, y - 16 * u, half * 2, 32 * u); ctx.globalAlpha *= .6; ctx.fillRect(cx - half, y - 34 * u, half * 2, 68 * u);
      }
    }
    ctx.restore();
    if (labels <= 0 || !calls.length) return;
    // ---- the labels: left and right of the object in turn, one size, moved apart when they would touch
    const inner = P.width / 2 * WIDER * S1 + 46 * u, room = area.w / 2 - inner - 2 * u, jobSz = 32, nameSz0 = 50;
    const order = P.items.filter(q => calls.some(c => c.part === q.id));
    const size = Math.max(24, Math.min(nameSz0, ...order.map(q => nameSz0 * room / Blocks.measure(ctx, f, q.name, { face: 'display', size: nameSz0 }))));
    const rows = order.map((q, i) => {
      const side = i % 2 ? -1 : 1, z = posed[q.i], [tx, ty] = touch(q, geo(z), side), job = q.job ? wrap(ctx, f, q.job, jobSz, room, 3) : { lines: [], size: jobSz };
      const up_ = size * .5 * u, down = size * .5 * u + (job.lines.length ? 14 * u + job.lines.length * job.size * 1.22 * u : 0);
      return { q, side, tx: cx + tx, ty: cy + ty, y: cy + ty, job, up: up_, down, at: Math.min(...calls.filter(c => c.part === q.id).map(c => c.at)) };
    });
    for (const side of [1, -1]) {
      const R = rows.filter(r => r.side === side), gap = 12 * u;
      R.forEach((r, i) => { r.y = Math.max(r.y, area.y + r.up, i ? R[i - 1].y + R[i - 1].down + gap + r.up : -Infinity); });
      for (let i = R.length - 1; i >= 0; i--) R[i].y = Math.min(R[i].y, i < R.length - 1 ? R[i + 1].y - R[i + 1].up - gap - R[i].down : area.y + area.h - R[i].down);
    }
    for (const r of rows) {
      const c = cur.get(r.q.id) || 0, a = seg(t, r.at, r.at + .3) * labels; if (a <= 0) continue;
      const draw = outCubic(seg(t, r.at, r.at + .35)), x = cx + r.side * inner, colr = mix(T.muted, accent, c), elbow = x - r.side * 20 * u;
      ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = ctx.fillStyle = colr; ctx.lineWidth = lerp(2.5, 4, c) * u;
      const L1 = Math.hypot(elbow - r.tx, r.y - r.ty), L2 = 12 * u, len = (L1 + L2) * draw, m = clamp(len / (L1 || 1));       // it grows from the part to the name
      ctx.beginPath(); ctx.moveTo(r.tx, r.ty); ctx.lineTo(lerp(r.tx, elbow, m), lerp(r.ty, r.y, m)); if (len > L1) ctx.lineTo(elbow + r.side * (len - L1), r.y); ctx.stroke();
      ctx.beginPath(); ctx.arc(r.tx, r.ty, lerp(5, 8, c) * u, 0, TAU); ctx.fillStyle = mix(T.ink, T.bg, c ? 0 : .3); ctx.fill(); ctx.restore();
      const o = { align: r.side > 0 ? 'left' : 'right', within: area };
      Blocks.label(ctx, f, 'label', r.q.name, x, r.y, { ...o, face: 'display', size, color: colr, a });
      r.job.lines.forEach((l, i) => Blocks.label(ctx, f, 'label', l, x, r.y + size * .5 * u + 14 * u + (i + .5) * r.job.size * 1.22 * u, { ...o, size: r.job.size, track: .02, color: T.ink, a: c * seg(t, r.at + .15, r.at + .45) }));
    }
  },
});

return { SHAPES, TONES, plan, pose, swell, spans, callTimes, radiusAt, isHollow };
});
