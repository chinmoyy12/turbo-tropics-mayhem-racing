import * as THREE from 'three';
import { EffectQuality } from '../data/types';

interface ParticleSlot {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  life: number;
  sizeStart: number;
  sizeEnd: number;
  gravity: number;
  color: THREE.Color;
}

interface SkidSlot {
  active: boolean;
  age: number;
  life: number;
}

const MAX_PARTICLES = 900;
const MAX_SKIDS = 240;

export class PooledParticleSystem {
  public readonly group = new THREE.Group();
  private mesh: THREE.InstancedMesh;
  private skidMesh: THREE.InstancedMesh;
  private slots: ParticleSlot[] = [];
  private skids: SkidSlot[] = [];
  private cursor = 0;
  private skidCursor = 0;
  private quality: EffectQuality = 'high';

  private dummy = new THREE.Object3D();
  private tempColor = new THREE.Color();

  constructor() {
    const geo = new THREE.IcosahedronGeometry(0.32, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, MAX_PARTICLES);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    const skidGeo = new THREE.PlaneGeometry(0.45, 1.35);
    skidGeo.rotateX(-Math.PI / 2);
    const skidMat = new THREE.MeshBasicMaterial({
      color: '#0f172a',
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.skidMesh = new THREE.InstancedMesh(skidGeo, skidMat, MAX_SKIDS);
    this.skidMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.skidMesh.frustumCulled = false;

    const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.slots.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        age: 0,
        life: 1,
        sizeStart: 1,
        sizeEnd: 0,
        gravity: 0,
        color: new THREE.Color('#ffffff'),
      });
      this.mesh.setMatrixAt(i, zeroMat);
      this.mesh.setColorAt(i, this.tempColor);
    }

    for (let i = 0; i < MAX_SKIDS; i++) {
      this.skids.push({ active: false, age: 0, life: 6 });
      this.skidMesh.setMatrixAt(i, zeroMat);
    }

    this.group.add(this.mesh, this.skidMesh);
  }

  public setQuality(q: EffectQuality): void {
    this.quality = q;
  }

  public clear(): void {
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.slots[i].active = false;
      this.mesh.setMatrixAt(i, zero);
    }
    for (let i = 0; i < MAX_SKIDS; i++) {
      this.skids[i].active = false;
      this.skidMesh.setMatrixAt(i, zero);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.skidMesh.instanceMatrix.needsUpdate = true;
  }

  private getSpawnChance(): number {
    if (this.quality === 'low') return 0.35;
    if (this.quality === 'medium') return 0.68;
    return 1.0;
  }

  public spawn(params: {
    pos: THREE.Vector3;
    vel: THREE.Vector3;
    color: string;
    life: number;
    sizeStart: number;
    sizeEnd: number;
    gravity?: number;
  }): void {
    if (Math.random() > this.getSpawnChance()) return;
    const slot = this.slots[this.cursor];
    this.cursor = (this.cursor + 1) % MAX_PARTICLES;

    slot.active = true;
    slot.pos.copy(params.pos);
    slot.vel.copy(params.vel);
    slot.age = 0;
    slot.life = Math.max(0.08, params.life);
    slot.sizeStart = params.sizeStart;
    slot.sizeEnd = params.sizeEnd;
    slot.gravity = params.gravity ?? 0;
    slot.color.set(params.color);
    this.mesh.setColorAt(this.cursor === 0 ? MAX_PARTICLES - 1 : this.cursor - 1, slot.color);
  }

  public spawnBurst(
    origin: THREE.Vector3,
    count: number,
    colors: string[],
    speed: number,
    life = 0.65,
    size = 1.1,
    gravity = 12
  ): void {
    const actual = Math.max(1, Math.round(count * this.getSpawnChance()));
    for (let i = 0; i < actual; i++) {
      const theta = Math.random() * Math.PI * 2;
      const up = Math.random() * 0.85 + 0.15;
      const s = speed * (0.45 + Math.random() * 0.7);
      const vel = new THREE.Vector3(Math.cos(theta) * s, up * s, Math.sin(theta) * s);
      this.spawn({
        pos: origin.clone(),
        vel,
        color: colors[i % colors.length],
        life: life * (0.7 + Math.random() * 0.5),
        sizeStart: size,
        sizeEnd: 0.05,
        gravity,
      });
    }
  }

  public spawnSkidMark(pos: THREE.Vector3, heading: number): void {
    if (this.quality === 'low') return;
    const idx = this.skidCursor;
    this.skidCursor = (this.skidCursor + 1) % MAX_SKIDS;
    this.skids[idx].active = true;
    this.skids[idx].age = 0;
    this.skids[idx].life = 5.5;

    this.dummy.position.set(pos.x, pos.y + 0.04, pos.z);
    this.dummy.rotation.set(0, heading, 0);
    this.dummy.scale.set(1, 1, 1);
    this.dummy.updateMatrix();
    this.skidMesh.setMatrixAt(idx, this.dummy.matrix);
    this.skidMesh.instanceMatrix.needsUpdate = true;
  }

  public update(dt: number): void {
    let anyDirty = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const s = this.slots[i];
      if (!s.active) continue;
      anyDirty = true;
      s.age += dt;
      if (s.age >= s.life) {
        s.active = false;
        this.dummy.scale.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }

      s.vel.y -= s.gravity * dt;
      s.pos.addScaledVector(s.vel, dt);
      const k = s.age / s.life;
      const scale = THREE.MathUtils.lerp(s.sizeStart, s.sizeEnd, k);
      this.dummy.position.copy(s.pos);
      this.dummy.rotation.set(s.age * 3, s.age * 2, 0);
      this.dummy.scale.setScalar(scale);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      this.mesh.setColorAt(i, s.color);
    }

    if (anyDirty) {
      this.mesh.instanceMatrix.needsUpdate = true;
      if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    }

    let skidDirty = false;
    for (let i = 0; i < MAX_SKIDS; i++) {
      const sk = this.skids[i];
      if (!sk.active) continue;
      sk.age += dt;
      if (sk.age >= sk.life) {
        sk.active = false;
        this.dummy.scale.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.skidMesh.setMatrixAt(i, this.dummy.matrix);
        skidDirty = true;
      }
    }
    if (skidDirty) {
      this.skidMesh.instanceMatrix.needsUpdate = true;
    }
  }
}
