import { SketchMetadata } from '../types';
import { fetchGistSketches } from '../lib/gistService';

let cachedSketches: SketchMetadata[] | null = null;

export async function getSketches(): Promise<SketchMetadata[]> {
  if (cachedSketches) {
    return cachedSketches;
  }
  try {
    cachedSketches = await fetchGistSketches();
  } catch (e) {
    console.warn('Failed to fetch gist sketches:', e);
    cachedSketches = [];
  }
  return cachedSketches;
}
