# Fashion (Phase 11.2)

What you wear, where you wear it, and what people make of it. Clothes never change how well you write, rap or perform.

## Where it stands

| Milestone | Priority | Status |
| --- | --- | --- |
| Clean up clipping, necks and stray pixels | Critical | Built. `node scripts/artist-check.mjs` checks 912 pictures |
| Walking artist and portraits match | Critical | Built. Both are made from one outfit |
| Clothes kept in saves | Critical | Built |
| Wardrobe, owning and buying | High | Built |
| Clothes belong to their era | High | Built |
| Save and switch whole outfits | High | Built |
| Prestige and suiting the event | Medium | Half built: the page shows how an outfit reads and how well it suits, but it has no effect on the career yet |
| Shops, barber, jeweler and the five characters | Medium | Done |
| Trends, artist image and fashion events | Medium | Next |
| Endorsements and your own clothing company | Later | Builds on `sponsors.js` and `merch.js` |
| Twelve achievements | Last | The badges are ready |

## What you can do

Open **Lifestyle → Wardrobe**, or walk to it.

- **Clothes.** Try on anything, owned or not. The mirror shows the artist as the game draws them, and the bars show what would change. Filter by kind, era, brand, rarity, yours, for sale and favorites. Most pieces come in several colors, and changing color is free.
- **Outfits.** One for each of eight occasions. An occasion with none wears your everyday outfit. The game can pick for you from what you own. Save up to eight by name.
- **You.** Three faces, two haircuts, eight hair colors and eight skin tones, free at any time.

Everything here costs no action and no energy. Only buying costs money.

| Occasion | Where it shows |
| --- | --- |
| Everyday | At home and on the main menu |
| Studio | In your room, while you write and record |
| On stage | Shows, tours, festivals, battles and showcases |
| Press | Interviews and radio |
| Business | Contract talks |
| Music video, awards night, formal | Nowhere yet: no scene has the artist in it |

## Eras and prices

- `wardrobe.js` has 83 pieces. Each has the years it's in the shops. Nothing can be bought before its first year.
- What you own can be worn for good.
- Twelve years after a piece leaves the shops it comes back as vintage, for 70% more.
- Limited and rare pieces come and go each quarter. Which ones depends on the career, not on luck when you look.
- Prices follow the years, from 1984 to today.

## How an outfit reads

Five plain scales: street, luxury, classic, bold and sharp. Each occasion wants a different mix, so a dearer piece isn't better everywhere.

## How the artist is drawn

`scripts/cut-artist.py` cuts the three walking artists into layers and writes where the neck and waist are in all sixteen frames. `artist-wear.js` puts chosen layers together, colors them, and makes one walking sheet and one portrait strip in the format every character uses. So no scene had to learn anything new. An artist who hasn't changed anything keeps the original art.

If the layers can't load, the artist wears what they started in.

Shoes change color but not shape: a walking foot only meets the trouser leg it was drawn with.

After changing the art or the script, run:

- `python3 scripts/cut-artist.py`
- `node scripts/artist-check.mjs`

## What's needed for new shapes

The delivered bodies, hair and clothes face the front only, so they can't walk. T-shirts on their own, suits, jerseys, shorts, caps, glasses, women's bodies and other builds all need walking art. For each one:

- **Walking sheet**, 1024 × 1536, transparent. Four columns of steps and four rows: front, left, right, back. Each frame is 256 × 384 with the feet on the same line, about 372 down.
- **Portraits**, 2000 × 667, transparent. Neutral, pleased and skeptical, side by side.

The easiest to use is a whole character in plain, clearly different colors: one for the top, one for the trousers, one for the shoes, and bare hands. One new character gives a new top, trousers, shoes, hair and face, and they mix with what's there when the body is the same size. A different build needs its own set.

## The shops

`shops.js` has the rules and `shops-ui.js` the pages. City → Fashion district, the map, or Lifestyle → Barbershop.

| Place | Who | What |
| --- | --- | --- |
| Corner Stitch | Malik Easton | Tops, trousers, T-shirts and hats |
| Court & Lace | Nobody at the counter yet: no portrait | Shoes |
| Maison Verrin | Elena Marchetti | The house's own pieces, in every era |
| Castellan Jewelers | Marco Castellan | Chains, and one made for you: 1 action, 5 energy, ready next month |
| Freeman's Chair | Walter Freeman | A cut or a color. Costs money only |
| The Cutting Room | Nia Laurent | A styling session: 1 action, 5 energy, every three months, from 10,000 fans or if she likes you |

- Each shop has one conversation a month and one offer a month at most. Standing runs from 0 to 100: 5% off at 30, 10% off at 70, and one hidden piece at 45.
- From 50,000 fans a shop that knows you may give you something.
- Limited pieces from before 2008 reach the brand's home city two years before the rest of the country.
- The stylist never picks an outfit that suits the occasion less than yours, and won't charge if she can't improve it. A session moves how people see you by one or two points. Nothing here touches talent.
- `state.shops` is made the first time something happens in a shop. The wardrobe page buys at the same prices.
- A chain under a closed hoodie doesn't count toward how an outfit reads.
