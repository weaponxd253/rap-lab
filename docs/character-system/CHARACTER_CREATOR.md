# Create your artist

Four steps and a last look, with the walking character and the close-up on screen the whole time (`create.js`).

![The creator on a computer and a phone](reference/creator.webp)

| Step | You choose |
| --- | --- |
| 1. Appearance | A ready-made artist, or build your own: body type (male, female), face. Skin for both |
| 2. Grooming | Hairstyle, makeup and face paint (your own artist only), hair color |
| 3. Outfit | Top, T-shirt underneath, trousers or shorts, sneakers, hat (your own artist only), chain, each in a few colors |
| 4. Identity | Stage name, hometown, era, musical direction, and "Adjust your strengths" for the 12 skills |
| Last look | The finished card, ambition and difficulty |

## Rules

- **Every change shows in both pictures.** Both come from the same choices through `ready()` in `artist-wear.js`. The old pair stays until both new pictures are ready.
- Turn, walk and expression are under the preview. With reduced motion the walk waits until asked.
- What doesn't go together isn't shown, and a line says why: a top bun, a big afro and a flat top hide the hats. [Hair and hats](APPEARANCE.md) has the rules.
- **Clothes are free and give no advantage.** Everybody chooses from the same list (`BASICS` in `wardrobe.js`) and owns all of it.
- "Surprise me" only picks things that go together, and never touches the career's dice.
- **Ready-made and built artists are two paths, and nothing passes between them.** A ready-made artist keeps the hair and hat they were painted with. A built artist has 12 faces, 22 haircuts and 5 kinds of hat. What you chose on one path waits while you try the other.
- Built artists have no beards yet: the two goatees are painted on ready-made faces.

## Saves

`build.start` keeps the outfit and body chosen here. The wardrobe opens with them, "back to the clothes I started in" returns to them, and a saved artist can be brought back with them. A ready-made artist left as they are saves nothing extra. `kit: 2` in it says the artist was made since the two paths were kept apart. Older careers have no `kit`, or no `build.start`, and look as they always have. An older mixed artist brought back into the creator gets the parts that fit their face. A half-made artist from the old five steps opens on step 1 with their name, direction and look.
