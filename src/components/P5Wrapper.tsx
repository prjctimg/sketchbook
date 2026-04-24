'use client';

import React, { useEffect, useRef, useState } from 'react';

interface P5WrapperProps {
  sketch: (p: any) => void;
  className?: string;
  cdnUrls?: string[];
}

const knownModuleExports: Record<string, any> = {
  'd3-delaunay': ['Delaunay'],
  'd3': ['Delaunay', 'select', 'scaleLinear', 'scaleOrdinal', 'schemeCategory10'],
};

export const P5Wrapper: React.FC<P5WrapperProps> = ({ sketch, className, cdnUrls = [] }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const p5InstanceRef = useRef<any>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    const loadExternalScripts = async () => {
      const defaultCdnUrls = [
        'https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.9.0/p5.min.js'
      ];
      
      const externalUrls = cdnUrls.filter(
        url => !url.includes('p5.js') && !url.includes('p5.min.js')
      );
      
      const allCdnUrls = [...externalUrls, ...defaultCdnUrls];

      const loadedModules: Record<string, any> = {};

      for (const url of allCdnUrls) {
        if (!document.querySelector(`script[src="${url}"]`)) {
          try {
            await new Promise<void>((resolve, reject) => {
              const script = document.createElement('script');
              script.src = url;
              script.async = false;
              script.onload = () => resolve();
              script.onerror = (e) => reject(new Error(`Failed to load ${url}`));
              document.head.appendChild(script);
            });

            const moduleName = extractModuleName(url);
            if (moduleName && knownModuleExports[moduleName]) {
              const exports = knownModuleExports[moduleName];
              const moduleObj: Record<string, any> = {};
              for (const exp of exports) {
                if ((window as any)[exp]) {
                  moduleObj[exp] = (window as any)[exp];
                }
              }
              if (Object.keys(moduleObj).length > 0) {
                loadedModules[moduleName] = moduleObj;
                if (!(window as any).d3 && moduleName === 'd3-delaunay') {
                  (window as any).d3 = moduleObj;
                }
              }
            }
          } catch (e) {
            console.warn(`Script load warning for ${url}:`, e);
          }
        } else {
          const moduleName = extractModuleName(url);
          if (moduleName && knownModuleExports[moduleName]) {
            const exports = knownModuleExports[moduleName];
            const moduleObj: Record<string, any> = {};
            for (const exp of exports) {
              if ((window as any)[exp]) {
                moduleObj[exp] = (window as any)[exp];
              }
            }
            if (Object.keys(moduleObj).length > 0) {
              loadedModules[moduleName] = moduleObj;
              if (!(window as any).d3 && moduleName === 'd3-delaunay') {
                (window as any).d3 = moduleObj;
              }
            }
          }
        }
      }
      
      setLoaded(true);
    };

    loadExternalScripts().catch((e: unknown) => {
      console.error('Failed to load scripts:', e);
      setError(e instanceof Error ? e.message : String(e));
    });
  }, [cdnUrls]);

  useEffect(() => {
    if (!loaded) return;

    const initP5 = async () => {
      try {
        const p5 = (await import('p5')).default;
        if (containerRef.current) {
          if (p5InstanceRef.current) {
            p5InstanceRef.current.remove();
          }
          p5InstanceRef.current = new p5(sketch, containerRef.current);
        }
      } catch (e: unknown) {
        console.error('Failed to initialize p5:', e);
        setError(e instanceof Error ? e.message : String(e));
      }
    };

    initP5();

    return () => {
      if (p5InstanceRef.current) {
        p5InstanceRef.current.remove();
      }
    };
  }, [sketch, loaded]);

  if (error) {
    return (
      <div className={className}>
        <div className="w-full h-full flex items-center justify-center bg-surface-container-low text-on-surface-variant font-mono text-sm p-4">
          <span className="opacity-60">LOAD_ERROR: {error}</span>
        </div>
      </div>
    );
  }

  return <div ref={containerRef} className={className} />;
};

function extractModuleName(url: string): string | null {
  const patterns = [
    /cdn\.jsdelivr\.net\/npm\/([@a-z0-9-]+)/i,
    /unpkg\.com\/([@a-z0-9-]+)/i,
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      return match[1];
    }
  }
  
  if (url.includes('d3-delaunay')) return 'd3-delaunay';
  if (url.includes('d3.')) return 'd3';
  
  return null;
}