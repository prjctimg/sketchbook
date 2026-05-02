import { NextRequest, NextResponse } from 'next/server';

const GOOGLE_INDEXING_API = 'https://indexing.googleapis.com/v3/urlNotifications:publish';

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();
    
    if (!url) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    const apiKey = process.env.GOOGLE_INDEXING_API_KEY;
    
    if (!apiKey) {
      return NextResponse.json({ error: 'Google Indexing API key not configured' }, { status: 500 });
    }

    const response = await fetch(GOOGLE_INDEXING_API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url: url,
        type: 'URL_UPDATED',
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      return NextResponse.json({ error: 'Failed to notify Google', details: error }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('Reindex error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get('url');
  
  if (!url) {
    return NextResponse.json({ error: 'URL parameter is required' }, { status: 400 });
  }

  try {
    const apiKey = process.env.GOOGLE_INDEXING_API_KEY;
    
    if (!apiKey) {
      return NextResponse.json({ error: 'Google Indexing API key not configured' }, { status: 500 });
    }

    const response = await fetch(
      `${GOOGLE_INDEXING_API}?url=${encodeURIComponent(url)}`,
      {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
        },
      }
    );

    if (!response.ok) {
      return NextResponse.json({ error: 'Failed to check index status' }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Index check error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
