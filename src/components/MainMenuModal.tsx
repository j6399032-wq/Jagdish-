import { useState } from 'react';
import {
  Car,
  CloudRain,
  Code2,
  Compass,
  Flag,
  Gamepad2,
  Gift,
  LogOut,
  MapPin,
  Play,
  Settings,
  ShoppingBag,
  Sprout,
  Users,
  Wrench,
} from 'lucide-react';
import {
  BUMPER_OPTIONS,
  CROP_INFO,
  FRONT_TIRE_OPTIONS,
  GAME_MODES,
  MAP_ZONES,
  MISSIONS_LIST,
  PROPERTIES_CATALOG,
  REAR_TIRE_OPTIONS,
  ROOF_OPTIONS,
  TRACTOR_ATTACHMENTS,
  VEHICLE_CATALOG,
  type BumperStyle,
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
} from '../game/catalog';
import type { ControlSettings, PlayerSaveState } from '../game/saveManager';
import { UnityProjectStudio } from './UnityProjectStudio';

export type MenuTab =
  | 'home'
  | 'garage'
  | 'shop'
  | 'map'
  | 'farming'
  | 'missions'
  | 'multiplayer'
  | 'settings'
  | 'unity';

interface MainMenuModalProps {
  saveState: PlayerSaveState;
  activeTab: MenuTab;
  selectedMode: GameModeId;
  selectedZone: MapZoneId;
  weather: WeatherCondition;
  season: SeasonType;
  festivalMode: FestivalMode;
  timeOfDay: number;
  mpConnected: boolean;
  mpRoomId: string;
  mpPeersCount: number;
  mpChatLog: { name: string; text: string }[];
  isInGamePause: boolean;
  onSelectTab: (tab: MenuTab) => void;
  onPlay: (mode: GameModeId, zone: MapZoneId) => void;
  onUpdateSave: (updater: (prev: PlayerSaveState) => PlayerSaveState) => void;
  onBuyVehicle: (vehicleId: string) => void;
  onBuyProperty: (propId: string) => void;
  onBuyAttachment: (attId: TractorAttachmentType) => void;
  onClaimDailyReward: () => void;
  onStartMission: (missionId: string) => void;
  onConnectMultiplayer: (roomId: string, playerName: string) => void;
  onSendChat: (text: string) => void;
  onWeatherChange: (w: WeatherCondition) => void;
  onSeasonChange: (s: SeasonType) => void;
  onFestivalChange: (f: FestivalMode) => void;
  onTimeChange: (h: number) => void;
  onGraphicsChange: (q: GraphicsQuality, fps: 30 | 60 | 120) => void;
  onControlSettingsChange: (patch: Partial<ControlSettings>) => void;
  onExitToTitle: () => void;
}

const PAINT_SWATCHES = ['#1f8a3b', '#c92a2a', '#1d4ed8', '#ea580c', '#eab308', '#f8fafc', '#1e293b', '#0284c7'];

export function MainMenuModal({
  saveState,
  activeTab,
  selectedMode,
  selectedZone,
  weather,
  season,
  festivalMode,
  timeOfDay,
  mpConnected,
  mpRoomId,
  mpPeersCount,
  mpChatLog,
  isInGamePause,
  onSelectTab,
  onPlay,
  onUpdateSave,
  onBuyVehicle,
  onBuyProperty,
  onBuyAttachment,
  onClaimDailyReward,
  onStartMission,
  onConnectMultiplayer,
  onSendChat,
  onWeatherChange,
  onSeasonChange,
  onFestivalChange,
  onTimeChange,
  onGraphicsChange,
  onControlSettingsChange,
  onExitToTitle,
}: MainMenuModalProps) {
  const [modePick, setModePick] = useState<GameModeId>(selectedMode);
  const [zonePick, setZonePick] = useState<MapZoneId>(selectedZone);
  const [roomInput, setRoomInput] = useState(mpRoomId);
  const [nameInput, setNameInput] = useState(saveState.playerName);
  const [chatInput, setChatInput] = useState('');
  const [shopCategory, setShopCategory] = useState<string>('all');

  const activeVehicle = VEHICLE_CATALOG.find((v) => v.id === saveState.activeVehicleId) ?? VEHICLE_CATALOG[0];
  const activeCustom = saveState.customizations[activeVehicle.id];
  const todayKey = new Date().toISOString().slice(0, 10);
  const dailyClaimedToday = saveState.lastDailyClaimDate === todayKey;

  const navButtons: { id: MenuTab; label: string; icon: typeof Play }[] = [
    { id: 'home', label: 'PLAY & MODES', icon: Gamepad2 },
    { id: 'garage', label: 'GARAGE', icon: Wrench },
    { id: 'shop', label: 'VEHICLE SHOP', icon: ShoppingBag },
    { id: 'map', label: 'MAP SELECTION', icon: Compass },
    { id: 'farming', label: 'FARMING', icon: Sprout },
    { id: 'missions', label: 'MISSIONS', icon: Flag },
    { id: 'multiplayer', label: 'MULTIPLAYER', icon: Users },
    { id: 'settings', label: 'SETTINGS', icon: Settings },
    { id: 'unity', label: 'UNITY C# & APK', icon: Code2 },
  ];

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#080c10] text-slate-100 overflow-hidden">
      {/* Main Menu Backdrop Image (zero-broken-image fallback) */}
      <div className="absolute inset-0 pointer-events-none">
        <img
          src="/src/assets/images/main_menu_backdrop_1797447820177.jpg"
          alt="Bharat Tractor Life 3D Indian open world scenery"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#070b0f]/95 via-[#070b0f]/82 to-[#070b0f]/90" />
      </div>

      {/* Top Brand Header */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-800/90 bg-[#090e14]/88">
        <div className="flex items-center gap-3.5">
          <img
            src="/src/assets/images/android_game_icon_1797447820359.jpg"
            alt="Bharat Tractor Life 3D Android Icon"
            referrerPolicy="no-referrer"
            className="w-11 h-11 rounded-xl object-cover border-2 border-orange-500/80"
          />
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
              <span className="text-emerald-400">BHARAT</span>{' '}
              <span className="text-orange-400">TRACTOR</span>{' '}
              <span className="text-white">LIFE 3D</span>
            </h1>
            <p className="text-xs text-slate-400">
              AN Gaming Studio · Indian Open-World Vehicle & Farming Simulator
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-[11px] text-slate-400">Player Wallet</div>
            <div className="font-mono-tech text-base font-bold text-emerald-400">
              ₹{saveState.walletINR.toLocaleString('en-IN')}
            </div>
          </div>
          <button
            onClick={onClaimDailyReward}
            disabled={dailyClaimedToday}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              dailyClaimedToday
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
            }`}
          >
            <Gift className="w-4 h-4" />
            {dailyClaimedToday ? `Streak ${saveState.dailyStreak}d` : 'Daily Reward'}
          </button>
          <button
            data-start="true"
            onClick={() => onPlay(modePick, zonePick)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-display font-bold text-sm tracking-wide transition-colors whitespace-nowrap shrink-0 shadow-lg"
          >
            <Play className="w-4 h-4 fill-current" />
            {isInGamePause ? 'RESUME 3D WORLD' : 'PLAY NOW'}
          </button>
        </div>
      </header>

      {/* Main Content Split: Left Menu Rail + Right Interactive Workspace */}
      <div className="relative z-10 flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Left Navigation Rail */}
        <aside className="w-full md:w-60 border-b md:border-b-0 md:border-r border-slate-800/90 bg-[#090e14]/85 p-3 flex md:flex-col gap-1.5 overflow-x-auto md:overflow-y-auto shrink-0">
          {navButtons.map((btn) => {
            const Icon = btn.icon;
            const active = activeTab === btn.id;
            return (
              <button
                key={btn.id}
                onClick={() => onSelectTab(btn.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-display font-bold tracking-wide transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-gradient-to-r from-emerald-600 to-emerald-700 text-white shadow'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-orange-300' : 'text-slate-400'}`} />
                {btn.label}
              </button>
            );
          })}

          <div className="md:mt-auto pt-2 md:border-t border-slate-800">
            <button
              onClick={onExitToTitle}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-display font-bold text-red-300 hover:bg-red-950/50 transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4" />
              EXIT
            </button>
          </div>
        </aside>

        {/* Workspace Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          {activeTab === 'home' && (
            <div className="max-w-5xl mx-auto flex flex-col gap-6">
              {/* Hero Key Art Banner */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch rounded-2xl border border-slate-700/70 bg-[#0d141c]/90 overflow-hidden">
                <div className="lg:col-span-7 relative min-h-[220px]">
                  <img
                    src="/src/assets/images/bharat_tractor_logo_1797447820677.jpg"
                    alt="Bharat Tractor Life 3D Key Art"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0d141c] via-transparent to-transparent" />
                </div>
                <div className="lg:col-span-5 p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-orange-400">
                      Active Vehicle · {activeVehicle.brand}
                    </div>
                    <h2 className="font-display text-2xl font-bold text-white mt-1">
                      {activeVehicle.name}
                    </h2>
                    <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                      {activeVehicle.description}
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center border-t border-slate-800 pt-3">
                    <div>
                      <div className="text-[11px] text-slate-400">Power</div>
                      <div className="font-mono-tech text-sm font-bold text-white">{activeVehicle.horsepower} HP</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">Top Speed</div>
                      <div className="font-mono-tech text-sm font-bold text-white">{activeVehicle.topSpeedKmh} km/h</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">Owned</div>
                      <div className="font-mono-tech text-sm font-bold text-emerald-400">
                        {saveState.ownedVehicleIds.length}/{VEHICLE_CATALOG.length}
                      </div>
                    </div>
                  </div>
                  <button
                    data-start="true"
                    onClick={() => onPlay(modePick, zonePick)}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-orange-500 hover:brightness-110 text-white font-display font-bold text-base tracking-wide transition-all"
                  >
                    LAUNCH {GAME_MODES.find((m) => m.id === modePick)?.title.toUpperCase()}
                  </button>
                </div>
              </div>

              {/* Game Modes Grid */}
              <div>
                <h3 className="font-display text-lg font-bold text-white mb-3">
                  Select Game Mode ({GAME_MODES.length} Modes)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {GAME_MODES.map((m) => {
                    const selected = modePick === m.id;
                    return (
                      <button
                        key={m.id}
                        onClick={() => {
                          setModePick(m.id);
                          setZonePick(m.defaultZone);
                        }}
                        className={`text-left p-3.5 rounded-xl border transition-all flex flex-col gap-1.5 ${
                          selected
                            ? 'border-orange-500 bg-orange-500/15'
                            : 'border-slate-800 bg-[#0d141c]/85 hover:border-slate-600'
                        }`}
                      >
                        <div className="font-display font-bold text-sm text-white">{m.title}</div>
                        <div className="text-xs text-slate-400 leading-snug">{m.subtitle}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'garage' && (
            <div className="max-w-5xl mx-auto flex flex-col gap-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">Vehicle Garage & Customizer</h2>
                  <p className="text-sm text-slate-400">
                    Switch owned vehicles, customize paint & number plate, equip tractor implements, and upgrade engines.
                  </p>
                </div>
                <button
                  onClick={() => {
                    onUpdateSave((prev) => {
                      const next = structuredClone(prev);
                      if (next.walletINR >= 1500) {
                        next.walletINR -= 1500;
                        next.customizations[activeVehicle.id].fuel = 100;
                        next.customizations[activeVehicle.id].gasLevel = 100;
                        next.customizations[activeVehicle.id].health = 100;
                      }
                      return next;
                    });
                  }}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                >
                  Full Repair, Diesel & Gas (₹1,500)
                </button>
              </div>

              {/* Owned Vehicle Selector */}
              <div className="flex flex-wrap gap-2">
                {VEHICLE_CATALOG.filter((v) => saveState.ownedVehicleIds.includes(v.id)).map((v) => (
                  <button
                    key={v.id}
                    onClick={() =>
                      onUpdateSave((prev) => ({ ...prev, activeVehicleId: v.id }))
                    }
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                      saveState.activeVehicleId === v.id
                        ? 'border-orange-500 bg-orange-500/20 text-orange-300'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    #{v.index} {v.name}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Paint & Number Plate */}
                <div className="rounded-xl border border-slate-800 bg-[#0d141c]/90 p-5 flex flex-col gap-4">
                  <h3 className="font-display text-base font-bold text-white">Paint & Number Plate</h3>
                  <div>
                    <div className="text-xs text-slate-400 mb-2">Body Paint Color</div>
                    <div className="flex flex-wrap gap-2.5">
                      {PAINT_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          onClick={() =>
                            onUpdateSave((prev) => {
                              const next = structuredClone(prev);
                              next.customizations[activeVehicle.id].paintColor = hex;
                              return next;
                            })
                          }
                          className={`w-8 h-8 rounded-lg border-2 ${
                            activeCustom.paintColor === hex ? 'border-white scale-110' : 'border-slate-700'
                          }`}
                          style={{ backgroundColor: hex }}
                          aria-label={`Paint ${hex}`}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 block mb-1.5">
                      Indian Number Plate (e.g. MH 12 BT 2026)
                    </label>
                    <input
                      type="text"
                      maxLength={14}
                      value={activeCustom.plateNumber}
                      onChange={(e) => {
                        const val = e.target.value.toUpperCase();
                        onUpdateSave((prev) => {
                          const next = structuredClone(prev);
                          next.customizations[activeVehicle.id].plateNumber = val;
                          return next;
                        });
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 font-mono-tech text-sm text-white uppercase focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div className="flex flex-col gap-2 pt-2 border-t border-slate-800">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs text-slate-400">Engine Power Tune</div>
                        <div className="font-display font-bold text-white">
                          Stage {activeCustom.engineLevel} / 5 ({Math.round(activeVehicle.horsepower * (1 + (activeCustom.engineLevel - 1) * 0.25))} HP)
                        </div>
                      </div>
                      <button
                        disabled={activeCustom.engineLevel >= 5 || saveState.walletINR < 20000}
                        onClick={() =>
                          onUpdateSave((prev) => {
                            const next = structuredClone(prev);
                            const c = next.customizations[activeVehicle.id];
                            if (c.engineLevel < 5 && next.walletINR >= 20000) {
                              next.walletINR -= 20000;
                              c.engineLevel += 1;
                            }
                            return next;
                          })
                        }
                        className="px-3.5 py-2 rounded-lg bg-orange-500 hover:bg-orange-400 disabled:bg-slate-800 disabled:text-slate-500 text-xs font-bold text-slate-950"
                      >
                        {activeCustom.engineLevel >= 5 ? 'Max Power' : 'Boost HP (₹20,000)'}
                      </button>
                    </div>
                  </div>

                  {activeVehicle.category === 'tractor' && (
                    <div className="flex flex-col gap-3 pt-2 border-t border-slate-800">
                      <div>
                        <div className="text-xs text-slate-400 mb-1.5">Front Tyres (आगे के टायर)</div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {FRONT_TIRE_OPTIONS.map((t) => (
                            <button
                              key={t.id}
                              onClick={() =>
                                onUpdateSave((prev) => {
                                  const next = structuredClone(prev);
                                  next.customizations[activeVehicle.id].frontTireStyle = t.id as FrontTireStyle;
                                  return next;
                                })
                              }
                              className={`px-2.5 py-1.5 rounded text-xs font-semibold text-left ${
                                activeCustom.frontTireStyle === t.id
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                              }`}
                            >
                              {t.name}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="text-xs text-slate-400 mb-1.5">Rear Tyres (पीछे के टायर)</div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {REAR_TIRE_OPTIONS.map((t) => (
                            <button
                              key={t.id}
                              onClick={() =>
                                onUpdateSave((prev) => {
                                  const next = structuredClone(prev);
                                  next.customizations[activeVehicle.id].rearTireStyle = t.id as RearTireStyle;
                                  return next;
                                })
                              }
                              className={`px-2.5 py-1.5 rounded text-xs font-semibold text-left ${
                                activeCustom.rearTireStyle === t.id
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                              }`}
                            >
                              {t.name}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <div className="text-xs text-slate-400 mb-1">Front Bumper</div>
                          <div className="flex flex-col gap-1">
                            {BUMPER_OPTIONS.map((b) => (
                              <button
                                key={b.id}
                                onClick={() =>
                                  onUpdateSave((prev) => {
                                    const next = structuredClone(prev);
                                    next.customizations[activeVehicle.id].bumperStyle = b.id as BumperStyle;
                                    return next;
                                  })
                                }
                                className={`px-2.5 py-1.5 rounded text-xs font-semibold text-left ${
                                  activeCustom.bumperStyle === b.id
                                    ? 'bg-orange-500 text-slate-950'
                                    : 'bg-slate-800 text-slate-300'
                                }`}
                              >
                                {b.name}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-slate-400 mb-1">Roof / DJ Setup</div>
                          <div className="flex flex-col gap-1">
                            {ROOF_OPTIONS.map((r) => (
                              <button
                                key={r.id}
                                onClick={() =>
                                  onUpdateSave((prev) => {
                                    const next = structuredClone(prev);
                                    next.customizations[activeVehicle.id].roofStyle = r.id as RoofStyle;
                                    return next;
                                  })
                                }
                                className={`px-2.5 py-1.5 rounded text-xs font-semibold text-left ${
                                  activeCustom.roofStyle === r.id
                                    ? 'bg-sky-500 text-slate-950'
                                    : 'bg-slate-800 text-slate-300'
                                }`}
                              >
                                {r.name}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Tractor Attachments */}
                <div className="rounded-xl border border-slate-800 bg-[#0d141c]/90 p-5 flex flex-col gap-3">
                  <h3 className="font-display text-base font-bold text-white">
                    Tractor Attachments & Implements
                  </h3>
                  {!activeVehicle.supportsAttachments && (
                    <p className="text-xs text-amber-300">
                      Select an Indian Tractor above to hitch farming implements.
                    </p>
                  )}
                  <div className="flex flex-col gap-2">
                    {TRACTOR_ATTACHMENTS.map((att) => {
                      const owned = saveState.ownedAttachments.includes(att.id);
                      const equipped = activeCustom.attachment === att.id;
                      return (
                        <div
                          key={att.id}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-800 bg-slate-950/60"
                        >
                          <div>
                            <div className="text-xs font-semibold text-white">{att.name}</div>
                            <div className="text-[11px] text-slate-400">{att.purpose}</div>
                          </div>
                          {owned ? (
                            <button
                              disabled={!activeVehicle.supportsAttachments}
                              onClick={() =>
                                onUpdateSave((prev) => {
                                  const next = structuredClone(prev);
                                  next.customizations[activeVehicle.id].attachment = att.id;
                                  return next;
                                })
                              }
                              className={`px-3 py-1.5 rounded text-xs font-semibold shrink-0 ${
                                equipped
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40'
                              }`}
                            >
                              {equipped ? 'Equipped' : 'Equip'}
                            </button>
                          ) : (
                            <button
                              onClick={() => onBuyAttachment(att.id)}
                              className="px-3 py-1.5 rounded bg-orange-500 hover:bg-orange-400 text-xs font-bold text-slate-950 shrink-0"
                            >
                              Buy ₹{att.priceINR.toLocaleString('en-IN')}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'shop' && (
            <div className="max-w-6xl mx-auto flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">
                    Bharat Vehicle Dealership (All {VEHICLE_CATALOG.length} Vehicles)
                  </h2>
                  <p className="text-sm text-slate-400">
                    Original Indian tractors, Thar 4x4, DJ Pickup, JCB 3DX, harvesters, SUVs, buses, trucks, bikes, auto rickshaw, police jeep &amp; helicopter.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {['all', 'tractor', 'harvester', 'car', 'suv', 'bus', 'truck', 'twowheeler', 'helicopter'].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setShopCategory(cat)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize ${
                        shopCategory === cat ? 'bg-orange-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {cat === 'twowheeler' ? '2-Wheelers' : cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {VEHICLE_CATALOG.filter(
                  (v) => shopCategory === 'all' || v.category === shopCategory,
                ).map((v) => {
                  const owned = saveState.ownedVehicleIds.includes(v.id);
                  const isActive = saveState.activeVehicleId === v.id;
                  return (
                    <div
                      key={v.id}
                      className="rounded-xl border border-slate-800 bg-[#0d141c]/90 p-4 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono-tech text-slate-400">#{v.index} · {v.brand}</span>
                          <span
                            className="w-4 h-4 rounded-full border border-white/30"
                            style={{ backgroundColor: v.defaultColor }}
                          />
                        </div>
                        <h3 className="font-display text-base font-bold text-white mt-1 flex items-center gap-2">
                          <Car className="w-4 h-4 text-emerald-400 shrink-0" />
                          {v.name}
                        </h3>
                        <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{v.description}</p>
                      </div>

                      <div className="flex items-center justify-between text-xs font-mono-tech text-slate-300 border-t border-slate-800 pt-2.5">
                        <span>{v.horsepower} HP</span>
                        <span>{v.topSpeedKmh} km/h</span>
                        <span>{v.massKg} kg</span>
                      </div>

                      {owned ? (
                        <button
                          onClick={() =>
                            onUpdateSave((prev) => ({ ...prev, activeVehicleId: v.id }))
                          }
                          className={`w-full py-2 rounded-lg text-xs font-bold ${
                            isActive
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                          }`}
                        >
                          {isActive ? 'Selected Vehicle' : 'Drive This Vehicle'}
                        </button>
                      ) : (
                        <button
                          onClick={() => onBuyVehicle(v.id)}
                          disabled={saveState.walletINR < v.priceINR}
                          className="w-full py-2 rounded-lg bg-orange-500 hover:bg-orange-400 disabled:bg-slate-800 disabled:text-slate-500 text-xs font-bold text-slate-950"
                        >
                          Buy · ₹{v.priceINR.toLocaleString('en-IN')}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'map' && (
            <div className="max-w-5xl mx-auto flex flex-col gap-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">Interconnected Bharat Open-World Map</h2>
                <p className="text-sm text-slate-400">
                  Choose any spawn district across City, Village, Expressway, Nature Mud Trails, Desert & Airport.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {MAP_ZONES.map((z) => {
                  const selected = zonePick === z.id;
                  return (
                    <button
                      key={z.id}
                      onClick={() => setZonePick(z.id)}
                      className={`text-left p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                        selected
                          ? 'border-emerald-500 bg-emerald-500/15'
                          : 'border-slate-800 bg-[#0d141c]/90 hover:border-slate-600'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-semibold text-orange-400">{z.biome}</div>
                        <h3 className="font-display text-lg font-bold text-white mt-0.5 flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-emerald-400" />
                          {z.name}
                        </h3>
                        <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{z.description}</p>
                      </div>
                      <span className="text-xs font-mono-tech text-slate-400">
                        Coords: ({z.coords[0]}, {z.coords[2]})
                      </span>
                    </button>
                  );
                })}
              </div>
              <button
                onClick={() => onPlay(modePick, zonePick)}
                className="self-start px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-display font-bold text-sm"
              >
                SPAWN AT {MAP_ZONES.find((z) => z.id === zonePick)?.name.toUpperCase()}
              </button>
            </div>
          )}

          {activeTab === 'farming' && (
            <div className="max-w-5xl mx-auto flex flex-col gap-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">Farming Plots, Crops & Properties</h2>
                <p className="text-sm text-slate-400">
                  Monitor all 6 village farmland plots, Mandi crop rates, and purchase passive-income Indian properties.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {saveState.farmPlots.map((p) => (
                  <div key={p.id} className="rounded-xl border border-slate-800 bg-[#0d141c]/90 p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-display font-bold text-sm text-white">{p.name}</span>
                      <span className="text-xs font-mono-tech text-emerald-400 uppercase">{p.stage.replace('_', ' ')}</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1.5">
                      Crop: <span className="text-slate-200 capitalize">{p.crop}</span> · Moisture:{' '}
                      <span className="font-mono-tech text-sky-400">{Math.round(p.moisture * 100)}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-2.5">
                      <div className="h-full bg-emerald-500" style={{ width: `${Math.round(p.progress * 100)}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-800 bg-[#0d141c]/90 p-4">
                  <h3 className="font-display text-base font-bold text-white mb-3">Anaj Mandi Crop Prices</h3>
                  <div className="flex flex-col gap-2">
                    {Object.entries(CROP_INFO).map(([key, info]) => (
                      <div key={key} className="flex items-center justify-between text-xs border-b border-slate-800/80 pb-2">
                        <span className="font-semibold text-slate-200">{info.name}</span>
                        <span className="font-mono-tech text-emerald-400">
                          ₹{info.pricePerKg}/kg · Yield {info.yieldKg} kg
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0d141c]/90 p-4">
                  <h3 className="font-display text-base font-bold text-white mb-3">Real Estate & Properties</h3>
                  <div className="flex flex-col gap-2.5">
                    {PROPERTIES_CATALOG.map((prop) => {
                      const owned = saveState.ownedPropertyIds.includes(prop.id);
                      return (
                        <div key={prop.id} className="flex items-center justify-between gap-2 text-xs">
                          <div>
                            <div className="font-semibold text-white">{prop.name}</div>
                            <div className="text-slate-400">
                              {prop.location} · +₹{prop.passiveIncomePerMin.toLocaleString()}/min
                            </div>
                          </div>
                          {owned ? (
                            <span className="text-emerald-400 font-semibold">Owned</span>
                          ) : (
                            <button
                              onClick={() => onBuyProperty(prop.id)}
                              disabled={saveState.walletINR < prop.priceINR}
                              className="px-3 py-1.5 rounded bg-orange-500 hover:bg-orange-400 disabled:bg-slate-800 disabled:text-slate-500 font-bold text-slate-950"
                            >
                              ₹{prop.priceINR.toLocaleString('en-IN')}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'missions' && (
            <div className="max-w-4xl mx-auto flex flex-col gap-4">
              <h2 className="font-display text-2xl font-bold text-white">Career & Tractor Pulling Missions</h2>
              <div className="flex flex-col gap-3">
                {MISSIONS_LIST.map((m) => {
                  const done = saveState.completedMissionIds.includes(m.id);
                  return (
                    <div
                      key={m.id}
                      className="rounded-xl border border-slate-800 bg-[#0d141c]/90 p-4 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div>
                        <div className="text-xs text-orange-400 uppercase font-semibold">{m.mode.replace('_', ' ')}</div>
                        <h3 className="font-display text-lg font-bold text-white">{m.title}</h3>
                        <p className="text-xs text-slate-300 mt-1">{m.description}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono-tech text-sm font-bold text-emerald-400">
                          +₹{m.rewardINR.toLocaleString('en-IN')}
                        </span>
                        <button
                          onClick={() => onStartMission(m.id)}
                          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white"
                        >
                          {done ? 'Replay Mission' : 'Start Mission'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'multiplayer' && (
            <div className="max-w-4xl mx-auto flex flex-col gap-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">Live WebSocket Multiplayer Convoy</h2>
                <p className="text-sm text-slate-400">
                  Real server-authoritative WebSocket multiplayer running on port 3000. Join a room with friends and drive together in 3D.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-xl border border-slate-800 bg-[#0d141c]/90 p-5">
                <div className="flex flex-col gap-3">
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Driver Name</label>
                    <input
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Convoy Room ID</label>
                    <input
                      value={roomInput}
                      onChange={(e) => setRoomInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white font-mono-tech"
                    />
                  </div>
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      onClick={() => onConnectMultiplayer(roomInput, nameInput)}
                      className="px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white"
                    >
                      {mpConnected ? 'Reconnect Room' : 'Connect WebSocket Room'}
                    </button>
                    <span className="text-xs font-mono-tech text-slate-300">
                      Status: {mpConnected ? `Connected (${mpPeersCount + 1} online)` : 'Disconnected'}
                    </span>
                  </div>
                  {mpConnected && (
                    <button
                      onClick={() => onPlay('multiplayer', 'highway')}
                      className="px-4 py-2.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-xs font-bold text-slate-950"
                    >
                      Enter 3D Multiplayer Convoy
                    </button>
                  )}
                </div>

                <div className="flex flex-col gap-2 border border-slate-800 rounded-lg p-3 bg-slate-950/60">
                  <div className="text-xs font-semibold text-slate-400">Live Convoy Chat</div>
                  <div className="flex-1 min-h-[140px] max-h-[180px] overflow-y-auto flex flex-col gap-1.5 text-xs">
                    {mpChatLog.length === 0 ? (
                      <div className="text-slate-500">Connect to a room to send live messages to drivers.</div>
                    ) : (
                      mpChatLog.map((c, idx) => (
                        <div key={idx}>
                          <span className="text-orange-400 font-semibold">{c.name}: </span>
                          <span className="text-slate-200">{c.text}</span>
                        </div>
                      ))
                    )}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!chatInput.trim()) return;
                      onSendChat(chatInput);
                      setChatInput('');
                    }}
                    className="flex gap-2"
                  >
                    <input
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Say hello to convoy..."
                      className="flex-1 px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded bg-emerald-600 text-xs font-semibold text-white"
                    >
                      Send
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="max-w-5xl mx-auto flex flex-col gap-5">
              <h2 className="font-display text-2xl font-bold text-white">Graphics, Mobile Controls &amp; Environment</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Mobile Driving Controls & Sensitivity */}
                <div className="rounded-xl border border-slate-800 bg-[#0d141c]/90 p-5 flex flex-col gap-3.5">
                  <h3 className="font-display font-bold text-base text-white">Mobile Driving Controls</h3>
                  <div>
                    <div className="text-xs text-slate-400 mb-1.5">Steering Mode</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['wheel', 'tilt', 'buttons'] as const).map((m) => (
                        <button
                          key={m}
                          onClick={() => onControlSettingsChange({ steerMode: m })}
                          className={`py-2 rounded text-xs font-semibold capitalize ${
                            saveState.controlSettings.steerMode === m
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {m === 'wheel' ? '360° Wheel' : m}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400 mb-1.5">Control Handedness Layout</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        onClick={() => onControlSettingsChange({ handedness: 'right' })}
                        className={`py-2 rounded text-xs font-semibold ${
                          saveState.controlSettings.handedness === 'right'
                            ? 'bg-orange-500 text-slate-950 font-bold'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        Right-Handed
                      </button>
                      <button
                        onClick={() => onControlSettingsChange({ handedness: 'left' })}
                        className={`py-2 rounded text-xs font-semibold ${
                          saveState.controlSettings.handedness === 'left'
                            ? 'bg-orange-500 text-slate-950 font-bold'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        Left-Handed
                      </button>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>Steering Sensitivity</span>
                      <span className="font-mono-tech text-emerald-400">
                        {saveState.controlSettings.steeringSensitivity.toFixed(1)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.4}
                      max={2.0}
                      step={0.1}
                      value={saveState.controlSettings.steeringSensitivity}
                      onChange={(e) => onControlSettingsChange({ steeringSensitivity: Number(e.target.value) })}
                      className="w-full accent-emerald-500"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>Accelerator Sensitivity</span>
                      <span className="font-mono-tech text-emerald-400">
                        {saveState.controlSettings.acceleratorSensitivity.toFixed(1)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={2.0}
                      step={0.1}
                      value={saveState.controlSettings.acceleratorSensitivity}
                      onChange={(e) => onControlSettingsChange({ acceleratorSensitivity: Number(e.target.value) })}
                      className="w-full accent-emerald-500"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>Brake Sensitivity</span>
                      <span className="font-mono-tech text-red-400">
                        {saveState.controlSettings.brakeSensitivity.toFixed(1)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={2.0}
                      step={0.1}
                      value={saveState.controlSettings.brakeSensitivity}
                      onChange={(e) => onControlSettingsChange({ brakeSensitivity: Number(e.target.value) })}
                      className="w-full accent-red-500"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>Camera Sensitivity</span>
                      <span className="font-mono-tech text-sky-400">
                        {saveState.controlSettings.cameraSensitivity.toFixed(1)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.4}
                      max={2.0}
                      step={0.1}
                      value={saveState.controlSettings.cameraSensitivity}
                      onChange={(e) => onControlSettingsChange({ cameraSensitivity: Number(e.target.value) })}
                      className="w-full accent-sky-500"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>HUD Button Size</span>
                      <span className="font-mono-tech text-amber-400">
                        {Math.round(saveState.controlSettings.buttonScale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.8}
                      max={1.25}
                      step={0.05}
                      value={saveState.controlSettings.buttonScale}
                      onChange={(e) => onControlSettingsChange({ buttonScale: Number(e.target.value) })}
                      className="w-full accent-amber-500"
                    />
                  </div>
                </div>

                {/* Graphics & Audio */}
                <div className="rounded-xl border border-slate-800 bg-[#0d141c]/90 p-5 flex flex-col gap-4">
                  <h3 className="font-display font-bold text-base text-white">Graphics &amp; Audio</h3>
                  <div>
                    <div className="text-xs text-slate-400 mb-2">Graphics Quality Preset</div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(['low', 'medium', 'high', 'ultra'] as const).map((q) => (
                        <button
                          key={q}
                          onClick={() => onGraphicsChange(q, saveState.targetFPS)}
                          className={`py-2 rounded text-xs font-semibold capitalize ${
                            saveState.graphicsQuality === q
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400 mb-2">Target Frame Rate (High FPS Support)</div>
                    <div className="grid grid-cols-3 gap-2">
                      {([30, 60, 120] as const).map((fps) => (
                        <button
                          key={fps}
                          onClick={() => onGraphicsChange(saveState.graphicsQuality, fps)}
                          className={`py-2 rounded text-xs font-semibold ${
                            saveState.targetFPS === fps ? 'bg-orange-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {fps === 120 ? '120 FPS (Max)' : `${fps} FPS`}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>Master Audio Volume</span>
                      <span className="font-mono-tech">{Math.round(saveState.masterVolume * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={saveState.masterVolume}
                      onChange={(e) =>
                        onUpdateSave((p) => ({ ...p, masterVolume: Number(e.target.value) }))
                      }
                      className="w-full accent-orange-500"
                    />
                  </div>
                </div>

                {/* Weather & Time */}
                <div className="rounded-xl border border-slate-800 bg-[#0d141c]/90 p-5 flex flex-col gap-4">
                  <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
                    <CloudRain className="w-4 h-4 text-sky-400" />
                    Dynamic Weather, Season &amp; Time
                  </h3>
                  <div>
                    <div className="text-xs text-slate-400 mb-2">Weather Condition</div>
                    <div className="flex flex-wrap gap-1.5">
                      {(['clear', 'rain', 'heavy_rain', 'thunderstorm', 'fog'] as const).map((w) => (
                        <button
                          key={w}
                          onClick={() => onWeatherChange(w)}
                          className={`px-3 py-1.5 rounded text-xs font-semibold capitalize ${
                            weather === w ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {w.replace('_', ' ')}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400 mb-2">Season</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['harvest_winter', 'monsoon', 'summer'] as const).map((s) => (
                        <button
                          key={s}
                          onClick={() => onSeasonChange(s)}
                          className={`py-2 rounded text-xs font-semibold capitalize ${
                            season === s ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {s.replace('_', ' ')}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400 mb-2">Festival &amp; Atmosphere Mode</div>
                    <div className="flex flex-wrap gap-1.5">
                      {(['normal', 'holi', 'diwali', 'snow', 'sandstorm'] as const).map((f) => (
                        <button
                          key={f}
                          onClick={() => onFestivalChange(f)}
                          className={`px-3 py-1.5 rounded text-xs font-semibold capitalize ${
                            festivalMode === f ? 'bg-orange-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>Time of Day</span>
                      <span className="font-mono-tech">{Math.floor(timeOfDay)}:00</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={23.5}
                      step={0.5}
                      value={timeOfDay}
                      onChange={(e) => onTimeChange(Number(e.target.value))}
                      className="w-full accent-amber-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'unity' && <UnityProjectStudio />}
        </main>
      </div>
    </div>
  );
}
