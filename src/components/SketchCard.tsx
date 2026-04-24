'use client';

import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { SketchMetadata } from '../types';
import { P5Wrapper } from './P5Wrapper';
import { wrapSketchCode } from '../lib/sketchUtils';
import { getDemoSketch, STATIC_SKETCHES } from '../data/sketches';

interface SketchCardProps {
  sketch: SketchMetadata;
  onClick: (id: string) => void;
  className?: string;
}

export const SketchCard: React.FC<SketchCardProps> = ({ sketch, onClick, className }) => {
  const isStatic = STATIC_SKETCHES.some(s => s.id === sketch.id);
  
  const sketchFn = useMemo(() => {
    return sketch.code 
      ? wrapSketchCode(sketch.code) 
      : getDemoSketch(sketch.id);
  }, [sketch.code, sketch.id]);

  const p5Sketch = useMemo(() => (p: any) => {
    sketchFn(p);
    const originalDraw = p.draw;
    p.draw = () => {
      if (originalDraw) originalDraw();
      p.noLoop();
    };
  }, [sketchFn]);

  return (
    <motion.div 
      whileHover={{ y: -5 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={`group cursor-pointer mb-4 bg-surface-container-low border-b border-outline pb-4 transition-colors hover:bg-surface-container-high ${className}`}
      onClick={() => onClick(sketch.id)}
    >
      <div className="relative aspect-square md:aspect-video lg:aspect-square overflow-hidden mb-3 bg-surface-container-highest border border-outline/10">
        <div className="w-full h-full grayscale group-hover:grayscale-0 transition-all duration-700 p5-thumbnail-container">
          <P5Wrapper 
            sketch={p5Sketch} 
            className="w-full h-full flex items-center justify-center scale-[0.5] origin-center"
            cdnUrls={sketch.cdnUrls}
          />
        </div>
        
        <div className="absolute inset-0 bg-primary/5 group-hover:bg-transparent transition-colors pointer-events-none" />
        
        <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity z-10">
          <ArrowUpRight className="w-5 h-5" />
        </div>

        {!sketch.code && isStatic && (
           <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
             <span className="font-mono-xs uppercase tracking-widest">STATIC_PREVIEW</span>
           </div>
        )}
      </div>
      
      <div className="flex flex-col space-y-1 px-2">
        <div className="flex justify-between items-start">
          <h3 className="font-mono-sm uppercase tracking-tight truncate max-w-[80%]">{sketch.title}</h3>
        </div>
        <div className="flex items-center space-x-2">
          <span className="w-2 h-2 bg-primary"></span>
          <span className="font-mono-xs opacity-60 uppercase tracking-widest">{sketch.date}</span>
        </div>
      </div>
    </motion.div>
  );
};
  }, [sketchFn]);

  return (
    <motion.div 
      whileHover={{ y: -5 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={`group cursor-pointer mb-4 bg-surface-container-low border-b border-outline pb-4 transition-colors hover:bg-surface-container-high ${className}`}
      onClick={() => onClick(sketch.id)}
    >
      <div className="relative aspect-square md:aspect-video lg:aspect-square overflow-hidden mb-3 bg-surface-container-highest border border-outline/10">
        {/* Render the actual sketch in thumbnail mode */}
        <div className="w-full h-full grayscale group-hover:grayscale-0 transition-all duration-700 p5-thumbnail-container">
          <P5Wrapper 
            sketch={p5Sketch} 
            className="w-full h-full flex items-center justify-center scale-[0.5] origin-center" 
          />
        </div>

        <div className="absolute inset-0 bg-black/5 group-hover:bg-transparent transition-colors pointer-events-none" />
        
        <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity z-10">
          <ArrowUpRight className="w-5 h-5" />
        </div>

        {!sketch.code && !sketch.id.startsWith('recursive') && (
           <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
             <span className="font-mono text-[8px] uppercase tracking-widest">STATIC_PREVIEW_MODE</span>
           </div>
        )}
      </div>
      
      <div className="flex flex-col space-y-1 px-2">
        <div className="flex justify-between items-start">
          <h3 className="font-mono text-sm uppercase tracking-tight truncate max-w-[80%]">{sketch.title}</h3>
        </div>
        <div className="flex items-center space-x-2">
          <span className="w-2 h-2 bg-primary"></span>
          <span className="font-mono-xs opacity-60 uppercase tracking-widest">{sketch.date}</span>
        </div>
      </div>
    </motion.div>
  );
};
