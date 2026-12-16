import type { UnityFileEntry } from './scriptsVehicles.ts';
import { VEHICLE_CATALOG } from '../game/catalog.ts';

function buildSceneYaml(sceneName: string, rootGameObjects: string[]): string {
  const blocks = rootGameObjects
    .map(
      (name, idx) => `--- !u!1 &${100000 + idx * 10}
GameObject:
  m_ObjectHideFlags: 0
  m_Name: ${name}
  m_TagString: Untagged
  m_Layer: 0
  m_IsActive: 1
--- !u!4 &${100001 + idx * 10}
Transform:
  m_GameObject: {fileID: ${100000 + idx * 10}}
  m_LocalRotation: {x: 0, y: 0, z: 0, w: 1}
  m_LocalPosition: {x: 0, y: 0, z: 0}
  m_LocalScale: {x: 1, y: 1, z: 1}`,
    )
    .join('\n');

  return `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
# Scene: ${sceneName} — Bharat Tractor Life 3D (AN Gaming Studio)
${blocks}
`;
}

function buildVehiclePrefabYaml(v: (typeof VEHICLE_CATALOG)[number]): string {
  return `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
--- !u!1 &100000
GameObject:
  m_ObjectHideFlags: 0
  m_Name: ${v.id}
  m_TagString: Vehicle
  m_Layer: 8
  m_IsActive: 1
--- !u!54 &100002
Rigidbody:
  m_Mass: ${v.massKg}
  m_Drag: 0.08
  m_AngularDrag: 0.45
  m_UseGravity: 1
--- !u!114 &100003
MonoBehaviour:
  m_Script: {fileID: 11500000, guid: 00000000000000000000000000000001, type: 3}
  vehicleId: ${v.id}
  displayName: "${v.name}"
  brandName: "${v.brand}"
  topSpeedKmh: ${v.topSpeedKmh}
  maxMotorTorque: ${v.torque}
`;
}

export const UNITY_SCENES_PREFABS_DOCS: UnityFileEntry[] = [
  {
    path: 'Assets/Scenes/MainMenu.unity',
    category: 'Scene',
    content: buildSceneYaml('MainMenu', [
      'Main Camera',
      'Directional Light',
      'Canvas_MainMenu',
      'EventSystem',
      'GameManager',
      'AudioManager',
      'SaveManager',
    ]),
  },
  {
    path: 'Assets/Scenes/BharatOpenWorld.unity',
    category: 'Scene',
    content: buildSceneYaml('BharatOpenWorld', [
      'Main Camera (VehicleCamera)',
      'SunLight (DayNightManager)',
      'WorldTerrain_Bharat',
      'City_District',
      'Village_District',
      'Highway_Expressway_Toll',
      'Nature_Forest_River_Desert',
      'FarmingManager',
      'TrafficManager',
      'WeatherManager',
      'MultiplayerManager',
      'Canvas_MobileHUD',
    ]),
  },
  {
    path: 'Assets/Scenes/GarageShowroom.unity',
    category: 'Scene',
    content: buildSceneYaml('GarageShowroom', [
      'Showroom Camera',
      'Studio Spotlights',
      'Turntable Platform',
      'GarageManager',
      'VehicleShopManager',
      'Canvas_GarageUI',
    ]),
  },
  ...VEHICLE_CATALOG.map((v) => ({
    path: `Assets/Prefabs/Vehicles/${v.id}.prefab`,
    category: 'Prefab' as const,
    content: buildVehiclePrefabYaml(v),
  })),
  {
    path: 'Assets/Prefabs/Buildings/IndianVillageHouse.prefab',
    category: 'Prefab',
    content: buildSceneYaml('IndianVillageHouse', ['House_Base', 'Terracotta_Roof', 'BoxCollider']),
  },
  {
    path: 'Assets/Prefabs/Buildings/CitySkyscraper.prefab',
    category: 'Prefab',
    content: buildSceneYaml('CitySkyscraper', ['Tower_Core', 'Glass_Facade', 'Rooftop_Beacon']),
  },
  {
    path: 'Assets/Prefabs/NPCs/IndianVillagerNPC.prefab',
    category: 'Prefab',
    content: buildSceneYaml('IndianVillagerNPC', ['Character_Root', 'CapsuleCollider', 'NPCController']),
  },
  {
    path: 'Assets/Prefabs/Environment/CropPlotWheat.prefab',
    category: 'Prefab',
    content: buildSceneYaml('CropPlotWheat', ['Soil_Base', 'CropStalks_LOD', 'BoxCollider_Trigger']),
  },
  {
    path: 'Assets/Materials/README_Materials.txt',
    category: 'AssetStub',
    content: 'PBR Materials Folder: VehiclePaint_Metallic.mat, MudSoil_Wet.mat, AsphaltRoad_Indian.mat, CropWheat_Gold.mat',
  },
  {
    path: 'Assets/Textures/README_Textures.txt',
    category: 'AssetStub',
    content: 'Optimized Android ASTC/ETC2 Texture Atlases for Roads, Village Houses, City Facades, and Number Plates.',
  },
  {
    path: 'Assets/Audio/README_Audio.txt',
    category: 'AssetStub',
    content: 'Diesel Tractor Engine Loop, Car Engine, Truck Horn, Rain Ambience, Thunder, Harvest SFX.',
  },
  {
    path: 'Assets/Animations/README_Animations.txt',
    category: 'AssetStub',
    content: 'Farmer_Idle.anim, Farmer_Walk.anim, HydraulicLift.anim, HarvesterReelSpin.anim',
  },
  {
    path: 'Assets/UI/README_UI.txt',
    category: 'AssetStub',
    content: 'Mobile Steering Wheel Sprite, Pedal Icons, Bharat Tractor Life 3D Logo & Android App Icon.',
  },
  {
    path: 'Assets/Resources/VehicleCatalog.json',
    category: 'Config',
    content: JSON.stringify(VEHICLE_CATALOG, null, 2),
  },
  {
    path: 'Assets/Models/README_Models.txt',
    category: 'AssetStub',
    content: 'Original low-poly & LOD0/LOD1/LOD2 FBX meshes for 20 Indian vehicles & 5 tractor attachments.',
  },
  {
    path: 'ProjectSettings/ProjectSettings.asset',
    category: 'Config',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
PlayerSettings:
  companyName: AN Gaming Studio
  productName: Bharat Tractor Life 3D
  applicationIdentifier:
    Android: com.angamingstudio.bharattractorlife3d
  bundleVersion: 1.0.0
  AndroidBundleVersionCode: 1
  AndroidMinSdkVersion: 24
  AndroidTargetSdkVersion: 34
  defaultScreenOrientation: 3
  scriptingBackend: 1
  AndroidTargetArchitectures: 2
`,
  },
  {
    path: 'ProjectSettings/EditorBuildSettings.asset',
    category: 'Config',
    content: `%YAML 1.1
%TAG !u! tag:unity3d.com,2011:
EditorBuildSettings:
  m_Scenes:
  - enabled: 1
    path: Assets/Scenes/MainMenu.unity
  - enabled: 1
    path: Assets/Scenes/BharatOpenWorld.unity
  - enabled: 1
    path: Assets/Scenes/GarageShowroom.unity
`,
  },
  {
    path: 'SETUP_DOCUMENTATION.md',
    category: 'Docs',
    content: `# BHARAT TRACTOR LIFE 3D — UNITY 3D SETUP & ANDROID BUILD GUIDE
Developer: AN Gaming Studio
Package ID: com.angamingstudio.bharattractorlife3d

## 1. Opening the Project in Unity Hub
1. Install Unity 2022.3 LTS (or Unity 6) with **Android Build Support** (Android SDK, NDK, OpenJDK).
2. Extract \`BharatTractorLife3D_UnityProject.zip\` to a clean folder.
3. Open **Unity Hub -> Add -> Add project from disk** and select the extracted folder.
4. Open \`Assets/Scenes/MainMenu.unity\` first.

## 2. Included Folder Structure & Scripts
- \`Assets/Scripts/Vehicles/\`: VehicleController, TractorController, VehicleCamera, VehicleEnterExit, FuelManager, VehicleDamageSystem
- \`Assets/Scripts/Farming/\`: FarmingManager, CropGrowthSystem
- \`Assets/Scripts/Traffic/\`: TrafficAI, NPCController
- \`Assets/Scripts/Environment/\`: CityManager, MapManager, WeatherManager, DayNightManager
- \`Assets/Scripts/Economy/\`: GarageManager, VehicleShopManager, EconomyManager
- \`Assets/Scripts/Missions/\`: MissionManager
- \`Assets/Scripts/SaveSystem/\`: SaveManager
- \`Assets/Scripts/UI/\`: MobileUIManager
- \`Assets/Scripts/Multiplayer/\`: MultiplayerManager (connects to the live WebSocket server!)
- \`Assets/Scripts/Core/\`: GameManager, AudioManager

## 3. Building Android APK & Google Play AAB
1. Go to **File -> Build Settings -> Android -> Switch Platform**.
2. Open **Player Settings -> Other Settings**:
   - Package Name: \`com.angamingstudio.bharattractorlife3d\`
   - Scripting Backend: **IL2CPP**
   - Target Architectures: **ARM64** + **ARMv7**
3. To build **APK** (testing/sideloading): Uncheck *Build App Bundle (Google Play)* and click **Build**.
4. To build **AAB** (Google Play Store): Check *Build App Bundle (Google Play)*, assign your Keystore in *Publishing Settings*, and click **Build**.
`,
  },
];
