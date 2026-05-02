'use client';

import React, { useEffect, useRef, useState } from 'react';

interface P5WrapperProps {
  sketch: (p: any) => void;
  className?: string;
  cdnUrls?: string[];
  code?: string;
}

const knownModuleExports: Record<string, any> = {
  'd3-delaunay': ['Delaunay'],
  'd3': ['Delaunay', 'select', 'scaleLinear', 'scaleOrdinal', 'schemeCategory10'],
};

function parseCdnPackagesFromCode(code: string): string[] {
  if (!code) return [];
  
  const lines = code.split('\n');
  const firstLine = lines[0].trim();
  
  const cdnCommentPatterns = [
    /^\/\/\s*cdn:\s*(.+)$/i,
    /^\/\*\s*cdn:\s*(.+?)\s*\*\/$/i,
  ];
  
  for (const pattern of cdnCommentPatterns) {
    const match = firstLine.match(pattern);
    if (match) {
      const packages = match[1].split(',').map(p => p.trim()).filter(Boolean);
      return packages;
    }
  }
  
  return [];
}

function packageToCdnUrl(pkg: string): string | null {
  const jsdelivr = `https://cdn.jsdelivr.net/npm/${pkg}`;
  const unpkg = `https://unpkg.com/${pkg}`;
  
  const knownPackages: Record<string, string> = {
    'p5.js': 'https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.9.0/p5.min.js',
    'p5': 'https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.9.0/p5.min.js',
    'd3': 'https://cdn.jsdelivr.net/npm/d3@7',
    'd3-delaunay': 'https://cdn.jsdelivr.net/npm/d3-delaunay@6',
    'lodash': 'https://cdn.jsdelivr.net/npm/lodash@4.17.21/lodash.min.js',
    'jquery': 'https://cdn.jsdelivr.net/npm/jquery@3.7.1/dist/jquery.min.js',
  };
  
  if (knownPackages[pkg]) {
    return knownPackages[pkg];
  }
  
  if (pkg.includes('/')) {
    return jsdelivr;
  }
  
  return unpkg;
}

export const P5Wrapper: React.FC<P5WrapperProps> = ({ sketch, className, cdnUrls = [], code }) => {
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
      
      const codePackages = code ? parseCdnPackagesFromCode(code) : [];
      const codeCdnUrls = codePackages
        .map(pkg => packageToCdnUrl(pkg))
        .filter((url): url is string => url !== null);
      
      const allCdnUrls = [...new Set([...externalUrls, ...codeCdnUrls, ...defaultCdnUrls])];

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