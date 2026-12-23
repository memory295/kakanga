'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface ProjectImageGalleryProps {
  images: string[];
  title: string;
}

export default function ProjectImageGallery({ images, title }: ProjectImageGalleryProps) {
  const safeImages = images.filter(Boolean);
  const [index, setIndex] = useState(0);
  const current = Math.min(index, Math.max(0, safeImages.length - 1));

  if (safeImages.length === 0) return null;

  const go = (dir: number) => setIndex((i) => (i + dir + safeImages.length) % safeImages.length);
  const thumbs = safeImages.map((image, i) => ({ image, i })).filter((t) => t.i !== current);

  return (
    <div className="space-y-3">
      <div className="relative aspect-video overflow-hidden rounded-lg bg-gray-100 shadow-lg">
        <img
          src={safeImages[current]}
          alt={`${title} - Image ${current + 1}`}
          className="h-full w-full object-cover"
        />
        {safeImages.length > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous image" className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white shadow hover:bg-black/70">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Next image" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white shadow hover:bg-black/70">
              <ChevronRight className="h-5 w-5" />
            </button>
            <div className="absolute bottom-3 right-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium text-white">
              {current + 1} / {safeImages.length}
            </div>
          </>
        )}
      </div>

      {thumbs.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
          {thumbs.map(({ image, i }) => (
            <button
              key={`${image}-${i}`}
              type="button"
              onClick={() => setIndex(i)}
              className="aspect-video overflow-hidden rounded-md border-2 border-gray-200 opacity-90 transition-all hover:border-gray-400 hover:opacity-100"
            >
              <img src={image} alt={`View image ${i + 1}`} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
