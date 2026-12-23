# Checking character art

| Command | What it does |
| --- | --- |
| `python3 scripts/check-sprites.py` | Checks all working art, or the files you name |
| `python3 scripts/character-spec.py --check` | Says whether the anchors still match the art |
| `node scripts/character-compat.mjs` | Draws 32 combinations with the game's renderer, for looking at |
| `node scripts/artist-check.mjs` | Dresses 48 combinations and checks all 912 pictures: whole, on the floor, not cut off |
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
| Heads, hair, hats | Less than 90% alike across a row: they only slide |
| Hat fit | Sides or lower edge more than 8 px from the fitting line |
| Close-ups | Floating off the bottom, body moving between expressions, or two expressions the same |
| Names | Not `<shape>-<layer>.webp` |

The limits are in `CLOTHING_COMPATIBILITY.json`, a little outside what the working art measures. M2 to F3 get theirs from their first approved master; until then their size and floor aren't checked. Hats for H1 aren't checked for fit either until the first H1 cap is approved.

## What only an eye can check

Open these after any change to the art:

| Sheet | Look for |
| --- | --- |
| [Heads, hair, hats](reference/compat-heads.webp) | Gaps at the forehead, hair through the hat, old hair on the skin |
| [Tops, trousers, shoes](reference/compat-clothes.webp) | Gaps at the waist and ankle |
| [Skin and color](reference/compat-colours.webp) | Folds that vanish, pale edges |

## Problems in the working art

| | Where |
| --- | --- |
| The knit cap hangs 9–13 px past the ears on both H1 heads (5 on its own) | Clean shaven, trimmed goatee |
| Traces of the old locs on the forehead, and one ear showing from behind | Clean shaven with swept-back hair |
| Pale crumbs beside a hand from behind | White hoodie |
| The same arm leads in both side steps | All three |

The first two go away with the first two pieces in [the generation guide](ASSET_GENERATION_GUIDE.md).

## Before new art goes in

1. `check-sprites.py` passes on every file.
2. It's in the compatibility table, and the compatibility sheets are drawn again and looked at.
3. `artist-check.mjs` includes it and passes.
4. The old characters haven't changed by a pixel.
