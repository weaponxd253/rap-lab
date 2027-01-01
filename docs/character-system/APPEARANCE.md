# Hair, hats and heads

`appearance.js` decides who an artist is above the collar. The creator, the barber, the wardrobe, the shops, the stylist, the walking artist and the dialogue portraits all ask it, so they can't disagree. `artist-wear.js` draws the answer.

## Two kinds of artist

| | Ready-made | Built |
| --- | --- | --- |
| Who | Hoodie, Beanie, Flannel | 12 plain faces on two head templates, `m` and `f` |
| Hair | The one they were painted with | 22 cuts |
| Hats | Beanie's knit cap, which stays on. None for the other two | Five kinds |
| Clothes, colors, skin | All | All |

**Nothing is borrowed.** A pairing that isn't supported loses the hat. It never takes a part from another artist. Clothes aren't part of this: a jacket is a jacket, whoever it was first painted on, and it's only worn when it's chosen.

Artists made before this keep the look they had, mixed or not (`strict: false` in `resolveHead`). They're only offered what's supported now.

## Which hats go on which hair

| Cuts | Under a hat |
| --- | --- |
| Buzz, shaved, waves, taper, short afro, cornrows, twists, wavy, slick back, coils, crop | `tucked`: drawn in to the hat's width, closing on the neck |
| Shoulder curls, long bob, side-part bob, box braids, long locs, long braids, long curls, long straight | `lengths`: the hair leaves from under the hat's edge and falls back out to its full width |
| Flat top, big afro, top bun | No hat. Hats are hidden in the creator, the wardrobe, the shops and the stylist's picks, and the barber asks you to take the hat out of your outfits first |

## Layers

Shoes, bare legs, legs, collar back, **rear hair**, face, T-shirt, chain, top, zip, **front hair**, hat, hands. Short hair and its hat go straight after the face, so a collar covers them. Rear hair is what shows between the lengths, behind the neck. `scripts/head-anchors.py` makes it from the cut. A ready-made artist has one more layer, `own`: the pixels between the face and their own hair.

Where a neck or a waistband runs on under other clothes, `scripts/neck.py` carries the skin or cloth on softly, so no seam shows.

`python3 scripts/clean-clothes.py` takes off what a cut leaves behind: bits of the next piece, pale edges, loose threads. Those hide in the color the art was painted in and show once it's dyed. It marks the front of each garment as cleaned and leaves marked ones alone, so run it once after cutting a garment again. `--check` only says what hasn't been cleaned.

Cuts marked `fades` in `appearance.js` (taper, flat top, cornrows) are painted with skin in them. `fade` in `artist-wear.js` gives that skin the artist's own tone, and darkens dyed hair toward it.

## Anchors

| File | What | For |
| --- | --- | --- |
| `head-anchors.js`, `HEADS` | Crown, brow, eyes, temples, neck | All 15 heads, four directions and close up |
| `head-anchors.js`, `HAIR` and `HATS` | Crown, sides, tip and hem, from the neck | 20 cuts, 5 hats, four directions and close up |
| `artist-art.js`, `body-art.js` | Neck and waist, where head, clothes and trousers meet | All 16 walking frames |

A head doesn't change shape as it walks, so the first three move with the neck. A hat goes on at the neck, then up until its hem is clear of the eyes (`lifts`). Nothing here is typed in by hand.

## Contact sheets

Each row is a cut and each block a hat: front, left, right, back, close-up. A gap is a pairing that isn't supported.

[m1](contact/m1.webp) · [m2](contact/m2.webp) · [m3](contact/m3.webp) · [m4](contact/m4.webp) · [m5](contact/m5.webp) · [m6](contact/m6.webp) · [f1](contact/f1.webp) · [f2](contact/f2.webp) · [f3](contact/f3.webp) · [f4](contact/f4.webp) · [f5](contact/f5.webp) · [f6](contact/f6.webp) · [ready-made](contact/ready-made.webp) · [colors](contact/colors.webp)

`colors` is every top in white and red over a blue shirt, and the fades dyed on light and dark skin. Look at it first after any change to clothes.

`node scripts/contact-sheets.mjs` draws them all again and fails if a picture

- looks different from the sheet,
- is in more than one piece,
- has a hat over the eyes, in any of the 12 walking frames that show them or close up,
- has a flat shelf or a long straight edge at the side of the head,
- puts any of the skin color on teeth, eye whites or irises, gives hands a different tone from the face, or
- puts any makeup on eyes or teeth. These last two run on every face in every skin tone.

After a change you meant, run it with `--write`, look at the sheets, and keep them.
