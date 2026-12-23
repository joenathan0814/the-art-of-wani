# The Wani-Verse

The full site: the book at `/`, the rooms it opens into, and Cassandra's private studio at `/studio`.

## Run it

```
npm install
npm run build
npm run studio:password     (choose the studio password, once)
npm start                   (opens on http://localhost:4310)
```

`npm run dev` is the same with live reload. `npm test` checks the paper maths.

## Where things live

| Folder | What it holds |
|---|---|
| `content/` | Everything Cassandra edits: artwork, projects, characters, journal, settings |
| `content/media/` | Web-sized copies |
| `content/originals/` | Untouched originals of anything uploaded in the studio |
| `content/private/` | The studio password (scrambled) and commission briefs. Never share or commit it |
| `lib/book/` | The book: paper maths, renderer, page layouts, controls |
| `public/book/` | Art for the book's composed pages |

`npm run seed -- --force` resets the content to the starting set and **erases studio edits**. It reads `../../Other Works`.

## Putting it online

It needs a host that runs Node 20.9 or later and keeps files on disk between restarts: a small server, or a service with a persistent volume. Hosts that wipe the disk, such as Vercel, would lose uploads and briefs. Moving to a hosted database and file store means replacing `lib/store.js`, `lib/media.js`, `lib/password.js` and the file reads in the `media`, `studio/files` and `api/commission` routes.

Set before building:

- `SITE_URL`: the public address, for example `https://example.com`. Used in share links and the sitemap.
- `CONTENT_DIR`: optional, where `content/` lives if not here (your persistent volume). Back this folder up.

Use HTTPS. Briefs arrive in the studio inbox only; no email is sent.

## Link previews

`public/share.jpg` is the card shown when the site is shared. Each artwork, project, character and journal entry gets its own card from `/card/...`, made from its picture. Previews only appear once the site is on a public address, because X and WhatsApp fetch the picture themselves. Both remember old cards for a while after a change.

## The opening and the journey

- **First visit:** the cover is blank until the visitor draws a line; the ink spreads from it. Left alone for 7 seconds, the book draws its own. It shows once per browser session.
- **`/inside`:** eight pictures, each one inside the last. The route, the openings and the table colours are in `lib/inside/worlds.js`. A picture hidden in the studio drops out by itself.
- **Paper layers:** `public/inside/*.png` are cut-out masks only; the pictures themselves are never altered. A new picture needs a mask, made with `scripts/cut-layers.py` (Python with OpenCV).
- **The visitor's drawing** stays in their own browser. Nothing is uploaded.
- **Sound:** pencil on paper and a page turning, nothing else, off until switched on (`lib/sound.js`).

## What is fixed and what is editable

The book's "Two paintings" spread shows the first two artworks marked "Show in the book". The other book pages, and the text on the About and Worlds pages, are composed by hand in code.
