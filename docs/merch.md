# Merch, sponsors and your own clothes

Phase 10, slice 6. Rules in `merch.js` and `sponsors.js`, page in `merch-ui.js`, tests in `merch.test.js`. It opens from the merch shop on the city map, the laptop's Money tab and messages from brands.

## What you sell

You pay for a run up front and it sells month by month. What's left stays in boxes, and more than 300 things cost storage.

- **Products:** shirts, posters, caps, sweatshirts or hoodies, jackets, signed records and box sets. The last two need a project out.
- **Designs** come from the career: your name, your city, a cover, a line from your biggest song, a shot at a rival you're fighting with, or a record at least ten years old. Each fades at its own speed.
- **Limited runs** cost more, sell fast in the first month and can't be repeated. Selling out within three months adds loyalty and hype. Each one within a year counts for less.
- **Cheap quality** gets noticed once 100 are sold. **Low prices** sell more and add a little loyalty.
- **Places:** your shows (the venue keeps 20%), record stores (40%), mail order until 2004 (15%), your own online store from 1999 (10%).

Demand comes from fans, loyalty and hype, and grows more slowly past a million fans. Signed records never add plays, so nothing is paid twice. If your label owns the record, the copies cost 2.5 times as much. Labels take no cut of merch, 360 deals included.

A tour still carries its own boxes (`tour.js`). What it doesn't sell comes home as stock.

## Sponsors

Fifteen fictional brands: local, national and worldwide. Each weighs different things, such as street credibility, mainstream appeal, age of your fans, fans at home, a long career or reliability (`wants`), and each can live with a different amount of controversy (`calm`). Local brands lose interest when you get too big.

- They call when you suit them, or you can ask (one action). You may ask for one better term per offer: more money, less to do or a shorter deal. A brand that wasn't sure can walk away.
- **Pay:** a monthly fee, a share of a collection that fades, or a sum for each night you play. It's invoiced and comes the month after. A 360 deal takes its cut. Fees grow slowly past a million fans.
- **Things to do:** a shoot, meeting customers, a song for a commercial, wearing it on stage, a mention in an interview. Missing one loses that month's money, their patience and some of your reliability.
- **Limits:** one deal for each kind of thing, three in all. More than one well-known brand at a time costs street credibility.
- Trouble warns them first, then ends the deal. A rival may take your place. A happy sponsor offers again for a little more, up to three deals in a row.

A career saved with the old single brand deal keeps it on its old terms.

## Your own clothing company

From 1990, with 100,000 fans and 40 in what the style depends on: street credibility, mainstream appeal or industry reputation. It has a standing from 0 to 100 that fades without new collections (one every five months). Playing safe is steady. Trying something new swings both ways. Early on it can lose money.

From a standing of 30 you can sell half to a partner or all of it. After selling you can't start another for three years. You can't be the face of someone else's clothes while you own one.

## Money

New ledger kinds: `merch-costs`, `brand-sales`, `brand-costs`, `brand-sale`. The clothing company belongs to you, not your label, and uses your own account. Stock and the company count towards net worth, and both are in the forecast.
