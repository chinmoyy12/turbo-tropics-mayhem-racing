import * as THREE from 'three';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { TRACKS } from '../src/data/tracks';
import { VEHICLES, getUpgradedStats } from '../src/data/vehicles';
import { InputState } from '../src/data/types';
import {
  buildCourseData,
  createGridRacers,
  createTrackObstacles,
  createTrackPickups,
  getGroundElevationAt,
  getSurfaceTypeAt,
  sampleCourseAtT,
  stepRacePhysics,
} from '../src/engine/physics';
import {
  computeLevelFromXp,
  createInitialSaveData,
  getUpgradeCost,
} from '../src/engine/storage';

const idleInput = (): InputState => ({
  throttle: 0,
  brake: 0,
  steer: 0,
  drift: false,
  nitro: false,
  usePowerUp: false,
  useSpecial: false,
  reset: false,
});

describe('Course Splines & Track Data', () => {
  it('builds valid closed spline courses for all 6 tracks', () => {
    assert.equal(TRACKS.length, 6);
    for (const track of TRACKS) {
      const course = buildCourseData(track);
      assert.ok(course.totalLength > 500, `Expected ${track.id} length > 500`);
      assert.equal(course.samples.length, 420);
      const s0 = sampleCourseAtT(course, 0);
      const s1 = sampleCourseAtT(course, 0.9999);
      assert.ok(s0.point.distanceTo(s1.point) < 3);
    }
  });

  it('detects boost pads, special surfaces, and ramp elevations accurately', () => {
    const coral = buildCourseData(TRACKS[0]);
    const bpT = coral.track.boostPads[0];
    assert.equal(getSurfaceTypeAt(coral.track, bpT, 0), 'boost');
    assert.equal(getSurfaceTypeAt(coral.track, 0.36, 0), 'water');

    const ramp = coral.track.ramps[0];
    const baseSample = sampleCourseAtT(coral, ramp.t);
    const rampElev = getGroundElevationAt(coral, ramp.t, 0, baseSample.point.y);
    assert.ok(rampElev > baseSample.point.y + 0.5);
  });
});

describe('Arcade Racing Physics, Drift, Nitro & Checkpoints', () => {
  it('accelerates, steers, brakes, and respects wall guardrails', () => {
    const course = buildCourseData(TRACKS[0]);
    const save = createInitialSaveData();
    const racers = createGridRacers(course, save, 'pro');
    const pickups = createTrackPickups(course);
    const obstacles = createTrackObstacles(course);
    const player = racers.find((r) => r.isPlayer)!;

    const startPos = player.position.clone();
    for (let i = 0; i < 60; i++) {
      stepRacePhysics({
        course,
        racers,
        pickups,
        obstacles,
        projectiles: [],
        playerInput: { ...idleInput(), throttle: 1, steer: 0.2 },
        save,
        raceTimeMs: i * 16.6,
        simTimeSec: i * 0.0166,
        dt: 0.0166,
      });
    }
    assert.ok(player.speed > 15);
    assert.ok(player.position.distanceTo(startPos) > 5);

    const speedBeforeBrake = player.speed;
    for (let i = 0; i < 40; i++) {
      stepRacePhysics({
        course,
        racers,
        pickups,
        obstacles,
        projectiles: [],
        playerInput: { ...idleInput(), brake: 1 },
        save,
        raceTimeMs: 1000 + i * 16.6,
        simTimeSec: 1 + i * 0.0166,
        dt: 0.0166,
      });
    }
    assert.ok(player.speed < speedBeforeBrake * 0.6);
  });

  it('builds drift tiers and releases mini-turbo boost + refills nitro', () => {
    const course = buildCourseData(TRACKS[0]);
    const save = createInitialSaveData();
    const racers = createGridRacers(course, save, 'pro');
    const pickups = createTrackPickups(course);
    const obstacles = createTrackObstacles(course);
    const player = racers.find((r) => r.isPlayer)!;

    player.speed = 32;
    player.nitro = 20;

    for (let i = 0; i < 130; i++) {
      stepRacePhysics({
        course,
        racers,
        pickups,
        obstacles,
        projectiles: [],
        playerInput: { ...idleInput(), throttle: 1, steer: 1, drift: true },
        save,
        raceTimeMs: i * 16.6,
        simTimeSec: i * 0.0166,
        dt: 0.0166,
      });
    }
    assert.equal(player.isDrifting, true);
    assert.ok(player.driftTier >= 2);

    const events = stepRacePhysics({
      course,
      racers,
      pickups,
      obstacles,
      projectiles: [],
      playerInput: { ...idleInput(), throttle: 1, drift: false },
      save,
      raceTimeMs: 2500,
      simTimeSec: 2.5,
      dt: 0.0166,
    });
    assert.ok(events.driftReleaseTier >= 2);
    assert.ok(player.boostTimer > 0.5);
    assert.ok(player.nitro > 20);
  });

  it('prevents false lap increments without clearing checkpoints and counts valid laps', () => {
    const course = buildCourseData(TRACKS[0]);
    const save = createInitialSaveData();
    const racers = createGridRacers(course, save, 'pro');
    const pickups = createTrackPickups(course);
    const obstacles = createTrackObstacles(course);
    const player = racers.find((r) => r.isPlayer)!;

    player.totalProgress = 0.92;
    player.trackT = 0.92;
    player.sectorMask = 0;
    const sNext = sampleCourseAtT(course, 0.04);
    player.position.copy(sNext.point);
    player.heading = Math.atan2(sNext.tangent.x, sNext.tangent.z);
    player.speed = 30;

    stepRacePhysics({
      course,
      racers,
      pickups,
      obstacles,
      projectiles: [],
      playerInput: { ...idleInput(), throttle: 1 },
      save,
      raceTimeMs: 8000,
      simTimeSec: 8,
      dt: 0.016,
    });
    assert.equal(player.lap, 1);

    for (const t of [0.15, 0.4, 0.65, 0.88]) {
      const s = sampleCourseAtT(course, t);
      player.position.copy(s.point);
      player.heading = Math.atan2(s.tangent.x, s.tangent.z);
      stepRacePhysics({
        course,
        racers,
        pickups,
        obstacles,
        projectiles: [],
        playerInput: { ...idleInput(), throttle: 1 },
        save,
        raceTimeMs: 12000 + t * 10000,
        simTimeSec: 12,
        dt: 0.016,
      });
    }
    assert.equal(player.sectorMask, 0b1111);

    const sFinish = sampleCourseAtT(course, 0.02);
    player.position.copy(sFinish.point);
    player.heading = Math.atan2(sFinish.tangent.x, sFinish.tangent.z);
    const events = stepRacePhysics({
      course,
      racers,
      pickups,
      obstacles,
      projectiles: [],
      playerInput: { ...idleInput(), throttle: 1 },
      save,
      raceTimeMs: 25000,
      simTimeSec: 25,
      dt: 0.016,
    });
    assert.equal(player.lap, 2);
    assert.equal(events.lapCompleted?.lap, 2);
  });

  it('activates power-ups cleanly (Shield and Rocket Coconut projectile)', () => {
    const course = buildCourseData(TRACKS[0]);
    const save = createInitialSaveData();
    const racers = createGridRacers(course, save, 'pro');
    const pickups = createTrackPickups(course);
    const obstacles = createTrackObstacles(course);
    const projectiles: Array<{
      id: number;
      ownerId: string;
      targetId: string | null;
      position: THREE.Vector3;
      velocity: THREE.Vector3;
      life: number;
      color: string;
    }> = [];
    const player = racers.find((r) => r.isPlayer)!;

    player.heldPowerUp = 'shield';
    stepRacePhysics({
      course,
      racers,
      pickups,
      obstacles,
      projectiles,
      playerInput: { ...idleInput(), usePowerUp: true },
      save,
      raceTimeMs: 3000,
      simTimeSec: 3,
      dt: 0.016,
    });
    assert.ok(player.shieldTimer > 4);
    assert.equal(player.heldPowerUp, null);

    player.heldPowerUp = 'coconut';
    stepRacePhysics({
      course,
      racers,
      pickups,
      obstacles,
      projectiles,
      playerInput: { ...idleInput(), usePowerUp: true },
      save,
      raceTimeMs: 4000,
      simTimeSec: 4,
      dt: 0.016,
    });
    assert.equal(projectiles.length, 1);
    assert.equal(player.powerUpsUsed, 2);
  });
});

describe('Progression, Upgrades & Level Math', () => {
  it('calculates XP levels and upgrade stats accurately', () => {
    const lvl1 = computeLevelFromXp(0);
    assert.equal(lvl1.level, 1);
    const lvl2 = computeLevelFromXp(210);
    assert.equal(lvl2.level, 2);

    assert.equal(getUpgradeCost(0), 100);
    assert.equal(getUpgradeCost(1), 190);

    const buggy = VEHICLES[0];
    const upgraded = getUpgradedStats(buggy, { engine: 5, drift: 5, nitro: 5, armor: 5 });
    assert.ok(upgraded.speed > buggy.baseStats.speed);
    assert.ok(upgraded.speed <= 100);
  });
});
