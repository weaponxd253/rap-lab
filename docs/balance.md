# Long careers, side by side

`npm run balance` plays seven kinds of career for twenty years by the game's own weekly rules: no free money, actions or lucky rolls. Each plan is what a sensible player with that goal would do, not a perfect one.

```bash
npm run balance
```

`RUNS=40` gives steadier numbers, `EFFORT=.4` plays casually, `YEARS=10` stops early, `ONLY=legend,diss` picks some, and `DETAIL=1` shows each career. `DIFFICULTY=hardcore` changes the difficulty, and `CARELESS=1` plays somebody who ignores every warning. `BUSINESS=signed` gives everybody the same way of doing business (`artist`, `signed`, `independent`, `investor`, `mogul`, `spender`, `early`, or `all` for doing everything).

## What "balanced" means

Different careers should win at different things. The command fails if:

- fewer than 85% of any kind survive, or any scores under 50 on its own terms;
- one kind leads more than three of the six kinds of greatness;
- scores are more than 25 apart;
- **the careers end up the same**: peak fans less than 4× apart, earnings less than 2×, net worth less than 3×, or their reviews, influence and originality are too alike;
- they are remembered for fewer than four things, or turn out fewer than four ways.

The last two rules matter most. Before this pass every kind that survived scored 100 on everything, and a check on scores alone would have called that balanced.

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

Own score / peak fans / net worth. Each of the seven also goes about business in their own way. Medians of six careers each on Normal and Hardcore and four on the others, so small gaps mean nothing.

| Career | Business | Casual | Normal | Realistic | Hardcore |
|---|---|---|---|---|---|
| Underground lyrical legend | Owns the masters, sells the shirts | 78.5 / 10.6M / $254M | 84 / 15.7M / $302M | 83 / 5.4M / $90M | 80.5 / 5.0M / $72M |
| Mainstream superstar | Signs what is offered | 86.5 / 51.1M / $197M | 89 / 64.8M / $294M | 79 / 21.9M / $57M | 78.5 / 17.9M / $38M |
| Independent regional icon | Builds a label | 88.5 / 33.0M / $623M | 88 / 36.7M / $576M | 82 / 12.5M / $214M | 75.5 / 9.9M / $95M |
| Experimental innovator | Only makes music | 84.5 / 5.7M / $71M | 85 / 5.7M / $72M | 85 / 2.5M / $22M | 83 / 1.9M / $18M |
| Melodic hitmaker | Buys other people's songs | 76.5 / 40.1M / $571M | 76 / 37.1M / $423M | 72 / 14.5M / $122M | 69 / 9.3M / $72M |
| Controversial diss specialist | Never looks at the money | 65.5 / 11.8M / $104M | 63.5 / 9.6M / $89M | 59.5 / 2.9M / $29M | 54.5 / 2.1M / $12M |
| Veteran who reinvents | Stops after twelve years | 70.5 / 8.1M / $223M | 69 / 10.1M / $179M | 69 / 3.4M / $70M | 66.5 / 3.0M / $40M |

The diss specialist never looks at the money, and it shows: famous and broke on nearly every difficulty, and on Hardcore none of the six lasted twenty years. With the same music and careful money they score 71.5 on Normal and 65.5 on Hardcore. The command doesn't hold a career that chose this to finishing or keeping up.

## The same artist, seven ways of doing business

Medians of four careers on Normal: net worth, and how it usually turned out.

| Business | Lyricist | Pop star | Innovator |
|---|---|---|---|
| Only makes music | $195M, underground | $135M, superstar | $46M, underground |
| Signs what is offered | $195M, underground (labels rarely ask) | $210M, superstar, and twice the fans | $46M, underground |
| Owns the masters, sells the shirts | $201M, underground | $189M, superstar | $64M, underground |
| Buys other people's songs | $232M, mixed | $247M, mogul | $82M, underground |
| Builds a label | $317M, underground or mogul | $336M, mogul | $217M, mogul |
| Never looks at the money | $76M, often broke | $89M, broke | $18M, broke |
| Stops after twelve years | $90M, retired on the catalog | $79M, retired on the catalog | $44M, retired on the catalog |

The music scores hardly move between these. What the outcomes mean is in [standing.md](standing.md).

The innovator on Normal scores 79 for influence and 95.5 for originality, the highest of anyone, with a twelfth of the superstar's fans.

## Ignoring the warnings

`CARELESS=1`: nobody rests, looks at the books, hires anyone or invests. The last number is how many of four lasted twenty years on Hardcore. On Normal all of them did.

| Career | Normal | Hardcore |
|---|---|---|
| Underground lyrical legend | 79.5 / 5.1M / $76M | 70 / 688K / $11M (100%) |
| Mainstream superstar | 84 / 36.9M / $105M | 64.5 / 5.3M / $5M (50%) |
| Independent regional icon | 55 / 10.6M / $85M | 45 / 2.3M / $9M (25%) |
| Experimental innovator | 80.5 / 1.7M / $17M | 75.5 / 408K / $3M (100%) |
| Melodic hitmaker | 66 / 9.8M / $87M | 53.5 / 1.2M / $9M (25%) |
| Controversial diss specialist | 62.5 / 6.9M / $61M | 50.5 / 1.1M / $8M (0%) |
| Veteran who reinvents | 71 / 5.7M / $55M | 71.5 / 1.7M / $13M (0%) |

The command reports both as not balanced, as it should: ignoring everything is meant to cost you.

## What this doesn't show

- **How often a real beginner fails.** Everybody who minds their money survives here, even on Hardcore. The simulated players rarely waste a week, and people do.
- **Casual looks much like Normal** for them, because they rarely need the help it gives.
- **Burnout never happens** here, as every plan rests. `career-arc.test.js` covers it.

`balance.test.js` runs a short version with the tests.
