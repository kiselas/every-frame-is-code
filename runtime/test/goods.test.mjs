// Exact products (69-goods.md) without a browser: what is wrong with a description is said in words, and a hand closes round a thing of any width.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const need = createRequire(import.meta.url), Goods = need('../goods.js'), Dolls = need('../dolls.js'), Product = need('../blocks-product.js'), can = JSON.parse(fs.readFileSync(new URL('../../examples/not-yet/product.json', import.meta.url), 'utf8'));
test('the product of the example is right', () => assert.deepEqual(Goods.problems(can), []));
test('a mistake in a product is named', () => {
  const bad = (o, re) => assert.match(Goods.problems({ ...can, ...o }).join('; '), re);
  bad({ form: 'tube' }, /no form "tube" \(can, bottle, box\)/); bad({ size: { d: 57 } }, /size\.h in millimetres/); bad({ art: {} }, /picture art\.wrap/); bad({ form: 'bottle' }, /does not come apart/);
  bad({ inside: [{ id: 'a', is: 'soup', h: 3 }] }, /nothing inside is "soup"/); bad({ inside: [{ id: 'a', is: 'liquid', h: 300 }] }, /300 mm high together/); assert.match(Goods.problems({})[0], /needs an "id"/); assert.throws(() => Goods.need('nobody'), /no product "nobody"/);
});
test('fingers close less round a wide thing', () => { const a = Dolls.clasped(.1), b = Dolls.clasped(.3), c = Dolls.clasped(.6); assert.ok(a.curl > b.curl && b.curl > c.curl && c.curl > 0); assert.ok(a.at[2] > b.at[2] && b.at[2] > c.at[2], 'the middle of a wide thing is farther from the palm'); });
test('the ground changes its colour', () => { const g = [[0, '#ff0000'], [1, '#0000ff', 'lin']]; assert.equal(Product.colourAt(g, 0), '#ff0000'); assert.equal(Product.colourAt(g, .5), '#800080'); assert.equal(Product.colourAt(g, 2), '#0000ff'); assert.equal(Product.colourAt('#123456', 9), '#123456'); });
test('the block says what is missing', () => { assert.match(Product.problems({ light: 'day' })[0].fix, /goods/); assert.match(Product.problems({ product: 'a', light: 'day', calls: [{ part: 'lid', name: 'Lid', at: 1 }] })[0].fix, /open/); assert.deepEqual(Product.problems({ product: 'a', light: 'day' }), []); });
