import { AchievementDef, PowerUpDef, PowerUpType } from './types';

export const POWERUPS: Record<PowerUpType, PowerUpDef> = {
  coconut: {
    id: 'coconut',
    name: 'Rocket Coconut',
    color: '#fb923c',
    description: 'Fires a homing tropical missile that spins out the racer ahead.',
  },
  shield: {
    id: 'shield',
    name: 'Tiki Shield',
    color: '#22d3ee',
    description: 'Wraps your chassis in an energy dome blocking hazards and strikes.',
  },
  lightning: {
    id: 'lightning',
    name: 'Storm Bolt',
    color: '#facc15',
    description: 'Strikes all rivals ahead with an electric jolt while surging you forward.',
  },
  frost: {
    id: 'frost',
    name: 'Glacier Burst',
    color: '#60a5fa',
    description: 'Drops an icy blast chilling nearby opponents and cutting their grip.',
  },
  shockwave: {
    id: 'shockwave',
    name: 'Seismic Pulse',
    color: '#f43f5e',
    description: 'Emits a kinetic shockwave knocking back adjacent vehicles.',
  },
  magnet: {
    id: 'magnet',
    name: 'Gold Magnet',
    color: '#a855f7',
    description: 'Pulls nearby coins and nitro energy directly to your vehicle.',
  },
};

export const POWERUP_LIST: PowerUpType[] = [
  'coconut',
  'shield',
  'lightning',
  'frost',
  'shockwave',
  'magnet',
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-victory',
    name: 'Island King',
    description: 'Win your first race in any championship track.',
    rewardCoins: 150,
  },
  {
    id: 'drift-master',
    name: 'Apex Legend',
    description: 'Reach a Tier-3 Purple Drift Boost during a race.',
    rewardCoins: 100,
  },
  {
    id: 'turbo-start',
    name: 'Lightning Launch',
    description: 'Nail a Perfect Turbo Start off the countdown.',
    rewardCoins: 75,
  },
  {
    id: 'mayhem-winner',
    name: 'Mayhem Conqueror',
    description: 'Finish 1st on Mayhem difficulty.',
    rewardCoins: 250,
  },
  {
    id: 'power-collector',
    name: 'Arsenal Ace',
    description: 'Use 5 or more power-ups in a single race.',
    rewardCoins: 100,
  },
  {
    id: 'grand-tour',
    name: 'World Tour',
    description: 'Complete races on 3 different biomes.',
    rewardCoins: 200,
  },
];

export const LOADING_TIPS: string[] = [
  'Hold DRIFT (Space / Shift) through turns until sparks turn PURPLE for a massive Tier-3 boost!',
  'Hit GAS right as the countdown ticks from 1 to GO! to trigger a Turbo Start launch.',
  'Chain boost pads with Nitro (N / X) to sustain blistering top speeds down straights.',
  'Your Driver Special Ability (Q) charges faster when drifting, overtaking, and grabbing coins.',
  'Spend race Coins in the Garage to upgrade Engine, Drift, Nitro, and Armor or unlock new rides.',
  'Check Settings anytime to tune individual Music, Engine, SFX, Ambient, and UI audio channels.',
];
