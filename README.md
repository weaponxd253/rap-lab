# Rap Lab

A standalone artist builder inspired by hip-hop influences. Run `npm start`, then open http://localhost:3000. No dependency installation is needed. Run `npm test` for model checks.

Choose a stage name, home scene, era, look, and influences across 12 attributes. Every build gets 36 points: foundation picks cost 1, signature picks cost 3, and elite picks cost 4. Replacing a pick refunds its cost. Overall is the rounded mean of the 12 ratings; archetypes follow groups of strengths. The era sets profile metadata; it does not restrict influences or change ratings in this version.

Drafts autosave. Saved artists live in this browser's local storage, with load and delete controls under My artists. Export creates a JSON profile. There are no accounts or server-side storage. Career simulation is outside this version's scope; `docs/career-mode.md` has the design proposal.

## Freestyle booth (prototype)

`stage.html`, reached from the builder's **Take the stage** button or the sidebar, is a Phaser test run of one career-mode action: a freestyle at the underground venue. The artist walks on stage to the mic, and the results show their portrait with an expression that matches the grade. Pick your current draft or a saved artist, then tap, click or press Space as each word crosses the ring on the beat. The artist's Freestyle rating sets the tempo and the timing window. The final score is 70% timing and 30% the Freestyle, Wordplay and Delivery ratings, so a 65-rated rookie tops out at an A, and only strong freestylers can reach S. The grade maps to the hype and respect changes from the design doc.

- `freestyle.js`: game rules, with no Phaser or browser code, tested in `freestyle.test.js`.
- `stage-scene.js`: the Phaser scene. The venue and character art comes from `assets/`. The crowd, notes and ring are still drawn in code as placeholders.
- `looks.js`: the registry of character art. Each artist has a `look` (hoodie, beanie or flannel), chosen in the builder, which picks its sprite sheet and portraits. `ASSETS.md` has the art spec and the list of files.
- `beat.js`: a placeholder beat synthesized with Web Audio, so there are no audio files yet.
- `stage.js` and `stage.html`: the page around the canvas. Phaser 4.3.0 is committed in `lib/` (MIT license alongside it) and loads through an import map, with no bundler, and only on this page. To upgrade, replace `lib/phaser.esm.min.js` with the `dist/phaser.esm.min.js` file from the new release.

## GitHub Pages

Everything is static with relative paths, so the site runs on GitHub Pages as-is. In the repository's Settings → Pages, deploy from a branch and pick the branch and `/ (root)`. `.nojekyll` tells Pages to serve the files without Jekyll processing.

All ratings are subjective placeholder game-design values. The silhouette artwork is original CSS. Google Fonts enhance typography when available, with system font fallbacks.
