'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, ChevronLeft, ChevronRight, Maximize2, Minimize2, RotateCcw, Github, Code as CodeIcon, ChevronUp, ChevronDown, Share2, Link, Twitter, Facebook, Check } from 'lucide-react';
import { SketchMetadata } from '@/types';
import { P5Wrapper } from './P5Wrapper';
import { wrapSketchCode } from '@/lib/sketchUtils';
import { findUsedP5Symbols } from '@/lib/p5ApiSymbols';
import { easing, duration } from '@/lib/motion';
import { NoLoopWarning } from './FESBanner';
import { Footer } from '@/components/Footer';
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
  prevId: string | null;
  nextId: string | null;
}

export const SketchDetail: React.FC<SketchDetailProps> = ({ sketch, prevId, nextId }) => {
  const router = useRouter();
  const [theme, setTheme] = useState<'system' | 'light' | 'dark'>('system');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'system' | 'light' | 'dark' | null;
    if (savedTheme) setTheme(savedTheme);
  }, []);

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else if (theme === 'light') root.classList.remove('dark');
    else {
      const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.classList.toggle('dark', systemDark);
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const handleBack = useCallback(() => router.push('/'), [router]);
  const handlePrev = useCallback(() => { if (prevId) router.push(`/sketch/${prevId}`); }, [prevId, router]);
  const handleNext = useCallback(() => { if (nextId) router.push(`/sketch/${nextId}`); }, [nextId, router]);
  const [showCode, setShowCode] = useState(false);
  const [showTechDetails, setShowTechDetails] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [editedCode, setEditedCode] = useState(sketch.code ?? '');
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  const [activeCode, setActiveCode] = useState(sketch.code ?? '');
  const [shareStatus, setShareStatus] = useState<'idle' | 'capturing' | 'uploading' | 'done' | 'error'>('idle');
  const [showShareMenu, setShowShareMenu] = useState(false);
  const shareMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (shareMenuRef.current && !shareMenuRef.current.contains(e.target as Node)) {
        setShowShareMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleShare = useCallback(async (platform: 'twitter' | 'facebook' | 'copy') => {
    setShowShareMenu(false);
    setShareStatus('capturing');

    const sketchUrl = `${window.location.origin}/sketch/${sketch.id}`;
    const title = sketch.title;

    try {
      const canvas = document.querySelector<HTMLCanvasElement>('.p5Canvas');
      let screenshotDataUrl: string | null = null;
      if (canvas) {
        screenshotDataUrl = canvas.toDataURL('image/png');
      }

      if (screenshotDataUrl) {
        setShareStatus('uploading');
        const response = await fetch(`/api/share/${sketch.id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: screenshotDataUrl, title }),
        });
        if (!response.ok) throw new Error('Upload failed');
      }

      setShareStatus('done');
      setTimeout(() => setShareStatus('idle'), 2000);

      switch (platform) {
        case 'twitter': {
          const text = encodeURIComponent(`${title} — a sketch from my sketchbook`);
          window.open(`https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(sketchUrl)}`, '_blank', 'noopener');
          break;
        }
        case 'facebook':
          window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(sketchUrl)}`, '_blank', 'noopener');
          break;
        case 'copy':
          await navigator.clipboard.writeText(sketchUrl);
          break;
      }
    } catch {
      setShareStatus('error');
      setTimeout(() => setShareStatus('idle'), 3000);
    }
  }, [sketch.id, sketch.title]);

  const sketchFn = useMemo(
    () => activeCode ? wrapSketchCode(activeCode) : (p: any) => { },
    [activeCode]
  );

  useEffect(() => {
    setEditedCode(sketch.code ?? '');
    setActiveCode(sketch.code ?? '');
    setReloadKey(prev => prev + 1);
  }, [sketch.code]);

  const usedSymbols = useMemo(
    () => sketch.code ? findUsedP5Symbols(sketch.code) : [],
    [sketch.code]
  );

  const groupedSymbols: [string, { name: string; category: string }[]][] = useMemo(() => {
    const map = new Map<string, { name: string; category: string }[]>();
    for (const sym of usedSymbols) {
      const existing = map.get(sym.category);
      if (existing) {
        existing.push(sym);
      } else {
        map.set(sym.category, [sym]);
      }
    }
    return Array.from(map.entries());
  }, [usedSymbols]);

  const totalSymbols = usedSymbols.length;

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

  const runCode = useCallback(() => {
    setActiveCode(editedCode);
    setReloadKey(prev => prev + 1);
  }, [editedCode]);

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <div className="px-base py-8 flex flex-col md:flex-row md:items-start max-w-[1600px] mx-auto flex-grow">
        {/* Sidebar / Navigation */}
        <div className="md:w-1/12 mb-8 md:mb-0 flex flex-col space-y-4">
          <button
            onClick={handleBack}
            className="flex items-center space-x-2 font-mono-sm uppercase tracking-widest opacity-60 hover:opacity-100 transition-opacity rounded-lg"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Gallery</span>
          </button>
          {(!!prevId || !!nextId) && (
            <div className="flex space-x-2">
              <motion.button
                onClick={handlePrev}
                disabled={!!!prevId}
                whileHover={!!prevId ? { scale: 1.02 } : {}}
                whileTap={!!prevId ? { scale: 0.97 } : {}}
                transition={{ duration: duration.micro, ease: easing.standard }}
                className={`flex items-center space-x-1 font-mono-xs uppercase tracking-widest transition-opacity rounded-lg ${!!prevId ? 'opacity-60 hover:opacity-100' : 'opacity-20 cursor-not-allowed'}`}
              >
                <ChevronLeft className="w-3 h-3" />
                <span>Prev</span>
              </motion.button>
              <motion.button
                onClick={handleNext}
                disabled={!!!nextId}
                whileHover={!!nextId ? { scale: 1.02 } : {}}
                whileTap={!!nextId ? { scale: 0.97 } : {}}
                transition={{ duration: duration.micro, ease: easing.standard }}
                className={`flex items-center space-x-1 font-mono-xs uppercase tracking-widest transition-opacity rounded-lg ${!!nextId ? 'opacity-60 hover:opacity-100' : 'opacity-20 cursor-not-allowed'}`}
              >
                <span>Next</span>
                <ChevronRight className="w-3 h-3" />
              </motion.button>
            </div>
          )}
        </div>

        {/* Main Content Area */}
        <div className="md:w-11/12 grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: duration.medium, ease: easing.decelerate }}
            className="lg:col-span-8 flex justify-between items-end mb-4 border-b border-outline/10 pb-4"
          >
            <h2 className="font-mono text-xl lg:text-2xl font-medium tracking-tighter uppercase">{sketch.title}</h2>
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
                legacyVersion={sketch.legacyVersion}
              />

              {/* Controls Overlaid on Canvas */}
              <div className="absolute bottom-6 right-6 flex space-x-2">
                {/* Share Button */}
                <div ref={shareMenuRef} className="relative">
                  <motion.button
                    onClick={() => setShowShareMenu(!showShareMenu)}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    transition={{ duration: duration.micro, ease: easing.standard }}
                    className="bg-surface-container-lowest border border-outline/20 px-4 py-2 flex items-center space-x-2 font-mono-sm uppercase tracking-widest rounded-lg transition-colors hover:bg-surface-container-high"
                  >
                    {shareStatus === 'capturing' || shareStatus === 'uploading' ? (
                      <span className="w-4 h-4 border-2 border-on-surface border-t-transparent rounded-full animate-spin" />
                    ) : shareStatus === 'done' ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Share2 className="w-4 h-4" />
                    )}
                    <span>
                      {shareStatus === 'capturing' ? 'Capturing...' : shareStatus === 'uploading' ? 'Uploading...' : shareStatus === 'done' ? 'Shared!' : shareStatus === 'error' ? 'Failed' : 'Share'}
                    </span>
                  </motion.button>
                  {showShareMenu && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="absolute bottom-full mb-2 right-0 bg-surface-container-lowest border border-outline/20 rounded-lg shadow-lg overflow-hidden min-w-[180px]"
                    >
                      <button
                        onClick={() => handleShare('twitter')}
                        className="w-full px-4 py-3 flex items-center space-x-3 font-mono-sm hover:bg-surface-container-high transition-colors"
                      >
                        <Twitter className="w-4 h-4" />
                        <span>Twitter / X</span>
                      </button>
                      <button
                        onClick={() => handleShare('facebook')}
                        className="w-full px-4 py-3 flex items-center space-x-3 font-mono-sm hover:bg-surface-container-high transition-colors"
                      >
                        <Facebook className="w-4 h-4" />
                        <span>Facebook</span>
                      </button>
                      <button
                        onClick={() => handleShare('copy')}
                        className="w-full px-4 py-3 flex items-center space-x-3 font-mono-sm hover:bg-surface-container-high transition-colors"
                      >
                        <Link className="w-4 h-4" />
                        <span>Copy Link</span>
                      </button>
                    </motion.div>
                  )}
                </div>
                <motion.button
                  onClick={handleReload}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ duration: duration.micro, ease: easing.standard }}
                  className="bg-surface-container-lowest border border-outline/20 px-4 py-2 flex items-center space-x-2 font-mono-sm uppercase tracking-widest rounded-lg transition-colors hover:bg-surface-container-high"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Refresh</span>
                </motion.button>
                <motion.button
                  onClick={toggleFullscreen}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ duration: duration.micro, ease: easing.standard }}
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
                </motion.button>
              </div>
            </div>

            <NoLoopWarning code={sketch.code} />

            {/* In-page Code Viewer with CodeMirror */}
            <AnimatePresence>
              {showCode && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: duration.medium, ease: easing.standard }}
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
              <div className="font-mono leading-relaxed opacity-80 text-justify max-h-[300px] overflow-y-auto">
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
                  Technical Details
                  {totalSymbols > 0 && (
                    <span className="ml-2 font-mono-xs opacity-40">{totalSymbols} symbols</span>
                  )}
                </span>
                <motion.div
                  animate={{ rotate: showTechDetails ? 180 : 0 }}
                  transition={{ duration: duration.compact, ease: easing.standard }}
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
                    transition={{ duration: duration.compact, ease: easing.standard }}
                    className="overflow-hidden"
                  >
                    <div className="pt-4 space-y-6">
                      <div>
                        <span className="font-mono-xs uppercase tracking-widest opacity-40 block">Uses</span>
                        <span className="font-mono-sm">{sketch.technicalDetails.dependencies.join(', ')}</span>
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
                whileTap={{ scale: 0.97 }}
                transition={{ duration: duration.micro, ease: easing.standard }}
                onClick={() => sketch.gistUrl && window.open(sketch.gistUrl, '_blank')}
                className="w-full bg-primary text-on-primary font-mono-sm uppercase tracking-widest py-4 rounded-lg transition-opacity hover:opacity-90 flex items-center justify-center space-x-2"
              >
                <Github size={16} />
                <span>Source</span>
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                transition={{ duration: duration.micro, ease: easing.standard }}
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

      {/* Bottom pagination */}
      <div className="px-base py-8 border-t border-outline/10">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between">
          <button
            onClick={handleBack}
            className="flex items-center space-x-2 font-mono-sm uppercase tracking-widest opacity-60 hover:opacity-100 transition-opacity"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Gallery</span>
          </button>
          {(!!prevId || !!nextId) && (
            <div className="flex space-x-4">
              <motion.button
                onClick={handlePrev}
                disabled={!!!prevId}
                whileHover={!!prevId ? { scale: 1.02 } : {}}
                whileTap={!!prevId ? { scale: 0.97 } : {}}
                transition={{ duration: duration.micro, ease: easing.standard }}
                className={`flex items-center space-x-1 font-mono-xs uppercase tracking-widest transition-opacity ${!!prevId ? 'opacity-60 hover:opacity-100' : 'opacity-20 cursor-not-allowed'}`}
              >
                <ChevronLeft className="w-3 h-3" />
                <span>Prev</span>
              </motion.button>
              <motion.button
                onClick={handleNext}
                disabled={!!!nextId}
                whileHover={!!nextId ? { scale: 1.02 } : {}}
                whileTap={!!nextId ? { scale: 0.97 } : {}}
                transition={{ duration: duration.micro, ease: easing.standard }}
                className={`flex items-center space-x-1 font-mono-xs uppercase tracking-widest transition-opacity ${!!nextId ? 'opacity-60 hover:opacity-100' : 'opacity-20 cursor-not-allowed'}`}
              >
                <span>Next</span>
                <ChevronRight className="w-3 h-3" />
              </motion.button>
            </div>
          )}
        </div>
      </div>

      <Footer theme={theme} setTheme={setTheme} />
    </div>
  );
};
