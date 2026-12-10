import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Users,
} from 'lucide-react';
import { Student } from '../types';
import {
  SHOWCASE_CATEGORIES,
  SHOWCASE_PROJECTS,
  ShowcaseFilterCategory,
  getShowcaseCounts,
  preloadMemberPhotos,
} from '../data/showcaseProjects';
import { MemberPortraitCard } from './MemberPortraitCard';
import { ProjectsShowcase3D, ShowcaseSequenceState } from './ProjectsShowcase3D';
import {
  getCached3DProjectImage,
  request3DProjectImage,
  subscribe3DProjectImage,
} from '../three/showcaseFallback3D';

interface ProjectsGalleryProps {
  aiSummaries: Record<string, string>;
  aiImages: Record<string, string>;
  onSelectStudent: (student: Student | null) => void;
  onTrackEvent?: (eventType: 'projectView') => void;
}

export const ProjectsGallery: React.FC<ProjectsGalleryProps> = ({
  aiSummaries,
  aiImages,
  onSelectStudent,
  onTrackEvent,
}) => {
  const [selectedCategory, setSelectedCategory] =
    useState<ShowcaseFilterCategory>('All Projects');
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [rendered3DImages, setRendered3DImages] = useState<Record<string, string>>({});
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );
  const [a11yReduceMotion, setA11yReduceMotion] = useState<boolean>(() =>
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('reduce-motion')
      : false
  );

  const sectionRef = useRef<HTMLElement>(null);
  const membersScrollRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const [canScrollMembersLeft, setCanScrollMembersLeft] = useState<boolean>(false);
  const [canScrollMembersRight, setCanScrollMembersRight] = useState<boolean>(false);
  const [stageSwipeOffset, setStageSwipeOffset] = useState<number>(0);
  const [isDraggingStage, setIsDraggingStage] = useState<boolean>(false);
  const [navPulse, setNavPulse] = useState<string | null>(null);
  const osReducedMotion = Boolean(useReducedMotion());
  const prefersReducedMotion = osReducedMotion || a11yReduceMotion;

  const triggerNavPulse = useCallback((key: string) => {
    setNavPulse(null);
    window.requestAnimationFrame(() => setNavPulse(key));
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onMqChange = () => setIsDesktop(mq.matches);
    onMqChange();
    mq.addEventListener('change', onMqChange);

    const htmlObserver = new MutationObserver(() => {
      setA11yReduceMotion(document.documentElement.classList.contains('reduce-motion'));
    });
    htmlObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => {
      mq.removeEventListener('change', onMqChange);
      htmlObserver.disconnect();
    };
  }, []);

  const checkMembersScroll = useCallback(() => {
    const el = membersScrollRef.current;
    if (!el) return;
    setCanScrollMembersLeft(el.scrollLeft > 6);
    setCanScrollMembersRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 6);
  }, []);

  const counts = useMemo(() => getShowcaseCounts(SHOWCASE_PROJECTS), []);

  const filteredProjects = useMemo(() => {
    if (selectedCategory === 'All Projects') return SHOWCASE_PROJECTS;
    return SHOWCASE_PROJECTS.filter((p) => p.category === selectedCategory);
  }, [selectedCategory]);

  const totalItems = filteredProjects.length;
  const safeIndex = Math.min(activeIndex, Math.max(0, totalItems - 1));
  const activeProject = filteredProjects[safeIndex] ?? null;

  useEffect(() => {
    preloadMemberPhotos();
  }, []);

  useEffect(() => {
    const el = membersScrollRef.current;
    if (el) {
      el.scrollTo({ left: 0, behavior: 'instant' as ScrollBehavior });
      const timer = window.setTimeout(checkMembersScroll, 70);
      return () => window.clearTimeout(timer);
    }
  }, [activeProject?.id, isDesktop, checkMembersScroll]);

  // Refs for seamless Scroll <-> Button continuity & cross-section hold
  const activeIndexRef = useRef<number>(0);
  const stepNonceRef = useRef<number>(1);
  const stepDirectionRef = useRef<1 | -1>(1);
  const cumulativeRotYRef = useRef<number>(0);
  const scrollSyncLockUntilRef = useRef<number>(0);
  const idleSnapTimerRef = useRef<number>(0);
  const heldProjectIndexRef = useRef<number | null>(null);
  const leftProjectsAfterJumpRef = useRef<boolean>(false);

  const sequenceRef = useRef<ShowcaseSequenceState>({
    scrollProgress: 0,
    activeIndex: 0,
    totalItems,
    stepNonce: 1,
    stepDirection: 1,
    navSource: 'scroll',
    openAmount: 0.92,
    revealAmount: 1,
    holderRotY: 0,
    activeProjectId: activeProject?.id ?? 'standby',
    activeImageUrl: activeProject
      ? aiImages[activeProject.student.id] || activeProject.imageUrl
      : '',
    activeTitle: activeProject?.name ?? 'PROJECT SHOWCASE',
    activeCategory: activeProject?.category ?? 'Space Core',
    activeStatus: activeProject?.status ?? 'Active',
    activeIndexLabel: activeProject?.indexLabel ?? '01',
  });

  const syncSequenceToIndex = useCallback(
    (
      idx: number,
      dir: 1 | -1,
      rawProgress?: number,
      navSource: 'scroll' | 'button' = 'scroll'
    ) => {
      const N = filteredProjects.length;
      if (N === 0) {
        sequenceRef.current = {
          scrollProgress: 0,
          activeIndex: 0,
          totalItems: 0,
          stepNonce: stepNonceRef.current,
          stepDirection: 1,
          navSource,
          openAmount: 0.25,
          revealAmount: 0,
          holderRotY: cumulativeRotYRef.current,
          activeProjectId: 'standby',
          activeImageUrl: '',
          activeTitle: selectedCategory,
          activeCategory: 'Space Core',
          activeStatus: 'Standby',
          activeIndexLabel: '00',
        };
        return;
      }

      const clamped = Math.max(0, Math.min(N - 1, idx));
      const prevIdx = activeIndexRef.current;
      if (clamped !== prevIdx) {
        stepNonceRef.current += 1;
        stepDirectionRef.current = dir;
        if (navSource === 'scroll') {
          cumulativeRotYRef.current += (clamped - prevIdx) * (Math.PI * 0.46);
        }
        activeIndexRef.current = clamped;
      }

      const currentProj = filteredProjects[clamped];
      const slotProgress = rawProgress ?? (N > 1 ? (clamped + 0.5) / N : 0.5);

      sequenceRef.current = {
        scrollProgress: slotProgress,
        activeIndex: clamped,
        totalItems: N,
        stepNonce: stepNonceRef.current,
        stepDirection: stepDirectionRef.current,
        navSource,
        openAmount: 0.92,
        revealAmount: 1,
        holderRotY: cumulativeRotYRef.current,
        activeProjectId: currentProj.id,
        activeImageUrl: aiImages[currentProj.student.id] || currentProj.imageUrl,
        activeTitle: currentProj.name,
        activeCategory: currentProj.category,
        activeStatus: currentProj.status,
        activeIndexLabel: currentProj.indexLabel,
      };

      setActiveIndex((prev) => (prev === clamped ? prev : clamped));
    },
    [filteredProjects, selectedCategory, aiImages]
  );

  const goToProjectIndex = useCallback(
    (
      nextIdx: number,
      forcedDir?: 1 | -1,
      alignScroll = true,
      navSource: 'scroll' | 'button' = 'scroll'
    ) => {
      const N = filteredProjects.length;
      if (N === 0) return;

      const clamped = Math.max(0, Math.min(N - 1, nextIdx));
      const dir: 1 | -1 = forcedDir ?? (clamped >= activeIndexRef.current ? 1 : -1);
      const slotProgress = N > 1 ? (clamped + 0.5) / N : 0.5;

      heldProjectIndexRef.current = null;
      leftProjectsAfterJumpRef.current = false;
      syncSequenceToIndex(clamped, dir, slotProgress, navSource);

      if (alignScroll && isDesktop && sectionRef.current && !prefersReducedMotion) {
        const rect = sectionRef.current.getBoundingClientRect();
        const sectionTop = window.scrollY + rect.top;
        const scrollable = Math.max(1, sectionRef.current.offsetHeight - window.innerHeight);
        const targetTop = sectionTop + scrollable * slotProgress;

        scrollSyncLockUntilRef.current = performance.now() + 180;
        window.scrollTo({
          top: targetTop,
          behavior: 'instant' as ScrollBehavior,
        });
      }
    },
    [filteredProjects, isDesktop, prefersReducedMotion, syncSequenceToIndex]
  );

  const tryRestoreHeldProject = useCallback((): boolean => {
    const heldIdx = heldProjectIndexRef.current;
    if (heldIdx === null || !leftProjectsAfterJumpRef.current) return false;

    const sec = sectionRef.current;
    if (!sec || !isDesktop || totalItems === 0) return false;

    const rect = sec.getBoundingClientRect();
    const isPinned = rect.top <= 4 && rect.bottom >= window.innerHeight - 4;
    if (!isPinned) return false;

    const clamped = Math.max(0, Math.min(totalItems - 1, heldIdx));
    const slotProgress = totalItems > 1 ? (clamped + 0.5) / totalItems : 0.5;
    const sectionTop = window.scrollY + rect.top;
    const scrollable = Math.max(1, sec.offsetHeight - window.innerHeight);
    const targetTop = sectionTop + scrollable * slotProgress;

    heldProjectIndexRef.current = null;
    leftProjectsAfterJumpRef.current = false;
    scrollSyncLockUntilRef.current = performance.now() + 300;

    syncSequenceToIndex(clamped, stepDirectionRef.current, slotProgress, 'button');
    window.scrollTo({
      top: targetTop,
      behavior: 'instant' as ScrollBehavior,
    });
    return true;
  }, [isDesktop, totalItems, syncSequenceToIndex]);

  const jumpToAdjacentSection = useCallback(
    (direction: 'prev' | 'next') => {
      const targetId = direction === 'prev' ? 'college-header' : 'showcase-photo';
      const el = document.getElementById(targetId);
      if (!el) return;

      if (idleSnapTimerRef.current) {
        window.clearTimeout(idleSnapTimerRef.current);
        idleSnapTimerRef.current = 0;
      }

      // Hold the currently displayed project so revisiting from either direction restores it
      heldProjectIndexRef.current = activeIndexRef.current;
      leftProjectsAfterJumpRef.current = false;
      scrollSyncLockUntilRef.current = performance.now() + 1600;

      const sec = sectionRef.current;
      if (isDesktop && sec && !prefersReducedMotion) {
        const rect = sec.getBoundingClientRect();
        const edgeTop =
          direction === 'prev'
            ? window.scrollY + rect.top
            : Math.max(window.scrollY, window.scrollY + rect.bottom - window.innerHeight);

        window.scrollTo({
          top: edgeTop,
          behavior: 'instant' as ScrollBehavior,
        });

        window.requestAnimationFrame(() => {
          scrollSyncLockUntilRef.current = performance.now() + 1500;
          el.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        });
        return;
      }

      el.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    },
    [isDesktop, prefersReducedMotion]
  );

  // Detect leaving #projects after a section jump, and restore held project on re-entry from either direction
  useEffect(() => {
    if (!isDesktop || prefersReducedMotion || totalItems === 0) return;
    const onScrollCheck = () => {
      const sec = sectionRef.current;
      if (!sec) return;
      const rect = sec.getBoundingClientRect();
      const isPinned = rect.top <= 4 && rect.bottom >= window.innerHeight - 4;
      if (heldProjectIndexRef.current !== null) {
        if (!isPinned) {
          leftProjectsAfterJumpRef.current = true;
          return;
        }
        tryRestoreHeldProject();
      }
    };
    window.addEventListener('scroll', onScrollCheck, { passive: true });
    return () => window.removeEventListener('scroll', onScrollCheck);
  }, [isDesktop, prefersReducedMotion, totalItems, tryRestoreHeldProject]);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  });

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (!isDesktop || prefersReducedMotion || totalItems === 0) return;
    if (tryRestoreHeldProject()) return;
    if (heldProjectIndexRef.current !== null) return;
    if (performance.now() < scrollSyncLockUntilRef.current) return;

    const sec = sectionRef.current;
    if (!sec) return;
    const secRect = sec.getBoundingClientRect();
    const isPinned = secRect.top <= 4 && secRect.bottom >= window.innerHeight - 4;
    if (!isPinned) return;

    const p = Math.max(0, Math.min(1, latest));
    const idx = Math.min(totalItems - 1, Math.max(0, Math.floor(p * totalItems)));
    if (idx !== activeIndexRef.current) {
      const dir: 1 | -1 = idx > activeIndexRef.current ? 1 : -1;
      syncSequenceToIndex(idx, dir, p, 'scroll');
    }

    if (idleSnapTimerRef.current) window.clearTimeout(idleSnapTimerRef.current);
    idleSnapTimerRef.current = window.setTimeout(() => {
      if (performance.now() < scrollSyncLockUntilRef.current) return;
      const curSec = sectionRef.current;
      if (!curSec || totalItems <= 1) return;
      const rect = curSec.getBoundingClientRect();
      if (rect.top <= 4 && rect.bottom >= window.innerHeight - 4) {
        const curIdx = activeIndexRef.current;
        const targetProgress = (curIdx + 0.5) / totalItems;
        const sectionTop = window.scrollY + rect.top;
        const scrollable = Math.max(1, curSec.offsetHeight - window.innerHeight);
        const targetTop = sectionTop + scrollable * targetProgress;
        if (Math.abs(window.scrollY - targetTop) > 12) {
          scrollSyncLockUntilRef.current = performance.now() + 160;
          window.scrollTo({ top: targetTop, behavior: 'instant' as ScrollBehavior });
        }
      }
    }, 140);
  });

  // Exact 1-scroll-per-project wheel & trackpad carousel interceptor on desktop pinned stage
  useEffect(() => {
    if (!isDesktop || prefersReducedMotion || totalItems <= 1) return;

    let wheelAccum = 0;
    let lockedDir = 0;
    let lockUntil = 0;
    let stepAt = 0;
    let prevAbsDy = 0;

    const onWheel = (e: WheelEvent) => {
      const sec = sectionRef.current;
      if (!sec) return;
      if (e.ctrlKey) return;

      const target = e.target as HTMLElement | null;
      if (target?.closest('[role="dialog"]')) return;

      const rect = sec.getBoundingClientRect();
      const isPinned = rect.top <= 4 && rect.bottom >= window.innerHeight - 4;
      if (!isPinned) return;

      if (heldProjectIndexRef.current !== null) {
        tryRestoreHeldProject();
        e.preventDefault();
        return;
      }
      if (performance.now() < scrollSyncLockUntilRef.current) {
        e.preventDefault();
        return;
      }

      const dy =
        e.deltaMode === 1
          ? e.deltaY * 32
          : e.deltaMode === 2
          ? e.deltaY * window.innerHeight
          : e.deltaY;
      const absDy = Math.abs(dy);
      if (absDy < 2) return;

      const dir: 1 | -1 = dy > 0 ? 1 : -1;
      const curIdx = activeIndexRef.current;

      if ((dir < 0 && curIdx <= 0) || (dir > 0 && curIdx >= totalItems - 1)) {
        wheelAccum = 0;
        lockedDir = 0;
        return;
      }

      e.preventDefault();

      const now = performance.now();

      if (dir !== lockedDir) {
        lockedDir = dir;
        lockUntil = 0;
        wheelAccum = 0;
      }

      if (now < lockUntil) {
        const isFreshIntentionalBurst = absDy > prevAbsDy * 1.55 + 26 && now - stepAt > 150;
        prevAbsDy = absDy;
        if (!isFreshIntentionalBurst) {
          return;
        }
      }
      prevAbsDy = absDy;

      wheelAccum += dy;
      if (Math.abs(wheelAccum) >= 24) {
        wheelAccum = 0;
        stepAt = now;
        lockUntil = now + 350;
        goToProjectIndex(curIdx + dir, dir, true, 'scroll');
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      window.removeEventListener('wheel', onWheel);
      if (idleSnapTimerRef.current) window.clearTimeout(idleSnapTimerRef.current);
    };
  }, [isDesktop, prefersReducedMotion, totalItems, goToProjectIndex]);

  // Keep sequence synced when category filter or image map updates
  useEffect(() => {
    const idx = Math.min(activeIndexRef.current, Math.max(0, totalItems - 1));
    syncSequenceToIndex(idx, stepDirectionRef.current, undefined, sequenceRef.current.navSource);
  }, [filteredProjects, totalItems, syncSequenceToIndex]);

  // Pre-warm 3D studio renders for active & nearby projects
  useEffect(() => {
    const unsubs: Array<() => void> = [];
    const offsets = [0, 1, -1, 2];

    offsets.forEach((offset, order) => {
      const p = filteredProjects[safeIndex + offset];
      if (!p || p.imageUrl || aiImages[p.student.id]) return;

      const cached =
        getCached3DProjectImage(p.id) ??
        (order === 0 ? request3DProjectImage(p.id, true) : null);

      if (cached) {
        setRendered3DImages((prev) =>
          prev[p.id] === cached.dataUrl ? prev : { ...prev, [p.id]: cached.dataUrl }
        );
        return;
      }

      const unsub = subscribe3DProjectImage(p.id, (render) => {
        setRendered3DImages((prev) =>
          prev[p.id] === render.dataUrl ? prev : { ...prev, [p.id]: render.dataUrl }
        );
      });
      unsubs.push(unsub);
    });

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [filteredProjects, safeIndex, aiImages]);

  const handleButtonStepProject = (targetIdx: number) => {
    goToProjectIndex(targetIdx, targetIdx >= activeIndexRef.current ? 1 : -1, true, 'button');
  };

  const handleCategoryChange = (category: ShowcaseFilterCategory) => {
    heldProjectIndexRef.current = null;
    leftProjectsAfterJumpRef.current = false;
    setSelectedCategory(category);
    activeIndexRef.current = 0;
    stepNonceRef.current += 1;
    stepDirectionRef.current = 1;
    setActiveIndex(0);

    const nextItems =
      category === 'All Projects'
        ? SHOWCASE_PROJECTS
        : SHOWCASE_PROJECTS.filter((p) => p.category === category);

    if (nextItems.length > 0 && isDesktop && sectionRef.current && !prefersReducedMotion) {
      const rect = sectionRef.current.getBoundingClientRect();
      if (rect.top <= 40 && rect.bottom >= window.innerHeight * 0.5) {
        const targetProgress = nextItems.length > 1 ? 0.5 / nextItems.length : 0.5;
        const sectionTop = window.scrollY + rect.top;
        const scrollable = Math.max(1, sectionRef.current.offsetHeight - window.innerHeight);
        scrollSyncLockUntilRef.current = performance.now() + 180;
        window.scrollTo({
          top: sectionTop + scrollable * targetProgress,
          behavior: 'instant' as ScrollBehavior,
        });
      }
    }
  };

  const handleInspectProject = (student: Student) => {
    onTrackEvent?.('projectView');
    onSelectStudent(student);
  };

  const vhPerProject = totalItems > 14 ? 34 : totalItems > 8 ? 48 : 68;
  const scrollTrackHeight =
    !isDesktop || prefersReducedMotion || totalItems === 0
      ? undefined
      : `${Math.max(220, (totalItems + 1) * vhPerProject)}vh`;

  const displayCounter =
    totalItems > 0
      ? `${String(safeIndex + 1).padStart(2, '0')} / ${String(totalItems).padStart(2, '0')}`
      : '00 / 00';

  const activeMediaSrc = activeProject
    ? aiImages[activeProject.student.id] ||
      activeProject.imageUrl ||
      rendered3DImages[activeProject.id] ||
      ''
    : '';

  const renderTeamMembersAndNav = (compactMobile: boolean) => {
    const members = activeProject?.teamMembers ?? [];
    const hasScrollableMembers = compactMobile ? members.length > 3 : members.length > 4;

    return (
      <div
        className={
          compactMobile
            ? 'w-full flex flex-col items-center gap-3 mt-2 pointer-events-auto'
            : 'absolute inset-x-[-18px] bottom-2 pointer-events-auto flex flex-col items-center justify-center gap-2.5 z-20'
        }
      >
        {/* Team Members Strip (Desktop showcase only; mobile views show member portraits inside View Project modal) */}
        {!compactMobile && members.length > 0 && (
          <div className="w-full flex flex-col items-center">
            <div className="flex items-center gap-3 text-[11px] sm:text-xs font-mono-tabular uppercase tracking-[0.22em] text-white/90 mb-2">
              <div className="h-[1px] w-10 sm:w-14 bg-gradient-to-r from-transparent to-[#e5c158]/70" />
              <span className="drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">Team Members</span>
              <div className="h-[1px] w-10 sm:w-14 bg-gradient-to-l from-transparent to-[#e5c158]/70" />
            </div>

            <div className="flex items-center justify-center gap-2 w-full">
              {hasScrollableMembers && (
                <button
                  type="button"
                  onClick={() => {
                    membersScrollRef.current?.scrollBy({ left: -110, behavior: 'smooth' });
                    window.setTimeout(checkMembersScroll, 320);
                  }}
                  disabled={!canScrollMembersLeft}
                  aria-label="Scroll team members left"
                  className="min-w-[44px] min-h-[44px] lg:min-w-[30px] lg:min-h-[30px] rounded-full bg-black/70 border border-white/25 text-white flex items-center justify-center hover:bg-white/20 disabled:opacity-30 transition-all cursor-pointer text-base shrink-0"
                >
                  ‹
                </button>
              )}

              <div
                ref={hasScrollableMembers ? membersScrollRef : undefined}
                onScroll={hasScrollableMembers ? checkMembersScroll : undefined}
                className={
                  hasScrollableMembers
                    ? 'flex items-center gap-2.5 sm:gap-3 overflow-x-auto scroll-smooth snap-x snap-mandatory py-1.5 px-1 max-w-full sm:max-w-[428px] xl:max-w-[454px] team-members-scroll'
                    : 'flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 py-1.5 px-1'
                }
                style={{
                  scrollbarWidth: hasScrollableMembers ? 'thin' : 'none',
                }}
              >
                {members.map((member, mIdx) => (
                  <div
                    key={`${activeProject?.id}-${member}`}
                    className={hasScrollableMembers ? 'snap-start shrink-0' : 'shrink-0'}
                  >
                    <MemberPortraitCard name={member} index={mIdx} size="showcase" />
                  </div>
                ))}
              </div>

              {hasScrollableMembers && (
                <button
                  type="button"
                  onClick={() => {
                    membersScrollRef.current?.scrollBy({ left: 110, behavior: 'smooth' });
                    window.setTimeout(checkMembersScroll, 320);
                  }}
                  disabled={!canScrollMembersRight}
                  aria-label="Scroll team members right"
                  className="min-w-[44px] min-h-[44px] lg:min-w-[30px] lg:min-h-[30px] rounded-full bg-black/70 border border-white/25 text-white flex items-center justify-center hover:bg-white/20 disabled:opacity-30 transition-all cursor-pointer text-base shrink-0"
                >
                  ›
                </button>
              )}
            </div>
          </div>
        )}

        {/* Lower Showcase Navigation Bar: Transparent, Borderless Section Navigation */}
        <nav
          aria-label="Project and section navigation"
          className="w-full max-w-[490px] flex flex-wrap items-center justify-center gap-3 px-3 py-2 bg-transparent border-0 shadow-none"
        >
          <button
            type="button"
            onClick={() => jumpToAdjacentSection('prev')}
            aria-label="Jump directly to Institution section"
            title="Move to previous section (Institution)"
            className="min-h-[44px] lg:min-h-[34px] px-3 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/12 text-[11px] font-mono-tabular uppercase tracking-wider text-[#cbd5e1] hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowUp className="w-3.5 h-3.5 text-[#38bdf8]" aria-hidden="true" />
            <span>Prev Section</span>
          </button>

          <button
            type="button"
            onClick={() => jumpToAdjacentSection('next')}
            aria-label="Jump directly to Featured Image section"
            title="Move to next section (Featured Image)"
            className="min-h-[44px] lg:min-h-[34px] px-3 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/12 text-[11px] font-mono-tabular uppercase tracking-wider text-[#cbd5e1] hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Next Section</span>
            <ArrowDown className="w-3.5 h-3.5 text-[#e5c158]" aria-hidden="true" />
          </button>
        </nav>
      </div>
    );
  };

  return (
    <section
      ref={sectionRef}
      id="projects"
      aria-label="Project Showcase"
      style={scrollTrackHeight ? { minHeight: scrollTrackHeight } : undefined}
      className="relative w-full bg-[#0e100f]/42 text-white"
    >
      {/* Screen-reader live announcement for project & category changes */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {activeProject
          ? `Project ${safeIndex + 1} of ${totalItems}: ${activeProject.name}, ${activeProject.category}`
          : `${selectedCategory}: 0 projects`}
      </div>

      {/* Top & bottom subtle translucent blend with adjacent sections */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 right-0 h-16 sm:h-20 z-20"
        style={{
          background: 'linear-gradient(to bottom, rgba(14, 16, 15, 0.55) 0%, transparent 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 right-0 h-16 sm:h-20 z-20"
        style={{
          background: 'linear-gradient(to top, rgba(14, 16, 15, 0.55) 0%, transparent 100%)',
        }}
      />

      {/* Showcase Chamber: Sticky on Desktop, Natural Flowing Layout on Mobile/Tablet */}
      <div
        className={
          isDesktop && !prefersReducedMotion
            ? 'sticky top-0 h-screen w-full overflow-hidden flex flex-col justify-between px-4 sm:px-8 lg:px-12 pt-16 pb-3 sm:pt-20 sm:pb-5'
            : 'relative min-h-[100dvh] w-full overflow-x-clip flex flex-col justify-between gap-4 px-4 sm:px-8 lg:px-12 pt-20 pb-12 sm:pt-24 sm:pb-14'
        }
      >
        {/* Desktop Full-Chamber 3D Space Scene */}
        {isDesktop && (
          <ProjectsShowcase3D
            sectionRef={sectionRef}
            sequenceRef={sequenceRef}
            projects={filteredProjects}
            aiImages={aiImages}
            prefersReducedMotion={prefersReducedMotion}
          />
        )}

        {/* Top Header: Heading + Subtitle + Three Category Stats */}
        <header className="relative z-10 max-w-[1400px] w-full mx-auto flex flex-col lg:flex-row lg:items-end justify-between gap-3 pointer-events-auto">
          <div>
            <p className="font-mono-tabular text-[11px] uppercase tracking-[0.26em] text-[#38bdf8] mb-1">
              3D Spatial Exhibition
            </p>
            <h2 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-none text-white">
              PROJECT <span className="text-[#e5c158]">SHOWCASE</span>
            </h2>
            <p className="text-xs sm:text-base text-[#cbd5e1] mt-1 tracking-wide">
              Innovating Beyond Boundaries
            </p>
          </div>

          {/* Three Project Statistics Tags (All Visible & Wrapped Cleanly on Mobile) */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-[#0e100f]/55 border border-white/10 px-3.5 py-2 rounded-lg">
            <div className="flex items-center gap-2 text-xs sm:text-sm whitespace-nowrap shrink-0">
              <span className="w-2 h-2 rounded-full bg-[#38bdf8]" aria-hidden="true" />
              <span className="text-[#cbd5e1]">Software</span>
              <span className="text-[#64748b]">–</span>
              <span className="font-mono-tabular font-semibold text-white">
                {counts.software} Projects
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs sm:text-sm whitespace-nowrap shrink-0">
              <span className="w-2 h-2 rounded-full bg-[#e5c158]" aria-hidden="true" />
              <span className="text-[#cbd5e1]">Hardware</span>
              <span className="text-[#64748b]">–</span>
              <span className="font-mono-tabular font-semibold text-white">
                {counts.hardware} Projects
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs sm:text-sm whitespace-nowrap shrink-0">
              <span className="w-2 h-2 rounded-full bg-[#8b5cf6]" aria-hidden="true" />
              <span className="text-[#cbd5e1]">Startup</span>
              <span className="text-[#64748b]">–</span>
              <span className="font-mono-tabular font-semibold text-white">
                {counts.startup} Projects
              </span>
            </div>
          </div>
        </header>

        {/* Middle Spatial Grid */}
        <div className="relative z-10 max-w-[1400px] w-full mx-auto flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-center my-1 lg:my-2 pointer-events-none">
          {/* Left Futuristic Category Navigation (Desktop only) */}
          <aside className="hidden lg:flex lg:col-span-3 flex-col gap-3 pointer-events-auto self-start lg:self-center w-full">
            <nav
              aria-label="Project showcase categories"
              className="bg-[#0e100f]/55 border border-white/10 lg:border-0 rounded-xl p-3 sm:p-4"
            >
              <div className="flex items-center justify-between mb-2.5">
                <span className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-[#e5c158]">
                  Categories
                </span>
                <span className="font-mono-tabular text-xs font-semibold text-[#38bdf8]">
                  {displayCounter}
                </span>
              </div>

              <div className="flex flex-wrap lg:flex-col gap-1.5">
                {SHOWCASE_CATEGORIES.map((category) => {
                  const isActive = selectedCategory === category;
                  const categoryCount =
                    category === 'All Projects'
                      ? counts.total
                      : category === 'Software'
                      ? counts.software
                      : category === 'Hardware'
                      ? counts.hardware
                      : counts.startup;

                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => handleCategoryChange(category)}
                      aria-pressed={isActive}
                      className={`group flex items-center justify-between gap-2 px-3 py-2 min-h-[44px] lg:min-h-0 rounded-lg text-left text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-[#e5c158]/18 text-[#e5c158] border border-[#e5c158]/40 lg:border-0'
                          : 'bg-white/[0.03] lg:bg-transparent text-[#cbd5e1] hover:text-white hover:bg-white/8 border border-white/10 lg:border-0'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className={`w-1.5 h-1.5 rounded-full transition-colors ${
                            isActive
                              ? 'bg-[#e5c158]'
                              : 'bg-[#38bdf8]/45 group-hover:bg-[#38bdf8]'
                          }`}
                        />
                        {category}
                      </span>
                      <span className="font-mono-tabular text-[11px] opacity-80">
                        {String(categoryCount).padStart(2, '0')}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Overlapping Top-to-Bottom Carousel Bars (Desktop Sequence Index Stack) */}
              {totalItems > 0 && (
                <div className="hidden lg:block mt-4">
                  <div className="text-[10px] font-mono-tabular uppercase tracking-[0.18em] text-[#94a3b8] mb-2 flex items-center justify-between">
                    <span>Sequence Index</span>
                    <span className="text-[#e5c158] font-mono-tabular">{displayCounter}</span>
                  </div>
                  <div className="relative h-28 w-full overflow-hidden flex flex-col justify-center py-1">
                    {filteredProjects.map((item, idx) => {
                      const diff = idx - safeIndex;
                      if (Math.abs(diff) > 2) return null;
                      const isSelected = diff === 0;
                      const translateY = diff * 32;
                      const scale = isSelected ? 1 : 0.94 - Math.abs(diff) * 0.04;
                      const opacity = isSelected ? 1 : 0.45 / Math.abs(diff);

                      return (
                        <div
                          key={item.id}
                          onClick={() => handleButtonStepProject(idx)}
                          style={{
                            transform: `translateY(${translateY}px) scale(${scale})`,
                            zIndex: 10 - Math.abs(diff),
                            opacity,
                          }}
                          className={`absolute inset-x-0 mx-auto px-3 py-2 rounded-xl transition-all duration-300 cursor-pointer flex items-center justify-between border ${
                            isSelected
                              ? 'bg-[#141716]/95 border-[#e5c158]/50 text-white shadow-[0_8px_30px_rgba(0,0,0,0.6)]'
                              : 'bg-[#0e100f]/70 border-white/10 text-[#94a3b8] hover:text-white hover:border-white/20'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 truncate">
                            <span className="font-mono-tabular text-[10px] text-[#e5c158] shrink-0 font-bold">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="truncate text-xs font-medium">{item.name}</span>
                          </div>
                          {isSelected && (
                            <span className="w-1.5 h-1.5 rounded-full bg-[#38bdf8] shrink-0 animate-pulse" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Left Sidebar Quick Step Controls (No Axial Rotation) */}
              {totalItems > 1 && (
                <div className="hidden lg:flex mt-3 items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleButtonStepProject(Math.max(0, safeIndex - 1))}
                    disabled={safeIndex === 0}
                    aria-label="Previous showcase project"
                    className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 text-xs text-[#e2e8f0] hover:text-[#38bdf8] disabled:opacity-35 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Prev
                  </button>
                  <span className="font-mono-tabular text-[10px] tracking-wider text-[#94a3b8] uppercase">
                    {displayCounter}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleButtonStepProject(Math.min(totalItems - 1, safeIndex + 1))}
                    disabled={safeIndex === totalItems - 1}
                    aria-label="Next showcase project"
                    className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 text-xs text-[#e2e8f0] hover:text-[#e5c158] disabled:opacity-35 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </nav>
          </aside>

          {/* Mobile/Tablet Dedicated Interactive 3D Stage (Single Mobile Project Image Panel + Rubber-Band Swipe + Mobile-Only Project Navigation) */}
          {!isDesktop && (
            <div className="w-full flex flex-col gap-2.5 pointer-events-auto lg:hidden">
              <div
                onTouchStart={(e) => {
                  const t = e.changedTouches[0];
                  touchStartRef.current = { x: t.clientX, y: t.clientY };
                  setIsDraggingStage(true);
                }}
                onTouchMove={(e) => {
                  if (!touchStartRef.current || prefersReducedMotion) return;
                  const t = e.changedTouches[0];
                  const dx = t.clientX - touchStartRef.current.x;
                  const dy = t.clientY - touchStartRef.current.y;
                  if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 6) {
                    const atEdge =
                      (safeIndex === 0 && dx > 0) ||
                      (safeIndex === totalItems - 1 && dx < 0);
                    const damped = atEdge
                      ? Math.sign(dx) * Math.min(34, Math.abs(dx) * 0.22)
                      : Math.sign(dx) * Math.min(48, Math.abs(dx) * 0.34);
                    setStageSwipeOffset(damped);
                  }
                }}
                onTouchEnd={(e) => {
                  setIsDraggingStage(false);
                  setStageSwipeOffset(0);
                  if (!touchStartRef.current) return;
                  const t = e.changedTouches[0];
                  const dx = t.clientX - touchStartRef.current.x;
                  const dy = t.clientY - touchStartRef.current.y;
                  touchStartRef.current = null;
                  if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                    if (dx < 0 && safeIndex < totalItems - 1) {
                      handleButtonStepProject(safeIndex + 1);
                      triggerNavPulse('next');
                    } else if (dx > 0 && safeIndex > 0) {
                      handleButtonStepProject(safeIndex - 1);
                      triggerNavPulse('prev');
                    }
                  }
                }}
                style={{
                  transform: `translate3d(${stageSwipeOffset}px, 0, 0)`,
                  transition: isDraggingStage
                    ? 'none'
                    : 'transform 340ms cubic-bezier(0.22, 1.35, 0.36, 1)',
                }}
                className="relative w-full h-[300px] sm:h-[360px] rounded-2xl overflow-hidden bg-[#0e100f]/45 border border-white/10 will-change-transform"
                aria-label="Interactive 3D project stage, swipe left or right to switch projects"
              >
                <ProjectsShowcase3D
                  sectionRef={sectionRef}
                  sequenceRef={sequenceRef}
                  projects={filteredProjects}
                  aiImages={aiImages}
                  prefersReducedMotion={prefersReducedMotion}
                />
              </div>

              {totalItems > 1 && (
                <div
                  role="group"
                  aria-label="Mobile project navigation"
                  className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl bg-[#0e100f]/55 border border-white/10"
                >
                  <button
                    type="button"
                    onClick={() => {
                      handleButtonStepProject(Math.max(0, safeIndex - 1));
                      triggerNavPulse('prev');
                    }}
                    disabled={safeIndex === 0}
                    aria-label="Previous project"
                    className={`min-h-[44px] px-4 rounded-lg bg-[#e5c158]/16 hover:bg-[#e5c158] text-[#e5c158] hover:text-[#0e100f] border border-[#e5c158]/35 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-35 active:scale-95 transition-all cursor-pointer whitespace-nowrap ${
                      navPulse === 'prev' ? 'ux-confirm-pulse' : ''
                    }`}
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Previous</span>
                  </button>

                  <span className="font-mono-tabular text-xs font-semibold text-white/90 px-2">
                    {displayCounter}
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      handleButtonStepProject(Math.min(totalItems - 1, safeIndex + 1));
                      triggerNavPulse('next');
                    }}
                    disabled={safeIndex === totalItems - 1}
                    aria-label="Next project"
                    className={`min-h-[44px] px-4 rounded-lg bg-[#e5c158]/16 hover:bg-[#e5c158] text-[#e5c158] hover:text-[#0e100f] border border-[#e5c158]/35 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-35 active:scale-95 transition-all cursor-pointer whitespace-nowrap ${
                      navPulse === 'next' ? 'ux-confirm-pulse' : ''
                    }`}
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Desktop Center Zone: Viewing Aperture + Lower Team Members & Prev/Next Bar */}
          <div className="hidden lg:block lg:col-span-5 h-full relative">
            {renderTeamMembersAndNav(false)}
          </div>

          {/* Right Floating Glassmorphic Project Information Panel */}
          <div className="lg:col-span-4 flex justify-center lg:justify-end self-stretch lg:self-center pointer-events-auto">
            {activeProject ? (
              <div className="w-full lg:max-w-md rounded-2xl bg-[#0e100f]/60 lg:bg-[#0e100f]/48 border border-white/10 lg:border-0 p-4 sm:p-6">
                <motion.article
                  key={activeProject.id}
                  initial={
                    prefersReducedMotion
                      ? false
                      : { opacity: 0, y: 8, clipPath: 'inset(0% 0% 10% 0%)' }
                  }
                  animate={{ opacity: 1, y: 0, clipPath: 'inset(0% 0% 0% 0%)' }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                >
                  {/* Category + Status Tags */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular uppercase tracking-[0.16em] mb-2.5">
                    <span className="text-[#e5c158] font-semibold">
                      {activeProject.category}
                    </span>
                    <span className="text-[#38bdf8] shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/14">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#38bdf8] animate-pulse" />
                      {activeProject.status}
                    </span>
                  </div>

                  {/* Project Name */}
                  <h3 className="font-display text-lg sm:text-2xl font-bold text-white leading-snug mb-2.5">
                    {activeProject.name}
                  </h3>

                  {/* Project Image Preview (Desktop only so mobile shows only one project image panel) */}
                  <div className="hidden lg:block relative h-36 w-full rounded-xl overflow-hidden mb-3 bg-[#141716]/55">
                    {activeMediaSrc ? (
                      <>
                        <img
                          src={activeMediaSrc}
                          alt={activeProject.name}
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover brightness-[1.25] contrast-[1.05]"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#0e100f]/82 via-[#0e100f]/40 to-transparent"
                        />
                        <div className="pointer-events-none absolute inset-x-3 top-2.5 flex flex-col items-center text-center gap-0.5">
                          <span className="font-mono-tabular text-[10px] uppercase tracking-[0.18em] text-[#e5c158]">
                            {String(safeIndex + 1).padStart(2, '0')} · {activeProject.category}
                          </span>
                          <p className="font-display text-xs font-bold uppercase tracking-wide text-white leading-tight line-clamp-1">
                            {activeProject.name}
                          </p>
                        </div>
                      </>
                    ) : (
                      <div
                        className="w-full h-full flex flex-col justify-between p-4 relative"
                        style={{
                          backgroundImage:
                            'linear-gradient(to right, rgba(56,189,248,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.08) 1px, transparent 1px)',
                          backgroundSize: '24px 24px',
                        }}
                      >
                        <div className="flex flex-col items-center text-center gap-0.5 text-[10px] font-mono-tabular uppercase tracking-[0.18em] text-[#38bdf8]">
                          <span>
                            {String(safeIndex + 1).padStart(2, '0')} · {activeProject.category} ·{' '}
                            {activeProject.status}
                          </span>
                          <p className="font-display text-xs font-bold uppercase text-white line-clamp-1 mt-0.5">
                            {activeProject.name}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Project Description */}
                  <p className="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed lg:line-clamp-3 mb-3">
                    {aiSummaries[activeProject.student.id] || activeProject.description}
                  </p>

                  {/* Team Members Line */}
                  {activeProject.teamMembers.length > 0 && (
                    <div className="flex items-start gap-2 text-xs text-[#94a3b8] mb-3">
                      <Users className="w-3.5 h-3.5 text-[#38bdf8] shrink-0 mt-0.5" />
                      <span>
                        {activeProject.isSolo
                          ? `${activeProject.teamMembers[0]} (Solo)`
                          : activeProject.teamMembers.join(', ')}
                      </span>
                    </div>
                  )}

                  {/* View Project Button */}
                  <div className="flex items-center justify-end gap-4 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        triggerNavPulse('inspect');
                        handleInspectProject(activeProject.student);
                      }}
                      className={`min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#e5c158] to-[#d4af37] hover:from-white hover:to-[#e5c158] text-[#05070e] font-bold text-xs uppercase tracking-[0.14em] shadow-[0_0_25px_rgba(229,193,88,0.35)] active:scale-95 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                        navPulse === 'inspect' ? 'ux-confirm-pulse' : ''
                      }`}
                    >
                      View Project
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                  </div>
                </motion.article>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
};
