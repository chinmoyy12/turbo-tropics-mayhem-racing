import React from 'react';
import {
  Award,
  Coins,
  Flame,
  Flag,
  Play,
  Settings,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { getDriverById } from '../data/drivers';
import { getTrackById } from '../data/tracks';
import { getVehicleById } from '../data/vehicles';
import { SaveData } from '../data/types';
import { computeLevelFromXp } from '../engine/storage';
import { TurboTropicsLogo } from './Logo';

interface MainMenuProps {
  save: SaveData;
  onPlayQuickRace: () => void;
  onOpenTracks: () => void;
  onOpenGarage: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
  onRevShowcase: () => void;
  onHoverSound: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  save,
  onPlayQuickRace,
  onOpenTracks,
  onOpenGarage,
  onOpenSettings,
  onToggleMute,
  onRevShowcase,
  onHoverSound,
}) => {
  const vehicle = getVehicleById(save.selectedVehicleId);
  const driver = getDriverById(save.selectedDriverId);
  const track = getTrackById(save.selectedTrackId);
  const levelInfo = computeLevelFromXp(save.xp);
  const xpPct = Math.min(100, Math.round((levelInfo.intoLevel / levelInfo.nextReq) * 100));

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-7"
      data-testid="main-menu"
    >
      {/* Top Bar */}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="pointer-events-auto">
          <TurboTropicsLogo size="sm" animated={false} />
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2.5">
          {/* Player Level & XP */}
          <div className="glass-panel flex items-center gap-3 rounded-xl px-3.5 py-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500 to-amber-400 font-tech text-sm font-bold text-slate-950">
              L{levelInfo.level}
            </div>
            <div className="min-w-[84px]">
              <div className="flex items-center justify-between text-[11px] font-tech uppercase tracking-wider text-slate-300">
                <span>Rank XP</span>
                <span>{xpPct}%</span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-amber-400"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Coins Counter */}
          <div
            data-testid="menu-coins"
            className="glass-panel flex items-center gap-2 rounded-xl px-3.5 py-2.5"
          >
            <Coins className="h-4 w-4 text-amber-400" />
            <span className="font-tech text-sm font-bold text-amber-300">
              {save.coins.toLocaleString()}
            </span>
          </div>

          {/* Wins Counter */}
          <div className="glass-panel hidden sm:flex items-center gap-2 rounded-xl px-3.5 py-2.5">
            <Award className="h-4 w-4 text-cyan-400" />
            <span className="font-tech text-sm font-semibold text-white">
              {save.totalWins} Wins
            </span>
          </div>

          {/* Mute Toggle */}
          <button
            type="button"
            data-testid="mute-toggle-btn"
            aria-label={save.audio.muted ? 'Unmute Audio' : 'Mute Audio'}
            onClick={onToggleMute}
            onMouseEnter={onHoverSound}
            className="btn-secondary flex h-10 w-10 items-center justify-center rounded-xl"
          >
            {save.audio.muted ? (
              <VolumeX className="h-4 w-4 text-rose-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-cyan-400" />
            )}
          </button>

          {/* Settings Button */}
          <button
            type="button"
            data-testid="open-settings-btn"
            aria-label="Open Settings"
            onClick={onOpenSettings}
            onMouseEnter={onHoverSound}
            className="btn-secondary flex h-10 items-center gap-2 rounded-xl px-3.5 text-xs uppercase"
          >
            <Settings className="h-4 w-4 text-cyan-400" />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </header>

      {/* Main Content Grid: Left Nav Rail + Bottom Right Showroom Info */}
      <div className="flex flex-col-reverse md:flex-row md:items-end justify-between gap-3 mt-auto">
        {/* Left Navigation Panel */}
        <nav
          aria-label="Main Navigation"
          className="pointer-events-auto flex w-full md:max-w-xs flex-col gap-2.5 animate-modal-enter"
        >
          <button
            type="button"
            data-testid="play-race-btn"
            onClick={onPlayQuickRace}
            onMouseEnter={onHoverSound}
            className="btn-primary flex items-center justify-between rounded-2xl px-5 py-3.5 sm:px-6 sm:py-4 text-left"
          >
            <div>
              <div className="text-base sm:text-lg font-extrabold leading-none">RACE NOW</div>
              <div className="mt-1 text-[11px] font-semibold tracking-wider text-slate-900/80 uppercase">
                {track.name} • {track.laps} Laps
              </div>
            </div>
            <Play className="h-5 w-5 sm:h-6 sm:w-6 fill-slate-950 text-slate-950" />
          </button>

          <div className="grid grid-cols-2 md:grid-cols-1 gap-2.5">
            <button
              type="button"
              data-testid="open-tracks-btn"
              onClick={onOpenTracks}
              onMouseEnter={onHoverSound}
              className="btn-secondary flex items-center justify-between rounded-xl px-4 py-3 text-left"
            >
              <div className="flex items-center gap-2.5">
                <Flag className="h-4 w-4 sm:h-5 sm:w-5 text-cyan-400 shrink-0" />
                <div>
                  <div className="text-xs sm:text-sm font-bold">TRACKS</div>
                  <div className="hidden sm:block text-[11px] text-slate-400">6 Biomes & Difficulty</div>
                </div>
              </div>
              <span className="hidden md:inline font-tech text-xs text-cyan-300 uppercase">6 Tracks</span>
            </button>

            <button
              type="button"
              data-testid="open-garage-btn"
              onClick={onOpenGarage}
              onMouseEnter={onHoverSound}
              className="btn-secondary flex items-center justify-between rounded-xl px-4 py-3 text-left"
            >
              <div className="flex items-center gap-2.5">
                <Wrench className="h-4 w-4 sm:h-5 sm:w-5 text-orange-400 shrink-0" />
                <div>
                  <div className="text-xs sm:text-sm font-bold">GARAGE</div>
                  <div className="hidden sm:block text-[11px] text-slate-400">
                    {vehicle.name} • {driver.name.split(' ')[0]}
                  </div>
                </div>
              </div>
              <span className="hidden md:inline font-tech text-xs text-orange-300 uppercase">Tune</span>
            </button>
          </div>
        </nav>

        {/* Right Live 3D Showcase Pill */}
        <div className="pointer-events-auto glass-panel flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 md:max-w-sm">
          <div className="min-w-0">
            <div className="font-tech text-[10px] sm:text-[11px] uppercase tracking-widest text-cyan-400">
              Active Rig • Drag 3D View
            </div>
            <div className="font-tech text-sm sm:text-base font-bold text-white truncate">{vehicle.name}</div>
            <div className="text-[11px] sm:text-xs text-slate-300 truncate">
              {driver.name} ({driver.abilityName})
            </div>
          </div>

          <button
            type="button"
            data-testid="rev-engine-btn"
            onClick={onRevShowcase}
            onMouseEnter={onHoverSound}
            className="btn-secondary flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs uppercase text-amber-300"
          >
            <Flame className="h-4 w-4 text-orange-400" />
            <span>Rev</span>
          </button>
        </div>
      </div>

      {/* Bottom Controls Hint Bar */}
      <footer className="hidden sm:flex items-center justify-between text-xs text-slate-300/85">
        <div className="glass-panel rounded-full px-4 py-1.5">
          Controls: <span className="text-white font-semibold">WASD / Arrows</span> Drive •{' '}
          <span className="text-cyan-300 font-semibold">Space / Shift</span> Drift •{' '}
          <span className="text-orange-300 font-semibold">N / X</span> Nitro •{' '}
          <span className="text-amber-300 font-semibold">F</span> Power-Up •{' '}
          <span className="text-pink-300 font-semibold">Q</span> Special
        </div>
        <div className="glass-panel rounded-full px-4 py-1.5 font-tech uppercase tracking-wider text-slate-300">
          Turbo Tropics v1.0
        </div>
      </footer>
    </div>
  );
};
