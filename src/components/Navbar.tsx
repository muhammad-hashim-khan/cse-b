import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';

interface NavbarProps {
  onOpenRsvp?: () => void;
  onOpenFeature?: (featureKey: string) => void;
  onReplayCurtain?: () => void;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onReplayCurtain,
  soundEnabled = true,
  onToggleSound,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled ? 'py-3 sm:py-4 surface-concrete' : 'py-4 sm:py-6 bg-transparent'
      }`}
    >
      {/* Mobile-only skip to main content link for screen readers & keyboard navigation */}
      <a
        href="#main-content"
        className="lg:hidden sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2.5 focus:rounded-lg focus:bg-[#e5c158] focus:text-[#0e100f] focus:font-semibold focus:text-xs"
      >
        Skip to main content
      </a>
      <div className="max-w-[1400px] mx-auto px-4 sm:px-10 lg:px-14 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Original Geometric Prism Logo + Wordmark */}
        <a
          href="#"
          className="flex items-center gap-3 text-[#F1EDE4] hover:text-[#C4C0B6] transition-colors whitespace-nowrap shrink-0"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 48 48"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <path
              d="M24 4L42 38H6L24 4Z"
              stroke="#F1EDE4"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <path
              d="M24 15L32.5 32.5H15.5L24 15Z"
              fill="#F1EDE4"
            />
            <circle cx="24" cy="4" r="2.8" fill="#E05336" />
          </svg>
          <span className="font-display text-lg sm:text-xl font-bold tracking-tight">
            Apex ’26
          </span>
        </a>

        {/* Zone 2: Simple Single-Line Links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-8 text-sm text-[#C4C0B6] font-medium">
          <a
            href="#college-header"
            className="hover:text-[#F1EDE4] transition-colors whitespace-nowrap shrink-0"
          >
            Institution
          </a>
          <a
            href="#projects"
            className="hover:text-[#F1EDE4] transition-colors whitespace-nowrap shrink-0"
          >
            Projects
          </a>
          <a
            href="#showcase-photo"
            className="hover:text-[#F1EDE4] transition-colors whitespace-nowrap shrink-0"
          >
            Gallery
          </a>
          <a
            href="#thank-you"
            className="hover:text-[#F1EDE4] transition-colors whitespace-nowrap shrink-0"
          >
            Thank You
          </a>
        </nav>

        {/* Zone 3: Sound & Replay Curtain Controls */}
        {/* {(onReplayCurtain || onToggleSound) && (
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            {onToggleSound && (
              <button
                type="button"
                onClick={onToggleSound}
                aria-pressed={soundEnabled}
                aria-label={soundEnabled ? 'Mute curtain sound effects' : 'Enable curtain sound effects'}
                title={soundEnabled ? 'Sound On' : 'Sound Muted'}
                className="p-2 rounded-sm border border-[#F1EDE4]/15 text-[#C4C0B6] hover:text-[#F1EDE4] hover:border-[#e5c158]/50 transition-colors cursor-pointer"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
            )}
            {onReplayCurtain && (
              <button
                type="button"
                onClick={onReplayCurtain}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm border border-[#e5c158]/40 text-xs font-mono-tabular uppercase tracking-wider text-[#e5c158] hover:bg-[#e5c158]/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay Curtain</span>
              </button>
            )}
          </div>
        )} */}

        {/* Mobile Toggle */}
        <div className="md:hidden flex items-center gap-2">
          {/* {onReplayCurtain && (
            <button
              type="button"
              onClick={onReplayCurtain}
              aria-label="Replay curtain animation"
              className="p-2 text-[#e5c158] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )} */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center p-2 rounded-lg bg-white/5 active:scale-95 text-[#F1EDE4] transition-transform cursor-pointer"
          >
            <AnimatePresence mode="wait" initial={false}>
              {mobileMenuOpen ? (
                <motion.span
                  key="nav-close"
                  initial={{ opacity: 0, scale: 0.78, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, scale: 0.78, filter: 'blur(4px)' }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </motion.span>
              ) : (
                <motion.span
                  key="nav-open"
                  initial={{ opacity: 0, scale: 0.78, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, scale: 0.78, filter: 'blur(4px)' }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-center justify-center"
                >
                  <Menu className="w-5 h-5" />
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </div>

      {/* Mobile Drawer (Reveal with mask within Doherty threshold) */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.nav
            id="mobile-nav-drawer"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, clipPath: 'inset(0% 0% 100% 0%)' }}
            animate={{ opacity: 1, clipPath: 'inset(0% 0% 0% 0%)' }}
            exit={{ opacity: 0, clipPath: 'inset(0% 0% 100% 0%)' }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="md:hidden absolute top-full left-0 right-0 surface-concrete border-t border-white/10 px-6 py-4 flex flex-col gap-2"
          >
            <a
              href="#college-header"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[44px] flex items-center text-base font-display text-[#F1EDE4] hover:text-[#e5c158] active:scale-[0.98] transition-transform"
            >
              Institution & Tutors
            </a>
            <a
              href="#projects"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[44px] flex items-center text-base font-display text-[#F1EDE4] hover:text-[#e5c158] active:scale-[0.98] transition-transform"
            >
              Projects
            </a>
            <a
              href="#showcase-photo"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[44px] flex items-center text-base font-display text-[#F1EDE4] hover:text-[#e5c158] active:scale-[0.98] transition-transform"
            >
              Gallery
            </a>
            <a
              href="#thank-you"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[44px] flex items-center text-base font-display text-[#F1EDE4] hover:text-[#e5c158] active:scale-[0.98] transition-transform"
            >
              Thank You
            </a>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
};
