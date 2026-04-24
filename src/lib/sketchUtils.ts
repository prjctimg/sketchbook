import p5 from 'p5';

/**
 * Wraps raw p5.js code string into an instance-mode function.
 * This is a 'best-effort' wrapper for public gists.
 */
export const wrapSketchCode = (code: string) => {
  return (p: p5) => {
    // Basic sandboxing and mapping global functions to p instance
    try {
      // Map common p5 globals to the p instance
      const globals = [
        'setup', 'draw', 'preload', 'mousePressed', 'mouseReleased', 
        'mouseDragged', 'mouseClicked', 'mouseMoved', 'mouseWheel', 
        'keyPressed', 'keyReleased', 'keyTyped', 'windowResized'
      ];
      
      // Attempt to find function declarations and map them
      // This is a naive regex approach. For a more robust solution, 
      // one might use a parser, but for gists this is a common trick.
      
      let processedCode = code;
      
      // If the code already looks like it's in instance mode (has p.), 
      // we might not need to do much, but most gists are global.
      
      // Inject 'p.' before common p5 commands if they are at the start of a line or after a space
      // This is very risky but sometimes works for simple gists.
      // Better: Use 'with(p)' which is deprecated but works for this specific use-case inside a function.
      
      const functionBody = `
        with(p) {
          ${code}
          
          // Re-assign globals to p instance if they were defined in the code
          if (typeof setup !== 'undefined') p.setup = setup;
          if (typeof draw !== 'undefined') p.draw = draw;
          if (typeof preload !== 'undefined') p.preload = preload;
          if (typeof mousePressed !== 'undefined') p.mousePressed = mousePressed;
          if (typeof mouseReleased !== 'undefined') p.mouseReleased = mouseReleased;
          if (typeof mouseClicked !== 'undefined') p.mouseClicked = mouseClicked;
          if (typeof mouseMoved !== 'undefined') p.mouseMoved = mouseMoved;
          if (typeof keyPressed !== 'undefined') p.keyPressed = keyPressed;
        }
      `;
      
      const executable = new Function('p', functionBody);
      executable(p);
      
    } catch (e) {
      console.error('Error wrapping p5 sketch:', e);
      p.setup = () => {
        p.createCanvas(400, 400);
        p.background(240);
        p.textAlign(p.CENTER, p.CENTER);
        p.text('SKETCH_LOAD_ERROR', p.width/2, p.height/2);
      };
    }
  };
};
