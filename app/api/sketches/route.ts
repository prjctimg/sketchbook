import { NextResponse } from 'next/server';
import { fetchGistSketches } from '@/src/lib/gistService';
import { loadLocalSketches } from './devLoader';

export async function GET() {
  try {
    if (process.env.NODE_ENV === 'development' && process.env.DEV_SKETCHES_DIR) {
      const sketches = await loadLocalSketches(process.env.DEV_SKETCHES_DIR);
      return NextResponse.json(sketches);
    }

    const sketches = await fetchGistSketches();
    return NextResponse.json(sketches);
  } catch (e) {
    console.error('Failed to load sketches:', e);
    return NextResponse.json({ error: 'Failed to load sketches' }, { status: 500 });
  }
}
