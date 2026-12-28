# Career mode: design proposal

Status: draft for discussion. Nothing here is built yet. All numbers are starting points, to be tuned with the balance simulations described in section 11.

The builder already produces a 12-attribute rating sheet, an era, a home scene and an archetype. Career mode turns that sheet into a life story: the artist starts at 18 in the era's start year, and the ratings decide how well each career move goes.

---

## 1. What defines success

Don't use one number. A rap career can succeed in very different ways: a platinum pop-rap star, a cult underground legend, a mogul who owns everything. If the only score is "fans" or "money", the best strategy is always the same, and the rating sheet stops mattering.

Track **four legacy pillars** and combine them at retirement:

| Pillar | Question it answers | Fed by |
|---|---|---|
| **Reach** | How many people know your music? | Peak fans, lifetime units, chart peaks, hit singles |
| **Respect** | Does the culture rate you? | Critic scores, "classic" projects, beef wins, peer respect |
| **Wealth** | Did you get paid, and do you own it? | Net worth, masters owned, businesses |
| **Longevity** | Did you last? | Years active with releases, fan loyalty, comebacks |

At the start the player picks an **Ambition**, which weights the pillars in the final Legacy score:

| Ambition | Reach | Respect | Wealth | Longevity |
|---|---|---|---|---|
| Superstar | 50% | 15% | 20% | 15% |
| Greatest of all time | 20% | 40% | 10% | 30% |
| Mogul | 15% | 10% | 55% | 20% |
| Underground king | 10% | 45% | 15% | 30% |
| Balanced | 25% | 25% | 25% | 25% |

(The plan above is the first one. The game now weighs seven scores: see [career-pressure.md](career-pressure.md) and [standing.md](standing.md).)

The Ambition is also how the player answers "what am I trying to do?" without a hard win condition. Each pillar is scored 0–100 against fixed benchmarks, so a Legacy score means the same thing across careers.

**Career endings:**
- **Retire** whenever the player chooses (after year 3).
- **Broke and unsigned**: cash below zero for 6 months with no deal on the table.
- **Burnout**: energy at 0 for 3 months in a row forces a hiatus; a third burnout ends the career.
- **Fell off**: not a loss. Fans fall, but a comeback is possible. Longevity rewards it.

**Legacy tiers** for the final card: Never broke through, One-hit wonder, Local legend, Cult classic, Certified star, Hall of famer, Greatest of all time.

---

## 2. State variables

Keep the visible set small. Six numbers on the main career screen are enough; the rest can live behind tabs.

### Main screen

| Variable | Range | What it does | What moves it |
|---|---|---|---|
| **Fans** | 0 – ∞ (shown as 1.2K, 3.4M) | Base audience for every release and show | Releases, shows, features, virality, beef |
| **Hype** | 0–100 | Short-term momentum; multiplies release and show results | Releases, freestyles, beef, controversy; decays ~15% a month |
| **Respect** | 0–100 | Critical standing; gates some deals, features and awards | Song quality, freestyles, beef outcomes; slow to move |
| **Cash** | $ | Pays for studio time, marketing, lifestyle | Royalties, shows, advances, merch; minus monthly burn |
| **Energy** | 0–100 | Limits actions each month; low energy lowers every roll | Actions spend it; resting and time restore it |
| **Heat** | 0–100 | Controversy. Raises hype, scares labels and brands, triggers risky events | Beef, interviews, bad behaviour; decays slowly |

### Supporting state

- **Loyalty** (0–100): share of fans who show up for each release. High loyalty slows the decline when you fall off.
- **Attributes**: the 12 ratings, which now grow and decline (section 9).
- **Age** and **career year**.
- **Catalog**: every song and project with type, quality, release date and units.
- **Deal**: the current contract, if any, and the unrecouped balance.
- **Connections** (0–100): industry network. Unlocks features, producers, radio slots and better offers.
- **Rivals**: fictional artists with their own rating sheets (section 7).
- **Regional fans**: fans split by scene. Home scene starts strong; touring spreads it.

The central tension is **Reach vs Respect**. Commercial moves grow fans fast but wear down respect; lyrical moves build respect but grow fans slowly. Hype is the fuel that makes either pay off, and Heat is the shortcut to hype that costs you later.

---

## 3. Making the rating matrix matter

This is the most important rule: **every action rolls against a recipe of attributes.** If an action doesn't use the ratings, it shouldn't exist.

### The roll

```
skill(r)  = (r - 50) / 50          // 65 → 0.30, 94 → 0.88, 98 → 0.96
score     = Σ weight_i × skill(rating_i)       // weights sum to 1
result    = score + normal(0, 0.12) + modifiers  // energy, hype, era, background
```

A foundation pick (65) gives 0.30; an elite pick (98) gives 0.96, so specialization is felt in every roll. Noise keeps it from being deterministic: a strong rapper can still drop a dud.

### Action recipes

| Action | Attribute recipe | Main payoff |
|---|---|---|
| **Write: commercial song** | Hitmaking 40, Flow 20, Delivery 20, Versatility 20 | Fans, hype, virality chance |
| **Write: lyrical song** | Lyricism 35, Wordplay 25, Storytelling 25, Technical 15 | Respect, loyalty |
| **Write: experimental song** | Creativity 45, Versatility 30, Flow 25 | High variance; respect and hype |
| **Record** (applies to any song) | Flow 35, Delivery 35, Technical 30 | Adds execution to song quality |
| **Radio freestyle** | Freestyle 50, Wordplay 25, Delivery 25 | Hype and respect; a bad one becomes a meme |
| **Interview** | Each answer checks its own pair (see section 6) | Hype, respect, fans; your media image |
| **Live show / tour** | Stage 50, Delivery 30, Freestyle 20 | Cash, loyalty, regional fans |
| **Diss track** | Lyricism 30, Wordplay 30, Delivery 20, Technical 20 | Beef verdict (section 7) |
| **Feature / collab** | Versatility 50, Flow 25, Hitmaking 25 | Borrow another artist's fans |
| **Negotiate a deal** | Business 100 | Better contract terms (section 5) |
| **Run independent** | Business 60, Creativity 20, Hitmaking 20 | Marketing efficiency |

Song quality (0–100) = 60% write roll + 40% record roll, scaled.

### Why this works with a 36-point budget

36 points buys at most 8 elite picks with the other 4 at foundation (8×4 + 4×1 = 36), or a wider spread of signature picks. No build can be elite at everything, so:
- A **Hitmaker** build gets fans fast but struggles to earn respect.
- A **Pen Architect** build earns respect early but has to find reach (features, a viral freestyle, a label).
- A **Crowd Commander** build lives on touring income and loyalty.
- Low **Business IQ** gets worse deals and loses more money independent, which makes it a real trade-off rather than a dump stat.

The archetype from the builder becomes a natural career path, not just a label.

---

## 4. Releases

A release is a single, a mixtape, an EP or an album. Units use one scale across eras: 1 unit = 1 album sale = 1,500 streams.

```
audience   = fans × loyalty/100 × (0.5 + hype/100) × reachMultiplier(deal, era)
firstMonth = audience × (quality / 70)^2 × marketing
breakout   = chance of skill(hitmaking)^2 × 0.15 × eraVirality → 3–10× new listeners
newFans    = firstMonth × conversion(quality)                // 2–10%
tail       = units decay ~35% a month, with a long tail for high-quality songs
```

**Respect change** = (critic score − expectation) / 10, where expectation rises with your respect. That creates the "sophomore slump" pressure: the better you're rated, the higher the bar.

**Sell-out drift**: if more than 70% of your last 8 songs are commercial, respect drifts down each month, softened by Versatility. Lyrical-only careers get a small "underground ceiling" on fan growth, raised by Storytelling and features.

**Release timing**: releasing again within 2 months splits the audience; waiting too long lets hype decay. That gives the player a rhythm to manage.

---

## 5. Labels and contracts

The goal is not to sign with the biggest label. It is to land the best deal for the career you are building. Five labels want different artists, scout you as your career grows, and make offers you can negotiate across a desk. Signing brings money, a pro studio and reach, but it comes with obligations, an executive to keep happy and new sources of beef. Staying independent is just as viable: harder work, but you keep more.

All names are fictional. Logos are in `assets/labels/`, executives in `assets/execs/<id>/portraits.webp` (neutral, pleased, skeptical, the same strip format as hosts and rivals).

### The five labels

| Label | Executive | What they want | What they offer | Office | On the roster |
|---|---|---|---|---|---|
| **Sterling Music Group** (the major) | Victor Sterling | Hitmaking, fans, hype, streams | The biggest advances and marketing, national radio. Low royalty, the label owns masters, little creative control | Skyline boardroom (`label-boardroom`) | Rico V |
| **Concrete Crown Records** (Bishop's label) | Bishop | Overall rating, professionalism, loyalty, potential (younger artists score higher) | Balanced money, long terms, strict obligations, real mentorship | Brick loft (`label-loft`) | None at first. Bishop signs a rival during your career |
| **Crossline Entertainment** | Celeste Moreau | Creativity, versatility, originality (a varied catalogue) | High creative control, shared masters, mid money, multi-market pushes | Whiteboard office (`label-creative`) | None |
| **Neon District Music** | Rafael "Rafi" Ortiz | Hype, viral interviews, trending releases. Heat doesn't scare them | Quick single deals, short terms, heavy promotion, pressure to stay loud | Label lobby (`label-lobby`) | Crash |
| **Foundation Records** (the indie) | Marcus Reid | Lyricism, storytelling, respect, consistent song quality | Small advances, high royalties (35–50%), artist-owned masters, little marketing | Existing office (`label-office`) | Saint |

Three other characters work around the labels:

- **Theo Banks**, A&R scout. He is how labels find you: his texts are the scouting feed ("Sterling's asking about you after that show").
- **Andrea Wells**, entertainment lawyer. For a fee she reviews an offer before you sign and points out the bad terms. Her meeting room is `label-meeting`.
- **Julian Hale**, artist manager. He is for the independent path and slice 5. He takes a cut and handles bookings and distribution.

Each label scores you on its own recipe, so the same artist means different things to different offices. A 72-overall lyrical rapper draws more interest from Foundation than an 85-overall hitmaker does. Sterling would take the hitmaker.

### Scouting: labels come to you

Nobody signs on day one. Each label keeps an **interest** score (0–100) in you. Every month it drifts toward a target:

- **Fit (about 60%)**: your ratings weighted by the label's recipe, like the song recipes in `career.js`.
- **Market (about 40%)**: fans on a log scale, hype, respect and recent song quality, weighted by what the label values.
- **Moments**: a strong show, a viral freestyle, a big interview answer or a diss-track win gives a one-month bump to the labels that care about it. Heat costs interest at Sterling and Concrete Crown but adds some at Neon District.
- **Connections** move interest up a little faster.

Interest passes three marks:

1. **25, watching.** Theo texts that a label is asking about you. The label appears on a new **Labels** panel in the phone with a meter.
2. **50, invitation.** The label asks for a meeting, or a **showcase**: a freestyle minigame set in front of the executive. The grade moves interest a lot either way. Freestyle as a rating makes showcases easier and more frequent.
3. **70, offer.** The executive makes an offer, which waits in the phone for two months. Two offers at once give you leverage.

The rough pace: a strong build gets its first offer in year 1–2, an average one in year 2–3, a weak one perhaps never from Sterling. Foundation and Neon District come first, because they sign smaller artists.

### Contract types

| Type | When it shows up | Shape |
|---|---|---|
| **Single deal** | Early, mostly Neon District | 1–2 singles over 12 months, small advance, the label pays for recording and pushes the release |
| **Distribution deal** | From any label, more often to independent artists with fans | No advance or a small one, you keep masters and 70–85% of royalties, no marketing |
| **Traditional recording** | The main offer from the bigger labels | An advance, 15–25% royalty, 1–4 albums, the label owns masters, a marketing budget |
| *Album deal* | Later | One album, mid terms |
| *360 deal* | Later | Better advance and marketing, the label takes 10–30% of shows and merch |
| *Joint venture* | Late career | Profit split 50/50 on your own imprint |
| **Independent** | Always | No contract. The default |

Slice 2 builds single, distribution and traditional. The others follow once albums and touring exist.

### Negotiation

An offer opens in the label's office. The executive sits across the desk, their portrait reacts to each counter (pleased, neutral, skeptical), and the terms panel sits over the room:

```
BISHOP · Concrete Crown Records          Traditional recording deal
Advance            $150,000   [ − ]  [ + ]
Royalty            25%        [ − ]  [ + ]
Albums owed        2          1  2  3  4
Masters            Label      Label | Shared | Artist
Marketing budget   $40,000    [ − ]  [ + ]
Creative control   Medium     Low | Medium | High
Fixed: 36 months · recording costs recoupable

Included: pro studio · national radio push · in-house producers
Acceptance chance  ███████░░░  ~68%     Difficulty: Hard
[ Submit counteroffer ]   [ Sign as is ]   [ Walk away ]
```

**The six negotiable terms** are advance, royalty, commitment (singles or albums), masters, marketing budget and creative control. Duration, recoupable costs and renewal options are shown but fixed in slice 2.

**How it decides:**

- Each offer has a hidden **ceiling** for every term. The ceiling comes from your market value (fans, hype, respect, sales), the label's interest, how much the label cares about that term (Foundation gives up masters easily, Sterling almost never) and any competing offer.
- A counter is scored by how far it pushes past the opening offer toward, or beyond, the ceilings. That gives the acceptance chance.
- **Business IQ** does three things. It sharpens the estimate (low Business IQ sees "Hard to say", high sees the exact percentage), it lifts the chance on each counter, and it reveals bad terms. It never raises the ceilings: an unknown rapper with 99 Business IQ still won't get millions.
- **Patience**: each executive allows 2–4 rounds. A failed counter costs patience. The executive may come back halfway, hold firm, or walk away when patience runs out. Walking away cools that label's interest for a year.
- **Hidden terms**, such as recoupable marketing, label-only renewal options and a right to shelve an album, can sit in an offer. High Business IQ spots them, otherwise Andrea finds them for a fee. Asking to strike one counts as a counter.
- **Executive style**: Victor is generous on money and immovable on masters and control. Bishop is fair but punishes greed with low patience. Celeste trades money for control. Rafi offers fast, short and loud. Marcus has little money and plenty of give.
- **Stances**: signing a deal that contradicts a stance from an interview ("I own my masters") gets called out on air, as stances already do.

Other ratings feed the offers: Hitmaking raises commercial advances and promotion budgets, Versatility brings multi-market interest from Crossline and Sterling, Creativity gives leverage on control, Lyricism draws Foundation, Freestyle brings showcases, Stage helps future 360 and touring terms, and Delivery lifts showcase grades and recording confidence.

### Life on a label

A deal changes the monthly game:

- **Pro studio**: recording happens in `pro-studio.webp` with no bedroom quality cap, paid by the label (recoupable).
- **Royalties** replace the independent payout share. Your share first pays back the **unrecouped balance** (advance plus recoupable costs). The balance shows on the deal card.
- **Marketing budget** multiplies reach on releases the label approves.
- **Obligations** carry due dates: deliver a single, deliver an album, do a national radio interview, play a label showcase, a promo run. Missing one costs satisfaction, and enough misses can trigger a breach.
- **Executive satisfaction** (0–100) moves with sales against expectations, met obligations, heat and public statements.
- **Meetings**: the executive calls you in over poor sales, release strategy, a controversial interview, falling popularity, a budget increase, a creative disagreement, an extension offer or a labelmate rivalry. Each meeting is a short dialogue in their office: comply, negotiate (a Business IQ check), refuse, or push back hard and risk the relationship.
- **The end of a deal**: the term ends, the label drops you (low satisfaction after two weak releases), or you buy out. Masters go with you only if the contract says so. As a deal nears its end, other labels can bid, and a strong year turns that into a bidding war.

The deal card in the phone:

```
CONCRETE CROWN RECORDS · Traditional
Time remaining        28 months
Bishop's satisfaction 78/100
Albums delivered      1 / 3
Unrecouped balance    $85,000
Next up: second album (due in 6 months) · Pulse 104 interview · label showcase
```

Albums are a project of 6–12 recorded, unreleased songs, released together, with quality and sales from the songs (slice 3).

### Contracts and beef

Labels plug into `rivals.js`:

- **Bishop arrives** with his first offer or a showcase invite. Turning him down, breaking a deal with him or criticising him starts a relationship as a powerful strategist rival. Working well with him makes him a mentor.
- **Labelmates**: signing to Sterling makes Rico V a labelmate, and to Foundation, Saint. Labelmates compete for budget and release dates, and the executive's priority goes to whoever sells. A labelmate dissing you puts the label in the middle.
- **The wrong deal**: Saint criticises a commercial major deal. Crash insults a labelmate. A rival gets a deal you wanted.
- **Young Kade** can get a deal when you don't, or stay loyal if you bring him with you (slice 5).
- **The executive's pressure**: Bishop, or any executive, demands you end a beef that is hurting sales. Comply, negotiate or refuse.
- **Label against label**: industry feuds (`PAIRS`) gain label rivalries, and rivals sign, leave and get dropped.
- **Bidding wars**: when your deal expires, labels compete, and the one you turn down may hold it against you.

### Independent, and the mogul endgame

Independent stays a real path:

| | Independent | Signed |
|---|---|---|
| Recording | You pay; home studio until you buy time in the pro studio | The label pays (recoupable) |
| Marketing | You buy it; Business IQ makes it cheaper | Label budget |
| Creative freedom | Full | By contract |
| Masters | Yours. They add catalogue value to Wealth and Legacy | By contract |
| Exposure | Slower, depends on the era (section 8) | Radio and playlists |
| Business | All on you; Julian Hale can take it on for a cut | Handled |
| Schedule | Yours | Obligations |

Distribution deals sit between the two. Slice 5 below has the numbers. In the endgame you start your own imprint, sign rappers (Kade, a new face, even a former rival) and negotiate from the other side of the desk, as Bishop does.

### Build slices

1. **Labels and scouting** (`labels.js`). **Built.**
   - the five labels and their recipes
   - monthly interest and the scouting texts from Theo
   - the Labels panel, reached from the phone and the "Record label" pin on the city map
   - showcases with the freestyle minigame
   - offers waiting in the phone, shown but not yet signable

   How it plays now: interest drifts 15% of the way to its target each month, and moments add on top. The marks are 25 (Theo texts), 50 (a showcase invite, or 45 with a Freestyle rating of 80 or more) and 70 (an offer, which needs a showcase first unless Sterling's interest is 85 or more). Invites and offers last two months. Showcase grades move interest by S +16, A +11, B +5, C −6, D −14, and a bad one or walking out closes the door for six months. Showcases happen in the lobby (Sterling and Neon District), the loft (Concrete Crown), the creative office (Crossline) and the office (Foundation). The boardroom and the meeting room wait for negotiation. In simulated careers with a full build, the label that fits best notices you in about 5 months, invites you in about 10 and offers in 1½–2 years; Sterling usually takes 3–7 years unless you're a hitmaker. A build that spent no points gets nothing.
2. **Contracts and negotiation** (`contracts.js`). **Built.**
   - single, distribution and traditional deals
   - the six terms, ceilings, acceptance chance, patience, hidden terms
   - Andrea's review
   - signing, with an advance, royalties and recoupment

   How it plays now: "Meet" on an offer opens the executive's office (Sterling's boardroom, the loft, the creative office, the lobby, Foundation's office) with their portrait across from yours. Meeting costs no action.
   - **Ceilings.** The first sit-down fixes each term's hidden ceiling from the label's style, its interest (60 interest gives 40% of its full give, 100 gives all of it) and a competing offer (+25%). Victor never moves on masters unless he's past full give, and Foundation's masters are already yours.
   - **Odds.** Each term's push past the offer, weighted by how much that executive cares about it, lowers the odds. Going past a ceiling collapses them, and each earlier round costs 5%. Business IQ adds up to 12 points. It also sets what you see: a base rating reads "Hard to say", 94 and up shows the percentage and which terms won't move.
   - **Outcomes.** A yes makes your ask the deal. A no costs a point of patience, or two for an insulting ask, and the executive comes back halfway on what they can give. They give in on a choice term only if it matters little to them. At zero patience they walk, the label cools for a year, and interest drops 15.
   - **Hidden clauses** are a label-only option (an extra 12 months if you're unrecouped), recoupable marketing (half of each push goes on your balance) and a right to shelve (it bites in slice 3). Each executive has their own odds of slipping them in. A strong Business IQ spots each one on the spot, and Andrea finds them all for 2% of the advance ($1,500–$20,000), names the term with the most room and the ones that won't move. Striking a clause is part of a counter and costs 7 points of odds.
   - **Under a deal.** The advance is paid as cash and is the opening balance. The label's studio records at 96% of perfect instead of the bedroom's 90%, with $2,500 per song added to the balance. Marketing adds about 12% reach per release on $60K and approaches 50% on a huge budget; with low creative control, non-commercial songs get 40% of it. Your royalty is a share of $0.004 a stream, against an independent's $0.0035, and it pays the balance back first.
   - **Length.** Each album owed is 16 months (24 on a distribution deal), so negotiating fewer albums shortens the deal. A single deal ends when both singles are out. An album deal ends early once every album is delivered.
   - **When it ends,** the balance is written off. Songs keep the masters they were released under. Masters you own add catalogue value ($0.003 a stream, half for shared) to the Wealth pillar of the legacy.
   - **Stances.** Signing away your masters after telling a show you own them costs 4 respect.

   In simulated ten-year careers that sign every offer as it comes, signed artists end with 2–5 times the fans of the same build staying independent, earn more (mostly advances) and score 2–3 legacy points higher. Independents keep far more catalogue value. Slice 3's obligations, satisfaction and drops brought that back into line.
3. **Life on a label** (`deals.js`, albums in `career.js`). **Built.**
   - albums, for everyone, signed or not
   - obligations and the executive's satisfaction
   - executive meetings
   - drops, buyouts, extensions and bidding wars

   How it plays now:
   - **Albums.** The top of the laptop's music tab tracks your recorded, unreleased songs, and "Build the album" opens at six. Pick 6–12 tracks and a title. Critics score the five best tracks (60%) and the average (40%), plus up to 4 for a clear sound (most tracks one type) and 2 for 8–10 tracks. The best commercial track leads, with the full breakout roll. The other tracks reach 75% of a single's new fans and 60% of its discovery, and fade a little faster. Releasing costs the same as a single release. The songs show "on <album>" afterwards.
   - **Obligations.** Each album owed is due at its share of the term, and a single deal's singles are due by the end. Every 5–7 months the label adds a small ask with a three-month deadline, drawn from what that label cares about: a single, a commercial single, an interview, a show. Delivering is +4 satisfaction (+8 for an album). Missing is −10 (−20 for an album).
   - **Satisfaction** starts at 70 and drifts slowly toward 60. Each release is judged against what the label expects in its first month (1.4 times your fans, more with a bigger marketing push), worth up to ±8, and an album up to ±12 plus 4. Six months without a release costs 3 a month. Beef rounds are +2 at Neon District, −3 at Concrete Crown, −2 at Sterling and −1 at Foundation. The deal card shows the meter and the recent reasons.
   - **Meetings.** At most every three months, the executive calls you in over an extension, a shelved song, a beef, poor sales, a creative disagreement or a bigger budget. They meet in their office and cost no action. The options are comply, negotiate (a Business IQ check: 30% plus 55% of your Business IQ, nudged by satisfaction), refuse, or push back. Complying usually adds an obligation; winning a negotiation can raise creative control from low to medium or the marketing budget by half. Skipping a meeting costs 8.
   - **Drops.** Below 20 satisfaction after the first six months, or two missed albums, the label drops you: the balance is written off, the label won't talk to you for two years, and respect falls 2.
   - **Buyouts.** The deal card's "Buy yourself out" costs the unrecouped balance plus a quarter of the advance, and ends the deal cleanly.
   - **Extensions and bidding wars.** With six months left and satisfaction of 65 or more, the executive offers one more album, a fresh advance (40% of your market value, 60% if you negotiate) and a better royalty. Let it run out, and in the last four months other labels can make offers that start when the deal ends. Theo texts when two land at once.
   - **Shelving.** A label with the right to shelve can ask to bury a song; the Shelved tag shows in the music tab.

   In simulated ten-year careers with the same builds, signed and independent artists now end with similar fans (within about a third of each other either way), independents earn a little more and keep their catalogue, and legacy scores sit within a point or two. Careers that ignore the label get dropped; careers that deliver rarely do.
4. **Contracts meet beef** (`roster.js`). **Built.**
   - Bishop arrives
   - labelmates
   - executive pressure over beefs
   - Saint's criticism and Kade's deal
   - label-versus-label feuds
   - rivals signing and leaving

   How it plays now:
   - **Bishop** gets a rivalry card with Concrete Crown's first showcase invite or offer, or when you sign there. He doesn't diss or battle, and his card has no public opinion bar. He takes it personally if you turn down his offer, he walks out of a negotiation, you sign elsewhere while his offer is on the table, you push back in his office, or you leave his label (a buyout hurts most, getting dropped least). Each of those is a comment the next interview asks about. While he's at 30 intensity or more, he sometimes makes a call: a label that was interested in you cools by 8 and goes quiet for two months, or, if no label is left to call, he cuts your own executive's satisfaction by 4. On his label, a good relationship (satisfaction 70 or more, mutual respect 75) makes him a **mentor**: +10 points on business checks in meetings, +5 on contract odds, and every other label warms to you a little each month. Crossing him ends it.
   - **Who's signed where** starts at Rico V on Sterling, Crash on Neon District and Saint on Foundation. A free rival signs with a label that fits them now and then, and signed rivals leave or get dropped after three years. King Dre stays independent. The labels panel and the rivalry cards show the current label.
   - **Labelmates.** Signing where a rival is signed makes them a labelmate, with a little more mutual respect. The label backs whoever sells: while a labelmate has more fans than you (weighted by the executive's satisfaction), your marketing push is cut by a third. Releasing the same month as a labelmate costs 3 satisfaction and heats that rivalry. Any beef round with a labelmate costs 5, and a diss aimed at one costs 6. A labelmate rivalry at 30 intensity gets you called in ("Two of mine"): make peace, keep it friendly (a Business IQ check), refuse, or demand to be the priority, which works for six months only if you have more fans.
   - **Beefs and the label.** Beating an artist from another label is +2 satisfaction, losing to one −2. Bishop calls you in once any rivalry reaches Tension (level 2), the others at Public beef (level 3), and Neon District never.
   - **Label against label.** A feud between rivals on two labels becomes a feud between the labels. If you're signed to one of them, the other label's interest in you drops 5. Taking your labelmate's side on air is +4 satisfaction; siding against them is −8.
   - **The wrong deal.** Signing with Sterling or Neon District gets a shot from Saint (most of the time), and Crash mocks any deal that isn't Neon District. Young Kade texts congratulations if he's still your day one.
   - **Passing on a deal.** When you turn an offer down or the executive walks, a third of the time a free rival who fits takes the spot, and they may rub it in. Signing while another label is offering costs that label 10 interest.
   - **Kade's deal.** A day one you let down signs with Neon District once he has 1,500 fans (or, by chance, after a year and a half) and tells you he didn't need you.

   In simulated ten-year careers, Bishop becomes a mentor in about one signed career in seven, three or so rivals are signed at any time, and signed and independent careers still end in the same range.
5. **Independent and mogul** (`indie.js`, `imprint.js`). **Built.**
   - Julian Hale
   - paid marketing and pro studio time for independent artists
   - masters as catalogue value
   - your own imprint and signing artists

   How it plays now:
   - **Prices grow with you.** Studio time and campaigns cost their base price up to 100K fans, then more as you grow (about 16 times the campaign price at 10M fans), because a fixed price would make them nearly free for a star. Business IQ takes up to 30% off.
   - **Pro studio time.** Independents can record any written song in the pro studio from the mic or the city map's Pro studio pin: $1,500 a song at first, quality up to 92 instead of the bedroom's 90. A label's studio still reaches 96, since a day you book isn't months with the label's engineers. Signed to a label with its own studio, the label books it.
   - **Campaigns.** The laptop's music tab sells a campaign for your next release: a street team (+4% new listeners, $5K), a playlist push (+10%, $25K) or a full campaign (+18%, $100K), plus a little hype. One campaign covers every track of an album. Cancelling before the release refunds 80%. On a label deal (other than distribution), the label markets for you.
   - **Julian Hale** texts once you have 3,000 fans and no label, and again a year after you turn him down or let him go. He takes 15% of streaming and show money. In return he books rooms up to 1,200 people and fills them 25% better, pitches every release to playlists (+5% new listeners), and runs your business at an 85 Business IQ: cheaper studio time and campaigns, and real odds when you sign artists. Signing a label deal (other than distribution) makes him step aside.
   - **Masters as catalogue value.** The laptop's career tab shows what the masters you own are worth ($0.003 a stream), which counts toward the Wealth pillar of the legacy.
   - **Your own label.** Once you have 250,000 fans, 50 respect, $100,000 and no label deal (distribution is fine), the labels panel lets you start your own label and name it. Every six months you get a new list of up to four people to sign:
     - your day one, if he's still your friend or respects you
     - up to two former rivals with no label, once the beef has ended or they respect you (King Dre only as a near-partner, at 70 mutual respect)
     - new faces, drawn with the looks you didn't pick
   - **Signing.** Each artist asks for an advance (from their fans and talent) and a royalty (15% for Kade, 20% for a new face, 30% for a former rival). You can lowball, meet their ask, or go big. Your respect, fans and Business IQ shift the odds by up to 30 points either way. So does a rival's respect for you, Kade's friendship, and Bishop: +10 as your mentor, −15 if he's against you. Without a good Business IQ (or Julian) you see "Likely", "Even odds" or "Unlikely" instead of a number. A refusal keeps that person off your list for six months. Lowballing your day one hurts him.
   - **The roster** holds up to five artists. Each month they grow on talent and your co-sign, a quarter of the time they release a single, and the label keeps everything their royalty doesn't cover. Their royalty pays back their advance first, and each artist costs $800 a month to run. You own their masters, so their streams add to your label's value and to your Wealth pillar. After three years, an artist who has grown 50% and is paid at least their asking royalty re-signs 70% of the time, at 3 points more. You can drop anyone; dropping your day one turns him into a grudge-holding rival.
   - **The industry notices.** The news reports your label and its signings. Bishop calls to congratulate a protégé, or takes it as competition if he's already against you. Rivals on your label are off-limits for other labels, can't be dissed, and keep any beef in-house.

   In simulated ten-year careers that use everything (Julian, booked sessions, a campaign whenever cash allows, a label at the first chance with every good prospect signed), independents end with about twice the fans of a plain independent career (three times for some builds) and 3–4 more legacy points. Their own labels sign six or seven artists and earn $130K–$1.7M, with masters worth $260K–$2M. Turned up any higher, the boosts compounded through word of mouth into five-times careers.

**Balance tests** (`labels.test.js`, in the style of `career.test.js`):

- A lyrical 72 draws more Foundation interest than a commercial 85.
- Higher Business IQ gets better terms from the same offer, but never past the ceiling.
- Over ten simulated years, net worth from a smart independent career and a smart signed career sits within the same range for most builds.

---

## 6. Media: freestyles and interviews

Interviews are career events, not a publicity button. The player decides what kind of public figure to become, and the industry responds. There is no single correct answer.

### Built (`interview.js`)

- **Outlets**, each with its own room, host or hosts, audience, risk and unlock:

  | Outlet | Type | Host(s) | Opens |
  |---|---|---|---|
  | The Corner, WLAB 89.3 | Local radio | Ray Booker | From day one; may ask for a freestyle |
  | Off the Record | Underground podcast | Big Mook and Kai Reyes | From day one; respect counts extra |
  | The Drop, Wave 97.1 | Single promotion | Danny Vance, the instigator | Within 3 months of a release; pushes its streams |
  | Spill Session | Pop culture podcast | Tasha Monroe | 2K fans, 40 hype, or a controversial reputation; hype counts extra |
  | Pulse 104 Mornings | National radio | Dana Ruiz | 25K fans; may ask for a freestyle |

  Each outlet can be booked once every two months, for one action and 15 energy.
- **Questions**: 3 to 5 per interview, depending on the outlet. They come from a bank filtered by career stage (underground, emerging, breakthrough, star) and by the save: your latest release, your first show, being broke, a breakout, a run of commercial releases. Some outlets have questions of their own.
- **Answers are approaches**, and each one rolls against your attributes:

  | Approach | Checks | Leans the media toward |
  |---|---|---|
  | Tell the real story | Storytelling, Delivery | Authentic |
  | Break down the craft | Lyricism, Technical | Authentic |
  | Talk about the vision | Creativity, Versatility | Outspoken |
  | Give credit | Delivery, Versatility (safe) | Humble |
  | Crack a joke | Wordplay, Delivery | Entertaining |
  | Talk big | Stage, Delivery | Outspoken |
  | Take a shot | Wordplay, Stage (risky) | Controversial |
  | Keep it close | Business, Versatility (safe) | Mysterious |
  | Stay professional | Business, Delivery (safe) | Professional |
  | Sell the song | Hitmaking, Business | Professional |

  The odds come from the checked attributes, the approach's risk, and the host's taste. Every answer is open to every build: a 65 in Wordplay can still try a joke, with worse odds. The screen shows the ratings and the odds before you choose.
- **Danny Vance is the instigator.** A culture vulture: not really from the culture, but he knows what gets clicks. He likes controversy and entertainment and has no time for humble or mysterious answers. Every Drop interview includes one of his bait questions: "they think you're a fluke", "people say you don't write your own stuff", or "someone on the line wants smoke". Anything provocative said on his show, or any bait you take, is saved as a **spark** in `state.media.sparks` (month, outlet, host, kind, the line, whether it landed). Beef starts from these sparks: a rival hears the line and answers.
- **Hosts have personalities**. Each likes some traits and dislikes others, which moves the odds and the payoff. Ray dislikes controversy and Tasha loves it.
- **Media image**: each answer adds to a trait. The top two traits, once you have at least two answers in each, become your media image, shown in the laptop's Press tab. A controversial image opens Spill Session early.
- **Stances**: the label question records where you stand. Contradicting yourself on a later show gets called out on air and costs respect. Staying consistent earns a little.
- **Freestyle on air**: The Corner and Pulse 104 offer a beat at the end. Accepting runs the freestyle minigame in that room. An S grade goes viral: fans and hype jump, and the headline says so. Declining is fine, though Ray likes it less.
- **Afterwards**: hype, respect and fans apply at once; Single promotion adds streams to the song; a headline and the best quote go into the Press tab and the log. Walking out mid-interview costs respect and makes you look controversial.

### Planned

- **More interview types**: documentary (legacy and story), press conference (after major career news), a controversial sit-down about rumors and rivalries, and album promotion once albums exist.
- **Beef through interviews**: a host reads a rival's comment ("Krown Theory said your last album was carried by your producers") and you defend yourself, praise your producers, challenge them to a freestyle, announce a diss track, laugh it off, or refuse to answer. The rival hears it and answers on their own media run, so the industry moves without you.
- **Invitations follow your image**: sensational hosts court controversial artists; documentaries and industry panels go to respected ones.
- **Questions from the save**: albums, declining sales, label deals, awards, collaborations, as those systems arrive.
- **Freestyle details**: once the minigame has separate scoring parts, Flow drives combos, Wordplay rhyme bonuses, Delivery scoring and Stage presence the reaction.
- **Clips**: save the best moments as clips for a career timeline.

---

## 7. Rivals and beef

The industry is a cast of rival artists with their own careers. Beef grows out of what people say and do, rather than being scripted, and it can end many ways besides "you won".

### The cast

Portraits are in `assets/rivals/<id>/portraits.webp`: neutral, positive, negative. King Dre already has a sprite sheet (`assets/npcs/rival-01`), so he can appear in rooms; the others are portrait-only for now.

| Rival | Archetype | Personality (proposed) | Strongest skills | Beef triggers | Could become |
|---|---|---|---|---|---|
| **King Dre** (`rival-01`) | Established independent artist | Grudge Holder | Delivery, Stage, Business | Being called out by a newcomer; chart clashes | The first big name you can measure yourself against |
| **Saint** | The Lyrical Purist | Purist | Lyricism, Wordplay, Storytelling | Commercial sell-outs; doubts about who writes your songs | A respected peer, or the critic you can't shake |
| **Rico V** | The Commercial Superstar | Strategist | Hitmaking, Flow, Business | Disrespect of his numbers; release-week clashes | A chart rival who answers on the charts, not the radio |
| **Young Kade** | The Day One | Loyalist (can turn Grudge Holder) | Versatility, Delivery, Creativity | Being left behind; a broken promise to put him on | Collaborator, or the story's most painful rivalry |
| **Nyx** | Battle rap specialist | Purist, settles it on the mic | Wordplay, Lyricism, Freestyle | Public disrespect; questioning her pen | Friendly competitor, or a recurring battle rival |
| **Crash** | Viral sensation | Opportunist | Creativity, Hitmaking, Stage | Any publicity chance; negative interviews; perceived disrespect | A chaotic collaborator, or a rival who picks a fight before every release |
| **Bishop** | Veteran turned label executive | Strategist (business only) | Business, Storytelling, Delivery | Rejected contracts, broken deals, public criticism | Mentor, investor, or a powerful enemy. Arrives with the labels slice |

Personalities are separate from musical archetypes:

| Personality | Behaviour |
|---|---|
| Instigator | Calls people out often |
| Strategist | Waits for the right moment to respond |
| Purist | Challenges lyrical ability and authenticity |
| Opportunist | Starts controversy to promote a release |
| Loyalist | Defends friends, producers and labelmates |
| Professional | No personal attacks; competes on the music |
| Grudge Holder | Remembers disrespect for years |
| Peacemaker | Prefers to reconcile and collaborate |

### What the hosts do in a beef

| Host | Role |
|---|---|
| Danny Vance (The Drop) | **The instigator.** Reads rivals' comments to you, baits callouts, and books both sides |
| Tasha Monroe (Spill Session) | Trending drama and viral reactions; makes a beef bigger |
| Dana Ruiz (Pulse 104) | Checks the background and calls out contradictions, building on the stances system |
| Ray Booker (The Corner) | "Prove it on the record": steers toward music, and rewards a strong diss or freestyle over talk |
| Kai Reyes and Big Mook (Off the Record) | Settle it creatively: offer an on-air freestyle against a rival |

### State

Each rival has `{id, ratings (12 attributes), fans, hype, respect, personality, releases[], lastMove}`. Each relationship with the player has:

- **Intensity** 0–100: how hot the beef is. It sets the level below.
- **Attention** 0–100: how much the public is watching. It raises streams and interview invitations for both of you, and decays monthly.
- **Mutual respect** 0–100: whether this can end in respect or reconciliation.
- **Public opinion**: your share against theirs, for example 56/44.
- **History**: dated events (who said what, where), so a Grudge Holder can bring up a line from two years ago.

| Level | Intensity | What it looks like |
|---|---|---|
| 0 Neutral | 0–9 | No rivalry |
| 1 Competitive | 10–29 | Chart comparisons, playful remarks |
| 2 Tension | 30–49 | Subliminals, pointed interview answers |
| 3 Public beef | 50–69 | Direct callouts, fan debates, diss tracks |
| 4 Heated | 70–89 | Industry relationships strained, heavy media attention |
| 5 Career-defining | 90–100 | Big releases, public showdowns, lasting consequences |

Intensity rises with sparks and responses and cools a few points each quiet month. Both sides' choices move it. Not every rivalry turns personal: two Professionals can stay at level 1 for years.

### How a beef starts

- **Already built:** interview sparks (`state.media.sparks`) from Danny's bait and provocative answers.
- **Next:** winning or losing a freestyle battle; releasing in the same month as a rival; declining a feature; style-copying accusations; jealousy when you outgrow a peer (Young Kade); deliberately calling someone out by name in an interview.
- **With labels:** competing for the same deal; rejecting Bishop.

### How rivals respond (monthly)

Each month every rival with a live relationship picks a move, weighted by personality, intensity and what they have coming out:

- **Interview comment:** reaches you through Danny, Tasha, or the phone's news. The next interview can ask about it.
- **Subliminal or direct diss track:** released with real quality from their own ratings.
- **Battle challenge:** Nyx's favourite.
- **Business move:** Rico V drops the same week as you; later, Bishop pulls a deal.
- **Silence** (Strategist), or **reaching out** (Peacemaker, or once mutual respect is high).

### What the player can do

From the rivalry card or anywhere the game offers the choice:

- **Address it in an interview.** Rival questions use your four-answer example: confrontational (Lyricism), diplomatic (Business), challenge (Freestyle), dismissive (Business). Odds come from your ratings, the host's taste, the rival's personality and your history.
- **Challenge them to a freestyle**: a battle at the Underground or on air. It uses the freestyle minigame; the rival's score comes from their ratings.
- **Record a diss track**: a new song type, see below.
- **Ignore it**: small respect cost at first, then the beef cools. Against an Opportunist, ignoring is often the winning move.
- **Reach out**: available at mutual respect 50 or more; can end in a collaboration.

### Diss tracks

A fourth song type with a **target** and a **strategy**:

| Strategy | Checks |
|---|---|
| Lyrical destruction | Lyricism, Wordplay |
| Catchy public humiliation | Hitmaking, Flow |
| Personal storytelling | Storytelling, Delivery |
| Technical superiority | Technical, Lyricism |
| Unconventional response | Creativity, Versatility |
| Live freestyle response | Freestyle, Stage (performed, not recorded) |

Quality alone doesn't decide who wins a round. The verdict also weighs timing (a fast response counts, a stale one doesn't), credibility (respect), fan base size, attention, and the rival's response. A great diss from an unknown can be ignored at first; a bad diss from a star embarrasses them nationally.

### The rivalry card (phone and laptop)

One card per rival shows:

- portrait, archetype, level, overall rating and fans
- intensity, attention and mutual respect meters
- the public opinion split
- the latest development
- the moves open to you: address in an interview, challenge to a freestyle, record a diss, ignore, reach out

### How the industry reacts

- **Built with the first slices:** streams rise for both catalogues while attention is high; interview questions and invitations follow the beef; fans take sides through public opinion; famous rivalries go into the legacy.
- **With later systems:** labels push for publicity or demand you calm down; producers refuse to work with the other side; promoters book showdowns or cancel; collaborators reconsider; brands approach or back away; a rival signed to your label fights you for budget and release dates.

### A living industry

Each month, rivals also release music, gain or lose popularity, give interviews and feud with each other, and later sign deals, reconcile, retire or become executives. The news feed reports it, and a host may ask you to take a side.

### How a beef ends

- **Lyrical victory:** your music wins public opinion decisively.
- **Commercial victory:** your career clearly outperforms theirs.
- **Mutual respect:** both acknowledge each other.
- **Reconciliation:** a private talk or a public collaboration.
- **Irrelevance:** the public stops caring.
- **Defeat:** they gain credibility at your expense.
- **Legendary rivalry:** no clear winner, but it becomes history and adds to both legacies.

### Build slices

Slices 1 to 4 are built, and section 5's slice 4 ties them to labels: Bishop, labelmates and rivals signing and leaving. Retirements and alliances among rivals are still to come; personality shifts so far cover a public loss and a betrayed day one. On-air battles happen on The Corner; other rooms can host them once their art has freestyle positions.

1. **Rivals and the rivalry card** (`rivals.js`). **Built.**
   - the cast with ratings, fans, personalities and simple monthly careers
   - relationships with the meters and levels
   - sparks turned into rival reactions the next month
   - rival questions in interviews
   - the rivalry card in the phone
   - ignore and reach out
   - Young Kade's opening, as your day one
2. **Diss tracks.** **Built.**
   - the song type and its strategies
   - rounds and verdicts
   - public opinion
   - endings
   - legacy entries
3. **Battles.** **Built.** Freestyle battles against a rival, with Nyx as the specialist, at the Underground and on air.
4. **Living industry.** **Built.** Rivals feuding with each other, the news feed, taking sides, and personalities shifting (a betrayed Loyalist becomes a Grudge Holder).
5. **With labels:** planned in section 5 as its slice 4 ("Contracts meet beef"). Producer, promoter and sponsor reactions come later.

---

## 8. Background, scene and era

### Background (chosen at career start)

| Background | Starting effect | Ongoing effect |
|---|---|---|
| Battle circuit | Respect +15, Fans +2K | Freestyle grows faster; beef sparks more often |
| Street certified | Respect +10, Heat +20, Cash low | Authenticity bonus on lyrical songs; more risky events |
| Church choir | Loyalty +10 | Delivery and Hitmaking grow faster |
| College kid | Cash +$20K, Respect −5 | Business grows faster |
| Producer first | Creativity grows faster | Recording costs −50% |
| Industry connected | Connections +30, Respect −10 | Earlier label offers; "industry plant" whispers cap respect early |

### Scene

Home scene gives a strong regional fanbase and a small bonus to songs that fit its sound. Touring other regions spreads fans. Later, scene could shape which rivals and labels you meet.

### Era

The era already sets the start year. In career mode it changes the rules:

| Era | Distribution | Independent reach | Virality | Also |
|---|---|---|---|---|
| 1980s | Label or local only | 0.2× | Very low | Live shows and radio matter most |
| 1990s | Label-driven, physical | 0.35× | Low | Respect weighted heavily; mixtape tapes build local hype |
| 2000s | Peak physical, ringtones | 0.5× | Medium | Big advances; mixtape circuit |
| 2010s | Blogs, mixtapes, streaming arrives | 0.8× | High | Free mixtapes build fans, earn nothing |
| 2020s | Streaming, short-form video | 0.95× | Very high | Hitmaking gets a virality bonus; independence is viable |
| Future | Open sandbox | 1.0× | Extreme | Fast fame and fast decline |

The world ages with the player: a 1994 start reaches the streaming era by 2014, and the rules shift under you. Adapting (Versatility) becomes a skill. Section 15 plans how (the era engine).

---

## 9. Turns, growth and ageing

**Turn**: one week, four to a month, with seven actions a week, limited by energy (section 16K). The money and the month's report come at the end of each month. A "skip to next event" button (section 16K, slice 3) keeps a 20-year career quick.

**Month resolution:**
1. Resolve actions (rolls).
2. Release performance and royalties.
3. Monthly costs (lifestyle, team, debt).
4. Hype and heat decay.
5. One random event, if any (offer, invitation, beef spark, opportunity, setback).

**Year end**: a recap with chart positions, fictional awards and rating changes.

**Attribute growth**: using an attribute earns XP toward +1. Each attribute can grow up to its starting rating + 10, capped at 99. Growth is fastest before 26, flat until 34, then performance attributes (Stage, Freestyle, Flow, Delivery) slowly decline while Lyricism, Storytelling and Business keep growing. A veteran's sheet should look different from a rookie's.

**Lifestyle**: the player sets a lifestyle level (modest, comfortable, flashy). Flashy costs a lot but adds hype; modest protects cash. It's an easy lever for money management.

---

## 10. The end card

At retirement, show a career card that extends the builder's artist card:

- Legacy score and tier, with the four pillar scores
- Years active, albums, best-selling project, highest-charting single
- Peak fans, lifetime units, certifications (gold, platinum)
- Beef record (W–L)
- Net worth and masters owned
- A one-line career summary from the archetype and ambition, for example: "A pen-first artist who went independent in 2016 and never looked back."

Saved careers go in a **Hall of fame** list, so players can compare runs with different builds.

---

## 11. Code structure

Keep career logic as pure functions, like `model.js`, so it can be tested and simulated without a browser.

- `career.js`: `startCareer(build, background, ambition)`, `takeTurn(state, actions, rng)` returning a new state and an event log, `legacy(state)`.
- `career-data.js`: action recipes, backgrounds, era rules, labels, event tables.
- Seeded RNG passed in, so careers replay exactly and tests are deterministic.
- Save to local storage under a separate key, `raplab-career-v1`.

**Balance tests answer the "does the matrix matter?" question.** Run, say, 500 simulated 15-year careers per archetype with a simple policy and assert things like:
- Hitmaker builds average more peak fans than Pen Architect builds.
- Pen Architect builds average more respect.
- Higher Business IQ gives higher net worth with the same policy.
- No single build wins every Ambition.

If a change breaks those, the rating sheet has stopped mattering, and the tests say so.

---

## 12. Build order

Ship it in slices, each playable on its own:

1. **Core loop**: monthly turns (weekly since phase 7.5, section 16K); actions are write, record, release, perform, rest; state is fans, hype, respect, cash, energy; recipes drive song quality; retire and get a Legacy score. Plus the balance simulation tests.
2. **Labels and contracts**: scouting, offers, negotiation, life on a label, and the independent path. Planned in detail in section 5.
3. **Media**: radio freestyles and interviews. *First slice built: five outlets, six hosts, attribute-checked answers, a media image and on-air freestyles (section 6).*
4. **Rivals and beef**: a fixed cast with personalities, relationships, rival reactions, diss tracks, battles and a living industry. Planned in detail in section 7.
5. **Background, era rules, growth and ageing**.
6. **End card and Hall of fame**.
7. **Making music**: beats, a songwriting minigame, recording takes, mixing and release prep. Planned in detail in section 14.
8. **Communication, media and eras**: the era engine, an inbox that changes device with the years, era-aware dialogue, outlets with opinions, public image, a public feed, era-aware campaigns and the charts foundation. Planned in detail in section 15.
9. **Career loop and era interfaces**: the HUD and next action, the apartment, technology by era, the phone, a virtual internet, print, fuller charts, the calendar and polish. Planned in detail in section 16.

Slice 1 is the one to get right: if writing a commercial song with a Hitmaker build doesn't feel different from writing one with a Pen Architect build, the later layers won't fix it.

**Status:** slice 1 is built (`career.js`, played from `index.html`). It differs from the full design in a few ways, kept simple on purpose for now:

- There is no background choice yet. Every artist starts at 18 with $1,500, living at home ($150 a month).
- Releases are singles only. Recording happens in the bedroom, which caps quality at 90% of a real studio's.
- Shows are always at the underground venue (400 capacity) and use the freestyle minigame for the grade.
- You can retire after 3 years. Six months in a row below $0 ends the career.
- The balance tests in `career.test.js` play 10-year careers on autopilot. In the 2020s, an elite hitmaker averages about 1M fans and $1M earned, a pen-first artist about 300K fans with much higher respect, and an all-65 rookie about 18K fans.

---

## 13. Phaser and 2D art

Use Phaser for scenes and minigames, and keep menu-heavy screens (contracts, dashboard, interviews, builder) as HTML. Career rules stay in plain modules with no Phaser code, so balance tests run under `npm test`. Load Phaser only in career mode.

The freestyle booth (`stage.html`) is the first test run: a rhythm minigame whose tempo and timing window come from the Freestyle rating, and whose score blends timing (70%) with the freestyle recipe (30%). Next candidates: a live-show crowd meter (Stage presence), beef round replays, and a layered avatar that changes over a career.

The apartment hub (`home-scene.js`) follows the same split. Phaser handles walking on the floor area and the object hotspots (bed, wardrobe, notebook, laptop, mic, door). Each object opens an HTML panel, and the panel calls the career rules. New rooms should follow the same pattern: a background, a floor rectangle, hotspots with a stand point, and a panel for each hotspot. The door's city map is where they connect.

Before real art: pick one art style, keep original likenesses only, track each asset's source and license, and consider a bundler such as Vite once there are image and audio files.

---

## 14. Making music

Today a song is one click: pick Lyrical, Commercial or Experimental, and the pen roll gives you a draft. Recording is a second click and a second roll. This section turns making a song into a loop you play: find a beat, write the bars, record the take, mix it and put it out. Each step is a small minigame. Your ratings decide what you're offered and how high each step can go, and your play decides how close you get.

All of it stays pure rules in modules (`songwriting.js`, `beats.js`, `takes.js`, `mixing.js`), with Phaser and HTML panels on top, like the rest of career mode. Every minigame also gets a `simulated…(build, accuracy)` function, like `simulatedFreestyle`, so the balance sims and tests keep running without a browser.

### Ground rules

- **Ratings open doors, play walks through them.** Your ratings set the level, as the recipe does today, and play moves the result around it: a decent session lands about where Quick write would, a great one adds up to about 15 points (in the booth, up to 18), a careless one costs as much. On top of that, the best options only appear for artists with the ratings for them. A 65-Lyricism artist who plays perfectly still can't write what a 98-Lyricism artist can, because those lines are never offered. (The plan first said a 70/30 blend like the freestyle's; slice 1 showed that would let a perfect rookie out-write a careless pen architect, so it uses the swing instead.)
- **Nothing has a fixed score.** A line isn't worth 8 points. Lines score by how they fit together: rhyme, rhythm, theme and connection to the lines around them. The same line can be the best choice in one verse and the worst in another.
- **Same action economy.** Writing is still one action, recording one action and releasing one action. Buying a beat and mixing are free, and mixing happens inside the recording action. Months shouldn't get slower.
- **Quick versions stay.** Every step has a one-click "Quick write", "Quick record" or "Let the engineer mix" that plays itself at about 60% accuracy. Players who don't want the minigame lose a little quality, never the ability to keep moving. The sims use these.
- **Old saves still load.** Songs without the new parts keep their single quality score.

### A song's ratings

One quality number becomes five parts, each 0–100:

| Part | Made in | Driven by |
|---|---|---|
| **Lyrics** | Writing session (verses) | Lyricism, Wordplay, Storytelling, Creativity |
| **Hook** | Writing session (chorus) | Hitmaking, Versatility, Flow |
| **Delivery** | Recording | Flow, Delivery, Technical, and the beat's difficulty |
| **Production** | Beat choice | Beat quality, and how well it fits your style |
| **Mix** | Mixing | Your mix, or the engineer's skill |

Overall quality is a weighted blend that depends on the song type, so everything that reads `song.quality` today keeps working:

| Type | Lyrics | Hook | Delivery | Production | Mix |
|---|---|---|---|---|---|
| Lyrical | .40 | .10 | .20 | .15 | .15 |
| Commercial | .10 | .40 | .15 | .25 | .10 |
| Experimental | .25 | .20 | .15 | .25 | .15 |
| Diss track | .45 | .10 | .25 | .10 | .10 |
| Storytelling (new) | .45 | .10 | .20 | .15 | .10 |

The parts also pull in different directions after release, so two songs with the same overall score can land with different audiences:

- **Critics** read mostly Lyrics, plus originality (an experimental song or an unusual beat).
- **Discovery and breakouts** read mostly Hook and Production.
- **Loyalty** reads Lyrics and Delivery.

A lyrical song at 90 earns respect and reviews. A commercial song at 82 with a 95 hook can be the bigger hit.

### Step 1: Write (the notebook)

Picking a song type opens a writing session at the desk (`writing-desk`; once you've made it, `writing-desk-lux`). The notebook (`studio/notebook.webp`) fills the screen. Untimed: think as long as you like.

1. **Pick a subject.** A few are always there (ambition, the block, the come-up, loyalty, money). Others come from your career: your first sold-out show, a label you turned down, a beef, Kade, getting dropped. A subject drawn from something that really happened in the last few months adds a small authenticity bonus with critics.
2. **Build the bars.** Four bars a verse. For each bar the notebook offers several candidate lines and you pick one. The draft meter updates as you go, but only the finished verse is scored.
3. **Revise.** A few times a session you can tear out a bar and get new options. Past the free revisions, each one costs a little energy.

**How a verse scores** (all relationships between lines):

- **Rhyme scheme**: end words in the same rhyme family, in couplets (AABB) or alternating (ABAB). Internal rhymes add a bit. A broken scheme costs the most.
- **Rhythm**: syllable counts that sit close together read as a steady flow. Wild swings read as clumsy unless Flow is high.
- **Theme**: lines that fit the subject. Off-topic lines drag the verse down.
- **Connection**: lines that share an image or idea with the line before (a motif tag such as *climb*, *city* or *money*) build on each other.
- **Devices**: metaphors, double meanings and punchlines add the most when they land where they belong: a punchline in the last bar, not the first.

**What ratings do in the notebook:**

| Rating | Effect |
|---|---|
| Lyricism | Unlocks more sophisticated lines (higher tiers in the bank) |
| Wordplay | Unlocks metaphors, double meanings and punchlines |
| Storytelling | Unlocks stronger narrative lines and more career subjects |
| Creativity | Adds unconventional options that break the obvious rhyme but score big when they connect |
| Hitmaking | Unlocks memorable hook phrases |
| Versatility | More candidates per bar (3 at low Versatility, up to 5), and lines from other styles |

**The line bank** is original writing in `lyrics-data.js`. Each line carries its end word's rhyme family, syllable count, subject tags, motif tags, devices and tier. Lines are part hand-written and part built from templates with slots ("I turned every {setback} into something I could {use}"), so a few hundred entries give plenty of variety. Slice 1 ships four subjects; the rest come with slice 2.

#### The other session types

Each song type plays a different writing game, so sessions don't all feel the same:

- **Lyrical: Build Your Bars.** The verse game above, two verses, with a simple hook pick.
- **Commercial: Find the Hook.** You build a four-line chorus from short phrases. It scores on repetition (a phrase that comes back, but not every line), rhythm (stress patterns that sit in the beat's pocket), simplicity (short, sticky words and a title drop) and a melody choice from contours Hitmaking unlocks. Verses get a quick pick.
- **Experimental: Break the Pattern.** You combine three cards: a theme, a rhythm and a production texture, drawn from unusual pairings. Some combinations click and some fall apart. Creativity reveals hints about which. It keeps its higher variance.
- **Diss track: The Counterattack.** The topics come from the rivalry's real history (`rel.history`, their losses, their label, a sellout, what Kade knows about you). True, recent topics hit hardest. Something made up risks a rebuttal that costs you respect. The strategy you already pick (`writeDiss`) decides which kinds of line are on offer.
- **Storytelling: Tell Your Story** (a new song type). Pick events from your career log and put them in order: setup, conflict, turn, resolution. It scores on chronology, cause and effect, and the emotional arc. A storytelling song about a rejected contract, Kade's betrayal or your first big show reads as true because it was. Critics +10, loyalty +3, lower breakout odds.

### Step 2: Pick a beat

Before recording you need production. The **Beat Library** opens from the laptop and when you visit a producer. It's laid out on `studio/panel.webp`: producers down the left, beats in rows on the right, preview and buy buttons along the bottom.

Each beat has:

- a name, producer, style and BPM
- production quality
- difficulty to perform
- a price and terms: a **lease** (cheap; other artists can use it too, and now and then a rival does) or **exclusive** (yours alone)
- a producer relationship requirement for the best ones
- **compatibility** with your ratings, shown as a percentage

Compatibility comes from style against your ratings (boom bap leans on Lyricism and Technical, trap on Flow and Hitmaking, melodic on Versatility and Hitmaking, experimental on Creativity), BPM against Flow (fast beats need it), and difficulty against Delivery. Production = beat quality × (0.7 + 0.3 × compatibility), and compatibility also raises the ceiling on your recording take. A cheap beat that fits you can beat an expensive one that doesn't: finding the right beat is the strategy.

**Producers:**

| Producer | Sound | Price range | How you get access |
|---|---|---|---|
| **Tez Morrow** (`npcs/producer`) | Boom bap, melodic trap | $100–500 | From day one; he already knows you |
| **Otis "Unc" Grant** (`producers/otis-grant`) | Soul samples, boom bap. Runs the local independent studio (`beat-lab`) | $400–1,500 | Respect, or a strong song on one of his beats |
| **Nia Brooks**, who produces as **Metro District** (`producers/nia-brooks`) | Commercial, pop-rap, polished | $2,500–15,000 | 50K fans or a label deal; the relationship opens exclusives |
| **Ken Aoki** (`producers/ken-aoki`) | Mix engineer at the pro studio, not a beat seller | Per mix | Booking a pro or elite session |

The names are suggestions; rename freely. Signed artists also get a monthly beat from the label's in-house producers, as part of the recording budget. Buying beats and having hits on them raises a producer's relationship, which opens better beats, discounts and the odd free one.

**Previews you can hear.** `beat.js` grows from one boom-bap loop into a small pattern generator: style presets (boom bap, trap hi-hats and 808s, melodic pads, drill-like slides), seeded by the beat's id so the same beat always sounds the same. It's synthesised with Web Audio, so it's original by construction and needs no licence. Real recorded instrumentals can replace it later, each listed in `ASSETS.md` with its licence.

### Step 3: Record (The Perfect Take)

The recording minigame reuses the freestyle's timing engine (`freestyle.js` charts, `press`, `expire`) with a different goal. A live show tests whether you can move a crowd. Recording tests whether you can deliver a clean take.

- The chart comes from your actual lyrics: syllables become notes, so a busy verse is a busy chart, and the beat's BPM sets the speed.
- **Tap** words in their timing window. **Hold** sustained words and melodic hook lines. **Release** at breath marks; holding through one runs you out of breath.
- **Emphasis**: punchline words are marked and score extra when hit dead on.
- **Streaks** across bars add to the take.
- **Levels**: sloppy clusters of hits push the input meter into the red, and a clipped take loses points.
- The song records in sections (verse, hook, verse). The best take of each section is kept.

**Retakes** are the catch. Unlike a show you can redo a section, but each extra take costs energy, and at a paid studio a session covers two takes before each extra one costs a fee. A good take now or chase perfection: the player decides.

Delivery = take score (70%) + `RECORD_RECIPE` (30%). The take screen uses the pad lights (`studio/pads.webp`: idle, coming up, in the window, hit, miss, off) as hit targets, the mic states (`studio/mic.webp`: off, recording, take kept) as the session light, and a waveform from `studio/waveforms.webp` to show how the take came out, from thin to clipped.

#### Where you record

Equipment and rooms set a **soft ceiling** on the song's overall quality. Above the ceiling, every point counts for about a third, so an exceptional performance can still beat the room. These replace today's flat studio multipliers (`HOME_STUDIO_QUALITY`, `SESSION_QUALITY`, `PRO_STUDIO_QUALITY`):

| Room | Soft ceiling | Cost | Art |
|---|---|---|---|
| Starter bedroom studio | 75 | Free | `bedroom` |
| Upgraded home studio | up to 85 | Equipment purchases | `home-studio` |
| Local independent studio (Otis's) | 92 | $200 a session | `beat-lab`, `booth` |
| Pro studio | 97 | $1,000 a session (today's pro session, priced by stature) | `pro-studio`, `mixing-desk` |
| Elite studio | 100 | $3,000 a session | `studio-elite`, `booth-elite` |

On a label, the label books: Foundation and Neon District use a pro studio, Sterling, Concrete Crown and Crossline an elite one, and the cost goes on your balance as it does now. The numbers are starting points for the sims to tune.

**Home equipment** is bought from the laptop. Each upgrade raises the home ceiling a step, from 75 toward 85, and some also help your own mixing:

- Microphone
- Audio interface
- Studio monitors
- Headphones (`studio/headphones.webp`)
- Acoustic treatment
- Production software

Roughly $300–4,000 each, priced so a home studio pays off over a career but doesn't make paid studios pointless.

### Step 4: Mix

A light mixing console at the desk (`mixing-desk`), built from `studio/console-parts.webp`: a fader track and cap, white and orange knobs, mute and solo buttons and a level meter.

- Four channels (vocal, drums, bass, hook and ad-libs) plus the master. Each has a fader and a knob for tone.
- Each beat style has a target profile. A reference waveform shows the shape to aim for, and the mix scores on how close you get.
- You can hear it: the beat preview plays through Web Audio gain nodes the faders control, with a synthesised guide vocal following the syllables, so pushing the drums up sounds like it.
- Or don't mix yourself. **Ken Aoki** mixes at the pro and elite studios for a fee, and a producer can mix their own beat (Tez around 70, Otis 80, Nia 90). The result depends on their skill and your relationship.

### Step 5: Release

Releasing gets a short preparation screen before the existing release step:

- **Cover art**: pick from a few generated covers (the album cover icon and a palette), or pay for a commissioned one. A small hype bonus, nothing more.
- **Release date**: this month or next. The screen warns you when a rival or labelmate is dropping that month, which ties into the release clashes from section 5 (`roster.js`).
- **Promotion**: the existing campaigns from slice 5 of section 5.
- **Features**: ask a friendly rival or labelmate to feature. Their fans add discovery, the relationship moves, and a feature from someone you're beefing with is off the table.

Then **reactions**: a review line chosen by score band, a short social feed of fan comments, and industry feedback from Theo, your label head or Danny Vance, through the existing news and messages.

### The art and where it goes

| File | Use |
|---|---|
| `backgrounds/writing-desk.webp` | Writing sessions |
| `backgrounds/writing-desk-lux.webp` | Writing sessions after you've made it (big wealth or your own label) |
| `backgrounds/beat-lab.webp` | Otis's local studio and beat visits |
| `backgrounds/booth.webp` | Recording at the local and pro studios |
| `backgrounds/booth-elite.webp` | Recording at the elite studio |
| `backgrounds/studio-elite.webp` | The elite studio's control room |
| `backgrounds/mixing-desk.webp` | Mixing, and Ken Aoki |
| `backgrounds/home-studio.webp`, `pro-studio.webp` | Already in the project: the upgraded home studio and the pro studio |
| `studio/notebook.webp` | The writing screen |
| `studio/pad-controller.webp`, `pads.webp` | Recording hit targets and their states |
| `studio/mic.webp` | Recording session light |
| `studio/console-parts.webp` | Mixing console controls |
| `studio/waveforms.webp` | Take results and mix references |
| `studio/headphones.webp` | Equipment shop, beat previews |
| `studio/panel.webp` | Beat Library frame |
| `studio/icons.webp` | Steps of the song loop, the shop and the song card (4×4 sheet) |
| `producers/<id>/portraits.webp` | Otis Grant, Nia Brooks, Ken Aoki (neutral, pleased, skeptical) |

### Build in slices

1. **Built.** **The notebook.** Build Your Bars for lyrical songs: four subjects, the line bank, scoring, rating gates, revisions, the writing-desk scene. Songs gain Lyrics and Hook parts. Quick write for every type.
2. **Built.** **Session types.** Find the Hook, Break the Pattern, the Counterattack (diss topics from rivalry history) and Tell Your Story (a new storytelling type with subjects from your career log). The rest of the subjects.
3. **Built.** **Beats.** Producers, the Beat Library, leases and exclusives, compatibility, relationships and generated previews. Songs gain a Production part.
4. **Built.** **The Perfect Take.** The recording minigame built from your lyrics, retakes, studio tiers with soft ceilings, Otis's studio, the elite studio and home equipment. Songs gain a Delivery part.
5. **Built.** **Mixing.** The console, audible mixing, Ken Aoki and producer mixes. Songs gain a Mix part, and the five parts start driving critics, discovery and loyalty separately.
6. **Built.** **Release and reactions.** Cover art, release dates, features, reviews and the social feed.

**How slice 1 plays (`songwriting.js`, `lyrics-data.js`).** Picking "Lyrical: write it bar by bar" at the notebook opens the writing session over `writing-desk` (or `writing-desk-lux` once you have your own label or $250K). The left page fills with what you've written and a live draft meter; the right page offers the next choice. Number keys pick an option, Backspace crosses out the last bar. Closing the notebook loses the draft but spends nothing. Keeping it spends the write action, plus 3 energy for each page torn out past the free ones.

- **Subjects:** From the Ground Up (ambition), Corner Stories (the block), Day Ones (loyalty) and Paper Chase (money). Career subjects come in slice 2.
- **The bank:** 94 original lines in eight rhyme families plus a few unconventional "free" lines, each tagged with subject, motifs and devices, and 15 hooks. Syllables are counted in code.
- **Gates:** a line's tier needs 94 (any influence), 96 or 98 in the rating its devices call for: Creativity for unconventional lines, Wordplay for metaphors, double meanings and punchlines, Storytelling for imagery, Lyricism for the rest. A rookie with 65 everywhere sees 37 of the 94 lines; a Pen Architect sees 90. Versatility gives 3, 4 or 5 options a bar, Lyricism 96+ a third free revision, Flow 94+ more slack on syllable swings, and Hitmaking opens the better hooks.
- **Scoring a verse:** rhyme scheme 30% (AABB or ABAB; a word rhymed with itself is half a rhyme), rhythm 15%, on subject 20%, connection 15% (neighbouring lines sharing a motif), devices 10% (a punchline is worth most in the last bar) and craft 10% (line tiers). Every bar that completes a pair is offered at least one true rhyme.
- **The swing:** lyrics = lyrical recipe + (verse score − par) × 0.8, plus a small roll (±3). Each build's par is what a decent session scores with the lines its ratings open, measured once by simulation and cached, so a rookie's smaller bank doesn't make the notebook worse than Quick write. The song's pen is its lyrics part, so recording and everything after work unchanged. The hook part uses Hitmaking, Versatility and Flow and is stored for slice 5, when the five parts start driving the song.
- **Simulated sessions** (300 per archetype, best pick by partial verse score): a decent session (60% accuracy) lands on Quick write for every build, a sharp one adds 6 to 10 lyrics points (capped at 100), a careless one costs 10 to 14. A perfect rookie (lyrics about 36) still sits far below a careless Pen Architect (about 82). Quick write is unchanged, so the balance sims are too. Real players who plan ahead (the sims don't) can reach higher.

**How slice 2 plays.** The notebook is now one engine (`songwriting.js`) running five games; each is an optional subject, a fixed run of slots filled from offered options, and a breakdown. The notebook panel opens Lyrical, Commercial, Storytelling and Experimental sessions, plus the diss track; a row of Quick write buttons covers every type. On the diss panel, picking a strategy opens the Counterattack, and Quick write sits underneath. Every game uses the same par and swing as slice 1, so a decent session lands on Quick write: lyrics or the hook move with your play, the other part comes from your ratings.

- **Find the Hook** (`writing-data.js`: 45 phrases, six ways to sing it). Tez's loop sets a pocket (bouncy 96 BPM: 6–8 syllables; half-time 140: 7–10; heavy 78: 4–6). From line 2 you can repeat an earlier line. The chorus scores on repetition (two distinct lines in four is best, all the same or all different is worst), rhythm in the pocket, simplicity, a title drop said twice, subject, and whether the way you sing it suits the chorus: a chant wants short repeated lines, call and response wants line 3 to answer line 1, an earworm wants a title twice. Hitmaking opens punchier phrases and the earworm and stadium anthem. The song is titled after its hook.
- **Break the Pattern** (26 cards). A theme, a rhythm and a production texture; tag pairs click (dream and slow, machine and broken) or clash (fast and slow, sparse and dense). It scores on chemistry, boldness (card tiers) and surprise. Creativity opens the bolder cards and shows hints: 94 a hunch, 96 every click, 98 clicks and clashes. Without Creativity it stays a gamble, with a wider roll (±10).
- **The Counterattack.** The ammunition is the real rivalry: their last diss by name, rounds you won or lost, their label, the size gap, the respect gap, something they said on air, plus three things true about each rival and some rumours anyone could say. Each line has a kind (bars, chant, personal, left field) that suits a strategy, and a power. It scores on truth, fit with your strategy, freshness, escalation (save the strongest for last) and variety. Rumours score lower on truth and carry a risk: on release, each one gives the rival a 30% chance of receipts, which costs 6 points of diss score and some respect.
- **Tell Your Story** (the new **Storytelling** type: critics +10, loyalty +3, breakout odds ×0.5). Four chapters: setup, conflict, turn, resolution. The cards are your career (`story.js`: day one, your first song, release and show, breakouts, going broke, labels signed, turned down, dropped or bought out of, rounds won and lost, Kade, your own label, your fans and respect now), plus 15 generic chapters Storytelling unlocks. It scores on chronology, the arc (rise, climb, comeback or fall), the right moment in the right chapter, truth and craft. A new career has little to tell; a long one has plenty.
- **Career subjects.** Lyrical and commercial sessions offer up to three subjects from your last two years (The Deal I Turned Down, Dropped, Round Won...). Written within six months, critics add 4. A storytelling song with two fresh real moments gets +3. The state now records the three moments it didn't keep before: your first show, a label you turned down and going broke (`career.milestone`).
- **Simulated sessions** (all-rounder, 160 each): a decent session lands within a point or two of Quick write in every game. Playing well adds about 9 (Find the Hook), 7 (Tell Your Story), 5 (Break the Pattern) and 4 (the Counterattack, where rumours are the gamble). Careless play costs 8 to 15.

**How slice 3 plays (`beats.js`, `beat-data.js`, `beat.js`).** The Beat Library opens from the laptop's Music tab and from the mic. It sits on `studio/panel.webp` over `beat-lab`: producers down the left, then your stash; five beats a month from each producer on the right; preview, lease and exclusive along the bottom. A row of song types along the top switches the production numbers to the kind of song you're shopping for. At the mic, each written song has a beat picker (the best one you have is chosen for you) and shows the production it will get.

- **Producers.** Tez Morrow (boom bap, melodic trap, the odd experiment; quality 60–80, $100–500, relationship 30 from day one), Otis "Unc" Grant (soul, boom bap, a little drill; 64–86, $400–1,500; 30 respect or a song critics scored 70+) and Metro District, Nia Brooks (pop rap, trap, melodic, drill; 76–95, $2,500–15,000; 50K fans or a label deal). An exclusive costs 3–4× the lease. Prices fall with Business IQ or a manager, and 15% more at relationship 40. Ken Aoki arrives in slice 5.
- **The catalogue.** Each producer's five beats are seeded by the month, so they're the same every time you look and new next month. The fourth and fifth need relationship 25 and 45 (the third 10). Otis sells exclusives from relationship 10, Metro District from 25. A lease adds 4 relationship, an exclusive 10, a song of quality 75+ on their beat 6 and a breakout 12. At 60 their beats are a little better and they sometimes send one free. The stash holds six unused beats.
- **The house loop.** Tez's loop is free, never runs out, and he flips it to suit the song type (boom bap, soul, melodic trap or experimental), so it always fits. Quality 62.
- **Compatibility** = 0.6 × the style's recipe (boom bap: Lyricism, Technical, Wordplay; soul: Storytelling, Lyricism, Delivery; trap: Flow, Hitmaking, Delivery; melodic: Versatility, Hitmaking, Flow; pop rap: Hitmaking, Versatility, Delivery; drill: Flow, Delivery, Technical; experimental: Creativity, Versatility) + 0.2 for pace against Flow + 0.2 for difficulty against Delivery. **Production** = quality × (0.7 + 0.3 × compatibility), × 0.9 on a style that doesn't suit the song type.
- **Quality** = (1 − w) × (0.6 pen + 0.4 take) + w × production, then the studio multiplier as before, with w from the table above (lyrical and storytelling .15, commercial and experimental .25, diss .10). The other parts still wait for slices 4 and 5. Songs keep `beat` (a snapshot) and `parts.production`.
- **Leases and labels.** On release a leased beat has a 12% chance a rival put out a song on it too: 20% fewer new listeners and a news item. Exclusives and label beats never clash; album tracks don't roll. A signed artist (not distribution) gets a beat from the label's producers each month, up to two unused: Sterling pop rap 86, Concrete Crown boom bap 82, Crossline experimental 82, Neon District trap 80, Foundation soul 72.
- **For you (`beat-picks.js`).** The Beat Library opens on up to four beats you can have today for the kind of song you're making: the best fit, the cheapest that beats the free house loop, a different sound and someone new. Each shows the production you'd get and how far that is over the loop, and leases in one press. Everything else is under All beats.
- **Previews** (`beat.js`, `previewBeat`). A step sequencer with a preset per style (swung boom bap with chord stabs, chopped soul chords, trap hats with rolls and 808s, melodic pads and bells, bright pop plucks, sliding drill bass, odd-length experimental bars with glitches), seeded by the beat's id for the key, progression, kick pattern and melody. Four bars, or eight for fast styles. Space plays or stops the selected beat.
- **Balance.** Recording on the house loop costs a strong build 3–6 quality against slice 2 (a Pen Architect's lyrical song about 78 → 75, a Hitmaker's commercial 79 → 73); the best beat they can reach with a relationship (production around 90) brings it back to 79–80. A rookie's songs rise a few points on a good beat, but beats never close the gap between builds: in the sims a Hitmaker buying the best affordable lease gains about 4 quality on commercial songs and still out-scores a Pen Architect doing the same by more than 10. The archetype balance sims (Hitmakers win reach, Pen Architects win respect) pass unchanged on the house loop. Slice 4's soft ceilings replace the flat studio multipliers, which is when the top end opens up.

**How slice 4 plays (`takes.js`, rooms and gear in `career.js`).** At the mic each written song gets a beat and a room, then **Step in the booth** or **Quick record**. Both spend the record action and pay the room up front. The booth opens over `booth`, `booth-elite`, the bedroom or (with three pieces of gear) `home-studio`, with three sections down the left (verse 1, hook, verse 2), the lyric sheet and mic light on top, the lane with the pad, and the result with its waveform underneath.

- **The chart is your song.** Notebook songs now keep their words (`song.lines`, punchlines marked). Each line is a bar: its words are spread by syllable over the bar and snapped to 16ths, the last word lands on the rhyme (orange), a punchline's last word is bigger, and in the hook the last word is held (blue). Light words (a, the, my...) ride along with the next word unless the beat is hard. Quick-written songs, and verses a chorus-only session never wrote, are filled from the line bank, seeded by the song. Fast beats are charted in half time.
- **Timing** reuses the freestyle's `press` and `expire`. Windows grow with Flow and Delivery (about ±115 ms for a rookie, ±185 for a Hitmaker) and shrink on a hard beat. Holding through a breath mark runs you out of breath; sloppy or stray hits push the level meter into the red, and each clip costs points. The take scores perfect 1 and good 0.6 (0.45 on rhymes and punchlines: they pay in full only dead on), holds on how close to their end you let go, minus strays, clips and lost breath, plus a little for the longest streak.
- **Retakes.** Each section keeps its best take. Two takes a section are included; each one after costs 4 energy and, at a paid studio, 15% of the session. Finishing with a section never taken gives it a quick take; so does ending the month with the session open.
- **Delivery** moves from the quick-record level with how the takes went against par (see **Skill counts** below), capped by the beat's fit (0.75 + 0.25 × compatibility). Par is a build's decent take (60%) on that beat, simulated once and cached, as in the notebook. A decent take matches Quick record.
- **Practice** runs the same words on the same beat for free, as often as you like. It's scored but never kept, and changes nothing in the save. A take can be stopped; a real one is spent.
- **Skill counts (`take-rules.js`).** Quick record levels off above 70 strength (70 + 60% of the rest), so one click never makes a great take. A take at par equals it, a perfect one reaches strength + 18 (at most 100), and hitting nothing leaves 60% of it. For a Mic-first artist: 51, 86 quick, about 95 for good takes, 100.
- **At the notebook (`writing-guide.js`, `lyric-notebook.js`).** A new song asks five things (title, subject, style, tone, beat); the rest is under Advanced creative settings with working defaults. Progress by section and the next step stay above the page, the beat and the way on stay below it. Feedback is four words with their numbers (lyrics, hook, coherence, originality) and one suggestion that can open the line it's about; the full numbers are under Detailed analysis. Lyrics and hook within two points of your best say so instead of "Needs work". Tips show until a first song is kept or they're hidden. None of this changes a score.
- **Your artist's drafts are your own work.** Assist, "Let the artist draft this section" and Quick write are conveniences: the credit stays with the artist and nothing counts them as outside writing. Only hiring another character may.
- **Who wrote it (`writers.js`, `writer-data.js`, `writers-ui.js`).** Every song's DNA page says who wrote each section, whose idea it was, who's credited and how the song is shared. It's worked out from the song, so old songs read as your own work.
- **Hiring a writer.** Writing arrangement in the notebook's advanced settings, or Find a writer, leads to the Writers page, where all the business is. Songs started with the old collaborator menu keep that person and their 20%. A consultant marks up to two lines and shows better ones you could write (no action, no share, no charge if they find nothing). A co-writer takes one verse (usually 15% of the song) and a hook specialist the hook (10%): one action, paid at once, due in one to three weeks. The section is theirs until then; the rest of the song is yours to write. Terms trade the fee against 5 points either way, and you can ask for a fifth off once a month.
- **In confidence.** A ghostwriter takes one verse or all of them, another takes the whole song, and a diss writer hands in a finished diss, in secret or credited. The terms show an agreement, a tape of them doing it, and the chance it ever gets out, in words and percentages. Their share goes to a company name. The song's page keeps what only you know. If somebody starts asking, it's on your "Needs you" list for two months before it comes out.
- **When it gets out (`scandal.js`, `scandal-ui.js`).** If you don't settle a warning, it goes public: a tape, a rival's accusation, a producer's slip, a writer you've upset, or plain talk. Sometimes the rumor is false, and then it can only help you. You have two months to answer: say it's true, deny it, answer with a record of your own, battle the rival, settle, or say nothing. The page shows what each would cost before you choose. The next interview asks too, and how well you say it counts. What it costs depends on what was hidden, what you're known for (from your last 16 releases and your battles) and the decade. One at a time, six months apart, and a quiet year wins some of it back. A label that isn't happy may offer to pay for a writer (event `penman` in `politics.js`).
- **The invisible pen (`pen.js`, `pen-ui.js`).** From the notebook, you can take writing work under a pen name. Artists and labels say what they want, what it pays, whose name goes on it and when it's due. You can ask for one thing: more money, or your name on it. You write it in the same notebook (or your artist does), and the page tells you how they'd take it before you hand it in. A weak one comes back once, then costs you the job. The song comes out one to three months later as a song you placed (`rights.js`), so royalties and hits work the same way. Your pen name's reputation, or half your respect as an artist, decides who calls. Tell people you wrote a secret one and you get the credit, lose the client, and nobody trusts you with a secret for a year. Hired writers can't do this work for you. A career spent on it ends as a Songwriter (`WRITER` in `legacy-profile.js`). Clients only ask for subjects the line library can fill.
- **Six songwriting achievements (`writing-badges.js`).** A secret hit for somebody else; five clients who are known everywhere; $1 million from writing for others; your words on five classic albums; coming through a big ghostwriting scandal; and platinum with every released song your own. They use badges 5 and 7 to 11 of `achievement-icons.png`.
- **Authenticity (`authenticity.js`).** Whether fans believe the words are yours, 0 to 100 on the Identity tab, with the reasons it moved. It starts at 60, and 60 or more changes nothing. It's separate from respect. If you end up below 40, up to 40% comes off acclaim, influence and originality in your legacy, and the Career tab and the ending say so.
- **What a hired section scores.** The writer's level, never yours: a 91 hands in 86 (`writerLevel`), 4 rating points less in a style they don't know. Sections are averaged by bars. Revise one of their lines and it's yours; cross them all out and they have no share. The page says when a hire wouldn't beat your own draft. Fees follow the rating (`verseFee`: $2,500 for a 91), your size and difficulty; writers without a name ask 40% of that.
- **Choosing lines (`lyric-craft.js`, `write-rules.js`).** The same shape for writing. Assist and Quick write level off above 70 strength. A line you pick is judged next to the ones before it: rhyme, carrying the thought or story on, craft (a punchline, a double meaning, an image) and not repeating; hooks want short lines you come back to. Ordinary picks equal Assist, the best ones reach strength + 18, careless ones lose points. Lines the artist drafts are marked `assisted` and count as ordinary until you revise them. Concept, mood and style are never scored, and an experimental song may break the rhyme. A Pen-first artist's lyrical song: 69 careless, 85 assisted, about 97 with care. Songs already saved keep their scores.
- **Rooms and soft ceilings** replace the flat studio multipliers: raw quality = the slice 3 blend with Delivery in place of the take, and above the room's ceiling every point counts a third. Bedroom 75 ($75), Otis's studio 92 ($200), the pro studio 97 ($1,000 × stature, as before but cheaper), the elite studio 100 ($3,000 × stature; 100K fans or 50 respect). Business IQ or a manager discounts them all. On a label, Sterling, Concrete Crown and Crossline book the elite studio, Neon District and Foundation the pro studio, on your balance.
- **Gear** (the laptop's new Studio tab): audio interface $300 (+1), headphones $350 (+1), condenser mic $900 (+2), acoustic treatment $1,200 (+2), monitors $1,800 (+2), production software $2,500 (+2): about $7,000 to take the bedroom from 75 to 85.
- **Balance.** Quick-recorded songs land within a point or two of slice 3 at home (a Pen Architect's lyrical song 75 → 76, a Hitmaker's commercial 73 → 76) and reach 80–81 in a paid room. A rookie's songs sound the same in every room: the ceiling only bites on good songs, so studios are for artists who've outgrown the bedroom. The pro and elite rooms only matter for songs above 92 raw, which takes a strong notebook session, a great take and a top beat. The archetype balance sims pass unchanged.

**How slice 5 plays (`mixing.js`, parts in `career.js`).** Every recorded song now has five parts, and a **Mix** button next to Release in the laptop's Music tab. Recording gives the song the room's quick mix; the console and the engineers can replace it any time before release.

- **The console** opens over `mixing-desk`: four strips (vocal, drums, bass, hook and melody) and the master, built from `studio/console-parts.webp` cut into `studio/console/`. Each strip has a tone knob, a fader, mute and solo. **Play the mix** loops the song's beat with a synthesised guide vocal on its chart, each channel through its own gain and shelving EQ, so the faders and knobs are heard live; mute and solo work on the sound, and the master meter reads the output. Beside it an eight-band chart shows the style's reference shape against yours.
- **Scoring.** Each style has a target balance (levels, tone, master), jittered per beat. The mix scores on the distance, levels counting most; a master past 92 clips. Your mix moves from the room's quick mix with how close you got (see **Mixing that counts** below). Room mixes: bedroom 50 (up to 75 with headphones, monitors, treatment and software), Otis's 68, pro 78, elite 85. An untouched console scores below the quick mix, so printing a worse mix asks first. Mixing yourself is free and can be redone.
- **What you see while mixing.** The chart stays above the faders on a phone, with the match (in steps of five), your mix, the best this room allows and what the song would become. Soloing a channel shows that channel alone on both sides of the chart. After a print, the notes name the biggest things still off. Your last printed settings are there when you come back.
- **Mixing that counts.** A decent mix still equals the room's quick one. A perfect one is worth 25 more (at most 100), an untouched console less. How much of the room's potential a mix reaches (`song.mix.reach`, −1 to 1) adds up to 4 quality outside the room's ceiling, so a great mix gets past a bedroom and better rooms stay better. A Pen-first artist's lyrical song at home: 72 untouched, 73 quick, 77 good, 79 perfect. Engineers count the same way, and songs mixed before keep what they had.
- **Engineers.** Ken Aoki mixes songs recorded in the pro or elite studio (skill 92, $1,500 × stature^0.5, discounted); his relationship grows 6 a song. A producer mixes their own beat: Tez 70 for $150 (the house loop counts as his), Otis 80 for $600, Metro District 90 for $3,000. Relationship adds up to 5.
- **The five parts.** Quality = the type's weighted parts (lyrical: lyrics .4, hook .1, delivery .2, production .15, mix .15; commercial: .1, .4, .15, .25, .1; diss, storytelling and experimental in between) under the room's soft ceiling. Critics read half the quality and half the lyrics, plus 3 for an experimental beat. Discovery and breakout odds follow reach = .5 quality + .3 hook + .2 production. Loyalty from a release moves with lyrics and delivery together (−1 to +2). Songs from old saves fall back on their single quality.
- **Balance.** A good console mix adds 3–5 quality in any room and a perfect one 5–8; a decent mix matches the quick one and an untouched console costs 1–4. Careers that never touch the console are unchanged.

**How slice 6 plays (`release.js`).** **Release** on a recorded song opens a preparation panel in place of releasing at once. An album keeps its one-click release and gets a cover and reactions too.

- **Cover art.** Four generated covers, the same every time for a song: a palette, an icon from `studio/icons.webp` and a layout (centred, corner, band, tile). They're free and add +1 hype. A **commissioned** cover is a photo from the city (a scene background, duotoned in a palette) with real type. It costs $800 × stature^0.5 (discounted) and adds +4 hype. The cover goes on the song card and the reactions.
- **Release date.** This month or next. Rivals now plan their drops ahead (`nextDrop` on each rival, from the same release odds as before), so the panel can name who drops each month and what it would cost you. A drop with at least about a third of the combined audience takes up to 25% of your new listeners each, 40% at most. A labelmate's drop also costs the label's patience, as before. **Next month** spends the release action today and announces the song; fans pre-save it (+20% fan streams in its first month), and it comes out when the month turns. A diss can't wait.
- **Promotion.** The independent campaigns sit in the same panel; on a label it says the label handles marketing.
- **Features.** Your day one, your mentor, your own artists and labelmates feature for free. A rival who rates you (mutual respect 50+) asks a fee of about 1% of their fans (half at 70+), and someone more than 30× your size doesn't know you yet. Anyone you're beefing with, or who the song is about, is off the table, and diss tracks take no guests. A guest adds 5% of their fans as new listeners (scaled by quality), gains a little of your audience, warms the relationship (+6 mutual, −4 intensity), and a respected guest moves the critics by −2 to +4.
- **Reactions** open after the release (and from the song card later). A review from one of five fictional outlets, out of 10, its line chosen by the critic band (rave 85+, good 72+, mixed 58+, meh 42+, pan) and naming the song's best and weakest parts. A feed of five posts notices what stood out: a breakout, the diss, the guest, the clash, the best part, a weak part, a commissioned cover, the pre-saves, the label's money. Industry voices: your label head when signed, otherwise Theo Banks while any label is watching (interest 15+), both also in the phone's label thread; Danny Vance when there's noise (a breakout, a diss, a big guest, hype 45+), also in the news. Reactions are seeded by the song, so they never change the game's dice.
- **Balance.** A free cover, this month and no guest plays like slice 5, apart from +1 hype. A commissioned cover is a small, fixed hype bump. The date is the real decision: a clash with a big name costs up to a quarter of your new listeners, and waiting a month trades that for pre-saves. Features are where the reach is: a guest with ten times your audience roughly doubles a small artist's first-month discovery.

Each slice keeps the sims honest: the archetypes should still separate (Pen Architects win respect, Hitmakers win reach), and a player who plays every minigame well should beat Quick versions by a clear but bounded margin, about 10–15% song quality, not a different game.

## 15. Communication, media and eras

The world moves with the calendar. A 1994 artist pages their producer, waits on magazine reviews and sells tapes outside the venue. The same artist, still going in 2016, answers DMs and watches a clip go viral overnight. This section builds the systems for that: one era engine, one inbox, one stream of public events, all shown differently by year. It's also the base for the living industry that comes after (NPC albums and real charts).

### What exists today

- **Eras** are fixed at character creation (`build.era`, the start year). `ERA_RULES` in `career.js` (reach, virality, market size) is read in four places, always for the starting era. Section 8 promised that "the world ages with the player"; nothing does yet.
- **Messages** live in four lists: Tez's guide messages (`state.messages`), rivals (`state.rivals.messages`), Theo and the label heads (`state.labels.messages`) and Julian (`state.indie.messages`). The phone panel stitches them together in a fixed order, along with gig and interview invites built on the fly.
- **Public events**: city news (`state.rivals.news`), the log, interview press quotes (`state.media.press`), media traits (`state.media.traits`: controversial and so on) and slice 6's review and fan feed.
- **Promotion**: three independent campaigns (`indie.js`) and the label's marketing push.

Nothing here gets thrown away. Each slice moves one of these onto the new base and keeps old saves loading.

### 15A. The era engine (`era.js`)

Two ideas, kept apart:

- **Starting era**: what the player picked. It stays on the build, keeps the influences and the start year, and shows on the end card.
- **Current era**: worked out from the in-game year (`startYear + month / 12`). Nothing about it is saved, so old saves load as they are.

`era.js` becomes the only place that answers "what's possible right now". Each era defines:

| | 1980s | 1990s | 2000s | 2010s | 2020s | Future |
|---|---|---|---|---|---|---|
| Market reach | 30 | 55 | 80 | 90 | 100 | 100 |
| Radio importance | 95 | 90 | 80 | 55 | 35 | 20 |
| Physical sales | 100 | 95 | 85 | 60 | 30 | 15 |
| Digital publicity | 0 | 0 | 30 | 80 | 100 | 100 |

(Game-balance values, not history.) The existing `reach`, `virality` and `market` numbers move in here too, along with the era's communication devices, media channels, release formats, promotion channels, revenue sources, publicity speed (how many months news takes to spread), recording technology, contract types on offer and what the market wants (the type bonus the 2020s already give Hitmaking).

**Year by year, not by decade.** Rules interpolate between eras over a few years, and each piece of technology has its own year: pagers about 1987, voicemail 1990, music magazines matter from the start but peak in the 1990s, forums 1998, text messages 1999, blogs 2003, the social feed 2008, smartphones 2009, streaming 2011, video podcasts 2014, livestreams 2016, short-form video 2019, immersive concerts 2033. A rule never jumps on 1 January of a new decade.

**Balance.** The archetype sims start in 2026 and play ten years, so they now cross into the future rules from 2030. The era interpolation has to keep their results inside the current bands, or the bands get re-tuned once on purpose. A 1984 start should be a real handicap on reach that time slowly lifts, which is the point.

### 15B. The communication hub

The phone button becomes the **hub**. Its name, skin and verbs follow the year; the messages underneath don't change.

| Years | Device (`comms/`) | A producer's session invite arrives as |
|---|---|---|
| to 1987 | Desk phone and answering machine (`landline`) | A message on the machine |
| 1988–96 | Pager, voicemail; a brick phone once you're rich | A page with a number to call back |
| 1997–2006 | Flip phone; the computer (`computer-desk`) for forums and email | A text |
| 2007–09 | Keyboard phone | A text or an email |
| 2010–22 | Smartphone, career apps | A direct message |
| 2023 on | Modern smartphone, then a fictional next device | A notification |

The first version reuses today's phone overlay for every era with the device art in the header and era words ("Answering machine · 3 new"). Distinct skins come later.

### 15C. Messages and contacts (`inbox.js`)

One inbox replaces the four lists: `state.inbox = {threads: {contactId: [...]}}`. Each message has a kind (one icon from `comms/icons.webp`: call, missed call, voicemail, chat, mail, page, deal, collab, interview, news, diss, contract and so on), a sender, a month, read and unread, optional replies and an optional expiry ("Studio's free Thursday. Let me know by the end of the month."). An old save's four lists are copied in once.

- **Conversations** keep their history. Replies are choices, the way Kade's ask works today, and they can move a relationship.
- **Invites that expire**: collabs, producer offers, label meetings, interviews and gigs. Today's invites are generated each time the phone opens; they become real messages that arrive once and run out.
- **Private beef and making up**: a rival can text before they go public, and you can make peace in private. That's quieter than on the radio: smaller swings, no audience.
- **Reading costs nothing.** Only answering with an action spends one.

**Contacts**: everyone you know, with one 0–100 number and a word for it. Producers read their beat relationship, rivals their mutual respect, Kade his friendship, labels their interest, the manager their satisfaction. For example: Tez Morrow, producer, 86, trusted creative partner; Young Kade, day one, 74, close friendship; Nyx, artist, 58, competitive respect; Bishop, label founder, 42, developing connection.

**As built (slice 2)**, the inbox is a single view over the four lists rather than a copy of them. Tez, the rivals, the labels and Julian keep writing where they always have, so every rule and test that reads those lists keeps working, and old saves need no migration. `inbox.js` sorts them into one thread per contact. Only the new kind of message, invites that run out, is stored in the inbox itself (`state.inbox.invites`), created the first time an old save opens the phone.

**Mateo Reyes** (`execs/mateo-reyes`) is in the brief's contact list as the manager, but Julian Hale already manages independents. See the open questions.

### 15D. The public feed

One stream of **public events** underneath (`state.publicFeed`): releases, announcements, features, beef, interview quotes, label news, chart moves. Each event has who, what, reach and tone. Each era shows the same events in its own place, at its own speed:

| Era | Where people hear it | Speed |
|---|---|---|
| 1980s | Local scene bulletin, radio shout-outs | Weeks; local first |
| 1990s | Magazines and radio | A month or two |
| 2000s | Forums and blogs | A month |
| 2010s | Early social feed | Days |
| 2020s | **The Wave**, the full social network | Hours |
| Future | A fictional next platform | Instant |

**The Wave** (2008 on, full features from about 2020): a public feed and a following feed, artist profiles with followers, likes, comments and reposts, your own posts, NPC posts (rivals, Imani Cole, the outlets), song and collab announcements, rival callouts and interview clips. Every post comes from a real event in the career; nothing is invented to fill space.

**Posting** is free but limited: one or two posts a month count, and repeating yourself gets less each time. Followers are a separate number from fans and only exist once the feed does.

### 15E. Media and industry news

Seven fictional outlets with an angle each. Each event gets reactions from the outlets that care, so one event reads differently in each:

| Outlet | Cares about | Face | Card (`media/cards.webp`) |
|---|---|---|---|
| The Vinyl Room | Authenticity and history | Reggie Holloway | Red magazine |
| The Spotlight | Celebrity and popular artists | — | Blue magazine |
| The National Frequency | National music coverage | Dana Ruiz (Pulse 104) | News card |
| Culture Wire | Investigations | Simone Okafor | Browser window |
| Flashline | Gossip and controversy | Imani Cole | Social post |
| The Daily Current | Mainstream news | — | Newspaper clipping |
| Business Frequency | Ownership and the business | — | News card |

For example, turning down Sterling's offer: The Vinyl Room calls it "an important victory for artistic independence", Flashline asks whether Nova Kane is throwing away the biggest opportunity of their career, and Business Frequency says a rising artist is putting long-term ownership ahead of a cheque.

Interviews already have hosts and answers. Their quotes become public events, so what you said on The Corner can be on a magazine cover a month later. In 2020 the same quote is a clip by evening. Outlets come and go by year: blogs from 2003, Flashline as a blog in 2005 and an app later. Rooms for appearances: `magazine-office`, `tv-studio`, `blog-office`, `podcast-studio`, `radio-classic`.

### 15F. Public image, controversy and virality

Hype, respect, fans and loyalty stay as they are. New, in `state.image`, all 0–100 unless marked:

| Metric | What it is | Moved by |
|---|---|---|
| Followers (a count) | Your online audience, once there is one | Posts, clips, virality |
| Public sentiment | Liked or disliked (−50 to +50) | Apologies, wins, scandals |
| Controversy | Attention from divisive moments | Heated answers, disses, scandals; decays |
| Mainstream appeal | Reach beyond hip-hop | Commercial hits, TV, The Spotlight |
| Street credibility | Standing in the underground | Battles, the Underground, The Vinyl Room |
| Industry reputation | Professional standing | Contracts kept, shows played, labels' view |

The existing media traits feed these, so old saves start somewhere sensible.

**Controversy is a loan, not free money.** It brings attention that turns into hype and streams, but every point also has a chance of a backlash, which costs sentiment, labels' patience and brand deals. It wears off by itself, and the same move gives less each time (fatigue). An apology or clarification brings it down and costs some respect.

**Virality depends on the year.** A heated interview in 1994 spreads over weeks through radio and magazines and stays mostly local. In 2026 it can become clips, responses and national headlines within the month. Each controversial event rolls for going viral using the era's virality and the controversy level. Rivals answer it, the outlets amplify it, and labels and brands react.

### 15G. Release campaigns

This replaces the three independent campaigns in slice 6's release panel with a menu of channels. Each channel has its own price, which scales with stature, and the era decides which are open:

| Channel | Available | Pushes |
|---|---|---|
| Radio promotion | Always (strongest early) | Mainstream appeal, discovery |
| Street team and flyers | Always | Local fans, street cred |
| Music magazine campaign | to about 2012 | Respect, critics |
| Music blog campaign | 2003–2016 | Discovery among heads |
| Social media campaign | 2008 on | Followers, discovery |
| Viral video campaign | 2014 on | Breakout odds |
| Livestream promotion | 2016 on | Loyalty, followers |
| Immersive digital concert | 2033 on | Everything, at a price |

Tick the channels you want; the panel shows the total. Campaigns **boost what the song already does** and never buy streams outright. How much each one adds depends on song quality, how well the channel fits the song and your audience, timing (clashes from slice 6), budget, how big you already are (diminishing returns), and the era's weight for that channel. Labels run their own campaigns with the marketing money in your contract, and you see what they chose.

### 15H. The charts foundation

A screen for the rankings, built only on numbers the simulation already makes:

- Your discography and career profile, with month-by-month growth.
- Latest and upcoming releases: yours, the scheduled ones, and rivals' planned drops (slice 6's `nextDrop`).
- Trending artists: you and the rival cast ranked by real fan growth.
- Top singles: your released songs by monthly streams. Rival songs only show up once the living industry gives them real songs.

Rohan Mehta's blog grows into this screen over the years: a list on a web page in 2004, an app in 2014.

**The name.** "Rap Radar" is the name of a real hip-hop outlet, so the screen needs a fictional name. Working name: **Heat Check**.

### 15I. The years move on

As the calendar turns, new technology arrives one piece at a time, each with a news item and a message from someone who'd know ("Everybody's got a pager now. Get one."). The landmarks:

1. **1984, first performances.** Phone calls, local promoters, records and tapes.
2. **1994, growing influence.** Magazines, mixtapes, bigger commercial deals.
3. **2004, the digital turn.** Mobile phones, forums, blogs, digital sales.
4. **2014, social media.** Smartphones, streaming, talking to fans directly.
5. **2026, the modern industry.** Podcasts, viral promotion, data-driven campaigns.
6. **2036, a fictional future.** Immersive shows and new production technology.

Fans, contacts, the catalogue, contracts, messages and rivalry history all carry across. Only how they're shown and which options exist change. Earlier media (magazines, the bulletin) stays in the archive.

### 15J. Integration and the tests every slice keeps

- Old saves load: the era is worked out, and the old message lists and traits are copied in once.
- Era rules are enforced: no texting in 1985, and no NPC uses technology that isn't out yet.
- Messages arrive once (no duplicates when the panel reopens) and expiring ones expire.
- Posts and headlines come from real events.
- Reading costs no action; answering with an action does.
- Campaigns charge exactly their total.
- Public moments move the right relationships.
- Rivalries don't escalate forever.
- Posting can't be farmed.
- Era transitions keep every record.
- Movement, recording and the freestyle work as before; the browser checks and balance sims all pass.

### 15K. Era-aware dialogue and language (`voice.js`)

A rapper in 1984 doesn't go viral, gain followers or drop on streaming. Getting the slang right is only part of it. How people get in touch, what they care about and how the business works change with the years too. Everything a character says (Tez, Kade, the rivals, label heads, hosts, critics, fans, headlines) and the words the interface itself uses run through one resolver. It never changes what an event does, only how it's said.

**One event, many ways to say it.** A dialogue event carries an intent and an emotion. Its gameplay effect is attached to the intent, never to the text, so every variation starts the same recording session or offer:

```js
{event:'producer_impressed_by_song', intent:'offer_recording_session', emotion:'impressed',
 variations:{
   '1980s':['That demo was fresh. Come rock the mic.', …],
   '1990s':['That record is dope. Let\'s get a session going.', …],
   '2000s':['You\'ve got some heat. Holla at me.', …],
   '2010s':['That track is fire. Let\'s get in the lab.', …],
   '2020s':['That track is fire. Let\'s lock in.', …],
   future:['Your set is resonating across the circuits. Let\'s cut something.', …]}}
```

Every important event has at least three variations per era, so the same message doesn't keep coming back. Picks are seeded from the career and the month, like the release reactions, so they never use up the game's random numbers. The last few lines each speaker used are remembered and skipped. Below the variations there is a fallback chain: the speaker's own line, then the era's line, then a plain line that works in any year.

**The same opportunity in different years.** Tez, when a freestyle clip takes off:

| Year | Tez | The headline |
|---|---|---|
| 1984 | "Whole block's talking about you rocking the mic at the Underground. Let's cut a demo while it's hot." | *Local MC Turns Heads at Neighbourhood Jam* |
| 1994 | "Word is you're mad nice. Heads are asking for a tape. Let's get in the studio." | *Underground Buzz Builds Around Nova Kane* |
| 2004 | "Your mixtape's everywhere. We keep grinding, we might have a hit." | *Nova Kane's Mixtape Buzz Reaches the Labels* |
| 2014 | "That clip is fire. The blogs are sleeping on you, but that's about to change." | *Nova Kane Trending After Freestyle Clip* |
| 2026 | "Your freestyle clip is doing numbers. Let's lock in while you've got motion. We need a strong single and a proper streaming campaign." | *Nova Kane Goes Viral, Attracts Growing Industry Interest* |
| 2036 | "Your set got picked up across the global circuits. Let's activate a release campaign." | *Nova Kane Resonates Across Global Circuits* |

**A word bank for each era.** These are inspired by each era, not strict rules. Most words carry on for decades after they first show up.

| Era | Name | Words it reaches for |
|---|---|---|
| 1980s | The Pioneers | fresh, dope, def, crew, rock the mic, sucker MC, get busy |
| 1990s | The Golden Age | word, mad nice, ill, wack, heads, represent, props, underground |
| 2000s | The Commercial Era | holla, heat, grind, mixtape, buzz, heavy rotation, get your money |
| 2010s | The Digital Revolution | clout, wave, fire, slept on, cosign, trending, turn up |
| 2020s | The Streaming Era | no cap, locked in, fell off, cooked, motion, engagement, viral |
| 2030s | The Next Wave | Invented, tied to the fictional technology: the **circuits** (global listening networks), **resonating** (spreading on them), a **presence** (an immersive set), **synth-cut** (made with synthetic production), **phased out** (fell off), **activate** (launch a campaign), **signal** (engagement) |

Every word in the bank has the year it starts, and words tied to a technology (viral, followers, streaming, DM, trending, snippet) can't appear before `era.js` says that technology exists.

**The interface changes its words too.** The stats underneath stay the same. The era engine already changes how much each channel counts; this changes the words on screen. `term(state, concept)` gives the label:

| Concept | 1980s–1990s | 2000s | 2010s–2020s | Future |
|---|---|---|---|---|
| Popularity | Name recognition | Industry buzz | Followers and reach | Signal |
| Music consumption | Record and tape sales | CD and digital sales | Streams | Circuit plays |
| Promotion | Street teams | Mixtape campaigns and blogs | Digital campaigns | Activations |
| Audience feedback | Street reaction | Forum talk | Social engagement | Resonance |
| Song preview | Demo tape | Promo CD or MP3 | Snippet | Preview cut |
| Viral success | Word-of-mouth breakthrough | Internet buzz | Trending | Resonating |
| Discovery | Radio and record stores | Radio, TV and blogs | Streaming algorithms | Circuit curators |
| Music charts | Published sales charts | Sales and digital charts | Heat Check | Heat Check |
| Messages | Calls and voicemail | Texts and email | DMs | Notifications |

The words change year by year, following the technology timeline, not all at once when a decade turns. The HUD's "Fans" stays (every era has fans); the laptop, the release panel, the reactions, the month report and the hub use `term()`.

**Where you're from.** The nine home scenes give a light regional colour: New York's competitive lyricism, Los Angeles and West Coast expressions, Atlanta and Houston's Southern and independent scenes, Chicago's local scene, Detroit's underground, London's grime and UK terms, Toronto's Canadian scene. It's a word or a reference now and then, chosen from the speaker's own hometown. No written-out accents, and not everyone from one city talks the same.

**Every character has a voice.** Each NPC gets a dialogue profile:

- **Who they are:** hometown, the year they came up (their **generation**) and their professional role.
- **How they talk:** formality, words they like and avoid, humour, directness, confidence, how much they show their feelings, professionalism.
- **Profanity:** 0 to 3. The game's text stays at its current level, so higher numbers only allow mild words and attitude.
- **Adaptability** (0–100): how quickly they pick up new words, technology and trends.

The same disappointing song, as each of them hears it:

| Who | Voice | Line |
|---|---|---|
| Saint | Lyrical purist | "You've got something to say, but you're wasting too many bars getting there." |
| Crash | Provocateur | "Man, this ain't it. You really thought this was the one?" |
| Bishop | Industry veteran | "The talent is there. The question is whether this record justifies the investment." |
| Young Kade | Close friend | "Bro, I know you can do better than this. Let's get back in the studio." |
| Nyx | Battle rapper | "Your delivery is solid, but those punchlines aren't hitting. Rewrite the second verse." |
| Manager | Business | "It's not a bad record, but I don't think this is the single we should build the campaign around." |

A lawyer and a rapper from the same block in the same year still don't sound alike. Role and profile shape the line as much as the era does.

**Generations.** A speaker draws on the words of the year they came up, moved toward the present by their adaptability: `voice year = came up + adaptability × (now − came up)`. In 2026, a host who came up in 1994 with low adaptability still says "That record is dope. You've got real skills." A 2024 newcomer says "That track is fire. You've been locked in lately." Two hosts on one show can disagree because of it. Ray Booker on The Corner is the obvious first one.

**Each era argues about different things.** Interview questions gain an era range, and each era brings its own debates, not new wording for the same ones:

| Era | A question it asks |
|---|---|
| 1980s | "What makes your crew different from the other MCs coming up?" |
| 1990s | "Do you feel pressure to change your sound for commercial radio?" |
| 2000s | "Are mixtapes becoming more important than albums?" |
| 2010s | "Do artists still need record labels now that they can build audiences online?" |
| 2020s | "Do you think streaming numbers accurately represent an artist's talent?" |
| Future | "Where do you draw the line between human creativity and synthetic music production?" |

The answers still go through the existing approaches and traits, so a question's effects stay the same however it's worded.

**The resolver.** `say(state, eventId, {speaker, channel, emotion, vars})` takes into account:

- the industry year
- the speaker's generation, hometown, personality and role
- how they get on with you
- their mood right now
- how the line reaches you, from the hub's `via()`: a voicemail reads like speech, an email like an email

Lines are templates with `{you}`, `{song}`, `{outlet}` and so on.

**Tests.** The tests check that:

- nothing uses a word before its year
- every important event has three or more variations for each era
- the gameplay effect is identical whichever variation is picked
- picks are deterministic and don't repeat back to back
- every NPC has a complete profile
- the same event sounds different for a purist and a provocateur

### Build in slices

1. **Built.** **The era engine.** `era.js`: the table, interpolation and the technology timeline; every `ERA_RULES` reader switched over; the current era in the HUD and the laptop's Career tab; transition news. Balance sims re-checked.
2. **Built.** **The hub and the inbox.** `inbox.js` with migration, threads, replies, expiry and contacts; the phone overlay becomes the hub with era device art and words; Tez, Kade, the labels, Julian and the rivals write into it.
3. **Built.** **Era-aware dialogue and language.** `voice.js`: the word banks, dialogue events with their variations, a profile and generation for every NPC, `term()` across the interface, era interview questions and regional colour. Tez, Kade, the rivals, Theo, Julian, the hosts, the critics and the fan feed are rewritten as events. Done before the media and feed slices so those are written era-aware from the start.
4. **Built.** **Media outlets and news.** The seven outlets, public events, per-outlet reactions, interview quotes as headlines, publicity speed by era, `media/cards.webp` frames and the new press faces.
5. **Built.** **Public image and controversy.** `state.image`, backlash, virality rolls, decay and fatigue, apologies, brand and label reactions.
6. **Built.** **The public feed and The Wave.** One event stream shown as bulletin, magazine, forum or feed by year; followers, posts with diminishing returns, NPC posts, clips.
7. **Built.** **Release campaigns.** Era-gated channels in the release panel, the budget, effects that scale with the song; labels' own campaigns shown.
8. **Built.** **The charts foundation.** Heat Check (working name): discography, growth, latest and upcoming releases, trending artists, top singles from real data.

Slices 2–8 can be reordered, but 1 comes first: everything else asks it what's available.

**How slice 1 plays (`era.js`).** The current era is worked out from the year every time, so nothing new is saved and old careers load as they were.

- **The rules move with the calendar.** Release reach, breakout odds, the market's size and interview audiences now read `E.rules(state)`: the current era's numbers, blended into the next era over three years centred on each new decade (mid-2028 to mid-2031, say). The middle of each decade is exactly that era's table. `ERA_RULES` stays as the starting-era table for anything old.
- **Channels.** Interview audiences are weighted by the year's radio or digital importance, as 0.6 + 0.4 × (this year ÷ the 2020s). The 2020s stay exactly as they were balanced; radio shows count for about 1.7× in the 1980s, and podcasts are lighter before the 2020s.
- **Technology by year.** Twenty-two pieces, from pagers (1987) to immersive concerts (2033). In slice 1 this gates the interviews: Spill Session needs podcasts (2005), and Off the Record is an underground radio show until podcasts exist. Each arrival, and each new era, is announced on 1 January in the month report, the log and the city news.
- **Where you see it.** The HUD shows the current era ("2000s (from the 1990s)"). The laptop's Career tab has an industry card: the era and its name, the starting era, market reach, radio, physical sales and digital publicity for this year, recording technology and formats, the last few arrivals and what's coming next.
- **Balance.** With the moving calendar, the 10-year sims shift by a few percent at most. A 2020s Hitmaker averages 1.15M fans (was 1.07M) as 2030 brings the future rules, and a 1990s start gains up to 14% as the 2000s arrive. The starting era still separates careers (1980s Hitmaker about 190K fans, 2020s 1.15M), and the archetype bands all pass unchanged.
- **Not yet.** Revenue is still "streams" in every year, gear and campaigns keep their modern names, and the device stays a phone. Revenue and formats come with the campaigns (slice 6); the device comes with the hub (slice 2).

**How slice 2 plays (`inbox.js`).** The phone is now the hub, a single inbox over everyone who can reach you.

- **The device follows the year.** It goes landline and answering machine (to 1986), pager (1987), brick cellphone (1993), flip phone (1999), keyboard phone (2005), smartphone (2009), then a modern phone (2017). The art comes from `comms/devices.webp` and `comms/landline.webp`, and the device's word appears on the HUD button ("Cell", "Pager").
- **How each message arrived.** Each message is labelled by the year it was sent: answering machine, page, voicemail, text, DM, or, from 2023, a notification. Label executives and Julian use email from 1996 to 2022. Tez's spoken guide lines arrive the same way.
- **Four tabs.**
  - **Messages:** one thread per contact, unread first. Each thread is a conversation with its replies. Kade's ask, hiring or letting go of Julian, a private call to a rival (`R.reachOut`), Theo's way into the labels, and the exec's meeting all happen there.
  - **Invites:** the Underground's open slot for this month and an interview from the biggest show that would have you, open for two months. They run out, show as booked or expired, and clear after a few months.
  - **Contacts:** everyone, grouped as music, scene, business and media, with a 0–100 number and a word. Producers and Ken show the relationship, rivals mutual respect and their status, Theo the labels' top interest, the exec satisfaction, and hosts the year they had you on.
  - **News:** your deal, the rivalries, city news and your own notifications.
- **Reading is free.** Opening a thread marks only that contact's messages read, in the list where they are stored. The badge counts unread messages, new invites, rivalry developments and a waiting meeting.
- **Not yet.** One skin for every device. Message kinds and icons (`comms/icons.webp`), private beef by text, and producers or collaborators sending invites come with later slices. Dialogue isn't era-aware yet; that is slice 3.

**How slice 3 plays (`voice.js`).** Characters talk like their year, their generation, their city and themselves.

- **The resolver.** `line(state, event, {speaker, vars, emotion})` picks a line in a fixed order:
  1. the speaker's own lines
  2. lines for their style (purist, provocateur, veteran, friend, battle, business, independent, commercial)
  3. the era's lines, falling back to the nearest era that has lines the year allows
  4. a line for any year

  Picks are seeded from the career, the month and the event, so they never use up the game's dice. `say()` also skips the last few lines that speaker used. The caller decides what an event does; the text never does.
- **Personality changes the line.**
  - Low directness softens bad news ("Lowkey, …", "Real talk, …").
  - High expressiveness adds exclamation marks.
  - Funny characters sometimes add a joke in the words of their era.
  - Speakers with a high profanity rating sometimes open with "Damn." (and nothing stronger).
  - Informal speakers use their hometown's words: "bruv" and "the ends" in London, "joe" in Chicago, "B" and "son" in New York.
- **Generations.** Each of the 26 profiles has a "came up" year relative to your start, and an adaptability rating. In a 2026 career, Ray Booker still talks like the early 2000s and Tasha talks like 2026. In a 1984 career, nobody talks earlier than the 1980s.
- **Nothing before its year.** `LATE` lists about 30 words with the year they become possible: viral, followers, DM, streams, playlists, blogs, podcasts, email, "text me back", no cap, the circuits and so on. Every line is checked before it is said. Plain lists of lines (rival headlines, reviews, the feed) are filtered the same way.
- **What's rewritten:**
  - Tez's guide lines.
  - Kade's hello, first-release message and hurt silence: "Called you three times" in the 1980s, "Paged you three times" in the 1990s, "Left on read" in the 2010s.
  - Julian's pitch, which goes "on the radio and into the stores" before streaming.
  - The label head's and Theo's release verdicts, and Danny Vance's calls.
  - Rival headlines, which gain older alternatives.
- **New:**
  - A breakout puts a headline in the city news in that year's words ("Local MC Turns Heads…" in 1985, "…Goes Viral, Attracts Growing Industry Interest" in 2026), and Tez calls.
  - After a release, your day one, a rival who's paying attention and your manager may react, each in their own voice. That happens a few times a year at most, so the real conversations aren't pushed out of the phone.
- **The feed changes form.** Up to 1997 it is street reaction ("Overheard at the record store", no likes). From 1998 it is forum talk (usernames), from 2008 social media (@handles and likes), and from 2033 the circuits.
- **Interview debates by era.** Twelve new questions run from "What makes your crew different…" (1980–92) and "Do you feel pressure to change your sound for commercial radio?" (1990–2002) to "Where do you draw the line between human creativity and synthetic music production?" (2030 on). Each show leads its open questions with one debate from the year. Their answers use the existing approaches, and some take stances the media remembers.
- **The interface's words.** `term()` sets the words, with years following the technology:
  - The month report's sales line: "Record and tape sales", then "CD and digital sales", then "Streams" from 2011.
  - The income line, the song and Career numbers, and the "first month" line on the reactions screen.
  - The feed's title, the release toast and the interview chips.
  - The end-month button: "record and tape sales pay out".
  - The Drop's question: "Why should people buy…", "stream…" from 2011.
  - The laptop's industry card, which now also lists how people talk, what popularity means, how people discover music, how promotion works and what the charts are.
- **Not yet.**
  - Interview hosts' reactions and most rival taunts are still written once for every year. Two hosts of different generations arguing on air comes with the media slice.
  - Profiles shape the line through their style and the numbers above. There are no per-character word lists yet.
  - Campaign names ("Playlist push") are left for the campaigns slice.

**How slice 4 plays (`media.js`).** What you do in public is written up by the outlets that care, each in its own way and in the form its year allows.

- **Public events.** These become events in `state.press`, and each event gets one story from every outlet that cares:
  - a breakout, a rave, a pan or a diss track
  - an album
  - your best line in an interview
  - signing a deal, turning one down, being dropped or buying out
  - founding your label
- **The seven outlets:**

  | Outlet | Writes about | Form over the years |
  |---|---|---|
  | The Vinyl Room | Raves, pans, diss records, albums, quotes about craft and story, deals | Magazine, with Reggie Holloway on its stories. Wary of majors, approving of Concrete Crown and Foundation |
  | The Spotlight | Breakouts, big albums, your jokes on air, advances | TV and magazine |
  | The National Frequency | National breakouts, albums, Pulse 104 quotes | Radio network, with Dana Ruiz |
  | Culture Wire | Investigations: the fine print in a deal with hidden clauses, why you paid to leave | Newsletter, then a website from 2003, with Simone Okafor |
  | Flashline | Gossip: shots taken on air, beefs, flops, turning down Sterling | Gossip column, then a blog (2005), then an app (2009), with Imani Cole |
  | The Daily Current | Feuds and stars, once you're big | Newspaper, then a news site from 2010 |
  | Business Frequency | Deal terms and masters, an independent hit, buyouts, your own label | Business paper, then business news |

  Turning down Sterling reads three ways: "An Important Victory for Artistic Independence", "Is Nova Kane Throwing Away the Biggest Opportunity of Their Career?" and "Ownership Over the Check".
- **Publicity speed.** A story comes out when the year's news speed allows: three months after the event in the 1980s, two in the 1990s, one in the 2000s and 2010s, and the same month from the 2020s. The phone's News tab says how many stories are on the way and how long news takes that year.
- **Where you see it.** The phone's News tab starts with "In the press": each story in its outlet's frame from `media/cards.webp` (newspaper, red or blue magazine, browser, news card or social post, by outlet and year), with the reporter's face where the outlet has one. New stories count on the tab and the phone badge. The month report lists the stories that came out that month. The stories follow the same word rules as dialogue, so a 1985 paper never says "streams".
- **Generations on air.** After the year's debate, two hosts of different generations go back and forth. On Off the Record, Big Mook (who came up earlier and adapts slowly) says how it used to be, and Kai Reyes answers. A lone host who came up long ago, like Ray Booker in 2026, adds how it was in his day. In 1984 Ray is current and says nothing extra. Host reactions also skip any line the year can't have.
- **Studios by year.** The Corner broadcasts from `radio-classic` until 2000. Off the Record is a radio show in `radio-classic` until podcasts, then a video podcast in `podcast-studio` from 2014.
- **Not yet.**
  - Stories don't move fans, hype or label interest. Slice 5 (public image) reads them.
  - The Spotlight and The Daily Current don't book appearances, so `magazine-office`, `tv-studio` and `blog-office` aren't used yet.
  - Rohan Mehta's blog came with the charts (slice 8).

**How slice 5 plays (`image.js`).** Beside hype, respect, fans and loyalty, the game now tracks how people see you. All of its rolls are seeded from the career and the month, so they never use the game's dice, and the archetype balance sims are unchanged.

- **Five numbers in `state.image`:**
  - public sentiment, −50 to +50
  - controversy, 0 to 100
  - mainstream appeal
  - street credibility
  - industry reputation
- **Older saves.** They start from what's already known: controversial interview answers become controversy, humble and authentic ones sentiment, professional ones industry reputation, fans set mainstream appeal, and respect, shows and battles set street credibility. Followers come from the feed (slice 6).
- **What moves them:**
  - Interviews: each landed answer counts by its trait. A shot adds controversy, crediting others or telling the real story wins sentiment, a professional answer counts with the industry, a joke with the mainstream.
  - A walkout: controversy, and the industry and the public notice.
  - Releases: a diss track adds controversy and street credibility, a breakout adds mainstream appeal, a rave adds street and industry, a flop costs sentiment.
  - Shows and battles: street credibility; a battle also adds a little controversy.
  - Deals: signing counts with the industry. Going major costs street credibility and gains the mainstream. Turning a label down earns street credibility. Being dropped or buying out costs industry reputation.
  - Press: each published story moves the readers it's written for: The Vinyl Room street credibility, The Spotlight and the National Frequency the mainstream, Culture Wire and Business Frequency the industry, Flashline controversy.
- **Controversy is a loan.**
  - Every month it pays out hype (controversy ÷ 25), then fades to 80%.
  - The same kind of move within a year gives 70% of the last one (fatigue), so a third diss track in a year carries half the heat of the first.
  - From 15 up, each point is a 1-in-250 chance a month of a **backlash**: sentiment drops by 5 plus a tenth of the controversy, industry reputation by 3, your executive's satisfaction by 6, and the labels cool (Sterling and Foundation the most, Neon District barely). It makes the news and ends a brand deal if the public turns sour.
- **Going viral.** A heated interview or a diss track rolls to spread, with odds of the year's virality × controversy ÷ 200.
  - In 1994 it spreads across the city for weeks, with a few thousand fans and Flashline's column.
  - From the 2000s it's a clip: far more fans, more hype, and The Daily Current and The Spotlight pick it up.
  - Neon District warms to a moment; Foundation and Concrete Crown cool.
- **A statement** (the laptop's Press tab) cuts controversy by 60% and wins back 8 sentiment, for 3 respect. One every three months, and each within a year works 70% as well: "Another statement. Fewer people believed this one." Flashline reads between the lines.
- **Brands.** With 25K fans, mainstream appeal of 35, sentiment of 5 and controversy under 50, brands write in: Northline Apparel, Stride Athletics, Volt Energy (from 1995) and Pulse Audio (from 2006). The offer arrives as a message with Take the deal or Pass. A deal pays a share of your fans every month for six months, raises mainstream appeal and costs a little street credibility. Sentiment of −15 or controversy of 60 ends it, with a story in Business Frequency.
- **Reach.** Sentiment changes what a release reaches: discovery × (1 + sentiment ÷ 400), up to ±12.5%.
- **Where you see it.** The laptop's Press tab opens with the public image card: five bars with a word for each, the backlash odds while controversy is paying out, the brand deal, the last five things that moved your image, and **Put out a statement**. The month report notes backlashes, brand payments, lost deals and new offers.
- **Not yet.** Rivals don't answer a viral moment on their own yet, and followers and posts come with the feed (slice 6).

**How slice 6 plays (`feed.js`).** The phone has a fifth tab: the public feed, under the name the year gives it.

- **One stream, read from what happened.** The feed builds its items from records the game already keeps, so older saves show their history as soon as they load:
  - your singles and albums, with the first fan reaction to each single
  - every published press story
  - the city's news
  - interview quotes
  - viral moments
  - your own posts

  Only your posts, followers and what posting has done are stored, in `state.feed`. Like and comment counts are seeded by the item, so they never change when you reopen the feed.
- **Each year shows it its own way:**

  | Years | Tab | What it looks like | News reaches it |
  |---|---|---|---|
  | to 1989 | Scene | Notes on the record store board, word on the street, quotes heard on the radio | The next month |
  | 1990–1997 | Scene | The same pinned-note look: on the radio, word around town, the magazines' stories | The next month |
  | 1998–2007 | Forums | The Cipher Boards: threads with usernames and reply counts | The next month |
  | 2008–2019 | The Wave | Posts with handles, likes and comments; outlets post their stories, and Imani Cole posts Flashline's | The same month |
  | 2020–2032 | The Wave | Reposts too, and a Following tab: you, the rivals you know and Imani Cole | The same month |
  | 2033 on | Circuit | The Circuit, the next platform, with the same features | The same month |

- **Rivals post for themselves** once there's a feed. City news now records who it's about (`news(state,text,{by,kind,title})`). On the Wave, Saint's diss record becomes "@novakane knows what this is about.", a rival's new single "Out now", and a callout gets an answer. Before 2008 the same events are what people are saying.
- **Followers** start in 2008 (or when a career reaches it) at 30% of your fans. Each month they gain 45% of your new fans and 1.5 times the fans a viral moment brought. With no post in three months they lose 1%. The laptop's Career tab and the month report show them.
- **Posting** (2008 on) is free, takes no action, and only two posts a month count. A repeat of the same kind within three months gives 60% of the last one, and the button says so.
  - Each post brings followers, a few fans and hype, scaled by your followers, fans and the year's reach.
  - **Tease the next one** (a recorded or scheduled song): that song reaches 8% further on release.
  - **Behind the scenes**: loyalty.
  - **Thank the fans**: loyalty and public sentiment.
  - **Share a clip** (from 2014, after an interview in the last three months): your quote, with more reach.
  - **Call someone out** (your hottest rivalry, never your day one): double the hype, more intensity and attention in the rivalry, controversy with its fatigue, a chance to go viral, and their answer in the feed.
- **Not yet.**
  - Comments aren't readable.
  - Livestreams and short-video campaigns come with release campaigns (slice 7).
  - `content-studio` and `computer-desk` aren't used yet.

**How slice 7 plays (`campaigns.js`).** The three fixed campaigns (street team, playlist push, full campaign) are replaced by channels that open and close with the years.

- **The channels:**

  | Channel | Open | Price at up to 100K fans | Adds | Fits best |
  |---|---|---|---|---|
  | Radio promotion | Always | $8,000 | 7% new listeners, mainstream appeal | Commercial songs; weighted by the year's radio |
  | Street team and flyers | Always | $2,500 | 3%, street credibility, hype | Diss tracks |
  | Music magazine campaign | to 2012 | $12,000 | 3%, respect, critics +3 on a single | Lyrical and storytelling |
  | Music blog campaign | 2003–2016 | $5,000 | 6%, respect, street credibility | Experimental and lyrical |
  | Social media campaign | 2008 on | $9,000 | 7%, followers (4% of fans) | Commercial |
  | Viral video campaign | 2014 on | $25,000 | 3%, breakout odds ×1.6 | Commercial and experimental |
  | Livestream promotion | 2016 on | $6,000 | 2%, loyalty, followers | Anything |
  | Immersive digital concert | 2033 on | $150,000 | 14%, breakout ×1.25, loyalty, hype, mainstream, followers | Anything |

- **Booking.** In the laptop's Music tab (Plan a campaign) or the release panel, tick the channels and pick a budget:
  - Light: half the price, 60% of the effect.
  - Standard.
  - Heavy: 2.2 times the price, 145% of the effect.

  Prices grow with stature, and Business IQ or Julian takes up to 30% off. The total is exactly what's charged. The booking is spent on the next release (every track of an album), and cancelling gives 80% back.
- **What it adds is the song's own.** New listeners = the sum of each channel's push × its fit with the song type × the era's weight for radio, physical or digital × (0.4 + 0.9 × quality/100) × 1/√(1 + fans/3M) × the budget, each channel after the first counting 10% less. Booked with an announcement, it has a month to build (+15%). A clash still costs its share, campaign or not. The release panel shows the estimate for that song: a quality-78 commercial song gets about +31% from a heavy radio and street campaign in 1994 and +18% in 2026. The other effects (hype, loyalty, respect, street credibility, mainstream appeal, followers) apply once per release.
- **Labels run their own.** On a deal, the label's marketing money moves the numbers as before. The release panel now says what the label will run: its favourite channels open that year (Sterling: radio, social, magazine, viral...; Neon District: social, viral, livestreams...; Concrete Crown: street, radio, magazine...; Foundation: magazine, blogs, street...; Crossline: blogs, social, radio...). The deal's marketing budget decides how many channels: 2, then 3 from $150K, and 4 on a heavy push from $400K. Its channels add their image and follower effects, not hype, so the balance sims are unchanged.
- **Where you see it.** The song list names each song's campaign. The reactions say whose it was, and how many of the new listeners it brought.
- **Older saves.** A campaign booked before this slice keeps its flat push and hype, and its songs read "playlist push" and so on.

**How slice 8 plays (`charts.js`).** The laptop has a charts tab, named by the year. Every number on it is one the simulation already makes.

- **The form by year:**
  - Before 2004 it's **The City Countdown**, printed in The Vinyl Room with Reggie Holloway, over the record store.
  - From 2004 it's **Heat Check**, Rohan Mehta's blog, over his desk (`blog-office`).
  - From 2014 it's the Heat Check app.
  - The units follow the year: sales, then plays, then streams.
- **History.** Each month, once the rivals' month, the releases and the scheduled drops are done, a snapshot keeps your fans, respect, hype, plays and followers, and every arrived rival's fans. Four years are kept (`state.chart.history`). Older saves start their history the month they load.
- **Trending.** You and the rival cast, ranked by real fan growth over the last three months (or as far back as there is). Climbing into the top three makes the month report and the log ("You're number 2 on Heat Check's trending list"), and your best rank is kept.
- **Top singles.** Your released songs by this month's plays, with the album they're on, breakouts and totals. Rival songs wait until rivals have real songs.
- **Releases.** Upcoming: your announced single and the rivals' next drops in the coming three months (Saint's are albums). Latest: your singles and albums from the last six months.
- **Your profile.** Fans, peak, respect, releases and albums, breakouts, followers, best trending rank and your biggest song. A bar chart of fans month by month since the history began, and the discography (singles and albums, newest first, with critics and totals).
- **Not yet.** No rival songs or genre charts; the chart doesn't move label interest. The names are working names (see the open questions).

## 16. Career loop, navigation and era interfaces (phase 7.5)

Phases 1–7 built the systems: songs, labels, media, rivals, the inbox, the feed, campaigns and the charts. Phase 7.5 joins them into one loop a new player can follow without a tutorial. Get up, check the phone, look at the calendar, write, record, release, watch it land on the radio, the charts and in the magazines, then sleep and start the next month. Almost nothing here is a new system. It's mostly new ways into the old ones, shown in the gear of the year.

**Turn length.** The game moves from months to weeks (16K): seven actions a week, activities priced by how much work they are, and the money and reports stay monthly. The HUD reads "June 1996 · Week 2 of 4 · 5 of 7 actions".

### What exists today

- **The HUD** (`index.html`) shows the name, era, date, actions left, stats, a phone button with a badge, and End month.
- **Objectives.** Tez's guide (`guide.js`) has steps with `current`, `progress` and `advance`, written as messages. There's no visible objective and no "do this next".
- **The apartment** (`home-scene.js`) has six hotspots: bed, wardrobe, notebook, laptop, mic and door. The laptop holds everything else (Career, Press, Charts and the rest) as tabs.
- **Devices.** `inbox.js` picks the hub's device art by year, and `era.js` has a technology timeline (`E.has`).
- **Data.** Releases, press stories (`media.js`), the feed (`feed.js`), image (`image.js`), campaigns, chart history (`charts.js`) and rival drops are all real and saved. Every screen in this phase reads from them; nothing is faked for show.

### 16A. The career HUD and what to do next

- **A HUD bar.** It shows the date, cash, energy, actions left, status (unsigned, label, or independent with its imprint), fans and the era, using `stats.webp` icons. Each stat has a tooltip that says what moves it.
- **Objectives.** A card under the HUD shows one main objective and up to two optional ones (`hud-icons.webp`: objective and optional). They're built from Tez's guide steps while the guide runs, and after that from the game state:
  - a song ready to record
  - an invite that expires this month
  - a release date that's close
  - a label deadline
  - energy too low to perform
- **A recommended next action.** One line, "Next: record *Corner Store* (1 action, $300)", that leads you to the right place. The rules for choosing it go in `next.js`, kept pure so they can be tested.
- **Alerts.** Unread messages, appointments this month and new opportunities show as counts on the HUD and as marks on the matching apartment objects.
- **Costs and locks.** Every activity button shows its cost (actions, energy, cash). If it can't be used, it shows why: "Needs 2 energy (you have 1). Rest or end the month." Today the reasons come from scattered checks; they move into a single `why(state, activity)` helper.
- **Done when** a new 1984 character can reach their first release using only the HUD's hints.

**Built.** `next.js` (rules) and the HUD and objectives card in `play.js`.

**Since replaced.** The objectives card and the object bar gave way to the weekly planner and the five menus. See [career-flow.md](career-flow.md).

**How slice 1 plays.**
- **The HUD** shows your status first: Unsigned, Signed and the label, or Independent with your distributor or imprint. Then the scene, the era and your age. Cash, fans, energy, hype and respect have icons (cut from `stats.webp` into `assets/ui/stats/`). Hovering one says what moves it.
- **"Due this month".** An orange chip under the date counts what runs out this month: invites, label deadlines and releases. It opens the phone.
- **The objectives card** (top left) has one objective, with its cost under it. While Tez's guide runs, his step is the objective, and only urgent things show beside it. After that, the objective is the most pressing thing you can actually do:
  - a label deadline
  - an invite that runs out
  - rest, if you're too tired for anything
  - release what's recorded
  - record what's written
  - write when the pipeline is thin
  - check unread messages
  - play a show
  - end the month when you're out of actions

  A gig invite doesn't lead until you've released something.
- **Next.** When the objective can't be done yet, a "Next:" row says why and leads somewhere it can: rest when you're too tired, end the month when you're out of actions. Up to two optional items sit below. Ones that are running out get an hourglass. Ones you can't do yet get a padlock and the reason, such as "Not enough energy: needs 30, you have 12". Every row leads to its object, the phone or End month.
- **The object bar.** Each object shows its cost ("Write · −20 energy", "Record · −20 energy · $75"). When it's locked, it shows the reason in orange instead, with the full reason and cost on hover. Badges count songs waiting at the mic and the laptop and gig invites at the door, and the bed gets a "!" when you're too tired for anything.
- **Clearer reasons.** `C.blocked` now says what to do: "Not enough energy: needs 30, you have 12. Rest at the bed first." and "No actions left this month. End the month to start fresh." Every panel that shows a reason picks this up.
- **Still monthly.** These rules are written so the weekly change (16K) only alters the words and the costs.

### 16B. The apartment

Every object is a hotspot with a hover highlight and a label. A small badge (`hud-icons.webp`) appears when something needs attention, and every screen has a back button and Esc to return home. There's also a quick-access menu, a row of `activities.webp` icons that opens the same screens.

| Object | Opens | Era |
|---|---|---|
| Notebook | Songwriting (`book-spread.webp` as the page) | Always |
| Phone, pager or mobile | The hub (16D) | Always, the device changes |
| Answering machine | Missed calls and voicemail | Until about 1999 |
| Computer | The browser (16E): sites, charts, analytics | Retro PC (`computer-90s.webp`) from 1990 if you've bought one, then the laptops (`laptops.webp`) |
| Calendar | 16H | Always |
| Wardrobe | Looks (exists) | Always |
| Radio | News and the countdown (16G) | Always; streaming takes it over from 2014 |
| Magazine stack | Print (16F) | Always; thins out after 2012 |
| Bed | Rest and end the month, after a warning (16H) | Always |
| Door | The city map (`map-pins.webp`) | Always |
| Plaques wall | Achievements and certifications (`plaques.webp`, `badges.webp`) | From your first certification |

Certifications use the units of the year: tapes and records sold, then downloads, then streams converted to units. Thresholds are listed in `charts.js` and checked each month.

**How slice 4 plays (`apartment.js`).**
- **Eleven objects.** Bed, phone (on the nightstand), wardrobe, magazines (the crate by the rack), notebook, laptop, radio (the desk speaker), calendar (on the wall by the mic), mic, plaques (the framed record) and the door. Each has a hover highlight with its name and what it does, and E works when you stand by it. The object bar under the room is the quick-access menu: the same objects with `activities.webp` icons, opening the same screens without walking.
- **By year.** The phone is called by its device (Phone, Pager, Cellphone, Flip phone, Smartphone) and mentions the answering machine until 1999. The radio becomes a speaker from 2014 ("Streams, charts and news"). The magazines say "mostly online now" from 2012. The computer stays the laptop until slice 5. The plaques wall is only there once you have a certification.
- **Attention badges** sit on the objects in the room and in the bar, the same numbers in both: written songs at the mic, recorded ones at the laptop, gig invites at the door, everything unread at the phone, what's due this month on the calendar, a chart climb this week on the radio, new plaques and achievements on the wall, and "!" on the bed when you're too tired.
- **Back and Esc.** A screen opened from another one (a place on the map, the labels from the phone, a release from the laptop) has a ← button, and Esc goes back one screen before it closes.
- **The new screens.** The radio plays the city's news and the chart. The magazines carry your press and public image. The calendar shows the month's four weeks with this one marked, what falls due (each one leads to where you deal with it) and what's ahead: rent, announced releases, the next season and the awards.
- **The city map** from the door has pins from `map-pins.webp` on their buildings: the Underground, radio and podcasts, the record labels, the pro studio and the Beat Lab are open, and the record store, merch shop and the Arena (which needs 250K fans) are marked for later.
- **Certifications** (`Charts.certify`, at the end of each month). Gold at 500K units, platinum at 1M, multi-platinum at 2M (shown as 2×, 3× and so on), diamond at 10M, the same for singles and albums. A single counts its own plays, and an album counts every track at half weight. Plays turn into units by the size of the market in the record's year: 30 plays a unit in the 2020s and about 7 in the 1990s, so a hit in either era goes gold. The unit is named for the year: tapes and records sold before 1992, copies sold, then copies and downloads from 2005, and units (sales and streams) from 2014. Over 10 years of the reference autoplay, about half of hitmaker careers earn a plaque in either decade (mostly gold, some platinum), a pen-first artist goes gold often in the 1990s and rarely in the 2020s, and rookies don't. A new plaque logs, counts as a milestone and becomes a story moment for the storytelling game. The best one hangs over the framed record in the room.
- **Achievements**: sixteen, from `badges.webp`: first song, first recording, first release, first show, a battle won, first interview, a signing to your imprint, a deal, 10K and 100K fans, a million plays on one song, a breakout, number one on the trending chart, five battle wins, a gold record and a Static Award. Each is recorded with its month and announced with a toast. The wall shows the plaques and every achievement, greyed out until it's earned. It opens from the room, or before the first plaque from the laptop's Career tab.
- **Not yet.** The bed's warning before End week waits for the calendar (slice 10). The answering machine's messages wait for the phone (slice 6). Print itself (slice 8) and era computers (slice 5) come later.

### 16C. Technology by era (`tech.js`)

- **The registry** extends `era.js`'s timeline into a table of technologies. Each entry has an id, a year, a kind (device, channel or site), what it replaces, a price and an icon. For example:
  - landline 1984, answering machine 1984
  - pager 1988, retro PC 1990
  - dial-up home internet 1996, email 1996
  - candybar mobile 1997, forums 1998
  - laptop 2004, flip phone 2004, blogs 2003, artist sites 2004, digital sales 2003
  - smartphone 2009, social 2008, streaming 2012, analytics 2014
  - modern phone 2020, short video 2019, creator dashboard 2020
- **Ownership.** Channels unlock on their own in their year. Devices are offered when they arrive: "Pagers are everywhere now. $150?" You can buy them in the city or the shop. Some arrive free (a label gives you a phone; Julian expects you on email).
- **Upgrades.** A newer device replaces the old one's art and adds what it can do. A pager shows numbers only; a mobile can take calls anywhere; a smartphone opens apps.
- **Notifications.** When a technology arrives, the month report says so and so does the HUD ("New: home internet. The computer can go online now"). Each one is shown once.
- **Old saves.** `ensure()` gives older saves everything that would have been free up to the current year, plus the devices that year makes standard.

**How slice 5 plays (`tech.js`).** `era.js`'s `TECH` stays the world's timeline of channels and formats, which arrive on their own. `tech.js` is what you own: one phone and one computer at a time.

| Device | Slot | In shops | Price | Most people have one |
|---|---|---|---|---|
| Landline and answering machine | Phone | Always | Free | Always |
| Pager | Phone | 1987 | $150 | 1990 |
| Mobile phone (the brick) | Phone | 1993 | $900 | Never: a luxury |
| Flip phone | Phone | 1999 | $250 | 2002 |
| Keyboard phone | Phone | 2005 | $300 | Never: for business |
| Smartphone | Phone | 2009 | $500 | 2012 |
| Phone (all screen) | Phone | 2017 | $800 | 2020 |
| Home computer | Computer | 1990 | $1,500 | Never |
| Computer with a modem | Computer | 1996 | $1,200 | 2000 |
| Laptop (2000s) | Computer | 2004 | $1,000 | 2008 |
| Laptop (2010s) | Computer | 2012 | $1,100 | 2014 |
| Laptop (modern) | Computer | 2020 | $1,300 | 2022 |

- **Starting out.** A new career, or an old save, has what most people have in its year: a 1984 artist has the landline and no computer, a 1994 one a pager, a 2004 one a flip phone and a computer with a modem, a 2026 one a modern phone and laptop. A device from after the current year is swapped back, so a save can't carry a smartphone into 1990.
- **What they do.**
  - **Reach.** With a phone older than the one most people carry this year, interview invites stay open three weeks instead of six, and the invite says why. The store warns you too.
  - **Online.** The forums (from 1998) and The Wave (from 2008) need a computer that goes online or a smartphone. Without one, the feed is the scene and the magazines, the way the street hears about you.
  - **Production software** (the last piece of studio gear) needs a computer.
  - **The room.** The phone sits on the nightstand: the landline and answering machine, then whichever handset you own. The desk holds a stack of tapes until you own a computer, then the beige PC, the PC with a modem, or the era's laptop. The desk's panel is called Desk, Computer or Laptop to match. The HUD's phone button and the phone hub use the device you own.
- **Buying** happens at the **electronics store**, a new pin on the city map. It takes no action, and a new device replaces the old one in its slot. You can't buy backwards.
- **Arrivals.** When a device reaches the shops (January of its year), the log, the city news and the month report say so ("New: pager. Pagers are everywhere now. People can't book you if they can't reach you. $150 at the electronics store."). A lime "New: pager" chip appears under the date until you've looked at the store. Each arrival is told once, and not at all if you already own something better.
- **Free devices.** A label (not a distribution deal) sends you the newest phone in the shops when yours is behind the year.
- **Balance.** The reference careers have the year's standard devices, so nothing moves: hitmaker 1.25M fans and 67 respect, pen-first 375K and 85, rookie 28K and 28.
- **Not yet.** The pager's numbers-only screen and calls came in slice 6 (the phone). The browser is slice 7. Julian handing you email isn't in yet, since email has no screen until then.

### 16D. The phone, and one way to send a message

- **Frames by era.** Use `landline-states.webp` (idle, ringing, off the hook), `answering-machine.webp`, `pager.webp`, `frames/cellphone.webp`, `frames/flip.webp`, `frames/smartphones.webp` (four) and `app-icons.webp` on the smartphone home screen.
- **Calls.** Some messages arrive as an incoming call: a producer invite, a promoter offer, a rival calling you out, a label calling you in. Answer, or let it go to voicemail and the thread. On a pager it's a number, and you call back later.
- **History and contacts.** Recent calls and pages, plus contacts with their relationship and last contact, from `inbox.js`.
- **Shared events.** `comms.js` is the single way anything sends you a message, with a kind, sender, priority, expiry and an optional appointment. The inbox, the call screen, the HUD alerts, the calendar and the month report all read from it. Producer invites, promoter offers, rival messages and appointment confirmations move onto it.

**How slice 6 plays (`comms.js`).** Some messages now ring. A card comes up in the corner of the room with the phone you own: the desk phone shaking on its cradle, a number on the pager's green screen, or the caller's face on a candybar, flip or smartphone screen. It blocks nothing, and it waits while a panel, a show, an interview or a report is open, or while Tez is still walking you through the start.

| Who calls | When | Answer, then |
|---|---|---|
| A host (Ray Booker, Big Mook and the rest) | A new interview invite | Book the interview |
| A rival calling you out | They drop a diss track at you | The rivalry card |
| Theo Banks | A label puts an offer on the table, or wants you at a showcase | See the offer, or the labels |
| Your label's executive | They call you in for a meeting | Head over |
| Young Kade, Julian Hale | Kade asks a favour; Julian offers to manage you | Reply in the thread |

- **Answer or let it ring.** Answering reads what the call was about (the invite, the rivalry, the meeting) and offers the next step. A call left ringing past its week, or one you let ring, goes to the **answering machine** at home (landline and pager years) or to **voicemail** (any mobile). On a **pager** a call is a number (555-0 and three digits, the same for each caller), and you call back when you like.
- **The phone hub** has a new tab after Messages, **Machine** (landline), **Pages** (pager) or **Calls** (mobiles): every call and page, newest first, with an icon for answered, missed, voicemail or page. The answering machine sits at the top with its light on when there's something new; **Play messages** (or **Listen** for voicemail) plays them, free. Anything missed has **Call back**, which puts the caller on the line again.
- **Contacts** say when you were last in touch: their latest message or call.
- **Smartphones** (keyboard phone onward) show the tabs as app icons from `ui/app-icons.webp`.
- **One list.** `comms.js` reads the existing stores (Tez's tips, the rivals', labels', Julian's and the brands' messages, the invites) and its own calls into one list of events, each with a kind, a sender, a priority, an expiry and an optional appointment. `Comms.send()` is the way to send anything new: it stores the message and the inbox shows it in the sender's thread. The label's phone gift is the first sender to use it. The stores that existed before stay where they are; comms reads them rather than moving them.
- **Who reads it.** The phone's badge counts unheard messages on the machine and pages to call back. The month report says "Missed calls: 2. They're on the machine." The calendar's Ahead list shows when an unused interview invite runs out.
- **Balance.** Calls are a way of being told, not a new action or reward, so the balance sims are unchanged.
- **Not yet.** Producers and promoters calling with their own invites wait for those invites to exist (session invites and booking offers). Text-only private beef, collaborators reaching out, and the other message kinds in `comms/icons.webp` come later. Sending to a full voicemail, and missing a call because you were out of the apartment, are not modelled.

### 16E. The computer and the virtual internet

- **The browser** has home, back, forward, bookmarks and tabs, drawn in the year's frame (`browser-frames.webp`): grey in the 1990s, glossy in the 2000s, flat around 2010, dark from 2020. `desktop-icons.webp` is the desktop on the retro PC.
- **Sites by year.** All are fictional and run entirely in the browser; nothing goes online:
  - **The Cipher Boards** (forum, 1998)
  - **Heat Check** (2004)
  - outlet sites (`outlet-logos.webp`)
  - your own artist site (2004)
  - **The Wave** (2008)
  - a streaming page (2012)
  - creator analytics (2020)
- **Pages.** Front page, article, artist profile (you and each rival), release page. Links go between them: a review links to the artist, the artist to their releases.
- **All the data is real**, from the press stories, the feed, the charts and releases.

**How slice 7 plays (`web.js`).** The laptop panel has a new tab once you own a computer: **Desktop** on the beige PCs, **Browser** on a laptop. Nothing goes online: every site is the game's own and every page is built from the career's data. Looking costs nothing.

- **The desktop** (the home computer and the computer with a modem) is the retro PC from `desktop-icons.webp`: My Computer, My Music (the laptop's Music tab), Internet, Calendar, Address Book (the phone's contacts) and the Recycle Bin. Without a modem, Internet says so.
- **The browser** is drawn in its year's frame from `browser-frames.webp`: grey to 2000, glossy blue 2001–2008, flat 2009–2017, dark from 2018. Back, forward and home sit on the drawn buttons, the address bar shows a made-up address (`http://www.heatcheck.com` in 2006, `heatcheck.com/artist/saint` in 2026), and the grey browser's title bar names the page. **Tabs** arrive in 2004 (up to four, each with its own history). The bookmarks bar lists every site that's up; the star adds or removes the one you're on, and bookmarks are saved.
- **Sites by year.** You need a computer that goes online (the computer with a modem from 1996, or any laptop).

| Site | Up from | What's on it |
|---|---|---|
| Start page | 1996 | Every site that's up this year |
| The Cipher Boards (`cipherboards.net`) | 1998 | The forum's threads while it's the year's feed, then the city talk |
| Business Frequency | 2000 | Its stories about you; Culture Wire from 2003, Flashline from 2005 and The Daily Current from 2010 when they go online |
| Heat Check (`heatcheck.com`) | 2004 | Trending artists, your top singles and what's coming |
| Your site | 2004 | Your profile, your music and your press |
| The Wave (`thewave.com`) | 2008 | Your timeline and followers (posting stays on the phone) |
| Soundwell (`soundwell.fm`) | 2012 | Your plays: monthly, all time, and your most popular songs |
| Soundwell for Artists | 2020 | Fans, peak, growth, your best Heat Check rank, your top song and fans month by month |

- **Pages and links.** Every outlet has a front page of its stories; a story opens as an article with links to you, the release it reviews and the rival it mentions. The artist pages (you and every rival) link to their releases; a release links back to the artist, and yours to its reviews. A page the year doesn't have yet ("thewave.com" in 2005) is not found.
- **Rival releases** have no titles elsewhere in the game, so the web gives each one a title that stays the same ("Corner Talk").
- **Balance.** The browser only reads, so nothing moves.
- **Not yet.** The outlet wordmarks in `outlet-logos.webp` (The Frequency, Concrete Press, Versewire and so on) don't match the game's outlet names yet, so the outlet sites use their names in type; the logos are cut to `ui/logos/` for when the mapping is decided. The Vinyl Room, The Spotlight and The National Frequency stay offline (print, TV and radio). Print readers are slice 8, the full charts slice 9.

### 16F. Print: magazines and newspapers

- **The magazine** has a cover (`cards.webp`, one frame per outlet style) with a generated headline and cover star, and a contents page. Inside, the articles are this month's press stories, plus album reviews, event coverage (shows, battles, signings) and the printed chart (`chart-sheets.webp`).
- **The newspaper** (`newspaper.webp`) is The Daily Current's music page: a headline, a lead story and three columns.
- **Issues** come out monthly with a date and are archived on the magazine stack. The wording follows `voice.js`, so a 1988 issue reads like 1988.
- **Event pictures** come from `scenes/events.webp` (cypher, concert, studio, podcast, video shoot, signing, press conference, listening party, arena, record store, street battle, awards).

**How slice 8 plays (`print.js`).** As each month closes, The Vinyl Room's issue and The Daily Current's music page go to print with what really happened that month, and the issue joins the magazine stack. The magazines get a badge until you've read it, and the month report says it's out. Reading costs nothing.

- **The magazines panel** has four tabs: **The Vinyl Room** (the latest issue), **The Daily Current**, **Back issues** (every cover on the stack, the last two years) and **Your press** (what used to be the whole panel: your interviews, image and stories).
- **The cover** uses the year's frame from `ui/cards.webp`: aged paper before 1990, red in the 1990s, gold and black in the 2000s, chrome blue in the 2010s, white from 2020, and black and gold for a month you earned a plaque. The masthead carries the month and issue number. The cover star is the month's biggest piece: you, with the event's picture from `scenes/events.webp` (the listening party for an album, the concert for a breakout, the signing, the battle and so on), or a rival's portrait when they made the bigger news. The cover line follows it ("INSIDE “CITY LIGHTS”", critics 88).
- **Inside** (tap the cover) is the contents, biggest first, each with its picture:
  - The Vinyl Room's own stories in full, and other outlets' stories in brief
  - an album review with the critics' score
  - the month's new singles
  - coverage of shows, battles, diss rounds, signings and certifications, from the month's log
  - the rivals' drops and feuds
- **The printed chart** sits under the contents on the year's paper (`ui/chart-sheets.webp`): aged, newsprint, magazine red, clean white. It's titled with the year's word for the charts ("Published sales charts", "Sales and digital charts", "Heat Check") and lists the city's top eight by fans at the month's end, with ▲, ▼, – or NEW against the month before.
- **The Daily Current** (`ui/newspaper.webp`): masthead, the month, a lead story (The Daily Current's own when it ran one, otherwise the month's biggest piece) and three columns.
- **The voice.** A piece using a word its year wouldn't use is left out (`voice.js`), so a 1988 issue never mentions a podcast or a stream.
- **Saved.** Each issue is stored when the month closes (`state.print`), so back issues keep what happened even after the press, the log and the city news have moved on.
- **Balance.** Print only reads, so nothing moves.
- **Not yet.** You don't have a portrait of your own, so your covers use the event picture. The magazine's interior is laid out as cards rather than on `book-spread.webp`. The outlet logos still wait on their mapping, so the masthead is set in type.

### 16G. Charts and platforms

- **More charts.** Built on slice 8's history:
  - national singles and albums
  - a regional chart (your city)
  - an underground chart (respect over fans)
- **Each row** shows the position, last month's position, movement (`chart-movement.webp`: up, down, same, new, re-entry), the peak, weeks on the chart, the cover and a link to the artist page.
- **Rival songs.** Rivals get real singles: each rival drop makes a song with a title, a cover from `covers/art.webp` and plays from that rival's fans and hype. That way you and the cast sit in the same chart, worked out the same way.
- **The radio countdown** (before 2004) is read out on the radio object. After that, the chart lives on Heat Check and on the streaming page.
- **Units by era:** sales, then airplay and sales, then downloads, then streams.

**How slice 9 plays (`charts.js`, `rivals.js`).** The charts tab, on the laptop and on the radio, has four real charts beside Trending: **Singles**, **Albums**, **City** and **Underground**. You and the cast sit on the same lists, worked out the same way. Reading them costs nothing.

- **Rival songs.** Every rival drop is now a song (`state.rivals.songs`, the last 48). It has a title that never changes (the browser shows the same one), a cover from `covers/art.webp`, a critics' score from the rival's ratings and launch plays from their fans. Saint makes albums. The others put out an album every fourth release and singles in between. The drop is in the city news by name ("Crash dropped a new single, “Velvet Weather”."). All of it is seeded, so it uses none of the game's dice.
- **Plays.** Your songs count a quarter of their month's plays each week, and an album counts all its tracks. A rival song starts at its launch and eases off about .6 a month, the same as yours. It plays a fifth more while that rival is in a hot feud with you.
- **The charts** are compiled as each week turns:
  - **Singles:** top 20, by plays.
  - **Albums:** top 10.
  - **City:** top 10. A fan here counts for more than a fan across the country, so a small artist does better here, and you get a hometown boost.
  - **Underground:** top 10. Critics and respect over fans, though a record still has to be played.
- **Recurrent rule.** As on real charts, after twenty weeks a record stays on only in the top half. A record needs some plays to chart at all.
- **Each row** shows:
  - the position
  - last week's position. Charts are weekly now, so the spec's "last month" became last week.
  - movement, from `ui/movement/`: up, down, same, new, re-entry, or the number-one badge for a record that holds the top spot
  - the peak and weeks on the chart
  - the cover: yours from your release, the rivals' from `covers/art/`
  - the artist's name. With an online computer it links to their page in the browser.
- **Units by era.** The note above each chart names what it counts, with its icon: sales before 1991, airplay and sales in the 1990s, sales and downloads from 2000, streams from 2012.
- **The radio countdown.** Before 2004 the radio reads out the City Countdown from the bottom up: "Climbing to 4…", "Slipping to 2, from 1…", "And this week's number one…". From 2004 the chart lives on **Heat Check** (its top 10 in the browser) and on **Soundwell** (Top songs on Soundwell). A rival's release page shows its cover, critics, plays this week and its peak on each chart.
- **Saved.** Each chart's list, and every entry's peak, weeks and last position, are kept in `state.chart` (60 entries a chart). An older save sees a preview worked out on the spot until its first week turns.
- **Balance.** The charts only read the numbers, so nothing moves in the sims.
- **Not yet.** The magazine's printed chart still ranks artists by fans (slice 8). The plaque icons from `chart-movement.webp` (gold, platinum, diamond) are cut but not used yet.

### 16H. The calendar

- **The month view** shows this month and the next two: invites with their expiry, scheduled releases, label deadlines (delivery dates, contract options), booked shows, brand offers, rival drops and interviews.
- **Appointments** can be accepted or cancelled. A cancellation costs goodwill with the contact.
- **Planning.** Each slot shows its cost in actions and energy, and the calendar recommends a plan for the month using `next.js`.
- **A warning** comes before End month when something is still open: "Your session with Metro District is this month. End anyway?"
- **Missed appointments** cost relationship and can lose the opportunity. That's reported in the month summary.
- **The month summary** gets an "upcoming" section.

**How slice 10 plays (`calendar.js`).** The calendar object opens on **This week**, with a second tab, **Three months**. Looking costs nothing, and so do saying yes and cancelling.

- **Appointments** are the dates with someone waiting on you:
  - an interview invite, open until its last week
  - a label's showcase invite, two months
  - a meeting your label called you to
  
  Each shows who's waiting, the last week you can go, what going costs in actions and energy, and why you can't go yet if you can't. The buttons are **Go now** (straight to the interview, the labels or the meeting), **Say yes** and **Cancel**.
- **Saying yes** puts the appointment at the front of the week's plan and marks it ✓ everywhere. It's a promise: if its last week ends and you never went, you lose more than if you'd let it lapse. That's −2 respect and −3 hype for an interview, −4 interest on top of the usual lapse for a showcase, and −4 satisfaction on top of the −8 for a skipped meeting.
- **Cancelling** asks first and costs a little goodwill: −1 respect for an interview; −4 interest and a two-month cooldown for a showcase (letting it lapse costs −6 and three months); −4 satisfaction for a meeting (skipping costs −8). Then the chance is gone.
- **Missed appointments** are noted as the week ends, before the rest of the world moves. Every missed one is listed in the month report ("Missed appointments: the interview on The Corner (you said yes)."), and a missed yes is also in the log.
- **The warning.** End week and the skip button both ask first when an appointment runs out this week: "Your interview with Ray Booker runs out this week. You said yes. End anyway?"
- **This week** shows:
  - the month's four weeks
  - the appointments
  - what else falls this week: the Underground's open slot, a release, a rival's drop, a deadline
  - **a plan for the week**: the seven action slots filled with icons, then the steps with their costs, each a link that takes you there. The plan starts with what you said yes to, then takes the most pressing things from `next.js` that fit the actions and energy left, with a rest where you'd run dry. It's a suggestion; nothing is booked.
- **Three months** is this month and the next two, four weeks each, with everything in its week:
  - appointments, by their last week
  - scheduled releases
  - the label's deadlines and the end of your deal
  - brand offers running out
  - rival drops (the week each rival plans to drop)
  - the new season and the awards
  - rent at each month's end
- **The month report** gets an **Upcoming** section: the month ahead's appointments, releases, deadlines and drops, with when.
- **Saved** in `state.calendar`: your yeses, and the last 24 missed and cancelled appointments.
- **Balance.** The sims don't say yes to anything, so nothing moves.
- **Changed from the brief.** The plan covers the week, not the month, because actions come by the week now. The warning comes before End week. The brief's "booked shows" are the Underground's weekly open slot, since there's no other show booking. Brand offers are listed but not appointments: you answer them from your press page, as before.

### 16I. Polish

- **Transitions.** The notebook opens, the phone slides up, magazine pages turn, and the computer fades in.
- **Sounds,** made with WebAudio so no audio files are needed: phone ring, pager beep, dial-up handshake, page turn, and a quiet room tone.
- **Accessibility.** One back and close rule everywhere (a button plus Esc), layouts checked on a phone, a 14px minimum text size, and `prefers-reduced-motion` respected. Repeat actions are quick: after the first time, recording skips straight to the session.

**How slice 11 plays (`sound.js`, `display.js`).** The game moves and sounds like the objects it's made of, and it can be set up to be easier to read.

- **Transitions** (CSS, `game.css`):
  - the notebook opens up from its spine
  - the phone slides up from below
  - the computer fades in like a screen warming up
  - a magazine's page turns when you open the issue, go back to the cover or switch to the newspaper
  - a new page in the browser fades in
- **Sounds** are made in the browser with WebAudio, so there are no audio files:
  - **the phone ringing** when a call comes in: a bell on a landline, a trill on a mobile
  - **a pager's three beeps** for a page
  - **the dial-up handshake** the first time you sit at the computer before 2004 (once each time you sit down)
  - **a page turn** in the magazines
  - **a quiet room tone** in the apartment, off by default
  
  Nothing plays until your first click or key, as browsers require.
- **Settings** (the main menu, Settings): sound effects, room tone, larger text and reduce motion. Each is saved as you flip it, and they hold across careers.
- **Text size.** Nothing in the game is set under 12px. The exception is text that's part of a picture: covers, the creator's artist cards, the phone's tiny screens, the printed paper's columns and the month labels under bar charts. **Larger text** scales the panels, the reports, the call card, the objectives and the interview box by 7/6, so the smallest text is 14px. The scene and the HUD stay as they are. A unit test checks the stylesheet, and the browser check measures every panel in both modes.
- **Reduce motion.** The system setting always counts. The game's own setting does the same: every animation and transition is cut, the character jumps to an object instead of walking, and the stage's idle movement stops.
- **One back and close rule.** Panels already closed with a button or Esc. Now Esc also does what the leave button does on every full-screen screen, with the same confirmations: close the notebook, close the console, finish the session, leave the office, walk out, leave the venue.
- **Quick repeats.** Once you've recorded a song, "Record …" from the objectives or the week's plan goes straight into the booth, with the song's beat and the room you used last ("Straight to the booth: “Second Wind”, bedroom studio."). The mic still has every choice. The first recording always goes through the mic.
- **Layouts** are checked on a 390px phone: no panel runs off the side, in either text size. The check found that the chart tabs added in slice 9 pushed the radio panel wider than a phone, so tab rows now scroll sideways.
- **Balance.** Nothing in the rules changed.
- **Not yet.** Text in pictures stays small by design. The brief's 14px minimum holds only with Larger text on; the default is 12px, so the panels keep their density.

### 16J. Journeys

Browser checks that play the game, not just open panels:

- Start in 1984, 1998, 2006 and 2025: the right devices, objects, sites and words.
- Advance a 1994 career to 2010: the devices upgrade, new channels arrive, each with one notice.
- A producer invite shows as a call or page in the year's style and as a calendar entry; ignoring it causes a miss.
- A single's release reaches the chart, the radio or Heat Check, the magazine and the feed.
- A save from before phase 7.5 loads and plays.
- Every screen can get back home (a dead-end crawl).

**How slice 12 plays (`scripts/journeys.mjs`, `npm run journeys`).** Six browser checks play the game the way a person would: they make a career on the creation screens, click the objects, end weeks with the HUD button and read what's on screen. Where a journey covers years, it runs the game's own modules on the save between reloads. Each runs on a desktop window and on a 390px phone (`MOBILE=1`), and fails on any page error.

1. **Starts.** Careers in 1984, 1998, 2006 and 2025:
   - **Devices.** A landline and no computer; a pager and no computer; a flip phone and a desktop PC; a smartphone and a modern laptop.
   - **Objects and the chart.** The room names its objects for the year (Desk or Computer or Laptop, Radio or Speaker, Pager or Flip phone). The chart is the City Countdown before Heat Check takes over.
   - **The browser** has only that year's sites: in 2006 the forums and Heat Check, not The Wave or Soundwell.
   - **Words.** Every panel's text is scanned for words from later years ("streaming", "followers", "app", "DMs" before they existed).
2. **1994 to 2010.** About 770 weeks, buying each year's standard device as it arrives:
   - the pager gives way to a flip phone; a PC arrives in 2000, then a laptop
   - the feed moves from the magazines to the first social site, and the chart moves to Heat Check
   - each device's arrival is announced exactly once, and no era's news repeats
3. **A producer's invite.** In 1994 it comes as a page ("Page · 555-…") and in 2026 as an incoming call, and either way it's on the calendar:
   - **Ignored:** End week warns in its last week, then it's a missed appointment, and Tez notices.
   - **Answered:** "Go to the session" opens Tez's beats at half price, and buying there counts as going.
4. **A single's release.** Record, release, end the month. The song tops the singles chart. It's on the radio countdown in 1994 and Heat Check's singles in 2026. It's in the magazine's issue and in the feed (the radio and letters pages in 1994, The Wave in 2026).
5. **An old save.** The fields phase 7.5 added are removed: week, devices, calls, print, calendar, sites, chart lists, rival songs and invite deadlines. The save loads to the room, every object opens, and it plays through a month.
6. **Back home from everywhere.** In 1994 and 2026, the crawl opens every object and the phone, every tab, every choice on each panel's first page and every open pin on the map. About 50 screens each. After every one it gets back to the room with Esc alone.

What the journeys found, and the fixes:

- **The producer invite didn't exist.** The calendar had interviews, showcases and label meetings, but producers never called.
  - **When.** Now, as a month starts, a producer you're on good terms with (relationship 20+, and one who'll work with you) has a 30% chance of inviting you to a studio session that week or the next. Only one invite is open at a time.
  - **How it reaches you.** It comes by page, call or text like everything else on the phone ("Tez here. New beats just came off the board…"), and it's on the calendar as "Studio session with Tez".
  - **What it's worth.** That producer's leases are half price while it's open (never under $50). Buying from them is going: +3 relationship.
  - **Ignore or cancel.** Ignoring it is a miss (−3). Cancelling it from the calendar costs less (−2).
- **The End week warning named one appointment** and said "(and 1 more)", so a studio session lapsing alongside an interview went unmentioned. It now names each: "Your interview with Ray Booker and your studio session with Tez Morrow run out this week."
- **Danny's radio line in the news** read “"Rooftop Gospel"! The city can't decide…”, double quotes inside double quotes. A title inside a quote now takes single quotes: “‘Rooftop Gospel’! …”.
- Everything else held: devices, sites, words, notices, the release's reach, the old save and every way back. The checks' own mistakes (selectors, a picker on the wrong step) don't count as findings.

**Balance.** The invite is a discount and small relationship changes, so the balance simulation reads the same as before.

### 16K. Weekly turns

A follow-up to the phase 7.5 brief moves the game from monthly to weekly turns. A month is too big a step for the number of systems now running. Money and reports stay monthly.

- **The clock.** `state.month` stays as it was, and `state.week` (0–3) is the week inside it, four weeks to a month. `weekIndex()` counts weeks from the start (`month × 4 + week`). Every month ends on a week, and all the monthly code keeps working on that week. "June 1996 · Week 2 of 4".
- **Actions.** Seven a week. Activities cost by their weight:

  | Activity | Actions |
  |---|---|
  | Messages, charts, news, browsing, navigation | Free |
  | Write lyrics | 1 |
  | Buy a beat | 1 |
  | Practise freestyle | 1 |
  | Record a song | 2 |
  | Mix and master | 1 |
  | An interview | 1 |
  | Negotiate a contract | 1 |
  | A show | 2 |
  | A music video | 3 |
  | Rest | 1 |

  Today buying beats, mixing and negotiating are free. They start costing an action, and the minigames inside them stay as they are.
- **Energy** is a weekly budget. It recovers a little each week and a lot with rest. Energy costs per activity are rescaled, so a full week of work leaves you tired, not broken.
- **What runs when:**

  | When | What happens |
  |---|---|
  | At once | Conversations, purchases, songwriting, minigames |
  | Weekly | Streams and fan growth (a quarter of today's monthly numbers), the chart and its movement, NPC releases, rivals' moves, invites and opportunities, hype cooling |
  | Monthly | Rent and living costs, royalties and payouts, label statements, the career report |
  | Quarterly | Industry trends, label performance reviews |
  | Yearly | Awards, the career review, ageing, technology arriving |

- **Moving faster.** End week is the normal button, and there are two others:
  - **Advance a month** runs the remaining weeks one after another.
  - **Advance to the next event** runs until something on the calendar or a new opportunity.

  Both stop early for a decision you need to make: an offer, a call, a rival's diss, a deadline, a release day.
- **Delegation.** Once you have a manager (Julian), they can be told to handle routine things in the weeks you skip: booking a show when energy allows, accepting the usual interviews, running the campaign you picked. This makes a manager useful when time moves fast.
- **Releases.** There's no fixed schedule. One possible single over a month:
  1. Write and pick a beat.
  2. Record and mix.
  3. Interview, campaign and release.
  4. See the chart debut.

  A rushed single can do all of that in a week, and an album can take months.
- **Old saves.** The week becomes `month × 4`. Songs' monthly figures are split into weekly ones, and invites' expiry turns from months into weeks.
- **Balance.** The simulation tests in `career.test.js` are run again on weeks. Fans, money and legacy over a career should land within today's ranges, with the numbers tuned until they do.
- **Career length.** A 30-year career is 1,440 weeks. Advancing a month or to the next event keeps that playable; the default stays one week at a time.

**How slice 2 plays.**
- **The HUD** reads "Jan 2026 · Week 2 of 4 · 5 of 7 actions". The button is **End week**, and on the last week it becomes **End month**; its tooltip says what it does. End week is quick: a toast ("Week 3 of 4. 7 actions, energy 74.") and no report. The last week runs the whole month as before: the world's month, streams, pay, rent and the report.
- **Action costs** are as in the table above, except that release costs 1 (the brief didn't list it). Buying a beat, mixing (each print or hire) and sitting down to negotiate an offer now take an action; the rounds of a negotiation after that are free. Every button shows its cost. With too few actions left, the reason says so: "Not enough actions: needs 2, you have 1. End the week to start fresh."
- **Energy** costs: write 20, record 25, mix 10, release 10, a show 30, an interview 15, negotiating 5, a beat 0. Rest gives 20, and each week gives 12 back.
- **Spacing.** Seven actions a week is far more room than three a month, so two rules stop careers from ballooning:
  - **Releases share the spotlight.** Each other release in the last eight weeks takes a share (`C.attention`: one other → 50%, two → 33%). The share applies to fan streams, new listeners, the hype gain, loyalty, the breakout odds and the critics' effect on respect. Eight weeks is about the gap between singles in the real business. The release panel warns with the share and the wait, and `next.js` stops recommending a release until the spotlight is free.
  - **Repeat shows draw less.** Each show already played this month cuts the crowd by 35% (`REPEAT_CROWD`). The expected crowd on the Underground button includes it and says why.
- **Balance.** The reference autoplay in `career.test.js` now plays week by week. It keeps two songs in hand, releases when the spotlight is free and plays one show a month. Against the monthly game, over 10 years and 60 careers each:

  | Build | Peak fans | Peak respect | Earnings | Releases |
  |---|---|---|---|---|
  | Hitmaker | 1.17M (was 0.99M) | 63 (63) | $1.30M ($1.09M) | 60 (58) |
  | Pen-first | 357K (331K) | 81 (82) | $467K ($443K) | 60 (58) |
  | Rookie | 27K (26K) | 27 (28) | $82K ($80K) | 60 (58) |

  Never performing still goes broke every time. Flooding instead (a single every week) gives a hitmaker about the same fans, but a rookie goes broke most of the time on $75 demos.
- **Old saves** start the month at week 1 with a full week of actions, and their released songs get a week (`C.ensureWeeks`).
- **Still monthly until slice 3:** streams and fan growth, the charts, rivals, invites (they still run out at the end of a month), hype cooling and posting on the feed.

**How slice 3 plays (`world.js`, `seasons.js`).**
- **Streams and fans move every week.** Each song plays a quarter of its month every week (`C.weekShare`, matched to its decay, so the month and the lifetime totals are the same as before), and fans, listeners and hype cooling tick with it. Pay and rent still come at the month's end, from the four weeks' streams.
- **The chart is weekly.** A snapshot every week, kept for two years (104 weeks). "Trending" looks at the last 12 weeks.
- **Rivals** grow every week and each drop lands on a week of its month. The rest of the world keeps its monthly rhythm, spread across the weeks: rivals' month in week 2, the roster, indie, imprint and label business in week 3, the label's month and the report on the last week.
- **Invites.** The Underground's gig invite is weekly and runs out at the end of the week. Interview invites come at most once a month and stay open for six weeks. The objectives say "The invite runs out this week / next week / in 4 weeks".
- **Quarterly.** Every three months a new trend takes over the industry: hooks, bars, the left field or beef, with a news line. A song of the trending type gets 12–15% more new listeners. A signed artist gets a quarterly review from their label: a good one (mood 70+) gives the next release a 10% push, a bad one (under 40) is a warning.
- **Yearly.** At the turn of each year, **The Static Awards** (Static Magazine) name nominees and winners for Best New Artist (your first two years, 2,000+ fans), Single of the Year (a breakout or 70+ from the critics) and Lyricist of the Year (respect 60+). Each win gives +2 respect and +6 hype and counts as a milestone. The month's report adds the year in review: fans and respect from and to, releases, shows, streams, earnings and the best song. The draws are seeded, so a year plays the same way twice.
- **Skipping.** The ⏭ button next to End week opens Skip ahead: end the week, skip to the end of the month, or skip to the next event (up to 12 weeks). Skipping stops early for anything new: a message, a press call, a rival's move, an offer, a meeting, your release day, a deadline or the end of the career. It then says why ("Stopped after 2 weeks: Crash dropped a new single."). A skip that crosses a month end opens the report.
- **A manager.** With Julian, Skip ahead has a switch: "Julian handles the routine". While it's on, in the weeks you skip he books one show a month when there's energy for it and has you rest when you're tired. It's on by default and logged.
- **Balance.** Weekly streams leave the reference sims where slice 2 left them. With trends and awards (10 years, 60 careers each): hitmaker 1.25M fans and 67 respect, pen-first 375K and 85, rookie 28K and 28. Never performing still goes broke every time.

### What's new in the art

All in `ASSETS.md`, "Career loop and interfaces": the HUD, stat, activity, notice, chart and social icons; frames, cards, the book spread, newspaper and chart sheets; browser frames; app and desktop icons; outlet logos; map pins; plaques and badges; the phone, pager and answering-machine states; the 1990s PC and the laptops; album covers; event scenes; rhythm notes and effects. The notes and effects are for the performance minigame later.

### Build slices

Weekly turns go straight after slice 1, because the calendar, the HUD and the charts all depend on the unit of time. The rest follow the brief's milestones.

1. **Built.** **The HUD and what to do next.** The HUD bar, objectives, `next.js`, alerts, costs and reasons on every activity.
2. **Built.** **Weekly turns.** `state.week`, seven actions with the new costs, weekly energy, End week, monthly money and reports on the month's last week, migrating old saves, balance sims re-tuned.
3. **Built.** **The weekly world.** Streams, fans, the chart, rivals, invites and hype move weekly. Quarterly label reviews and industry trends, yearly awards and the career review. Advance a month, advance to the next event, interrupts, and delegating to a manager.
4. **Built.** **The apartment.** Hotspots for every object, hover and attention badges, back and Esc everywhere, the quick-access menu, the plaques wall and certifications, the city map from the door.
5. **Built.** **Technology and devices.** `tech.js`, buying and upgrading, objects that change with the year, arrival notices, migration.
6. **Built.** **The phone.** Device frames, incoming calls and pages, the answering machine, history and contacts, `comms.js`.
7. **Built.** **The computer and browser.** Browser frames, navigation, the sites by year, profile and article pages.
8. **Built.** **Print.** Magazine and newspaper readers, covers, reviews, event coverage, the archive.
9. **Built.** **Charts and platforms.** Rival singles, singles and album charts, regional and underground, movement, the countdown, units by era.
10. **Built.** **The calendar.** The week and month views, appointments, cancelling, warnings before End week, missed appointments, the summary.
11. **Built.** **Polish.** Transitions, WebAudio sounds, reduced motion, layout and type checks, quick repeats.
12. **Built.** **Journeys.** The integration checks in 16J, and fixes for whatever they find.

---

## 17. Industry politics, power and loyalty (phase 7.6)

Who backs you, who controls your chances, who you owe and who you've crossed should matter as much as the songs. Phase 7.6 adds no separate game. It gives the people already in the game memories and motives, links them to each other, and lets that shape the deals, meetings, calls and news that already exist.

### What exists today

- **Labels** (`labels.js`): five labels, each with a head, a taste (`fit`, `market`), interest, showcases and offers. Only label interest is tracked, nothing more personal.
- **Contracts** (`contracts.js`): six terms (advance, royalty, albums or singles owed, masters, marketing, creative control), Andrea Wells at the table, firm terms, counters and walking away.
- **Deals** (`deals.js`): label satisfaction, obligations, meetings (extension, shelve, labelmate, beef) and a buyout.
- **Managers** (`indie.js`): Julian Hale manages independents for 15%. Mateo Reyes is in the contacts with his role unsettled.
- **Others with a memory:** producers have a relationship score (`beats.js`), rivals have relations and intensity (`rivals.js`), the roster tracks Bishop and labelmates (`roster.js`), and outlets have stances (`media.js`).
- **Channels:** calls, pages and texts (`comms.js`), the calendar's appointments, the magazine and newspaper (`print.js`), the feed by year (`feed.js`), Business Frequency and the other sites (`web.js`), and the radio.

### 17A. The people

Eight new characters join the existing industry people (the label heads, Theo Banks, Andrea Wells, Julian Hale, Mateo Reyes, the producers and the radio and press hosts). Not everyone powerful is a villain: each path has a real upside.

| Person | Where | What they offer | What it costs |
|---|---|---|---|
| Marcellus "Titan" Graves | Founds **Iron Crown Records**, a new label | Big advances, a large promotion budget and protection: rivals, promoters and press think twice before crossing his artists | Loyalty and control. He reads disagreement as disloyalty, and leaving is hard |
| Darius "Big Bank" Baptiste | Founds **Dynasty Cash Music**, a new label | He finds talent early, spends lavishly (videos, chains, features) and makes you famous fast | Deals heavily tilted his way: the label keeps the masters, recoups everything, and the money stays on paper |
| Victoria Sterling | CEO of **Sterling Music Group**; Victor Sterling stays chairman | The biggest machine in the game: radio, retail, streaming placement | Numbers first. She values your next quarter over your art or the relationship |
| Leon "The Architect" Mercer | No label: a veteran with a seat in every room | Doors: a showcase slot, a radio add, an award nomination or a meeting nobody else could get | Favours, quietly called in. Cross him and doors close without anyone saying why |
| Malcolm "Mack" Ellis | An **independent label** of his own | Fair splits, masters that stay yours, creative freedom and loyalty when things go wrong | Small advances and little reach |
| Raymond "Ray" Voss | Artist manager, a rival to Julian Hale | Charm, bookings and rooms Julian can't get you into | He's working for himself: side deals, a bigger cut than agreed, deals made behind your back |
| Curtis "Crown" Walker | Concert promoter | The biggest shows and tours in town, and a crowd that follows him | He pays late, pays short or cancels when money is tight |
| Naomi Cross | Senior A&R at Sterling | She finds and champions artists, and she knows how the building works | She's climbing. Her favour moves with her career, and she may leave for another label |

All of them are fictional archetypes, written from their roles. None is based on the biography of a real person. "Protection" and "intimidation" play out in the business: in pressure, money, access and the press. No one is physically threatened (see the tone question).

### 17B. Personality and relationships (`industry.js`)

**Hidden traits.** Every industry person gets eleven traits from 0 to 100: influence, greed, intimidation, integrity, loyalty, ego, competence, risk tolerance, vindictiveness, generosity and artistic respect.
- They start from the character's archetype and are nudged ±10 by a seed for each career, so a replay isn't solved by memory.
- The player never sees the numbers. You learn who keeps their word from what happens, and from what others say about them (17C, 17H).

**What each trait does:**
- **Influence:** how many doors they can open or close.
- **Greed:** the terms they open with, and how much they ask for in disputes.
- **Intimidation:** the pressure in their meetings: the cost of saying no.
- **Integrity:** the chance they keep a promise that isn't in writing, or bend one that is (within the contract: 17D).
- **Loyalty:** whether they stand by you through a flop, a scandal or a beef.
- **Ego:** how they react to criticism, a public slight or being outsold.
- **Competence:** how well they run what they take on: plans, bookings, promotion.
- **Risk tolerance:** whether they'll back a controversial or experimental artist.
- **Vindictiveness:** the chance they retaliate, and for how long.
- **Generosity:** advances, favours and gifts.
- **Artistic respect:** creative freedom, and how hard they push for revisions.

**Relationships.** Six values between you and each person, saved in `state.industry.rel[id]`. Each moves on its own:
- **Trust:** will they believe you?
- **Respect:** do they rate you as an artist?
- **Loyalty:** have you stood by them?
- **Resentment:** grudges, which fade slowly, and more slowly in vindictive people.
- **Business value:** what you're worth to them. It's worked out from your numbers and your deal with them, not stored.
- **Favours:** a running balance. Above zero they owe you; below zero you owe them.

So an executive can resent you and still push your record because you're their best earner. The game says so: "Victoria doesn't like you. She likes your numbers."

**Existing scores join the model.** The producer relationship, label interest and deal satisfaction keep their meaning, and each feeds the matching value. The producer score becomes the producer's respect and trust. Label interest is the head's respect. Deal satisfaction becomes trust in a signed deal. Old saves carry over unchanged.

**How slice 1 plays (`industry.js`).** The industry now remembers you. Nothing new costs an action or money yet; this slice is who the people are and where you stand.

- **Nineteen people** have a relationship with you:
  - the eight new faces
  - the five label heads (Victor Sterling stays chairman, Victoria runs Sterling day to day)
  - Theo Banks, Andrea Wells and Julian Hale
  - the three producers

  Mateo Reyes stays a plain contact for now (see the open questions).
- **Hidden traits.** Each person's eleven traits are worked out when needed: the archetype, plus or minus up to 10 from a seed for each career. They're never saved or shown. Titan is still the most intimidating person in any career, and Mack the fairest, but the exact numbers differ every time you play.
- **Where you stand:**
  - **Values.** Trust, respect, loyalty and resentment start from what the game already knows. A producer's relationship gives trust and respect, a label's interest is its head's respect, and your deal's satisfaction is your label head's trust. What happens between you moves them from there. Favours are a balance, and business value is worked out from your fans, hype and respect (more if you're on their label, or have bought their beats).
  - **Independent.** The values move separately: someone who resents you but rates your numbers reads "Doesn't like you. Likes your numbers."
  - **Grudges fade** a little each month, slower in vindictive people.
- **What you've seen.** Each person keeps a short list of things you've watched them do, for their card in the network screen (slice 2).
- **Introductions.** Once your career gives them a reason, each new face reaches out once, at most one a month, in the year's channel: a voicemail in 1994, a notification in 2026. Each has three lines of their own.

  | Person | Reaches out when |
  |---|---|
  | Naomi Cross | Sterling starts watching you |
  | Victoria Sterling | Sterling's interest reaches the invite stage, or you sign there |
  | Big Bank | 8,000 fans, or a breakout single |
  | Titan | 15,000 fans, or hype of 60 |
  | Leon Mercer | Respect of 35, or 20,000 fans |
  | Mack Ellis | Two releases and no traditional deal |
  | Voss | 3,000 fans and no manager |
  | Curtis Walker | Four shows, or 5,000 fans |
- **The phone.** Everyone you've met is in Contacts under Business, with a word for where you stand and no number: "Just met" until something happens between you, then Tight, Good terms, Cordial, Cool, Distant, Cold or Hostile, and "Owes you one" or "You owe them" when there's a favour outstanding. Their introductions are threads in Messages.
- **Saves.** A save from before this slice loads as it is; the relationships start from its existing scores.
- **Balance.** Nothing in the numbers changed.

**How slice 2 plays (`network.js`).** People talk about you now. Still nothing new to spend; this slice is who knows whom and how word travels.
- **The ties.** Nineteen fixed ties carry the history: Naomi works for Victoria, Victoria and Victor are allies, Leon is old friends with Danny Vance and sits close to Victor, Metro District works with Big Bank, Curtis owes Titan money, Voss and Julian are rivals, and Titan feuds with both Big Bank and Bishop. People at one label are colleagues, and the rivals are signed to their labels from the live rosters. Public ties show from the start; private ones (Curtis and Titan, Leon and Danny) stay hidden until a ripple between two people you know shows you them.
- **How word spreads.** A change in your trust, respect or resentment with someone sends a share to each of their people: the tie's strength, cut by up to 80% by how much the neighbour rates your music or your business on their own. A rival takes the other side at half strength, so crossing Big Bank warms Titan a little. It goes two steps at most, halving at the second, and anything under a point is dropped: a falling-out with Big Bank reaches Metro, Voss and Titan, then Julian, Curtis and Bishop faintly, and never Tez. Loyalty and favours stay between you. Hearing of you doesn't count as meeting.
- **The year's speed.** Changes wait in an outbox. Before 2004 they go round in the last week of the month, when the magazines come out; from 2004 to 2011 a week later; from 2012 the same week.
- **What their card says.** When word reaches someone you know, their card records it: "Big Bank put in a good word for you", "Heard about you from Big Bank. Cooler since", or for a rival, "Heard you crossed Big Bank. Liked that."
- **What starts it now.** Label business: turning down an offer (−4 trust, +6 resentment with the head), a label walking out of a negotiation (+3), signing (+6 trust, +4 respect) and the labels you passed over when you signed (+4 resentment). Events in slices 5, 7 and 8 add more.
- **The industry's own relationships.** About one month in three a tie moves by 0.1–0.2. A friendship or alliance that drops under 0.2 becomes a rivalry, and a rivalry under 0.15 makes peace. Both are public news in the year's words: word around town, the magazines, the blogs, online, the feed. Small drifts are only news if the tie was already known. The drift is seeded by the career and month, so it doesn't change the game's other dice. Executives leaving and artists souring on their labels come with slice 9.
- **The Industry Network screen.** Open it from the top of Contacts on the phone, or from the laptop's Career tab.
  - **People:** a card for everyone you know, with a portrait, where you stand, the six values as icons and words ("Unsure of you", "Some bad blood", "Worth their time", "Owes you 1 favour"), their known ties and the last four things you've seen.
  - **Labels:** logo, who runs it and where you stand with them, the staff you know and the roster. Since slice 3, all eight labels are listed, with their house artists.
  - **Disputes:** the public rivalries face to face, your own feuds with a link to the rivalries, and industry news.
  Traits and numbers stay hidden. The tie icons are cut from `ui/relationship-icons.webp` into `ui/rel/`.
- **Saves.** Old saves load as they are: the network has its own state, and an empty outbox is added.
- **Balance.** Nothing in the numbers changed (the reference sims are identical).

**How slice 3 plays (`labels.js`).** Eight labels now. The three new ones work exactly like the first five: interest, Theo's tips, showcases in their own office, offers, a negotiation across their head's desk, asks between albums, marketing, label beats and rivals who can sign there.

| Label | Head | Signs | Offers |
|---|---|---|---|
| Iron Crown Records | Titan | Delivery, stage, flow and business; fans, respect and hype. Showcases and battles won count for a lot | $1.2 for every $1 of your worth, a 15–19% royalty, four albums over 64 months, low creative control, heavy promotion. He moves on money and holds on control and length; option and shelving clauses are likely |
| Dynasty Cash Music | Big Bank | Hitmaking first, read mostly from hype. Breakouts, commercial singles and viral moments excite him | The most marketing and nearly the most money, the lowest royalty (12–16%), the label keeps the masters. Under 8,000 fans, a single deal: he signs before anyone else bids. He'll add money freely and never touches the paper: recoupable marketing is in almost every offer |
| Freehold Records | Mack | Creativity, business sense, lyricism and storytelling; respect, quality and range | Small money, the highest royalty (45–55%), masters stay yours, one album. With a Business rating of 50+, a distribution deal at an 85% split. Patient, easy to negotiate, and never any hidden clauses |

- **Mack's label** is named **Freehold Records** (ownership, the name says it), a separate, smaller label from Foundation, as proposed in the open questions. It has no logo yet; its card uses the name, like Foundation.
- **Rosters.** Each new label has house artists (Iron Crown: Ruckus Ali, Mo Vandal, Queen Rampart; Dynasty Cash: Lil Ledger, Baby Bezel, Ice Tray Tee; Freehold: June Paloma, The Odd Fellows), shown in the network screen. The rivals can sign there too: Rico V with Iron Crown, Crash and Young Kade with Dynasty Cash, Saint and Nyx with Freehold. King Dre stays independent.
- **Rooms.** Showcases and negotiations happen in each head's office (`office-iron-crown`, `office-dynasty`, `office-indie-loft`). Iron Crown and Dynasty Cash book the elite studio for your sessions; Freehold the pro one.
- **Victoria and Naomi at Sterling.** As proposed: Victoria Sterling is now Sterling's CEO and runs its meetings, negotiations, emails and reactions (her office is `office-sterling`). Victor stays chairman and is rarely seen. Naomi Cross in A&R is the one who notices you ("Naomi Cross, A&R at Sterling, asked me about your numbers") and gets you on Victoria's calendar for the showcase.
- **Greed and generosity.** Each label's base terms are written from its head: Big Bank's greed is Dynasty's royalty and masters, Mack's generosity is Freehold's split. Then, in each career, the head's seeded traits (17B) move the offer: every point of generosity above their usual adds 1% to the money, every 5 points of greed above it takes a point off the royalty, and greed raises the chance of each hidden clause (2% per point). Within one career it's always the same person; in the next, Big Bank may be a little more generous.
- **The heads on the phone.** Titan, Big Bank, Victoria and Mack each have one contact, their label's: an introduction and the label's emails land in the same thread.
- **Saves.** Old saves gain the three labels when they load, not watching you yet. A Sterling deal signed before this slice now reports to Victoria.
- **Balance.** The reference sims don't sign deals, so they're unchanged. An offer comparison (a Hitmaker at 5K, 50K and 500K fans, interest 80) places the new labels as planned: at 50K fans Dynasty $205K advance, 16% royalty, $125K marketing; Iron Crown $190K, 17%, four albums; Sterling $200K, 19%; Freehold $40K, 47%, masters kept.

**How slice 4 plays (`leverage.js`).** You now bring power into a room, or you don't. Leverage is a score from 0 to 100, worked out from your situation each time it's needed and never saved:

| Part | Weight | From |
|---|---|---|
| Fans | 25% | 100 fans count for nothing, about three million for everything (on a log scale) |
| Charts | 15% | Your best place this week: #1 of the top 20 singles or top 10 albums is all of it |
| Connections | 15% | The three people who trust you most, each weighted by their hidden influence |
| Critics | 10% | Your last three reviewed releases, from 40 (nothing) to 90 |
| Money | 10% | The months you could keep going without an advance, at $1,500 a month. Two years is all of it |
| Offers | 10% | Offers on the table: one is 60%, two or more all of it |
| Ownership | 8% | The share of your released music whose masters are yours (half for shared) |
| Contract | 7% | Free: 70%. The last four months of a deal: 80% (labels can bid). Otherwise 10–40%, rising as the deal runs down; distribution 60% |

- **The word.** Your profile (the laptop's Career tab) shows it as a word, never the number: Unknown (under 20), On the rise, In demand (40+), A power (60+), Untouchable (80+). Underneath it says what's working for you and what's holding you back ("a real following, offers on the table"; "not on the charts, nobody powerful vouching for you"). The Industry Network header shows the word too.
- **You against them.** Every negotiation and label meeting compares your leverage with the head's hidden influence, counted at 85% (Victoria 95 is about 81, Titan about 72, Big Bank about 68, Mack about 30). The difference, from −1 to 1, is your edge.
  - **Tone.** At −0.25 or worse they hold the cards: "This is the deal." From 0.15 you hold them: "What would it take?" In between it's even footing. The negotiation screen and meetings name it in the header ("They hold the cards"), and the head opens with the line.
  - **Negotiations.** Your edge moves how far they'll go (up to 30% more room, or 25% less), how long they'll listen (one more patience from 0.2, one less at −0.4 or worse) and the odds of every counter (±15 points at the extremes).
  - **Meetings.** The odds of a negotiate option move up to 20 points either way, and the head's opening line follows the tone ("I know you have options, so I'll be straight with you").
  - A 30,000-fan newcomer with an offer in hand is On the rise. Against Big Bank they hold the cards, while Mack is even footing. A star with two million fans, a number one, the critics, money, powerful friends and two offers is Untouchable: they hold the cards with Mack and stand at least even with Victoria.
- **Since slice 5.** Executives now come to you (the approach meeting below), and the extension is weighed by leverage.
- **Fixed.** When Iron Crown or Dynasty Cash walked out of a negotiation, the screen looked the label up from the offer's id (`iron-crown-20` read as "iron") and broke. It now uses the offer's own label.
- **Saves and balance.** Nothing new is saved, so old saves load as they are. The reference sims don't negotiate, so they're unchanged. A 100,000-fan artist facing Victoria now starts with one less patience; the contract tests say so.

**How slice 5 plays (`deals.js`).** Life on a label now has politics. The executive still calls you in every few months, and four new meetings join the old ones.

| Meeting | When | What they want |
|---|---|---|
| **A drink** (the approach) | Your leverage tops the head's (an edge of 0.15 or more), the deal ends within a year, and you've been signed six months. Once per deal | To keep you. Name a fair price (+2 royalty, +25% marketing) or ask for everything (a Business IQ check: +4 royalty, half again the marketing, one step more creative control, label masters become shared). Keep your options open and every label hears you listened |
| **Your record** (revision) | A recorded song that isn't commercial, if your creative control is low or high | A bigger hook, less of the rest. Revising adds 6 to the hook and takes 5 from the lyrics |
| **Release dates** (scheduling) | You've announced a date and have a labelmate | Your date, for the labelmate. The song moves back a month |
| **The budget** (favouritism) | A labelmate has the label's priority | Patience. Win the argument and you're promised the next push, five months as the priority |

- **The contract sets the limits.** What the head wants comes from their traits. What they can do comes from your contract.
  - **Creative control.** With high control, refusing a revision is your right: it costs goodwill ("It's your call. It's in the contract.") and nothing else. With low control the label holds the record until it's changed or the deal ends. A held song shows "held by the label until it's changed" and comes back to you when the deal is over.
  - **Release dates aren't in any contract.** Refuse a new date, and a head with low integrity (under 45, which today means Big Bank) moves it anyway. Victoria, Titan and Mack leave it where it was.
  - **Promises.** The next push you win in the budget meeting is a handshake. A head with low integrity breaks it about a third of the months it runs: the priority goes back and their trust in you drops. Put it in writing through Andrea and it holds.
  - **Albums owed and masters.** Andrea names them in every read: how many albums and months you still owe, and who owns your masters.
- **Call Andrea.** Every meeting has a fifth option: Andrea Wells reads the contract first. Her fee is 1% of your advance ($1,000 to $10,000). You go to her office (`attorney-office.webp`), she says what your contract allows for this meeting and whether to get it in writing, and you go back in. Her read stays on the meeting screen and adds 10 points to the Business IQ check. One fee per meeting.
- **Go public.** The revision, scheduling and budget meetings have a fourth option: tell people what the label did. Hype +6, respect +1, a big drop in satisfaction (14–16), and the head's trust falls by 6 while their resentment rises by 8. Flashline writes it up (Culture Wire too from 10,000 fans). In the budget meeting the label backs down and backs you for three months.
- **The extension, weighed by leverage.** The advance moves with your edge (up to half again, or half less), the rate gains a point when you hold the cards and loses one when they do, and the head's ask follows the tone ("name the advance and we'll get close", "The advance is what it is").
- **Rooms.** Contract negotiations and the extension happen in the negotiation room (`negotiation-room.webp`), the approach over a drink in the VIP lounge (`vip-lounge.webp`), and every other meeting in the label's own office.
- **Since slice 6.** Royalty disputes, masters deals, the vault and buyouts from other labels are built (below). Acquisitions and executive departures are built in slice 9 (below).
- **Saves and balance.** The new meetings and fields (`held`, `revised`, `promise`, `approached`) appear on old saves as they happen. The reference sims don't sign deals, so they're unchanged.

**How slice 6 plays (`money.js`).** A deal now has a money side you can see, and sometimes have to fight for.

- **Royalty statements.** Every three months your label sends a statement. The deal card shows the latest one: their stream count against your own dashboard, your royalty, what went against your advance, what was paid to you and what's left to recoup, plus a line for earlier quarters.
  - **What they keep back.** Each quarter the head may quietly keep part of your royalty.
    - Integrity under 45 (Big Bank): three quarters out of four, 5–20% by their greed (Big Bank keeps about 16%).
    - Integrity 45–64 (Titan sometimes, Victoria now and then): a 4% "mistake" one quarter in four.
    - Mack: never.
  - A short statement says so ("The numbers don't add up: about $X short"), and the amount becomes owed to you.
- **The statement meeting.** When $250 or more is owed, the head calls you in ("Accounting is complicated").

  | Option | Cost | What happens |
  |---|---|---|
  | Order an audit | 1.5% of your advance ($2,500 to $25,000) | All of it back. Satisfaction −4. The head trusts you less and respects you more |
  | Settle it between you | A Business IQ check | All of it back if it lands, 30% if not |
  | Let it go | Nothing | The money stays with them. Satisfaction +2, and the head respects you less |
  | Take legal action | Twice the audit fee | Back with half again in damages. Satisfaction −15, a grudge, respect +1, and a lawsuit in the business press |

  - After an audit or a lawsuit, nobody skims for the rest of that deal.
  - Andrea's read gives the fees and the amount, so you can see when an audit costs more than it recovers.
- **Your masters.** The laptop's Career tab has a masters panel. It shows how many released recordings you own or share, what they add to your catalogue, and who holds the rest.
  - **Buying back.** A label sells back the masters it holds for three times their catalogue value, at least $2,000 a song. The price is higher from a greedy head and half again while you're still signed there.
    - They won't sell while they're unhappy with you (satisfaction under 50).
    - A vindictive head (vindictiveness 80+) with a grudge of 30 or more won't sell at all.
    - Buying back adds respect +1 and a story in the business press and The Vinyl Room.
  - **Selling.** With three or more released songs you own, the label most interested in you buys your catalogue for four times its value (half that for half the rights).
    - Cash now, less owned. That lowers your catalogue value, your legacy wealth and your ownership leverage.
    - Selling it all costs 2 respect.
    - Having said on air you'd never sell your masters costs 3 more.
- **The vault.** A record the label shelves goes in its vault.
  - When the deal ends it comes back if you owned your masters. Otherwise the label keeps it, and the panel offers to buy it out.
  - The price is about $4,000 for a 70-quality record, more from a greedy head. A record you buy out is yours, masters and all.
  - While you're on that label it stays locked.
  - A record held for changes (slice 5) always comes back at the end.
- **Buyouts from other labels.** Six months into a deal, with more than six months to run, a label whose interest is 75 or more may offer to buy you out (about one month in eight while one qualifies).
  - It pays 30–70% of your buyout, by the head's generosity, and puts it at the top of the offer ("They pay $181,500 of your $288,000 buyout"). The offer lasts two months.
  - You can negotiate it like any offer. Signing pays your part and ends the old deal as "poached".
  - The label you leave cools for two years, and its head holds it against you (trust −8, resentment +10). The press reports it.
- **The 360 deal.** A new deal type from 2006, when you have 20,000 fans or more:
  - Dynasty Cash always offers one from 2006. Sterling offers one about half the time from 2010, and Iron Crown about half the time from 2012.
  - 30% more advance and 40% more marketing than their traditional deal.
  - The label takes 10–30% (by the head's greed, in steps of 5) of every show fee and brand payment.
  - The offer lists the cut first. The deal card shows it with what they've taken so far.
  - Mack never offers one.
- **Saves and balance.** Old deals get a statement period at their next payout, and their first statement three months after that. The reference sims don't sign deals, so they're unchanged. Payouts under a deal go through the statement now; with nothing kept back they're the same as before.

**How slice 7 plays (`politics.js`).** The industry now comes to you with situations, not storylines. Each event is a template with a trigger, the people it uses, a message, choices and effects.

- **The engine.**
  - **Pace.** Every week, if nothing is open and at least three weeks have passed since the last event, the templates are checked in a seeded order (by the week, so the game's own dice aren't touched). The first one whose trigger fires and isn't on cooldown opens.
  - **Delivery.** The message arrives in the sender's phone thread, by the year's channel (a page, an email or a notification). The choices are the replies. A line in the log says who wrote.
  - **Answering.** Your answer applies its effects, the sender replies, they remember it, and the log says what changed.
  - **Not answering.** Three weeks without an answer and the template's fallback happens ("You never answered.").
  - **Business IQ checks.** Some choices are checks against the other side's pull (the same odds as meetings), shown as a word.
- **The first twelve.**

  | # | Event | From | Trigger | Choices |
  |---|---|---|---|---|
  | 1 | A date off the books | Curtis | You have a manager, and Curtis knows you or you have 5,000 fans | Take the date (paid after your next show; your manager trusts you less), tell your manager, turn it down |
  | 2 | Outselling the favourite | Your head | A labelmate has the priority and your last release did 1.3 times what they expected | Ask for the priority (a check: four months as the priority), stay humble, take a victory lap (hype, a labelmate's grudge) |
  | 3 | Your sound | Your head, if their artistry is under 50 | Your last two or three label releases weren't commercial, and your control isn't high | Go commercial (a commercial single within three months), keep your sound, meet halfway (a check) |
  | 4 | Off the record | Another label's head you know | Their label's interest is 60 or more and your deal has over six months left | Keep talking (+10 interest; a head with influence 70 or more hears, and satisfaction drops), shut it down, tell your label |
  | 5 | A former labelmate talks | Your head | A rival who left your label (from now on the game remembers who left where) | Back the label, back the artist, stay out of it |
  | 6 | Your producer and your label | Otis, Metro or Tez | You work with them (artistry 80+) and your head's greed is 65 or more | Back your producer, side with the label, broker the peace (a check) |
  | 7 | A mentor | Leon or Mack | You know them, and their respect is 40+ and trust 30+. Once per career | Accept (5 points better at every Business IQ check, in meetings too, and you owe them a favour), pass |
  | 8 | Money trouble | Your head, if their risk is 70 or more | One year in four, on a deal with marketing | Ride it out (marketing down a third), demand your contract (a check), ask to be let go (the deal ends; they keep what they own) |
  | 9 | Pick a side | One of two heads with a public feud | You know both and each trusts you at least 15. Whoever trusts you less calls first | Stand with one, stand with the other, stay neutral |
  | 10 | Second thoughts | A head whose label passed on you | A bad showcase six months ago or more, or they dropped you, and their interest is now 60+ | Hear them out, make them sweat, tell them no (a year's cooldown) |
  | 11 | Your manager's cut | Andrea | Your manager's integrity is under 50 (not Julian; Ray Voss, from slice 8) and has taken $500 more than agreed | Confront them (a check: all of it back, or half), fire them, let it slide |
  | 12 | The check bounced | Curtis | You took his date and played your next show. An honest promoter would just pay | Chase it (a check), let him owe you a favour, go public (half back, a story, a grudge) |

- **Cooldowns.** Most templates rest 12–24 months, a feud 36, money trouble 36, and the mentor never comes twice. A five-year run of the real weekly loop gives three to five events, depending on who you know and where you're signed.
- **Saves and balance.** Nothing new on old saves until an event happens (`state.politics`). The reference sims run months without the weekly world, so they're unchanged.

**How slice 8 plays (`career.js`, `politics.js`).** Two managers, a promoter who doesn't always pay, a gatekeeper who keeps score, and the next twelve events.

- **Two managers.**

  | | Julian Hale | Ray Voss |
  |---|---|---|
  | Agrees to | 15% | 20% |
  | Takes | 15% | 24% |
  | Rooms up to | 1,200 | 2,500 |
  | Crowds | 1.25 times | 1.4 times |

  - **The pitch.** Voss pitches himself (a message, with Sign or Not interested) once you have 3,000 fans and no manager, or 8,000 fans with Julian. Only independent or on a distribution deal; at most once a year.
  - **Leaving Julian.** Signing with Voss costs Julian's trust and leaves a grudge.
  - **The skim.** The four points between what Voss agrees and what he takes build up on `state.manager.skimmed`. Once it reaches $500, Andrea can find it (event 11, which now names the real amount). Confronting him resets it.
  - **Shared wiring.** Everything that said "Julian" (bookings, the routine, "paid to") now names whoever manages you.
- **Curtis's shows.**
  - **The offer.** With no manager, Curtis offers a date of his own: $2,500 plus 4 cents a fan, up to $60,000. Your next show is his.
  - **The night.** His crowd adds a fifth again in fans, on top of the usual.
  - **The money.** Decided when you book, from his integrity and risk:
    - most often he pays;
    - one time in five, a month late;
    - sometimes short, and the check bounces (event 12, now only after a short pay);
    - now and then he cancels two weeks after booking, "money's tight".
  - **Event 1.** The date behind your manager's back works the same way.
- **Leon's favours.**
  - **The door.** Leon offers one: a showcase invitation from the label that wants you most, a radio add (streams and hype), or a meeting with Victoria. Each costs a favour.
  - **Calling it in.** He calls it in within a few months: headline a friend's benefit at your own cost, turn Danny Vance down, or a free verse for one of his artists.
  - **Refusing.** Refusing turns the debt into a grudge. Label interest slips everywhere, his doors close, and radio passes on your next record (event 23) until you make peace, which costs another favour.
- **The next twelve.**

  | # | Event | From | Trigger | Choices |
  |---|---|---|---|---|
  | 13 | A door from Leon | Leon | You know him, he trusts you 20+, and you don't already owe him two | A showcase slot, a radio add, a meeting with Victoria (each a favour owed), no thanks |
  | 14 | Leon calls it in | Leon | You owe him | Pay the favour, refuse (a grudge, doors close) |
  | 15 | Your date is gone | Your head, if their integrity is under 45 | You have a release scheduled and a labelmate. The date moves before you answer | Let it go, complain, go public (hype, an angry label) |
  | 16 | Naomi is leaving | Naomi Cross | She trusts you 40+, and you're on Sterling or Sterling's interest is 40+. Once | Follow her to Crossline, stay with Sterling (Victoria notices), wish her well |
  | 17 | A feature for the favourite | Your head | A labelmate, or the label's priority | Do the feature, ask to be paid (a check), say no |
  | 18 | An offer for your producer | Otis, Metro or Tez | You work with them, and a rival label's head is greedy | Let them go (their beats cost more), match the offer, ask them to stay (loyalty decides) |
  | 19 | Your contract leaked | Andrea | One deal in three where the label owns the masters or the royalty is low, four months in. Once | Own it, blame the label, say nothing |
  | 20 | A greatest hits | Your old label's head | A year after a deal ended, with five or more of your releases on their masters | Promote it, condemn it, buy your masters back |
  | 21 | Awards season | Leon | A release in the last year with critics at 80+, once a year | Ask Leon (sure, a favour), run a campaign (money and a check), let the music speak (a harder check) |
  | 22 | A labelmate's fight | A labelmate who likes you | They're fighting the label (from slice 9, a real public fight) | Back them, stay out of it, side with the label |
  | 23 | Radio passed | Theo Banks | You crossed Leon, and you released something this month | Make peace with Leon (a favour), go around him (a check), let it go (the record stalls) |
  | 24 | An olive branch | Someone you burned | Their grudge is 30+ and they aren't vindictive | Accept, accept on terms (a check: they owe you one), refuse |

- **Pace.** A five-year run of the real weekly loop now gives ten to seventeen events, two or three a year, spread over the twenty-six templates.
- **Saves and balance.** Nothing new on old saves until an event or a booking happens (`state.politics.flags`, `state.manager.skimmed`). The reference sims are unchanged.

**How slice 9 plays (`moves.js`).** The business now changes while you aren't looking. Once a month, after the network moves, the world can move too, at most once a year. Every move is seeded by the career and the month, so the game's own dice aren't touched.

- **Executives leave.**

  | Who | From | Why | Who takes over |
  |---|---|---|---|
  | Victoria Sterling | 1990 | To start her own company. Her low loyalty makes it likely in a long career | Naomi Cross, if she's still at Sterling; otherwise Victor Sterling, the chairman |
  | Celeste Moreau | 1990 | A job in film, and only once Naomi has moved to Crossline (event 16) | Naomi Cross |
  | Marcus Reid | 1995 | To retire | Otis "Unc" Grant, his friend of thirty years. Foundation stays what it was |

- **Labels are bought.**

  | Label | From | Buyer |
  |---|---|---|
  | Neon District | 1998 | Dynasty Cash (Sterling if Dynasty has been bought). Rafi's appetite for risk makes it the likeliest sale |
  | Crossline | 1995 | Sterling, or Iron Crown |
  | Foundation | 2005 | Sterling |

  - **What a sale keeps.** The bought label keeps its name, its office and its roster. Its owner's head runs it.
  - **Who's out.** The founder is out of the business ("Formerly Founder · Neon District Music"). Someone who came from elsewhere goes back to what they did: Otis goes back to producing if Foundation is sold.
  - **Chains of ownership.** When a buyer's head leaves, the labels it owns change hands with it.
- **Power changes hands everywhere at once.** Who runs a label is now read from the save (`Ind.head(label, state)`), so everything follows the new head:
  - offers and their greed;
  - meetings and their tone;
  - statements and skimming;
  - masters prices;
  - the 360 cut;
  - every event;
  - the phone contact for the label, the meeting emails, the deal card, the offer card, the calendar and the release reactions (`L.execOf`).
  - People's jobs show where they are now (`Ind.roleOf`, `Ind.orgOf`). The network ties and the Labels view follow, with "Owned by" under a bought label.
- **If you're signed there.**
  - **The deal.** Your contract carries over, but satisfaction moves halfway back to neutral, and a promise that was never in writing is gone.
  - **A new boss** (event 25). The new head calls you in within three months:
    - make the case (a Business IQ check: satisfaction and trust);
    - ask to be let go (a check against their integrity and your leverage; your masters stay with them);
    - wait and see.
  - **Press.** The business pages cover it.
- **NPC artists fight their labels.**
  - **How often.** Each signed rival can start a fight. Greedy heads and heads who don't keep their word cause more of them. Over a career, expect one about every four years.
  - **What happens.** The fight goes public after the era's delay, plays out over three to six months, and ends three ways:
    - **Settled.** Honest heads settle more often.
    - **Shelved.** A vindictive head shelves the artist (fans down a tenth).
    - **Left.** The artist walks out of the deal and is free to sign elsewhere.
  - **Where it shows.** Public fights appear in the network's Disputes view (artist against label, and what it's over), in industry news and in the rivals' news.
  - **Your labelmates.** If it's your labelmate, someone you get on with and aren't at war with, event 22 now comes from that real fight. Backing them makes a settlement likelier, and siding with the label makes it less likely.
- **The era rules (17F).** What people fight over and how it gets out:

  | Era | What they fight over | How it gets out | Delay |
  |---|---|---|---|
  | 1980s | Publishing rights, a local promoter's money, the pressing plant bill | Word of mouth, local radio, the magazines months later | 2 months |
  | 1990s | Radio play, the owner's cut, regional distribution, unpaid royalties | A radio call-in, a magazine interview, a diss record on the way | 1 month |
  | 2000s | An album on the shelf, mixtape rights, a contract signed too young | A mixtape freestyle; the forums and blogs by the weekend | At once |
  | 2010s | The 360 deal's cut, streaming royalties, tour money | A video statement, everywhere in two days | At once |
  | 2020s | Masters, going independent, a viral clip, streaming leverage | A thread, and the label's own thread within hours | At once |

  Industry news opens with the year's channel ("Word around town", "In the magazines", "On the blogs", "Online", "On the feed").
- **How often.** In twelve twenty-year careers across four starting decades, there were 27 moves in all (two or three a career) and about one artist fight every four years.
- **Saves and balance.** Nothing new on old saves until something moves (`state.moves`). The reference sims run months without the weekly world, so they're unchanged.

**How slice 10 plays (`business.js`).** The business now shows itself: on the HUD, in the reports, on the profile and on the network screen.

- **Open business on the HUD.** When something in the business is waiting on you, a button under the date says "Open business · 3". It turns orange when something is due now. Its panel lists each item with a picture and a line, most urgent first. Clicking one takes you to the right place: the sender's thread, the meeting, the labels, the desk or the network. It lists:

  | Item | Picture |
  |---|---|
  | An event waiting for your answer, with the weeks left | Pending briefcase |
  | A label meeting | Executive |
  | Money a statement came up short | Royalty statement |
  | Records the label is holding | Legal warning |
  | Offers on the table, with the months left | Offer letter |
  | Curtis's date and his late money | Tour settlement |
  | Favours you owe, and favours owed to you | Favour given, gift |
  | Leon's closed doors | Lock |
  | A labelmate's fight with your label, and whose side you took | Dispute |

- **Event illustrations in the reports.**
  - **The month report.** A new section, "The business", shows the month's moments with one picture for the biggest: a signing, a deal ending, an executive leaving, a sale, every event answered or waiting.
  - **The phone.** An open event's thread starts with its picture and title.
  - **The pictures.** The two event sheets are cut into twelve (`scenes/industry/`), and every event, move and moment has one (`SCENES` in `business.js`): signing, negotiation, lawyer, lounge, bad news, free, mentor, presentation, radio, pitch, statement, peace.
- **Reputation on the profile.** The laptop's Career tab has a reputation card beside leverage.
  - **The score.** It weighs trust and respect from everyone you know by their influence, less their grudges.
  - **The word:**
    - **Unknown** (nobody knows you yet);
    - **Unproven** (where a first meeting leaves you);
    - **Respected**;
    - **Trusted**;
    - **Difficult**;
    - **Burned bridges**.
    - Three grudges keep you from Respected or Trusted, whatever the average says.
  - **What people say:** who speaks well of you, who holds a grudge, and the favours people know about.
  - **Leverage.** It now has a picture too, from the power icons: rejected file, spotlight, money, crown, throne.
- **The full network screen.**
  - **People.** Each card shows what the person does, as a picture from the industry icons: executive, manager, lawyer, promoter, producer, radio.
  - **Labels.** Each card shows major or indie, and marks: closed to you for now (a lock), an offer or invite open (pending), an artist fighting them (dispute). It also lists the label's recent moves: who left, who bought it, who fought it.
  - **Disputes.** Each public rivalry shows who's on which side, from the ties you know of ("With Big Bank: Metro District").
- **Documents.** The deal card, the royalty statement, the masters card and the offer card carry their documents:
  - signed contract (or management agreement for a 360 deal);
  - statement (an audit when it came up short);
  - platinum certificate;
  - offer letter (a buyout ledger for a buyout).
- **The atlases, cut.** Each sheet is cut into single pieces, trimmed to the artwork and fitted to a square:
  - power icons into `ui/power/`;
  - industry icons into `ui/industry/`;
  - documents into `ui/docs/`;
  - the three badges from the frames sheet into `ui/marks/`.
- **Saves and balance.** Nothing is stored: everything here is read from the state. The reference sims are unchanged.

### 17C. The network (`network.js`)

A graph of everyone who matters: labels, their executives and artists (the rivals and your labelmates), producers, managers, radio and press people, promoters, and media companies.
- **Edges.** Each edge has a kind (works for, signed to, ally, friend, rival) and a strength from 0 to 1.
- **Examples.** Metro District works with Dynasty. Leon Mercer has a long friendship with Danny Vance and a seat on Sterling's board. Curtis Walker owes Titan money.

**How feelings spread.** A change between you and one person sends a share along each of their edges. The share is the edge's strength, cut by how much the neighbour values your music and your business on their own.
- **Example:** beef with Big Bank and Metro District cools on you. Otis doesn't care: he respects your records and doesn't do business with Dynasty.
- **Limits.** It travels one or two steps at most, and it weakens at each step. Nobody inherits every rivalry.

**News travels at the speed of the year (17F):**
- **Before 2004:** spreads at the month's end, through print and the radio.
- **2004–2011:** within a week.
- **From 2012:** within days.

**Other people's relationships.** The NPCs have them too: executives fall out, artists sour on their labels, a producer leaves a camp. The same rules move them whether or not you're involved.

### 17D. Label politics and contracts

The new pressures arrive as **meetings**, in the `deals.js` meeting system. Each kind has its own options: comply, negotiate, refuse, plus some new ones like "Call Andrea" or "Go public". New kinds:

- **Favoritism:** the promotion budget moves toward the label's favourite, or toward you.
- **Creative disagreement:** a request to revise the album, change the single or change direction.
- **Release scheduling:** a labelmate's record gets your date.
- **Royalty dispute:** the statement doesn't add up. Choose an audit, a negotiation or legal action.
- **Contract renewal:** the existing extension meeting, now weighed by leverage (17G): you make demands, or they do.
- **Masters:** an offer to buy them back, sell them, or share them, and what that means for long-term income.
- **The vault:** unreleased songs they won't put out, or won't let you take.
- **Buyout:** the existing buyout, and now another label that wants you can pay part of it.
- **Acquisition:** the label is bought, and new owners bring new people and priorities.
- **Executive departure:** an ally leaves or is pushed out, and their support goes with them.

**The contract sets the limits.** The person's traits decide what they want. The contract decides what they can actually do.
- **Creative control:** with high control, a revision request is only a request. You can refuse, and it costs goodwill but breaks no term. With low control, the label can hold the record until it's changed.
- **Masters:** decide who earns from the catalogue and who can sell it.
- **Albums owed:** decide how long they can hold you.
- **No arbitrary breaches:** an executive with low integrity can delay, stall a promise that isn't in writing, or bury a record in the schedule. They can't ignore what's written.

**Getting advice.** Every big decision can go through Andrea Wells, now in her own office (`attorney-office.webp`). She reads the contract and says what each option costs. You keep paying her fee as now. Negotiations sit in `negotiation-room.webp`, and informal deals in the VIP lounge.

### 17E. Industry events (`politics.js`)

There are about 24 reusable templates, not scripted storylines. Each template has:
- **a trigger:** a condition on the state, the traits and the network
- **the people it can use**
- **a message** in the year's channel
- **two to four choices**
- **effects:** through the relationship engine, contracts, money and the press

At most one new event a week, and only when something real set it off.

1. A promoter offers you a deal behind your manager's back.
2. Your album is outselling the label's favourite.
3. An executive pushes you to change your sound.
4. A competitor approaches you about signing, in secret.
5. A former labelmate publicly accuses your label of unfair treatment.
6. Your producer falls out with your executive.
7. An influential executive offers to mentor you.
8. Your label runs into money trouble: delayed advances and cut budgets.
9. Two executives fight in public, and both want you on their side.
10. An executive who passed on you now wants to sign you.
11. Your manager took a cut you didn't agree to.
12. A promoter's check bounces after a sold-out show.
13. Leon offers a favour, with a price to be named later.
14. Leon calls in a favour you owe.
15. A labelmate gets your release date.
16. An A&R champions you inside the building, then leaves for a rival label.
17. An executive asks you to cut a feature with their favourite artist.
18. A rival label tries to poach your producer.
19. A magazine or blog gets a leaked contract.
20. Your old label puts out a "greatest hits" without asking.
21. An award nomination depends on who's on the committee.
22. An artist on your label wants you to back their dispute.
23. A gatekeeper blocks a radio add after you crossed them.
24. Someone you burned offers to make peace.

### 17F. Era behaviour

Each era changes what the same archetype fights over and how a dispute spreads.

| Era | What people fight over | How it spreads |
|---|---|---|
| 1980s | Publishing rights, local promoters, independent distribution and pressing plants | Word of mouth, local radio, a magazine months later |
| 1990s | Regional alliances, powerful label owners, radio play | Magazine interviews, radio call-ins, diss records |
| 2000s | Commercial pressure, big contracts, label empires, mixtapes | Mixtape DJs, forums, blogs within the week |
| 2010s | 360 deals, online disputes, the move to streaming | Social posts in days, a video statement |
| 2020s | Masters, independent distribution, viral controversies, streaming leverage | The feed in hours, and a thread from both sides |

- **Wording.** Through `voice.js` and the year's channels (`comms.js`, `print.js`, `feed.js`), the same template reads differently in each era. A 1994 dispute is a magazine interview and a diss record. In 2024 it's a feed thread by Thursday.
- **The 360 deal** becomes a deal type from 2006: a cut of shows, merch and brand deals in return for bigger support.

### 17G. Leverage

A single number from 0 to 100, worked out from your situation each time it's needed:
- sales or streams against the year's chart
- fans, and critic scores
- connections: trust weighted by influence
- money in the bank: months you could live without an advance
- contract status: time left, or free
- the share of your music you own
- competing offers on the table

**What it changes:**
- **In negotiations and meetings,** your leverage against the person's influence sets the odds and the tone. With low leverage you hear "This is the deal." With high leverage it's "What would it take?"
- **At the top,** executives come to you, your demands become their meetings, and you can be the more powerful party.
- **Where it shows:** on your profile as a word, not a number: unknown, on the rise, in demand, a power, untouchable.

### 17H. Where it shows

Mostly in the screens that already exist:
- **Phone:** business messages, rumours ("heard Naomi is talking to Crossline") and meeting requests, by call, page or text for the year.
- **Computer:** the contracts tab with the documents sheet, royalty statements, and industry news on Business Frequency and Culture Wire.
- **Label office:** private meetings and negotiations, in each head's own office.
- **Your profile:** your industry reputation (what people say about you) and the people you know.
- **Radio and the feed:** public disputes and statements.
- **Objectives and calendar:** open business (a dispute, a deadline, a favour owed).

**The Industry Network screen** is the one new screen. You open it from Contacts on the phone and from the laptop's Career tab. It has three views:
- **People:** each known person, with your six relationship values shown as icons and words (not numbers), what you've seen them do, and their known ties.
- **Labels:** rosters, executives and recent moves.
- **Disputes:** public rivalries and who's on which side.

Hidden traits stay hidden. A person's card fills in only with things you've witnessed: "Paid late twice." "Kept his word on the release date."

### 17I. What must be possible

The journeys (slice 11) check each of these:
- A long, successful career under a demanding executive.
- Success with an ethical independent label.
- A lucrative contract that turns into a long-term disadvantage.
- A damaged relationship repaired.
- Leaving a label without a feud.
- NPC artists in their own business disputes.
- Power changing hands without the player.
- No dead ends: a burned bridge always leaves another way: independence, another label, Mack, a manager or your own imprint.

### 17J. Build slices

1. **Built.** **The people.** `industry.js`: the eight characters and the existing industry people, with traits, the six relationship values, old scores mapped in, save migration, portraits, and contacts on the phone.
2. **Built.** **The network.** `network.js`: edges, spreading, the era's speed, NPC-to-NPC relationships, and the first version of the Industry Network screen.
3. **Built.** **New labels.** Iron Crown and Dynasty Cash in `labels.js` (taste, offers, rosters, offices, logos), Victoria and Naomi at Sterling, and Mack's label. Offers are shaped by greed and generosity.
4. **Built.** **Leverage.** The score, the word on the profile, and its use in contract odds and meeting tone.
5. **Built.** **Label politics.** New meeting kinds limited by contract terms, Andrea's office, the negotiation room and the VIP lounge.
6. **Built.** **The money side.** Royalty statements, audits, masters buyback and sale, the vault, buyout offers from other labels, and the 360 deal.
7. **Built.** **Events, part one.** The template engine and the first twelve events.
8. **Built.** **Managers, promoters and the gatekeeper.** Ray Voss beside Julian Hale, Curtis Walker's shows and their risks, Leon's favours, and events 13–24.
9. **Built.** **A world that moves on its own.** Executives leave and labels are bought, NPC artists have disputes, and the era rules of 17F.
10. **Built.** **Presentation.** The full network screen, the icon and document atlases cut into pieces, event illustrations in the reports, reputation on the profile, and open business on the HUD.
11. **Journeys.** The 17I scenarios as browser checks, a balance pass with the simulation, and fixes.

## 18. Live performances, touring and festivals (phase 7.7)

Turn the catalogue, the fans, the relationships and the stage skills into a live career: setlists, shows you actually play, a scene with more to do than one open mic, bookings that depend on who likes you, tours, festivals and the venues that mark how far you've come. A legendary rapper can still have a terrible night.

### What exists today

- **Shows** (`career.js`): Perform costs two actions and plays the freestyle minigame "live at the Underground". The crowd comes from fans and hype (`expectedCrowd`), capped by the room: 400 at the Underground, 1,200 with Julian and 2,500 with Voss. Each repeat show in a month draws 35% fewer. The fee, new fans, hype and respect follow the grade and `SHOW_RECIPE` (stage 50, delivery 30, freestyle 20).
- **The minigame** (`freestyle.js`, `stage-scene.js`): a Phaser rhythm round. Notes on the beat, timing windows set by the Freestyle rating, a grade from S to D made of 70% play and 30% ratings.
- **Battles** (`rivals.js`): at the Underground or on air, against a rival, with a crowd verdict.
- **Showcases** (`labels.js`): a label head watches you perform in their office.
- **Curtis Walker** (`politics.js`): books a date with a bigger crowd, and may pay late, short or not at all.
- **Managers**: Julian and Voss book bigger rooms and take a cut of show money.
- **Elsewhere**: the radio freestyle, the calendar's appointments, the press (`media.js`), rivals and beef, the network and relationships (`industry.js`, `network.js`), the eras (`era.js`), and the weekly turn (7 actions a week, money monthly).

### 18A. The people

Four new characters and eight staff. All fictional.

| Person | Where | What they do |
|---|---|---|
| Reggie Knox | Owns the Underground | The scene's gatekeeper at street level. He decides who gets the good night and who gets the 6 pm slot, remembers who drew a crowd and who brought trouble, and his word reaches the promoters |
| DJ Echo | The Underground's resident DJ | Runs the open mics and cyphers, plays your record or doesn't, and can be hired as your tour DJ once she trusts you. Her taste is ahead of the crowd's |
| Marcus Vega | Club and theater promoter | Books the middle of the ladder: clubs and theaters (tiers 3 and 4), support slots and regional runs. Fair, pays on time, wants a cut of the door. Curtis Walker keeps the arenas, the tours and the risk |
| MC Showtime | Host of the Underground's nights | Hosts the open mics, battles and competitions, hypes you or roasts you, and decides who goes on when |

**Staff** (portrait atlas): security, ticket attendant, sound engineer, journalist, stage manager, photographer, merch seller and lighting technician. They are faces rather than full contacts: they appear in show events (the sound engineer when the mic fails, the photographer for a viral photo, the merch seller with the night's numbers), and the touring crew is hired from them (18G).

The four join `industry.js` with traits and relationships like everyone in 17B, so the network spreads what they think of you.

### 18B. Venues and the ladder (`live.js`)

Seven tiers. The room you can book depends on your draw (fans, hype and recent ticket sales), your manager and the promoter. A room you can't fill is a risk, not a block: book it and play to empty seats.

| Tier | Venue | Capacity | Who books it |
|---|---|---|---|
| 1 | Neighbourhood community center | 50–150 | You, or a friend |
| 2 | The Underground | 150–300 | Reggie Knox |
| 3 | Urban nightclub | 300–800 | Marcus Vega, or a manager |
| 4 | Historic theater | 800–3,000 | Vega, Julian or Voss |
| 5 | Concert hall | 3,000–8,000 | Curtis, Voss, or a label tour |
| 6 | Indoor arena | 15,000–25,000 | Curtis or a major label |
| 7 | Outdoor stadium | 50,000–90,000 | Headliners only |

- **The Underground** gets its four rooms: the street outside (arriving, run-ins), the lounge (Reggie, Vega, other artists, deals), the green room (before the show, the setlist) and the entrance and ticket office (ticket sales and the posters for upcoming nights, which name the NPC artists playing).
- **The rooms replace the caps.** `VENUE_CAPACITY` and the managers' capacities become the tiers above. The first slice keeps the old numbers' effect so the balance simulation doesn't move, then the balance pass (slice 12) tunes them.
- **The repeat rule** stays: a town only turns out so often. On tour, each city has its own count.

**How slice 1 plays (`live.js`).** Shows now happen in a room on a ladder, and the Underground is a place you can walk into.

- **The map's Underground pin** opens the Underground instead of starting a show. The pin says tonight's room and the crowd ("The Velvet Room · about 380 people"). The city screen's show button still plays at once.
- **Four rooms**, one tab each, with the room's picture:
  - **Outside**: Reggie Knox's word on the way in (first night, a regular, the room's draw, or "you've outgrown my room"), and the ladder of seven rooms: each one's size, who books it, tonight's room marked, and where you've played with your best crowd. Under it, what the next room takes.
  - **The lounge**: DJ Echo and MC Showtime, with lines that change as you become a regular, and Marcus Vega once you've met him.
  - **Ticket office**: the ticket attendant from the staff atlas, and the month's four posters (Kode Dialect, The Bronze Poets, Lady Cypher, Static Crown) with the week and the kind of night.
  - **Green room**: a placeholder until the setlist arrives in slice 2.
  - Every tab shows **tonight**: the room, its tier, the crowd, who booked it, and the button to play.
- **Which room**: the crowd you'd draw picks the smallest room from the Underground up that holds it. On your own you draw at most 400, as before, so past 300 Vega's early nights at the Velvet Room take you. Julian (1,200) and Voss (2,500) get you the Majestic Theater. The numbers behind the crowd haven't changed, and the balance simulation gives the same results.
- **The people**: walking in or playing your first show means meeting Reggie, Echo and Showtime; playing past the Underground means meeting Vega. They join the network with ties to each other, and Reggie (or Vega above him) remembers an S or A night (more trust and respect) and a D (less respect).
- **The log and the stage** name the room: "Show at the Velvet Room: 380 people, grade A." and "LIVE AT THE VELVET ROOM".
- **Fixed on the way**: the network's news said "On the blogs" in 2000–2002, before the game allows the word. It now says "In the magazines" until 1997, "On the forums" until 2002, then "On the blogs".

### 18C. Setlists

Before a show you pick songs from your recorded catalogue on the setlist clipboard: up to 10 slots, fewer for short sets (an opening slot gets 3 to 4 songs, a headline set 8 to 10). You can drag songs to reorder them.

Every song carries three live numbers:
- **Song familiarity**: how well you know it live. Rises each time you perform or rehearse it, slips when you haven't played it for a while.
- **Crowd familiarity**: how well this crowd knows it. Comes from the song's streams and age, the crowd's region (on tour) and the era: a hit from three years ago is a singalong, a new single is a gamble, an unreleased song is a surprise that can become a fan favourite (18F).
- **Energy**: how hard it hits live, from its type (commercial, street, lyrical, diss) and its hook.

**Order matters.** A strong opener sets the crowd energy; three slow songs in a row lose it; the biggest song goes last or in the encore. The clipboard shows a simple energy line across the set so the player can see the shape before the show.

**Preparation.** A new "Rehearse" action (one action) raises song familiarity for the setlist and the show's preparation score. Rest days on tour do the same for stamina (18G).

**How slice 2 plays (`live.js`).** The Underground's green room is now the setlist.

- **The clipboard** has ten lines. Tonight's room sets how many are open: 4 at the Underground, 6 at the Velvet Room, 8 at the Majestic, 10 above; the rest are crossed out. Drag songs into order, or use each line's arrows, and ✕ takes one out.
- **Your songs** (everything recorded, released or not) are listed under it with three bars and an Add or Take out button. You can also drag a song from the list onto a line.
  - **You know it**: +15 for a rehearsal, +12 for each show it's in, and −3 a month while you leave it alone.
  - **They know it**: its plays against your audience (on a log scale), less for the first months after release, +15 for a breakout. An unreleased song is 0: nobody knows it yet.
  - **Energy**: from the kind of song (diss 82, commercial 78, experimental 62, storytelling 48, lyrical 45) and its hook.
- **The energy line** follows the crowd song by song from 50: each song lifts or drops it by its energy, how well they know it and how well you know it, and the third slow song in a row (energy under 50) costs 12 and shows red.
- **Notes** in words: a slow opener, three slow songs in a row, the best-known song not played last, a set that's mostly new to them, and songs you don't know live yet.
- **Suggest a set** picks the best-known songs for the room, opens with the hottest, alternates so no three slow songs sit together, and closes with the biggest. **Clear the set** starts over.
- **Rehearse the set** is a new action (1 action, 10 energy, at the mic): every song in the set gets +15, and the next show this week or next counts as prepared. Afterwards the green room opens again.
- **What it does tonight**: the set's score (a third what you know, a third what they know, a third how the energy line ends, a little more if rehearsed) moves the fans the show wins from 90% to 110%. Without a set the show plays exactly as before, so the balance simulation is unchanged. The full grade with stamina, confidence and crowd energy comes in slice 3.
- **After the show**: every song in the set you started with gets +12, even if the repeat crowd makes the room (and the next set) smaller.

### 18D. The show

A show is a sequence, played in the Phaser stage:
1. **Walk-on**: the crowd and the room, with the venue's background, the audience sprites and lights.
2. **Songs**: each song is a short rhythm sequence (about 20 to 30 seconds) built on the existing freestyle engine: taps, holds, call-and-response notes for the hook, and a crowd-interaction prompt. Song familiarity widens the timing windows; crowd familiarity raises how much energy a good run earns.
3. **The freestyle break** (optional): the existing freestyle round, between songs. The biggest swing in the night.
4. **Encore**: if the crowd energy is high enough at the end, they ask for one more.

**Three meters** during the show:
- **Stamina**: starts from your weekly energy. Every song costs some, misses cost more, and an empty tank shrinks the timing windows. Rehearsal and rest days help.
- **Confidence**: starts from recent grades and hype, rises with streaks and falls with misses and boos. Low confidence makes the crowd prompts harder.
- **Crowd energy**: the room. It decides the grade's biggest part, the encore, the reactions on screen and what people say afterwards.

**The grade** (S to D, as today) combines:

| Part | Where it comes from |
|---|---|
| Your play | The rhythm sequences, crowd prompts and freestyle: the largest share, so a great player can carry a weak artist and a famous artist can bomb |
| Stage presence | The Stage rating |
| Flow | The Flow rating |
| Charisma | There's no charisma rating: Stage presence and Delivery stand in for it |
| Song familiarity | How well you know the set |
| Crowd familiarity | How well they know it |
| Preparation | Rehearsals and rest |

**Quick play.** A whole set is long. The player can play every song, play the first and the freestyle and let the rest resolve from that pace, or simulate the show from preparation and ratings with a lower ceiling (no S). Tour dates mostly use the last two.

**Animations.** The three performer animations (hoodie, beanie and plaid, 16 frames each) stand in for the player's look on stage until a look has its own; DJ Echo's 16-frame set plays behind you. The crowd uses the audience atlas from behind (idle, swaying, one fist, both fists) and the twelve reactions for close-ups. The effects atlas adds spotlights, smoke, flares, confetti and glows, more of them as the venue grows. The rhythm interface atlas provides the notes, holds, the miss mark, the combo and the two meter bars.

**How slice 3 plays (`show.js`, `set-scene.js`).** With a set on the clipboard, a show is the set. With no set, it's the freestyle round as before, so nothing changes until you build one.

- **Before you go on.** Tonight's block on the Underground screen says how many songs you'll play and offers **How you play it**: *Play the whole set*, *Play the opener* or *Simulate it*. The choice is saved for later shows.
- **Each song** is eight bars on the freestyle engine, about 20 to 25 seconds:
  - two verse bars of taps, then a hook call (orange, the song's title);
  - an answer bar where the crowd sings the hook back and throws their hands up (no notes);
  - two more verse bars, busier for high-energy songs, then the hook again;
  - a big green crowd prompt (HANDS UP, MAKE NOISE, JUMP, SAY IT) to close.
  - Hooks count 1.5 and the prompt counts 2.
  - The tempo follows the song's energy (78 to 106 BPM, around your Freestyle tempo).
  - The timing window is your Freestyle window, up to 35% wider for a song you know cold, and 10% to 25% narrower when you're out of stamina.
- **Holds** aren't in yet: the engine is taps only.
- **The meters** run top left, 0 to 100:
  - **Stamina** starts at 35 plus two thirds of your energy. Each song costs about 8, more for misses and hot songs, less with a high Stage rating.
  - **Confidence** starts from 45, plus a fifth of your hype, your last show's grade (S +15 down to D −10) and +10 if rehearsed. Clean songs and long combos raise it; misses lower it.
  - **Crowd energy** starts at 30 plus some of your hype. A song moves it by how well you played it, more for songs they know, plus its energy, your confidence and the prompt.
- **Between songs** a card shows what you hit and how each meter moved, with a line from the room.
- **After the last song**, the freestyle break: *Freestyle* (the plain eight bars; it moves the crowd most) or *Skip it*.
- **The encore**: if crowd energy is 70 or more, they call you back for the song they know best. *Encore* or *Call it a night*. Space or 1 takes the first choice, 2 the second. Escape still walks off stage.
- **The grade**, S to D, with the same hype and respect as today, is made of:
  - your play 35% (songs and freestyle);
  - final crowd energy 30%;
  - Stage, Flow and charisma (Stage and Delivery) 20%;
  - your familiarity, theirs and rehearsal 5% each;
  - a clean encore adds a little.
- **What it takes.** A rehearsed, known set played at about 85% reaches S for a Crowd Commander (an A for a Pen Architect); the same play on an unrehearsed, brand-new set is an A or B. Sloppy play loses the room and drops to D.
- **Play the opener**: you play song one, the rest resolves at your opener's accuracy (adjusted for familiarity, confidence and stamina), and then you get the freestyle choice.
- **Simulate it**: the whole night, freestyle and encore included, resolves from your Stage and Flow. It can't earn an S.
- **The result** feeds the existing show math unchanged (crowd, fee, fans, hype, respect, image). The venue screen remembers the last night played with a set: grade, room, crowd energy, songs and encore.

**How slice 4 plays (`set-scene.js`, `live.js` STAGES).** A show with a set now looks like the room it's in.

- **The room.** Each tier's stage art is the background: the community center, the Underground's own stage, the Velvet Room's club, the Majestic's proscenium, Meridian Hall, the Summit Arena and Victory Field. `STAGES` records where the mic stands in each, the stage floor under it, and how far away the stage is. You stand at the mic at full size at the Underground and the community center, a little over half size at the club and theater, and about a third in the hall and arena.
- **The lights.** Spotlights from the effects atlas sway toward the mic: three at the community center, seven at the arena and stadium. From the club up, smoke drifts across the stage. A gold floor glow sits under you and pulses with the beat.
- **DJ Echo** plays her 16-frame set behind the room's own DJ booth, just to one side of you. Her own controller is cut off at the booth's turntables, so the room's decks are hers. She throws a fist pump when you land the crowd prompt and when the encore starts.
- **The crowd** is the audience atlas from behind, in place of the silhouettes: one row at the Underground, two from the club, three in the arena and stadium. The back rows are smaller and darker. They sway when the room is quiet, put one fist up as it warms, and both when it's hot. They all go up for the hook's answer bar and on a landed prompt.
- **The lane** uses the rhythm pieces:
  - the gold target ring as the hit point;
  - the green tap note;
  - the call-and-response bubbles for the hook;
  - the crowd hand for the prompt.

  A hit burst, a perfect sparkle or the red miss mark pops over the ring with each judgement. In the freestyle break, rhyme notes are orange tap notes.
- **Moments.** A landed prompt fires a starburst at the mic. Every tenth note in a combo fires a lens flare. Confetti falls when the encore starts and on an S or A night.
- **Between songs**, the card shows the crowd's face (from the twelve reactions) in place of yours. They celebrate or shout when the crowd jumped, sing along or clap when it rose, and vibe or laugh when it held. When it dropped they look unimpressed or confused, and bored when you lost them.
- **Reduced motion** keeps the room still: no sway, smoke drift, bursts or confetti.
- **What's not in yet.** The three performer animations wait for opening acts and cyphers (slice 5); you're still your own look on stage. A plain freestyle show, with no set, still plays on the Underground's stage. And `fx-add.webp` is the effects atlas keyed onto black, so it adds light rather than covering what's under it.

### 18E. The underground scene

The early career stops being one show on repeat. The Underground offers different nights through the month, each with its own reward:

| Activity | Main reward | Notes |
|---|---|---|
| Open mic | Experience: song familiarity and confidence | Cheap, low stakes, small crowd. MC Showtime hosts |
| Rap battle | Street credibility (respect) | The existing battles, now on the calendar of nights |
| Local showcase | Industry exposure | A promoter or A&R may be in the room |
| Cypher | Relationships and skill | DJ Echo's beat. You trade verses with NPC artists: relationships with them change, and a good night nudges Freestyle practice |
| Release party | Local fan growth | Only after a release, at the Underground: the new songs gain crowd familiarity fast |
| Talent competition | Career opportunities | A prize: a support slot, studio time, a radio add |
| Industry showcase | Label and management interest | The existing label showcases, plus managers in the audience |

Every visit changes: who's there (NPC artists, a rival, a label head, a journalist), how hard the competition is, what this crowd likes this month (lyrical, party, street, the current trend) and an occasional surprise (18F). The music event atlas illustrates the six main nights.

**How slice 5 plays (`nights.js`).** Until you outgrow it (tier 3 and up), the Underground has a night every week, on top of the shows.

- **The board.** The ticket office shows this month's four nights, one per week, each with its event illustration, reward, crowd and who's in the room. Every month has an open mic and a cypher, plus two of the local showcase, rap battle, talent competition and industry showcase, in a seeded order that's the same every time you look. A release in the last month with no party yet turns this week's night into its release party. The Outside tab names this week's night.
- **Each visit changes:**
  - who's in the room: two acts (three in a cypher), label execs (two at a local showcase, three at the industry night, sometimes one otherwise), sometimes your rival or a journalist;
  - the competition: an easy room, a tough room or stacked (the open mic is never stacked; talent and industry nights lean harder);
  - the crowd's taste this month: lyrical, party, street or the trend. Your Wordplay, Delivery, Freestyle or Hitmaking rating against that taste moves the night's performance up to 6 points either way.
- **Playing one** costs 1 action and 15 energy, once a week. It's a freestyle round at the Underground; the round's own hype and respect don't apply, only the night's reward. Walking out before your turn spends the action and Reggie notices.
- **The rewards** scale with the grade:
  - **Open mic** (MC Showtime): your set's songs, or your two latest, gain 8 familiarity on a C or better; your next show starts with up to +10 confidence (−3 on a D); a few fans; Showtime's trust.
  - **Cypher** (DJ Echo): the acts in the circle like you more (or less); on a C or better, a point of Freestyle practice. Each point widens every freestyle round's timing window a little, up to 10, and a point fades every two months you don't keep it up. A small confidence boost and respect.
  - **Rap battle**: a house battler whose level is set by the competition. Win for 3 to 5 respect and 3 hype; lose and it costs 1 respect. With a rival battle on the table, the night is that battle instead.
  - **Local showcase / industry showcase**: every label in the room gains interest (up to +6, or +8 at the industry night) or loses 2 on a poor night; an A or S gets Marcus Vega's number. With a label's invite open, the industry night is that label's showcase.
  - **Release party**: the new songs get +20 crowd familiarity for three months, with fans and hype by the grade.
  - **Talent competition**: an A or better that beats the field wins the month's prize: a support slot (your next show wins a quarter more fans), $600 studio time or a radio add (+8 hype, 300 fans).
- **The result** card shows the event art, the grade, what the crowd wanted and each reward. The board then shows the night as played, with its grade.
- **What's not in yet.** The nights don't have their own stage scenes (they use the Underground's freestyle stage), and the performer animations still wait. Surprises at shows are slice 6.

### 18F. Things that happen at shows

Shows don't always go to plan. One event at most per show, more likely at bigger shows and on tour. Each has a picture (the situations atlas) and links to the systems that already exist.

**Good:** a surprise celebrity guest (a collaborator or a friendly NPC artist joins you: relationship and hype); a viral freestyle (press and feed); the audience sings the whole chorus (crowd familiarity proved: the song gets a streaming bump); an influential executive in the crowd (label interest, Naomi or a label head); an unreleased song becomes a fan favourite (release it next and it starts warm); unexpected demand for an encore; a last-minute headline slot when the headliner drops out; an unexpected instrumental switch the DJ throws at you (a freestyle test: great if you pass it).

**Bad:** the microphone fails (a quick choice: freestyle a cappella, wait, or keep going); low ticket sales (the promoter is unhappy and the fee shrinks); the crowd boos (confidence and respect); the support act cancels; the promoter disputes the payment (Curtis's existing risks, now also for others); vocal exhaustion (stamina: cancel, push through and risk the voice, or cut the set short); a rival makes controversial comments, or shows up (beef intensity, press, and a chance to answer from the stage).

Events go to the press (`media.js`), relationships (`industry.js`), beef (`rivals.js`), the feed and the month report.

**How slice 6 plays (`incidents.js`).** A show can now go off script. Each show rolls once when it starts: about one night in four at the Underground, a little more in each bigger room, up to 43% in a stadium, and more on tour once tours exist. At most one thing happens, chosen from the events that fit your career that night (no rival, no rival in the crowd). Each event has its picture: a situations panel, or a crowd face for the booing.

- **Before you walk on**, a card with the night's news:
  - **The headliner dropped out.** Take their slot and the room starts warmer but you start more nervous; you get half the fee again and half as many fans again. Or keep your slot.
  - **Half the room is empty** (from the Underground up). The crowd starts cold, 40% of the fee goes, and the booker trusts you a little less.
  - **The opener cancelled** (from the club up, set shows only). Play longer (stamina for a warmer room and a few more fans) or start cold.
- **Between songs** (set shows only), after the opener, the night stops for a card with a choice. The meters move at once:
  - **A surprise guest**: a friend from the rivals screen or an act from the cyphers who likes you. Bring them up for a big crowd jump, hype, and a stronger friendship.
  - **They know every word**: the crowd sings a song they know. If it's out, it gets a streaming bump; if not, it gets easier to perform.
  - **They want more**: you get an encore whatever the crowd meter says.
  - **Echo flips the beat**: freestyle over a beat you've never heard, a real freestyle round. Hit 70% for +12 crowd, hype and a viral clip; miss and the crowd drops.
  - **The mic dies**: go a cappella (a Freestyle test: pass for crowd, respect and press; fail and nobody hears you), wait for a fix (the crowd drifts, you catch your breath), or keep going on a crackling spare.
  - **Boos from the back** (when hype is under 60): call them out (a charisma test, for respect either way) or push on (confidence and a point of respect).
  - **Your voice is going** (when energy is under 70): push through (stamina now, a 40% chance of a strained voice that costs 25 energy), cut the set to one more song, or end the show there.
  - **A rival in the crowd**: answer from the stage (the beef heats up, a story in the rivals news and the press, hype if it lands) or ignore them.
- **After the show**, in the report, if the night earned it:
  - **Your freestyle went viral** (the freestyle hit 75% or better): hype, fans and a viral story.
  - **An executive was watching**: that label's interest moves with your grade (+8 on S or A, +4 on B, −3 below).
  - **A new fan favourite** (B or better, with an unreleased song in the set): release it and it starts with 15% more discovery.
  - **The promoter won't pay**: take half the fee, or push for all of it (a Business call: win every dollar and the booker's respect, or lose it all and their trust).
  - **A rival talks**: answer them (beef, rivals news and press) or let it slide (some people take their word for it).
- **Simulated nights** take the first option of anything that happens between songs.
- **Everything is logged** in the month's log ("At the show: …"). Press stories come out through `media.js` with the year's usual delay, and beef goes through `rivals.js`.
- **What's not in yet.** Tours, which roll more events, are slices 7 and 8. Nights at the Underground (slice 5) have no events of their own.

### 18G. Booking

Offers arrive by phone, page, text or email, as the era allows, and sit in open business (17H) until you answer:
- **Opening** for a more popular artist: their crowd, a short set, a small fee. The best way to grow early.
- **Support on a tour**: weeks on the road under someone else's name (18H).
- **Co-headlining** with an established collaborator: a shared bill and shared money.
- **Headlining** your own concert: the whole door, the whole risk.
- **Private and corporate appearances**: good money, no credibility, and some respect lost if you do too many.
- **The hometown show**: a special night in your scene's city, once a year at most, with a loyalty and hype boost.

**Who invites you** follows relationships. An artist you're beefing with doesn't put you on their tour; a labelmate does. A label head who likes you adds you to a label tour. Reggie's opinion moves Vega's, and Vega's moves Curtis's. A burned promoter means fewer offers, never none: another promoter, a manager or booking yourself in a smaller room always remains.

Era posters (six templates) advertise your shows: on the venue wall, in the feed and in the month report.

**How slice 7 plays (`booking.js`).** Shows are no longer only the room you draw on your own. Every month, offers arrive by voicemail, page, text, email or DM, depending on the year. They wait in the ticket office and on the phone's invites tab (which counts them on the phone's badge) for two weeks or until the date, whichever comes first.

- **The six kinds:**
  - **Opening slot**: a bigger artist's crowd (up to whatever room the promoter can fill), a small fee (about $50 plus 40¢ a head), and 60% of the usual fans per head. Because the crowd is far bigger than your own, it's the fastest way to grow early.
  - **Tour support**: three opening dates on consecutive weeks. Weeks on the road with travel and settlements are slice 8.
  - **Co-headline**: your crowd plus most of a friend's, and half the usual fee.
  - **Your own concert**: the next room up. You keep the door (attendance × the tier's ticket price) and pay the hire (35% of a full house). Attendance is your draw, lifted by hype, and nobody knows it until the night. An empty room loses money, and the loss isn't cut by a manager or a 360 deal.
  - **Private booking**: good money, no new fans, and after the second in twelve months, −2 respect each time.
  - **Hometown show**: once a year at most, in your scene's city. A bigger crowd, +6 loyalty and +6 hype.
- **Who calls:**
  - **Reggie**, while you draw under 400: openers for touring acts at the Underground, or a private party.
  - **Marcus Vega**, once you've met him or draw 120: openers, concerts and private bookings at the club and the theater, up to 3,000 people.
  - **Curtis Walker**, from a draw of 800: tour support, concerts and openers up to arena size. His money isn't always on time: by his integrity, the fee can come "next month" through his existing late-pay rule.
  - **Your label head**, if you're signed and they trust you: a spot on a label tour.
  - **Artists who like you**: a co-headline.
  - **You**, if nobody else calls: you can always book yourself a night in tonight's room.
- **How relationships shape it.** A promoter offers more the more they trust you. Reggie's trust carries into Vega's standing, and Vega's into Curtis's. A promoter you burned (trust under 30, or real resentment) stays quiet, and so does any artist at war with you (intensity 50 or more). Declining a promoter costs a little of their respect.
- **Playing a date.** You can't book two shows in one week. A booked date costs the usual show action and energy. In its week, it's the first choice in the venue panel and on its card in the ticket office. It plays in the date's room, set or freestyle as usual, and can still roll a show event (slice 6). The report shows the date's poster, the crowd, the money and the fans, and how it went with the headliner. The promoter or label head remembers a good or flat night.
- **Missing a date.** Miss it or walk off it, and the booker loses trust and gains resentment, the headliner cools on you, and you lose 2 respect.
- **Posters.** Each booking has the era's poster from `posters.webp`: the photocopy eighties, nineties brick, 2000s gloss, 2010s neon, minimal, then black and gold. The bill is printed into the template's own bands: the headliner, who's with them, and the room.
- **What's not in yet.** Tours (routing, cities, transport, settlements) are slice 8. Posters show only on the booking cards and the report, not yet in the feed or the month report. Booked dates are logged, though, so they appear in the month's log.

### 18H. Touring (`tour.js`)

A new source of money and a career milestone.

**Tour types**, unlocked by draw and stature: a local mini-tour (3 to 5 dates nearby), a regional tour, a national tour, an international tour, a world tour, an album promotion tour (after an album, sells it), and an anniversary tour (years after a classic album: veterans' money).

**Planning** on one tour screen:
- **Cities and venues**: from the destination atlas (New York, Los Angeles, Atlanta, Chicago, Houston, London, Paris, Tokyo; more cities can share pictures). Each city has its own ticket demand, from your fans there, the region's taste and your songs' streams.
- **Ticket prices**: higher prices, fewer tickets and more empty seats; the demand meter by region shows the trade-off.
- **Support acts and crew**: hire an opener (an NPC artist: relationships and their fans), a DJ, a tour manager, security and a sound engineer from the staff. Each costs money and changes risk: no tour manager, more things go wrong.
- **Transport and accommodation**: van, tour bus or flights; cheap motels or good hotels. Better costs more and saves stamina.
- **Rehearsals and rest days**: rehearsals before the first date raise preparation; rest days between dates restore stamina and protect the voice.
- **Merchandise**: order stock before you go; the merch booth sells per show, with the merch report after.

**On the road.** A tour runs for a number of weeks. Each tour week you play one featured date yourself and the others resolve from your recent grades, preparation and stamina. You can still write on the bus (the tour bus interior), but you can't record or release at home. Each night ends with a settlement: tickets, merch, costs and the promoter's share. The tour's results go to the month report and the press.

**Scenes**: the tour bus interior, the luxury dressing room at big venues, and the touring icon atlas for costs and logistics.

**How slice 8 plays (`tour.js`).** Under the venue's tonight block there is now **Plan a tour**. The planner has five tabs, and each opens once you draw enough people: a **local mini-tour** (a draw of 120, three to five dates within 1,000 km), a **regional tour** (400, four to eight dates within 2,500 km), a **national tour** (1,500, six to twelve dates across North America), an **international tour** (4,000, six to twelve dates in North America and Europe) and a **world tour** (12,000, eight to sixteen dates, Asia included). Seventeen cities are on the map, each with its region, its taste in styles, and art from the destinations sheet (the eight painted cities; the rest borrow the nearest look).

Picking a type fills a route from your home city. Each city row shows the room it would get, the ticket price, how many people want in and a demand meter: demand comes from the share of your fans who live there (most at home, fewer in the region, fewer again across the country and overseas, plus the fans earlier tours won in that city), how well your styles fit its taste and the year's ticket prices. The room is the biggest one demand can nearly fill. Rows move up and down or come off, cities can be added from a list, and **Shortest route** reorders them by nearest neighbour.

- **Ticket prices**: cheap, fair, high or premium (0.75× to 1.8× the era's ticket). Higher prices sell fewer tickets, so the meter and the sold count move together; the right price depends on how much demand is spare.
- **Transport**: a van is cheap but tiring and can't do legs over 1,500 km, the tour bus costs more and rests you on the way, flights cost the most and are the only way across an ocean. A leg the van or bus can't cover flies.
- **Lodging**: cheap motels cost stamina, good hotels give some back.
- **The summary** shows dates and weeks, tickets, gross, the promoters' 25%, travel, lodging, net and your lowest stamina on the road. Every date settles the same way: tickets times price, minus the promoter, minus that leg's travel and that night's room. A long drive to a small club can lose money, and the row shows it.

**Hit the road** needs the draw, the minimum number of dates and a quarter of the travel and lodging in cash; it won't overlap a booked show. The tour starts next week and plays three dates a week. While you're on the road you can't record, release, mix, rehearse or play at home: the studio, the Mic and the nights board say so.

**On the road**, the planner becomes the tour: the bus interior (the dressing room once the rooms are big), your stamina, **Play** for this week's featured date (the biggest gross of the week) and tables for this week, the settlements so far and the dates still to come. The featured date is a full show in that city's room, events included (tours raise the chance of one), and its settlement is the night's fee. When it ends, the week's other dates resolve from how you've been playing and how tired you are, and the dialog lists each settlement and the stamina left. Skip the week and all three dates are phoned in from your form. Every date drains stamina (more on long legs, less on a bus or in a hotel); a week off the stage between tour weeks gives 25 back. Low stamina means worse grades.

When the last date is done, the tour is summed up: dates, tickets, net, fans won, sell-outs and the best night, kept in the planner as **Last tour**, written up in the press (a loss gets the business pages) and saved so the next tour knows which cities you've won. Your energy comes home no higher than your stamina.

Support acts and crew, rehearsals, rest days, merch, and album and anniversary tours came in slice 9 (below). Writing on the bus has no scene of its own. The end-of-tour summary pops up only if you play the last date yourself; otherwise it waits in the planner.

**How slice 9 plays (`tour.js`, part two).** The planner gains a crew, an opener, rehearsals, rest days, merch and two more tabs.

- **Crew**, each paid per date and growing with the years: a **DJ** ($120) and a **sound engineer** ($180) each make the dates you don't play go a little better; a **tour manager** ($250) cuts the chance that something goes wrong on a date from one in five to about one in seventeen; **security** ($150) stops trouble in the crowd and merch walking off the table; the sound engineer also stops a late load-in with no soundcheck. At the date you play yourself, the crew keeps some show events away: no dead mics or wrong instrumental with a sound engineer, no promoter dispute with a tour manager, no rival backstage with security.
- **What goes wrong** without them: gear left at the last venue (rentals), a breakdown on the road (never when you fly), a late load-in (a worse night), damage the venue bills you for, or half the night's merch stolen. Each is in the night's settlement.
- **The opener**: an artist from the cast, no bigger than you and not at war with you. Their fans add up to 25% to every city's demand, for a fee a date. The tour moves the friendship: a good run brings you closer (+5), a bad one costs a little.
- **Rehearsals**: none to three days in a hired room before the first date. The set comes easier (familiarity), the first week's show counts as prepared, and the dates you don't play go slightly better, most in the first week.
- **Rest days**: the moon button on a city puts a day off after it. One more night's lodging, 10 stamina back, and the next date can't bring vocal exhaustion.
- **Merch**: a few boxes, a van load or everything (8%, 16% or 30% of the tickets you expect), bought before you go. The table sells to a share of each night's crowd, more after a good night (and more on an album tour); the venue keeps 20%. The planner shows the stock, its cost and what it should sell; the road view shows what's left, and the tour's end gives the merch report, boxes left over included.
- **Album tour**: opens for a year after an album, from a draw of 400. More people want in (×1.2), and every date sells the album: its tracks gain streams with each crowd. **Anniversary tour**: opens ten years after a classic (critics 75 or more). The people who grew up on it come back (×1.3) and mind a high ticket price less; the tour is worth a little respect.

Rehearsals and merch are paid up front, and the float to launch covers them along with a quarter of travel, lodging and crew. The summary adds crew, merch, rehearsals and how often things will go wrong; each settlement adds crew, merch sold and any mishap; the net counts everything. A date you don't play never grades better than an A, however good the crew. The venue now notices a finished tour without opening the planner.

Not in yet: writing on the bus has no scene of its own, and the crew are roles, not named staff with their own careers.

### 18I. Festivals

Six fictional annual festivals, each in its month on the calendar, with lineups announced in advance:

| Festival | Identity | Month |
|---|---|---|
| Summer Frequency | The major summer showcase | July |
| The Culture Fest | Hip-hop heritage, veterans and legends | September |
| Block Legends | Grassroots, underground and lyrical | May |
| Global Rhythm | The prestigious international festival | August |
| Mic Takeover | Competitive rap, battles and emerging artists | March |
| City Sound Festival | The metropolitan festival in your scene's city | October |

**Placement grows with your career**: the emerging artist stage, early main stage, featured performer, co-headliner and finally headliner. An invitation depends on draw, respect (Block Legends and The Culture Fest care about it more than fans), relationships with the organisers and recent buzz. A festival set is shorter but in front of a huge crowd of people who don't all know you: crowd familiarity matters most here.

**Scenes**: the outdoor summer stage, the international headline stage at night, and the backstage artist compound, where other artists, executives and press meet (a chance for network events).

**How slice 10 plays (`festivals.js`).** The six festivals run every year in their months: Mic Takeover in March, Block Legends in May, Summer Frequency in July, Global Rhythm in August, The Culture Fest in September and the City Sound Festival in October (named for your scene's city, "Chicago City Sound"). Each takes the third week of its month.

**Lineups** come out two months ahead, in the ticket office under the booking offers, with the festival's logo, the month, how the organisers feel about you (0–100, starting at 50) and the top of the bill: the cast's biggest names (veterans at The Culture Fest, the most respected at Block Legends, the newest at Mic Takeover) and the venue's own acts. If they want you, your name is on it in your place, with the crowd, the fee and how many songs you get, and the phone's badge counts the invitation.

**Placement** is the emerging artist stage (1,500 people, 3 songs), the early main stage (6,000, 4), a featured slot (15,000, 5), co-headliner (35,000, 6) or headliner (60,000, 8), scaled by the festival's size (Block Legends is under half of Summer Frequency; Global Rhythm is bigger still) and fees by the year's prices. The organisers score how many people you draw, your respect, your hype and how they feel about you. Summer Frequency and Global Rhythm look mostly at draw; Block Legends and The Culture Fest mostly at respect; Global Rhythm sets the highest bar; Mic Takeover never goes above a featured slot and counts battle wins; The Culture Fest gives ten-year careers a lift; City Sound is the easiest to get.

**Saying yes** puts the weekend on the calendar and holds it: booking offers and tours can't take that week, and a festival can't be accepted over a booked show or a tour. Saying no, or letting it lapse, costs a little with the organisers; agreeing and not showing up costs a lot (−15).

**The set**: on the weekend, tonight's block at the venue has **Play** for the festival. It needs a set, and takes only the first few songs. The stage is the summer stage at sunset on the way up and the international headline stage at night from a featured slot. The crowd doesn't all know you: the songs they know (live.js crowd numbers) move where the crowd meter starts and how many of the field become fans, from a quarter to three quarters of the usual. Events can happen as at any show. After the set: the grade, how the organisers took it (+8 for a great set, −5 for a bad one), respect at Block Legends and The Culture Fest, hype by your place on the bill, a line on whether they knew the words, the press (Flashline, Culture Wire for the heritage festivals, the Spotlight for co-headline and headline slots, and a flop story for a bad set), and the log. A festival isn't one of the rooms on the venue ladder: it doesn't count as playing Meridian Hall, and Vega doesn't take credit.

**The artist compound** comes next: spend the evening with an artist from the bill (if you aren't at war with them; +6 friendship), an executive or promoter (trust and respect, and they know you now), or the press tent (hype). Or head home early.

Not in yet: festival badges, the era rules for festivals and the live career on the profile (slice 11).

### 18J. Eras

The same career should feel different starting in 1984 and in 2024:

| Era | Live culture |
|---|---|
| 1984–1989 | Community centers, block parties and DJ showcases. Tours are rare and small; flyers by hand |
| 1990–1999 | Hip-hop clubs, theaters and radio-sponsored concerts. The radio station's show is the big date |
| 2000–2009 | Major tours, arena concerts and mixtape showcases. Merch and DVDs |
| 2010–2015 | Social media promotion and the first big festivals. A viral clip from a show travels |
| 2016–2020 | Streaming-driven tours: ticket demand follows streams by city. Viral moments matter more |
| 2021 onward | Short-form clips, elaborate stage production and global festivals. Production costs rise |

Era rules change which venues and tour types exist, how bookings arrive, how much merch earns, how far a show moment travels, and which poster template is used.

### 18K. Achievements

Sixteen badges in four tiers, shown on the profile and with a moment in the month report when earned:
- **Bronze**: first live performance, first freestyle victory, first sold-out show, Underground regular.
- **Silver**: local favourite, first headline show, crowd favourite, perfect performance.
- **Gold**: first regional tour, first national tour, international touring artist, arena headliner.
- **Platinum**: festival headliner, stadium superstar, legendary concert, Underground hall of fame.

**How slice 11 plays (`livecareer.js`).** The years now shape the live career, and the live career has its own shelf and its own page on the profile.

- **Era rules.** Six live eras, each with the stage culture of its years:
  - **1984–1989**: local, regional, album and anniversary tours only; no room bigger than a theater; merch sells at half; a viral moment is worth little.
  - **1990s**: national and international tours open; arenas, no stadiums.
  - **2000s**: every tour and every room; merch is at its best (×1.3).
  - **2010–2015**: the baseline.
  - **2016–2020**: streams count twice in ticket demand, and a viral clip half as much again; production costs a little more.
  - **2021 on**: viral moments count most (×1.8), and production costs a quarter more.

  A tour type the era doesn't allow is locked, with the year it starts. A viral freestyle wins fans by the era. Festivals start in their years (Block Legends 1984, City Sound 1986, Mic Takeover 1992, Summer Frequency 1998, The Culture Fest 2004, Global Rhythm 2010), and their crowds grow with the era, from half today's size in the eighties to a fifth more now.
- **Live badges.** Sixteen, from `live/badges.webp`, a tier a row:
  - **Bronze**: first show; first freestyle win (a battle night or a rival battle); first sold-out show (a room at capacity, or a tour date); ten Underground nights.
  - **Silver**: a hometown show or your City Sound set; your own concert or tour; an encore; an S.
  - **Gold**: a regional, national and international tour finished; an arena played.
  - **Platinum**: a festival headline set; a stadium; an S in an arena, a stadium or at the top of a festival bill; and fifty Underground nights with respect 60.

  Each comes once, with its month, and is announced with a toast. It also has a moment in the month report, with the badge. The shelf is on the plaques wall, under the achievements, and is greyed out until earned. The Career tab's link counts new badges.
- **Live career.** A block on the Career tab: shows, best grade, biggest crowd, sold-out rooms, Underground nights, tours, tickets and net, festivals and badges. Below it: the rooms you've played, your best tour, the highest you've been on a festival bill, and what the stage is like in these years.

### 18L. What must be possible

The journeys (slice 12) check each of these:
- A pen-first artist with poor stage skills who becomes a great live act through practice and preparation.
- A famous artist who bombs a big show, and recovers.
- Growing from open mics to a headline night at the Underground through the scene alone, without a label.
- A full tour, from planning to settlement, that makes money, and one that loses it.
- A beef that costs a tour slot, and another route to the same stage.
- Climbing a festival from the emerging stage to headliner over a career.
- A show event that becomes press, a relationship change or a beef move.
- The same first years feeling clearly different in 1984 and in 2024.

**How slice 12 plays (`scripts/live-scenarios.mjs`, `scripts/live-journeys.mjs`).** The eight careers above are played through the game's own engine: the same calls the screens make for nights, shows, rehearsals, bookings, tours, festivals and show events. They run in two places:
- **In node**: as unit tests in `live77.test.js`.
- **In the browser**: with `npm run live-journeys`, on a real save made through the creation screens, then reloaded, so the screens can be checked to show the result: the venue, the ticket office, the Career tab's live career and the live badges. Add `J=n` for one journey, `MOBILE=1` for a phone and `SHOTS=dir` for screenshots.

What the journeys measured (the balance pass):

| Journey | Result |
|---|---|
| Pen-first artist | Starts at C (0.45). Three months of nights, rehearsals and a show every other week take the set to B (0.67), with the songs fully rehearsed. |
| Famous artist bombs | A D in front of 9,000 costs 8 hype and 8 respect, and is in the press. The next show starts less confident; four A shows later the hype is back past where it was, and the comeback is news too. |
| Open mics to an Underground headline | 4 to 6 months of weekly nights in 30 of 30 seeds, playing to 245–300 people, with no label. |
| Tours | A regional tour at 90,000 fans with a little merch and a sound engineer made $149,000 in the 2010s ($41,000 in the 1990s). An overreaching one (12,000 fans, premium tickets, hotels, full crew, every box of merch) lost $9,000–23,000, and the plan's estimate warned about it. |
| Beef | Calling a headliner out until the beef runs hot ends their opening-slot offers. Vega's dates, or a tour, still reach the same room. |
| Festival climb | Summer Frequency, from the early main stage at 16,000 fans to the headline slot at about 250,000, in six summers, never dropping after a good set. |
| Show events | A call-out moves the beef and makes the city news. An executive in the crowd raises the label's interest. A viral freestyle wins fans. Six press stories in all. |
| 1984 against 2024 | Four tour types against seven. The same draw plays a theater in 1986 and an arena in 2026; two festivals against six; a viral moment is worth six times as much. Offers arrive by phone call against DM, on different posters and in different words. |

The fixes they led to:
- **A bombed set costs hype.** The live show had borrowed the freestyle booth's grade table, where a D is a meme worth +10 hype. On stage a D is now −8 hype (`show.js`, `LIVE_D_HYPE`).
- **A big flop is news, and so is the comeback.** A set graded D in front of 1,500 or more makes Flashline (and The Spotlight above 100,000 fans). An A or S in a big room after it makes "bounces back" (`media.js` showFlop and comeback).
- **Reggie gives you your own night.** Once your draw reaches 180 and you still play the Underground, Reggie offers a headline night there most months. Before, it only came as a self-booking, when nobody else called, and one career in ten outgrew the room without ever headlining it.
- **Festival goodwill counts for less.** How the organisers feel about you now moves your score half as much (0.2 a point from 50, not 0.4). Four good sets had been worth a whole step up the bill, and Summer Frequency's headline slot came at 160,000 fans.
- **Played festivals stay on the record.** Editions older than two years were dropped, the ones you played included, so the live career forgot them. Played ones now stay (without their lineups).

The balance simulation is unchanged: none of these touch its path.

### 18M. Build slices

1. **Built.** **Venues and the Underground.** `live.js` with the seven tiers, the Underground's four rooms, Reggie, DJ Echo, Vega and MC Showtime in `industry.js`, the staff faces, and the caps moved onto tiers with the balance unchanged.
2. **Built.** **Setlists.** The catalogue's live numbers (song familiarity, crowd familiarity, energy), the clipboard with reordering and the energy line, and the Rehearse action.
3. **Built.** **The show.** The song sequences on the freestyle engine, the freestyle break and encore, stamina, confidence and crowd energy, the new grade, and quick play.
4. **Built.** **The stage.** The venue backgrounds in the Phaser stage, the performer and DJ animations, the audience and its reactions, the effects and the rhythm interface pieces.
5. **Built.** **The underground scene.** The seven nights with their rewards, changing attendance, competition and taste, and the event illustrations.
6. **Built.** **Things that happen at shows.** The good and bad events, their choices, and the links to press, relationships and beef.
7. **Built.** **Booking.** The six kinds of offer, invitations shaped by relationships, Vega and Curtis on the ladder, and era posters.
8. **Touring, part one.** **Built.** Tour types, cities and their demand, ticket prices, routing, transport and accommodation, and weeks on the road with settlements.
9. **Touring, part two.** **Built.** Support acts and crew, rehearsals and rest days, merchandise, and the album and anniversary tours.
10. **Festivals.** **Built.** The six festivals on the calendar, lineups, placement from the emerging stage to headliner, and the compound.
11. **Eras and achievements.** **Built.** The era rules of 18J, the sixteen badges, and the live career on the profile.
12. **Journeys.** **Built.** The 18L scenarios as browser checks, a balance pass with the simulation, and fixes.

## Open questions

- **Turn length**: decided: weekly turns with monthly money and reports (section 16K).
- **Real names**: influences use real artists today. Should rivals, labels, radio hosts and awards stay fictional? (Recommended: yes.)
- **Tone**: how far should heat and street events go? Keeping consequences in the music and business is the safer default.
- **Saves**: one active career, or one per saved artist?
- **Replaying**: can a retired artist start a new career with their grown ratings?
- **Mateo Reyes**: the phase 7 brief lists him as your manager, but Julian Hale already manages independents. Options: a second manager to choose between (cheaper, street-level, less pull), Julian's replacement, or a different role (road manager, or a host at The Spotlight).
- **The Wave and Wave 97.1**: the social network shares a word with Danny Vance's radio station. Keep both, or rename one?
- **Outlet logos**: the new sheet has eight names. Proposed mapping:
  - The Frequency → The National Frequency
  - Concrete Press → The Vinyl Room's rival street paper, or a rename of The Vinyl Room
  - Versewire → Culture Wire
  - Streettape → a mixtape site from 2004
  - Soundwave → the streaming service
  - Pulse → Pulse 104, Dana Ruiz's station
  - Backstage → The Spotlight
  - City FM → Wave 97.1, which would also settle the clash with The Wave above

  Which renames are wanted?
- **Weeks in a month**: 16K uses four weeks a month (48 a year), so every month ends on a week and the monthly code is unchanged. Real calendar weeks (52 a year, some months with five) would match the dates exactly but complicate every monthly system.
- **Victoria and Victor Sterling** (phase 7.6): two Sterlings at one label. Built as proposed in slice 3: Victoria is CEO and runs the meetings, and Victor stays chairman, rarely seen. His retirement can be one of the power changes in 17I. Or Victoria replaces him outright.
- **Mack Ellis and Foundation Records**: built as proposed in slice 3: Mack runs his own, smaller label about ownership, **Freehold Records** (a working name, easy to change), while Foundation stays about lyricism. Or Mack takes over Foundation and Marcus becomes his A&R.
- **Three Crowns**: Iron Crown Records, Bishop's Concrete Crown Records and Curtis "Crown" Walker. Proposed: keep them. Short names stay distinct ("Iron Crown", "Concrete Crown"), and the text calls the promoter "Curtis Walker", keeping "Crown" for people who know him. Or rename one.
- **Two Rays**: Ray Voss shares a first name with Ray Booker, the Off the Record host. Proposed: the game calls the manager "Voss". This also settles Mateo Reyes: Voss becomes the manager Mateo was meant to be, and Mateo stays a street-level contact.
- **Real people**: the brief describes two characters as inspired by real executives. The game and the docs keep them as fictional archetypes, built from their role and personality with no real biography, names or events.
- **Tone of intimidation**: Titan's pressure and "protection" stay in the business: money, access, press and contracts. No threats of violence.
- **Heat Check**: the working name for the charts screen, because "Rap Radar" is a real outlet.
- **Marcus Vega** (phase 7.7): a second Marcus beside Marcus Reid, and a second concert promoter beside Curtis Walker. Proposed: keep both and split the ladder: Vega books clubs and theaters, pays on time and takes a cut of the door; Curtis keeps the arenas, the tours and the risk. The text calls him "Vega". Or rename him.
- **Festival names**: the brief names Summer Heat, Concrete Kings, Southern Sound, WaveFest, Global Mic and Legacy Live; the logo sheet has Summer Frequency, The Culture Fest, Block Legends, Global Rhythm, Mic Takeover and City Sound Festival. Proposed: the logo names, since the art exists, with the brief's identities mapped onto them (18I). Southern Sound has no logo: it can become a seventh festival later, or City Sound Festival can move to the South. "Concrete Kings" would also have been a third Concrete beside Concrete Crown and Concrete Press.
- **Three Frequencies**: Summer Frequency, The National Frequency and Business Frequency. Proposed: keep them, the context tells them apart. Or rename the festival.
- **The Underground's size**: the brief puts it at 150–300; the game lets it hold 400 today. Proposed: 300, with the balance pass checking early careers, and the nightclub tier reachable without a manager once you draw more.
- **The performers**: the three performer animations (hoodie, beanie, plaid) aren't the player's chosen look. Proposed: use the closest of the three on stage until each look has its own animation, or keep the existing artist sprite and use the three for NPC artists (openers, cypher, competitions).
- **The alternate audience atlas**: listed in the brief, but not among the sheets received. The audience works with the one atlas and the reactions until it arrives.
- **Show length**: playing every song of a ten-song set is long. Proposed: quick play with three levels (18D), and tour dates mostly resolved.
- **Phase 7.6 slice 11** (journeys and balance for industry politics) isn't built yet. Proposed: build it before phase 7.7 slice 1, so the live systems start from a checked base.
