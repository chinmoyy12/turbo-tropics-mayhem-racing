import { DRIVERS } from '../data/drivers';
import { TRACKS } from '../data/tracks';
import { VEHICLES } from '../data/vehicles';
import {
  AudioSettings,
  GraphicsSettings,
  SaveData,
  VehicleUpgradeLevels,
} from '../data/types';

export const SAVE_STORAGE_KEY = 'turbo_tropics_mayhem_save_v1';

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  master: 0.85,
  music: 0.62,
  engine: 0.68,
  sfx: 0.82,
  ambient: 0.55,
  ui: 0.72,
  muted: false,
};

export const DEFAULT_GRAPHICS_SETTINGS: GraphicsSettings = {
  effectQuality: 'high',
  reducedMotion: false,
  cameraShake: 0.8,
  skipRepeatRaceIntro: false,
  showTouchControls: 'auto',
  cameraMode: 'chase',
};

export function createInitialSaveData(): SaveData {
  const upgrades: Record<string, VehicleUpgradeLevels> = {};
  for (const v of VEHICLES) {
    upgrades[v.id] = { engine: 0, drift: 0, nitro: 0, armor: 0 };
  }

  const records: SaveData['records'] = {};
  for (const t of TRACKS) {
    records[t.id] = { bestRaceMs: null, bestLapMs: null, wins: 0 };
  }

  return {
    version: 1,
    introSeen: false,
    coins: 250,
    xp: 0,
    level: 1,
    selectedVehicleId: VEHICLES[0].id,
    selectedDriverId: DRIVERS[0].id,
    selectedTrackId: TRACKS[0].id,
    unlockedVehicles: VEHICLES.filter((v) => v.unlockCost === 0).map((v) => v.id),
    unlockedDrivers: DRIVERS.filter((d) => d.unlockCost === 0).map((d) => d.id),
    upgrades,
    records,
    achievements: [],
    totalRaces: 0,
    totalWins: 0,
    audio: { ...DEFAULT_AUDIO_SETTINGS },
    graphics: { ...DEFAULT_GRAPHICS_SETTINGS },
  };
}

export function xpRequiredForLevel(level: number): number {
  return 200 + (level - 1) * 150;
}

export function getUpgradeCost(currentLevel: number): number {
  return 100 + currentLevel * 90;
}

export function computeLevelFromXp(xp: number): { level: number; intoLevel: number; nextReq: number } {
  let remaining = Math.max(0, Math.floor(xp));
  let level = 1;
  while (remaining >= xpRequiredForLevel(level)) {
    remaining -= xpRequiredForLevel(level);
    level += 1;
  }
  return {
    level,
    intoLevel: remaining,
    nextReq: xpRequiredForLevel(level),
  };
}

export function loadSaveData(): SaveData {
  const base = createInitialSaveData();
  if (typeof window === 'undefined' || !window.localStorage) {
    return base;
  }
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      ...base,
      ...parsed,
      audio: { ...base.audio, ...(parsed.audio ?? {}) },
      graphics: { ...base.graphics, ...(parsed.graphics ?? {}) },
      upgrades: { ...base.upgrades, ...(parsed.upgrades ?? {}) },
      records: { ...base.records, ...(parsed.records ?? {}) },
      unlockedVehicles: Array.isArray(parsed.unlockedVehicles)
        ? Array.from(new Set([...base.unlockedVehicles, ...parsed.unlockedVehicles]))
        : base.unlockedVehicles,
      unlockedDrivers: Array.isArray(parsed.unlockedDrivers)
        ? Array.from(new Set([...base.unlockedDrivers, ...parsed.unlockedDrivers]))
        : base.unlockedDrivers,
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
    };
  } catch {
    return base;
  }
}

export function persistSaveData(data: SaveData): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
