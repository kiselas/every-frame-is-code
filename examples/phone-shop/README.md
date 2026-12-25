# Phone shop: a place for a joke

![Four views of the shop: the security camera, the hall, the payment kiosk, the jury](preview.jpg)

A small phone shop, seen by its own security camera. There is a slippery floor, a payment kiosk, a big striped zero on the wall, shelves of phones and a counter with a notice. Everything is drawn from numbers, with no image files. Everything loose jumps when somebody falls.

Open [index.html](index.html) for a tour of every view and light. Add `?look=mint` or `?lang=ru` to change the shop.

## Use it

```html
<script src="../../runtime/vendor/three-0.160.1/three.min.js"></script>
<script src="../../runtime/phone-shop.js"></script>
<script src="../../runtime/room-post.js"></script>
```

```js
const shop = PhoneShop.create(renderer, scene, { look: 'stripes', lang: 'en', text: { offer: 'TO ENTER' } });
const finish = RoomPost(renderer, scene, shop.floor, 1080, 1920);

function draw(t) {
  const cam = shop.view('cctv');
  shop.light('day');
  shop.shake(t - 2.2);        // somebody hit the floor at 2.2 s
  shop.air(t, t - 2.2);
  g.drawImage(finish(cam, { t, ap: 0 }), 0, 0);
}
```

Every call depends only on its arguments, so parallel render workers draw the same film.

| Call | What it does |
|---|---|
| `view(name)` | `cctv`, `hall`, `door`, `kiosk`, `shelves`, `stage`. It also hides what stands in the way. `cctv` takes `{ zoom, x, y }`: the point of its 720×1280 frame to close in on, and fits only a 9:16 film |
| `camera(from, to, fov, roll)` | your own camera, in metres. Call `show(name)` with the nearest view first |
| `light(name)` | `day`, `evening`, `night`, `hero` (one warm beam in a dark shop), `stage` (the jury). Or numbers: `{ day, key, fill, hero, jury, flash }` |
| `shake(tau, late)` | seconds since the floor was hit, and seconds since one phone slipped off its hook. Negative: nothing yet |
| `air(t, tau)` | specks in the beam, dust from the floor |
| `door(k)`, `skid(k)` | 0 to 1: the door opens, the skid mark shows |
| `confetti(t, at, [x, y, z], spread)` | paper from the ceiling. Call it after `view` |
| `parts` | the objects themselves: `zero`, `term`, `screen`, `ext`, `phones`, `paper`, `plaque`, `counter`, `door`, `lamps`, `L` |

## Change the shop

- **Colours.** `look` is `stripes`, `mint`, `berry`, `ocean`, or two colours of your own: `['#46c7a0', '#12312b']`. The second one carries text, so keep it dark.
- **Words.** `lang` is `en` or `ru`. `text` replaces any of `offer`, `note`, `kiosk`, `stand` (two lines), `memo`, `plaque` (two lines), `banner` (two lines). Long words shrink to fit.

The shop has no name and no logo. Keep it that way, or use your own: a real chain's name does not belong in a joke you publish.

## Place an actor

Units are metres. The floor is `y = 0`. The security camera hangs at `(0, 2, 0)` and looks along `-z`. The free floor is about `x` from -0.4 to 1 and `z` from -2.2 to -3.7. A grown-up of 1.75 m at `z = -3` takes a little over half of the height of the `cctv` frame. `place(px, py, depth)` turns a point of the 720×1280 security frame into metres at that depth.
