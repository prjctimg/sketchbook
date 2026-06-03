'use client';

import React, { useEffect, useRef, useState } from 'react';

const LATEST_LEGACY = '1.11.3';

function getCdnUrl(version: string): string {
  return `https://cdn.jsdelivr.net/npm/p5@${version}/lib/p5.min.js`;
}

interface LegacyP5CanvasProps {
  sketch: (p: any) => void;
  version: string;
  className?: string;
}

function loadP5Script(version: string, onLoaded: () => void, onError: () => void): () => void {
  const url = getCdnUrl(version);
  const existing = document.querySelector<HTMLScriptElement>(`script[data-p5-legacy="${version}"]`);

  if (existing && existing.dataset.loaded === 'true') {
    onLoaded();
    return () => {};
  }

  if (existing) {
    const loadHandler = () => {
      existing.dataset.loaded = 'true';
      onLoaded();
    };
    const errorHandler = () => onError();
    existing.addEventListener('load', loadHandler, { once: true });
    existing.addEventListener('error', errorHandler, { once: true });
    return () => {
      existing.removeEventListener('load', loadHandler);
      existing.removeEventListener('error', errorHandler);
    };
  }

  const script = document.createElement('script');
  script.src = url;
  script.async = true;
  script.dataset.p5Legacy = version;
  const loadHandler = () => {
    script.dataset.loaded = 'true';
    onLoaded();
  };
  const errorHandler = () => onError();
  script.onload = loadHandler;
  script.onerror = errorHandler;
  document.head.appendChild(script);

  return () => {
    script.onload = null;
    script.onerror = null;
  };
}

function instantiateP5(sketch: (p: any) => void, container: HTMLDivElement): any {
  const p5 = (window as any).p5;
  if (!p5) throw new Error('p5 not loaded');
  p5.disableFriendlyErrors = true;
  return new p5((p: any) => { sketch(p); }, container);
}

export const LegacyP5Canvas: React.FC<LegacyP5CanvasProps> = ({ sketch, version, className }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const p5Ref = useRef<any>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadedVersion, setLoadedVersion] = useState<string | null>(null);
  const sketchRef = useRef(sketch);
  sketchRef.current = sketch;

  useEffect(() => {
    let cancelled = false;

    p5Ref.current?.remove();
    p5Ref.current = null;
    setStatus('loading');
    setLoadedVersion(null);

    function attemptLoad(v: string) {
      if (cancelled) return;
      const cleanup = loadP5Script(
        v,
        () => {
          if (cancelled) return;
          const el = containerRef.current;
          if (!el) { setStatus('error'); return; }
          try {
            const instance = instantiateP5((p: any) => sketchRef.current(p), el);
            p5Ref.current = instance;
            setLoadedVersion(v);
            setStatus('ready');
          } catch {
            setStatus('error');
          }
        },
        () => {
          if (cancelled) return;
          if (v === LATEST_LEGACY) {
            setStatus('error');
          } else {
            console.warn(`[skchbk] Failed to load p5@${v}, falling back to p5@${LATEST_LEGACY}`);
            attemptLoad(LATEST_LEGACY);
          }
        }
      );
      return cleanup;
    }

    const cleanup = attemptLoad(version);

    return () => {
      cancelled = true;
      if (p5Ref.current) {
        p5Ref.current.remove();
        p5Ref.current = null;
      }
      cleanup?.();
    };
  }, [version]);

  return (
    <div
      ref={containerRef}
      className={className}
      data-legacy-p5={loadedVersion ?? version}
    >
      {status === 'loading' && (
        <div className="w-full h-full sketch-placeholder-bg animate-pulse" />
      )}
      {status === 'error' && (
        <div className="w-full h-full flex items-center justify-center bg-surface-container-highest text-on-surface/60 font-mono-sm">
          Failed to load p5@{version}
        </div>
      )}
    </div>
  );
};
