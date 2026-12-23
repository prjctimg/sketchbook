# skchbk

![skchbk](skchbk.png)

A vanilla JS gallery for p5.js sketches loaded live from GitHub Gists.

No framework, no bundler. The site is a static web app (`index.html` + `styles.css` + `app.js`) using Web Components for sketch previews. A small `build` script exists only to assemble a `public/` folder for static hosts (e.g. Vercel).

## Run locally

Serve the folder with any static file server:

```sh
# Option A: simple static server
python3 -m http.server 3000

# Option B: the included Node dev server (serves the same static files)
bun install
bun run dev
```

Then open `http://localhost:3000`.

## Configuration

Edit `sitemeta.json`:

```json
{
  "site": {
    "title": "skchbk",
    "description": "A generative p5.js artifact archive.",
    "url": "https://skchbk.prjctimg.me"
  },
  "github": {
    "username": "prjctimg",
    "gistIncludeMarker": ""
  }
}
```

- `github.username`: GitHub account whose public gists are shown.
- `github.gistIncludeMarker`: optional marker (e.g. `// @sketch`). When set, only gists whose `sketch.js` starts with that marker are included.

## Gist format

Each gist must contain a `sketch.js` file. Optional files:

| File | Purpose |
|------|---------|
| `p5.json` | Dependency definitions (`libs` field) |
| `thumbnail.png` / `thumbnail.jpg` | Gallery thumbnail |

The first gist comment by the gist owner is used as extra description text.

### Sketch format

Use p5 instance mode:

```js
// deps: d3-delaunay
const sketch = (p) => {
  p.setup = () => {
    p.createCanvas(400, 400);
  };

  p.draw = () => {
    p.background(220);
    p.circle(p.width / 2, p.height / 2, 50);
  };
};
```

- Access p5 through the `p` parameter (`p.createCanvas()`, `p.width`, etc.).
- Add CDN deps with `// deps:` (comma-separated npm package names).
- For legacy p5, add `// @legacy 1.9.0` (or another version).

## Notes

- Gists are fetched live from the public GitHub API in the browser. Unauthenticated requests are rate-limited by GitHub.
- Gallery previews render lazily and stop after the first frame to reduce CPU load.
- Open a sketch to run it live, reload it, or view its source.

## License

(c) 2026, prjctimg — GPL-3.0
