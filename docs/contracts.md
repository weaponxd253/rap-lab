# Contracts (Phase 10, slice 2)

Extends the contracts of `docs/career-mode.md` section 5; it doesn't replace them. What a deal *is*: `deal-types.js` (facts and arithmetic, no imports). Who writes what: `labels.js`. Negotiating and signing: `contracts.js`. Paying: `career.js` `payout`, `money.js`, `finance.js`. Screens: `contracts-ui.js` and the negotiation in `play.js`. Tests: `deal-types.test.js`, `contracts.test.js`.

## The kinds

| Deal | You get | You give | Who writes it |
|---|---|---|---|
| Independent | 87.5%, every decision, your masters | Every cost | You |
| Distribution | 80–85%, your masters | No push to speak of | Crossline, Foundation, Freehold |
| Label partnership | 70–76%, your masters, half of the marketing paid | The other half, recording, the business side | Sterling, Neon, Freehold: needs your own label, or 100,000 fans and a head for business |
| Licensing | 54–62%, an advance; the rights come back at the end | Recording; exclusive unless you negotiate it | Crossline, Neon, Foundation, Freehold: needs three released songs you own |
| Joint venture | Half of the profit, a real advance | Shared masters; shared costs come off the top first | Crown, Crossline: 20,000 fans |
| Single | A quick push | The masters of two singles | Neon, Dynasty |
| Traditional | A big advance, a studio, a push | Usually the masters, and a small royalty that pays the advance back first | Everyone |
| 360 | The biggest advance and push | 10–30% of shows and brand deals too | Sterling, Iron Crown, Dynasty, from 2006 at the earliest |

At the table you can ask for another kind once. A no costs a point of patience; a yes means fresh terms.

**One question, one answer.** Modules ask `runsOwn(deal)` (your manager takes a share and you book your own campaigns), `labelStudio(type)` and `clause(deal, id)`. Nothing should test `deal.type==='distribution'` any more.

## The clauses

The six terms from before (advance, royalty, albums owed, masters, marketing, creative control), and six more that all do something:

| Clause | From worst to best for you |
|---|---|
| Length | Follows the albums unless you name it |
| Release approval | They can hold a record · they can argue · you decide, and nobody moves your date |
| You pay back | Advance, recording and half of a marketing budget twice a year · advance and recording · advance only |
| Exclusivity | Everything · side projects: your own label, and mixtapes and EPs keep their masters |
| Renewal | Their option for 12 months while you owe · both agree · your option, at a better rate |
| Way out | What you owe plus half the advance · plus a quarter · nothing more, and free if they were caught paying you short |

What the paper says out loud can't also be hidden in the fine print. Deals signed before this slice have none of these fields and `clause()` reads them the way they always worked, so saves needed no migration.

## Leverage

Shown at the table as four bars: reputation, recent releases, other offers, your lawyer. The first three move how far a label will go; a lawyer moves the odds. Recent form is your last three releases in 18 months against what your following would give you (±15% room at most).

| Lawyer | Fee | Finds hidden clauses | Odds |
|---|---|---|---|
| Legal clinic | $400 | 60% each | – |
| Andrea Wells | 2% of the advance, $1,500–20,000 | All, and where they'll move | +3 points |
| Andrea and her partners | 5%, $6,000–75,000 | All | +10 points and one more round of patience |

## Comparing

*Labels → Compare deals.* The example project uses the simplified numbers of the design: the larger of your share or the advance, less what you paid yourself. It says so: "Simplified illustrative game model. Actual contract structures vary."

*Your offers* uses the game's real rules, per year of each deal because deals run for different lengths. It names the income where a big advance stops being the best choice.

## When you're paid

An advance on albums comes in parts: half on signing, the rest split across the albums, each part when its album comes out. An extension works the same way. Only what has been paid has to be earned back or counts towards the price of leaving, and what hasn't been paid is gone if the deal ends early. So signing and never delivering no longer pays in full. Singles deals pay at once. Deals signed before this rule were paid in full and stay that way. The ledger key `advance:<label>:<signed>:<album>` stops a part being paid twice.

Recording, 360, joint-venture and licensing deals pay by the quarter: royalties pile up, the statement closes the quarter, and the money lands the month after as an invoice (`finance.js`), so it shows under Owed and owing and in the forecast. Distribution and partnerships pay every month. Deals signed before this slice keep paying monthly.

Shared or recoupable marketing is charged at most twice a year. Per release, a busy artist on a big budget could never clear it.

## Known limits

- One deal's split still covers all your income while it runs, and none of it afterwards. Income song by song, by who owns the master and who wrote it, is slice 3.
- The half paid on signing is yours even if the label drops you for not delivering.
- A partnership's money goes to you, not to your label's account, until label ownership (slice 7).
