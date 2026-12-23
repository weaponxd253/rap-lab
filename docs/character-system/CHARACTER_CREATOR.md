# Create your artist

A design, not built yet. Four steps, with the walking character and the close-up on screen the whole time.

![Mock-up on a computer and a phone](reference/creator-mockup.webp)

## The steps

| Step | You choose | With today's art | Waits for art |
| --- | --- | --- | --- |
| 1. Appearance | Face, skin, body type | 3 faces, 8 skin tones | Body types, more faces, female characters |
| 2. Grooming | Hair, hair color, facial hair | 2 haircuts, 8 colors, 3 kinds of facial hair | More haircuts. Facial hair is painted on the face, so choosing it changes the face too |
| 3. Starting outfit | Top, trousers, shoes, hat, chain | The clothes every artist already owns | More hats |
| 4. Artist identity | Stage name, hometown, starting era, musical direction | All of it | Nothing |

## Rules

- **Every change shows in both pictures at once.** Both come from one `build.wear` through `ready()` in `artist-wear.js`. The old picture stays until both new ones are ready, so they never disagree.
- Turn, walk and expression buttons under the preview. With reduced motion, the walk stays still until asked.
- Something that can't be worn together is greyed out with the reason beside it.
- What has no art isn't shown. No locked rows.
- **Clothes are free and give no advantage.** Only what everyone already owns is offered, so a new career starts level.
- "Surprise me" picks from things that go together. Your earlier choices come back if you go back a step.

## What happens to today's five steps

| Today | Becomes |
| --- | --- |
| Appearance (three finished looks) | Steps 1 to 3. The three looks stay as quick starts |
| Identity | Step 4 |
| Direction | Step 4, as the musical archetype |
| Artist DNA | "Adjust your strengths", an optional panel in step 4 |
| Career preview | The last screen of step 4, with Begin career |

## Saves

Choices go in `build.wear`, which the game already reads, and in `wardrobe.body`. Older careers have neither and look as they always have. A drafted artist from before opens on step 1 with their look chosen.

## Building it

1. The four steps with today's art.
2. Buzz-cut heads and the H1 cap, then more hair and hats.
3. Body types, one fit at a time.
