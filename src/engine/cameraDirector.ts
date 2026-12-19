import * as THREE from 'three';
import { CameraMode, GraphicsSettings } from '../data/types';
import { RacerState, TrackCourseData, sampleCourseAtT } from './physics';

export type CameraDirectorMode =
  | 'menu'
  | 'garage'
  | 'track-overview'
  | 'race-intro'
  | 'race-countdown'
  | 'racing'
  | 'race-finish'
  | 'podium';

export class CameraDirector {
  private currentPos = new THREE.Vector3(0, 5, 14);
  private currentLook = new THREE.Vector3(0, 1, 0);
  private currentFov = 58;
  private shakeTrauma = 0;
  private orbitYawOffset = 0;

  public addTrauma(amount: number): void {
    this.shakeTrauma = Math.min(1, this.shakeTrauma + amount);
  }

  public setOrbitDrag(deltaX: number): void {
    this.orbitYawOffset += deltaX * 0.008;
  }

  public resetAt(pos: THREE.Vector3, look: THREE.Vector3, fov = 58): void {
    this.currentPos.copy(pos);
    this.currentLook.copy(look);
    this.currentFov = fov;
    this.shakeTrauma = 0;
  }

  public update(params: {
    camera: THREE.PerspectiveCamera;
    mode: CameraDirectorMode;
    racingView: CameraMode;
    graphics: GraphicsSettings;
    elapsedSec: number;
    dt: number;
    player?: RacerState;
    course?: TrackCourseData;
    introProgress?: number; // 0..1
    showcaseCenter?: THREE.Vector3;
  }): void {
    const {
      camera,
      mode,
      racingView,
      graphics,
      elapsedSec,
      dt,
      player,
      course,
      introProgress = 0,
      showcaseCenter = new THREE.Vector3(),
    } = params;

    const desiredPos = new THREE.Vector3();
    const desiredLook = new THREE.Vector3();
    let desiredFov = 56;
    let lerpPosRate = 7.5;
    let lerpLookRate = 9.5;

    if (mode === 'menu') {
      const a = elapsedSec * 0.28 + this.orbitYawOffset;
      desiredPos.set(
        showcaseCenter.x + Math.sin(a) * 7.8,
        showcaseCenter.y + 2.4 + Math.sin(elapsedSec * 0.7) * 0.2,
        showcaseCenter.z + Math.cos(a) * 7.8
      );
      desiredLook.set(showcaseCenter.x + 0.9, showcaseCenter.y + 0.95, showcaseCenter.z);
      desiredFov = 46;
      lerpPosRate = 5.5;
    } else if (mode === 'garage') {
      const a = 0.65 + elapsedSec * 0.22 + this.orbitYawOffset;
      desiredPos.set(
        showcaseCenter.x + Math.sin(a) * 6.4,
        showcaseCenter.y + 2.0,
        showcaseCenter.z + Math.cos(a) * 6.4
      );
      desiredLook.set(showcaseCenter.x, showcaseCenter.y + 0.85, showcaseCenter.z);
      desiredFov = 44;
      lerpPosRate = 6.5;
    } else if (mode === 'track-overview' && course) {
      const s = sampleCourseAtT(course, (elapsedSec * 0.04) % 1);
      desiredPos.set(s.point.x + 28, s.point.y + 34, s.point.z + 28);
      desiredLook.copy(s.point).addScaledVector(s.tangent, 16);
      desiredFov = 58;
      lerpPosRate = 3.5;
    } else if (mode === 'race-intro' && course && player) {
      if (introProgress < 0.36) {
        // Aerial sweep over track to grid
        const t = THREE.MathUtils.lerp(0.18, 0.97, introProgress / 0.36);
        const s = sampleCourseAtT(course, t);
        desiredPos.set(s.point.x + s.right.x * 16, s.point.y + 18, s.point.z + s.right.z * 16);
        desiredLook.copy(s.point);
        desiredFov = 60;
      } else if (introProgress < 0.72) {
        // Starting grid sweep past competing vehicles
        const local = (introProgress - 0.36) / 0.36;
        const s = sampleCourseAtT(course, 0.96 + local * 0.03);
        desiredPos.copy(s.point).addScaledVector(s.right, -10 + local * 6).add(new THREE.Vector3(0, 4.5, 0));
        desiredLook.copy(s.point).add(new THREE.Vector3(0, 1.2, 0));
        desiredFov = 50;
      } else {
        // Hero close-up on player's selected vehicle -> swoop behind
        const local = (introProgress - 0.72) / 0.28;
        const fwd = new THREE.Vector3(Math.sin(player.heading), 0, Math.cos(player.heading));
        const right = new THREE.Vector3(fwd.z, 0, -fwd.x);
        const heroPos = player.position.clone().addScaledVector(fwd, 5.2).addScaledVector(right, 3.8).add(new THREE.Vector3(0, 2.2, 0));
        const chasePos = player.position.clone().addScaledVector(fwd, -9.2).add(new THREE.Vector3(0, 4.2, 0));
        desiredPos.lerpVectors(heroPos, chasePos, local);
        desiredLook.copy(player.position).add(new THREE.Vector3(0, 1.2, 0));
        desiredFov = THREE.MathUtils.lerp(45, 58, local);
      }
      lerpPosRate = 6.0;
    } else if (mode === 'race-countdown' && player) {
      const fwd = new THREE.Vector3(Math.sin(player.heading), 0, Math.cos(player.heading));
      desiredPos.copy(player.position).addScaledVector(fwd, -8.5).add(new THREE.Vector3(0, 3.8, 0));
      desiredLook.copy(player.position).addScaledVector(fwd, 7.5).add(new THREE.Vector3(0, 1.1, 0));
      desiredFov = 58;
      lerpPosRate = 8.0;
    } else if (mode === 'racing' && player) {
      const fwd = new THREE.Vector3(Math.sin(player.heading), 0, Math.cos(player.heading));
      const right = new THREE.Vector3(fwd.z, 0, -fwd.x);

      if (racingView === 'hood') {
        desiredPos.copy(player.position).addScaledVector(fwd, 1.2).add(new THREE.Vector3(0, 1.55, 0));
        desiredLook.copy(player.position).addScaledVector(fwd, 22).add(new THREE.Vector3(0, 1.2, 0));
        desiredFov = 66 + (player.isNitroActive ? 8 : 0);
        lerpPosRate = 18;
        lerpLookRate = 20;
      } else {
        const distBack = racingView === 'far' ? 11.8 : 8.6;
        const heightUp = racingView === 'far' ? 5.2 : 3.9;
        const jumpPull = player.grounded ? 0 : Math.min(2.2, player.airTime * 2.5);
        const driftSwing = player.isDrifting ? player.driftDir * 1.35 : 0;
        const nitroZoom = player.isNitroActive || player.boostTimer > 0 ? -0.9 : 0;

        desiredPos
          .copy(player.position)
          .addScaledVector(fwd, -(distBack + jumpPull + nitroZoom))
          .addScaledVector(right, driftSwing)
          .add(new THREE.Vector3(0, heightUp + jumpPull * 0.45, 0));

        desiredLook
          .copy(player.position)
          .addScaledVector(fwd, 8.5)
          .add(new THREE.Vector3(0, 1.25, 0));

        const speedRatio = Math.min(1.2, Math.abs(player.speed) / 48);
        const fovBoost = (player.isNitroActive || player.boostTimer > 0) && !graphics.reducedMotion ? 11 : 0;
        desiredFov = 56 + speedRatio * 7 + fovBoost;
      }
    } else if (mode === 'race-finish' && player) {
      const a = elapsedSec * 0.9;
      desiredPos.set(
        player.position.x + Math.sin(a) * 9.5,
        player.position.y + 3.6,
        player.position.z + Math.cos(a) * 9.5
      );
      desiredLook.copy(player.position).add(new THREE.Vector3(0, 1.1, 0));
      desiredFov = 50;
      lerpPosRate = 4.5;
    } else if (mode === 'podium') {
      const a = Math.sin(elapsedSec * 0.45) * 0.35;
      desiredPos.set(
        showcaseCenter.x + Math.sin(a) * 11.5,
        showcaseCenter.y + 4.2,
        showcaseCenter.z + Math.cos(a) * 11.5
      );
      desiredLook.set(showcaseCenter.x, showcaseCenter.y + 2.1, showcaseCenter.z);
      desiredFov = 46;
      lerpPosRate = 5.0;
    }

    const pAlpha = 1 - Math.exp(-lerpPosRate * dt);
    const lAlpha = 1 - Math.exp(-lerpLookRate * dt);
    this.currentPos.lerp(desiredPos, pAlpha);
    this.currentLook.lerp(desiredLook, lAlpha);
    this.currentFov = THREE.MathUtils.lerp(this.currentFov, desiredFov, Math.min(1, dt * 6));

    // Trauma Shake (respects reducedMotion and cameraShake setting)
    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.2);
    const shakeFactor = graphics.reducedMotion ? 0 : graphics.cameraShake;
    const shakeMag = this.shakeTrauma * this.shakeTrauma * 0.42 * shakeFactor;

    camera.position.set(
      this.currentPos.x + (Math.random() - 0.5) * shakeMag,
      this.currentPos.y + (Math.random() - 0.5) * shakeMag,
      this.currentPos.z + (Math.random() - 0.5) * shakeMag
    );
    camera.lookAt(this.currentLook);
    if (Math.abs(camera.fov - this.currentFov) > 0.05) {
      camera.fov = this.currentFov;
      camera.updateProjectionMatrix();
    }
  }
}
