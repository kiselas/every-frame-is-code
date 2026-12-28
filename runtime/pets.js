// Cats and dogs for a scene (49-pets.md): four legs, a tail, ears and a face that takes the same looks and lines as a person. They walk, sit, jump on the table,
// push things off it, sleep, dance on two legs. The same contract as figure.js, so a scene does not ask who is a person. Loads in plain Node.
//
//   "cast": { "ann": "granny", "tom": "cat" }      a name from PETS
//   "cast": { "tom": { "preset": "cat", "coat": "#8a8f98", "wear": "tie", "size": 1.3 } }
//
//   Channels, in degrees: pitch: the nose up (90: on two legs); roll: over on the side; yaw; f/b + l/r + h/k: a front or back leg, forward at the shoulder and bent
//     at the knee, both against the ground and not against the body; ta, tc: the tail up and its curl, ts: to the side, puff: how thick; ear: 1 up, -1 flat;
//     hy, hp, hz: the head, level whatever the body does; long: the body stretched
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./figure.js')); else root.Pets = factory(root.Figure);
})(typeof self !== 'undefined' ? self : this, function (Figure) {
'use strict';
const { turn } = Figure, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, RAD = Math.PI / 180, TAU = Math.PI * 2, SIZE = .9;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

const PETS = {
  cat: { doc: 'the ginger cat: stripes, a white chest. Did it, and would do it again', like: 'cat', coat: '#e8923e', mark: '#b9622a', belly: '#fff1dc', eyes: '#6fb04a', pattern: 'tabby' },
  blackcat: { doc: 'the black cat: yellow eyes in the dark, judges everybody', like: 'cat', coat: '#2b2a33', mark: '#1d1c24', belly: '#3a3944', eyes: '#f4c93a', pattern: 'plain' },
  siamese: { doc: 'the siamese: a dark mask, blue eyes, offended since the morning', like: 'cat', coat: '#ead9bd', mark: '#5a4238', belly: '#f6ecd8', eyes: '#4fa3dc', pattern: 'mask' },
  greycat: { doc: 'the fat grey cat: round, orange eyes, was not fed for an hour', like: 'cat', coat: '#8792a3', mark: '#6d788a', belly: '#a5afbd', eyes: '#ee9a34', pattern: 'plain', fat: 1.35, size: 1.12, ears: 'small' },
  kitten: { doc: 'the kitten: a big head on a small body, afraid of nothing', like: 'cat', coat: '#c9ced6', mark: '#8d95a3', belly: '#ffffff', eyes: '#5fb7c9', pattern: 'tabby', size: .68, head: 1.22 },
  dog: { doc: 'the good boy: brown and white, one ear up. Loves everybody, eats everything', like: 'dog', coat: '#b9783f', mark: '#7d4a26', belly: '#fff4e2', eyes: '#3a2620', pattern: 'patch', ears: 'half' },
  corgi: { doc: 'the corgi: short legs, big ears, a serious job', like: 'dog', coat: '#e39a4c', mark: '#c47a30', belly: '#fffaf0', eyes: '#35231c', pattern: 'blaze', legs: .56, long: 1.2, ears: 'up', tail: .3, size: .98 },
  husky: { doc: 'the husky: a mask, ice in the eyes, complains aloud', like: 'dog', coat: '#5d6878', mark: '#3e4756', belly: '#f7f9fb', eyes: '#66c4f0', pattern: 'mask-white', ears: 'up', tail: 1.1, puff: 1.7, size: 1.12 },
  dachshund: { doc: 'the dachshund: long. Turns a corner in two takes', like: 'dog', coat: '#5a3524', mark: '#c98146', belly: '#c98146', eyes: '#1f1512', pattern: 'points', legs: .42, long: 1.75, ears: 'down', size: .86, fat: .86 },
  pug: { doc: 'the pug: a flat face, breathes with his whole body', like: 'dog', coat: '#e3c497', mark: '#3a302e', belly: '#efd6ae', eyes: '#1e1614', pattern: 'mask', muzzle: .45, legs: .72, fat: 1.2, ears: 'down', tail: .4, size: .84 },
};
const MANNER = {
  cat: { react: 'deadpan', talk: 'deadpan', ask: 'deadpan', short: 'deadpan', insist: 'angry', punch: 'deadpan', sign: 'deadpan', punched: 'deadpan', smile: 0, sway: .5, tempo: .8 },
  dog: { react: 'nod', talk: 'talk', ask: 'ask', short: 'nod', insist: 'plead', punch: 'proud', sign: 'talk', punched: 'cheer', smile: .7, sway: 1.2, tempo: 1.6 },
};
const WEAR = { none: 'a collar with a tag', bare: 'nothing', tie: 'a tie: he is at work', bow: 'a bow', cap: 'a cap', chef: 'a chef hat', helmet: 'a yellow helmet', santa: 'a red hat with a pompom', glasses: 'glasses', scarf: 'a scarf' };
Object.values(PETS).forEach(Object.freeze); Object.freeze(PETS);
const isPet = v => { const n = typeof v === 'string' ? v : v && v.preset; return typeof n === 'string' && Object.hasOwn(PETS, n); };
function profile(v) {
  const { preset, ...own } = typeof v === 'string' ? { preset: v } : v, p = { size: 1, head: 1, legs: 1, long: 1, fat: 1, tail: 1, puff: 1, muzzle: 1, ears: 'up', wear: 'none', collar: '#d9483b', ...PETS[preset], ...own, type: 'pet', name: preset };
  for (const k of ['coat', 'mark', 'belly', 'eyes', 'collar']) if (!/^#[a-f0-9]{6}$/i.test(p[k])) throw new Error(`${preset}: "${k}" must be #RRGGBB`);
  if (!WEAR[p.wear]) throw new Error(`${preset}: nobody wears "${p.wear}" (${Object.keys(WEAR).join(', ')})`); if (!(p.size > .3 && p.size < 2.5)) throw new Error(`${preset}: "size" is from .3 to 2.5`);
  return Object.freeze(p);
}

// ---------------------------------------------------------------- the moves
const REST = { up: 0, go: 0, pitch: 0, roll: 0, yaw: 0, flh: 0, flk: 0, frh: 0, frk: 0, blh: 0, blk: 0, brh: 0, brk: 0, ta: 46, tc: 16, ts: 0, puff: 0, ear: .6, hp: 0, hy: 0, hz: 0, hd: 0, long: 0, own: 0, seat: 0, squash: 0, mouth: 0, blink: 0, raise: 0, smile: 0, brow: 0 };
const legs = (f, fk, b, bk) => ({ flh: f, frh: f, flk: fk, frk: fk, blh: b, brh: b, blk: b === undefined ? undefined : bk, brk: bk });
const SIT = { pitch: 46, ...legs(3, 0, 84, 168), ta: -58, tc: 26, hd: 0 }, LOAF = { ...legs(84, 160, 84, 166), ta: -20, tc: 30 }, SPHINX = { ...legs(86, 0, 84, 166), ta: -20, tc: 22 }, UP = { pitch: 82, ...legs(58, 74, 4, 4), ta: -40, tc: 40 };
const SLEEP = { ...LOAF, blink: 1, hp: 26, hd: -.42, hy: 34, ear: 0, ta: -14, tc: 52, own: .8 }, BELLY = { roll: 172, ...legs(38, 86, 34, 70), blh: 42, ta: 10, tc: 10, hp: 0, own: 1 };
const smooth = x => (x = clamp(x), x * x * (3 - 2 * x)), wag = (t, f = 9, a = 30) => a * Math.sin(t * f);
function trot(stride, swing, knee, bob = .03, more = {}) {
  return way => { const a = way / stride * TAU, s = Math.sin(a), c = Math.cos(a), h = q => swing * q, k = q => knee * Math.max(0, q); return { ...REST, ...more, flh: h(s), flk: k(c), brh: h(s), brk: k(c) * .8, frh: h(-s), frk: k(-c), blh: h(-s), blk: k(-c) * .8, up: bob * Math.abs(c), roll: 1.6 * c, hz: -1.6 * c, ts: 12 * s }; };
}
function gallop(way, t) { const a = way / 4.2 * TAU, s = Math.sin(a), c = Math.cos(a); return { ...REST, flh: 58 * s, frh: 58 * Math.sin(a - .5), flk: 60 * Math.max(0, c), frk: 60 * Math.max(0, Math.cos(a - .5)), blh: 62 * Math.sin(a + 2.6), brh: 62 * Math.sin(a + 3), blk: 60 * Math.max(0, Math.cos(a + 2.6)), brk: 60 * Math.max(0, Math.cos(a + 3)), pitch: 8 * Math.sin(a + .9), up: .34 * Math.max(0, Math.sin(a * 1 + 2)) + .04, long: .1 * s, ta: 20, tc: 8, ear: -.7, own: .4 }; }
const MOVES = {
  stand: { doc: 'stands on four', dur: .4, keys: [[0, {}]] },
  sit: { doc: 'sits, the tail around the paws', dur: .5, then: 'sit', keys: [[0, SIT]] },
  lie: { doc: 'lies like a loaf', dur: .6, then: 'lie', keys: [[0, LOAF]] },
  watch: { doc: 'lies with the front paws ahead, the head up', dur: .6, then: 'watch', keys: [[0, SPHINX]] },
  sleep: { doc: 'sleeps', dur: 3, loop: (way, t) => ({ ...REST, ...SLEEP, squash: .018 * Math.sin(t * 2.2) }) },
  upright: { doc: 'stands on two legs, like a person', dur: .5, then: 'upright', keys: [[0, UP]] },
  walk: { doc: 'walks to a place, the tail up', travel: 2.3, loop: trot(1.75, 27, 40) }, trot: { doc: 'trots to a place', travel: 3.6, loop: trot(2.3, 36, 56, .09) }, run: { doc: 'gallops to a place', travel: 8.2, loop: gallop },
  sneak: { doc: 'creeps to a place, the belly on the ground', travel: 1.25, loop: way => { const p = trot(1.3, 22, 26, 0)(way); for (const k of ['fl', 'fr', 'bl', 'br']) { p[k + 'h'] += 32; p[k + 'k'] += 74; } return { ...p, ta: -6, tc: 4, ear: .1, hd: -.2, own: .6 }; } },
  strut: { doc: 'walks to a place on two legs', travel: 1.7, then: 'upright', loop: way => { const a = way / 1.3 * TAU, s = Math.sin(a), c = Math.cos(a); return { ...REST, ...UP, blh: 28 * s, brh: -28 * s, blk: 26 * Math.max(0, c), brk: 26 * Math.max(0, -c), flh: 40 - 30 * s, frh: 40 + 30 * s, flk: 50, frk: 50, roll: 5 * c, hz: -5 * c }; } },
  leap: { doc: 'jumps up or down to a place, onto the table too', travel: 7, long: .72, arc: .7, wait: .2, loop: (way, t, k) => { const q = clamp((k - .2) / .6), w = smooth(k / .16) * (1 - smooth((k - .17) / .06)), air = smooth((k - .18) / .08) * (1 - smooth((k - .76) / .06)), land = smooth((k - .76) / .06) * (1 - smooth((k - .86) / .14)); return { ...REST, pitch: -6 * w + air * lerp(38, -30, q) - 6 * land, flh: 34 * w + air * lerp(70, 34, q) + 30 * land, frh: 34 * w + air * lerp(60, 44, q) + 30 * land, flk: 70 * w + 26 * air * (1 - q) + 62 * land, frk: 70 * w + 34 * air * (1 - q) + 62 * land, blh: 44 * w - air * lerp(62, -30, q) + 40 * land, brh: 44 * w - air * lerp(54, -24, q) + 40 * land, blk: 84 * w + 40 * air * q + 78 * land, brk: 84 * w + 34 * air * q + 78 * land, ta: lerp(46, 6, air), long: .16 * air, ear: lerp(.6, -.4, air), own: .5 }; } },
  jump: { doc: 'jumps for joy, on the spot', dur: .8, keys: [[0, {}], [.18, { ...legs(36, 76, 44, 84), own: .6, squash: .05 }, 'io'], [.42, { up: 1.1, pitch: 14, ...legs(30, 70, -30, 40), ta: 70, mouth: .5, squash: -.05 }, 'out'], [.66, { up: 0, pitch: 0, ...legs(30, 62, 40, 74), squash: .08 }, 'in'], [.8, REST]] },
  swipe: { doc: 'hits with a paw, twice', dur: .95, release: .3, keys: [[0, SIT], [.16, { frh: 76, frk: 70, own: .7, brow: .4, ear: -.2 }], [.3, { frh: 104, frk: 0 }, 'in'], [.42, { frh: 60, frk: 60 }], [.56, { frh: 106, frk: 0 }, 'in'], [.95, SIT, 'io']] },
  nudge: { doc: 'pushes something with a paw, slowly', dur: .62, release: .34, keys: [[0, SIT], [.18, { frh: 66, frk: 46, own: .4 }, 'io'], [.4, { frh: 92, frk: 0 }, 'io'], [.62, { ...SIT, own: 0 }, 'io']] },
  nab: { doc: 'takes something from the ground with the teeth', dur: .7, release: .3, keys: [[0, {}], [.28, { ...legs(22, 44, 6, 12), pitch: -13, hp: 34, hd: -.34, mouth: .8, own: .7 }, 'io'], [.36, { mouth: .1 }], [.7, REST, 'io']] },
  munch: { doc: 'eats', dur: 2, then: 'stand', loop: (way, t) => ({ ...REST, ...legs(18, 40, 6, 12), pitch: -11, hp: 30 + 7 * Math.sin(t * 13), hd: -.34, mouth: .28 + .28 * Math.sin(t * 13), blink: .5, own: 1, ts: 8 * Math.sin(t * 6) }) },
  lick: { doc: 'washes a paw and does not look at anybody', dur: 2.4, then: 'sit', loop: (way, t) => ({ ...REST, ...SIT, frh: 104 + 6 * Math.sin(t * 7), frk: -38, hp: 14 + 9 * Math.sin(t * 7), hy: 12, blink: .85, mouth: .16 + .1 * Math.sin(t * 7), own: .9 }) },
  scratch: { doc: 'scratches behind the ear with a hind leg', dur: 1.8, loop: (way, t) => ({ ...REST, ...SIT, brh: 122 + 16 * Math.sin(t * 34), brk: 62, roll: 9, hz: 18, hy: -14, blink: .8, own: 1, smile: .6 }) },
  stretch: { doc: 'stretches, the front down, the back up', dur: 1.7, keys: [[0, {}], [.5, { ...legs(68, 0, -6, 0), pitch: -26, ta: 74, blink: .9, hp: -12, mouth: .5, own: 1, long: .12 }, 'io'], [1.15, { mouth: .9 }], [1.7, REST, 'io']] },
  wiggle: { doc: 'lies in wait, the back shakes: now it will jump', dur: 1.4, loop: (way, t) => ({ ...REST, ...legs(62, 122, 34, 70), pitch: -9, yaw: 3.5 * Math.sin(t * 15), ta: 6, tc: 6, ts: 26 * Math.sin(t * 7), raise: .8, ear: .9, own: .8 }) },
  startle: { doc: 'jumps up in fright, the tail like a brush', dur: 1.5, keys: [[0, {}], [.13, { up: 1.5, ...legs(-24, 0, 24, 0), puff: 1, ta: 86, tc: 0, raise: 1, mouth: .7, ear: -1, own: 1, squash: -.08 }, 'out'], [.36, { up: 0, ...legs(-10, 0, 14, 0), squash: .1 }, 'in'], [.5, { squash: 0, mouth: .4 }], [1.15, { mouth: .1 }], [1.5, REST, 'io']] },
  beg: { doc: 'sits up, the paws at the chest: give it', dur: 2.2, loop: (way, t) => ({ ...REST, ...SIT, pitch: 80, ...legs(62, 92, 84, 168), flh: 62 + 9 * Math.sin(t * 9), frh: 62 + 9 * Math.sin(t * 9 + .4), raise: 1, brow: -.8, ts: wag(t, 11, 22), hz: 7, own: .5 }) },
  refuse: { doc: 'has it in the mouth and turns away: no', dur: .8, keys: [[0, {}], [.16, { hy: 58, yaw: 24, own: 1, smile: .8, ...legs(20, 40, 16, 34), ts: 40 }, 'out'], [.4, { hy: 52, ts: -40 }], [.8, REST, 'io']] },
  wag: { doc: 'the tail goes, the whole back goes with it', dur: 1.8, loop: (way, t) => ({ ...REST, ts: wag(t, 17, 46), yaw: wag(t, 17, 5), ta: 52, smile: 1, mouth: .42, ear: .3, up: .03 * Math.abs(Math.sin(t * 17)) }) },
  chase: { doc: 'runs after its own tail', dur: 2, loop: (way, t) => ({ ...gallop(t * 6, t), pitch: 0, up: .04, yaw: 400 * t, hy: 42, ts: 52, own: 1 }) },
  belly: { doc: 'rolls over on the back: scratch it', dur: .8, then: 'belly', keys: [[0, LOAF], [.5, BELLY, 'io'], [.8, { ...BELLY, smile: .8 }]] },
  flop: { doc: 'falls over on the side, and that is all for today', dur: .95, hit: .42, then: 'flat', keys: [[0, {}], [.14, { roll: -9, own: 1, blink: .4 }], [.42, { roll: 88, ...legs(26, 8, 14, 10), flh: 40, blh: 26, ta: 8, tc: 10, squash: .1, blink: 1 }, 'hard'], [.58, { squash: -.03, up: .06 }, 'out'], [.72, { squash: 0, up: 0 }, 'in'], [.95, { blink: .5 }]] },
  dance: { doc: 'dances on two legs', dur: 4, loop: (way, t) => { const b = t * 2, s = Math.sin(b * Math.PI), q = Math.abs(Math.cos(b * Math.PI)); return { ...REST, ...UP, roll: 9 * s, hz: -13 * s, yaw: 12 * s, blh: 10 + 20 * Math.max(0, s), blk: 24 * Math.max(0, s) + 8, brh: 10 + 20 * Math.max(0, -s), brk: 24 * Math.max(0, -s) + 8, flh: 84 + 42 * s, frh: 84 - 42 * s, flk: 20, frk: 20, up: .1 * (1 - q), ts: 30 * s, smile: .8, own: 1 }; } },
  shake: { doc: 'shakes the water off', dur: 1.2, loop: (way, t) => { const w = smooth(t / .15) * smooth((1.2 - t) / .3); return { ...REST, roll: 15 * w * Math.sin(t * 46), hz: -34 * w * Math.sin(t * 46 + .7), ts: 50 * w * Math.sin(t * 46 + 2), blink: w, ear: -w, own: 1 }; } },
  shiver: { doc: 'shakes with fear', dur: 2, loop: (way, t) => ({ ...REST, ...legs(26, 58, 30, 62), roll: 1.6 * Math.sin(t * 54), ta: -56, tc: -14, ear: -1, brow: -.9, raise: .7, own: .7 }) },
  guilty: { doc: 'knows what it did: the ears flat, the eyes away', dur: 3, loop: (way, t) => ({ ...REST, ...SIT, pitch: 42, hd: -.2, hp: 16, hy: 44 * Math.sin(t * 1.15 + .4), ear: -1, brow: -1, ta: -64, own: 1, raise: .3 }) },
  dangle: { doc: 'hangs in somebody\'s hands: long', dur: 1, keys: [[0, { pitch: 84, ...legs(24, 12, 12, 8), ta: -62, tc: -8, long: .3, own: .7, ear: .1 }]] },
};
const LAST = { stand: ['stand', 0], sit: ['sit', 1], lie: ['lie', 1], watch: ['watch', 1], sleep: ['sleep', null], upright: ['upright', 1], dance: ['dance', null], beg: ['beg', null], belly: ['belly', .8], lick: ['lick', null], guilty: ['guilty', null], lounge: ['lie', 1], drive: ['upright', 1], jog: ['stand', 0] };
MOVES.flat = { doc: 'lies on the side', dur: .3, keys: [[0, MOVES.flop.keys.reduce((p, k) => ({ ...p, ...k[1] }), {})]] };
/** Words of people that a pet understands in its own way. */
const ALSO = { flinch: 'startle', getup: 'stand', situp: 'sit', kneel: 'sit', duck: 'lie', wave: 'swipe', topple: 'flop', trip: 'flop', slip: 'flop', kneeling: 'sit' };
const { moveAt, blend, pose, timeline } = Figure.motion({ MOVES, REST, SIZE, LAST, TURNS: ['roll', 'yaw'], flat: o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) });

// ---------------------------------------------------------------- the body in numbers
const THIGH = .4, SHIN = .38, PAW = .12;
/** Everything that depends on the breed. k: the size of the pet against SIZE. */
function sizes(p) {
  const dog = p.like === 'dog', k = p.size * (dog ? 1.18 : 1), w = .5 * p.fat, L = 1.3 * p.long, t = THIGH * p.legs, s = SHIN * p.legs, hs = (dog ? 1.02 : 1.06) * p.head;
  return { pet: true, k, dog, w, L, H: .42 * Math.sqrt(p.fat), thigh: t, shin: s, hs, neck: [0, dog ? .62 : .5, L + .12], hw: .66 * hs, hh: .5 * hs, hd: .48 * hs, snout: dog ? .5 * p.muzzle : .16, eye: .3, scale: k * .62,
    trunk: [[0, .4, -.45]], head: [] };
}
/** A pet that sits has its front paws on the ground: the front legs are as long as they have to be. */
function stretch(p, S, h) {
  const w = smooth((44 - Math.abs(h)) / 16) * smooth((p.pitch - 8) / 14) * smooth((74 - p.pitch) / 8); if (w <= 0) return 1; let low = Math.min(...[-.42, S.L + .3].map(z => inBody(p, [0, -.26, z])[1]));
  for (const n of ['bl', 'br']) { const q = leg(S, 0, 1, p[n + 'h'], p[n + 'k']); low = Math.min(low, q.knee[1] - .06, q.foot[1] - PAW); }
  return lerp(1, clamp((inBody(p, [0, 0, S.L * (1 + p.long)])[1] - low - PAW) / (S.thigh + S.shin), 1, 3.4), w);
}
const leg = (S, front, side, h, k) => { const a = -h * RAD, b = a + k * RAD, x = side * (S.w - .16), knee = [0, -S.thigh * Math.cos(a), -S.thigh * Math.sin(a)], foot = add(knee, [0, -S.shin * Math.cos(b), -S.shin * Math.sin(b)]); return { x, knee, foot, a, b }; };
const inBody = (p, v) => turn(v, -p.pitch * RAD, 0, 0);
const NECK = (p, S) => add(inBody(p, [0, S.neck[1], S.neck[2] + p.long * S.L]), [0, .34 * S.hs + p.hd, .16 * S.hs * (1 - clamp(p.pitch / 90))]);
function points(p, S) {
  const out = [], L = S.L * (1 + p.long); for (const s of [-1, 1]) for (const f of [0, 1]) { const q = leg(S, f, s, p[(f ? 'f' : 'b') + (s < 0 ? 'l' : 'r') + 'h'], p[(f ? 'f' : 'b') + (s < 0 ? 'l' : 'r') + 'k']), more = f ? stretch(p, S, p['f' + (s < 0 ? 'l' : 'r') + 'h']) : 1, at = f ? inBody(p, [0, 0, L]) : [0, 0, 0]; for (const v of [q.knee, q.foot]) out.push([s * (S.w - .16), at[1] + v[1] * more - (v === q.foot ? PAW : .06), at[2] + v[2]]); }
  for (const s of [-1, 1]) for (const y of [-.26, S.H + .2]) for (const z of [-.42, L + .3]) out.push(inBody(p, [s * S.w, y, z]));
  const n = NECK(p, S); for (const s of [-1, 1]) for (const y of [-.5, .5]) out.push(add(n, [s * S.hw, y * S.hs, 0]));
  return out.map(([x, y, z]) => turn([x, y * (1 - p.squash), z], 0, 0, p.roll * RAD));
}
const height = (p, S, seat = 0) => { const low = -Math.min(...points(p, S).map(v => v[1])); return SIZE * S.k * (low + p.up) + seat; };
/** The same names as Figure.joints, and the mouth. A pet that was put on a seat for people stands on it. The middle of the body is over the point where it stands. */
const middle = (p, S) => { const c = inBody(p, [0, 0, S.L * .5]); return c[2] * (1 - clamp((p.pitch - 60) / 25)); };
function joints(p, S, at, ground) {
  const base = height(p, S, at.seat), f = (at.face + p.yaw) * RAD, off = middle(p, S), q = SIZE * S.k, put = v => { const r = turn(v, 0, 0, p.roll * RAD), [x, y, z] = turn([r[0], r[1], r[2] - off], 0, f, 0); return [at.x + x * q, ground + at.y + base + y * q, at.z + z * q]; };
  const n = NECK(p, S), look = v => add(n, turn(v, p.hp * RAD, p.hy * RAD, p.hz * RAD)), paw = s => { const l = leg(S, 1, s, p[(s < 0 ? 'fl' : 'fr') + 'h'], p[(s < 0 ? 'fl' : 'fr') + 'k']); return put(add(inBody(p, [0, 0, S.L * (1 + p.long)]), [l.x, l.foot[1] * stretch(p, S, p[(s < 0 ? 'fl' : 'fr') + 'h']), l.foot[2]])); };
  return { hip: put([0, .1, 0]), head: put(n), chest: put(inBody(p, [0, .3, S.L])), mouth: put(look([0, -.3 * S.hs, S.hd + S.snout * .8 + .1])), hand: [paw(-1), paw(1)] };
}

// ---------------------------------------------------------------- the picture
function build(kit, parent, cfg) {
  const S = sizes(cfg), { group, box } = kit, place = group(parent), tilt = group(place), hips = group(tilt), torso = group(tilt), dog = S.dog, ink = '#231d24', nose = cfg.like === 'dog' ? '#241c20' : '#d9777c', { coat, mark, belly } = cfg, L = S.L, W = S.w * 2, fat = cfg.fat;
  place.scale.setScalar(SIZE * S.k); tilt.rotation.order = 'YXZ';
  // the body: a back, a belly, a chest and what is drawn on them
  const mid = group(torso), H = S.H + .46; box(mid, coat, 0, .2, L * .46, W, H, L + .62); box(mid, belly, 0, -.1, L * .5, W * .92, .34 * Math.sqrt(fat), L + .42); box(mid, coat, 0, .24, -.1, W * 1.07, H * .98, .66); box(torso, belly, 0, .14, L + .3, W * .74, H * .82, .14);
  if (cfg.pattern === 'tabby') for (let i = 0; i < 5; i++) { box(mid, mark, 0, .2 + H * .42, -.1 + i * (L / 4.6), W * 1.02, H * .2, .13); for (const s of [-1, 1]) box(mid, mark, s * W * .5, .3 - (i % 2) * .08, -.1 + i * (L / 4.6), .03, H * .5, .12); }
  if (cfg.pattern === 'patch') { box(mid, mark, W * .28, .3, .1, W * .56, H * .84, .7); box(mid, belly, 0, .24, L * .92, W * 1.04, H * 1.02, .3); }
  if (cfg.pattern === 'mask-white' || cfg.pattern === 'blaze') box(mid, belly, 0, .02, L * .96, W * 1.05, H * .78, .4); if (cfg.pattern === 'blaze') box(mid, belly, 0, .1, -.36, W * .8, H * .6, .18); if (cfg.pattern === 'points' || cfg.pattern === 'mask-white') box(mid, mark, 0, .2 + H * .46, L * .4, W * .5, .08, L + .3);
  const legs = []; for (const f of [0, 1]) for (const s of [-1, 1]) {
    const up = group(f ? torso : hips, s * (S.w - .16), 0, f ? L : 0), low = group(up, 0, -S.thigh, 0), foot = group(low, 0, -S.shin, 0), sock = cfg.pattern === 'mask' || cfg.pattern === 'points' ? mark : cfg.pattern === 'plain' ? coat : belly, thick = f ? .31 : .36;
    box(up, coat, 0, -S.thigh / 2 + .04, 0, thick, S.thigh + .22, thick + (f ? .02 : .12)); box(low, cfg.pattern === 'points' ? mark : coat, 0, -S.shin / 2 + .06, 0, thick - .04, S.shin + .06, thick - .03); box(foot, sock, 0, .01, .06, thick + .04, .24, .42); for (const q of [-1, 1]) box(foot, ink, q * .06, -.03, .275, .025, .1, .01);
    legs.push({ up, low, foot, f, s, n: (f ? 'f' : 'b') + (s < 0 ? 'l' : 'r') });
  }
  const tail = [], fluff = .22 * cfg.puff, seg = (dog ? .3 : .38) * cfg.tail; let from = group(tilt); for (let i = 0; i < 4; i++) { const g = group(from, 0, i ? seg : 0, 0); box(g, i === 3 && cfg.pattern !== 'plain' ? (cfg.pattern === 'tabby' || cfg.pattern === 'mask' ? mark : belly) : i % 2 && cfg.pattern === 'tabby' ? mark : coat, 0, seg / 2, 0, fluff * (i === 3 ? .86 : 1), seg + .05, fluff * (i === 3 ? .86 : 1)); tail.push(g); from = g; }
  // the head: big, because the face has to be read from a phone
  const pivot = group(tilt), head = group(pivot), k = S.hs, bw = S.hw * 2, bh = S.hh * 2, bd = S.hd * 2, face = group(head, 0, 0, S.hd), masked = cfg.pattern === 'mask'; pivot.rotation.order = 'YXZ'; head.scale.setScalar(1);
  box(head, coat, 0, 0, 0, bw, bh, bd); box(head, coat, 0, -.08 * k, .02, bw * 1.08, bh * .7, bd * .8); const muz = masked ? mark : belly;
  if (masked) box(face, mark, 0, -.1 * k, .0, bw * .74, bh * .74, .05); if (cfg.pattern === 'blaze' || cfg.pattern === 'patch') box(face, belly, 0, .16 * k, .005, bw * .17, bh * .62, .05); if (cfg.pattern === 'patch') box(face, mark, -S.hw * .52, .12 * k, .004, bw * .42, bh * .6, .04); if (cfg.pattern === 'mask-white') { box(face, belly, 0, -.16 * k, .005, bw * .9, bh * .62, .05); for (const s of [-1, 1]) box(face, belly, s * .27 * k, .3 * k, .006, .2 * k, .12 * k, .05); }
  if (cfg.pattern === 'tabby') { for (const x of [-.2, 0, .2]) box(face, mark, x * k, .4 * k, .01, .08 * k, .24 * k, .05); for (const s of [-1, 1]) for (const y of [-.02, -.2]) box(head, mark, s * bw * .53, y * k, .1, .04, .07 * k, .4 * k); }
  if (cfg.pattern === 'points') for (const s of [-1, 1]) box(face, mark, s * .27 * k, .29 * k, .01, .13 * k, .1 * k, .05);
  const sn = S.snout; box(face, muz, 0, -.2 * k, sn / 2, (dog ? .5 : .46) * k, (dog ? .32 : .22) * k, sn + .06); box(face, nose, 0, (dog ? -.09 : -.12) * k, sn + .04, (dog ? .2 : .13) * k, (dog ? .13 : .085) * k, .08); if (cfg.muzzle < .6) for (const s of [-1, 1]) box(face, mark, s * .2 * k, -.26 * k, sn * .6, .2 * k, .26 * k, sn);
  const jaw = group(face, 0, -.33 * k, sn * .45), chin = box(jaw, muz, 0, -.03 * k, 0, .38 * k, .1 * k, sn + .04), gap = box(face, '#5a1f2c', 0, -.34 * k, sn * .42, .32 * k, .01, sn + .02), tongue = box(jaw, '#f07f86', 0, .02 * k, .06, .2 * k, .05 * k, sn + .05), line = box(face, ink, 0, -.29 * k, sn + .035, .24 * k, .025 * k, .02), grin = [-1, 1].map(s => box(face, ink, s * .15 * k, -.26 * k, sn + .03, .1 * k, .025 * k, .02));
  const eyes = [-1, 1].map(s => { const e = group(face, s * .29 * k, .1 * k, .035), ball = box(e, dog ? '#fffaf0' : cfg.eyes, 0, 0, 0, .25 * k, .27 * k, .04), iris = group(e, 0, 0, .025); const pupil = dog ? box(iris, cfg.eyes, 0, 0, 0, .18 * k, .22 * k, .03) : box(iris, '#17131a', 0, 0, 0, .1 * k, .23 * k, .03); box(iris, '#ffffff', -.035 * k, .06 * k, .02, .05 * k, .055 * k, .015, true); const lid = box(face, masked ? mark : coat, s * .29 * k, .25 * k, .06, .29 * k, .06 * k, .06), brow = group(face, s * .29 * k, .3 * k, .05); box(brow, dog ? mark : ink, 0, 0, 0, .22 * k, .045 * k, .03); const lids = [0, 1].map(() => { const m = box(e, masked ? mark : coat, 0, 0, .06, .28 * k, .1 * k, .06); m.visible = false; return m; }), drop = box(face, '#8fd6ff', s * .3 * k, -.1 * k, .1, .07 * k, .14 * k, .05, true); drop.name = 'tear'; drop.visible = false; const arc = [-1, 1].map(q => { const m = box(e, ink, q * .065 * k, 0, .1, .155 * k, .036 * k, .03); m.visible = false; return m; }); return { e, iris, pupil, lid, brow, s, ball, lids, drop, arc }; });
  if (!dog) for (const s of [-1, 1]) for (const y of [-.17, -.26]) box(face, '#fffdf6', s * .43 * k, y * k, .06, .42 * k, .014, .014).rotation.z = s * (y < -.2 ? -.16 : .06);
  const ears = [-1, 1].map(s => {
    const kind = cfg.ears === 'half' ? (s < 0 ? 'up' : 'down') : cfg.ears, g = group(head, s * (kind === 'down' ? S.hw * .98 : S.hw * .62), kind === 'down' ? S.hh * .7 : S.hh * .94, kind === 'down' ? 0 : -.06), big = kind === 'small' ? .7 : dog && cfg.ears === 'up' ? 1.22 : 1, ec = masked || cfg.pattern === 'patch' || cfg.pattern === 'mask-white' ? mark : coat;
    if (kind === 'down') { box(g, ec, s * .05, -.24 * k, .04, .13, .58 * k, .4 * k); box(g, ec, s * .05, -.5 * k, .05, .11, .16 * k, .3 * k); } else for (let i = 0; i < 4; i++) { const w = (.4 - i * .1) * k * big; box(g, ec, s * i * .025, (.05 + i * .11 * big) * k, 0, w, .13 * k * big, .16); if (i < 3) box(g, '#e8a0a0', s * i * .025, (.05 + i * .11 * big) * k, .085, w * .5, .11 * k * big, .01); } return { g, s, down: kind === 'down' };
  });
  const scruff = dress(cfg.wear, { head, torso, S, k, group, box, cfg });
  const actor = { root: place, head, config: cfg };
  return { place, actor, sizes: S, pet: true, set(p, x, y, z, faceTo, c = {}, seat = 0) {
    const base = height(p, S, seat), f = (faceTo + p.yaw) * RAD, off = middle(p, S) * SIZE * S.k; place.position.set(x - Math.sin(f) * off, y + base, z - Math.cos(f) * off); place.rotation.set(0, f, 0); tilt.rotation.set(0, 0, p.roll * RAD); tilt.scale.set(1 + p.squash * .5, 1 - p.squash, 1); torso.rotation.x = -p.pitch * RAD; mid.scale.z = 1 + p.long; { const q = clamp((p.pitch - 40) / 44); scruff.rotation.x = p.pitch * RAD * (.35 + .6 * q); scruff.position.set(0, lerp(.3, -.02, q), L * (1 + p.long) + .1 - .02 * q); }
    for (const { up, low, foot, f: front, n } of legs) { const h = p[n + 'h'], q = p[n + 'k']; up.rotation.x = -h * RAD + (front ? p.pitch * RAD : 0); if (front) { const more = stretch(p, S, h); up.position.z = L * (1 + p.long); up.scale.y = more; foot.scale.y = 1 / more; } low.rotation.x = q * RAD; foot.rotation.x = p[n + 'h'] > 95 ? 0 : (h - q) * RAD; }
    const root = inBody(p, [0, .34, -.4]); tail.forEach((g, i) => { if (!i) g.position.set(0, root[1], root[2]); const thick = 1 + p.puff * .9; g.scale.set(i ? 1 : thick, 1, i ? 1 : thick); g.rotation.set(i ? p.tc * RAD * .9 * (i > 1 ? 1 : .7) : -(90 - p.ta) * RAD, 0, (i ? .5 : 1) * p.ts * RAD * (i ? Math.sign(1) : 1)); });
    const n = NECK(p, S), calm = 1 - clamp(p.own); pivot.position.set(n[0], n[1] + (c.lift || 0) * .4 + (c.breath || 0) * .02, n[2]); pivot.rotation.set((c.pitch || 0) * .8 * calm + p.hp * RAD, clamp((c.yaw || 0) * calm + p.hy * RAD, -1.35, 1.35), (c.roll || 0) * calm + p.hz * RAD + (c.tilt || 0) * .22 * calm);
    const m = c.mouth || {}, open = Math.max(p.mouth, (m.open || 0) * .95), smile = clamp((c.smile || 0) + p.smile, -1, 1), raise = Math.max(p.raise, c.raise || 0), brow = clamp((c.brow || 0) + p.brow, -1, 1), blink = clamp(Math.max(p.blink, c.blink || 0)), glad = !c.felt || c.under > .4 && brow < .5;
    jaw.position.y = (-.33 - .2 * open) * k; gap.scale.y = Math.max(.01, .22 * open * k); gap.position.y = (-.33 - .1 * open) * k; gap.visible = open > .06; tongue.visible = open > .14 || (dog && smile > .6 && glad); tongue.scale.y = (dog && smile > .6 && glad && open < .5 ? .2 : .05) * k; line.visible = open < .1; grin.forEach((q, i) => { q.visible = open < .1; q.rotation.z = (i ? 1 : -1) * smile * .6; q.position.y = (-.29 + .03 * smile) * k; });
    for (const { e, iris, pupil, lid, brow: b, s } of eyes) { e.scale.y = Math.max(.08, 1 - blink + .12 * raise); iris.position.x = clamp(c.look || 0, -1, 1) * .055 * k; pupil.scale.x = (dog ? .18 : lerp(.1, .19, raise)) * k; lid.visible = blink > .5 || smile < -.2 || brow > .3; lid.position.y = (.25 - .06 * Math.max(0, brow, -smile)) * k; b.visible = dog || Math.abs(brow) > .25; b.position.y = (.31 + .07 * raise) * k; b.rotation.z = s * .5 * brow; }
    // the muscles of 57-mimic.md. An animal says it with the ears first: back in anger, flat in fear and shame, down in sadness
    const F = c.felt ? c : {}, low = clamp(Math.max(0, brow) * .9 + clamp(-brow) * 1.1 + clamp(F.sneer || 0) * .6 - clamp(raise) * (brow < -.3 ? 0 : .3)); for (const { e, brow: b, lid, lids, drop, arc, s } of eyes) { const a = clamp(Math.max(0, F.lid || 0) + (s > 0 ? Math.max(0, F.wink || 0) : 0)) * .86, u = Math.min(1 - a, .42 * (F.under || 0) + .5 * (F.glee || 0)), H = .28 * k; lids.forEach((m, i) => { const q = (i ? u : a) * H; m.visible = q > .02; m.scale.y = q; m.position.y = i ? -.14 * k + q / 2 : .14 * k - q / 2; }); const shut = a + u > .8, joy = (F.glee || 0) > .5, bend = joy ? -.6 : brow < -.5 ? .3 : .12; arc.forEach((m, i) => { const q = i ? 1 : -1; m.visible = shut; m.rotation.z = brow > .5 && !joy ? .35 * s : q * bend; m.position.y = (joy ? .01 : -.045 + (brow > .5 ? q * s * .022 : 0)) * k; }); if (shut) e.scale.y = 1; drop.visible = (F.tear || 0) > .1; if (drop.visible) { const q = ((c.clock || 0) * .8 + (s > 0 ? .5 : 0)) % 1; drop.position.y = (-.06 - .3 * q * q) * k; } if (!c.felt) continue; lid.visible = false; e.scale.y *= 1 + .2 * Math.max(0, -(F.lid || 0)); b.visible = dog || Math.abs(brow) > .15 || (F.one || 0) > .2; b.position.y = (.3 + .09 * Math.max(0, raise) - .07 * clamp(brow) + (s > 0 ? .1 : -.04) * (F.one || 0)) * k; b.rotation.z = s * .55 * brow; }
    grin.forEach((q, i) => { const o = (i ? 1 : -1) * (F.side || 0) * .8, v = clamp(smile + o, -1, 1); if (c.felt) { q.visible = true; q.rotation.z = (i ? 1 : -1) * v * .75; q.position.y = (-.29 + .045 * v) * k; } });
    for (const { g, s, down } of ears) { const e = p.ear + .5 * raise - .35 * Math.max(0, brow) - (c.felt ? 1.5 * low : 0); g.rotation.z = down ? s * (.12 + .5 * clamp(e - .6) + .03 * Math.sin((c.clock || 0) * 3)) : -s * lerp(1.05, .1, clamp((e + 1) / 1.8)); g.rotation.x = down ? 0 : lerp(-.5, .06, clamp((e + 1) / 1.8)); }
  } };
}
function dress(wear, { head, torso, S, k, group, box, cfg }) {
  const neck = group(torso, 0, .3, S.L + .1); if (wear !== 'bare' && wear !== 'scarf') { box(neck, cfg.collar, 0, .1, .04, S.w * 1.7, .16, .62).rotation.x = .5; box(neck, '#f4c93a', 0, -.02, .44, .16, .18, .06); }
  if (wear === 'tie') { box(neck, '#ffffff', 0, .06, .36, .5, .2, .1); box(neck, '#2f4f8f', 0, -.02, .44, .18, .16, .08); box(neck, '#3a62ad', 0, -.34, .4, .22, .54, .06); }
  if (wear === 'bow') for (const s of [-1, 1]) { box(neck, '#d9483b', s * .2, .02, .46, .28, .26, .1).rotation.z = s * .2; box(neck, '#a8342a', 0, .02, .5, .12, .14, .1); }
  if (wear === 'scarf') { box(neck, '#d9483b', 0, .1, .04, S.w * 1.95, .26, .74).rotation.x = .4; box(neck, '#f4efe4', .22, -.24, .42, .22, .5, .1); box(neck, '#d9483b', .22, -.4, .43, .23, .12, .1); }
  const top = S.hh, w = S.hw * 2; if (wear === 'cap') { box(head, '#2f5f9e', 0, top + .1, 0, w * .84, .24, .8 * k); box(head, '#24497a', 0, top + .02, S.hd + .16, w * .7, .06, .4); }
  if (wear === 'helmet') { box(head, '#f2c12e', 0, top + .14, 0, w * .86, .3, .86 * k); box(head, '#f2c12e', 0, top + .33, 0, w * .6, .14, .6 * k); box(head, '#d9a520', 0, top + .03, .06, w * 1, .06, 1.06 * k); }
  if (wear === 'chef') { box(head, '#ffffff', 0, top + .14, 0, w * .66, .3, .62 * k); for (const [x, z] of [[-.2, .1], [.2, .1], [0, -.12], [0, .14]]) box(head, '#f7f7f2', x * k, top + .46, z * k, .46 * k, .4, .46 * k); }
  if (wear === 'santa') { box(head, '#ffffff', 0, top + .06, 0, w * .86, .16, .86 * k); box(head, '#d3372e', 0, top + .24, 0, w * .7, .26, .68 * k); box(head, '#d3372e', .1, top + .46, 0, w * .46, .22, .44 * k); const tip = group(head, .3, top + .56, 0); tip.rotation.z = -.9; box(tip, '#c02f27', 0, .12, 0, .24, .34, .24); box(tip, '#ffffff', 0, .36, 0, .24, .22, .24); }
  if (wear === 'glasses') { for (const s of [-1, 1]) for (const q of [-1, 1]) { box(head, '#e2b13c', s * .29 * k, (.1 + q * .2) * k, S.hd + .17, .44 * k, .075, .06); box(head, '#e2b13c', (s * .29 + q * .2) * k, .1 * k, S.hd + .17, .075, .42 * k, .06); } box(head, '#e2b13c', 0, .12 * k, S.hd + .17, .2 * k, .07, .06); }
  return neck;
}
return { PETS, MANNER, WEAR, MOVES, ALSO, REST, SIZE, isPet, profile, sizes, moveAt, blend, pose, timeline, height, points, joints, build };
});
