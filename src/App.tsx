import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  DifficultyLevel,
  GameScreen,
  HudSnapshot,
  LoadingProgress,
  RaceResultSummary,
  SaveData,
} from './data/types';
import { GarageModal } from './components/GarageModal';
import { MainMenu } from './components/MainMenu';
import { RaceHUD } from './components/RaceHUD';
import { SettingsModal } from './components/SettingsModal';
import { StartupSequence } from './components/StartupSequence';
import { TrackSelectModal } from './components/TrackSelectModal';
import { VictoryOverlay } from './components/VictoryOverlay';
import { GameEngine } from './engine/GameEngine';
import { loadSaveData } from './engine/storage';

export const App: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [initialSave] = useState<SaveData>(() => loadSaveData());

  const [save, setSave] = useState<SaveData>(initialSave);
  const [screen, setScreen] = useState<GameScreen>('startup-ambient');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('pro');
  const [lapsCount, setLapsCount] = useState<number>(3);
  const [loadingProgress, setLoadingProgress] = useState<LoadingProgress>({
    progress: 0.04,
    stageLabel: 'Preparing engine pipeline...',
  });
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [raceResult, setRaceResult] = useState<RaceResultSummary | null>(null);
  const [settingsOpenFromPause, setSettingsOpenFromPause] = useState(false);

  // Initialize Three.js Engine once
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const engine = new GameEngine({
      container: el,
      initialSave,
      onHudUpdate: (snap) => setHud(snap),
      onRaceComplete: (summary) => setRaceResult(summary),
      onSaveChange: (next) => setSave(next),
      onScreenChange: (nextScreen) => setScreen(nextScreen),
    });

    engineRef.current = engine;
    engine.setScreen('startup-ambient');

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [initialSave]);

  const unlockAudio = useCallback(() => {
    engineRef.current?.audio.unlock();
  }, []);

  const handleAdvanceToReveal = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.setScreen('startup-reveal');
    eng.audio.playEngineRev();
    window.setTimeout(() => eng.audio.playStartupSting(), 1100);
  }, []);

  const beginAssetLoading = useCallback(async () => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.setScreen('loading');
    await eng.loadAssetsStaged((progress, stageLabel) => {
      setLoadingProgress({ progress, stageLabel });
    });
    eng.updateSave((prev) => ({ ...prev, introSeen: true }));
    window.setTimeout(() => {
      eng.setScreen('menu');
    }, 380);
  }, []);

  const handleToggleMute = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.audio.unlock();
    eng.audio.playUiClick();
    eng.updateSave((prev) => ({
      ...prev,
      audio: { ...prev.audio, muted: !prev.audio.muted },
    }));
  }, []);

  const handlePlayRace = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.audio.unlock();
    eng.audio.playUiClick();
    setRaceResult(null);
    eng.startRace();
  }, []);

  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-[#07111f] ${
        save.graphics.reducedMotion ? 'reduced-motion' : ''
      }`}
    >
      {/* Live WebGL 3D Canvas Host */}
      <div ref={containerRef} className="absolute inset-0 h-full w-full" data-testid="webgl-canvas-host" />

      {/* Stages 1, 2, 3: Cinematic Startup & Functional Loading */}
      {(screen === 'startup-ambient' || screen === 'startup-reveal' || screen === 'loading') && (
        <StartupSequence
          screen={screen}
          introSeen={initialSave.introSeen}
          loadingProgress={loadingProgress}
          onUnlockAudio={unlockAudio}
          onAdvanceToReveal={handleAdvanceToReveal}
          onAdvanceToLoading={beginAssetLoading}
          onSkipToLoading={beginAssetLoading}
        />
      )}

      {/* Stage 4: Live 3D Main Menu */}
      {(screen === 'menu' ||
        screen === 'garage' ||
        screen === 'track-select' ||
        (screen === 'settings' && !settingsOpenFromPause)) && (
        <MainMenu
          save={save}
          onPlayQuickRace={handlePlayRace}
          onOpenTracks={() => {
            unlockAudio();
            engineRef.current?.audio.playUiClick();
            engineRef.current?.setScreen('track-select');
          }}
          onOpenGarage={() => {
            unlockAudio();
            engineRef.current?.audio.playUiClick();
            engineRef.current?.setScreen('garage');
          }}
          onOpenSettings={() => {
            unlockAudio();
            engineRef.current?.audio.playUiClick();
            setSettingsOpenFromPause(false);
            engineRef.current?.setScreen('settings');
          }}
          onToggleMute={handleToggleMute}
          onRevShowcase={() => engineRef.current?.triggerShowroomReact()}
          onHoverSound={() => engineRef.current?.audio.playUiHover()}
        />
      )}

      {/* Garage Modal */}
      {screen === 'garage' && (
        <GarageModal
          save={save}
          onSelectVehicle={(id) => {
            engineRef.current?.audio.playUiClick();
            engineRef.current?.updateSave((prev) => ({ ...prev, selectedVehicleId: id }));
          }}
          onUnlockVehicle={(id, cost) => {
            engineRef.current?.audio.playUnlock();
            engineRef.current?.updateSave((prev) => {
              if (prev.coins < cost || prev.unlockedVehicles.includes(id)) return prev;
              return {
                ...prev,
                coins: prev.coins - cost,
                unlockedVehicles: [...prev.unlockedVehicles, id],
                selectedVehicleId: id,
              };
            });
          }}
          onUpgradeVehicle={(vehicleId, stat, cost) => {
            engineRef.current?.audio.playUnlock();
            engineRef.current?.updateSave((prev) => {
              const curr = prev.upgrades[vehicleId] ?? { engine: 0, drift: 0, nitro: 0, armor: 0 };
              if (prev.coins < cost || curr[stat] >= 5) return prev;
              return {
                ...prev,
                coins: prev.coins - cost,
                upgrades: {
                  ...prev.upgrades,
                  [vehicleId]: { ...curr, [stat]: curr[stat] + 1 },
                },
              };
            });
          }}
          onSelectDriver={(id) => {
            engineRef.current?.audio.playUiClick();
            engineRef.current?.updateSave((prev) => ({ ...prev, selectedDriverId: id }));
          }}
          onUnlockDriver={(id, cost) => {
            engineRef.current?.audio.playUnlock();
            engineRef.current?.updateSave((prev) => {
              if (prev.coins < cost || prev.unlockedDrivers.includes(id)) return prev;
              return {
                ...prev,
                coins: prev.coins - cost,
                unlockedDrivers: [...prev.unlockedDrivers, id],
                selectedDriverId: id,
              };
            });
          }}
          onClose={() => {
            engineRef.current?.audio.playUiClick();
            engineRef.current?.setScreen('menu');
          }}
          onHoverSound={() => engineRef.current?.audio.playUiHover()}
        />
      )}

      {/* Track Selection Modal */}
      {screen === 'track-select' && (
        <TrackSelectModal
          save={save}
          difficulty={difficulty}
          lapsCount={lapsCount}
          onChangeLaps={(l) => {
            engineRef.current?.audio.playUiClick();
            setLapsCount(l);
            engineRef.current?.setLapsOverride(l);
          }}
          onChangeDifficulty={(d) => {
            engineRef.current?.audio.playUiClick();
            setDifficulty(d);
            engineRef.current?.setDifficulty(d);
          }}
          onSelectTrack={(trackId) => {
            engineRef.current?.audio.playUiClick();
            engineRef.current?.updateSave((prev) => ({ ...prev, selectedTrackId: trackId }));
          }}
          onStartRace={handlePlayRace}
          onClose={() => {
            engineRef.current?.audio.playUiClick();
            engineRef.current?.setScreen('menu');
          }}
          onHoverSound={() => engineRef.current?.audio.playUiHover()}
        />
      )}

      {/* Settings Modal */}
      {(screen === 'settings' || settingsOpenFromPause) && (
        <SettingsModal
          save={save}
          onUpdateAudio={(patch) => {
            engineRef.current?.audio.unlock();
            engineRef.current?.updateSave((prev) => ({
              ...prev,
              audio: { ...prev.audio, ...patch },
            }));
          }}
          onUpdateGraphics={(patch) => {
            engineRef.current?.updateSave((prev) => ({
              ...prev,
              graphics: { ...prev.graphics, ...patch },
            }));
          }}
          onClose={() => {
            engineRef.current?.audio.playUiClick();
            if (settingsOpenFromPause) {
              setSettingsOpenFromPause(false);
            } else {
              engineRef.current?.setScreen('menu');
            }
          }}
        />
      )}

      {/* Race HUD (Intro / Countdown / Active Race / Pause) */}
      {(screen === 'race-intro' ||
        screen === 'race-countdown' ||
        screen === 'racing' ||
        screen === 'paused' ||
        screen === 'race-finish') &&
        hud && (
          <RaceHUD
            hud={hud}
            graphics={save.graphics}
            muted={save.audio.muted}
            onSkipIntro={() => engineRef.current?.skipRaceIntro()}
            onPauseToggle={() => engineRef.current?.togglePause()}
            onCycleCamera={() => engineRef.current?.cycleCameraMode()}
            onToggleMute={handleToggleMute}
            onOpenSettings={() => setSettingsOpenFromPause(true)}
            onRestartRace={handlePlayRace}
            onQuitToMenu={() => {
              setSettingsOpenFromPause(false);
              engineRef.current?.setScreen('menu');
            }}
            onTouchInput={(patch) => engineRef.current?.setTouchInput(patch)}
          />
        )}

      {/* Podium & Victory Results Overlay */}
      {screen === 'podium' && raceResult && (
        <VictoryOverlay
          summary={raceResult}
          selectedDriverId={save.selectedDriverId}
          onRaceAgain={handlePlayRace}
          onBackToMenu={() => engineRef.current?.setScreen('menu')}
        />
      )}
    </div>
  );
};

export default App;
