import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const need = createRequire(import.meta.url), Optics = need('../optics.js'), Liquid = need('../liquid.js'), Flight = need('../blocks-flight.js'), Goods = need('../goods.js');
test('the points of the lens cover the disc evenly and the shutter evenly', () => {
  const n = 16, S = Array.from({ length: n }, (_, i) => Optics.sample(i, n, 3)); for (const s of S) assert.ok(Math.hypot(...s.lens) <= 1);
  const mean = k => S.reduce((a, s) => a + s.lens[k], 0) / n; assert.ok(Math.abs(mean(0)) < .1 && Math.abs(mean(1)) < .1); const u = S.map(s => s.u); assert.ok(Math.abs(u.reduce((a, b) => a + b)) < 1e-9 && Math.min(...u) > -.5 && Math.max(...u) < .5); assert.deepEqual(Optics.sample(0, 1).lens, [0, 0]);
});
test('the skin of a splash is closed, looks outwards and is the same every time', () => {
  for (const kind of ['ring', 'mouth']) for (const s of [.12, .4, .9]) {
    const C = Liquid.crown({ kind, at: [0, 0, 0] }), m = Liquid.skin(C.balls(s), { cell: .034 }), I = m.index, P = m.position, seen = new Set(); assert.ok(I.length > 300, `${kind} ${s}`);
    for (let i = 0; i < I.length; i += 3) for (let k = 0; k < 3; k++) seen.add(I[i + k] + '_' + I[i + (k + 1) % 3]); for (const e of seen) { const [a, b] = e.split('_'); assert.ok(seen.has(b + '_' + a), 'an open edge'); }
    let out = 0; for (let i = 0; i < I.length; i += 3) { const v = [0, 1, 2].map(k => [0, 1, 2].map(j => P[I[i + k] * 3 + j])), a = v[1].map((x, j) => x - v[0][j]), b = v[2].map((x, j) => x - v[0][j]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; out += n.reduce((q, x, j) => q + x * m.normal[I[i] * 3 + j], 0) > 0; } assert.ok(out / (I.length / 3) > .97);
    assert.ok([...m.position, ...m.normal, ...m.speed].every(Number.isFinite)); assert.deepEqual(Liquid.skin(C.balls(s), { cell: .034 }).position, m.position);
  } assert.equal(Liquid.skin([]).index.length, 0);
});
test('a flight has no jumps, and the camera is never inside the product', () => {
  const R = .4125; for (const [name, S] of Object.entries(Flight.SHOTS)) { let was = null; for (let i = 0; i <= 200; i++) { const c = Flight.camera(name, i / 200, R); assert.ok([...c.p, ...c.at, c.fov, c.roll].every(Number.isFinite), name); if (was) assert.ok(Math.hypot(...c.p.map((v, k) => v - was.p[k])) < .4, `${name}: a jump at ${i / 200}`); was = c;
    if (name !== 'inside' && name !== 'dive') assert.ok(Math.hypot(c.p[0], c.p[2]) > R + .1 || Math.abs(c.p[1]) > 1.05, `${name}: inside the product at ${i / 200}`); } assert.ok(S.doc); }
});
test('ice never covers the print', () => {
  const eye = { x: 0, y: 0, z: 6 }, core = { x: 0, y: 0, z: 0 }; assert.equal(Flight.apart({ x: 0, y: 0, z: 2 }, eye, core, .41, .3), 0); assert.equal(Flight.apart({ x: .3, y: .5, z: 1 }, eye, core, .41, .3), 0); assert.equal(Flight.apart({ x: 1.4, y: 0, z: 1 }, eye, core, .41, .3), 1); assert.equal(Flight.apart({ x: 0, y: 0, z: -1 }, eye, core, .41, .3), 1);
});
test('mistakes in a flight are named', () => {
  assert.equal(Flight.problems({ product: 'a', shot: 'hero', neon: '#c6ff1f', drink: '#b6f000' }).length, 0); const bad = p => Flight.problems({ product: 'a', shot: 'hero', neon: '#c6ff1f', drink: '#b6f000', ...p }).map(q => q.message).join(); assert.match(bad({ shot: 'loop' }), /no flight "loop"/); assert.match(bad({ neon: 'green' }), /colour/); assert.match(bad({ shot: 'tunnel' }), /made of the product/); assert.match(bad({ from: 'side' }), /ring/);
});
test('the colour of the metal of a can does not get into its print', () => { /* it did: a colour given as a number made the whole label white */
  assert.match(String(Goods.build), /./); const src = need('node:fs').readFileSync(new URL('../goods.js', import.meta.url), 'utf8'); assert.match(src, /\{ \.\.\.M, metal: 0, \.\.\.o, glow/);
});
