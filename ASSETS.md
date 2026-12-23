# Assets

Art lives in `assets/`, primarily as WebP. The supplied Phase 9.3 PNG artwork is preserved unchanged in `assets/songwriting/`. Sources: provided by the project owner. Before any public or commercial release, confirm the license or terms of the tool used to make each file, and that no character reads as a specific real person.

## Homes

`assets/homes/` holds five rooms (1672×941), six exteriors (800×450), property icons and small props. `assets/npcs/realtor/` is the real estate agent. Made by `scripts/cut-home-art.py` from the originals in `content/art/phase11/homes/`. All in use, apart from a few icons.

`assets/artist/` holds the three walking artists cut into layers (face, hair, hat, top, T-shirt, chain, hands, trousers, shoes) for walking and for portraits. `assets/fashion/` holds the occasion pictures and wardrobe icons. Made by `scripts/cut-artist.py`, which also writes `artist-art.js`. The originals in `content/art/phase11/fashion/` also hold bodies, hair, clothes, shops, five characters and badges that are waiting for later slices.

## Backgrounds

All rooms are 1672×941 and drawn front-on. Scenes use them at 1:1, so characters also draw at 1:1.

| File | Room | Planned use | In use |
|---|---|---|---|
| `backgrounds/bedroom.webp` | Bedroom studio | Starting home base, studio tier 1 | Yes, career home |
| `backgrounds/home-studio.webp` | Basement studio | The bedroom booth once you own three pieces of gear | Yes |
| `backgrounds/pro-studio.webp` | Pro studio with plaques | Studio tier 3 | No |
| `backgrounds/radio-room.webp` | Radio studio, neon | The Drop (single promotion) | Yes |
| `backgrounds/radio-local.webp` | Wood-panelled radio room | The Corner (local radio) and its freestyle | Yes |
| `backgrounds/podcast-red.webp` | Red leather podcast set | Off the Record (underground podcast) | Yes |
| `backgrounds/podcast-purple.webp` | Purple velvet podcast set | Spill Session (pop culture podcast) | Yes |
| `backgrounds/radio-national.webp` | National radio studio | Pulse 104 Mornings and its freestyle | Yes |
| `backgrounds/label-office.webp` | Label executive office | Foundation Records' office | Yes: Foundation showcases |
| `backgrounds/label-boardroom.webp` | Skyline boardroom with platinum plaques | Sterling Music Group's office | Yes: negotiating with Sterling |
| `backgrounds/label-loft.webp` | Brick loft office with vinyl | Concrete Crown Records (Bishop) | Yes: Concrete Crown showcases |
| `backgrounds/label-creative.webp` | Office with whiteboard and purple posters | Crossline Entertainment | Yes: Crossline showcases |
| `backgrounds/label-lobby.webp` | Label lobby with reception desk | The "Record label" city pin, and Neon District Music | Yes: Sterling and Neon District showcases |
| `backgrounds/label-meeting.webp` | Small meeting room, contracts on the table | Contract review with the lawyer | No |
| `backgrounds/venue.webp` | Underground venue | Freestyle booth, shows, beef | Yes |
| `backgrounds/venue-mic.webp` | Mic stand cut from `venue.webp` | Drawn in front of the artist at (800, 300) | Yes |
| `backgrounds/writing-desk.webp` | Bedroom writing desk, notebook open | Writing sessions (docs/career-mode.md section 14) | Yes: the notebook |
| `backgrounds/writing-desk-lux.webp` | Penthouse office desk | Writing sessions after you've made it | Yes: with your own label or $250K |
| `backgrounds/beat-lab.webp` | Brick-walled beat lab with MPC and turntable | Otis Grant's local studio; the Beat Library's room | Yes |
| `backgrounds/booth.webp` | Vocal booth, foam walls | Recording at the local and pro studios | Yes |
| `backgrounds/booth-elite.webp` | Vocal booth, wood and purple light | Recording at the elite studio | Yes |
| `backgrounds/studio-elite.webp` | Elite control room with synths | The elite studio | No |
| `backgrounds/mixing-desk.webp` | Mixing console facing the booth | Mixing, and Ken Aoki | Yes: the mixing console |
| `backgrounds/computer-desk.webp` | Bedroom desk, CRT computer and dial-up modem | Forums and blogs from about 1998; the 2000s "computer access" screen | No |
| `backgrounds/content-studio.webp` | Purple content room: ring light, plaques, streaming desk | The Wave: livestreams and posting, once you've made it | No |
| `backgrounds/radio-classic.webp` | Wood-panelled radio studio with turntables and carts | The Corner until 2000, Off the Record before podcasts (`interview.room`) | Yes |
| `backgrounds/magazine-office.webp` | Magazine newsroom, cover art on the walls | The Vinyl Room; magazine campaigns and cover stories | No |
| `backgrounds/tv-studio.webp` | Television talk-show set | The Daily Current and The Spotlight: national TV appearances | No |
| `backgrounds/blog-office.webp` | Blogger's desk, two monitors, CDs everywhere | The Heat Check banner while it's Rohan Mehta's blog, 2004–2013 (`charts.js`); later Culture Wire and the 2000s blogs | Yes |
| `backgrounds/podcast-studio.webp` | Video podcast set, two chairs, neon waveform | Off the Record as a video podcast from 2014 (`interview.room`) | Yes |
| `backgrounds/record-store.webp` | Neighbourhood record store | The City Countdown banner before 2004 (`charts.js`); later physical releases and in-store signings | Yes |
| `backgrounds/street-merch.webp` | Folding table of CDs outside a venue at night | Street teams, selling tapes and CDs hand to hand | No |
| `backgrounds/city-map.webp` | City map | Clickable hub | Yes: the opening titles, the door's "Where to?" map and the legacy screen |

## Characters

**New character art follows [docs/character-system/MASTER_SPRITE_SPEC.md](docs/character-system/MASTER_SPRITE_SPEC.md)**, and passes `python3 scripts/check-sprites.py`.

Player looks are in `assets/looks/<id>/`, other characters in `assets/npcs/<id>/`. Each is listed in `looks.js`, and `looks.test.js` checks every file's size.

| Folder | Character | In use |
|---|---|---|
| `looks/hoodie` | Player look: hoodie (default) | Yes |
| `looks/beanie` | Player look: beanie | Yes |
| `looks/flannel` | Player look: flannel | Yes |
| `npcs/interviewer` | Danny Vance, host of The Drop and the city's instigator (portraits in use, sprite not yet) | Yes |
| `npcs/producer` | Tez Morrow, the local producer who guides a new career | Yes: messages, and a visit after your first demo |
| `npcs/rival-01` | Rival, proposed as King Dre (has a sprite sheet) | No |
| `npcs/leather-jacket` | The first player look, now retired from play. Saves that used it (`look-01`) load as the default look | No |

Cleanup done on import:

- `looks/hoodie/sprite.webp`: the original had a semi-opaque white background and a grey drop-shadow halo. Both were removed by an opacity cut and an edge peel; a few tiny grey specks remain in enclosed gaps, such as between the legs. A re-export with a truly transparent background would be cleaner.
- `looks/*/portraits.webp`: repacked so each portrait sits centred in its own 666 px frame, bottom-aligned. The beanie strip's portraits overlapped at the thirds, and it was 666 px tall.

## Hosts

Interview hosts only need a portrait strip (same format as below), in `assets/hosts/<id>/portraits.webp`. They are listed in `HOSTS` in `interview.js`, and `interview.test.js` checks each file's size.

| Folder | Host | Show |
|---|---|---|
| `hosts/ray` | Ray Booker | The Corner |
| `hosts/mook` | Big Mook | Off the Record |
| `hosts/kai` | Kai Reyes | Off the Record |
| `hosts/tasha` | Tasha Monroe | Spill Session |
| `hosts/dana` | Dana Ruiz | Pulse 104 Mornings |

## Rivals

Portrait strips in `assets/rivals/<id>/portraits.webp` (neutral, positive, negative). In use since the beef slices (docs/career-mode.md section 7). Bishop waits for labels.

| Folder | Rival |
|---|---|
| `rivals/saint` | Saint, the lyrical purist |
| `rivals/rico-v` | Rico V, the commercial superstar |
| `rivals/young-kade` | Young Kade, the day one |
| `rivals/nyx` | Nyx, the battle rap specialist |
| `rivals/crash` | Crash, the controversy seeker |
| `rivals/bishop` | Bishop, the industry mogul |

## Label executives and industry

Portrait strips in `assets/execs/<id>/portraits.webp` (neutral, pleased, skeptical). Listed in `labels.js`; `labels.test.js` checks each file exists. The four label heads appear on label cards, showcases and offers, and Theo Banks texts you. Andrea Wells reviews contracts at the negotiating table. Julian Hale texts independents and manages them (slice 5). New faces you can sign to your own label reuse the looks the player didn't pick and the leather-jacket NPC. Bishop uses his rival strip.

| Folder | Character | Role |
|---|---|---|
| `execs/victor-sterling` | Victor Sterling | Head of Sterling Music Group |
| `execs/celeste-moreau` | Celeste Moreau | Head of Crossline Entertainment |
| `execs/rafi-ortiz` | Rafael "Rafi" Ortiz | Head of Neon District Music |
| `execs/marcus-reid` | Marcus Reid | Head of Foundation Records |
| `execs/theo-banks` | Theo Banks | A&R scout, the scouting feed |
| `execs/andrea-wells` | Andrea Wells | Entertainment lawyer |
| `execs/julian-hale` | Julian Hale | Artist manager (independent path) |
| `execs/mateo-reyes` | Mateo Reyes | Manager in the phase 7 contacts (role to settle: see docs/career-mode.md section 15) |

## Industry politics (phase 7.6)

Planned in docs/career-mode.md section 17. Transparent WebP unless marked opaque. Sheets get cut into single pieces when a slice uses them.

### People

Portrait strips in the same format as the label heads above (neutral, pleased, skeptical). The supplied strips started with the pleased face, so the first two frames were swapped to match `EXPRESSION_X` in `ui.js`. In use since slice 1: listed in `industry.js` (`industry.test.js` checks each file), shown in phone contacts and message threads.

| Folder | Character | Planned role |
|---|---|---|
| `execs/marcellus-graves` | Marcellus "Titan" Graves | Founder of Iron Crown Records |
| `execs/darius-baptiste` | Darius "Big Bank" Baptiste | Founder of Dynasty Cash Music |
| `execs/victoria-sterling` | Victoria Sterling | CEO of Sterling Music Group (see the open questions) |
| `execs/leon-mercer` | Leon "The Architect" Mercer | Gatekeeper with no label of his own |
| `execs/malcolm-ellis` | Malcolm "Mack" Ellis | Independent label founder |
| `execs/ray-voss` | Raymond "Ray" Voss | Artist manager |
| `execs/curtis-walker` | Curtis "Crown" Walker | Concert promoter |
| `execs/naomi-cross` | Naomi Cross | Senior A&R at Sterling |

### Rooms (opaque, 1672×941)

Since slice 3 the four offices are in use: each label's showcases and meetings happen there (`ROOMS` and `office` in `labels.js`). Since slice 5 the other three are in use too: contract negotiations and the extension in the negotiation room, Andrea's advice in her office, and the approach meeting in the VIP lounge (`MEET_ROOMS` in `play.js`, `LAWYER.room` in `contracts.js`).

| File | Room |
|---|---|
| `backgrounds/office-iron-crown.webp` | Titan's office: dark wood, leather, plaques, a night skyline |
| `backgrounds/office-dynasty.webp` | Big Bank's office: marble, a chandelier, a panther statue, cars on the wall |
| `backgrounds/office-sterling.webp` | Victoria's office: glass, steel and a grey skyline |
| `backgrounds/office-indie-loft.webp` | Mack's loft: brick, records and a desk with a DAW |
| `backgrounds/negotiation-room.webp` | The boardroom table for contracts and disputes |
| `backgrounds/attorney-office.webp` | The lawyer's office (Andrea Wells) |
| `backgrounds/vip-lounge.webp` | The VIP lounge over a club floor, for informal deals |

### Icons and documents

| File | What's on it |
|---|---|
| `ui/relationship-icons.webp` | 4×4: handshake, loyalty shield, fist bump, linked rings, favour given, neutral, watching, broken heart, switched sides, broken handshake, conflict, payment, alliance, network, fairness scales, crossroads. Cut into `ui/rel/<name>.webp` (96px) for the network screen: handshake, loyalty, fist-bump, linked, favour, neutral, watching, broken-heart, switched, broken-handshake, conflict, payment, alliance, network, fairness, crossroads |
| `ui/power-icons.webp` | 4×4: crown, money stacks, connections, enforcer, protected, cash in hand, ego mirror, gift, open cage, pressure (press on a note), spotlight, rejected file, risk warning, throne, chess pieces, unlocked. Cut into `ui/power/<name>.webp` (96px) in slice 10: crown, money, connections, enforcer, protected, cash, ego, gift, open-cage, pressure, spotlight, rejected, risk, throne, chess, unlocked. Leverage and reputation use them |
| `ui/industry-icons.webp` | 4×4: major label tower, indie label building, executive, artist, producer, manager, lawyer, promoter, radio, press, distribution crate, streaming, artist collective, business deal, partnership shield, label rivalry. Cut into `ui/industry/<name>.webp` (96px) in slice 10: major, indie, executive, artist, producer, manager, lawyer, promoter, radio, press, distribution, streaming, collective, deal, partnership, rivalry. The network screen uses them |
| `ui/documents.webp` | 4×4 contracts: unsigned, signed, renewal, broken, royalty statement, advance, publishing, platinum certificate, legal warning, offer letter, buyout ledger, management agreement, promo plan, tour settlement, audit, sealed confidential. Cut into `ui/docs/<name>.webp` (128px) in slice 10: unsigned, signed, renewal, broken, statement, advance, publishing, platinum, warning, offer, buyout, management, promo, settlement, audit, sealed. Open business and the deal, statement, masters and offer cards use them |
| `ui/industry-frames.webp` | Card frames (grey, green, red, gold), four banner plates, four rule lines, a dashed rule, and three badges: locked, pending (briefcase and clock), dispute. The badges are cut into `ui/marks/` (locked, pending, dispute; 96px) in slice 10; the frames and rules aren't used yet |

### Event illustrations (opaque)

| File | Panels |
|---|---|
| `scenes/industry-events.webp` | 2×3: signing in the mogul's office; boardroom negotiation; the lawyer reviewing; an informal lounge deal; bad news in the studio; leaving the label building free |
| `scenes/industry-events-2.webp` | 2×3: a mentor's introduction in the studio; a label presentation to the roster; a public dispute on the radio; a contract pitched over marble; a hard conversation over a royalty statement; making peace on the lounge sofa |

Since slice 10 both sheets are cut into `scenes/industry/<name>.webp` (signing, negotiation, lawyer, lounge, bad-news, free, mentor, presentation, radio, pitch, statement, peace) for the month report and open event threads (`SCENES` in `business.js`).

### Label logos

`labels/iron-crown.webp` (Iron Crown Records) and `labels/dynasty-cash.webp` (Dynasty Cash Music), cropped to the artwork and fitted to the 800×533 box like the others.

## Live performances, touring and festivals (phase 7.7)

Planned in docs/career-mode.md section 18. Rooms are opaque WebP at 1672×941; everything else is transparent unless marked. Sheets get cut into single pieces when a slice uses them.

In use since slice 1 (`live.js`): the Underground's four rooms on the Underground screen, the seven tier rooms on its ladder (`VENUES`), the four portrait strips (`industry.js`), and the ticket attendant from the staff atlas. Since slice 2, `live/setlist.webp` is the green room's clipboard, with the set written on its lines. Slice 3 (the show) added no art. Since slice 4 the show uses the seven tier stages (`live.js` STAGES), `live/audience.webp` for the crowd, `live/reactions.webp` on the cards between songs, `live/dj-echo-set.webp` at the decks, `live/rhythm-ui.webp` on the lane, and `live/fx-add.webp`. That last file is `fx.webp` keyed onto black (the pale haze subtracted per cell) so it can be drawn additively; it was made from `fx.webp` and is kept alongside it. The rest waits for its slice.

### Venues (`venues/`, opaque)

| File | Room | Tier |
|---|---|---|
| `venues/underground-exterior.webp` | The Underground from the street at night, marquee, posters and the elevated train | 2 |
| `venues/underground-lounge.webp` | The lounge: bar, booths, record shelves, the door to the stage | 2 |
| `venues/underground-green-room.webp` | The green room: sofas, flight cases, the mirror and the setlist board | 2 |
| `venues/underground-entrance.webp` | Ticket office, upcoming-concert posters (Kode Dialect, The Bronze Poets, Lady Cypher, Static Crown) and coat check | 2 |
| `venues/community-center.webp` | Community center hall: folding chairs, streamers, two turntables | 1 |
| `venues/nightclub.webp` | Urban nightclub: brick, truss lights, balconies | 3 |
| `venues/theater.webp` | Historic theater: gilded proscenium, red curtains, boxes | 4 |
| `venues/concert-hall.webp` | Concert hall: LED walls, barricade, tiered seating | 5 |
| `venues/arena.webp` | Indoor arena with a runway and a B-stage | 6 |
| `venues/stadium.webp` | Outdoor stadium at night, on the grass | 7 |
| `venues/tour-bus.webp` | Luxury tour bus interior: sofa, bunks, a laptop and keyboard | Touring: the on-the-road view (slice 8) |
| `venues/dressing-room.webp` | Luxury dressing room at a big venue: mirrors, wardrobe, mic case | Touring: the on-the-road view once the rooms are big (slice 8) |
| `venues/festival-summer.webp` | Outdoor summer festival stage at sunset | Festivals: the stage up to the early main stage (slice 10) |
| `venues/festival-headline.webp` | International festival headline stage at night | Festivals: the stage from a featured slot (slice 10) |
| `venues/festival-compound.webp` | Backstage artist compound: trailers, tents, the path to the stages | Festivals: the compound after a set (slice 10) |

### People (`live/people/`)

Portrait strips in the label heads' format (2000×667: neutral, pleased, skeptical), already in that order.

| Folder | Character | Role |
|---|---|---|
| `live/people/reggie-knox` | Reggie Knox | Owner of the Underground |
| `live/people/dj-echo` | DJ Echo | The Underground's resident DJ |
| `live/people/marcus-vega` | Marcus Vega | Club and theater promoter (see the open questions) |
| `live/people/mc-showtime` | MC Showtime | Host of the Underground's nights |

`live/staff.webp` (1774×887) is a 4×2 atlas of staff faces: security, ticket attendant, sound engineer, journalist; stage manager, photographer, merch seller, lighting technician.

### Performance

| File | What's on it |
|---|---|
| `live/audience.webp` | 6 audience members from behind × 4 rows: idle, idle, one fist, both fists (1536×1024) |
| `live/reactions.webp` | 4×3 crowd reactions: fist up, laughing, shocked, celebrating; clapping, singing and pointing, unimpressed, confused; bored, vibing, clapping hard, shouting (1536×1024) |
| `live/dj-echo-set.webp` | DJ Echo at the decks, 4×4 = 16 frames, ending in a fist pump (1536×1024) |
| `live/artist-hoodie.webp` | Performer in a burgundy hoodie with dreads, 4×4 = 16 frames (1254×1254) |
| `live/artist-beanie.webp` | Performer in a beanie and olive bomber, 16 frames (1254×1254) |
| `live/artist-plaid.webp` | Performer in a plaid overshirt, 16 frames (1254×1254) |
| `live/fx.webp` | 4×4 effects on a pale background: amber, red, blue, purple, green and white spotlights; smoke wisp, smoke cloud; white sparkle, lens flare, red glow, blue glow; confetti, gold floor glow, starburst, angled beam. The background needs keying when cut |
| `live/rhythm-ui.webp` | 4×4 rhythm pieces: tap note, hit burst, hold note, combo chevron; breath, call and response, perfect sparkle, target ring; miss, a plate, a green bar, a gold segmented bar; hype mic, flow wave, crowd hand, battle mics |
| `live/objects.webp` | 4×4: performance contract, tour calendar, setlist clipboard, backstage pass; VIP wristband, ticket, rider, invitation; payment envelope, tour contract, soundcheck checklist, merch report; sold-out ticket, mic stand, spotlight, festival pass |
| `live/setlist.webp` | The setlist clipboard with ten checkbox lines and a pencil (1024×1536) |
| `live/posters.webp` | 3×2 era poster templates, opaque: 1984–89 photocopy and boombox; 1990s brick and turntable; 2000s gloss and CD; 2010–15 neon; 2016–20 minimal; 2021 onward black and gold. Used for booking cards and the booked-show report (slice 7): the bill is printed in CSS into each template's bands (`.gp-f0`–`.gp-f5`) |

### Event illustrations (opaque)

| File | Panels |
|---|---|
| `live/events.webp` | 3×2: open mic night, underground cypher, freestyle battle; industry showcase, album listening party, sold-out headline show. Used on the nights board and the night's result card (slice 5) |
| `live/situations.webp` | 4×2: surprise celebrity guest, microphone malfunction, rival in the crowd, encore demand; label executive watching, unexpected instrumental switch, last-minute headline slot, audience singing along. Used for show events (slice 6) on the stage cards (443×443 frames) and in the before/after dialogs; the promoter panel also covers low sales, a cancelled opener and a payment dispute |

### Touring, festivals and achievements

| File | What's on it |
|---|---|
| `live/destinations.webp` | 4×2 cities, opaque: New York, Los Angeles, Atlanta, Chicago; Houston, London, Paris, Tokyo. Used for the tour planner's city rows and the tour-night dialog (slice 8); cities without a panel borrow the nearest look |
| `live/touring-icons.webp` | 4×4: tour bus, flight, hotel, luggage; fuel cost, equipment truck, security, tour manager; sound tech, venue rental, route map, ticket revenue; cash advance, merch booth, cancelled date, passport. The tour planner uses the bus, flight, hotel and luggage icons for transport and lodging (slice 8), and the equipment truck, tour manager, security, sound tech and merch booth for the crew and merch (slice 9) |
| `live/festival-logos.webp` | 3×2 festival logos: Summer Frequency, The Culture Fest, Block Legends; Global Rhythm, Mic Takeover, City Sound Festival. Used on the festival cards and the set report (slice 10) |
| `live/badges.webp` | 4×4 achievement badges by row: bronze (first live performance, first freestyle victory, first sold-out show, Underground regular), silver (local favourite, first headline show, crowd favourite, perfect performance), gold (first regional tour, first national tour, international touring artist, arena headliner), platinum (festival headliner, stadium superstar, legendary concert, Underground hall of fame). In use: the live badge shelf, the month report and toasts (`livecareer.js`, CSS sprites at 400%) |

The brief's alternate audience atlas wasn't among the sheets received.

The pre-9.2 performance fix shares the stage renderer between freestyle and setlist
shows. Tour dates and bookings always pass their actual venue profile, including
when the artist has no setlist. Small tour clubs use the existing nightclub image
with a smaller audience/lighting setup; the Underground keeps its own stage.
Festival freestyles use the summer or headline stage just like full sets. Both
paths use the illustrated audience and DJ atlases above, with attendance-based
density and deterministic variations by date/destination. Radio and office rooms
remain interiors without a concert audience. `performance-visuals.js` holds the
shared asset list and audience layout. Practice's location selector previews every
venue and both festival stages. No new image assets were needed.

## Press and social

Planned in docs/career-mode.md section 15. Portrait strips (neutral, pleased, skeptical) in `assets/press/<id>/portraits.webp`. Names and roles are working names.

| Folder | Character | Role |
|---|---|---|
| `press/reggie-holloway` | Reggie Holloway | Editor of The Vinyl Room, a former DJ |
| `press/simone-okafor` | Simone Okafor | Investigative reporter at Culture Wire |
| `press/rohan-mehta` | Rohan Mehta | Runs Heat Check, the charts: a blog from 2004, an app from 2014 (`charts.js`) |
| `press/imani-cole` | Imani Cole | Flashline's gossip and culture voice (`media.js`); later the biggest voice on The Wave |

## Phone, media and formats

Transparent WebP sheets for section 15, to be cut into single pieces when they're used, as the console was.

| File | What's on it | Planned use |
|---|---|---|
| `comms/landline.webp` | Beige desk phone and cassette answering machine | The hub before 1987 (`inbox.js`) |
| `comms/devices.webp` | Pager, brick phone, flip phone, keyboard phone, early smartphone, modern smartphone (3×2) | The hub's device art by year (`inbox.js`): pager 1987, brick 1993, flip 1999, keyboard 2005, smartphone 2009, modern 2017 |
| `comms/icons.webp` | 4×4: incoming call, missed call, voicemail, chat, mail, page, sent, new contact, record deal, collab, interview, breaking news, diss, growth, contract, business alert | Message kinds (in use: cut to `ui/kinds/<incoming, missed, voicemail, chat, mail, page, sent, contact, deal, collab, interview, news, diss, growth, contract, business>.webp`, 64px; the call history uses the first four and page) |
| `comms/apps.webp` | 3×2: forum computer, radio and podcast, Flashline, reposts, streaming, the web | Hub app tiles and outlet badges |
| `media/formats.webp` | 3×4: cassette, vinyl, LP sleeve, CD case, CD, mixtape stack, MP3 player, download, upload, streaming, playlist, music video | Release formats and revenue by era |
| `media/cards.webp` | 3×2: newspaper clipping, red magazine, blue magazine, browser window, news card, social post | Frames for press stories in the phone and month report, by outlet and year (`media.js`) |

## Career loop and interfaces

Planned in docs/career-mode.md section 16 (phase 7.5). Transparent WebP sheets unless marked opaque. They get cut into single pieces when a slice uses them.

### Icons and HUD

| File | What's on it | Planned use |
|---|---|---|
| `ui/hud-icons.webp` | 4×4 lime: down arrow, objective, optional objective, pin, exit, enter, chat, mail, tap hint, locked, done, warning, hourglass, info, home, new location | Objectives card (in use: cut to `ui/hud/<name>.webp`, 64px); attention badges (16B) |
| `ui/stats.webp` | 4×4: cash, fans, energy, hype, star, tasks, link, shield, spotlight, warning, new contact, royalties, idea, record award, calendar, rank up | The HUD bar (in use: cut to `ui/stats/<name>.webp`, 64px) |
| `ui/activities.webp` | 4×4: write, record, mix, listen, perform, interview, contract, deal, collab, release, promote, message, rest, travel, calendar, money | The object bar, the quick-access menu (in use: cut to `ui/activities/<name>.webp`, 96px) |
| `ui/notices.webp` | 4×3: fans up, money up, money spent, release done, rank up, respect up, relationship up, beef, new opportunity, deadline missed, award, appointment | Toasts and month-report lines |
| `ui/notices-gold.webp` | The same twelve in gold and black | Big moments (awards, number ones) |
| `ui/chart-icons.webp` | 4×4: up, down, same, new entry, re-entry, number one, peak, trending, gold record, album, hit single, airplay, fan-favourite tape, certified album, sold-out ticket, award | Charts and the profile (16G) |
| `ui/chart-movement.webp` | 4×4: up, down, same, new entry, re-entry, number one, sales, download, airplay, streaming, listeners, audience growth, hit, gold, platinum, diamond | Chart rows and the units of each era (in use: cut to `ui/movement/<up, down, same, new, re, number-one, sales, download, airplay, streaming, listeners, growth, hit, gold, platinum, diamond>.webp`, 48px) |
| `ui/social-icons.webp` | 4×4: like, comment, share, repost, follow, send, verified, trending, notification, upload image, upload video, live, bookmark, search, profile, more | The Wave and the feed (`feed.js`) |
| `ui/app-icons.webp` | 4×4 dark tiles: phone, chat, contacts, mail, calendar, web, charts, audio, community, news, camera, video, analytics, money, label, settings | Smartphone tabs (in use: cut to `ui/apps/<name>.webp`, 96px) |
| `ui/desktop-icons.webp` | 4×4 retro: computer, folder, internet, inbox, music file, player, playlist, chat, address book, calendar, CDs, podcast, downloads, modem, trash, settings | The retro PC desktop (in use: cut to `ui/desktop/<computer, folder, internet, inbox, music, player, playlist, chat, contacts, calendar, cds, podcast, downloads, modem, trash, settings>.webp`, 72px) |
| `ui/map-pins.webp` | 4×4: label office, studio, beat lab, battle, club, radio, podcast, label HQ, manager, lawyer, merch, record store, arena, video shoot, downtown, new | The city map from the door (in use: cut to `ui/pins/<name>.webp`, 96px) |
| `ui/outlet-logos.webp` | 4×2 wordmarks: The Frequency, Concrete Press, Versewire, Streettape, Soundwave, Pulse, Backstage, City FM | Outlet sites and magazine mastheads (16E, 16F). Cut to `ui/logos/<frequency, concrete-press, versewire, streettape, soundwave, pulse, backstage, city-fm>.webp` (120px tall), not shown yet: how they map onto the outlets is an open question. |

### Frames and paper

| File | What's on it | Planned use |
|---|---|---|
| `ui/frames.webp` | Six panel frames: neutral, lime, gold, red, cream wide, small lime | Objective card, dialogs, warnings |
| `ui/cards.webp` | 3×2 card frames: aged paper, red, gold and black, chrome blue, white, black and gold | Magazine covers by year (in use: `print/cover-<aged, red, gold, chrome, white, black-gold>.webp`, 360px wide; black and gold for a plaque month) |
| `ui/book-spread.webp` | Open notebook, two blank pages (1672×941) | Songwriting and the magazine inside pages (16B, 16F) |
| `ui/newspaper.webp` | Folded newspaper page: masthead, headline band, three columns | The Daily Current's music page (in use: `print/newspaper.webp`, 900px wide) |
| `ui/chart-sheets.webp` | 2×2 printed chart sheets: aged, newsprint, magazine red, clean white | The magazine's printed chart by year (in use: `print/chart-<aged, newsprint, red, white>.webp`, 560px wide; the rows and columns are measured to the drawn rules) |
| `ui/browser-frames.webp` | 2×2 browser windows: 1990s grey, 2000s glossy blue, 2010 flat, modern dark | The browser by era (in use: each window's top cut into `browser/<grey, glossy, flat, dark>-<left, mid, right>.webp`, 64px tall; the middle stretches, and the buttons and address bar are laid over the drawn ones) |
| `ui/plaques.webp` | 3×2: gold single, platinum single, multi-platinum, gold album, platinum album, diamond | The plaques wall and the plaque in the room (in use: cut to `ui/plaques/<name>.webp`, 240px tall) |
| `ui/badges.webp` | 4×4 achievement badges in bronze, silver and gold | Achievements (in use: cut to `ui/badges/<id>.webp`, 128px) |
| `ui/notes.webp` | 4×3 rhythm notes and rings | A performance minigame later |

### Devices

| File | What's on it | Planned use |
|---|---|---|
| `comms/landline-states.webp` | Desk phone: idle, ringing, off the hook | The call card on a landline (in use: `phone/landline-<idle, ringing, offhook>.webp`) |
| `comms/answering-machine.webp` | Idle, message light, playing | The phone hub's machine (in use: `phone/machine-<idle, new, playing>.webp`) |
| `comms/pager.webp` | Off, new page, read | The call card on a pager, the number drawn on its screen (in use: `phone/pager-<off, page, read>.webp`) |
| `comms/frames/cellphone.webp` | Candybar phone, green screen | The call card on the brick phone (in use: `phone/frame-cell.webp`) |
| `comms/frames/flip.webp` | Flip phone | The call card on a flip phone (in use: `phone/frame-flip.webp`) |
| `comms/frames/smartphones.webp` | Four smartphones, early to modern | The call card on the keyboard phone, the smartphone, and the modern phone before and from 2020 (in use: `phone/frame-smart-<1–4>.webp`). The screen boxes are measured in `play.js` (`SCREENS`) |
| `devices/computer-retro.webp` | Beige PC and CRT | The apartment's first computer (in use: cut to `devices/computer-retro-pc.webp`) |
| `devices/computer-90s.webp` | Beige tower, CRT, speakers and modem | The computer with home internet (1996) (in use: `devices/computer-net-pc.webp`) |
| `devices/laptops.webp` | Three laptops: 2000s, 2010s, modern | The computer from 2004 (in use: `devices/computer-laptop-<2000s, 2010s, modern>.webp`). Cut phones are `devices/phone-<id>.webp` (from `comms/devices.webp` and `comms/landline.webp`), and `devices/desk-tapes.webp` is the mixtape stack from `media/formats.webp` for a desk with no computer |

### Pictures and effects

| File | What's on it | Planned use |
|---|---|---|
| `covers/art.webp` | 4×4 album covers, opaque (1254×1254) | Rival singles and albums on the charts and release pages (in use: cut to `covers/art/<0–15>.webp`, 160px); a cover option for you later |
| `scenes/events.webp` | 4×3 event scenes, opaque (1672×941): cypher, concert, studio, podcast, video shoot, signing, press conference, listening party, empty arena, record store line, street battle, awards | Magazine covers and pieces (in use: `print/event-<cypher, concert, studio, podcast, video, signing, press, listening, arena, store, battle, awards>.webp`, 418px wide) |
| `fx/bursts.webp` | 4×2 hit effects | The minigame and big moments |
| `fx/ambient.webp` | 4×2 glows: lamp cone, light beam, purple glow, LEDs, rain, window lights, dust, neon reflection | Apartment and city atmosphere (16I) |

## Studio and producers

Planned in docs/career-mode.md section 14 (making music). The notebook is in use; the rest waits for later slices. UI pieces are transparent WebP in `assets/studio/`. Producers use the usual portrait strip (neutral, pleased, skeptical) in `assets/producers/<id>/portraits.webp`; Tez Morrow stays in `npcs/producer`. The producer names are working names.

| File | What it is | Planned use |
|---|---|---|
| `studio/notebook.webp` | Open leather notebook, lined pages (1448×1086) | The writing screen (in use) |
| `studio/pad-controller.webp` | 4×4 pad controller | Recording hit targets |
| `studio/pads.webp` | Six pad states: idle, coming up, in the window, hit, miss, off | Recording hit targets (in use) |
| `studio/mic.webp` | Mic in three states: off, recording, take kept | Recording session light (in use) |
| `studio/console-parts.webp` | Fader track, fader cap, two knobs, three buttons, level meter | Source for `studio/console/` (cut at half scale; the console uses those) |
| `studio/waveforms.webp` | Six waveforms, thin to clipped | Take results (in use), mix references |
| `studio/headphones.webp` | Studio headphones | Equipment shop, beat previews |
| `studio/panel.webp` | Dark list panel with side tabs and a button row (opaque, 1672×941) | Beat Library frame (in use) |
| `studio/icons.webp` | 4×4 icon sheet: notebook, pencil, mic, headphones, pads, keys, vinyl, waveform, mixer, EQ, metronome, tape, collab, rack, cover, upload | Generated cover art (in use); song loop steps, shop |
| `producers/otis-grant` | Otis "Unc" Grant, veteran soul-sample producer | Runs the local studio; sells beats (in use) |
| `producers/nia-brooks` | Nia Brooks, produces as Metro District | Commercial producer; sells beats (in use) |
| `producers/ken-aoki` | Ken Aoki | Mix engineer at the pro studio (in use) |

## Label logos

Transparent WebP in `assets/labels/`, cropped to the artwork, shown on the label cards and offers. Crossline's wordmark is black, so show logos on a light tile.

| File | Label |
|---|---|
| `labels/sterling.webp` | Sterling Music Group |
| `labels/concrete-crown.webp` | Concrete Crown Records |
| `labels/crossline.webp` | Crossline Entertainment |
| `labels/neon-district.webp` | Neon District Music |
| `labels/iron-crown.webp` | Iron Crown Records (phase 7.6) |
| `labels/dynasty-cash.webp` | Dynasty Cash Music (phase 7.6) |
| — | Foundation Records: no logo yet |

### Art spec for new characters

Every character needs two transparent WebP files:

- **`sprite.webp`**: 1024×1536, a 4×4 grid of 256×384 frames. Rows, top to bottom: facing camera, facing left, facing right, facing away. Columns: stand, step, stand, step. Nothing crosses a frame edge, and the background is fully transparent with no drop shadow. Record where the standing feet touch the ground (`feetY` in `looks.js`, about 360–380) so every character stands on the same floor.
- **`portraits.webp`**: 2000×667, three head-and-shoulders portraits side by side: neutral, pleased, skeptical. Leave a transparent gap at the 1/3 and 2/3 marks.

To add a player look: put both files in `assets/looks/<id>/`, add an entry with its `feetY` to `LOOKS` in `looks.js`, and run `npm test`. It then appears in the builder's look picker.

## Phase 9.2 producer marketplace asset audit

Producer portraits/expressions, 16 cover artworks, studio/industry icons, relationship icons, document props, producer environments and existing achievement badges are available. The marketplace reuses this content and a responsive CSS frame. Mara Vale currently has an explicitly marked producer-icon portrait fallback; her portrait strip, six licensing badges, dedicated chemistry icons, production clipboard and producer-collaboration badge are scheduled for the next art pass. No missing asset is silently requested by the runtime. See the [complete inventory, fallback paths and next art specifications](docs/phase-9.2.md#art-inventory-and-next-art-pass).

## Phase 9.3 songwriting artwork

The supplied workstation/suite, open notebook, six-stage notebook, accessories, lyric/verse/narrative frames, concept/style/tone/activity/structure/rhyme/attribute/draft/achievement atlases and feedback effects are inventoried in `assets/songwriting/inventory.json`. The renderer uses dynamic text and clipped normalized atlas cells. Actual dimensions and alpha/grid-boundary observations are documented in the [Phase 9.3 art audit](docs/phase-9.3.md#artwork-audit). A supplied mentor portrait strip is retained for future character content. No artwork was generated or silently substituted.

## Phase 9.4 supplied musical history artwork

Four producer expression sheets, twelve cities in two 3×2 atlases, six era illustrations, dashboard frames, timeline markers, regional/identity/trend/lifecycle icons and twelve achievement badges are copied unchanged under `assets/music-history/`. Their dimensions, alpha formats, atlas layouts and runtime uses are documented in the [Phase 9.4 art inventory](docs/phase-9.4.md#supplied-artwork). Producer profiles and regional cards use their own supplied illustrations. No image generation or external audio generation is involved.

## Artistic identity and album production artwork

Ten supplied sheets are copied unchanged under `assets/artistry/`: the album workstation, eight track-role plates, and the achievement, legacy, sound, cohesion, direction, chemistry and attribute icons, plus eight studio-event illustrations. Sizes and grids are in `assets/artistry/inventory.json`; which cell means what is in `artistry-data.js`, and the crops are in `artistry-art.js`. See [docs/artistic-identity.md](docs/artistic-identity.md).
