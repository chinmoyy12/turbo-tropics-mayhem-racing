import React from 'react';
import { Monitor, Sliders, Volume2, X } from 'lucide-react';
import { AudioSettings, EffectQuality, GraphicsSettings, SaveData } from '../data/types';

interface SettingsModalProps {
  save: SaveData;
  onUpdateAudio: (patch: Partial<AudioSettings>) => void;
  onUpdateGraphics: (patch: Partial<GraphicsSettings>) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  save,
  onUpdateAudio,
  onUpdateGraphics,
  onClose,
}) => {
  const audioChannels: Array<[keyof Omit<AudioSettings, 'muted'>, string]> = [
    ['master', 'Master Volume'],
    ['music', 'Adaptive Music'],
    ['engine', 'Engine & RPM'],
    ['sfx', 'Race Effects & Weapons'],
    ['ambient', 'Tropical Ambience'],
    ['ui', 'Menu & UI Feedback'],
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-3 sm:p-6 backdrop-blur-sm"
      data-testid="settings-modal"
    >
      <div className="glass-panel animate-modal-enter flex h-full max-h-[660px] w-full max-w-2xl flex-col rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Sliders className="h-5 w-5 text-cyan-400" />
            <h2 className="font-tech text-lg font-bold text-white uppercase">
              Audio, Visuals & Controls
            </h2>
          </div>
          <button
            type="button"
            data-testid="close-settings-btn"
            aria-label="Close Settings"
            onClick={onClose}
            className="btn-secondary flex h-9 w-9 items-center justify-center rounded-lg"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Audio Mixer */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 font-tech text-sm font-bold uppercase text-cyan-300">
                <Volume2 className="h-4 w-4" />
                <span>6-Channel Audio Mixer</span>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  data-testid="setting-mute-checkbox"
                  checked={save.audio.muted}
                  onChange={(e) => onUpdateAudio({ muted: e.target.checked })}
                  className="accent-orange-500 h-4 w-4"
                />
                <span>Mute All</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-white/10 bg-slate-900/60 p-4">
              {audioChannels.map(([key, label]) => (
                <label key={key} className="flex flex-col gap-1.5 text-xs">
                  <div className="flex justify-between text-slate-200">
                    <span>{label}</span>
                    <span className="font-tech font-bold text-cyan-300">
                      {Math.round(save.audio[key] * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    data-testid={`audio-slider-${key}`}
                    value={Math.round(save.audio[key] * 100)}
                    onChange={(e) => onUpdateAudio({ [key]: Number(e.target.value) / 100 })}
                    className="accent-cyan-400 cursor-pointer"
                  />
                </label>
              ))}
            </div>
          </section>

          {/* Visuals & Camera Motion */}
          <section>
            <div className="flex items-center gap-2 font-tech text-sm font-bold uppercase text-orange-300 mb-3">
              <Monitor className="h-4 w-4" />
              <span>Visual Quality & Accessibility</span>
            </div>

            <div className="space-y-4 rounded-xl border border-white/10 bg-slate-900/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-200">Particle & VFX Quality</span>
                <div className="flex gap-1.5">
                  {(['low', 'medium', 'high'] as EffectQuality[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      data-testid={`fx-quality-${q}`}
                      onClick={() => onUpdateGraphics({ effectQuality: q })}
                      className={`rounded-lg px-3 py-1 font-tech text-xs font-bold uppercase cursor-pointer ${
                        save.graphics.effectQuality === q
                          ? 'bg-cyan-400 text-slate-950 border border-cyan-300'
                          : 'bg-slate-900/85 text-slate-300 border border-white/15 hover:border-cyan-400'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex flex-col gap-1.5 text-xs">
                <div className="flex justify-between text-slate-200">
                  <span>Camera Shake Intensity</span>
                  <span className="font-tech font-bold text-orange-300">
                    {Math.round(save.graphics.cameraShake * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  data-testid="camera-shake-slider"
                  value={Math.round(save.graphics.cameraShake * 100)}
                  onChange={(e) =>
                    onUpdateGraphics({ cameraShake: Number(e.target.value) / 100 })
                  }
                  className="accent-orange-500 cursor-pointer"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="flex items-center justify-between rounded-lg bg-slate-950/60 px-3 py-2.5 text-xs text-slate-200 cursor-pointer">
                  <span>Reduced UI Motion</span>
                  <input
                    type="checkbox"
                    data-testid="reduced-motion-checkbox"
                    checked={save.graphics.reducedMotion}
                    onChange={(e) => onUpdateGraphics({ reducedMotion: e.target.checked })}
                    className="accent-cyan-400 h-4 w-4"
                  />
                </label>

                <label className="flex items-center justify-between rounded-lg bg-slate-950/60 px-3 py-2.5 text-xs text-slate-200 cursor-pointer">
                  <span>Skip Repeat Race Intros</span>
                  <input
                    type="checkbox"
                    data-testid="skip-repeat-intro-checkbox"
                    checked={save.graphics.skipRepeatRaceIntro}
                    onChange={(e) =>
                      onUpdateGraphics({ skipRepeatRaceIntro: e.target.checked })
                    }
                    className="accent-cyan-400 h-4 w-4"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-xs text-slate-200">On-Screen Touch Controls</span>
                <div className="flex gap-1.5">
                  {(['auto', 'always', 'off'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onUpdateGraphics({ showTouchControls: mode })}
                      className={`rounded-lg px-3 py-1 font-tech text-xs font-bold uppercase ${
                        save.graphics.showTouchControls === mode
                          ? 'bg-orange-500 text-slate-950'
                          : 'btn-secondary text-slate-300'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
