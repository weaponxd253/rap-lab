# Money (Phase 10, slice 1)

The financial engine every other business feature stands on. Rules: `finance.js`. Screens: `finance-ui.js` (Desk → Money). Tests: `finance.test.js`.

## One rule

**Cash only moves through `post()`.** It changes the balance and writes the entry in the same step, so the ledger always adds up to the money on the screen. A test reads every game file and fails if one changes `cash` itself. If money ever does change outside the books, the next entry records the difference as a "Correction" instead of hiding it.

```js
Books.post(state, -500, 'studio', 'Recording "Interest"');           // spend
Books.post(state, 900, 'live-show', 'The Underground');              // earn
Books.post(state, -n, 'taxes', 'Tax for 2004', {key:'tax:12:500'});  // a key can only be paid once
Books.invoice(state, {kind:'endorsement', amount, from, key});       // paid next month
```

To add a kind of money, add a line to `KINDS`: a label, whether it is money in, out or only moving, its icon, and whether it counts for tax.

## What it keeps

| | |
|---|---|
| Payments | Every one, for the whole career: 12,000 one by one (more than forty busy years), then the oldest fold into a total for their year. Twenty years take 60–100 KB of a save. |
| Statements | 36 months of royalty statements: what the music made, what the label kept, what went to the advance, manager and producers, and each song's part. |
| Accounts | Yours, and the company's once you start a label. |
| Reports | Any month or year since the books were opened, worked out from the payments. |

Old careers open their books with the cash they have. Nothing before that is made up.

## Nothing twice

- Plays are counted by song. An album is not counted on top of its songs, and the song amounts add up to the one royalty payment.
- Royalties, rent, producer shares, loan payments and tax each have a key for their month and can't be paid again.
- The label's profit counts as earned when the label makes it. Moving it between accounts is neither earning nor spending.
- A loan is not income. An advance is, and what is left to earn back is shown apart from your debts, because it only ever comes out of royalties.

## The company account

Starting a label still costs $100,000: half sets it up, half goes into its account. The company pays its artists, their royalties and its overhead. If it runs short, you cover the difference. By default anything above $50,000 is paid out to you each month, which can be switched off.

## Tax

Simplified on purpose, and not any real country's rules. One bill each January on what you made last year less what it cost to make it, due in April.

| Profit | Rate on that part |
|---|---|
| up to $10,000 | 0% |
| to $50,000 | 10% |
| to $200,000 | 20% |
| to $1,000,000 | 28% |
| above | 33% |

You can claim 75–100% of your costs, depending on your Business IQ or your manager. The company pays 21% of its profit. A bill can be spread over a year for 5% more. If you can't pay in April that happens by itself for 10% more, so tax alone never empties the account in one go.

## Loans

A bank lends up to 30% of what your masters are worth plus a quarter of last year's income. 24 monthly payments at 10–15% a year depending on difficulty, at most three at once. Payments come out in bad months too.

## The forecast

Six months ahead if nothing new comes out: songs fading at their own rate, booked shows, money owed to you, rent, loans and tax bills that have arrived. It uses the same rates as the real month, and a test checks a forecast month against the one that follows.

## Art

Sheets as delivered are in `content/art/phase10` (not shipped). `python3 scripts/cut-business-art.py` cuts them into `assets/business`, `assets/staff` and `assets/backgrounds`. Most of it is waiting for later slices.

## Not in this slice

- Label royalties still arrive every month, though statements are quarterly. How often a label pays belongs in the contract, so it comes with the contracts slice.
- Brand deals are the only regular money paid late so far.
