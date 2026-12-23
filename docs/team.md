# Your team

Phase 10, slice 4. Rules in `team.js`, page in `team-ui.js`, tests in `team.test.js`. It opens from the laptop's Team tab and from Open business.

## Who does what

| Seat | From fans | Pay | What gets better | Tasks they can do |
| --- | --- | --- | --- | --- |
| Artist manager | 3,000 | 15 or 20% | rooms, prices (`indie.js`, `politics.js`) | the routine while you skip |
| Entertainment attorney | 8,000 | salary | odds at the table, no bill for reading | read contracts |
| Booking agent | 2,000 | 10% of booked dates | fees, room hire, promoters' trust | take good dates |
| Publicist | 10,000 | salary | controversy fades faster, public mood | put out a statement |
| Business manager | 10,000 | salary | tax claims, money leaking | go through the books, pay off loans |
| A&R representative | 15,000 | salary | requests, splits, prices for songs you write for others | say yes to films, TV and samples |
| Personal assistant | 2,000 | salary | energy each week, strain | rest you with spare actions |
| Tour manager | 8,000 | salary | mishaps, stamina, no day rate | none: they come on every tour |
| Marketing director | 20,000 | salary | campaign price and reach | book a campaign |
| Creative director | 20,000 | salary | covers, how fast people tire of you | commission covers |

The manager is still `state.manager`. The team page only shows that seat; nothing about Julian or Voss changed.

## Staying in control

Each task is **Off**, **Ask me** or **Do it**. Most start on Ask me. Reading contracts and resting you start on Do it, because they cost nothing or only use time you had left. Some have a limit, such as the least a night should pay. Commercials, and samples for somebody you're fighting, always come to you. Advice that only you can act on is listed apart. Everything they did is under What they did, and every payment is in the ledger as *Your team*.

A task is one entry in `TASKS`: `find` returns the next thing worth doing, `go` does it through the same function the player's own button uses. Approving and automating therefore can't differ.

## People

Seven ratings: experience, negotiation, connections, reliability, loyalty, money sense, reputation. Each seat weighs different ones (`power`). Reliability and loyalty show after three months together. Somebody unreliable lets a week slip now and then; somebody with little money sense goes over your marketing limit.

Named people: Andrea Wells and Clifton Hargrove (attorneys), Nico Santoro (booking), Simone Fontaine (publicist), Yvette Coles (business), Camila Torres (marketing), Daniel Seo (creative). Two lesser-known people are around for every seat and change each half-year.

Salaries follow how good they are and how big you are when you hire. Once the job has outgrown the pay by a third, they ask for a raise, at most once a year: pay it, meet in the middle, or say no. Loyalty moves with that, with being paid and with ideas you approve. Unpaid for two months, or loyalty under 20, and they may quit. Letting somebody go costs a last month's pay.

## Known limits

- Rivals don't poach your people yet, and no manager runs your affairs badly on purpose: both belong to the disputes slice (10.9).
- Staff work for you, not for your label. Label employees come with slice 7.
