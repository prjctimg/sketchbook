import { SketchMetadata } from '../types';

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
const GITHUB_USER = 'skchr';

async function fetchGists(): Promise<Gist[]> {
  const response = await fetch(`${GITHUB_API_BASE}/users/${GITHUB_USER}/gists?per_page=100`);
  if (!response.ok) {
    throw new Error(`Failed to fetch gists: ${response.status}`);
  }
  return response.json();
}

async function fetchGistComments(gistId: string): Promise<GistComment[]> {
  const response = await fetch(`${GITHUB_API_BASE}/gists/${gistId}/comments`);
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

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const month = months[date.getMonth()];
  const day = date.getDate().toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${month} ${day}, ${year}`;
}

function generateTitleFromDescription(description: string | null, gistId: string): string {
  if (!description || description.trim() === '') {
    return `SKETCH_${gistId.slice(0, 8).toUpperCase()}`;
  }
  const firstLine = description.split('\n')[0].trim();
  if (firstLine.length > 50) {
    return firstLine.slice(0, 50).toUpperCase() + '...';
  }
  return firstLine.toUpperCase();
}

function generateTagsFromDescription(description: string | null): string[] {
  const tags: string[] = ['GIST'];
  if (!description) return tags;
  const lower = description.toLowerCase();
  if (lower.includes('p5') || lower.includes('canvas')) tags.push('CANVAS');
  if (lower.includes('webgl') || lower.includes('3d') || lower.includes('shader')) tags.push('3D');
  if (lower.includes('particle')) tags.push('PARTICLES');
  if (lower.includes('noise') || lower.includes('perlin')) tags.push('NOISE');
  if (lower.includes('recursive')) tags.push('RECURSIVE');
  if (lower.includes('fractal')) tags.push('FRACTAL');
  if (lower.includes('geometry') || lower.includes('voronoi') || lower.includes('tessellation')) tags.push('GEOMETRY');
  return tags;
}

function generateThumbnailFromId(id: string): string {
  const hash = id.split('').reduce((acc, char) => {
    return ((acc << 5) - acc) + char.charCodeAt(0);
  }, 0);
  const seed = Math.abs(hash);
  return `https://picsum.photos/seed/${seed}/800/800`;
}

async function fetchSketchCode(rawUrl: string): Promise<string> {
  const response = await fetch(rawUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch sketch code: ${response.status}`);
  }
  return response.text();
}

// Pre-compile regex patterns for better performance
const SCRIPT_SRC_REGEX = /<script[^>]+src=["']([^"']+)["'][^>]*>/gi;
const LINK_HREF_REGEX = /<link[^>]+href=["']([^"']+)["'][^>]*>/gi;
const CDN_PATTERNS = [
  /https?:\/\/cdn\d*\.cloudflare\.com\/ajax\/libs\/([\w\-/@]+)/gi,
  /https?:\/\/cdn\.jsdelivr\.net\/npm\/([\w\-/@]+)/gi,
  /https?:\/\/unpkg\.com\/([\w\-/@]+)/gi,
  /https?:\/\/cdn\.jsdelivr\.net\/([\w\-/@]+)/gi,
];

function extractCdnUrls(htmlContent: string): string[] {
   const cdnUrls: string[] = [];
   
   // Extract script src URLs
   let match;
   while ((match = SCRIPT_SRC_REGEX.exec(htmlContent)) !== null) {
     const src = match[1];
     if (src.startsWith('http://') || src.startsWith('https://')) {
       cdnUrls.push(src);
     }
   }
   
   // Extract link href URLs (for CSS libraries)
   while ((match = LINK_HREF_REGEX.exec(htmlContent)) !== null) {
     const href = match[1];
     if (href.startsWith('http://') || href.startsWith('https://')) {
       // Only include CSS links (not icon files or favicons)
       if (href.includes('.css')) {
         cdnUrls.push(href);
       }
     }
   }
   
   // Pattern-based extraction: look for CDN library patterns in inline scripts
   // Common patterns: cdnjs, unpkg, jsdelivr, cloudflare, etc.
   for (const pattern of CDN_PATTERNS) {
     while ((match = pattern.exec(htmlContent)) !== null) {
       const fullUrl = match[0];
       // Use indexOf for better performance than includes for simple substring checks
       if (cdnUrls.indexOf(fullUrl) === -1 && 
           fullUrl.indexOf('p5.min.js') === -1 && 
           fullUrl.indexOf('p5.js') === -1) {
         cdnUrls.push(fullUrl);
       }
     }
   }
   
   return cdnUrls;
 }

function extractPackageNameFromCdnUrl(url: string): string | null {
  const jsdelivrMatch = url.match(/cdn\.jsdelivr\.net\/npm\/([^@\/\s]+)/i);
  if (jsdelivrMatch) return jsdelivrMatch[1];
  const unpkgMatch = url.match(/unpkg\.com\/([^@\/\s]+)/i);
  if (unpkgMatch) return unpkgMatch[1];
  const cdnjsMatch = url.match(/cdnjs\.cloudflare\.com\/ajax\/libs\/([^\/]+)/i);
  if (cdnjsMatch) return cdnjsMatch[1];
  return null;
}

function extractNpmDependencies(code: string): string[] {
  const deps: string[] = [];
  const patterns = [
    /^\/\/\s*npm:\s*(.+)$/im,
    /\/\*\s*npm:\s*(.+?)\s*\*\//i,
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

export async function fetchGistSketches(): Promise<SketchMetadata[]> {
   const gists = await fetchGists();
   
   // Process gists in parallel for better performance
   const gistPromises = gists
     .filter(gist => gist.files['sketch.js'])
     .map(async (gist) => {
       const sketchFile = gist.files['sketch.js'];
       
       // Fetch comments and index.html in parallel
       const [comments, indexHtml] = await Promise.all([
         fetchGistComments(gist.id),
         gist.files['index.html'] 
           ? fetchSketchCode(gist.files['index.html'].raw_url)
           : Promise.resolve(undefined)
       ]);
       
       const firstComment = getFirstCommentText(comments);
       
       const description = gist.description || firstComment || 'No description';
       const additionalInfo = firstComment && gist.description ? firstComment : null;
       
       // Fetch sketch code
       let code: string | undefined;
       let cdnUrls: string[] = [];
       try {
         code = await fetchSketchCode(sketchFile.raw_url);
         
         if (indexHtml) {
           const extractedUrls = extractCdnUrls(indexHtml);
           cdnUrls = extractedUrls.filter(url => !url.includes('p5.min.js') && !url.includes('p5.js'));
         }
       } catch (e) {
         console.warn(`Failed to fetch code for gist ${gist.id}:`, e);
       }
       
      let thumbnail = generateThumbnailFromId(gist.id);
      if (gist.files['thumbnail.png']) {
        thumbnail = gist.files['thumbnail.png'].raw_url;
      } else if (gist.files['thumbnail.jpg'] || gist.files['thumbnail.jpeg']) {
        const jpgFile = gist.files['thumbnail.jpg'] || gist.files['thumbnail.jpeg'];
        thumbnail = jpgFile!.raw_url;
      }
 
      const dependencies = ['p5.js'];
      if (code) {
        const npmDeps = extractNpmDependencies(code);
        for (const dep of npmDeps) {
          if (!dependencies.includes(dep)) dependencies.push(dep);
        }
      }
      for (const url of cdnUrls) {
        const pkgName = extractPackageNameFromCdnUrl(url);
        if (pkgName && !dependencies.includes(pkgName)) {
          dependencies.push(pkgName);
        }
      }
 
       return {
         id: gist.id,
         title: generateTitleFromDescription(gist.description, gist.id),
         description: additionalInfo || description,
         date: formatDate(gist.created_at),
         tags: generateTagsFromDescription(gist.description),
         thumbnail,
         technicalDetails: {
           rendering: 'CANVAS 2D',
           dependencies,
           fps: '60 VARIABLE',
           size: 'DYNAMIC'
         },
         gistUrl: gist.html_url,
         code,
         cdnUrls
       };
     });
   
    // Wait for all promises to resolve
    const validGists = await Promise.all(gistPromises) as SketchMetadata[];
   
   return validGists;
 }

