'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { SketchDetail } from '@/src/components/SketchDetail';
import { getSketches } from '@/src/data/sketches';
import { SketchMetadata } from '@/src/types';

export default function SketchPage() {
  const params = useParams();
  const router = useRouter();
  const [sketch, setSketch] = useState<SketchMetadata | null>(null);
  const [loading, setLoading] = useState(true);

  const id = params.id as string;

  useEffect(() => {
    async function loadSketch() {
      setLoading(true);
      try {
        const allSketches = await getSketches();
        const found = allSketches.find(s => s.id === id);
        setSketch(found || null);
      } catch (e) {
        console.error('Failed to load sketch:', e);
      } finally {
        setLoading(false);
      }
    }
    loadSketch();
  }, [id]);

  const handleBack = () => {
    router.push('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <span className="font-mono text-xs opacity-40 uppercase tracking-widest animate-pulse">Loading sketch...</span>
      </div>
    );
  }

  if (!sketch) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-surface space-y-4">
        <span className="font-mono text-xs opacity-40 uppercase tracking-widest">Sketch not found</span>
        <button
          onClick={() => router.push('/')}
          className="font-mono-sm uppercase tracking-widest px-6 py-3 bg-primary text-on-primary transition-opacity hover:opacity-90"
        >
          Back to Gallery
        </button>
      </div>
    );
  }

  return <SketchDetail sketch={sketch} onBack={handleBack} />;
}
