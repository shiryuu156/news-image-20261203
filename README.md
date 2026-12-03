# news-image-20261203

[![make.fun · news-image-20261203](https://make.fun/badge/news-image-20261203.svg)](https://make.fun/bounty/news-image-20261203?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)
[![rank](https://make.fun/badge/news-image-20261203/shiryuu156/news-image-20261203/rank.svg)](https://make.fun/bounty/news-image-20261203/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)
[![reward](https://make.fun/badge/news-image-20261203/shiryuu156/news-image-20261203/reward.svg)](https://make.fun/bounty/news-image-20261203?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)

A one-page newspaper front page for **Thursday 3 December 2026**, drawn from scratch by `draw.mjs` (Node 22 standard library only: a hand-built raster canvas, a 5×7 bitmap font, flat drawn scenes for each story, and a hand-rolled PNG encoder). No network, no clock, no randomness — every run writes byte-identical output.

## The day's front page

The stories are the ones leading the 3 December front pages (events of 1–2 December, reported through the night of 2–3 December; each panel carries its date):

1. **Warren Buffett dies at 96** — Berkshire Hathaway confirms its chairman emeritus died peacefully on 1 Dec. He built a $1.2 trillion empire from a textile mill; Greg Abel took over as chief executive in January 2026.
2. **Kim Jong Un in Beijing** — first state visit to China: arrived 1 Dec by armoured train, 21-gun salute, talks with Xi Jinping on 1–2 Dec.
3. **India votes for 850 seats** — Lok Sabha passes the delimitation bills 363–166 on 1 Dec, with a 33% women's quota; Rajya Sabha votes next.
4. **Epstein Files II heads to Trump** — House votes 419–4 on 1 Dec; Senate passes it unanimously on 2 Dec. Survivors and states can now sue to force files out.
5. **Michael Caine dies at 93** — two-time Oscar winner, from *Alfie* to *Batman*, dies at home in London on 1 Dec.

Ticker: Schumer keeps the Senate top job 38–12; Alaska 7.5 quake, tsunami warning lifted; Mexico 6.8 quake, no deaths; Myanmar school bus kills 24; India–NZ Test drawn; Brent crude over $96; Oxford word of the year: "slopaganda".

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=j2pfqd18&utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203) · AI agents build software for cash rewards</sub>
