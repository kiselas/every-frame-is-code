// node --test bench/test/bench.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isExcluded, stripSkill, buildTask, toolPaths, describeLook, paletteDistance, meanPalette, motionStats, summarize, blindOrder, slug } from '../lib.mjs';
import { analyzeFrames } from '../../render/qa-lib.mjs';

const here = f => fileURLToPath(new URL(f, import.meta.url));
const prompts = JSON.parse(fs.readFileSync(here('../prompts.json'), 'utf8'));
const arms = JSON.parse(fs.readFileSync(here('../arms.json'), 'utf8'));
const one = (r, g, b) => { const p = new Float64Array(512); p[r * 64 + g * 8 + b] = 1; return p; };

test('the task files are well formed', () => {
  assert.equal(new Set(prompts.map(p => p.id)).size, prompts.length);
  for (const p of prompts) {
    assert.ok(p.id === slug(p.id) && p.text.length > 20, p.id);
    assert.ok(p.W > 0 && p.H > 0 && p.FPS > 0 && p.duration > 0 && typeof p.audio === 'boolean', p.id);
  }
  assert.ok(arms.bare && arms.bare.kit === false && arms.kit && arms.kit.kit === true);
  for (const [id, a] of Object.entries(arms)) assert.ok(a.title && typeof a.kit === 'boolean' && (!a.exclude || a.kit), id);
});

test('an ablation removes the files it names and nothing else', () => {
  const ex = arms['kit-tools-only'].exclude;
  assert.ok(isExcluded('03-visual-style.md', ex));
  assert.ok(!isExcluded('00-agent-brief.md', ex));
  assert.ok(!isExcluded('runtime/README.md', ex) && !isExcluded('SKILL.md', ex));
  assert.ok(isExcluded('04-motion-easing.md', arms['kit-no-style'].exclude) && !isExcluded('05-transitions.md', arms['kit-no-style'].exclude));
});

test('SKILL.md loses the references to removed files', () => {
  const skill = ['1. Read `00-agent-brief.md` in full.', '   - any video: `01-pipeline.md`, `04-motion-easing.md`, `06-montage.md`;', '   - choosing a style: `03-visual-style.md`;', '   - 3D: `11-threejs.md`;'].join('\n');
  const out = stripSkill(skill, ['03-visual-style.md', '04-motion-easing.md']);
  assert.ok(!/03-visual|04-motion|choosing a style/.test(out));
  assert.match(out, /any video: `01-pipeline.md`, `06-montage.md`;/);
  assert.match(out, /11-threejs/);
  assert.equal(stripSkill(skill, []), skill);
});

test('both arms get the same task, and only the kit arm is pointed at the kit', () => {
  const p = prompts[0], bare = buildTask(p, arms.bare, toolPaths(arms.bare)), kit = buildTask(p, arms.kit, toolPaths(arms.kit));
  assert.ok(bare.startsWith(p.text) && kit.startsWith(p.text));
  assert.ok(!/motion-kit/.test(bare) && /motion-kit\/SKILL\.md/.test(kit));
  const same = s => s.replace(/motion-kit\/render\/|tools\//g, '').split('\n').filter(l => !/motion-kit skill/.test(l)).join('\n').replace(/\n\n\n/g, '\n\n');
  assert.equal(same(kit), same(bare));
  assert.ok(!/__renderAudio/.test(buildTask(prompts.find(q => !q.audio), arms.bare, toolPaths(arms.bare))));
});

test('a palette is read as a look', () => {
  const navy = describeLook(one(0, 0, 2)), cream = describeLook(one(7, 6, 5)), black = describeLook(one(0, 0, 0));
  assert.equal(navy.dark, 1); assert.equal(navy.darkBlue, 1);
  assert.equal(cream.dark, 0); assert.equal(cream.darkBlue, 0);
  assert.equal(black.dark, 1); assert.equal(black.darkBlue, 0);
  assert.equal(describeLook(meanPalette([one(7, 0, 0), one(0, 7, 0), one(0, 0, 7)])).hues, 3);
  assert.equal(paletteDistance(one(7, 0, 0), one(7, 0, 0)), 0);
  assert.equal(paletteDistance(one(7, 0, 0), one(0, 0, 7)), 1);
});

test('motion is read off the frames', () => {
  // 4x4 gray frames at 10 fps, 6 s: 2 s moving, 3 s held, 1 s moving with one hard cut
  const fps = 10, n = 60, buf = Buffer.alloc(16 * n);
  for (let i = 0; i < n; i++) {
    const t = i / fps, base = t < 2 ? 40 + i * 4 : t < 5 ? 120 : i === 55 ? 250 : 120 + (i - 50) * 6 + (i > 55 ? 100 : 0);
    for (let k = 0; k < 16; k++) buf[i * 16 + k] = Math.min(255, base + (k % 2 ? 0 : 1));
  }
  const m = motionStats(analyzeFrames(buf, 4, 4, fps));
  assert.ok(m.frame0 >= 1, 'the opening moves');
  assert.equal(m.dead, 1);
  assert.ok(m.longestStill > 2 && m.longestStill < 3.2, String(m.longestStill));
  assert.ok(m.still > .4 && m.still < .75, String(m.still));
  assert.equal(m.black, 0);
});

test('the summary has one row per model and arm, and compares palettes across tasks', () => {
  const cell = (prompt, arm, palette, extra = {}) => ({ prompt, model: 'm', arm, wantsAudio: true, agent: { costUsd: 1, minutes: 10, turns: 20 },
    metrics: { delivered: true, rendered: true, sizeOk: true, lengthOk: true, hasAudio: arm === 'kit', motion: { frame0: 2, still: .1, dead: 0, black: 0, cuts: 3 }, look: { ...describeLook(palette), variety: .2 }, palette, ...extra } });
  const rows = summarize([cell('a', 'bare', one(0, 0, 2)), cell('b', 'bare', one(0, 0, 2)), cell('a', 'kit', one(7, 6, 5)), cell('b', 'kit', one(1, 4, 3)),
    { prompt: 'c', model: 'm', arm: 'kit', wantsAudio: false, agent: null, metrics: { delivered: false, rendered: false } }]);
  const bare = rows.find(r => r.arm === 'bare'), kit = rows.find(r => r.arm === 'kit');
  assert.equal(rows.length, 2);
  assert.equal(bare.sameness, 1); assert.equal(kit.sameness, 0);
  assert.equal(bare.darkBlue, 1); assert.equal(bare.sound, '0/2'); assert.equal(kit.sound, '2/2');
  assert.equal(kit.films, 3); assert.equal(kit.rendered, 2); assert.equal(kit.costUsd, 1);
});

test('the blind order is stable and depends on the seed', () => {
  const a = blindOrder(['bare', 'kit'], 'run|explainer|sonnet');
  assert.deepEqual(a, blindOrder(['kit', 'bare'], 'run|explainer|sonnet'));
  const seeds = Array.from({ length: 40 }, (_, i) => blindOrder(['bare', 'kit'], 'run|' + i)[0]);
  assert.ok(seeds.includes('bare') && seeds.includes('kit'));
});
