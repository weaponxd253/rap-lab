# Master sprite specification

The reference for every playable character, haircut, hat and garment. The three working characters (hoodie, beanie, flannel) are the master geometry. Their art stays as it is.

| File | What it holds |
| --- | --- |
| [CHARACTER_ANCHORS.json](CHARACTER_ANCHORS.json) | Every measured point in all 48 frames. Made from the art by `scripts/character-spec.py`; never edited by hand |
| [CLOTHING_COMPATIBILITY.json](CLOTHING_COMPATIBILITY.json) | What goes with what, layer order, hair and hat rules, the validator's limits |
| [ASSET_GENERATION_GUIDE.md](ASSET_GENERATION_GUIDE.md) | How to make new art |
| [SPRITE_VALIDATION_GUIDE.md](SPRITE_VALIDATION_GUIDE.md) | How it's checked |
| [CHARACTER_CREATOR.md](CHARACTER_CREATOR.md) | The four-step creator |

**Working** means it's in the game. **Planned** means the rule is set and there's no art or code yet.

## What needs making next

1. **Walking sheets for the other builds.** Slim, muscular, broad, heavyset and curvy have a front view and a close-up body. To walk they need the same sixteen frames the plain male and female bodies have.
2. **Hats from the front and from behind.** The four new hats were supplied as close-ups. Their sides come from that picture; `scripts/cut-bodies.py` draws the front and back. Painted ones can replace them, file for file.
3. **Walking art for the leather jacket, team jacket, blazer and track top.** Their close-ups are in `content/art/phase11/characters/tops-closeup.webp`.

## 1. Files and frames

| | Walking sheet | Close-up |
| --- | --- | --- |
| Image | 1024 × 1536 | 2000 × 667 |
| Frame | 256 × 384 | 666 × 667 |
| Layout | 4 columns × 4 rows | 3 across; the last 2 px are unused |
| Format | WebP, RGBA, transparent | The same |

## 2. Directions and steps

| Row | Direction | Frames |
| --- | --- | --- |
| 0 | down (facing you) | 0–3 |
| 1 | left | 4–7 |
| 2 | right | 8–11 |
| 3 | up (from behind) | 12–15 |

Columns are stand, step A, stand, step B, looping at 7 frames a second. Frame 0 of a row is also the standing pose. Steps A and B lead with opposite feet. In the working side views the same arm leads in both; new art should swap arms too.

![Movement](reference/movement.webp)

## 3. Proportions and body types

| Measure (M1, standing) | Pixels |
| --- | --- |
| Crown to floor, hair included | 348–363 |
| Width from the front | 136–159 |
| Chin to waist join | 112–142 |
| Waist join to floor | 131–138 |
| Floor row (`feetY`) | 372 hoodie, 377 beanie, 371 flannel |
| Free rows above the crown | 9–21 |
| Heads tall (skull to chin) | 4.6 on H1, 3.6 on H2 |

![Proportions](reference/proportions.webp)

| Fit | Builds | Status |
| --- | --- | --- |
| M1 | Average male (and the three first characters) | Working |
| M2 | Muscular and broad-shouldered male | Planned |
| M3 | Heavyset male | Planned |
| F1 | Average female | Working |
| F2 | Athletic and curvy female | Planned |
| F3 | Full-figured female | Planned |

Slim and average share clothes only if their outlines agree within about 4 px at shoulder, waist and hip. Check that when each master is drawn, and split the fit if they don't.

**M1 and F1 share loose tops and long trousers**: both plain bodies are painted in the same poses at the same height, and those clothes hide the build. T-shirts, bare arms, shorts and legs have a drawing for each.

**The first twelve body references** show builds well, and every body on a sheet has the same head, which is right. They can't be used as sprites: they're 7.5 to 8.3 heads tall and only face forward. Take the width of the shoulders, waist and hips from them, relative to height, and draw that on the working character's head, height and poses. The tall ones don't have a fit: there's no room above the head.

![Body references](reference/body-reference.webp)

## 4. Anchors

Pixels from the top left of a frame, x right, y down. Each character has all sixteen frames in the JSON.

| Anchor | What it is |
| --- | --- |
| `join.neck` | Lines up head and top. y is the chin (from behind, the collar); x is the middle of the neck, or of the head from the side |
| `join.waist` | Lines up top and trousers |
| `face` | Eyes, brow, nose, mouth, chin, ears |
| `shoulders`, `hands`, `feet` | Outline of the top 30 px under the chin; middle of each hand; bottom of each shoe. Shoes that touch count as one, and a hidden hand is left out |
| `crown`, `baseline`, `bounds` | Top, bottom and edges of the figure |
| `headShift` | How far the head has moved since frame 0 |

Hoodie, frame 0 of each direction:

| | Neck | Waist | Eyes | Chin |
| --- | --- | --- | --- | --- |
| down | 126, 101 | 125.5, 234 | 117 and 142, 61 | 130, 100 |
| left | 122.5, 96 | 126, 230 | 97, 58 | 88, 95 |
| right | 131, 96 | 126.5, 229 | 158, 58 | 168, 95 |
| up | 120, 97 | 133, 236 | | |

![Hoodie anchors](reference/anchors-hoodie.webp)
![Beanie anchors](reference/anchors-beanie.webp)
![Flannel anchors](reference/anchors-flannel.webp)

**Heads slide; they never change shape.** Within a direction, the four heads are 91–99% the same picture. So a face, haircut or hat needs four drawings, not sixteen. `scripts/stamp-views.py` makes the rest. Bodies do change and need all sixteen.

## 5. Heads and hats

The plain heads were painted at the beanie character's size, and every hat was made for it, so **H2 is the standard for new characters**. H1 stays for the hoodie and flannel characters.

| | H1 (hoodie, flannel) | H2 (standard) |
| --- | --- | --- |
| Eye to chin, front | 37–39 | 47 |
| Eye to chin, side | 37 | 44 |
| Middle of ear to middle of ear | 54–57 | 67 |
| Between the eyes | 23–25 | 29 |
| Skull to chin (twice eye to chin) | 74–78 | 94 |

Male and female characters share H2. Never scale a hat between head sizes; draw it for each.

A hat hangs from the neck join. This is the working knit cap on H2, relative to that point:

| Direction | Left | Top | Right | Bottom |
| --- | --- | --- | --- | --- |
| down | −42 | −113 | 45 | −48 |
| left | −46 | −102 | 46 | −27 |
| right | −46 | −102 | 44 | −28 |
| up | −44 | −94 | 44 | −16 |

Hats go on the head, not on the hair. A brim may pass the sides; a crown must stay inside the free rows above the head.

![Hat placement](reference/hat-placement.webp)

## 6. Hair and hats

| Haircut | With a hat | Status |
| --- | --- | --- |
| Short locs, swept back | Compress | Working |
| Shaved, buzz cut | Standard. Only on plain heads: the first three faces have no bare scalp painted | Working |
| Waves, curly taper, flat top, short afro, cornrows, twists, wavy, slick back, coils, textured crop, top bun | Compress. Plain heads only | Working |
| Big afro, shoulder curls, long bob, side-part bob, box braids, long locs, long braids, long curls, long straight | Curve. Plain heads only | Working |
| Ponytail | Split, and not with fitted caps or bucket hats | Planned |

- **Every cut fits all twelve plain heads**, male and female. From the front and behind it is stretched to the head's width at the temples (`HEAD_WIDTH` in `body-art.js`).
- **Hair that hangs** (shoulder curls, both bobs, box braids and the four long styles) is drawn over the clothes. It swings with the step, so those eight keep their sixteen drawings.
- **Fades and partings** are thin hair, not painted scalp: the artist's own skin shows through.
- **Curve**: beside the hat the hair curves down from its edge instead of ending in a square corner.
- **Compress** (what the renderer does): no hair is drawn above the hat's lower edge or outside its sides.
- **Split** needs a new layer, `hang`: behind the top from the front, over it from behind.
- If two pieces can't be worn together, the page says so before you pick. Nothing is taken off without telling you.

Six haircut and hat pairings on each head are drawn in the [compatibility sheet](reference/compat-heads.webp).

## 7. Layers

Drawn first to last:

| | Layer | Hangs from | Close-up |
| --- | --- | --- | --- |
| 1 | shoes | trousers | No |
| 2 | bare (legs under shorts; the file ends in `-skin`) | trousers | No |
| 3 | legs | waist | No |
| 4 | back (inside of the collar) | top | Yes |
| 5 | face | neck | Yes |
| 6 | hair | neck | Yes |
| 7 | hat | neck | Yes |
| 8 | tee | top | Yes |
| 9 | chain | top | Yes |
| 10 | top | waist | Yes |
| 11 | zip | top | Yes |
| 12 | hands | top | No |

- Trousers go at least 14 px above the waist join; every hem covers it.
- The neck goes at least 16 px below the neck join.
- Shoes belong to their trousers. A new shoe shape needs drawing with each trouser shape.
- Hands belong to their sleeves.
- A closed hoodie hides the chain.

![Layers](reference/layers.webp)

## 8. Color

There are no separate mask images. **The layer is the mask**: every pixel in it is recolored, keeping its lightness, so folds stay folds.

| Kind | Rule |
| --- | --- |
| Cloth, hair, hat | The whole layer takes the new color |
| Buzz cut | The hair color mixed with three parts in ten of the skin, so the scalp shows through |
| Skin | Only skin-colored pixels change (red at least 22 above blue). Eyes, brows, beard and earrings stay |
| Shoes | The whole layer, but bright soles stay pale |
| Zip and trim | Never recolored |

Paint recolorable pieces in one mid-tone hue with clear folds: lightness 40 to 130 of 255. Keep pure black for outlines. Anything that must keep its color goes in `zip`. Two-color garments aren't supported; the second color needs its own layer. The [color sheet](reference/compat-colours.webp) shows the darkest and palest cases.

## 9. Close-ups

One three-quarter bust for everybody, facing right, made from the same layers.

- Order: neutral, pleased, skeptical.
- The chin is at y 375 and x 389–398; the eyes are at y 193–212. Layers aren't moved to fit, so this has to be right.
- Only the face changes between the three. Hair, hats and tops are one drawing used three times.
- The bust reaches the bottom edge of the frame.
- One bust per fit: only the shoulders and neck differ. All heads are the same size in close-up.
- Everything you can see in the walking sprite must match in the close-up, and it's made at the same moment from the same choices.

![Close-ups](reference/portraits.webp)

## 10. Names and folders

| What | Where |
| --- | --- |
| A finished character | `assets/looks/<id>/sprite.webp` and `portraits.webp` |
| A layer | `assets/artist/<shape>-<layer>.webp`, and `-p` for the close-up |
| Extra hair drawings | `<hair>-under`, `<hair>-hang` |
| A plain body | `m1-` or `f1-`: `f1-top.webp` is the female T-shirt, `f1-hands.webp` its bare arms. A face has its own number: `f4-face.webp` walking, `f4-face-p.webp` close up |
| A hat for a head size | `<hat>-hat.webp`, made for H2: `cap-hat.webp`. The knit cap is `beanie-hat` |
| Originals | `content/art/phase11/characters/` |

Small letters, numbers and hyphens. A color is never part of a name.

## 11. Checks

Every file passes `scripts/check-sprites.py`, every combination passes `scripts/artist-check.mjs`, and somebody looks at the compatibility sheets. See [SPRITE_VALIDATION_GUIDE.md](SPRITE_VALIDATION_GUIDE.md).

## 12. A new playable character

It needs:

1. A walking sheet and a close-up strip that pass the validator.
2. Head H2 and one of the six fits. A build that matches none of them needs a new fit here first.
3. A bare or buzz-cut version of the head, in four directions and close-up.
4. All eleven layers it uses, its joins, and its floor row.
5. An entry in `looks.js`, `CLOTHING_COMPATIBILITY.json` and `OWN` in `wardrobe.js`.
6. The old characters untouched: old saves draw exactly as before.

### What the renderer still needs

| Change in `artist-wear.js` | For |
| --- | --- |
| Read the hat rule for each haircut | Ponytail |
| Add the `hang` layer | Ponytail |

### Asset Studio

It should read the two JSON files rather than keep its own numbers, and run `check-sprites.py --json` on every import. A file with fails isn't saved to the game's folders.
