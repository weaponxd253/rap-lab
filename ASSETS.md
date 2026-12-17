# Assets

All art lives in `assets/` as WebP. Sources: provided by the project owner. Before any public or commercial release, confirm the license or terms of the tool used to make each file, and that no character reads as a specific real person.

## Backgrounds

All rooms are 1672×941 and drawn front-on. Scenes use them at 1:1, so characters also draw at 1:1.

| File | Room | Planned use | In use |
|---|---|---|---|
| `backgrounds/bedroom.webp` | Bedroom studio | Starting home base, studio tier 1 | No |
| `backgrounds/home-studio.webp` | Basement studio | Studio tier 2 | No |
| `backgrounds/pro-studio.webp` | Pro studio with plaques | Studio tier 3 | No |
| `backgrounds/radio-room.webp` | Radio interview room | Radio freestyles and interviews | No |
| `backgrounds/label-office.webp` | Label executive office | Contract offers and negotiation | No |
| `backgrounds/venue.webp` | Underground venue | Freestyle booth, shows, beef | Yes |
| `backgrounds/venue-mic.webp` | Mic stand cut from `venue.webp` | Drawn in front of the artist at (800, 300) | Yes |
| `backgrounds/city-map.webp` | City map | Clickable hub | No |

## Characters

Player looks are in `assets/looks/<id>/`, other characters in `assets/npcs/<id>/`. Each is listed in `looks.js`, and `looks.test.js` checks every file's size.

| Folder | Character | In use |
|---|---|---|
| `looks/look-01` | Player look: leather jacket | Yes |
| `npcs/interviewer` | Radio host | No |
| `npcs/rival-01` | Rival | No |

### Art spec for new characters

Every character needs two transparent WebP files:

- **`sprite.webp`**: 1024×1536, a 4×4 grid of 256×384 frames. Rows, top to bottom: facing camera, facing left, facing right, facing away. Columns: stand, step, stand, step. Feet near y = 360 inside each frame. Nothing crosses a frame edge.
- **`portraits.webp`**: 2000×667, three head-and-shoulders portraits side by side: neutral, pleased, skeptical. Leave a transparent gap at the 1/3 and 2/3 marks.

To add a player look: put both files in `assets/looks/<id>/`, add an entry to `LOOKS` in `looks.js`, and run `npm test`.
