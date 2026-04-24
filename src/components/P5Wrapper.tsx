'use client';

import React, { useEffect, useRef, useState } from 'react';

interface P5WrapperProps {
  sketch: (p: any) => void;
  className?: string;
  cdnUrls?: string[];
}

export const P5Wrapper: React.FC<P5WrapperProps> = ({ sketch, className, cdnUrls = [] }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const p5InstanceRef = useRef<any>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const loadExternalScripts = async () => {
      const defaultCdnUrls = [
        'https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.9.0/p5.min.js'
      ];
      
      const allCdnUrls = [...defaultCdnUrls, ...cdnUrls.filter(
        url => !url.includes('p5.js') && !url.includes('p5.min.js')
      )];

      for (const url of allCdnUrls) {
        if (!document.querySelector(`script[src="${url}"]`)) {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement('script');
            script.src = url;
            script.async = true;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error(`Failed to load ${url}`));
            document.head.appendChild(script);
          });
        }
      }
      
      setLoaded(true);
    };

    loadExternalScripts();
  }, [cdnUrls]);

  useEffect(() => {
    if (!loaded) return;

    const initP5 = async () => {
      const p5 = (await import('p5')).default;
      if (containerRef.current) {
        if (p5InstanceRef.current) {
          p5InstanceRef.current.remove();
        }
        p5InstanceRef.current = new p5(sketch, containerRef.current);
      }
    };

    initP5();

    return () => {
      if (p5InstanceRef.current) {
        p5InstanceRef.current.remove();
      }
    };
  }, [sketch, loaded]);

  return <div ref={containerRef} className={className} />;
};