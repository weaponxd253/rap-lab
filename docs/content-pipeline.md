# The content library

How written content gets into the game: generate, check, review, release. AI can help write it. That happens during development only, and the published game never calls a generator.

## The everyday loop

1. `npm run dev`, then open `http://localhost:3000/content/studio/`.
2. **New batch**: choose the type, years, theme and tone. **Copy generation prompt**, and give it to whichever assistant you use.
3. Paste the JSON back, **Check batch**, **Add to library**. It comes in as Draft.
4. **Library**: read each entry. Approve, Revise, Discuss (In review) or Reject (Archived). **Save to project**.
5. `npm run content -- release` packs what you approved for the game. Then commit.

| Command | What it does |
|---|---|
| `npm run content` | Checks everything and counts it against the targets |
| `npm run content -- import batch.json --dry` | Checks a batch without adding it |
| `npm run content -- import batch.json --name summer-hooks` | Adds it |
| `npm run content -- review content-changes.json` | Brings in decisions downloaded from the Studio |
| `npm run content -- release` | Packs approved entries for the game |

## Statuses

Draft → In review → Approved → Released → Archived.

- A batch can only come in as Draft or In review. Approval needs a reviewer's name and date.
- On your own machine the game also uses Draft and In review entries, so you can hear them in place. The published game never sees them.
- Changing the words of a released entry gives it a new version and sends it back to review. Careers that already quoted the old line can still show it.
- A released entry can't be deleted, only archived.

## Where things are

```
content/                 working files, never published
  lyrics/{verses,hooks,storytelling,freestyle,diss}/
  dialogue/{producers,rivals,executives,interviews,promoters,fans,friends}/
  instrumentals/{catalog,licenses}.json
  events/                for later: the game doesn't play these yet
  schemas/  manifests/   the shapes, the list of packs, and what was released
  rules.js               the checks
  studio/                the Content Studio
assets/content/dialogue.json       the released dialogue
assets/lyrics/packs/content.json   the released passages
```

Songs, saves and careers keep an instrumental's ID and details, never the audio. Dialogue in a save is an ID and the names in it, never the text.

## What is checked

Errors stop an import or a release: a repeated ID, the same words twice, missing or unknown metadata, a rhyme family no line ends on, impossible years, something that didn't exist yet, a placeholder the game can't fill, a real artist or brand, approval without a reviewer, a missing audio file, an instrumental the game doesn't have, an uncleared licence on an approved track, and a released entry that changed or vanished.

Warnings ask you to look: lines that share most of their words with another entry, pairs that may not rhyme, uneven line lengths. The rhyme check works from spelling, so trust your ear over it.

The lists of dated words and real names are short. They catch the obvious; the review catches the rest.

## Dialogue

`dialogue.js` picks a line by who is speaking and how they talk (`voices`), the situation, the year, the region, how you get on (`bond`), and what has been said lately. The same person won't repeat a line for 30 months, and nobody else says it for 12. If a placeholder has no value yet, such as `{album}` before the first album, the line isn't used. If nothing fits, the game says what it always said.

A line that states a fact about the career names it in `needs`, such as `"needs":["three-together"]` for "we made this one already". It is only said when that is true. The names come from `CHECKS` in `dialogue.js`, and an unknown one fails the check. If a line needs something the list doesn't have, add the check first.

An interview opening that ends in a question also lists `leads`: the interview questions it can run into. See "Openings and the first question" in `docs/dialogue-plan.md`.

A friend's line can also say `prefers` (`tez` or `young-kade`: who it belongs to). Any line can say `once: true`: it is heard once a career.

A line about the past says what it remembers in `about`, such as `"about":"session"`. The list is in `memories.js`. The game then only gives it to somebody who was there or could have heard, and nobody tells the same story twice. These lines can also use `{then}` (the older song) and `{ago}` ("last year", "three years ago"), or `{quote}` and `{show}` for something you said on air. A line about a secret writer is refused if it's written for fans, posts or interviews.

Strong language needs `"explicit":true`. The game skips those lines when a player turns off **Strong language** in Settings, so a moment should always have a line without it too. Nobody swears on air: the check refuses it for interviews.

`npm run content -- coverage` shows how many lines each person has for each moment, drafts included, and which moments go quiet in which years.

You meet it after a take (the producer), when a record comes out or a show goes well (the feed), at the start of an interview, and at most once a month on the phone.

## Lyrics

The songwriting engine picks passages by theme, tone, style, year, region, your career so far and what it used lately. Library passages also count how close their complexity is to your skill, whether the beat is in their tempo range, and whether the narrator stays the same.

## Instrumentals

`catalog.json` describes the 28 tracks the game has, against a target of 120. Two things are open for all of them: the licence (**pending review**: record who made each track and what we may do with it in `licenses.json`) and the key (unknown, left empty). To plan a new track, add an entry with `"audio": null` and `"license": "planned"`. It can't be released until there is a file and a cleared licence. Then add the file to the game's catalogue with `scripts/import-audio.py` (see [audio.md](audio.md)).
