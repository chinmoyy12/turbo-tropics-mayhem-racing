import { VehicleDef, VehicleStats, VehicleUpgradeLevels } from './types';

export const VEHICLES: VehicleDef[] = [
  {
    id: 'tropic-runner',
    name: 'Tropic Runner',
    subtitle: 'Agile Dune Buggy',
    vehicleClass: 'buggy',
    unlockCost: 0,
    baseStats: {
      speed: 74,
      acceleration: 84,
      handling: 86,
      drift: 82,
      nitro: 76,
    },
    primaryColor: '#ff5e1a',
    secondaryColor: '#fff2cc',
    accentColor: '#00e5ff',
    wheelRadius: 0.56,
    wheelWidth: 0.38,
    chassisLength: 3.4,
    chassisWidth: 1.95,
    chassisHeight: 0.85,
    suspensionRest: 0.42,
    engineProfile: 'buggy',
    description:
      'Lightweight tubular island buggy with crisp off-road suspension and snappy drift initiation.',
  },
  {
    id: 'kona-crusher',
    name: 'Kona Crusher',
    subtitle: 'Heavy Monster Kart',
    vehicleClass: 'monster',
    unlockCost: 0,
    baseStats: {
      speed: 79,
      acceleration: 74,
      handling: 70,
      drift: 72,
      nitro: 84,
    },
    primaryColor: '#16a34a',
    secondaryColor: '#1f2937',
    accentColor: '#facc15',
    wheelRadius: 0.72,
    wheelWidth: 0.52,
    chassisLength: 3.7,
    chassisWidth: 2.35,
    chassisHeight: 1.05,
    suspensionRest: 0.55,
    engineProfile: 'monster',
    description:
      'Twin-supercharged V8 island bruiser that shrugs off collisions and powers through water and sand.',
  },
  {
    id: 'riptide-gt',
    name: 'Riptide GT',
    subtitle: 'Aero Drift Coupe',
    vehicleClass: 'drift',
    unlockCost: 350,
    baseStats: {
      speed: 86,
      acceleration: 80,
      handling: 84,
      drift: 94,
      nitro: 82,
    },
    primaryColor: '#0284c7',
    secondaryColor: '#f8fafc',
    accentColor: '#ff2e93',
    wheelRadius: 0.5,
    wheelWidth: 0.36,
    chassisLength: 3.85,
    chassisWidth: 2.05,
    chassisHeight: 0.76,
    suspensionRest: 0.34,
    engineProfile: 'drift',
    description:
      'Widebody coastal coupe tuned for razor-sharp power slides and lightning-fast tier-3 drift charges.',
  },
  {
    id: 'volt-apex',
    name: 'Volt Apex',
    subtitle: 'Hyper Plasma Racer',
    vehicleClass: 'hyper',
    unlockCost: 750,
    baseStats: {
      speed: 95,
      acceleration: 90,
      handling: 88,
      drift: 86,
      nitro: 94,
    },
    primaryColor: '#6d28d9',
    secondaryColor: '#0f172a',
    accentColor: '#22d3ee',
    wheelRadius: 0.52,
    wheelWidth: 0.4,
    chassisLength: 3.95,
    chassisWidth: 2.1,
    chassisHeight: 0.72,
    suspensionRest: 0.35,
    engineProfile: 'hyper',
    description:
      'Experimental twin-turbine electric prototype engineered for staggering top speed and extended nitro burn.',
  },
];

export function getVehicleById(id: string): VehicleDef {
  return VEHICLES.find((v) => v.id === id) ?? VEHICLES[0];
}

export function getUpgradedStats(
  vehicle: VehicleDef,
  upgrades: VehicleUpgradeLevels | undefined
): VehicleStats {
  const u = upgrades ?? { engine: 0, drift: 0, nitro: 0, armor: 0 };
  return {
    speed: Math.min(100, vehicle.baseStats.speed + u.engine * 2.5),
    acceleration: Math.min(100, vehicle.baseStats.acceleration + u.engine * 2.2),
    handling: Math.min(100, vehicle.baseStats.handling + u.drift * 1.8),
    drift: Math.min(100, vehicle.baseStats.drift + u.drift * 2.4),
    nitro: Math.min(100, vehicle.baseStats.nitro + u.nitro * 2.5),
  };
}
