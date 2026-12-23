# What you own besides your own music

`holdings.js` (rules), `holdings-ui.js` (Money tab → Investments), `holdings.test.js`. State: `state.holdings`, made the
first time a career has $20,000 or more. Older saves need no change. Everything is random by seed, never by the game's dice.

## What you can own

| Thing | What it does | What can go wrong |
|---|---|---|
| Catalogs: recordings or songs | Pay every month. Can be let out once a year (film, commercial, samples) or brought out again. | They fade. One in three has padded numbers or somebody else's claim in it: check the books first. |
| A rival's records | The same, and you are paid each time they are played. | They find out. Later they ask for them back: sell, give half, or refuse. |
| Independent labels (30% or all) | Leave it alone, let it grow, or take what you can. All of one can be folded into your own label, with up to two artists. | Squeeze it and the founder leaves. |
| Studios | Rent them out, or keep them and record for free. An elite studio opens the elite room. | They wear out, and rents fell after home recording. |
| Parts of companies (up to 25%) | Half of the profit goes to the owners. With 10%: distributors take 4 points less from your label, and publishers leave you 5 points more. | The regional distributor closes in 2014. |
| New artists | 10, 20 or 30% of what they make for five years. Can be brought to your own label. | Most never pay it back. |

Your own recordings can be licensed out for five years, chosen one by one, or sold for good (half or all, `money.js`).

## Prices

A price is what a thing makes in a year times a number that follows the years: about 10 in 1999, 6 around 2009, 12 in
2021. What recordings make moves too; songs are steadier. A quick sale brings 90% of the value, or 80% in the first year.

Measured over 8 years (40 careers each): catalogs return about 5 to 23% a year depending on when they are bought,
labels 9 to 23%, studios 1 to 12%, companies −2 to 10% (more for digital distribution, bought early; the regional one
loses nearly everything after 2010). Backed artists lose money at the middle, and a few make it all back.

## The books

- Buying is `invested` and the cost coming back is `divested`: money changing pockets, neither earned nor spent.
- Only what you sell above what you paid is `investment-gain`. A loss just brings back less.
- Each monthly payment has its own key (`hold:<id>:<month>`), so nothing is paid twice.
- All of it is personal. The label's company account is never touched.
- Net worth counts holdings at today's value. Money put behind an artist is spent, not kept.

A deal takes one action and 5 energy, or nothing with a business manager. You can look after 24 things.

## Left for later

Disputes with several rounds, and labels or distributors that let you down, are in [disputes.md](disputes.md). Houses, cars and spending (Phase 11).
