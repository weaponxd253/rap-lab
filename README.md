# Rap Lab

A standalone artist builder inspired by hip-hop influences. Run `npm start`, then open http://localhost:3000. No dependency installation is needed. Run `npm test` for model, freestyle and career checks.

Choose a stage name, home scene, era, look, and influences across 12 attributes. Every build gets 36 points: foundation picks cost 1, signature picks cost 3, and elite picks cost 4. Replacing a pick refunds its cost. Overall is the rounded mean of the 12 ratings; archetypes follow groups of strengths. The era sets profile metadata; it does not restrict influences or change ratings in this version.

Drafts autosave. Saved artists live in this browser's local storage, with load and delete controls under My artists. Export creates a JSON profile. There are no accounts or server-side storage. `docs/career-mode.md` has the full career design; step 1 is playable now.

## Career mode (step 1)

`career.html`, reached from the builder's **Start career** button or the sidebar, takes an artist from age 18 in a bedroom studio to retirement. Pick an artist and an ambition, then spend up to 3 actions a month:

- **Write** a commercial, lyrical or experimental song. Each type rolls a different set of ratings, so a hitmaker and a pen-first artist write very different catalogs.
- **Record** a written song at home ($75). **Release** a recorded song as a single. Streams, new fans and critic scores depend on quality, hype, respect and era.
- **Play a show**: the artist walks out the door to the venue and you play the freestyle minigame. Your grade sets the hype and respect change; the crowd size and the fee come from your fans, hype and Stage Presence and Business IQ ratings.
- **Rest** to get energy back. **End month** pays streaming income, takes $150 for rent and bills, and shows a month report.

Six months in a row below $0 ends the career. After three years you can retire whenever you like. The legacy score adds four pillars (reach, respect, wealth and longevity), weighted by your ambition. Each artist has one career, saved in this browser. `career.js` holds the rules, with no browser code; `career.test.js` includes balance checks that play whole careers on autopilot. `home-scene.js` is the bedroom scene and `career-page.js` is the page.

## Freestyle booth

`stage.html`, in the sidebar, is the practice version of the freestyle minigame: a freestyle at the underground venue. The artist walks on stage to the mic, and the results show their portrait with an expression that matches the grade. Pick your current draft or a saved artist, then tap, click or press Space as each word crosses the ring on the beat. The artist's Freestyle rating sets the tempo and the timing window. The final score is 70% timing and 30% the Freestyle, Wordplay and Delivery ratings, so a 65-rated rookie tops out at an A, and only strong freestylers can reach S. The grade maps to the hype and respect changes from the design doc.

- `freestyle.js`: game rules, with no Phaser or browser code, tested in `freestyle.test.js`.
- `stage-scene.js`: the Phaser scene, also used for career shows. The venue and character art comes from `assets/`. The crowd, notes and ring are still drawn in code as placeholders.
- `looks.js`: the registry of character art. Each artist has a `look` (hoodie, beanie or flannel), chosen in the builder, which picks its sprite sheet and portraits. `ASSETS.md` has the art spec and the list of files.
- `beat.js`: a placeholder beat synthesized with Web Audio, so there are no audio files yet.
- `stage.js` and `stage.html`: the page around the canvas. Phaser 4.3.0 is committed in `lib/` (MIT license alongside it) and loads through an import map, with no bundler, and only on the booth and career pages. To upgrade, replace `lib/phaser.esm.min.js` with the `dist/phaser.esm.min.js` file from the new release.

## GitHub Pages

Everything is static with relative paths, so the site runs on GitHub Pages as-is. In the repository's Settings → Pages, deploy from a branch and pick the branch and `/ (root)`. `.nojekyll` tells Pages to serve the files without Jekyll processing.

All ratings are subjective placeholder game-design values. The silhouette artwork is original CSS. Google Fonts enhance typography when available, with system font fallbacks.
