# Phase 9.2 — producers and production marketplace

Implemented on the existing Beat Lab, shared audio engine, industry relationships, career finances, recording, label recoupment and NPC release simulation. Freestyle audio remains independent: neither `freestyle-instrumentals.json` nor its selection/permission rules require marketplace ownership.

## Profiles and content

`producer-data.js` defines stable producer IDs, names, portraits, regional backgrounds, active years, tiers, specialties, quality/creativity/hitmaking/versatility, reputation/influence, personality, pricing preferences, career requirements and signature characteristics. Tez, Otis, Nia/Metro District, DJ Echo and Leon reuse existing fictional characters; Mara Vale is new content. Ken Aoki remains the existing mix engineer.

Player/NPC placements grow producer earnings, reputation, influence, demand and genre focus. Underground producers can become established. Demand affects prices and eases toward baseline each month. New producers use these content definitions; new audio uses the existing JSON manifest and needs no gameplay-specific player.

`assets/audio/metadata/instrumentals.json` adds `artwork`, `acquisitionTypes` and optional `promo` fields to existing audio entries. Keep producer IDs aligned with `producer-data.js`. A catalog entry also retains all earlier BPM, offset, looping, mood, era and provenance fields. New style mappings still belong in `audio-catalogue.js`; adding an instrumental in an existing genre needs only metadata and its file. Availability respects both instrumental/style origin and producer career years; old instrumentals remain usable later, including after producer retirement.

The marketplace lists real-file catalogs, search, origin-era/genre/mood filters, price/quality sorting, artwork, owned/used status, career requirements and producer navigation. Profiles show industry relationship dimensions and collaboration history. Stash includes acquired and used beats; recording retains the existing six-unused-beat capacity. Existing generated beats, house loops and gifts remain compatible.

## Rights, acquisition and persistence

`production.js` owns JSON state under `state.production`:

| Record | Meaning |
| --- | --- |
| `rights` | Artist-specific licenses: type, allowed song count, songs used, producer, royalty terms and transaction ID |
| `ownership` | Exclusive instrumental ownership; earlier valid leases are retained |
| `transactions` | Permanent artist/label/producer/NPC audit entries for licenses, gifts, escrow, refunds and royalties |
| `commissions` | Brief, catalog match, delivery date, escrow and state |
| `producers` | Career earnings, placements, hits, demand and genre specialization |
| `accruals`, `settlements` | Actual partnership-song plays and monthly royalty statements |

The six data-defined acquisition types are free promotion, nonexclusive, exclusive, custom commission, label funding and royalty partnership. Each currently allows one recorded song. Buying exclusivity prevents subsequent incompatible acquisitions by the player and simulated artists while preserving earlier leases. An outstanding commission reserves the matched audio against an exclusive sale. A player cannot accidentally acquire the same beat again, even after using it. Label funding uses a monthly contractual production budget (default $4,000), increases recoupable label balance and leaves the artist wallet intact. Distribution contracts do not qualify.

Beat rights never assign song masters: `song.productionRights`, `song.producerCredits` and `song.productionBudget` are separate from existing `song.masters`, `song.owner` and `song.label`. A royalty partner receives the agreed percentage of actual artist streaming receipts attributable to that song, after existing label recoupment/artist splits and management deductions. No artist receipts means no producer payment. Monthly settlement and transaction IDs prevent a second payment.

Marketplace mutations run under a same-origin Web Lock. Rules execute on a cloned career, then commit one localStorage career snapshot. Failed writes or stale `updatedAt`/production revisions reject before publishing wallet, rights, inventory, action or relationship changes. The in-memory publish preserves existing song/session references. Ordinary scene saves also reject overwriting a newer production revision. Browsers without Web Locks report the unsupported transaction capability; they can still browse and preview. Use a current browser and the existing localhost server. `production.js` accepts an injected synchronous `persist(draft)` adapter for other hosts/tests.

Legacy owned beats migrate once to grandfathered valid rights; old exclusives establish a sale lock. No preexisting song ownership or earned rewards are rewritten.

## Relationships and opportunities

`producer-relations.js` extends the existing industry engine: trust, professional respect and loyalty stay in that engine, alongside producer-specific creative chemistry, business satisfaction, completed collaborations and history. Payment improves a producer relationship at most once a month. Song/event IDs deduplicate collaboration, release and achievement rewards. Missed/canceled studio appointments, canceled commitments and creative disputes reduce appropriate dimensions.

Trust and business satisfaction improve negotiated prices; trust opens custom requests; trust, chemistry and completed recordings open royalty partnerships. Strong trust/chemistry/loyalty plus four completed collaborations unlock signature partnership terms: a further 20% reduction in partnership upfront cost and a 30% reduction in its producer royalty rate. Existing producer-exclusive offers and studio invitations remain supported. Three completed producer collaborations plus a released record unlock **In good company** on the achievements wall.

## Commissions

A brief specifies producer, genre, mood, BPM, maximum budget and 1–12 delivery weeks. The system matches only that producer's existing, available file-backed catalog: compatible requested genre, exact mood when specified, tempo within 6 BPM and quoted custom cost within budget. It reserves a suitable match and holds the quoted cost in refundable escrow. No suitable match produces an explicit decline message and a named alternative to review, with no charge. Nothing generates new audio or silently substitutes an unsuitable track.

States are `pending` → `completed` (delivered for review) → `accepted` or `declined`; pending/completed requests can also be `canceled`. Acceptance creates stash/usage rights without another charge or action cost. Decline/cancellation refunds escrow exactly once. Failed acceptance saves leave the request delivered and escrow intact. A missing audio file prevents marketplace purchase/acceptance; preview reports unavailable audio. A delivered request with unavailable audio can be declined/refunded.

## NPC releases and cost

Each actual NPC release picks from active producers and affordable available beats, favoring styles suited to its existing personality. It draws from file-backed catalogs and the existing monthly generated NPC catalogs, so finite imported audio does not exhaust a long career. It records a license, credit and producer earnings/placement success, with no charge to the player. Exclusive locks apply. NPC and player release pages show producer credits. No additional per-day artist×beat simulation runs: work occurs only on actual releases (bounded producer catalogs) and commission/calendar ticks. Permanent rights/audit history remains available; the UI pages ledger entries in batches of 50.

## Audio behavior

All previews use `audio-playback.js`/`audioEngine`, with the existing exclusive instrumental channel, transport, master/channel volumes and persisted audio preferences. Marketplace entry fades the music bus; preview waits for that fade. Leaving or closing career playback stops both pending and active previews, releases music focus, and restores normal home sound. Pause/resume/restart share the same transport. Missing catalog loads expose retry; missing preview files show a message. Imported audio retains its supplied licensing/provenance review status: fictional in-game acquisition does not change the source-file rights metadata.

## Art inventory and next art pass

Existing assets were checked on disk. No external image or audio generation was added.

| Need | Existing reuse / current presentation | Next art work |
| --- | --- | --- |
| Producer portraits and expressions | Tez: `npcs/producer/portraits.webp`; Otis/Nia: `producers/.../portraits.webp`; Echo: `live/people/dj-echo/portraits.webp`; Leon: `execs/leon-mercer/portraits.webp`. Neutral/pleased/skeptical selected from relationship. | Mara Vale needs `producers/mara-vale/portraits.webp`: 2000×667 transparent strip, neutral/pleased/skeptical. Currently explicitly uses `ui/industry/producer.webp`. Ken's existing portraits remain in mixing. |
| Instrumental cover artwork | Existing `covers/art/0.webp`–`15.webp`, referenced explicitly in metadata | Individual cover commissions optional; current images are reused, not bespoke per instrumental. |
| Marketplace interface frame | Existing `studio/panel.webp` is inventoried; responsive marketplace uses a CSS studio frame to fit expanded controls | Optional dedicated responsive marketplace frame; preserve readable text and small-screen scrolling. |
| Marketplace icons | Existing `studio/icons.webp`, `ui/industry/producer.webp`, industry/HUD icon libraries | Optional dedicated search/cart/stash set; controls currently use clear text labels. |
| Producer chemistry icons | `ui/relationship-icons.webp` exists; profile dimensions currently use text/numeric indicators | Dedicated chemistry/business-satisfaction pair is missing. Plan transparent 96px icons consistent with industry art. |
| Licensing documents | Existing `ui/documents.webp`, `ui/docs/offer.webp`, `signed.webp`, `statement.webp`, `audit.webp` can be reused | No instrumental-specific illustrated agreement yet; terms and transaction ledger are functional text. |
| Licensing badges | Existing generic document/industry art; current licenses use explicit names | Six missing 96px badges: promo, nonexclusive, exclusive, custom, label-funded, royalty partnership. Add `ui/licenses/<type>.webp` in the next art pass. |
| Custom production clipboard | Existing studio notebook/panel props, functional brief form | Dedicated `studio/production-clipboard.webp` is missing; plan a blank transparent prop with no baked-in UI text. |
| Producer environments | `backgrounds/home-studio.webp`, `pro-studio.webp`, `studio-elite.webp`, `beat-lab.webp`, `content-studio.webp` | Distinct Mara/Echo personal rooms optional; existing art covers every current producer profile. |
| Achievement badges | Existing `ui/badges/*.webp`; **In good company** reuses the recording badge explicitly | Dedicated `ui/badges/producer-collaborator.webp` is missing. Plan a 128px transparent collaboration emblem and replace the fallback `art` content field. |

Art-only follow-up should replace these documented placeholders without changing producer IDs, rights, transaction logic, audio files or save compatibility.

## Verification

`node --test production.test.js` covers real content paths, availability years, successful/failed/stale commits, duplicate transactions, funds/eligibility, promotion, exclusive vs earlier leases, label recoupment/budgets, song rights vs masters/credits, relationship anti-farming, signature terms, commission lifecycle/escrow/refunds/matching, royalties, NPC credits/progression, old saves and independent freestyle access. The full `npm test` suite retains recording, career, industry, finance, mixing, freestyle and audio-engine regression checks. Run `npm run stamp` after JavaScript/CSS changes.
