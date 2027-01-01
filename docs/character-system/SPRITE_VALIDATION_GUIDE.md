# Checking character art

| Command | What it does |
| --- | --- |
| `python3 scripts/check-sprites.py` | Checks all working art, or the files you name |
| `python3 scripts/character-spec.py --check` | Says whether the anchors still match the art |
| `node scripts/contact-sheets.mjs` | Draws every supported cut and hat on every plain head, checks each picture and compares it with the [contact sheets](APPEARANCE.md#contact-sheets) |
| `python3 scripts/head-anchors.py --check` | Says whether `head-anchors.js` and the rear hair still match the art |
| `python3 scripts/clean-clothes.py --check` | Says which garments still have cutting crumbs to take off |
| `node scripts/character-compat.mjs` | Draws clothes, skin and color combinations with the game's renderer, for looking at |
| `node scripts/artist-check.mjs` | Dresses 212 combinations and checks all 4,028 pictures: whole, on the floor, not cut off |
| `node --test character-spec.test.js` | Says whether this standard matches the code |

The Python scripts need Pillow, numpy and scipy.

## One file

```bash
python3 scripts/check-sprites.py new/sprite.webp --fit M1 --floor 372
```

`sprite.webp` is read as a character, `portraits.webp` as a close-up strip, anything else as a layer named `<shape>-<layer>`. Use `--kind`, `--slot` and `--head` to say otherwise, and `--json` for Asset Studio. It ends with 1 if anything fails.

## What fails

| Check | Limit |
| --- | --- |
| Size and transparency | Exact size, RGBA, over a quarter of it empty |
| Halo, shadow or blur | See-through pixels over 5% of the figure |
| Edges | More than 3 solid pixels on a frame's edge |
| Pieces | Anything loose over 60 px |
| Floor | Standing feet more than 6 px off the floor row, stepping feet 8 |
| Size of the figure | M1: 340–370 tall, 130–165 wide, crown at row 6–24 |
| Direction | A side row facing the wrong way |
| Animation | Frames 0 and 2 less than 93% alike, or a step more than 93% like standing |
| Heads, hair, hats | Less than 90% alike across a row: they only slide. For hair that hangs and swings, the top 36 rows |
| Eyes and teeth | A face whose whites aren't marked, or a woman's smile whose teeth aren't. `scripts/mark-eyes.py` marks whites, irises, teeth and their soft edges, so a new skin tone leaves them their own color. `scripts/contact-sheets.mjs` tries every face in every tone |
| Hat fit | Sides or lower edge more than 8 px from the fitting line |
| Close-ups | Floating off the bottom, body moving between expressions, or two expressions the same |
| Names | Not `<shape>-<layer>.webp` |

The limits are in `CLOTHING_COMPATIBILITY.json`, a little outside what the working art measures. M2 to F3 get theirs from their first approved master; until then their size and floor aren't checked. Only the knit cap is checked against the fitting line; hats with a brim are looked at.

## What only an eye can check

Open these after any change to the art:

| Sheet | Look for |
| --- | --- |
| [Heads, hair, hats](APPEARANCE.md#contact-sheets) | Gaps at the forehead, hair through the hat, hair that stops in a corner |
| [Tops, trousers, shoes](reference/compat-clothes.webp) | Gaps at the waist and ankle |
| [Skin and color](reference/compat-colours.webp) | Folds that vanish, pale edges |

## Problems in the working art

| | Where |
| --- | --- |
| The same arm leads in both side steps | All three |

None of these are on the plain heads (`m1` to `m6`, `f1` to `f6`).

## Before new art goes in

1. `check-sprites.py` passes on every file.
2. A garment has been through `clean-clothes.py`, and the `colors` contact sheet looks right.
3. It's in the compatibility table, and the compatibility sheets are drawn again and looked at.
4. A cut or hat is in `appearance.js`, `head-anchors.py` has run, and `contact-sheets.mjs --write` is drawn and looked at.
5. `artist-check.mjs` includes it and passes.
6. The old characters haven't changed by a pixel.
