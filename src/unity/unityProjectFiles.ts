import { VEHICLE_CS_SCRIPTS, type UnityFileEntry } from './scriptsVehicles.ts';
import { WORLD_FARMING_CS_SCRIPTS } from './scriptsWorldFarming.ts';
import { SYSTEM_CS_SCRIPTS } from './scriptsSystems.ts';
import { UNITY_SCENES_PREFABS_DOCS } from './unityScenesAndPrefabs.ts';

export type { UnityFileEntry };

export const ALL_UNITY_PROJECT_FILES: UnityFileEntry[] = [
  ...VEHICLE_CS_SCRIPTS,
  ...WORLD_FARMING_CS_SCRIPTS,
  ...SYSTEM_CS_SCRIPTS,
  ...UNITY_SCENES_PREFABS_DOCS,
];

export const UNITY_REQUIRED_FOLDERS = [
  'Assets/Scenes',
  'Assets/Scripts/Vehicles',
  'Assets/Scripts/Farming',
  'Assets/Scripts/Traffic',
  'Assets/Scripts/Environment',
  'Assets/Scripts/UI',
  'Assets/Scripts/Missions',
  'Assets/Scripts/Economy',
  'Assets/Scripts/SaveSystem',
  'Assets/Scripts/Multiplayer',
  'Assets/Scripts/Core',
  'Assets/Prefabs/Vehicles',
  'Assets/Prefabs/Buildings',
  'Assets/Prefabs/NPCs',
  'Assets/Prefabs/Environment',
  'Assets/Models',
  'Assets/Materials',
  'Assets/Textures',
  'Assets/Audio',
  'Assets/Animations',
  'Assets/UI',
  'Assets/Resources',
  'ProjectSettings',
];
