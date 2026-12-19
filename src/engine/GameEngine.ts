import * as THREE from 'three';
import { getDriverById } from '../data/drivers';
import { ACHIEVEMENTS } from '../data/powerups';
import { getTrackById } from '../data/tracks';
import { getVehicleById } from '../data/vehicles';
import {
  DifficultyLevel,
  GameScreen,
  HudSnapshot,
  InputState,
  RaceResultSummary,
  SaveData,
} from '../data/types';
import { AudioEngine, MusicMood } from './audio';
import { CameraDirector, CameraDirectorMode } from './cameraDirector';
import { PooledParticleSystem } from './particleSystem';
import {
  ObstacleEntity,
  PickupEntity,
  ProjectileEntity,
  RacerState,
  TrackCourseData,
  buildCourseData,
  createGridRacers,
  createTrackObstacles,
  createTrackPickups,
  getSurfaceTypeAt,
  sampleCourseAtT,
  stepRacePhysics,
} from './physics';
import { computeLevelFromXp, persistSaveData } from './storage';
import { ProceduralTexturePack, generateTexturePackStaged } from './textures';
import { BuiltTrackScene, buildTrackWorld, updateTrackAnimations } from './trackBuilder';
import {
  ArticulatedVehicleRig,
  animateVehicleRig,
  buildVehicleWithDriver,
} from './vehicleBuilder';

export class GameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private hemiLight: THREE.HemisphereLight;
  private dirLight: THREE.DirectionalLight;

  public readonly audio = new AudioEngine();
  private textures: ProceduralTexturePack | null = null;
  private particles = new PooledParticleSystem();
  private cameraDirector = new CameraDirector();

  private screen: GameScreen = 'startup-ambient';
  private save: SaveData;
  private difficulty: DifficultyLevel = 'pro';
  private lapsOverride: number | null = null;

  // Showroom & Podium groups
  private showroomGroup: THREE.Group | null = null;
  private showroomRig: ArticulatedVehicleRig | null = null;
  private showroomPalms: THREE.Group[] = [];
  private podiumGroup: THREE.Group | null = null;
  private podiumRigs: Array<{
    rig: ArticulatedVehicleRig;
    mood: 'victory' | 'defeat';
    suspensionRest: number;
  }> = [];

  // Active Race State
  private course: TrackCourseData | null = null;
  private minimapPath: Array<[number, number]> = [];
  private trackVisuals: BuiltTrackScene | null = null;
  private racers: RacerState[] = [];
  private racerRigs = new Map<string, ArticulatedVehicleRig>();
  private pickups: PickupEntity[] = [];
  private obstacles: ObstacleEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private projectileMeshes = new Map<number, THREE.Mesh>();

  private introTimer = 0;
  private introDuration = 4.6;
  private countdownTimer = 0;
  private lastCountdownStep = '';
  private startBoostWindowActive = false;
  private startBoostResult: 'perfect' | 'good' | 'none' = 'none';
  private raceTimeMs = 0;
  private overtakesCount = 0;
  private hitTier3DriftInRace = false;
  private finishSlowMoTimer = 0;
  private finishHandled = false;
  private eventBanner: string | null = null;
  private eventBannerTimer = 0;
  private finalLapBannerTimer = 0;

  // Input state
  private keys = new Set<string>();
  private touchInput: Partial<InputState> = {};

  // Loop & Telemetry
  private rafId: number | null = null;
  private lastTimeMs = 0;
  private elapsedSec = 0;
  private fpsSamples = 60;
  private frameTimeMs = 16.6;
  private hudEmitAccum = 0;

  // Callbacks to React
  private onHudUpdate: (hud: HudSnapshot) => void;
  private onRaceComplete: (summary: RaceResultSummary) => void;
  private onSaveChange: (next: SaveData) => void;
  private onScreenChange: (screen: GameScreen) => void;

  constructor(params: {
    container: HTMLElement;
    initialSave: SaveData;
    onHudUpdate: (hud: HudSnapshot) => void;
    onRaceComplete: (summary: RaceResultSummary) => void;
    onSaveChange: (next: SaveData) => void;
    onScreenChange: (screen: GameScreen) => void;
  }) {
    this.container = params.container;
    this.save = params.initialSave;
    this.onHudUpdate = params.onHudUpdate;
    this.onRaceComplete = params.onRaceComplete;
    this.onSaveChange = params.onSaveChange;
    this.onScreenChange = params.onScreenChange;

    this.audio.applySettings(this.save.audio);
    this.particles.setQuality(this.save.graphics.effectQuality);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(
      Math.max(320, this.container.clientWidth || window.innerWidth),
      Math.max(240, this.container.clientHeight || window.innerHeight)
    );
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#09152b');
    this.scene.fog = new THREE.FogExp2('#0c2442', 0.0022);

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(56, w / Math.max(1, h), 0.3, 900);

    this.hemiLight = new THREE.HemisphereLight('#bae6fd', '#334155', 0.95);
    this.dirLight = new THREE.DirectionalLight('#fff7ed', 2.1);
    this.dirLight.position.set(60, 95, 45);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 10;
    this.dirLight.shadow.camera.far = 280;
    const d = 110;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;

    this.scene.add(this.hemiLight, this.dirLight, this.particles.group);

    this.bindEvents();
    this.startLoop();
  }

  public async loadAssetsStaged(onProgress: (p: number, label: string) => void): Promise<void> {
    this.textures = await generateTexturePackStaged(onProgress);
    this.rebuildShowroom();
    onProgress(1, 'All systems primed for launch!');
  }

  public getSave(): SaveData {
    return this.save;
  }

  public updateSave(updater: (prev: SaveData) => SaveData): SaveData {
    const prevSave = this.save;
    this.save = updater(this.save);
    persistSaveData(this.save);
    this.audio.applySettings(this.save.audio);
    this.particles.setQuality(this.save.graphics.effectQuality);
    this.onSaveChange(this.save);
    const rigChanged =
      prevSave.selectedVehicleId !== this.save.selectedVehicleId ||
      prevSave.selectedDriverId !== this.save.selectedDriverId ||
      prevSave.selectedTrackId !== this.save.selectedTrackId;
    if (
      rigChanged &&
      (this.screen === 'menu' ||
        this.screen === 'garage' ||
        this.screen === 'track-select' ||
        this.screen === 'settings')
    ) {
      this.rebuildShowroom();
    }
    return this.save;
  }

  public setDifficulty(diff: DifficultyLevel): void {
    this.difficulty = diff;
  }

  public getDifficulty(): DifficultyLevel {
    return this.difficulty;
  }

  public setLapsOverride(laps: number | null): void {
    this.lapsOverride = laps;
  }

  public setScreen(next: GameScreen): void {
    this.screen = next;
    this.onScreenChange(next);
    this.syncMusicForScreen(next);

    if (next === 'menu' || next === 'garage' || next === 'track-select' || next === 'settings') {
      this.clearRaceWorld();
      this.clearPodium();
      this.rebuildShowroom();
    } else if (next === 'paused') {
      this.audio.setPaused(true);
    } else if (next === 'racing') {
      this.audio.setPaused(false);
    }
    this.emitHudImmediate();
  }

  private syncMusicForScreen(screen: GameScreen): void {
    let mood: MusicMood = 'menu';
    if (screen === 'startup-ambient' || screen === 'startup-reveal' || screen === 'loading') {
      mood = 'startup';
    } else if (screen === 'menu' || screen === 'settings') {
      mood = 'menu';
    } else if (screen === 'garage') {
      mood = 'garage';
    } else if (screen === 'track-select') {
      mood = 'track-select';
    } else if (
      screen === 'race-intro' ||
      screen === 'race-countdown' ||
      screen === 'racing' ||
      screen === 'paused' ||
      screen === 'race-finish'
    ) {
      mood = getTrackById(this.save.selectedTrackId).biome;
    } else if (screen === 'podium') {
      const player = this.racers.find((r) => r.isPlayer);
      mood = player && player.positionRank <= 3 ? 'victory' : 'defeat';
    }
    this.audio.setMusicMood(mood);
    this.audio.setPaused(screen === 'paused');
  }

  private clearShowroom(): void {
    if (this.showroomGroup) {
      this.scene.remove(this.showroomGroup);
      this.showroomGroup = null;
      this.showroomRig = null;
      this.showroomPalms = [];
    }
  }

  private clearPodium(): void {
    if (this.podiumGroup) {
      this.scene.remove(this.podiumGroup);
      this.podiumGroup = null;
      this.podiumRigs = [];
    }
  }

  private clearRaceWorld(): void {
    if (this.trackVisuals) {
      this.scene.remove(this.trackVisuals.root);
      this.trackVisuals = null;
    }
    for (const rig of this.racerRigs.values()) {
      this.scene.remove(rig.root);
    }
    this.racerRigs.clear();
    for (const pm of this.projectileMeshes.values()) {
      this.scene.remove(pm);
    }
    this.projectileMeshes.clear();
    this.particles.clear();
  }

  public rebuildShowroom(): void {
    if (!this.textures) return;
    this.clearShowroom();

    const g = new THREE.Group();
    const baseTrack = getTrackById(this.save.selectedTrackId);
    const track =
      this.lapsOverride !== null && this.course
        ? this.course.track
        : baseTrack;
    const vehicle = getVehicleById(this.save.selectedVehicleId);
    const driver = getDriverById(this.save.selectedDriverId);

    this.scene.background = new THREE.Color('#09152b');
    this.scene.fog = new THREE.FogExp2('#0f2b4c', 0.009);
    this.hemiLight.color.set('#fde68a');
    this.hemiLight.groundColor.set('#0c4a6e');
    this.dirLight.color.set('#fffbeb');
    this.dirLight.position.set(16, 24, 18);

    // Tropical Cove Ocean + Circular Turntable Platform
    const ocean = new THREE.Mesh(
      new THREE.CircleGeometry(140, 48),
      new THREE.MeshStandardMaterial({
        color: '#06b6d4',
        map: this.textures.waterRippleMap,
        roughness: 0.2,
        metalness: 0.35,
      })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -0.35;
    g.add(ocean);

    const island = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 11, 0.7, 32),
      new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.9 })
    );
    island.position.y = -0.2;
    island.receiveShadow = true;
    g.add(island);

    const turntable = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 4.5, 0.24, 36),
      new THREE.MeshStandardMaterial({
        color: '#1e293b',
        metalness: 0.6,
        roughness: 0.25,
      })
    );
    turntable.position.y = 0.12;
    turntable.receiveShadow = true;
    g.add(turntable);

    const neonRim = new THREE.Mesh(
      new THREE.TorusGeometry(4.3, 0.08, 10, 48),
      new THREE.MeshBasicMaterial({ color: track.accentColor })
    );
    neonRim.rotation.x = Math.PI / 2;
    neonRim.position.y = 0.24;
    g.add(neonRim);

    // Swaying background palms
    this.showroomPalms = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      const dist = 12 + (i % 2) * 3;
      const palm = new THREE.Group();
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.4, 7.2, 8),
        new THREE.MeshStandardMaterial({ map: this.textures.palmBarkMap })
      );
      trunk.position.y = 3.5;
      palm.add(trunk);
      const leafMat = new THREE.MeshStandardMaterial({ color: '#16a34a', side: THREE.DoubleSide });
      for (let f = 0; f < 5; f++) {
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.7, 3.6, 4), leafMat);
        frond.position.set(Math.cos((f * 2 * Math.PI) / 5) * 1.4, 7.0, Math.sin((f * 2 * Math.PI) / 5) * 1.4);
        frond.rotation.z = -1.2;
        frond.rotation.y = -(f * 2 * Math.PI) / 5;
        palm.add(frond);
      }
      palm.position.set(Math.cos(a) * dist, -0.2, Math.sin(a) * dist);
      g.add(palm);
      this.showroomPalms.push(palm);
    }

    const rig = buildVehicleWithDriver(vehicle, driver, this.textures);
    rig.root.position.set(0, 0.25, 0);
    g.add(rig.root);

    this.showroomRig = rig;
    this.showroomGroup = g;
    this.scene.add(g);

    this.audio.setEngineProfile(vehicle.engineProfile);
    this.cameraDirector.resetAt(new THREE.Vector3(6, 2.5, 6), new THREE.Vector3(0, 1, 0), 46);
  }

  public startRace(): void {
    if (!this.textures) return;
    this.audio.unlock();
    this.clearShowroom();
    this.clearPodium();
    this.clearRaceWorld();

    const baseTrack = getTrackById(this.save.selectedTrackId);
    const track =
      this.lapsOverride !== null ? { ...baseTrack, laps: this.lapsOverride } : baseTrack;
    this.course = buildCourseData(track);
    const b = this.course.bounds;
    const sx = Math.max(1, b.maxX - b.minX);
    const sz = Math.max(1, b.maxZ - b.minZ);
    this.minimapPath = [];
    for (let i = 0; i < this.course.samples.length; i += 10) {
      const pt = this.course.samples[i].point;
      this.minimapPath.push([
        Number(((pt.x - b.minX) / sx).toFixed(3)),
        Number(((pt.z - b.minZ) / sz).toFixed(3)),
      ]);
    }
    this.pickups = createTrackPickups(this.course);
    this.obstacles = createTrackObstacles(this.course);
    this.projectiles = [];
    this.racers = createGridRacers(this.course, this.save, this.difficulty);

    this.scene.background = new THREE.Color(track.skyTop);
    this.scene.fog = new THREE.FogExp2(track.fogColor, 0.0017);
    this.hemiLight.color.set(track.ambientColor);
    this.dirLight.color.set(track.sunColor);

    this.trackVisuals = buildTrackWorld(this.course, this.textures, this.pickups, this.obstacles);
    this.scene.add(this.trackVisuals.root);

    for (const r of this.racers) {
      const v = getVehicleById(r.vehicleId);
      const d = getDriverById(r.driverId);
      const rig = buildVehicleWithDriver(v, d, this.textures);
      rig.root.position.copy(r.position);
      rig.root.rotation.y = r.heading;
      this.scene.add(rig.root);
      this.racerRigs.set(r.id, rig);
    }

    const playerVehicle = getVehicleById(this.save.selectedVehicleId);
    this.audio.setEngineProfile(playerVehicle.engineProfile);

    this.raceTimeMs = 0;
    this.overtakesCount = 0;
    this.hitTier3DriftInRace = false;
    this.finishSlowMoTimer = 0;
    this.finishHandled = false;
    this.startBoostResult = 'none';
    this.eventBanner = null;
    this.eventBannerTimer = 0;
    this.finalLapBannerTimer = 0;

    const skipIntro = this.save.graphics.skipRepeatRaceIntro && this.save.totalRaces > 0;
    if (skipIntro) {
      this.beginCountdown();
    } else {
      this.introTimer = 0;
      this.setScreen('race-intro');
    }
  }

  public skipRaceIntro(): void {
    if (this.screen === 'race-intro') {
      this.audio.playUiClick();
      this.beginCountdown();
    }
  }

  private beginCountdown(): void {
    this.countdownTimer = 3.2;
    this.lastCountdownStep = '';
    this.startBoostWindowActive = false;
    const player = this.racers.find((r) => r.isPlayer);
    if (player) {
      const fwd = new THREE.Vector3(Math.sin(player.heading), 0, Math.cos(player.heading));
      const camPos = player.position.clone().addScaledVector(fwd, -8.5).add(new THREE.Vector3(0, 3.8, 0));
      const lookPos = player.position.clone().addScaledVector(fwd, 7.5).add(new THREE.Vector3(0, 1.1, 0));
      this.cameraDirector.resetAt(camPos, lookPos, 58);
    }
    this.setScreen('race-countdown');
  }

  public triggerShowroomReact(): void {
    if (this.showroomRig) {
      this.audio.unlock();
      this.audio.playEngineRev();
      this.particles.spawnBurst(new THREE.Vector3(0, 0.8, -1.8), 14, ['#22d3ee', '#ff5e1a', '#facc15'], 6, 0.45, 0.7, 2);
    }
  }

  public setTouchInput(patch: Partial<InputState>): void {
    this.touchInput = { ...this.touchInput, ...patch };
  }

  public cycleCameraMode(): void {
    const order: SaveData['graphics']['cameraMode'][] = ['chase', 'far', 'hood'];
    const idx = order.indexOf(this.save.graphics.cameraMode);
    const next = order[(idx + 1) % order.length];
    this.updateSave((prev) => ({
      ...prev,
      graphics: { ...prev.graphics, cameraMode: next },
    }));
    this.showBanner(`CAMERA: ${next.toUpperCase()}`, 1.4);
  }

  public togglePause(): void {
    if (this.screen === 'racing') {
      this.setScreen('paused');
    } else if (this.screen === 'paused') {
      this.setScreen('racing');
    }
  }

  private showBanner(text: string, seconds = 2.0): void {
    this.eventBanner = text;
    this.eventBannerTimer = seconds;
  }

  private collectInput(): InputState {
    const up =
      this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0;
    const down =
      this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0;
    const left =
      this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0;
    const right =
      this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0;

    const steerKey = left - right;
    const throttle = Math.max(up, this.touchInput.throttle ?? 0);
    const brake = Math.max(down, this.touchInput.brake ?? 0);
    const steer = Math.abs(this.touchInput.steer ?? 0) > 0.05 ? (this.touchInput.steer ?? 0) : steerKey;
    const drift =
      this.keys.has('Space') ||
      this.keys.has('ShiftLeft') ||
      this.keys.has('ShiftRight') ||
      Boolean(this.touchInput.drift);
    const nitro =
      this.keys.has('KeyN') ||
      this.keys.has('KeyX') ||
      Boolean(this.touchInput.nitro);
    const usePowerUp =
      this.keys.has('KeyF') ||
      this.keys.has('Enter') ||
      Boolean(this.touchInput.usePowerUp);
    const useSpecial =
      this.keys.has('KeyQ') ||
      Boolean(this.touchInput.useSpecial);
    const reset = this.keys.has('KeyR') || Boolean(this.touchInput.reset);

    // One-shot consume for discrete actions if keyboard pressed
    this.keys.delete('KeyF');
    this.keys.delete('Enter');
    this.keys.delete('KeyQ');
    this.keys.delete('KeyR');
    if (this.touchInput.usePowerUp) this.touchInput.usePowerUp = false;
    if (this.touchInput.useSpecial) this.touchInput.useSpecial = false;
    if (this.touchInput.reset) this.touchInput.reset = false;

    return { throttle, brake, steer, drift, nitro, usePowerUp, useSpecial, reset };
  }

  private bindEvents(): void {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        if (this.screen === 'racing' || this.screen === 'race-countdown') {
          e.preventDefault();
        }
      }
      this.keys.add(e.code);

      if (e.code === 'Escape' || e.code === 'KeyP') {
        this.togglePause();
      } else if (e.code === 'KeyC' && this.screen === 'racing') {
        this.cycleCameraMode();
      } else if ((e.code === 'Space' || e.code === 'Enter') && this.screen === 'race-intro') {
        this.skipRaceIntro();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      this.keys.delete(e.code);
    };

    let dragging = false;
    let lastX = 0;
    const onPointerDown = (e: PointerEvent) => {
      this.audio.unlock();
      dragging = true;
      lastX = e.clientX;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      if (this.screen === 'menu' || this.screen === 'garage') {
        this.cameraDirector.setOrbitDrag(-dx);
      }
    };
    const onPointerUp = () => {
      dragging = false;
    };

    const onResize = () => {
      const w = Math.max(320, this.container.clientWidth || window.innerWidth);
      const h = Math.max(240, this.container.clientHeight || window.innerHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    this.renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('resize', onResize);
  }

  private startLoop(): void {
    this.lastTimeMs = performance.now();
    const loop = (nowMs: number) => {
      this.rafId = requestAnimationFrame(loop);
      const rawDtMs = Math.max(1, Math.min(60, nowMs - this.lastTimeMs));
      this.lastTimeMs = nowMs;
      const dt = rawDtMs / 1000;
      this.elapsedSec += dt;

      this.frameTimeMs = THREE.MathUtils.lerp(this.frameTimeMs, rawDtMs, 0.12);
      this.fpsSamples = THREE.MathUtils.lerp(this.fpsSamples, 1000 / Math.max(1, rawDtMs), 0.1);

      this.tick(dt);
      this.renderer.render(this.scene, this.camera);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  private tick(dt: number): void {
    const player = this.racers.find((r) => r.isPlayer);

    // 1. Showroom Modes
    if (
      this.screen === 'startup-ambient' ||
      this.screen === 'startup-reveal' ||
      this.screen === 'loading' ||
      this.screen === 'menu' ||
      this.screen === 'garage' ||
      this.screen === 'track-select' ||
      this.screen === 'settings'
    ) {
      if (this.textures) {
        this.textures.waterRippleMap.offset.y -= dt * 0.12;
      }
      for (let i = 0; i < this.showroomPalms.length; i++) {
        this.showroomPalms[i].rotation.z = Math.sin(this.elapsedSec * 1.3 + i) * 0.04;
      }
      if (this.showroomRig) {
        const v = getVehicleById(this.save.selectedVehicleId);
        animateVehicleRig(this.showroomRig, {
          wheelSpin: this.elapsedSec * 1.4,
          steerAngle: Math.sin(this.elapsedSec * 0.8) * 0.14,
          bodyRoll: 0,
          bodyPitch: 0,
          suspensionOffset: 0,
          suspensionRest: v.suspensionRest,
          isNitroActive: false,
          hasShield: false,
          hasSpecial: false,
          mood: 'idle',
          elapsedSec: this.elapsedSec,
          isIdleShowcase: true,
        });
      }
      this.audio.updateVehicleAudio({
        active: this.screen === 'menu' || this.screen === 'garage',
        speedNorm: 0.05,
        rpmNorm: 0.12,
        isDrifting: false,
        driftTier: 0,
        isIdleShowcase: true,
      });

      const camMode: CameraDirectorMode =
        this.screen === 'garage' ? 'garage' : 'menu';
      this.cameraDirector.update({
        camera: this.camera,
        mode: camMode,
        racingView: 'chase',
        graphics: this.save.graphics,
        elapsedSec: this.elapsedSec,
        dt,
        showcaseCenter: new THREE.Vector3(0, 0.3, 0),
      });
      this.particles.update(dt);
      this.emitHudThrottled(dt);
      return;
    }

    // 2. Podium Stage
    if (this.screen === 'podium') {
      if (Math.random() < dt * 5.2) {
        const fx = new THREE.Vector3((Math.random() - 0.5) * 14, 6 + Math.random() * 5, -2 + (Math.random() - 0.5) * 4);
        this.particles.spawnBurst(fx, 22, ['#facc15', '#ff5e1a', '#22d3ee', '#ec4899', '#84cc16'], 10, 1.4, 1.15, 5);
      }
      if (Math.random() < dt * 14) {
        this.particles.spawn({
          pos: new THREE.Vector3((Math.random() - 0.5) * 12, 9.5, (Math.random() - 0.5) * 5),
          vel: new THREE.Vector3((Math.random() - 0.5) * 2.2, -2.6, (Math.random() - 0.5) * 2.2),
          color: ['#facc15', '#22d3ee', '#ec4899', '#ff5e1a'][Math.floor(Math.random() * 4)],
          life: 2.6,
          sizeStart: 0.48,
          sizeEnd: 0.25,
          gravity: 1.5,
        });
      }
      for (const item of this.podiumRigs) {
        animateVehicleRig(item.rig, {
          wheelSpin: 0,
          steerAngle: 0,
          bodyRoll: 0,
          bodyPitch: 0,
          suspensionOffset: 0,
          suspensionRest: item.suspensionRest,
          isNitroActive: false,
          hasShield: false,
          hasSpecial: item.mood === 'victory',
          mood: item.mood,
          elapsedSec: this.elapsedSec,
          isIdleShowcase: true,
        });
      }
      this.audio.updateVehicleAudio({
        active: false,
        speedNorm: 0,
        rpmNorm: 0,
        isDrifting: false,
        driftTier: 0,
      });
      this.particles.update(dt);
      this.cameraDirector.update({
        camera: this.camera,
        mode: 'podium',
        racingView: 'chase',
        graphics: this.save.graphics,
        elapsedSec: this.elapsedSec,
        dt,
        showcaseCenter: new THREE.Vector3(0, 0, 0),
      });
      this.emitHudThrottled(dt);
      return;
    }

    // 3. Active Track Phases
    if (this.trackVisuals && this.textures) {
      updateTrackAnimations(this.trackVisuals, this.textures, this.elapsedSec, dt);
      this.spawnBiomeWeatherParticles(dt);
    }

    if (this.screen === 'race-intro' && this.course && player) {
      this.introTimer += dt;
      const progress = Math.min(1, this.introTimer / this.introDuration);
      this.cameraDirector.update({
        camera: this.camera,
        mode: 'race-intro',
        racingView: this.save.graphics.cameraMode,
        graphics: this.save.graphics,
        elapsedSec: this.elapsedSec,
        dt,
        player,
        course: this.course,
        introProgress: progress,
      });
      this.syncRacerVisuals(dt);
      this.particles.update(dt);
      if (progress >= 1) {
        this.beginCountdown();
      }
      this.emitHudThrottled(dt);
      return;
    }

    if (this.screen === 'race-countdown' && this.course && player) {
      this.countdownTimer -= dt;
      const step =
        this.countdownTimer > 2.2
          ? '3'
          : this.countdownTimer > 1.2
          ? '2'
          : this.countdownTimer > 0.25
          ? '1'
          : 'GO!';
      if (step !== this.lastCountdownStep) {
        this.lastCountdownStep = step;
        this.audio.playCountdownTick(step === 'GO!');
      }
      this.startBoostWindowActive = this.countdownTimer <= 1.2 && this.countdownTimer > 0;

      const input = this.collectInput();
      if (input.throttle > 0.5) {
        player.rpmNorm = THREE.MathUtils.lerp(player.rpmNorm, 0.92, dt * 8);
        if (this.countdownTimer <= 0.7 && this.countdownTimer > 0.05 && this.startBoostResult === 'none') {
          this.startBoostResult = 'perfect';
        }
      } else {
        player.rpmNorm = THREE.MathUtils.lerp(player.rpmNorm, 0.22, dt * 6);
      }

      this.audio.updateVehicleAudio({
        active: true,
        speedNorm: 0.12,
        rpmNorm: player.rpmNorm,
        isDrifting: false,
        driftTier: 0,
      });

      this.cameraDirector.update({
        camera: this.camera,
        mode: 'race-countdown',
        racingView: this.save.graphics.cameraMode,
        graphics: this.save.graphics,
        elapsedSec: this.elapsedSec,
        dt,
        player,
        course: this.course,
      });
      this.syncRacerVisuals(dt);
      this.particles.update(dt);

      if (this.countdownTimer <= 0) {
        if (this.startBoostResult === 'perfect') {
          player.boostTimer = 1.65;
          player.boostStrength = 17;
          this.audio.playNitroBurst();
          this.showBanner('TURBO START!!', 1.8);
        }
        this.setScreen('racing');
      }
      this.emitHudThrottled(dt);
      return;
    }

    if (this.screen === 'paused') {
      this.emitHudThrottled(dt);
      return;
    }

    // Racing & Race-Finish slow-mo simulation
    if ((this.screen === 'racing' || this.screen === 'race-finish') && this.course && player) {
      const timeScale = this.screen === 'race-finish' ? 0.35 : 1.0;
      const simDt = dt * timeScale;
      this.raceTimeMs += simDt * 1000;

      if (this.eventBannerTimer > 0) {
        this.eventBannerTimer -= dt;
        if (this.eventBannerTimer <= 0) this.eventBanner = null;
      }
      if (this.finalLapBannerTimer > 0) {
        this.finalLapBannerTimer -= dt;
      }

      const input = this.screen === 'racing'
        ? this.collectInput()
        : { throttle: 0.7, brake: 0, steer: 0, drift: false, nitro: false, usePowerUp: false, useSpecial: false, reset: false };

      const events = stepRacePhysics({
        course: this.course,
        racers: this.racers,
        pickups: this.pickups,
        obstacles: this.obstacles,
        projectiles: this.projectiles,
        playerInput: input,
        save: this.save,
        raceTimeMs: this.raceTimeMs,
        simTimeSec: this.elapsedSec,
        dt: simDt,
      });

      this.handlePhysicsEvents(events, player);
      this.spawnRacerVfx(simDt);
      this.syncRacerVisuals(simDt);
      this.syncPickupAndProjectileMeshes(dt);
      this.particles.update(simDt);

      // Adaptive Engine + Music Update
      const maxRefSpeed = 52;
      const speedNorm = Math.abs(player.speed) / maxRefSpeed;
      this.audio.updateVehicleAudio({
        active: true,
        speedNorm,
        rpmNorm: player.rpmNorm,
        isDrifting: player.isDrifting,
        driftTier: player.driftTier,
      });
      this.audio.setRaceAdaptiveState({
        intensity: Math.min(1, 0.3 + speedNorm * 0.65),
        nitroActive: player.isNitroActive || player.boostTimer > 0,
        finalLap: player.lap >= this.course.track.laps,
      });

      this.cameraDirector.update({
        camera: this.camera,
        mode: this.screen === 'race-finish' ? 'race-finish' : 'racing',
        racingView: this.save.graphics.cameraMode,
        graphics: this.save.graphics,
        elapsedSec: this.elapsedSec,
        dt,
        player,
        course: this.course,
      });

      if (this.screen === 'race-finish') {
        this.finishSlowMoTimer -= dt;
        if (this.finishSlowMoTimer <= 0 && !this.finishHandled) {
          this.finishHandled = true;
          this.finalizeRaceToPodium();
        }
      }

      this.emitHudThrottled(dt);
    }
  }

  private handlePhysicsEvents(events: ReturnType<typeof stepRacePhysics>, player: RacerState): void {
    if (events.pickupCoin) this.audio.playCoin();
    if (events.pickupPowerUp) this.audio.playPowerUpPickup();
    if (events.usedPowerUp) {
      this.audio.playPowerUpActivate(events.usedPowerUp);
      this.showBanner(`${events.usedPowerUp.toUpperCase()} ACTIVATED!`, 1.4);
    }
    if (events.usedSpecial) {
      this.audio.playPowerUpActivate('lightning');
      this.showBanner('DRIVER SPECIAL UNLEASHED!', 1.8);
    }
    if (events.jumped) this.audio.playJump();
    if (events.landed > 0.2) {
      this.audio.playLanding();
      this.cameraDirector.addTrauma(events.landed * 0.42);
      this.particles.spawnBurst(player.position.clone().add(new THREE.Vector3(0, 0.2, 0)), 10, ['#e2e8f0', '#fbbf24'], 5.5, 0.45, 0.7, 9);
    }
    if (events.crashed > 0.2) {
      this.audio.playCrash(events.crashed);
      this.cameraDirector.addTrauma(events.crashed * 0.65);
      this.particles.spawnBurst(player.position.clone().add(new THREE.Vector3(0, 0.8, 0)), 14, ['#facc15', '#fb923c', '#ffffff'], 8, 0.5, 0.6, 14);
    }
    if (events.boostPad) {
      this.audio.playNitroBurst();
      this.showBanner('BOOST PAD!', 1.1);
    }
    if (events.driftReleaseTier > 0) {
      this.audio.playNitroBurst();
      if (events.driftReleaseTier === 3) {
        this.hitTier3DriftInRace = true;
        this.showBanner('ULTRA PURPLE DRIFT!', 1.4);
      }
    }
    if (events.overtook) {
      this.overtakesCount += 1;
      this.audio.playOvertake();
      this.showBanner(`OVERTAKE! P${player.positionRank}`, 1.2);
    }
    if (events.explosionAt) {
      this.audio.playExplosion();
      this.particles.spawnBurst(events.explosionAt, 26, ['#fb923c', '#ef4444', '#facc15', '#ffffff'], 13, 0.75, 1.1, 10);
    }
    if (events.lapCompleted) {
      this.audio.playLap(events.lapCompleted.isFinal);
      if (events.lapCompleted.isFinal) {
        this.finalLapBannerTimer = 2.6;
        this.showBanner('FINAL LAP!', 2.4);
      } else {
        this.showBanner(`LAP ${events.lapCompleted.lap}/${this.course?.track.laps ?? 3}`, 1.8);
      }
    }
    if (events.playerFinished && this.screen === 'racing') {
      this.audio.playVictoryFanfare();
      this.finishSlowMoTimer = 1.9;
      this.setScreen('race-finish');
      this.particles.spawnBurst(player.position.clone().add(new THREE.Vector3(0, 4, 0)), 34, ['#facc15', '#22d3ee', '#ff5e1a', '#ec4899'], 12, 1.4, 0.9, 6);
    }
  }

  private spawnRacerVfx(dt: number): void {
    if (!this.course) return;
    for (const r of this.racers) {
      const fwd = new THREE.Vector3(Math.sin(r.heading), 0, Math.cos(r.heading));
      const rearPos = r.position.clone().addScaledVector(fwd, -1.9).add(new THREE.Vector3(0, 0.38, 0));

      // Drift smoke, tier-colored sparks, and skid marks
      if (r.isDrifting && r.grounded) {
        const sparkColor =
          r.driftTier === 3 ? '#c084fc' : r.driftTier === 2 ? '#fb923c' : r.driftTier === 1 ? '#38bdf8' : '#e2e8f0';
        this.particles.spawn({
          pos: rearPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.4, 0, (Math.random() - 0.5) * 0.6)),
          vel: fwd.clone().multiplyScalar(-5).add(new THREE.Vector3((Math.random() - 0.5) * 3, 2.2, (Math.random() - 0.5) * 3)),
          color: sparkColor,
          life: 0.38,
          sizeStart: r.driftTier > 0 ? 0.68 : 0.48,
          sizeEnd: 0.05,
          gravity: 5,
        });
        if (Math.random() < dt * 28) {
          this.particles.spawnSkidMark(r.position, r.heading);
        }
      }

      // Nitro flames & energy trail
      if (r.isNitroActive || r.boostTimer > 0) {
        this.particles.spawn({
          pos: rearPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.7, 0.1, 0)),
          vel: fwd.clone().multiplyScalar(-9).add(new THREE.Vector3(0, 0.8, 0)),
          color: r.isNitroActive ? '#22d3ee' : '#f97316',
          life: 0.28,
          sizeStart: 0.85,
          sizeEnd: 0.1,
          gravity: -1,
        });
      }

      // Surface splashes (water / sand / ice / mud)
      if (r.grounded && Math.abs(r.speed) > 10 && Math.random() < dt * 22) {
        const surf = getSurfaceTypeAt(this.course.track, r.trackT, r.lateralOffset);
        if (surf === 'water') {
          this.particles.spawn({
            pos: r.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.5, 0.2, 0)),
            vel: new THREE.Vector3((Math.random() - 0.5) * 4, 4.5, (Math.random() - 0.5) * 4),
            color: '#67e8f9',
            life: 0.45,
            sizeStart: 0.75,
            sizeEnd: 0.1,
            gravity: 14,
          });
        } else if (surf === 'sand' || surf === 'mud') {
          this.particles.spawn({
            pos: rearPos,
            vel: new THREE.Vector3((Math.random() - 0.5) * 3, 2.5, (Math.random() - 0.5) * 3),
            color: surf === 'sand' ? '#fde047' : '#78350f',
            life: 0.42,
            sizeStart: 0.7,
            sizeEnd: 0.15,
            gravity: 7,
          });
        }
      }
    }
  }

  private spawnBiomeWeatherParticles(dt: number): void {
    if (!this.course || this.save.graphics.effectQuality === 'low') return;
    const player = this.racers.find((r) => r.isPlayer);
    if (!player) return;
    const w = this.course.track.weather;
    if (w === 'clear') return;

    const rate = this.save.graphics.effectQuality === 'high' ? 24 : 12;
    if (Math.random() > dt * rate) return;

    const origin = player.position.clone().add(
      new THREE.Vector3((Math.random() - 0.5) * 38, 12 + Math.random() * 6, (Math.random() - 0.5) * 38)
    );
    if (w === 'snow') {
      this.particles.spawn({
        pos: origin,
        vel: new THREE.Vector3(1.5, -5.5, 0.8),
        color: '#ffffff',
        life: 2.2,
        sizeStart: 0.35,
        sizeEnd: 0.2,
        gravity: 0,
      });
    } else if (w === 'ash') {
      origin.y -= 10;
      this.particles.spawn({
        pos: origin,
        vel: new THREE.Vector3((Math.random() - 0.5) * 2, 3.8, (Math.random() - 0.5) * 2),
        color: '#fb923c',
        life: 1.8,
        sizeStart: 0.4,
        sizeEnd: 0.08,
        gravity: -0.5,
      });
    } else if (w === 'rain') {
      this.particles.spawn({
        pos: origin,
        vel: new THREE.Vector3(0, -24, 0),
        color: '#38bdf8',
        life: 0.65,
        sizeStart: 0.24,
        sizeEnd: 0.12,
        gravity: 0,
      });
    } else {
      origin.y -= 8;
      this.particles.spawn({
        pos: origin,
        vel: new THREE.Vector3(0.6, 0.6, -0.4),
        color: w === 'mist' ? '#a7f3d0' : '#fef08a',
        life: 2.0,
        sizeStart: 0.32,
        sizeEnd: 0.05,
        gravity: 0,
      });
    }
  }

  private syncRacerVisuals(_dt: number): void {
    for (const r of this.racers) {
      const rig = this.racerRigs.get(r.id);
      if (!rig) continue;
      const v = getVehicleById(r.vehicleId);
      const driftVisualYaw = r.isDrifting ? r.driftDir * 0.24 : 0;
      const spinVisualYaw = r.spinTimer > 0 ? r.spinTimer * 10 : 0;

      rig.root.position.copy(r.position);
      rig.root.rotation.y = r.heading + driftVisualYaw + spinVisualYaw;

      animateVehicleRig(rig, {
        wheelSpin: r.wheelSpin,
        steerAngle: r.steerAngle,
        bodyRoll: r.bodyRoll,
        bodyPitch: r.bodyPitch,
        suspensionOffset: r.suspensionOffset,
        suspensionRest: v.suspensionRest,
        isNitroActive: r.isNitroActive || r.boostTimer > 0,
        hasShield: r.shieldTimer > 0,
        hasSpecial: r.specialTimer > 0,
        mood: r.characterMood,
        elapsedSec: this.elapsedSec,
      });
    }
  }

  private syncPickupAndProjectileMeshes(dt: number): void {
    if (this.trackVisuals) {
      for (const p of this.pickups) {
        const m = this.trackVisuals.pickupMeshes.get(p.id);
        if (!m) continue;
        m.visible = p.respawnTimer <= 0;
        if (m.visible) {
          m.rotation.y += dt * 2.4;
          m.position.y = p.position.y + Math.sin(this.elapsedSec * 3.2 + p.id) * 0.24;
        }
      }
      for (const obs of this.obstacles) {
        const m = this.trackVisuals.obstacleMeshes.get(obs.id);
        if (!m) continue;
        m.position.copy(obs.position);
        m.rotation.y += dt * 1.5;
      }
    }

    // Active projectiles
    const activeIds = new Set(this.projectiles.map((p) => p.id));
    for (const [id, mesh] of this.projectileMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(mesh);
        this.projectileMeshes.delete(id);
      }
    }
    for (const proj of this.projectiles) {
      let mesh = this.projectileMeshes.get(proj.id);
      if (!mesh) {
        mesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.65, 12, 10),
          new THREE.MeshBasicMaterial({ color: proj.color })
        );
        this.scene.add(mesh);
        this.projectileMeshes.set(proj.id, mesh);
      }
      mesh.position.copy(proj.position);
      this.particles.spawn({
        pos: proj.position.clone(),
        vel: new THREE.Vector3(0, 0.5, 0),
        color: '#f97316',
        life: 0.25,
        sizeStart: 0.5,
        sizeEnd: 0.05,
      });
    }
  }

  private finalizeRaceToPodium(): void {
    if (!this.course) return;
    const track = this.course.track;
    const sorted = [...this.racers].sort((a, b) => a.positionRank - b.positionRank);
    const player = this.racers.find((r) => r.isPlayer) ?? sorted[0];

    // Assign estimated finish times for AI racers that haven't crossed finish yet
    for (const r of sorted) {
      if (!r.finished) {
        const remainingFrac = Math.max(0.02, track.laps - Math.max(0, r.totalProgress));
        r.finishTimeMs = this.raceTimeMs + remainingFrac * 24_000;
        if (!Number.isFinite(r.bestLapMs)) {
          r.bestLapMs = Math.round(r.finishTimeMs / track.laps);
        }
      }
    }

    const pos = player.positionRank;
    const baseCoins = [220, 150, 110, 80, 60, 45][pos - 1] ?? 45;
    const diffMult = this.difficulty === 'mayhem' ? 1.4 : this.difficulty === 'pro' ? 1.15 : 1.0;
    const coinsEarned = Math.round(baseCoins * diffMult + player.coinsCollected + this.overtakesCount * 8);
    const xpEarned = Math.round(([180, 130, 100, 75, 55, 40][pos - 1] ?? 40) * diffMult);

    const prevRec = this.save.records[track.id] ?? { bestRaceMs: null, bestLapMs: null, wins: 0 };
    const newBestRace = prevRec.bestRaceMs === null || player.finishTimeMs < prevRec.bestRaceMs;
    const validBestLap = Number.isFinite(player.bestLapMs) ? player.bestLapMs : Math.round(player.finishTimeMs / track.laps);
    const newBestLap = prevRec.bestLapMs === null || validBestLap < prevRec.bestLapMs;

    // Achievements evaluation
    const unlockedAchievements: typeof ACHIEVEMENTS = [];
    const unlockAch = (id: string) => {
      if (!this.save.achievements.includes(id)) {
        const found = ACHIEVEMENTS.find((a) => a.id === id);
        if (found) unlockedAchievements.push(found);
      }
    };
    if (pos === 1) unlockAch('first-victory');
    if (this.hitTier3DriftInRace) unlockAch('drift-master');
    if (this.startBoostResult === 'perfect') unlockAch('turbo-start');
    if (pos === 1 && this.difficulty === 'mayhem') unlockAch('mayhem-winner');
    if (player.powerUpsUsed >= 5) unlockAch('power-collector');

    const prevLevel = this.save.level;
    const bonusCoins = unlockedAchievements.reduce((acc, a) => acc + a.rewardCoins, 0);
    const nextXp = this.save.xp + xpEarned;
    const levelInfo = computeLevelFromXp(nextXp);

    const updatedRecords = {
      ...this.save.records,
      [track.id]: {
        bestRaceMs: newBestRace ? Math.round(player.finishTimeMs) : prevRec.bestRaceMs,
        bestLapMs: newBestLap ? Math.round(validBestLap) : prevRec.bestLapMs,
        wins: prevRec.wins + (pos === 1 ? 1 : 0),
      },
    };
    const distinctTracksFinished = Object.values(updatedRecords).filter((r) => r.bestRaceMs !== null).length;
    if (distinctTracksFinished >= 3) unlockAch('grand-tour');

    this.updateSave((prev) => ({
      ...prev,
      coins: prev.coins + coinsEarned + bonusCoins,
      xp: nextXp,
      level: levelInfo.level,
      totalRaces: prev.totalRaces + 1,
      totalWins: prev.totalWins + (pos === 1 ? 1 : 0),
      records: updatedRecords,
      achievements: [
        ...prev.achievements,
        ...unlockedAchievements.map((a) => a.id),
      ],
    }));

    const podium = sorted.slice(0, 3).map((r) => ({
      position: r.positionRank,
      name: r.name,
      driverId: r.driverId,
      vehicleId: r.vehicleId,
      timeMs: Math.round(r.finishTimeMs),
      isPlayer: r.isPlayer,
      color: r.color,
    }));

    this.buildPodiumStage(podium);
    this.setScreen('podium');

    this.onRaceComplete({
      trackId: track.id,
      trackName: track.name,
      biome: track.biome,
      position: pos,
      totalRacers: sorted.length,
      raceTimeMs: Math.round(player.finishTimeMs),
      bestLapMs: Math.round(validBestLap),
      overtakes: this.overtakesCount,
      powerUpsUsed: player.powerUpsUsed,
      coinsEarned: coinsEarned + bonusCoins,
      xpEarned,
      newBestRace,
      newBestLap,
      unlockedAchievements,
      leveledUp: levelInfo.level > prevLevel,
      newLevel: levelInfo.level,
      podium,
    });
  }

  private buildPodiumStage(
    top3: Array<{ position: number; driverId: string; vehicleId: string; isPlayer: boolean }>
  ): void {
    if (!this.textures) return;
    this.clearRaceWorld();
    this.clearPodium();

    const g = new THREE.Group();
    this.scene.background = new THREE.Color('#0c142c');
    this.scene.fog = new THREE.FogExp2('#1e1b4b', 0.011);
    this.hemiLight.color.set('#fde68a');
    this.hemiLight.groundColor.set('#1e1b4b');

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(32, 48),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.25, metalness: 0.65 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    g.add(floor);

    const stageRing = new THREE.Mesh(
      new THREE.TorusGeometry(9.5, 0.14, 10, 48),
      new THREE.MeshBasicMaterial({ color: '#22d3ee' })
    );
    stageRing.rotation.x = Math.PI / 2;
    stageRing.position.y = 0.08;
    g.add(stageRing);

    // Decorative Glowing Backdrop Arches + Championship Trophy
    for (let i = -2; i <= 2; i++) {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.35, 9, 10),
        new THREE.MeshStandardMaterial({
          color: '#1e293b',
          emissive: i === 0 ? '#facc15' : '#06b6d4',
          emissiveIntensity: 0.4,
        })
      );
      col.position.set(i * 4.5, 4.5, -5.5);
      g.add(col);
    }

    const trophyCup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.35, 1.35, 16),
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#eab308',
        emissiveIntensity: 0.35,
        metalness: 0.85,
        roughness: 0.18,
      })
    );
    trophyCup.position.set(0, 6.2, -4.2);
    g.add(trophyCup);

    const slots: Array<{ x: number; h: number; color: string }> = [
      { x: 0, h: 1.8, color: '#facc15' },    // 1st
      { x: -4.6, h: 1.15, color: '#cbd5e1' }, // 2nd
      { x: 4.6, h: 0.75, color: '#d97706' },  // 3rd
    ];

    this.podiumRigs = [];
    top3.forEach((entry, idx) => {
      const slot = slots[idx] ?? slots[2];
      const pedestal = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, slot.h, 4.8),
        new THREE.MeshStandardMaterial({
          color: '#1e293b',
          emissive: slot.color,
          emissiveIntensity: 0.16,
          metalness: 0.55,
          roughness: 0.25,
        })
      );
      pedestal.position.set(slot.x, slot.h * 0.5, 0);
      g.add(pedestal);

      const vehDef = getVehicleById(entry.vehicleId);
      const rig = buildVehicleWithDriver(
        vehDef,
        getDriverById(entry.driverId),
        this.textures!
      );
      rig.root.position.set(slot.x, slot.h, 0);
      rig.root.rotation.y = 0.22 * (idx === 1 ? 1 : idx === 2 ? -1 : 0);
      g.add(rig.root);
      this.podiumRigs.push({
        rig,
        mood: 'victory',
        suspensionRest: vehDef.suspensionRest,
      });
    });

    this.podiumGroup = g;
    this.scene.add(g);
    this.cameraDirector.resetAt(new THREE.Vector3(0, 4.5, 12), new THREE.Vector3(0, 2, 0), 46);
  }

  private emitHudImmediate(): void {
    this.hudEmitAccum = 1;
    this.emitHudThrottled(0);
  }

  private emitHudThrottled(dt: number): void {
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum < 0.05) return; // ~20Hz crisp React UI sync without 60Hz DOM churn
    this.hudEmitAccum = 0;

    const baseTrack = getTrackById(this.save.selectedTrackId);
    const track =
      this.lapsOverride !== null && this.course
        ? this.course.track
        : baseTrack;
    const player = this.racers.find((r) => r.isPlayer);
    const bounds = this.course?.bounds;
    const spanX = bounds ? Math.max(1, bounds.maxX - bounds.minX) : 1;
    const spanZ = bounds ? Math.max(1, bounds.maxZ - bounds.minZ) : 1;

    const snap: HudSnapshot = {
      screen: this.screen,
      trackId: track.id,
      trackName: track.name,
      speedKmh: player ? Math.round(Math.abs(player.speed) * 3.6) : 0,
      rpmNorm: player ? player.rpmNorm : 0,
      gear: player ? player.gear : 1,
      position: player ? player.positionRank : 1,
      totalRacers: this.racers.length || 6,
      lap: player ? player.lap : 1,
      totalLaps: track.laps,
      raceTimeMs: Math.round(this.raceTimeMs),
      currentLapMs: player ? Math.max(0, Math.round(this.raceTimeMs - player.lapStartMs)) : 0,
      bestLapMs: player && Number.isFinite(player.bestLapMs) ? Math.round(player.bestLapMs) : null,
      nitro: player ? Math.round(player.nitro) : 100,
      isNitroActive: player ? player.isNitroActive || player.boostTimer > 0 : false,
      driftTier: player ? player.driftTier : 0,
      driftCharge: player ? player.driftCharge : 0,
      heldPowerUp: player ? player.heldPowerUp : null,
      specialCharge: player ? Math.round(player.specialCharge) : 0,
      specialActive: player ? player.specialTimer > 0 : false,
      shieldTimer: player ? player.shieldTimer : 0,
      frozenTimer: player ? player.frozenTimer : 0,
      countdownValue:
        this.screen === 'race-countdown'
          ? (this.lastCountdownStep as HudSnapshot['countdownValue'])
          : '',
      startBoostPrompt: this.startBoostWindowActive,
      startBoostResult: this.startBoostResult,
      finalLapBanner: this.finalLapBannerTimer > 0,
      wrongWay: player ? player.wrongWay : false,
      overtakes: this.overtakesCount,
      powerUpsUsed: player ? player.powerUpsUsed : 0,
      coinsCollectedInRace: player ? player.coinsCollected : 0,
      eventBanner: this.eventBanner,
      minimapPath: this.minimapPath,
      racers: this.racers.map((r) => ({
        id: r.id,
        name: r.name,
        isPlayer: r.isPlayer,
        position: r.positionRank,
        lap: r.lap,
        progress: r.totalProgress,
        speedKmh: Math.round(Math.abs(r.speed) * 3.6),
        finished: r.finished,
        finishTimeMs: Math.round(r.finishTimeMs),
        bestLapMs: Number.isFinite(r.bestLapMs) ? Math.round(r.bestLapMs) : 0,
        color: r.color,
        vehicleId: r.vehicleId,
        driverId: r.driverId,
        hasShield: r.shieldTimer > 0,
        isFrozen: r.frozenTimer > 0,
        isBoosted: r.isNitroActive || r.boostTimer > 0,
        mapX: bounds ? (r.position.x - bounds.minX) / spanX : 0.5,
        mapZ: bounds ? (r.position.z - bounds.minZ) / spanZ : 0.5,
      })),
      fps: Math.round(this.fpsSamples),
      frameTimeMs: Number(this.frameTimeMs.toFixed(1)),
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
    };

    // Expose read-only telemetry snapshot for automated QA inspection
    let qaSteerHint = 0;
    if (player && this.course) {
      const ahead = sampleCourseAtT(this.course, (player.trackT + 0.03) % 1);
      const targetPos = ahead.point;
      const desired = Math.atan2(targetPos.x - player.position.x, targetPos.z - player.position.z);
      let err = desired - player.heading;
      while (err > Math.PI) err -= Math.PI * 2;
      while (err < -Math.PI) err += Math.PI * 2;
      qaSteerHint = Number(err.toFixed(3));
    }
    (
      window as unknown as {
        __TURBO_TROPICS_TELEMETRY__?: HudSnapshot & { qaSteerHint?: number };
      }
    ).__TURBO_TROPICS_TELEMETRY__ = { ...snap, qaSteerHint };

    this.onHudUpdate(snap);
  }

  public dispose(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.audio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
