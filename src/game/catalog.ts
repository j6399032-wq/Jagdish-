export type VehicleCategory =
  | 'tractor'
  | 'harvester'
  | 'car'
  | 'suv'
  | 'bus'
  | 'truck'
  | 'twowheeler'
  | 'autorickshaw'
  | 'police'
  | 'helicopter';

export type TractorAttachmentType =
  | 'none'
  | 'trolley'
  | 'plough'
  | 'rotavator'
  | 'seeder'
  | 'water_tanker';

export type FrontTireStyle = 'standard' | 'wide_rib' | 'mud_lug' | 'alloy_sport';
export type RearTireStyle = 'standard' | 'wide_tochan' | 'dual_tyre' | 'mud_claw';
export type BumperStyle = 'standard' | 'heavy_tochan' | 'bullbar';
export type RoofStyle = 'open' | 'canopy' | 'dj_roof';

export type CropType = 'none' | 'wheat' | 'rice' | 'cotton' | 'sugarcane';
export type FieldStage = 'raw' | 'ploughed' | 'sown' | 'irrigated' | 'growing' | 'harvest_ready';

export type GameModeId =
  | 'free_drive'
  | 'tochan'
  | 'farming'
  | 'village_life'
  | 'city_driving'
  | 'transport'
  | 'off_road'
  | 'challenge'
  | 'multiplayer';

export type WeatherCondition = 'clear' | 'rain' | 'heavy_rain' | 'thunderstorm' | 'fog';
export type FestivalMode = 'normal' | 'holi' | 'diwali' | 'snow' | 'sandstorm';
export type SeasonType = 'harvest_winter' | 'monsoon' | 'summer';
export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';
export type MapZoneId = 'village' | 'city' | 'highway' | 'offroad' | 'desert' | 'airport';

export interface VehicleSpec {
  id: string;
  index: number;
  name: string;
  brand: string;
  category: VehicleCategory;
  priceINR: number;
  massKg: number;
  horsepower: number;
  topSpeedKmh: number;
  torque: number;
  defaultColor: string;
  defaultPlate: string;
  supportsAttachments: boolean;
  defaultAttachment?: TractorAttachmentType;
  wheelConfig: 'tractor' | 'car' | 'heavy' | 'bike' | 'auto' | 'heli';
  description: string;
}

export const FRONT_TIRE_OPTIONS: { id: FrontTireStyle; name: string; priceINR: number }[] = [
  { id: 'standard', name: 'Standard 6.50-20 Ribbed', priceINR: 0 },
  { id: 'wide_rib', name: 'Wide Heavy Steering Tyre', priceINR: 12000 },
  { id: 'mud_lug', name: '4x4 Deep-Lug Grip Tyre', priceINR: 18000 },
  { id: 'alloy_sport', name: 'Chrome Alloy Deep-Dish', priceINR: 24000 },
];

export const REAR_TIRE_OPTIONS: { id: RearTireStyle; name: string; priceINR: number }[] = [
  { id: 'standard', name: 'Classic 14.9-28 Chevron', priceINR: 0 },
  { id: 'wide_tochan', name: 'Wide 16.9-28 Tochan Monster', priceINR: 25000 },
  { id: 'dual_tyre', name: 'Dual Twin Rear Tyres (Jodwa)', priceINR: 42000 },
  { id: 'mud_claw', name: 'Extreme Mud-Claw Paddle', priceINR: 32000 },
];

export const BUMPER_OPTIONS: { id: BumperStyle; name: string }[] = [
  { id: 'heavy_tochan', name: 'Heavy Black Tochan Bumper' },
  { id: 'bullbar', name: 'Chrome Stunt Bullbar' },
  { id: 'standard', name: 'Standard Front Weight' },
];

export const ROOF_OPTIONS: { id: RoofStyle; name: string }[] = [
  { id: 'canopy', name: '5050 D Black/Yellow Canopy' },
  { id: 'dj_roof', name: 'DJ Subwoofer Roof + LEDs' },
  { id: 'open', name: 'Open ROPS Rollbar' },
];

export const VEHICLE_CATALOG: VehicleSpec[] = [
  {
    id: 'tractor_green',
    index: 1,
    name: 'Nishu Bhai 5050 D',
    brand: '5050 D Tochan Edition',
    category: 'tractor',
    priceINR: 0,
    massKg: 2350,
    horsepower: 55,
    topSpeedKmh: 52,
    torque: 2850,
    defaultColor: '#1f8a3b',
    defaultPlate: 'HR 06 NB 5050',
    supportsAttachments: true,
    wheelConfig: 'tractor',
    description: 'Iconic Nishu Bhai 5050 D green & yellow tractor with Tochan bumper, split rear brakes, and custom tires.',
  },
  {
    id: 'tractor_red',
    index: 2,
    name: 'Red Indian Tractor',
    brand: 'Kisan Kesari 855 FE',
    category: 'tractor',
    priceINR: 185000,
    massKg: 2480,
    horsepower: 62,
    topSpeedKmh: 50,
    torque: 2950,
    defaultColor: '#c92a2a',
    defaultPlate: 'HR 26 KK 0855',
    supportsAttachments: true,
    wheelConfig: 'tractor',
    description: 'Heavy-duty crimson farm tractor tuned for deep ploughing and trolley haulage.',
  },
  {
    id: 'tractor_blue',
    index: 3,
    name: 'Blue Indian Tractor',
    brand: 'Indus Neel 744 XT',
    category: 'tractor',
    priceINR: 210000,
    massKg: 2420,
    horsepower: 58,
    topSpeedKmh: 48,
    torque: 2800,
    defaultColor: '#1d4ed8',
    defaultPlate: 'UP 16 IN 0744',
    supportsAttachments: true,
    wheelConfig: 'tractor',
    description: 'Precision blue tractor engineered for PTO rotavator work and highway transport.',
  },
  {
    id: 'tractor_trolley',
    index: 4,
    name: 'Tractor with Trolley',
    brand: 'Bharat Shakti + Trolley',
    category: 'tractor',
    priceINR: 265000,
    massKg: 3400,
    horsepower: 60,
    topSpeedKmh: 42,
    torque: 3100,
    defaultColor: '#15803d',
    defaultPlate: 'PB 08 TR 4500',
    supportsAttachments: true,
    defaultAttachment: 'trolley',
    wheelConfig: 'tractor',
    description: 'Pre-hitched hydraulic grain trolley setup ready for village-to-mandi crop transport.',
  },
  {
    id: 'tractor_rotavator',
    index: 5,
    name: 'Tractor with Rotavator',
    brand: 'Kisan Kesari + 7ft Rotavator',
    category: 'tractor',
    priceINR: 290000,
    massKg: 2850,
    horsepower: 65,
    topSpeedKmh: 44,
    torque: 3250,
    defaultColor: '#ea580c',
    defaultPlate: 'MP 09 RT 7700',
    supportsAttachments: true,
    defaultAttachment: 'rotavator',
    wheelConfig: 'tractor',
    description: 'Equipped with a 7-foot orange PTO rotary tiller for rapid soil preparation.',
  },
  {
    id: 'combine_harvester',
    index: 6,
    name: 'Combine Harvester',
    brand: 'Harit Kranti 9300',
    category: 'harvester',
    priceINR: 540000,
    massKg: 7800,
    horsepower: 130,
    topSpeedKmh: 34,
    torque: 4200,
    defaultColor: '#ca8a04',
    defaultPlate: 'PB 11 HK 9300',
    supportsAttachments: false,
    wheelConfig: 'tractor',
    description: 'Wide-header Indian combine harvester with rotating reel for wheat, paddy, and sugarcane.',
  },
  {
    id: 'indian_suv',
    index: 7,
    name: 'Indian SUV',
    brand: 'Sher-e-Bharat Safari 4x4',
    category: 'suv',
    priceINR: 310000,
    massKg: 2050,
    horsepower: 150,
    topSpeedKmh: 145,
    torque: 2400,
    defaultColor: '#f8fafc',
    defaultPlate: 'MH 12 SB 4444',
    supportsAttachments: false,
    wheelConfig: 'car',
    description: 'Rugged ladder-frame Indian SUV built for village trails and expressway cruising.',
  },
  {
    id: 'indian_hatchback',
    index: 8,
    name: 'Indian Hatchback Car',
    brand: 'Janata Swift ZXi',
    category: 'car',
    priceINR: 0,
    massKg: 1050,
    horsepower: 88,
    topSpeedKmh: 135,
    torque: 1650,
    defaultColor: '#2563eb',
    defaultPlate: 'DL 04 JN 1122',
    supportsAttachments: false,
    wheelConfig: 'car',
    description: 'Agile city hatchback popular across Indian streets and narrow village lanes.',
  },
  {
    id: 'indian_sedan',
    index: 9,
    name: 'Indian Sedan Car',
    brand: 'Rajdhani Dzire VX',
    category: 'car',
    priceINR: 165000,
    massKg: 1180,
    horsepower: 102,
    topSpeedKmh: 152,
    torque: 1800,
    defaultColor: '#94a3b8',
    defaultPlate: 'MH 01 RJ 8080',
    supportsAttachments: false,
    wheelConfig: 'car',
    description: 'Comfortable highway sedan with refined suspension and brisk expressway acceleration.',
  },
  {
    id: 'indian_luxury_suv',
    index: 10,
    name: 'Indian Luxury SUV',
    brand: 'Maharaja Meridian XUV',
    category: 'suv',
    priceINR: 480000,
    massKg: 2350,
    horsepower: 195,
    topSpeedKmh: 175,
    torque: 2900,
    defaultColor: '#1e293b',
    defaultPlate: 'DL 01 MH 0001',
    supportsAttachments: false,
    wheelConfig: 'car',
    description: 'Flagship twin-turbo luxury SUV with panoramic roof and executive presence.',
  },
  {
    id: 'indian_city_bus',
    index: 11,
    name: 'Indian City Bus',
    brand: 'Mahanagar Metro Low-Floor',
    category: 'bus',
    priceINR: 390000,
    massKg: 9400,
    horsepower: 210,
    topSpeedKmh: 82,
    torque: 4600,
    defaultColor: '#dc2626',
    defaultPlate: 'MH 01 BEST 24',
    supportsAttachments: false,
    wheelConfig: 'heavy',
    description: 'Iconic red urban transit bus serving bus terminals, hospitals, and metro hubs.',
  },
  {
    id: 'indian_school_bus',
    index: 12,
    name: 'Indian School Bus',
    brand: 'Vidya Vahini Express',
    category: 'bus',
    priceINR: 340000,
    massKg: 8200,
    horsepower: 180,
    topSpeedKmh: 76,
    torque: 4100,
    defaultColor: '#eab308',
    defaultPlate: 'KA 03 VV 0512',
    supportsAttachments: false,
    wheelConfig: 'heavy',
    description: 'High-visibility saffron-yellow school bus connecting village roads and city schools.',
  },
  {
    id: 'indian_cargo_truck',
    index: 13,
    name: 'Indian Cargo Truck',
    brand: 'DeshTruck 1618 Hauler',
    category: 'truck',
    priceINR: 420000,
    massKg: 11500,
    horsepower: 230,
    topSpeedKmh: 92,
    torque: 5100,
    defaultColor: '#f97316',
    defaultPlate: 'RJ 14 DT 1618',
    supportsAttachments: false,
    wheelConfig: 'heavy',
    description: 'Colorful painted Indian highway lorry built for heavy cross-map freight delivery.',
  },
  {
    id: 'indian_dumper_truck',
    index: 14,
    name: 'Indian Dumper Truck',
    brand: 'Bharat Tippers 2523',
    category: 'truck',
    priceINR: 460000,
    massKg: 13200,
    horsepower: 250,
    topSpeedKmh: 80,
    torque: 5600,
    defaultColor: '#0284c7',
    defaultPlate: 'GJ 05 BT 2523',
    supportsAttachments: false,
    wheelConfig: 'heavy',
    description: 'Ten-wheel hydraulic tipper truck engineered for quarries, sand, and off-road sites.',
  },
  {
    id: 'indian_motorcycle',
    index: 15,
    name: 'Indian Motorcycle',
    brand: 'Tejas 350 Classic',
    category: 'twowheeler',
    priceINR: 0,
    massKg: 195,
    horsepower: 22,
    topSpeedKmh: 118,
    torque: 950,
    defaultColor: '#0f172a',
    defaultPlate: 'MH 14 TJ 0350',
    supportsAttachments: false,
    wheelConfig: 'bike',
    description: 'Thumping single-cylinder cruiser motorcycle loved across rural and urban India.',
  },
  {
    id: 'indian_scooter',
    index: 16,
    name: 'Indian Scooter',
    brand: 'Chetak Vayu 125',
    category: 'twowheeler',
    priceINR: 68000,
    massKg: 118,
    horsepower: 11,
    topSpeedKmh: 92,
    torque: 760,
    defaultColor: '#e2e8f0',
    defaultPlate: 'GJ 01 CV 1250',
    supportsAttachments: false,
    wheelConfig: 'bike',
    description: 'Nimble step-through commuter scooter ideal for market errands and city traffic.',
  },
  {
    id: 'indian_auto_rickshaw',
    index: 17,
    name: 'Indian Auto Rickshaw',
    brand: 'Nagar TukTuk CNG',
    category: 'autorickshaw',
    priceINR: 95000,
    massKg: 420,
    horsepower: 14,
    topSpeedKmh: 72,
    torque: 1050,
    defaultColor: '#16a34a',
    defaultPlate: 'MH 02 AR 9911',
    supportsAttachments: false,
    wheelConfig: 'auto',
    description: 'Iconic green-and-yellow three-wheeler auto rickshaw with tight turning radius.',
  },
  {
    id: 'indian_pickup',
    index: 18,
    name: 'Indian Pickup Truck',
    brand: 'Gramin Bolero Pik-Up',
    category: 'truck',
    priceINR: 195000,
    massKg: 1950,
    horsepower: 92,
    topSpeedKmh: 118,
    torque: 2200,
    defaultColor: '#f1f5f9',
    defaultPlate: 'UP 32 PK 4040',
    supportsAttachments: false,
    wheelConfig: 'car',
    description: 'Tough flatbed utility pickup hauling milk cans, crates, and farm supplies.',
  },
  {
    id: 'indian_water_tanker',
    index: 19,
    name: 'Indian Water Tanker',
    brand: 'JalSeva 8000L Tanker',
    category: 'truck',
    priceINR: 375000,
    massKg: 10800,
    horsepower: 205,
    topSpeedKmh: 84,
    torque: 4500,
    defaultColor: '#0ea5e9',
    defaultPlate: 'RJ 07 JS 8000',
    supportsAttachments: false,
    wheelConfig: 'heavy',
    description: 'High-capacity municipal and farm irrigation water tanker truck.',
  },
  {
    id: 'indian_police_jeep',
    index: 20,
    name: 'Indian Police Jeep',
    brand: 'Rajya Rakshak PCR 4x4',
    category: 'police',
    priceINR: 330000,
    massKg: 1850,
    horsepower: 160,
    topSpeedKmh: 158,
    torque: 2700,
    defaultColor: '#1e3a8a',
    defaultPlate: 'DL 01 POL 100',
    supportsAttachments: false,
    wheelConfig: 'car',
    description: 'Highway & city patrol SUV fitted with red-blue emergency beacon lightbar.',
  },
  {
    id: 'indian_helicopter',
    index: 21,
    name: 'Garud H-145 Helicopter',
    brand: 'Bharat Aero Rescue',
    category: 'helicopter',
    priceINR: 0,
    massKg: 2800,
    horsepower: 890,
    topSpeedKmh: 245,
    torque: 4200,
    defaultColor: '#ea580c',
    defaultPlate: 'VT-BTL-01',
    supportsAttachments: false,
    wheelConfig: 'heli',
    description: 'Twin-turbine Indian utility & farm-survey helicopter with full rotor, altitude, and cyclic flight controls.',
  },
  {
    id: 'indian_thar',
    index: 22,
    name: 'Desi Thar 4x4',
    brand: 'Bharat Offroad 4x4',
    category: 'suv',
    priceINR: 0,
    massKg: 1780,
    horsepower: 152,
    topSpeedKmh: 155,
    torque: 2650,
    defaultColor: '#b91c1c',
    defaultPlate: 'HR 26 TH 4444',
    supportsAttachments: false,
    wheelConfig: 'car',
    description: 'Iconic rugged Indian 4x4 off-roader with 7-slot grille, roll cage, rear spare wheel, and monster mud traction.',
  },
  {
    id: 'indian_dj_pickup',
    index: 23,
    name: 'Indian DJ Pickup',
    brand: 'Baraat Bass 12000W',
    category: 'truck',
    priceINR: 215000,
    massKg: 2450,
    horsepower: 118,
    topSpeedKmh: 122,
    torque: 2550,
    defaultColor: '#f8fafc',
    defaultPlate: 'RJ 14 DJ 9999',
    supportsAttachments: false,
    wheelConfig: 'car',
    description: 'Festival & Baraat DJ pickup loaded with towering RGB subwoofer stacks and live rhythmic Indian dhol bass.',
  },
  {
    id: 'indian_jcb',
    index: 24,
    name: 'Bharat JCB 3DX Excavator',
    brand: 'Shakti Earthmover',
    category: 'tractor',
    priceINR: 450000,
    massKg: 7600,
    horsepower: 92,
    topSpeedKmh: 46,
    torque: 3800,
    defaultColor: '#eab308',
    defaultPlate: 'UP 14 JC 33DX',
    supportsAttachments: false,
    wheelConfig: 'tractor',
    description: 'Heavy yellow Indian backhoe loader with front articulated shovel bucket and rear digging arm.',
  },
  {
    id: 'tractor_swaraj_855',
    index: 25,
    name: 'Swaraj 855 Tochan King',
    brand: 'Punjab Heritage 855 FE',
    category: 'tractor',
    priceINR: 0,
    massKg: 2550,
    horsepower: 68,
    topSpeedKmh: 54,
    torque: 3350,
    defaultColor: '#2563eb',
    defaultPlate: 'PB 10 SW 0855',
    supportsAttachments: true,
    wheelConfig: 'tractor',
    description: 'Legendary blue-and-cream 3-cylinder Punjab Tochan champion tuned for tug-of-war tractor battles.',
  },
];

export const MAP_POIS = {
  petrolPumps: [
    { name: 'NH-48 Bharat Fuel', x: 16, z: -20 },
    { name: 'City Metro Pump', x: 94, z: -130 },
    { name: 'Village Diesel Depot', x: -95, z: 95 },
  ],
  showrooms: [
    { name: '5050 D Tractor Showroom', x: -96, z: 125 },
    { name: 'NavBharat Motors Plaza', x: 132, z: -88 },
  ],
};

export const TRACTOR_ATTACHMENTS: {
  id: TractorAttachmentType;
  name: string;
  priceINR: number;
  purpose: string;
}[] = [
  { id: 'none', name: 'No Attachment', priceINR: 0, purpose: 'Solo tractor driving & pulling' },
  { id: 'trolley', name: 'Hydraulic Trolley', priceINR: 35000, purpose: 'Haul harvested crops up to 4,500 kg' },
  { id: 'plough', name: '3-Furrow Mouldboard Plough', priceINR: 22000, purpose: 'Plough raw farmland plots' },
  { id: 'rotavator', name: '7ft Rotary Tiller (Rotavator)', priceINR: 45000, purpose: 'High-speed PTO field tilling' },
  { id: 'seeder', name: 'Multi-Crop Seed Drill', priceINR: 28000, purpose: 'Sow Wheat, Rice, Cotton, Sugarcane' },
  { id: 'water_tanker', name: 'Trailed Water Tanker (3000L)', priceINR: 32000, purpose: 'Irrigate dry sown fields anywhere' },
];

export const CROP_INFO: Record<
  Exclude<CropType, 'none'>,
  { name: string; pricePerKg: number; seedCost: number; yieldKg: number; color: string }
> = {
  wheat: { name: 'Gehu (Wheat)', pricePerKg: 26, seedCost: 3500, yieldKg: 2100, color: '#eab308' },
  rice: { name: 'Dhaan (Rice Paddy)', pricePerKg: 34, seedCost: 4200, yieldKg: 1950, color: '#84cc16' },
  cotton: { name: 'Kapas (Cotton)', pricePerKg: 62, seedCost: 5800, yieldKg: 1350, color: '#f8fafc' },
  sugarcane: { name: 'Ganna (Sugarcane)', pricePerKg: 19, seedCost: 4800, yieldKg: 3400, color: '#22c55e' },
};

export interface GameModeInfo {
  id: GameModeId;
  title: string;
  subtitle: string;
  defaultZone: MapZoneId;
  objective: string;
}

export const GAME_MODES: GameModeInfo[] = [
  {
    id: 'free_drive',
    title: 'Free Drive Mode',
    subtitle: 'Explore the full Indian open world freely',
    defaultZone: 'village',
    objective: 'Roam City, Village, Expressway, Forest & Desert in any owned vehicle.',
  },
  {
    id: 'tochan',
    title: 'Tochan Tug-of-War',
    subtitle: 'Chain up rear-to-rear and pull rivals!',
    defaultZone: 'village',
    objective: 'Tether your tractor to a rival tractor with steel Tochan chains and overpower them for ₹25,000.',
  },
  {
    id: 'farming',
    title: 'Farming Mode',
    subtitle: 'Full crop lifecycle simulation',
    defaultZone: 'village',
    objective: 'Plough fields, sow Wheat/Rice/Cotton/Sugarcane, irrigate, harvest & sell at Mandi.',
  },
  {
    id: 'village_life',
    title: 'Village Life Mode',
    subtitle: 'Rural roads, markets, wells & tractor chores',
    defaultZone: 'village',
    objective: 'Navigate dirt roads, assist the village dairy & market, and deliver water.',
  },
  {
    id: 'city_driving',
    title: 'City Driving Mode',
    subtitle: 'Signals, bus terminals & metro avenues',
    defaultZone: 'city',
    objective: 'Drive across skyscrapers, malls, railway station & obey traffic signals.',
  },
  {
    id: 'transport',
    title: 'Transport Mode',
    subtitle: 'Heavy cargo haulage & expressway toll runs',
    defaultZone: 'highway',
    objective: 'Deliver grain trolleys and cargo from Village Mandi to City Logistics Hub.',
  },
  {
    id: 'off_road',
    title: 'Off-Road Mode',
    subtitle: 'Deep mud physics, riverbanks & mountain trails',
    defaultZone: 'offroad',
    objective: 'Test 4x4 tractor torque through monsoon mud pits and rocky trails.',
  },
  {
    id: 'challenge',
    title: 'Challenge Mode',
    subtitle: 'Tractor pulling & timed precision runs',
    defaultZone: 'highway',
    objective: 'Complete tractor sled pulls and timed checkpoints before fuel runs dry.',
  },
  {
    id: 'multiplayer',
    title: 'Multiplayer Mode',
    subtitle: 'Live WebSocket convoy across Bharat',
    defaultZone: 'highway',
    objective: 'Join friends in real-time WebSocket rooms with live vehicle & chat sync.',
  },
];

export const MAP_ZONES: {
  id: MapZoneId;
  name: string;
  biome: string;
  coords: [number, number, number];
  description: string;
}[] = [
  {
    id: 'village',
    name: 'Gramin Gaon & Farms',
    biome: 'Village & Farmland',
    coords: [-110, 0, 105],
    description: 'Mud-brick homes, village market, temple, water well, animal shelter, and 6 crop plots.',
  },
  {
    id: 'city',
    name: 'NavBharat Metro City',
    biome: 'Modern Urban District',
    coords: [125, 0, -110],
    description: 'Skyscrapers, Shopping Mall, Hospital, School, Petrol Station, Bus Terminal & Police HQ.',
  },
  {
    id: 'highway',
    name: 'NH-48 Expressway & Toll',
    biome: 'National Highway',
    coords: [0, 0, -10],
    description: '4-lane divided expressway with Toll Plaza, Overpass Flyover & Highway Dhaba.',
  },
  {
    id: 'offroad',
    name: 'Monsoon Mud & River Trail',
    biome: 'Nature & Off-Road',
    coords: [-155, 0, -90],
    description: 'Deep mud physics zone beside the river, forest grove, and mountain foothills.',
  },
  {
    id: 'desert',
    name: 'Thar Sand Dunes',
    biome: 'Arid Desert',
    coords: [-210, 0, -210],
    description: 'Sun-baked sand dunes and off-road testing ridge in the northwest frontier.',
  },
  {
    id: 'airport',
    name: 'Bharat International Airport',
    biome: 'Aviation & Railway Hub',
    coords: [205, 0, 115],
    description: 'Long paved runway, ATC tower, cargo apron, and adjacent railway junction.',
  },
];

export interface MissionDef {
  id: string;
  title: string;
  mode: GameModeId;
  description: string;
  targetZone: MapZoneId;
  targetCoords: [number, number, number];
  rewardINR: number;
}

export const MISSIONS_LIST: MissionDef[] = [
  {
    id: 'm_plough_wheat',
    title: 'Kharif Harvest Prep',
    mode: 'farming',
    description: 'Plough Field #1, sow Wheat with the Seeder, and irrigate it.',
    targetZone: 'village',
    targetCoords: [-130, 0, 140],
    rewardINR: 28000,
  },
  {
    id: 'm_mandi_delivery',
    title: 'Mandi Grain Haulage',
    mode: 'transport',
    description: 'Drive through NH-48 Toll Plaza to deliver grain to NavBharat City Market.',
    targetZone: 'city',
    targetCoords: [110, 0, -60],
    rewardINR: 42000,
  },
  {
    id: 'm_mud_pull',
    title: 'Monsoon Mud Tractor Pull',
    mode: 'off_road',
    description: 'Power through the deep mud pit near the river without stalling.',
    targetZone: 'offroad',
    targetCoords: [-165, 0, -105],
    rewardINR: 35000,
  },
  {
    id: 'm_city_bus_express',
    title: 'Mahanagar Bus Express',
    mode: 'city_driving',
    description: 'Reach Bharat Bus Terminal from the Railway Station safely.',
    targetZone: 'city',
    targetCoords: [145, 0, -135],
    rewardINR: 31000,
  },
  {
    id: 'm_airport_tanker',
    title: 'Airport Runway Water Supply',
    mode: 'challenge',
    description: 'Deliver emergency water supply to Bharat International Airport runway.',
    targetZone: 'airport',
    targetCoords: [205, 0, 115],
    rewardINR: 50000,
  },
];

export interface PropertyDef {
  id: string;
  name: string;
  location: string;
  priceINR: number;
  passiveIncomePerMin: number;
}

export const PROPERTIES_CATALOG: PropertyDef[] = [
  {
    id: 'prop_farmhouse',
    name: 'Sarson Farmhouse Estate',
    location: 'Gramin Village',
    priceINR: 180000,
    passiveIncomePerMin: 2500,
  },
  {
    id: 'prop_petrol_pump',
    name: 'Bharat Highway Fuel Station',
    location: 'NH-48 Expressway',
    priceINR: 320000,
    passiveIncomePerMin: 4800,
  },
  {
    id: 'prop_mandi',
    name: 'Anaj Mandi Warehouse',
    location: 'Village Market',
    priceINR: 260000,
    passiveIncomePerMin: 3600,
  },
  {
    id: 'prop_dhaba',
    name: 'Sher-e-Punjab Highway Dhaba',
    location: 'Toll Plaza West',
    priceINR: 150000,
    passiveIncomePerMin: 2100,
  },
];
