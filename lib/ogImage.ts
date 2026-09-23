import sharp from 'sharp';

const WIDTH = 1200;
const HEIGHT = 630;

export async function generateOgImage(title: string): Promise<Buffer> {
  const escapedTitle = title
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const svg = `
    <svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#1a1a2e"/>
          <stop offset="50%" style="stop-color:#16213e"/>
          <stop offset="100%" style="stop-color:#0f3460"/>
        </linearGradient>
        <linearGradient id="accent" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" style="stop-color:#e94560"/>
          <stop offset="100%" style="stop-color:#533483"/>
        </linearGradient>
      </defs>
      <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#bg)"/>
      <rect x="60" y="${HEIGHT - 120}" width="${WIDTH - 120}" height="4" fill="url(#accent)" rx="2"/>
      <text x="60" y="${HEIGHT - 160}"
        font-family="'JetBrains Mono','Courier New',monospace"
        font-size="48"
        font-weight="700"
        fill="#ffffff"
        letter-spacing="2"
      >${escapedTitle}</text>
      <text x="60" y="80"
        font-family="'JetBrains Mono','Courier New',monospace"
        font-size="20"
        font-weight="400"
        fill="#888888"
        letter-spacing="4"
      >skchbk</text>
      <rect x="60" y="100" width="40" height="2" fill="#e94560"/>
    </svg>
  `;

  return sharp(Buffer.from(svg)).png().toBuffer();
}

export async function composeOgImage(
  screenshotBase64: string,
  title: string
): Promise<Buffer> {
  const escapedTitle = title
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const screenshotBuffer = Buffer.from(screenshotBase64.split(',')[1], 'base64');

  const screenshotSharp = sharp(screenshotBuffer);
  const screenshotMeta = await screenshotSharp.metadata();
  const sw = screenshotMeta.width || 400;
  const sh = screenshotMeta.height || 400;

  const maxW = WIDTH - 120;
  const maxH = HEIGHT - 220;
  const scale = Math.min(maxW / sw, maxH / sh, 1);
  const finalW = Math.round(sw * scale);
  const finalH = Math.round(sh * scale);
  const offsetX = Math.round((WIDTH - finalW) / 2);
  const offsetY = Math.round((HEIGHT - 220 - finalH) / 2 + 30);

  const svg = `
    <svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#1a1a2e"/>
          <stop offset="50%" style="stop-color:#16213e"/>
          <stop offset="100%" style="stop-color:#0f3460"/>
        </linearGradient>
        <linearGradient id="accent" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" style="stop-color:#e94560"/>
          <stop offset="100%" style="stop-color:#533483"/>
        </linearGradient>
      </defs>
      <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#bg)"/>
      <image href="data:image/png;base64,${screenshotBase64.split(',')[1]}"
        x="${offsetX}" y="${offsetY}"
        width="${finalW}" height="${finalH}"
        preserveAspectRatio="xMidYMid slice"
      />
      <rect x="0" y="${HEIGHT - 130}" width="${WIDTH}" height="130" fill="rgba(0,0,0,0.6)"/>
      <text x="60" y="${HEIGHT - 55}"
        font-family="'JetBrains Mono','Courier New',monospace"
        font-size="42"
        font-weight="700"
        fill="#ffffff"
        letter-spacing="2"
      >${escapedTitle}</text>
      <text x="60" y="60"
        font-family="'JetBrains Mono','Courier New',monospace"
        font-size="18"
        font-weight="400"
        fill="#888888"
        letter-spacing="4"
      >skchbk</text>
    </svg>
  `;

  return sharp(Buffer.from(svg)).png().toBuffer();
}
