/**
 * Wraps raw p5.js code string into an instance-mode function.
 * Transforms global-mode p5 code to work with instance mode.
 */
export const wrapSketchCode = (code: string) => {
  return (p: any) => {
    try {
      // Check if code is already in instance mode (uses p. prefix)
      if (code.includes('p.') || code.includes('(p)') || code.includes('( p )')) {
        // Code appears to be already in instance mode, evaluate directly
        const fn = new Function('p', code);
        fn(p);
        return;
      }

      // Transform global-mode code to instance mode
      // Map p5 global functions to the instance
      const p5Globals = [
        'setup', 'draw', 'preload', 'mousePressed', 'mouseReleased',
        'mouseDragged', 'mouseClicked', 'mouseMoved', 'mouseWheel',
        'keyPressed', 'keyReleased', 'keyTyped', 'windowResized',
        'keyIsDown', 'keyIsPressed', 'key', 'keyCode',
        'mouseX', 'mouseY', 'pmouseX', 'pmouseY', 'mouseIsPressed', 'mouseButton',
        'width', 'height', 'pixelDensity', 'displayWidth', 'displayHeight',
        'createCanvas', 'resizeCanvas', 'noCanvas', 'createGraphics',
        'background', 'clear', 'colorMode', 'fill', 'noFill', 'stroke', 'noStroke',
        'strokeWeight', 'strokeCap', 'strokeJoin', 'dash', 'noDash',
        'ellipse', 'circle', 'rect', 'square', 'triangle', 'quad', 'line',
        'point', 'arc', 'curve', 'bezier', 'beginShape', 'endShape', 'vertex',
        'text', 'textAlign', 'textSize', 'textLeading', 'textStyle', 'textWidth',
        'font', 'loadFont', 'textFont',
        'push', 'pop', 'translate', 'rotate', 'scale', 'shearX', 'shearY',
        'resetMatrix', 'applyMatrix', 'printMatrix',
        'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2',
        'random', 'randomSeed', 'noise', 'noiseSeed', 'map', 'constrain',
        'min', 'max', 'abs', 'ceil', 'floor', 'round', 'sq', 'sqrt', 'pow', 'exp', 'log',
        'loadImage', 'image', 'imageMode', 'tint', 'noTint', 'get', 'set', 'copy',
        'loadPixels', 'updatePixels', 'pixels',
        'beginRecord', 'endRecord', 'beginRaw', 'endRaw',
        'save', 'saveJSON', 'saveStrings', 'saveTable',
        'createSlider', 'createButton', 'createCheckbox', 'createInput',
        'createSelect', 'createRadio', 'createColorPicker',
        'select', 'selectAll',
        'loadJSON', 'loadStrings', 'loadTable', 'loadXML', 'httpGet', 'httpPost',
        'createVector', 'Vector',
        'print', 'println',
        'frameCount', 'deltaTime', 'focused', 'cursor', 'noCursor',
        'requestAnimationFrame', 'cancelAnimationFrame'
      ];

      // Build a mapping of p5 globals to p.instance
      const globalsMap = p5Globals.map(g => {
        return `const ${g} = p.${g}.bind ? p.${g}.bind(p) : p.${g};`;
      }).join('\n');

      // Create function with p5 globals mapped
      const functionBody = `
        ${globalsMap}
        
        ${code}
        
        // Bind lifecycle functions to p instance
        if (typeof setup === 'function') { p.setup = setup; p.setup(); }
        if (typeof draw === 'function') { p.draw = draw; }
        if (typeof preload === 'function') { p.preload = preload; }
        if (typeof mousePressed === 'function') { p.mousePressed = mousePressed; }
        if (typeof mouseReleased === 'function') { p.mouseReleased = mouseReleased; }
        if (typeof mouseClicked === 'function') { p.mouseClicked = mouseClicked; }
        if (typeof mouseMoved === 'function') { p.mouseMoved = mouseMoved; }
        if (typeof mouseDragged === 'function') { p.mouseDragged = mouseDragged; }
        if (typeof mouseWheel === 'function') { p.mouseWheel = mouseWheel; }
        if (typeof keyPressed === 'function') { p.keyPressed = keyPressed; }
        if (typeof keyReleased === 'function') { p.keyReleased = keyReleased; }
        if (typeof keyTyped === 'function') { p.keyTyped = keyTyped; }
        if (typeof windowResized === 'function') { p.windowResized = windowResized; }
      `;

      const fn = new Function('p', functionBody);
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
