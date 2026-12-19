import React, { useEffect, useState } from 'react';
import { FastForward, Sparkles, Volume2 } from 'lucide-react';
import { LOADING_TIPS } from '../data/powerups';
import { GameScreen, LoadingProgress } from '../data/types';
import { TurboTropicsLogo } from './Logo';

interface StartupSequenceProps {
  screen: GameScreen;
  introSeen: boolean;
  loadingProgress: LoadingProgress;
  onUnlockAudio: () => void;
  onAdvanceToReveal: () => void;
  onAdvanceToLoading: () => void;
  onSkipToLoading: () => void;
}

export const StartupSequence: React.FC<StartupSequenceProps> = ({
  screen,
  introSeen,
  loadingProgress,
  onUnlockAudio,
  onAdvanceToReveal,
  onAdvanceToLoading,
  onSkipToLoading,
}) => {
  const [revealPhase, setRevealPhase] = useState<'dark' | 'island' | 'car' | 'logo'>('dark');
  const [tipIndex, setTipIndex] = useState(0);

  // Stage 1 -> Stage 2 timing (shorter on subsequent launches!)
  useEffect(() => {
    if (screen !== 'startup-ambient') return;
    const delay = introSeen ? 900 : 1900;
    const timer = window.setTimeout(onAdvanceToReveal, delay);
    return () => window.clearTimeout(timer);
  }, [screen, introSeen, onAdvanceToReveal]);

  // Stage 2 sequence orchestration
  useEffect(() => {
    if (screen !== 'startup-reveal') return;
    if (introSeen) {
      setRevealPhase('logo');
      const done = window.setTimeout(onAdvanceToLoading, 1100);
      return () => window.clearTimeout(done);
    }

    setRevealPhase('dark');
    const t1 = window.setTimeout(() => setRevealPhase('island'), 350);
    const t2 = window.setTimeout(() => setRevealPhase('car'), 1100);
    const t3 = window.setTimeout(() => setRevealPhase('logo'), 1950);
    const t4 = window.setTimeout(onAdvanceToLoading, 3600);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [screen, introSeen, onAdvanceToLoading]);

  // Rotate loading tips cleanly
  useEffect(() => {
    if (screen !== 'loading') return;
    const id = window.setInterval(() => {
      setTipIndex((i) => (i + 1) % LOADING_TIPS.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, [screen]);

  const pct = Math.round(loadingProgress.progress * 100);

  return (
    <div
      onClick={onUnlockAudio}
      className="fixed inset-0 z-40 flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#071426] via-[#0e2a47] to-[#2e1627]"
      data-testid="startup-overlay"
    >
      {/* Animated Tropical Sunset Sky & Atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_62%,rgba(255,94,26,0.34),transparent_58%)]"
      />

      {/* Moving Clouds */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-10 h-32 overflow-hidden opacity-35">
        <div
          className="absolute top-2 h-10 w-56 rounded-full bg-amber-100/40 blur-md"
          style={{ animation: 'cloudDrift 28s linear infinite' }}
        />
        <div
          className="absolute top-14 h-8 w-44 rounded-full bg-cyan-200/35 blur-md"
          style={{ animation: 'cloudDrift 22s linear infinite -9s' }}
        />
      </div>

      {/* Floating Golden Particles */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: 16 }).map((_, idx) => (
          <span
            key={idx}
            className="animate-float-slow absolute rounded-full bg-amber-300/60 blur-[1px]"
            style={{
              width: `${4 + (idx % 4) * 2}px`,
              height: `${4 + (idx % 4) * 2}px`,
              left: `${(idx * 6.5 + 4) % 94}%`,
              top: `${(idx * 13 + 12) % 80}%`,
              animationDelay: `${idx * 0.28}s`,
            }}
          />
        ))}
      </div>

      {/* Island Silhouette & Animated Palm Fronds */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
        className={`pointer-events-none absolute bottom-0 left-0 w-full h-44 sm:h-60 transition-opacity duration-700 ${
          screen === 'startup-reveal' && revealPhase === 'dark' ? 'opacity-15' : 'opacity-90'
        }`}
      >
        <path
          fill="#06101f"
          d="M0,256L80,229.3C160,203,320,149,480,165.3C640,181,800,267,960,266.7C1120,267,1280,181,1360,138.7L1440,96L1440,320L0,320Z"
        />
        <path
          fill="#030914"
          d="M0,288L120,266.7C240,245,480,203,720,213.3C960,224,1200,288,1320,304L1440,320L0,320Z"
        />
      </svg>

      {/* Swaying Palm Silhouettes Left & Right */}
      <svg
        aria-hidden="true"
        viewBox="0 0 180 240"
        className="animate-palm-sway pointer-events-none absolute bottom-0 left-2 sm:left-10 h-52 sm:h-72 text-[#050d1a] fill-current opacity-85"
      >
        <path d="M72 240 Q86 150 94 72 L106 74 Q98 152 88 240 Z" />
        <path d="M98 74 Q42 40 12 86 Q56 76 94 82 Z" />
        <path d="M98 74 Q64 20 26 28 Q70 50 96 76 Z" />
        <path d="M100 72 Q146 32 174 68 Q138 64 102 78 Z" />
        <path d="M100 74 Q142 82 162 124 Q128 96 98 84 Z" />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 180 240"
        className="animate-palm-sway pointer-events-none absolute bottom-0 right-2 sm:right-10 h-48 sm:h-64 text-[#050d1a] fill-current opacity-85"
        style={{ animationDelay: '-2.2s' }}
      >
        <path d="M96 240 Q82 150 76 76 L88 74 Q96 150 112 240 Z" />
        <path d="M82 74 Q30 34 6 74 Q46 66 78 80 Z" />
        <path d="M82 74 Q124 22 166 44 Q124 54 84 78 Z" />
        <path d="M84 76 Q134 78 164 114 Q122 92 84 82 Z" />
      </svg>

      {/* STAGE 1 — Initial Atmospheric Splash */}
      {screen === 'startup-ambient' && (
        <div className="relative z-10 flex flex-col items-center px-6 text-center animate-modal-enter">
          <TurboTropicsLogo size="lg" animated />
          <div className="mt-7 flex items-center gap-2 rounded-full border border-white/15 bg-slate-950/60 px-4 py-1.5 text-xs text-slate-200 backdrop-blur-md">
            <Volume2 className="h-3.5 w-3.5 text-cyan-400" />
            <span>Initializing Tropical Soundscape & Lighting</span>
          </div>
        </div>
      )}

      {/* STAGE 2 — Cinematic Logo Reveal */}
      {screen === 'startup-reveal' && (
        <div className="relative z-10 flex w-full max-w-4xl flex-col items-center px-6 text-center">
          {/* Speeding Silhouette Racer Streak */}
          {(revealPhase === 'car' || revealPhase === 'logo') && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-0 -translate-y-1/2 flex items-center"
              style={{ animation: 'streakDash 1.05s cubic-bezier(0.22, 1, 0.36, 1) forwards' }}
            >
              <div className="h-2 w-48 rounded-full bg-gradient-to-r from-transparent via-cyan-400 to-white blur-[2px]" />
              <div className="h-6 w-16 -ml-3 rounded-lg bg-gradient-to-r from-orange-500 to-yellow-300 shadow-[0_0_28px_#22d3ee]" />
            </div>
          )}

          {revealPhase === 'logo' ? (
            <TurboTropicsLogo size="lg" animated />
          ) : (
            <div className="font-tech text-sm tracking-[0.42em] text-amber-200/80 uppercase animate-pulse">
              {revealPhase === 'dark'
                ? 'A Google Antigravity Studio Production'
                : revealPhase === 'island'
                ? 'Sun • Surf • High-Octane Chaos'
                : 'Igniting Twin-Turbo Engines...'}
            </div>
          )}
        </div>
      )}

      {/* STAGE 3 — Genuine Staged Loading Screen */}
      {screen === 'loading' && (
        <div className="relative z-10 flex w-full max-w-xl flex-col items-center px-6 text-center">
          <TurboTropicsLogo size="md" animated={false} />

          <div className="glass-panel mt-8 w-full rounded-2xl p-6">
            <div className="flex items-center justify-between text-xs font-tech tracking-wider uppercase text-cyan-300 mb-2">
              <span className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-400 animate-spin" />
                {loadingProgress.stageLabel}
              </span>
              <span data-testid="loading-percent" className="font-bold text-white">
                {pct}%
              </span>
            </div>

            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-900/90 border border-white/10 p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-orange-500 via-amber-400 to-cyan-400 transition-all duration-75"
                style={{ width: `${Math.max(4, pct)}%` }}
              />
            </div>

            {/* Rotating Vehicle Telemetry Emblem */}
            <div className="mt-4 flex items-center justify-center gap-3 rounded-xl border border-cyan-400/20 bg-slate-900/55 py-2.5 px-4">
              <div className="h-9 w-9 rounded-full border-2 border-dashed border-cyan-400/70 flex items-center justify-center animate-spin" style={{ animationDuration: '5s' }}>
                <div className="h-3 w-5 rounded-sm bg-gradient-to-r from-orange-500 to-amber-300" />
              </div>
              <div className="text-left">
                <div className="font-tech text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                  3D Showroom & Physics Engine
                </div>
                <div className="text-[11px] text-slate-300">
                  4 Vehicle Classes • 6 Biome Tracks • Adaptive Audio
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-left">
              <div className="font-tech text-[11px] font-bold tracking-widest text-amber-400 uppercase mb-1">
                Racer Tip
              </div>
              <p className="text-sm text-slate-200 leading-snug">{LOADING_TIPS[tipIndex]}</p>
            </div>
          </div>
        </div>
      )}

      {/* Skip Intro Button during Stages 1 & 2 */}
      {(screen === 'startup-ambient' || screen === 'startup-reveal') && (
        <button
          type="button"
          data-testid="skip-intro-btn"
          onClick={(e) => {
            e.stopPropagation();
            onUnlockAudio();
            onSkipToLoading();
          }}
          className="btn-secondary absolute bottom-7 right-7 z-20 flex items-center gap-2 rounded-full px-5 py-2.5 text-xs uppercase tracking-wider"
        >
          <span>Skip Intro</span>
          <FastForward className="h-4 w-4 text-cyan-400" />
        </button>
      )}
    </div>
  );
};
