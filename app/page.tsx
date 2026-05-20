'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Navbar } from '@/src/components/Navbar';
import { Hero } from '@/src/components/Hero';
import { SketchCard } from '@/src/components/SketchCard';
import { SketchDetail } from '@/src/components/SketchDetail';
import { getSketches } from '@/src/data/sketches';
import { SketchMetadata } from '@/src/types';
import { Footer } from '@/src/components/Footer';

export default function Home() {
  const [currentView, setCurrentView] = useState<'gallery' | 'archive' | 'about'>('gallery');
  const [selectedSketchId, setSelectedSketchId] = useState<string | null>(null);
  const [dynamicSketches, setDynamicSketches] = useState<SketchMetadata[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [theme, setTheme] = useState<'system' | 'light' | 'dark'>('system');

  // Initialize theme from local storage
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'system' | 'light' | 'dark' | null;
    if (savedTheme) {
      setTheme(savedTheme);
    }
  }, []);

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else if (theme === 'light') {
      root.classList.remove('dark');
    } else {
      const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (systemDark) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    async function fetchAllSketches() {
      setSyncing(true);
      try {
        const sketches = await getSketches();
        setDynamicSketches(sketches);
      } catch (error) {
        console.error('Failed to fetch sketches:', error);
      } finally {
        setSyncing(false);
      }
    }

    fetchAllSketches();
  }, []);

  const allSketches = dynamicSketches;
  const selectedSketch = allSketches.find(s => s.id === selectedSketchId);

  const handleNavigate = (view: 'gallery' | 'archive' | 'about') => {
    setCurrentView(view);
    setSelectedSketchId(null);
    window.scrollTo(0, 0);
  };

  const handleSketchClick = (id: string) => {
    setSelectedSketchId(id);
    window.scrollTo(0, 0);
  };

  return (
    <div className="min-h-screen flex flex-col transition-colors duration-300">
          <Navbar onNavigate={handleNavigate} currentView={currentView} />
      
      <AnimatePresence mode="wait">
        {selectedSketch ? (
          <motion.div
            key="detail"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4, ease: [0.19, 1, 0.22, 1] }}
          >
            <SketchDetail 
              sketch={selectedSketch} 
              onBack={() => setSelectedSketchId(null)} 
            />
          </motion.div>
        ) : (
          <motion.main
            key="gallery"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="flex-grow"
          >
            <Hero />

            {/* Featured Section (Latest Sketch) */}
            {allSketches.length > 0 && (
              <section className="bg-surface-container-low px-base py-24 md:px-base lg:px-base mb-12 overflow-hidden border-b border-outline">
                <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-5 gap-24 items-center">
                  <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2, duration: 0.6 }}
                    className="lg:col-span-3 space-y-8"
                  >
                    <div className="mb-4">
                      <span className="font-mono-sm uppercase tracking-widest opacity-40 bg-tertiary-container px-4 py-1 text-on-surface font-normal">RECENT</span>
                    </div>
                    <h2 className="font-mono text-3xl md:text-5xl font-normal editorial-headline uppercase">
                      {allSketches[0].title.split(' ').slice(0, 2).join(' ')}<br />
                      {allSketches[0].title.split(' ').slice(2).join(' ')}
                    </h2>
                    <motion.button 
                      whileHover={{ x: 10 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleSketchClick(allSketches[0].id)}
                      className="bg-primary text-on-primary font-mono-sm uppercase tracking-widest px-10 py-4 transition-opacity hover:opacity-90"
                    >
                      Preview
                    </motion.button>
                  </motion.div>
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.3, duration: 0.6 }}
                    className="lg:col-span-2 relative aspect-square border border-outline flex items-center justify-center overflow-hidden"
                  >
                    <SketchCard sketch={allSketches[0]} onClick={handleSketchClick} className="w-full h-full !mb-0 border-none pb-0" />
                  </motion.div>
                </div>
              </section>
            )}

            <section className="px-base py-16 md:px-base lg:px-base mb-32">
              <div className="max-w-7xl mx-auto">
                <div className="flex justify-between items-center mb-10 border-b border-outline/10 pb-6">
                  <h3 className="font-mono text-sm uppercase tracking-widest opacity-60">Gallery</h3>
                  {syncing && (
                    <motion.span 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="font-mono text-xs uppercase tracking-widest opacity-40 animate-pulse"
                    >
                      Syncing GitHub Node...
                    </motion.span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                  {allSketches.length > 0 ? (
                    <>
                      <motion.div 
                        layout
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="md:col-span-8"
                      >
                        <SketchCard 
                          sketch={allSketches[0]} 
                          onClick={handleSketchClick} 
                        />
                      </motion.div>
                      <motion.div 
                        layout
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="md:col-span-4 flex flex-col justify-end pb-8"
                      >
                        {allSketches[1] && (
                          <SketchCard 
                            sketch={allSketches[1]} 
                            onClick={handleSketchClick} 
                          />
                        )}
                      </motion.div>
                      
                      {allSketches.slice(2).map((sketch, idx) => (
                        <motion.div 
                          layout
                          key={sketch.id} 
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.1 * (idx % 3 + 1) }}
                          className="md:col-span-4"
                        >
                          <SketchCard 
                            sketch={sketch}
                            onClick={handleSketchClick}
                          />
                        </motion.div>
                      ))}
                    </>
                  ) : (
                    <div className="col-span-12 py-32 text-center border border-outline/20">
                      <span className="font-mono text-xs opacity-40 uppercase tracking-widest">No active gists extracted.</span>
                    </div>
                  )}
                </div>
              </div>
            </section>
          </motion.main>
        )}
      </AnimatePresence>

      <Footer theme={theme} setTheme={setTheme} />
    </div>
  );
}
