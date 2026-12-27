# Ready characters

Ten people whom everybody has met. Each has a look, a thing in the hand, a line of their own and a manner: how they act when you do not say. Write the name where a design of a [sketch](43-sketch.md) or a [scene](48-scene.md) stands.

Cats and dogs have a chapter of their own: [49-pets.md](49-pets.md).

![The ten ready characters](examples/wet-floor/cast.jpg)

An eleventh one has a chapter of his own: [Klodik](54-klodik.md), small and square, in 14 ready looks.

```json
"cast": { "yard": "janitor", "till": "cashier" }
"cast": { "yard": { "preset": "janitor", "outfit": "#445566", "holds": "phone" } }
```

| Name | Who it is | Their line (en, ru) | At home in |
|---|---|---|---|
| `cashier` | a red waistcoat, a high bun, glasses. Nothing can surprise her | Need a bag? Пакет нужен? | supermarket, mall, gas |
| `janitor` | an orange vest, a fur hat, a broom. Promises something big, everybody believes it, then takes it back and walks away | I was only joking. Да я ж пошутил. | yard, street, housing |
| `guard` | a cap, a tie, a radio. Guards the place from everybody, the owner too | Not allowed. Не положено. | mall, supermarket, office, school |
| `plumber` | overalls, a moustache, a wrench. The one before him did it all wrong | Who installed this? Кто вам это делал? | housing, kitchen, yard |
| `clerk` | a neat scarf, a folder, a smile that never moves | You need another window. Вам в другое окно. | services, post, housing, office |
| `attendant` | a cap, a warm jacket, a nozzle. Would like to talk | Fill it up? До полного? | gas, street |
| `granny` | a headscarf, a stick. The best security system of the house | I see everything. Я всё вижу. | yard, clinic, post, forest |
| `nurse` | a white coat, a cap, a clipboard. Has seen worse | No appointments left. Талонов нет. | clinic, school |
| `postie` | a blue cap, a letter. Your parcel is here, somewhere | Got your passport? Паспорт с собой? | post, yard, door |
| `courier` | a yellow jacket, a box as big as a fridge. Is always already here | I am at your door. Я уже у двери. | door, yard, office, street, mall |

`home` is advice, not a rule. A courier in the forest is funnier than a courier at the door.

## The manner

In the block `play` a ready character also takes a feeling, a mask or a beat by name: [57-mimic.md](57-mimic.md).

A character acts by the manner until you say something else. The cashier answers everything with the same face. The janitor laughs at his own punchline. The guard says no before he has heard the question. `"act"` and `"react"` on a line go over it.

The line of their own is a gift, not a duty. It works best as the last line, when the viewer has been waiting for it.

## Something in the hand

`holds`: `scanner`, `broom`, `radio`, `wrench`, `folder`, `nozzle`, `stick`, `clipboard`, `letter`, `phone`. Any design can hold any of them: `{ "preset": "kai", "holds": "broom" }`. In a scene the thing flies away when its owner falls.

## Write a character of your own

One entry in `CAST` of [cast.js](runtime/cast.js): a `profile` (the fields of [30-character-factory.md](30-character-factory.md)), `holds`, `home`, `says` and a `manner`, whose words are acts of the sketch. Give them one thing that is true about them in every scene. That is what makes the next sketch easier to write.

Do not draw a real person or the uniform of a real company: give the colours, not the logo.
