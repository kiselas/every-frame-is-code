import test from 'node:test';
import assert from 'node:assert/strict';
import Paint from '../paint.js';

// Record actual draw commands, including grain placement. No browser dependency.
function trace(draw) {
  const ops = [];
  const ctx = { globalAlpha: 1 };
  for (const name of ['save', 'restore', 'beginPath', 'closePath', 'moveTo', 'lineTo',
    'arc', 'fill', 'stroke', 'fillRect', 'translate', 'rotate', 'clip', 'quadraticCurveTo']) {
    ctx[name] = (...args) => {
      assert.ok(args.every(Number.isFinite));
      ops.push([name, ...args]);
    };
  }
  draw(ctx);
  return ops;
}

test('reveal follows travelled distance across unequally spaced pressure samples', () => {
  const s = Paint.stroke([[0, 0, 0], [1, 0, .1], [10, 0, 1], [10, 30, 0]], { smooth: 0, width: 9 });
  assert.equal(s.length, 40);
  assert.equal(s.at(.125).x, 5);
  assert.ok(Math.abs(s.at(.125).width - 4.5) < 1e-8);
  assert.equal(s.at(.5).y, 10);
  assert.ok(Math.abs(s.at(.5).width - 6) < 1e-8);
  assert.equal(s.at(5).pressure, 0);
  assert.equal(s.at(-1).x, 0);
  assert.deepEqual(trace(ctx => s.draw(ctx, 0)), []);
  const tip = trace(ctx => s.draw(ctx, .5)).filter(op => op[0] === 'arc').at(-1);
  assert.deepEqual(tip.slice(1, 3), [10, 10]);
  assert.ok(Math.abs(tip[3] - 3) < 1e-8);
});

test('a corner rounds smoothly and a repeated pen sample gives one pressure dot', () => {
  const s = Paint.stroke([[2, 0], [32, 0], [32, 30]], { step: .5 });
  const a = s.at(.499), b = s.at(.501);
  assert.ok(b.x > a.x && b.y > a.y);
  assert.ok(Math.abs((b.x - a.x) - (b.y - a.y)) < .001);
  const dot = Paint.stroke([[2, 3], [2, 3, .25]], { width: 12 });
  assert.equal(dot.length, 0);
  assert.deepEqual(trace(ctx => dot.draw(ctx)).filter(op => op[0] === 'arc'),
    [['arc', 2, 3, 1.5, 0, 2 * Math.PI]]);
});

for (const tool of ['pencil', 'charcoal']) {
  test(tool + ' grain remains fixed on backwards seeks and partial strokes', () => {
    const make = seed => Paint.stroke([[2, 4], [6, 12], [23, 8]], { tool, seed, width: 6 });
    const s = make(9);
    const marks = (s, u) => trace(ctx => s.draw(ctx, u)).filter(op => op[0] === 'fillRect');
    const before = marks(s, .4);
    assert.ok(before.length > 10);
    assert.deepEqual(marks(s, 1).slice(0, before.length), before);
    assert.deepEqual(marks(s, .4), before);
    assert.deepEqual(marks(make(9), .4), before);
    assert.notDeepEqual(marks(make(10), .4), before);
  });
}

const shape = [[1, 2], [40, 4], [30, 22], [8, 24]];
test('washes and hatches have independent, repeatable seeds and clip boundaries', () => {
  for (const draw of [Paint.wash, Paint.hatch]) {
    const render = seed => trace(ctx => draw(ctx, shape, { seed, layers: 6 }));
    const ops = render(55);
    assert.deepEqual(ops, render(55));
    assert.notDeepEqual(ops, render(54));
    assert.equal(ops[0][0], 'save');
    assert.equal(ops.at(-1)[0], 'restore');
    if (draw === Paint.hatch) {
      const clip = ops.findIndex(op => op[0] === 'clip');
      assert.ok(clip > 0 && clip < ops.findIndex(op => op[0] === 'stroke'));
    } else assert.equal(ops.filter(op => op[0] === 'fill').length, 6);
  }
});

test('invalid sampling inputs fail before drawing', () => {
  assert.throws(() => Paint.stroke([]), RangeError);
  assert.throws(() => Paint.stroke([[1, 5, NaN]]), TypeError);
  assert.throws(() => Paint.stroke(shape, { step: 0 }), RangeError);
  assert.throws(() => Paint.stroke(shape, { tool: 'unknown' }), RangeError);
  assert.throws(() => Paint.wash(null, shape, { layers: -1 }), RangeError);
  assert.throws(() => Paint.hatch(null, shape, { spacing: 0 }), RangeError);
});
