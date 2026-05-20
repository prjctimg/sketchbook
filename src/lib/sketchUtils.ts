export const wrapSketchCode = (code: string) => {
  return (p: any) => {
    try {
      const functionBody = `
        with(p) {
          ${code}
        }

        if (typeof setup === 'function') p.setup = setup;
        if (typeof draw === 'function') p.draw = draw;
        if (typeof preload === 'function') p.preload = preload;
        if (typeof mousePressed === 'function') p.mousePressed = mousePressed;
        if (typeof mouseReleased === 'function') p.mouseReleased = mouseReleased;
        if (typeof mouseClicked === 'function') p.mouseClicked = mouseClicked;
        if (typeof mouseMoved === 'function') p.mouseMoved = mouseMoved;
        if (typeof mouseDragged === 'function') p.mouseDragged = mouseDragged;
        if (typeof mouseWheel === 'function') p.mouseWheel = mouseWheel;
        if (typeof keyPressed === 'function') p.keyPressed = keyPressed;
        if (typeof keyReleased === 'function') p.keyReleased = keyReleased;
        if (typeof keyTyped === 'function') p.keyTyped = keyTyped;
        if (typeof windowResized === 'function') p.windowResized = windowResized;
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
