# Homes

Phase 11, slice 1. Rules in `living.js`, the page in `living-ui.js`, the rooms in `rooms.js`, checks in `living.test.js`.

## What you can do

Open **Lifestyle → Your home**. Looking is free and the list changes every four months.

- **Rent.** One action and 10 energy, plus the move. A landlord wants three months' rent in the bank, and someone who makes four times the rent (or has two years of it saved). Rent is looked at again each year.
- **Buy.** All at once, or with 20% or 40% down and a fifteen-year mortgage. The bank looks at what you made last year. Fees are 2%. Moving in is a separate step.
- **Own up to three.** Live in one. The others can stand empty or be rented out.
- **Sell** for what it's worth now, less 6%, or 12% in the first year. The mortgage is paid first.

| Home | Price, 1997 | Rent, 1997 | Energy a week |
| --- | --- | --- | --- |
| First apartment | none | in your usual bills | none |
| Loft | $160,000 | $1,050 | +2 |
| Townhouse | $420,000 | $2,500 | +3 |
| House in the hills | $1.5 million | $8,000 | +4 |
| Penthouse | $3.8 million | $18,000 | +5 |
| Estate | $11 million | only sold | +6 |

Each listing is up to 20% above or 15% below that. Prices follow the years: up to 2006, down to 2011, and up again. Mortgage rates follow the years too.

## Decisions

- You live in one home and can own three.
- The first apartment is always there. Three months in the red loses the home, never the career by itself. The page and "Needs you" warn from the first month.
- Homes are in your home city for now.
- The first move into each kind of home adds a little hype, once.

## Money

Rent and bills are part of the month's living costs, so the forecast, the recap and the books include them. Buying is money changing pockets: the home counts in your net worth. A sale gives back what you paid, and only the rest is a profit, which is taxed. A mortgage doesn't use up what else you can borrow.

## Balance

Careful careers stay viable on all four difficulties, with or without a better home. The test player who never looks at money and always rents the best place allowed goes broke sooner than before: after about nine to twelve years on realistic and hardcore.

## Adding a room

Paint it at 1672 × 941 and add a row to `ROOMS` in `rooms.js`: where each object is, where you stand to use it, and where the computer, phone, calendar and plaque go. The tests check that everything is inside the picture, reachable and not overlapping. `scripts/cut-home-art.py` makes the game's files from the originals in `content/art/phase11/homes`.
