const LIFECYCLE_NAMES = [
  'setup', 'draw', 'preload',
  'mousePressed', 'mouseReleased', 'mouseClicked',
  'mouseMoved', 'mouseDragged', 'mouseWheel',
  'keyPressed', 'keyReleased', 'keyTyped', 'windowResized',
  'touchStarted', 'touchMoved', 'touchEnded',
  'deviceMoved', 'deviceTurned', 'deviceShaken', 'doubleClicked',
];

export const wrapSketchCode = (code: string) => {
  const transformed = code.replace(
    /^[ \t]*function\s+(\w+)\s*\(/gm,
    (_, name) => LIFECYCLE_NAMES.includes(name)
      ? `p.${name} = function(`
      : `var ${name} = function(`
  );

  return (p: any) => {
    try {
      const fn = new Function('p', `with(p) { ${transformed} }`);
      fn(p);
    } catch (e) {
      console.error('Error wrapping p5 sketch:', e);
      p.setup = () => {
        p.createCanvas(400, 400);
        p.background(240);
        p.fill(0);
        p.textAlign(p.CENTER, p.CENTER);
        p.textSize(16);
        p.text('SKETCH_LOAD_ERROR', p.width / 2, p.height / 2);
      };
    }
  };
};

export const demoSketchCode = `
// npm: d3-delaunay

const { Delaunay } = d3;

let points = [];
let theme = 'light';
let colorPalettes = {};
let bgColors = {};
let t = 0;

const CELL_COUNT = 40;
const SPEED = 0.4;

p.setup = function() {
  p.createCanvas(p.windowWidth, p.windowHeight);
  p.noSmooth();
  colorPalettes = {
    light: [
      '#fca5a5', '#fdba74', '#fde047', '#86efac',
      '#67e8f9', '#93c5fd', '#c4b5fd', '#f9a8d4',
    ],
    dark: [
      '#4c1d95', '#1e3a8a', '#065f46', '#9f1239',
      '#312e81', '#6366f1', '#0f172a', '#0891b2',
    ],
  };
  bgColors = { light: '#ffffff', dark: '#0f172a' };
  initPoints();
};

function initPoints() {
  points = [];
  let palette = colorPalettes[theme];
  for (let i = 0; i < CELL_COUNT; i++) {
    points.push({
      x: p.random(p.width),
      y: p.random(p.height),
      vx: (p.random() - 0.5) * SPEED,
      vy: (p.random() - 0.5) * SPEED,
      color: palette[p.floor(p.random() * palette.length)],
      offset: p.random(100),
    });
  }
}

p.draw = function() {
  t += 0.005;
  p.background(bgColors[theme]);
  for (let i = 0; i < points.length; i++) {
    const pt = points[i];
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.x += p.sin(t + pt.offset) * 0.3;
    pt.y += p.cos(t + pt.offset * 0.5) * 0.3;
    if (pt.x < -100 || pt.x > p.width + 100) pt.vx *= -1;
    if (pt.y < -100 || pt.y > p.height + 100) pt.vy *= -1;
  }
  const rawPoints = points.map(pt => [pt.x, pt.y]);
  const delaunay = Delaunay.from(rawPoints);
  const voronoi = delaunay.voronoi([-100, -100, p.width + 100, p.height + 100]);
  const strokeColor = theme === 'light' ? '#ffffff' : '#0f172a';
  for (let i = 0; i < points.length; i++) {
    const cellPolygon = voronoi.cellPolygon(i);
    if (!cellPolygon || cellPolygon.length < 3) continue;
    const color = points[i].color;
    p.fill(color);
    p.noStroke();
    drawCellShape(cellPolygon);
    p.stroke(strokeColor);
    p.strokeWeight(4);
    drawCellShape(cellPolygon);
  }
};

function drawCellShape(cell) {
  if (!cell || cell.length < 3) return;
  p.beginShape();
  p.bezierOrder(2);
  const p0 = cell[0];
  const p1 = cell[1];
  p.bezierVertex((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2);
  for (let i = 1; i < cell.length; i++) {
    const pCurrent = cell[i];
    const pNext = cell[(i + 1) % cell.length];
    const midX = (pCurrent[0] + pNext[0]) / 2;
    const midY = (pCurrent[1] + pNext[1]) / 2;
    p.bezierVertex(pCurrent[0], pCurrent[1]);
    p.bezierVertex(midX, midY);
  }
  p.endShape(p.CLOSE);
}

p.keyPressed = function() {
  if (p.key === 'd' || p.key === 'D') {
    theme = 'dark';
    initPoints();
  } else if (p.key === 'l' || p.key === 'L') {
    theme = 'light';
    initPoints();
  }
};

p.windowResized = function() {
  p.resizeCanvas(p.windowWidth, p.windowHeight);
  initPoints();
};
`;
