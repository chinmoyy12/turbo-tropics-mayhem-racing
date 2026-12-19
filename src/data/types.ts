export type GameScreen =
  | 'startup-ambient'
  | 'startup-reveal'
  | 'loading'
  | 'menu'
  | 'garage'
  | 'track-select'
  | 'settings'
  | 'race-intro'
  | 'race-countdown'
  | 'racing'
  | 'paused'
  | 'race-finish'
  | 'podium';

export type TrackBiome =
  | 'tropical'
  | 'jungle'
  | 'volcano'
  | 'snow'
  | 'ruins'
  | 'futuristic';

export type VehicleClass = 'buggy' | 'monster' | 'drift' | 'hyper';

export type PowerUpType =
  | 'coconut'
  | 'shield'
  | 'lightning'
  | 'frost'
  | 'shockwave'
  | 'magnet';

export type SpecialAbilityType =
  | 'turbo-wave'
  | 'leaf-shield'
  | 'magma-ram'
  | 'overdrive-surge';

export type EffectQuality = 'low' | 'medium' | 'high';
export type DifficultyLevel = 'rookie' | 'pro' | 'mayhem';
export type CameraMode = 'chase' | 'far' | 'hood';

export interface AudioSettings {
  master: number;
  music: number;
  engine: number;
  sfx: number;
  ambient: number;
  ui: number;
  muted: boolean;
}

export interface GraphicsSettings {
  effectQuality: EffectQuality;
  reducedMotion: boolean;
  cameraShake: number; // 0..1
  skipRepeatRaceIntro: boolean;
  showTouchControls: 'auto' | 'always' | 'off';
  cameraMode: CameraMode;
}

export interface VehicleStats {
  speed: number; // 1..100
  acceleration: number; // 1..100
  handling: number; // 1..100
  drift: number; // 1..100
  nitro: number; // 1..100
}

export interface VehicleUpgradeLevels {
  engine: number; // 0..5
  drift: number; // 0..5
  nitro: number; // 0..5
  armor: number; // 0..5
}

export interface VehicleDef {
  id: string;
  name: string;
  subtitle: string;
  vehicleClass: VehicleClass;
  unlockCost: number;
  baseStats: VehicleStats;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  wheelRadius: number;
  wheelWidth: number;
  chassisLength: number;
  chassisWidth: number;
  chassisHeight: number;
  suspensionRest: number;
  engineProfile: 'buggy' | 'monster' | 'drift' | 'hyper';
  description: string;
}

export interface DriverDef {
  id: string;
  name: string;
  title: string;
  unlockCost: number;
  suitColor: string;
  helmetColor: string;
  visorColor: string;
  skinColor: string;
  ability: SpecialAbilityType;
  abilityName: string;
  abilityDesc: string;
  statBonus: Partial<VehicleStats>;
  victoryQuote: string;
  defeatQuote: string;
}

export interface TrackSurfaceZone {
  tStart: number; // 0..1 along spline
  tEnd: number;
  type: 'water' | 'sand' | 'ice' | 'boost' | 'mud';
  lateralOffset?: number; // -1..1 normalized across width
  lateralSpan?: number;
}

export interface TrackRamp {
  t: number; // 0..1
  widthRatio: number;
  height: number;
  length: number;
}

export interface TrackObstacleDef {
  t: number;
  lateral: number; // -0.7..0.7
  radius: number;
  kind: 'barrel' | 'crab' | 'crystal' | 'boulder' | 'drone';
  moveAmp?: number;
  moveSpeed?: number;
}

export interface TrackDef {
  id: string;
  name: string;
  subtitle: string;
  biome: TrackBiome;
  laps: number;
  roadWidth: number;
  difficulty: string;
  unlockLevel: number;
  description: string;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  sunColor: string;
  ambientColor: string;
  roadColor: string;
  shoulderColor: string;
  curbColorA: string;
  curbColorB: string;
  waterColor: string;
  groundColor: string;
  accentColor: string;
  weather: 'clear' | 'mist' | 'ash' | 'snow' | 'dust' | 'rain';
  controlPoints: Array<[number, number, number]>;
  boostPads: number[]; // t positions 0..1
  ramps: TrackRamp[];
  surfaceZones: TrackSurfaceZone[];
  obstacles: TrackObstacleDef[];
}

export interface PowerUpDef {
  id: PowerUpType;
  name: string;
  color: string;
  description: string;
}

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  rewardCoins: number;
}

export interface TrackRecord {
  bestRaceMs: number | null;
  bestLapMs: number | null;
  wins: number;
}

export interface SaveData {
  version: number;
  introSeen: boolean;
  coins: number;
  xp: number;
  level: number;
  selectedVehicleId: string;
  selectedDriverId: string;
  selectedTrackId: string;
  unlockedVehicles: string[];
  unlockedDrivers: string[];
  upgrades: Record<string, VehicleUpgradeLevels>;
  records: Record<string, TrackRecord>;
  achievements: string[];
  totalRaces: number;
  totalWins: number;
  audio: AudioSettings;
  graphics: GraphicsSettings;
}

export interface RacerHudEntry {
  id: string;
  name: string;
  isPlayer: boolean;
  position: number;
  lap: number;
  progress: number; // total laps + t
  speedKmh: number;
  finished: boolean;
  finishTimeMs: number;
  bestLapMs: number;
  color: string;
  vehicleId: string;
  driverId: string;
  hasShield: boolean;
  isFrozen: boolean;
  isBoosted: boolean;
  mapX: number;
  mapZ: number;
}

export interface HudSnapshot {
  screen: GameScreen;
  trackId: string;
  trackName: string;
  speedKmh: number;
  rpmNorm: number;
  gear: number;
  position: number;
  totalRacers: number;
  lap: number;
  totalLaps: number;
  raceTimeMs: number;
  currentLapMs: number;
  bestLapMs: number | null;
  nitro: number; // 0..100
  isNitroActive: boolean;
  driftTier: 0 | 1 | 2 | 3;
  driftCharge: number; // 0..1
  heldPowerUp: PowerUpType | null;
  specialCharge: number; // 0..100
  specialActive: boolean;
  shieldTimer: number;
  frozenTimer: number;
  countdownValue: '3' | '2' | '1' | 'GO!' | '';
  startBoostPrompt: boolean;
  startBoostResult: 'perfect' | 'good' | 'none';
  finalLapBanner: boolean;
  wrongWay: boolean;
  overtakes: number;
  powerUpsUsed: number;
  coinsCollectedInRace: number;
  eventBanner: string | null;
  minimapPath: Array<[number, number]>;
  racers: RacerHudEntry[];
  fps: number;
  frameTimeMs: number;
  drawCalls: number;
  triangles: number;
}

export interface RaceResultSummary {
  trackId: string;
  trackName: string;
  biome: TrackBiome;
  position: number;
  totalRacers: number;
  raceTimeMs: number;
  bestLapMs: number;
  overtakes: number;
  powerUpsUsed: number;
  coinsEarned: number;
  xpEarned: number;
  newBestRace: boolean;
  newBestLap: boolean;
  unlockedAchievements: AchievementDef[];
  leveledUp: boolean;
  newLevel: number;
  podium: Array<{
    position: number;
    name: string;
    driverId: string;
    vehicleId: string;
    timeMs: number;
    isPlayer: boolean;
    color: string;
  }>;
}

export interface LoadingProgress {
  progress: number; // 0..1
  stageLabel: string;
}

export interface InputState {
  throttle: number; // 0..1
  brake: number; // 0..1
  steer: number; // -1 (right) .. +1 (left) or standard sign handled consistently
  drift: boolean;
  nitro: boolean;
  usePowerUp: boolean;
  useSpecial: boolean;
  reset: boolean;
}
