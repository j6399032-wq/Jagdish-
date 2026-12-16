import {
  type BumperStyle,
  type CropType,
  type FieldStage,
  type FrontTireStyle,
  type GraphicsQuality,
  type RearTireStyle,
  type RoofStyle,
  type TractorAttachmentType,
  VEHICLE_CATALOG,
} from './catalog';

export interface VehicleCustomization {
  paintColor: string;
  plateNumber: string;
  engineLevel: number; // 1..5 Power Tuning
  fuel: number; // 0..100
  gasLevel: number; // 0..100 NOS / Gas Boost
  health: number; // 0..100
  attachment: TractorAttachmentType;
  frontTireStyle: FrontTireStyle;
  rearTireStyle: RearTireStyle;
  bumperStyle: BumperStyle;
  roofStyle: RoofStyle;
}

export interface FarmPlotSave {
  id: string;
  name: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  stage: FieldStage;
  crop: CropType;
  progress: number; // 0..1
  moisture: number; // 0..1
}

export type SteerModeType = 'wheel' | 'tilt' | 'buttons';
export type ControlHandedness = 'right' | 'left';

export interface ControlSettings {
  steerMode: SteerModeType;
  handedness: ControlHandedness;
  steeringSensitivity: number; // 0.4..2.0
  acceleratorSensitivity: number; // 0.5..2.0
  brakeSensitivity: number; // 0.5..2.0
  cameraSensitivity: number; // 0.4..2.0
  buttonScale: number; // 0.8..1.35
}

export interface PlayerSaveState {
  playerName: string;
  walletINR: number;
  ownedVehicleIds: string[];
  ownedAttachments: TractorAttachmentType[];
  ownedPropertyIds: string[];
  completedMissionIds: string[];
  activeVehicleId: string;
  customizations: Record<string, VehicleCustomization>;
  farmPlots: FarmPlotSave[];
  dailyStreak: number;
  lastDailyClaimDate: string;
  graphicsQuality: GraphicsQuality;
  targetFPS: 30 | 60 | 120;
  useSteeringWheel: boolean;
  controlSettings: ControlSettings;
  masterVolume: number;
}

const STORAGE_KEY = 'bharat_tractor_life_3d_save_v1';

export function createDefaultFarmPlots(): FarmPlotSave[] {
  return [
    { id: 'field_1', name: 'Plot 1 · Kisan East', x: -135, z: 135, width: 28, depth: 28, stage: 'raw', crop: 'none', progress: 0, moisture: 0.2 },
    { id: 'field_2', name: 'Plot 2 · Sarson North', x: -170, z: 135, width: 28, depth: 28, stage: 'ploughed', crop: 'none', progress: 0, moisture: 0.35 },
    { id: 'field_3', name: 'Plot 3 · Gehu Harvest', x: -135, z: 172, width: 28, depth: 28, stage: 'harvest_ready', crop: 'wheat', progress: 1, moisture: 0.6 },
    { id: 'field_4', name: 'Plot 4 · Dhaan Paddy', x: -170, z: 172, width: 28, depth: 28, stage: 'growing', crop: 'rice', progress: 0.62, moisture: 0.85 },
    { id: 'field_5', name: 'Plot 5 · Kapas Cotton', x: -135, z: 208, width: 28, depth: 28, stage: 'irrigated', crop: 'cotton', progress: 0.25, moisture: 0.8 },
    { id: 'field_6', name: 'Plot 6 · Ganna Cane', x: -170, z: 208, width: 28, depth: 28, stage: 'harvest_ready', crop: 'sugarcane', progress: 1, moisture: 0.7 },
  ];
}

export function createDefaultSaveState(): PlayerSaveState {
  const customizations: Record<string, VehicleCustomization> = {};
  for (const v of VEHICLE_CATALOG) {
    customizations[v.id] = {
      paintColor: v.defaultColor,
      plateNumber: v.defaultPlate,
      engineLevel: 1,
      fuel: 100,
      gasLevel: 100,
      health: 100,
      attachment: v.defaultAttachment ?? 'none',
      frontTireStyle: 'standard',
      rearTireStyle: 'standard',
      bumperStyle: 'heavy_tochan',
      roofStyle: 'canopy',
    };
  }

  return {
    playerName: 'Arjun Farmer',
    walletINR: 350000,
    ownedVehicleIds: [
      'tractor_green',
      'tractor_swaraj_855',
      'indian_thar',
      'indian_hatchback',
      'indian_motorcycle',
      'indian_helicopter',
    ],
    ownedAttachments: ['none', 'trolley', 'plough', 'seeder'],
    ownedPropertyIds: [],
    completedMissionIds: [],
    activeVehicleId: 'tractor_green',
    customizations,
    farmPlots: createDefaultFarmPlots(),
    dailyStreak: 1,
    lastDailyClaimDate: '',
    graphicsQuality: 'ultra',
    targetFPS: 120,
    useSteeringWheel: true,
    controlSettings: {
      steerMode: 'wheel',
      handedness: 'right',
      steeringSensitivity: 1.0,
      acceleratorSensitivity: 1.0,
      brakeSensitivity: 1.0,
      cameraSensitivity: 1.0,
      buttonScale: 1.0,
    },
    masterVolume: 0.75,
  };
}

export function loadSaveState(): PlayerSaveState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSaveState();
    const parsed = JSON.parse(raw) as Partial<PlayerSaveState>;
    const defaults = createDefaultSaveState();
    const mergedCustomizations: Record<string, VehicleCustomization> = { ...defaults.customizations };
    if (parsed.customizations) {
      for (const [id, val] of Object.entries(parsed.customizations)) {
        if (mergedCustomizations[id]) {
          mergedCustomizations[id] = { ...mergedCustomizations[id], ...val };
        }
      }
    }
    const ownedSet = new Set([
      ...(parsed.ownedVehicleIds ?? defaults.ownedVehicleIds),
      'indian_helicopter',
      'indian_thar',
      'tractor_swaraj_855',
    ]);
    return {
      ...defaults,
      ...parsed,
      ownedVehicleIds: Array.from(ownedSet),
      customizations: mergedCustomizations,
      controlSettings: {
        ...defaults.controlSettings,
        ...(parsed.controlSettings ?? {}),
      },
      farmPlots: parsed.farmPlots && parsed.farmPlots.length === 6 ? parsed.farmPlots : defaults.farmPlots,
    };
  } catch {
    return createDefaultSaveState();
  }
}

export function persistSaveState(state: PlayerSaveState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
