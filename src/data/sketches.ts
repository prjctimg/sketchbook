import { SketchMetadata } from '../types';
import type p5 from 'p5';
import { fetchGistSketches, mergeSketches } from '../lib/gistService';

let cachedSketches: SketchMetadata[] | null = null;

export const STATIC_SKETCHES: SketchMetadata[] = [
  {
    id: 'recursive-radial-014',
    title: 'RECURSIVE.RADIAL.014',
    description: 'Recursive.Radial.014 explores the intersection of Lindenmayer systems and stochastic movement. By mapping the recursion depth to a radial grid, the visual output mimics cellular growth patterns found in coastal flora.',
    date: 'OCT 12, 2023',
    tags: ['GALLERY ITEM', 'BRUTALISM', 'GEOMETRY'],
    thumbnail: 'https://picsum.photos/seed/radial/800/800',
    technicalDetails: {
      rendering: 'WEBGL',
      dependencies: ['p5.js', 'p5.sound'],
      fps: '60 LOCKED',
      size: '800x800'
    },
    gistUrl: 'https://gist.github.com/example'
  },
  {
    id: 'perlin-noise-topography',
    title: 'PERLIN NOISE TOPOGRAPHY',
    description: 'A study in 2D landscape generation using multi-layered Perlin noise. Flow fields are used to animate particle systems that trace the contours of the generated elevation.',
    date: 'SEP 05, 2023',
    tags: ['GALLERY ITEM', 'PROCEDURAL'],
    thumbnail: 'https://picsum.photos/seed/topo/800/600',
    technicalDetails: {
      rendering: 'CANVAS 2D',
      dependencies: ['p5.js'],
      fps: '30 VARIABLE',
      size: 'DYNAMIC'
    }
  },
  {
    id: 'radial-glitch-004',
    title: 'RADIAL GLITCH #04',
    description: 'Experimental pixel sorting and radial displacement applied to sinusoidal patterns. Focused on monochromatic high-contrast visual glitches.',
    date: 'MAY 10, 2023',
    tags: ['GLITCH', 'EXPERIMENTAL'],
    thumbnail: 'https://picsum.photos/seed/glitch/600/600',
    technicalDetails: {
      rendering: 'CANVAS 2D',
      dependencies: ['p5.js'],
      fps: '60 LOCKED',
      size: '600x600'
    }
  },
  {
    id: 'vertex-displacement-12',
    title: 'VERTEX DISPLACEMENT 12',
    description: 'Fragment shader experiments mapping time-varying noise to a plane geometry. Simulation of fluid-like surfaces in 3D space.',
    date: 'APR 21, 2023',
    tags: ['SHADER', '3D'],
    thumbnail: 'https://picsum.photos/seed/vertex/800/400',
    technicalDetails: {
      rendering: 'WEBGL',
      dependencies: ['p5.js', 'GLSL'],
      fps: '60 UNLOCKED',
      size: 'FULLSCREEN'
    }
  },
  {
    id: 'chromatic-aberration-flow',
    title: 'CHROMATIC ABERRATION FLOW',
    description: 'A particle-based flow field simulation that splits colors based on velocity, creating a prism-like effect across the canvas.',
    date: 'MAR 15, 2023',
    tags: ['PARTICLES', 'COLOR'],
    thumbnail: 'https://picsum.photos/seed/prism/800/800',
    technicalDetails: {
      rendering: 'CANVAS 2D',
      dependencies: ['p5.js'],
      fps: '60 LOCKED',
      size: '800x800'
    }
  },
  {
    id: 'voronoi-cells-002',
    title: 'VORONOI CELLS 002',
    description: 'Dynamic Voronoi tessellation where cell centroids are driven by autonomous steering agents. The resulting boundaries visualize the local tension between competing forces.',
    date: 'JAN 28, 2023',
    tags: ['GEOMETRY', 'AGENTS'],
    thumbnail: 'https://picsum.photos/seed/voronoi/800/800',
    technicalDetails: {
      rendering: 'CANVAS 2D',
      dependencies: ['p5.js'],
      fps: '30 VARIABLE',
      size: '800x800'
    }
  },
  {
    id: 'mandelbrot-set-explorer',
    title: 'MANDELBROT SET EXPLORER',
    description: 'A deep-zoom implementation of the Mandelbrot set with custom escaping-color palettes. High-density calculation optimized for browser rendering.',
    date: 'NOV 12, 2022',
    tags: ['FRACTAL', 'MATH'],
    thumbnail: 'https://picsum.photos/seed/fractal/800/800',
    technicalDetails: {
      rendering: 'CANVAS 2D',
      dependencies: ['p5.js'],
      fps: '15 VARIABLE',
      size: 'DYNAMIC'
    }
  }
];

export async function getSketches(): Promise<SketchMetadata[]> {
  if (cachedSketches) {
    return cachedSketches;
  }
  try {
    const gistSketches = await fetchGistSketches();
    cachedSketches = mergeSketches(gistSketches, STATIC_SKETCHES);
  } catch (e) {
    console.warn('Failed to fetch gist sketches, using static only:', e);
    cachedSketches = STATIC_SKETCHES;
  }
  return cachedSketches;
}
export const getDemoSketch = (id: string): ((p: p5) => void) => {
  return (p: p5) => {
    let t = 0;
    p.setup = () => {
      p.createCanvas(800, 800);
      p.noFill();
      p.stroke(0);
    };

    p.draw = () => {
      p.background(249);
      p.translate(p.width / 2, p.height / 2);
      
      const count = 10;
      for (let i = 0; i < count; i++) {
        const radius = 50 + i * 30 + p.sin(t + i * 0.5) * 20;
        const points = 100;
        p.beginShape();
        for (let j = 0; j <= points; j++) {
          const angle = p.map(j, 0, points, 0, p.TWO_PI);
          const r = radius + p.noise(p.cos(angle) + 1, p.sin(angle) + 1, t + i) * 30;
          const x = p.cos(angle) * r;
          const y = p.sin(angle) * r;
          p.vertex(x, y);
        }
        p.endShape();
      }
      t += 0.01;
    };
  };
};
