'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, ChevronLeft, ChevronRight, Maximize2, Minimize2, RotateCcw, Github, Code as CodeIcon, ChevronUp, ChevronDown } from 'lucide-react';
import { SketchMetadata } from './types';
import { P5Wrapper } from './P5Wrapper';
import { wrapSketchCode } from './lib/sketchUtils';
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import Markdown, { Components } from 'react-markdown';

const P5_DATA_URL = 'https://p5js.org/reference/data.json';

let cachedP5Symbols: Map<string, { name: string; category: string }> | null = null;

async function fetchP5Symbols(): Promise<Map<string, { name: string; category: string }>> {
  if (cachedP5Symbols) return cachedP5Symbols;

  const symbols = new Map<string, { name: string; category: string }>();

  try {
    const res = await fetch(P5_DATA_URL);
    const data = await res.json();

    // Extract classitems from the p5 class
    const classitems: any[] = data.classes?.p5?.classitems ?? [];

    // Map module names to human-readable categories
    const categoryMap = new Map<string, string>();
    for (const [key, mod] of Object.entries(data.modules || {})) {
      if (typeof mod === 'object' && mod !== null) {
        categoryMap.set(key, (mod as any).name || key);
      }
    }

    for (const item of classitems) {
      if (!item.name || item.access === 'private') continue;
      const category = categoryMap.get(item.module) || item.module || 'General';
      symbols.set(item.name, { name: item.name, category });
    }

    // Also add class names (e.g., p5.Vector, p5.Color)
    for (const [className] of Object.entries(data.classes || {})) {
      if (className !== 'p5' && className.startsWith('p5.')) {
        const shortName = className.replace('p5.', '');
        symbols.set(shortName, { name: shortName, category: 'Classes' });
        symbols.set(className, { name: className, category: 'Classes' });
      }
    }
  } catch (e) {
    console.warn('Failed to fetch p5 reference data:', e);
  }

  cachedP5Symbols = symbols;
  return symbols;
}

function detectP5Symbols(code: string, symbolMap: Map<string, { name: string; category: string }>): { name: string; category: string }[] {
  const found: { name: string; category: string }[] = [];
  const seen = new Set<string>();

  // Match all identifiers in the code
  const allIdentifiers = code.match(/(?:p\.)?([A-Z][a-zA-Z]*|[a-z][a-zA-Z]*)\s*(?:\(|[^a-zA-Z])/g) || [];

  for (const match of allIdentifiers) {
    const name = match.replace(/^p\./, '').replace(/\s*\(?\s*$/, '').trim();
    if (!name || name.length < 2) continue;
    if (symbolMap.has(name) && !seen.has(name)) {
      seen.add(name);
      found.push(symbolMap.get(name)!);
    }
  }

  found.sort((a, b) => a.name.localeCompare(b.name));
  return found;
}

const markdownComponents: Components = {
  a: ({ node, ...props }) => (
    <a {...props} className="text-blue-500 hover:text-blue-700 underline" />
  ),
};

interface SketchDetailProps {
  sketch: SketchMetadata;
  onBack: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
}

export const SketchDetail: React.FC<SketchDetailProps> = ({ sketch, onBack, onPrev, onNext, hasPrev, hasNext }) => {
  const [reloadKey, setReloadKey] = useState(0);
  const [showCode, setShowCode] = useState(false);
  const [showTechDetails, setShowTechDetails] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [editedCode, setEditedCode] = useState(sketch.code ?? '');
  const [p5Symbols, setP5Symbols] = useState<{ name: string; category: string }[]>([]);
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  const [activeCode, setActiveCode] = useState(sketch.code ?? '');

  const sketchFn = useMemo(
    () => activeCode ? wrapSketchCode(activeCode) : (p: any) => { },
    [activeCode]
  );

  useEffect(() => {
    setEditedCode(sketch.code ?? '');
    setActiveCode(sketch.code ?? '');
    setReloadKey(prev => prev + 1);
  }, [sketch.code]);

  // Fetch p5 reference data and detect symbols
  useEffect(() => {
    if (!sketch.code) return;
    let cancelled = false;
    (async () => {
      const symbolMap = await fetchP5Symbols();
      if (cancelled) return;
      const detected = detectP5Symbols(sketch.code!, symbolMap);
      setP5Symbols(detected);
    })();
    return () => { cancelled = true; };
  }, [sketch.code]);

  // Group p5 symbols by category
  const groupedSymbols = useMemo(() => {
    const groups = new Map<string, { name: string; category: string }[]>();
    for (const sym of p5Symbols) {
      const cat = sym.category || 'General';
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat)!.push(sym);
    }
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [p5Symbols]);

  const totalSymbols = p5Symbols.length;

  const handleReload = useCallback(() => {
    setReloadKey(prev => prev + 1);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (!document.fullscreenElement) {
      await canvasContainerRef.current?.requestFullscreen();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen();
      setIsFullscreen(false);
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Allow page scrolling over the canvas without blocking p5.js wheel events
  useEffect(() => {
    const container = canvasContainerRef.current;
    if (!container) return;
    const handler = (e: WheelEvent) => {};
    container.addEventListener('wheel', handler, { passive: true });
    return () => container.removeEventListener('wheel', handler, { passive: true } as any);
  }, [reloadKey]);

  const runCode = useCallback(() => {
    setActiveCode(editedCode);
    setReloadKey(prev => prev + 1);
  }, [editedCode]);

  return (
    <div className="min-h-screen bg-surface">
      <div className="px-base py-8 flex flex-col md:flex-row md:items-start max-w-[1600px] mx-auto">
        {/* Sidebar / Navigation */}
        <div className="md:w-1/12 mb-8 md:mb-0 flex flex-col space-y-4">
          <button
            onClick={onBack}
            className="flex items-center space-x-2 font-mono-sm uppercase tracking-widest opacity-60 hover:opacity-100 transition-opacity rounded-lg"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Gallery</span>
          </button>
          {(hasPrev || hasNext) && (
            <div className="flex space-x-2">
              <button
                onClick={onPrev}
                disabled={!hasPrev}
                className={`flex items-center space-x-1 font-mono-xs uppercase tracking-widest transition-opacity rounded-lg ${hasPrev ? 'opacity-60 hover:opacity-100' : 'opacity-20 cursor-not-allowed'}`}
              >
                <ChevronLeft className="w-3 h-3" />
                <span>Prev</span>
              </button>
              <button
                onClick={onNext}
                disabled={!hasNext}
                className={`flex items-center space-x-1 font-mono-xs uppercase tracking-widest transition-opacity rounded-lg ${hasNext ? 'opacity-60 hover:opacity-100' : 'opacity-20 cursor-not-allowed'}`}
              >
                <span>Next</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {/* Main Content Area */}
        <div className="md:w-11/12 grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-8 flex justify-between items-end mb-4 border-b border-outline/10 pb-4"
          >
            <h2 className="font-mono text-2xl lg:text-4xl font-medium tracking-tighter uppercase">{sketch.title}</h2>
            <div className="text-right">
              <span className="font-mono-xs uppercase tracking-widest opacity-40 block mb-1">sketched on</span>
              <span className="font-mono-sm font-medium">{sketch.date}</span>
            </div>
          </motion.div>

          <div className="lg:col-span-4 hidden lg:block" />

          {/* Sketch Canvas Container */}
          <div className="lg:col-span-8 space-y-4">
            <div
              ref={canvasContainerRef}
              className="aspect-square bg-surface-container-highest relative overflow-hidden rounded-xl shadow-sm"
            >
              <P5Wrapper
                key={reloadKey}
                sketch={sketchFn}
                className="w-full h-full flex items-center justify-center p5-canvas-container"
                cdnUrls={sketch.cdnUrls}
                code={sketch.code}
              />

              {/* Controls Overlaid on Canvas */}
              <div className="absolute bottom-6 right-6 flex space-x-2">
                <button
                  onClick={handleReload}
                  className="bg-surface-container-lowest border border-outline/20 px-4 py-2 flex items-center space-x-2 font-mono-sm uppercase tracking-widest rounded-lg transition-colors hover:bg-surface-container-high"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Refresh</span>
                </button>
                <button
                  onClick={toggleFullscreen}
                  className="bg-surface-container-lowest border border-outline/20 px-4 py-2 flex items-center space-x-2 font-mono-sm uppercase tracking-widest rounded-lg transition-colors hover:bg-surface-container-high"
                >
                  {isFullscreen ? (
                    <>
                      <Minimize2 className="w-4 h-4" />
                      <span>Minimize</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-4 h-4" />
                      <span>Fullscreen</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* In-page Code Viewer with CodeMirror */}
            <AnimatePresence>
              {showCode && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.5, ease: [0.19, 1, 0.22, 1] }}
                  className="border border-outline/10 bg-surface-container overflow-hidden rounded-xl"
                >
                  <div className="flex justify-between items-center px-4 py-3 border-b border-outline/10 bg-surface-container">
                    <div className="flex items-center space-x-3">
                      <span className="font-mono-sm uppercase tracking-widest opacity-60">Source</span>
                      <span className="font-mono-xs uppercase tracking-widest opacity-40">|</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={runCode}
                        className="font-mono-xs uppercase tracking-widest px-3 py-1.5 bg-primary text-on-primary transition-colors hover:bg-primary/90"
                      >
                        Play
                      </button>
                      <button onClick={() => setShowCode(false)} className="opacity-40 hover:opacity-100 transition-opacity">
                        <ChevronUp size={18} />
                      </button>
                    </div>
                  </div>
                  <div className="overflow-hidden">
                    <CodeMirror
                      value={editedCode}
                      height="500px"
                      theme="dark"
                      extensions={[javascript()]}
                      onChange={(value) => setEditedCode(value)}
                      className="text-sm"
                      basicSetup={{
                        lineNumbers: true,
                        foldGutter: true,
                        highlightActiveLine: true,
                        highlightSelectionMatches: true,
                      }}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Details Sidebar */}
          <div className="lg:col-span-4 space-y-12">
            <section>
              <div className="mb-4">
                <span className="bg-primary-container text-primary font-mono-sm uppercase tracking-widest font-medium px-3 py-1 rounded-lg">Description</span>
              </div>
              <div className="font-mono leading-relaxed opacity-80 text-justify">
                <Markdown components={markdownComponents}>{sketch.description}</Markdown>
              </div>
            </section>

            {/* Technical Details - Collapsible */}
            <section className="pt-6 border-t border-outline/10">
              <motion.button
                whileTap={{ scale: 0.98 }}
                onClick={() => setShowTechDetails(!showTechDetails)}
                className="w-full flex items-center justify-between py-2 group"
              >
                <span className="font-mono-xs uppercase tracking-widest opacity-40 group-hover:opacity-60 transition-opacity">

                  {totalSymbols > 0 && (
                    <span className="ml-2 font-mono-xs opacity-40">{totalSymbols} symbols</span>
                  )}
                </span>
                <motion.div
                  animate={{ rotate: showTechDetails ? 180 : 0 }}
                  transition={{ duration: 0.3, ease: 'easeInOut' }}
                >
                  <ChevronDown className="w-4 h-4 opacity-40" />
                </motion.div>
              </motion.button>

              <AnimatePresence initial={false}>
                {showTechDetails && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.4, ease: [0.19, 1, 0.22, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="pt-4 space-y-6">
                      <div className="grid grid-cols-2 gap-y-5">
                        <div>
                          <span className="font-mono-xs uppercase tracking-widest opacity-40 block">Rendering mode</span>
                          <span className="font-mono-sm">{sketch.technicalDetails.rendering}</span>
                        </div>
                        <div>
                          <span className="font-mono-xs uppercase tracking-widest opacity-40 block">Uses</span>
                          <span className="font-mono-sm">{sketch.technicalDetails.dependencies.join(', ')}</span>
                        </div>
                      </div>

                      {groupedSymbols.length > 0 && (
                        <div className="border-t border-outline/10 pt-5">
                          <span className="font-mono-xs uppercase tracking-widest opacity-40 block mb-3">Symbols</span>
                          <div className="space-y-3">
                            {groupedSymbols.map(([category, symbols]) => (
                              <div key={category}>
                                <span className="font-mono-xs uppercase tracking-widest opacity-30 block mb-1.5">{category}</span>
                                <div className="flex flex-wrap gap-1.5">
                                  {symbols.map((sym) => (
                                    <a
                                      key={sym.name}
                                      href={`https://p5js.org/reference/#/p5/${sym.name}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="font-mono-xs px-2 py-1 bg-surface-container-highest hover:bg-primary-container hover:text-primary transition-colors rounded"
                                    >
                                      {sym.name}
                                    </a>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>

            <section className="space-y-3 pt-6 border-t border-outline/10">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => sketch.gistUrl && window.open(sketch.gistUrl, '_blank')}
                className="w-full bg-primary text-on-primary font-mono-sm uppercase tracking-widest py-4 rounded-lg transition-opacity hover:opacity-90 flex items-center justify-center space-x-2"
              >
                <Github size={16} />
                <span>Source</span>
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setShowCode(!showCode)}
                className={`w-full font-mono-sm uppercase tracking-widest py-4 rounded-lg transition-all flex items-center justify-center space-x-2 border ${showCode
                  ? 'bg-on-surface text-surface border-on-surface'
                  : 'bg-transparent text-on-surface border-outline hover:bg-on-surface hover:text-surface'
                  }`}
              >
                <CodeIcon size={16} />
                <span>{showCode ? 'Hide' : 'View'}</span>
              </motion.button>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
