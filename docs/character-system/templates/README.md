# Face paint templates

Blank faces for painted designs: skulls, flames, stars, glitter. Every close-up in the game has this angle, so one design fits all twelve faces.

| File | Use |
| --- | --- |
| `face-woman-calm.png`, `face-man-calm.png` | Start here |
| `…-smile.png` | Only if the design touches the mouth or cheeks |
| `…-angry.png` | Only if it crosses the brows |
| `guide.png` | Where the eyes, teeth, lips and middle of the face are |

## What to send back

1. **Only the paint**, no face, on the same bright green or a see-through background.
2. Same square, same size (1600 × 1600), nothing moved, turned or resized.
3. Eyes and inside of the mouth empty. Paint right up to them.
4. No green in the paint itself on a green background. For green designs use see-through.
5. PNG, one design per file, named like `paint-skull-calm.png`.

One design is enough for both women and men. The game moves it to each face, keeps the skin's light and shade in it, and leaves eyes, teeth and brows clean.

## Words for an image generator

Attach the calm template and use:

> Use the attached face only as a placement guide. Draw a [skull] face paint design that fits this exact face, angle and size. Return only the paint, with no face, skin, eyes, teeth or hair, on a flat bright green (#00FF00) background. Keep the square canvas and don't move, turn or resize anything. Leave the eyes and mouth opening empty. Flat face-paint texture, clean edges, no shadow, no text.

A good first set: skull, flames, stars, tears, cracks, glitter, sharp lines, diamonds.

`python3 scripts/face-templates.py` makes these again.
