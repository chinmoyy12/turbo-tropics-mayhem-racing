import * as THREE from 'three';
import { TrackBiome } from '../data/types';

export interface ProceduralTexturePack {
  asphaltMap: THREE.CanvasTexture;
  asphaltRoughness: THREE.CanvasTexture;
  checkeredMap: THREE.CanvasTexture;
  boostChevronMap: THREE.CanvasTexture;
  waterRippleMap: THREE.CanvasTexture;
  wheelTreadMap: THREE.CanvasTexture;
  rimSpokeMap: THREE.CanvasTexture;
  palmBarkMap: THREE.CanvasTexture;
  particleSoftMap: THREE.CanvasTexture;
  biomeGroundMaps: Record<TrackBiome, THREE.CanvasTexture>;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context for procedural texture generation.');
  }
  return [canvas, ctx];
}

function wrapTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  srgb = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createAsphaltTextures(): {
  map: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#2d3748';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle asphalt aggregate noise
  for (let i = 0; i < 6500; i++) {
    const x = (i * 73) % 512;
    const y = ((i * 199) + ((i >> 4) * 37)) % 512;
    const shade = 34 + (i % 28);
    ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 10})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Edge stripes and subtle dashed center racing line
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(14, 0, 10, 512);
  ctx.fillRect(488, 0, 10, 512);

  ctx.fillStyle = 'rgba(251, 191, 36, 0.72)';
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(251, y + 8, 10, 34);
  }

  const [rc, rctx] = makeCanvas(256, 256);
  rctx.fillStyle = '#b0b0b0';
  rctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = (i * 59) % 256;
    const y = (i * 131) % 256;
    const v = 130 + (i % 80);
    rctx.fillStyle = `rgb(${v},${v},${v})`;
    rctx.fillRect(x, y, 2, 2);
  }

  return {
    map: wrapTexture(c, 1, 18, true),
    roughness: wrapTexture(rc, 1, 18, false),
  };
}

function createCheckeredTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 64);
  const size = 16;
  for (let y = 0; y < 64; y += size) {
    for (let x = 0; x < 256; x += size) {
      const even = ((x / size + y / size) | 0) % 2 === 0;
      ctx.fillStyle = even ? '#ffffff' : '#0f172a';
      ctx.fillRect(x, y, size, size);
    }
  }
  return wrapTexture(c, 1, 1, true);
}

function createBoostChevronTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#0284c7');
  grad.addColorStop(0.5, '#06b6d4');
  grad.addColorStop(1, '#22d3ee');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const cy of [64, 148, 232]) {
    ctx.beginPath();
    ctx.moveTo(40, cy + 30);
    ctx.lineTo(128, cy - 28);
    ctx.lineTo(216, cy + 30);
    ctx.stroke();
  }
  return wrapTexture(c, 1, 1, true);
}

function createWaterRippleTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#0891b2';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 65; i++) {
    const x = (i * 89) % 256;
    const y = (i * 53) % 256;
    const w = 30 + (i % 40);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(6, 182, 212, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y, w, 6, 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  return wrapTexture(c, 14, 14, true);
}

function createWheelTextures(): { tread: THREE.CanvasTexture; rim: THREE.CanvasTexture } {
  const [tc, tctx] = makeCanvas(128, 256);
  tctx.fillStyle = '#18181b';
  tctx.fillRect(0, 0, 128, 256);
  tctx.fillStyle = '#27272a';
  for (let y = 0; y < 256; y += 16) {
    tctx.fillRect(8, y + 2, 46, 8);
    tctx.fillRect(74, y + 9, 46, 8);
  }

  const [rc, rctx] = makeCanvas(256, 256);
  rctx.fillStyle = '#111827';
  rctx.fillRect(0, 0, 256, 256);
  rctx.translate(128, 128);
  rctx.strokeStyle = '#e2e8f0';
  rctx.lineWidth = 14;
  rctx.beginPath();
  rctx.arc(0, 0, 108, 0, Math.PI * 2);
  rctx.stroke();

  for (let i = 0; i < 5; i++) {
    rctx.save();
    rctx.rotate((i * Math.PI * 2) / 5);
    rctx.fillStyle = '#cbd5e1';
    rctx.fillRect(-10, -104, 20, 88);
    rctx.restore();
  }
  rctx.fillStyle = '#ff5e1a';
  rctx.beginPath();
  rctx.arc(0, 0, 26, 0, Math.PI * 2);
  rctx.fill();

  return {
    tread: wrapTexture(tc, 1, 2, true),
    rim: wrapTexture(rc, 1, 1, true),
  };
}

function createPalmBarkTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 256);
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 256; y += 18) {
    ctx.fillStyle = y % 36 === 0 ? '#523218' : '#7c532e';
    ctx.fillRect(0, y, 128, 8);
  }
  return wrapTexture(c, 1, 3, true);
}

function createSoftParticleTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.75)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createBiomeGroundTexture(biome: TrackBiome): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const palettes: Record<TrackBiome, [string, string, string]> = {
    tropical: ['#e9c46a', '#f4d58d', '#d4a373'],
    jungle: ['#1b4332', '#2d6a4f', '#143325'],
    volcano: ['#292524', '#44403c', '#7c2d12'],
    snow: ['#e2e8f0', '#f8fafc', '#cbd5e1'],
    ruins: ['#d97706', '#eab308', '#b45309'],
    futuristic: ['#090d16', '#0f172a', '#164e63'],
  };
  const [base, dotA, dotB] = palettes[biome];
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  if (biome === 'futuristic') {
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
  } else {
    for (let i = 0; i < 1400; i++) {
      const x = (i * 47) % 256;
      const y = (i * 113) % 256;
      ctx.fillStyle = i % 3 === 0 ? dotA : dotB;
      ctx.fillRect(x, y, 4, 4);
    }
  }
  return wrapTexture(c, 36, 36, true);
}

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

let cachedPack: ProceduralTexturePack | null = null;

export function getCachedTexturePack(): ProceduralTexturePack | null {
  return cachedPack;
}

export async function generateTexturePackStaged(
  onProgress: (progress: number, label: string) => void
): Promise<ProceduralTexturePack> {
  if (cachedPack) {
    onProgress(1, 'Texture cache ready');
    return cachedPack;
  }

  onProgress(0.12, 'Synthesizing track asphalt & racing markings...');
  await nextFrame();
  const asphalt = createAsphaltTextures();

  onProgress(0.28, 'Generating checkered gantry & boost chevrons...');
  await nextFrame();
  const checkeredMap = createCheckeredTexture();
  const boostChevronMap = createBoostChevronTexture();

  onProgress(0.45, 'Baking tropical water ripples & particle sprites...');
  await nextFrame();
  const waterRippleMap = createWaterRippleTexture();
  const particleSoftMap = createSoftParticleTexture();

  onProgress(0.64, 'Machining alloy rims, tire treads & island foliage...');
  await nextFrame();
  const wheel = createWheelTextures();
  const palmBarkMap = createPalmBarkTexture();

  onProgress(0.84, 'Painting 6 biome terrains & lighting surfaces...');
  await nextFrame();
  const biomeGroundMaps: Record<TrackBiome, THREE.CanvasTexture> = {
    tropical: createBiomeGroundTexture('tropical'),
    jungle: createBiomeGroundTexture('jungle'),
    volcano: createBiomeGroundTexture('volcano'),
    snow: createBiomeGroundTexture('snow'),
    ruins: createBiomeGroundTexture('ruins'),
    futuristic: createBiomeGroundTexture('futuristic'),
  };

  onProgress(0.95, 'Compiling shaders & warm-starting audio DSP...');
  await nextFrame();

  cachedPack = {
    asphaltMap: asphalt.map,
    asphaltRoughness: asphalt.roughness,
    checkeredMap,
    boostChevronMap,
    waterRippleMap,
    wheelTreadMap: wheel.tread,
    rimSpokeMap: wheel.rim,
    palmBarkMap,
    particleSoftMap,
    biomeGroundMaps,
  };
  return cachedPack;
}
