'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface ImageGalleryProps {
  images: string[];
  title: string;
}

export default function ImageGallery({ images, title }: ImageGalleryProps) {
  const safeImages = images.filter(Boolean);
  const [index, setIndex] = useState(0);
  const current = Math.min(index, Math.max(0, safeImages.length - 1));

  if (safeImages.length === 0) return null;

  const go = (dir: number) => setIndex((i) => (i + dir + safeImages.length) % safeImages.length);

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
            <button type="button" onClick={() => go(-1)} aria-label="Previous image" className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/45 p-2 text-white hover:bg-black/65">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Next image" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/45 p-2 text-white hover:bg-black/65">
              <ChevronRight className="h-5 w-5" />
            </button>
            <div className="absolute bottom-3 right-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium text-white">
              {current + 1} / {safeImages.length}
            </div>
          </>
        )}
      </div>

      {safeImages.length > 1 && (
        <div className={`grid gap-2 ${safeImages.length === 2 ? 'grid-cols-2' : safeImages.length === 3 ? 'grid-cols-3' : 'grid-cols-4'}`}>
          {safeImages.map((image, i) => (
            <button
              key={`${image}-${i}`}
              type="button"
              onClick={() => setIndex(i)}
              className={`aspect-video overflow-hidden rounded-md border-2 transition-all ${i === current ? 'border-primary ring-1 ring-primary' : 'border-gray-200 hover:border-gray-300 opacity-80 hover:opacity-100'}`}
            >
              <img src={image} alt={`Thumbnail ${i + 1}`} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
