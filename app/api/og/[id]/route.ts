import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { getSketches } from '@/lib/sketches';
import { generateOgImage } from '@/lib/ogImage';

const OG_DIR = path.join(process.cwd(), 'public', 'og');

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const savedPath = path.join(OG_DIR, `${id}.png`);
  if (existsSync(savedPath)) {
    const buffer = await readFile(savedPath);
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  }

  try {
    const sketches = await getSketches();
    const sketch = sketches.find(s => s.id === id);
    const title = sketch?.title || 'SKETCH';

    const pngBuffer = await generateOgImage(title);

    return new NextResponse(pngBuffer, {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=3600, s-maxage=3600',
      },
    });
  } catch (err) {
    console.error('OG image generation failed:', err);
    return NextResponse.json({ error: 'Failed to generate image' }, { status: 500 });
  }
}
