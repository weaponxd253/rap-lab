# Dialogue: assessment, coverage and plan

Written December 30, 2026. **Slices 1 to 5 are built and every line is released.** All 573 were approved and released by December 31, 2026 (123 from producers, 107 for interviews, 48 from rivals, 53 from friends, 80 from fans, 38 from label heads and Julian, 16 from Voss, 10 about secret writers, 14 from Reggie Knox, 59 answers and 25 from the business side). Sections 1 to 3 describe the game as it was before slice 1.

## The short version

- Players hear none of the 160 lines. The released pack is empty. What they do hear comes from code: about 2,800 pieces of text across 30 files.
- The parts are good, but there are two dialogue systems side by side. `voice.js` knows how people talk in each year. `dialogue.js` knows what is happening and what has been said. Neither has the other's half.
- 108 of the 160 lines are good as they are. 36 need new words and 16 need a year limit or a named speaker.
- The bigger problem is quantity. In 42 test careers, most moments that wanted a line found nothing new to say.
- 32 lines state something the game doesn't check, such as praise from the Underground's owner after a show somewhere else.
- The first slice fixes who may say what with the lines we already have. More writing comes after that.

## 1. What exists

| System | What it does today | Use it for |
|---|---|---|
| `voice.js` | 38 speaker profiles, slang by era and city, 27 events with several wordings. A speaker keeps the words they came up with. | Era and personality. The one source for how somebody talks. |
| `dialogue.js` | Picks a reviewed line for 12 kinds of moment. Avoids repeats. Saves only the line's ID and the names in it. | The base of the new selector. |
| `interview.js` | 6 hosts, 5 shows, 35 questions, era questions, answers that move hype, respect and image. Remembers the positions you took. | Public statements and being held to them. |
| `rivals.js` | 7 rivals with a temper, what offends them, comebacks, battles and seven endings. Keeps a history. | Rival talk. The history is already a memory. |
| `politics.js` | 28 events with choices, replies and real effects. | The pattern for any conversation with a choice. |
| `producer-relations.js` | Trust, respect, chemistry, and up to 50 dated events for each producer. | Studio talk that refers to real sessions. |
| `industry.js`, `network.js` | Who everybody is, how they feel about you, who knows whom, and how fast word travels in each era. | Who could have heard something. |
| `writers.js`, `scandal.js` | Secret writers, who was in on it, warnings, leaks, denial and proof. | The rule for confidential lines. |
| `media.js`, `feed.js` | Press by outlet and year, and the public feed. | Where public lines appear. |
| `inbox.js`, `comms.js` | One thread for each person, on the device of the year. Replies for a few fixed asks. | Where private lines and replies appear. |
| Content Studio | Draft, review, approve, release. | All new writing. |

**What is missing**

1. Personality in the picker for label heads. The picker knows them as `exec:sterling`, not as Victoria Sterling, so it finds no traits and any of them can say any line.
2. A shared memory. Rival rounds, producer sessions and interview positions are each remembered, but nobody can refer to them. Nothing records what you told somebody.
3. Replies. You can't answer any of the 160 lines, even an offer to work together.
4. A rule for who knows what outside the secret writer system.
5. Era limits on built-in host and rival lines.

## 2. Problems found

### In the game now

| Where | Problem |
|---|---|
| `interview.js` hosts | Big Mook ("Clip that", "The comments are gonna eat you alive"), Danny Vance ("going on every page", "something I can clip", "Humble doesn't trend") and Dana Ruiz ("going to get clipped") can say these in 1984. The game does filter host reactions by year, but it didn't know these words. |
| `rivals.js` | Crash says "my streams love you". It showed up in 2002 in a test career. Rico V asks for "the streaming numbers" and Crash says "Battles don't trend anymore" in any year. A failed call is always "Left on read". |
| `labels.js`, `indie.js` | Neon District ("CLIP IT", "Nobody's posting that") has the same problem, and so do two of Theo Banks's tips. Julian Hale's "better playlists" lines were left over and never used. |
| Hosts | Three good reactions and three bad ones each. A regular guest hears them all within a few interviews. |

### In the drafts or the picker

| Problem | Detail |
|---|---|
| Lines about the wrong room | Reggie Knox talks about his own room after shows anywhere. In the tests, 387 of 486 of his lines followed a show at another venue. |
| Claims about shared history | "We made this one already. Twice" played after only one or two songs together in 23 of 127 cases. |
| Late nights that aren't | The late-night lines play on every third song, whatever the time. |
| The same rival every time | Offers to work together only look at the first rival on the list who fits, usually King Dre. He was asked again and again with nothing left to say. |
| Two lines nobody can hear | No moment in the game asks for the grudging-respect lines from rivals. |
| One manager | Only Julian Hale had manager lines. Ray Voss has 16 of his own since. |
| Kai Reyes never opens a show | Only the first host does. |
| Five producers with no profile | Mara Vale, Damon Daylight, Malik Redline, Jules Low Tide and Imani Offgrid aren't in `voice.js`. It falls back to the voice of a fan for them. |
| Traits that miss | The picker sees Saint only as "blunt", so he can't say four lines that suit him best. Ray, Mack Ellis and Marcus Reid have the same gap. |

### In the writing

- **One shared sense of humor.** 27 lines are jokes, and many turn on a random household thing: bread, lunch, ice cream, a hat, a coat, shoes, a radiator, a vending machine. One is charming. Together they make everybody sound like the same writer.
- **Repeated pictures.** Three clothes jokes from producers, and four lines about chairs.
- **British wording.** "Moving house", "have a week off", "could have fitted", "better on the night".
- **Modern voice in old years.** 154 lines can play from 1984 to the end. Few sound like any year at all. Only three name a region.
- **Made-up history.** Two cars, a blackout session and a childhood meal are stated as facts about the player.
- **A well-known movie line.** "Help me help you."

Every one of these has a suggested change in the review page and the spreadsheet.

## 3. Coverage

### How it was measured

42 careers of 15 years each, seven kinds of artist, starting between 1988 and 2024, with the drafts switched on. "Nothing to say" means the moment came and every fitting line had been used too recently. The test player never hires Julian, so manager lines are not measured. Interviews were asked for directly, so they are left out too.

| Moment | Lines | Times it came up | Nothing to say |
|---|---:|---:|---:|
| Fans, record felt repeated | 3 | 2,925 | 80% |
| Offer to work together | 4 | 1,225 | 78% |
| Fans love it | 4 | 3,610 | 75% |
| Talk after a show | 3 | 2,374 | 74% |
| Producer: you're repeating yourself | 4 | 473 | 73% |
| Fans, new direction | 3 | 430 | 73% |
| Producer: strong verse | 3 | 310 | 68% |
| Producer: strong hook | 4 | 523 | 67% |
| A friend: you look worn out | 2 | 1,014 | 65% |
| Venue: good night | 2 | 956 | 64% |
| Talk after a release | 6 | 3,823 | 60% |
| Studio small talk | 6 | 841 | 60% |
| Label, any message | 8 | 111 | 24% |
| Setback or breakthrough | 11 | 64 | 0% |

Silence is often fine. A producer doesn't have to speak after every take. It's a problem for the moments that matter: a first hit, a comeback, a lost battle. Those have two or three lines each, so a second career hears the same ones.

### By person

- **Producers** (10): most have exactly one line for each kind of feedback. Mara Vale has none for a weak hook outside of regional lines or for a great record. DJ Echo has none for a strong verse, a worn-out artist or a rough record.
- **Rivals:** Saint and Young Kade have one line each for almost every situation.
- **Hosts:** Ray Booker has one opening for each situation and none for a new direction.
- **No draft lines written for them:** Marcus Vega, Curtis Walker, MC Showtime, Ray Voss, Theo Banks, Naomi Cross, Andrea Wells, Ken the engineer, Bishop as a rival, and the 12 writers for hire.

### By tag

| Tag | Spread |
|---|---|
| Years | 154 any year, 6 with a start year, none with an end year |
| Career stage | 95 any, 39 established, 11 coming up, 11 years in, 4 star |
| Relationship | 61 working together, 27 fans, 25 close, 13 rivals, 12 friendly, 10 just met, 7 peers, 3 under strain, 2 rivals with respect |
| Who hears it | 64 private, 51 in the studio, 45 public |
| Tone | 27 joking, 19 proud, 18 calm, 17 challenging, 16 caring. Little hurt, no fear, no apology, no grief. |

### Conversations that don't exist yet

1. **Your real history.** Naming a session, a battle, a promise or something you said on air.
2. **Keeping and breaking your word.** Promised features, dates and songs.
3. **Secrets.** Your writer, the producer who was in the room, a friend who suspects.
4. **Strain and repair.** A producer who feels used, an apology, a friend coming back.
5. **Good news from people who know you.** First show, signing, number one, an award.
6. **The business side in people's own voices.** Lawyer, engineer, promoters, writers.
7. **Changing times.** Older people on new tools and styles, younger people on old ones.
8. **Home.** Lines that belong to one city.
9. **The road.** Between shows, with crew and openers.
10. **The end.** Slowing down, last albums, what you leave behind.

## 4. How lines will be chosen

One selector, built on `dialogue.js`, using `voice.js` for how people talk.

1. **The moment.** Game code says what happened, who could speak and what it is about. It never picks words.
2. **Rules a line must pass.** The right speaker or trait, year, region, relationship, career stage, and every fact it needs. A line that fails one is out.
3. **Knowledge.** The speaker must have a way to know each fact. More on this below.
4. **Freshness.** Not said lately, and not the same kind of joke or picture as the last few lines. This is new: today only the same line is blocked.
5. **The best fit wins more often.** Written for this person first, then for their role, then for anyone. A line that names something real beats a general one.
6. **Nothing fits.** Moments you need to hear fall back to `voice.js`. Everything else stays quiet.

### New tags on a line

All optional, so every existing line stays valid.

```json
{
  "tone": "proud",
  "stage": ["rising"],
  "needs": ["songsTogether>=3"],
  "knows": ["session"],
  "heard": "private",
  "motif": "clothes",
  "replies": ["thanks", "ask-advice"]
}
```

`needs` can only name checks from a fixed list, and a line with an unknown check fails review. Lines never contain code.

### Memory

Most of it already exists, so it is read where it lives and not copied: producer events, rival rounds, interview positions, contracts, hires and shows. Only what nobody records is new:

```json
{"facts": [{"k": "promised-feature", "who": "tez", "ref": 14, "month": 31, "open": true}]}
```

- What you promised, what you confided and to whom, and which subject somebody last raised.
- At most 40 facts. Settled ones go first. A person mentions the same fact once, then lets it rest.

### Public and confidential

| Kind | Who can use it |
|---|---|
| Public: releases, charts, interviews, battles | Anyone, once word has travelled that far in that era (`network.js`) |
| Shared: a session, a phone call, a meeting | Only the people who were there |
| Told: something you confided | Only the person you told |
| Secret: a hidden writer | You, the writer, and producers from that session, by the rules in `writers.js` |

A secret never goes in a public line until `scandal.js` says it is out. A test will try every line against every speaker with a live secret and fail if one slips.

### Saves and repeatable careers

- Everything new sits inside `state.dialogue` with a safe default. An old save opens as it is, with no facts.
- The save keeps IDs and names, never the text. An ID that has left the library is skipped.
- Picks use their own seeded dice, never the game's. Tested on three 15-year careers: with the lines on or off the rest of the save is identical, and running it again gives the same lines.
- The record is small: under 10 KB in a 6 MB save.
- Replies that change the game go through the existing systems (`industry.js`, `politics.js`), never through the text. Any effect is measured with a switch off first, as with writing and mixing.
- No AI runs in the game. All lines are written ahead and approved by a person.

## 5. Slices

### Slice 1 as built

- **Who is talking.** A label's message belongs to whoever runs it now, with their own traits. If a new head takes over, the lines change with them. The five producers without a profile have one, and Saint, Ray, Kai, Mack Ellis and Marcus Reid have traits that fit them.
- **What has to be true.** 24 lines (23 from the audit and one more) name a fact in `needs`, and the game checks it before the line is said. There are 19 checks in `CHECKS` in `dialogue.js`. The other 9 from the audit were fixed where the moment starts: Reggie only talks about nights in his room, and late-night lines play when the week is nearly used up.
- **Rivals.** Offers go around everybody who respects you. Grudging respect can be heard when a rival rates you and your new record is strong. A battle is only brought up for three months.
- **Interviews.** Either host can open a show with two.
- **Right year.** Hosts, rivals and labels have a wording for every year, and a test goes through all of them.
- **Tools.** `npm run content -- coverage` shows who is short of lines. The Content Studio shows what each line needs.

Still to come in slice 1: applying the review and releasing the approved lines.

### Slice 2 as built

- **What people remember.** `memories.js` lists 15 things a line can be about: sessions together, your first song, hits, the last round with a rival, something you said on air, Kade opening a show, and four about secret writers. Each is read from where the career already keeps it, so old careers have a past straight away. A line names one in `about`.
- **Who knows.** Session memories belong to the producers who were there. Public ones reach everybody, a month later before 2004. Before then a small show is only heard in town and by rivals, who listen out for you.
- **Secrets.** Only the writer, and producers from that session, can mention a hidden writer, and never in public. When somebody starts asking, the writer calls you. A test tries every secret line, in every kind of moment, on everybody.
- **Once each.** Nobody brings up the same thing twice. The save keeps the last 80 as short IDs.
- **47 new draft lines**, for the studio, friends, rivals, hosts, label heads and writers. They are in the review with the first 160.

### After the first review notes

weaponxd253 rated the draft lines on December 30, 2026: character personality 8.5, creative feedback 8, historical compatibility 7.5, natural conversation 7, hip-hop authenticity 7, emotional depth 6.5. They asked for more studio terminology, occasional profanity where it fits, technical criticism, emotional vulnerability, and disagreements between artists and producers. They also asked for producers who are difficult to work with even when they're very talented.

- **52 more draft lines.** Producers talk about pocket, register, doubles, sibilance, punch-ins and headroom. 15 use strong language.
- **Three new moments in the studio.** A producer is still sore after an argument, gets over it once something has gone right, and opens up once you're close.
- **Difficult producers** (`egos.js`), **on since December 30, 2026** (`EGO.on`). Metro District, Leon Mercer, Malik Redline and Imani Offgrid sometimes have a beat better than anything they sell, with a catch. Metro wants her tag first and picks the hook. Leon wants thirty takes. Malik doubles the price. Imani won't let you touch it. You take it, push back or walk away. When a record with one of them does well, they may say it was all them. Disagreements in the studio are likelier with them too.
- **Measured** over 84 careers of 20 years for each way of answering (off, walk, take, push). Every path stayed balanced. Offers were then made rarer, to about one every 18 months, and the diss specialist, who had moved the most, was run again with 40 careers each: 48% last 20 years with it off, 43% always taking, 45% always pushing. That is within chance.

Changed from the slice 2 plan: the tag is `about`, one per line, in place of `knows` and `heard`. Who hears a line follows from its kind. The list of promises and things you confide waits for slice 3, because until you can answer there is nothing to promise.

### Slice 3 as built

157 new drafts in three batches, `more-crowd-001`, `more-people-001` and `more-business-001`. 416 lines are now waiting for review.

- **New moments:** a signing, a first good show and an award (`turns`), a record people still play turning ten, twenty or thirty (`social`, `anniversary`), and a new kind, `business`: legal advice, good and bad rooms, being scouted, a manager courting you, and a mix coming back.
- **Eight people who had no lines:** Andrea Wells, Marcus Vega, Curtis Walker, MC Showtime, Theo Banks, Naomi Cross, Ray Voss and Ken Aoki. Each calls only with a reason, at most once a year. The 12 writers got theirs in slice 2.
- **Home:** six of the crowd lines belong to one city.
- **Years:** 11 lines belong to certain years, from taping the radio to a video of a grandmother dancing.
- Posts about a show no longer wait for posts about a release.
- **Measured** (14 careers of 15 years): "fans love it" is silent 33% of the time, down from 76%. "Record felt repeated" 52%, from 81%. Talk after a release and talk after a show went from 63% and 78% to about none. A worn-out friend went from 37% to none.

### Slice 4 as built

`replies.js`, **on since December 30, 2026** (`REPLY.on`), with 59 new drafts of what people say back (`content/dialogue/answers/`). 475 lines are now waiting for review.

- **Where:** in a person's thread on the phone, and on the card that comes up when a song is recorded. Each line can be answered once, for a month after it's said.
- **Answers:** thank them, say it was both of you, take the note, stand by it, say sorry, say you meant it, listen, tell them something true, fire back, let it go, say you respect them too.
- **Kind words** count twice a year with each person. After that the button says it won't change anything.
- **Standing by it** wins respect from blunt, exacting, ambitious or experimental people, and costs trust with the rest.
- **Sorry** clears the air: 6 less resentment, 3 more trust. The second time within a year is worth less.
- **Telling somebody something true** picks what is really wrong in the career (worn out, money, fading, repeating yourself, stuck, or afraid it won't last). They ask about it once, 4 to 10 months later. Nobody else ever hears it.
- **Promises:** to rest, record another song together, put them on a record, play the Underground again, or release something. Three open at once, one per person a year. Kept: +5 trust, +4 loyalty. Broken: −7 trust, +6 resentment. If it becomes impossible (the deal ended, they won't work with you), nobody holds it against you.
- **Measured** (42 careers of 20 years each): never answering, always answering kindly, and promising everything without trying are all "Balanced", with every path still viable. `REPLY=kind npm run balance` runs it again.

### Slice 5 as built

`onrecord.js`, **on since December 30, 2026** (`RECORD.on`), and 76 new drafts (`content/dialogue/interviews/on-record-001.json`). That made 551 lines in all.

- **Reactions:** every host has their own words for a joke, a big claim, something real, any other answer that lands, one that misses, one they don't like, and catching you saying the opposite of last time. Some belong to certain years (a tape rewinding, the comments typing in capitals). These change nothing but the words, and when none fits, the hosts say what they always said. Danny and Tasha dislike both humble answers and dodging, and have a line for each.
- **Claims:** some answers are kept: you'd never sign, you'd never change for radio, ask again in a year, you'd battle anybody, an album is coming, no trouble with a rival, rap will last.
- **Held to it**: when what you did next settles a claim, a host opens with it, quoting you. Once per claim, and at least 6 months apart. If it came true: stay humble, told you so, or joke. If it didn't: own it, explain what changed, or say you never said it (harder to pull off, and it costs the most when it misses).
- **Only public things:** what you said on air, and deals, songs, albums and battles anybody could see. Before 2004, what you said on The Corner or Off the Record stays with their own listeners.
- **Measured** (84 careers' worth of interviews, 10 years each): respect and hype per show move by 0.2 or less, and a host holds you to something in 6 to 9% of shows.

### Openings and the first question

All 25 host openings are approved and released (December 30, 2026, by weaponxd253).

- **One question at a time.** A host who opens with a question has to be on the way to the first one. `leads` names the questions an opening runs into: "was that skill, or was that luck?" is only said when "did you see it coming?" is next. `same` means the question your quoted answer was given to. The content check refuses an opening that asks something and has no `leads`. `any` is for a tease nobody would answer.
- **Why you're there comes first.** After a comeback, a hit, a new sound or a quiet spell, the show often starts with a question about it (`leadWith` in `interview.js`). News comes before that: a scandal, something you said on record, a rival or a feud. This doesn't depend on which lines are released, and uses no game dice.
- **What has to be true.** "You had a sound that worked" needs three releases before the change, with a hit or two good reviews among them, in another genre. "I hear trap in the new work" needs that work to be out. "Who was that about?" needs an answer that pointed at somebody without a name. After a hit, the host names the hit and not whatever came out last.
- **Quotes.** Quotation marks inside your answer become single ones.

### Label and manager

All 38 lines from label heads and Julian are approved and released (December 31, 2026, by weaponxd253). So are Ray Voss's 16 (`executives/voss-001.json`), three of them reworded.

- **New things first, nothing twice inside four years** (`again`), whoever says it.
- **Only whoever has the job.** A line keeps who said it (`by`), so when somebody takes over a label the old head's messages stay under their own name, can't be answered any more, and the new one waits two months before telling you how you're doing. A fired manager's last message can't be answered either.
- **What they claim is checked:** `their-single`, `backed-you` (they won you the priority or a bigger budget, in the last two years, and it was them), `fallen`, `quarter-open`, `big-seller`, `newest-hit`, `sharp-words` and `their-watch` (what you said started arguments, and you were on their label at the time), `signed-you`, `flat-year`, `earning`, `first-year-manager`, `year-together` and `growing`.
- **One worry at a time.** A friend and your manager each say you look tired at most once a year, and never within half a year of each other (`mayWorry`).
- **Two managers, two ways to be right.** Julian looks after you and the long run. Voss talks leverage, price and risk, books bigger rooms, and takes more than he said. He only says you can walk away now if your hand (`leverage.js`) was under 60, "A power", six months ago and is over it today, by 5 or more, with a year's money in the bank and him there the whole time (`stronger-hand`; it goes first, since the moment passes, and doesn't wait for 100,000 fans; seven months are kept in `state.dialogue.hand`). He only asks to spend when you could pay for a real campaign three times over (`can-spend`).

### Answers and business

All 59 answers and 25 business lines are approved and released (December 31, 2026, by weaponxd253).

- **An answer fits what it answers** (`to`, the line you replied to). Proud ones need praise (`praised`), advice needs advice (`advised`), and "it's your name on it" needs to be about the music (`about-the-music`), not about resting. "I waited on you" needs a promise somebody was counting on (`counted-on`), which rest isn't. "I didn't know that" is for the first time you tell them something (`first-told`). New answers come first.
- **The house speaks the same night** (`houseSays`): MC Showtime at the Underground, Marcus Vega at the club, the theater and the hall, Curtis Walker from the hall up. One message a night, counting Reggie's. Not on tour, at festivals or at private parties, and Curtis says nothing while he owes you money. BZ0008 needs a night he put you on under somebody else's name (`billed-under`).
- **Scouts and Voss:** Naomi only scouts while that's her job, playing you in a meeting needs a record, and Voss doesn't court you again after you've let him go (`state.indie.past`).
- **Ken** writes within a month of mixing (`song.mix.month`), and only offers to fight about a breath while the song isn't out (`not-out-yet`).
- Business lines keep a year between messages from one person and four years between repeats.

### Reggie Knox and the Underground

All 14 are approved and released (December 31, 2026, by weaponxd253). Only Reggie says them.

- **He writes that night, about that night** (`onShow`), not at the end of the month. A small date on tour isn't his room.
- About 6 nights in 10, at most once in six months, new things first, nothing twice in four years.
- **What he says fits the show:** an A or better, a B or C, or a D. `went-over` (an encore), `room-awake`, `room-loud` and `room-gone` (crowd energy 50, 70 and 90), `went-well` (a B or better), `new-here` (your first five nights there), `not-famous` (fewer than 20,000 fans).
- **The bartender** has no years on her any more. She asks who you are early on (PL0025) and stops pouring once in a career (PM0002).

### Secret writers

All 10 are approved and released (December 31, 2026, by weaponxd253). They're only ever in your phone.

- **Four stages** (`secretStage` in `memories.js`), worked out from the song and never stored: quiet, asking (somebody is asking in private), talk (it's public, not proved) and out. Keeping-quiet lines need quiet. Being-asked lines need asking, about that song and that writer. While it's talk nobody writes to you. Once one writer on a song is out, nobody keeps a secret about it.
- **Who says it.** A writer who trusts you less than 25 (where the game has them start talking) or resents you, a producer you've fallen out with, and anybody you're arguing over money with (`disputes.js`) promises nothing: `good-terms`, `nothing-owed`. Writers are always paid in full before they start, so for now only a producer can have that argument.
- **A producer was there** if they're credited on the record you made, not if you only own their beat. One whose slip started the talk doesn't promise to keep quiet about it.
- **What they say while it's quiet** isn't heard twice in four years, whoever says it. A call to say somebody is asking is never held back for that.
- MM0041 needs that nobody ever asked, in private or in public. MM0045 needs that somebody is asking now. MM0046 needs that you weren't the one who said it. MM0047 needs a signed agreement.

### Follow-ups

- **A line can follow another.** `follows` on a kept or broken promise names what they said when you made it. Only the same person, about that same promise, can say it, and then it goes first: "I'm writing it on the wall. In pen." (AN0036), and a year on "I'm erasing it off the wall" (AN0046).
- **A promise is to a person.** If the label head or manager you promised has gone, nobody else holds you to it.
- **What you told them comes back as you told it** (AN0056 to AN0059): the words are saved with it (`told`), from the same person, once, four to ten months later, and not if you've fallen out since.

### Fans

All 80 fan lines are approved and released (December 31, 2026, by weaponxd253).

- **New things first, and no repeats for four years.** `feedSays` picks a post you've never read over any you have, and `FEED_AGAIN` keeps a line away for 48 months.
- **One ordinary post a release.** Where you are now comes first (a new sound, repeating yourself, a slump); otherwise it's love or the talk of the town. A comeback is said once on top of that, with or without a new release, and a record's tenth birthday is never crowded out.
- **What a post claims is checked** (`CHECKS` in `dialogue.js`), from what the career already keeps: `moving`, `words-land` and `for-dancing` read the song's profile, theme and tone; `same-sound` compares it with the six before it; `influence` counts artists who named you; `well-ordered` and `holds-together` are the album's sequencing and cohesion; `loud-crowd` is the show's own crowd meter; `long-gone` is two years away.
- **People and noise are two numbers.** `live.last.people` is how many came and `live.last.crowd` is how loud they were, out of 100. `half-empty`, `small-room` and `tiny-room` count people.
- **"Global / Other" is not a city.** Lines with `{city}` wait for a hometown that has a name, and lines written for a region are only said in it. London and Toronto used to get New York's.
- **Before 1990** the posts are word on the street, on the Scene page. They used to be written and never shown.

### Friends

All 53 friend lines are approved and released (December 30, 2026, by weaponxd253). Two people send them: Young Kade while you two are good (not rivals, mutual 20 or more), and Tez always.

- **Who says it.** `prefers` names the friend a line belongs to: Kade has the personal things, Tez the music and the career. The other can say it, a quarter as often. Lines about growing up are `speakers: ["young-kade"]`: Tez met you when the game starts.
- **New things first.** `dialogue.heard` keeps every friend line you've heard, for good. One you haven't always comes before one you have, over every reason they have to call. After that nothing comes back inside 30 months, whoever said it. `once: true` is said once a career.
- **Worry has a limit.** One "you look tired" in 52 weeks between the two of them. Another reason to call takes its place.
- **Facts.** "I found my copy" needs a year when records came out on vinyl, tape or CD (`physical` in `era.js`; the game doesn't keep it song by song). "Both parts" needs both of you to have answered. The first contract is your first. The first-hit call names the hit.

### Rival lines and the facts

All 48 rival lines are approved and released (December 30, 2026, by weaponxd253). You can win or lose a round because somebody never answered, so lines about what either of you said in it check that there was an answer. "Was it about me?" needs something you said about somebody you didn't name. "Your people and my people have never been in the same room" ends with your first song together. Lines about your record need one to be out.

### Producer lines and the facts

All 123 producer lines are approved and released (December 30, 2026, by weaponxd253). Before one is said, the game checks what it claims. The checks are in `studio-facts.js`, and a line names the ones it needs in `needs`.

- **Arguments.** Only a real falling-out counts: overruling them, turning down a note, or never agreeing on a song. A session that went badly, or a beat that wasn't to their taste, no longer starts "are we still fighting?". "Remember that when you overrule me" needs the last argument to be you overruling them on a song.
- **The take.** The booth keeps how far ahead of or behind the beat you were, whether you ran out of breath, how many takes a part took, and whether the kept one was an early one. "You're rushing it" needs an average of 25 ms or more early. Quick records are never told these things, because nobody timed them.
- **The song.** Notes on hooks, verses and the mix compare the song's own scores, and "cut it to six words" needs a hook longer than that.
- **The room.** The broken chair is Otis's, the radiator is in small rooms, and tape and compressors are never in your bedroom.
- **Trust.** Personal lines (`trusted`) need trust of 55, chemistry of 50, three songs, a year together, and no sore argument. Each is told once. It can come up one more time, five years later or more, and only if you have fallen out and made up since. A line for the opening-up moment can't be approved without this check.
- **Not checked, because the game doesn't record it:** how a melody sits against the verse, S sounds, distance from the mic, doubled hooks, and gaps in the drums. Those lines are only said when the score for that part is weak or strong.

`node scripts/producer-lines.mjs 5` plays 30 careers of 12 years, from 1984 to 2036, and checks every line against its own record of what happened.

### What each host puts up with

weaponxd253's idea. `tolerance.js`, **on since December 30, 2026** (`TOLERANCE.on`). Off, every interview plays exactly as before.

| Host | Appreciates | Minds |
| --- | --- | --- |
| Ray | Real stories, craft, giving credit, making peace | A shot at somebody for nothing. Answering a rival who came at you is fair |
| Mook | Jokes, big claims, picking a side | Corporate answers |
| Kai | Honesty: real stories and craft, credit a little | Contradicting yourself (2 more respect lost), or saying you never said it |
| Danny | Shots, confidence, jokes a little | Humble answers: one is barely a problem, a second really is |
| Tasha | Jokes and shots, big claims a little | Dodging |
| Dana | Craft, real stories, straight professional answers | Dodging and confronting. A shot, or denying what's on tape, is the worst |

- A full like or dislike moves the odds and the pay by what it always did. Smaller and bigger ones scale from there, and the button says which ("isn't big on this", "really won't like this").
- Really putting a host off cools them for the rest of the show: what they like counts half.
- **Measured** (70 careers, five ways of answering): average respect moves by 1.3 or less per show and hype by 3.2 or less. Going after people now cools Dana in 67% of her shows.
- Six new lines (`host-taste-001`): Kai on contradictions and denials, Dana on dodges and denials. While it's on, Kai's two lines about polite answers, Danny's about dodging and Tasha's about sweetness aren't used.

### The plan

| # | Slice | What you get | Changes the game's balance? | Your part |
|---|---|---|---|---|
| 1 | **Right person, right time** | Label heads and the five producers without a profile get their own voices. All 32 unchecked facts are checked. Offers go to different rivals. Grudging respect can be heard. Modern words leave the early years. Your approved lines go live. A report command shows coverage. | No | Review the 160 lines |
| 2 | **Who knows what** | The memory, the knowledge rule, and people who bring up real sessions, battles and interviews | No | Review about 40 lines |
| 3 | **More to say** | Lines for the emptiest moments and the people with none, in batches | No | Review about 120 lines in three batches |
| 4 | **Answer back** | Short replies on the phone and in the studio, promises and apologies | Yes, measured first | Say when to turn it on |
| 5 | **Interviews with a memory** | More reactions for each host by era, and hosts who hold you to what you said | Small, measured first | Review about 80 lines |
| 6 | **One library** | The wordings in `voice.js` move into the reviewed library, and the second system goes away | No | A spot check |

Slice 1 comes first because more lines in the current picker would only mean more lines said by the wrong person. Slices 2 and 3 can swap. Slice 6 can wait as long as you like.

**Checks for every slice:** the full test suite and all playthroughs, old saves opened, the same career compared with lines on and off, no silence on the moments that matter, and a search of every spoken line for words from the wrong year.
