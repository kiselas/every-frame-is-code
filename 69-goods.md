# A real product: the label stays the label

Ask a video model to film your product and the label melts: letters change from frame to frame, the back side is invented, the brand colour drifts. A viewer forgives a strange hand. A client does not forgive a strange label.

Here the product is not generated. You describe its form in millimetres, name the pictures of its sides, and the kit wraps the artwork as a printer would. The same product then stands in a clean studio, comes apart, or is held, turned and drunk from by a character.

```json
{ "id": "not-yet", "form": "can", "size": { "d": 57.4, "h": 146 },
  "art": { "wrap": "label.png" },
  "inside": [
    { "id": "foam", "is": "foam", "h": 13, "color": "#f6e6cc" },
    { "id": "coffee", "is": "liquid", "h": 87, "color": "#2b1408" },
    { "id": "ball", "is": "ball", "h": 30, "color": "#f4f1ea" } ] }
```

Save it as `product.json` beside the spec and name it there: `"goods": ["product.json"]`. Another product is another file. No code.

## What to ask the owner of the product for

1. The print file of the label or the box, as png, jpg, webp or svg. A photo of the pack is the last resort: it has light and perspective in it already.
2. The size in millimetres. It gives the right proportions, and people notice wrong ones.
3. The rights: to the artwork, the name and every claim on the pack. The kit does not check them.

| `form` | `size` | `art` |
|---|---|---|
| `can` | `d`, `h` | `wrap`: the label unrolled. The middle of the front is a quarter of the way from the left edge, the middle of the back three quarters |
| `bottle` | `d`, `h`, `neck`, `label: [from, to]` from the bottom | `wrap` |
| `box` | `w`, `h`, `d` | `front`, and `back`, `left`, `right`, `top`, `bottom` if there are |

`materials` changes the rest: `metal`, `tab`, `neck` of a can, `body`, `cap` of a bottle, `body`, `inner` of a box. `inside` lists the contents from the top down: `foam`, `liquid`, `ball`, `disc`, `slab` (`rows`, `cols`: a bar of chocolate). A bottle does not come apart yet.

## Alone in the studio: the block `product`

```json
{ "block": "product", "product": "not-yet", "dew": true,
  "ground": [[0, "#ff7a4d"], [2.3, "#ff7a4d"], [2.8, "#26366f"]],
  "turn": [[0, -8], [2.2, 4], [2.9, 184, "over"]],
  "cam": { "fill": 0.6 } }
```

- `turn`: 0 is the front, 180 the back. `ground` changes the room with the side.
- `dew` is a cold product: every drop is a small lens that shows the print under it upside down, and a few of them run.
- `open` from 0 to 1 takes it apart along the axis; `calls` names the parts: `[{ "part": "ball", "name": "The ball", "note": "a jet of gas whips the coffee", "at": 5 }]`. The camera keeps the whole thing in the frame.

## In the hand of a character

```json
"props": [{ "is": "product", "product": "not-yet", "id": "can", "k": 1.3, "held": "he.left",
            "rot": [[0, [0, 120, 0]], [0.3, [0, 120, 0]], [0.8, [0, 30, 0], "over"]] }]
```

- The fingers of a doll go **round** the product, as wide as it is, and the hand turns with it when it leans. The hold is low, so the name stays over the fingers.
- `rot` is counted from the holder. For somebody with `"face": -30` the label looks at the camera at `30`, its back at `210`.
- `lips` from 0 to 1 brings the near edge of the top to the mouth. Lean it with `rot: [-55, 30, 0]`, not more than 60: the head goes back by itself, so the can does not go into the nose.
- `k` is the height in units. A doll is about 4 high, so 1.3 is a can for a giant. That is on purpose: the label has to be read on a phone.
- The holder needs `mood` or `see`. People with bones hold it in the fist, without the fingers round it.

## A label is a line of dialogue

The best use of an exact label is to let it speak. In [Not yet](examples/not-yet/spec.json) she asks three questions and he answers with the front of the can. Then he asks for more, and she answers with the back.

- The product **does** something in the story. Take it away and there must be no joke left.
- The label is still for at least 0.7 s after every turn.
- Do not show the back before its moment. Turn the can sideways until then.
- One claim for a film, and it is a claim from the pack.

## Before you publish

```bash
node runtime/test/goods.check.mjs path/to/product.json
```

It finds 8,100 points of the print in the picture, on the front and on the back, and compares them with the artwork: is it the same, is it the right way round, how far are the colours (median difference in Lab; more than 10 fails). It checks the studio, not a scene with coloured light.

Look at the rules of the place where the film goes. They differ in length, size and in what may be written over the picture. In many countries an advertisement has to be marked as one.
