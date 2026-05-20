'use client';

import React, { useEffect, useRef, useState } from 'react';
import { NextReactP5Wrapper } from '@p5-wrapper/next';

interface P5WrapperProps {
  sketch?: (p: any) => void;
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
  
  const packages: string[] = [];
  const lines = code.split('\n');
  
  const npmCommentPatterns = [
    /^\/\/\s*npm:\s*(.+)$/i,
    /^\/\*\s*npm:\s*(.+?)\s*\*\/$/i,
  ];
  
  for (const line of lines) {
    const trimmed = line.trim();
    for (const pattern of npmCommentPatterns) {
      const match = trimmed.match(pattern);
      if (match) {
        const pkgs = match[1].split(',').map(p => p.trim()).filter(Boolean);
        packages.push(...pkgs);
      }
    }
  }
  
  return [...new Set(packages)];
}

function packageToCdnUrl(pkg: string): string | null {
  const jsdelivr = `https://cdn.jsdelivr.net/npm/${pkg}`;
  const unpkg = `https://unpkg.com/${pkg}`;
  
  const knownPackages: Record<string, string> = {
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
  const [scriptsLoaded, setScriptsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    let cancelled = false;

    const loadExternalScripts = async () => {
      const externalUrls = cdnUrls.filter(
        url => !url.includes('p5.js') && !url.includes('p5.min.js')
      );
      
      const codePackages = code ? parseCdnPackagesFromCode(code) : [];
      const codeCdnUrls = codePackages
        .map(pkg => packageToCdnUrl(pkg))
        .filter((url): url is string => url !== null);
      
      const allCdnUrls = [...new Set([...externalUrls, ...codeCdnUrls])];

      for (const url of allCdnUrls) {
        if (cancelled) return;
        
        if (!document.querySelector(`script[src="${url}"]`)) {
          try {
            await new Promise<void>((resolve, reject) => {
              const script = document.createElement('script');
              script.src = url;
              script.async = false;
              script.onload = () => resolve();
              script.onerror = () => reject(new Error(`Failed to load ${url}`));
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
                if (!(window as any).d3 && moduleName === 'd3-delaunay') {
                  (window as any).d3 = moduleObj;
                }
              }
            }
          } catch (e) {
            console.warn(`Script load warning for ${url}:`, e);
          }
        }
      }
      
      if (!cancelled) {
        setScriptsLoaded(true);
      }
    };

    loadExternalScripts().catch((e: unknown) => {
      if (!cancelled) {
        console.error('Failed to load scripts:', e);
        setError(e instanceof Error ? e.message : String(e));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [cdnUrls, code]);

  if (error) {
    return (
      <div className={className}>
        <div className="w-full h-full flex items-center justify-center bg-surface-container-low text-on-surface-variant font-mono text-sm p-4">
          <span className="opacity-60">LOAD_ERROR: {error}</span>
        </div>
      </div>
    );
  }

  if (!scriptsLoaded || !sketch) {
    return <div className={className} />;
  }

  return (
    <div className={className}>
      <NextReactP5Wrapper sketch={sketch} />
    </div>
  );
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
