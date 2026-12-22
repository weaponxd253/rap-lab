# Career saves

A career can run for decades and hold hundreds of songs, every one with its lyrics, its takes and its permanent profile. This is how that is kept.

## Where a career lives

| | |
|---|---|
| **IndexedDB** (`save-db.js`) | Every career, one record each. Browsers give this a share of the disk, usually hundreds of megabytes or more, instead of about 5 MB for everything. |
| **localStorage** | A small card per career (name, date, fans), so the menu opens at once and two open tabs can tell which of them is newer. |

Careers saved by older versions move over on the first visit. Each is copied, read back and compared before it counts as moved. The old copy stays until a later visit has opened the new one. A career that can't be read is left where it is and named in the menu; it is never deleted.

If a browser has no IndexedDB (some private windows), the game says so and keeps using localStorage, packed, with the old limit.

## What gets smaller, and what never changes

`save-codec.js` packs a career on its way to disk and unpacks it on the way back. **The unpacked career is identical to the one that went in, byte for byte.** Nothing is summarised, rounded or thrown away.

- **Lyrics.** A line used in a song, its draft and its alternatives is written once and pointed to by number.
- **Songs.** Facts stated twice in the same record, and shapes shared by hundreds of records, are written once.
- **The words stay in the career.** Lines point to a table *inside the save*, not to the game's lyric library. Editing or retiring a library line later can't rewrite a song you released years ago.

Anything that wouldn't come back exactly is stored whole. Saves from before packing still open. A save from a newer version of the game is refused instead of being guessed at.

| Career | Before | On disk | Save | Open |
|---|---|---|---|---|
| 440 songs | 5.0 MB | 1.7 MB | 37 ms | 19 ms |
| 3,000 songs | 29.6 MB | 9.1 MB | about 0.3 s | about 1 s, page included |

Rivals' songs were already limited to the ones that matter, so their discographies don't grow without end.

## Careers and backups

The **Careers and backups** screen, opened from the menu with **Load career**, shows how much space each career takes, what it is made of (lyrics, discography, rivals, world), and how full the browser's allowance is.

- **Back up** downloads the whole career as one file with a checksum.
- **Load a backup** checks the file before touching anything. A damaged or cut-off file is refused. If the career is already here, it asks before replacing it, with the date of each.
- **Ask the browser to keep saves** stops it clearing them when the disk runs low, if it agrees.

Browser storage can still be wiped by clearing site data. For a career you care about, download a backup now and then.

## Checks

- `node --test saves.test.js`: exact round trips, old saves, damaged files, refused disks.
- `node scripts/saves-check.mjs`: the same in a real browser, with two tabs, a save made while leaving the page, and 3,000 songs.
