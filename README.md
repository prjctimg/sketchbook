# skchbk

![skchbk](screenshot.png)

A tiny (~2kloc) gallery to showcase your p5.js sketches hosted on GitHub gists
🎏.

No framework, `index.html` + `app.js` + `styles.css`.

Pair it with a `p5d` client for your editor, for example
[p5.nvim](https://github.com/prjctimg/p5.nvim) to create and publish
sketchspaces easily.

## Run locally

```sh
# using Python
python3 -m http.server 3000

# Node dev server
bun install
bun run dev
```

Open [localhost:3000](http://localhost:3000) to see the preview, you'll need an
active internet connection.

## Making it your own

There's a few files that you'll need to edit to make the template feel like your
own:

| File                | What to change                                                                                                                                                                                                                                      |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sitemeta.json`     | Primary site config: title/description/URL/image/author/keywords/locale/theme color/twitter handle, favicon emoji, and GitHub gist source (`github.username`, optional `github.gistIncludeMarker`).                                                 |
| `index.html`        | Static HTML shell and fallback SEO/social metadata (title, description, OpenGraph/Twitter tags, canonical URL, JSON-LD, fonts). Runtime values are synced from `sitemeta.json`, but keep this file's defaults in sync for crawlers and first paint. |
| `site.webmanifest`  | PWA/app metadata (`name`, `short_name`, `description`, colors, icons). Update when changing site name/branding.                                                                                                                                     |
| `sitemap.xml`       | Sitemap URL(s) and `<lastmod>`. Update the domain and dates for your deployment.                                                                                                                                                                    |
| `robots.txt`        | Crawler rules and `Sitemap:` URL. Update the sitemap domain for your deployment.                                                                                                                                                                    |
| `skchbk.png`        | Social/preview image referenced by metadata and manifest. Replace with your own image (and update sizes/paths if needed).                                                                                                                           |
| `styles.css`        | Visual styles. Loaded by `app.js` (no `<link>` entry in `index.html`).                                                                                                                                                                              |
| `app.js`            | App behavior and UI.                                                                                                                                                                                                                                |
| `server.js`         | Local/self-hosted Node static server (port/host and allowed static files).                                                                                                                                                                          |
| `scripts/build.mjs` | Static build output (`public/`) file list for static hosts. Keep this in sync with files required at runtime.                                                                                                                                       |

### `sitemeta.json`

Here's asample `sitemeta.json` file

```json
{
  "site": {
    "title": "skchbk",
    "description": "Exploring the arts with code 🎏",
    "url": "https://skchbk.prjctimg.me",
    "image": "/skchbk.png",
    "imageAlt": "",
    "keywords": "p5.js,  prjctimg, skchbk, sketchbook",
    "author": "prjctimg",
    "robots": "index, follow",
    "locale": "en_US",
    "themeColor": "#1f2937",
    "twitterHandle": "@prjctimg"
  },
  "faviconEmoji": "🌠",
  "github": {
    "username": "prjctimg",
    "gistIncludeMarker": ""
  }
}
```

- `github.username`: GitHub account whose public gists are shown.
- `github.gistIncludeMarker`: optional. When set (e.g. `// @sketch`), only gists
  whose `sketch.js` starts with that marker are included.

## Gist

Each gist must contain a `sketch.js` file. Optional files such as `p5.json` can
define teh sketch dependencies but is not necessary if your sketch has no
dependencies.

The first gist comment by the original poster (OP) is used as the description
text.

You can use both instance and global mode for the sketches.

## Deployment

### Vercel (static host)

`bun/npm run build` copies the deployable files into `public/` (see
`scripts/build.mjs`).

Configure your host to publish the `public/` directory. For example, in Vercel,
use as the build command `bun/npm run build` and the output directory as
`public`.

### Node (self-hosted)

The included Express server serves the same static files for local/dev or simple
self-hosting:

```sh
bun install
PORT=3000 bun run start
```

## Good to know

- Gists are fetched live from the public GitHub API in the browser.
  Unauthenticated requests are rate-limited by GitHub.
- Gallery previews render lazily and stop after the first frame to reduce CPU
  load.

## License

This is free software, released under GPL-3.0.

(c) 2026, [prjctimg](https://prjctimg.me)
