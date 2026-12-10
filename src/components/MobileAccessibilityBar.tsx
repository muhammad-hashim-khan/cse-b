import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Accessibility,
  ArrowUp,
  Contrast,
  Eye,
  Navigation,
  Type,
  X,
} from 'lucide-react';

const TEXT_SCALES = [
  { label: '100%', title: 'Standard text size', px: '16px' },
  { label: '115%', title: 'Large text size', px: '18.4px' },
  { label: '130%', title: 'Extra large text size', px: '20.8px' },
] as const;

export const MobileAccessibilityBar: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [textScaleIdx, setTextScaleIdx] = useState(0);
  const [highContrast, setHighContrast] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [pulseTarget, setPulseTarget] = useState<string | null>(null);

  const triggerPulse = (key: string) => {
    setPulseTarget(null);
    window.requestAnimationFrame(() => setPulseTarget(key));
  };

  useEffect(() => {
    const html = document.documentElement;
    html.style.fontSize = TEXT_SCALES[textScaleIdx].px;
    return () => {
      html.style.fontSize = '';
    };
  }, [textScaleIdx]);

  const toggleHighContrast = () => {
    triggerPulse('contrast');
    setHighContrast((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('high-contrast', next);
      setAnnouncement(next ? 'High contrast mode enabled' : 'High contrast mode disabled');
      return next;
    });
  };

  const toggleReduceMotion = () => {
    triggerPulse('motion');
    setReducedMotion((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('reduce-motion', next);
      setAnnouncement(next ? 'Reduced motion enabled' : 'Standard motion enabled');
      return next;
    });
  };

  const jumpToSection = (targetId: string, label: string) => {
    triggerPulse(`jump-${targetId}`);
    setOpen(false);
    if (targetId === 'top') {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
      setAnnouncement('Scrolled to top of page');
      return;
    }
    const el = document.getElementById(targetId);
    if (el) {
      el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      setAnnouncement(`Navigated to ${label}`);
    }
  };

  return (
    <div className="lg:hidden fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2">
      {/* Live region for screen reader announcements */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-a11y-panel"
            role="dialog"
            aria-label="Mobile Screen Accessibility Controls"
            initial={{ opacity: 0, scale: 0.88, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 10 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="origin-bottom-right w-[min(calc(100vw-2rem),340px)] rounded-2xl bg-[#0e100f]/95 backdrop-blur-2xl border border-[#e5c158]/35 p-4 shadow-[0_18px_50px_rgba(0,0,0,0.85)] text-[#F1EDE4]"
          >
            <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-[#e5c158]" aria-hidden="true" />
                <span className="font-display text-sm font-bold tracking-tight text-white">
                  Screen Accessibility
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close screen accessibility menu"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/15 active:scale-95 text-[#F1EDE4] focus-visible:outline-2 focus-visible:outline-[#e5c158] transition-transform cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Text Scale Controls */}
            <div className="mb-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-mono-tabular uppercase tracking-wider text-[#C4C0B6] mb-2">
                <Type className="w-3.5 h-3.5 text-[#38bdf8]" aria-hidden="true" />
                <span>Text Size</span>
              </div>
              <div className="grid grid-cols-3 gap-2" role="group" aria-label="Text size scale">
                {TEXT_SCALES.map((scale, idx) => {
                  const active = textScaleIdx === idx;
                  const pulseKey = `scale-${scale.label}`;
                  return (
                    <button
                      key={scale.label}
                      type="button"
                      aria-pressed={active}
                      aria-label={scale.title}
                      onClick={() => {
                        setTextScaleIdx(idx);
                        setAnnouncement(`Text size set to ${scale.label}`);
                        triggerPulse(pulseKey);
                      }}
                      className={`min-h-[44px] rounded-lg text-xs font-mono-tabular font-semibold border transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-[#e5c158] cursor-pointer ${
                        pulseTarget === pulseKey ? 'ux-confirm-pulse' : ''
                      } ${
                        active
                          ? 'bg-[#e5c158] text-[#0e100f] border-[#e5c158]'
                          : 'bg-white/5 text-[#F1EDE4] border-white/15 hover:bg-white/10'
                      }`}
                    >
                      {scale.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Display Toggles */}
            <div className="grid grid-cols-2 gap-2 mb-3.5">
              <button
                type="button"
                aria-pressed={highContrast}
                onClick={toggleHighContrast}
                className={`min-h-[44px] px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 border transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-[#e5c158] cursor-pointer ${
                  pulseTarget === 'contrast' ? 'ux-confirm-pulse' : ''
                } ${
                  highContrast
                    ? 'bg-[#e5c158]/20 text-[#e5c158] border-[#e5c158]'
                    : 'bg-white/5 text-[#F1EDE4] border-white/15 hover:bg-white/10'
                }`}
              >
                <Contrast className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>High Contrast</span>
              </button>

              <button
                type="button"
                aria-pressed={reducedMotion}
                onClick={toggleReduceMotion}
                className={`min-h-[44px] px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 border transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-[#e5c158] cursor-pointer ${
                  pulseTarget === 'motion' ? 'ux-confirm-pulse' : ''
                } ${
                  reducedMotion
                    ? 'bg-[#38bdf8]/20 text-[#38bdf8] border-[#38bdf8]'
                    : 'bg-white/5 text-[#F1EDE4] border-white/15 hover:bg-white/10'
                }`}
              >
                <span>Reduce Motion</span>
              </button>
            </div>

            {/* Quick Section Landmarks */}
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-mono-tabular uppercase tracking-wider text-[#C4C0B6] mb-2">
                <Navigation className="w-3.5 h-3.5 text-[#e5c158]" aria-hidden="true" />
                <span>Quick Jump</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => jumpToSection('top', 'Hero section')}
                  className="min-h-[44px] px-2.5 rounded-lg bg-white/5 hover:bg-white/12 active:scale-95 border border-white/12 text-xs text-left text-[#F1EDE4] flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-[#e5c158] transition-transform cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5 text-[#e5c158] shrink-0" aria-hidden="true" />
                  <span>Top</span>
                </button>
                <button
                  type="button"
                  onClick={() => jumpToSection('college-header', 'Institution and Class Tutors')}
                  className="min-h-[44px] px-2.5 rounded-lg bg-white/5 hover:bg-white/12 active:scale-95 border border-white/12 text-xs text-left text-[#F1EDE4] truncate focus-visible:outline-2 focus-visible:outline-[#e5c158] transition-transform cursor-pointer"
                >
                  Institution
                </button>
                <button
                  type="button"
                  onClick={() => jumpToSection('projects', 'Project Showcase')}
                  className="min-h-[44px] px-2.5 rounded-lg bg-white/5 hover:bg-white/12 active:scale-95 border border-white/12 text-xs text-left text-[#F1EDE4] truncate focus-visible:outline-2 focus-visible:outline-[#e5c158] transition-transform cursor-pointer"
                >
                  Projects
                </button>
                <button
                  type="button"
                  onClick={() => jumpToSection('showcase-photo', 'Featured Image')}
                  className="min-h-[44px] px-2.5 rounded-lg bg-white/5 hover:bg-white/12 active:scale-95 border border-white/12 text-xs text-left text-[#F1EDE4] truncate focus-visible:outline-2 focus-visible:outline-[#e5c158] transition-transform cursor-pointer"
                >
                  Gallery
                </button>
                <button
                  type="button"
                  onClick={() => jumpToSection('thank-you', 'Thank You')}
                  className="col-span-2 min-h-[44px] px-2.5 rounded-lg bg-white/5 hover:bg-white/12 active:scale-95 border border-white/12 text-xs text-left text-[#F1EDE4] truncate focus-visible:outline-2 focus-visible:outline-[#e5c158] transition-transform cursor-pointer"
                >
                  Thank You
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Mobile-Only Accessibility Button with Blurred Icon Cross-Fade */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="mobile-a11y-panel"
        aria-label={
          open
            ? 'Close mobile screen accessibility menu'
            : 'Open mobile screen accessibility menu'
        }
        className="min-w-[48px] min-h-[48px] px-3.5 rounded-full bg-[#141716]/92 backdrop-blur-xl border border-[#e5c158]/55 text-[#e5c158] shadow-[0_8px_28px_rgba(0,0,0,0.65)] flex items-center justify-center gap-2 hover:bg-[#e5c158] hover:text-[#0e100f] active:scale-95 transition-all focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
      >
        <AnimatePresence mode="wait" initial={false}>
          {open ? (
            <motion.span
              key="a11y-close"
              initial={{ opacity: 0, scale: 0.78, filter: 'blur(4px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.78, filter: 'blur(4px)' }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center justify-center"
            >
              <X className="w-5 h-5 shrink-0" aria-hidden="true" />
            </motion.span>
          ) : (
            <motion.span
              key="a11y-open"
              initial={{ opacity: 0, scale: 0.78, filter: 'blur(4px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.78, filter: 'blur(4px)' }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center justify-center"
            >
              <Accessibility className="w-5 h-5 shrink-0" aria-hidden="true" />
            </motion.span>
          )}
        </AnimatePresence>
        <span className="text-[11px] font-mono-tabular uppercase tracking-wider font-semibold">
          Access
        </span>
      </button>
    </div>
  );
};
