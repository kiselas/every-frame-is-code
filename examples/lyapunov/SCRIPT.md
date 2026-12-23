# Lyapunov: script (version 3, voiced)

A 61-second vertical film with a voice-over and subtitles, in Russian, about the mathematician Alexey Lyapunov, for his birthday (8 October). Everything lives in [spec.json](spec.json) and [voice.txt](voice.txt), and one command builds it:

```bash
node render/make.mjs examples/lyapunov/spec.json --draft     # about a minute: lint, voice, page, draft render, review
node render/make.mjs examples/lyapunov/spec.json             # final render, review, captions, cover, post.md, an upload-size export
```

The output goes to `out/` (git-ignored). Version 1 (silent) is in [v1/](v1/); version 2 (a list of nine facts) was judged "nothing learned about the man, inhuman wording" and is replaced by this one.

## Goal and idea

- **Audience:** a curious person in a feed who has never heard the name.
- **The one idea:** cybernetics was branded a pseudoscience, and Lyapunov answered with work, not with arguments; decades later the label was gone and his school remained.
- **Told in strict time order**, one story with one scene (the first session of the seminar).
- **What the viewer can retell:** cybernetics was called a "bourgeois reactionary pseudoscience" in 1954; Lyapunov gave the first programming course in the country and proposed that a person draws the scheme and the machine turns it into code; his seminar ran for ten years and four of his students became corresponding members of the Academy of Sciences; in 1996 the IEEE Computer Society named him one of the founders of Soviet cybernetics and programming.
- **The text** was edited by the author (the person who ordered the film); the earlier drafts were checked by "blind readers" (a fresh model that sees only the voice text and retells it).

## Voice

| | |
|---|---|
| Engine | OpenRouter, `google/gemini-3.8-flash-tts`, profile `documentary` = Algieba ([render/voices.json](../../render/voices.json)), chosen by ear against Charon, Orus and Sulafat |
| Takes | the sentences kept from the audition were re-used as they were (`voice.mjs --takes`), only re-timed by the transcription; the ten shortened sentences were voiced again |
| Fit | `voice.fit: 60`: natural 67.9 s; pauses between phrases 0.45 → 0.30 s and between sentences 0.22 → 0.15 s (−1.8 s), the speech 10% faster with the pitch kept (Rubber Band, −5.7 s): 60.3 s. The first version of the text did not fit even so (66.8 s against 58): about 20 words were cut by the author |
| Words | 111; 6 numerals written as words have approximate times (the recognizer returns digits) and are not used as anchors |

## Shots

| # | id | Voice | Statement | Picture |
|---|---|---|---|---|
| 1 | `hook` | В СССР кибернетику объявили лженаукой. | НАУКА? *ЛЖЕНАУКА.* | `card`: "Кибернетика, наука об управлении"; the stamp lands on the word |
| 2 | `who` | Математик Алексей Ляпунов продолжал ею заниматься. | ОН *ПРОДОЛЖАЛ.* | `plate`: the name, 1911–1973 |
| 3 | `codes` | В начале пятидесятых он читает первый в стране курс программирования. Программы тогда — машинные коды, цифра за цифрой. | ЦИФРА *ЗА ЦИФРОЙ.* | `columns`: octal codes; one cell turns red |
| 4 | `scheme` | Ляпунов предлагает: человек рисует схему, а машина переводит её в код. | СХЕМУ — ЧЕЛОВЕК. КОД — *МАШИНА.* | `split`: hand-written code dies, a scheme runs a token; "lines of code" counts up on "переводит" |
| 5 | `label` | Но в пятьдесят четвёртом философский словарь называет кибернетику «буржуазной реакционной лженаукой». | 1954. *ЛЖЕНАУКА.* | `card`: the dictionary page, the stamp |
| 6 | `fight` | Ляпунов читает лекции, добивается издания Винера, с коллегами пишет статью в защиту кибернетики. И открывает семинар. | ОТВЕЧАЕТ *РАБОТОЙ.* | `rail` 1953–1965: flags on "лекции", "Винера", "статью", the seminar bar on "семинар" |
| 7 | `hall` | Зал на первом заседании ждёт разгрома. Первые два ряда — его ученики, офицеры. Противники молчат. | ДВА РЯДА — *ЕГО УЧЕНИКИ.* | `units`: a hall of 70 seats; the first two rows light up |
| 8 | `school` | Семинар работает десять лет. Четверо учеников становятся членами-корреспондентами Академии наук. | ДЕСЯТЬ ЛЕТ — *ШКОЛА.* | `counter` 10 + `tree`: four named students |
| 9 | `medal` | В девяносто шестом Компьютерное общество США называет его одним из основателей советской кибернетики и программирования. | 1996. *ОСНОВАТЕЛЬ.* | `card`: Computer Pioneer, the green stamp |
| 10 | `end` | Ярлык исчез. Созданная им школа осталась. | ЯРЛЫК ИСЧЕЗ. *ШКОЛА* ОСТАЛАСЬ. | the stamp ЛЖЕНАУКА peels off, НАУКА lands; the tree of the school |

## Facts

Every fact is in `spec.json` (`facts`) with its source page; `post.md` lists them. Left out on purpose: the reason for his expulsion from the university (sources disagree), the number of volumes of *Problems of Cybernetics* (sources disagree), "invented flowcharts" (Goldstine and von Neumann, 1947), "banned" (branded, not banned), the 1902 photograph that came with the brief (nine years before his birth). Wiener's book came out in Russian in 1958: the film says he pushed for its publication, and the rail puts the flag at 1958.

## Checks run

- `lint-spec`: 0 errors. `qa.mjs` on the final render: 0 fail, 1 warn (one subtitle stretch of phrase 3 at 2.75 words/s after the 10% speed-up).
- Found by eye on the contact sheet and fixed: the stamp over the dictionary's title and then over its footer (moved, the footer dropped: the caption says the same), leaf names of the tree running into each other ("ЯБЛОНСКИЙЛУПАНОВ": `tree` now puts a crowded name on a second row and reserves its height), an empty card at the end (the НАУКА stamp now lands on it).
- `qa.mjs` does not catch two boxes of the same kind overlapping (two names): a gap to close.
