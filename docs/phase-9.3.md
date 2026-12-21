# Phase 9.3 — shared lyric library and persistent notebook

## Playing and development content policy

Run `npm start` and open the local game. The apartment Notebook opens **Build Your Bars**, **Find the Hook**, **Tell Your Story**, **Break the Pattern**, and saved drafts. Choose concepts, style, emotional direction, approach, structure and an owned instrumental (or the free house loop). Edits save as you make them; leaving and reloading preserves them. Keeping a new song spends the existing writing action and energy. Reopening/revising an unrecorded saved song does not charge another writing action or reroll its initial pen. Recorded lyrics remain preserved.

Three approaches share the same selection service: assisted construction, interactive passage choices and faster spontaneous ideas. Spontaneous writing uses the existing Freestyle/Wordplay/Flow/Delivery/Creativity ratings; it introduces no new rhythm game or advanced audio synchronization. You can preview the chosen instrumental through the shared audio engine. Leaving, changing beats or closing career playback cancels pending/active previews and releases music focus.

The supplied workbook's **38 entries remain Draft**. Per the user's instruction, `lyric-config.js` enables them only in local development (`localhost`, `127.0.0.1`, IPv6 loopback). Set `allowDraftContentInDevelopment:false` to test the approved-only experience. Development entries are visibly marked; no source workbook cell was edited or promoted.

`npm run build` creates the static production site in `dist/`. It forces the Draft setting off, removes development pack registrations, physically excludes review/unregistered lyric packs, validates every included entry is Approved, and stamps the exported scripts/import map. Production contains the **199 previously released original passages**. The 38 development passages are absent from that output. Do not deploy the development source tree as the production artifact. Existing saved development drafts retain their snapshots, but unapproved lyrics cannot be newly recorded in an approved-only runtime.

Production has fewer covered themes than development. Sparse concepts report insufficient material; the engine does not fabricate passages, substitute unrelated topics or silently fill verses with the same line. Shorten a section, choose a suitable second concept, select an intentional callback, or import more approved content. Chorus repetition and explicitly repeated sections remain supported.

## Content architecture

| File | Responsibility |
| --- | --- |
| `assets/lyrics/schema.json` | Shared type/category vocabulary, 25 concepts, 15 styles, 16 tones, structures, aliases, attributes and event IDs |
| `assets/lyrics/manifest.json` | Approved and development pack registrations |
| `assets/lyrics/packs/legacy-001.json` | 199 migrated released passages; explicit approval basis is previous release |
| `assets/lyrics/review/starter-001.draft.json` | 38 workbook passages, preserved `RC2-L0001`–`RC2-L0038` IDs and Draft status |
| `assets/lyrics/legacy-snapshot.json` | Original released bank records and legacy numeric/string IDs for compatibility |
| `lyric-library.js` | Pack validation, development policy, indexed eligibility/weighted selection and heuristic feedback |
| `song-drafts.js` | Persistent assembly, structure/revision/favorite management, completion and NPC/quick-write integration |
| `songwriting.js` | Existing minigame rules retained; exposes the shared draft API and preserves classic diss scoring |
| `lyric-notebook.js` | Notebook renderer, dynamic text, art atlas cells and accessible controls |
| `lyric-language.js` | The existing approximate syllable helper, shared without changing its algorithm |

Entries support bars, connected couplets, four-bar sequences, verses, hooks/choruses, intro/outro/bridge/ad-libs, diss/response, story and career material. Optional metadata covers styles/concepts/tones, inclusive eras, regions, rhyme scheme/groups, syllable estimates, difficulty, existing attribute requirements, event triggers, explicit status, narrative stage/sequence, motifs/devices, clean variants and extensions. Missing older optional fields receive safe defaults. Approved pack loading rejects unapproved records. Retired entries never enter a selection pool.

New content in an existing category needs JSON/manifest changes only. New authoring vocabularies can be added in the schema; unsupported keys fail validation rather than being guessed. The runtime needs neither Excel nor an AI service.

## Workbook import

The importer uses Python 3's standard library. It reads the workbook's title/header layout, sparse cells and shared/inline strings, preserving IDs and ordered multiline passages. It never executes formulas or workbook instructions. The `Field Guide` is authoring context, not a source of gameplay commands. `Party` maps to celebration, `Struggle` to financial struggle, `Hustle` to ambition, and authoring style labels map to the documented schema IDs. Inclusive year limits, including the workbook's 2035 placeholder, remain as authored.

```powershell
# Validate without writing anything (including reports):
python scripts/import-lyrics.py "C:/Users/Xavier/Downloads/Rap City 2 - Lyric Library.xlsx" --development --dry-run

# Export reviewed status-separated records; explicitly permit appending new IDs:
python scripts/import-lyrics.py "C:/Users/Xavier/Downloads/Rap City 2 - Lyric Library.xlsx" --development --append --report docs/lyric-import-report.md
```

Approved entries go to `packs/<pack>.json`; Draft/Retired entries go to separate `review/` packs only with `--development`. Only Draft review packs register for development playback; Retired packs do not. The manifest is appended while retaining earlier registrations. Duplicate IDs, normalized duplicate text, invalid types/categories/years/ratings, connected-passage length errors and conflicting existing content stop the import before any content write. Identical IDs/content are skipped even if their source row moved. Dry-run prints a readable plan and writes no files.

For a future review, change the relevant workbook rows to Approved **after actual review**, then run with `--promote-approved --append`. This explicit option preserves each earlier Draft snapshot under `review/history/`, moves the stable ID into its approved pack and records the transition in the report. It is not used for the current 38 Draft entries. Other conflicting same-ID rewrites remain refused; preserve stable IDs and use an explicit reviewed migration when changing previously published material.

Additional supported columns include `Regions`, `Phonetic rhyme group`, `Syllables`, `Narrative stage`, `Sequence ID`, `Sequence position`, `Motifs`, `Devices`, `Sections`, `Attribute requirements` (JSON object), `Variant of`, `Clean variant ID`, and `Extra metadata` (JSON object). New corpus additions require no game-engine edit. The initial report is [lyric-import-report.md](lyric-import-report.md).

## Selection and approximate writing feedback

Selection indexes content by section/concept before applying artist ratings, exact career evidence, year, region, clean/explicit restrictions, target and available section space. It then weights primary/secondary concepts, style, emotional direction, instrumental genre/mood, tagged continuity, rhyme context and earlier use. Seeds include draft revision/section, keeping resumed choices deterministic. Nonessential style/tone preferences may broaden; required eligibility and topic relevance remain enforced.

Repeated passages/opening phrases and recent concepts are tracked without permanently exhausting the library. Artist-specific NPC history is separate from the player's. Assisted verses avoid repeating a selected passage within that verse; hooks and explicit section repeats allow intentional repetition. Favorites and preserved alternatives support callbacks and reuse.

Feedback distinguishes tagged end/multisyllabic rhyme, possible spelling-based near rhyme, tagged internal rhyme/assonance, approximate alliteration, theme/tone, narrative sequence metadata, complexity, repetition and experimentation. It is deliberately described as a heuristic. Free experimental connections can draw strength from Creativity/Versatility instead of mandatory end rhyme. Hook quality uses Hitmaking/Creativity/Versatility/Flow, thematic/emotional fit, simplicity and moderate repetition; it remains separate from lyrical artistry. Hook repetition is excluded from verse originality penalties. There is no single displayed compatibility score that identifies every best choice.

Quality uses the game's existing `skill(rating)` scale and bounded writing adjustments. It does not assign permanent attribute bonuses. Only Lyrics/Hook are set by writing; Delivery, Production and Mix keep their existing workflows. No detailed syllable-to-BPM alignment was added.

## Drafts, rights and recording

`state.songwriting` is additive/versioned: drafts, saved classic diss sessions, usage memory, favorites, concept history and bounded NPC history. Each authored draft saves its brief, instrumental snapshot, sections/passages, alternatives, collaborators/inspiration, revision history and status. Passage text is copied into the draft and completed song, so subsequent content pack changes do not rewrite either. The original legacy IDs remain in `lyrics-data.js`/`writing-data.js` compatibility adapters.

Sections can be added, removed, moved, repeated, resized or made optional: intro, verse, hook, pre-chorus, bridge, outro, guest verse, instrumental break and ad-libs. Instrumental breaks need no lyrics. Narrative focus is optional and can be nonlinear. A verse-only structure is valid; a commercial chorus is not mandatory. Clean variants can replace explicit passages when linked in metadata. Disabling explicit content preserves selected text but requires cleaning it before readiness.

Edits use the same cloned, serialized, atomic career transaction path as Phase 9.2. Failed/stale saves do not publish partial draft or financial changes. A first completion spends the existing writing action once; repeating completion of the same saved version does not create another song or charge. Revisions preserve existing song references. Alternatives are bounded to eight per section, history to 30 events, favorites to 100, active drafts to 30, sections to 16 and section length to 32 lines. Archiving frees active capacity without deleting the saved work; the browser lists additional drafts in batches.

Classic **The Counterattack** keeps its strategy, truthful/rumor ammunition, scoring and rewards. Its session/pool/picks now persist, can be reopened/archived, and completion is idempotent. Its saved words enter recording as an authored verse rather than being silently padded with unrelated passages.

No beat license is consumed during writing. Readiness checks that the selected instrumental has an unused song right. At recording, existing `beats.js` validates/consumes that right and assigns producer credits/budget independently of the lyric credits and song masters. Revised/incomplete modern drafts are blocked before recording costs are spent. Pre-9.3 songs remain recordable under the earlier fallback rules.

The take engine accepts saved vocal sections and normalizes its existing delivery weighting for custom structures. Its note timing, audio clock, calibration, input mechanics and rewards are unchanged. Optional empty sections and instrumental breaks produce no invented lyric cues. Freestyle instrumental pools remain purchase-independent.

## NPCs, events and achievements

At actual NPC releases, the same selector builds bounded persistent lyrics from that artist's ratings, personality, instrumental, year and own known evidence. Existing release schedules, critic rolls and chart behavior remain intact. It adds lyric credits and remembers material/concepts; it never charges the player. Repeated processing of a completed lyric snapshot preserves it. Quick writes also receive persistent lyric snapshots without changing their established pen roll.

Career references use actual existing evidence: past deals, recorded rival rounds/incoming disses, the Young Kade friendship state, producer/label dispute history, live badges and milestones. A hiatus reference stays unavailable without a recorded hiatus/return event. No new rivalry, memory, artistic-identity or advanced Phase 9.7 narrative progression system was introduced.

The supplied achievement atlas now provides **The first page**, **Second thoughts**, and **A story to tell** on the existing achievements wall. They reward completion/revision/release milestones once and add no permanent rating boosts.

## Artwork audit

Supplied PNGs were copied unchanged to `assets/songwriting/`; two repeated attachments were represented once. [inventory.json](../assets/songwriting/inventory.json) records actual dimensions, RGB/RGBA, corner alpha, grid layouts and sampled internal boundaries. Backgrounds are opaque RGB; notebook/props/atlases use RGBA. Alpha at atlas corners is 0 or 1. Some supplied icon/frame flourishes touch internal grid boundaries; normalized clipped cells keep drawing inside their controls. No automatic background removal, resampling or AI image editing was applied.

| Art | Dimensions | Grid/use |
| --- | --- | --- |
| `workstation.png`, `suite.png` | 1672×941 | Apartment/professional writing environments |
| `notebook.png` | 1536×1024 | Dynamic two-page notebook; single-column paper layout on narrow screens |
| `notebook-progress.png` | 1536×1024 | 3×2 physical draft progression |
| `accessories.png` | 1254×1254 | 4×4; small headphones/desk props |
| `lyric-cards.png` | 1536×1024 | 2×4 choice frames |
| `verse-cards.png` | 1536×1024 | 3×4 written-passage frames |
| `structure-icons.png` | 1254×1254 | 4×4 navigation |
| `concept-icons.png` | 1254×1254 | 5×5 concepts |
| `style-icons.png`, `emotion-icons.png` | 1254×1254 | 4×4 style/emotion direction |
| `activity-icons.png` | 1536×1024 | 3×2 songwriting activity emblems |
| `rhyme-icons.png` | 1254×1254 | 4×4 contextual indicators |
| `narrative-cards.png` | 1774×887 | 3×2 stage illustrations |
| `attribute-icons.png`, `achievement-icons.png` | 1448×1086 | 4×3 attribute/achievement cells |
| `feedback.png` | 1774×887 | 4×2 subtle feedback effects |
| `draft-icons.png` | 1254×1254 | 4×4 saved-draft tools |
| `mentor.png` | 2172×724 | 3×1 expression strip, reserved until a mentor character is defined; no new character invented merely to consume the art |

All lyrical text stays dynamic. Controls have labels, keyboard support and visible focus; selected passages can be revised directly. Main lyric cards use 16px text and metadata remains at least 12px. Props are small, and the environment remains behind the notebook. Reduced motion retains immediate controls. Optional art follow-up: isolate a few source icon flourishes into padded cells if a later art pass changes atlas layouts. Phase 9.2's separate missing-art plan remains in [phase-9.2.md](phase-9.2.md#art-inventory-and-next-art-pass).

## Verification and boundaries

`npm test` covers legacy songwriting/recording/career/producer/audio behavior plus new selection policy, schemas, language feedback, deterministic choices, content restrictions, persistence failures, revisions, structure changes, rights, explicit/clean variants, assisted shortages, classic saved diss sessions and NPC snapshots. Importer tests use portable sparse XLSX fixtures to check status separation, duplicate IDs/text, validation, dry-run, append conflicts and explicit approval-history preservation. Production export tests confirm no review files, forced approved-only configuration and fresh import-map hashes.

Verification: all 574 tests passed. Browser checks confirmed persistent draft edits after reload, development badges, assisted completion, the selected beat carried into recording, authored verse/hook ordering, recording completion and preserved recorded text. Desktop and 390px layouts were checked without horizontal overflow. A browser-discovered booth estimate issue was fixed to use the authored section weights; the focused 33-test recording/draft/polish suite and production export check passed afterward, and the booth displayed a finite delivery estimate with no stray null text or console errors.

Phase 9.5 BPM/syllable alignment, Phase 9.6 recording redesign, Phase 9.7 advanced career narratives, full slang/region rewrites, signature identity progression, live animation changes, external AI lyric generation and the full AI Content Studio remain outside this implementation.
