import { SketchMetadata } from '../types';

let cachedSketches: SketchMetadata[] | null = null;

export async function getSketches(): Promise<SketchMetadata[]> {
  if (cachedSketches) {
    return cachedSketches;
  }
  try {
    const res = await fetch('/api/sketches');
    if (!res.ok) throw new Error(`API returned ${res.status}`);
    cachedSketches = (await res.json()) as SketchMetadata[];
  } catch (e) {
    console.warn('Failed to fetch sketches:', e);
    cachedSketches = [];
  }
  return cachedSketches ?? [];
}
