const sketch = (p) => {
  const scl = 14;
  let cols, rows;
  let zoff = 0;
  const particles = [];
  const numP = 1500;

  p.setup = () => {
    p.createCanvas(p.windowWidth, p.windowHeight);
    p.colorMode(p.HSB, 360, 100, 100, 100);
    cols = Math.floor(p.width / scl) + 2;
    rows = Math.floor(p.height / scl) + 2;
    for (let i = 0; i < numP; i++) {
      let hue = p.random(280, 340);
      if (p.random() > 0.6) hue = p.random(180, 220);
      particles.push({
        pos: p.createVector(p.random(p.width), p.random(p.height)),
        vel: p.createVector(0, 0),
        hue,
      });
    }
    p.background(0, 0, 8);
  };

  p.draw = () => {
    p.fill(0, 0, 8, 5);
    p.noStroke();
    p.rect(0, 0, p.width, p.height);

    const field = [];
    let yoff = 0;
    for (let y = 0; y < rows; y++) {
      let xoff = 0;
      for (let x = 0; x < cols; x++) {
        const angle = p.noise(xoff, yoff, zoff) * p.TWO_PI * 2.5;
        field.push(p.createVector(p.cos(angle) * 2.5, p.sin(angle) * 2.5));
        xoff += 0.08;
      }
      yoff += 0.08;
    }
    zoff += 0.003;

    for (const pt of particles) {
      const x = Math.floor(pt.pos.x / scl);
      const y = Math.floor(pt.pos.y / scl);
      const idx = p.constrain(x + y * cols, 0, field.length - 1);
      const force = field[idx];
      if (force) {
        pt.vel.add(force);
        pt.vel.limit(3.5);
      }
      pt.pos.add(pt.vel);

      p.stroke(pt.hue, 55, 92, 22);
      p.strokeWeight(1.2);
      p.point(pt.pos.x, pt.pos.y);

      if (pt.pos.x > p.width + 5) pt.pos.x = -5;
      if (pt.pos.x < -5) pt.pos.x = p.width + 5;
      if (pt.pos.y > p.height + 5) pt.pos.y = -5;
      if (pt.pos.y < -5) pt.pos.y = p.height + 5;
    }
  };

  p.windowResized = () => {
    p.resizeCanvas(p.windowWidth, p.windowHeight);
    cols = Math.floor(p.width / scl) + 2;
    rows = Math.floor(p.height / scl) + 2;
  };
};

new p5(sketch);
