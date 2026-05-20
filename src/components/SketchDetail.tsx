'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Maximize2, Minimize2, RotateCcw, Github, Code as CodeIcon, ChevronUp } from 'lucide-react';
import { SketchMetadata } from '../types';
import { P5Wrapper } from './P5Wrapper';
import { wrapSketchCode } from '../lib/sketchUtils';
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import Markdown, { Components } from 'react-markdown';

const markdownComponents: Components = {
  a: ({ node, ...props }) => (
    <a {...props} className="text-blue-500 hover:text-blue-700 underline" />
  ),
};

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

  const [sketchFn, setSketchFn] = useState(() => 
    sketch.code 
      ? wrapSketchCode(sketch.code) 
      : (p: any) => {
          p.setup = () => {
            p.createCanvas(400, 400);
            p.background(240);
            p.fill(0);
            p.textAlign(p.CENTER, p.CENTER);
            p.textSize(16);
            p.text('NO_SKETCH_CODE', p.width / 2, p.height / 2);
          };
        }
  );

  useEffect(() => {
    setEditedCode(sketch.code || '');
    const newSketchFn = sketch.code 
      ? wrapSketchCode(sketch.code) 
      : (p: any) => {
          p.setup = () => {
            p.createCanvas(400, 400);
            p.background(240);
            p.fill(0);
            p.textAlign(p.CENTER, p.CENTER);
            p.textSize(16);
            p.text('NO_SKETCH_CODE', p.width / 2, p.height / 2);
          };
        };
    setSketchFn(() => newSketchFn);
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
    setSketchFn(() => newSketchFn);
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

            {/* In-page Code Viewer with CodeMirror */}
            <AnimatePresence>
              {showCode && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.5, ease: [0.19, 1, 0.22, 1] }}
                  className="border border-outline/10 bg-surface-container overflow-hidden"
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
                        className="font-mono-xs uppercase tracking-widest px-3 py-1.5 bg-primary text-on-primary transition-colors hover:bg-primary/90"
                      >
                        Run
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
                <span className="bg-primary-container text-primary font-mono-sm uppercase tracking-widest font-medium px-2 py-1">About the sketch</span>
              </div>
              <div className="font-mono leading-relaxed opacity-80 text-justify">
                <Markdown components={markdownComponents}>{sketch.description}</Markdown>
              </div>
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
