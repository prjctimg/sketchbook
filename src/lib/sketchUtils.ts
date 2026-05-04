/**
 * Wraps raw p5.js code string into an instance-mode function.
 * Transforms global-mode p5 code to work with instance mode.
 */
export const wrapSketchCode = (code: string) => {
  return (p: any) => {
    try {
      // If code already appears to be in instance mode, evaluate directly
      if (code.includes('p.') || code.includes('(p)') || code.includes('( p )')) {
        const fn = new Function('p', code);
        fn(p);
        return;
      }

      // Global mode: execute within 'with(p)' to expose p5 instance methods as globals
      const functionBody = `
        with(p) {
          ${code}
          
          // Bind lifecycle functions to p instance if they were defined globally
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
        }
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
