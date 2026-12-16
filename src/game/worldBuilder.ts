import * as THREE from 'three';
import type { FarmPlotSave } from './saveManager';
import { CROP_INFO } from './catalog';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  label: string;
}

export interface MudZone {
  x: number;
  z: number;
  radius: number;
}

export interface FuelStationZone {
  x: number;
  z: number;
  radius: number;
  name: string;
}

export interface TrafficSignalRig {
  x: number;
  z: number;
  redMat: THREE.MeshStandardMaterial;
  greenMat: THREE.MeshStandardMaterial;
}

export interface WorldRefs {
  colliders: ColliderBox[];
  mudZones: MudZone[];
  fuelStations: FuelStationZone[];
  streetLights: THREE.PointLight[];
  streetLightBulbs: THREE.MeshStandardMaterial[];
  trafficSignals: TrafficSignalRig[];
  farmPlotMeshes: Map<string, { soilMat: THREE.MeshStandardMaterial; cropGroup: THREE.Group; waterSheen: THREE.Mesh }>;
  waterMesh: THREE.Mesh;
  mandiSellZone: { x: number; z: number; radius: number };
  skyscraperEmissiveMats: THREE.MeshStandardMaterial[];
}

function createSignboardTexture(text: string, bg: string, fg = '#ffffff'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 1008, 240);
  ctx.fillStyle = fg;
  ctx.font = 'bold 68px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 512, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function create4KFacadeTexture(baseHex: string, glassHex: string, litHex: string): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 1024;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const ec = document.createElement('canvas');
  ec.width = w;
  ec.height = h;
  const ectx = ec.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  const cols = 16;
  const rows = 24;
  const padX = 12;
  const padY = 10;
  const cellW = w / cols;
  const cellH = h / rows;

  for (let r = 0; r < rows; r++) {
    // Horizontal concrete spandrel band
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(0, r * cellH, w, 4);

    for (let col = 0; col < cols; col++) {
      const wx = col * cellW + padX * 0.5;
      const wy = r * cellH + padY * 0.5;
      const ww = cellW - padX;
      const wh = cellH - padY;

      // Subtle window tint variation
      const shade = (r * 7 + col * 13) % 5;
      ctx.fillStyle = shade === 0 ? '#1e3a5f' : glassHex;
      ctx.fillRect(wx, wy, ww, wh);

      // Mullion reflection highlight
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(wx, wy, ww * 0.25, wh);

      // Lit offices at night (~45% of windows)
      if (((r * 17 + col * 31) % 11) < 5) {
        ectx.fillStyle = litHex;
        ectx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
      }
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;

  const emissiveMap = new THREE.CanvasTexture(ec);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.anisotropy = 8;

  return { map, emissiveMap };
}

function createRoadAsphaltTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#22262b';
  ctx.fillRect(0, 0, 512, 512);
  // Crisp road grain
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.1)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  // White shoulder edge lines
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(18, 0, 10, 512);
  ctx.fillRect(484, 0, 10, 512);
  // Center dashed yellow/white lane dividers
  ctx.fillStyle = '#facc15';
  ctx.fillRect(250, 24, 12, 160);
  ctx.fillRect(250, 280, 12, 160);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function createRunwayTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1e242b';
  ctx.fillRect(0, 0, 512, 1024);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(24, 0, 12, 1024);
  ctx.fillRect(476, 0, 12, 1024);
  for (let y = 40; y < 980; y += 110) {
    ctx.fillRect(246, y, 20, 62);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function buildBharatOpenWorld(scene: THREE.Scene, farmPlots: FarmPlotSave[]): WorldRefs {
  const colliders: ColliderBox[] = [];
  const mudZones: MudZone[] = [];
  const fuelStations: FuelStationZone[] = [];
  const streetLights: THREE.PointLight[] = [];
  const streetLightBulbs: THREE.MeshStandardMaterial[] = [];
  const trafficSignals: TrafficSignalRig[] = [];
  const farmPlotMeshes = new Map<string, { soilMat: THREE.MeshStandardMaterial; cropGroup: THREE.Group; waterSheen: THREE.Mesh }>();
  const skyscraperEmissiveMats: THREE.MeshStandardMaterial[] = [];

  const registerBox = (x: number, z: number, w: number, d: number, label: string) => {
    colliders.push({
      minX: x - w / 2,
      maxX: x + w / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
      label,
    });
  };

  // 1. Expansive Ground Terrain
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x45702e, roughness: 0.94, metalness: 0.02 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Desert Biome (NW quadrant)
  const desertPatch = new THREE.Mesh(
    new THREE.CircleGeometry(140, 36),
    new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.96 }),
  );
  desertPatch.rotation.x = -Math.PI / 2;
  desertPatch.position.set(-220, 0.02, -220);
  desertPatch.receiveShadow = true;
  scene.add(desertPatch);

  // City Concrete Urban District Pad (NE quadrant)
  const cityPad = new THREE.Mesh(
    new THREE.PlaneGeometry(250, 250),
    new THREE.MeshStandardMaterial({ color: 0x3b4453, roughness: 0.86 }),
  );
  cityPad.rotation.x = -Math.PI / 2;
  cityPad.position.set(135, 0.02, -115);
  cityPad.receiveShadow = true;
  scene.add(cityPad);

  // 2. Interconnected Expressway & City/Village Road Network
  const roadTex = createRoadAsphaltTexture();
  roadTex.repeat.set(1, 28);
  const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.78 });

  const addRoad = (x: number, z: number, w: number, len: number, rotY = 0, isDirt = false) => {
    const mat = isDirt
      ? new THREE.MeshStandardMaterial({ color: 0x8b6239, roughness: 0.96 })
      : roadMat;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, len), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = rotY;
    mesh.position.set(x, isDirt ? 0.03 : 0.04, z);
    mesh.receiveShadow = true;
    scene.add(mesh);
  };

  // NH-48 Expressway Spine
  addRoad(0, 0, 18, 640, 0);
  addRoad(0, 0, 18, 640, Math.PI / 2);

  // City 4K Boulevards + Sidewalk Curbs
  addRoad(130, -110, 14, 230, 0);
  addRoad(130, -110, 14, 230, Math.PI / 2);
  addRoad(185, -110, 12, 230, 0);
  addRoad(72, -110, 12, 220, 0);
  addRoad(130, -172, 12, 220, Math.PI / 2);

  // City Zebra Crosswalk Stripes at Main Intersections
  const zebraMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 });
  const zebraSpots = [
    [130, -98],
    [130, -122],
    [118, -110],
    [142, -110],
  ];
  for (const [zx, zz] of zebraSpots) {
    for (let s = -2; s <= 2; s++) {
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 3.6), zebraMat);
      bar.rotation.x = -Math.PI / 2;
      bar.position.set(zx + s * 2.1, 0.05, zz);
      scene.add(bar);
    }
  }

  // Village Dirt Roads
  addRoad(-110, 110, 9.5, 220, 0, true);
  addRoad(-110, 110, 9.5, 220, Math.PI / 2, true);

  // Airport Runway (SE)
  const runwayMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 190),
    new THREE.MeshStandardMaterial({ map: createRunwayTexture(), roughness: 0.75 }),
  );
  runwayMesh.rotation.x = -Math.PI / 2;
  runwayMesh.position.set(205, 0.04, 115);
  runwayMesh.receiveShadow = true;
  scene.add(runwayMesh);

  // Parked Passenger Jetliner at Airport Apron
  const jet = new THREE.Group();
  const fuselage = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.4, 16, 14),
    new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.4, clearcoat: 0.9 }),
  );
  fuselage.rotation.x = Math.PI / 2;
  fuselage.position.y = 2.2;
  const wings = new THREE.Mesh(
    new THREE.BoxGeometry(15, 0.25, 3.2),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.6 }),
  );
  wings.position.set(0, 1.9, 1);
  const tailFin = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 3.4, 2.6),
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 }),
  );
  tailFin.position.set(0, 4.1, -6.5);
  jet.add(fuselage, wings, tailFin);
  jet.position.set(222, 0, 152);
  jet.rotation.y = -0.5;
  scene.add(jet);

  // Highway Overpass Flyover with Concrete Piers
  const flyoverDeck = new THREE.Mesh(
    new THREE.BoxGeometry(15, 1.3, 72),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.72 }),
  );
  flyoverDeck.position.set(0, 5.6, -75);
  flyoverDeck.castShadow = true;
  flyoverDeck.receiveShadow = true;
  scene.add(flyoverDeck);

  for (const pz of [-95, -75, -55]) {
    const pier = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.3, 5.5, 10),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 }),
    );
    pier.position.set(0, 2.75, pz);
    scene.add(pier);
  }

  for (const dir of [-1, 1]) {
    const ramp = new THREE.Mesh(
      new THREE.BoxGeometry(15, 0.9, 34),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 }),
    );
    ramp.position.set(0, 2.75, -75 + dir * 50);
    ramp.rotation.x = dir * 0.17;
    scene.add(ramp);
  }

  // NH-48 Toll Plaza
  const tollCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(28, 1.3, 10),
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.4, metalness: 0.35 }),
  );
  tollCanopy.position.set(0, 6.4, 42);
  tollCanopy.castShadow = true;
  scene.add(tollCanopy);
  for (const bx of [-10.5, -3.8, 3.8, 10.5]) {
    const booth = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 3.5, 4.4),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }),
    );
    booth.position.set(bx, 1.75, 42);
    booth.castShadow = true;
    scene.add(booth);
    if (Math.abs(bx) > 6) registerBox(bx, 42, 1.8, 4.4, 'Toll Booth');
  }
  const tollSign = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 2.8),
    new THREE.MeshBasicMaterial({ map: createSignboardTexture('NH-48 EXPRESSWAY TOLL', '#065f46') }),
  );
  tollSign.position.set(0, 6.6, 47.1);
  scene.add(tollSign);

  // 3. Winding River + Village Bridge
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    roughness: 0.12,
    metalness: 0.15,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.86,
  });
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(34, 540), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(-72, 0.05, -20);
  scene.add(waterMesh);

  const bridgeDeck = new THREE.Mesh(
    new THREE.BoxGeometry(42, 0.9, 12),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.7 }),
  );
  bridgeDeck.position.set(-72, 0.8, 110);
  bridgeDeck.receiveShadow = true;
  scene.add(bridgeDeck);

  // Mud Zones
  const mudPositions = [
    { x: -155, z: -90, r: 22 },
    { x: -175, z: -125, r: 18 },
    { x: -120, z: -65, r: 15 },
  ];
  for (const m of mudPositions) {
    mudZones.push({ x: m.x, z: m.z, radius: m.r });
    const mudDisc = new THREE.Mesh(
      new THREE.CircleGeometry(m.r, 24),
      new THREE.MeshStandardMaterial({ color: 0x452715, roughness: 0.35, metalness: 0.08 }),
    );
    mudDisc.rotation.x = -Math.PI / 2;
    mudDisc.position.set(m.x, 0.04, m.z);
    scene.add(mudDisc);
  }

  // 4. REALISTIC 4K ARCHITECTURAL CITY BUILDINGS (NE Quadrant)
  const facadeGlassBlue = create4KFacadeTexture('#1e293b', '#38bdf8', '#fde68a');
  const facadeGoldTower = create4KFacadeTexture('#334155', '#93c5fd', '#fef08a');
  const facadeModernWhite = create4KFacadeTexture('#cbd5e1', '#0ea5e9', '#fde047');

  const add4KSkyscraper = (
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    texSet: ReturnType<typeof create4KFacadeTexture>,
    label: string,
    hasHelipad = false,
  ) => {
    const grp = new THREE.Group();

    // Podium base
    const podium = new THREE.Mesh(
      new THREE.BoxGeometry(w + 2.4, 5.5, d + 2.4),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.4 }),
    );
    podium.position.y = 2.75;
    podium.castShadow = true;
    podium.receiveShadow = true;
    grp.add(podium);

    // Main glass tower with 4K window texture + night emissive
    const towerMat = new THREE.MeshStandardMaterial({
      map: texSet.map,
      emissiveMap: texSet.emissiveMap,
      emissive: new THREE.Color(0xfef08a),
      emissiveIntensity: 0.12,
      roughness: 0.22,
      metalness: 0.55,
    });
    skyscraperEmissiveMats.push(towerMat);

    const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), towerMat);
    tower.position.y = h / 2 + 5;
    tower.castShadow = true;
    tower.receiveShadow = true;
    grp.add(tower);

    // Upper setback crown
    const crownH = 8;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, crownH, d * 0.72), towerMat);
    crown.position.y = h + 5 + crownH / 2;
    crown.castShadow = true;
    grp.add(crown);

    // Spire or Helipad
    if (hasHelipad) {
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(w * 0.28, w * 0.28, 0.35, 16),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 }),
      );
      pad.position.y = h + 5 + crownH + 0.2;
      grp.add(pad);
    } else {
      const spire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.55, 11, 8),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 }),
      );
      spire.position.y = h + 5 + crownH + 5.5;
      grp.add(spire);
    }

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(w, 13), 2.8),
      new THREE.MeshBasicMaterial({ map: createSignboardTexture(label.toUpperCase(), '#0f172a') }),
    );
    sign.position.set(0, 6.2, d / 2 + 1.3);
    grp.add(sign);

    grp.position.set(x, 0, z);
    scene.add(grp);
    registerBox(x, z, w + 2.4, d + 2.4, label);
  };

  const addCityFacility = (
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    wallColor: number,
    label: string,
    signBg: string,
  ) => {
    const grp = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshPhysicalMaterial({ color: wallColor, roughness: 0.35, metalness: 0.25, clearcoat: 0.4 }),
    );
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    grp.add(body);

    const glassBand = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.2, h * 0.55, d + 0.2),
      new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.1, metalness: 0.7, clearcoat: 0.9 }),
    );
    glassBand.position.y = h * 0.55;
    grp.add(glassBand);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(w, 14), 2.8),
      new THREE.MeshBasicMaterial({ map: createSignboardTexture(label.toUpperCase(), signBg) }),
    );
    sign.position.set(0, Math.min(h - 1.5, 7.2), d / 2 + 0.2);
    grp.add(sign);

    grp.position.set(x, 0, z);
    scene.add(grp);
    registerBox(x, z, w, d, label);
  };

  // Multi-Tier 4K Skyscrapers
  add4KSkyscraper(96, -144, 18, 46, 18, facadeGlassBlue, 'Bharat Trade Tower', true);
  add4KSkyscraper(162, -144, 20, 62, 20, facadeGoldTower, 'NavBharat Skyline', false);
  add4KSkyscraper(212, -142, 18, 42, 18, facadeModernWhite, 'Indus Financial Plaza', true);
  add4KSkyscraper(212, -72, 19, 50, 19, facadeGlassBlue, 'Bharat World Center', false);
  add4KSkyscraper(46, -144, 16, 38, 16, facadeModernWhite, 'Metro Heights', false);

  // Civic & Commercial Landmarks
  addCityFacility(94, -72, 26, 14, 22, 0xe2e8f0, 'Bharat Central Mall', '#ea580c');
  addCityFacility(162, -74, 24, 15, 20, 0xf8fafc, 'Sanjeevani Hospital', '#dc2626');
  addCityFacility(94, -196, 22, 10, 18, 0xfef3c7, 'Vidya Public School', '#d97706');
  addCityFacility(158, -196, 20, 11, 16, 0x1e3a8a, 'City Police HQ', '#1d4ed8');
  addCityFacility(212, -196, 18, 10, 16, 0xb91c1c, 'Fire Rescue Station', '#991b1b');
  addCityFacility(162, -26, 26, 9, 18, 0x0f766e, 'Metro Bus Terminal', '#0f766e');
  addCityFacility(218, -22, 34, 12, 16, 0x991b1b, 'Bharat Railway Junction', '#7f1d1d');
  addCityFacility(94, -26, 18, 9, 14, 0xf59e0b, 'Grand Taj Hotel & Dining', '#b45309');

  // Parked Express Train at Railway Station
  const trainGrp = new THREE.Group();
  for (let c = 0; c < 3; c++) {
    const coach = new THREE.Mesh(
      new THREE.BoxGeometry(11, 3.2, 3.0),
      new THREE.MeshPhysicalMaterial({ color: c === 0 ? 0xdc2626 : 0x1d4ed8, roughness: 0.3, clearcoat: 0.7 }),
    );
    coach.position.set(c * 12 - 12, 1.8, 0);
    coach.castShadow = true;
    trainGrp.add(coach);
  }
  trainGrp.position.set(222, 0, -4);
  scene.add(trainGrp);

  // City Central Fountain Park (between Mall & Hospital)
  const fountainBase = new THREE.Mesh(
    new THREE.CylinderGeometry(5.5, 6.2, 1.0, 20),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 }),
  );
  fountainBase.position.set(148, 0.5, -108);
  const fountainWater = new THREE.Mesh(
    new THREE.CylinderGeometry(4.8, 4.8, 0.8, 20),
    waterMat,
  );
  fountainWater.position.set(148, 0.7, -108);
  scene.add(fountainBase, fountainWater);

  // Airport Terminal & ATC Tower
  addCityFacility(234, 115, 16, 10, 26, 0xf1f5f9, 'Bharat Airport Terminal', '#0369a1');
  addCityFacility(234, 82, 7, 28, 7, 0xcbd5e1, 'ATC Tower', '#1e293b');

  // Petrol Stations
  const addFuelStation = (x: number, z: number, name: string) => {
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(14, 0.9, 10),
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35 }),
    );
    canopy.position.set(x, 4.6, z);
    canopy.castShadow = true;
    scene.add(canopy);
    for (const px of [-5, 5]) {
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 4.5, 0.7),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc }),
      );
      pillar.position.set(x + px, 2.25, z);
      scene.add(pillar);
    }
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 2),
      new THREE.MeshBasicMaterial({ map: createSignboardTexture('BHARAT PETROL PUMP', '#c2410c') }),
    );
    sign.position.set(x, 5.8, z + 5.1);
    scene.add(sign);
    fuelStations.push({ x, z, radius: 11, name });
  };
  addFuelStation(52, -26, 'Highway Petrol Station');
  addFuelStation(118, -145, 'City Fuel Station');
  addFuelStation(-88, 78, 'Village Diesel Pump');

  // Traffic Signals & Street Lights
  const signalCoords = [
    [130, -110],
    [130, -45],
    [72, -110],
    [185, -110],
  ];
  for (const [sx, sz] of signalCoords) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.2, 6.4, 8),
      new THREE.MeshStandardMaterial({ color: 0x334155 }),
    );
    pole.position.set(sx + 8, 3.2, sz + 8);
    scene.add(pole);

    const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.5 });
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0 });
    const rSphere = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), redMat);
    rSphere.position.set(sx + 8, 6.0, sz + 8);
    const gSphere = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), greenMat);
    gSphere.position.set(sx + 8, 5.3, sz + 8);
    scene.add(rSphere, gSphere);
    trafficSignals.push({ x: sx, z: sz, redMat, greenMat });
  }

  for (let i = -3; i <= 3; i++) {
    const lx = 121;
    const lz = -110 + i * 32;
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.14, 6.8, 6),
      new THREE.MeshStandardMaterial({ color: 0x475569 }),
    );
    post.position.set(lx, 3.4, lz);
    scene.add(post);

    const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfef08a, emissiveIntensity: 0 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), bulbMat);
    bulb.position.set(lx + 0.5, 6.6, lz);
    scene.add(bulb);
    streetLightBulbs.push(bulbMat);

    const pt = new THREE.PointLight(0xfde68a, 0, 32);
    pt.position.set(lx + 0.5, 6.4, lz);
    scene.add(pt);
    streetLights.push(pt);
  }

  // 5. VILLAGE DISTRICT (SW Quadrant)
  const addVillageHouse = (x: number, z: number, wallColor: number) => {
    const grp = new THREE.Group();
    const walls = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 3.4, 6.2),
      new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.9 }),
    );
    walls.position.y = 1.7;
    walls.castShadow = true;
    walls.receiveShadow = true;
    grp.add(walls);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(5.6, 2.2, 4),
      new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.85 }),
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 4.5;
    roof.castShadow = true;
    grp.add(roof);

    grp.position.set(x, 0, z);
    scene.add(grp);
    registerBox(x, z, 7.2, 6.2, 'Village House');
  };

  addVillageHouse(-95, 130, 0xfef3c7);
  addVillageHouse(-95, 152, 0xfde68a);
  addVillageHouse(-95, 174, 0xdbeafe);
  addVillageHouse(-125, 92, 0xfecdd3);
  addVillageHouse(-150, 92, 0xe2e8f0);

  // Fictional Village Temple
  const templeGrp = new THREE.Group();
  const tBase = new THREE.Mesh(new THREE.BoxGeometry(10, 4, 10), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 }));
  tBase.position.y = 2;
  const tSpire = new THREE.Mesh(new THREE.ConeGeometry(4.2, 7.5, 4), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 }));
  tSpire.rotation.y = Math.PI / 4;
  tSpire.position.y = 7.7;
  templeGrp.add(tBase, tSpire);
  templeGrp.position.set(-148, 0, 72);
  scene.add(templeGrp);
  registerBox(-148, 72, 10, 10, 'Village Temple');

  // Village Well & Animal Shelter
  const well = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.9, 1.2, 16), new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9 }));
  well.position.set(-108, 0.6, 145);
  scene.add(well);

  const shelter = new THREE.Mesh(new THREE.BoxGeometry(10, 3.2, 6), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }));
  shelter.position.set(-170, 1.6, 92);
  scene.add(shelter);
  registerBox(-170, 92, 10, 6, 'Animal Shelter');

  // Village Market / Anaj Mandi
  const mandiCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.7, 12),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 }),
  );
  mandiCanopy.position.set(-112, 4.4, 62);
  mandiCanopy.castShadow = true;
  scene.add(mandiCanopy);
  const mandiSign = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 2.2),
    new THREE.MeshBasicMaterial({ map: createSignboardTexture('GRAMIN ANAJ MANDI · SELL CROPS', '#14532d') }),
  );
  mandiSign.position.set(-112, 5.6, 68.1);
  scene.add(mandiSign);
  const mandiSellZone = { x: -112, z: 62, radius: 13 };

  // Highway Dhaba
  addCityFacility(-28, 14, 14, 5, 10, 0xfef3c7, 'Sher-e-Punjab Dhaba', '#b45309');

  // 6. 6 Interactive Farming Plots
  for (const plot of farmPlots) {
    const soilMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.96 });
    const soil = new THREE.Mesh(new THREE.PlaneGeometry(plot.width, plot.depth), soilMat);
    soil.rotation.x = -Math.PI / 2;
    soil.position.set(plot.x, 0.04, plot.z);
    soil.receiveShadow = true;
    scene.add(soil);

    const bundMat = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.95 });
    const bTop = new THREE.Mesh(new THREE.BoxGeometry(plot.width, 0.25, 0.6), bundMat);
    bTop.position.set(plot.x, 0.12, plot.z - plot.depth / 2);
    const bBot = bTop.clone();
    bBot.position.z = plot.z + plot.depth / 2;
    scene.add(bTop, bBot);

    const waterSheen = new THREE.Mesh(
      new THREE.PlaneGeometry(plot.width - 1.5, plot.depth - 1.5),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0 }),
    );
    waterSheen.rotation.x = -Math.PI / 2;
    waterSheen.position.set(plot.x, 0.06, plot.z);
    scene.add(waterSheen);

    const cropGroup = new THREE.Group();
    cropGroup.position.set(plot.x, 0.05, plot.z);
    scene.add(cropGroup);

    farmPlotMeshes.set(plot.id, { soilMat, cropGroup, waterSheen });
    syncFarmPlotVisuals(plot, farmPlotMeshes.get(plot.id)!);
  }

  // 7. Instanced Forest Trees & Perimeter Mountains
  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.45, 3.2, 6);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.95 });
  const crownGeo = new THREE.ConeGeometry(2.4, 5.2, 7);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x2d6a2e, roughness: 0.85 });

  const treeCoords: [number, number, number][] = [];
  for (let i = 0; i < 110; i++) {
    const angle = (i / 110) * Math.PI * 2;
    const rad = 268 + (i % 5) * 18;
    treeCoords.push([Math.cos(angle) * rad, Math.sin(angle) * rad, 0.85 + (i % 4) * 0.15]);
  }
  for (let i = 0; i < 36; i++) {
    treeCoords.push([-205 + (i % 6) * 18, -20 + Math.floor(i / 6) * 22, 0.9 + (i % 3) * 0.12]);
  }
  // City boulevard palm/shade trees
  for (let i = 0; i < 12; i++) {
    treeCoords.push([116, -200 + i * 16, 0.78]);
    treeCoords.push([144, -200 + i * 16, 0.78]);
  }

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCoords.length);
  const dummy = new THREE.Object3D();
  treeCoords.forEach(([tx, tz, s], idx) => {
    dummy.position.set(tx, 1.6 * s, tz);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx, 4.6 * s, tz);
    dummy.updateMatrix();
    crowns.setMatrixAt(idx, dummy.matrix);
    crowns.setColorAt(idx, new THREE.Color().setHSL(0.28 + (idx % 5) * 0.015, 0.45, 0.3 + (idx % 3) * 0.05));
  });
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  scene.add(trunks, crowns);

  const mtnGeo = new THREE.ConeGeometry(48, 56, 6);
  const mtnMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.95 });
  const mtns = new THREE.InstancedMesh(mtnGeo, mtnMat, 22);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 400, 24, Math.sin(a) * 400);
    dummy.rotation.y = i * 0.7;
    dummy.scale.set(1.2 + (i % 3) * 0.3, 0.9 + (i % 4) * 0.28, 1.2);
    dummy.updateMatrix();
    mtns.setMatrixAt(i, dummy.matrix);
  }
  mtns.computeBoundingSphere();
  scene.add(mtns);

  return {
    colliders,
    mudZones,
    fuelStations,
    streetLights,
    streetLightBulbs,
    trafficSignals,
    farmPlotMeshes,
    waterMesh,
    mandiSellZone,
    skyscraperEmissiveMats,
  };
}

export function syncFarmPlotVisuals(
  plot: FarmPlotSave,
  visual: { soilMat: THREE.MeshStandardMaterial; cropGroup: THREE.Group; waterSheen: THREE.Mesh },
) {
  if (plot.stage === 'raw') {
    visual.soilMat.color.setHex(0x6b5344);
  } else if (plot.stage === 'ploughed') {
    visual.soilMat.color.setHex(0x3e2723);
  } else {
    visual.soilMat.color.setHex(0x2d1b14);
  }

  (visual.waterSheen.material as THREE.MeshStandardMaterial).opacity = plot.moisture > 0.55 ? 0.32 : 0;

  while (visual.cropGroup.children.length > 0) {
    visual.cropGroup.remove(visual.cropGroup.children[0]);
  }

  if (plot.crop === 'none' || plot.stage === 'raw' || plot.stage === 'ploughed') return;

  const cropMeta = CROP_INFO[plot.crop];
  const heightScale =
    plot.stage === 'sown'
      ? 0.18
      : plot.stage === 'irrigated'
        ? 0.4
        : plot.stage === 'growing'
          ? 0.72
          : 1.15;

  const color = plot.stage === 'harvest_ready' ? new THREE.Color(cropMeta.color) : new THREE.Color(0x22c55e);
  const stalkGeo = new THREE.ConeGeometry(0.28, 1.4, 5);
  const stalkMat = new THREE.MeshStandardMaterial({ color, roughness: 0.82 });
  const rows = 7;
  const cols = 7;
  const inst = new THREE.InstancedMesh(stalkGeo, stalkMat, rows * cols);
  const dummy = new THREE.Object3D();
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = -10.5 + r * 3.5;
      const pz = -10.5 + c * 3.5;
      dummy.position.set(px, 0.7 * heightScale, pz);
      dummy.scale.set(1, heightScale, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(idx++, dummy.matrix);
    }
  }
  inst.computeBoundingSphere();
  visual.cropGroup.add(inst);
}
