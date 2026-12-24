# Makeup and face paint

For artists built from parts (`m1`–`m6`, `f1`–`f6`). The three ready-made artists don't have it until each one is fitted.

| Part | Choices |
| --- | --- |
| Lipstick | 8 shades, matte or glossy |
| Eyeshadow, eyeliner | 8 and 4 shades, along that face's own lids |
| Blush, highlighter | 4 and 2 shades |
| Face paint | 7 colors: bars, dots, band, half face |

Chosen in the creator (Grooming), and later in the wardrobe under You. Free, any time. Saved with the artist's body as `{part: shade}` or `{part: [shade, style]}`; no makeup is `null`, and an older save looks exactly as it did.

**How it's drawn.** `makeup.js` has the shades. `scripts/makeup-masks.py` makes three small pictures per face, `<face>-mk1` to `-mk3` (`-p` close up), with three masks each in red, green and blue. `paintMakeup` in `artist-wear.js` colors the face through them after the skin tone goes on. It keeps the light and shade of the face, and deepens a pale shade on deep skin.

**Eyes and teeth.** The masks leave them out and the paint skips their marked pixels. Brows and lashes stay on top of paint. `check-sprites.py` checks the masks; `contact-sheets.mjs` checks full makeup on every face in every skin tone.

**What it does.** Face paint, or a loud lip or lid, helps an outfit a little on stage, in videos, at awards and in interviews, and more when bold is in. It never counts against you.

**Known limit.** Half a face covers the artist's right side, so walking left shows none of it.

Detailed designs are painted by hand over the [templates](templates/README.md).
