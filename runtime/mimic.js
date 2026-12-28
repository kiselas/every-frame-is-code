// The mimic: what a face does, in numbers that every face of the kit understands (57-mimic.md). Pure, loads in plain Node.
// Three ways in: a feeling by name with a strength, single muscles (brow, raise, lid, smile...), or the 52 numbers of a real face taken from a video (render/motion.mjs).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Mimic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), N = v => v || 0;
// The muscles. brow: -1 worried .. 1 angry; raise: brows up; one: one brow up; lid: 0 open .. 1 shut, below 0 wide; under: the lower lid comes up (the eyes smile); smile: -1.2 .. 1.4; side: a corner of the mouth alone, -1 left, 1 right;
// sneer: the nose wrinkles; blush: red cheeks; glee: the shut eyes laugh, the line goes up; tear: tears run; mouth: open; round: o; pout: lips forward; press: lips together; wide: teeth; look: [x, y]
const FEELINGS = {
  calm: { ru: 'спокойствие', doc: 'nothing', face: {} },
  joy: { ru: 'радость', doc: 'a real smile: the eyes narrow too', face: { smile: 1, under: .95, lid: .1, raise: .2, mouth: .25, blush: .25 } },
  polite: { ru: 'вежливость', doc: 'a smile without the eyes: she is not glad at all', face: { smile: .75, under: 0, lid: -.15, raise: .45, press: .3 } },
  sweet: { ru: 'приторность', doc: 'too kind: brows up, wide eyes, lips forward. Danger', face: { raise: .75, brow: -.25, lid: -.4, pout: .55, smile: .15 } },
  anger: { ru: 'злость', doc: 'brows down and together, the lids press, the lips are thin', face: { brow: 1, raise: -.4, lid: .12, under: .45, smile: -.45, press: .8 } },
  rage: { ru: 'ярость', doc: 'anger that shouts: teeth', face: { brow: 1.2, raise: -.3, lid: -.2, under: .45, smile: -.3, wide: 1, mouth: .6, sneer: .5, blush: .8 } },
  contempt: { ru: 'презрение', doc: 'one corner of the mouth, heavy lids', face: { side: .9, one: .55, lid: .4, brow: .15, smile: .1, press: .3 } },
  disgust: { ru: 'отвращение', doc: 'the nose wrinkles, the upper lip comes up', face: { brow: .7, under: .7, lid: .3, smile: -.85, wide: .2, side: -.35, sneer: 1 } },
  sad: { ru: 'грусть', doc: 'the inner ends of the brows go up', face: { brow: -1.1, raise: .25, lid: .24, smile: -1 } },
  fear: { ru: 'страх', doc: 'brows up and flat, white around the eye', face: { brow: -.55, raise: .9, lid: -.6, wide: .5, mouth: .2 } },
  surprise: { ru: 'удивление', doc: 'everything goes up, the jaw falls. Shorter than a second', face: { raise: 1, lid: -.6, mouth: .65, round: .6 } },
  sleepy: { ru: 'сонливость', doc: 'lids that do not hold', face: { lid: .68, raise: .25, smile: -.15 } },
  drunk: { ru: 'навеселе', doc: 'one lid lower than the other, a smile to one side', face: { lid: .36, wink: .2, raise: .35, one: .3, smile: .45, side: .5, mouth: .12 } },
  suspicion: { ru: 'подозрение', doc: 'narrow eyes, one brow', face: { lid: .34, under: .8, one: .9, brow: .5, smile: -.15, press: .5, side: -.25 } },
  smug: { ru: 'самодовольство', doc: 'knows better', face: { lid: .35, raise: .3, smile: .55, side: .6, under: .2 } },
  laugh: { ru: 'смех', doc: 'the eyes shut and go up, the mouth is open', face: { smile: 1.2, glee: 1, lid: .92, under: 1, raise: .35, mouth: .95, blush: .5 } },
  love: { ru: 'влюблённость', doc: 'soft lids, the brows melt, warm cheeks', face: { smile: .7, brow: -.55, raise: .4, lid: .22, under: .5, blush: .9 } },
  evil: { ru: 'коварство', doc: 'a smile under angry brows: there is a plan', face: { brow: 1.1, raise: -.2, lid: .18, under: .7, smile: .95, side: .35, wide: .35 } },
  shame: { ru: 'стыд', doc: 'red cheeks, worried brows, the lips are pressed. With see: down', face: { brow: -.8, raise: .35, lid: .3, smile: -.1, press: .8, side: .3, blush: 1 } },
  cry: { ru: 'плач', doc: 'the eyes are squeezed, the mouth turns down and opens', face: { brow: -1.25, raise: .15, lid: .72, under: .9, smile: -1.2, mouth: .35, wide: .45, sneer: .35, blush: .6, tear: 1 } },
  pain: { ru: 'боль', doc: 'everything goes to the middle: shut eyes, bared teeth', face: { brow: .8, raise: -.5, lid: .95, under: 1, wide: 1, mouth: .15, smile: -.2, sneer: .9 } },
  bored: { ru: 'скука', doc: 'heavy lids, flat brows, the mouth hangs to one side', face: { lid: .52, raise: .12, side: -.45, smile: -.35 } },
  doubt: { ru: 'сомнение', doc: 'one brow and the lips to one side: is that so?', face: { one: 1, lid: .12, pout: .3, side: .5, press: .45, smile: -.25 } },
  stare: { ru: 'пристальный взгляд', doc: 'does not blink and does not move', face: { lid: -.3, raise: .1, blink: 0 } },
};
/** { anger: .6, smile..: } or 'anger' -> the muscles added up */
function feel(f) { const out = {}; if (!f) return out; for (const [n, k] of Object.entries(typeof f === 'string' ? { [f]: 1 } : f)) { const F = FEELINGS[n]; if (!F) throw new Error(`mimic: no feeling "${n}" (${Object.keys(FEELINGS).join(', ')})`); for (const [m, v] of Object.entries(F.face)) if (m !== 'blink') out[m] = N(out[m]) + v * k; } return out; }
/** The numbers of a real face as muscles. Left and right are ours: the left of the picture. base: the same numbers of the face at rest, taken off */
function real(b, base = {}) {
  const g = n => clamp((N(b[n]) - N(base[n])) / (1 - Math.min(.8, N(base[n])))), two = n => (g(n + 'Left') + g(n + 'Right')) / 2, wide = two('eyeWide'), up = two('browOuterUp'), shut = [g('eyeBlinkRight'), g('eyeBlinkLeft')], l = [N(b.eyeLookInRight) - N(b.eyeLookOutRight), N(b.eyeLookOutLeft) - N(b.eyeLookInLeft)];
  return { brow: clamp(two('browDown') * 1.3 - Math.max(0, g('browInnerUp') - up) * 1.2, -1, 1.2), raise: clamp(up * .8 + g('browInnerUp') * .35), one: (g('browOuterUpLeft') - g('browOuterUpRight')) * .8, lid: Math.min(...shut) - wide * .8, shut, under: two('eyeSquint') * .7, smile: clamp(two('mouthSmile') * 1.3 - two('mouthFrown') * 1.1, -1.2, 1.4), side: clamp(g('mouthSmileLeft') - g('mouthSmileRight') + g('mouthLeft') * -.5 + g('mouthRight') * .5, -1, 1), mouth: clamp(g('jawOpen') * 1.5), pout: clamp(g('mouthPucker') * .9), round: g('mouthFunnel'), press: clamp(two('mouthPress') + g('mouthRollLower') * .5), sneer: two('noseSneer'), blush: 0, glee: 0, wide: clamp(two('mouthStretch') * .7 + two('mouthUpperUp') * .6 + two('mouthLowerDown') * .4), look: [clamp((l[0] + l[1]) / 1.2, -1, 1), clamp(two('eyeLookUp') - two('eyeLookDown'), -1, 1)] };
}
/** Muscles over muscles: what is said by hand goes on top of a feeling */
const MUSCLES = ['brow', 'raise', 'one', 'lid', 'under', 'smile', 'side', 'mouth', 'round', 'pout', 'press', 'wide', 'wink', 'sneer', 'blush', 'glee', 'tear'];
function face(s) { const f = feel(s.feel), out = {}; for (const m of MUSCLES) out[m] = N(f[m]) + N(s[m]); out.wide += N(s.grin) * .8; out.look = s.look || [0, 0]; out.shut = s.shut; out.blink = clamp(N(s.blink)); return out; }
/** Muscles as the shapes of a VRoid face */
function shapes(s) {
  const f = face(s), o = {}, add = (n, v) => { if (v > .001) o[n] = clamp(N(o[n]) + v, 0, /^EYE_Close/.test(n) ? 1 : 1.35); }, lid = clamp(Math.max(f.lid, 0)), eye = i => clamp(Math.max(f.shut ? f.shut[i] : lid, f.blink) + (i ? 0 : N(f.wink)));
  add('BRW_Angry', f.brow + f.sneer * .3); add('MTH_Angry', f.sneer * .35); add('BRW_Sorrow', -f.brow * .4); add('KIT_Worry', -f.brow * .95); add('BRW_Surprised', f.raise); add('KIT_Brow_' + (f.one > 0 ? 'R' : 'L'), Math.abs(f.one) * 1.1); add('KIT_Frown_brow_' + (f.one > 0 ? 'L' : 'R'), Math.abs(f.one) * .35); add('EYE_Spread', -f.lid * 1.5); add('EYE_Surprised', Math.max(0, -f.lid - .3) * f.raise * 1.2); const J = clamp(f.glee) * (1 - f.blink), R = eye(0) * (1 - J), L = eye(1) * (1 - J); add('EYE_Joy', Math.max(J, f.under * .35 * (1 - f.blink))); add('EYE_Close_R', R); add('EYE_Close_L', L); add('EYE_Angry', f.brow * .55 * (1 - Math.max(R, L)));
  const open = clamp(f.mouth), q = 1 - open * .4; add('MTH_A', open * (1 - f.round * .7)); add('MTH_O', f.round * Math.max(.35, open)); add('MTH_U', f.pout * .8 * q); add('MTH_I', f.wide * .75 * q); add('MTH_Fun', f.smile * .9 * q); add('MTH_Joy', f.smile * f.wide * .4); /* the corners each by itself: the KIT shapes of avatar.js */ const down = Math.max(0, -f.smile), up = Math.abs(f.side), way = f.side > 0 ? ['R', 'L'] : ['L', 'R']; add('KIT_Frown_L', down * 1.05); add('KIT_Frown_R', down * 1.05); if (f.smile > -.3) { add('KIT_Smile_' + way[0], up * 1.1); add('KIT_Frown_' + way[1], up * .3); } else add('KIT_Frown_' + way[0], up * .5); add('MTH_Angry', down * f.sneer * .3); add('KIT_Press', f.press * (1 - open)); return o;
}
return { FEELINGS, MUSCLES, feel, real, face, shapes };
});
