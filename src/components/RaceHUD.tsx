import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Coins,
  FastForward,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { POWERUPS } from '../data/powerups';
import { getTrackById } from '../data/tracks';
import { GraphicsSettings, HudSnapshot, InputState } from '../data/types';
import { formatRaceTime } from '../engine/shareCard';

interface RaceHUDProps {
  hud: HudSnapshot;
  graphics: GraphicsSettings;
  muted: boolean;
  onSkipIntro: () => void;
  onPauseToggle: () => void;
  onCycleCamera: () => void;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onRestartRace: () => void;
  onQuitToMenu: () => void;
  onTouchInput: (patch: Partial<InputState>) => void;
}

export const RaceHUD: React.FC<RaceHUDProps> = ({
  hud,
  graphics,
  muted,
  onSkipIntro,
  onPauseToggle,
  onCycleCamera,
  onToggleMute,
  onOpenSettings,
  onRestartRace,
  onQuitToMenu,
  onTouchInput,
}) => {
  const [isMobileViewport, setIsMobileViewport] = useState(
    typeof window !== 'undefined' ? window.innerWidth <= 900 : false
  );

  useEffect(() => {
    const onResize = () => setIsMobileViewport(window.innerWidth <= 900);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const showTouch =
    graphics.showTouchControls === 'always' ||
    (graphics.showTouchControls === 'auto' && isMobileViewport);

  const track = getTrackById(hud.trackId);
  const powerUpDef = hud.heldPowerUp ? POWERUPS[hud.heldPowerUp] : null;
  const ordinal = ['ST', 'ND', 'RD', 'TH', 'TH', 'TH'][hud.position - 1] ?? 'TH';

  const touchHoldProps = (patchActive: Partial<InputState>, patchRelease: Partial<InputState>) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      onTouchInput(patchActive);
    },
    onPointerUp: () => onTouchInput(patchRelease),
    onPointerCancel: () => onTouchInput(patchRelease),
    onPointerLeave: () => onTouchInput(patchRelease),
  });

  // 1. Cinematic Race Intro Presentation
  if (hud.screen === 'race-intro') {
    return (
      <div
        className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-6 sm:p-10"
        data-testid="race-intro-overlay"
      >
        <div className="flex justify-between items-start">
          <div className="glass-panel animate-modal-enter rounded-2xl px-6 py-4 max-w-md border-l-4 border-orange-500">
            <div className="font-tech text-xs font-bold uppercase tracking-[0.28em] text-cyan-300">
              {track.biome} circuit • {hud.totalLaps} {hud.totalLaps === 1 ? 'lap' : 'laps'}
            </div>
            <h2 className="font-display text-2xl sm:text-4xl text-white mt-1">{track.name}</h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">{track.subtitle}</p>
          </div>

          <button
            type="button"
            data-testid="skip-race-intro-btn"
            onClick={onSkipIntro}
            className="pointer-events-auto btn-secondary flex items-center gap-2 rounded-full px-5 py-2.5 text-xs uppercase"
          >
            <span>Skip Intro</span>
            <FastForward className="h-4 w-4 text-cyan-400" />
          </button>
        </div>

        <div className="glass-panel self-center rounded-full px-6 py-2 text-xs font-tech uppercase tracking-widest text-amber-300">
          Introducing Starting Grid — 6 Racers Ready
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden" data-testid="race-hud">
      {/* Subtle Nitro Speed Vignette */}
      {hud.isNitroActive && !graphics.reducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 shadow-[inset_0_0_90px_rgba(34,211,238,0.45)] transition-opacity duration-200"
        />
      )}

      {/* Top HUD Bar */}
      <div className="flex items-start justify-between gap-2 p-3 sm:p-5">
        {/* Left: Position, Lap, Timers */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="glass-panel flex items-baseline gap-1 rounded-2xl px-4 py-2">
            <span
              data-testid="hud-position"
              className="font-display text-2xl sm:text-4xl text-amber-400 leading-none"
            >
              {hud.position}
            </span>
            <span className="font-tech text-xs font-bold text-slate-300">
              {ordinal} / {hud.totalRacers}
            </span>
          </div>

          <div className="glass-panel rounded-2xl px-3.5 py-2">
            <div className="font-tech text-[10px] uppercase tracking-wider text-slate-400">Lap</div>
            <div data-testid="hud-lap" className="font-tech text-base sm:text-lg font-bold text-white leading-tight">
              {hud.lap} / {hud.totalLaps}
            </div>
          </div>

          <div className="glass-panel hidden sm:block rounded-2xl px-3.5 py-2">
            <div className="font-tech text-[10px] uppercase tracking-wider text-slate-400">
              Time • Best
            </div>
            <div className="font-tech text-sm font-bold text-cyan-300">
              {formatRaceTime(hud.raceTimeMs)}
              <span className="mx-1.5 text-slate-500">•</span>
              <span className="text-slate-200">
                {hud.bestLapMs ? formatRaceTime(hud.bestLapMs) : '--:--.--'}
              </span>
            </div>
          </div>

          <div className="glass-panel hidden md:flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs text-amber-300 font-tech font-bold">
            <Coins className="h-3.5 w-3.5" />
            <span>+{hud.coinsCollectedInRace}</span>
          </div>
        </div>

        {/* Right: Mini-Map + Action Controls + Telemetry */}
        <div className="flex items-start gap-2">
          {/* Compact Live Mini-Map */}
          <div className="glass-panel hidden sm:block relative h-24 w-28 rounded-xl p-2">
            <div className="text-[9px] font-tech uppercase tracking-wider text-slate-400 mb-0.5">
              Radar
            </div>
            <div className="relative h-16 w-full rounded-lg bg-slate-950/75 border border-white/10 overflow-hidden">
              {hud.minimapPath.length > 2 && (
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 h-full w-full"
                >
                  <polygon
                    points={hud.minimapPath
                      .map(([x, z]) => `${(x * 100).toFixed(1)},${(z * 100).toFixed(1)}`)
                      .join(' ')}
                    fill="none"
                    stroke="rgba(148,163,184,0.45)"
                    strokeWidth="4"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
              {hud.racers.map((r) => (
                <span
                  key={r.id}
                  title={r.name}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${
                    r.isPlayer
                      ? 'h-3 w-3 bg-amber-400 ring-2 ring-white z-10'
                      : 'h-2 w-2 bg-cyan-400/80'
                  }`}
                  style={{
                    left: `${Math.min(92, Math.max(8, r.mapX * 100))}%`,
                    top: `${Math.min(92, Math.max(8, r.mapZ * 100))}%`,
                  }}
                />
              ))}
            </div>
          </div>

          <div className="pointer-events-auto flex flex-col items-end gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="hud-camera-btn"
                aria-label="Switch Camera"
                onClick={onCycleCamera}
                className="btn-secondary flex h-9 w-9 items-center justify-center rounded-xl"
              >
                <Camera className="h-4 w-4 text-cyan-300" />
              </button>
              <button
                type="button"
                data-testid="hud-mute-btn"
                aria-label={muted ? 'Unmute' : 'Mute'}
                onClick={onToggleMute}
                className="btn-secondary flex h-9 w-9 items-center justify-center rounded-xl"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4 text-rose-400" />
                ) : (
                  <Volume2 className="h-4 w-4 text-cyan-300" />
                )}
              </button>
              <button
                type="button"
                data-testid="hud-pause-btn"
                aria-label="Pause Race"
                onClick={onPauseToggle}
                className="btn-secondary flex h-9 w-9 items-center justify-center rounded-xl"
              >
                <Pause className="h-4 w-4 text-orange-400" />
              </button>
            </div>
            <div
              data-testid="hud-fps"
              className="rounded-md bg-slate-950/70 px-2 py-0.5 font-tech text-[10px] text-slate-300 border border-white/10"
            >
              {hud.fps} FPS • {hud.frameTimeMs}ms
            </div>
          </div>
        </div>
      </div>

      {/* Center Banners: Countdown / Wrong Way / Event */}
      <div className="pointer-events-none absolute inset-x-0 top-1/4 flex flex-col items-center gap-3 px-4 text-center">
        {hud.screen === 'race-countdown' && hud.countdownValue && (
          <div key={hud.countdownValue} className="animate-countdown-pop flex flex-col items-center">
            <div
              data-testid="countdown-value"
              className={`font-display text-7xl sm:text-9xl drop-shadow-[0_6px_26px_rgba(0,0,0,0.7)] ${
                hud.countdownValue === 'GO!'
                  ? 'text-emerald-400'
                  : hud.countdownValue === '1'
                  ? 'text-orange-400'
                  : 'text-amber-300'
              }`}
            >
              {hud.countdownValue}
            </div>
            {hud.startBoostPrompt && (
              <div className="mt-2 rounded-full bg-slate-950/85 border border-amber-400/50 px-5 py-1.5 font-tech text-xs font-bold uppercase tracking-widest text-amber-300 animate-pulse">
                Hold GAS now for Turbo Start!
              </div>
            )}
          </div>
        )}

        {hud.wrongWay && (
          <div className="flex items-center gap-2 rounded-xl bg-rose-600/90 px-5 py-2 font-tech text-sm font-bold uppercase tracking-widest text-white shadow-lg animate-bounce">
            <AlertTriangle className="h-5 w-5" />
            <span>Wrong Way! Press R to Reset</span>
          </div>
        )}

        {hud.eventBanner && (
          <div className="rounded-full bg-slate-950/85 border border-cyan-400/50 px-6 py-2 font-tech text-sm sm:text-base font-bold uppercase tracking-widest text-white shadow-[0_0_24px_rgba(34,211,238,0.4)]">
            {hud.eventBanner}
          </div>
        )}
      </div>

      {/* Bottom Telemetry & Power-Up Bar (positioned cleanly above touch controls on mobile) */}
      <div
        className={`absolute inset-x-0 flex items-end justify-between gap-2 px-3 sm:px-6 ${
          showTouch ? 'bottom-36 sm:bottom-6' : 'bottom-4 sm:bottom-6'
        }`}
      >
        {/* Left: Power-Up & Driver Special */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <div
            data-testid="hud-powerup-slot"
            className="glass-panel flex h-12 w-12 sm:h-16 sm:w-16 flex-col items-center justify-center rounded-xl sm:rounded-2xl border-2 shrink-0"
            style={{ borderColor: powerUpDef ? powerUpDef.color : 'rgba(255,255,255,0.14)' }}
          >
            {powerUpDef ? (
              <>
                <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" style={{ color: powerUpDef.color }} />
                <span className="mt-0.5 text-[8px] sm:text-[9px] font-tech font-bold uppercase text-white text-center leading-none px-0.5">
                  {powerUpDef.name.split(' ')[0]}
                </span>
              </>
            ) : (
              <span className="font-tech text-[9px] sm:text-[10px] text-slate-400 uppercase text-center leading-tight">
                Item
              </span>
            )}
          </div>

          <div className="glass-panel rounded-xl sm:rounded-2xl px-2.5 py-2 sm:px-3.5 sm:py-2.5 min-w-[92px] sm:min-w-[116px]">
            <div className="flex items-center justify-between text-[9px] sm:text-[10px] font-tech uppercase text-slate-300 mb-1">
              <span className="flex items-center gap-1">
                <Zap className="h-3 w-3 text-amber-400" />
                SP
              </span>
              <span className="font-bold text-white">{hud.specialCharge}%</span>
            </div>
            <div className="h-1.5 sm:h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full transition-all duration-150 ${
                  hud.specialCharge >= 100 ? 'bg-amber-400 animate-pulse' : 'bg-cyan-400'
                }`}
                style={{ width: `${hud.specialCharge}%` }}
              />
            </div>
            {hud.shieldTimer > 0 && (
              <div className="mt-1 flex items-center gap-1 text-[9px] font-tech text-cyan-300">
                <Shield className="h-3 w-3" /> Shield
              </div>
            )}
          </div>
        </div>

        {/* Right: Speedometer, Nitro & Drift Charge */}
        <div className="glass-panel rounded-xl sm:rounded-2xl px-3 py-2 sm:px-4 sm:py-2.5 min-w-[144px] sm:min-w-[230px]">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span
                data-testid="hud-speed"
                className="font-display text-xl sm:text-4xl text-white leading-none"
              >
                {hud.speedKmh}
              </span>
              <span className="ml-1 font-tech text-[10px] sm:text-xs text-slate-400">KM/H</span>
            </div>
            <div className="font-tech text-[10px] sm:text-xs font-bold text-cyan-300">
              G{hud.gear}
            </div>
          </div>

          {/* Nitro Gauge */}
          <div className="mt-1.5 sm:mt-2">
            <div className="flex justify-between text-[9px] sm:text-[10px] font-tech uppercase text-slate-300 mb-0.5">
              <span className="flex items-center gap-1">
                <Flame className="h-3 w-3 text-orange-400" /> Nitro
              </span>
              <span>{hud.nitro}%</span>
            </div>
            <div className="h-2 sm:h-2.5 w-full overflow-hidden rounded-full bg-slate-900 border border-white/10">
              <div
                className={`h-full transition-all duration-100 ${
                  hud.isNitroActive
                    ? 'bg-gradient-to-r from-cyan-400 to-white'
                    : 'bg-gradient-to-r from-orange-500 to-amber-400'
                }`}
                style={{ width: `${hud.nitro}%` }}
              />
            </div>
          </div>

          {/* Drift Tier Meter */}
          {hud.driftTier > 0 || hud.driftCharge > 0.05 ? (
            <div className="mt-1.5 flex items-center gap-2 text-[10px] font-tech uppercase">
              <span
                className={`font-bold ${
                  hud.driftTier === 3
                    ? 'text-purple-400'
                    : hud.driftTier === 2
                    ? 'text-orange-400'
                    : hud.driftTier === 1
                    ? 'text-cyan-400'
                    : 'text-slate-300'
                }`}
              >
                DRIFT T{hud.driftTier}
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 via-orange-400 to-purple-500"
                  style={{ width: `${Math.min(100, Math.round(hud.driftCharge * 100))}%` }}
                />
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Responsive On-Screen Touch Controls */}
      {showTouch && hud.screen === 'racing' && (
        <div
          data-testid="mobile-touch-controls"
          className="pointer-events-auto fixed inset-x-0 bottom-3 flex items-end justify-between px-3 z-30"
        >
          {/* Left Steering Pad */}
          <div className="flex gap-2">
            <button
              type="button"
              aria-label="Steer Left"
              {...touchHoldProps({ steer: 1 }, { steer: 0 })}
              className="btn-secondary flex h-16 w-16 items-center justify-center rounded-2xl text-lg font-bold active:bg-cyan-400 active:text-slate-950"
            >
              ◀
            </button>
            <button
              type="button"
              aria-label="Steer Right"
              {...touchHoldProps({ steer: -1 }, { steer: 0 })}
              className="btn-secondary flex h-16 w-16 items-center justify-center rounded-2xl text-lg font-bold active:bg-cyan-400 active:text-slate-950"
            >
              ▶
            </button>
          </div>

          {/* Right Pedals & Actions */}
          <div className="flex flex-col items-end gap-2">
            <div className="flex gap-2">
              {hud.heldPowerUp && (
                <button
                  type="button"
                  onClick={() => onTouchInput({ usePowerUp: true })}
                  className="btn-primary rounded-xl px-3 py-2 text-xs"
                >
                  ITEM
                </button>
              )}
              {hud.specialCharge >= 100 && (
                <button
                  type="button"
                  onClick={() => onTouchInput({ useSpecial: true })}
                  className="rounded-xl bg-cyan-400 px-3 py-2 font-tech text-xs font-bold text-slate-950"
                >
                  SPECIAL
                </button>
              )}
              <button
                type="button"
                {...touchHoldProps({ nitro: true }, { nitro: false })}
                className="btn-secondary rounded-xl px-3 py-2 text-xs text-cyan-300"
              >
                NITRO
              </button>
              <button
                type="button"
                {...touchHoldProps({ drift: true }, { drift: false })}
                className="btn-secondary rounded-xl px-3 py-2 text-xs text-orange-300"
              >
                DRIFT
              </button>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                {...touchHoldProps({ brake: 1 }, { brake: 0 })}
                className="btn-secondary flex h-14 w-16 items-center justify-center rounded-2xl text-xs font-bold text-rose-300"
              >
                BRAKE
              </button>
              <button
                type="button"
                {...touchHoldProps({ throttle: 1 }, { throttle: 0 })}
                className="btn-primary flex h-14 w-20 items-center justify-center rounded-2xl text-sm font-extrabold"
              >
                GAS
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {hud.screen === 'paused' && (
        <div
          className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
          data-testid="pause-modal"
        >
          <div className="glass-panel animate-modal-enter w-full max-w-sm rounded-2xl p-6 text-center">
            <h2 className="font-display text-3xl text-white">PAUSED</h2>
            <p className="mt-1 text-xs text-slate-400">{track.name} • Lap {hud.lap}/{hud.totalLaps}</p>

            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                data-testid="resume-race-btn"
                onClick={onPauseToggle}
                className="btn-primary flex items-center justify-center gap-2 rounded-xl py-3 text-sm uppercase"
              >
                <Play className="h-4 w-4 fill-slate-950" /> Resume Race
              </button>
              <button
                type="button"
                data-testid="restart-race-btn"
                onClick={onRestartRace}
                className="btn-secondary flex items-center justify-center gap-2 rounded-xl py-3 text-sm uppercase"
              >
                <RotateCcw className="h-4 w-4 text-cyan-400" /> Restart Track
              </button>
              <button
                type="button"
                data-testid="pause-settings-btn"
                onClick={onOpenSettings}
                className="btn-secondary flex items-center justify-center gap-2 rounded-xl py-3 text-sm uppercase"
              >
                <Settings className="h-4 w-4 text-orange-400" /> Audio & Settings
              </button>
              <button
                type="button"
                data-testid="quit-to-menu-btn"
                onClick={onQuitToMenu}
                className="btn-secondary rounded-xl py-3 text-sm uppercase text-rose-300"
              >
                Exit to Main Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
