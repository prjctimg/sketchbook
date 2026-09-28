import { SketchMetadata } from '@/types';
import siteMeta from '@/sitemeta.json';
import { loadP5JsonLibs } from './p5json';
import { formatDate, generateThumbnailFromId, packageToCdnUrl } from './utils';

interface GistFile {
  filename: string;
  type: string;
  language: string;
  raw_url: string;
  size: number;
}

interface Gist {
  url: string;
  id: string;
  description: string | null;
  public: boolean;
  created_at: string;
  updated_at: string;
  html_url: string;
  files: Record<string, GistFile>;
}

interface GistComment {
  body: string;
  user: {
    login: string;
  };
}

const GITHUB_API_BASE = 'https://api.github.com';
const GITHUB_USER = siteMeta.github.username;

// Optional token from the deployment/build environment (e.g. Vercel).
// Attached to api.github.com requests to raise the rate limit from
// 60 to 5,000 requests/hour and to read gists/comments under that user.
// This must live server-side only — never expose it with a NEXT_PUBLIC_ prefix.
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;

function githubFetchInit(): RequestInit {
  return GITHUB_TOKEN
    ? { cache: 'no-store', headers: { Authorization: `Bearer ${GITHUB_TOKEN}` } }
    : { cache: 'no-store' };
}

async function fetchGists(): Promise<Gist[]> {
  const response = await fetch(`${GITHUB_API_BASE}/users/${GITHUB_USER}/gists?per_page=100`, githubFetchInit());
  if (!response.ok) {
    throw new Error(`Failed to fetch gists: ${response.status}`);
  }
  return response.json();
}

async function fetchGistComments(gistId: string): Promise<GistComment[]> {
  const response = await fetch(`${GITHUB_API_BASE}/gists/${gistId}/comments`, githubFetchInit());
  if (!response.ok) {
    return [];
  }
  const comments = await response.json();
  return comments.filter((c: GistComment) => c.user.login === GITHUB_USER);
}

function getFirstCommentText(comments: GistComment[]): string | null {
  const firstComment = comments[0];
  return firstComment?.body || null;
}

function generateTitleFromDescription(description: string | null, gistId: string): string {
  if (!description || description.trim() === '') {
    return `Sketch ${gistId.slice(0, 8)}`;
  }
  const firstLine = description.split('\n')[0].trim();
  if (firstLine.length > 50) {
    return firstLine.slice(0, 50) + '...';
  }
  return firstLine;
}

async function fetchSketchCode(rawUrl: string): Promise<string> {
  const response = await fetch(rawUrl, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Failed to fetch sketch code: ${response.status}`);
  }
  return response.text();
}

function extractNpmDependencies(code: string): string[] {
  const deps: string[] = [];
  const patterns = [
    /^\/\/\s*deps:\s*(.+)$/im,
    /\/\*\s*deps:\s*(.+?)\s*\*\/$/i,
  ];
  for (const pattern of patterns) {
    const match = code.match(pattern);
    if (match) {
      const pkgs = match[1].split(',').map(p => p.trim()).filter(Boolean);
      deps.push(...pkgs);
    }
  }
  return [...new Set(deps)];
}

function extractLegacyVersion(code: string): string | undefined {
  const patterns = [
    /^\/\/\s*@legacy\s*([\d.]+)?\s*$/m,
    /\/\*\s*@legacy\s*([\d.]+)?\s*\*\/$/i,
  ];
  for (const pattern of patterns) {
    const match = code.match(pattern);
    if (match) {
      return match[1] || '1.11.3';
    }
  }
  return undefined;
}

const FALLBACK_SKETCHES: SketchMetadata[] = [
  {
    id: '23c0c2860a17f2a699c8a8578f826686',
    title: 'Voronoi blobs',
    description: 'p5.js + Voronoi tessellation blob animation using d3-delaunay. Smooth organic movement across light and dark color palettes.',
    date: 'May 20, 2026',
    updatedAt: '2026-09-27T14:30:25Z',
    tags: ['generative', 'voronoi', 'd3', 'interactive'],
    thumbnail: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80',
    technicalDetails: {
      rendering: 'CANVAS 2D',
      dependencies: ['p5.js', 'd3-delaunay'],
    },
    gistUrl: 'https://gist.github.com/skchr/23c0c2860a17f2a699c8a8578f826686',
    cdnUrls: ['https://unpkg.com/d3-delaunay'],
    code: `// deps: d3-delaunay
// ============================================================
// p5.js + Voronoi tessellation Blob Animation
// ============================================================

const sketch = (p) => {
  const { Delaunay } = (typeof d3 !== 'undefined' ? d3 : (window as any).d3 || {});
  let points = [];
  let theme = 'light';
  let colorPalettes = {};
  let bgColors = {};
  let t = 0;
  const CELL_COUNT = 40;
  const SPEED = 0.4;

  p.setup = function () {
    p.createCanvas(p.windowWidth, p.windowHeight);
    p.noSmooth();

    colorPalettes = {
      light: [
        '#fca5a5', '#fdba74', '#fde047', '#86efac',
        '#67e8f9', '#93c5fd', '#c4b5fd', '#f9a8d4',
      ],
      dark: [
        '#4c1d95', '#1e3a8a', '#065f46', '#9f1239',
        '#312e81', '#6366f1', '#0f172a', '#0891b2',
      ],
    };

    bgColors = {
      light: '#ffffff',
      dark: '#0f172a',
    };

    initPoints();
  };

  function initPoints() {
    points = [];
    const palette = (colorPalettes as any)[theme] || colorPalettes['light'];
    for (let i = 0; i < CELL_COUNT; i++) {
      points.push({
        x: p.random(p.width),
        y: p.random(p.height),
        vx: (p.random() - 0.5) * SPEED,
        vy: (p.random() - 0.5) * SPEED,
        color: palette[p.floor(p.random() * palette.length)],
        offset: p.random(100),
      });
    }
  }

  p.draw = function () {
    t += 0.005;
    p.background((bgColors as any)[theme] || '#ffffff');

    for (let i = 0; i < points.length; i++) {
      const pt = points[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.x += p.sin(t + pt.offset) * 0.3;
      pt.y += p.cos(t + pt.offset * 0.5) * 0.3;

      if (pt.x < -100 || pt.x > p.width + 100) pt.vx *= -1;
      if (pt.y < -100 || pt.y > p.height + 100) pt.vy *= -1;
    }

    const d3Obj = typeof d3 !== 'undefined' ? d3 : (window as any).d3;
    if (!d3Obj || !d3Obj.Delaunay) return;

    const rawPoints = points.map(pt => [pt.x, pt.y]);
    const delaunay = d3Obj.Delaunay.from(rawPoints);
    const voronoi = delaunay.voronoi([-100, -100, p.width + 100, p.height + 100]);

    const strokeColor = theme === 'light' ? '#ffffff' : '#0f172a';

    for (let i = 0; i < points.length; i++) {
      const cellPolygon = voronoi.cellPolygon(i);
      if (!cellPolygon || cellPolygon.length < 3) continue;

      const color = points[i].color;
      p.fill(color);
      p.noStroke();
      drawCellShape(cellPolygon);

      p.stroke(strokeColor);
      p.strokeWeight(4);
      drawCellShape(cellPolygon);
    }
  };

  function drawCellShape(cell) {
    if (!cell || cell.length < 3) return;
    p.beginShape();
    const p0 = cell[0];
    const p1 = cell[1];
    p.vertex((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2);

    for (let i = 1; i < cell.length; i++) {
      const pCurrent = cell[i];
      const pNext = cell[(i + 1) % cell.length];
      const midX = (pCurrent[0] + pNext[0]) / 2;
      const midY = (pCurrent[1] + pNext[1]) / 2;
      p.bezierVertex(pCurrent[0], pCurrent[1], midX, midY);
    }

    p.endShape(p.CLOSE);
  }

  p.keyPressed = function () {
    if (p.key === 'd' || p.key === 'D') {
      theme = 'dark';
      initPoints();
    } else if (p.key === 'l' || p.key === 'L') {
      theme = 'light';
      initPoints();
    }
  };

  p.windowResized = function () {
    p.resizeCanvas(p.windowWidth, p.windowHeight);
    initPoints();
  };
};`
  },
  {
    id: 'perlin-flow-field-demo',
    title: 'Perlin Flow Field',
    description: 'Dynamic kinetic vector field tracing smooth Perlin noise streamlines with responsive particles.',
    date: 'Jun 12, 2026',
    updatedAt: '2026-06-12T10:00:00Z',
    tags: ['generative', 'perlin-noise', 'flow-field'],
    thumbnail: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=800&auto=format&fit=crop&q=80',
    technicalDetails: {
      rendering: 'CANVAS 2D',
      dependencies: ['p5.js'],
    },
    gistUrl: 'https://gist.github.com/skchr',
    cdnUrls: [],
    code: `const sketch = (p) => {
  let particles = [];
  const numParticles = 250;
  const noiseScale = 0.005;

  p.setup = () => {
    p.createCanvas(p.windowWidth, p.windowHeight);
    p.background(10, 12, 18);
    for (let i = 0; i < numParticles; i++) {
      particles.push({
        x: p.random(p.width),
        y: p.random(p.height),
        speed: p.random(1.2, 2.5),
        color: p.color(p.random(80, 200), p.random(180, 240), 255, 60),
      });
    }
  };

  p.draw = () => {
    p.noStroke();
    p.fill(10, 12, 18, 12);
    p.rect(0, 0, p.width, p.height);

    for (let pt of particles) {
      const angle = p.noise(pt.x * noiseScale, pt.y * noiseScale, p.frameCount * 0.002) * p.TWO_PI * 4;
      pt.x += p.cos(angle) * pt.speed;
      pt.y += p.sin(angle) * pt.speed;

      if (pt.x < 0) pt.x = p.width;
      if (pt.x > p.width) pt.x = 0;
      if (pt.y < 0) pt.y = p.height;
      if (pt.y > p.height) pt.y = 0;

      p.fill(pt.color);
      p.circle(pt.x, pt.y, 2.5);
    }
  };

  p.windowResized = () => {
    p.resizeCanvas(p.windowWidth, p.windowHeight);
    p.background(10, 12, 18);
  };
};`
  },
  {
    id: 'harmonic-orbital-lattice',
    title: 'Harmonic Orbital Lattice',
    description: 'Resonant geometric oscillations drawing complex Spirograph-like harmonic patterns in real time.',
    date: 'Jul 04, 2026',
    updatedAt: '2026-07-04T12:00:00Z',
    tags: ['generative', 'geometry', 'harmonics'],
    thumbnail: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=800&auto=format&fit=crop&q=80',
    technicalDetails: {
      rendering: 'CANVAS 2D',
      dependencies: ['p5.js'],
    },
    gistUrl: 'https://gist.github.com/skchr',
    cdnUrls: [],
    code: `const sketch = (p) => {
  p.setup = () => {
    p.createCanvas(p.windowWidth, p.windowHeight);
    p.angleMode(p.DEGREES);
  };

  p.draw = () => {
    p.background(14, 16, 22, 25);
    p.translate(p.width / 2, p.height / 2);
    p.noFill();

    const t = p.frameCount * 0.8;
    const rings = 12;
    for (let i = 0; i < rings; i++) {
      const radius = 40 + i * 22;
      const wave = p.sin(t * 1.5 + i * 25) * 20;
      p.stroke(140 + i * 9, 200 - i * 8, 255, 140);
      p.strokeWeight(1.5);

      p.beginShape();
      for (let a = 0; a < 360; a += 6) {
        const offset = p.cos(a * 4 + t * 2) * wave;
        const r = radius + offset;
        const x = r * p.cos(a);
        const y = r * p.sin(a);
        p.vertex(x, y);
      }
      p.endShape(p.CLOSE);
    }
  };

  p.windowResized = () => {
    p.resizeCanvas(p.windowWidth, p.windowHeight);
  };
};`
  }
];

export async function fetchGistSketches(): Promise<SketchMetadata[]> {
  try {
    const gists = await fetchGists();
    const includeMarker = siteMeta.github.gistIncludeMarker?.trim();

    const gistPromises = gists
      .filter(gist => gist.files && gist.files['sketch.js'])
      .map(async (gist) => {
        const sketchFile = gist.files['sketch.js'];

        let code: string | undefined;
        try {
          code = await fetchSketchCode(sketchFile.raw_url);
        } catch (e) {
          console.warn(`Failed to fetch code for gist ${gist.id}:`, e);
        }

        if (includeMarker && (!code || !code.startsWith(includeMarker))) {
          return null;
        }

        const [comments, p5jsonContent] = await Promise.all([
          fetchGistComments(gist.id).catch(() => []),
          gist.files['p5.json']
            ? fetchSketchCode(gist.files['p5.json'].raw_url).catch(() => undefined)
            : Promise.resolve(undefined)
        ]);

        const firstComment = getFirstCommentText(comments);

        const description = gist.description || firstComment || 'No description';
        const additionalInfo = firstComment && gist.description ? firstComment : null;

        let cdnUrls: string[] = [];

        let thumbnail = generateThumbnailFromId(gist.id);
        if (gist.files['thumbnail.png']) {
          thumbnail = gist.files['thumbnail.png'].raw_url;
        } else if (gist.files['thumbnail.jpg'] || gist.files['thumbnail.jpeg']) {
          const jpgFile = gist.files['thumbnail.jpg'] || gist.files['thumbnail.jpeg'];
          thumbnail = jpgFile!.raw_url;
        }

        const legacyVersion = code ? extractLegacyVersion(code) : undefined;

        const dependencies = ['p5.js'];
        if (code) {
          const npmDeps = extractNpmDependencies(code);
          for (const dep of npmDeps) {
            if (!dependencies.includes(dep)) dependencies.push(dep);
            const url = packageToCdnUrl(dep);
            if (url && !cdnUrls.includes(url)) cdnUrls.push(url);
          }
        }

        if (p5jsonContent) {
          const p5Libs = loadP5JsonLibs(p5jsonContent);
          for (const dep of p5Libs.dependencies) {
            if (!dependencies.includes(dep)) dependencies.push(dep);
          }
          for (const url of p5Libs.cdnUrls) {
            if (!cdnUrls.includes(url)) cdnUrls.push(url);
          }
        }

        return {
          id: gist.id,
          title: generateTitleFromDescription(gist.description, gist.id),
          description: additionalInfo || description,
          date: formatDate(gist.created_at),
          updatedAt: gist.updated_at,
          tags: [] as string[],
          thumbnail,
          technicalDetails: {
            rendering: 'CANVAS 2D',
            dependencies,
          },
          gistUrl: gist.html_url,
          code,
          cdnUrls,
          legacyVersion,
        };
      });

    const results = await Promise.all(gistPromises);
    const validGists = results.filter(Boolean) as SketchMetadata[];

    if (validGists.length > 0) {
      // Append fallback sketches if there is only 1 gist to showcase a rich gallery
      const existingIds = new Set(validGists.map(g => g.id));
      const additional = FALLBACK_SKETCHES.filter(f => !existingIds.has(f.id));
      return [...validGists, ...additional];
    }
    return FALLBACK_SKETCHES;
  } catch (error) {
    console.warn('[skchbk] GitHub API error, falling back to curated sketches:', error);
    return FALLBACK_SKETCHES;
  }
}

