# Artistic identity, creative chemistry and album production

What a song is, who you made it with, how a project holds together, what you become known for, and what the years keep. The player and every rival run on the same rules. Open **Laptop → Music → Open the album studio**, **Laptop → Identity**, **Song DNA** on any song, or **Creative direction** in the notebook.

All rules are pure functions over JSON state in `state.artistry` (version 1). Nothing here consumes the game's own random numbers: variation is seeded from the career, the song and the date, so a reload never changes an outcome. Every number below is game balance, not a claim about real music.

| Module | What it owns |
| --- | --- |
| `artistry-data.js` | Attributes, directions, project types, roles, statuses, events, achievements and which art each uses |
| `song-dna.js` | The sixteen attributes, their effects, producer fit, remixes |
| `producer-chemistry.js` | The stage you and a producer are at, and what it's worth |
| `studio-events.js` | The eight studio events, their choices and spacing |
| `album-studio.js` | Drafts, running order, roles and the cohesion engine |
| `signature-sound.js` | The sound ledger, identity names, eras, fan response |
| `catalog-legacy.js` | Long-term status and rediscovery |
| `artistry.js` | Connects them to the career, the calendar, rivals and achievements |
| `album-studio-ui.js`, `artistry-ui.js`, `artistry-art.js` | The screens and the crops from the supplied sheets |

## Song DNA

`profileSong` turns a song's words, beat, take, mix, concept, tone and direction into sixteen numbers. They're provisional until release and permanent after. A remix or new version (six months after release) is a separate song with its own profile; the original is untouched. Songs with an existing release in an older save get their profile once, when the career loads.

`effects` measures attributes against the song's own quality, so character helps in one place and costs in another: critics, reach, loyalty, respect, the home market, live energy and how long the plays last. A song with no direction plays as before.

## Creative direction

Twelve objectives, each with its own priorities. Set one in the notebook, in a draft's brief, or on a written song's DNA page. It can't change after recording. Diss records have their own. A direction costs a little attention everywhere else, and none is worth more than the others overall (tested).

## Chemistry

Chemistry uses the existing producer relationship. It rises with sessions, suggestions you take, compatible choices, experiments that work and shared milestones, with less gained above 60. It falls with disagreements, missed commitments, conflicting ambitions and sessions that go nowhere. It's worth −3 to +4 production. `producerFit` compares a producer's taste with your sound and direction, so the best producer isn't always the right one. A legendary partnership takes chemistry 85, six records, three hits and two years. The free house loop doesn't count.

## The album studio

**Where it starts.** The shelf opens with one way in (`suggest` in `album-studio.js`). With three or more songs it shows them as an EP, or as a studio album from six, and puts them on the desk in one press. With fewer it says how many are missing and leads to the mic or the notebook. The suggested order is only decent: a strong opener and closer, the rest in the order they were made, so moving tracks still raises cohesion. The desk always says what's still needed before the project can come out.

Drag with a mouse, pen or finger (hold briefly, or start sideways), or use the arrow buttons, or focus a track and press ↑, ↓ or Delete. Drafts save after every change, up to twelve. Up to two singles and three interludes. An album deal counts a project of at least six songs, half of them new. Opener and closer follow position; other roles are automatic unless you set them.

| Cohesion part | Weight |
| --- | --- |
| Thematic consistency | 25% |
| Track sequencing | 20% |
| Emotional progression | 15% |
| Production consistency | 15% |
| Opening and closing | 10% |
| Musical variety | 10% |
| Creative direction | 5% |

Weights are in `COHESION_WEIGHTS`. Each project type leans on some parts more, then they're normalised. **A wide range, on purpose** changes what theme and production are judged on, so a deliberately diverse album isn't marked down for its songs sounding different. In simulated careers a random order scores about 70 and a careful one 86 to 91.

| Type | Songs | Judged on | Album deal |
| --- | --- | --- | --- |
| Studio album | 6–12 | Structure, production, variety | Counts |
| Concept album | 6–12 | Narrative and theme | Counts |
| Mixtape | 6–12 | Energy, experimentation, authenticity | Doesn't count |
| EP | 3–6 | Focus and consistency | Doesn't count |
| Collaborative album | 6–12, half by one producer | Chemistry, shared direction | Counts |
| Compilation | 6–12, already out | Catalog quality and variety | Doesn't count |

Cohesion affects the review, loyalty, respect, how long album plays last, the Album of the Year award and legacy. A compilation uses songs already out. It sends some listeners back to them but doesn't relaunch them, chart separately or earn plaques, because those plays already count for the songs.

## Studio events

About one recording in three brings one of eight events, never within three weeks of the last or 24 weeks of the same one. What's likely depends on skills, the producer's personality, chemistry, fit, features, energy and how many takes you did. Each has a choice. You can decide later from the laptop, until the song comes out or the next month ends.

## Signature sound

Never chosen. Each release adds its strongest traits to a ledger. Growth depends on how often a trait appears, the quality of those records, critics, fan attention and consistency; the producer behind each trait is remembered. 55 is recognizable, 72 a signature, 88 iconic. Once you're known, a record far from your sound costs loyalty and some plays. A strong record, versatility or an announced change (a reinvention, a comeback or an experimental direction) softens it, and by the fourth record it has mostly passed. A second signature starts a new era.

## Legacy

Every release is assessed after a year and then twice a year, on age, critics, reach for its time, DNA, loyalty, hometown standing, live plays and influence. There are twelve statuses. Old records can return through anniversaries, genre revivals, remixes, live shows, documentaries, viral clips (only when social media exists), reappraisal and younger artists. Changes appear on the Phase 9.4 timeline under **Music history**.

## Rivals

Rivals' songs have DNA and directions. They build signature sounds, return to producers who worked for them, release albums scored by the same cohesion engine, slump, reinvent themselves, leave classics and influence each other and genre trends.

## Achievements

All twelve supplied badges are on the plaques wall. Thresholds are in `artistry.js` (`TESTS`). Perfect sequencing needs a sequencing score of 95.

## Checks

`artistry.test.js` covers the rules. `node scripts/album-studio-check.mjs` plays the screens in a browser (`MOBILE=1` for a phone, `SHOTS=dir` for screenshots).
