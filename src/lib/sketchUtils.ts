const LIFECYCLE_NAMES = [
  'setup', 'draw', 'preload',
  'mousePressed', 'mouseReleased', 'mouseClicked',
  'mouseMoved', 'mouseDragged', 'mouseWheel',
  'keyPressed', 'keyReleased', 'keyTyped', 'windowResized',
  'touchStarted', 'touchMoved', 'touchEnded',
  'deviceMoved', 'deviceTurned', 'deviceShaken', 'doubleClicked',
];

export function transformToInstanceMode(code: string): string {
  let result = '';
  let i = 0;

  while (i < code.length) {
    let matched = false;

    for (const name of LIFECYCLE_NAMES) {
      const prefix = `function ${name}`;
      if (code.substring(i, i + prefix.length) !== prefix) continue;

      const rest = code.substring(i + prefix.length);
      const beforeParen = rest.match(/^\s*\(/);
      if (!beforeParen) continue;

      const parenStart = i + prefix.length + beforeParen[0].length - 1;
      const parenEnd = code.indexOf(')', parenStart);
      if (parenEnd === -1) continue;
      const params = code.substring(parenStart + 1, parenEnd).trim();
      const braceStart = code.indexOf('{', parenEnd);
      if (braceStart === -1) continue;

      let depth = 1;
      let j = braceStart + 1;
      let inSingle = false, inDouble = false, inTemplate = false;
      while (j < code.length && depth > 0) {
        const ch = code[j];
        const prev = j > 0 ? code[j - 1] : '';

        if (!inDouble && !inTemplate && ch === "'" && prev !== '\\') {
          inSingle = !inSingle;
        } else if (!inSingle && !inTemplate && ch === '"' && prev !== '\\') {
          inDouble = !inDouble;
        } else if (!inSingle && !inDouble && ch === '`' && prev !== '\\') {
          inTemplate = !inTemplate;
        } else if (!inSingle && !inDouble && !inTemplate) {
          if (ch === '{') depth++;
          if (ch === '}') depth--;
        }
        j++;
      }

      const body = code.substring(braceStart + 1, j - 1);
      result += `p.${name} = function(${params}) { with(this) { ${body} } };`;
      i = j;
      matched = true;
      break;
    }

    if (!matched) {
      result += code[i];
      i++;
    }
  }

  return result;
}

export const wrapSketchCode = (code: string) => {
  const instanceCode = transformToInstanceMode(code);

  return (p: any) => {
    try {
      const fn = new Function('p', instanceCode);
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
