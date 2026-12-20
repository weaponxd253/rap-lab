# Shared audio foundation

`audio-engine.js` owns the only AudioContext. Six gain buses (music, instrumentals,
ambient, sfx, performance, voice) feed a master gain. Settings and input latency are
stored in `raplab-audio-v1`, independently of careers. Audio starts after a gesture.
The former sound switch migrates to master mute; the apartment tone preference stays
in `raplab-sound-v1`.

The menu uses `assets/audio/soundtrack/menu-music.mp3`. The existing room tone,
interface sounds, setlist-song rhythm and mix-console reference sounds route
through their respective buses. The recording booth and Beat Lab use actual files.
Freestyle activities use the actual productions in the Phase 9.1 library described below.
Old generated beats in saved careers retain their procedural sound. Voice is a
reserved bus; no dialogue assets have been added. The mix console still uses its
existing synthesized stem references; the supplied MP3s are stereo productions,
without separate vocal, drum, bass or melody stems.

## Playing audio

```js
import {audioEngine} from './audio-engine.js';

await audioEngine.unlock(); // from a player gesture
const music = await audioEngine.play('assets/audio/soundtrack/menu-music.mp3', {
  channel: 'music', scope: 'lobby', loop: true, fadeIn: .5
});
music?.pause();
music?.resume();
music?.restart();
music?.fade(.4, .5);
audioEngine.stopScene('lobby', .3);
```

`play` returns null on a load/decode error; `lastError` contains its cause. Check the
result before starting a gameplay clock. `crossfade: seconds` fades the previous
tracks on that channel out while fading the new track in. Instrumentals are
exclusive and switch without overlap, including paused tracks and pending loads.
Stop a scene scope when leaving it to invalidate pending work and release its
sources and nodes. `dispose()` releases all tracks, buffers and the context.
Decoded buffers are cached with an eight-file limit. Procedural sounds use `synth`
so even notes scheduled in the future are stopped and disconnected on exit.

Loops use AudioBufferSourceNode loop points on the audio clock, without a
setTimeout restart. Audible musical continuity still depends on authoring matching
loop boundaries; an arbitrary full-song outro and intro may not join musically.

## Imported productions

All 29 supplied MP3s were copied without conversion or changes to the originals:
28 instrumentals in the requested style folders and one menu soundtrack. The
manifest is `assets/audio/metadata/instrumentals.json`. Its `file` paths are relative
to `assets/`. `scripts/import-audio.py` records the filename-to-title mapping and can
repeat the import from Downloads. Re-running it overwrites the initial manifest,
so preserve reviewed metadata before doing so.

Titles, game sellers, genre/mood assignments, era gates, prices, quality and
complexity are provisional game data. Producers are fictional in-game sellers,
not attribution of authorship. Licenses remain `user-supplied / pending-review`.
BPMs and initial pulse offsets are estimated from spectral attacks in the first
90 seconds by `scripts/analyze-audio.py`, using the existing local Python audio
libraries. `timingAnalysis` records the method and detected pulse count. Keys are
unknown and loop points use defaults. Every entry has `timingStatus: estimated-needs-review`; verify BPM,
first downbeat and loop boundaries against the music before treating timing or
musical loop continuity as final. Set `loopEndSeconds` to an authored end point
after this review. Empty ambient and sfx directories are reserved for later assets.

The UI filters origin decade, genre and mood and sorts by price or production
quality. Future styles are omitted at the current in-game year; older styles remain.
Locked sellers, owned beats and used beats are visible with their status. Purchases
revalidate the offer in the model; stable IDs and owned snapshots prevent another
charge even after reloading or advancing a month. Recorded songs keep the file and
timing metadata of their purchased beat.

## Rhythm timing

`rhythm.js` converts BPM into cue times with `beatOffsetSeconds` and `half`, `normal`
or `double` flow. `takes.js` uses this grid for the existing word and breath charts;
the default keeps the original half-time behavior above 115 BPM. The file starts
at zero, its first downbeat follows the offset, and four flow beats serve as the
count-in. No recording minigame redesign is included.

The booth derives elapsed time from the active playback handle and the output
device's clock. Where getOutputTimestamp is unavailable, it compensates using
outputLatency/baseLatency. Positive saved input latency is subtracted from input
and lane time; negative values compensate early input. Settings include both a
manual slider and a twelve-click tap calibration (two warmup clicks, at least four
distinct taps). Calibration never changes system volume or requests a microphone.

## Validation

`node --test audio-engine.test.js audio-catalogue.test.js` covers graph routing,
settings migration and storage failures, pause/resume/restart with loop points,
load races, scene cleanup, missing files, fades/crossfades, device clocks, manifest
files, era boundaries, filters, persistent duplicate protection and flow/offset
cue grids. Run `npm run stamp` after JS/CSS changes, then `npm test`.

## Phase 9.1: freestyle instrumentals

`assets/audio/metadata/freestyle-instrumentals.json` is the expandable freestyle
library. It references the already imported, unchanged supplied MP3s:

| Source | Library ID | Estimated BPM | Preferred activity |
| --- | --- | --- | --- |
| Freestyle_beat.mp3 | freestyle-booth | 92 | Any freestyle |
| radio_free_style.mp3 | freestyle-radio | 90 | Radio |

Both start with a provisional 0.012-second pulse offset. BPM and first-downbeat
estimates remain editable and need musical review. The two files are reused from
the Beat Lab asset directories; no second copy or independent player is created.

Add another entry to this JSON to make it selectable without editing gameplay code.
Required fields are `id`, `title`, `file` (relative to assets), `bpm`,
`beatOffsetSeconds`, `loopStartSeconds`, `loopEndSeconds` (null uses file duration),
`contexts` and `preferredContexts`. Set `contexts: ["*"]` for all activities, or a
list of activity tags. Optional `flow` is `normal`, `half` or `double`. A production
can prefer `radio`, `underground`, `battle`, `cypher`, `studio`, `practice`,
`apartment`, `media` or any future activity tag. Give it an original source filename
and explicit license/timing review status as well.

`freestyle-instrumentals.js` loads/validates the metadata, chooses at random from
eligible beats, avoids the last successfully played ID and persists that history.
Radio preference is applied after excluding the previous beat; with two productions,
successive radio sessions alternate. Explicit practice choices and locked battle
IDs can intentionally repeat. Unavailable files are skipped for another eligible
production. With none available, the activity displays a retry/leave screen and
never starts judging notes.

`freestyle-audio.js` is the shared activity transport on `audioEngine`. Its
`FreestyleAudio.start(round, options)` accepts `context`, optional `id`, `flow`,
`battleKey` and `onSelect`. It fades the Music bus to zero before scheduling the
instrumental, uses the Instrumentals bus, and returns the actual playback handle
and a retimed chart. Temporary music focus leaves saved volumes unchanged; edits
to volume while focused are respected when focus is released. The instrumental
fades at round end. Music remains ducked on results screens, then returns at scene
shutdown; apartment ambience follows the existing scene lifecycle. Music already
playing continues silently under focus and returns at its current position.

Every existing `FreestyleScene` path uses this transport: shows without setlists,
Underground nights and cyphers, rival battles and live diss responses, label-office
showcases, radio/podcast freestyle invitations, and the standalone practice booth.
`SetScene` uses it for freestyle breaks and beat-switch challenges. Ordinary setlist
songs keep their existing procedural backing. Apartment practice and separate media
challenge screens are not currently implemented; their context tags are supported
by the same scene and library for future callers.

Battles save the selected instrumental ID on `pendingBattle` and reuse it for the
whole matchup, including reloads. The opposing verse remains simulated using the
original scoring model. Both competitors' result metadata names that same beat;
no separate rival selection or audio player is used.

The existing note chart is retimed onto BPM/flow/offset seconds without changing
its words, rhyme weights, number of notes, timing windows, ratings, grades or
career rewards. Playback elapsed time comes from the device audio clock, including
the existing latency calibration. Practice offers random or explicit instrumental
selection and normal, half-time and double-time flows.

`node --test freestyle-audio.test.js audio-engine.test.js` checks selection,
radio preference, metadata expansion, battle identity and unchanged career effects,
score equivalence, missing-file recovery, cancellation during loading/decode,
music fades/restoration and nested focus ownership.
