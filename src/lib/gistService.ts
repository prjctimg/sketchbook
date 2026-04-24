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
const GITHUB_USER = 'prjctimg';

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
  return `https://picsum.ai/seed/${seed}/800/800`;
}

async function fetchSketchCode(rawUrl: string): Promise<string> {
  const response = await fetch(rawUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch sketch code: ${response.status}`);
  }
  return response.text();
}

function extractCdnUrls(htmlContent: string): string[] {
  const cdnUrls: string[] = [];
  
  // Extract script src URLs
  const scriptSrcRegex = /<script[^>]+src=["']([^"']+)["'][^>]*>/gi;
  let match;
  while ((match = scriptSrcRegex.exec(htmlContent)) !== null) {
    const src = match[1];
    if (src.startsWith('http://') || src.startsWith('https://')) {
      cdnUrls.push(src);
    }
  }
  
  // Extract link href URLs (for CSS libraries)
  const linkHrefRegex = /<link[^>]+href=["']([^"']+)["'][^>]*>/gi;
  while ((match = linkHrefRegex.exec(htmlContent)) !== null) {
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
  const cdnPatterns = [
    /https?:\/\/cdn\d*\.cloudflare\.com\/ajax\/libs\/([\w\-/@]+)/gi,
    /https?:\/\/cdn\.jsdelivr\.net\/npm\/([\w\-/@]+)/gi,
    /https?:\/\/unpkg\.com\/([\w\-/@]+)/gi,
    /https?:\/\/cdn\.jsdelivr\.net\/([\w\-/@]+)/gi,
  ];
  
  for (const pattern of cdnPatterns) {
    while ((match = pattern.exec(htmlContent)) !== null) {
      const fullUrl = match[0];
      if (!cdnUrls.includes(fullUrl) && !fullUrl.includes('p5.min.js') && !fullUrl.includes('p5.js')) {
        cdnUrls.push(fullUrl);
      }
    }
  }
  
  return cdnUrls;
}

export async function fetchGistSketches(): Promise<SketchMetadata[]> {
  const gists = await fetchGists();
  
  const validGists: SketchMetadata[] = [];
  
  for (const gist of gists) {
    const sketchFile = gist.files['sketch.js'];
    if (!sketchFile) continue;
    
    const comments = await fetchGistComments(gist.id);
    const firstComment = getFirstCommentText(comments);
    
    const description = gist.description || firstComment || 'No description';
    const additionalInfo = firstComment && gist.description ? firstComment : null;
    
    let code: string | undefined;
    let cdnUrls: string[] = ['https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.9.0/p5.min.js'];
    try {
      code = await fetchSketchCode(sketchFile.raw_url);
      
      const indexHtmlFile = gist.files['index.html'];
      if (indexHtmlFile) {
        const indexHtml = await fetchSketchCode(indexHtmlFile.raw_url);
        const extractedUrls = extractCdnUrls(indexHtml);
        cdnUrls = [...cdnUrls, ...extractedUrls.filter(url => !url.includes('p5.min.js') && !url.includes('p5.js'))];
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
    
    validGists.push({
      id: gist.id,
      title: generateTitleFromDescription(gist.description, gist.id),
      description: additionalInfo || description,
      date: formatDate(gist.created_at),
      tags: generateTagsFromDescription(gist.description),
      thumbnail,
      technicalDetails: {
        rendering: 'CANVAS 2D',
        dependencies: ['p5.js'],
        fps: '60 VARIABLE',
        size: 'DYNAMIC'
      },
      gistUrl: gist.html_url,
      code,
      cdnUrls
    });
  }
  
  return validGists;
}

export function mergeSketches(gistSketches: SketchMetadata[], staticSketches: SketchMetadata[]): SketchMetadata[] {
  return [...gistSketches, ...staticSketches];
}