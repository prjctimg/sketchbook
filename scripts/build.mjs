/**
 * Static build for Vercel deployment.
 *
 * This project is a plain static site (no bundler). The "build" step exists
 * so deployment platforms like Vercel get a clear output directory.
 *
 * What this script does:
 *   1. Recreates the output directory (`public/`) from scratch.
 *   2. Copies the deployable static files into it.
 *
 * When you add a new top-level static asset that the site needs at runtime
 * (for example a font file or a new icon), add it to the `files` list below.
 */
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Resolve paths relative to this script so it works no matter the cwd.
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');
const outDir = path.join(root, 'public');

// Static files that make up the deployed site.
// Keep this list in sync with the files referenced by index.html / server.js.
const files = [
  'index.html',
  'styles.css',
  'app.js',
  'sitemeta.json',
  'skchbk.png',
  'robots.txt',
  'sitemap.xml',
  'site.webmanifest',
];

// Start fresh so removed/renamed files don't linger in the output.
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

for (const file of files) {
  cpSync(path.join(root, file), path.join(outDir, file));
}

console.log(`Built static output to ${outDir} (${files.length} files)`);
