# Rollouts and surprise drops

Phase 10, slice 5. Rules in `rollout.js`, page in `rollout-ui.js`, tests in `rollout.test.js`. It opens from the laptop's Music tab, the release page and the album studio.

There are three ways to put a record out:

- **Cold, with or without a quick campaign** (`campaigns.js`). As before.
- **A rollout.** Four to eight weeks, up to two things a week, with the release at the start of the last one.
- **A surprise drop.** Tonight, with no warning.

A release has a campaign or a rollout, never both.

## How a rollout builds

Two numbers from 0 to 100. **Awareness** is who knows it's coming: it brings new listeners. **Anticipation** is who wants it: it brings your fans and some hype. Both fade each week, and anticipation drops faster in a week with nothing in it.

Each step adds to both. How much depends on how well it suits the song and the year (`Camp.fit`), its timing before the release, whether you've announced yet (half before that), how often you've done it, your marketing director or publicist, your energy and a little luck.

- A **lead single** is a real release from the project. How it goes down depends on the song. A weak one lowers anticipation.
- **Perform it live** and **Talk about it** only count if you really play a show or do an interview that week.
- **Radio tours, street teams and signings** happen in a city you pick, and raise your regional standing there.
- High anticipation on a weak record costs loyalty and respect.
- Between 1998 and 2014 a project can leak in its last weeks.

You can change the weeks ahead, move the date back twice, bring it forward or call it off. A label can still move your date, and the plan moves with it. If a project stops being ready, it slips a week.

## Money

Steps are paid as they happen, once each, in the ledger as marketing. If you can't pay, the step doesn't happen. A label pays up to 35% of its marketing money and you pay the rest. Its own campaign already reaches some of the same people, so your new listeners count half.

## Years

| From | What's new |
| --- | --- |
| 1980s | flyers, cassettes, radio, magazines, record stores, live |
| 1990 | street teams, music videos; 1996 television, mixtapes |
| 2000 | street DVDs (to 2009); 2003 blogs (to 2016); 2008 social media |
| 2013 | playlists; 2014 influencers; 2016 going live |
| 2019 | short video |

`STYLE` is what the suggested plan reaches for first in each era.

## Surprises

Worth something when many people already listen, they like you, and word travels in an hour. Before streaming, stores won't have it, so it does worse than a cold release. A second one within 18 months, or one you already teased, does much less. A label with the final say on releases won't allow it.

## Numbers

`state.rollout` is the one running, `state.rollouts` the last twelve. `state.rolling` exists only while the record goes out; `career.js` reads it in `launch` and `putOut`. New listeners top out at about 60% more for a small artist and less for a big one.
