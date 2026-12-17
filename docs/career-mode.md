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

## 5. Contracts and labels

Contracts are where the business side becomes a game. Every deal is a set of terms the player can read and negotiate:

| Term | Range | Why it matters |
|---|---|---|
| Advance | $5K – $5M | Cash now, but it's a loan against your royalties |
| Royalty rate | 12–25% (major), 30–50% (indie label) | Your share after recoupment |
| Projects owed | 1–5 albums | How long you're locked in |
| Masters | Label / shared / reverts after N years / yours | Big Wealth and Longevity effect |
| Marketing budget | $ per release | Boosts reach |
| Creative control | Low / medium / high | Low control: the label can force singles or shelve albums |
| 360 cut | 0–30% of touring and merch | Takes from your show income |

**Recoupment** is the trap that makes it interesting: your royalties first repay the advance, recording costs and part of marketing. A big advance can mean years of earning nothing on streams.

**Offers** appear when you cross thresholds: hype ≥ 60 and fans ≥ 50K for indie labels; fans ≥ 500K or a breakout hit for majors; respect ≥ 70 opens "artist-friendly" deals. Competing offers give leverage.

**Negotiation**: the player can counter on one term per round. Success chance = 0.3 + 0.5 × skill(business) + leverage (hype, competing offers). Each failed counter risks the offer being pulled. High Business IQ is the difference between a predatory deal and a good one.

**Label behaviour**: a label can drop you after two underperforming releases, shelve an album under low creative control, or push you to the front under a big marketing budget.

### Going independent

- You keep 80–90% of revenue (a distributor takes the rest) and own your masters.
- You pay for recording and marketing yourself.
- Reach multiplier depends on era (section 8): very low in the 1980s–90s, workable in the 2010s, near-parity in the 2020s.
- Business IQ scales marketing efficiency.
- Leaving a label: wait out the term, buy out the contract, or get dropped. Masters only come with you if the contract says so.

A strong mid-to-late career arc is "sign young for reach, go independent once you have the fans and the business sense."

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

Slices 1 to 4 are built. Retirements, signings and alliances among rivals wait for labels; personality shifts so far cover a public loss and a betrayed day one. On-air battles happen on The Corner; other rooms can host them once their art has freestyle positions. Bishop is in `rivals.js` but stays offstage until labels arrive. A freestyle challenge that a rival accepts is recorded on their card, and the battle itself comes with slice 3.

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
5. **With labels:**
   - Bishop arrives
   - deals become a source of beef
   - label, producer, promoter and sponsor reactions
   - labelmate rivalries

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
2. **Contracts and independence**: offers, terms, recoupment, negotiation, getting dropped.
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
