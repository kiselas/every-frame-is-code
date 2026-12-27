# Hands that hold things, and a card table

Hands are where a made character is caught. A mitten is forgiven in a wide picture; a trick, a gift, a phone, a ring is a close shot of ten fingers. This chapter is an arm that can only do what an arm can, a hand with bones, a deck of 52 sheets that bend, seven tricks out of ready pieces, and a table with a door behind it.

`runtime/arms.js` the arm and its laws, `hands.js` the hand, `deck.js` the cards and the holds, `tricks.js` the pieces, `table.js` the place, `blocks-cardtable.js` the block, `render/hold.mjs` the search for a hold. Example: [examples/cards/spec.json](examples/cards/spec.json).

## The short way

```json
{ "block": "cardtable", "who": "photographer", "look": "ink", "sign": "WC",
  "tricks": ["bridge", "spring", { "do": "aces", "cards": ["AC", "AD"] }, { "do": "rest", "for": 1.9 }, "waterfall"],
  "door": [8.1],
  "mood": [[0, "smug"], [5.95, "joy"], [8.25, "surprise"], [8.85, "fear", 1, { "hide": "joy" }]],
  "cam": [[0, "wide"], [2.5, "close"], [7.1, "face"], [9.4, "wide"]] }
```

| Trick | Seconds | What is seen |
|---|---|---|
| `riffle` | 1.4 | the ends bend up and fall into each other, the deck is pushed square |
| `bridge` | 2.2 | the same, then the deck stands up in an arch, is let go and falls |
| `cut` | 1.1 | the top half swings out, the other one goes over it |
| `spring` | 3.3 | the deck is laid on the palm, then a stream of cards from hand to hand |
| `waterfall` | 3.3 | a long stream from the raised hand |
| `aces` | 1.2 | two packs open, two cards are shown: `"cards": ["QH", "7S"]` |
| `rest` | `for` | the hands lie on the deck, the fingers drum |

What needs two packs gets them by itself. `speed` from .4 to 1.8. The length of the scene is the length of the list; the linter says when a shot cuts a trick in half and by how much.

Not said, it is done for you: he looks at the cards while they fly, at us when there is something to show, at the door when it is pulled. The riffle, the stream and the handle are heard (`"sounds": false` for silence). Anybody of the dolls with a human face can sit there; four sets of colours (`look`), your own over them with `colors`.

**The joke.** The tricks are not the joke. They are what somebody does *instead* of something: hides, waits, plays for time. The caption says what, the door reminds, the face gives him away. One caption for the whole film, one look at the door, a mask over the fear (`{ "hide": "joy" }`, [60-acting.md](60-acting.md)).

`"shutter": 4` adds up four moments in a frame for the final film; fast hands get soft and the render takes four times longer.

## A pose that cannot be made is not drawn

A wrist bent at a right angle, a finger inside a card, an elbow in the chest: such things used to be found by eye, one by one, and came back with the next trick. Now they are laws, and a picture that breaks one does not appear.

1. **The arm has bones and limits.** The shoulder sits in the body, both bones have a fixed length, the forearm turns so far and the wrist bends so far and no farther (`Arms.CAN`). Nobody gives an elbow: `Arms.solve` finds it.
2. **The way is made of bends, not of places.** Between two holds the elbow, the turn of the forearm and the two bends of the wrist go from one value to the other. What lies between two possible arms is a possible arm. A straight way between two places promises nothing of the kind.
3. **To touch is a point and a side.** A pad lies *on* the card and presses from outside. With a point alone the finger comes through the card from behind.
4. **Everything is solid.** Cards, bent packs too, the table, the body, the other hand, the mug and the box on the table (`Arms.THINGS`).
5. **Nothing hangs in the air.** A card is held by somebody, lies on another one, or has just been let go. Nobody can take a deck by its other end in the air: it is laid on the open palm first.
6. **The body gives way to the hands.** Rage leans and fear shrinks; where a hand would have to break for it, `Arms.giveWay` takes a part of the lean back, slowly and before the moment.
7. **The gate.** `Arms.gate` looks at each state before it is drawn and stops with words: *shot 2 at 1.20 s: the right arm cannot do it: wrist by 14.2*.

| Law | Allowed |
|---|---|
| wrist, turn, elbow | 1.5, 3 and 1.5 degrees over the limit |
| a hand in the table or in a thing | .05 and .04 (a card is 1 long) |
| a finger in a card, a hand in a hand | .07 and .055: soft skin, not a hole |
| a pad beside its place | .16 |
| cards held by nobody | none |

Ten moments in each frame are looked at, not one: the worst faults lived for a third of a frame, and the blur of the shutter showed them.

```
node render/hold.mjs check              # every trick of the kit
node render/hold.mjs check waterfall
```

## A hold of your own

Do not find a hold by eye. Say what the thing is and where the fingers go; the wrist, the elbow and twenty joints are searched for, and the answer has no faults or says which.

```json
{ "thing": { "can": [0.4, 0.45], "p": [0.9, 0.5, 0.6] }, "side": "L", "slide": 0.3,
  "touch": [[0.1, 0.1, -0.38], [0.3, 0.2, 0.3], [0.3, 0.05, 0.3], [0.3, -0.1, 0.3], null] }
```

```
node render/hold.mjs find cup.json --out cup-hold.json
```

`thing` is a `box` (three halves), a `can` (radius, half of the height) or a `ball`; the table top is at 0. `touch` is thumb, index, middle, ring, little in the axes of the thing, `null` for a finger that is free, `slide` how far a finger may go from its place. The search takes twenty seconds; another `--seed` gives another hand.

```js
const R = Hands.build(THREE, scene, { side: 'R', skin: '#dca58a' });
R.set({ ...hold, arm: Arms.solve(hold, 'R', { body }).E });                       // the hold that was found
R.set({ p, q, arm, touch: [thumb, index, middle, null, null] });                  // or: the fingers find these points
```

The skin is one surface made of a distance field, so there are webs between the fingers and no seams at the joints. `SHAPES`: flat, relaxed, open, palm, cup, grip, fist, point, pinch.

For cards the holds are ready: `Deck.hold(name, pack, side)` with `over`, `riffle`, `spring`, `raised`, `tray`, `frame`, `arch`. `Deck.hands(t, moves, side)` takes a hand from hold to hold: `{ at, by, pose, arc, open }`.

## Rules for hands that move

1. **One hand takes before the other lets go.** Otherwise the thing hangs for three frames, and everybody sees it.
2. **An empty hand is soft.** After the last card the fingers stay in the shape of the pack and look broken. Within three frames the hand goes to `relaxed`.
3. **A hand that leaves forgets.** It starts from the place where it let go; if it still follows a pack that turns in the other hand, it jerks.
4. **Speed never jumps.** Look at the second difference of the wrist and of the pads from frame to frame. Over .35 for a wrist and .7 for a pad it is a flick, and a flick of fingers that only change their hold looks like a fault. Open the fingers less and give them two frames more.
5. **What is laid down slows before it lands.** Two packs that stop on the table within one frame look dropped.
6. **He sits so that he can.** Too low or too near, and no wrist reaches the middle of the table without a break. If no search helps, move the chair and not the wrist.
7. **A long shutter makes a comb of a stream.** Five moments over half a frame are five separate edges of each card. A fifth of a frame is enough: the cards stay sharp, the hands get soft.
8. **Hands and face in one picture.** A close shot of hands without the eyes is a manual. In all four cameras of the block both are inside.
9. **Sparks on the rim of a hand.** Two causes. The light that goes round the edge of skin must not feed the gloss as well: the gloss takes the plain light. And with smoothed edges a colour is counted outside of the triangle, so the varyings of the colour and the normal are `centroid`; those of the place are not, or the relief breaks.
10. **Through an open mouth one sees the mouth.** A high collar stands inside the head, and an open mouth shows it. Clothes that the eye reaches only through the head are not drawn; the shape of the head is taken from the living jaw in every frame.

## Cloth and skin

A corduroy jacket, a knitted collar, felt, velvet: relief that fades when its lines get smaller than two pixels, or it shimmers. The sleeve is laid anew in every frame, with folds where the elbow bends. Skin takes the light round the edge, red first, so the shaded side of a finger is warm and not grey.

## Check

```
node render/hold.mjs check
node --test runtime/test/arms.test.mjs runtime/test/tricks.test.mjs runtime/test/cardtable.test.mjs render/test/hold.test.mjs
node runtime/test/cardtable.check.mjs
```

The laws see what is impossible, not what is ugly. Look at runs of eight frames one after another where the hands meet, at least 500 pixels wide, before you call it ready.
