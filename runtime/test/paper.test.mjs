import test from 'node:test';
import assert from 'node:assert/strict';
import Paper from '../paper.js';
import { pageURL } from '../../render/page-url.mjs';

test('hinge is seekable, has a small rebound, latches and comes to rest flat', () => {
  const pose = t => Paper.hinge(t, 1, 1, 4);
  const samples = Array.from({ length: 501 }, (_, i) => pose(i / 100));
  assert.deepEqual([pose(-1), pose(1), pose(2), pose(4), pose(4.81)], [0, 0, 1, 1, 0]);
  assert.ok(Math.max(...samples) > 1.08 && Math.max(...samples) < 1.13);
  assert.equal(pose(1.35), samples[135]);
  const fall = samples.slice(400);
  assert.ok(fall.every((v, i) => !i || v <= fall[i - 1]));
  assert.throws(() => Paper.hinge(0, 1, 1, 1.5), RangeError);
});

test('the crease stays on the page and the cast lands on the same axis', () => {
  for (const yaw of [-.25, 0, .3]) {
    const { face, ground, shadow } = Paper.projection(0, yaw);
    assert.deepEqual(face, ground);
    assert.deepEqual(shadow, ground);
    for (const p of [.1, .5, 1, 1.1]) {
      const pose = Paper.projection(p, yaw);
      for (const m of [pose.face, pose.shadow]) assert.deepEqual(m.slice(0, 2), ground.slice(0, 2));
    }
  }
  const upright = Paper.projection(1, 0, .6, .75, .5);
  assert.equal(upright.face[3], Math.cos(.6));
  assert.equal(upright.shadow[2], -.75);
  assert.ok(Math.abs(upright.shadow[3] + .5*Math.sin(.6)) < 1e-12);
});

test('local render paths keep names and parameters, including repeated values', () => {
  const file = 'demo #2.html';
  const base = new URL(pageURL(file));
  assert.equal(base.search, '?render');
  assert.ok(decodeURIComponent(base.pathname).endsWith('/' + file));
  const variant = new URL(pageURL(file + '?print=frost&render=no&x=a%26b&x=c'));
  assert.equal(variant.pathname, base.pathname);
  assert.deepEqual([...variant.searchParams], [['render',''], ['print','frost'], ['x','a&b'], ['x','c']]);
});
