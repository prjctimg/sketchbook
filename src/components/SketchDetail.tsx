'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Maximize2, Minimize2, RotateCcw, Github, Code as CodeIcon, ChevronUp, Play } from 'lucide-react';
import { SketchMetadata } from '../types';
import { P5Wrapper } from './P5Wrapper';
import { getDemoSketch } from '../data/sketches';
import { wrapSketchCode } from '../lib/sketchUtils';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';

interface SketchDetailProps {
  sketch: SketchMetadata;
  onBack: () => void;
}

export const SketchDetail: React.FC<SketchDetailProps> = ({ sketch, onBack }) => {
  const [reloadKey, setReloadKey] = useState(0);
  const [showCode, setShowCode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [editedCode, setEditedCode] = useState(sketch.code || '');
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  const handleCodeChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setEditedCode(e.target.value);
  };

  const [sketchFn, setSketchFn] = useState(() => 
    sketch.code 
      ? wrapSketchCode(sketch.code) 
      : getDemoSketch(sketch.id)
  );

  useEffect(() => {
    setEditedCode(sketch.code || '');
    const newSketchFn = sketch.code 
      ? wrapSketchCode(sketch.code) 
      : getDemoSketch(sketch.id);
    setSketchFn(newSketchFn);
    setReloadKey(prev => prev + 1);
  }, [sketch]);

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

  const runCode = () => {
    const newSketchFn = wrapSketchCode(editedCode);
    setSketchFn(newSketchFn);
    setReloadKey(prev => prev + 1);
  };

  return (
    <div className="min-h-screen bg-surface">
      <div className="px-base py-8 flex flex-col md:flex-row md:items-start max-w-[1600px] mx-auto">
        {/* Sidebar / Back link */}
        <div className="md:w-1/12 mb-8 md:mb-0">
          <button 
            onClick={onBack}
            className="flex items-center space-x-2 font-mono-sm uppercase tracking-widest opacity-60 hover:opacity-100 transition-opacity"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Gallery</span>
          </button>
        </div>

        {/* Main Content Area */}
        <div className="md:w-11/12 grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Header */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-8 flex justify-between items-end mb-4 border-b border-outline/10 pb-4"
          >
            <h2 className="font-mono text-4xl lg:text-5xl font-medium tracking-tighter uppercase">{sketch.title}</h2>
            <div className="text-right">
               <span className="font-mono-xs uppercase tracking-widest opacity-40 block mb-1">PUBLISHED</span>
               <span className="font-mono-sm font-medium">{sketch.date}</span>
            </div>
          </motion.div>
          
          <div className="lg:col-span-4 hidden lg:block" />

          {/* Sketch Canvas Container */}
          <div className="lg:col-span-8 space-y-4">
            <div 
              ref={canvasContainerRef}
              className="aspect-square bg-surface-container-highest relative overflow-hidden border border-outline/10"
            >
               <P5Wrapper 
                  key={reloadKey} 
                  sketch={sketchFn} 
                  className="w-full h-full flex items-center justify-center p5-canvas-container"
                  cdnUrls={sketch.cdnUrls}
                  code={editedCode}
                />
               
               {/* Controls Overlaid on Canvas */}
               <div className="absolute bottom-6 right-6 flex space-x-2">
                 <button 
                   onClick={handleReload}
                   className="bg-surface-container-lowest border border-outline/20 px-4 py-2 flex items-center space-x-2 font-mono-sm uppercase tracking-widest transition-colors hover:bg-surface-container-high"
                 >
                    <RotateCcw className="w-4 h-4" />
                    <span>Reload</span>
                 </button>
                 <button 
                   onClick={toggleFullscreen}
                   className="bg-surface-container-lowest border border-outline/20 px-4 py-2 flex items-center space-x-2 font-mono-sm uppercase tracking-widest transition-colors hover:bg-surface-container-high"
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
            <div className="flex justify-end font-mono-xs uppercase tracking-widest opacity-40 px-2">
               <span>Interaction: Mouse Move / Click</span>
            </div>

            {/* In-page Code Viewer */}
            <AnimatePresence>
              {showCode && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.5, ease: [0.19, 1, 0.22, 1] }}
                  className="mt-8 border border-outline/10 bg-surface-container-overflow overflow-hidden"
                >
                  <div className="flex justify-between items-center px-4 py-3 border-b border-outline/10 bg-surface-container">
                    <div className="flex items-center space-x-3">
                      <span className="font-mono-sm uppercase tracking-widest opacity-60">Source Artifact</span>
                      <span className="font-mono-xs uppercase tracking-widest opacity-40">|</span>
                      <span className="font-mono-xs uppercase tracking-widest opacity-40">Editable</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button 
                        onClick={runCode}
                        className="flex items-center space-x-1.5 font-mono-xs uppercase tracking-widest px-3 py-1.5 bg-primary text-on-primary hover:opacity-90 transition-opacity"
                      >
                        <Play className="w-3 h-3" />
                        <span>Run Code</span>
                      </button>
                      <button onClick={() => setShowCode(false)} className="opacity-40 hover:opacity-100 transition-opacity">
                        <ChevronUp size={18} />
                      </button>
                    </div>
                  </div>
                  <div className="relative overflow-hidden max-h-[600px] bg-[#282c34]">
                    <div className="relative min-h-[500px] flex" onScroll={(e) => {
                      const target = e.currentTarget;
                      const lineNumbers = target.querySelector('.line-numbers');
                      const textarea = target.querySelector('textarea');
                      const highlight = target.querySelector('.syntax-highlighter');
                      if (lineNumbers) lineNumbers.scrollTop = target.scrollTop;
                      if (highlight) (highlight as HTMLElement).style.transform = `translateY(-${target.scrollTop}px)`;
                    }}>
                      <div className="flex-shrink-0 w-12 bg-[#21252b] border-r border-[#181a1f] py-4 text-right pr-2 overflow-hidden line-numbers">
                        {editedCode.split('\n').map((_, i) => (
                          <div 
                            key={i}
                            className="text-[#4b5263] font-mono text-xs leading-[1.6] h-[1.6em]"
                          >
                            {i + 1}
                          </div>
                        ))}
                      </div>
                      <div className="flex-1 relative overflow-auto">
                        <div className="absolute inset-0 overflow-hidden pointer-events-none syntax-highlighter">
                          <SyntaxHighlighter
                            language="javascript"
                            style={oneDark}
                            customStyle={{
                              background: 'transparent',
                              margin: 0,
                              padding: '1rem',
                              fontSize: '14px',
                              fontFamily: '"JetBrains Mono", monospace',
                              lineHeight: '1.6',
                            }}
                            wrappingStyle={{ whiteSpace: 'pre-wrap' }}
                          >
                            {editedCode || ' '}
                          </SyntaxHighlighter>
                        </div>
                        <textarea
                          value={editedCode}
                          onChange={handleCodeChange}
                          spellCheck={false}
                          className="absolute inset-0 w-full h-full bg-transparent text-transparent caret-white font-mono text-sm resize-none focus:outline-none"
                          style={{
                            fontFamily: '"JetBrains Mono", monospace',
                            lineHeight: '1.6',
                            padding: '1rem',
                            paddingLeft: '1rem',
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'normal',
                          }}
                          placeholder="// Edit your sketch code here..."
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Details Sidebar */}
          <div className="lg:col-span-4 space-y-12">
            <section>
              <div className="mb-4">
                <span className="bg-primary-container text-primary font-mono-sm uppercase tracking-widest font-medium px-2 py-1">About the sketch</span>
              </div>
              <p className="font-mono leading-relaxed opacity-80 text-justify">
                {sketch.description}
              </p>
            </section>

            {/* Technical Details */}
            <section className="space-y-6 pt-6 border-t border-outline/10">
              <span className="font-mono-xs uppercase tracking-widest opacity-40 block">TECHNICAL DETAILS</span>
              <div className="grid grid-cols-2 gap-y-6">
                <div>
                  <span className="font-mono-xs uppercase tracking-widest opacity-40 block">RENDERING</span>
                  <span className="font-mono-sm">{sketch.technicalDetails.rendering}</span>
                </div>
                <div>
                  <span className="font-mono-xs uppercase tracking-widest opacity-40 block">FPS</span>
                  <span className="font-mono-sm">{sketch.technicalDetails.fps}</span>
                </div>
                <div>
                  <span className="font-mono-xs uppercase tracking-widest opacity-40 block">DEPENDENCIES</span>
                  <span className="font-mono-sm">{sketch.technicalDetails.dependencies.join(', ')}</span>
                </div>
                <div>
                  <span className="font-mono-xs uppercase tracking-widest opacity-40 block">SIZE</span>
                  <span className="font-mono-sm">{sketch.technicalDetails.size}</span>
                </div>
              </div>
            </section>

            <section className="space-y-3 pt-6 border-t border-outline/10">
              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => sketch.gistUrl && window.open(sketch.gistUrl, '_blank')}
                className="w-full bg-primary text-on-primary font-mono-sm uppercase tracking-widest py-4 transition-opacity hover:opacity-90 flex items-center justify-center space-x-2"
              >
                <Github size={16} />
                <span>Source</span>
              </motion.button>
              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setShowCode(!showCode)}
                className={`w-full font-mono-sm uppercase tracking-widest py-4 transition-all flex items-center justify-center space-x-2 border ${
                  showCode 
                    ? 'bg-on-surface text-surface border-on-surface' 
                    : 'bg-transparent text-on-surface border-outline hover:bg-on-surface hover:text-surface'
                }`}
              >
                <CodeIcon size={16} />
                <span>{showCode ? 'Hide Code' : 'View Code'}</span>
              </motion.button>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};