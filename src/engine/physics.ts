import * as THREE from 'three';
import { getDriverById } from '../data/drivers';
import { POWERUP_LIST } from '../data/powerups';
import { getUpgradedStats, getVehicleById } from '../data/vehicles';
import {
  DifficultyLevel,
  InputState,
  PowerUpType,
  SaveData,
  TrackDef,
} from '../data/types';

export interface SplineSample {
  t: number;
  point: THREE.Vector3;
  tangent: THREE.Vector3;
  right: THREE.Vector3;
  curvature: number;
}

export interface TrackCourseData {
  track: TrackDef;
  curve: THREE.CatmullRomCurve3;
  samples: SplineSample[];
  totalLength: number;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

export interface PickupEntity {
  id: number;
  kind: 'powerup' | 'coin';
  t: number;
  lateral: number;
  position: THREE.Vector3;
  respawnTimer: number;
}

export interface ObstacleEntity {
  id: number;
  t: number;
  baseLateral: number;
  lateral: number;
  radius: number;
  kind: TrackDef['obstacles'][number]['kind'];
  moveAmp: number;
  moveSpeed: number;
  position: THREE.Vector3;
}

export interface ProjectileEntity {
  id: number;
  ownerId: string;
  targetId: string | null;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  life: number;
  color: string;
}

export interface RacerState {
  id: string;
  name: string;
  isPlayer: boolean;
  vehicleId: string;
  driverId: string;
  color: string;

  // Spatial physics
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  heading: number; // yaw radians, 0 = +Z? Let's define forward = (sin(heading), 0, cos(heading))
  speed: number; // m/s signed
  verticalVel: number;
  grounded: boolean;
  airTime: number;

  // Track progress & checkpoints
  trackT: number;
  lateralOffset: number;
  lap: number; // 1..totalLaps
  sectorMask: number; // bitmask of sectors 0..3 passed this lap
  totalProgress: number; // (lap - 1) + trackT
  lapStartMs: number;
  bestLapMs: number;
  finished: boolean;
  finishTimeMs: number;
  positionRank: number;
  wrongWay: boolean;

  // Drift & boost
  isDrifting: boolean;
  driftDir: -1 | 0 | 1;
  driftCharge: number; // 0..1.2
  driftTier: 0 | 1 | 2 | 3;
  nitro: number; // 0..100
  isNitroActive: boolean;
  boostTimer: number;
  boostStrength: number;

  // Combat / Power-ups / Special
  heldPowerUp: PowerUpType | null;
  shieldTimer: number;
  frozenTimer: number;
  spinTimer: number;
  hitFlashTimer: number;
  specialCharge: number; // 0..100
  specialTimer: number;
  powerUpsUsed: number;
  coinsCollected: number;

  // Animation telemetry
  wheelSpin: number;
  steerAngle: number;
  bodyRoll: number;
  bodyPitch: number;
  suspensionOffset: number;
  suspensionVel: number;
  gear: number;
  rpmNorm: number;
  characterMood: 'idle' | 'steer' | 'boost' | 'shock' | 'victory' | 'defeat' | 'special';
  lastLandingStrength: number;
  lastCollisionStrength: number;

  // AI parameters
  aiTargetLane: number;
  aiLaneTimer: number;
  aiBaseSkill: number;
}

export interface PhysicsEvents {
  playedStartBoost: 'perfect' | 'good' | null;
  pickupCoin: boolean;
  pickupPowerUp: boolean;
  usedPowerUp: PowerUpType | null;
  usedSpecial: boolean;
  jumped: boolean;
  landed: number;
  crashed: number;
  boostPad: boolean;
  driftReleaseTier: 0 | 1 | 2 | 3;
  lapCompleted: { lap: number; isFinal: boolean } | null;
  overtook: boolean;
  explosionAt: THREE.Vector3 | null;
  playerFinished: boolean;
}

const SAMPLE_COUNT = 420;

export function buildCourseData(track: TrackDef): TrackCourseData {
  const vectors = track.controlPoints.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(vectors, true, 'catmullrom', 0.45);
  const totalLength = curve.getLength();
  const samples: SplineSample[] = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const t = i / SAMPLE_COUNT;
    const point = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();

    minX = Math.min(minX, point.x);
    maxX = Math.max(maxX, point.x);
    minZ = Math.min(minZ, point.z);
    maxZ = Math.max(maxZ, point.z);

    samples.push({ t, point, tangent, right, curvature: 0 });
  }

  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const prev = samples[(i - 2 + SAMPLE_COUNT) % SAMPLE_COUNT];
    const next = samples[(i + 2) % SAMPLE_COUNT];
    const angleDiff = prev.tangent.angleTo(next.tangent);
    samples[i].curvature = angleDiff;
  }

  return {
    track,
    curve,
    samples,
    totalLength,
    bounds: {
      minX: minX - 40,
      maxX: maxX + 40,
      minZ: minZ - 40,
      maxZ: maxZ + 40,
    },
  };
}

export function sampleCourseAtT(course: TrackCourseData, rawT: number): SplineSample {
  const t = ((rawT % 1) + 1) % 1;
  const idxF = t * SAMPLE_COUNT;
  const idx0 = Math.floor(idxF) % SAMPLE_COUNT;
  const idx1 = (idx0 + 1) % SAMPLE_COUNT;
  const alpha = idxF - Math.floor(idxF);

  const a = course.samples[idx0];
  const b = course.samples[idx1];

  const point = new THREE.Vector3().lerpVectors(a.point, b.point, alpha);
  const tangent = new THREE.Vector3().lerpVectors(a.tangent, b.tangent, alpha).normalize();
  const right = new THREE.Vector3().lerpVectors(a.right, b.right, alpha).normalize();
  return {
    t,
    point,
    tangent,
    right,
    curvature: THREE.MathUtils.lerp(a.curvature, b.curvature, alpha),
  };
}

export function findNearestTrackSample(
  course: TrackCourseData,
  pos: THREE.Vector3,
  hintT?: number
): { sample: SplineSample; lateral: number; distSq: number } {
  let bestIdx = 0;
  let bestDistSq = Infinity;

  if (hintT !== undefined) {
    const center = Math.floor((((hintT % 1) + 1) % 1) * SAMPLE_COUNT);
    const windowRadius = 28;
    for (let offset = -windowRadius; offset <= windowRadius; offset++) {
      const i = (center + offset + SAMPLE_COUNT) % SAMPLE_COUNT;
      const s = course.samples[i];
      const dx = pos.x - s.point.x;
      const dz = pos.z - s.point.z;
      const d = dx * dx + dz * dz;
      if (d < bestDistSq) {
        bestDistSq = d;
        bestIdx = i;
      }
    }
  }

  // Fallback global search if far from hint (e.g. reset or large teleport)
  if (hintT === undefined || bestDistSq > course.track.roadWidth * course.track.roadWidth * 4) {
    bestDistSq = Infinity;
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const s = course.samples[i];
      const dx = pos.x - s.point.x;
      const dz = pos.z - s.point.z;
      const d = dx * dx + dz * dz;
      if (d < bestDistSq) {
        bestDistSq = d;
        bestIdx = i;
      }
    }
  }

  // Refine continuously between idx-1, idx, idx+1
  const prev = course.samples[(bestIdx - 1 + SAMPLE_COUNT) % SAMPLE_COUNT];
  const curr = course.samples[bestIdx];
  const next = course.samples[(bestIdx + 1) % SAMPLE_COUNT];

  const toPos = new THREE.Vector3(pos.x - curr.point.x, 0, pos.z - curr.point.z);
  const segPrev = curr.point.distanceTo(prev.point);
  const segNext = curr.point.distanceTo(next.point);
  const projForward = toPos.dot(curr.tangent);

  let refinedT = curr.t;
  if (projForward > 0 && segNext > 0.001) {
    refinedT = curr.t + Math.min(0.95, projForward / segNext) / SAMPLE_COUNT;
  } else if (projForward < 0 && segPrev > 0.001) {
    refinedT = curr.t + Math.max(-0.95, projForward / segPrev) / SAMPLE_COUNT;
  }

  const sample = sampleCourseAtT(course, refinedT);
  const delta = new THREE.Vector3(pos.x - sample.point.x, 0, pos.z - sample.point.z);
  const lateral = delta.dot(sample.right);

  return { sample, lateral, distSq: bestDistSq };
}

export function getGroundElevationAt(
  course: TrackCourseData,
  t: number,
  lateral: number,
  baseY: number
): number {
  const halfW = course.track.roadWidth * 0.5;
  let rampLift = 0;
  for (const r of course.track.ramps) {
    const tWidth = r.length / course.totalLength;
    const dt = wrapSignedDelta(t, r.t);
    if (Math.abs(dt) <= tWidth * 0.5 && Math.abs(lateral) <= halfW * r.widthRatio) {
      const localPhase = (dt + tWidth * 0.5) / tWidth; // 0..1
      rampLift = Math.max(rampLift, localPhase * r.height);
    }
  }
  return baseY + rampLift;
}

export function getSurfaceTypeAt(
  track: TrackDef,
  t: number,
  lateral: number
): 'asphalt' | 'water' | 'sand' | 'ice' | 'mud' | 'boost' {
  const halfW = track.roadWidth * 0.5;
  const normLat = lateral / Math.max(1, halfW);

  for (const bp of track.boostPads) {
    if (Math.abs(wrapSignedDelta(t, bp)) < 0.011 && Math.abs(normLat) < 0.45) {
      return 'boost';
    }
  }

  for (const z of track.surfaceZones) {
    if (isTInRange(t, z.tStart, z.tEnd)) {
      const center = z.lateralOffset ?? 0;
      const halfSpan = (z.lateralSpan ?? 1) * 0.5;
      if (Math.abs(normLat - center) <= halfSpan) {
        return z.type;
      }
    }
  }
  return 'asphalt';
}

export function isTInRange(t: number, start: number, end: number): boolean {
  if (start <= end) return t >= start && t <= end;
  return t >= start || t <= end;
}

export function wrapSignedDelta(a: number, b: number): number {
  let d = a - b;
  while (d > 0.5) d -= 1;
  while (d < -0.5) d += 1;
  return d;
}

export function createGridRacers(
  course: TrackCourseData,
  save: SaveData,
  difficulty: DifficultyLevel
): RacerState[] {
  const racers: RacerState[] = [];
  const vehicleIds = ['tropic-runner', 'kona-crusher', 'riptide-gt', 'volt-apex'];
  const driverIds = ['kai', 'mira', 'brutus', 'nova'];
  const aiNames = ['Koa Blaze', 'Sienna Drift', 'Tiki Rex', 'Aurelia V', 'Zephyr Nine'];
  const aiColors = ['#f43f5e', '#10b981', '#eab308', '#3b82f6', '#ec4899'];

  const diffSkill = difficulty === 'rookie' ? 0.84 : difficulty === 'pro' ? 0.94 : 1.03;

  // 6 grid slots: player starts at slot 5 (front-mid pack or 6th for exciting overtakes!)
  const totalSlots = 6;
  for (let slot = 0; slot < totalSlots; slot++) {
    const isPlayer = slot === totalSlots - 1;
    const row = Math.floor(slot / 2);
    const col = slot % 2 === 0 ? -1 : 1;
    const startT = (1 - 0.015 - row * 0.013) % 1;
    const lateral = col * 3.2;

    const sample = sampleCourseAtT(course, startT);
    const pos = sample.point.clone().addScaledVector(sample.right, lateral);
    const heading = Math.atan2(sample.tangent.x, sample.tangent.z);

    const vId = isPlayer ? save.selectedVehicleId : vehicleIds[slot % vehicleIds.length];
    const dId = isPlayer ? save.selectedDriverId : driverIds[slot % driverIds.length];
    const vehicle = getVehicleById(vId);
    const driver = getDriverById(dId);

    racers.push({
      id: isPlayer ? 'player' : `ai-${slot}`,
      name: isPlayer ? driver.name.split(' ')[0] : aiNames[slot],
      isPlayer,
      vehicleId: vId,
      driverId: dId,
      color: isPlayer ? vehicle.primaryColor : aiColors[slot],
      position: pos,
      velocity: new THREE.Vector3(),
      heading,
      speed: 0,
      verticalVel: 0,
      grounded: true,
      airTime: 0,
      trackT: startT,
      lateralOffset: lateral,
      lap: 1,
      sectorMask: 0,
      totalProgress: startT - 1, // behind finish line before start
      lapStartMs: 0,
      bestLapMs: Infinity,
      finished: false,
      finishTimeMs: 0,
      positionRank: slot + 1,
      wrongWay: false,
      isDrifting: false,
      driftDir: 0,
      driftCharge: 0,
      driftTier: 0,
      nitro: 55,
      isNitroActive: false,
      boostTimer: 0,
      boostStrength: 0,
      heldPowerUp: null,
      shieldTimer: 0,
      frozenTimer: 0,
      spinTimer: 0,
      hitFlashTimer: 0,
      specialCharge: 25,
      specialTimer: 0,
      powerUpsUsed: 0,
      coinsCollected: 0,
      wheelSpin: 0,
      steerAngle: 0,
      bodyRoll: 0,
      bodyPitch: 0,
      suspensionOffset: 0,
      suspensionVel: 0,
      gear: 1,
      rpmNorm: 0.1,
      characterMood: 'idle',
      lastLandingStrength: 0,
      lastCollisionStrength: 0,
      aiTargetLane: (slot % 3 - 1) * 3.0,
      aiLaneTimer: 1 + slot * 0.4,
      aiBaseSkill: diffSkill + (slot % 3) * 0.02,
    });
  }
  return racers;
}

export function createTrackPickups(course: TrackCourseData): PickupEntity[] {
  const pickups: PickupEntity[] = [];
  let id = 1;

  // Power-up boxes in rows of 3 at 5 strategic intervals
  const boxTList = [0.12, 0.3, 0.5, 0.7, 0.89];
  for (const t of boxTList) {
    const sample = sampleCourseAtT(course, t);
    for (const latNorm of [-0.42, 0, 0.42]) {
      const lat = latNorm * (course.track.roadWidth * 0.5);
      const pos = sample.point.clone().addScaledVector(sample.right, lat);
      pos.y += 1.25;
      pickups.push({
        id: id++,
        kind: 'powerup',
        t,
        lateral: lat,
        position: pos,
        respawnTimer: 0,
      });
    }
  }

  // Coin arcs along sweeping curves
  for (let i = 0; i < 18; i++) {
    const t = (0.06 + i * 0.05) % 1;
    const sample = sampleCourseAtT(course, t);
    const lat = Math.sin(i * 1.4) * (course.track.roadWidth * 0.25);
    const pos = sample.point.clone().addScaledVector(sample.right, lat);
    pos.y += 0.95;
    pickups.push({
      id: id++,
      kind: 'coin',
      t,
      lateral: lat,
      position: pos,
      respawnTimer: 0,
    });
  }

  return pickups;
}

export function createTrackObstacles(course: TrackCourseData): ObstacleEntity[] {
  return course.track.obstacles.map((obs, idx) => {
    const sample = sampleCourseAtT(course, obs.t);
    const lat = obs.lateral * (course.track.roadWidth * 0.5);
    const pos = sample.point.clone().addScaledVector(sample.right, lat);
    return {
      id: idx + 1,
      t: obs.t,
      baseLateral: lat,
      lateral: lat,
      radius: obs.radius,
      kind: obs.kind,
      moveAmp: (obs.moveAmp ?? 0) * (course.track.roadWidth * 0.5),
      moveSpeed: obs.moveSpeed ?? 0,
      position: pos,
    };
  });
}

export function computeAiInput(
  racer: RacerState,
  course: TrackCourseData,
  playerProgress: number,
  dt: number
): InputState {
  racer.aiLaneTimer -= dt;
  if (racer.aiLaneTimer <= 0) {
    racer.aiLaneTimer = 1.6 + Math.random() * 2.2;
    racer.aiTargetLane = (Math.random() - 0.5) * (course.track.roadWidth * 0.52);
  }

  const lookAheadT = (racer.trackT + 0.032) % 1;
  const targetSample = sampleCourseAtT(course, lookAheadT);
  const targetPos = targetSample.point.clone().addScaledVector(targetSample.right, racer.aiTargetLane);

  const toTargetX = targetPos.x - racer.position.x;
  const toTargetZ = targetPos.z - racer.position.z;
  const desiredHeading = Math.atan2(toTargetX, toTargetZ);
  let angleErr = desiredHeading - racer.heading;
  while (angleErr > Math.PI) angleErr -= Math.PI * 2;
  while (angleErr < -Math.PI) angleErr += Math.PI * 2;

  // Mild rubber-banding so races stay thrilling
  const gap = playerProgress - racer.totalProgress;
  let throttle = 0.94 * racer.aiBaseSkill;
  if (gap > 0.14) throttle = Math.min(1.06, throttle + 0.12);
  if (gap < -0.22) throttle = Math.max(0.76, throttle - 0.12);

  const steer = THREE.MathUtils.clamp(angleErr * 2.2, -1, 1);
  const sharpTurn = Math.abs(angleErr) > 0.42 && racer.speed > 26;
  const useNitro = racer.nitro > 45 && Math.abs(angleErr) < 0.2 && gap > 0.04;
  const usePowerUp = racer.heldPowerUp !== null && Math.random() < dt * 0.45;

  return {
    throttle: Math.min(1, throttle),
    brake: 0,
    steer,
    drift: sharpTurn,
    nitro: useNitro,
    usePowerUp,
    useSpecial: racer.specialCharge >= 100 && Math.random() < dt * 0.5,
    reset: false,
  };
}

export function stepRacePhysics(params: {
  course: TrackCourseData;
  racers: RacerState[];
  pickups: PickupEntity[];
  obstacles: ObstacleEntity[];
  projectiles: ProjectileEntity[];
  playerInput: InputState;
  save: SaveData;
  raceTimeMs: number;
  simTimeSec: number;
  dt: number;
}): PhysicsEvents {
  const {
    course,
    racers,
    pickups,
    obstacles,
    projectiles,
    playerInput,
    save,
    raceTimeMs,
    simTimeSec,
    dt,
  } = params;

  const events: PhysicsEvents = {
    playedStartBoost: null,
    pickupCoin: false,
    pickupPowerUp: false,
    usedPowerUp: null,
    usedSpecial: false,
    jumped: false,
    landed: 0,
    crashed: 0,
    boostPad: false,
    driftReleaseTier: 0,
    lapCompleted: null,
    overtook: false,
    explosionAt: null,
    playerFinished: false,
  };

  const player = racers.find((r) => r.isPlayer) ?? racers[0];
  const prevPlayerRank = player.positionRank;

  // Update moving obstacles
  for (const obs of obstacles) {
    if (obs.moveAmp > 0) {
      obs.lateral = obs.baseLateral + Math.sin(simTimeSec * obs.moveSpeed) * obs.moveAmp;
    }
    const sample = sampleCourseAtT(course, obs.t);
    obs.position.copy(sample.point).addScaledVector(sample.right, obs.lateral);
  }

  // Respawn pickups
  for (const p of pickups) {
    if (p.respawnTimer > 0) {
      p.respawnTimer = Math.max(0, p.respawnTimer - dt);
    }
  }

  const halfRoad = course.track.roadWidth * 0.5;

  // Step each racer
  for (const racer of racers) {
    racer.lastLandingStrength = 0;
    racer.lastCollisionStrength = 0;

    const vehicle = getVehicleById(racer.vehicleId);
    const driver = getDriverById(racer.driverId);
    const upgrades = racer.isPlayer ? save.upgrades[racer.vehicleId] : undefined;
    const stats = getUpgradedStats(vehicle, upgrades);

    const maxSpeed =
      (34 + (stats.speed + (driver.statBonus.speed ?? 0)) * 0.24) *
      (racer.isPlayer ? 1.0 : racer.aiBaseSkill);
    const accelForce = 22 + (stats.acceleration + (driver.statBonus.acceleration ?? 0)) * 0.28;
    const handlingRate = 1.65 + (stats.handling + (driver.statBonus.handling ?? 0)) * 0.015;
    const driftChargeRate = 0.34 + (stats.drift + (driver.statBonus.drift ?? 0)) * 0.004;
    const nitroDrainRate = 24 - (stats.nitro + (driver.statBonus.nitro ?? 0)) * 0.08;

    const input: InputState = racer.finished
      ? computeAiInput(racer, course, player.totalProgress, dt)
      : racer.isPlayer
      ? playerInput
      : computeAiInput(racer, course, player.totalProgress, dt);

    // Timers
    if (racer.boostTimer > 0) racer.boostTimer = Math.max(0, racer.boostTimer - dt);
    if (racer.shieldTimer > 0) racer.shieldTimer = Math.max(0, racer.shieldTimer - dt);
    if (racer.frozenTimer > 0) racer.frozenTimer = Math.max(0, racer.frozenTimer - dt);
    if (racer.spinTimer > 0) racer.spinTimer = Math.max(0, racer.spinTimer - dt);
    if (racer.hitFlashTimer > 0) racer.hitFlashTimer = Math.max(0, racer.hitFlashTimer - dt);
    if (racer.specialTimer > 0) racer.specialTimer = Math.max(0, racer.specialTimer - dt);

    // Passive special recharge
    if (!racer.finished) {
      racer.specialCharge = Math.min(100, racer.specialCharge + dt * 2.2);
    }

    // Surface detection
    const surface = getSurfaceTypeAt(course.track, racer.trackT, racer.lateralOffset);
    if (surface === 'boost' && racer.boostTimer < 0.45) {
      racer.boostTimer = 1.15;
      racer.boostStrength = 16;
      racer.nitro = Math.min(100, racer.nitro + 12);
      if (racer.isPlayer) events.boostPad = true;
    }

    let surfaceSpeedMult = 1.0;
    let gripMult = 1.0;
    if (surface === 'sand' || surface === 'mud') {
      surfaceSpeedMult = vehicle.vehicleClass === 'monster' ? 0.92 : 0.78;
      gripMult = 0.85;
    } else if (surface === 'water') {
      surfaceSpeedMult = vehicle.vehicleClass === 'monster' ? 0.94 : 0.84;
      gripMult = 0.88;
    } else if (surface === 'ice') {
      gripMult = 0.56;
    }
    if (racer.frozenTimer > 0) {
      surfaceSpeedMult *= 0.65;
      gripMult *= 0.65;
    }
    if (racer.spinTimer > 0) {
      surfaceSpeedMult *= 0.5;
    }

    // Reset to track if requested
    if (racer.isPlayer && input.reset) {
      const s = sampleCourseAtT(course, racer.trackT);
      racer.position.copy(s.point);
      racer.position.y += 0.5;
      racer.heading = Math.atan2(s.tangent.x, s.tangent.z);
      racer.speed = 8;
      racer.verticalVel = 0;
      racer.isDrifting = false;
      racer.driftCharge = 0;
      racer.driftTier = 0;
    }

    // Power-up activation
    if (input.usePowerUp && racer.heldPowerUp) {
      const used = racer.heldPowerUp;
      racer.heldPowerUp = null;
      racer.powerUpsUsed += 1;
      if (racer.isPlayer) events.usedPowerUp = used;

      if (used === 'shield') {
        racer.shieldTimer = 5.5;
      } else if (used === 'magnet') {
        racer.boostTimer = Math.max(racer.boostTimer, 1.4);
        racer.boostStrength = Math.max(racer.boostStrength, 10);
        racer.nitro = Math.min(100, racer.nitro + 30);
      } else if (used === 'lightning') {
        racer.boostTimer = Math.max(racer.boostTimer, 1.8);
        racer.boostStrength = Math.max(racer.boostStrength, 15);
        for (const other of racers) {
          if (other.id !== racer.id && other.totalProgress > racer.totalProgress) {
            if (other.shieldTimer > 0) {
              other.shieldTimer = 0;
            } else {
              other.spinTimer = 1.2;
              other.speed *= 0.68;
              other.hitFlashTimer = 0.6;
              other.characterMood = 'shock';
            }
          }
        }
      } else if (used === 'frost') {
        for (const other of racers) {
          if (other.id !== racer.id && other.position.distanceTo(racer.position) < 28) {
            if (other.shieldTimer > 0) {
              other.shieldTimer = 0;
            } else {
              other.frozenTimer = 2.6;
              other.hitFlashTimer = 0.5;
              other.characterMood = 'shock';
            }
          }
        }
      } else if (used === 'shockwave') {
        racer.boostTimer = Math.max(racer.boostTimer, 1.0);
        racer.boostStrength = Math.max(racer.boostStrength, 11);
        for (const other of racers) {
          if (other.id !== racer.id) {
            const d = other.position.distanceTo(racer.position);
            if (d < 18) {
              const push = other.position.clone().sub(racer.position).setY(0).normalize();
              other.position.addScaledVector(push, 3.2);
              other.speed *= 0.78;
              other.hitFlashTimer = 0.4;
              other.characterMood = 'shock';
            }
          }
        }
      } else if (used === 'coconut') {
        // Find nearest rival ahead
        let target: RacerState | null = null;
        let bestGap = Infinity;
        for (const other of racers) {
          if (other.id !== racer.id && other.totalProgress >= racer.totalProgress - 0.05) {
            const g = other.totalProgress - racer.totalProgress;
            if (g < bestGap) {
              bestGap = g;
              target = other;
            }
          }
        }
        const fwd = new THREE.Vector3(Math.sin(racer.heading), 0, Math.cos(racer.heading));
        projectiles.push({
          id: Math.floor(simTimeSec * 1000) + projectiles.length,
          ownerId: racer.id,
          targetId: target?.id ?? null,
          position: racer.position.clone().addScaledVector(fwd, 3.2).add(new THREE.Vector3(0, 1.1, 0)),
          velocity: fwd.multiplyScalar(Math.max(48, racer.speed + 26)),
          life: 4.5,
          color: '#fb923c',
        });
      }
    }

    // Driver Special Ability
    if (input.useSpecial && racer.specialCharge >= 100) {
      racer.specialCharge = 0;
      racer.specialTimer = 3.2;
      if (racer.isPlayer) events.usedSpecial = true;

      if (driver.ability === 'turbo-wave') {
        racer.boostTimer = 3.2;
        racer.boostStrength = 17;
      } else if (driver.ability === 'leaf-shield') {
        racer.shieldTimer = 5.5;
        racer.boostTimer = 1.6;
        racer.boostStrength = 13;
      } else if (driver.ability === 'magma-ram') {
        racer.boostTimer = 2.0;
        racer.boostStrength = 15;
        for (const other of racers) {
          if (other.id !== racer.id && other.position.distanceTo(racer.position) < 20) {
            other.spinTimer = 1.1;
            other.speed *= 0.72;
            other.hitFlashTimer = 0.5;
          }
        }
      } else {
        // overdrive-surge
        racer.nitro = Math.min(100, racer.nitro + 65);
        racer.boostTimer = 2.2;
        racer.boostStrength = 14;
      }
    }

    // Nitro burn
    const wantsNitro = input.nitro && racer.nitro > 1 && input.throttle > 0.1;
    racer.isNitroActive = wantsNitro;
    if (wantsNitro) {
      racer.nitro = Math.max(0, racer.nitro - nitroDrainRate * dt);
    }

    // Drift mechanics
    const canDrift = racer.grounded && racer.speed > 17 && input.drift;
    if (canDrift && !racer.isDrifting && Math.abs(input.steer) > 0.15) {
      racer.isDrifting = true;
      racer.driftDir = input.steer > 0 ? 1 : -1;
      racer.driftCharge = 0;
      racer.driftTier = 0;
      // Subtle drift hop
      if (racer.grounded) {
        racer.verticalVel = 3.4;
        racer.grounded = false;
        if (racer.isPlayer) events.jumped = true;
      }
    } else if (!input.drift && racer.isDrifting) {
      // Release mini-turbo!
      const tier = racer.driftTier;
      if (tier > 0) {
        racer.boostTimer = Math.max(racer.boostTimer, 0.75 + tier * 0.55);
        racer.boostStrength = Math.max(racer.boostStrength, 7 + tier * 4.5);
        racer.nitro = Math.min(100, racer.nitro + tier * 10);
        racer.specialCharge = Math.min(100, racer.specialCharge + tier * 8);
      }
      if (racer.isPlayer && tier > 0) events.driftReleaseTier = tier;
      racer.isDrifting = false;
      racer.driftDir = 0;
      racer.driftCharge = 0;
      racer.driftTier = 0;
    }

    if (racer.isDrifting) {
      const steerMatch = input.steer * racer.driftDir > 0 ? 1.25 : 0.75;
      racer.driftCharge = Math.min(1.2, racer.driftCharge + driftChargeRate * steerMatch * dt);
      racer.driftTier =
        racer.driftCharge >= 1.0 ? 3 : racer.driftCharge >= 0.62 ? 2 : racer.driftCharge >= 0.28 ? 1 : 0;
    }

    // Steering & heading
    const speedFactor = THREE.MathUtils.clamp(Math.abs(racer.speed) / 14, 0.25, 1.0);
    const reverseSign = racer.speed >= -0.5 ? 1 : -1;
    let turnInput = input.steer;
    if (racer.isDrifting) {
      turnInput = racer.driftDir * 0.75 + input.steer * 0.65;
    }
    const targetSteerAngle = THREE.MathUtils.clamp(turnInput, -1.2, 1.2) * 0.48;
    racer.steerAngle = THREE.MathUtils.lerp(racer.steerAngle, targetSteerAngle, Math.min(1, dt * 12));

    const yawDelta = turnInput * handlingRate * gripMult * speedFactor * reverseSign * dt;
    racer.heading += yawDelta;

    // Speed & acceleration
    const nitroExtra = racer.isNitroActive ? 14 : 0;
    const boostExtra = racer.boostTimer > 0 ? racer.boostStrength : 0;
    const effectiveMaxSpeed = (maxSpeed + nitroExtra + boostExtra) * surfaceSpeedMult;

    let forwardAccel = 0;
    if (input.throttle > 0) {
      const boostMul = racer.isNitroActive ? 1.48 : racer.boostTimer > 0 ? 1.55 : 1.0;
      forwardAccel += input.throttle * accelForce * boostMul;
    }
    if (input.brake > 0) {
      if (racer.speed > 2) {
        forwardAccel -= input.brake * 38;
      } else {
        forwardAccel -= input.brake * 16; // Reverse
      }
    }

    // Natural drag
    const drag = input.throttle > 0.05 ? 0.38 : 1.15;
    racer.speed += (forwardAccel - racer.speed * drag * 0.35) * dt;
    racer.speed = THREE.MathUtils.clamp(racer.speed, -14, effectiveMaxSpeed);

    // Move along heading (plus subtle lateral slip while drifting)
    const driftSlipAngle = racer.isDrifting ? -racer.driftDir * 0.22 : 0;
    const moveHeading = racer.heading + driftSlipAngle;
    const vx = Math.sin(moveHeading) * racer.speed;
    const vz = Math.cos(moveHeading) * racer.speed;
    racer.velocity.set(vx, racer.verticalVel, vz);

    racer.position.x += vx * dt;
    racer.position.z += vz * dt;

    // Track projection & barrier collision
    const proj = findNearestTrackSample(course, racer.position, racer.trackT);
    const prevT = racer.trackT;
    racer.trackT = proj.sample.t;
    racer.lateralOffset = proj.lateral;

    // Wall guardrails at +/- (halfRoad + 1.1)
    const wallLimit = halfRoad + 1.1;
    if (Math.abs(racer.lateralOffset) > wallLimit) {
      const sign = Math.sign(racer.lateralOffset);
      const excess = Math.abs(racer.lateralOffset) - wallLimit;
      racer.position.addScaledVector(proj.sample.right, -sign * excess);
      racer.lateralOffset = sign * wallLimit;

      // Gently realign heading along track tangent and damp speed on wall scrape
      const trackHeading = Math.atan2(proj.sample.tangent.x, proj.sample.tangent.z);
      let hDiff = trackHeading - racer.heading;
      while (hDiff > Math.PI) hDiff -= Math.PI * 2;
      while (hDiff < -Math.PI) hDiff += Math.PI * 2;
      racer.heading += hDiff * Math.min(1, dt * 10);

      if (excess > 0.35 && racer.speed > 18) {
        racer.speed *= 0.88;
        racer.lastCollisionStrength = Math.min(1, excess * 0.6);
        if (racer.isPlayer) events.crashed = Math.max(events.crashed, racer.lastCollisionStrength);
      }
    }

    // Ground elevation, ramps & jumping
    const groundY = getGroundElevationAt(course, racer.trackT, racer.lateralOffset, proj.sample.point.y);
    const wasGrounded = racer.grounded;
    if (racer.position.y > groundY + 0.08 || racer.verticalVel > 0.2) {
      racer.verticalVel -= 26 * dt;
      racer.position.y += racer.verticalVel * dt;
      racer.grounded = false;
      racer.airTime += dt;
    }

    if (racer.position.y <= groundY) {
      const impactVel = -racer.verticalVel;
      racer.position.y = groundY;
      racer.verticalVel = 0;
      racer.grounded = true;
      if (!wasGrounded && impactVel > 4.2) {
        const strength = Math.min(1, impactVel / 18);
        racer.suspensionVel = -strength * 3.8;
        racer.lastLandingStrength = strength;
        if (racer.isPlayer) events.landed = Math.max(events.landed, strength);
      }
      racer.airTime = 0;
    }

    // Ramp launch detection (leaving ramp edge at speed)
    if (racer.grounded && racer.speed > 20) {
      for (const r of course.track.ramps) {
        const tWidth = r.length / course.totalLength;
        if (
          Math.abs(wrapSignedDelta(racer.trackT, r.t + tWidth * 0.44)) < 0.005 &&
          Math.abs(racer.lateralOffset) <= halfRoad * r.widthRatio
        ) {
          racer.verticalVel = 7.6 + racer.speed * 0.11;
          racer.grounded = false;
          if (racer.isPlayer) events.jumped = true;
        }
      }
    }

    // Suspension spring-damper & body roll/pitch animation
    const springForce = -racer.suspensionOffset * 48 - racer.suspensionVel * 9.5;
    racer.suspensionVel += springForce * dt;
    racer.suspensionOffset = THREE.MathUtils.clamp(
      racer.suspensionOffset + racer.suspensionVel * dt,
      -0.35,
      0.3
    );

    const targetRoll = THREE.MathUtils.clamp(
      -turnInput * (racer.speed / 45) * 0.16 + (racer.isDrifting ? -racer.driftDir * 0.08 : 0),
      -0.22,
      0.22
    );
    racer.bodyRoll = THREE.MathUtils.lerp(racer.bodyRoll, targetRoll, Math.min(1, dt * 10));

    const pitchFromSlope = -proj.sample.tangent.y * 0.85;
    const pitchFromAccel = (racer.isNitroActive || racer.boostTimer > 0 ? -0.05 : 0) + (input.brake > 0.2 ? 0.05 : 0);
    racer.bodyPitch = THREE.MathUtils.lerp(
      racer.bodyPitch,
      pitchFromSlope + pitchFromAccel + (racer.grounded ? 0 : -racer.verticalVel * 0.02),
      Math.min(1, dt * 9)
    );

    // Wheel spin & RPM/Gear simulation
    racer.wheelSpin += (racer.speed / Math.max(0.35, vehicle.wheelRadius)) * dt;
    const speedRatio = THREE.MathUtils.clamp(Math.abs(racer.speed) / maxSpeed, 0, 1.3);
    const gear = Math.min(5, Math.max(1, Math.floor(speedRatio * 4.5) + 1));
    racer.gear = gear;
    const gearLow = (gear - 1) / 5;
    const gearHigh = gear / 5;
    racer.rpmNorm = THREE.MathUtils.clamp(
      0.2 + ((speedRatio - gearLow) / Math.max(0.18, gearHigh - gearLow)) * 0.78,
      0.12,
      1.15
    );

    // Character animation mood
    if (racer.finished) {
      racer.characterMood = racer.positionRank <= 3 ? 'victory' : 'defeat';
    } else if (racer.specialTimer > 0) {
      racer.characterMood = 'special';
    } else if (racer.hitFlashTimer > 0 || racer.spinTimer > 0) {
      racer.characterMood = 'shock';
    } else if (racer.isNitroActive || racer.boostTimer > 0) {
      racer.characterMood = 'boost';
    } else if (Math.abs(racer.steerAngle) > 0.08) {
      racer.characterMood = 'steer';
    } else {
      racer.characterMood = 'idle';
    }

    // Wrong-way check
    const fwdX = Math.sin(racer.heading);
    const fwdZ = Math.cos(racer.heading);
    const dotTangent = fwdX * proj.sample.tangent.x + fwdZ * proj.sample.tangent.z;
    racer.wrongWay = racer.speed > 5 && dotTangent < -0.35;

    // Checkpoint & Lap counting
    // Sectors: 0: [0.05..0.25], 1: [0.25..0.5], 2: [0.5..0.75], 3: [0.75..0.95]
    if (racer.trackT >= 0.08 && racer.trackT < 0.3) racer.sectorMask |= 1;
    if (racer.trackT >= 0.3 && racer.trackT < 0.55 && (racer.sectorMask & 1)) racer.sectorMask |= 2;
    if (racer.trackT >= 0.55 && racer.trackT < 0.8 && (racer.sectorMask & 2)) racer.sectorMask |= 4;
    if (racer.trackT >= 0.8 && racer.trackT < 0.98 && (racer.sectorMask & 4)) racer.sectorMask |= 8;

    // Crossing finish line forward (prevT > 0.85 && trackT < 0.15)
    if (prevT > 0.85 && racer.trackT < 0.15) {
      if (racer.totalProgress < 0) {
        // Initial start crossing from grid behind start line
        racer.totalProgress = racer.trackT;
        racer.lapStartMs = raceTimeMs;
      } else if ((racer.sectorMask & 0b1111) === 0b1111 && !racer.finished) {
        const lapDuration = raceTimeMs - racer.lapStartMs;
        if (lapDuration > 4000 && lapDuration < racer.bestLapMs) {
          racer.bestLapMs = lapDuration;
        }
        racer.lapStartMs = raceTimeMs;
        racer.sectorMask = 0;

        if (racer.lap >= course.track.laps) {
          racer.finished = true;
          racer.finishTimeMs = raceTimeMs;
          if (racer.isPlayer) {
            events.playerFinished = true;
            events.lapCompleted = { lap: racer.lap, isFinal: false };
          }
        } else {
          racer.lap += 1;
          if (racer.isPlayer) {
            events.lapCompleted = {
              lap: racer.lap,
              isFinal: racer.lap === course.track.laps,
            };
          }
        }
      }
    }

    if (racer.totalProgress >= 0) {
      racer.totalProgress = (racer.lap - 1) + racer.trackT;
    } else {
      racer.totalProgress = racer.trackT - 1;
    }

    // Pickups collision
    const magnetRange = racer.heldPowerUp === 'magnet' || driver.ability === 'overdrive-surge' && racer.specialTimer > 0 ? 7.5 : 3.2;
    for (const p of pickups) {
      if (p.respawnTimer > 0) continue;
      const dx = racer.position.x - p.position.x;
      const dz = racer.position.z - p.position.z;
      const distSq = dx * dx + dz * dz;
      const radius = p.kind === 'coin' ? magnetRange : 2.9;
      if (distSq <= radius * radius) {
        if (p.kind === 'coin') {
          p.respawnTimer = 14;
          racer.coinsCollected += 5;
          racer.nitro = Math.min(100, racer.nitro + 6);
          racer.specialCharge = Math.min(100, racer.specialCharge + 5);
          if (racer.isPlayer) events.pickupCoin = true;
        } else {
          p.respawnTimer = 6.5;
          if (!racer.heldPowerUp) {
            racer.heldPowerUp = POWERUP_LIST[Math.floor(Math.random() * POWERUP_LIST.length)];
          } else {
            racer.nitro = Math.min(100, racer.nitro + 18);
          }
          if (racer.isPlayer) events.pickupPowerUp = true;
        }
      }
    }

    // Obstacle collision
    for (const obs of obstacles) {
      const dx = racer.position.x - obs.position.x;
      const dz = racer.position.z - obs.position.z;
      const minDist = obs.radius + 1.45;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist) {
        const dist = Math.max(0.01, Math.sqrt(distSq));
        const nx = dx / dist;
        const nz = dz / dist;
        racer.position.x += nx * (minDist - dist + 0.3);
        racer.position.z += nz * (minDist - dist + 0.3);
        if (racer.shieldTimer > 0) {
          racer.shieldTimer = 0;
        } else {
          racer.speed *= 0.58;
          racer.hitFlashTimer = 0.45;
          racer.lastCollisionStrength = 0.9;
          racer.characterMood = 'shock';
          if (racer.isPlayer) events.crashed = Math.max(events.crashed, 0.9);
        }
      }
    }
  }

  // Racer-to-racer collisions
  for (let i = 0; i < racers.length; i++) {
    for (let j = i + 1; j < racers.length; j++) {
      const a = racers[i];
      const b = racers[j];
      const dx = b.position.x - a.position.x;
      const dz = b.position.z - a.position.z;
      const dy = Math.abs(b.position.y - a.position.y);
      const minDist = 2.65;
      const distSq = dx * dx + dz * dz;
      if (dy < 2.2 && distSq < minDist * minDist) {
        const dist = Math.max(0.05, Math.sqrt(distSq));
        const nx = dx / dist;
        const nz = dz / dist;
        const overlap = (minDist - dist) * 0.55;
        a.position.x -= nx * overlap;
        a.position.z -= nz * overlap;
        b.position.x += nx * overlap;
        b.position.z += nz * overlap;

        const avgSpeed = (a.speed + b.speed) * 0.5;
        a.speed = THREE.MathUtils.lerp(a.speed, avgSpeed, 0.35);
        b.speed = THREE.MathUtils.lerp(b.speed, avgSpeed, 0.35);
        a.lastCollisionStrength = Math.max(a.lastCollisionStrength, 0.45);
        b.lastCollisionStrength = Math.max(b.lastCollisionStrength, 0.45);
        if (a.isPlayer || b.isPlayer) {
          events.crashed = Math.max(events.crashed, 0.45);
        }
      }
    }
  }

  // Step homing projectiles
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.life -= dt;
    if (p.targetId) {
      const tgt = racers.find((r) => r.id === p.targetId);
      if (tgt) {
        const toTgt = tgt.position.clone().add(new THREE.Vector3(0, 1, 0)).sub(p.position).normalize();
        const spd = p.velocity.length();
        p.velocity.lerp(toTgt.multiplyScalar(spd), Math.min(1, dt * 4.5));
      }
    }
    p.position.addScaledVector(p.velocity, dt);

    let hit = false;
    for (const r of racers) {
      if (r.id === p.ownerId) continue;
      if (r.position.distanceToSquared(p.position) < 7.5) {
        hit = true;
        if (r.shieldTimer > 0) {
          r.shieldTimer = 0;
        } else {
          r.spinTimer = 1.25;
          r.speed *= 0.55;
          r.hitFlashTimer = 0.6;
          r.characterMood = 'shock';
        }
        events.explosionAt = p.position.clone();
        break;
      }
    }

    if (hit || p.life <= 0) {
      projectiles.splice(i, 1);
    }
  }

  // Compute live race ranks
  const sorted = [...racers].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTimeMs - b.finishTimeMs;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.totalProgress - a.totalProgress;
  });
  sorted.forEach((r, idx) => {
    r.positionRank = idx + 1;
  });

  if (player.positionRank < prevPlayerRank && raceTimeMs > 2500) {
    events.overtook = true;
  }

  return events;
}
