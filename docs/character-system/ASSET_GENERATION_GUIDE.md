# Making character art

Read [MASTER_SPRITE_SPEC.md](MASTER_SPRITE_SPEC.md) for the numbers. This is the order to work in.

## What to make first

| | Art | Why |
| --- | --- | --- |
| 1 | Walking sheets for the slim, muscular, heavyset, athletic, curvy and full-figured bodies | The front views and close-up bodies are done |
| 2 | Goatees and beards on the plain heads | Today a goatee brings its own face |
| 3 | The four new hats from the front and from behind | A script draws those views now |
| 4 | The leather, team, blazer and track jackets, walking | Their close-ups are done |

### Another face

Two pictures, named for the face: `face-f7.webp`, the bald head close up with the three expressions, and `head-f7.webp`, the same head from the front, left, right and behind on a walking sheet. Any size will do: `scripts/cut-bodies.py` finds the jaw and brings the head to the body. Keep the same framing as the twelve that are there, and put marks like moles and scars in both pictures.

### Another haircut

Two pictures: the cut alone, no head, on a walking sheet (`hair-<name>.webp`), and its close-up in a row of eight painted over the same head. Paint the scalp of a fade or a parting in a plain warm brown: the script thins it, so the artist's own skin shows. A long style's close-up is painted larger, framing the face and running off the bottom of the picture. Then give `CUT` in `scripts/cut-bodies.py` its size and how far it stands above the skull.

## How much each piece takes

| Piece | Walking | Close-up |
| --- | --- | --- |
| Hat or haircut | 4 drawings | 1 |
| Haircut with a second drawing for hats | 8 | 2 |
| Face | 4 | 3 (the expressions) |
| Top, with collar and hands | 16 for each fit | 1 for each fit |
| Trousers with shoes | 16 for each fit | None |

## Always

- Give the generator a working sheet as the reference picture, not one of the twelve body references.
- Same pixel size, outline and light as the working art: dark outline about 2 px wide, light from the upper left.
- Transparent background. No shadow on the floor, no glow, no soft edge.
- Nothing touches the edge of its frame.
- No logos, no real brands, nobody who looks like a real person.

## Prompts to start from

**A hat**, with `reference/hat-placement.webp` and a buzz-cut head attached:

> Pixel art game asset matching the attached character exactly in style, outline and pixel size. A [fitted cap], alone, no head. Four views in one row: front, facing left, facing right, back. It fits the attached head: the lower edge crosses the forehead just above the brows and rests on top of the ears. One mid-tone color with clear folds. Transparent background, no shadow.

**A buzz-cut head**, with that character's sheet attached:

> The same character's head and neck only, same face, same size, same four views: front, left, right, back. Hair clipped to a buzz cut that follows the skull. No hat, no clothing. The neck continues down past the collar line. Transparent background.

**A new body**, with a working sheet and one body reference attached:

> A new character in exactly the style, head size, height and poses of the first picture. Use the second picture only for the build: shoulder, waist and hip width. Large stylized head, about four and a half heads tall. A 4 by 4 sheet, rows facing front, left, right, back; columns standing, left foot forward, standing, right foot forward. Arms swing opposite to the legs. Plain T-shirt, shorts and sneakers. Transparent background.

**A close-up:**

> The same character from the chest up, three-quarter view facing right, matching the attached portrait in framing, head size and chin position. Three in a row: neutral, slight smile, skeptical frown. Only the face changes.

## Getting it into the game

1. Put the original in `content/art/phase11/characters/`.
2. Fit it to size. Hats, hair and faces: 1024 × 384, each view where it sits in frame 0 of a working character. Close-ups: 666 × 667.
3. Make the full sheets:

   ```bash
   python3 scripts/stamp-views.py cap-views.webp fitted-hat.webp --on hoodie
   ```

   ```bash
   python3 scripts/stamp-views.py cap-closeup.webp fitted-hat-p.webp
   ```

4. Check them:

   ```bash
   python3 scripts/check-sprites.py fitted-hat.webp fitted-hat-p.webp --head H2
   ```

5. Move them to `assets/artist/`, and add the lightness (`MID`) and joins. Today `scripts/cut-artist.py` writes those for the three working characters only; the first new piece needs that step added.
6. Mark it working in `CLOTHING_COMPATIBILITY.json`, then draw the compatibility sheets again.
