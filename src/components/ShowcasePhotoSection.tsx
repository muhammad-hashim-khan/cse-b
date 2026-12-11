import React, { useState } from 'react';

const STORAGE_KEY = 'apex_showcase_fullpage_image';

interface ShowcasePhotoSectionProps {
  defaultImageSrc?: string;
}

export const ShowcasePhotoSection: React.FC<ShowcasePhotoSectionProps> = ({
  defaultImageSrc = '',
}) => {
  const [imageSrc] = useState<string>(() => {
    if (defaultImageSrc) return defaultImageSrc;
    try {
      return localStorage.getItem(STORAGE_KEY) || '/assets/aistudio/CSE-B_20261211_000901_0000_37eb3d2b.jpg';
    } catch {
      return '/assets/aistudio/CSE-B_20261211_000901_0000_37eb3d2b.jpg';
    }
  });

  return (
    <section
      id="showcase-photo"
      aria-label="Full-Page Featured Image Showcase"
      className="relative w-full min-h-[100dvh] h-[100dvh] overflow-hidden bg-transparent flex items-center justify-center p-4 sm:p-12 m-0"
    >
      {/* Left-side even larger horizontal text */}
      <div className="absolute left-6 sm:left-12 lg:left-20 top-1/2 -translate-y-1/2 z-20 pointer-events-none hidden lg:flex flex-col items-start gap-2 max-w-[340px]">
        <span className="font-mono-tabular text-xs sm:text-sm uppercase tracking-[0.32em] text-[#e0b536]">
          PRESENTATION
        </span>
        <h3 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight text-[#fbefef] leading-[1.05] drop-shadow-[0_2px_20px_rgba(0,0,0,0.95)]">
          FROM THE STUDENTS OF III YEAR
        </h3>
        <span className="h-[2px] w-24 bg-[#e0b536]/80 mt-3" aria-hidden="true" />
      </div>

      {/* Right-side even larger horizontal text */}
      <div className="absolute right-6 sm:right-12 lg:right-20 top-1/2 -translate-y-1/2 z-20 pointer-events-none hidden lg:flex flex-col items-end gap-2 max-w-[360px] text-right">
        <span className="font-mono-tabular text-xs sm:text-sm uppercase tracking-[0.32em] text-[#e0b536]">
          CLASS OF
        </span>
        <h3 className="font-display text-4xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight text-[#e0b536] leading-[1.05] drop-shadow-[0_2px_20px_rgba(0,0,0,0.95)]">
          CSE-B 2026
        </h3>
        <span className="h-[2px] w-24 bg-[#e0b536]/80 mt-3 ml-auto" aria-hidden="true" />
      </div>

      {/* Mobile top banner */}
      <div className="absolute top-4 inset-x-0 z-20 pointer-events-none lg:hidden text-center px-4">
        <span className="font-display text-sm font-bold uppercase tracking-[0.18em] text-[#fbefef] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
          From the Students of III Year CSE-B · 2026
        </span>
      </div>

      {imageSrc && (
        <img
          src={imageSrc}
          alt="CSE-B Batch Class of 2026 Featured Showcase"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-contain bg-transparent py-12 px-4 lg:px-96"
        />
      )}
    </section>
  );
};
