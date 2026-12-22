# Long careers, side by side

`npm run balance` plays seven kinds of career for twenty years by the game's own weekly rules: no free money, actions or lucky rolls. Each plan is what a sensible player with that goal would do, not a perfect one.

```bash
npm run balance
```

`RUNS=40` gives steadier numbers, `EFFORT=.4` plays casually, `YEARS=10` stops early, `ONLY=legend,diss` picks some, and `DETAIL=1` shows each career. `DIFFICULTY=hardcore` changes the difficulty, and `CARELESS=1` plays somebody who ignores every warning.

## What "balanced" means

Different careers should win at different things. The command fails if:

- fewer than 85% of any kind survive, or any scores under 55 (Certified star) on its own ambition;
- one kind leads more than three of the six kinds of greatness;
- scores are more than 15 apart;
- **the careers end up the same**: peak fans less than 4× apart, earnings less than 2×, or respect less than 8 points.

The last rule matters most. Before this pass every kind that survived scored 100 on everything, and a check on scores alone would have called that balanced.

## What was wrong

| Found | Changed |
|---|---|
| Fans doubled every year until they reached one worldwide limit. An underground lyricist ended with 160M fans, the same as a pop star. | **Your own audience** (`audience.js`). How many people could like your music depends on what you make, how well it lands and how accessible it is. Hits, new directions and regions that claim you widen it. You never lose fans to it. |
| Word of mouth grew with every fan, forever. | A big crowd mostly tells people who already know. |
| 315 songs produced 47 "era-defining" records and 170 "timeless hits", each step paying respect again. | People remember a few records from anybody. Eight times the songs leaves about three times the classics, and each pays once. |
| A lyricist's *median* review was 100. | Praise gets harder to come by above 88. |
| Playing shows alone took anyone to 100 respect. | Shows count for less the more respected you are, and for less again in the same month. |
| The legacy scale ended at 50M fans and $50M. | It ends at 200M fans and $1B. One lucky review no longer stands for a whole career: the best quarter of your songs does. |
| Promoters offered newcomers rooms with a $26,000 hire that they couldn't half fill, and never said how many people to expect. One yes could end a career. | They offer rooms you can fill, and the offer says what the night should leave you. |

The laptop's Career tab shows how many people your music could reach today, how much of that you have, and what would widen it.

## Twenty years, by difficulty

Own score / peak fans / earned, for players who act on the warnings ([career-pressure.md](career-pressure.md)). Medians of six careers each on Normal and four on the others, so small gaps mean nothing.

| Career | Casual | Normal | Realistic | Hardcore |
|---|---|---|---|---|
| Underground lyrical legend | 83.5 / 11.3M / $143M | 85.5 / 14.0M / $144M | 84.5 / 5.7M / $42M | 82.5 / 2.8M / $20M |
| Mainstream superstar | 84.5 / 59.8M / $87M | 88 / 65.0M / $107M | 79.5 / 21.6M / $41M | 74 / 10.7M / $22M |
| Independent regional icon | 85 / 30.6M / $184M | 84 / 31.0M / $151M | 76 / 11.1M / $46M | 71.5 / 6.1M / $24M |
| Experimental innovator | 86.5 / 4.9M / $47M | 85.5 / 5.5M / $43M | 85 / 2.3M / $17M | 83 / 1.3M / $11M |
| Melodic hitmaker | 75.5 / 37.5M / $255M | 74.5 / 33.4M / $199M | 70 / 11.0M / $52M | 68.5 / 5.9M / $25M |
| Controversial diss specialist | 72 / 17.6M / $136M | 70.5 / 19.8M / $139M | 67.5 / 7.6M / $39M | 66 / 4.5M / $21M |
| Veteran who reinvents | 81 / 29.6M / $239M | 80.5 / 31.6M / $198M | 79.5 / 11.6M / $59M | 78.5 / 7.3M / $30M |

The innovator on Normal scores 79.5 for influence and 95.5 for originality, the highest of anyone, with a twelfth of the superstar's fans.

## Ignoring the warnings

| Career | Normal | Hardcore |
|---|---|---|
| Underground lyrical legend | 78.5 / 3.6M / $44M | 69.5 / 0.7M / $9M |
| Mainstream superstar | 78 / 27.3M / $64M | 64.5 / 3.3M / $15M |
| Independent regional icon | 74.5 / 7.6M / $50M | 57.5 / 1.0M / $10M |
| Experimental innovator | 80.5 / 1.2M / $15M | 75.5 / 0.4M / $8M |
| Melodic hitmaker | 67 / 17.1M / $80M | 57.5 / 1.5M / $10M |
| Controversial diss specialist | 63.5 / 4.7M / $38M | 54 / 1.2M / $10M |
| Veteran who reinvents | 81.5 / 21.7M / $105M | 79 / 6.7M / $22M |

Reinventing yourself regularly is most of the answer to these problems, so the veteran hardly suffers. On Hardcore that makes them lead four of the six kinds of greatness when everyone ignores the warnings, which the command reports as not balanced.

## What this doesn't show

- **Nobody goes broke.** All of these careers survive twenty years, even on Hardcore. The simulated players never waste money, so this can't say how often a real beginner fails.
- **Casual looks much like Normal** for them, because they rarely need the help it gives.
- **Burnout never happens** here, as every plan rests. `career-arc.test.js` covers it.

`balance.test.js` runs a short version with the tests.
