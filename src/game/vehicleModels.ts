import * as THREE from 'three';
import type {
  BumperStyle,
  FrontTireStyle,
  RearTireStyle,
  RoofStyle,
  TractorAttachmentType,
  VehicleSpec,
} from './catalog';

export interface VehicleBuildMods {
  frontTireStyle?: FrontTireStyle;
  rearTireStyle?: RearTireStyle;
  bumperStyle?: BumperStyle;
  roofStyle?: RoofStyle;
}

export interface BuiltVehicleRig {
  root: THREE.Group;
  chassisGroup: THREE.Group;
  bodyMaterials: THREE.MeshPhysicalMaterial[];
  frontWheelGroups: THREE.Group[];
  rearWheelGroups: THREE.Group[];
  frontWheelRadius: number;
  rearWheelRadius: number;
  steeringWheel: THREE.Object3D;
  headlightMats: THREE.MeshStandardMaterial[];
  headlightSpot: THREE.SpotLight;
  workLightMats: THREE.MeshStandardMaterial[];
  brakeLightMats: THREE.MeshStandardMaterial[];
  reverseLightMats: THREE.MeshStandardMaterial[];
  parkingLightMats: THREE.MeshStandardMaterial[];
  leftIndicatorMats: THREE.MeshStandardMaterial[];
  rightIndicatorMats: THREE.MeshStandardMaterial[];
  interiorLight: THREE.PointLight;
  policeBeaconRed?: THREE.MeshStandardMaterial;
  policeBeaconBlue?: THREE.MeshStandardMaterial;
  harvesterReel?: THREE.Object3D;
  rotavatorDrum?: THREE.Object3D;
  mainRotor?: THREE.Object3D;
  tailRotor?: THREE.Object3D;
  doorPivotL?: THREE.Group;
  doorPivotR?: THREE.Group;
  windowGlassL?: THREE.Mesh;
  windowGlassR?: THREE.Mesh;
  attachmentAnchor: THREE.Group;
  trolleyBedPivot?: THREE.Group;
  flyThrusterGroup?: THREE.Group;
  flyThrusterMats: THREE.MeshStandardMaterial[];
  djLightMats: THREE.MeshStandardMaterial[];
  gasFlameMesh?: THREE.Mesh;
  interiorCamLocal: THREE.Vector3;
  hoodCamLocal: THREE.Vector3;
  plateMesh: THREE.Mesh;
  damageSmokeColor: THREE.MeshStandardMaterial;
}

// Cached procedural tire textures for crisp, high-FPS reuse
let cachedTireTreadTex: THREE.CanvasTexture | null = null;
let cachedTireSideTex: THREE.CanvasTexture | null = null;

function getTireTextures() {
  if (cachedTireTreadTex && cachedTireSideTex) {
    return { tread: cachedTireTreadTex, side: cachedTireSideTex };
  }

  // Deep V-Chevron agricultural & radial tread texture
  const tc = document.createElement('canvas');
  tc.width = 256;
  tc.height = 512;
  const tctx = tc.getContext('2d')!;
  tctx.fillStyle = '#141619';
  tctx.fillRect(0, 0, 256, 512);
  tctx.strokeStyle = '#2b3038';
  tctx.lineWidth = 14;
  for (let y = -32; y < 544; y += 44) {
    tctx.beginPath();
    tctx.moveTo(14, y + 26);
    tctx.lineTo(122, y);
    tctx.stroke();

    tctx.beginPath();
    tctx.moveTo(242, y + 26);
    tctx.lineTo(134, y);
    tctx.stroke();
  }
  cachedTireTreadTex = new THREE.CanvasTexture(tc);
  cachedTireTreadTex.wrapS = THREE.RepeatWrapping;
  cachedTireTreadTex.wrapT = THREE.RepeatWrapping;
  cachedTireTreadTex.repeat.set(1, 3);
  cachedTireTreadTex.colorSpace = THREE.SRGBColorSpace;
  cachedTireTreadTex.anisotropy = 8;

  // Radial sidewall ring texture
  const sc = document.createElement('canvas');
  sc.width = 256;
  sc.height = 256;
  const sctx = sc.getContext('2d')!;
  sctx.fillStyle = '#181a1e';
  sctx.fillRect(0, 0, 256, 256);
  sctx.strokeStyle = '#2c313a';
  sctx.lineWidth = 6;
  sctx.beginPath();
  sctx.arc(128, 128, 106, 0, Math.PI * 2);
  sctx.stroke();
  sctx.beginPath();
  sctx.arc(128, 128, 86, 0, Math.PI * 2);
  sctx.stroke();
  cachedTireSideTex = new THREE.CanvasTexture(sc);
  cachedTireSideTex.colorSpace = THREE.SRGBColorSpace;

  return { tread: cachedTireSideTex, side: cachedTireSideTex, treadMap: cachedTireTreadTex };
}

export function createNumberPlateTexture(plateText: string, isCommercial: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isCommercial ? '#facc15' : '#f8fafc';
  ctx.fillRect(0, 0, 256, 64);

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 250, 58);

  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(5, 5, 28, 54);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('IND', 19, 44);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 24px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(plateText.slice(0, 14), 144, 41);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTractorDecalTexture(modelLabel: string, baseHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 128);

  // Iconic 5050 D yellow racing stripe
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 44, 512, 42);
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 86, 512, 8);

  // Bold 5050 D badge
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 40px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(modelLabel, 24, 78);

  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('TOCHAN EDITION', 490, 72);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSingleWheelCore(
  radius: number,
  width: number,
  rimColor: number,
  lugMode: 'none' | 'chevron' | 'paddle' | 'rib',
  isAlloy = false,
): THREE.Group {
  const wheelSpin = new THREE.Group();
  const { treadMap, side } = getTireTextures();

  const tireTreadMat = new THREE.MeshStandardMaterial({
    map: treadMap ?? side,
    roughness: 0.88,
    metalness: 0.05,
  });
  const tireSideMat = new THREE.MeshStandardMaterial({
    map: side,
    roughness: 0.85,
    metalness: 0.05,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: isAlloy ? 0xe2e8f0 : rimColor,
    roughness: isAlloy ? 0.14 : 0.28,
    metalness: isAlloy ? 0.94 : 0.78,
  });
  const boltMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.18, metalness: 0.94 });

  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 30);
  const tire = new THREE.Mesh(tireGeo, [tireTreadMat, tireSideMat, tireSideMat]);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  wheelSpin.add(tire);

  const shoulderGeo = new THREE.TorusGeometry(radius * 0.84, radius * 0.14, 10, 26);
  const sL = new THREE.Mesh(shoulderGeo, tireSideMat);
  sL.rotation.y = Math.PI / 2;
  sL.position.x = -width * 0.42;
  const sR = sL.clone();
  sR.position.x = width * 0.42;
  wheelSpin.add(sL, sR);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.02, 22), rimMat);
  rim.rotation.z = Math.PI / 2;
  wheelSpin.add(rim);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.22, radius * 0.25, width + 0.08, 16),
    new THREE.MeshStandardMaterial({ color: isAlloy ? 0x0f172a : 0x334155, roughness: 0.35, metalness: 0.85 }),
  );
  hub.rotation.z = Math.PI / 2;
  wheelSpin.add(hub);

  const boltGeo = new THREE.CylinderGeometry(radius * 0.042, radius * 0.042, width + 0.07, 6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bolt = new THREE.Mesh(boltGeo, boltMat);
    bolt.rotation.z = Math.PI / 2;
    bolt.position.set(0, Math.cos(a) * radius * 0.36, Math.sin(a) * radius * 0.36);
    wheelSpin.add(bolt);
  }

  if (lugMode === 'chevron' || lugMode === 'paddle') {
    const lugMat = new THREE.MeshStandardMaterial({ color: 0x0f1114, roughness: 0.94 });
    const lugCount = lugMode === 'paddle' ? 16 : 14;
    const lugH = lugMode === 'paddle' ? 0.09 : 0.065;
    for (let i = 0; i < lugCount; i++) {
      const a = (i / lugCount) * Math.PI * 2;
      const lugL = new THREE.Mesh(new THREE.BoxGeometry(width * 0.44, lugH, 0.11), lugMat);
      lugL.position.set(-width * 0.22, Math.cos(a) * (radius + 0.018), Math.sin(a) * (radius + 0.018));
      lugL.rotation.x = a;
      lugL.rotation.y = lugMode === 'paddle' ? 0.14 : 0.38;

      const lugR = new THREE.Mesh(new THREE.BoxGeometry(width * 0.44, lugH, 0.11), lugMat);
      lugR.position.set(width * 0.22, Math.cos(a + 0.2) * (radius + 0.018), Math.sin(a + 0.2) * (radius + 0.018));
      lugR.rotation.x = a + 0.2;
      lugR.rotation.y = lugMode === 'paddle' ? -0.14 : -0.38;
      wheelSpin.add(lugL, lugR);
    }
  } else if (lugMode === 'rib') {
    const ribMat = new THREE.MeshStandardMaterial({ color: 0x111316, roughness: 0.92 });
    for (const rx of [-width * 0.22, 0, width * 0.22]) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.006, 0.022, 8, 28), ribMat);
      rib.rotation.y = Math.PI / 2;
      rib.position.x = rx;
      wheelSpin.add(rib);
    }
  }

  return wheelSpin;
}

function makeRealisticWheel(
  radius: number,
  width: number,
  rimColor = 0xe2e8f0,
  lugged = false,
  options?: { dual?: boolean; paddle?: boolean; rib?: boolean; alloy?: boolean },
): THREE.Group {
  const grp = new THREE.Group();
  const lugMode = options?.paddle ? 'paddle' : lugged ? 'chevron' : options?.rib ? 'rib' : 'none';

  if (options?.dual) {
    const spinHolder = new THREE.Group();
    const inner = makeSingleWheelCore(radius, width * 0.88, rimColor, lugMode, options?.alloy);
    inner.position.x = 0;
    const outer = makeSingleWheelCore(radius, width * 0.88, rimColor, lugMode, options?.alloy);
    outer.position.x = width * 0.98;
    const spacer = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.38, radius * 0.38, width * 1.1, 14),
      new THREE.MeshStandardMaterial({ color: rimColor, roughness: 0.3, metalness: 0.8 }),
    );
    spacer.rotation.z = Math.PI / 2;
    spacer.position.x = width * 0.49;
    spinHolder.add(inner, spacer, outer);
    grp.add(spinHolder);
    return grp;
  }

  const wheelSpin = makeSingleWheelCore(radius, width, rimColor, lugMode, options?.alloy);
  grp.add(wheelSpin);
  return grp;
}

function buildRealisticSeat(primaryHex = 0x1e293b, accentHex = 0xea580c, withArmrests = true): THREE.Group {
  const seat = new THREE.Group();
  const leatherMat = new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.58, metalness: 0.08 });
  const stitchMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.5, metalness: 0.15 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.75 });

  // Suspension pedestal base
  const ped = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.36), frameMat);
  ped.position.y = 0.08;
  seat.add(ped);

  // Cushioned bottom pan
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.54), leatherMat);
  cushion.position.set(0, 0.2, 0.04);
  seat.add(cushion);

  // Side bolsters on bottom
  for (const sx of [-0.26, 0.26]) {
    const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.52), stitchMat);
    bolster.position.set(sx, 0.24, 0.04);
    seat.add(bolster);
  }

  // Contoured Reclined Backrest
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.13), leatherMat);
  back.position.set(0, 0.54, -0.2);
  back.rotation.x = -0.14;
  seat.add(back);

  // Backrest bolster accent strip
  const backStrip = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.48, 0.145), stitchMat);
  backStrip.position.set(0, 0.54, -0.195);
  backStrip.rotation.x = -0.14;
  seat.add(backStrip);

  // Ergonomic Headrest
  const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.11), leatherMat);
  headrest.position.set(0, 0.94, -0.26);
  headrest.rotation.x = -0.1;
  seat.add(headrest);

  if (withArmrests) {
    for (const sx of [-0.31, 0.31]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.38), leatherMat);
      arm.position.set(sx, 0.42, -0.02);
      seat.add(arm);
    }
  }

  return seat;
}

export function buildTractorAttachmentMesh(type: TractorAttachmentType): {
  group: THREE.Group;
  trolleyBedPivot?: THREE.Group;
  rotavatorDrum?: THREE.Object3D;
} {
  const g = new THREE.Group();
  if (type === 'none') return { group: g };

  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.75 });
  const accentOrange = new THREE.MeshPhysicalMaterial({ color: 0xea580c, roughness: 0.35, metalness: 0.35, clearcoat: 0.6 });
  const greenMat = new THREE.MeshPhysicalMaterial({ color: 0x15803d, roughness: 0.38, metalness: 0.35, clearcoat: 0.6 });

  if (type === 'trolley') {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 1.55), steelMat);
    bar.position.set(0, 0.55, -0.78);
    g.add(bar);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 3.2), steelMat);
    chassis.position.set(0, 0.65, -2.95);
    g.add(chassis);

    // Pivoting Hydraulic Dump Bed!
    const trolleyBedPivot = new THREE.Group();
    trolleyBedPivot.position.set(0, 0.72, -4.35);

    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.92, 3.45), accentOrange);
    bed.position.set(0, 0.46, 1.42);
    bed.castShadow = true;
    trolleyBedPivot.add(bed);

    const rim = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.11, 3.52), steelMat);
    rim.position.set(0, 0.94, 1.42);
    trolleyBedPivot.add(rim);

    // Indian painted rear tailgate detail
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.22, 0.06), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
    stripe.position.set(0, 0.5, -0.32);
    trolleyBedPivot.add(stripe);

    g.add(trolleyBedPivot);

    const wl = makeRealisticWheel(0.48, 0.3, 0xfbbf24, true);
    wl.position.set(-1.05, 0.48, -2.95);
    const wr = makeRealisticWheel(0.48, 0.3, 0xfbbf24, true);
    wr.position.set(1.05, 0.48, -2.95);
    g.add(wl, wr);

    return { group: g, trolleyBedPivot };
  } else if (type === 'plough') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 1.65), steelMat);
    frame.position.set(0, 0.55, -1.0);
    g.add(frame);

    for (let i = -1; i <= 1; i++) {
      const share = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.58, 4), accentOrange);
      share.rotation.x = Math.PI * 0.75;
      share.position.set(i * 0.54, 0.28, -1.0 - i * 0.25);
      share.castShadow = true;
      g.add(share);
    }
  } else if (type === 'rotavator') {
    const hood = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.5, 0.9), accentOrange);
    hood.position.set(0, 0.48, -1.05);
    hood.castShadow = true;
    g.add(hood);

    const rotavatorDrum = new THREE.Group();
    rotavatorDrum.position.set(0, 0.28, -1.05);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.3, 14), steelMat);
    drum.rotation.z = Math.PI / 2;
    rotavatorDrum.add(drum);
    for (let i = -4; i <= 4; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.12), steelMat);
      blade.position.x = i * 0.24;
      blade.rotation.x = i * 0.55;
      rotavatorDrum.add(blade);
    }
    g.add(rotavatorDrum);
    return { group: g, rotavatorDrum };
  } else if (type === 'seeder') {
    const hopper = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.68, 0.78), greenMat);
    hopper.position.set(0, 0.82, -1.05);
    hopper.castShadow = true;
    g.add(hopper);

    for (let i = -3; i <= 3; i++) {
      const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.55, 6), steelMat);
      tine.position.set(i * 0.3, 0.35, -1.05);
      g.add(tine);
    }
  } else if (type === 'water_tanker') {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 1.35), steelMat);
    bar.position.set(0, 0.55, -0.68);
    g.add(bar);

    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.78, 0.78, 3.0, 20),
      new THREE.MeshPhysicalMaterial({ color: 0x0284c7, roughness: 0.22, metalness: 0.45, clearcoat: 0.85 }),
    );
    tank.rotation.x = Math.PI / 2;
    tank.position.set(0, 1.25, -2.75);
    tank.castShadow = true;
    g.add(tank);

    const wl = makeRealisticWheel(0.46, 0.28, 0xe2e8f0);
    wl.position.set(-1.0, 0.46, -2.75);
    const wr = makeRealisticWheel(0.46, 0.28, 0xe2e8f0);
    wr.position.set(1.0, 0.46, -2.75);
    g.add(wl, wr);
  }
  return { group: g };
}

export function buildVehicleModel(
  spec: VehicleSpec,
  paintColor: string,
  plateNumber: string,
  attachment: TractorAttachmentType = 'none',
  mods: VehicleBuildMods = {},
): BuiltVehicleRig {
  const root = new THREE.Group();
  const chassisGroup = new THREE.Group();
  root.add(chassisGroup);

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(paintColor),
    roughness: 0.24,
    metalness: 0.48,
    clearcoat: 0.92,
    clearcoatRoughness: 0.1,
  });

  const trimDark = new THREE.MeshStandardMaterial({ color: 0x141920, roughness: 0.58, metalness: 0.36 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.14, metalness: 0.96 });
  const yellowAccentMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.32, metalness: 0.35 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.46,
  });

  const headMatL = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 0.45 });
  const headMatR = headMatL.clone();
  const workLightMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0xbae6fd, emissiveIntensity: 0.2 });
  const brakeMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, emissive: 0xef4444, emissiveIntensity: 0.25 });
  const reverseMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xffffff, emissiveIntensity: 0 });
  const parkingMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xfbbf24, emissiveIntensity: 0 });
  const indMatL = new THREE.MeshStandardMaterial({ color: 0x78350f, emissive: 0xf59e0b, emissiveIntensity: 0 });
  const indMatR = indMatL.clone();

  const frontWheelGroups: THREE.Group[] = [];
  const rearWheelGroups: THREE.Group[] = [];
  const workLightMats: THREE.MeshStandardMaterial[] = [];
  const flyThrusterMats: THREE.MeshStandardMaterial[] = [];
  const djLightMats: THREE.MeshStandardMaterial[] = [];
  const steeringWheel = new THREE.Group();
  let frontWheelRadius = 0.45;
  let rearWheelRadius = 0.82;
  let interiorCamLocal = new THREE.Vector3(0, 1.75, -0.35);
  let hoodCamLocal = new THREE.Vector3(0, 1.45, 1.2);
  let policeBeaconRed: THREE.MeshStandardMaterial | undefined;
  let policeBeaconBlue: THREE.MeshStandardMaterial | undefined;
  let harvesterReel: THREE.Object3D | undefined;
  let mainRotor: THREE.Object3D | undefined;
  let tailRotor: THREE.Object3D | undefined;
  let doorPivotL: THREE.Group | undefined;
  let doorPivotR: THREE.Group | undefined;
  let windowGlassL: THREE.Mesh | undefined;
  let windowGlassR: THREE.Mesh | undefined;
  let flyThrusterGroup: THREE.Group | undefined;
  let gasFlameMesh: THREE.Mesh | undefined;

  const isCommercial = spec.category === 'bus' || spec.category === 'truck' || spec.category === 'autorickshaw';

  // Soft grounded contact shadow beneath every vehicle
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(spec.wheelConfig === 'heavy' ? 3.4 : 2.35, 24),
    new THREE.MeshBasicMaterial({ color: 0x05080b, transparent: true, opacity: 0.36, depthWrite: false }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.02;
  root.add(contactShadow);

  if (spec.id === 'indian_jcb') {
    // === BHARAT JCB 3DX BACKHOE EXCAVATOR ===
    const jcbBody = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.15, 2.7), bodyMat);
    jcbBody.position.set(0, 1.12, 0.25);
    jcbBody.castShadow = true;
    chassisGroup.add(jcbBody);

    const jcbCab = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.28, 1.45), glassMat);
    jcbCab.position.set(0, 2.32, -0.35);
    chassisGroup.add(jcbCab);

    const jcbRoof = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.14, 1.56), trimDark);
    jcbRoof.position.set(0, 2.98, -0.35);
    chassisGroup.add(jcbRoof);

    const jcbSeat = buildRealisticSeat(0x181c22, 0xfacc15, true);
    jcbSeat.position.set(0, 1.68, -0.35);
    chassisGroup.add(jcbSeat);

    // Front Loader Arms & Shovel Bucket
    for (const sx of [-0.88, 0.88]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 2.2), bodyMat);
      arm.position.set(sx, 1.05, 1.55);
      arm.rotation.x = 0.25;
      chassisGroup.add(arm);
    }
    const frontBucket = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.68, 0.82), trimDark);
    frontBucket.position.set(0, 0.62, 2.65);
    frontBucket.castShadow = true;
    chassisGroup.add(frontBucket);

    // Rear Articulated Backhoe Boom + Dipper + Bucket
    const boomBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.65, 0.34), trimDark);
    boomBase.position.set(0, 1.65, -1.65);
    boomBase.rotation.x = -0.35;
    const dipper = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.55, 0.28), bodyMat);
    dipper.position.set(0, 1.85, -2.45);
    dipper.rotation.x = 0.52;
    const rearBucket = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.52, 0.55), trimDark);
    rearBucket.position.set(0, 1.05, -2.75);
    chassisGroup.add(boomBase, dipper, rearBucket);

    const fl = makeRealisticWheel(0.46, 0.32, 0x1e293b, true);
    fl.position.set(-0.98, 0.46, 1.12);
    const fr = makeRealisticWheel(0.46, 0.32, 0x1e293b, true);
    fr.position.set(0.98, 0.46, 1.12);
    const rl = makeRealisticWheel(0.76, 0.46, 0x1e293b, true);
    rl.position.set(-1.05, 0.76, -0.78);
    const rr = makeRealisticWheel(0.76, 0.46, 0x1e293b, true);
    rr.position.set(1.05, 0.76, -0.78);
    frontWheelGroups.push(fl, fr);
    rearWheelGroups.push(rl, rr);
    root.add(fl, fr, rl, rr);

    const sw = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 8, 16), trimDark);
    steeringWheel.add(sw);
    steeringWheel.position.set(0, 2.02, 0.05);
    steeringWheel.rotation.x = -0.5;
    chassisGroup.add(steeringWheel);

    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.08), headMatL);
    hl.position.set(-0.62, 1.45, 1.6);
    const hr = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.08), headMatR);
    hr.position.set(0.62, 1.45, 1.6);
    chassisGroup.add(hl, hr);

    interiorCamLocal = new THREE.Vector3(0, 2.45, -0.25);
    hoodCamLocal = new THREE.Vector3(0, 2.1, 0.9);
  } else if (spec.category === 'tractor') {
    const frontTireStyle = mods.frontTireStyle ?? 'standard';
    const rearTireStyle = mods.rearTireStyle ?? 'standard';
    const bumperStyle = mods.bumperStyle ?? 'heavy_tochan';
    const roofStyle = mods.roofStyle ?? 'canopy';
    const is5050D = spec.id === 'tractor_green';
    const isSwaraj = spec.id === 'tractor_swaraj_855';
    const modelLabel = is5050D ? '5050 D' : isSwaraj ? '855 FE' : spec.brand.slice(0, 10).toUpperCase();

    // 1. Heavy Cast Iron Chassis & Front Axle Beam
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.48, 3.32), trimDark);
    chassis.position.set(0, 0.72, 0.16);
    chassis.castShadow = true;
    chassisGroup.add(chassis);

    const frontAxle = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.15, 0.22), trimDark);
    frontAxle.position.set(0, 0.48, 1.28);
    chassisGroup.add(frontAxle);

    // 2. Authentic Sculpted 5050 D Engine Hood with Side Decals & Sloped Nose
    const decalTex = createTractorDecalTexture(modelLabel, paintColor);
    const decalMat = new THREE.MeshStandardMaterial({ map: decalTex, roughness: 0.3, metalness: 0.25 });

    const hoodMain = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.76, 1.82), bodyMat);
    hoodMain.position.set(0, 1.28, 0.72);
    hoodMain.castShadow = true;
    chassisGroup.add(hoodMain);

    // Left & Right 5050 D Yellow Decal Side Panels
    for (const sx of [-0.525, 0.525]) {
      const decalPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 0.42), decalMat);
      decalPanel.position.set(sx, 1.32, 0.74);
      decalPanel.rotation.y = sx < 0 ? -Math.PI / 2 : Math.PI / 2;
      chassisGroup.add(decalPanel);
    }

    // Rounded Sloped Nose Cap
    const hoodNose = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.62, 0.42), bodyMat);
    hoodNose.position.set(0, 1.2, 1.68);
    hoodNose.rotation.x = 0.22;
    chassisGroup.add(hoodNose);

    // Iconic Yellow Roofline / Hood Trim Strip
    const hoodTopTrim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 1.8), yellowAccentMat);
    hoodTopTrim.position.set(0, 1.67, 0.72);
    chassisGroup.add(hoodTopTrim);

    // 3. Honeycomb Black Front Grille + Round Twin LED Headlights with DRL Rings
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.44, 0.08), trimDark);
    grille.position.set(0, 1.14, 1.83);
    const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.05), yellowAccentMat);
    grilleFrame.position.set(0, 1.14, 1.81);
    chassisGroup.add(grilleFrame, grille);

    for (const hx of [-0.3, 0.3]) {
      const hMat = hx < 0 ? headMatL : headMatR;
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16), hMat);
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(hx, 1.3, 1.83);
      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.02, 8, 18), chromeMat);
      bezel.position.set(hx, 1.3, 1.86);
      chassisGroup.add(lamp, bezel);
    }

    // 4. Selectable Front Bumper System (Heavy Tochan Bumper / Bullbar / Standard)
    if (bumperStyle === 'heavy_tochan') {
      const bumperBase = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.34, 0.44), trimDark);
      bumperBase.position.set(0, 0.72, 1.98);
      bumperBase.castShadow = true;
      chassisGroup.add(bumperBase);

      const bumperBar = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.1, 0.12), yellowAccentMat);
      bumperBar.position.set(0, 0.88, 2.16);
      chassisGroup.add(bumperBar);

      // Center Heavy Tochan Pull Hook
      const towHook = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 8, 16), chromeMat);
      towHook.position.set(0, 0.68, 2.24);
      chassisGroup.add(towHook);

      // Quad Bumper LED Fog Pods
      for (const fx of [-0.55, -0.35, 0.35, 0.55]) {
        const fog = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.06), workLightMat);
        fog.position.set(fx, 0.74, 2.21);
        chassisGroup.add(fog);
      }
    } else if (bumperStyle === 'bullbar') {
      const bullMain = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.28, 0.32), chromeMat);
      bullMain.position.set(0, 0.74, 1.96);
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 18, Math.PI), chromeMat);
      hoop.position.set(0, 0.92, 2.02);
      chassisGroup.add(bullMain, hoop);
    } else {
      const weights = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 0.28), trimDark);
      weights.position.set(0, 0.74, 1.92);
      chassisGroup.add(weights);
    }

    // 5. Black Silencer Exhaust Pipe + Heat Shield + NOS Gas Boost Flame Cone!
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 1.32, 12), trimDark);
    exhaust.position.set(-0.42, 2.04, 0.92);
    exhaust.castShadow = true;
    const exhaustTip = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.058, 0.16, 12), chromeMat);
    exhaustTip.position.set(-0.42, 2.7, 0.92);
    exhaustTip.rotation.z = 0.22;
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.68, 10), chromeMat);
    shield.position.set(-0.42, 1.88, 0.92);
    chassisGroup.add(exhaust, exhaustTip, shield);

    const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 });
    gasFlameMesh = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.65, 10), flameMat);
    gasFlameMesh.position.set(-0.48, 3.05, 0.92);
    gasFlameMesh.rotation.z = 0.22;
    gasFlameMesh.visible = false;
    chassisGroup.add(gasFlameMesh);

    // 6. Sculpted Rear Mudguards + Yellow Side Grab Handles + 3-Point Rear Hitch Arms
    const fenderL = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.42, 1.48), bodyMat);
    fenderL.position.set(-0.96, 1.46, -0.78);
    fenderL.castShadow = true;
    const fenderR = fenderL.clone();
    fenderR.position.x = 0.96;
    chassisGroup.add(fenderL, fenderR);

    for (const sx of [-0.78, 0.78]) {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.65), yellowAccentMat);
      handle.position.set(sx, 1.72, -0.68);
      chassisGroup.add(handle);
    }

    // Rear hydraulic 3-point hitch links
    for (const hx of [-0.36, 0.36]) {
      const linkArm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.72), trimDark);
      linkArm.position.set(hx, 0.62, -1.45);
      chassisGroup.add(linkArm);
    }

    // 7. Selectable Roof System (5050 D Canopy / DJ Subwoofer Roof / Open ROPS)
    workLightMats.push(workLightMat);
    for (const sx of [-0.76, 0.76]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.56, 10), trimDark);
      post.position.set(sx, 2.14, -0.94);
      chassisGroup.add(post);
    }
    if (roofStyle === 'canopy' || roofStyle === 'dj_roof') {
      const canopyColor = roofStyle === 'dj_roof' ? 0x0f172a : 0x16a34a;
      const canopyMat = new THREE.MeshPhysicalMaterial({ color: canopyColor, roughness: 0.3, clearcoat: 0.7 });
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.12, 1.72), canopyMat);
      canopy.position.set(0, 2.9, -0.66);
      canopy.castShadow = true;
      const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 1.76), yellowAccentMat);
      canopyTrim.position.set(0, 2.86, -0.66);
      chassisGroup.add(canopy, canopyTrim);

      for (const lx of [-0.58, 0.58]) {
        const wl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.08), workLightMat);
        wl.position.set(lx, 2.82, 0.22);
        chassisGroup.add(wl);
      }

      if (roofStyle === 'dj_roof') {
        const djBox = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.42, 0.56), trimDark);
        djBox.position.set(0, 3.16, -1.16);
        chassisGroup.add(djBox);
        for (const spx of [-0.5, 0, 0.5]) {
          const wMat = new THREE.MeshStandardMaterial({
            color: 0xf97316,
            emissive: 0xea580c,
            emissiveIntensity: 0.75,
          });
          djLightMats.push(wMat);
          const woofer = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 16), wMat);
          woofer.rotation.x = Math.PI / 2;
          woofer.position.set(spx, 3.16, -0.87);
          chassisGroup.add(woofer);
        }
        const djLedMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 1.8,
        });
        djLightMats.push(djLedMat);
        const ledBar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.1), djLedMat);
        ledBar.position.set(0, 2.98, 0.2);
        chassisGroup.add(ledBar);
      }
    } else {
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.08, 0.08), trimDark);
      topBar.position.set(0, 2.9, -0.94);
      chassisGroup.add(topBar);
    }

    // 8. Plush Ergonomic 5050 D Black/Yellow Bolstered Seat + Twin Levers + Digital Dash
    const tractorSeat = buildRealisticSeat(0x181c22, 0xfacc15, true);
    tractorSeat.position.set(0, 1.14, -0.74);
    chassisGroup.add(tractorSeat);

    const dashConsole = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.4, 0.36), trimDark);
    dashConsole.position.set(0, 1.46, -0.14);
    const gaugeScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.44, 0.17),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.95 }),
    );
    gaugeScreen.position.set(0, 1.58, -0.325);
    gaugeScreen.rotation.y = Math.PI;
    gaugeScreen.rotation.x = 0.35;
    chassisGroup.add(dashConsole, gaugeScreen);

    for (const [lx, col] of [
      [-0.26, 0xfacc15],
      [0.28, 0xef4444],
    ] as const) {
      const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 8), chromeMat);
      lever.position.set(lx, 1.38, -0.34);
      lever.rotation.x = 0.22;
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), new THREE.MeshStandardMaterial({ color: col }));
      knob.position.set(lx, 1.59, -0.29);
      chassisGroup.add(lever, knob);
    }

    // 3-Spoke 5050 D Steering Wheel
    const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 10, 24), trimDark);
    const wheelCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 14), yellowAccentMat);
    wheelCenter.rotation.x = Math.PI / 2;
    const spoke1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.032, 0.02), trimDark);
    const spoke2 = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.21, 0.02), trimDark);
    spoke2.position.y = -0.1;
    steeringWheel.add(wheelRim, wheelCenter, spoke1, spoke2);
    steeringWheel.position.set(0, 1.74, -0.22);
    steeringWheel.rotation.x = -0.62;
    chassisGroup.add(steeringWheel);

    // 9. Independent Moddable Front & Rear Wheels (Yellow Rims + Custom Tire Profiles + Dual Tyres)
    const fRadius = frontTireStyle === 'mud_lug' ? 0.49 : frontTireStyle === 'wide_rib' ? 0.47 : 0.45;
    const fWidth = frontTireStyle === 'wide_rib' || frontTireStyle === 'mud_lug' ? 0.34 : 0.26;
    const fRimColor = frontTireStyle === 'alloy_sport' ? 0xe2e8f0 : 0xfacc15;
    frontWheelRadius = fRadius;

    const fl = makeRealisticWheel(fRadius, fWidth, fRimColor, frontTireStyle === 'mud_lug', {
      rib: frontTireStyle === 'standard' || frontTireStyle === 'wide_rib',
      alloy: frontTireStyle === 'alloy_sport',
    });
    fl.position.set(-0.85, fRadius, 1.28);
    const fr = makeRealisticWheel(fRadius, fWidth, fRimColor, frontTireStyle === 'mud_lug', {
      rib: frontTireStyle === 'standard' || frontTireStyle === 'wide_rib',
      alloy: frontTireStyle === 'alloy_sport',
    });
    fr.position.set(0.85, fRadius, 1.28);

    const rRadius = rearTireStyle === 'wide_tochan' ? 0.88 : rearTireStyle === 'mud_claw' ? 0.86 : 0.82;
    const rWidth = rearTireStyle === 'wide_tochan' ? 0.62 : rearTireStyle === 'dual_tyre' ? 0.42 : 0.48;
    const isDual = rearTireStyle === 'dual_tyre';
    rearWheelRadius = rRadius;

    const rl = makeRealisticWheel(rRadius, rWidth, 0xfacc15, true, {
      dual: isDual,
      paddle: rearTireStyle === 'mud_claw',
    });
    // Note: outer twin tyre extends outward along +x / -x; offset left dual wheel slightly inward/rotated
    if (isDual) {
      rl.children[0].position.x = -rWidth * 0.98;
    }
    rl.position.set(-0.96, rRadius, -0.78);

    const rr = makeRealisticWheel(rRadius, rWidth, 0xfacc15, true, {
      dual: isDual,
      paddle: rearTireStyle === 'mud_claw',
    });
    rr.position.set(0.96, rRadius, -0.78);

    frontWheelGroups.push(fl, fr);
    rearWheelGroups.push(rl, rr);
    root.add(fl, fr, rl, rr);

    // 10. Flying Tractor Aero Thrusters (Unfolds when Fly Mode is active)
    flyThrusterGroup = new THREE.Group();
    flyThrusterGroup.visible = false;
    const thrMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 2.2,
    });
    flyThrusterMats.push(thrMat);
    for (const sx of [-1.28, 1.28]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 0.9), trimDark);
      wing.position.set(sx, 1.32, 0.1);
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.25, 14), chromeMat);
      pod.position.set(sx * 1.15, 1.2, 0.1);
      const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.08, 14), thrMat);
      glow.position.set(sx * 1.15, 1.06, 0.1);
      flyThrusterGroup.add(wing, pod, glow);
    }
    chassisGroup.add(flyThrusterGroup);

    interiorCamLocal = new THREE.Vector3(0, 2.15, -0.68);
    hoodCamLocal = new THREE.Vector3(0, 1.9, 0.78);
  } else if (spec.category === 'harvester') {
    const mainHull = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.75, 4.2), bodyMat);
    mainHull.position.set(0, 1.45, -0.2);
    mainHull.castShadow = true;
    chassisGroup.add(mainHull);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.58, 1.28, 1.48), glassMat);
    cabin.position.set(0, 2.75, 1.1);
    chassisGroup.add(cabin);

    const hSeat = buildRealisticSeat(0x1e293b, 0xeab308, true);
    hSeat.position.set(0, 2.15, 1.0);
    chassisGroup.add(hSeat);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.14, 1.58), bodyMat);
    roof.position.set(0, 3.42, 1.1);
    chassisGroup.add(roof);

    const header = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.75, 0.9), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }));
    header.position.set(0, 0.68, 2.45);
    header.castShadow = true;
    chassisGroup.add(header);

    const reelGrp = new THREE.Group();
    const reelBar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 4.1, 8), chromeMat);
    reelBar.rotation.z = Math.PI / 2;
    reelGrp.add(reelBar);
    reelGrp.position.set(0, 0.92, 2.72);
    harvesterReel = reelGrp;
    chassisGroup.add(reelGrp);

    const fl = makeRealisticWheel(0.76, 0.46, 0xe2e8f0, true);
    fl.position.set(-1.34, 0.76, 1.15);
    const fr = makeRealisticWheel(0.76, 0.46, 0xe2e8f0, true);
    fr.position.set(1.34, 0.76, 1.15);
    const rl = makeRealisticWheel(0.5, 0.34, 0xe2e8f0, true);
    rl.position.set(-1.15, 0.5, -1.75);
    const rr = makeRealisticWheel(0.5, 0.34, 0xe2e8f0, true);
    rr.position.set(1.15, 0.5, -1.75);
    frontWheelGroups.push(fl, fr);
    rearWheelGroups.push(rl, rr);
    root.add(fl, fr, rl, rr);

    steeringWheel.position.set(0, 2.55, 1.45);
    const sw = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 8, 16), trimDark);
    steeringWheel.add(sw);
    chassisGroup.add(steeringWheel);

    interiorCamLocal = new THREE.Vector3(0, 2.88, 1.1);
    hoodCamLocal = new THREE.Vector3(0, 2.55, 2.0);
  } else if (spec.wheelConfig === 'bike') {
    const isScooter = spec.id === 'indian_scooter';
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.36, isScooter ? 0.56 : 0.44, 1.7), bodyMat);
    frame.position.set(0, isScooter ? 0.62 : 0.75, 0);
    frame.castShadow = true;
    chassisGroup.add(frame);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.8), trimDark);
    seat.position.set(0, 0.94, -0.28);
    chassisGroup.add(seat);

    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.74, 8), chromeMat);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 1.12, 0.55);
    steeringWheel.add(handlebar);
    chassisGroup.add(steeringWheel);

    const fw = makeRealisticWheel(isScooter ? 0.25 : 0.34, 0.13, 0xe2e8f0);
    fw.position.set(0, isScooter ? 0.25 : 0.34, 0.68);
    const rw = makeRealisticWheel(isScooter ? 0.25 : 0.34, 0.15, 0xe2e8f0);
    rw.position.set(0, isScooter ? 0.25 : 0.34, -0.68);
    frontWheelGroups.push(fw);
    rearWheelGroups.push(rw);
    root.add(fw, rw);

    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 12), headMatL);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(0, 0.98, 0.75);
    chassisGroup.add(hl);

    interiorCamLocal = new THREE.Vector3(0, 1.42, -0.05);
    hoodCamLocal = new THREE.Vector3(0, 1.25, 0.6);
  } else if (spec.wheelConfig === 'auto') {
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.66, 2.38), bodyMat);
    lower.position.set(0, 0.55, 0);
    lower.castShadow = true;
    chassisGroup.add(lower);

    const driverSeat = buildRealisticSeat(0x1e293b, 0xfacc15, false);
    driverSeat.scale.setScalar(0.8);
    driverSeat.position.set(0, 0.6, 0.25);
    chassisGroup.add(driverSeat);

    const canopyTop = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 0.72, 1.92),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 }),
    );
    canopyTop.position.set(0, 1.25, -0.15);
    canopyTop.castShadow = true;
    chassisGroup.add(canopyTop);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.55, 0.06), glassMat);
    windshield.position.set(0, 1.18, 0.88);
    chassisGroup.add(windshield);

    const fw = makeRealisticWheel(0.25, 0.15, 0x334155);
    fw.position.set(0, 0.25, 0.95);
    const rl = makeRealisticWheel(0.25, 0.15, 0x334155);
    rl.position.set(-0.68, 0.25, -0.82);
    const rr = makeRealisticWheel(0.25, 0.15, 0x334155);
    rr.position.set(0.68, 0.25, -0.82);
    frontWheelGroups.push(fw);
    rearWheelGroups.push(rl, rr);
    root.add(fw, rl, rr);

    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 8), trimDark);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.92, 0.62);
    steeringWheel.add(bar);
    chassisGroup.add(steeringWheel);

    interiorCamLocal = new THREE.Vector3(0, 1.32, 0.2);
    hoodCamLocal = new THREE.Vector3(0, 1.15, 0.9);
  } else if (spec.wheelConfig === 'heavy') {
    const isBus = spec.category === 'bus';
    const isTanker = spec.id === 'indian_water_tanker';
    const length = isBus ? 7.6 : 6.4;
    const width = 2.38;

    if (isBus) {
      const busBody = new THREE.Mesh(new THREE.BoxGeometry(width, 2.25, length), bodyMat);
      busBody.position.set(0, 1.62, 0);
      busBody.castShadow = true;
      chassisGroup.add(busBody);

      const glassStrip = new THREE.Mesh(new THREE.BoxGeometry(width + 0.03, 0.78, length - 0.5), glassMat);
      glassStrip.position.set(0, 2.02, 0);
      chassisGroup.add(glassStrip);

      const driverSeat = buildRealisticSeat(0x1e293b, 0x38bdf8, true);
      driverSeat.position.set(0.55, 1.1, 2.5);
      chassisGroup.add(driverSeat);

      const roofRack = new THREE.Mesh(new THREE.BoxGeometry(width - 0.3, 0.14, length - 0.6), chromeMat);
      roofRack.position.set(0, 2.82, 0);
      chassisGroup.add(roofRack);
    } else {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(width, 1.85, 2.1), bodyMat);
      cab.position.set(0, 1.48, 2.05);
      cab.castShadow = true;
      chassisGroup.add(cab);

      const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(width - 0.15, 0.68, 0.1), glassMat);
      cabGlass.position.set(0, 1.85, 3.08);
      chassisGroup.add(cabGlass);

      const driverSeat = buildRealisticSeat(0x1e293b, 0xf97316, true);
      driverSeat.position.set(0.55, 1.1, 2.0);
      chassisGroup.add(driverSeat);

      const bedChassis = new THREE.Mesh(new THREE.BoxGeometry(width - 0.25, 0.35, 4.4), trimDark);
      bedChassis.position.set(0, 0.78, -0.95);
      chassisGroup.add(bedChassis);

      if (isTanker) {
        const tank = new THREE.Mesh(
          new THREE.CylinderGeometry(0.95, 0.95, 4.1, 22),
          new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.2, metalness: 0.5, clearcoat: 0.85 }),
        );
        tank.rotation.x = Math.PI / 2;
        tank.position.set(0, 1.82, -1.0);
        tank.castShadow = true;
        chassisGroup.add(tank);
      } else {
        const cargoMat = new THREE.MeshStandardMaterial({
          color: spec.id === 'indian_dumper_truck' ? 0xf59e0b : 0x7c2d12,
          roughness: 0.55,
        });
        const cargoBox = new THREE.Mesh(new THREE.BoxGeometry(width, 1.45, 4.15), cargoMat);
        cargoBox.position.set(0, 1.68, -1.0);
        cargoBox.castShadow = true;
        chassisGroup.add(cargoBox);
      }
    }

    const zFront = isBus ? 2.45 : 2.15;
    const zRear = isBus ? -2.35 : -1.85;
    const fl = makeRealisticWheel(0.54, 0.34, 0xe2e8f0);
    fl.position.set(-1.12, 0.54, zFront);
    const fr = makeRealisticWheel(0.54, 0.34, 0xe2e8f0);
    fr.position.set(1.12, 0.54, zFront);
    const rl = makeRealisticWheel(0.54, 0.4, 0xe2e8f0);
    rl.position.set(-1.12, 0.54, zRear);
    const rr = makeRealisticWheel(0.54, 0.4, 0xe2e8f0);
    rr.position.set(1.12, 0.54, zRear);
    frontWheelGroups.push(fl, fr);
    rearWheelGroups.push(rl, rr);
    root.add(fl, fr, rl, rr);

    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), headMatL);
    hl.position.set(-0.78, 0.92, isBus ? 3.82 : 3.12);
    const hr = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), headMatR);
    hr.position.set(0.78, 0.92, isBus ? 3.82 : 3.12);
    chassisGroup.add(hl, hr);

    const sw = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 16), trimDark);
    steeringWheel.add(sw);
    steeringWheel.position.set(0.55, 1.65, isBus ? 2.9 : 2.35);
    steeringWheel.rotation.x = -0.6;
    chassisGroup.add(steeringWheel);

    interiorCamLocal = new THREE.Vector3(0.55, 2.02, isBus ? 2.55 : 2.0);
    hoodCamLocal = new THREE.Vector3(0, 1.9, isBus ? 3.5 : 2.9);
  } else if (spec.wheelConfig === 'heli') {
    // === GARUD H-145 INDIAN UTILITY HELICOPTER ===
    const fuselage = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.35, 3.9), bodyMat);
    fuselage.position.set(0, 1.45, 0.2);
    fuselage.castShadow = true;
    chassisGroup.add(fuselage);

    const canopyGlass = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.92, 1.65), glassMat);
    canopyGlass.position.set(0, 1.56, 1.55);
    canopyGlass.rotation.x = 0.22;
    chassisGroup.add(canopyGlass);

    // Dual Pilot Seats & Cyclic Controls
    for (const sx of [-0.42, 0.42]) {
      const pSeat = buildRealisticSeat(0x181c22, 0xea580c, false);
      pSeat.scale.setScalar(0.75);
      pSeat.position.set(sx, 0.95, 1.2);
      chassisGroup.add(pSeat);
    }

    // Hinged Helicopter Cabin Doors
    doorPivotL = new THREE.Group();
    doorPivotL.position.set(-0.9, 1.42, 1.5);
    const hDoorL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 1.1), bodyMat);
    hDoorL.position.set(0, 0, -0.55);
    windowGlassL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.46, 0.85), glassMat);
    windowGlassL.position.set(0, 0.16, -0.55);
    doorPivotL.add(hDoorL, windowGlassL);

    doorPivotR = new THREE.Group();
    doorPivotR.position.set(0.9, 1.42, 1.5);
    const hDoorR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 1.1), bodyMat);
    hDoorR.position.set(0, 0, -0.55);
    windowGlassR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.46, 0.85), glassMat);
    windowGlassR.position.set(0, 0.16, -0.55);
    doorPivotR.add(hDoorR, windowGlassR);
    chassisGroup.add(doorPivotL, doorPivotR);

    // Tail Boom & Stabilizer Fin
    const tailBoom = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.48, 3.85), bodyMat);
    tailBoom.position.set(0, 1.65, -3.55);
    tailBoom.castShadow = true;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 0.65), bodyMat);
    fin.position.set(0, 2.25, -5.2);
    fin.rotation.x = -0.2;
    chassisGroup.add(tailBoom, fin);

    // Landing Skids
    for (const sx of [-0.95, 0.95]) {
      const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.9, 10), trimDark);
      skid.rotation.x = Math.PI / 2;
      skid.position.set(sx, 0.12, 0.35);
      const strutF = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 8), trimDark);
      strutF.position.set(sx * 0.85, 0.5, 1.25);
      strutF.rotation.z = sx < 0 ? -0.3 : 0.3;
      const strutR = strutF.clone();
      strutR.position.z = -0.65;
      chassisGroup.add(skid, strutF, strutR);
    }

    // Twin Turbine Pod & 4-Blade Main Rotor
    const turbinePod = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.55, 1.85), trimDark);
    turbinePod.position.set(0, 2.38, -0.15);
    chassisGroup.add(turbinePod);

    const rotorMast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.48, 12), chromeMat);
    rotorMast.position.set(0, 2.8, 0);
    chassisGroup.add(rotorMast);

    mainRotor = new THREE.Group();
    mainRotor.position.set(0, 3.04, 0);
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.04, 0.24), trimDark);
      blade.rotation.y = (i * Math.PI) / 2;
      mainRotor.add(blade);
    }
    chassisGroup.add(mainRotor);

    // Tail Rotor
    tailRotor = new THREE.Group();
    tailRotor.position.set(-0.22, 2.55, -5.25);
    for (let i = 0; i < 2; i++) {
      const tBlade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.28, 0.12), yellowAccentMat);
      tBlade.rotation.x = (i * Math.PI) / 2;
      tailRotor.add(tBlade);
    }
    chassisGroup.add(tailRotor);

    // Nose Searchlight
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 14), headMatL);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(0, 0.92, 2.25);
    chassisGroup.add(hl);

    const sw = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 8), trimDark);
    steeringWheel.add(sw);
    steeringWheel.position.set(0.42, 1.2, 1.6);
    chassisGroup.add(steeringWheel);

    interiorCamLocal = new THREE.Vector3(0.42, 1.72, 1.15);
    hoodCamLocal = new THREE.Vector3(0, 1.5, 2.1);
  } else {
    // Cars, SUVs, Desi Thar 4x4, Pickup / DJ Pickup, Police Jeep with Realistic Seats, Animated Doors & Windows
    const isThar = spec.id === 'indian_thar';
    const isDjPickup = spec.id === 'indian_dj_pickup';
    const isSUV = spec.category === 'suv' || spec.category === 'police';
    const isPickup = spec.id === 'indian_pickup' || isDjPickup;
    const isSedan = spec.id === 'indian_sedan';

    const lowerBody = new THREE.Mesh(
      new THREE.BoxGeometry(isThar ? 1.86 : 1.9, isThar ? 0.72 : 0.66, isSedan ? 4.4 : 4.15),
      bodyMat,
    );
    lowerBody.position.set(0, isThar ? 0.74 : 0.68, 0);
    lowerBody.castShadow = true;
    chassisGroup.add(lowerBody);

    if (isThar) {
      // Iconic Thar 4x4 7-slot black grille, flared fender arches, roll-cage & rear spare tyre
      const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.5, 0.1), trimDark);
      frontGrille.position.set(0, 0.86, 2.09);
      chassisGroup.add(frontGrille);
      for (let g = -3; g <= 3; g++) {
        const slot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.13), chromeMat);
        slot.position.set(g * 0.15, 0.86, 2.09);
        chassisGroup.add(slot);
      }
      for (const sx of [-0.94, 0.94]) {
        for (const fz of [1.28, -1.28]) {
          const flare = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.95), trimDark);
          flare.position.set(sx, 0.74, fz);
          chassisGroup.add(flare);
        }
      }
      // Open-top roll cage + canvas soft top
      const softTop = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.12, 2.15), trimDark);
      softTop.position.set(0, 1.82, -0.42);
      chassisGroup.add(softTop);
      for (const sx of [-0.76, 0.76]) {
        for (const sz of [0.45, -1.38]) {
          const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.8, 8), trimDark);
          pillar.position.set(sx, 1.44, sz);
          chassisGroup.add(pillar);
        }
      }
      const spareTyre = makeRealisticWheel(0.38, 0.24, 0x0f172a, true);
      spareTyre.rotation.y = Math.PI / 2;
      spareTyre.position.set(0, 1.0, -2.18);
      chassisGroup.add(spareTyre);
    }

    const cabinLen = isPickup ? 1.55 : isSUV ? 2.45 : 2.0;
    const cabinZ = isPickup ? 0.55 : -0.25;
    if (!isThar) {
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.68, isSUV ? 0.72 : 0.62, cabinLen), bodyMat);
      cabin.position.set(0, isSUV ? 1.38 : 1.3, cabinZ);
      cabin.castShadow = true;
      chassisGroup.add(cabin);

      const windows = new THREE.Mesh(new THREE.BoxGeometry(1.69, isSUV ? 0.54 : 0.46, cabinLen - 0.18), glassMat);
      windows.position.set(0, isSUV ? 1.37 : 1.29, cabinZ);
      chassisGroup.add(windows);
    } else {
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.58, 0.08), glassMat);
      windshield.position.set(0, 1.36, 0.72);
      windshield.rotation.x = -0.18;
      chassisGroup.add(windshield);
    }

    // Animated Hinged Left & Right Doors + Roll-down Window Glass
    doorPivotL = new THREE.Group();
    doorPivotL.position.set(-0.96, 0.72, 0.68);
    const doorMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.6, 1.05), bodyMat);
    doorMeshL.position.set(0, 0, -0.52);
    windowGlassL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 0.88), glassMat);
    windowGlassL.position.set(0.02, 0.48, -0.52);
    doorPivotL.add(doorMeshL, windowGlassL);

    doorPivotR = new THREE.Group();
    doorPivotR.position.set(0.96, 0.72, 0.68);
    const doorMeshR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.6, 1.05), bodyMat);
    doorMeshR.position.set(0, 0, -0.52);
    windowGlassR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 0.88), glassMat);
    windowGlassR.position.set(-0.02, 0.48, -0.52);
    doorPivotR.add(doorMeshR, windowGlassR);
    chassisGroup.add(doorPivotL, doorPivotR);

    // Front Bucket Seats Visible Inside Cabin
    const seatL = buildRealisticSeat(0x1e293b, 0xd97706, false);
    seatL.scale.setScalar(0.78);
    seatL.position.set(-0.38, 0.65, 0.05);
    const seatR = buildRealisticSeat(0x1e293b, 0xd97706, false);
    seatR.scale.setScalar(0.78);
    seatR.position.set(0.38, 0.65, 0.05);
    chassisGroup.add(seatL, seatR);

    if (isPickup) {
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 1.75), trimDark);
      bed.position.set(0, 0.96, -1.15);
      chassisGroup.add(bed);

      if (isDjPickup) {
        // Towering Indian Baraat DJ Speaker Wall + Pulsing RGB LED Truss
        const djRack = new THREE.Mesh(new THREE.BoxGeometry(1.68, 1.45, 1.45), trimDark);
        djRack.position.set(0, 1.88, -1.15);
        djRack.castShadow = true;
        chassisGroup.add(djRack);

        const subColors = [0xf97316, 0x06b6d4, 0xec4899, 0x22c55e];
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 2; c++) {
            const djMat = new THREE.MeshStandardMaterial({
              color: subColors[(r * 2 + c) % subColors.length],
              emissive: subColors[(r * 2 + c) % subColors.length],
              emissiveIntensity: 1.4,
            });
            djLightMats.push(djMat);
            const speaker = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 16), djMat);
            speaker.rotation.x = Math.PI / 2;
            speaker.position.set(c === 0 ? -0.44 : 0.44, 1.55 + r * 0.62, -1.9);
            chassisGroup.add(speaker);
          }
        }
        const trussBar = new THREE.Mesh(
          new THREE.BoxGeometry(1.8, 0.14, 0.16),
          new THREE.MeshStandardMaterial({ color: 0xe879f9, emissive: 0xd946ef, emissiveIntensity: 1.9 }),
        );
        trussBar.position.set(0, 2.7, -0.5);
        djLightMats.push(trussBar.material as THREE.MeshStandardMaterial);
        chassisGroup.add(trussBar);
      }
    }

    if (spec.category === 'police') {
      policeBeaconRed = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.6 });
      policeBeaconBlue = new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 1.6 });
      const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.25), trimDark);
      barBase.position.set(0, 1.78, -0.1);
      const redLight = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.22), policeBeaconRed);
      redLight.position.set(-0.32, 1.84, -0.1);
      const blueLight = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.22), policeBeaconBlue);
      blueLight.position.set(0.32, 1.84, -0.1);
      chassisGroup.add(barBase, redLight, blueLight);
    }

    const wheelY = isThar ? 0.43 : isSUV ? 0.39 : 0.35;
    frontWheelRadius = wheelY;
    rearWheelRadius = wheelY;
    const fl = makeRealisticWheel(wheelY, isThar ? 0.28 : 0.23, isThar ? 0x1e293b : 0xd4d4d8, isThar);
    fl.position.set(-0.88, wheelY, 1.28);
    const fr = makeRealisticWheel(wheelY, isThar ? 0.28 : 0.23, isThar ? 0x1e293b : 0xd4d4d8, isThar);
    fr.position.set(0.88, wheelY, 1.28);
    const rl = makeRealisticWheel(wheelY, isThar ? 0.28 : 0.23, isThar ? 0x1e293b : 0xd4d4d8, isThar);
    rl.position.set(-0.88, wheelY, -1.28);
    const rr = makeRealisticWheel(wheelY, isThar ? 0.28 : 0.23, isThar ? 0x1e293b : 0xd4d4d8, isThar);
    rr.position.set(0.88, wheelY, -1.28);
    frontWheelGroups.push(fl, fr);
    rearWheelGroups.push(rl, rr);
    root.add(fl, fr, rl, rr);

    const hl = new THREE.Mesh(
      isThar ? new THREE.CylinderGeometry(0.12, 0.12, 0.08, 14) : new THREE.BoxGeometry(0.28, 0.14, 0.08),
      headMatL,
    );
    if (isThar) hl.rotation.x = Math.PI / 2;
    hl.position.set(-0.62, isThar ? 0.88 : 0.76, isSedan ? 2.21 : 2.08);
    const hr = new THREE.Mesh(
      isThar ? new THREE.CylinderGeometry(0.12, 0.12, 0.08, 14) : new THREE.BoxGeometry(0.28, 0.14, 0.08),
      headMatR,
    );
    if (isThar) hr.rotation.x = Math.PI / 2;
    hr.position.set(0.62, isThar ? 0.88 : 0.76, isSedan ? 2.21 : 2.08);
    chassisGroup.add(hl, hr);

    const sw = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 8, 16), trimDark);
    steeringWheel.add(sw);
    steeringWheel.position.set(0.38, 1.1, 0.52);
    steeringWheel.rotation.x = -0.5;
    chassisGroup.add(steeringWheel);

    interiorCamLocal = new THREE.Vector3(0.38, 1.38, 0.08);
    hoodCamLocal = new THREE.Vector3(0, 1.18, 1.35);
  }

  // Common Brake, Reverse, Parking & Indicator Tail Clusters
  const tailZ =
    spec.wheelConfig === 'heavy'
      ? -3.15
      : spec.wheelConfig === 'bike'
        ? -0.82
        : spec.wheelConfig === 'heli'
          ? -1.85
          : -2.02;
  const bl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.06), brakeMat);
  bl.position.set(-0.52, 0.85, tailZ);
  const br = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.06), brakeMat);
  br.position.set(0.52, 0.85, tailZ);
  const revL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.06), reverseMat);
  revL.position.set(-0.32, 0.85, tailZ);
  const revR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.06), reverseMat);
  revR.position.set(0.32, 0.85, tailZ);
  const pkL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.08), parkingMat);
  pkL.position.set(-0.92, 0.9, 1.2);
  const pkR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.08), parkingMat);
  pkR.position.set(0.92, 0.9, 1.2);
  const il = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.06), indMatL);
  il.position.set(-0.74, 0.85, tailZ);
  const ir = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.06), indMatR);
  ir.position.set(0.74, 0.85, tailZ);
  chassisGroup.add(bl, br, revL, revR, pkL, pkR, il, ir);

  // Interior Cabin Dome Light
  const interiorLight = new THREE.PointLight(0xfef3c7, 0, 5.5);
  interiorLight.position.copy(interiorCamLocal).setY(interiorCamLocal.y + 0.2);
  chassisGroup.add(interiorLight);

  // Dynamic Indian Number Plate
  const plateTex = createNumberPlateTexture(plateNumber, isCommercial);
  const plateMat = new THREE.MeshBasicMaterial({ map: plateTex });
  const plateMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.15), plateMat);
  plateMesh.position.set(0, 0.62, tailZ - 0.04);
  plateMesh.rotation.y = Math.PI;
  chassisGroup.add(plateMesh);

  // SpotLight for Headlights (Low / High Beam supported)
  const headlightSpot = new THREE.SpotLight(0xfffbeb, 0, 82, Math.PI / 4.2, 0.45, 1.2);
  headlightSpot.position.set(0, 1.2, 1.75);
  const targetObj = new THREE.Object3D();
  targetObj.position.set(0, 0.2, 22);
  chassisGroup.add(targetObj);
  headlightSpot.target = targetObj;
  chassisGroup.add(headlightSpot);

  // Attachment Anchor
  const attachmentAnchor = new THREE.Group();
  attachmentAnchor.position.set(0, 0, -1.25);
  let trolleyBedPivot: THREE.Group | undefined;
  let rotavatorDrum: THREE.Object3D | undefined;
  if (spec.supportsAttachments && attachment !== 'none') {
    const builtAtt = buildTractorAttachmentMesh(attachment);
    attachmentAnchor.add(builtAtt.group);
    trolleyBedPivot = builtAtt.trolleyBedPivot;
    rotavatorDrum = builtAtt.rotavatorDrum;
  }
  root.add(attachmentAnchor);

  // Damage smoke sphere
  const damageSmokeColor = new THREE.MeshStandardMaterial({
    color: 0x334155,
    transparent: true,
    opacity: 0,
    roughness: 1,
  });
  const smokeMesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), damageSmokeColor);
  smokeMesh.position.set(0, 1.7, 0.8);
  chassisGroup.add(smokeMesh);

  return {
    root,
    chassisGroup,
    bodyMaterials: [bodyMat],
    frontWheelGroups,
    rearWheelGroups,
    frontWheelRadius,
    rearWheelRadius,
    steeringWheel,
    headlightMats: [headMatL, headMatR],
    headlightSpot,
    workLightMats,
    brakeLightMats: [brakeMat],
    reverseLightMats: [revL.material, revR.material],
    parkingLightMats: [pkL.material, pkR.material],
    leftIndicatorMats: [indMatL],
    rightIndicatorMats: [indMatR],
    interiorLight,
    policeBeaconRed,
    policeBeaconBlue,
    harvesterReel,
    rotavatorDrum,
    mainRotor,
    tailRotor,
    doorPivotL,
    doorPivotR,
    windowGlassL,
    windowGlassR,
    attachmentAnchor,
    trolleyBedPivot,
    flyThrusterGroup,
    flyThrusterMats,
    djLightMats,
    gasFlameMesh,
    interiorCamLocal,
    hoodCamLocal,
    plateMesh,
    damageSmokeColor,
  };
}
