# Phase 9.3 implementation plan and audit

## Boundaries and content policy

Extend current songwriting, recording, freestyle/audio, producer rights and career systems. No new attributes, external AI service, content studio, full slang/regional overhaul, detailed BPM/syllable sync, new recording minigame, performance animation overhaul or advanced Phase 9.7 career narrative system.

The supplied workbook contains 38 entries, `RC2-L0001`–`RC2-L0038`, all marked **Draft**. The user explicitly authorized a development-only pool while preserving Draft status. A configuration switch may enable that pool on local development hosts; production exports must physically omit unapproved packs. Existing released original game lyrics provide the approved compatibility foundation. The source XLSX remains unchanged.

## Existing systems

- `songwriting.js`: Build Your Bars, Find the Hook, Break the Pattern, Tell Your Story and diss writing; currently transient sessions, original per-build par/scoring and final `C.draft` creation.
- `lyrics-data.js`: original bar/hook banks with numeric/string legacy IDs, four subject definitions; `writing-data.js`: hook phrases, experimental cards, generic story passages, diss jabs and rival-specific lyric content. `story.js` supplies existing career evidence/templates. `takes.js` fills old/quick-write lyrics from the original bank. Freestyle word/cue banks are minigame timing content, not full song lyric generation; preserve their mechanics.
- `career.js`: write costs, song drafts, recording validation, separate Lyrics/Hook/Delivery/Production/Mix. `takes.js` uses saved lyric lines; keep its timing/scoring intact and accept the authored song structure.
- `production.js`, `beats.js`, `producer-relations.js`: Phase 9.2 ownership, rights, credits, stash, finance/royalties; `storage.js` provides stale-save checks and serialized atomic career mutations. Phase 9.2 baseline: 547 tests passing, preview/pause/restart, acquisition deduplication and stash reload verified in browser.
- Shared `audioEngine`/`audio-playback.js` already prevent overlapping instrumentals and respect saved master/channel controls.
- Existing notebook UI is inside `play.js`, closes and loses an unfinished session. Phase 9.3 must persist edits and use the supplied notebook/desk/card/icon art.
- NPC releases run in `rivals.js` at existing release events; add bounded shared-engine generation there, preserving schedule/chart decisions.

## Incremental milestones

1. **Content and import**: shared JSON schema/taxonomy; move released banks into JSON preserving compatibility IDs; stdlib XLSX import tool preserving IDs and multiline sequences; dry-run, duplicate/type/year/rating validation, Draft/Approved/Retired separation, append-only conflict rules and reports. Tests use actual source layout plus invalid fixtures.
2. **Shared engine**: approved/development pool loading; indexed selection with deterministic seeds, strict year/content/attribute/career restrictions, concept/context weighting, repetition penalties and explicit shortage explanations. Linguistic feedback is a heuristic, never a definitive artistic assessment.
3. **Persistent drafts**: concepts/style/emotion/mode/instrumental selection; configurable sections; snapshots of chosen passages; alternatives, favorites, revisions, clean/explicit variants, collaboration/inspiration metadata, ready/recorded/archive lifecycle. Atomic save failures preserve earlier state; legacy saves load without forced rewriting.
4. **Notebook/gameplay**: three approaches (assisted, interactive, spontaneous ideas), the existing four named writing activities expanded with contextual lyric/hook/narrative/experimental choices; responsive readable supplied artwork, structure edits, replacement/revision, saved-draft reopening and instrumental preview through the shared engine.
5. **Career/NPC integration**: finished draft creates an ordinary written song, retains instrumentals/producer references, determines Lyrics/Hook only, validates completeness and rights at recording; NPCs use bounded shared-engine assembly with saved lines/credits without changing release timing. Existing quick writes and pre-9.3 saves remain playable.
6. **Production/verification**: development pool physically excluded from production export, re-stamped assets/import maps, full regression tests plus browser journeys for save/resume, revisions, assisted completion and return to recording. Document source mapping, configuration, art dimensions/alpha/tile layout, migration and limitations.

## Migration requirements

New state is additive/versioned; do not recalculate previously recorded/released lyrics or scores. Snapshot text, ordering and source IDs in each draft/song. Preserve existing numeric lyric references via compatibility adapters. Do not consume a beat license during writing; consume it at the existing recording step. Reject incomplete Phase 9.3 drafts while allowing older written songs to record under the old rules. Legacy master ownership/producer credits/royalties and freestyle pools remain unchanged.
