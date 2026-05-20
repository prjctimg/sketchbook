function exposeP5Globals(p: any) {
  const names: string[] = [];
  let proto = Object.getPrototypeOf(p);
  while (proto && proto !== Object.prototype) {
    for (const key of Object.getOwnPropertyNames(proto)) {
      if (key !== 'constructor' && !key.startsWith('_') && !names.includes(key)) {
        names.push(key);
      }
    }
    proto = Object.getPrototypeOf(proto);
  }
  for (const key of Object.keys(p)) {
    if (!names.includes(key)) names.push(key);
  }

  for (const name of names) {
    const desc =
      Object.getOwnPropertyDescriptor(p, name) ||
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(p), name);

    if (!desc) {
      (window as any)[name] = p[name];
    } else if (typeof desc.value === 'function') {
      (window as any)[name] = (...args: any[]) => p[name](...args);
    } else if (desc.get) {
      Object.defineProperty(window, name, {
        get: () => p[name],
        set: (v: any) => {
          p[name] = v;
        },
        configurable: true,
      });
    } else {
      (window as any)[name] = p[name];
    }
  }
}

export const wrapSketchCode = (code: string) => {
  return (p: any) => {
    try {
      exposeP5Globals(p);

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
