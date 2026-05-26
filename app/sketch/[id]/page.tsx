'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { SketchDetail } from '@/src/SketchDetail';
import { getSketches } from '@/src/data/sketches';
import { SketchMetadata } from '@/src/types';

export default function SketchPage() {
  const params = useParams();
  const router = useRouter();
  const [sketch, setSketch] = useState<SketchMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [allSketches, setAllSketches] = useState<SketchMetadata[]>([]);

  const id = params.id as string;

  useEffect(() => {
    async function loadSketch() {
      setLoading(true);
      try {
        const all = await getSketches();
        setAllSketches(all);
        const found = all.find(s => s.id === id);
        setSketch(found || null);
      } catch (e) {
        console.error('Failed to load sketch:', e);
      } finally {
        setLoading(false);
      }
    }
    loadSketch();
  }, [id]);

  const handleBack = useCallback(() => {
    router.push('/');
  }, [router]);

  const handlePrev = useCallback(() => {
    const idx = allSketches.findIndex(s => s.id === id);
    if (idx > 0) router.push(`/sketch/${allSketches[idx - 1].id}`);
  }, [allSketches, id, router]);

  const handleNext = useCallback(() => {
    const idx = allSketches.findIndex(s => s.id === id);
    if (idx < allSketches.length - 1) router.push(`/sketch/${allSketches[idx + 1].id}`);
  }, [allSketches, id, router]);

  const currentIndex = allSketches.findIndex(s => s.id === id);
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < allSketches.length - 1;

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
          Back
        </button>
      </div>
    );
  }

  return (
    <SketchDetail
      sketch={sketch}
      onBack={handleBack}
      onPrev={hasPrev ? handlePrev : undefined}
      onNext={hasNext ? handleNext : undefined}
      hasPrev={hasPrev}
      hasNext={hasNext}
    />
  );
}
