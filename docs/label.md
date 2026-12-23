# Your record label (Phase 10, slice 7)

`imprint.js` founds the label, holds the roster and runs the month's money. `house.js` is everything that makes it a company.
`label-ui.js` draws it. All of it lives in `state.imprint`; an older save gets the new parts the first time it is read (`House.ensure`).

## Money

- The label has its own account (`finance.js`, `account: 'company'`). If it can't cover a cost, you put in the difference, and the ledger says so.
- Every month: plays, minus the distributor's part, minus royalties, minus office, staff and budgets. Each is one entry with a key, so a month can't be paid twice.
- A project is paid for when it starts and when it launches. Its cost is taken off that month's profit, not charged again. Entries carry `ref.project`.
- Royalties are a share of what is left after the distributor. Until the advance and half of the recording costs are back, that share pays them off.
- Career earnings go up by the label's profit once. A loss is carried and must be made back first.

## Levels

Independent imprint, established independent label, regional powerhouse, national independent label, major industry competitor, music empire
(`TIERS`). Each asks for artists, releases, fans across the roster, staff or hits. A level gives more room and better partners, and the office costs more
(never more than 12% of what came in). Levels never go back down. The fans needed follow the size of the market in that year.

## Signing people

Scouts bring a list every three to six months. A sit-down takes one action. You offer money up front, a share, a length, projects owed, who owns
the recordings, and whether you promise to promote them. Everyone cares about one of those most (`TEMPERS.want`). They sign, come back with
terms you can accept as they are, or walk away. With enough business sense, or business affairs on staff, you see how an offer would be taken.

## Records

Single, EP or album; a budget; a direction; a producer. A record goes through the same steps as yours and your rivals': a beat from `production.js`, its DNA,
the critics and the reception by region (`make`, `release`). It competes on the charts. When it's finished you choose the launch, send it back once, or shelve it.
A record released right after the last one gets less attention. A producer with three projects on your label costs you less.

## People, not puppets

`ASKS` holds what artists come to you with: a better contract, an argument about direction, a late record, a weak launch, a song with you, a feud, being bigger than
you, a label of their own, leaving, and a contract that's nearly over. None has a right answer. No answer is also an answer. Their mood moves with money,
records, promotion and how you treated them. How far someone can go is fixed when you meet them and never shown; an A&R has a hunch.

## You

Open your shows with one of your artists and your crowd becomes theirs. Your fans check the first record you sign your name to.
You can run the label full time: the work takes none of your actions, artists grow a little faster, and your own records reach 25% fewer new people.
Artists who broke through here count towards your influence at the end of your career.

## Left for later

Buying labels, studios and catalogs is in [holdings.md](holdings.md). Rivals recruiting your artists and longer disputes are in [disputes.md](disputes.md).
