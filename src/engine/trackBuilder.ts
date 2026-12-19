import * as THREE from 'three';
import { TrackDef } from '../data/types';
import {
  ObstacleEntity,
  PickupEntity,
  TrackCourseData,
  getSurfaceTypeAt,
  sampleCourseAtT,
} from './physics';
import { ProceduralTexturePack } from './textures';

export interface BuiltTrackScene {
  root: THREE.Group;
  pickupMeshes: Map<number, THREE.Group>;
  obstacleMeshes: Map<number, THREE.Group>;
  animatedPalms: Array<{ group: THREE.Group; phase: number }>;
  animatedProps: Array<{ mesh: THREE.Object3D; speed: number; axis: 'y' | 'z' | 'bob'; baseY: number }>;
  clouds: Array<{ mesh: THREE.Group; speed: number; range: number }>;
  birds: Array<{ group: THREE.Group; orbitRadius: number; speed: number; phase: number; center: THREE.Vector3 }>;
  waterMesh: THREE.Mesh | null;
  waterfallMeshes: THREE.Mesh[];
}

export function buildTrackWorld(
  course: TrackCourseData,
  textures: ProceduralTexturePack,
  pickups: PickupEntity[],
  obstacles: ObstacleEntity[]
): BuiltTrackScene {
  const track = course.track;
  const root = new THREE.Group();
  const animatedPalms: BuiltTrackScene['animatedPalms'] = [];
  const animatedProps: BuiltTrackScene['animatedProps'] = [];
  const clouds: BuiltTrackScene['clouds'] = [];
  const birds: BuiltTrackScene['birds'] = [];
  const waterfallMeshes: THREE.Mesh[] = [];
  const pickupMeshes = new Map<number, THREE.Group>();
  const obstacleMeshes = new Map<number, THREE.Group>();

  // 1. Sky dome shader gradient
  const skyGeo = new THREE.SphereGeometry(560, 28, 18);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(track.skyTop) },
      bottomColor: { value: new THREE.Color(track.skyBottom) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp((vWorldPos.y + 40.0) / 360.0, 0.0, 1.0);
        gl_FragColor = vec4(mix(bottomColor, topColor, pow(h, 0.72)), 1.0);
      }
    `,
  });
  root.add(new THREE.Mesh(skyGeo, skyMat));

  // 2. Ground terrain & animated water/lava plane
  const groundTex = textures.biomeGroundMaps[track.biome];
  const groundGeo = new THREE.PlaneGeometry(1100, 1100, 32, 32);
  groundGeo.rotateX(-Math.PI / 2);
  const posAttr = groundGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const dist = Math.hypot(x - 15, z + 10);
    const terrainY =
      dist < 195
        ? -0.85
        : dist < 245
        ? THREE.MathUtils.lerp(-0.85, -3.5, (dist - 195) / 50)
        : -3.5 + (dist - 245) * 0.085;
    posAttr.setY(i, terrainY);
  }
  groundGeo.computeVertexNormals();
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: 0.92,
    metalness: 0.05,
  });
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.position.set(80, 0, -30);
  groundMesh.receiveShadow = true;
  root.add(groundMesh);

  let waterMesh: THREE.Mesh | null = null;
  if (track.biome === 'tropical' || track.biome === 'volcano' || track.biome === 'jungle') {
    const waterGeo = new THREE.PlaneGeometry(1100, 1100);
    waterGeo.rotateX(-Math.PI / 2);
    const isLava = track.biome === 'volcano';
    const waterMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(track.waterColor),
      map: textures.waterRippleMap,
      emissive: isLava ? new THREE.Color('#ea580c') : new THREE.Color('#083344'),
      emissiveIntensity: isLava ? 0.85 : 0.15,
      roughness: isLava ? 0.45 : 0.18,
      metalness: isLava ? 0.1 : 0.35,
      transparent: !isLava,
      opacity: isLava ? 1 : 0.88,
    });
    waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.set(80, -2.15, -30);
    root.add(waterMesh);
  }

  // 3. Spline Track Road, Shoulders, Curbs, and Surface Zones
  const segs = course.samples.length;
  const halfRoad = track.roadWidth * 0.5;
  const roadMesh = buildRibbonMesh(course, halfRoad, 0.02, textures.asphaltMap, track.roadColor, 0.78, textures.asphaltRoughness);
  roadMesh.receiveShadow = true;
  root.add(roadMesh);

  // Shoulders under the road
  const shoulderMesh = buildRibbonMesh(course, halfRoad + 3.8, -0.05, null, track.shoulderColor, 0.92);
  shoulderMesh.receiveShadow = true;
  root.add(shoulderMesh);

  // Alternating colored curbs + low safety guardrails
  const curbGeo = new THREE.BoxGeometry(1.1, 0.24, 3.2);
  const railGeo = new THREE.BoxGeometry(0.28, 0.85, 3.6);
  const curbMatA = new THREE.MeshStandardMaterial({ color: track.curbColorA, roughness: 0.5 });
  const curbMatB = new THREE.MeshStandardMaterial({ color: track.curbColorB, roughness: 0.5 });
  const railMat = new THREE.MeshStandardMaterial({
    color: track.biome === 'futuristic' ? '#06b6d4' : '#e2e8f0',
    emissive: track.biome === 'futuristic' ? '#0891b2' : '#000000',
    emissiveIntensity: track.biome === 'futuristic' ? 0.6 : 0,
    metalness: 0.45,
    roughness: 0.35,
  });

  const curbCount = segs;
  const curbInstA = new THREE.InstancedMesh(curbGeo, curbMatA, curbCount);
  const curbInstB = new THREE.InstancedMesh(curbGeo, curbMatB, curbCount);
  const railInst = new THREE.InstancedMesh(railGeo, railMat, curbCount * 2);
  const dummy = new THREE.Object3D();
  let aIdx = 0;
  let bIdx = 0;
  let rIdx = 0;

  for (let i = 0; i < segs; i++) {
    const s = course.samples[i];
    const yaw = Math.atan2(s.tangent.x, s.tangent.z);
    for (const side of [-1, 1]) {
      const curbPos = s.point.clone().addScaledVector(s.right, side * (halfRoad + 0.5));
      dummy.position.set(curbPos.x, curbPos.y + 0.08, curbPos.z);
      dummy.rotation.set(-s.tangent.y * 0.8, yaw, 0);
      dummy.updateMatrix();
      if ((i + (side > 0 ? 1 : 0)) % 2 === 0) {
        curbInstA.setMatrixAt(aIdx++, dummy.matrix);
      } else {
        curbInstB.setMatrixAt(bIdx++, dummy.matrix);
      }

      if (i % 2 === 0) {
        const railPos = s.point.clone().addScaledVector(s.right, side * (halfRoad + 1.9));
        dummy.position.set(railPos.x, railPos.y + 0.42, railPos.z);
        dummy.updateMatrix();
        railInst.setMatrixAt(rIdx++, dummy.matrix);
      }
    }
  }
  curbInstA.count = aIdx;
  curbInstB.count = bIdx;
  railInst.count = rIdx;
  curbInstA.instanceMatrix.needsUpdate = true;
  curbInstB.instanceMatrix.needsUpdate = true;
  railInst.instanceMatrix.needsUpdate = true;
  root.add(curbInstA, curbInstB, railInst);

  // 4. Boost Pads & Ramps & Special Surface Visuals
  const boostMat = new THREE.MeshStandardMaterial({
    map: textures.boostChevronMap,
    emissive: new THREE.Color('#0ea5e9'),
    emissiveIntensity: 0.75,
    roughness: 0.25,
  });
  for (const bp of track.boostPads) {
    const s = sampleCourseAtT(course, bp);
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 7.6), boostMat);
    pad.position.copy(s.point).add(new THREE.Vector3(0, 0.07, 0));
    pad.rotation.order = 'YXZ';
    pad.rotation.y = Math.atan2(s.tangent.x, s.tangent.z);
    pad.rotation.x = -Math.PI / 2;
    root.add(pad);
  }

  for (const r of track.ramps) {
    const s = sampleCourseAtT(course, r.t);
    const rampW = track.roadWidth * r.widthRatio;
    const rampGeo = new THREE.BoxGeometry(rampW, 0.35, r.length);
    const rampMat = new THREE.MeshStandardMaterial({
      color: track.accentColor,
      emissive: new THREE.Color(track.accentColor),
      emissiveIntensity: 0.22,
      roughness: 0.4,
    });
    const rampMesh = new THREE.Mesh(rampGeo, rampMat);
    const angle = Math.atan2(r.height, r.length);
    rampMesh.position.copy(s.point).add(new THREE.Vector3(0, r.height * 0.45, 0));
    rampMesh.rotation.order = 'YXZ';
    rampMesh.rotation.y = Math.atan2(s.tangent.x, s.tangent.z);
    rampMesh.rotation.x = -angle;
    rampMesh.castShadow = true;
    rampMesh.receiveShadow = true;
    root.add(rampMesh);
  }

  // Highlight water/ice/mud zones directly on the road surface
  for (let i = 0; i < segs; i++) {
    const s = course.samples[i];
    const zone = getSurfaceTypeAt(track, s.t, 0);
    if (zone === 'water' || zone === 'ice' || zone === 'mud') {
      const zColor = zone === 'ice' ? '#bae6fd' : zone === 'water' ? '#06b6d4' : '#78350f';
      const patch = new THREE.Mesh(
        new THREE.PlaneGeometry(track.roadWidth * 0.72, 2.8),
        new THREE.MeshStandardMaterial({
          color: zColor,
          transparent: true,
          opacity: 0.58,
          roughness: zone === 'ice' ? 0.1 : 0.65,
        })
      );
      patch.position.copy(s.point).add(new THREE.Vector3(0, 0.06, 0));
      patch.rotation.order = 'YXZ';
      patch.rotation.y = Math.atan2(s.tangent.x, s.tangent.z);
      patch.rotation.x = -Math.PI / 2;
      root.add(patch);
    }
  }

  // 5. Start / Finish Checkered Gantry Arch
  const startSample = sampleCourseAtT(course, 0);
  const archGroup = buildStartFinishArch(track, textures, halfRoad);
  archGroup.position.copy(startSample.point);
  archGroup.rotation.y = Math.atan2(startSample.tangent.x, startSample.tangent.z);
  root.add(archGroup);

  // 6. Pickups (Rotating Power-Up Crates & Gold Coins)
  for (const p of pickups) {
    const g = new THREE.Group();
    if (p.kind === 'powerup') {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 1.5, 1.5),
        new THREE.MeshStandardMaterial({
          color: '#f59e0b',
          emissive: '#ff5e1a',
          emissiveIntensity: 0.45,
          roughness: 0.25,
          metalness: 0.35,
        })
      );
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.25, 0.09, 8, 24),
        new THREE.MeshBasicMaterial({ color: '#22d3ee' })
      );
      g.add(box, ring);
    } else {
      const coin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.65, 0.18, 18),
        new THREE.MeshStandardMaterial({
          color: '#facc15',
          emissive: '#ca8a04',
          emissiveIntensity: 0.35,
          metalness: 0.75,
          roughness: 0.2,
        })
      );
      coin.rotation.x = Math.PI / 2;
      g.add(coin);
    }
    g.position.copy(p.position);
    root.add(g);
    pickupMeshes.set(p.id, g);
  }

  // 7. Track Obstacles
  for (const obs of obstacles) {
    const g = new THREE.Group();
    let mesh: THREE.Mesh;
    if (obs.kind === 'crab') {
      mesh = new THREE.Mesh(
        new THREE.SphereGeometry(obs.radius * 0.85, 14, 10),
        new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.4 })
      );
      mesh.scale.set(1.3, 0.7, 1.0);
    } else if (obs.kind === 'crystal') {
      mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(obs.radius, 0),
        new THREE.MeshStandardMaterial({
          color: track.accentColor,
          emissive: track.accentColor,
          emissiveIntensity: 0.55,
          roughness: 0.2,
        })
      );
    } else if (obs.kind === 'drone') {
      mesh = new THREE.Mesh(
        new THREE.TorusGeometry(obs.radius * 0.75, 0.28, 10, 18),
        new THREE.MeshStandardMaterial({
          color: '#22d3ee',
          emissive: '#06b6d4',
          emissiveIntensity: 0.8,
        })
      );
    } else if (obs.kind === 'barrel') {
      mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(obs.radius * 0.65, obs.radius * 0.65, obs.radius * 1.4, 14),
        new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.7 })
      );
    } else {
      mesh = new THREE.Mesh(
        new THREE.DodecahedronGeometry(obs.radius * 0.9, 0),
        new THREE.MeshStandardMaterial({ color: '#57534e', roughness: 0.85 })
      );
    }
    mesh.position.y = obs.kind === 'drone' ? 1.45 : obs.radius * 0.75;
    mesh.castShadow = true;
    g.add(mesh);
    g.position.copy(obs.position);
    root.add(g);
    obstacleMeshes.set(obs.id, g);
  }

  // 8. Biome Scenery (Palms, Volcanoes/Towers, Pine Trees, Obelisks, Waterfalls, Clouds, Birds)
  populateBiomeScenery({
    course,
    textures,
    root,
    animatedPalms,
    animatedProps,
    waterfallMeshes,
  });

  // Moving Clouds (batched lightweight puffs)
  const cloudMat = new THREE.MeshStandardMaterial({
    color: track.biome === 'futuristic' ? '#6366f1' : '#ffffff',
    transparent: true,
    opacity: track.biome === 'volcano' ? 0.42 : 0.82,
    roughness: 1,
  });
  const puffGeo = new THREE.SphereGeometry(8.5, 7, 6);
  for (let i = 0; i < 10; i++) {
    const cg = new THREE.Group();
    for (let j = 0; j < 2; j++) {
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      puff.position.set((j - 0.5) * 10, j * 1.5, 0);
      puff.scale.set(1.6, 0.65, 1.1);
      cg.add(puff);
    }
    cg.position.set(-200 + i * 52, 68 + (i % 4) * 14, -180 + (i % 4) * 95);
    root.add(cg);
    clouds.push({ mesh: cg, speed: 3 + (i % 3) * 1.4, range: 340 });
  }

  // Flying Birds / Cyber Drones
  for (let i = 0; i < 6; i++) {
    const bg = new THREE.Group();
    const wingMat = new THREE.MeshBasicMaterial({
      color: track.biome === 'futuristic' ? '#22d3ee' : '#f8fafc',
      side: THREE.DoubleSide,
    });
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.35), wingMat);
    wingL.position.x = -0.55;
    const wingR = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.35), wingMat);
    wingR.position.x = 0.55;
    bg.add(wingL, wingR);
    root.add(bg);
    birds.push({
      group: bg,
      orbitRadius: 45 + (i % 4) * 24,
      speed: 0.28 + (i % 3) * 0.09,
      phase: i * 1.1,
      center: new THREE.Vector3(70 + (i % 3) * 45, 24 + (i % 4) * 6, -40 + (i % 2) * 60),
    });
  }

  return {
    root,
    pickupMeshes,
    obstacleMeshes,
    animatedPalms,
    animatedProps,
    clouds,
    birds,
    waterMesh,
    waterfallMeshes,
  };
}

function buildRibbonMesh(
  course: TrackCourseData,
  halfWidth: number,
  yOffset: number,
  map: THREE.Texture | null,
  color: string,
  roughness: number,
  roughnessMap?: THREE.Texture
): THREE.Mesh {
  const segs = course.samples.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const s = course.samples[i % segs];
    const left = s.point.clone().addScaledVector(s.right, -halfWidth);
    const right = s.point.clone().addScaledVector(s.right, halfWidth);
    positions.push(left.x, left.y + yOffset, left.z);
    positions.push(right.x, right.y + yOffset, right.z);
    const v = i / segs;
    uvs.push(0, v);
    uvs.push(1, v);
  }

  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    // Counter-clockwise upward-facing winding (+right x +forward = +Y)
    indices.push(a, b, c, b, d, c);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const matParams: THREE.MeshStandardMaterialParameters = {
    color: map ? '#ffffff' : color,
    roughness,
    metalness: 0.08,
  };
  if (map) matParams.map = map;
  if (roughnessMap) matParams.roughnessMap = roughnessMap;
  const mat = new THREE.MeshStandardMaterial(matParams);
  return new THREE.Mesh(geo, mat);
}

function buildStartFinishArch(
  track: TrackDef,
  textures: ProceduralTexturePack,
  halfRoad: number
): THREE.Group {
  const g = new THREE.Group();
  const pillarGeo = new THREE.CylinderGeometry(0.65, 0.85, 8.8, 12);
  const pillarMat = new THREE.MeshStandardMaterial({
    color: track.accentColor,
    metalness: 0.45,
    roughness: 0.35,
  });

  const leftPillar = new THREE.Mesh(pillarGeo, pillarMat);
  leftPillar.position.set(-(halfRoad + 1.5), 4.4, 0);
  const rightPillar = new THREE.Mesh(pillarGeo, pillarMat);
  rightPillar.position.set(halfRoad + 1.5, 4.4, 0);

  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(track.roadWidth + 4, 2.2, 1.1),
    new THREE.MeshStandardMaterial({
      map: textures.checkeredMap,
      emissive: new THREE.Color(track.accentColor),
      emissiveIntensity: 0.18,
    })
  );
  banner.position.set(0, 8.2, 0);

  const strip = new THREE.Mesh(
    new THREE.PlaneGeometry(track.roadWidth, 3.2),
    new THREE.MeshBasicMaterial({ map: textures.checkeredMap })
  );
  strip.rotation.x = -Math.PI / 2;
  strip.position.y = 0.05;

  g.add(leftPillar, rightPillar, banner, strip);
  return g;
}

function createPalmTree(barkMap: THREE.Texture, scale = 1): THREE.Group {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.52, 8.5, 8),
    new THREE.MeshStandardMaterial({ map: barkMap, roughness: 0.9 })
  );
  trunk.position.y = 4.25;
  trunk.rotation.z = 0.08;
  trunk.castShadow = true;
  tree.add(trunk);

  const crown = new THREE.Group();
  crown.position.set(-0.35, 8.4, 0);
  const leafMat = new THREE.MeshStandardMaterial({
    color: '#16a34a',
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 6; i++) {
    const leafPivot = new THREE.Group();
    leafPivot.rotation.y = (i * Math.PI * 2) / 6;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.85, 4.4, 4), leafMat);
    frond.rotation.z = -Math.PI / 2.6;
    frond.position.set(1.9, 0.1, 0);
    frond.scale.set(0.35, 1, 0.9);
    leafPivot.add(frond);
    crown.add(leafPivot);
  }
  tree.add(crown);
  tree.scale.setScalar(scale);
  return tree;
}

function populateBiomeScenery(params: {
  course: TrackCourseData;
  textures: ProceduralTexturePack;
  root: THREE.Group;
  animatedPalms: BuiltTrackScene['animatedPalms'];
  animatedProps: BuiltTrackScene['animatedProps'];
  waterfallMeshes: THREE.Mesh[];
}): void {
  const { course, textures, root, animatedPalms, animatedProps, waterfallMeshes } = params;
  const track = course.track;
  const halfRoad = track.roadWidth * 0.5;

  // Perimeter scenery placed outside track clearance (optimized count for 60fps)
  for (let i = 0; i < 24; i++) {
    const t = (i / 24 + 0.02) % 1;
    const s = sampleCourseAtT(course, t);
    const side = i % 2 === 0 ? -1 : 1;
    const offset = halfRoad + 7 + (i % 5) * 4.5;
    const pos = s.point.clone().addScaledVector(s.right, side * offset);

    if (track.biome === 'tropical' || track.biome === 'jungle') {
      const palm = createPalmTree(textures.palmBarkMap, 0.9 + (i % 4) * 0.2);
      palm.position.copy(pos);
      palm.position.y -= 0.4;
      root.add(palm);
      animatedPalms.push({ group: palm, phase: i * 0.7 });
    } else if (track.biome === 'snow') {
      const pine = new THREE.Group();
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.45, 3, 7),
        new THREE.MeshStandardMaterial({ color: '#451a03' })
      );
      trunk.position.y = 1.5;
      const cone1 = new THREE.Mesh(
        new THREE.ConeGeometry(2.4, 5.5, 8),
        new THREE.MeshStandardMaterial({ color: '#065f46', roughness: 0.8 })
      );
      cone1.position.y = 4.5;
      const snowCap = new THREE.Mesh(
        new THREE.ConeGeometry(1.6, 2.8, 8),
        new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 })
      );
      snowCap.position.y = 6.2;
      pine.add(trunk, cone1, snowCap);
      pine.position.copy(pos);
      root.add(pine);
      animatedPalms.push({ group: pine, phase: i * 0.5 });
    } else if (track.biome === 'volcano') {
      const spire = new THREE.Mesh(
        new THREE.ConeGeometry(2.2 + (i % 3), 10 + (i % 4) * 3, 6),
        new THREE.MeshStandardMaterial({
          color: '#292524',
          emissive: '#ea580c',
          emissiveIntensity: i % 3 === 0 ? 0.35 : 0.05,
          roughness: 0.85,
        })
      );
      spire.position.copy(pos).add(new THREE.Vector3(0, 4, 0));
      root.add(spire);
    } else if (track.biome === 'ruins') {
      const col = new THREE.Group();
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.8, 1.0, 8.5, 8),
        new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.75 })
      );
      shaft.position.y = 4.25;
      const relic = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.1, 0),
        new THREE.MeshStandardMaterial({
          color: '#facc15',
          emissive: '#f59e0b',
          emissiveIntensity: 0.6,
        })
      );
      relic.position.y = 10.2;
      col.add(shaft, relic);
      col.position.copy(pos);
      root.add(col);
      animatedProps.push({ mesh: relic, speed: 1.6, axis: 'y', baseY: 10.2 });
    } else {
      // futuristic neon pylons
      const pylon = new THREE.Group();
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 16 + (i % 5) * 4, 2.2),
        new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.6, roughness: 0.3 })
      );
      tower.position.y = 8;
      const holo = new THREE.Mesh(
        new THREE.TorusGeometry(2.2, 0.14, 8, 20),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#22d3ee' : '#ec4899' })
      );
      holo.position.y = 14;
      pylon.add(tower, holo);
      pylon.position.copy(pos);
      root.add(pylon);
      animatedProps.push({ mesh: holo, speed: 2.0, axis: 'y', baseY: 14 });
    }
  }

  // Animated Waterfall Cliff placed cleanly in scenic island backdrop
  if (track.biome === 'tropical' || track.biome === 'jungle' || track.biome === 'snow') {
    const cliff = new THREE.Mesh(
      new THREE.DodecahedronGeometry(16, 1),
      new THREE.MeshStandardMaterial({
        color: track.biome === 'snow' ? '#cbd5e1' : '#57534e',
        roughness: 0.9,
      })
    );
    cliff.position.set(275, 14, -225);
    cliff.scale.set(1.3, 1.4, 1.1);
    root.add(cliff);

    const wfMat = new THREE.MeshStandardMaterial({
      color: track.biome === 'snow' ? '#7dd3fc' : '#22d3ee',
      map: textures.waterRippleMap,
      emissive: '#0284c7',
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.85,
    });
    const wf = new THREE.Mesh(new THREE.PlaneGeometry(11, 24), wfMat);
    wf.position.set(264, 10, -214);
    wf.rotation.y = -0.7;
    root.add(wf);
    waterfallMeshes.push(wf);
  }

  // Floating decorative rings/totems over key straights
  for (const t of [0.2, 0.6]) {
    const s = sampleCourseAtT(course, t);
    const gate = new THREE.Mesh(
      new THREE.TorusGeometry(halfRoad * 0.95, 0.42, 8, 28, Math.PI),
      new THREE.MeshStandardMaterial({
        color: track.accentColor,
        emissive: track.accentColor,
        emissiveIntensity: 0.35,
        metalness: 0.5,
      })
    );
    gate.position.copy(s.point).add(new THREE.Vector3(0, 0.5, 0));
    gate.rotation.y = Math.atan2(s.tangent.x, s.tangent.z);
    root.add(gate);
  }
}

export function updateTrackAnimations(
  scene: BuiltTrackScene,
  textures: ProceduralTexturePack,
  elapsedSec: number,
  dt: number
): void {
  // Swaying palms / trees
  for (const p of scene.animatedPalms) {
    p.group.rotation.z = Math.sin(elapsedSec * 1.4 + p.phase) * 0.045;
    p.group.rotation.x = Math.cos(elapsedSec * 1.1 + p.phase) * 0.025;
  }

  // Rotating props & relics
  for (const prop of scene.animatedProps) {
    prop.mesh.rotation.y += prop.speed * dt;
    prop.mesh.position.y = prop.baseY + Math.sin(elapsedSec * 2.2) * 0.35;
  }

  // Water & waterfall UV scrolling
  textures.waterRippleMap.offset.y -= dt * 0.28;
  textures.waterRippleMap.offset.x += dt * 0.06;

  // Clouds drift
  for (const c of scene.clouds) {
    c.mesh.position.x += c.speed * dt;
    if (c.mesh.position.x > c.range) c.mesh.position.x = -c.range;
  }

  // Flying birds orbit & wing flap
  for (const b of scene.birds) {
    const angle = elapsedSec * b.speed + b.phase;
    b.group.position.set(
      b.center.x + Math.cos(angle) * b.orbitRadius,
      b.center.y + Math.sin(angle * 2) * 2.2,
      b.center.z + Math.sin(angle) * b.orbitRadius
    );
    b.group.rotation.y = -angle;
    const flap = Math.sin(elapsedSec * 10 + b.phase) * 0.48;
    const [wL, wR] = b.group.children;
    if (wL && wR) {
      wL.rotation.z = flap;
      wR.rotation.z = -flap;
    }
  }
}
