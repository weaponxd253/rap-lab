# Rap Lab

A hip-hop career game: create an artist, then take them from a bedroom studio to a legacy. Run `npm start`, then open http://localhost:3000. No dependency installation is needed. Run `npm test` for the model, freestyle, career and page checks.

## The game (`index.html`)

The game is one full-window page with four screens, switched by the URL hash:

- **Menu** (`#`): Continue your most recent career, start a new one, load another career, or open the freestyle booth or the artist sandbox.
- **Create** (`#new`): five steps with your character on screen the whole time. Progress saves as you go, so a reload picks up where you left off.
  1. **Appearance**: hoodie, beanie or flannel. You can also load a saved artist here.
  2. **Identity**: stage name, hometown and era. Each era card says how its market and virality work.
  3. **Direction**: an archetype preset (Pen Architect, Technician, Hitmaker, Crowd Commander or All-Rounder) or Custom, which starts from your own voice.
  4. **Artist DNA**: the 12 skills in four groups (Pen Game, Mic Control, Artistry and Industry). Every skill shows what it does in the game now, and which planned features will use it later.
  5. **Career preview**: the final artist card and your ambition. **Begin career** saves the artist and fades into day one.
- **Opening**: a new career opens on titles over the city (the year, your city, your name) that you can skip with the button, Esc or Enter. Then the artist walks into the apartment and Tez Morrow, a producer two floors down, gets in touch. Tez leads four objectives: write a song, record a demo, release it and play your first show. The current one shows in the corner, with an arrow over its object. Tez answers each step, and comes round in person to hear your first demo. "I know what I'm doing" on his first message turns the tips off. The rules for this are in `guide.js`.
- **Play** (`#career/<id>`): your apartment is the hub. Walk with WASD or the arrow keys, or click or tap the floor. Click an object, or stand next to it and press E, to open its panel:
  - **Notebook**: write a lyrical, commercial, storytelling or experimental song, each its own small game. Build Your Bars: two rhyming verses and a hook. Find the Hook: a four-line chorus from short phrases, repeated in the beat's pocket with a title drop. Break the Pattern: a theme, rhythm and texture that click or clash. Tell Your Story: four moments from your actual career, in order. Ratings decide what you're offered; how well the pieces fit moves the song around what your ratings predict. Songs about something that just happened please critics. Quick write skips the game.
  - **Mic**: record a written song on a beat you pick (Tez's free house loop or one from your stash), in a room you pick: your bedroom ($75), Otis's studio, the pro studio or the elite studio. Each room has a soft ceiling on quality (75, 92, 97, 100): above it, every point counts for a third. Signed artists record in the label's studio. **Step in the booth** to record it take by take: the words of your song scroll toward the pad; tap them on the beat, hold the sung words, let go before each breath mark, nail the rhymes and punchlines, and keep the level meter out of the red. Each section (verse, hook, verse) keeps its best take; two takes each are included, more cost energy and a studio fee. Or Quick record for a decent take in one click.
  - **Era-aware dialogue** (`voice.js`): everyone talks like their year, their generation and their city. A 1984 artist hears about tapes and street reaction, and a 2026 artist about streams and going viral. Words never appear before their technology, each character has a voice of their own, and each era's interviews bring their own debates.
  - **Eras move with the calendar**: the rules for reach, virality and the market follow the in-game year, blended across each decade, and new technology (pagers, forums, podcasts, streaming...) arrives in its own year. The laptop's Career tab shows the industry right now and what's coming.
  - **Releasing** (the Release button on a recorded song, in the laptop): pick a cover (four generated, or a commissioned one), the date (this month, or announce it for next month and collect pre-saves; the panel warns you who else is dropping), a campaign if you're independent, and a feature from friends, labelmates or rivals who rate you. Then the reactions: a review, the fan feed, and what your label, Theo or Danny Vance think.
  - **Mixing** (the Mix button on a recorded song, in the laptop): a console with vocal, drums, bass and melody strips and a master. Play the mix to hear the faders and tone knobs live, match the style's reference shape, and print it; or hire Ken Aoki (pro and elite studios) or the beat's producer. Songs have five parts (lyrics, hook, delivery, production, mix): critics weigh the lyrics, discovery the hook and production, loyalty the lyrics and delivery.
  - **Studio gear** (laptop): an interface, headphones, a mic, acoustic treatment, monitors and software lift the bedroom ceiling from 75 to 85.
  - **Beat Library** (from the laptop or the mic): lease or buy exclusives from Tez Morrow, Otis "Unc" Grant (once you have some respect) and Metro District (50K fans or a deal). Each beat has a style, BPM, quality, difficulty and a fit with your ratings; the song's production comes from its quality and that fit, so a cheap beat that suits you can beat an expensive one that doesn't. Leases are cheap but a rival may use the same beat. Buying and hits build the relationship, which opens their best beats, discounts and the odd free one. Signed artists get a beat from the label each month. Every beat can be previewed: it's synthesised in the browser from its style, the same every time.
  - **Laptop**: release recorded songs, see your career numbers, read the log, and retire once you can.
  - **Bed**: rest, or sleep through to next month.
  - **Wardrobe**: outfits are coming in a later update.
  - **Door**: a city map. The Underground is open for shows, the radio station for interviews and the record label for showcases and meetings; the pro studio and arena are marked for later.

  **Interviews**: the door's map has a radio station pin, and hosts text you invitations. There are five outlets: local radio, an underground podcast, a single-promotion show, a pop culture podcast and national radio. Each has its own room, hosts and audience, and the bigger ones unlock as you grow. Each question offers approaches (tell the real story, crack a joke, take a shot...) that roll against your skills. The screen shows your ratings, the odds and whether the host will like it. Your answers build a media image, and the media remembers where you stood on labels. Danny Vance on The Drop is the instigator: he baits you into drama, and rivals hear anything provocative you say there. Some shows put on a beat at the end, and a great radio freestyle can go viral. Headlines collect in the laptop's Press tab. The rules are in `interview.js`.

  **Rivals**: the city has its own artists: King Dre, Saint, Rico V, Nyx and Crash, plus your day one, Young Kade.
  - **How beef starts:** say something provocative on air and, at the end of the month, the rival it hits hardest may answer. A superstar won't notice an unknown. Crash starts fights on his own before his releases.
  - **Answering them:** the next interview asks about it. You can confront them, take the high road, challenge them or brush it off, and each choice rolls against your skills like any other answer.
  - **What a rivalry tracks:** intensity, attention, mutual respect and a public opinion split. These set the level, from Neutral to Career-defining feud.
  - **How it cools:** a beef cools when nobody feeds it, and a public one gets you heard while people are watching.
  - **The rivalry cards** in the phone let you ignore a comment or reach out privately.
  - **Kade** asks to open your show once you're drawing crowds. Say no and your day one starts keeping score.
  
  - **Diss tracks** are written at the notebook against a target with one of five strategies, from what you know about them: their last diss, the rounds, their label. True and fresh lines hit hardest; rumours hit too, unless they have receipts. Then they are recorded and released like any song. Each release is a round: your song, your credibility, how fast you answered and who the public already likes, against the rival's answer. Their answer is recorded with their own ratings and the production their size buys. Superstars may never hear an unknown. Rivals drop their own disses on a hot beef, and leaving one unanswered gives them the round. Losing to someone much smaller is a national embarrassment.
  - **Endings:** a rivalry can end as a lyrical victory, commercial victory, mutual respect, reconciliation, faded out, defeat or legendary rivalry. The ending shows on the legacy screen and moves your respect score.

  - **Freestyle battles:** challenge a rival in an interview, and the ones who battle (Saint, and Nyx, who also challenges you herself) take it. Battle at the Underground or live on The Corner, where the result swings harder. You play the freestyle minigame; the rival's verse is scored from their ratings, and Nyx is very hard to beat. A battle counts as a round, walking off is a loss, and ignoring Nyx's challenge counts as ducking. The sixth diss strategy, a live freestyle response, is performed on stage the same way.

  - **A living industry:** rivals feud with each other too, trading diss tracks and fans until one wins, they squash it or it fades. About four feuds start every three years. Interviews ask you to pick a side, which wins one rival's respect and makes the other an enemy, or to play peacemaker, which can end the war. A public loss can turn a rival into a grudge holder. City news fills the phone, the rivalry cards and the month report.

  The rules are in `rivals.js`. Labels feed it too (`roster.js`): Bishop, the founder of Concrete Crown, remembers a no and makes phone calls, or becomes your mentor if you work well on his label. Rivals sign and leave labels, a rival on your label is a labelmate competing for the marketing budget, executives call you in over beefs, and feuds between rivals on different labels become label against label. Saint calls a major-label deal selling out, and a day one you let down signs his own deal.

  **Record labels**: five fictional labels want different artists. Sterling Music Group is the major; Concrete Crown Records is Bishop's; Crossline Entertainment signs creative, versatile artists; Neon District Music chases hype; Foundation Records signs the lyricists. Each label scores your ratings against its own recipe and reads your fans, hype, respect, recent songs and press. Big moments, such as a viral interview, a breakout single or a diss track win, land straight away. Theo Banks, an A&R scout, texts you when a label starts watching. At 50 interest a label invites you to a showcase, a freestyle in its office, and the grade moves its interest a lot either way. At 70, after a showcase, it makes an offer: a single, distribution or traditional deal with an advance, royalty, albums owed, masters, marketing and creative control. Meet the executive in their office to negotiate: six terms (advance, royalty, albums owed, masters, marketing and creative control), odds that sharpen with Business IQ, and patience that runs out. A lawyer, Andrea Wells, reads the fine print for a fee and finds hidden clauses to strike. Signing pays the advance and moves recording to the label's studio, and every release gets the label's marketing. Your royalty pays back the advance before you see a cent, and owning your masters adds to your legacy. The phone shows the deal card. On a deal, the label sets deadlines for albums, singles, interviews and shows, and the executive's satisfaction rises and falls with your sales, your deadlines and your beefs. Executives call you in for meetings (comply, negotiate, refuse or push back), offer extensions near the end, and drop you if you let them down. You can buy yourself out, and in a deal's last months other labels can start a bidding war. Anyone can make an album: 6–12 recorded songs released together, scored by critics.

  **The independent path and the endgame**: independents can book the pro studio and pay for campaigns that push their next release, with prices that grow with them. Julian Hale, an artist manager, offers to run your business for 15%: bigger rooms, playlist pitches and a sharper Business IQ. Once you're big enough, start your own label from the labels panel: sign your day one, new faces or a former rival from the other side of the desk, grow them with your co-sign, and own their masters. The rules are in `indie.js` and `imprint.js`. The door's map has a Record label pin. The rules are in `labels.js`, `contracts.js` and `deals.js`, and docs/career-mode.md section 5 has the full plan.

  The **phone** in the top bar is the hub. It changes with the year: an answering machine, a pager, a brick, a flip phone, a keyboard phone, then smartphones. It has four tabs: Messages (one conversation per contact, labelled the way each message arrived, with replies), Invites (the Underground's slot and interview invites, which run out), Contacts (where you stand with everyone, 0–100) and News. **End month** is there too. The bar along the bottom walks you to each object, for keyboard and touch players. A show takes over the whole screen.
- **Legacy**: the score when a career ends.

Each skill group has the archetype you get when that group is strongest. `effects.js` writes the skill descriptions from the career and freestyle rules themselves, so they can't drift from what the game does.

## Artist sandbox (`builder.html`)

The original one-page builder, for building artists without playing. Every build gets 36 points: foundation picks cost 1, signature picks cost 3, and elite picks cost 4. Overall is the rounded mean of the 12 ratings. Drafts autosave, saved artists appear under My artists (and in the game's Appearance step), and Export creates a JSON profile. **Start career** sends the draft to the game's career preview. There are no accounts or server-side storage.

## Career rules (step 1)

A career starts at 18 in a bedroom studio. Each month you get up to 3 actions:

- **Write** a commercial, lyrical or experimental song. Each type rolls a different set of ratings, so a hitmaker and a pen-first artist write very different catalogs.
- **Record** a written song at home ($75). **Release** a recorded song as a single. Streams, new fans and critic scores depend on quality, hype, respect and era.
- **Play a show**: the artist walks out the door to the venue and you play the freestyle minigame. Your grade sets the hype and respect change; the crowd size and the fee come from your fans, hype and Stage Presence and Business IQ ratings.
- **Rest** to get energy back. **End month** pays streaming income, takes $150 for rent and bills, and shows a month report.

Six months in a row below $0 ends the career. After three years you can retire whenever you like. The legacy score adds four pillars (reach, respect, wealth and longevity), weighted by your ambition. Each artist has one career, saved in this browser. `career.js` holds the rules, with no browser code; `career.test.js` includes balance checks that play whole careers on autopilot. `home-scene.js` is the walkable apartment (floor area and object hotspots) and `play.js` runs the play screen and its panels. `docs/career-mode.md` has the full career design.

## Freestyle booth

`stage.html`, in the menu, is the practice version of the freestyle minigame: a freestyle at the underground venue. The artist walks on stage to the mic, and the results show their portrait with an expression that matches the grade. Pick your current draft or a saved artist, then tap, click or press Space as each word crosses the ring on the beat. The artist's Freestyle rating sets the tempo and the timing window. The final score is 70% timing and 30% the Freestyle, Wordplay and Delivery ratings, so a 65-rated rookie tops out at an A, and only strong freestylers can reach S. The grade maps to the hype and respect changes from the design doc.

- `freestyle.js`: game rules, with no Phaser or browser code, tested in `freestyle.test.js`.
- `stage-scene.js`: the Phaser scene, also used for career shows. The venue and character art comes from `assets/`. The crowd, notes and ring are still drawn in code as placeholders.
- `looks.js`: the registry of character art. Each artist has a `look` (hoodie, beanie or flannel), chosen when you create an artist, which picks its sprite sheet and portraits. `ASSETS.md` has the art spec and the list of files.
- `beat.js`: a placeholder beat synthesized with Web Audio, so there are no audio files yet.
- `stage.js` and `stage.html`: the page around the canvas. Phaser 4.3.0 is committed in `lib/` (MIT license alongside it) and loads through an import map, with no bundler, and only on the game and booth pages. To upgrade, replace `lib/phaser.esm.min.js` with the `dist/phaser.esm.min.js` file from the new release.

## GitHub Pages

Everything is static with relative paths, so the site runs on GitHub Pages as-is. In the repository's Settings → Pages, deploy from a branch and pick the branch and `/ (root)`. `.nojekyll` tells Pages to serve the files without Jekyll processing.

Pages lets browsers cache files for a few minutes, which can mix old and new files right after an update. To prevent that, every page loads its scripts and stylesheets with a content-hash version tag (`game.js?v=…`), through an import map. **After changing any `.js` or `.css` file, run `npm run stamp`.** `npm test` fails if a page is out of date.

All ratings are subjective placeholder game-design values. Google Fonts enhance typography when available, with system font fallbacks.
