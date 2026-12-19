import React from 'react';
import { Check, Flag, Play, Trophy, X } from 'lucide-react';
import { TRACKS } from '../data/tracks';
import { DifficultyLevel, SaveData } from '../data/types';
import { formatRaceTime } from '../engine/shareCard';

interface TrackSelectModalProps {
  save: SaveData;
  difficulty: DifficultyLevel;
  lapsCount: number;
  onChangeLaps: (laps: number) => void;
  onChangeDifficulty: (diff: DifficultyLevel) => void;
  onSelectTrack: (trackId: string) => void;
  onStartRace: () => void;
  onClose: () => void;
  onHoverSound: () => void;
}

export const TrackSelectModal: React.FC<TrackSelectModalProps> = ({
  save,
  difficulty,
  lapsCount,
  onChangeLaps,
  onChangeDifficulty,
  onSelectTrack,
  onStartRace,
  onClose,
  onHoverSound,
}) => {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-3 sm:p-6 backdrop-blur-sm"
      data-testid="track-select-modal"
    >
      <div className="glass-panel animate-modal-enter flex h-full max-h-[680px] w-full max-w-4xl flex-col rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <Flag className="h-5 w-5 text-cyan-400" />
            <div>
              <h2 className="font-tech text-lg font-bold text-white uppercase">
                Championship Circuits
              </h2>
              <p className="text-xs text-slate-400">
                Choose your biome, set AI intensity & launch to the starting grid
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 mr-2">
              {[1, 3, 5].map((l) => (
                <button
                  key={l}
                  type="button"
                  data-testid={`laps-count-${l}`}
                  onClick={() => onChangeLaps(l)}
                  onMouseEnter={onHoverSound}
                  className={`rounded-lg px-2.5 py-1.5 font-tech text-xs font-bold uppercase transition ${
                    lapsCount === l
                      ? 'bg-cyan-400 text-slate-950'
                      : 'btn-secondary text-slate-300'
                  }`}
                >
                  {l} {l === 1 ? 'Lap' : 'Laps'}
                </button>
              ))}
            </div>
            {(['rookie', 'pro', 'mayhem'] as const).map((d) => (
              <button
                key={d}
                type="button"
                data-testid={`difficulty-${d}`}
                onClick={() => onChangeDifficulty(d)}
                onMouseEnter={onHoverSound}
                className={`rounded-lg px-3 py-1.5 font-tech text-xs font-bold uppercase transition ${
                  difficulty === d
                    ? 'bg-orange-500 text-slate-950'
                    : 'btn-secondary text-slate-300'
                }`}
              >
                {d}
              </button>
            ))}

            <button
              type="button"
              data-testid="close-tracks-btn"
              aria-label="Close Track Selection"
              onClick={onClose}
              className="btn-secondary ml-2 flex h-9 w-9 items-center justify-center rounded-lg"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Track Cards Grid */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {TRACKS.map((track) => {
            const selected = save.selectedTrackId === track.id;
            const rec = save.records[track.id];
            return (
              <button
                key={track.id}
                type="button"
                data-testid={`track-card-${track.id}`}
                onClick={() => onSelectTrack(track.id)}
                onMouseEnter={onHoverSound}
                className={`group flex flex-col overflow-hidden rounded-2xl border text-left transition ${
                  selected
                    ? 'border-cyan-400 bg-slate-900/95 ring-2 ring-cyan-400/35'
                    : 'border-white/10 bg-slate-900/65 hover:border-white/30'
                }`}
              >
                {/* Biome Gradient Preview Banner */}
                <div
                  className="relative h-24 w-full p-3 flex flex-col justify-between"
                  style={{
                    background: `linear-gradient(135deg, ${track.skyTop} 0%, ${track.skyBottom} 100%)`,
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-slate-950/75 px-2.5 py-0.5 font-tech text-[10px] font-bold uppercase text-white">
                      {track.biome}
                    </span>
                    {selected && (
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-cyan-400 text-slate-950">
                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <div className="font-tech text-xs font-bold uppercase tracking-wider text-white drop-shadow">
                    {lapsCount} {lapsCount === 1 ? 'Lap' : 'Laps'} • {track.difficulty}
                  </div>
                </div>

                {/* Details */}
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h3 className="font-tech text-base font-bold text-white">{track.name}</h3>
                    <div className="text-[11px] font-semibold text-cyan-300 uppercase">
                      {track.subtitle}
                    </div>
                    <p className="mt-2 text-xs text-slate-400 leading-snug">{track.description}</p>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-300">
                    <span className="flex items-center gap-1">
                      <Trophy className="h-3.5 w-3.5 text-amber-400" />
                      {rec?.wins ?? 0} Wins
                    </span>
                    <span className="font-tech">
                      Best: {rec?.bestRaceMs ? formatRaceTime(rec.bestRaceMs) : '--:--.--'}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer Launch CTA */}
        <div className="flex items-center justify-between border-t border-white/10 bg-slate-950/60 px-5 py-3.5">
          <div className="text-xs text-slate-300">
            Selected:{' '}
            <span className="font-tech font-bold text-white">
              {TRACKS.find((t) => t.id === save.selectedTrackId)?.name}
            </span>{' '}
            • Difficulty:{' '}
            <span className="font-tech font-bold uppercase text-orange-400">{difficulty}</span>
          </div>

          <button
            type="button"
            data-testid="launch-selected-track-btn"
            onClick={onStartRace}
            className="btn-primary flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm uppercase"
          >
            <Play className="h-4 w-4 fill-slate-950" />
            <span>Start Race</span>
          </button>
        </div>
      </div>
    </div>
  );
};
