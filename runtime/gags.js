// Ready jokes for a scene (51-gags.md): one line of the script instead of ten. { "gag": "knock-off", "who": "cat", "to": "ann" } becomes acts before the scene is compiled,
// so its steps are counted, filmed and checked like any other, and the acts around it stay yours. Loads in plain Node.
//
//   GAGS[name] = { doc, who: 'pet' | 'person' | 'any', what: the thing when the author names none, to: is somebody else needed, acts(a, has) -> [acts] }
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Gags = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const GAGS = {
  'knock-off': { doc: 'a cat on the table pushes a thing to the edge, looks at its owner, pushes again. It falls. The cat washes a paw', who: 'pet', what: 'vase', to: true,
    acts: a => [{ who: a.who, do: 'knock', what: a.what, to: a.to, times: a.times }, { who: a.who, do: 'lick', after: .5, dur: 2, look: 'camera' }] },
  steal: { doc: 'creeps up, tears the food out of a hand and runs off with it', who: 'any', what: 'sausage', to: true,
    acts: a => [{ who: a.who, do: 'sneak', to: a.to, dur: 1.8 }, { who: a.who, do: 'snatch', what: a.what, from: a.to, to: a.away || 'off-left' }, { who: a.to, do: 'jump', with: true, after: 1 }] },
  fetch: { doc: 'throws a stick, the dog brings it back. And does not give it back', who: 'person', what: 'branch', to: true,
    acts: a => [{ who: a.who, do: 'throw', what: a.what, to: a.away || [3.6, 2.6] }, { who: a.to, do: 'take', what: a.what, fast: true, with: true, after: .8 }, { who: a.to, do: 'run', to: a.who }, { who: a.to, do: 'tease', what: a.what, to: a.who, times: a.times || 2 }] },
  'pie-face': { doc: 'a cream pie in the face, and a pause', who: 'person', what: 'pie', to: true, acts: a => [{ who: a.who, do: 'show', what: a.what, dur: 1 }, { who: a.who, do: 'throw', what: a.what, to: a.to, hit: true }, { who: a.to, do: 'turn', face: 'camera', after: .5 }] },
  'cake-slip': { doc: 'carries a cake with great care, slips, and the cake comes down on the face', who: 'person', what: 'cake', to: false, acts: a => [{ who: a.who, do: 'walk', to: a.to || 'centre', carry: a.what }, { who: a.who, do: 'slip' }, { who: a.who, do: 'situp', after: .7 }] },
  'hot-potato': { doc: 'two of them throw a thing to each other, faster and faster, until it breaks', who: 'person', what: 'vase', to: true,
    acts: a => { const n = a.times || 4, out = []; for (let i = 0; i < n; i++) out.push({ who: i % 2 ? a.to : a.who, do: 'throw', what: a.what, to: i % 2 ? a.who : a.to }); return [...out, { who: n % 2 ? a.to : a.who, do: 'drop', what: a.what, after: .1 }]; } },
  'if-it-fits': { doc: 'an expensive present; the cat takes the box', who: 'pet', what: 'carton', to: false, acts: a => [...(a.to ? [{ who: a.to, do: 'put', what: a.what, to: a.on || [0, 1.9] }] : []), { who: a.who, do: 'walk', to: a.what, near: true }, { who: a.who, do: 'wiggle', dur: .9 }, { who: a.who, do: 'leap', to: a.what }, { who: a.who, do: 'lie', look: 'camera', dur: 1 }] },
  guilty: { doc: 'comes in, sees what is broken on the floor; the dog knows nothing about it', who: 'pet', what: 'vase', to: true, acts: a => [{ who: a.who, do: 'knock', what: a.what, to: a.to, times: 1 }, { who: a.to, do: 'walk', to: a.who, with: true, after: 1.2 }, { who: a.who, do: 'guilty', dur: 2.6 }] },
  'only-pet': { doc: 'asks to be stroked, enjoys it, then it is enough: a paw', who: 'pet', what: null, to: true, acts: a => [{ who: a.who, do: 'walk', to: a.to }, { who: a.to, do: 'stroke', what: a.who, dur: 2.2 }, { who: a.who, do: 'swipe' }, { who: a.to, do: 'flinch', with: true, after: .25 }] },
};
/** The acts with every gag written out. An error names the gag. */
function expand(acts, isPet = () => false) {
  if (!Array.isArray(acts) || !acts.some(a => a && a.gag)) return acts;
  return acts.flatMap((a, i) => {
    if (!a || !a.gag) return [a]; const g = GAGS[a.gag]; if (!g) throw new Error(`act ${i + 1}: unknown gag "${a.gag}" (${Object.keys(GAGS).join(', ')})`);
    if (g.to && !a.to) throw new Error(`act ${i + 1}: the gag "${a.gag}" needs "to": the other one`); if (g.who === 'pet' && !isPet(a.who)) throw new Error(`act ${i + 1}: the gag "${a.gag}" is for a cat or a dog in "who"`); if (g.who === 'person' && isPet(a.who)) throw new Error(`act ${i + 1}: the gag "${a.gag}" needs a person in "who"`);
    const out = g.acts({ ...a, what: a.what || g.what }).map(x => Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined))); for (const k of ['at', 'after', 'with']) if (a[k] !== undefined) out[0][k] = a[k]; return out;
  });
}
return { GAGS, expand };
});
