'use client';

import React from 'react';
import { motion } from 'motion/react';

export const Hero: React.FC = () => {
  return (
    <header className="px-base py-16 md:px-base lg:px-base mb-12 border-b border-outline">
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="max-w-7xl mx-auto"
      >
        <p className="font-mono text-xl md:text-2xl text-on-surface leading-relaxed max-w-4xl mb-6 opacity-80">
          Exploration of computational visual systems and algorithmic monographs. A structured archive of p5.js artifacts and generative experiments.
        </p>
      </motion.div>
    </header>
  );
};
