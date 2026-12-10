import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MotionConfig, useReducedMotion } from 'motion/react';
import { ThreeBackground } from './components/ThreeBackground';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { CollegeHeaderSection } from './components/CollegeHeaderSection';
import { ProjectsGallery } from './components/ProjectsGallery';
import { ShowcasePhotoSection } from './components/ShowcasePhotoSection';
import { AchievementsSection } from './components/AchievementsSection';
import { Footer } from './components/Footer';
import { ConvocationRsvpModal } from './components/ConvocationRsvpModal';
import { FeatureModals } from './components/FeatureModals';
import { McpInspectorModal } from './components/McpInspectorModal';
import { LayeredRevealCurtain } from './components/ScrollMotionPrimitives';
import { ProjectDetailModal } from './components/ProjectDetailModal';
import { LaunchScreen, CurtainStage } from './components/LaunchScreen';
import { MobileAccessibilityBar } from './components/MobileAccessibilityBar';
import { playCurtainCloseSound, playCurtainOpenSound } from './utils/curtainSound';
import { Student } from './types';
import './styles/curtain.css';

const CURTAIN_OPEN_MS = 4000;
const CURTAIN_HERO_SYNC_MS = 1450;
const CURTAIN_CLOSE_MS = 1480;
const REDUCED_MOTION_MS = 380;

export default function App() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [curtainStage, setCurtainStage] = useState<CurtainStage>('closed');
  const [heroReady, setHeroReady] = useState(false);
  const [siteResetKey, setSiteResetKey] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [rsvpOpen, setRsvpOpen] = useState(false);
  const [activeFeature, setActiveFeature] = useState<string | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [aiSummaries, setAiSummaries] = useState<Record<string, string>>({});
  const [aiImages, setAiImages] = useState<Record<string, string>>({});
  const [isUnknownRoute, setIsUnknownRoute] = useState(false);

  const siteContainerRef = useRef<HTMLDivElement>(null);
  const openTimerRef = useRef<number | null>(null);
  const heroTimerRef = useRef<number | null>(null);

  const [analyticsStats, setAnalyticsStats] = useState(() => {
    try {
      const saved = localStorage.getItem('apex_convocation_analytics');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage failure
    }
    return { pageViews: 1, projectViews: 0, aiGenerations: 0, rsvpCount: 0 };
  });

  const clearCurtainTimers = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (heroTimerRef.current !== null) {
      window.clearTimeout(heroTimerRef.current);
      heroTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearCurtainTimers, [clearCurtainTimers]);

  // Lock page scroll and isolate focus while curtains are closed/animating
  useEffect(() => {
    const isLocked = curtainStage !== 'opened';
    document.documentElement.style.overflow = isLocked ? 'hidden' : '';
    document.body.style.overflow = isLocked ? 'hidden' : '';

    if (siteContainerRef.current) {
      siteContainerRef.current.inert = isLocked;
    }

    return () => {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    };
  }, [curtainStage, siteResetKey]);

  useEffect(() => {
    const path = window.location.pathname;
    if (path !== '/' && path !== '/index.html') {
      setIsUnknownRoute(true);
    }

    setAnalyticsStats((prev: typeof analyticsStats) => {
      const next = { ...prev, pageViews: prev.pageViews + 1 };
      try {
        localStorage.setItem('apex_convocation_analytics', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => !prev);
  }, []);

  const handleReveal = useCallback(() => {
    if (curtainStage !== 'closed') return;

    clearCurtainTimers();
    if (soundEnabled) {
      playCurtainOpenSound();
    }
    setCurtainStage('opening');

    if (prefersReducedMotion) {
      setHeroReady(true);
      openTimerRef.current = window.setTimeout(() => {
        setCurtainStage('opened');
        openTimerRef.current = null;
      }, REDUCED_MOTION_MS);
      return;
    }

    heroTimerRef.current = window.setTimeout(() => {
      setHeroReady(true);
      heroTimerRef.current = null;
    }, CURTAIN_HERO_SYNC_MS);

    openTimerRef.current = window.setTimeout(() => {
      setCurtainStage('opened');
      openTimerRef.current = null;
    }, CURTAIN_OPEN_MS);
  }, [curtainStage, soundEnabled, prefersReducedMotion, clearCurtainTimers]);

  const handleReplayCurtain = useCallback(() => {
    if (curtainStage !== 'opened') return;

    clearCurtainTimers();
    if (soundEnabled) {
      playCurtainCloseSound();
    }
    setCurtainStage('closing');

    const duration = prefersReducedMotion ? REDUCED_MOTION_MS : CURTAIN_CLOSE_MS;
    openTimerRef.current = window.setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      setRsvpOpen(false);
      setActiveFeature(null);
      setSelectedStudent(null);
      setHeroReady(false);
      setSiteResetKey((prev) => prev + 1);
      setCurtainStage('closed');
      openTimerRef.current = null;
    }, duration);
  }, [curtainStage, soundEnabled, prefersReducedMotion, clearCurtainTimers]);

  const handleTrackEvent = (eventType: 'projectView' | 'aiGenerate' | 'rsvp') => {
    setAnalyticsStats((prev: typeof analyticsStats) => {
      const next = {
        ...prev,
        projectViews: eventType === 'projectView' ? prev.projectViews + 1 : prev.projectViews,
        aiGenerations: eventType === 'aiGenerate' ? prev.aiGenerations + 1 : prev.aiGenerations,
        rsvpCount: eventType === 'rsvp' ? prev.rsvpCount + 1 : prev.rsvpCount,
      };
      try {
        localStorage.setItem('apex_convocation_analytics', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  if (isUnknownRoute) {
    return (
      <div className="min-h-screen bg-[#0e100f] text-[#fffce1] flex items-center justify-center p-6">
        <ThreeBackground />
        <div className="relative z-10 max-w-lg w-full rounded-3xl liquid-glass-elevated p-10 text-center">
          <p className="font-mono-tabular text-xs uppercase tracking-widest text-[#e5c158] mb-3">
            404 · Route Not Found
          </p>
          <h1 className="font-display text-4xl font-bold text-white mb-4">Off the Convocation Stage</h1>
          <p className="text-sm text-[#e5e2d5] mb-8 leading-relaxed">
            The requested path does not exist in the Class of 2026 archive. Return to the main exhibition hall.
          </p>
          <button
            onClick={() => {
              window.history.replaceState({}, '', '/');
              setIsUnknownRoute(false);
            }}
            className="px-7 py-3 rounded-sm bg-[#e5c158] text-[#0e100f] font-semibold text-xs uppercase tracking-wider cursor-pointer"
          >
            Return to Exhibition
          </button>
        </div>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      {/* 3D Theatre Curtain Launch Screen Overlay */}
      <LaunchScreen
        stage={curtainStage}
        onReveal={handleReveal}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        reducedMotion={prefersReducedMotion}
      />

      <div
        key={siteResetKey}
        ref={siteContainerRef}
        aria-hidden={curtainStage !== 'opened'}
        className="min-h-screen bg-[#0e100f] text-[#fffce1] selection:bg-[#e5c158] selection:text-[#0e100f] relative overflow-x-clip"
      >
        {/* Stable Three.js 3D Background with Static Scroll-Driven Monument */}
        <ThreeBackground />

        {/* Clean 3-Zone Editorial Top Bar with Bespoke Logo & Replay Control */}
        <Navbar
          onOpenRsvp={() => setRsvpOpen(true)}
          onOpenFeature={setActiveFeature}
          onReplayCurtain={handleReplayCurtain}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
        />

        {/* Main Content Wrapper */}
        <main id="main-content" className="relative z-10 isolate">
          {/* Depth 1: Spacious Editorial Hero */}
          <LayeredRevealCurtain layerIndex={1} ready={heroReady} className="border-t-0">
            <Hero
              ready={heroReady}
              onReloadCurtain={handleReplayCurtain}
              onExploreProjects={() => {
                const el = document.getElementById('projects');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              onInspectFeatured={(student) => {
                handleTrackEvent('projectView');
                setSelectedStudent(student);
              }}
            />
          </LayeredRevealCurtain>

          {/* Depth 2: Institution & Department Header */}
          <LayeredRevealCurtain layerIndex={2}>
            <CollegeHeaderSection />
          </LayeredRevealCurtain>

          {/* Depth 3: Futuristic Scroll-Driven 3D Project Showcase */}
          <LayeredRevealCurtain layerIndex={3} hasStickyChild>
            <ProjectsGallery
              aiSummaries={aiSummaries}
              aiImages={aiImages}
              onSelectStudent={setSelectedStudent}
              onTrackEvent={handleTrackEvent}
            />
          </LayeredRevealCurtain>

          {/* Depth 4: Full-Page Image Placeholder */}
          <LayeredRevealCurtain layerIndex={4}>
            <ShowcasePhotoSection />
          </LayeredRevealCurtain>

          {/* Depth 5: Thank You Finale */}
          <LayeredRevealCurtain layerIndex={5}>
            <AchievementsSection />
          </LayeredRevealCurtain>
        </main>

        <Footer />

        {/* Root-Level Overlay Modals & Cookie Banner */}
        <ProjectDetailModal
          student={selectedStudent}
          onClose={() => setSelectedStudent(null)}
          aiSummaries={aiSummaries}
          aiImages={aiImages}
          onSaveAiSummary={(studentId, summary) =>
            setAiSummaries((prev) => ({ ...prev, [studentId]: summary }))
          }
          onSaveAiImage={(studentId, imageUrl) =>
            setAiImages((prev) => ({ ...prev, [studentId]: imageUrl }))
          }
          onTrackEvent={handleTrackEvent}
        />
        <ConvocationRsvpModal
          isOpen={rsvpOpen}
          onClose={() => setRsvpOpen(false)}
          onRsvpSuccess={() => handleTrackEvent('rsvp')}
        />
        <FeatureModals
          activeFeature={activeFeature === 'mcp' ? null : activeFeature}
          onClose={() => setActiveFeature(null)}
          analyticsStats={analyticsStats}
        />
        <McpInspectorModal isOpen={activeFeature === 'mcp'} onClose={() => setActiveFeature(null)} />
        {curtainStage === 'opened' && <MobileAccessibilityBar />}
      </div>
    </MotionConfig>
  );
}
