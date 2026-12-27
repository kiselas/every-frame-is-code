// Acting that is ready to use (57-mimic.md): masks (a phrase of a script as a feeling) and beats (a feeling that turns into another one, with the looks that belong to it).
// Both are written in "mood" by name, where a feeling would be: [[1, "brave-face"], [3, "double-take", 1, { on: "cup", then: "anger" }]]. Pure data and list work, loads in plain Node.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Beats = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
// is: [feeling, how much, { hide: what is shown over it, with: { another feeling: how much }, face: { a muscle of mimic.js: how much } }]
const MASKS = {
  'brave-face': { ru: 'обиделась, но держится', doc: 'hurt, and does not let it be seen', is: ['sad', 1, { hide: 'polite' }] },
  'forced-smile': { ru: 'улыбается через силу', doc: 'angry, and has to be nice', is: ['anger', .8, { hide: 'polite' }] },
  'secretly-scared': { ru: 'делает вид, что не страшно', doc: 'afraid under a face that knows better', is: ['fear', 1, { hide: 'smug' }] },
  'secretly-glad': { ru: 'рад, но не показывает', doc: 'glad, and plays that it is nothing', is: ['joy', 1, { hide: 'bored', face: { side: 1, smile: .35 } }] },
  'holding-laugh': { ru: 'еле сдерживает смех', doc: 'the lips are pressed and the eyes laugh', is: ['smug', .2, { face: { press: 1.1, under: 1, raise: .55, brow: -.3, smile: .45, blush: .8 } }] },
  'tears-of-joy': { ru: 'плачет от счастья', doc: 'a wide smile and tears', is: ['joy', 1.1, { with: { cry: .5 } }] },
  'proud': { ru: 'гордится собой', doc: 'glad and knows better', is: ['smug', .8, { with: { joy: .5 } }] },
  'offended': { ru: 'надулся', doc: 'angry like a child: the lips forward', is: ['anger', .75, { face: { pout: 1.1, blush: .45, lid: .15 } }] },
  'guilty': { ru: 'виноват и знает это', doc: 'ashamed, with a crooked smile', is: ['shame', 1, { with: { polite: .45 } }] },
  'jealous': { ru: 'завидует', doc: 'angry and hurt, one brow up', is: ['suspicion', .9, { face: { side: -.7, smile: -.55, sneer: .45, brow: .3 } }] },
  'horrified': { ru: 'в ужасе', doc: 'afraid with an open mouth', is: ['fear', 1, { face: { mouth: .75, round: .45, lid: -.3, raise: .25, wide: -.3 } }] },
  'fed-up': { ru: 'как же вы все надоели', doc: 'bored and close to anger', is: ['bored', .9, { with: { anger: .45 } }] },
  'plotting': { ru: 'что-то задумал', doc: 'a small smile, one brow, narrow eyes', is: ['evil', .6, { with: { suspicion: .5 } }] },
  'flirting': { ru: 'строит глазки', doc: 'warm, one brow up', is: ['love', .8, { with: { smug: .4 } }] },
  'awkward': { ru: 'неловко вышло', doc: 'teeth together, brows up, red cheeks', is: ['shame', .45, { face: { wide: 1.1, raise: .7, brow: -.45, smile: .25, blush: .5, press: -.4 } }] },
  'not-convinced': { ru: 'ну-ну, рассказывай', doc: 'one brow up and a corner of the mouth', is: ['doubt', .9, { with: { contempt: .4 } }] },
};
// mood: [[seconds from the start of the beat, feeling, how much, options]]; "$then": the feeling said in { then }. see: the looks; "$on": what it is about, { on }; "$back": what was looked at before
const BEATS = {
  'double-take': { ru: 'глянул, отвернулся, и тут дошло', doc: 'a glance that means nothing, back to the business, a blink, and the head snaps round', on: true, then: 'fear', dur: 2.6, mood: [[0, 'calm'], [1.25, 'surprise', 1.15], [2.05, '$then']], see: [[0, '$on'], [.5, '$back'], [1.2, '$on', { hold: true }]] },
  'slow-burn': { ru: 'медленно доходит', doc: 'nothing moves but the eyes; then one brow, and only then it is all over the face', then: 'fear', dur: 3.4, mood: [[0, 'stare', .7], [1.2, 'doubt', .6], [2.4, '$then', 1.1]], see: [[0, '$on', { hold: true }], [.7, 'far'], [2.2, '$on', { hold: true }]] },
  'smile-dies': { ru: 'улыбка сползает', doc: 'a real smile goes out: first the eyes, then the mouth', then: 'sad', dur: 3, mood: [[0, 'joy'], [1, 'polite', .8], [1.9, '$then']], see: [[0, '$on', { hold: true }], [1.9, 'down']] },
  'mask-drops': { ru: 'отвернулся, и маска упала', doc: 'nice while they look; turns to the lens and shows what it is', then: 'evil', dur: 2.6, mood: [[0, 'sweet'], [1.2, '$then', 1.1]], see: [[0, '$on'], [1.05, 'camera', { hold: true }]] },
  'breaks': { ru: 'держалась-держалась и расплакалась', doc: 'holds, the smile shakes, and it all comes out', then: 'cry', dur: 3.6, mood: [[0, 'sad', 1, { hide: 'polite' }], [1.5, 'sad', 1.1], [2.7, '$then']], see: [[0, '$on'], [1.4, 'down'], [2.8, '$back']] },
  'caught': { ru: 'смеялся один, а все смотрят', doc: 'laughs, sees the others, stops, and is ashamed', then: 'shame', dur: 3, mood: [[0, 'laugh'], [1.3, 'surprise', .8], [1.9, '$then']], see: [[0, '$back'], [1.2, '$on', { hold: true }], [2.2, 'aside']] },
  'to-camera': { ru: 'вы это видели?', doc: 'looks at them, then slowly at the lens, and says nothing', then: 'not-convinced', dur: 2.4, mood: [[0, 'stare', .8], [1.1, '$then']], see: [[0, '$on', { hold: true }], [.9, 'camera', { hold: true }]] },
  'relief': { ru: 'пронесло', doc: 'afraid, holds the breath, and lets it go', then: 'joy', dur: 2.6, mood: [[0, 'fear'], [1.1, 'calm', 1, { face: { lid: .55, round: .6, mouth: .22, raise: .3 } }], [1.95, '$then', .8]], see: [[0, '$on', { hold: true }], [1.1, 'down'], [1.9, '$back']] },
};
const NAMES = [...Object.keys(MASKS), ...Object.keys(BEATS)], ITEM = e => Array.isArray(e) ? e : [0, e];
/** The mood with every mask and beat written out as plain feelings. A feeling that comes before a beat is over cuts it: what is said by hand is stronger */
function unfold(mood) {
  const list = (Array.isArray(mood) ? mood : [[0, mood]]).map(ITEM), out = [], put = (at, name, k = 1, o = {}, tag) => { const M = Object.hasOwn(MASKS, name) && MASKS[name].is; if (!M) return out.push([at, name, k, o, tag]); const scale = w => w && Object.fromEntries(Object.entries(w).map(([n, v]) => [n, v * k])); out.push([at, M[0], M[1] * k, { ...o, ...M[2], ...(M[2] && M[2].with ? { with: scale(M[2].with) } : {}), ...(M[2] && M[2].face ? { face: scale(M[2].face) } : {}) }, tag || name]); };
  list.forEach(([at, name, k, o = {}], i) => { const B = Object.hasOwn(BEATS, name) && BEATS[name]; if (!B) return put(at, name, k, o); const end = list[i + 1] ? list[i + 1][0] : Infinity; for (const [d, n, q = 1, opt] of B.mood) if (at + d < end - 1e-6) put(+(at + d).toFixed(4), n === '$then' ? o.then || B.then : n, q * (k ?? 1), opt, name); }); return out;
}
/** The looks of the beats among the looks said by hand; a look said by hand inside a beat ends the looks of the beat */
function sight(see, mood) {
  const said = see === undefined || see === null ? [] : Array.isArray(see) && Array.isArray(see[0]) ? see : [[0, see]], beats = (Array.isArray(mood) ? mood : [[0, mood]]).map(ITEM).filter(e => Object.hasOwn(BEATS, e[1])); if (!beats.length) return see; let out = [...said];
  for (const [at, name, , o = {}] of beats) { const before = out.filter(l => l[0] < at).pop(), here = said.find(l => l[0] >= at && l[0] < at + BEATS[name].dur && l[0] > 0), back = before ? before[1] : said[0] && said[0][0] <= at ? said[0][1] : 'front', on = o.on ?? back, mine = BEATS[name].see.filter(([d]) => !here || at + d < here[0] - .2).map(([d, to, q]) => [+(at + d).toFixed(4), to === '$on' ? on : to === '$back' ? back : to, ...(q ? [q] : [])]); out = [...out.filter(l => !mine.some(m => Math.abs(m[0] - l[0]) < .2)), ...mine].sort((a, b) => a[0] - b[0]); }
  return out.filter((l, i) => !i || JSON.stringify(l[1]) !== JSON.stringify(out[i - 1][1]) || l[2]);
}
/** What is wrong with the beats of a mood. seconds: how long the shot is, when it is known */
function problems(mood, seconds) {
  const out = [], list = (Array.isArray(mood) ? mood : [[0, mood]]).map(ITEM); list.forEach(([at, name, , o = {}], i) => { const B = Object.hasOwn(BEATS, name) && BEATS[name]; if (!B) return; if (B.on && o.on === undefined) out.push({ message: `"${name}" at ${at}: what is it about?`, fix: `[${at}, "${name}", 1, { "on": "camera" }], or the id of somebody or of a thing` }); const room = (list[i + 1] ? list[i + 1][0] : seconds ?? Infinity) - at; if (room < B.dur) out.push({ message: `"${name}" at ${at} takes ${B.dur} s and has ${room.toFixed(1)}`, fix: 'begin it earlier or give the shot more time: cut short it is only a twitch' }); }); return out;
}

// ---------------------------------------------------------------- can it be seen
// A phone held upright shows 1080 pixels on about seven centimetres, thirty centimetres from the eye. Our choice, checked on the sheets of faces.mjs: a loud feeling is read from a head of 60 pixels, a quiet one from 120
const QUIET = ['polite', 'sweet', 'contempt', 'suspicion', 'smug', 'doubt', 'shame', 'bored', 'sleepy', 'drunk', 'love', 'stare'], SEEN = { loud: 60, quiet: 120 };
const needs = (name, o = {}) => o && o.hide || QUIET.includes(name) ? SEEN.quiet : SEEN.loud;
return { MASKS, BEATS, NAMES, QUIET, SEEN, unfold, sight, problems, needs };
});
