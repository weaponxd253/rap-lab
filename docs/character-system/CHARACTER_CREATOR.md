# Create your artist

Four steps and a last look, with the walking character and the close-up on screen the whole time (`create.js`).

![The creator on a computer and a phone](reference/creator.webp)

| Step | You choose |
| --- | --- |
| 1. Appearance | One of the three ready-made artists, or: body type (male, female), face, skin |
| 2. Grooming | Hairstyle, hair color, facial hair |
| 3. Outfit | Top, T-shirt underneath, trousers or shorts, sneakers, hat, chain, each in a few colors |
| 4. Identity | Stage name, hometown, era, musical direction, and "Adjust your strengths" for the 12 skills |
| Last look | The finished card, ambition and difficulty |

## Rules

- **Every change shows in both pictures.** Both come from the same choices through `ready()` in `artist-wear.js`. The old pair stays until both new pictures are ready.
- Turn, walk and expression are under the preview. With reduced motion the walk waits until asked.
- What doesn't go together is greyed out with the reason beside it. What has no art isn't shown.
- **Clothes are free and give no advantage.** Everybody chooses from the same list (`BASICS` in `wardrobe.js`) and owns all of it.
- "Surprise me" only picks things that go together, and never touches the career's dice.
- The twelve plain faces choose from 24 haircuts. The three faces painted with their hair on show only the two that fit them, and offer to change the face.
- A goatee is painted on its own face, so choosing one changes the face. Taking it off brings the clean face back.

## Saves

`build.start` keeps the outfit and body chosen here. The wardrobe opens with them, "back to the clothes I started in" returns to them, and a saved artist can be brought back with them. A ready-made artist left as they are saves nothing extra. Older careers have no `build.start` and look as they always have. A half-made artist from the old five steps opens on step 1 with their name, direction and look.
