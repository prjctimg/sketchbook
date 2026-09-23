import { NextRequest, NextResponse } from 'next/server';
import { readFile, stat } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { getSketches } from '@/lib/sketches';
import { generateOgImage } from '@/lib/ogImage';

// Always fetch gists live so the OG title can never go stale.
export const dynamic = 'force-dynamic';

const OG_DIR = path.join(process.cwd(), 'public', 'og');

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const savedPath = path.join(OG_DIR, `${id}.png`);
  const sketches = await getSketches();
  const sketch = sketches.find(s => s.id === id);
  const title = sketch?.title || 'SKETCH';

  // Serve a saved snapshot only if it is newer than the gist's last update.
  // Anything older is stale and must be regenerated.
  if (sketch && existsSync(savedPath)) {
    try {
      const fileMeta = await stat(savedPath);
      const gistUpdatedAt = new Date(sketch.updatedAt).getTime();
      if (fileMeta.mtimeMs > gistUpdatedAt) {
        const buffer = await readFile(savedPath);
        return new NextResponse(buffer, {
          headers: {
            'Content-Type': 'image/png',
            'Cache-Control': 'no-store',
          },
        });
      }
    } catch (err) {
      console.error('OG freshness check failed:', err);
    }
  }

  try {
    const pngBuffer = await generateOgImage(title);

    return new NextResponse(pngBuffer, {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('OG image generation failed:', err);
    return NextResponse.json({ error: 'Failed to generate image' }, { status: 500 });
  }
}
