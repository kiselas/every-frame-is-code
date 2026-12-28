// Finds how a hand holds a thing, and checks that no arm does what an arm cannot (63-hands.md).
// Usage: node hold.mjs find <job.json> [--secs 20] [--seed 1] [--out hold.json]
//                                       job: { "thing": { "box": [.4, .05, .75], "p": [-.6, 1.6, .5] }, "side": "R",
//                                              "touch": [[0, 0, -.75], [.1, 0, .75], [-.1, 0, .75], null, null] }   thumb, index, middle, ring, little
//                                       sizes are halves; "can": [radius, half of the height] and "ball": radius go too. The answer goes into Hands: R.set(hold)
//        node hold.mjs check [trick ...]  every trick of the kit, ten moments in every frame: wrists, elbows, cards, table, things, the other hand
// Exit code: 0 fine, 1 something no person can do, 2 the tool failed.
import fs from 'node:fs'; import { findHold, checkTricks, problems } from './hold-lib.mjs';
const [what, ...rest] = process.argv.slice(2), opt = (n, d) => { const i = rest.indexOf('--' + n); return i < 0 ? d : rest[i + 1]; }, fail = m => { console.error(m); process.exit(2); };
if (what === 'check') {
  const R = checkTricks(rest.filter(a => !a.startsWith('--'))); if (!Object.keys(R).length) fail('hold: there is no such trick'); let bad = 0;
  for (const [k, o] of Object.entries(R)) { bad += o.bad; console.log(`${o.bad ? 'BAD ' : 'ok  '} ${k.padEnd(10)} ${o.moments} moments${o.bad ? `, ${o.bad} impossible: ${Object.entries(o.worst).map(([n, [by, f]]) => `${n} by ${by} at frame ${f}`).join(', ')}` : ''}`); } process.exit(bad ? 1 : 0);
} else if (what === 'find' && rest[0]) {
  let job; try { job = JSON.parse(fs.readFileSync(rest[0], 'utf8')); } catch (e) { fail(`hold: ${rest[0]}: ${e.message}`); } const wrong = problems(job); if (wrong.length) fail('hold: ' + wrong.join('\nhold: ')); const secs = +opt('secs', 20); if (!(secs > 0)) fail('hold: --secs is a number of seconds');
  const { faults, ...h } = findHold(job, { ms: secs * 1000, seed: +opt('seed', 1) }), text = JSON.stringify(h, null, 1).replace(/\[\s+([^[\]{}]*?)\s+\]/g, (_, v) => `[${v.replace(/\s+/g, ' ')}]`), out = opt('out');
  if (out) { fs.writeFileSync(out, text + '\n'); console.log(`${out}: the pads miss by ${h.miss}`); } else console.log(text); for (const f of faults) console.error(`hold: not possible: ${f.what} by ${f.by}`); if (faults.length) console.error('hold: move the thing nearer, give the fingers other places or "slide": .2, try --seed 2'); process.exit(faults.length ? 1 : 0);
} else fail('node hold.mjs find <job.json> | check [trick ...]');
