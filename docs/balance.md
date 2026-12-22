# Long careers, side by side

`npm run balance` plays seven kinds of career for twenty years by the game's own weekly rules: no free money, actions or lucky rolls. Each plan is what a sensible player with that goal would do, not a perfect one.

```bash
npm run balance
```

`RUNS=40` gives steadier numbers, `EFFORT=.4` plays casually, `YEARS=10` stops early, `ONLY=legend,diss` picks some, and `DETAIL=1` shows each career.

## What "balanced" means

Different careers should win at different things. The command fails if:

- fewer than 85% of any kind survive, or any scores under 55 (Certified star) on its own ambition;
- one kind leads more than two of the four pillars alone;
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

## Twenty years, median of six careers each

| Career | Own score | Peak fans | Earned | Respect | Reviews |
|---|---|---|---|---|---|
| Underground lyrical legend | 97.5 | 13.0M | $171M | 100 | 96 |
| Mainstream superstar | 96 | 81.8M | $162M | 96 | 82 |
| Independent regional icon | 93.5 | 34.0M | $206M | 90 | 75 |
| Experimental innovator | 93 | 5.2M | $52M | 98 | 86.5 |
| Melodic hitmaker | 97.5 | 46.0M | $387M | 97 | 84 |
| Controversial diss specialist | 94.5 | 19.2M | $166M | 100 | 80 |
| Veteran who reinvents | 97.5 | 36.7M | $261M | 99 | 91 |

All survive, at full effort and at 40%. Twenty years of steady work earns a high score on any path, by design: ten years lands most of them in the 70s and 80s.

`balance.test.js` runs a short version with the tests.
