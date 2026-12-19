import * as THREE from 'three';
import { DriverDef, VehicleDef } from '../data/types';
import { ProceduralTexturePack } from './textures';

export interface ArticulatedVehicleRig {
  root: THREE.Group;
  chassisPivot: THREE.Group;
  steeringWheel: THREE.Group;
  wheelPivots: THREE.Group[]; // [FL, FR, RL, RR]
  wheelSteerNodes: THREE.Group[]; // [FL, FR]
  wheelRestY: number[];
  exhaustFlames: THREE.Mesh[];
  shieldBubble: THREE.Mesh;
  specialAura: THREE.Mesh;
  headlightGlows: THREE.Mesh[];
  // Articulated Driver
  driverTorso: THREE.Group;
  driverHead: THREE.Group;
  driverArmL: THREE.Group;
  driverArmR: THREE.Group;
}

export function buildVehicleWithDriver(
  vehicle: VehicleDef,
  driver: DriverDef,
  textures: ProceduralTexturePack
): ArticulatedVehicleRig {
  const root = new THREE.Group();
  const chassisPivot = new THREE.Group();
  chassisPivot.position.y = vehicle.suspensionRest;
  root.add(chassisPivot);

  const primaryMat = new THREE.MeshStandardMaterial({
    color: vehicle.primaryColor,
    roughness: 0.28,
    metalness: 0.45,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: vehicle.secondaryColor,
    roughness: 0.35,
    metalness: 0.3,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: vehicle.accentColor,
    emissive: vehicle.accentColor,
    emissiveIntensity: 0.4,
    roughness: 0.25,
    metalness: 0.5,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: '#18181b',
    roughness: 0.55,
    metalness: 0.65,
  });

  // Main Chassis Body shaped per class
  const L = vehicle.chassisLength;
  const W = vehicle.chassisWidth;
  const H = vehicle.chassisHeight;

  const mainTub = new THREE.Mesh(new THREE.BoxGeometry(W * 0.78, H * 0.65, L * 0.84), primaryMat);
  mainTub.position.set(0, H * 0.32, 0);
  mainTub.castShadow = true;
  chassisPivot.add(mainTub);

  // Tapered front nose / aero splitter + cowling
  const nose = new THREE.Mesh(new THREE.BoxGeometry(W * 0.68, H * 0.36, L * 0.34), secondaryMat);
  nose.position.set(0, H * 0.22, L * 0.42);
  nose.rotation.x = 0.18;
  nose.castShadow = true;
  chassisPivot.add(nose);

  const splitter = new THREE.Mesh(new THREE.BoxGeometry(W * 0.78, 0.08, L * 0.16), darkMetalMat);
  splitter.position.set(0, 0.06, L * 0.56);
  chassisPivot.add(splitter);

  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(W * 0.58, 0.24, 0.45),
    new THREE.MeshStandardMaterial({
      color: '#0ea5e9',
      emissive: '#0284c7',
      emissiveIntensity: 0.25,
      metalness: 0.85,
      roughness: 0.12,
      transparent: true,
      opacity: 0.85,
    })
  );
  windshield.position.set(0, H * 0.68, L * 0.18);
  windshield.rotation.x = -0.58;
  chassisPivot.add(windshield);

  // Sculpted Sidepods
  for (const sx of [-1, 1]) {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.24, H * 0.42, L * 0.52), primaryMat);
    pod.position.set(sx * (W * 0.43), H * 0.26, -0.02);
    chassisPivot.add(pod);
  }

  // Racing stripe accent
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(W * 0.2, 0.05, L * 0.88), accentMat);
  stripe.position.set(0, H * 0.66, 0.12);
  chassisPivot.add(stripe);

  // Roll cage / Spoiler depending on vehicle class
  if (vehicle.vehicleClass === 'buggy') {
    const topY = H * 1.16;
    for (const sx of [-1, 1]) {
      const sideX = sx * W * 0.33;
      const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, L * 0.36, 8), darkMetalMat);
      topBar.rotation.x = Math.PI / 2;
      topBar.position.set(sideX, topY, -0.14);

      const postFront = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.62, 8), darkMetalMat);
      postFront.position.set(sideX, H * 0.85, 0.42);
      postFront.rotation.x = -0.45;

      const postRear = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.64, 8), darkMetalMat);
      postRear.position.set(sideX, H * 0.84, -0.64);
      postRear.rotation.x = 0.42;

      chassisPivot.add(topBar, postFront, postRear);
    }
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, W * 0.68, 8), accentMat);
    cross.rotation.z = Math.PI / 2;
    cross.position.set(0, topY, -0.35);
    chassisPivot.add(cross);
  } else {
    // Rear aerodynamic wing
    const wingPostL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, 0.22), darkMetalMat);
    wingPostL.position.set(-W * 0.28, H * 0.8, -L * 0.38);
    const wingPostR = wingPostL.clone();
    wingPostR.position.x = W * 0.28;
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(W * 0.96, 0.1, 0.46), accentMat);
    wingBlade.position.set(0, H * 1.08, -L * 0.41);
    wingBlade.rotation.x = 0.12;
    chassisPivot.add(wingPostL, wingPostR, wingBlade);
  }

  // Headlights & Taillights
  const headlightGlows: THREE.Mesh[] = [];
  const headMat = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
  const tailMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), headMat);
    hl.position.set(sx * W * 0.26, H * 0.32, L * 0.58);
    chassisPivot.add(hl);
    headlightGlows.push(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), tailMat);
    tl.position.set(sx * W * 0.26, H * 0.4, -L * 0.44);
    chassisPivot.add(tl);
  }

  // Twin Exhaust Pipes + Nitro Flame Cones
  const exhaustFlames: THREE.Mesh[] = [];
  const flameGeo = new THREE.ConeGeometry(0.18, 1.35, 10);
  flameGeo.rotateX(-Math.PI / 2);
  const flameMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.9,
  });
  for (const sx of [-1, 1]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.55, 10), darkMetalMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(sx * 0.38, H * 0.34, -L * 0.48);
    chassisPivot.add(pipe);

    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(sx * 0.38, H * 0.34, -L * 0.85);
    flame.visible = false;
    chassisPivot.add(flame);
    exhaustFlames.push(flame);
  }

  // Steering Wheel inside cockpit
  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(0, H * 0.72, 0.58);
  steeringWheel.rotation.x = -0.45;
  const swRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 8, 18), darkMetalMat);
  const swBar = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.04), accentMat);
  steeringWheel.add(swRing, swBar);
  chassisPivot.add(steeringWheel);

  // Articulated Wheels + Suspension Struts
  const wheelPivots: THREE.Group[] = [];
  const wheelSteerNodes: THREE.Group[] = [];
  const wheelRestY: number[] = [];

  const tireMat = new THREE.MeshStandardMaterial({
    map: textures.wheelTreadMap,
    roughness: 0.82,
    metalness: 0.1,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    map: textures.rimSpokeMap,
    roughness: 0.25,
    metalness: 0.7,
  });

  const wheelCoords: Array<[number, number, boolean]> = [
    [-W * 0.52, L * 0.34, true],
    [W * 0.52, L * 0.34, true],
    [-W * 0.54, -L * 0.32, false],
    [W * 0.54, -L * 0.32, false],
  ];

  for (const [wx, wz, isFront] of wheelCoords) {
    const steerNode = new THREE.Group();
    const wy = vehicle.wheelRadius;
    steerNode.position.set(wx, wy, wz);

    // Suspension control arm connecting chassis to hub
    const arm = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(wx) * 0.75, 0.08, 0.12), darkMetalMat);
    arm.position.set(-Math.sign(wx) * 0.35, 0.08, 0);
    steerNode.add(arm);

    const spinPivot = new THREE.Group();
    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(vehicle.wheelRadius, vehicle.wheelRadius, vehicle.wheelWidth, 18),
      tireMat
    );
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(vehicle.wheelRadius * 0.62, vehicle.wheelRadius * 0.62, vehicle.wheelWidth + 0.03, 14),
      rimMat
    );
    rim.rotation.z = Math.PI / 2;

    spinPivot.add(tire, rim);
    steerNode.add(spinPivot);
    root.add(steerNode);

    wheelPivots.push(spinPivot);
    wheelRestY.push(wy);
    if (isFront) wheelSteerNodes.push(steerNode);
  }

  // Stylized Articulated Driver seated in cockpit
  const driverTorso = new THREE.Group();
  driverTorso.position.set(0, H * 0.58, -0.04);

  const suitMat = new THREE.MeshStandardMaterial({ color: driver.suitColor, roughness: 0.45 });
  const helmetMat = new THREE.MeshStandardMaterial({
    color: driver.helmetColor,
    roughness: 0.22,
    metalness: 0.35,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: driver.visorColor,
    emissive: driver.visorColor,
    emissiveIntensity: 0.4,
    metalness: 0.8,
    roughness: 0.1,
  });

  const torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.58, 0.34), suitMat);
  torsoMesh.position.y = 0.28;
  torsoMesh.castShadow = true;
  driverTorso.add(torsoMesh);

  const driverHead = new THREE.Group();
  driverHead.position.set(0, 0.72, 0.03);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 12), helmetMat);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.14), visorMat);
  visor.position.set(0, 0.02, 0.18);
  driverHead.add(helmet, visor);
  driverTorso.add(driverHead);

  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.29, 0.34, 0.08);
    arm.rotation.y = -side * 0.26;
    arm.rotation.x = 0.34;
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.42, 8), suitMat);
    sleeve.rotation.x = Math.PI / 2;
    sleeve.position.set(0, 0, 0.21);
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), darkMetalMat);
    glove.position.set(0, 0, 0.42);
    arm.add(sleeve, glove);
    return arm;
  };
  const driverArmL = makeArm(-1);
  const driverArmR = makeArm(1);
  driverTorso.add(driverArmL, driverArmR);
  chassisPivot.add(driverTorso);

  // Energy Shield Dome & Special Aura
  const shieldBubble = new THREE.Mesh(
    new THREE.SphereGeometry(Math.max(L, W) * 0.72, 20, 14),
    new THREE.MeshBasicMaterial({
      color: '#22d3ee',
      transparent: true,
      opacity: 0.28,
      wireframe: true,
    })
  );
  shieldBubble.position.y = H * 0.65;
  shieldBubble.visible = false;
  root.add(shieldBubble);

  const specialAura = new THREE.Mesh(
    new THREE.TorusGeometry(W * 0.85, 0.1, 8, 28),
    new THREE.MeshBasicMaterial({
      color: '#facc15',
      transparent: true,
      opacity: 0.8,
    })
  );
  specialAura.rotation.x = Math.PI / 2;
  specialAura.position.y = 0.2;
  specialAura.visible = false;
  root.add(specialAura);

  return {
    root,
    chassisPivot,
    steeringWheel,
    wheelPivots,
    wheelSteerNodes,
    wheelRestY,
    exhaustFlames,
    shieldBubble,
    specialAura,
    headlightGlows,
    driverTorso,
    driverHead,
    driverArmL,
    driverArmR,
  };
}

export function animateVehicleRig(
  rig: ArticulatedVehicleRig,
  params: {
    wheelSpin: number;
    steerAngle: number;
    bodyRoll: number;
    bodyPitch: number;
    suspensionOffset: number;
    suspensionRest: number;
    isNitroActive: boolean;
    hasShield: boolean;
    hasSpecial: boolean;
    mood: 'idle' | 'steer' | 'boost' | 'shock' | 'victory' | 'defeat' | 'special';
    elapsedSec: number;
    isIdleShowcase?: boolean;
  }
): void {
  const {
    wheelSpin,
    steerAngle,
    bodyRoll,
    bodyPitch,
    suspensionOffset,
    suspensionRest,
    isNitroActive,
    hasShield,
    hasSpecial,
    mood,
    elapsedSec,
    isIdleShowcase,
  } = params;

  const idleBreath = isIdleShowcase ? Math.sin(elapsedSec * 3.8) * 0.018 : 0;
  rig.chassisPivot.position.y = suspensionRest + suspensionOffset + idleBreath;
  rig.chassisPivot.rotation.z = bodyRoll;
  rig.chassisPivot.rotation.x = bodyPitch;

  // Wheels spin & front wheels steer & respond subtly to suspension compression
  for (let i = 0; i < rig.wheelPivots.length; i++) {
    rig.wheelPivots[i].rotation.x = wheelSpin;
    const node = rig.wheelPivots[i].parent;
    if (node) {
      node.position.y = rig.wheelRestY[i] + suspensionOffset * 0.35;
    }
  }
  for (const sNode of rig.wheelSteerNodes) {
    sNode.rotation.y = steerAngle;
  }

  // Steering wheel rotation
  rig.steeringWheel.rotation.z = -steerAngle * 1.9;

  // Exhaust flames flicker during nitro/boost
  for (const flame of rig.exhaustFlames) {
    flame.visible = isNitroActive;
    if (isNitroActive) {
      const flicker = 0.8 + Math.sin(elapsedSec * 48) * 0.28;
      flame.scale.set(1, 1, flicker * 1.35);
    }
  }

  // Shield & special aura
  rig.shieldBubble.visible = hasShield;
  if (hasShield) {
    rig.shieldBubble.rotation.y = elapsedSec * 1.8;
  }
  rig.specialAura.visible = hasSpecial;
  if (hasSpecial) {
    rig.specialAura.rotation.z = elapsedSec * 4.0;
    const pulse = 1 + Math.sin(elapsedSec * 10) * 0.12;
    rig.specialAura.scale.set(pulse, pulse, 1);
  }

  // Driver character animations
  if (mood === 'victory') {
    rig.driverTorso.rotation.x = 0.05;
    rig.driverTorso.rotation.z = 0;
    rig.driverHead.rotation.y = Math.sin(elapsedSec * 3) * 0.25;
    rig.driverArmL.rotation.x = -2.4 + Math.sin(elapsedSec * 8) * 0.3;
    rig.driverArmR.rotation.x = -2.4 - Math.sin(elapsedSec * 8) * 0.3;
  } else if (mood === 'defeat') {
    rig.driverTorso.rotation.x = 0.32;
    rig.driverHead.rotation.x = 0.28;
    rig.driverArmL.rotation.x = 0.2;
    rig.driverArmR.rotation.x = 0.2;
  } else if (mood === 'shock') {
    rig.driverTorso.rotation.x = -0.22;
    rig.driverHead.rotation.z = Math.sin(elapsedSec * 30) * 0.2;
    rig.driverArmL.rotation.x = -0.9;
    rig.driverArmR.rotation.x = -0.9;
  } else if (mood === 'boost' || mood === 'special') {
    rig.driverTorso.rotation.x = 0.18;
    rig.driverTorso.rotation.z = -steerAngle * 0.5;
    rig.driverHead.rotation.y = steerAngle * 0.4;
    rig.driverArmL.rotation.x = -steerAngle * 0.3;
    rig.driverArmR.rotation.x = steerAngle * 0.3;
  } else if (mood === 'steer') {
    rig.driverTorso.rotation.x = 0.05;
    rig.driverTorso.rotation.z = -steerAngle * 0.65;
    rig.driverHead.rotation.y = steerAngle * 0.55;
    rig.driverArmL.rotation.x = -steerAngle * 0.45;
    rig.driverArmR.rotation.x = steerAngle * 0.45;
  } else {
    rig.driverTorso.rotation.x = Math.sin(elapsedSec * 2.5) * 0.03;
    rig.driverTorso.rotation.z = 0;
    rig.driverHead.rotation.set(0, Math.sin(elapsedSec * 1.1) * 0.08, 0);
    rig.driverArmL.rotation.x = 0;
    rig.driverArmR.rotation.x = 0;
  }
}
