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

The world ages with the player: a 1994 start reaches the streaming era by 2014, and the rules shift under you. Adapting (Versatility) becomes a skill.

---

## 9. Turns, growth and ageing

**Turn**: one month. Each month the player picks up to 3 actions, limited by energy. Most months are one click, with a "skip to next event" button so a 20-year career stays quick.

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

1. **Core loop**: monthly turns; actions are write, record, release, perform, rest; state is fans, hype, respect, cash, energy; recipes drive song quality; retire and get a Legacy score. Plus the balance simulation tests.
2. **Labels and contracts**: scouting, offers, negotiation, life on a label, and the independent path. Planned in detail in section 5.
3. **Media**: radio freestyles and interviews. *First slice built: five outlets, six hosts, attribute-checked answers, a media image and on-air freestyles (section 6).*
4. **Rivals and beef**: a fixed cast with personalities, relationships, rival reactions, diss tracks, battles and a living industry. Planned in detail in section 7.
5. **Background, era rules, growth and ageing**.
6. **End card and Hall of fame**.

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

## Open questions

- **Turn length**: monthly (more control, more clicks) or quarterly (faster careers)?
- **Real names**: influences use real artists today. Should rivals, labels, radio hosts and awards stay fictional? (Recommended: yes.)
- **Tone**: how far should heat and street events go? Keeping consequences in the music and business is the safer default.
- **Saves**: one active career, or one per saved artist?
- **Replaying**: can a retired artist start a new career with their grown ratings?
