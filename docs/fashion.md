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
| Trends, artist image and fashion events | Medium | Done, all ten events |
| Endorsements and your own clothing company | Later | Done. The rules are in [merch.md](merch.md) |
| Twelve achievements | Last | Done |

## What you can do

Open **Lifestyle → Wardrobe**, or walk to it.

- **Clothes.** Try on anything, owned or not. The mirror shows the artist as the game draws them, and the bars show what would change. Filter by kind, era, brand, rarity, yours, for sale and favorites. Most pieces come in several colors, and changing color is free.
- **Outfits.** One for each of eight occasions. An occasion with none wears your everyday outfit. The game can pick for you from what you own. Save up to eight by name.
- **You.** Fifteen faces, 24 haircuts (two for the faces painted with their hair on), eight hair colors and eight skin tones, free at any time.

Everything here costs no action and no energy. Only buying costs money.

| Occasion | Where it shows |
| --- | --- |
| Everyday | At home and on the main menu |
| Studio | In your room, while you write and record |
| On stage | Shows, tours, festivals, battles and showcases |
| Press | Interviews and radio |
| Business | Contract talks |
| Awards night | Fashion week, which has no scene of its own yet |
| Music video, formal | Nowhere yet: no scene has the artist in it |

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

## In fashion

`fashion.js` has the rules and `fashion-ui.js` the Image page in the wardrobe.

- Every six months there's a feeling, a piece and a color in fashion, and in some years an old piece on its way back. They depend on the year and the career.
- Your city and three age groups like different things. Who listens to you decides how much each counts.
- Following a trend helps an outfit a little. Suiting the occasion counts most. Price counts for nothing.
- An old piece that's back in fashion costs 40% more.

## Your image

It starts with the first change you make in the wardrobe. A career that never opens it has none, and plays as it did before.

- Eight numbers move a sixth of the way each month toward what you were seen in: streetwear identity, cultural authenticity, luxury prestige, visual originality, professional presentation, trend influence, era authenticity and signature style.
- Nine images. One is yours when it scores 55, leads, and holds for three months. Each moves how people see you by the same small amount a month, in its own direction, and stops at 75.
- A signature is one piece worn for six months or more. A chain from 1984 can still be it in 2026.
- Aim for another image, and getting there counts as a reinvention.
- Fashion standing, 0 to 100, comes from your strongest side, your influence and your signature.

| Seen | A good fit gives |
| --- | --- |
| On stage | Mainstream appeal, and 1 hype if people talk about it |
| Interviews | Public sentiment |
| Signing a contract | Industry reputation |
| Fashion week, February and September: 2 actions, 20 energy | Trend influence, industry reputation, mainstream appeal |

A poor fit costs nothing by itself, though the press may mention it.

## Things that happen

At most one every three months, and the same one not again for a year and a half: Nia proposes a new image, people copy your signature, the press writes about an outfit, a rival criticizes it, an old piece of yours comes back, or people connect you with an era. Two of them ask you something. If you don't answer in two months, the first answer stands.

Endorsements add four: Stride wants a shoe with your name on it, Maison Verrin asks you to design with them, a campaign does better than expected, and a sponsor with an exclusive deal sees you in somebody else's clothes. The shoe needs 250,000 fans and a fashion standing of 50. The collection needs 500,000, a standing of 60 and a taste for luxury or originality, and takes 2 actions and 15 energy. Each pays some money now, a falling share for eight months, and leaves you a piece to keep.

## Achievements

Twelve badges on the wall with the others, and along the bottom of the Image page with the next one named. `fashion-badges.js` has the rules. Each is earned once and kept.

| Badge | How |
| --- | --- |
| Bought and worn | Wear a top, trousers and shoes you bought yourself |
| Dressed for all of it | Three different outfits for the stage, the press and business, each scoring 4 for suiting it |
| The good stuff | Buy a luxury piece and wear it somewhere it goes over well (4.5 of 10) |
| Made for you | Have a chain made and be seen in it. Under a closed hoodie doesn't count |
| They remember the outfit | 7 of 10 on stage |
| A name on the tag | See a clothing, shoe or jewelry deal through to the end |
| Somebody new | Aim for a new image, get there, hold it for six months |
| You can tell from the back | One image for a year, with a piece worn for twelve months |
| Designed with | Design a shoe or a collection with a fashion brand |
| Off the rack | A collection of your own with good reviews and good sales |
| Everybody's wearing it | Start two trends and reach 70 trend influence |
| Icon | Three years at 80 fashion standing, two trends, and a signature worn for five years |

- Owning things earns nothing. Every badge about clothes asks you to wear them, and most ask how it went over or for how long.
- The last two can be earned in pieces under $400, and take a well-known artist about two to five years and five to seven years.
- 7 on stage is possible from 1984 on. 8 isn't, for most of the 1980s.
- An older save counts what it remembers. Months at 80 standing start counting now.

## Where the first clothes come from

A new artist picks a starting outfit in the creator ([docs/character-system/CHARACTER_CREATOR.md](character-system/CHARACTER_CREATOR.md)) and owns every starting piece. `scripts/cut-bodies.py` cuts the plain bodies, clipped hair and hats.
