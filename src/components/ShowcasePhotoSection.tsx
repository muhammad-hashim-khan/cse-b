import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, RotateCcw, Upload } from 'lucide-react';
import { LineByLineReveal } from './ScrollMotionPrimitives';

const STORAGE_KEY = 'apex_showcase_fullpage_image';

interface ShowcasePhotoSectionProps {
  defaultImageSrc?: string;
}

export const ShowcasePhotoSection: React.FC<ShowcasePhotoSectionProps> = ({
  defaultImageSrc = '',
}) => {
  const [imageSrc, setImageSrc] = useState<string>(() => {
    if (defaultImageSrc) return defaultImageSrc;
    try {
      return localStorage.getItem(STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [imageName, setImageName] = useState<string>('');
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Please choose an image file (PNG, JPG, WebP, or SVG).');
      return;
    }

    setErrorMessage('');
    setImageName(file.name);

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      setImageSrc(result);
      try {
        // Persist reasonably sized images across reloads without overflowing localStorage
        if (result.length < 3_000_000) {
          localStorage.setItem(STORAGE_KEY, result);
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
      } catch {
        // Ignore storage quota errors; image remains active in session memory
      }
    };
    reader.onerror = () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
      const fallbackUrl = URL.createObjectURL(file);
      objectUrlRef.current = fallbackUrl;
      setImageSrc(fallbackUrl);
    };
    reader.readAsDataURL(file);
  };

  const handleReset = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setImageSrc('');
    setImageName('');
    setErrorMessage('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  return (
    <section
      id="showcase-photo"
      aria-label="Full-Page Featured Image Placeholder"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative w-full min-h-[100dvh] h-[100dvh] overflow-hidden bg-[#0e100f] border-y border-[#F1EDE4]/12 flex items-center justify-center"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        aria-label="Select full-page showcase image"
        onChange={(e) => handleFile(e.target.files?.[0])}
        className="sr-only"
      />

      {imageSrc ? (
        <>
          <img
            src={imageSrc}
            alt={imageName ? `Featured showcase: ${imageName}` : 'Featured showcase visual'}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />

          {/* Contrast scrim for top/bottom edge legibility */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0e100f]/80 via-transparent to-[#0e100f]/45"
          />

          <div className="relative z-10 mt-auto w-full max-w-[1400px] mx-auto px-4 sm:px-10 lg:px-14 pb-8 sm:pb-12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="font-mono-tabular text-[11px] uppercase tracking-[0.22em] text-[#e0b536] mb-1">
                CSE-B · Featured Visual
              </p>
              <p className="text-sm sm:text-base text-[#F1EDE4] truncate max-w-md">
                {imageName || 'Full-Page Showcase Frame'}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0e100f]/80 hover:bg-[#18272F] border border-[#F1EDE4]/25 text-xs font-mono-tabular uppercase tracking-wider text-[#F1EDE4] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Upload className="w-4 h-4 text-[#e0b536]" aria-hidden="true" />
                <span>Replace Image</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0e100f]/80 hover:bg-[#18272F] border border-[#F1EDE4]/25 text-xs font-mono-tabular uppercase tracking-wider text-[#C4C0B6] hover:text-[#F1EDE4] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </>
      ) : (
        <div
          className={`relative w-full h-full flex flex-col items-center justify-center px-6 sm:px-12 py-20 transition-colors duration-200 ${
            isDragging ? 'bg-[#18272F]/90' : 'bg-[#0e100f]/85'
          }`}
        >
          {/* Full-bleed architectural registration grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(241, 237, 228, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(241, 237, 228, 0.08) 1px, transparent 1px)',
              backgroundSize: '72px 72px',
            }}
          />

          {/* Full-viewport inset framing border and corner brackets */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-4 sm:inset-8 lg:inset-12 border transition-colors ${
              isDragging ? 'border-[#e0b536]' : 'border-dashed border-[#F1EDE4]/25'
            }`}
          >
            <span className="absolute -top-px -left-px w-6 h-6 border-t-2 border-l-2 border-[#e0b536]" />
            <span className="absolute -top-px -right-px w-6 h-6 border-t-2 border-r-2 border-[#e0b536]" />
            <span className="absolute -bottom-px -left-px w-6 h-6 border-b-2 border-l-2 border-[#e0b536]" />
            <span className="absolute -bottom-px -right-px w-6 h-6 border-b-2 border-r-2 border-[#e0b536]" />
          </div>

          {/* Center Placeholder Content */}
          <div className="relative z-10 max-w-xl mx-auto text-center flex flex-col items-center">
            <div className="layer-meta w-16 h-16 rounded-2xl border border-[#e0b536]/40 bg-[#141716]/90 flex items-center justify-center mb-6">
              <ImagePlus className="w-7 h-7 text-[#e0b536]" aria-hidden="true" />
            </div>

            <p className="layer-tag font-mono-tabular text-xs uppercase tracking-[0.26em] text-[#e0b536] mb-3">
              Full-Page Visual Slot
            </p>

            <LineByLineReveal
              as="h2"
              lines={['Image Placeholder']}
              accentWord="Placeholder"
              accentColor="#e0b536"
              className="font-display text-[clamp(2rem,4.5vw,3.75rem)] font-bold tracking-[-0.03em] leading-[1.08]"
            />

            <p className="layer-body mt-4 text-sm sm:text-base text-[#C4C0B6] max-w-md leading-relaxed">
              Dedicated full-viewport image canvas for a batch portrait, convocation banner, or featured showcase photograph.
            </p>

            <div className="layer-meta mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-[#94a3b8] font-mono-tabular">
              <span>Full-Screen 100dvh</span>
              <span aria-hidden="true">·</span>
              <span>Edge-to-Edge Cover</span>
              <span aria-hidden="true">·</span>
              <span>Drag & Drop Supported</span>
            </div>

            <div className="layer-meta mt-8">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] px-6 py-3 rounded-lg bg-[#e0b536] hover:bg-[#ecc54f] text-[#0e100f] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>Select Image</span>
              </button>
            </div>

            {errorMessage && (
              <p role="alert" className="mt-4 text-xs text-[#E05336]">
                {errorMessage}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
