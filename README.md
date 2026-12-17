# Rap Lab

A standalone artist builder inspired by hip-hop influences. Run `npm install` once, then `npm start`, and open http://localhost:3000. Run `npm test` for model checks.

Choose a stage name, home scene, era, and influences across 12 attributes. Every build gets 36 points: foundation picks cost 1, signature picks cost 3, and elite picks cost 4. Replacing a pick refunds its cost. Overall is the rounded mean of the 12 ratings; archetypes follow groups of strengths. The era sets profile metadata; it does not restrict influences or change ratings in this version.

Drafts autosave. Saved artists live in this browser's local storage, with load and delete controls under My artists. Export creates a JSON profile. There are no accounts or server-side storage. Career simulation is outside this version's scope; `docs/career-mode.md` has the design proposal.

## Freestyle booth (prototype)

`stage.html`, linked from the builder sidebar, is a Phaser test run of one career-mode action: a radio freestyle. Pick your current draft or a saved artist, then tap, click or press Space as each word crosses the ring on the beat. The artist's Freestyle rating sets the tempo and the timing window. The final score is 70% timing and 30% the Freestyle, Wordplay and Delivery ratings, so a 65-rated rookie tops out at an A, and only strong freestylers can reach S. The grade maps to the hype and respect changes from the design doc.

- `freestyle.js`: game rules, with no Phaser or browser code, tested in `freestyle.test.js`.
- `stage-scene.js`: the Phaser scene. All art is drawn in code as placeholder textures.
- `beat.js`: a placeholder beat synthesized with Web Audio, so there are no audio files yet.
- `stage.js` and `stage.html`: the page around the canvas. Phaser loads from `node_modules` through an import map, with no bundler, and only on this page.

All ratings are subjective placeholder game-design values. The silhouette artwork is original CSS. Google Fonts enhance typography when available, with system font fallbacks.
