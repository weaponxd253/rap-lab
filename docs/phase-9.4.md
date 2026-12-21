# Phase 9.4 — musical eras, regional identity and industry evolution

Open the career desk (Laptop, or the existing era-appropriate desk) and choose **Music history**. The dashboard is available without buying a computer. It contains the musical landscape, genre popularity/momentum/fatigue, all twelve regional markets, the latest song's reception components, cultural influence, an uncertain forecast, reinvention controls and the fictional career timeline. Selecting a market reveals local radio eligibility and its producers. Producer buttons open the existing shared Beat Marketplace; tour planning opens the existing planner.

Artist creation now offers the six musical profiles and an exact starting year from 1984 to 2099. All twelve requested hometowns are selectable and illustrated. London, Toronto and Global / Other remain valid older choices. A 1992 New York start has a different production landscape, audience, regional taste, available technology, promotion effectiveness and revenue mix from a 2015 Atlanta start.

## Shared content and state

`music-data.js` defines six musical profiles, eighteen genres, twelve markets, six reinvention choices, artwork layouts and reception weights. These are fictional game-balance values and initial tendencies, not fixed claims about real artists or cities. New genres and market content use definitions rather than per-activity audio players or hard-coded minigames.

`music-world.js` owns additive, JSON-only `state.musicWorld` version 1. It records per-market fans/reputation/tastes, genre popularity/momentum/fatigue/peaks, release/event deduplication, the active direction, reinvention history, producer innovations, distinct cultural contributions and calendar years, local opportunity cooldowns and the latest revenue statement. Existing songs, masters, skills, licenses, credits and relationship history are retained. Initial fan migration normalizes into twelve markets without changing the existing career fan total and incorporates older touring memories. The global fan count remains the aggregate required by existing career, label and chart interfaces. Foreign touring continues to use its established demand fallback.

Numeric musical preferences blend across a three-year window centered on each era boundary, including the 2016 and 2021 splits. Established technology gates in `era.js` remain the authority for actual equipment/media arrival years. Legacy era IDs remain supported for existing saves, the sandbox and other systems; the career HUD and history page show the new musical profile. No newer production style is made purchasable before its existing audio-catalog gate.

## Trends and regional response

Monthly simulation uses its own deterministic variation, never consuming gameplay randomness. Popularity responds to the historical tendency, prior momentum, release pressure from both artist pools, breakout records, producer innovation and audience fatigue. Emerging, rising, dominant, saturated, declining and revival phases can occur. Local artist and producer activity changes a city's taste; slow diffusion shares national innovations while retaining regional history. Older genres remain available and can revive.

The normal calendar advances the landscape once per month. Repeated refreshes do not advance it again. Work per month is bounded by the configured genres and markets; UI histories retain 200 timeline entries and 24 recent releases per market. Importing a calendar jump performs at most 120 months of catch-up. Actual NPC releases retain their existing schedules and artistic ratings, choose production using regional/era/personality preferences, use the shared lyric engine with their own region/attributes, retain producer credits and contribute to the landscape.

Every completed notebook song and recording receives a provisional assessment; release reevaluates it against the current landscape. The six default weights are:

| Component | Weight |
| --- | --- |
| Songwriting quality | 30% |
| Audience compatibility | 20% |
| Production compatibility | 15% |
| Regional appeal | 15% |
| Current trends | 10% |
| Artistic originality | 10% |

Edit `RECEPTION_WEIGHTS` for new careers; each career snapshots its weights in `musicWorld.weights` so balance changes do not silently alter an existing save. The weights are normalized during evaluation. Regional audience and production tastes produce separate reception scores for all twelve markets. Discovery receives a bounded commercial modifier; the artistic quality, notebook Lyrics/Hook parts and critic score are not reduced because a genre is unfashionable. Appropriate lyric choices receive modest era-theme and regional-style preferences, while concept, content approval, year, skill and career restrictions remain enforced. Artistic experimentation remains possible outside prevailing tastes.

Releases build regional reputation with diminishing returns. New listeners are allocated by regional reception, and shows win fans in the city where they are performed. Hometown crowd draw and touring demand use those regional fans. Existing global audience numbers remain available for national career rules. Regional reputation unlocks local radio, producer introductions/collaborations, venue interest, regional touring and national crossover. Local success also exposes the region's existing NPC artist feature offers without requiring a preexisting friendship; normal feature fees and active beef restrictions still apply. A local radio slot uses the normal interview action/energy and has a six-month station cooldown. Strong regional followings can unlock regional tours before the old aggregate draw threshold. Other legacy routes remain usable.

Campaign channel effectiveness includes the blended musical era. The recorded-music payout uses an era revenue factor normalized to the existing modern balance. Its source allocation is recorded after the existing single payout, so source descriptions do not create a second payment. Shows settle separately. Producer royalty settlement still uses actual artist receipts and the existing deduplicated accrual ledger.

## Four regional producers

| ID | Character | Scene | Availability | Existing real-audio catalog entry |
| --- | --- | --- | --- | --- |
| `damon-daylight` | Damon “Daylight” Reed | Los Angeles | 1988 onward | Midnight Cypher |
| `malik-redline` | Malik “Redline” Price | Atlanta | 2003 onward | Late Session |
| `jules-low-tide` | Jules “Low Tide” Carver | Houston | 1991 onward | Southern Breeze |
| `imani-offgrid` | Imani “Offgrid” Wells | Detroit | 1996 onward | Below Street Level |

Each has independent personality, specialties, signature textures, quality/creativity/hitmaking/versatility/reputation/influence, pricing/royalty preferences, regional access and existing career progression. They join the same relationship engine, profile navigation, actual-audio previews, licensing, commissions and NPC placement simulation. Their regional reputation route is an alternative to their normal respect requirement. Style demand influences quotes and is displayed on the producer profile.

The four existing catalog records retain permanent beat IDs and original audio files; new catalog attribution associates them with these characters. Previously saved licenses, owned-beat snapshots and released song credits retain their original records. No duplicate IDs, cloned audio offerings or new audio generation were introduced. Phase 9.1 freestyle pools still use their existing free audio eligibility without marketplace purchases.

## Reinvention and cultural achievements

After three releases and either 1,000 fans or 30 respect, choose an older sound, a genuinely emerging/reviving sound, a producer from another region, a commercial direction, underground roots or an identity change. The interface previews the initial fan response. Different markets can gain or lose listeners based on their old/new taste, loyalty and versatility. The decision uses one normal writing action and 20 energy, preserves the catalog/career/relationships and imposes a six-month cooldown. It guides subsequent notebook defaults; it does not transform an existing audio file into another genre or grant a license. A cross-region choice validates the actual producer's availability before spending anything. Decisions use the same serialized, atomic persistence path as producer transactions and songwriting, including rollback on failed saves or stale careers.

Twelve supplied badges are integrated into the achievement wall and history page. The upper awards require distinct original work in underexposed sounds, multiple contribution years, regional reputation and, for the highest award, several genres. Repeating the same normalized lyric collection cannot generate another cultural contribution. High sales alone cannot unlock the cultural awards. The timeline records player and NPC releases, innovation, producer experiments, genre rises, era changes, radio appearances and reinvention; forecasts explicitly remain uncertain.

## Supplied artwork

All fourteen supplied PNGs were copied unchanged to `assets/music-history/`; `inventory.json` records dimensions and pixel formats.

| Content | Dimensions | Layout/use |
| --- | --- | --- |
| Four producer portrait sheets | 2172×724 each, RGBA | Three expressions, existing producer profile renderer |
| `cities-a.png`, `cities-b.png` | 1536×1024 each, opaque RGB | 3×2 each; twelve individually selected city illustrations |
| `era-illustrations.png` | 1536×1024, opaque RGB | 3×2 six landscape illustrations |
| `dashboard-frames.png` | 1774×887, RGBA | 3×2; SVG viewports crop the drawn borders from the unchanged atlas |
| `achievements.png` | 1448×1086, RGBA | 4×3 twelve achievement badges |
| `timeline-markers.png` | 1448×1086, RGBA | 4×3 history markers |
| `regional-icons.png` | 1448×1086, RGBA | 4×3 regional opportunity indicators |
| `identity-icons.png` | 1254×1254, RGBA | 4×4 reinvention/identity emblems |
| `lifecycle-icons.png` | 1774×887, RGBA | 4×2 illustrations for the leading sound's lifecycle |
| `trend-icons.png` | 1254×1254, RGBA | 4×4 active popularity lifecycle indicators |

Dynamic text remains live HTML with labeled controls and visible keyboard focus. Main text is 13px or larger and metadata is at least 12px. Markets use the supplied illustrations rather than shared destination placeholders. The dashboard collapses to one column on narrow screens and respects reduced motion. Opaque city/era illustrations have corner alpha 255; other supplied assets have corner alpha 0 (the timeline sheet has a nearly transparent alpha 1 corner). No additional artwork is required for this phase.

## Validation

Final verification: **591 tests passed, zero failures**. The production export check also passed: the output retains 199 approved released lyric passages and physically excludes the 38 development-only Draft entries. Import maps and asset hashes are current.

`music-world.test.js` checks era continuity, exact-year starts, all twelve markets, fan conservation and older tour migration, regional reception and configurable weights, deduplication and repeated-lyric protection, player/NPC/producer influence, fatigue and genre lifecycle, calendar bounds, era eligibility, NPC preferences, local shows/radio, the four catalogs, reinvention preservation/costs/rollback, revenue allocation, cultural achievement requirements and existing recorded song preservation. The touring regression now exercises actual regional fans instead of directly changing the superseded touring-memory counter.

Browser verification covered the existing career migration, the Music history tab, all twelve city cards, navigation from Atlanta to Redline's real-audio catalog/profile, desktop and 390px layouts, creation of an exact 1992 New York career, the pager/desk/golden-era environment, writing/recording/releasing through the existing workflow, the six reception components and persistent regional ratings after reload. A sample release earned 7 hometown reputation and 5 in Atlanta; its artistic quality and critic review stayed separate. No console errors were observed. A core landscape-only benchmark advanced 600 monthly ticks (50 years) in 31ms in this workspace, with the timeline capped at 200 entries and approximately 41KB of serialized landscape state; this does not include the rest of the career simulation.

Phase 9.5 detailed BPM/syllable timing, Phase 9.6 recording redesign and later advanced lyrical narratives remain separate. Shared audio cleanup, freestyle mechanics, the existing recording workflow and Phase 9.3 Draft approval policy remain in place.
