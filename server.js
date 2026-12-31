import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Minimal static server for local development / self-hosted Node deployments.
// The production Vercel deploy uses the static `public/` output built by
// `scripts/build.mjs` (see vercel.json), so this server is not used on Vercel.

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Bind to 0.0.0.0 so the dev server is reachable from containers/VMs.
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const app = express();

// Explicit allowlist of files served by this dev server.
// Keep in sync with the files copied by scripts/build.mjs.
const STATIC_FILES = new Map([
  ['/', 'index.html'],
  ['/index.html', 'index.html'],
  ['/styles.css', 'styles.css'],
  ['/app.js', 'app.js'],
  ['/sitemeta.json', 'sitemeta.json'],
  ['/skchbk.png', 'skchbk.png'],
  ['/robots.txt', 'robots.txt'],
  ['/sitemap.xml', 'sitemap.xml'],
  ['/site.webmanifest', 'site.webmanifest'],
]);

app.use((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).send('Method not allowed');
    return;
  }

  const filename = STATIC_FILES.get(req.path);
  if (filename) {
    res.sendFile(path.join(__dirname, filename));
    return;
  }

  if (!path.extname(req.path)) {
    res.sendFile(path.join(__dirname, 'index.html'));
    return;
  }

  res.status(404).send('Not found');
});

app.listen(PORT, HOST, () => {
  console.log(`skchbk server listening on http://${HOST}:${PORT}`);
});
