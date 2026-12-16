import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CROP_INFO,
  GAME_MODES,
  MAP_ZONES,
  TRACTOR_ATTACHMENTS,
  VEHICLE_CATALOG,
  type BumperStyle,
  type CropType,
  type FestivalMode,
  type FrontTireStyle,
  type GameModeId,
  type GraphicsQuality,
  type MapZoneId,
  type RearTireStyle,
  type RoofStyle,
  type SeasonType,
  type TractorAttachmentType,
  type WeatherCondition,
} from './catalog';
import { ProceduralAudioEngine } from './audioEngine';
import {
  computeAutoGear,
  computeFuelAndRepairCost,
  computeKaflaSlotTarget,
  computePursuitStep,
  createTochanDuel,
  evaluateFarmStep,
  stepTochanDuel,
  type TochanDuelState,
} from './mechanics';
import { buildBharatOpenWorld, syncFarmPlotVisuals, type WorldRefs } from './worldBuilder';
import { buildTractorAttachmentMesh, buildVehicleModel, type BuiltVehicleRig } from './vehicleModels';
import {
  type ControlSettings,
  type FarmPlotSave,
  type PlayerSaveState,
  type VehicleCustomization,
} from './saveManager';

export type CameraMode = 'third_person' | 'driver' | 'dashboard' | 'front' | 'rear' | 'top' | 'cinematic' | 'drone';
export type SuspensionLift = 'low' | 'normal' | 'high';
export type HeadlightMode = 'off' | 'parking' | 'low' | 'high';
export type TransmissionMode = 'P' | 'R' | 'N' | 'D';

export interface HudSnapshot {
  speedKmh: number;
  gear: number; // 1..5
  transMode: TransmissionMode;
  manualTransmission: boolean;
  rpmNormalized: number;
  fuel: number;
  gasLevel: number;
  gasBoostActive: boolean;
  health: number;
  engineOn: boolean;
  engineTempC: number;
  batteryVolts: number;
  handbrakeOn: boolean;
  brakePressure: number;
  clutchPressed: boolean;
  isDriving: boolean;
  onFootPrompt: string | null;
  activeZoneName: string;
  timeOfDayLabel: string;
  isNight: boolean;
  headlightsOn: boolean;
  headlightMode: HeadlightMode;
  workLightsOn: boolean;
  leftIndicator: boolean;
  rightIndicator: boolean;
  hazardLights: boolean;
  reverseLightsOn: boolean;
  brakeLightsOn: boolean;
  interiorLightOn: boolean;
  doorsOpen: boolean;
  windowsDown: boolean;
  ptoActive: boolean;
  rotavatorOn: boolean;
  leftBrake: boolean;
  rightBrake: boolean;
  rotorActive: boolean;
  rotorRpm: number;
  cameraMode: CameraMode;
  nearestPlot: FarmPlotSave | null;
  nearFuelStation: boolean;
  nearMandi: boolean;
  trolleyCargoCrop: CropType;
  trolleyCargoKg: number;
  implementLowered: boolean;
  trolleyTipped: boolean;
  flyingMode: boolean;
  altitudeM: number;
  torsionMode: boolean;
  diffLock: boolean;
  suspensionLift: SuspensionLift;
  activeAttachment: TractorAttachmentType;
  frontTireStyle: FrontTireStyle;
  rearTireStyle: RearTireStyle;
  bumperStyle: BumperStyle;
  roofStyle: RoofStyle;
  powerLevel: number;
  steerAngleNormalized: number;
  playerX: number;
  playerZ: number;
  playerRotY: number;
  inMud: boolean;
  missionDistanceM: number | null;
  fps: number;
  tochanActive: boolean;
  tochanProgress: number;
  tochanOpponentName: string;
  tochanOutcome: 'ongoing' | 'won' | 'lost';
  kaflaActive: boolean;
  kaflaCount: number;
  policeChaseActive: boolean;
  wantedLevel: number;
  djActive: boolean;
  festivalMode: FestivalMode;
}

export interface RemotePeerState {
  id: string;
  name: string;
  vehicleId: string;
  paintColor: string;
  plateNumber: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  speed: number;
  headlights: boolean;
  horn: boolean;
}

interface TrafficAgent {
  mesh: THREE.Group;
  waypoints: THREE.Vector3[];
  wpIndex: number;
  speed: number;
}

interface NpcWalker {
  mesh: THREE.Group;
  origin: THREE.Vector3;
  phase: number;
  radius: number;
}

const _camDesired = new THREE.Vector3();
const _camLook = new THREE.Vector3();
const _forward = new THREE.Vector3();

export class BharatGameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private audio = new ProceduralAudioEngine();
  private worldRefs!: WorldRefs;

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private lightningLight!: THREE.DirectionalLight;
  private rainPoints!: THREE.Points;
  private festivalPoints!: THREE.Points;

  private activeRig!: BuiltVehicleRig;
  private parkedVehicles: { specId: string; rig: BuiltVehicleRig; x: number; z: number; rotY: number }[] = [];
  private farmerMesh!: THREE.Group;

  private trafficAgents: TrafficAgent[] = [];
  private npcWalkers: NpcWalker[] = [];
  private remoteRigs = new Map<string, { rig: BuiltVehicleRig; targetPos: THREE.Vector3; targetRotY: number }>();

  // Indian Vehicles Simulator 3D Signature Modes (Tochan, Kafla, Police Chase, DJ Beat, Festival)
  private tochanDuel: TochanDuelState | null = null;
  private tochanRig: BuiltVehicleRig | null = null;
  private tochanChainMesh: THREE.Mesh | null = null;
  private tochanAnchorPos = new THREE.Vector3();
  private kaflaActive = false;
  private kaflaRigs: { rig: BuiltVehicleRig; pos: THREE.Vector3; rotY: number; slotIndex: number }[] = [];
  private policeChaseActive = false;
  private policeRigs: { rig: BuiltVehicleRig; pos: THREE.Vector3; rotY: number; speedMs: number }[] = [];
  private djActive = false;
  private festivalMode: FestivalMode = 'normal';
  private festivalRewardCooldown = 0;

  // Physics & Driving State
  private pos = new THREE.Vector3(-110, 0, 105);
  private rotY = 0;
  private speedMs = 0;
  private verticalVel = 0;
  private gear = 1;
  private transMode: TransmissionMode = 'D';
  private manualTransmission = false;
  private engineOn = true;
  private engineTempC = 78;
  private batteryVolts = 14.1;
  private handbrakeOn = false;
  private brakePressure = 0;
  private steeringVisual = 0;
  private cameraMode: CameraMode = 'third_person';
  private camOrbitYaw = 0;
  private camOrbitPitch = 0;
  private camZoom = 1.0;
  private orbitAngle = 0;
  private isDriving = true;
  private headlightMode: HeadlightMode = 'off';
  private workLightsOn = false;
  private leftIndicator = false;
  private rightIndicator = false;
  private hazardLights = false;
  private interiorLightOn = false;
  private doorsOpen = false;
  private windowsDown = false;
  private ptoActive = false;
  private rotavatorOn = false;
  private rotorActive = true;
  private rotorRpm = 0;
  private implementLowered = false;
  private trolleyTipped = false;
  private flyingMode = false;
  private torsionMode = false;
  private diffLock = true;
  private suspensionLift: SuspensionLift = 'normal';
  private trolleyCargoCrop: CropType = 'none';
  private trolleyCargoKg = 0;

  // Controls Input State
  private keys = new Set<string>();
  public touchInputs = {
    throttle: 0, // 0..1 accelerator or -1..1
    brakePedal: 0, // 0..1 dedicated brake pedal
    steer: 0, // -1..1
    handbrake: false,
    leftBrake: false,
    rightBrake: false,
    frontBrake: false,
    rearBrake: false,
    clutch: false,
    gasBoost: false,
    horn: false,
    flyVertical: 0, // -1 down, 0 hover, +1 climb
  };

  // World & Simulation State
  private timeOfDayHours = 10.5;
  private weather: WeatherCondition = 'clear';
  private season: SeasonType = 'harvest_winter';
  private targetFPS: 30 | 60 | 120 = 120;
  private quality: GraphicsQuality = 'ultra';
  private paused = false;
  private activeMissionTarget: THREE.Vector3 | null = null;
  private signalTimer = 0;
  private signalGreen = true;
  private lightningTimer = 5;

  // Callbacks & Save State reference
  private saveState: PlayerSaveState;
  private onHudUpdate: (hud: HudSnapshot) => void;
  private onEventToast: (msg: string) => void;
  private onSaveMutated: (next: PlayerSaveState) => void;
  private onNetworkEmit?: (state: {
    x: number;
    y: number;
    z: number;
    rotY: number;
    speed: number;
    vehicleId: string;
    paintColor: string;
    plateNumber: string;
    headlights: boolean;
    horn: boolean;
  }) => void;

  private frameId = 0;
  private destroyed = false;
  private lastTime = performance.now();
  private hudThrottle = 0;
  private netThrottle = 0;
  private fpsCounter = 60;

  constructor(options: {
    container: HTMLElement;
    saveState: PlayerSaveState;
    startZone: MapZoneId;
    startMode: GameModeId;
    onHudUpdate: (hud: HudSnapshot) => void;
    onEventToast: (msg: string) => void;
    onSaveMutated: (next: PlayerSaveState) => void;
    onNetworkEmit?: BharatGameEngine['onNetworkEmit'];
  }) {
    this.container = options.container;
    this.saveState = structuredClone(options.saveState);
    this.onHudUpdate = options.onHudUpdate;
    this.onEventToast = options.onEventToast;
    this.onSaveMutated = options.onSaveMutated;
    this.onNetworkEmit = options.onNetworkEmit;
    this.quality = this.saveState.graphicsQuality;
    this.targetFPS = this.saveState.targetFPS;
    this.audio.setVolume(this.saveState.masterVolume);

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && this.quality !== 'low',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2.5));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.quality !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.FogExp2(0x87ceeb, 0.002);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      62,
      Math.max(1, this.container.clientWidth) / Math.max(1, this.container.clientHeight),
      0.2,
      700,
    );

    this.setupLighting();
    this.worldRefs = buildBharatOpenWorld(this.scene, this.saveState.farmPlots);
    this.setupWeatherParticles();
    this.setupFestivalParticles();
    this.spawnPlayerAndVehicles(options.startZone);
    this.spawnTrafficAndNPCs();
    this.snapCameraImmediate();

    const modeInfo = GAME_MODES.find((m) => m.id === options.startMode);
    if (modeInfo) {
      this.onEventToast(`${modeInfo.title}: ${modeInfo.objective}`);
    }

    if (options.startMode === 'tochan') {
      this.startTochanDuel();
    }

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    this.loop();
  }

  private snapCameraImmediate() {
    const camDist = 9.5;
    const camH = 3.6;
    this.camera.position.set(
      this.pos.x - Math.sin(this.rotY) * camDist,
      this.pos.y + camH,
      this.pos.z - Math.cos(this.rotY) * camDist,
    );
    this.camera.lookAt(
      this.pos.x + Math.sin(this.rotY) * 4,
      this.pos.y + 1.5,
      this.pos.z + Math.cos(this.rotY) * 4,
    );
  }

  private setupLighting() {
    this.hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x5c4033, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5dc, 1.35);
    this.sunLight.position.set(80, 120, 60);
    this.sunLight.castShadow = !this.isSoftwareGl && this.quality !== 'low';
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.left = -95;
    this.sunLight.shadow.camera.right = 95;
    this.sunLight.shadow.camera.top = 95;
    this.sunLight.shadow.camera.bottom = -95;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.lightningLight = new THREE.DirectionalLight(0xe0f2fe, 0);
    this.lightningLight.position.set(-40, 110, -40);
    this.scene.add(this.lightningLight);
  }

  private setupWeatherParticles() {
    const count = 900;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 90;
      positions[i * 3 + 1] = Math.random() * 34;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ color: 0xcbd5e1, size: 0.22, transparent: true, opacity: 0.65 });
    this.rainPoints = new THREE.Points(geo, mat);
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);
  }

  private setupFestivalParticles() {
    const count = 420;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 65;
      positions[i * 3 + 1] = Math.random() * 24;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 65;
      colors[i * 3] = 1;
      colors[i * 3 + 1] = 1;
      colors[i * 3 + 2] = 1;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const ctx = c.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(16, 16, 2, 16, 16, 15);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.55, 'rgba(255,255,255,0.8)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 32, 32);
    }
    const spriteTex = new THREE.CanvasTexture(c);
    spriteTex.colorSpace = THREE.SRGBColorSpace;

    const mat = new THREE.PointsMaterial({
      size: 0.45,
      map: spriteTex,
      vertexColors: true,
      transparent: true,
      alphaTest: 0.04,
      depthWrite: false,
      opacity: 0.88,
    });
    this.festivalPoints = new THREE.Points(geo, mat);
    this.festivalPoints.visible = false;
    this.scene.add(this.festivalPoints);
  }

  private spawnPlayerAndVehicles(zoneId: MapZoneId) {
    const zone = MAP_ZONES.find((z) => z.id === zoneId) ?? MAP_ZONES[0];
    this.pos.set(zone.coords[0], 0, zone.coords[2]);
    this.rotY = 0;

    const spec = VEHICLE_CATALOG.find((v) => v.id === this.saveState.activeVehicleId) ?? VEHICLE_CATALOG[0];
    const custom = this.saveState.customizations[spec.id];
    this.activeRig = buildVehicleModel(spec, custom.paintColor, custom.plateNumber, custom.attachment, {
      frontTireStyle: custom.frontTireStyle,
      rearTireStyle: custom.rearTireStyle,
      bumperStyle: custom.bumperStyle,
      roofStyle: custom.roofStyle,
    });
    this.activeRig.root.position.copy(this.pos);
    this.scene.add(this.activeRig.root);

    this.farmerMesh = new THREE.Group();
    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.9, 8),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 }),
    );
    torso.position.y = 0.95;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xb47b52, roughness: 0.7 }),
    );
    head.position.y = 1.62;
    const turban = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.75 }),
    );
    turban.scale.set(1.05, 0.72, 1.05);
    turban.position.y = 1.72;
    this.farmerMesh.add(torso, head, turban);
    this.farmerMesh.visible = false;
    this.scene.add(this.farmerMesh);

    const parkedSpots: { id: string; x: number; z: number; rotY: number }[] = [
      { id: 'indian_hatchback', x: -102, z: 120, rotY: Math.PI / 2 },
      { id: 'indian_motorcycle', x: -116, z: 118, rotY: 0 },
      { id: 'tractor_swaraj_855', x: -124, z: 128, rotY: 0.4 },
      { id: 'indian_thar', x: -92, z: 114, rotY: -0.35 },
      { id: 'indian_dj_pickup', x: -130, z: 102, rotY: 0.8 },
      { id: 'indian_jcb', x: -138, z: 142, rotY: 0.2 },
      { id: 'tractor_blue', x: -104, z: 140, rotY: -0.5 },
      { id: 'combine_harvester', x: -120, z: 152, rotY: 0 },
      { id: 'indian_police_jeep', x: 145, z: -180, rotY: Math.PI },
      { id: 'indian_city_bus', x: 158, z: -48, rotY: -Math.PI / 2 },
      { id: 'indian_luxury_suv', x: 112, z: -85, rotY: 0 },
      { id: 'indian_auto_rickshaw', x: 108, z: -55, rotY: Math.PI / 2 },
      { id: 'indian_water_tanker', x: -96, z: 85, rotY: 0 },
    ];

    for (const spot of parkedSpots) {
      if (spot.id === spec.id) continue;
      const pSpec = VEHICLE_CATALOG.find((v) => v.id === spot.id);
      if (!pSpec) continue;
      const pCustom = this.saveState.customizations[pSpec.id];
      const rig = buildVehicleModel(pSpec, pCustom.paintColor, pCustom.plateNumber, pCustom.attachment);
      rig.root.position.set(spot.x, 0, spot.z);
      rig.root.rotation.y = spot.rotY;
      this.scene.add(rig.root);
      this.parkedVehicles.push({ specId: pSpec.id, rig, x: spot.x, z: spot.z, rotY: spot.rotY });
    }
  }

  private spawnTrafficAndNPCs() {
    const cityLoop = [
      new THREE.Vector3(126, 0, -200),
      new THREE.Vector3(126, 0, -25),
      new THREE.Vector3(182, 0, -25),
      new THREE.Vector3(182, 0, -200),
    ];
    const highwayLoop = [
      new THREE.Vector3(-4, 0, -260),
      new THREE.Vector3(-4, 0, 260),
      new THREE.Vector3(4, 0, 260),
      new THREE.Vector3(4, 0, -260),
    ];

    const aiIds = ['indian_sedan', 'indian_city_bus', 'indian_cargo_truck', 'indian_auto_rickshaw', 'indian_scooter', 'indian_suv'];
    aiIds.forEach((id, idx) => {
      const spec = VEHICLE_CATALOG.find((v) => v.id === id)!;
      const rig = buildVehicleModel(spec, spec.defaultColor, spec.defaultPlate);
      const loop = idx % 2 === 0 ? highwayLoop : cityLoop;
      const startWp = idx % loop.length;
      rig.root.position.copy(loop[startWp]);
      this.scene.add(rig.root);
      this.trafficAgents.push({
        mesh: rig.root,
        waypoints: loop,
        wpIndex: (startWp + 1) % loop.length,
        speed: spec.category === 'bus' || spec.category === 'truck' ? 11 : 15,
      });
    });

    const npcCenters = [
      new THREE.Vector3(-102, 0, 128),
      new THREE.Vector3(-115, 0, 74),
      new THREE.Vector3(114, 0, -68),
      new THREE.Vector3(154, 0, -45),
    ];
    npcCenters.forEach((origin, i) => {
      const grp = new THREE.Group();
      const shirtColor = [0xf97316, 0x2563eb, 0x16a34a, 0xeab308][i % 4];
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.24, 1.0, 8),
        new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.85 }),
      );
      body.position.y = 0.8;
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.75 }),
      );
      head.position.y = 1.48;
      grp.add(body, head);
      grp.position.copy(origin);
      this.scene.add(grp);
      this.npcWalkers.push({ mesh: grp, origin, phase: i * 1.4, radius: 7 });
    });
  }

  public setWeather(w: WeatherCondition) {
    this.weather = w;
    this.rainPoints.visible = w === 'rain' || w === 'heavy_rain' || w === 'thunderstorm';
    this.audio.setRainLevel(w === 'heavy_rain' || w === 'thunderstorm' ? 1 : w === 'rain' ? 0.45 : 0);
    this.onEventToast(`Weather set to ${w.replace('_', ' ').toUpperCase()}`);
  }

  public setTimeOfDay(hours: number) {
    this.timeOfDayHours = ((hours % 24) + 24) % 24;
  }

  public setSeason(s: SeasonType) {
    this.season = s;
    this.onEventToast(`Season switched to ${s.replace('_', ' ').toUpperCase()}`);
  }

  public applyGraphicsSettings(quality: GraphicsQuality, fps: 30 | 60 | 120) {
    this.quality = quality;
    this.targetFPS = fps;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && quality !== 'low';
    this.sunLight.castShadow = !this.isSoftwareGl && quality !== 'low';
    const pr =
      quality === 'low'
        ? 0.8
        : quality === 'medium'
          ? 1.15
          : quality === 'high'
            ? Math.min(window.devicePixelRatio, 1.75)
            : Math.min(window.devicePixelRatio, 2.5);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : pr);
  }

  public setPaused(p: boolean) {
    this.paused = p;
    if (p) {
      this.audio.updateEngine(0, false, false);
      this.audio.setSiren(false, 0);
      this.audio.setHorn(false);
    }
  }

  public setVolume(v: number) {
    this.audio.setVolume(v);
  }

  public setFestivalMode(mode: FestivalMode) {
    this.festivalMode = mode;
    const colorAttr = this.festivalPoints.geometry.getAttribute('color') as THREE.BufferAttribute;
    const mat = this.festivalPoints.material as THREE.PointsMaterial;
    const holiPalette = [
      [0.96, 0.25, 0.56],
      [0.98, 0.8, 0.08],
      [0.14, 0.82, 0.48],
      [0.08, 0.72, 0.96],
      [0.66, 0.33, 0.96],
    ];

    for (let i = 0; i < colorAttr.count; i++) {
      if (mode === 'holi') {
        const c = holiPalette[i % holiPalette.length];
        colorAttr.setXYZ(i, c[0], c[1], c[2]);
      } else if (mode === 'diwali') {
        colorAttr.setXYZ(i, 1.0, 0.72 + Math.random() * 0.25, 0.16);
      } else if (mode === 'sandstorm') {
        colorAttr.setXYZ(i, 0.86, 0.68, 0.38);
      } else {
        colorAttr.setXYZ(i, 0.96, 0.98, 1.0);
      }
    }
    colorAttr.needsUpdate = true;
    mat.size = mode === 'holi' ? 0.68 : mode === 'diwali' ? 0.55 : mode === 'sandstorm' ? 0.42 : 0.48;
    this.festivalPoints.visible = mode !== 'normal';

    if (mode === 'diwali' && this.timeOfDayHours > 7 && this.timeOfDayHours < 19.5) {
      this.timeOfDayHours = 21.0;
      this.audio.playChime('firework');
    }
    this.onEventToast(`Festival Mode: ${mode.toUpperCase()}`);
  }

  public toggleDjBeat() {
    this.audio.init();
    this.djActive = !this.djActive;
    if (!this.djActive) {
      for (const m of this.activeRig.djLightMats) {
        m.emissiveIntensity = 0.35;
      }
    }
    this.onEventToast(
      this.djActive ? 'DJ Sound & RGB Lights ON! Bass Dhol Active.' : 'DJ Music OFF',
    );
  }

  public startTochanDuel(opponentId = 'tractor_swaraj_855') {
    this.audio.init();
    this.stopTochanDuel(true);
    const spec =
      VEHICLE_CATALOG.find((v) => v.id === opponentId) ??
      VEHICLE_CATALOG.find((v) => v.id === 'tractor_red') ??
      VEHICLE_CATALOG[0];

    this.isDriving = true;
    this.farmerMesh.visible = false;
    this.flyingMode = false;
    this.pos.y = 0;
    this.speedMs = 0;
    this.handbrakeOn = false;
    this.transMode = 'D';
    this.torsionMode = true;
    this.tochanAnchorPos.copy(this.pos);

    const oppRig = buildVehicleModel(spec, '#c92a2a', 'PB 10 TC 0855', 'none', {
      frontTireStyle: 'wide_rib',
      rearTireStyle: 'dual_tyre',
      bumperStyle: 'heavy_tochan',
      roofStyle: 'dj_roof',
    });

    const fwdX = Math.sin(this.rotY);
    const fwdZ = Math.cos(this.rotY);
    oppRig.root.position.set(this.pos.x - fwdX * 10.2, 0, this.pos.z - fwdZ * 10.2);
    oppRig.root.rotation.y = this.rotY + Math.PI;
    this.scene.add(oppRig.root);
    this.tochanRig = oppRig;

    // Steel Tochan Chain connecting rear hitches
    const chainGeo = new THREE.CylinderGeometry(0.042, 0.042, 1, 8);
    chainGeo.rotateX(Math.PI / 2);
    const chainMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.88,
      roughness: 0.28,
      emissive: 0x1e293b,
      emissiveIntensity: 0.15,
    });
    this.tochanChainMesh = new THREE.Mesh(chainGeo, chainMat);
    this.scene.add(this.tochanChainMesh);

    this.tochanDuel = createTochanDuel(spec.id, spec.name, Math.max(55, spec.horsepower), 25000);
    this.onEventToast(`TOCHAN CHALLENGE! Hold ACCEL (W) & TURBO to pull ${spec.name}!`);
  }

  public stopTochanDuel(silent = false) {
    if (this.tochanRig) {
      this.scene.remove(this.tochanRig.root);
      this.tochanRig = null;
    }
    if (this.tochanChainMesh) {
      this.scene.remove(this.tochanChainMesh);
      this.tochanChainMesh.geometry.dispose();
      (this.tochanChainMesh.material as THREE.Material).dispose();
      this.tochanChainMesh = null;
    }
    this.tochanDuel = null;
    if (!silent) {
      this.onEventToast('Tochan Arena Ended.');
    }
  }

  public toggleTochanDuel() {
    if (this.tochanDuel) {
      this.stopTochanDuel();
    } else {
      this.startTochanDuel();
    }
  }

  public toggleKaflaMode() {
    this.audio.init();
    if (this.kaflaActive) {
      for (const entry of this.kaflaRigs) {
        this.scene.remove(entry.rig.root);
      }
      this.kaflaRigs = [];
      this.kaflaActive = false;
      this.onEventToast('VIP Kafla Convoy Dismissed.');
      return;
    }

    const escortIds = ['indian_luxury_suv', 'indian_thar', 'indian_suv'];
    escortIds.forEach((id, idx) => {
      const spec = VEHICLE_CATALOG.find((v) => v.id === id) ?? VEHICLE_CATALOG[0];
      const rig = buildVehicleModel(spec, idx === 0 ? '#0f172a' : idx === 1 ? '#1e293b' : '#f8fafc', `DL 01 VIP ${idx + 1}`);
      const slot = computeKaflaSlotTarget(this.pos.x, this.pos.z, this.rotY, idx);
      const pos = new THREE.Vector3(slot.x, 0, slot.z);
      rig.root.position.copy(pos);
      rig.root.rotation.y = this.rotY;
      this.scene.add(rig.root);
      this.kaflaRigs.push({ rig, pos, rotY: this.rotY, slotIndex: idx });
    });
    this.kaflaActive = true;
    this.onEventToast('VIP KAFLA CONVOY ACTIVE! 3 Escort SUVs following your formation.');
  }

  public togglePoliceChase() {
    this.audio.init();
    if (this.policeChaseActive) {
      for (const entry of this.policeRigs) {
        this.scene.remove(entry.rig.root);
      }
      this.policeRigs = [];
      this.policeChaseActive = false;
      this.audio.setSiren(false, 0);
      this.onEventToast('Police Chase Cleared!');
      return;
    }

    const policeSpec = VEHICLE_CATALOG.find((v) => v.id === 'indian_police_jeep') ?? VEHICLE_CATALOG[0];
    for (let i = 0; i < 2; i++) {
      const rig = buildVehicleModel(policeSpec, '#f8fafc', `HR 26 PCR ${100 + i}`);
      const angle = this.rotY + Math.PI + (i === 0 ? -0.45 : 0.45);
      const spawnX = THREE.MathUtils.clamp(this.pos.x + Math.sin(angle) * 48, -305, 305);
      const spawnZ = THREE.MathUtils.clamp(this.pos.z + Math.cos(angle) * 48, -305, 305);
      const pos = new THREE.Vector3(spawnX, 0, spawnZ);
      rig.root.position.copy(pos);
      rig.root.rotation.y = this.rotY;
      this.scene.add(rig.root);
      this.policeRigs.push({ rig, pos, rotY: this.rotY, speedMs: 25 + i * 3 });
    }
    this.policeChaseActive = true;
    this.onEventToast('POLICE CHASE ON! Rajya Rakshak PCR Jeeps closing in!');
  }

  public switchCamera(targetMode?: CameraMode) {
    const order: CameraMode[] = ['third_person', 'driver', 'dashboard', 'front', 'rear', 'top', 'cinematic', 'drone'];
    if (targetMode) {
      this.cameraMode = targetMode;
    } else {
      this.cameraMode = order[(order.indexOf(this.cameraMode) + 1) % order.length];
    }
    this.camOrbitYaw = 0;
    this.camOrbitPitch = 0;
    const labels: Record<CameraMode, string> = {
      third_person: 'Third-Person Chase View',
      driver: 'First-Person Driver View',
      dashboard: 'Dashboard Instrument View',
      front: 'Front Bumper View',
      rear: 'Rear Hitch & Trolley View',
      top: 'Top-Down Aerial View',
      cinematic: 'Cinematic Orbit View',
      drone: 'Drone Free-Follow Aerial View',
    };
    this.onEventToast(labels[this.cameraMode]);
  }

  public adjustCameraOrbit(deltaYaw: number, deltaPitch: number, deltaZoom = 0) {
    const sens = this.saveState.controlSettings?.cameraSensitivity ?? 1;
    this.camOrbitYaw = THREE.MathUtils.clamp(this.camOrbitYaw + deltaYaw * sens, -Math.PI, Math.PI);
    this.camOrbitPitch = THREE.MathUtils.clamp(this.camOrbitPitch + deltaPitch * sens, -0.45, 0.85);
    if (deltaZoom !== 0) {
      this.camZoom = THREE.MathUtils.clamp(this.camZoom + deltaZoom, 0.55, 2.1);
    }
  }

  public setTransmissionMode(mode: TransmissionMode) {
    this.transMode = mode;
    if (mode === 'P') {
      this.handbrakeOn = true;
    } else if (mode === 'D' || mode === 'R') {
      if (this.gear < 1) this.gear = 1;
    }
  }

  public toggleManualTransmission() {
    this.manualTransmission = !this.manualTransmission;
    this.onEventToast(this.manualTransmission ? 'Manual Transmission ON' : 'Automatic Transmission ON');
  }

  public shiftGear(delta: number) {
    this.gear = Math.max(1, Math.min(5, this.gear + delta));
    if (this.transMode === 'P' || this.transMode === 'N') {
      this.transMode = 'D';
    }
  }

  public toggleEngine() {
    this.engineOn = !this.engineOn;
    if (!this.engineOn) {
      this.audio.updateEngine(0, false, false);
    }
    this.onEventToast(this.engineOn ? 'Engine Started' : 'Engine Stopped');
  }

  public toggleHandbrake() {
    this.handbrakeOn = !this.handbrakeOn;
    if (this.handbrakeOn) {
      this.speedMs = 0;
    }
    this.onEventToast(this.handbrakeOn ? 'Handbrake ENGAGED (Parked)' : 'Handbrake RELEASED');
  }

  public toggleHeadlights() {
    const order: HeadlightMode[] = ['off', 'parking', 'low', 'high'];
    this.headlightMode = order[(order.indexOf(this.headlightMode) + 1) % order.length];
    this.applyHeadlightVisuals();
    const names: Record<HeadlightMode, string> = {
      off: 'Lights OFF',
      parking: 'Parking Lights ON',
      low: 'Low Beam Headlights ON',
      high: 'High Beam Headlights ON',
    };
    this.onEventToast(names[this.headlightMode]);
  }

  public setHeadlightMode(mode: HeadlightMode) {
    this.headlightMode = mode;
    this.applyHeadlightVisuals();
  }

  public toggleWorkLights() {
    this.workLightsOn = !this.workLightsOn;
    for (const m of this.activeRig.workLightMats) {
      m.emissiveIntensity = this.workLightsOn ? 2.4 : 0.2;
    }
    this.onEventToast(this.workLightsOn ? 'Roof LED Work-Lights ON' : 'Roof LED Work-Lights OFF');
  }

  public toggleLeftIndicator() {
    this.hazardLights = false;
    this.leftIndicator = !this.leftIndicator;
    if (this.leftIndicator) this.rightIndicator = false;
  }

  public toggleRightIndicator() {
    this.hazardLights = false;
    this.rightIndicator = !this.rightIndicator;
    if (this.rightIndicator) this.leftIndicator = false;
  }

  public toggleHazardLights() {
    this.hazardLights = !this.hazardLights;
    if (this.hazardLights) {
      this.leftIndicator = false;
      this.rightIndicator = false;
    }
  }

  public toggleInteriorLight() {
    this.interiorLightOn = !this.interiorLightOn;
    this.activeRig.interiorLight.intensity = this.interiorLightOn ? 2.2 : 0;
  }

  public toggleDoors() {
    this.doorsOpen = !this.doorsOpen;
    this.onEventToast(this.doorsOpen ? 'Doors Opened' : 'Doors Closed');
  }

  public toggleWindows() {
    this.windowsDown = !this.windowsDown;
    this.onEventToast(this.windowsDown ? 'Windows Rolled Down' : 'Windows Closed');
  }

  public togglePto() {
    this.ptoActive = !this.ptoActive;
    this.onEventToast(this.ptoActive ? 'Tractor PTO Shaft ENGAGED' : 'Tractor PTO OFF');
  }

  public toggleRotavator() {
    this.rotavatorOn = !this.rotavatorOn;
    if (this.rotavatorOn) this.ptoActive = true;
    this.onEventToast(this.rotavatorOn ? 'Rotavator Tilling ON' : 'Rotavator OFF');
  }

  public toggleRotor() {
    this.rotorActive = !this.rotorActive;
    this.onEventToast(this.rotorActive ? 'Helicopter Main Rotor Spooling Up' : 'Helicopter Rotor Cut');
  }

  public heliTakeOff() {
    this.engineOn = true;
    this.rotorActive = true;
    this.handbrakeOn = false;
    this.pos.y = Math.max(this.pos.y, 1.5);
    this.verticalVel = 9.5;
    this.onEventToast('Helicopter Taking Off!');
  }

  public heliLand() {
    this.verticalVel = -7.5;
    this.onEventToast('Helicopter Landing Descent...');
  }

  public resetVehicle() {
    this.speedMs = 0;
    this.verticalVel = 0;
    this.pos.y = 0;
    this.activeRig.chassisGroup.rotation.set(0, 0, 0);
    this.handbrakeOn = false;
    this.onEventToast('Vehicle Reset Upright');
  }

  public applyControlSettings(settings: ControlSettings) {
    this.saveState.controlSettings = { ...settings };
    this.saveState.useSteeringWheel = settings.steerMode === 'wheel';
  }

  public toggleImplement() {
    this.implementLowered = !this.implementLowered;
    this.activeRig.attachmentAnchor.position.y = this.implementLowered ? -0.14 : 0;
  }

  public toggleTrolleyTip() {
    if (!this.activeRig.trolleyBedPivot) {
      this.onEventToast('Attach Hydraulic Trolley first to tip cargo bed.');
      return;
    }
    this.trolleyTipped = !this.trolleyTipped;
    this.onEventToast(this.trolleyTipped ? 'Hydraulic Trolley Lifting Up!' : 'Hydraulic Trolley Lowered');
  }

  public toggleFlyingMode() {
    this.flyingMode = !this.flyingMode;
    if (this.activeRig.flyThrusterGroup) {
      this.activeRig.flyThrusterGroup.visible = this.flyingMode;
    }
    if (this.flyingMode) {
      this.verticalVel = 4.5;
      if (this.pos.y < 1) this.pos.y = 1.2;
      this.onEventToast('FLYING TRACTOR MODE ON! Use Climb / Descend to fly!');
    } else {
      this.onEventToast('Flying Mode OFF — Smooth landing engaged.');
    }
  }

  public toggleTorsionMode() {
    this.torsionMode = !this.torsionMode;
    this.onEventToast(
      this.torsionMode
        ? 'TOCHAN / TORSION BOOST ON! Front-lift wheelie & heavy pull torque active.'
        : 'Tochan / Torsion Mode OFF',
    );
  }

  public toggleDiffLock() {
    this.diffLock = !this.diffLock;
    this.onEventToast(this.diffLock ? '4x4 Diff Lock ENGAGED' : '4x4 Diff Lock OPEN');
  }

  public cycleSuspensionLift() {
    const order: SuspensionLift[] = ['normal', 'high', 'low'];
    this.suspensionLift = order[(order.indexOf(this.suspensionLift) + 1) % order.length];
    this.onEventToast(`Hydraulic Suspension: ${this.suspensionLift.toUpperCase()}`);
  }

  public setMissionWaypoint(coords: [number, number, number] | null) {
    this.activeMissionTarget = coords ? new THREE.Vector3(coords[0], coords[1], coords[2]) : null;
  }

  public switchActiveVehicle(vehicleId: string, updatedSave: PlayerSaveState) {
    this.saveState = structuredClone(updatedSave);
    this.saveState.activeVehicleId = vehicleId;
    this.scene.remove(this.activeRig.root);
    const spec = VEHICLE_CATALOG.find((v) => v.id === vehicleId) ?? VEHICLE_CATALOG[0];
    const custom = this.saveState.customizations[spec.id];
    this.activeRig = buildVehicleModel(spec, custom.paintColor, custom.plateNumber, custom.attachment, {
      frontTireStyle: custom.frontTireStyle,
      rearTireStyle: custom.rearTireStyle,
      bumperStyle: custom.bumperStyle,
      roofStyle: custom.roofStyle,
    });
    if (this.activeRig.flyThrusterGroup) {
      this.activeRig.flyThrusterGroup.visible = this.flyingMode;
    }
    this.pos.y = 0;
    this.activeRig.root.position.copy(this.pos);
    this.activeRig.root.rotation.y = this.rotY;
    this.scene.add(this.activeRig.root);
    this.speedMs = 0;
    this.verticalVel = 0;
    this.gear = 1;
    this.transMode = 'D';
    this.manualTransmission = spec.category === 'tractor' || spec.wheelConfig === 'bike';
    this.trolleyTipped = false;
    this.doorsOpen = false;
    this.windowsDown = false;
    this.applyHeadlightVisuals();
  }

  public updateVehicleMods(patch: Partial<VehicleCustomization>) {
    const id = this.saveState.activeVehicleId;
    const spec = VEHICLE_CATALOG.find((v) => v.id === id) ?? VEHICLE_CATALOG[0];
    const custom = this.saveState.customizations[id];
    Object.assign(custom, patch);

    this.scene.remove(this.activeRig.root);
    this.activeRig = buildVehicleModel(spec, custom.paintColor, custom.plateNumber, custom.attachment, {
      frontTireStyle: custom.frontTireStyle,
      rearTireStyle: custom.rearTireStyle,
      bumperStyle: custom.bumperStyle,
      roofStyle: custom.roofStyle,
    });
    if (this.activeRig.flyThrusterGroup) {
      this.activeRig.flyThrusterGroup.visible = this.flyingMode;
    }
    this.activeRig.root.position.copy(this.pos);
    this.activeRig.root.rotation.y = this.rotY;
    this.scene.add(this.activeRig.root);
    this.applyHeadlightVisuals();
    this.onSaveMutated(this.saveState);
  }

  public equipAttachment(type: TractorAttachmentType) {
    const specId = this.saveState.activeVehicleId;
    const spec = VEHICLE_CATALOG.find((v) => v.id === specId);
    if (!spec?.supportsAttachments) {
      this.onEventToast('Attachments can only be hitched to Indian Tractors.');
      return;
    }
    this.saveState.customizations[specId].attachment = type;
    this.trolleyTipped = false;
    while (this.activeRig.attachmentAnchor.children.length > 0) {
      this.activeRig.attachmentAnchor.remove(this.activeRig.attachmentAnchor.children[0]);
    }
    this.activeRig.trolleyBedPivot = undefined;
    this.activeRig.rotavatorDrum = undefined;
    if (type !== 'none') {
      const builtAtt = buildTractorAttachmentMesh(type);
      this.activeRig.attachmentAnchor.add(builtAtt.group);
      this.activeRig.trolleyBedPivot = builtAtt.trolleyBedPivot;
      this.activeRig.rotavatorDrum = builtAtt.rotavatorDrum;
    }
    const label = TRACTOR_ATTACHMENTS.find((a) => a.id === type)?.name ?? type;
    this.onEventToast(`Hitched: ${label}`);
    this.onSaveMutated(this.saveState);
  }

  public toggleEnterExit() {
    this.audio.init();
    if (this.isDriving) {
      if (this.pos.y > 2) {
        this.onEventToast('Land your Flying Tractor near the ground before exiting!');
        return;
      }
      this.isDriving = false;
      this.speedMs = 0;
      this.farmerMesh.position.set(this.pos.x - 2.3, 0, this.pos.z);
      this.farmerMesh.visible = true;
      this.onEventToast('Exited vehicle. Walk with WASD or press E near any vehicle.');
    } else {
      const fPos = this.farmerMesh.position;
      const distActive = Math.hypot(fPos.x - this.pos.x, fPos.z - this.pos.z);
      if (distActive < 5.5) {
        this.isDriving = true;
        this.farmerMesh.visible = false;
        this.onEventToast('Entered vehicle.');
        return;
      }
      for (const pv of this.parkedVehicles) {
        if (Math.hypot(fPos.x - pv.x, fPos.z - pv.z) < 5.5) {
          if (!this.saveState.ownedVehicleIds.includes(pv.specId)) {
            this.onEventToast('Purchase this vehicle in Vehicle Shop first!');
            return;
          }
          this.pos.set(pv.x, 0, pv.z);
          this.rotY = pv.rotY;
          this.isDriving = true;
          this.farmerMesh.visible = false;
          this.switchActiveVehicle(pv.specId, this.saveState);
          this.onEventToast(`Entered ${VEHICLE_CATALOG.find((v) => v.id === pv.specId)?.name}`);
          return;
        }
      }
    }
  }

  public performFarmingAction(selectedCrop: CropType = 'wheat') {
    const plot = this.findNearestPlot();
    if (!plot) {
      if (this.isNearMandi() && this.trolleyCargoKg > 0 && this.trolleyCargoCrop !== 'none') {
        const cropMeta = CROP_INFO[this.trolleyCargoCrop];
        const payout = Math.round(this.trolleyCargoKg * cropMeta.pricePerKg);
        this.saveState.walletINR += payout;
        this.onEventToast(`Sold ${this.trolleyCargoKg} kg ${cropMeta.name} at Mandi for ₹${payout.toLocaleString()}!`);
        this.trolleyCargoKg = 0;
        this.trolleyCargoCrop = 'none';
        this.audio.playChime('cash');
        this.onSaveMutated(this.saveState);
        return;
      }
      this.onEventToast('Drive onto a farm plot (or Mandi to sell cargo).');
      return;
    }

    const spec = VEHICLE_CATALOG.find((v) => v.id === this.saveState.activeVehicleId)!;
    const att = this.saveState.customizations[spec.id].attachment;
    const effectiveSeed = selectedCrop === 'none' ? 'wheat' : selectedCrop;
    const cropInfo = CROP_INFO[effectiveSeed];
    const currentPlotCropInfo = plot.crop !== 'none' ? CROP_INFO[plot.crop] : cropInfo;

    const result = evaluateFarmStep({
      stage: plot.stage,
      currentCrop: plot.crop,
      currentProgress: plot.progress,
      currentMoisture: plot.moisture,
      selectedSeed: effectiveSeed,
      seedCost: cropInfo.seedCost,
      cropPricePerKg: currentPlotCropInfo.pricePerKg,
      cropYieldKg: currentPlotCropInfo.yieldKg,
      cropDisplayName: plot.stage === 'harvest_ready' ? currentPlotCropInfo.name : cropInfo.name,
      vehicleCategory: spec.category,
      attachment: att,
      walletINR: this.saveState.walletINR,
    });

    if (!result.ok) {
      this.onEventToast(result.message);
      return;
    }

    plot.stage = result.nextStage;
    plot.crop = result.nextCrop;
    plot.progress = result.nextProgress;
    plot.moisture = result.nextMoisture;
    this.saveState.walletINR += result.walletDelta;
    if (result.trolleyAddedKg > 0) {
      this.trolleyCargoCrop = result.trolleyCrop;
      this.trolleyCargoKg += result.trolleyAddedKg;
    }
    if (result.walletDelta > 0) {
      this.audio.playChime('cash');
    }

    this.onEventToast(`${plot.name}: ${result.message}`);
    const vis = this.worldRefs.farmPlotMeshes.get(plot.id);
    if (vis) syncFarmPlotVisuals(plot, vis);
    this.onSaveMutated(this.saveState);
  }

  public refuelAndRepairAtStation() {
    const id = this.saveState.activeVehicleId;
    const custom = this.saveState.customizations[id];
    const cost = computeFuelAndRepairCost(custom.fuel, custom.health, custom.gasLevel);
    if (cost <= 0) {
      this.onEventToast('Vehicle is already at 100% fuel, gas, and health.');
      return;
    }
    if (this.saveState.walletINR < cost) {
      this.onEventToast(`Need ₹${cost.toLocaleString()} to refuel & repair.`);
      return;
    }
    this.saveState.walletINR -= cost;
    custom.fuel = 100;
    custom.gasLevel = 100;
    custom.health = 100;
    this.audio.playChime('cash');
    this.onEventToast(`Refueled Diesel, NOS Gas & Repaired for ₹${cost.toLocaleString()}.`);
    this.onSaveMutated(this.saveState);
  }

  public syncRemotePlayers(peers: RemotePeerState[]) {
    const activeIds = new Set(peers.map((p) => p.id));
    for (const [id, entry] of this.remoteRigs.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(entry.rig.root);
        this.remoteRigs.delete(id);
      }
    }

    for (const p of peers) {
      let existing = this.remoteRigs.get(p.id);
      if (!existing) {
        const spec = VEHICLE_CATALOG.find((v) => v.id === p.vehicleId) ?? VEHICLE_CATALOG[0];
        const rig = buildVehicleModel(spec, p.paintColor, p.plateNumber);
        rig.root.position.set(p.x, p.y, p.z);
        rig.root.rotation.y = p.rotY;
        this.scene.add(rig.root);
        existing = {
          rig,
          targetPos: new THREE.Vector3(p.x, p.y, p.z),
          targetRotY: p.rotY,
        };
        this.remoteRigs.set(p.id, existing);
      } else {
        existing.targetPos.set(p.x, p.y, p.z);
        existing.targetRotY = p.rotY;
      }
    }
  }

  public teleportToZone(zoneId: MapZoneId) {
    const z = MAP_ZONES.find((m) => m.id === zoneId);
    if (!z) return;
    this.pos.set(z.coords[0], 0, z.coords[2]);
    this.speedMs = 0;
    this.activeRig.root.position.copy(this.pos);
    this.snapCameraImmediate();
    this.onEventToast(`Arrived at ${z.name}`);
  }

  private applyHeadlightVisuals() {
    const isLow = this.headlightMode === 'low';
    const isHigh = this.headlightMode === 'high';
    const isParking = this.headlightMode === 'parking';

    const emissive = isHigh ? 3.2 : isLow ? 2.2 : isParking ? 0.9 : 0.25;
    for (const m of this.activeRig.headlightMats) m.emissiveIntensity = emissive;
    for (const pm of this.activeRig.parkingLightMats) pm.emissiveIntensity = this.headlightMode !== 'off' ? 1.9 : 0;

    this.activeRig.headlightSpot.intensity = isHigh ? 10.5 : isLow ? 6.0 : 0;
    this.activeRig.headlightSpot.distance = isHigh ? 115 : 70;
    this.activeRig.interiorLight.intensity = this.interiorLightOn ? 2.2 : 0;
  }

  private findNearestPlot(): FarmPlotSave | null {
    const px = this.isDriving ? this.pos.x : this.farmerMesh.position.x;
    const pz = this.isDriving ? this.pos.z : this.farmerMesh.position.z;
    for (const plot of this.saveState.farmPlots) {
      if (Math.abs(px - plot.x) <= plot.width / 2 + 2 && Math.abs(pz - plot.z) <= plot.depth / 2 + 2) {
        return plot;
      }
    }
    return null;
  }

  private isNearFuelStation(): boolean {
    return this.worldRefs.fuelStations.some(
      (f) => Math.hypot(this.pos.x - f.x, this.pos.z - f.z) <= f.radius,
    );
  }

  private isNearMandi(): boolean {
    const m = this.worldRefs.mandiSellZone;
    return Math.hypot(this.pos.x - m.x, this.pos.z - m.z) <= m.radius;
  }

  private handleResize = () => {
    if (!this.container) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    this.audio.init();
    const code = e.code;
    this.keys.add(code);
    if (code === 'KeyH') this.touchInputs.horn = true;
    if (code === 'KeyL') this.toggleHeadlights();
    if (code === 'KeyC') this.switchCamera();
    if (code === 'KeyE') this.toggleEnterExit();
    if (code === 'KeyF') this.performFarmingAction('wheat');
    if (code === 'KeyV') this.toggleFlyingMode();
    if (code === 'KeyT') this.toggleTorsionMode();
    if (code === 'KeyM') this.toggleDjBeat();
    if (code === 'KeyQ') this.shiftGear(1);
    if (code === 'KeyZ') this.shiftGear(-1);
    if (code === 'BracketLeft') this.touchInputs.leftBrake = true;
    if (code === 'BracketRight') this.touchInputs.rightBrake = true;
    if (code === 'KeyN') this.touchInputs.gasBoost = true;
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
    if (e.code === 'KeyH') this.touchInputs.horn = false;
    if (e.code === 'BracketLeft') this.touchInputs.leftBrake = false;
    if (e.code === 'BracketRight') this.touchInputs.rightBrake = false;
    if (e.code === 'KeyN') this.touchInputs.gasBoost = false;
  };

  private clearAllActiveInputs() {
    this.keys.clear();
    this.touchInputs.throttle = 0;
    this.touchInputs.brakePedal = 0;
    this.touchInputs.steer = 0;
    this.touchInputs.leftBrake = false;
    this.touchInputs.rightBrake = false;
    this.touchInputs.frontBrake = false;
    this.touchInputs.rearBrake = false;
    this.touchInputs.clutch = false;
    this.touchInputs.gasBoost = false;
    this.touchInputs.horn = false;
    this.touchInputs.flyVertical = 0;
    this.audio.setHorn(false);
  }

  private handleWindowBlur = () => {
    this.clearAllActiveInputs();
  };

  private handleVisibilityChange = () => {
    if (document.hidden) {
      this.clearAllActiveInputs();
    }
  };

  private loop = () => {
    if (this.destroyed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    const minFrameTime = this.targetFPS === 30 ? 1 / 30 : this.targetFPS === 60 ? 1 / 60 : 0;

    if (!this.isSoftwareGl && minFrameTime > 0 && rawDt < minFrameTime) {
      this.frameId = requestAnimationFrame(this.loop);
      return;
    }

    this.lastTime = now;
    const dt = Math.min(rawDt, 0.06);
    if (dt > 0.001) {
      this.fpsCounter = Math.round(this.fpsCounter * 0.9 + (1 / dt) * 0.1);
    }

    if (!this.paused) {
      this.stepSimulation(dt, now * 0.001);
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.loop);
    } else {
      this.frameId = requestAnimationFrame(this.loop);
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.destroyed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private stepSimulation(dt: number, elapsedSec: number) {
    const spec = VEHICLE_CATALOG.find((v) => v.id === this.saveState.activeVehicleId) ?? VEHICLE_CATALOG[0];
    const custom = this.saveState.customizations[spec.id];

    const ctrl = this.saveState.controlSettings ?? {
      steeringSensitivity: 1,
      acceleratorSensitivity: 1,
      brakeSensitivity: 1,
      cameraSensitivity: 1,
      steerMode: 'wheel',
      handedness: 'right',
      buttonScale: 1,
    };

    const kbFwd = this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0;
    const kbBrk = this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0;
    const kbSteer = (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) - (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0);

    const rawAccel = this.touchInputs.throttle > 0.02 ? this.touchInputs.throttle : kbFwd;
    const accel = Math.min(1, rawAccel * ctrl.acceleratorSensitivity);

    const rawBrakePedal = Math.max(
      this.touchInputs.brakePedal,
      this.touchInputs.throttle < -0.02 ? Math.abs(this.touchInputs.throttle) : 0,
      kbBrk,
    );
    const bikeBrake = this.touchInputs.frontBrake || this.touchInputs.rearBrake ? 0.9 : 0;
    const brakeAmount = Math.min(1, Math.max(rawBrakePedal, bikeBrake) * ctrl.brakeSensitivity);
    this.brakePressure = THREE.MathUtils.damp(this.brakePressure, brakeAmount, 14, dt);

    const rawSteerInput = Math.abs(this.touchInputs.steer) > 0.015 ? -this.touchInputs.steer : kbSteer;
    const scaledSteer = THREE.MathUtils.clamp(rawSteerInput * ctrl.steeringSensitivity, -1, 1);
    const steer = Math.sign(scaledSteer) * Math.pow(Math.abs(scaledSteer), 1.18);

    const handbrake = this.handbrakeOn || this.touchInputs.handbrake || this.keys.has('Space') || this.transMode === 'P';
    const leftBrake = this.touchInputs.leftBrake || this.keys.has('BracketLeft');
    const rightBrake = this.touchInputs.rightBrake || this.keys.has('BracketRight');
    const bothRearBrakes = leftBrake && rightBrake;

    const gasRequested = this.touchInputs.gasBoost || this.keys.has('KeyN') || (!this.flyingMode && this.keys.has('ShiftLeft'));
    const gasBoostActive = this.isDriving && this.engineOn && gasRequested && custom.gasLevel > 0.5 && custom.fuel > 0;

    const kbFlyV = (this.keys.has('KeyR') ? 1 : 0) - (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 1 : 0);
    const flyVertical = Math.abs(this.touchInputs.flyVertical) > 0.05 ? this.touchInputs.flyVertical : kbFlyV;

    const inMud =
      this.pos.y < 0.8 &&
      this.worldRefs.mudZones.some((m) => Math.hypot(this.pos.x - m.x, this.pos.z - m.z) <= m.radius);

    const isHeli = spec.wheelConfig === 'heli';

    if (this.isDriving) {
      const clutchFree = this.touchInputs.clutch;
      const canDrive =
        this.engineOn &&
        custom.fuel > 0 &&
        custom.health > 0 &&
        !handbrake &&
        !clutchFree &&
        (this.transMode === 'D' || this.transMode === 'R');

      const upgradeBoost = 1 + (custom.engineLevel - 1) * 0.22;
      const torsionMult = this.torsionMode ? 1.4 : 1.0;
      const gasPowerMult = gasBoostActive ? 1.65 : 1.0;
      const gasSpeedMult = gasBoostActive ? 1.45 : 1.0;
      const diffMult = this.diffLock ? 1.2 : 0.85;
      const flyMult = this.flyingMode ? 1.9 : 1.0;

      // Engine Temperature & Battery Voltage realism
      const targetTemp = this.engineOn ? 78 + accel * 11 + (gasBoostActive ? 8 : 0) : 34;
      this.engineTempC = THREE.MathUtils.damp(this.engineTempC, targetTemp, 0.35, dt);
      this.batteryVolts = this.engineOn ? 14.1 : 12.6;

      if (gasBoostActive) {
        custom.gasLevel = Math.max(0, custom.gasLevel - dt * 11);
      } else {
        custom.gasLevel = Math.min(100, custom.gasLevel + dt * 3.2);
      }
      if (this.activeRig.gasFlameMesh) {
        this.activeRig.gasFlameMesh.visible = gasBoostActive;
        if (gasBoostActive) {
          const pulse = 0.85 + Math.sin(elapsedSec * 36) * 0.3;
          this.activeRig.gasFlameMesh.scale.set(pulse, 0.9 + Math.random() * 0.45, pulse);
        }
      }

      // Automatic gear shifting when in D & auto mode
      if (!this.manualTransmission && this.transMode === 'D' && !isHeli) {
        const kmh = Math.abs(this.speedMs) * 3.6;
        const maxK = spec.topSpeedKmh * upgradeBoost;
        this.gear = computeAutoGear(kmh, maxK);
      }

      const gearFactor = this.manualTransmission ? 0.48 + this.gear * 0.13 : 1.0;
      const maxSpeedMs =
        (spec.topSpeedKmh / 3.6) *
        upgradeBoost *
        gasSpeedMult *
        flyMult *
        gearFactor *
        (inMud ? (spec.category === 'tractor' ? 0.72 * diffMult : 0.42) : 1);
      const accelRate = (spec.torque / spec.massKg) * 10.6 * upgradeBoost * torsionMult * gasPowerMult;

      if (isHeli) {
        // Helicopter Rotor Spooling & Flight
        const targetRotor = this.engineOn && this.rotorActive ? 1 : 0;
        this.rotorRpm = THREE.MathUtils.damp(this.rotorRpm, targetRotor, 1.8, dt);
        if (this.activeRig.mainRotor) {
          this.activeRig.mainRotor.rotation.y += dt * 26 * this.rotorRpm;
        }
        if (this.activeRig.tailRotor) {
          this.activeRig.tailRotor.rotation.x += dt * 32 * this.rotorRpm;
        }
        if (this.rotorRpm > 0.55) {
          if (canDrive && accel > 0.02) {
            const dir = this.transMode === 'R' ? -1 : 1;
            this.speedMs += dir * accel * 22 * dt;
          }
          this.verticalVel = THREE.MathUtils.damp(this.verticalVel, flyVertical * 18, 4.5, dt);
          this.pos.y = THREE.MathUtils.clamp(this.pos.y + this.verticalVel * dt, 0, 180);
        } else if (this.pos.y > 0) {
          this.verticalVel -= 14 * dt;
          this.pos.y = Math.max(0, this.pos.y + this.verticalVel * dt);
        }
        if (brakeAmount > 0.05) {
          this.speedMs = THREE.MathUtils.damp(this.speedMs, 0, 5.0 * brakeAmount, dt);
        } else {
          this.speedMs = THREE.MathUtils.damp(this.speedMs, 0, 0.55, dt);
        }
      } else {
        if (canDrive && accel > 0.02) {
          const dir = this.transMode === 'R' ? -1 : 1;
          this.speedMs += dir * accel * accelRate * dt;
        }

        if (handbrake || bothRearBrakes) {
          this.speedMs = THREE.MathUtils.damp(this.speedMs, 0, 9.5, dt);
        } else if (brakeAmount > 0.05) {
          if (Math.abs(this.speedMs) > 0.25) {
            this.speedMs = THREE.MathUtils.damp(this.speedMs, 0, 10.5 * brakeAmount, dt);
          } else {
            this.speedMs = 0;
          }
        } else if ((leftBrake || rightBrake) && !this.flyingMode) {
          this.speedMs = THREE.MathUtils.damp(this.speedMs, 0, 1.5, dt);
        } else {
          this.speedMs = THREE.MathUtils.damp(this.speedMs, 0, this.flyingMode ? 0.45 : inMud ? 2.1 : 0.85, dt);
        }
      }

      this.speedMs = THREE.MathUtils.clamp(this.speedMs, -maxSpeedMs * 0.48, maxSpeedMs);

      // Smooth Steering Response tailored per vehicle category
      const categorySteerDamp =
        spec.wheelConfig === 'bike'
          ? 15
          : spec.wheelConfig === 'heavy'
            ? 9.5
            : spec.wheelConfig === 'tractor'
              ? 12.5
              : 14.0;
      const steerDamping = Math.abs(steer) > 0.02 ? categorySteerDamp : 8.5;
      this.steeringVisual = THREE.MathUtils.damp(this.steeringVisual, steer, steerDamping, dt);

      if (this.flyingMode || (isHeli && this.rotorRpm > 0.55) || Math.abs(this.speedMs) > 0.08) {
        const speedNorm = THREE.MathUtils.clamp(Math.abs(this.speedMs) / 6.5, 0.28, 1);
        const dirSign = this.speedMs >= -0.05 ? 1 : -1;
        const speedStabilizer = THREE.MathUtils.lerp(1.0, 0.56, Math.abs(this.speedMs) / Math.max(12, maxSpeedMs));
        const baseTurnRate =
          spec.wheelConfig === 'bike' || spec.wheelConfig === 'auto'
            ? 2.25
            : spec.wheelConfig === 'heavy'
              ? 1.35
              : isHeli
                ? 1.85
                : 1.72;
        const flyTurn = this.flyingMode || isHeli ? 1.35 : speedNorm * dirSign;
        this.rotY += this.steeringVisual * baseTurnRate * speedStabilizer * flyTurn * dt;
      }

      // Separate Left Rear Brake & Right Rear Brake sharp pivot torque
      if (!this.flyingMode && !isHeli && !bothRearBrakes && (leftBrake || rightBrake)) {
        const moveFactor = Math.max(0.35, Math.min(1.15, Math.abs(this.speedMs) / 5 + accel * 0.6));
        const dirSign = this.speedMs >= -0.2 ? 1 : -1;
        if (leftBrake) this.rotY += 2.25 * moveFactor * dirSign * dt;
        if (rightBrake) this.rotY -= 2.25 * moveFactor * dirSign * dt;
      }

      // Flying Tractor Altitude Physics
      if (this.flyingMode && !isHeli) {
        this.verticalVel = THREE.MathUtils.damp(this.verticalVel, flyVertical * 18, 5, dt);
        this.pos.y = THREE.MathUtils.clamp(this.pos.y + this.verticalVel * dt, 0.6, 145);
        for (const tm of this.activeRig.flyThrusterMats) {
          tm.emissiveIntensity = 1.6 + Math.sin(elapsedSec * 12) * 0.6 + Math.abs(flyVertical) * 1.2;
        }
      } else if (!isHeli && this.pos.y > 0.01) {
        this.verticalVel -= 14 * dt;
        this.pos.y = Math.max(0, this.pos.y + this.verticalVel * dt);
        if (this.pos.y <= 0.01) {
          this.pos.y = 0;
          this.verticalVel = 0;
        }
      }

      // Move & Collision check (or Active Tochan Tug-of-War Physics)
      if (this.tochanDuel && this.tochanRig) {
        if (this.tochanDuel.outcome === 'ongoing') {
          this.tochanDuel = stepTochanDuel(this.tochanDuel, {
            playerHp: spec.horsepower,
            playerEngineLevel: custom.engineLevel,
            playerThrottle: canDrive ? accel : 0,
            torsionMode: this.torsionMode,
            gasBoostActive,
            diffLock: this.diffLock,
            heavyRearTires: custom.rearTireStyle !== 'standard',
            dt,
          });
          if (this.tochanDuel.outcome === 'won') {
            this.saveState.walletINR += this.tochanDuel.rewardINR;
            this.audio.playChime('win');
            this.onEventToast(
              `TOCHAN VICTORY! Pulled ${this.tochanDuel.opponentName}! +₹${this.tochanDuel.rewardINR.toLocaleString('en-IN')}`,
            );
            this.onSaveMutated(this.saveState);
          } else if (this.tochanDuel.outcome === 'lost') {
            this.audio.playChime('lose');
            this.onEventToast(`Tochan Lost to ${this.tochanDuel.opponentName}! Upgrade Engine or use Turbo/4x4.`);
          }
        }

        const shiftMeters = this.tochanDuel.pullProgress * 8.5;
        const fwdX = Math.sin(this.rotY);
        const fwdZ = Math.cos(this.rotY);
        this.pos.x = this.tochanAnchorPos.x + fwdX * shiftMeters;
        this.pos.z = this.tochanAnchorPos.z + fwdZ * shiftMeters;
        this.speedMs = canDrive ? (accel * 4.2 + this.tochanDuel.pullProgress * 2.5) : 0;

        this.tochanRig.root.position.set(
          this.pos.x - fwdX * 10.2,
          0,
          this.pos.z - fwdZ * 10.2,
        );
        this.tochanRig.root.rotation.y = this.rotY + Math.PI;
        this.tochanRig.chassisGroup.rotation.x = -0.11 * this.tochanDuel.tension;
        for (const rw of this.tochanRig.rearWheelGroups) {
          rw.children[0].rotation.x += dt * 4.5;
        }
        for (const fw of this.tochanRig.frontWheelGroups) {
          fw.children[0].rotation.x += dt * 4.5;
        }

        if (this.tochanChainMesh) {
          const pHitch = new THREE.Vector3(this.pos.x - fwdX * 2.2, 0.72, this.pos.z - fwdZ * 2.2);
          const oHitch = new THREE.Vector3(
            this.tochanRig.root.position.x + fwdX * 2.2,
            0.72,
            this.tochanRig.root.position.z + fwdZ * 2.2,
          );
          const chainLen = Math.max(0.5, pHitch.distanceTo(oHitch));
          this.tochanChainMesh.position.copy(pHitch).lerp(oHitch, 0.5);
          this.tochanChainMesh.scale.set(1, 1, chainLen);
          this.tochanChainMesh.lookAt(oHitch);
        }
      } else {
        const nextX = THREE.MathUtils.clamp(this.pos.x + Math.sin(this.rotY) * this.speedMs * dt, -315, 315);
        const nextZ = THREE.MathUtils.clamp(this.pos.z + Math.cos(this.rotY) * this.speedMs * dt, -315, 315);

        let collided = false;
        if (this.pos.y < 14) {
          for (const box of this.worldRefs.colliders) {
            if (nextX > box.minX - 1.3 && nextX < box.maxX + 1.3 && nextZ > box.minZ - 1.3 && nextZ < box.maxZ + 1.3) {
              collided = true;
              break;
            }
          }
        }

        if (collided) {
          if (Math.abs(this.speedMs) > 5.5) {
            const dmg = Math.min(18, Math.abs(this.speedMs) * 0.9);
            custom.health = Math.max(0, custom.health - dmg);
            this.audio.playChime('impact');
            this.onEventToast(`Collision! Health ${Math.round(custom.health)}%`);
          }
          this.speedMs = -this.speedMs * 0.3;
        } else {
          this.pos.x = nextX;
          this.pos.z = nextZ;
        }
      }

      if (this.engineOn && (accel > 0.1 || Math.abs(this.speedMs) > 0.5 || this.flyingMode || (isHeli && this.rotorRpm > 0.3))) {
        custom.fuel = Math.max(0, custom.fuel - dt * (0.03 + accel * 0.07));
      }

      // Sync vehicle root + Tochan wheelie pitch + Hydraulic Suspension + Banking Roll
      this.activeRig.root.position.copy(this.pos);
      this.activeRig.root.rotation.y = this.rotY;

      const suspOffset = this.suspensionLift === 'high' ? 0.22 : this.suspensionLift === 'low' ? -0.11 : 0;
      this.activeRig.chassisGroup.position.y = THREE.MathUtils.damp(
        this.activeRig.chassisGroup.position.y,
        suspOffset + (this.torsionMode && accel > 0.1 ? 0.14 : 0),
        8,
        dt,
      );

      const targetPitch =
        (this.torsionMode || Boolean(this.tochanDuel)) && accel > 0.1 && !this.flyingMode
          ? -0.16 * accel
          : this.flyingMode || (isHeli && this.pos.y > 0.2)
            ? (this.transMode === 'R' ? -0.12 : 0.12) * accel - flyVertical * 0.08
            : brakeAmount > 0.1 && this.speedMs > 1
              ? 0.045 * brakeAmount
              : -accel * 0.025;
      this.activeRig.chassisGroup.rotation.x = THREE.MathUtils.damp(
        this.activeRig.chassisGroup.rotation.x,
        targetPitch,
        6.5,
        dt,
      );

      const bankLimit = this.flyingMode || isHeli ? 0.26 : spec.wheelConfig === 'bike' ? 0.32 : 0.055;
      this.activeRig.chassisGroup.rotation.z = THREE.MathUtils.damp(
        this.activeRig.chassisGroup.rotation.z,
        -this.steeringVisual * Math.min(1, Math.abs(this.speedMs) / 14 + (this.flyingMode || isHeli ? 0.5 : 0)) * bankLimit,
        8,
        dt,
      );

      // Animate Doors & Windows
      if (this.activeRig.doorPivotL && this.activeRig.doorPivotR) {
        const targetDoorAngle = this.doorsOpen ? 0.95 : 0;
        this.activeRig.doorPivotL.rotation.y = THREE.MathUtils.damp(this.activeRig.doorPivotL.rotation.y, -targetDoorAngle, 7, dt);
        this.activeRig.doorPivotR.rotation.y = THREE.MathUtils.damp(this.activeRig.doorPivotR.rotation.y, targetDoorAngle, 7, dt);
      }
      if (this.activeRig.windowGlassL && this.activeRig.windowGlassR) {
        const targetWinY = this.windowsDown ? 0.12 : 0.48;
        this.activeRig.windowGlassL.position.y = THREE.MathUtils.damp(this.activeRig.windowGlassL.position.y, targetWinY, 8, dt);
        this.activeRig.windowGlassR.position.y = THREE.MathUtils.damp(this.activeRig.windowGlassR.position.y, targetWinY, 8, dt);
      }

      // Spin Rotavator Drum when Rotavator / PTO active
      if (this.activeRig.rotavatorDrum && (this.rotavatorOn || this.ptoActive)) {
        this.activeRig.rotavatorDrum.rotation.x += dt * 16;
      }

      // Hydraulic Trolley Dump Tilt
      if (this.activeRig.trolleyBedPivot) {
        const targetTip = this.trolleyTipped ? -0.58 : 0;
        this.activeRig.trolleyBedPivot.rotation.x = THREE.MathUtils.damp(
          this.activeRig.trolleyBedPivot.rotation.x,
          targetTip,
          4.5,
          dt,
        );
      }

      // Real Tire Rolling & Ackermann Front Steer + Individual Rear Wheel Brake Locking
      const frontAngleDelta = (this.speedMs * dt) / Math.max(0.24, this.activeRig.frontWheelRadius);
      const rearAngleDelta = (this.speedMs * dt) / Math.max(0.24, this.activeRig.rearWheelRadius);

      for (let i = 0; i < this.activeRig.frontWheelGroups.length; i++) {
        const fw = this.activeRig.frontWheelGroups[i];
        fw.rotation.y = this.steeringVisual * 0.54;
        if (!this.touchInputs.frontBrake && !handbrake) {
          fw.children[0].rotation.x += frontAngleDelta;
        }
      }
      for (let i = 0; i < this.activeRig.rearWheelGroups.length; i++) {
        const rw = this.activeRig.rearWheelGroups[i];
        const lockedBySplitBrake =
          !this.flyingMode &&
          !handbrake &&
          (((i === 0 && leftBrake) || (i === 1 && rightBrake)) || this.touchInputs.rearBrake);
        if (!lockedBySplitBrake && !handbrake) {
          rw.children[0].rotation.x += rearAngleDelta;
        }
      }
      this.activeRig.steeringWheel.rotation.z = this.steeringVisual * Math.PI * 1.8;

      if (this.activeRig.harvesterReel) {
        this.activeRig.harvesterReel.rotation.x += dt * (2.5 + Math.abs(this.speedMs));
      }
      this.activeRig.damageSmokeColor.opacity = custom.health < 40 ? (1 - custom.health / 40) * 0.65 : 0;

      const rpmNorm = this.engineOn
        ? THREE.MathUtils.clamp(
            0.14 +
              Math.abs(this.speedMs) / Math.max(20, spec.topSpeedKmh) +
              accel * 0.42 +
              (clutchFree ? accel * 0.35 : 0) +
              (gasBoostActive ? 0.25 : 0) +
              (isHeli ? this.rotorRpm * 0.4 : 0),
            0.12,
            1,
          )
        : 0;
      this.audio.updateEngine(rpmNorm, this.engineOn && custom.fuel > 0, spec.category === 'tractor');
      this.audio.setHorn(this.touchInputs.horn);
    } else {
      const walkSpeed = 6.5;
      if (Math.abs(steer) > 0.05) this.farmerMesh.rotation.y += steer * 2.5 * dt;
      if (accel > 0.05 || brakeAmount > 0.05) {
        const walkDir = accel > 0.05 ? accel : -brakeAmount;
        this.farmerMesh.position.x = THREE.MathUtils.clamp(
          this.farmerMesh.position.x + Math.sin(this.farmerMesh.rotation.y) * walkDir * walkSpeed * dt,
          -315,
          315,
        );
        this.farmerMesh.position.z = THREE.MathUtils.clamp(
          this.farmerMesh.position.z + Math.cos(this.farmerMesh.rotation.y) * walkDir * walkSpeed * dt,
          -315,
          315,
        );
      }
      this.audio.updateEngine(0, false, false);
    }

    // Indicators, Hazard, Reverse, Brake Lights & Police Beacons
    const blink = Math.floor(elapsedSec * 3) % 2 === 0 ? 2.2 : 0;
    const leftBlinkOn = (this.leftIndicator || this.hazardLights) ? blink : 0;
    const rightBlinkOn = (this.rightIndicator || this.hazardLights) ? blink : 0;
    this.activeRig.leftIndicatorMats.forEach((m) => (m.emissiveIntensity = leftBlinkOn));
    this.activeRig.rightIndicatorMats.forEach((m) => (m.emissiveIntensity = rightBlinkOn));

    const brakeLightsOn = brakeAmount > 0.08 || handbrake;
    this.activeRig.brakeLightMats.forEach((m) => (m.emissiveIntensity = brakeLightsOn ? 2.4 : 0.25));

    const reverseLightsOn = this.engineOn && this.transMode === 'R';
    this.activeRig.reverseLightMats.forEach((m) => (m.emissiveIntensity = reverseLightsOn ? 2.2 : 0));

    if (this.activeRig.policeBeaconRed && this.activeRig.policeBeaconBlue) {
      const alt = Math.floor(elapsedSec * 6) % 2 === 0;
      this.activeRig.policeBeaconRed.emissiveIntensity = alt ? 2.4 : 0.2;
      this.activeRig.policeBeaconBlue.emissiveIntensity = alt ? 0.2 : 2.4;
    }

    // Crop Growth Tick
    for (const plot of this.saveState.farmPlots) {
      if (plot.stage === 'irrigated' || plot.stage === 'growing') {
        const prevStage = plot.stage;
        plot.progress = Math.min(1, plot.progress + dt * 0.022);
        if (plot.progress >= 0.45 && plot.stage === 'irrigated') plot.stage = 'growing';
        if (plot.progress >= 1) plot.stage = 'harvest_ready';
        if (plot.stage !== prevStage) {
          const vis = this.worldRefs.farmPlotMeshes.get(plot.id);
          if (vis) syncFarmPlotVisuals(plot, vis);
        }
      }
    }

    // Day/Night & Dynamic Lighting
    this.timeOfDayHours += dt * 0.035;
    if (this.timeOfDayHours >= 24) this.timeOfDayHours -= 24;
    const isNight = this.timeOfDayHours < 5.8 || this.timeOfDayHours > 19.2;
    const isSunset = (this.timeOfDayHours >= 17.2 && this.timeOfDayHours <= 19.2) || (this.timeOfDayHours >= 5.5 && this.timeOfDayHours <= 7.2);

    const sunElevation = Math.sin(((this.timeOfDayHours - 6) / 24) * Math.PI * 2);
    this.sunLight.position.set(this.pos.x + 60, Math.max(15, sunElevation * 130 + 25), this.pos.z + 45);
    this.sunLight.target.position.copy(this.pos);
    this.sunLight.intensity = isNight ? 0.22 : isSunset ? 0.95 : 1.38;

    const skyHex =
      this.weather === 'thunderstorm' || this.weather === 'heavy_rain'
        ? 0x334155
        : this.weather === 'fog'
          ? 0x94a3b8
          : isNight
            ? 0x0b1324
            : isSunset
              ? 0xf59e0b
              : this.season === 'monsoon'
                ? 0x64748b
                : 0x7dd3fc;

    (this.scene.background as THREE.Color).lerp(new THREE.Color(skyHex), dt * 1.2);
    (this.scene.fog as THREE.FogExp2).color.copy(this.scene.background as THREE.Color);
    const targetFog = this.weather === 'fog' ? 0.012 : this.weather === 'heavy_rain' ? 0.0055 : 0.0018;
    (this.scene.fog as THREE.FogExp2).density = THREE.MathUtils.damp((this.scene.fog as THREE.FogExp2).density, targetFog, 2, dt);

    // Street Lights & 4K Skyscraper Windows
    for (let i = 0; i < this.worldRefs.streetLights.length; i++) {
      this.worldRefs.streetLights[i].intensity = isNight ? 2.4 : 0;
      this.worldRefs.streetLightBulbs[i].emissiveIntensity = isNight ? 2.2 : 0;
    }
    for (const mat of this.worldRefs.skyscraperEmissiveMats) {
      mat.emissiveIntensity = isNight ? 1.45 : isSunset ? 0.55 : 0.08;
    }

    // Traffic Signal Cycle
    this.signalTimer += dt;
    if (this.signalTimer >= 9) {
      this.signalTimer = 0;
      this.signalGreen = !this.signalGreen;
      for (const sig of this.worldRefs.trafficSignals) {
        sig.greenMat.emissiveIntensity = this.signalGreen ? 1.8 : 0;
        sig.redMat.emissiveIntensity = this.signalGreen ? 0 : 1.8;
      }
    }

    // Rain & Thunderstorm
    if (this.rainPoints.visible) {
      this.rainPoints.position.set(this.pos.x, 0, this.pos.z);
      const attr = this.rainPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const fallSpeed = this.weather === 'heavy_rain' || this.weather === 'thunderstorm' ? 32 : 19;
      for (let i = 0; i < attr.count; i++) {
        let ry = attr.getY(i) - fallSpeed * dt;
        if (ry < 0) ry = 34;
        attr.setY(i, ry);
      }
      attr.needsUpdate = true;
    }

    if (this.weather === 'thunderstorm') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningLight.intensity = 5.5;
        this.audio.playChime('thunder');
        this.lightningTimer = 4 + Math.random() * 7;
      }
      this.lightningLight.intensity = THREE.MathUtils.damp(this.lightningLight.intensity, 0, 8, dt);
    }

    // DJ Dhol Beat & RGB Light Pulse
    this.audio.updateDjBeat(this.djActive, elapsedSec);
    if (this.djActive && this.activeRig.djLightMats.length > 0) {
      const beatPhase = (elapsedSec / 0.214) % 1;
      const pulse = 1.1 + (1 - beatPhase) * 2.2;
      const palette = [0xec4899, 0x22d3ee, 0xfacc15, 0x4ade80];
      const stepIdx = Math.floor(elapsedSec / 0.214);
      this.activeRig.djLightMats.forEach((mat, idx) => {
        mat.emissive.setHex(palette[(stepIdx + idx) % palette.length]);
        mat.emissiveIntensity = pulse;
      });
    }

    // Festival Particle Simulation (Holi, Diwali, Snow, Sandstorm)
    if (this.festivalPoints.visible) {
      this.festivalPoints.position.set(this.pos.x, 0, this.pos.z);
      const attr = this.festivalPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        let px = attr.getX(i);
        let py = attr.getY(i);
        let pz = attr.getZ(i);
        if (this.festivalMode === 'diwali') {
          py += (2.8 + (i % 4) * 0.7) * dt;
          if (py > 24) {
            py = 0.5;
            px = (Math.random() - 0.5) * 60;
            pz = (Math.random() - 0.5) * 60;
          }
        } else if (this.festivalMode === 'sandstorm') {
          px += 18 * dt;
          py -= 1.2 * dt;
          if (px > 32) px = -32;
          if (py < 0) py = 18;
        } else {
          // Holi gulal & Snow drift
          py -= (this.festivalMode === 'holi' ? 2.6 : 3.8) * dt;
          px += Math.sin(elapsedSec * 1.4 + i) * 1.2 * dt;
          if (py < 0) {
            py = 22;
            px = (Math.random() - 0.5) * 62;
            pz = (Math.random() - 0.5) * 62;
          }
        }
        attr.setXYZ(i, px, py, pz);
      }
      attr.needsUpdate = true;

      if (this.festivalMode === 'diwali') {
        this.festivalRewardCooldown -= dt;
        if (this.festivalRewardCooldown <= 0) {
          this.festivalRewardCooldown = 3.2;
          this.audio.playChime('firework');
        }
      }
    }

    // VIP Kafla Convoy Escort AI
    if (this.kaflaActive) {
      for (const entry of this.kaflaRigs) {
        const slot = computeKaflaSlotTarget(this.pos.x, this.pos.z, this.rotY, entry.slotIndex);
        const step = computePursuitStep(entry.pos.x, entry.pos.z, slot.x, slot.z, Math.max(12, Math.abs(this.speedMs) + 7), dt);
        const moved = Math.hypot(step.x - entry.pos.x, step.z - entry.pos.z);
        entry.pos.set(step.x, 0, step.z);
        entry.rotY = step.distance > 5 ? step.rotY : THREE.MathUtils.lerp(entry.rotY, this.rotY, Math.min(1, dt * 4));
        entry.rig.root.position.copy(entry.pos);
        entry.rig.root.rotation.y = entry.rotY;
        const spin = moved / Math.max(0.3, entry.rig.rearWheelRadius);
        for (const fw of entry.rig.frontWheelGroups) fw.children[0].rotation.x += spin;
        for (const rw of entry.rig.rearWheelGroups) rw.children[0].rotation.x += spin;
      }
    }

    // Police Chase Pursuit AI + Flashing Beacons + Siren Audio
    this.audio.setSiren(this.policeChaseActive, elapsedSec);
    if (this.policeChaseActive) {
      const alt = Math.floor(elapsedSec * 7) % 2 === 0;
      for (const cop of this.policeRigs) {
        const chase = computePursuitStep(cop.pos.x, cop.pos.z, this.pos.x, this.pos.z, cop.speedMs, dt);
        const moved = Math.hypot(chase.x - cop.pos.x, chase.z - cop.pos.z);
        cop.pos.set(chase.x, 0, chase.z);
        cop.rotY = chase.rotY;
        cop.rig.root.position.copy(cop.pos);
        cop.rig.root.rotation.y = cop.rotY;
        if (cop.rig.policeBeaconRed) cop.rig.policeBeaconRed.emissiveIntensity = alt ? 2.8 : 0.2;
        if (cop.rig.policeBeaconBlue) cop.rig.policeBeaconBlue.emissiveIntensity = alt ? 0.2 : 2.8;
        const spin = moved / Math.max(0.3, cop.rig.rearWheelRadius);
        for (const fw of cop.rig.frontWheelGroups) fw.children[0].rotation.x += spin;
        for (const rw of cop.rig.rearWheelGroups) rw.children[0].rotation.x += spin;
      }
    }

    // AI Traffic & NPCs
    for (const agent of this.trafficAgents) {
      const target = agent.waypoints[agent.wpIndex];
      const dx = target.x - agent.mesh.position.x;
      const dz = target.z - agent.mesh.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 3.5) {
        agent.wpIndex = (agent.wpIndex + 1) % agent.waypoints.length;
      } else {
        const stopAtSignal = !this.signalGreen && Math.abs(agent.mesh.position.z + 110) < 16 && Math.abs(agent.mesh.position.x) < 150;
        const moveDist = stopAtSignal ? 0 : agent.speed * dt;
        agent.mesh.position.x += (dx / dist) * moveDist;
        agent.mesh.position.z += (dz / dist) * moveDist;
        agent.mesh.rotation.y = Math.atan2(dx, dz);
      }
    }

    for (const npc of this.npcWalkers) {
      npc.phase += dt * 0.45;
      const nx = npc.origin.x + Math.cos(npc.phase) * npc.radius;
      const nz = npc.origin.z + Math.sin(npc.phase) * npc.radius;
      npc.mesh.rotation.y = Math.atan2(nx - npc.mesh.position.x, nz - npc.mesh.position.z);
      npc.mesh.position.set(nx, 0, nz);
    }

    for (const peer of this.remoteRigs.values()) {
      peer.rig.root.position.lerp(peer.targetPos, Math.min(1, dt * 10));
      peer.rig.root.rotation.y = THREE.MathUtils.lerp(peer.rig.root.rotation.y, peer.targetRotY, Math.min(1, dt * 10));
    }

    // 8-Mode Camera Choreography + Touch Orbit & Zoom Support
    const anchorPos = this.isDriving ? this.pos : this.farmerMesh.position;
    const anchorRot = this.isDriving ? this.rotY : this.farmerMesh.rotation.y;

    if (!this.isDriving || this.cameraMode === 'third_person') {
      const duelOrConvoy = Boolean(this.tochanDuel) || this.kaflaActive;
      const baseDist = (duelOrConvoy ? 12.2 : this.flyingMode || isHeli ? 12.0 : spec.wheelConfig === 'heavy' ? 11.5 : 8.8) * this.camZoom;
      const baseHeight = (duelOrConvoy ? 4.8 : this.flyingMode || isHeli ? 4.4 : spec.wheelConfig === 'heavy' ? 4.4 : 3.5) * this.camZoom;
      const heroSideOffset = this.tochanDuel ? 0.68 : this.kaflaActive ? 0.42 : 0;
      const camYaw = anchorRot + heroSideOffset + this.camOrbitYaw;
      _camDesired.set(
        anchorPos.x - Math.sin(camYaw) * baseDist,
        anchorPos.y + Math.max(1.2, baseHeight + this.camOrbitPitch * 5.5),
        anchorPos.z - Math.cos(camYaw) * baseDist,
      );
      this.camera.position.lerp(_camDesired, 1 - Math.exp(-8.5 * dt));
      const lookBackOffset = this.tochanDuel ? -3.0 : 4.0;
      _camLook.set(
        anchorPos.x + Math.sin(anchorRot) * lookBackOffset,
        anchorPos.y + 1.4,
        anchorPos.z + Math.cos(anchorRot) * lookBackOffset,
      );
      this.camera.lookAt(_camLook);
    } else if (this.cameraMode === 'driver') {
      _camDesired.copy(this.activeRig.interiorCamLocal).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY).add(this.pos);
      this.camera.position.copy(_camDesired);
      const lookYaw = this.rotY + this.camOrbitYaw * 0.6;
      _forward.set(Math.sin(lookYaw), -0.05 - this.camOrbitPitch * 0.4, Math.cos(lookYaw));
      this.camera.lookAt(_camLook.copy(_camDesired).addScaledVector(_forward, 12));
    } else if (this.cameraMode === 'dashboard') {
      _camDesired.copy(this.activeRig.interiorCamLocal).add(new THREE.Vector3(0, -0.18, 0.32)).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY).add(this.pos);
      this.camera.position.copy(_camDesired);
      _forward.set(Math.sin(this.rotY), -0.22, Math.cos(this.rotY));
      this.camera.lookAt(_camLook.copy(_camDesired).addScaledVector(_forward, 8));
    } else if (this.cameraMode === 'front') {
      _camDesired.set(0, 1.45, 3.3 * this.camZoom).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY).add(this.pos);
      this.camera.position.copy(_camDesired);
      _forward.set(Math.sin(this.rotY), -0.04, Math.cos(this.rotY));
      this.camera.lookAt(_camLook.copy(_camDesired).addScaledVector(_forward, 18));
    } else if (this.cameraMode === 'rear') {
      _camDesired.set(0, 2.35, -5.6 * this.camZoom).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY).add(this.pos);
      this.camera.position.copy(_camDesired);
      this.camera.lookAt(this.pos.x, this.pos.y + 1.0, this.pos.z);
    } else if (this.cameraMode === 'top') {
      const topHeight = 22 * this.camZoom;
      _camDesired.set(this.pos.x - Math.sin(this.rotY) * 2.5, this.pos.y + topHeight, this.pos.z - Math.cos(this.rotY) * 2.5);
      this.camera.position.lerp(_camDesired, 1 - Math.exp(-8 * dt));
      this.camera.lookAt(this.pos.x, this.pos.y, this.pos.z);
    } else if (this.cameraMode === 'drone') {
      const droneDist = 18.5 * this.camZoom;
      const droneHeight = (10.5 + this.camOrbitPitch * 8) * this.camZoom;
      const yaw = this.rotY + 0.65 + this.camOrbitYaw;
      _camDesired.set(
        this.pos.x - Math.sin(yaw) * droneDist,
        this.pos.y + Math.max(4.0, droneHeight),
        this.pos.z - Math.cos(yaw) * droneDist,
      );
      this.camera.position.lerp(_camDesired, 1 - Math.exp(-4.5 * dt));
      this.camera.lookAt(this.pos.x, this.pos.y + 1.4, this.pos.z);
    } else {
      this.orbitAngle += dt * 0.45;
      const r = 10.5 * this.camZoom;
      _camDesired.set(this.pos.x + Math.cos(this.orbitAngle) * r, this.pos.y + 3.8 * this.camZoom, this.pos.z + Math.sin(this.orbitAngle) * r);
      this.camera.position.lerp(_camDesired, 1 - Math.exp(-5 * dt));
      this.camera.lookAt(this.pos.x, this.pos.y + 1.2, this.pos.z);
    }

    // Multiplayer emit
    this.netThrottle += dt;
    if (this.onNetworkEmit && this.netThrottle >= 0.08) {
      this.netThrottle = 0;
      this.onNetworkEmit({
        x: this.pos.x,
        y: this.pos.y,
        z: this.pos.z,
        rotY: this.rotY,
        speed: Math.round(Math.abs(this.speedMs) * 3.6),
        vehicleId: spec.id,
        paintColor: custom.paintColor,
        plateNumber: custom.plateNumber,
        headlights: this.headlightMode === 'low' || this.headlightMode === 'high',
        horn: this.touchInputs.horn,
      });
    }

    // HUD Snapshot Dispatch
    this.hudThrottle += dt;
    if (this.hudThrottle >= 0.08) {
      this.hudThrottle = 0;

      const hr = Math.floor(this.timeOfDayHours);
      const min = Math.floor((this.timeOfDayHours - hr) * 60);
      const timeOfDayLabel = `${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}`;

      let activeZoneName = 'NH-48 Open Countryside';
      if (this.pos.x > 65 && this.pos.z < 0) activeZoneName = 'NavBharat 4K Metro City';
      else if (this.pos.x < -75 && this.pos.z > 40) activeZoneName = 'Gramin Village & Farms';
      else if (this.pos.x > 165 && this.pos.z > 65) activeZoneName = 'Bharat Airport & Rail Hub';
      else if (this.pos.x < -150 && this.pos.z < -150) activeZoneName = 'Thar Desert Frontier';
      else if (inMud) activeZoneName = 'Monsoon Mud Trail';

      let onFootPrompt: string | null = null;
      if (!this.isDriving) {
        const fPos = this.farmerMesh.position;
        if (Math.hypot(fPos.x - this.pos.x, fPos.z - this.pos.z) < 5.5) {
          onFootPrompt = `Enter ${spec.name}`;
        } else {
          for (const pv of this.parkedVehicles) {
            if (Math.hypot(fPos.x - pv.x, fPos.z - pv.z) < 5.5) {
              const pName = VEHICLE_CATALOG.find((v) => v.id === pv.specId)?.name ?? 'Vehicle';
              onFootPrompt = `Board ${pName}`;
              break;
            }
          }
        }
      }

      const speedKmh = Math.round(Math.abs(this.speedMs) * 3.6);
      const missionDist = this.activeMissionTarget
        ? Math.round(Math.hypot(this.pos.x - this.activeMissionTarget.x, this.pos.z - this.activeMissionTarget.z))
        : null;

      const rpmNormSnap = this.engineOn
        ? THREE.MathUtils.clamp(
            0.14 + speedKmh / Math.max(20, spec.topSpeedKmh) + Math.max(0, this.touchInputs.throttle) * 0.3 + (isHeli ? this.rotorRpm * 0.35 : 0),
            0.12,
            1,
          )
        : 0;

      this.onHudUpdate({
        speedKmh,
        gear: this.gear,
        transMode: this.transMode,
        manualTransmission: this.manualTransmission,
        rpmNormalized: rpmNormSnap,
        fuel: custom.fuel,
        gasLevel: custom.gasLevel,
        gasBoostActive:
          this.isDriving &&
          this.engineOn &&
          (this.touchInputs.gasBoost || this.keys.has('KeyN') || (!this.flyingMode && this.keys.has('ShiftLeft'))) &&
          custom.gasLevel > 0.5,
        health: custom.health,
        engineOn: this.engineOn,
        engineTempC: Math.round(this.engineTempC),
        batteryVolts: this.batteryVolts,
        handbrakeOn: this.handbrakeOn || this.touchInputs.handbrake || this.transMode === 'P',
        brakePressure: this.brakePressure,
        clutchPressed: this.touchInputs.clutch,
        isDriving: this.isDriving,
        onFootPrompt,
        activeZoneName,
        timeOfDayLabel,
        isNight,
        headlightsOn: this.headlightMode === 'low' || this.headlightMode === 'high',
        headlightMode: this.headlightMode,
        workLightsOn: this.workLightsOn,
        leftIndicator: this.leftIndicator,
        rightIndicator: this.rightIndicator,
        hazardLights: this.hazardLights,
        reverseLightsOn: this.engineOn && this.transMode === 'R',
        brakeLightsOn: this.brakePressure > 0.08 || this.handbrakeOn || this.touchInputs.handbrake,
        interiorLightOn: this.interiorLightOn,
        doorsOpen: this.doorsOpen,
        windowsDown: this.windowsDown,
        ptoActive: this.ptoActive,
        rotavatorOn: this.rotavatorOn,
        leftBrake: this.touchInputs.leftBrake || this.keys.has('BracketLeft'),
        rightBrake: this.touchInputs.rightBrake || this.keys.has('BracketRight'),
        rotorActive: this.rotorActive,
        rotorRpm: this.rotorRpm,
        cameraMode: this.cameraMode,
        nearestPlot: this.findNearestPlot(),
        nearFuelStation: this.isNearFuelStation(),
        nearMandi: this.isNearMandi(),
        trolleyCargoCrop: this.trolleyCargoCrop,
        trolleyCargoKg: this.trolleyCargoKg,
        implementLowered: this.implementLowered,
        trolleyTipped: this.trolleyTipped,
        flyingMode: this.flyingMode,
        altitudeM: Math.round(this.pos.y),
        torsionMode: this.torsionMode,
        diffLock: this.diffLock,
        suspensionLift: this.suspensionLift,
        activeAttachment: custom.attachment,
        frontTireStyle: custom.frontTireStyle,
        rearTireStyle: custom.rearTireStyle,
        bumperStyle: custom.bumperStyle,
        roofStyle: custom.roofStyle,
        powerLevel: custom.engineLevel,
        steerAngleNormalized: -this.steeringVisual,
        playerX: this.pos.x,
        playerZ: this.pos.z,
        playerRotY: this.rotY,
        inMud,
        missionDistanceM: missionDist,
        fps: this.fpsCounter,
        tochanActive: Boolean(this.tochanDuel),
        tochanProgress: this.tochanDuel?.pullProgress ?? 0,
        tochanOpponentName: this.tochanDuel?.opponentName ?? '',
        tochanOutcome: this.tochanDuel?.outcome ?? 'ongoing',
        kaflaActive: this.kaflaActive,
        kaflaCount: this.kaflaRigs.length,
        policeChaseActive: this.policeChaseActive,
        wantedLevel: this.policeChaseActive ? 2 : 0,
        djActive: this.djActive,
        festivalMode: this.festivalMode,
      });
    }
  }

  public dispose() {
    this.destroyed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.audio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
