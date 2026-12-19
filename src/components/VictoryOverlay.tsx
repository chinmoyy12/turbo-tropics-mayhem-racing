import React, { useState } from 'react';
import { Award, Check, Coins, Download, Home, RotateCcw, Share2, Trophy } from 'lucide-react';
import { getDriverById } from '../data/drivers';
import { RaceResultSummary } from '../data/types';
import { formatRaceTime, renderShareableResultCardDataUrl } from '../engine/shareCard';

interface VictoryOverlayProps {
  summary: RaceResultSummary;
  selectedDriverId: string;
  onRaceAgain: () => void;
  onBackToMenu: () => void;
}

export const VictoryOverlay: React.FC<VictoryOverlayProps> = ({
  summary,
  selectedDriverId,
  onRaceAgain,
  onBackToMenu,
}) => {
  const [copied, setCopied] = useState(false);
  const [inspectPodium, setInspectPodium] = useState(false);
  const driver = getDriverById(selectedDriverId);
  const isPodium = summary.position <= 3;

  const posTitles = [
    'CHAMPION! 1ST PLACE',
    'RUNNER-UP! 2ND PLACE',
    'PODIUM FINISH! 3RD PLACE',
    '4TH PLACE',
    '5TH PLACE',
    '6TH PLACE',
  ];

  const handleDownloadCard = () => {
    const url = renderShareableResultCardDataUrl(summary);
    if (!url) return;
    const link = document.createElement('a');
    link.href = url;
    link.download = `turbo-tropics-${summary.trackId}-p${summary.position}.png`;
    link.click();
  };

  const handleCopyShare = async () => {
    const text = `TURBO TROPICS: MAYHEM RACING | ${summary.trackName} | P${summary.position}/${summary.totalRacers} | Time ${formatRaceTime(summary.raceTimeMs)} | Best Lap ${formatRaceTime(summary.bestLapMs)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored cleanly
    }
  };

  if (inspectPodium) {
    return (
      <div
        className="fixed inset-x-0 bottom-6 z-30 flex justify-center pointer-events-none px-4"
        data-testid="victory-overlay"
      >
        <div className="pointer-events-auto flex gap-3">
          <button
            type="button"
            onClick={() => setInspectPodium(false)}
            className="btn-secondary rounded-xl px-5 py-2.5 text-xs uppercase"
          >
            Show Results Card
          </button>
          <button
            type="button"
            data-testid="podium-replay-btn"
            onClick={onRaceAgain}
            className="btn-primary flex items-center gap-1.5 rounded-xl px-6 py-2.5 text-xs uppercase"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Race Again</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-30 flex items-end justify-center p-3 sm:p-5 pointer-events-none"
      data-testid="victory-overlay"
    >
      <div className="pointer-events-auto glass-panel animate-modal-enter w-full max-w-4xl max-h-[76vh] overflow-y-auto rounded-2xl p-4 sm:p-6">
        {/* Top Trophy Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3.5">
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-2xl ${
                summary.position === 1
                  ? 'bg-gradient-to-br from-yellow-300 to-orange-500 text-slate-950'
                  : isPodium
                  ? 'bg-gradient-to-br from-cyan-400 to-blue-600 text-slate-950'
                  : 'bg-slate-800 text-slate-200'
              }`}
            >
              <Trophy className="h-7 w-7" />
            </div>
            <div>
              <div className="font-tech text-xs uppercase tracking-widest text-cyan-300">
                {summary.trackName} • {summary.biome}
              </div>
              <h2 className="font-display text-xl sm:text-3xl text-white">
                {posTitles[summary.position - 1] ?? `#${summary.position}`}
              </h2>
              <p className="text-xs italic text-slate-300">
                "{isPodium ? driver.victoryQuote : driver.defeatQuote}"
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {summary.newBestRace && (
              <span className="rounded-full bg-amber-400/20 border border-amber-400/50 px-3 py-1 font-tech text-[11px] font-bold text-amber-300 uppercase">
                New Track Record!
              </span>
            )}
            {summary.leveledUp && (
              <span className="rounded-full bg-cyan-400/20 border border-cyan-400/50 px-3 py-1 font-tech text-[11px] font-bold text-cyan-300 uppercase">
                Level {summary.newLevel} Reached!
              </span>
            )}
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
          {[
            ['Race Time', formatRaceTime(summary.raceTimeMs)],
            ['Best Lap', formatRaceTime(summary.bestLapMs)],
            ['Overtakes', String(summary.overtakes)],
            ['Power-Ups', String(summary.powerUpsUsed)],
            ['Coins', `+${summary.coinsEarned}`],
            ['XP', `+${summary.xpEarned}`],
          ].map(([label, val]) => (
            <div key={label} className="rounded-xl bg-slate-900/75 border border-white/10 p-3">
              <div className="text-[10px] font-tech uppercase text-slate-400">{label}</div>
              <div className="mt-0.5 font-tech text-base font-bold text-white">{val}</div>
            </div>
          ))}
        </div>

        {/* Top 3 Podium Standings */}
        <div className="mt-4">
          <div className="font-tech text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
            Podium Standings
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {summary.podium.map((entry) => (
              <div
                key={entry.position}
                className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 ${
                  entry.isPlayer
                    ? 'border-amber-400 bg-amber-950/30'
                    : 'border-white/10 bg-slate-900/60'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-display text-lg text-amber-300">#{entry.position}</span>
                  <div>
                    <div className="font-tech text-sm font-bold text-white">
                      {entry.name} {entry.isPlayer ? '(YOU)' : ''}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {formatRaceTime(entry.timeMs)}
                    </div>
                  </div>
                </div>
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Unlocked Achievements */}
        {summary.unlockedAchievements.length > 0 && (
          <div className="mt-4 rounded-xl border border-emerald-400/35 bg-emerald-950/30 p-3">
            <div className="flex items-center gap-2 font-tech text-xs font-bold uppercase text-emerald-300 mb-1.5">
              <Award className="h-4 w-4" /> Achievements Unlocked!
            </div>
            <div className="flex flex-wrap gap-2">
              {summary.unlockedAchievements.map((ach) => (
                <div
                  key={ach.id}
                  className="flex items-center gap-2 rounded-lg bg-slate-950/65 px-3 py-1.5 text-xs text-white"
                >
                  <span className="font-bold">{ach.name}</span>
                  <span className="flex items-center gap-0.5 text-amber-300 font-tech">
                    <Coins className="h-3 w-3" /> +{ach.rewardCoins}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="download-result-card-btn"
              onClick={handleDownloadCard}
              className="btn-secondary flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs uppercase"
            >
              <Download className="h-4 w-4 text-cyan-400" />
              <span>Save Card PNG</span>
            </button>
            <button
              type="button"
              data-testid="copy-result-btn"
              onClick={handleCopyShare}
              className="btn-secondary flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs uppercase"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4 text-orange-400" />
                  <span>Copy Summary</span>
                </>
              )}
            </button>
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => setInspectPodium(true)}
              className="btn-secondary rounded-xl px-4 py-2.5 text-xs uppercase"
            >
              Inspect 3D Podium
            </button>
            <button
              type="button"
              data-testid="podium-menu-btn"
              onClick={onBackToMenu}
              className="btn-secondary flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs uppercase"
            >
              <Home className="h-4 w-4" />
              <span>Main Menu</span>
            </button>
            <button
              type="button"
              data-testid="podium-replay-btn"
              onClick={onRaceAgain}
              className="btn-primary flex items-center gap-1.5 rounded-xl px-6 py-2.5 text-xs uppercase"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Race Again</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
