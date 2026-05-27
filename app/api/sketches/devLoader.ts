import { promises as fs } from 'fs';
import path from 'path';
import { SketchMetadata } from '@/src/types';
import { loadP5JsonLibs } from '@/src/lib/p5json';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function formatDate(date: Date): string {
  const month = MONTHS[date.getMonth()];
  const day = date.getDate().toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${month} ${day}, ${year}`;
}

const KNOWN_PACKAGES: Record<string, string> = {
  'd3': 'https://cdn.jsdelivr.net/npm/d3@7',
  'd3-delaunay': 'https://cdn.jsdelivr.net/npm/d3-delaunay@6',
  'lodash': 'https://cdn.jsdelivr.net/npm/lodash@4.17.21/lodash.min.js',
  'jquery': 'https://cdn.jsdelivr.net/npm/jquery@3.7.1/dist/jquery.min.js',
};

function packageToCdnUrl(pkg: string): string | null {
  if (KNOWN_PACKAGES[pkg]) return KNOWN_PACKAGES[pkg];
  if (pkg.includes('/')) return `https://cdn.jsdelivr.net/npm/${pkg}`;
  return `https://unpkg.com/${pkg}`;
}

function generateTagsFromCode(code: string): string[] {
  const tags: string[] = ['DEV'];
  const lower = code.toLowerCase();
  if (lower.includes('webgl') || lower.includes('3d') || lower.includes('shader')) tags.push('3D');
  if (lower.includes('particle')) tags.push('PARTICLES');
  if (lower.includes('noise') || lower.includes('perlin')) tags.push('NOISE');
  if (lower.includes('recursive') || lower.includes('fractal')) tags.push('FRACTAL');
  if (lower.includes('voronoi') || lower.includes('delaunay') || lower.includes('tessellation')) tags.push('GEOMETRY');
  return tags;
}

function generateThumbnailFromId(id: string): string {
  const hash = id.split('').reduce((acc, char) => {
    return ((acc << 5) - acc) + char.charCodeAt(0);
  }, 0);
  const seed = Math.abs(hash);
  return `https://picsum.photos/seed/${seed}/800/800`;
}

export async function loadLocalSketches(dirPath: string): Promise<SketchMetadata[]> {
  const resolved = path.resolve(dirPath);
  let entries;
  try {
    entries = await fs.readdir(resolved, { withFileTypes: true });
  } catch {
    console.warn(`Dev sketches directory not found: ${resolved}`);
    return [];
  }

  // Load global p5.json libs if present
  const p5JsonPath = path.join(resolved, 'p5.json');
  let globalLibs: { dependencies: string[]; cdnUrls: string[] } | null = null;
  try {
    const p5Content = await fs.readFile(p5JsonPath, 'utf-8');
    globalLibs = loadP5JsonLibs(p5Content);
  } catch {
    // p5.json is optional
  }

  const files = entries
    .filter(e => e.isFile() && e.name.endsWith('.js'))
    .sort((a, b) => a.name.localeCompare(b.name));

  const sketches: SketchMetadata[] = [];

  for (const file of files) {
    const id = file.name.replace(/\.js$/, '');
    const filePath = path.join(resolved, file.name);
    let code: string;
    let mtime: Date;
    try {
      code = await fs.readFile(filePath, 'utf-8');
      const stats = await fs.stat(filePath);
      mtime = stats.mtime;
    } catch (e) {
      console.warn(`Failed to read dev sketch ${file.name}:`, e);
      continue;
    }

    const depsMatch = code.match(/^\/\/\s*deps:\s*(.+)$/im);
    const dependencies = ['p5.js'];
    const cdnUrls: string[] = [];
    if (depsMatch) {
      const pkgs = depsMatch[1].split(',').map(p => p.trim()).filter(Boolean);
      for (const pkg of pkgs) {
        if (!dependencies.includes(pkg)) dependencies.push(pkg);
        const url = packageToCdnUrl(pkg);
        if (url) cdnUrls.push(url);
      }
    }

    // Merge global p5.json libs
    if (globalLibs) {
      for (const dep of globalLibs.dependencies) {
        if (!dependencies.includes(dep)) dependencies.push(dep);
      }
      for (const url of globalLibs.cdnUrls) {
        if (!cdnUrls.includes(url)) cdnUrls.push(url);
      }
    }

    sketches.push({
      id,
      title: id.toUpperCase(),
      description: '',
      date: formatDate(mtime),
      tags: generateTagsFromCode(code),
      thumbnail: generateThumbnailFromId(id),
      technicalDetails: {
        rendering: 'CANVAS 2D',
        dependencies,
      },
      code,
      cdnUrls,
    });
  }

  return sketches;
}
