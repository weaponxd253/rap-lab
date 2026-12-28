# Career flow and the apartment hub

How a week runs: what to do next, how one job leads into another, and how time moves on.

## The pieces

| File | What it does |
| --- | --- |
| `week.js` | Notes what you did this week and where you stood when it began |
| `planner.js` | Your career stage, what you're aiming at, suggestions, and your plan |
| `flow.js` | The song pipeline, and what to offer when a job is finished |
| `recap.js` | The end-of-week recap and the preview of next week |
| `hub.js` | The five menus, and the one list of things that need you |
| `planner-ui.js` | Draws the planner, the completion cards and the recap |

The rules work on the saved career and don't touch the page. Careers saved before this load unchanged.

## Five menus

Create, Career, Connect, Lifestyle and City sit under the room. Each entry shows its cost, or that it's free. Everything in the apartment is still clickable, and both ways lead to the same places.

## Your week

The planner replaces the objective cards. On a wide screen it's a column beside the room. On a smaller one it's a bar that opens as a drawer from the bottom.

- Add anything it suggests, or let **Fill my week** choose. Every item shows its actions and energy before you commit.
- Move items up or down, take them off, or put what runs out first. You can do them in any order, or ignore the plan.
- **Go straight on to the next thing on my plan** starts the next item after a few seconds. You can stop it.
- Shows you've agreed to play this week come first, because missing one costs you.
- An invite counts as running out only in its last two weeks.
- When you're out of actions, one line says so and offers to end the week.

Suggestions follow your career stage: beginner, underground, emerging, established, superstar, mogul or veteran. They also follow what you're in the middle of, such as an album, a feud or a label.

## One thing leads to the next

A song goes through write, choose a beat, record, prepare the release, release and promote, and see how it did. Finishing a step shows a card with the result, the next step and its cost, and a way home. The same happens after albums, shows, producer sessions, contract offers and interview invitations.

## Ending the week

The recap shows what you did, your energy, what you'll recover, next week's actions and what's coming up. It warns you about a show you haven't played or an invite that's about to go.

A week gives back 45 energy. Resting in the week gives 30 more, for one action.

## What's free

Looking never costs an action or energy: messages, charts, money, wardrobe, catalog, offers, the city map and the planner. Writing takes 1 action, recording 2, a business meeting 1, and a show 2 or more.

## Less on screen

- Object names show in a small dark label on hover, or when you walk up to something with the keys.
- **Outline what you can use** is a switch in the display settings, off to start with.
- **Needs you** in the top bar is one list, most pressing first. Messages are counted on the phone only.

## Back, and coming back

- The browser's Back, which is the swipe on a phone, does what Esc does (`goBack` in `play.js`): it closes the panel, or presses the visible leave button with its usual question. With nothing open it goes to the menu. `game.js` keeps one extra step in the history to catch it.
- A reload returns you to what you were in the middle of: a show, an interview, a battle, a showcase or a recording session.
- Leaving a show before you play it asks first, because the slot and the action are gone.
- For a moment after a dialogue or a result card closes, clicks on the room are ignored, so a double click doesn't send your artist to the wardrobe.

## Small screens

- Under 500 px tall, an open panel hides the week and menu bars and takes their room.
- Upright, the stage has its own layout (`stage-layout.js`): the room cropped in on the artist, the meters in a row, and a tall lane where the words fall to the ring. It's the same round with the same timing, and you can turn the phone mid-song. Positions belong in `place()`, and anything drawn in the room goes through `inRoom()`.
- Upright, the city is a list of places over the map, not pins.
- The notebook keeps progress and the next step above the page and the main button below it; between them come the lines to choose from, then what's written and the settings. The booth hides the other sections during a take, and a tap anywhere counts.

## Checks

`flow.test.js` covers the rules. `npm run journeys` plays the menus, the cards and the recap in a browser, on a desktop and a phone.
- `node scripts/play-check.mjs`: Back, a reload in the booth, leaving a show, the upright stage and the phone layouts, in a real browser.
