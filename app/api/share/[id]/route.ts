import { NextRequest, NextResponse } from 'next/server';
import { writeFile, readFile } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { composeOgImage } from '@/lib/ogImage';

const OG_DIR = path.join(process.cwd(), 'public', 'og');

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const { image, title } = await request.json();
    if (!image || typeof image !== 'string') {
      return NextResponse.json({ error: 'No image provided' }, { status: 400 });
    }

    const pngBuffer = await composeOgImage(image, title || 'Sketch');
    const filePath = path.join(OG_DIR, `${id}.png`);
    await writeFile(filePath, pngBuffer);

    return NextResponse.json({ ok: true, url: `/og/${id}.png` });
  } catch (err) {
    console.error('Share upload failed:', err);
    return NextResponse.json({ error: 'Failed to save image' }, { status: 500 });
  }
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const filePath = path.join(OG_DIR, `${id}.png`);

  if (!existsSync(filePath)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const buffer = await readFile(filePath);
  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
