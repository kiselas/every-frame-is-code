// Ready characters for a sketch (47-cast.md): who they are, what they wear and hold, how they behave when the author does not say, and the line everybody knows them by.
//
//   "cast": { "yard": "janitor", "till": "cashier" }          a name from CAST, wherever a design of puppets.js can stand
//   "cast": { "yard": { "preset": "janitor", "outfit": "#445566" } }     the same with something changed
//
// CAST[name] = { doc, profile, holds, home, says: { en, ru }, manner }
//   profile: the fields of Puppets.profile; holds: a thing in the outer hand (HOLDS); home: the sets where nobody wonders why they are there
//   manner: how they act by themselves. talk, ask, insist, short: what they do while they say such a line; punch, sign: the punchline, their own line;
//     react, punched: what they do while the other speaks, and when the other says the punchline. All are words of the sketch's ACTS.
//     smile, brow, raise, pitch, lean: the face and the body at rest; scan: they look around; nod: the head never rests; sway, tempo: how much and how fast they breathe and rock
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./klodik.js')); else root.Cast = factory(root.Klodik);
})(typeof self !== 'undefined' ? self : this, function (Klodik) {
'use strict';
const CAST = {
  cashier: {
    doc: 'the cashier: a red waistcoat, a high bun, glasses. Nothing in this world can surprise her', holds: 'scanner', home: ['supermarket', 'mall', 'gas'], says: { en: 'Need a bag?', ru: 'Пакет нужен?' },
    profile: { type: 'host', name: 'Cashier', skin: '#f6c09a', hair: '#8c3b2a', outfit: '#cf4034', accent: '#f6d24a', trim: '#3c7a4a', iris: '#2c2a3a', haircut: 'bun', costume: 'cardigan', accessory: 'none', face: 'glasses' },
    manner: { talk: 'deadpan', ask: 'deadpan', short: 'deadpan', insist: 'sigh', punch: 'deadpan', sign: 'deadpan', react: 'deadpan', punched: 'viewer', smile: -.1, raise: -.2, sway: .5, tempo: .7 },
  },
  janitor: {
    doc: 'the yard keeper: an orange vest, a hat with one ear up, a broom. Promises something big, everybody believes it, then takes it back and walks away', holds: 'broom', home: ['yard', 'street', 'housing'], says: { en: 'I was only joking.', ru: 'Да я ж пошутил.' },
    profile: { type: 'host', name: 'Janitor', skin: '#e0a27c', hair: '#4a3a34', outfit: '#4a5a6c', accent: '#f07a28', trim: '#6b5444', iris: '#33291f', haircut: 'crop', costume: 'vest', accessory: 'ushanka', face: 'moustache' },
    manner: { talk: 'lean-in', ask: 'doubt', short: 'nod', insist: 'insist', punch: 'deadpan', sign: 'shrug', react: 'listen', punched: 'laugh', smile: .3, tilt: .5, sway: 1.5, tempo: .8, lean: .12 },
  },
  guard: {
    doc: 'the security guard: a cap, a tie, a radio. Guards the place from everybody, the owner too', holds: 'radio', home: ['mall', 'supermarket', 'office', 'school'], says: { en: 'Not allowed.', ru: 'Не положено.' },
    profile: { type: 'host', name: 'Guard', skin: '#d99a72', hair: '#2a2526', outfit: '#2f3b4f', accent: '#e8c04a', trim: '#1d2634', iris: '#251f1c', haircut: 'crop', costume: 'uniform', accessory: 'cap', face: 'none' },
    manner: { talk: 'no', ask: 'doubt', short: 'no', insist: 'angry', punch: 'deadpan', sign: 'no', react: 'doubt', punched: 'freeze', smile: -.35, brow: -.5, scan: .3, sway: .4, tempo: .8, pitch: -.05 },
  },
  plumber: {
    doc: 'the plumber: overalls, a moustache, a wrench. The one before him did everything wrong', holds: 'wrench', home: ['housing', 'kitchen', 'yard'], says: { en: 'Who installed this?', ru: 'Кто вам это делал?' },
    profile: { type: 'host', name: 'Plumber', skin: '#f0b088', hair: '#6a4a34', outfit: '#3f6fa3', accent: '#f0c24a', trim: '#24364c', iris: '#2f2a28', haircut: 'bald', costume: 'classic', accessory: 'none', face: 'moustache' },
    manner: { talk: 'think', ask: 'facepalm', short: 'nod', insist: 'insist', punch: 'deadpan', sign: 'facepalm', react: 'doubt', punched: 'shrug', smile: 0, tilt: .4, sway: 1, tempo: .8 },
  },
  clerk: {
    doc: 'the clerk at the window: a neat scarf, a folder, a smile that never moves', holds: 'folder', home: ['services', 'post', 'housing', 'office'], says: { en: 'You need another window.', ru: 'Вам в другое окно.' },
    profile: { type: 'host', name: 'Clerk', skin: '#fbbd94', hair: '#3a2a2e', outfit: '#f1e7da', accent: '#c8623f', trim: '#7a4636', iris: '#3a2c28', haircut: 'sweep', costume: 'uniform', accessory: 'star', face: 'none' },
    manner: { talk: 'offer', ask: 'ask', short: 'nod', insist: 'offer', punch: 'offer', sign: 'offer', react: 'nod', punched: 'freeze', smile: .8, raise: .25, sway: .6, tempo: 1.1 },
  },
  attendant: {
    doc: 'the man at the petrol station: a cap, a warm jacket, a nozzle. Would like to talk', holds: 'nozzle', home: ['gas', 'street'], says: { en: 'Fill it up?', ru: 'До полного?' },
    profile: { type: 'host', name: 'Attendant', skin: '#b87a54', hair: '#2b2220', outfit: '#3f7fb5', accent: '#f6d24a', trim: '#e9edf0', iris: '#2a211c', haircut: 'crop', costume: 'jacket', accessory: 'snapback', face: 'beard' },
    manner: { talk: 'talk', ask: 'ask', short: 'nod', insist: 'cheer', punch: 'proud', sign: 'ask', react: 'nod', punched: 'laugh', smile: .6, sway: 1.4, tempo: 1.2 },
  },
  granny: {
    doc: 'the granny from the bench: a headscarf, a cardigan, a stick. The best security system of the house', holds: 'stick', home: ['yard', 'clinic', 'post', 'forest'], says: { en: 'I see everything.', ru: 'Я всё вижу.' },
    profile: { type: 'host', name: 'Granny', skin: '#f3c3a4', hair: '#d8d6d2', outfit: '#7d5ba6', accent: '#d9574a', trim: '#f0e2c8', iris: '#3f5a6a', haircut: 'bun', costume: 'cardigan', accessory: 'headscarf', face: 'glasses' },
    manner: { talk: 'lean-in', ask: 'doubt', short: 'nod', insist: 'angry', punch: 'viewer', sign: 'viewer', react: 'doubt', punched: 'shock', smile: .1, tilt: .6, nod: .05, sway: .7, tempo: .7, lean: .1 },
  },
  nurse: {
    doc: 'the doctor from the front desk: a white coat, a cap, a clipboard. Has seen worse', holds: 'clipboard', home: ['clinic', 'school'], says: { en: 'No appointments left.', ru: 'Талонов нет.' },
    profile: { type: 'host', name: 'Doctor', skin: '#c98a62', hair: '#2f2530', outfit: '#f2f5f3', accent: '#3f9a78', trim: '#5a6b78', iris: '#2a2522', haircut: 'bob', costume: 'coat', accessory: 'medcap', face: 'none' },
    manner: { talk: 'talk', ask: 'doubt', short: 'deadpan', insist: 'no', punch: 'deadpan', sign: 'no', react: 'listen', punched: 'facepalm', smile: 0, raise: -.1, sway: .6, tempo: .9 },
  },
  postie: {
    doc: 'the one from the post office: a blue cap, a letter. Your parcel is here, somewhere', holds: 'letter', home: ['post', 'yard', 'door'], says: { en: 'Got your passport?', ru: 'Паспорт с собой?' },
    profile: { type: 'host', name: 'Postie', skin: '#ffb68c', hair: '#c9823c', outfit: '#2f62a8', accent: '#f1f3f4', trim: '#23406c', iris: '#2f4a5a', haircut: 'bob', costume: 'uniform', accessory: 'cap', face: 'none' },
    manner: { talk: 'talk', ask: 'ask', short: 'nod', insist: 'plead', punch: 'shrug', sign: 'ask', react: 'think', punched: 'shrug', smile: .15, sway: .9, tempo: .9 },
  },
  courier: {
    doc: 'the courier: a yellow jacket, a box on the back as big as a fridge. Is always already here', holds: 'phone', home: ['door', 'yard', 'office', 'street', 'mall'], says: { en: 'I am at your door.', ru: 'Я уже у двери.' },
    profile: { type: 'host', name: 'Courier', skin: '#a8683f', hair: '#1f1a20', outfit: '#f2c230', accent: '#2b2f38', trim: '#3a3f4a', iris: '#231c18', haircut: 'quiff', costume: 'courier', accessory: 'none', face: 'none' },
    manner: { talk: 'talk', ask: 'ask', short: 'nod', insist: 'panic', punch: 'proud', sign: 'proud', react: 'nod', punched: 'shock', smile: .4, scan: .22, sway: 1.8, tempo: 1.9 },
  },
};
// Klodik in all his clothes (54-klodik.md)
if (Klodik) for (const [name, k] of Object.entries(Klodik.KLODIKS)) CAST[name] = { doc: k.doc, holds: k.holds || null, home: k.home || ['plain', 'office', 'street', 'kitchen'], says: k.says, profile: { ...Klodik.profile(name) }, manner: { ...Klodik.MANNER } };
Object.values(CAST).forEach(c => { Object.freeze(c.profile); Object.freeze(c.manner); Object.freeze(c); }); Object.freeze(CAST);

// What a hand holds. ({ box, cyl, group, n, c }, hand, s): the hand is about .5 wide around 0; s: -1 the left side of the picture, 1 the right one.
const HOLDS = {
  scanner: ({ box, c, n }, h) => { box(h, n('#2b2f38'), 0, .42, .1, .26, .62, .3); box(h, n('#3c424e'), 0, .84, .2, .44, .34, .66); box(h, '#ff5a48', 0, .84, .55, .32, .14, .04, true); },
  broom: ({ box, cyl, n }, h) => { cyl(h, n('#a87a4a'), 0, .9, .06, .085, 5.4); box(h, n('#6b4a2e'), 0, 3.55, .06, .4, .2, .4); for (let i = 0; i < 7; i++) { const b = box(h, n(i % 2 ? '#d9a94e' : '#c08f3a'), (i - 3) * .13, 4.12, .06 + (i % 2) * .1, .17, 1.1 + (i % 3) * .14, .3); b.rotation.z = -(i - 3) * .09; } },
  radio: ({ box, cyl, n }, h) => { box(h, n('#23262e'), 0, .55, .1, .4, .9, .32); box(h, n('#6d7683'), 0, .68, .27, .26, .3, .02); box(h, '#7fe08a', -.1, .36, .27, .08, .08, .03, true); cyl(h, n('#23262e'), .12, 1.3, .1, .04, .7); },
  wrench: ({ box, group, n }, h, s) => { const g = group(h, 0, .1, .12); g.rotation.z = -s * .2; box(g, n('#d9483b'), 0, .55, 0, .26, 1.5, .2); box(g, n('#aeb6bf'), 0, 1.42, 0, .3, .44, .24); box(g, n('#aeb6bf'), .22, 1.66, 0, .62, .18, .26); box(g, n('#aeb6bf'), .3, 1.98, 0, .5, .2, .26); box(g, n('#aeb6bf'), -.06, 1.84, 0, .2, .5, .26); },
  folder: ({ box, group, n, c }, h, s) => { const g = group(h, 0, .5, .16); g.rotation.z = s * .12; box(g, n('#b8573f'), 0, .28, 0, 1.1, 1.4, .12); box(g, '#ffffff', .04, .32, .08, .96, 1.24, .05); for (let i = 0; i < 4; i++) box(g, n('#8d99a8'), -.05, .72 - i * .22, .115, .6 - (i % 2) * .14, .06, .01); },
  nozzle: ({ box, group, n }, h, s) => { const g = group(h, 0, .2, .14); g.rotation.z = s * .3; box(g, n('#5a9367'), 0, .3, 0, .34, 1, .34); box(g, n('#23262e'), 0, .84, 0, .4, .3, .4); box(g, n('#c3c9cf'), -s * .42, 1.02, 0, .8, .14, .16); box(g, n('#c3c9cf'), -s * .84, .92, 0, .14, .34, .16); box(g, n('#23262e'), -s * .26, .34, 0, .06, .6, .1); },
  stick: ({ box, cyl, n }, h, s) => { cyl(h, n('#7a5238'), 0, -.2, .1, .085, 2.4); box(h, n('#7a5238'), -s * .2, 1.02, .1, .62, .17, .2); box(h, n('#5a3a28'), -s * .48, .9, .1, .17, .22, .2); },
  clipboard: ({ box, group, n }, h, s) => { const g = group(h, 0, .5, .16); g.rotation.z = s * .1; box(g, n('#a87a4a'), 0, .3, 0, 1.06, 1.44, .08); box(g, '#ffffff', 0, .24, .06, .9, 1.2, .04); box(g, n('#aeb6bf'), 0, .96, .09, .46, .18, .08); for (let i = 0; i < 4; i++) { box(g, n('#d9574a'), -.32, .6 - i * .26, .09, .1, .1, .01); box(g, n('#8d99a8'), .08, .6 - i * .26, .09, .5, .06, .01); } },
  letter: ({ box, group, n }, h, s) => { const g = group(h, 0, .45, .2); g.rotation.z = -s * .14; box(g, '#ffffff', 0, .2, 0, 1.2, .8, .06); for (const q of [-1, 1]) box(g, n('#c3cedb'), q * .28, .34, .04, .66, .05, .02).rotation.z = q * .5; box(g, n('#d9574a'), .4, .04, .045, .2, .24, .02); },
  phone: ({ box, c }, h) => { box(h, '#23262e', 0, .5, .16, .56, 1.04, .1); box(h, c.glow, 0, .52, .22, .46, .86, .02, true); box(h, '#d9483b', 0, .62, .235, .16, .2, .02, true); },
};
const norm = s => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** Is this the line everybody knows the character by? */
const isOwn = (name, text) => !!CAST[name] && Object.values(CAST[name].says).some(s => norm(s) === norm(text));

return { CAST, HOLDS, isOwn };
});
