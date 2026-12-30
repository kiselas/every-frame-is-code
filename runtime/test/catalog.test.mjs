// node --test runtime/test/catalog.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { catalog } from '../../render/catalog.mjs';

const require = createRequire(import.meta.url), read = f => fs.readFileSync(new URL('../../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), page = catalog();
const row = what => page.split('\n').find(l => l.startsWith(`- **${what}**`)).split('): ')[1].match(/[a-z][\w-]*/g);
const messages = (problems, p) => problems(p).map(x => x.message).filter(m => /unknown character|the cast/.test(m));

test('CATALOG.md says what the code can do', () => assert.equal(read('CATALOG.md'), page, 'run: node render/catalog.mjs'));

test('an agent is sent to the catalogue first', () => {
  assert.match(read('SKILL.md'), /1\. Read `CATALOG\.md`/);
  assert.match(read('AGENTS.md'), /CATALOG\.md/);
  assert.match(read('CLAUDE.md'), /^@CATALOG\.md$/m);
});

test('who fits where: the blocks agree with the page', () => {
  const play = require('../blocks-play.js').problems, scene = require('../blocks-stage.js').problems, inPlay = as => messages(play, { who: [{ as }] }), inScene = as => messages(scene, { cast: { a: as, b: 'guard' } });
  for (const kind of ['block people', 'Klodik', 'cats and dogs']) for (const as of row(kind)) { assert.deepEqual(inPlay(as), [], as); assert.deepEqual(inScene(as), [], as); }
  for (const kind of ['dolls', 'people']) for (const as of row(kind)) { assert.deepEqual(inPlay(as), [], as); assert.ok(inScene(as).length, `${as} plays in a scene now: say so in render/catalog.mjs`); }
  for (const as of row('block people without a job')) { assert.deepEqual(inScene(as), [], as); assert.ok(inPlay(as).length, `${as} works in play now: say so in render/catalog.mjs`); }
});
