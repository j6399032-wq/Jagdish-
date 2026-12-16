import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  ChevronDown,
  ChevronUp,
  Compass,
  DoorOpen,
  Flame,
  Fuel,
  Gauge,
  Lightbulb,
  Maximize2,
  Music,
  Pause,
  Plane,
  Power,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Sprout,
  Swords,
  Users,
  Volume2,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  BUMPER_OPTIONS,
  CROP_INFO,
  FRONT_TIRE_OPTIONS,
  REAR_TIRE_OPTIONS,
  ROOF_OPTIONS,
  TRACTOR_ATTACHMENTS,
  VEHICLE_CATALOG,
  type BumperStyle,
  type CropType,
  type FestivalMode,
  type FrontTireStyle,
  type RearTireStyle,
  type RoofStyle,
  type TractorAttachmentType,
} from '../game/catalog';
import type { CameraMode, HeadlightMode, HudSnapshot, TransmissionMode } from '../game/GameEngine';
import type { ControlSettings, PlayerSaveState, SteerModeType, VehicleCustomization } from '../game/saveManager';
import { MiniMapWidget, type GpsTarget } from './MiniMapWidget';

interface MobileControlsHUDProps {
  hud: HudSnapshot;
  saveState: PlayerSaveState;
  toastMessage: string | null;
  activeMissionTitle: string | null;
  gpsTarget: GpsTarget | null;
  onThrottleChange: (v: number) => void;
  onBrakePedalChange: (v: number) => void;
  onSteerChange: (v: number) => void;
  onToggleHandbrake: () => void;
  onSetTransMode: (mode: TransmissionMode) => void;
  onToggleManualTrans: () => void;
  onGearShift: (delta: number) => void;
  onClutchChange: (active: boolean) => void;
  onLeftBrakeChange: (active: boolean) => void;
  onRightBrakeChange: (active: boolean) => void;
  onFrontBrakeChange: (active: boolean) => void;
  onRearBrakeChange: (active: boolean) => void;
  onGasBoostChange: (active: boolean) => void;
  onHornChange: (active: boolean) => void;
  onFlyVerticalChange: (v: number) => void;
  onCameraSwitch: (target?: CameraMode) => void;
  onCameraOrbit: (dyaw: number, dpitch: number, dzoom?: number) => void;
  onToggleEngine: () => void;
  onToggleHeadlights: () => void;
  onSetHeadlightMode: (mode: HeadlightMode) => void;
  onToggleWorkLights: () => void;
  onToggleLeftIndicator: () => void;
  onToggleRightIndicator: () => void;
  onToggleHazard: () => void;
  onToggleInteriorLight: () => void;
  onToggleDoors: () => void;
  onToggleWindows: () => void;
  onTogglePto: () => void;
  onToggleRotavator: () => void;
  onToggleRotor: () => void;
  onHeliTakeOff: () => void;
  onHeliLand: () => void;
  onResetVehicle: () => void;
  onToggleEnterExit: () => void;
  onToggleImplement: () => void;
  onToggleTrolleyTip: () => void;
  onToggleFlyingMode: () => void;
  onToggleTorsionMode: () => void;
  onToggleDiffLock: () => void;
  onCycleSuspension: () => void;
  onEquipAttachment: (att: TractorAttachmentType) => void;
  onUpdateMods: (patch: Partial<VehicleCustomization>) => void;
  onControlSettingsChange: (patch: Partial<ControlSettings>) => void;
  onFarmingAction: (crop: CropType) => void;
  onRefuelRepair: () => void;
  onToggleTochanDuel: () => void;
  onToggleKafla: () => void;
  onTogglePoliceChase: () => void;
  onToggleDjBeat: () => void;
  onFestivalChange: (f: FestivalMode) => void;
  onQuickSwitchVehicle: (vehicleId: string) => void;
  onOpenMap: () => void;
  onOpenControlSettings: () => void;
  onPause: () => void;
}

const CAMERA_LABELS: { id: CameraMode; label: string }[] = [
  { id: 'third_person', label: '3rd Person' },
  { id: 'driver', label: 'Driver POV' },
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'front', label: 'Bumper Front' },
  { id: 'rear', label: 'Rear Hitch' },
  { id: 'top', label: 'Top Overhead' },
  { id: 'cinematic', label: 'Cinematic' },
  { id: 'drone', label: 'Drone Free' },
];

export function MobileControlsHUD({
  hud,
  saveState,
  toastMessage,
  activeMissionTitle,
  gpsTarget,
  onThrottleChange,
  onBrakePedalChange,
  onSteerChange,
  onToggleHandbrake,
  onSetTransMode,
  onToggleManualTrans,
  onGearShift,
  onClutchChange,
  onLeftBrakeChange,
  onRightBrakeChange,
  onFrontBrakeChange,
  onRearBrakeChange,
  onGasBoostChange,
  onHornChange,
  onFlyVerticalChange,
  onCameraSwitch,
  onCameraOrbit,
  onToggleEngine,
  onToggleHeadlights,
  onSetHeadlightMode,
  onToggleWorkLights,
  onToggleLeftIndicator,
  onToggleRightIndicator,
  onToggleHazard,
  onToggleInteriorLight,
  onToggleDoors,
  onToggleWindows,
  onTogglePto,
  onToggleRotavator,
  onToggleRotor,
  onHeliTakeOff,
  onHeliLand,
  onResetVehicle,
  onToggleEnterExit,
  onToggleImplement,
  onToggleTrolleyTip,
  onToggleFlyingMode,
  onToggleTorsionMode,
  onToggleDiffLock,
  onCycleSuspension,
  onEquipAttachment,
  onUpdateMods,
  onControlSettingsChange,
  onFarmingAction,
  onRefuelRepair,
  onToggleTochanDuel,
  onToggleKafla,
  onTogglePoliceChase,
  onToggleDjBeat,
  onFestivalChange,
  onQuickSwitchVehicle,
  onOpenMap,
  onOpenControlSettings,
  onPause,
}: MobileControlsHUDProps) {
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [modsDrawerOpen, setModsDrawerOpen] = useState(false);
  const [lightsDrawerOpen, setLightsDrawerOpen] = useState(false);
  const [cameraPickerOpen, setCameraPickerOpen] = useState(false);
  const [selectedSeed, setSelectedSeed] = useState<Exclude<CropType, 'none'>>('wheat');

  // True 360-degree Steering Wheel state (-360..+360 deg) with circular rim tracking + auto-return
  const [wheelDeg, setWheelDeg] = useState(0);
  const [isDraggingWheel, setIsDraggingWheel] = useState(false);
  const wheelElRef = useRef<HTMLDivElement | null>(null);
  const lastRimAngleRef = useRef<number | null>(null);
  const wheelDegRef = useRef(0);
  const lastPointerXRef = useRef(0);

  // Touch Camera Orbit & Pinch Zoom state
  const activeCamPointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const prevPinchDist = useRef<number | null>(null);

  // Tilt Steering sensor state
  const [tiltNorm, setTiltNorm] = useState(0);

  const ctrl = saveState.controlSettings ?? {
    steerMode: saveState.useSteeringWheel ? 'wheel' : 'buttons',
    handedness: 'right',
    steeringSensitivity: 1,
    acceleratorSensitivity: 1,
    brakeSensitivity: 1,
    cameraSensitivity: 1,
    buttonScale: 1,
  };
  const steerMode: SteerModeType = ctrl.steerMode;
  const activeVehicle = VEHICLE_CATALOG.find((v) => v.id === saveState.activeVehicleId) ?? VEHICLE_CATALOG[0];
  const isTractor = activeVehicle.category === 'tractor';
  const isBike = activeVehicle.wheelConfig === 'bike';
  const isHeli = activeVehicle.wheelConfig === 'heli';
  const effectiveHp = Math.round(activeVehicle.horsepower * (1 + (hud.powerLevel - 1) * 0.25));

  // Smooth spring auto-return for 360 steering wheel when released
  useEffect(() => {
    if (isDraggingWheel || steerMode !== 'wheel') return;
    if (Math.abs(wheelDegRef.current) < 0.5) {
      if (wheelDegRef.current !== 0) {
        wheelDegRef.current = 0;
        setWheelDeg(0);
        onSteerChange(0);
      }
      return;
    }
    let raf = 0;
    const step = () => {
      const next = wheelDegRef.current * 0.78;
      if (Math.abs(next) < 1.2) {
        wheelDegRef.current = 0;
        setWheelDeg(0);
        onSteerChange(0);
      } else {
        wheelDegRef.current = next;
        setWheelDeg(next);
        onSteerChange(Math.max(-1, Math.min(1, next / 360)));
        raf = requestAnimationFrame(step);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [isDraggingWheel, steerMode, onSteerChange]);

  // DeviceOrientation Tilt Steering listener when steerMode === 'tilt'
  useEffect(() => {
    if (steerMode !== 'tilt') return;
    const onOrientation = (ev: DeviceOrientationEvent) => {
      // In landscape mode, beta reflects left-right phone tilt (-45..+45 deg)
      const isLandscape = window.innerWidth >= window.innerHeight;
      const rawAngle = isLandscape ? (ev.beta ?? 0) : (ev.gamma ?? 0);
      const norm = Math.max(-1, Math.min(1, rawAngle / 32));
      const deadzoned = Math.abs(norm) < 0.06 ? 0 : norm;
      setTiltNorm(deadzoned);
      onSteerChange(deadzoned);
    };
    window.addEventListener('deviceorientation', onOrientation);
    return () => {
      window.removeEventListener('deviceorientation', onOrientation);
      setTiltNorm(0);
      onSteerChange(0);
    };
  }, [steerMode, onSteerChange]);

  const handleLandscapeFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
        await (screen.orientation as unknown as { lock?: (o: string) => Promise<void> })?.lock?.('landscape');
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Optional on desktop browsers
    }
  };

  // 360-degree Circular Rim + Horizontal Assist Wheel Pointer Handlers
  const handleWheelPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingWheel(true);
    lastPointerXRef.current = e.clientX;
    if (wheelElRef.current) {
      const rect = wheelElRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      lastRimAngleRef.current = Math.hypot(dx, dy) > 14 ? Math.atan2(dy, dx) : null;
    }
  };

  const handleWheelPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingWheel || !wheelElRef.current) return;
    e.stopPropagation();
    const rect = wheelElRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);

    let deltaDeg = 0;
    if (dist > 14) {
      const angle = Math.atan2(dy, dx);
      if (lastRimAngleRef.current !== null) {
        let diff = angle - lastRimAngleRef.current;
        if (diff > Math.PI) diff -= Math.PI * 2;
        if (diff < -Math.PI) diff += Math.PI * 2;
        deltaDeg = (diff * 180) / Math.PI;
      }
      lastRimAngleRef.current = angle;
    } else {
      deltaDeg = (e.clientX - lastPointerXRef.current) * 2.2;
      lastRimAngleRef.current = null;
    }
    lastPointerXRef.current = e.clientX;

    const nextDeg = Math.max(-360, Math.min(360, wheelDegRef.current + deltaDeg));
    wheelDegRef.current = nextDeg;
    setWheelDeg(nextDeg);
    onSteerChange(Math.max(-1, Math.min(1, nextDeg / 360)));
  };

  const handleWheelPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    setIsDraggingWheel(false);
    lastRimAngleRef.current = null;
  };

  // Full-Viewport Camera Touch Orbit & Pinch/Wheel Zoom Handlers
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    activeCamPointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture(e.pointerId);
    if (activeCamPointers.current.size === 2) {
      const pts = Array.from(activeCamPointers.current.values());
      prevPinchDist.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const prev = activeCamPointers.current.get(e.pointerId);
    if (!prev) return;
    activeCamPointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activeCamPointers.current.size === 1) {
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      onCameraOrbit(-dx * 0.006, dy * 0.004, 0);
    } else if (activeCamPointers.current.size === 2) {
      const pts = Array.from(activeCamPointers.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (prevPinchDist.current !== null) {
        const delta = prevPinchDist.current - dist;
        onCameraOrbit(0, 0, delta * 0.004);
      }
      prevPinchDist.current = dist;
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    activeCamPointers.current.delete(e.pointerId);
    if (activeCamPointers.current.size < 2) prevPinchDist.current = null;
  };

  const getFarmActionLabel = () => {
    if (hud.nearMandi && hud.trolleyCargoKg > 0) {
      return `Sell ${hud.trolleyCargoKg} kg Cargo`;
    }
    if (!hud.nearestPlot) return null;
    switch (hud.nearestPlot.stage) {
      case 'raw':
        return 'Plough Soil';
      case 'ploughed':
        return `Sow ${CROP_INFO[selectedSeed].name}`;
      case 'sown':
        return 'Irrigate Field';
      case 'irrigated':
      case 'growing':
        return `Water (${Math.round(hud.nearestPlot.progress * 100)}%)`;
      case 'harvest_ready':
        return `Harvest ${hud.nearestPlot.crop.toUpperCase()}`;
    }
  };

  const farmActionText = getFarmActionLabel();

  // Analog Dashboard needle calculations (-125deg to +125deg sweep)
  const maxGaugeKmh = Math.max(80, Math.ceil(activeVehicle.topSpeedKmh / 20) * 20);
  const speedRatio = Math.min(1, hud.speedKmh / maxGaugeKmh);
  const speedNeedleDeg = -125 + speedRatio * 250;
  const rpmNeedleDeg = -125 + Math.min(1, hud.rpmNormalized) * 250;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2 sm:p-3 overflow-hidden">
      {/* Transparent Touch-Orbit Layer over empty 3D viewport space */}
      <div
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        onWheel={(e) => onCameraOrbit(0, 0, e.deltaY * 0.0008)}
        className="pointer-events-auto absolute inset-0 touch-none"
      />

      {/* TOP BAR HUD (Edges only — center viewport stays 100% open) */}
      <div className="relative z-10 flex items-start justify-between gap-2">
        {/* Top-Left: Quick Vehicle Utility Controls + Engine + 7-Camera + Lights + Reset */}
        <div className="flex flex-col items-start gap-1.5">
          <div className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-xl border border-slate-700/90 bg-[#0b1016] p-1.5 shadow-xl">
            <button
              onClick={onToggleEngine}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold transition-colors ${
                hud.engineOn
                  ? 'bg-emerald-600 text-white'
                  : 'bg-red-950/90 border border-red-500/60 text-red-200'
              }`}
              title="Start / Stop Engine"
              aria-label="Toggle Engine Ignition"
            >
              <Power className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{hud.engineOn ? 'ENG ON' : 'ENG OFF'}</span>
            </button>

            <button
              onPointerDown={() => onHornChange(true)}
              onPointerUp={() => onHornChange(false)}
              onPointerLeave={() => onHornChange(false)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-amber-400 active:text-slate-950 px-2 py-1.5 text-[11px] font-bold text-amber-300 touch-none"
              title="Horn (H)"
              aria-label="Vehicle Horn"
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => {
                setLightsDrawerOpen((v) => !v);
                setCameraPickerOpen(false);
              }}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold ${
                lightsDrawerOpen || hud.headlightsOn || hud.hazardLights
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
              }`}
              title="Headlights, Indicators & Doors"
              aria-label="Lights and Doors Menu"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Lights</span>
            </button>

            <button
              onClick={() => {
                setCameraPickerOpen((v) => !v);
                setLightsDrawerOpen(false);
              }}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold ${
                cameraPickerOpen ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700 text-sky-300'
              }`}
              title="Switch Camera View (8 Angles)"
              aria-label="Switch Camera View"
            >
              <Camera className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {CAMERA_LABELS.find((c) => c.id === hud.cameraMode)?.label.split(' ')[0]}
              </span>
            </button>

            <button
              onClick={onToggleEnterExit}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 px-2 py-1.5 text-[11px] font-bold text-emerald-300"
              title="Enter / Exit Vehicle (E)"
              aria-label="Enter or Exit Vehicle"
            >
              <DoorOpen className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={onResetVehicle}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 px-2 py-1.5 text-[11px] font-bold text-slate-200"
              title="Reset Vehicle Upright"
              aria-label="Reset Vehicle Upright"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <span className="px-1.5 text-[10px] font-mono-tech font-bold text-emerald-400">
              ₹{saveState.walletINR.toLocaleString('en-IN')}
            </span>
          </div>

          {/* Lights, Indicators, Doors & Windows Popover (Top-Left Edge) */}
          {lightsDrawerOpen && (
            <div className="pointer-events-auto rounded-xl border border-slate-700 bg-[#0b1016] p-2.5 shadow-2xl flex flex-col gap-2 w-64">
              <div className="text-[10px] font-bold uppercase text-slate-400">
                Lighting & Indicator Controls
              </div>
              <div className="grid grid-cols-4 gap-1">
                {(['off', 'parking', 'low', 'high'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => onSetHeadlightMode(m)}
                    className={`py-1.5 rounded text-[10px] font-bold uppercase ${
                      hud.headlightMode === m
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button
                  onClick={onToggleLeftIndicator}
                  className={`py-1.5 rounded text-[11px] font-bold ${
                    hud.leftIndicator ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200'
                  }`}
                >
                  ◀ Left
                </button>
                <button
                  onClick={onToggleHazard}
                  className={`py-1.5 rounded text-[11px] font-bold ${
                    hud.hazardLights ? 'bg-red-500 text-white' : 'bg-slate-800 text-red-300'
                  }`}
                >
                  ⚠ Hazard
                </button>
                <button
                  onClick={onToggleRightIndicator}
                  className={`py-1.5 rounded text-[11px] font-bold ${
                    hud.rightIndicator ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200'
                  }`}
                >
                  Right ▶
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1 border-t border-slate-800 pt-1.5">
                <button
                  onClick={onToggleInteriorLight}
                  className={`py-1.5 rounded text-[10px] font-bold ${
                    hud.interiorLightOn ? 'bg-amber-300 text-slate-950' : 'bg-slate-800 text-slate-200'
                  }`}
                >
                  Cabin Light
                </button>
                <button
                  onClick={onToggleDoors}
                  className={`py-1.5 rounded text-[10px] font-bold ${
                    hud.doorsOpen ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-200'
                  }`}
                >
                  Doors {hud.doorsOpen ? 'Open' : 'Shut'}
                </button>
                <button
                  onClick={onToggleWindows}
                  className={`py-1.5 rounded text-[10px] font-bold ${
                    hud.windowsDown ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-200'
                  }`}
                >
                  Window {hud.windowsDown ? 'Down' : 'Up'}
                </button>
              </div>
            </div>
          )}

          {/* 8-View Camera Selector Popover (Top-Left Edge) */}
          {cameraPickerOpen && (
            <div className="pointer-events-auto rounded-xl border border-slate-700 bg-[#0b1016] p-2.5 shadow-2xl flex flex-col gap-1.5 w-60">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-400">
                <span>Camera Angles ({CAMERA_LABELS.length} Views)</span>
                <button onClick={() => onCameraSwitch()} className="text-sky-400 hover:underline">
                  Next
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {CAMERA_LABELS.map((cam) => (
                  <button
                    key={cam.id}
                    onClick={() => {
                      onCameraSwitch(cam.id);
                      setCameraPickerOpen(false);
                    }}
                    className={`px-2 py-1.5 rounded text-[11px] font-semibold text-left ${
                      hud.cameraMode === cam.id
                        ? 'bg-sky-500 text-slate-950 font-bold'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                    }`}
                  >
                    {cam.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Non-intrusive Edge Status / Mission Notification */}
          {(toastMessage || activeMissionTitle) && (
            <div className="flex flex-col gap-1 max-w-xs">
              {activeMissionTitle && (
                <div className="rounded-lg border border-orange-500/50 bg-[#0b1016] px-2.5 py-1 text-[11px] text-orange-200 shadow">
                  {activeMissionTitle}
                  {hud.missionDistanceM !== null && (
                    <span className="ml-1.5 font-mono-tech text-orange-400">({hud.missionDistanceM}m)</span>
                  )}
                </div>
              )}
              {toastMessage && (
                <div className="rounded-lg border border-emerald-500/50 bg-[#0a130e] px-2.5 py-1 text-[11px] font-medium text-emerald-200 shadow">
                  {toastMessage}
                </div>
              )}
            </div>
          )}
        </div>

        {/* TOP-CENTER EDGE: Compact Tochan Tug-of-War Meter & Active Signature Mode Strip */}
        {(hud.tochanActive || hud.kaflaActive || hud.policeChaseActive || hud.djActive) && (
          <div className="pointer-events-auto hidden sm:flex flex-col items-center gap-1">
            {hud.tochanActive && (
              <div
                data-testid="tochan-duel-meter"
                className="rounded-xl border border-orange-500/70 bg-[#0b1016] px-3 py-1.5 shadow-xl flex items-center gap-3"
              >
                <span className="text-[11px] font-display font-bold text-orange-300 whitespace-nowrap">
                  TOCHAN vs {hud.tochanOpponentName}
                </span>
                <div className="relative w-32 h-2.5 rounded bg-slate-800 border border-slate-700 overflow-hidden">
                  <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-white/60" />
                  <div
                    className={`h-full transition-all ${
                      hud.tochanProgress >= 0 ? 'bg-emerald-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${Math.round(((hud.tochanProgress + 1) / 2) * 100)}%` }}
                  />
                </div>
                <span className="font-mono-tech text-[10px] font-bold text-slate-200 uppercase">
                  {hud.tochanOutcome === 'ongoing' ? `${Math.round(hud.tochanProgress * 100)}%` : hud.tochanOutcome}
                </span>
                <button
                  onClick={onToggleTochanDuel}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-200"
                >
                  Exit
                </button>
              </div>
            )}
            {(hud.kaflaActive || hud.policeChaseActive || hud.djActive) && (
              <div className="flex items-center gap-1.5 text-[10px] font-bold">
                {hud.kaflaActive && (
                  <span className="rounded border border-amber-500/60 bg-[#0b1016] px-2 py-0.5 text-amber-300">
                    KAFLA x{hud.kaflaCount}
                  </span>
                )}
                {hud.policeChaseActive && (
                  <span className="rounded border border-red-500/70 bg-[#0b1016] px-2 py-0.5 text-red-300">
                    POLICE WANTED ★{hud.wantedLevel}
                  </span>
                )}
                {hud.djActive && (
                  <span className="rounded border border-cyan-500/70 bg-[#0b1016] px-2 py-0.5 text-cyan-300">
                    DJ DHOL RGB
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {/* Top-Right: Toolbar + Working GPS Mini-Map + Docked Mods Drawer */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1">
            <select
              value={saveState.activeVehicleId}
              onChange={(e) => onQuickSwitchVehicle(e.target.value)}
              aria-label="Quick Switch Vehicle"
              className="rounded-lg border border-slate-700 bg-[#0b1016] px-2 py-1.5 text-[11px] font-semibold text-slate-100 focus:outline-none focus:border-orange-500 max-w-[120px] sm:max-w-[145px]"
            >
              {VEHICLE_CATALOG.filter((v) => saveState.ownedVehicleIds.includes(v.id)).map((v) => (
                <option key={v.id} value={v.id}>
                  #{v.index} {v.name}
                </option>
              ))}
            </select>
            <button
              onClick={() => setModsDrawerOpen((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-colors ${
                modsDrawerOpen
                  ? 'border-amber-400 bg-amber-400 text-slate-950'
                  : 'border-slate-700 bg-[#0b1016] hover:bg-slate-800 text-amber-300'
              }`}
              title="Mods: Tochan, Kafla, Police, DJ, Festival, Tyres, Power"
              aria-label="Open Mods Drawer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Mods</span>
            </button>
            <button
              onClick={onOpenControlSettings}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0b1016] hover:bg-slate-800 px-2 py-1.5 text-[11px] font-semibold text-sky-300"
              title="Control Sensitivity & Layout Settings"
              aria-label="Control Settings"
            >
              <Compass className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleLandscapeFullscreen}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0b1016] hover:bg-slate-800 px-2 py-1.5 text-[11px] font-semibold text-slate-100"
              title="Fullscreen"
              aria-label="Toggle Fullscreen"
            >
              <Maximize2 className="w-3.5 h-3.5 text-slate-300" />
            </button>
            <button
              onClick={onPause}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0b1016] hover:bg-slate-800 px-2 py-1.5 text-[11px] font-semibold text-orange-300"
              aria-label="Open Main Menu"
            >
              <Pause className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Menu</span>
            </button>
          </div>

          {/* Working Top-Right GPS Mini-Map */}
          {!modsDrawerOpen && (
            <MiniMapWidget
              playerX={hud.playerX}
              playerZ={hud.playerZ}
              playerRotY={hud.playerRotY}
              gpsTarget={gpsTarget}
              onOpenFullMap={onOpenMap}
            />
          )}

          {/* RIGHT-SIDE DOCKED MODS & TRACTOR OPTIONS DRAWER */}
          {modsDrawerOpen && (
            <div className="w-[310px] sm:w-[360px] max-h-[58vh] overflow-y-auto rounded-xl border border-slate-700/90 bg-[#0b1016] p-3 shadow-2xl flex flex-col gap-3">
              <div>
                <div className="text-[11px] font-bold text-slate-400 uppercase mb-1.5">
                  Tractor & Stunt Modes
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={onToggleTorsionMode}
                    className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                      hud.torsionMode ? 'bg-orange-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700 text-orange-300'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5" />
                    {hud.torsionMode ? 'Tochan: ON' : 'Tochan Mode'}
                  </button>
                  <button
                    onClick={onToggleFlyingMode}
                    className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                      hud.flyingMode ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700 text-sky-300'
                    }`}
                  >
                    <Plane className="w-3.5 h-3.5" />
                    {hud.flyingMode ? 'Fly: ON' : 'Fly Mode'}
                  </button>
                  <button
                    onClick={onToggleDiffLock}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
                      hud.diffLock ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    4x4 Lock: {hud.diffLock ? 'ON' : 'OFF'}
                  </button>
                  <button
                    onClick={onCycleSuspension}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 capitalize"
                  >
                    Lift: {hud.suspensionLift}
                  </button>
                  <button
                    onClick={onToggleWorkLights}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
                      hud.workLightsOn ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200'
                    }`}
                  >
                    Roof LEDs
                  </button>
                  {hud.activeAttachment === 'trolley' && (
                    <button
                      onClick={onToggleTrolleyTip}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
                        hud.trolleyTipped ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-amber-300'
                      }`}
                    >
                      {hud.trolleyTipped ? 'Lower Trolley' : 'Tip Trolley'}
                    </button>
                  )}
                </div>
              </div>

              {/* Indian Vehicles Simulator 3D Signature Modes */}
              <div className="border-t border-slate-800 pt-2">
                <div className="text-[11px] font-bold text-slate-400 uppercase mb-1.5">
                  Tochan, Kafla, Police &amp; DJ Mods
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={onToggleTochanDuel}
                    className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                      hud.tochanActive ? 'bg-orange-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700 text-orange-300'
                    }`}
                  >
                    <Swords className="w-3.5 h-3.5" />
                    {hud.tochanActive ? 'Stop Tochan' : 'Tochan Duel'}
                  </button>
                  <button
                    onClick={onToggleKafla}
                    className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                      hud.kaflaActive ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 hover:bg-slate-700 text-amber-300'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    {hud.kaflaActive ? 'Kafla: ON' : 'Kafla Convoy'}
                  </button>
                  <button
                    onClick={onTogglePoliceChase}
                    className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                      hud.policeChaseActive ? 'bg-red-600 text-white' : 'bg-slate-800 hover:bg-slate-700 text-red-300'
                    }`}
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    {hud.policeChaseActive ? 'Clear Police' : 'Police Chase'}
                  </button>
                  <button
                    onClick={onToggleDjBeat}
                    className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                      hud.djActive ? 'bg-cyan-400 text-slate-950' : 'bg-slate-800 hover:bg-slate-700 text-cyan-300'
                    }`}
                  >
                    <Music className="w-3.5 h-3.5" />
                    {hud.djActive ? 'DJ Beat: ON' : 'DJ Sound (M)'}
                  </button>
                </div>
                <div className="mt-2">
                  <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase mb-1">
                    <Sparkles className="w-3 h-3 text-amber-400" />
                    Festival Atmosphere
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {(['normal', 'holi', 'diwali', 'snow', 'sandstorm'] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => onFestivalChange(f)}
                        className={`py-1 rounded text-[10px] font-bold capitalize ${
                          hud.festivalMode === f
                            ? 'bg-orange-500 text-slate-950'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                        }`}
                      >
                        {f === 'sandstorm' ? 'Dust' : f}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-800 pt-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-300 mb-1.5">
                  <span className="flex items-center gap-1">
                    <Gauge className="w-3.5 h-3.5 text-emerald-400" />
                    Power Tuning (Stage 1–5)
                  </span>
                  <span className="font-mono-tech text-emerald-400">{effectiveHp} HP</span>
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <button
                      key={lvl}
                      onClick={() => onUpdateMods({ engineLevel: lvl })}
                      className={`py-1.5 rounded text-xs font-bold ${
                        hud.powerLevel === lvl
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                      }`}
                    >
                      S{lvl}
                    </button>
                  ))}
                </div>
              </div>

              {isTractor && (
                <>
                  <div className="border-t border-slate-800 pt-2">
                    <div className="text-[11px] font-bold text-slate-400 uppercase mb-1.5">
                      Front Tyres
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {FRONT_TIRE_OPTIONS.map((t) => (
                        <button
                          key={t.id}
                          onClick={() => onUpdateMods({ frontTireStyle: t.id as FrontTireStyle })}
                          className={`px-2 py-1.5 rounded text-[11px] font-semibold text-left ${
                            hud.frontTireStyle === t.id
                              ? 'bg-amber-400 text-slate-950 font-bold'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                          }`}
                        >
                          {t.name.split(' ').slice(0, 2).join(' ')}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-slate-800 pt-2">
                    <div className="text-[11px] font-bold text-slate-400 uppercase mb-1.5">
                      Rear Tyres
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {REAR_TIRE_OPTIONS.map((t) => (
                        <button
                          key={t.id}
                          onClick={() => onUpdateMods({ rearTireStyle: t.id as RearTireStyle })}
                          className={`px-2 py-1.5 rounded text-[11px] font-semibold text-left ${
                            hud.rearTireStyle === t.id
                              ? 'bg-amber-400 text-slate-950 font-bold'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                          }`}
                        >
                          {t.id === 'dual_tyre' ? 'Dual Twin (Jodwa)' : t.name.split(' ').slice(0, 2).join(' ')}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-slate-800 pt-2 grid grid-cols-2 gap-2">
                    <div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase mb-1">Bumper</div>
                      <div className="flex flex-col gap-1">
                        {BUMPER_OPTIONS.map((b) => (
                          <button
                            key={b.id}
                            onClick={() => onUpdateMods({ bumperStyle: b.id as BumperStyle })}
                            className={`px-2 py-1 rounded text-[11px] font-semibold text-left ${
                              hud.bumperStyle === b.id
                                ? 'bg-orange-500 text-slate-950'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {b.name.split(' ').slice(0, 2).join(' ')}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase mb-1">Roof / DJ</div>
                      <div className="flex flex-col gap-1">
                        {ROOF_OPTIONS.map((r) => (
                          <button
                            key={r.id}
                            onClick={() => onUpdateMods({ roofStyle: r.id as RoofStyle })}
                            className={`px-2 py-1 rounded text-[11px] font-semibold text-left ${
                              hud.roofStyle === r.id
                                ? 'bg-sky-500 text-slate-950'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {r.name.split(' ').slice(0, 2).join(' ')}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {activeVehicle.supportsAttachments && (
                <div className="border-t border-slate-800 pt-2">
                  <div className="text-[11px] font-bold text-slate-400 uppercase mb-1.5">
                    Trolley & Implements
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {TRACTOR_ATTACHMENTS.map((att) => (
                      <button
                        key={att.id}
                        onClick={() => onEquipAttachment(att.id)}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold ${
                          hud.activeAttachment === att.id
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                        }`}
                      >
                        {att.id === 'none' ? 'Unhitch' : att.name.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM DOCK: Contextual prompts + Analog/Digital Dashboard + Steering & Pedals */}
      <div className="relative z-10 flex flex-col items-center gap-1">
        {/* Contextual Prompts (Docked cleanly at bottom above controls — CENTER SCREEN STAYS CLEAR) */}
        {(hud.onFootPrompt || hud.nearFuelStation || farmActionText) && (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
            {hud.onFootPrompt && (
              <button
                onClick={onToggleEnterExit}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-lg"
              >
                <DoorOpen className="w-3.5 h-3.5" />
                {hud.onFootPrompt}
              </button>
            )}
            {hud.nearFuelStation && (
              <button
                onClick={onRefuelRepair}
                className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-lg"
              >
                <Fuel className="w-3.5 h-3.5" />
                Refuel Diesel, Gas & Repair
              </button>
            )}
            {farmActionText && (
              <div className="flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-[#0b1016] px-2.5 py-1.5 shadow-lg">
                {hud.nearestPlot?.stage === 'ploughed' && (
                  <div className="flex items-center gap-1">
                    {(['wheat', 'rice', 'cotton', 'sugarcane'] as const).map((c) => (
                      <button
                        key={c}
                        onClick={() => setSelectedSeed(c)}
                        className={`px-2 py-0.5 rounded text-[11px] font-medium capitalize ${
                          selectedSeed === c ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  onClick={() => onFarmingAction(selectedSeed)}
                  className="inline-flex items-center gap-1 rounded bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1 text-xs font-bold text-white"
                >
                  <Sprout className="w-3.5 h-3.5" />
                  {farmActionText}
                </button>
              </div>
            )}
          </div>
        )}

        <button
          onClick={() => setControlsCollapsed((v) => !v)}
          className="pointer-events-auto inline-flex items-center gap-1 rounded-t-lg border border-b-0 border-slate-700/80 bg-[#0b1016] px-3 py-0.5 text-[10px] font-medium text-slate-400 hover:text-white"
        >
          {controlsCollapsed ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          {controlsCollapsed ? 'Show Controls' : 'Hide Controls'}
        </button>

        {!controlsCollapsed && (
          <div
            className={`pointer-events-auto w-full flex items-end justify-between gap-2 ${
              ctrl.handedness === 'left' ? 'flex-row-reverse' : 'flex-row'
            }`}
          >
            {/* STEERING CONTROLLER: 360° Wheel | Tilt Sensor | Directional Buttons */}
            <div
              className="flex flex-col items-start gap-1.5 origin-bottom-left"
              style={{ transform: `scale(${ctrl.buttonScale})` }}
            >
              <div className="flex items-center gap-1 rounded-lg border border-slate-700/90 bg-[#0b1016] p-0.5">
                {(['wheel', 'tilt', 'buttons'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => {
                      onControlSettingsChange({ steerMode: m });
                      wheelDegRef.current = 0;
                      setWheelDeg(0);
                      onSteerChange(0);
                    }}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      steerMode === m ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              {steerMode === 'wheel' && (
                <div className="relative flex flex-col items-center">
                  <div
                    ref={wheelElRef}
                    onPointerDown={handleWheelPointerDown}
                    onPointerMove={handleWheelPointerMove}
                    onPointerUp={handleWheelPointerUp}
                    onPointerCancel={handleWheelPointerUp}
                    className="relative w-20 h-20 [@media(min-height:520px)]:w-32 [@media(min-height:520px)]:h-32 sm:[@media(min-height:520px)]:w-36 sm:[@media(min-height:520px)]:h-36 rounded-full border-[5px] [@media(min-height:520px)]:border-[6px] border-slate-300 bg-[#0b1016] flex items-center justify-center touch-none cursor-grab active:cursor-grabbing shadow-2xl select-none"
                    style={{ transform: `rotate(${wheelDeg}deg)` }}
                    title="Turn 360° left/right smoothly"
                  >
                    {/* Textured grip notches around rim */}
                    <div className="absolute inset-1 rounded-full border-2 border-dashed border-slate-600/70 pointer-events-none" />
                    {/* 3-Spoke Realistic Wheel Interior */}
                    <div className="w-full h-3 bg-slate-600 absolute rounded-full pointer-events-none" />
                    <div className="w-3 h-1/2 bg-slate-600 absolute bottom-0 rounded-full pointer-events-none" />
                    {/* Top 12-o'clock Orange Centering Stripe */}
                    <div className="w-3.5 h-3.5 rounded-full bg-orange-500 border border-white absolute top-0.5 pointer-events-none" />
                    {/* Center Hub Badge */}
                    <div className="w-11 h-11 rounded-full bg-emerald-700 border-2 border-amber-400 flex items-center justify-center text-[10px] font-black text-white shadow-lg pointer-events-none">
                      {isHeli ? 'HELI' : isBike ? 'BAR' : '5050D'}
                    </div>
                  </div>
                  <span className="mt-0.5 text-[9px] font-mono-tech text-slate-400">
                    {Math.round(wheelDeg)}°
                  </span>
                </div>
              )}

              {steerMode === 'tilt' && (
                <div className="w-40 rounded-xl border border-slate-700 bg-[#0b1016] p-2.5 flex flex-col gap-1.5 shadow-xl">
                  <div className="flex items-center justify-between text-[10px] font-bold text-slate-300">
                    <span>TILT STEERING</span>
                    <span className="font-mono-tech text-amber-400">{Math.round(tiltNorm * 100)}%</span>
                  </div>
                  <div className="relative h-4 rounded-full bg-slate-800 border border-slate-700 overflow-hidden">
                    <div
                      className="absolute top-0 bottom-0 w-4 rounded-full bg-amber-400 -ml-2"
                      style={{ left: `${50 + tiltNorm * 45}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      onPointerDown={() => onSteerChange(-1)}
                      onPointerUp={() => onSteerChange(0)}
                      onPointerLeave={() => onSteerChange(0)}
                      className="py-1.5 rounded bg-slate-800 active:bg-amber-400 active:text-slate-950 text-[10px] font-bold text-slate-200 touch-none"
                    >
                      ◀ Nudge
                    </button>
                    <button
                      onPointerDown={() => onSteerChange(1)}
                      onPointerUp={() => onSteerChange(0)}
                      onPointerLeave={() => onSteerChange(0)}
                      className="py-1.5 rounded bg-slate-800 active:bg-amber-400 active:text-slate-950 text-[10px] font-bold text-slate-200 touch-none"
                    >
                      Nudge ▶
                    </button>
                  </div>
                </div>
              )}

              {steerMode === 'buttons' && (
                <div className="flex items-center gap-2">
                  <button
                    onPointerDown={() => onSteerChange(-1)}
                    onPointerUp={() => onSteerChange(0)}
                    onPointerLeave={() => onSteerChange(0)}
                    onPointerCancel={() => onSteerChange(0)}
                    aria-label="Steer Left"
                    className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl border-2 border-slate-600 bg-[#0b1016] active:bg-amber-400 active:text-slate-950 flex items-center justify-center text-white shadow-xl touch-none"
                  >
                    <ArrowLeft className="w-7 h-7" />
                  </button>
                  <button
                    onPointerDown={() => onSteerChange(1)}
                    onPointerUp={() => onSteerChange(0)}
                    onPointerLeave={() => onSteerChange(0)}
                    onPointerCancel={() => onSteerChange(0)}
                    aria-label="Steer Right"
                    className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl border-2 border-slate-600 bg-[#0b1016] active:bg-amber-400 active:text-slate-950 flex items-center justify-center text-white shadow-xl touch-none"
                  >
                    <ArrowRight className="w-7 h-7" />
                  </button>
                </div>
              )}
            </div>

            {/* BOTTOM-CENTER: ANALOG + DIGITAL VEHICLE INSTRUMENT CLUSTER */}
            <div className="hidden [@media(min-height:520px)]:md:flex items-center gap-3 rounded-2xl border border-slate-700/90 bg-[#0b1016] px-3.5 py-2 shadow-2xl">
              {/* Analog Speedometer Dial */}
              <div className="relative w-20 h-20 flex items-center justify-center">
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  <circle cx="50" cy="50" r="45" fill="#070b0f" stroke="#334155" strokeWidth="3" />
                  <path
                    d="M 18 76 A 40 40 0 1 1 82 76"
                    fill="none"
                    stroke="#1e293b"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  {/* Live Needle */}
                  <g transform={`rotate(${speedNeedleDeg} 50 50)`}>
                    <line x1="50" y1="54" x2="50" y2="16" stroke="#f97316" strokeWidth="3" strokeLinecap="round" />
                  </g>
                  <circle cx="50" cy="50" r="5" fill="#e2e8f0" />
                </svg>
                <div className="absolute bottom-2 flex flex-col items-center leading-none">
                  <span data-testid="hud-speed" className="font-mono-tech text-sm font-black text-white">{hud.speedKmh}</span>
                  <span className="text-[8px] text-slate-400 font-bold">KM/H</span>
                </div>
              </div>

              {/* Center Digital Status Strip */}
              <div className="flex flex-col gap-1 min-w-[175px]">
                {/* Indicator / Headlight / Handbrake / Engine Lamps */}
                <div className="flex items-center justify-between gap-1.5 border-b border-slate-800 pb-1">
                  <span className={`text-xs font-black ${hud.leftIndicator || hud.hazardLights ? 'text-amber-400' : 'text-slate-600'}`}>
                    ◀
                  </span>
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${hud.engineOn ? 'bg-emerald-600/30 text-emerald-300' : 'bg-red-600/30 text-red-400'}`}>
                    {hud.engineOn ? 'ENG' : 'OFF'}
                  </span>
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${hud.headlightsOn ? 'bg-sky-500/30 text-sky-300' : 'bg-slate-800 text-slate-500'}`}>
                    {hud.headlightMode.toUpperCase()}
                  </span>
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${hud.handbrakeOn ? 'bg-red-600 text-white' : 'bg-slate-800 text-slate-500'}`}>
                    (P)
                  </span>
                  <span className={`text-xs font-black ${hud.rightIndicator || hud.hazardLights ? 'text-amber-400' : 'text-slate-600'}`}>
                    ▶
                  </span>
                </div>

                {/* Gear + Temp + Battery */}
                <div className="flex items-center justify-between text-[11px] font-mono-tech">
                  <span className="font-black text-amber-400">
                    {hud.transMode} · G{hud.gear}
                  </span>
                  <span className="text-slate-300">{hud.engineTempC}°C</span>
                  <span className="text-emerald-400">{hud.batteryVolts.toFixed(1)}V</span>
                </div>

                {/* Fuel & NOS Gas Bars */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-1.5 text-[9px] font-mono-tech text-slate-300">
                    <span className="w-6">FUEL</span>
                    <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div className={`h-full ${hud.fuel < 20 ? 'bg-red-500' : 'bg-amber-400'}`} style={{ width: `${Math.round(hud.fuel)}%` }} />
                    </div>
                    <span className="w-7 text-right">{Math.round(hud.fuel)}%</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[9px] font-mono-tech text-sky-300">
                    <span className="w-6">GAS</span>
                    <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div className={`h-full ${hud.gasBoostActive ? 'bg-cyan-300' : 'bg-sky-500'}`} style={{ width: `${Math.round(hud.gasLevel)}%` }} />
                    </div>
                    <span className="w-7 text-right">{Math.round(hud.gasLevel)}%</span>
                  </div>
                </div>
              </div>

              {/* Analog RPM Tachometer Dial */}
              <div className="relative w-20 h-20 flex items-center justify-center">
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  <circle cx="50" cy="50" r="45" fill="#070b0f" stroke="#334155" strokeWidth="3" />
                  <path
                    d="M 18 76 A 40 40 0 1 1 82 76"
                    fill="none"
                    stroke="#1e293b"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  {/* Redline arc */}
                  <path
                    d="M 76 26 A 40 40 0 0 1 82 76"
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <g transform={`rotate(${rpmNeedleDeg} 50 50)`}>
                    <line x1="50" y1="54" x2="50" y2="16" stroke="#22c55e" strokeWidth="3" strokeLinecap="round" />
                  </g>
                  <circle cx="50" cy="50" r="5" fill="#e2e8f0" />
                </svg>
                <div className="absolute bottom-2 flex flex-col items-center leading-none">
                  <span className="font-mono-tech text-xs font-black text-emerald-400">
                    {(hud.rpmNormalized * 8).toFixed(1)}
                  </span>
                  <span className="text-[7px] text-slate-400 font-bold">x1K RPM</span>
                </div>
              </div>
            </div>

            {/* Compact Digital Readout for Narrow or Short-Landscape Phones */}
            <div className="flex [@media(min-height:520px)]:md:hidden flex-col items-center rounded-xl border border-slate-700 bg-[#0b1016] px-2.5 py-1 shadow-xl">
              <div className="flex items-baseline gap-1.5 font-mono-tech">
                <span className="text-lg font-black text-white">{hud.speedKmh}</span>
                <span className="text-[9px] text-slate-400">KM/H</span>
                <span className="text-xs font-black text-amber-400">{hud.transMode}{hud.gear}</span>
              </div>
              <div className="flex items-center gap-1.5 text-[9px] font-mono-tech text-slate-300">
                <span>DSL {Math.round(hud.fuel)}%</span>
                <span>{hud.engineTempC}°C</span>
                {hud.handbrakeOn && <span className="text-red-400 font-bold">(P)</span>}
              </div>
            </div>

            {/* PEDALS, GEARS & VEHICLE-SPECIFIC CONTROLS */}
            <div
              className="flex flex-col items-end gap-1.5 origin-bottom-right"
              style={{ transform: `scale(${ctrl.buttonScale})` }}
            >
              {/* Vehicle-Specific Contextual Control Strip */}
              <div className="flex flex-wrap items-center justify-end gap-1">
                {isTractor && (
                  <>
                    <button
                      onPointerDown={() => onClutchChange(true)}
                      onPointerUp={() => onClutchChange(false)}
                      onPointerLeave={() => onClutchChange(false)}
                      onPointerCancel={() => onClutchChange(false)}
                      className={`px-2 py-1.5 rounded-lg border text-[10px] font-bold touch-none ${
                        hud.clutchPressed
                          ? 'border-sky-300 bg-sky-500 text-slate-950'
                          : 'border-slate-700 bg-[#0b1016] text-slate-200'
                      }`}
                    >
                      CLUTCH
                    </button>
                    <button
                      onClick={onTogglePto}
                      className={`px-2 py-1.5 rounded-lg border text-[10px] font-bold ${
                        hud.ptoActive ? 'border-emerald-400 bg-emerald-600 text-white' : 'border-slate-700 bg-[#0b1016] text-slate-300'
                      }`}
                    >
                      PTO
                    </button>
                    <button
                      onClick={onToggleRotavator}
                      className={`px-2 py-1.5 rounded-lg border text-[10px] font-bold ${
                        hud.rotavatorOn ? 'border-orange-400 bg-orange-500 text-slate-950' : 'border-slate-700 bg-[#0b1016] text-orange-300'
                      }`}
                    >
                      ROTA
                    </button>
                    <button
                      onPointerDown={() => onLeftBrakeChange(true)}
                      onPointerUp={() => onLeftBrakeChange(false)}
                      onPointerLeave={() => onLeftBrakeChange(false)}
                      onPointerCancel={() => onLeftBrakeChange(false)}
                      className={`px-2 py-1.5 rounded-lg border text-[10px] font-bold touch-none ${
                        hud.leftBrake ? 'border-amber-300 bg-amber-500 text-slate-950' : 'border-slate-700 bg-[#0b1016] text-amber-300'
                      }`}
                    >
                      L-BRK
                    </button>
                    <button
                      onPointerDown={() => onRightBrakeChange(true)}
                      onPointerUp={() => onRightBrakeChange(false)}
                      onPointerLeave={() => onRightBrakeChange(false)}
                      onPointerCancel={() => onRightBrakeChange(false)}
                      className={`px-2 py-1.5 rounded-lg border text-[10px] font-bold touch-none ${
                        hud.rightBrake ? 'border-amber-300 bg-amber-500 text-slate-950' : 'border-slate-700 bg-[#0b1016] text-amber-300'
                      }`}
                    >
                      R-BRK
                    </button>
                    {activeVehicle.supportsAttachments && (
                      <button
                        onClick={onToggleImplement}
                        className={`px-2 py-1.5 rounded-lg border text-[10px] font-bold flex items-center gap-0.5 ${
                          hud.implementLowered ? 'border-emerald-400 bg-emerald-600 text-white' : 'border-slate-700 bg-[#0b1016] text-slate-200'
                        }`}
                        title="Hydraulic Lift Up/Down"
                      >
                        <Wrench className="w-3 h-3" /> LIFT
                      </button>
                    )}
                  </>
                )}

                {isBike && (
                  <>
                    <button
                      onPointerDown={() => onFrontBrakeChange(true)}
                      onPointerUp={() => onFrontBrakeChange(false)}
                      onPointerLeave={() => onFrontBrakeChange(false)}
                      onPointerCancel={() => onFrontBrakeChange(false)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-600 bg-[#0b1016] active:bg-red-600 text-[10px] font-bold text-red-300 active:text-white touch-none"
                    >
                      F-BRK
                    </button>
                    <button
                      onPointerDown={() => onRearBrakeChange(true)}
                      onPointerUp={() => onRearBrakeChange(false)}
                      onPointerLeave={() => onRearBrakeChange(false)}
                      onPointerCancel={() => onRearBrakeChange(false)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-600 bg-[#0b1016] active:bg-amber-500 text-[10px] font-bold text-amber-300 active:text-slate-950 touch-none"
                    >
                      R-BRK
                    </button>
                  </>
                )}

                {!isTractor && !isBike && !isHeli && (
                  <button
                    onClick={onToggleManualTrans}
                    className={`px-2.5 py-1.5 rounded-lg border text-[10px] font-bold ${
                      hud.manualTransmission ? 'border-amber-400 bg-amber-400 text-slate-950' : 'border-slate-700 bg-[#0b1016] text-slate-300'
                    }`}
                  >
                    {hud.manualTransmission ? 'MANUAL' : 'AUTO'}
                  </button>
                )}

                {isHeli && (
                  <>
                    <button
                      onClick={onToggleRotor}
                      className={`px-2 py-1.5 rounded-lg border text-[10px] font-bold ${
                        hud.rotorActive ? 'border-emerald-400 bg-emerald-600 text-white' : 'border-slate-700 bg-[#0b1016] text-slate-300'
                      }`}
                    >
                      ROTOR {hud.rotorActive ? 'ON' : 'OFF'}
                    </button>
                    <button
                      onClick={onHeliTakeOff}
                      className="px-2 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-[10px] font-bold text-white"
                    >
                      TAKE OFF
                    </button>
                    <button
                      onClick={onHeliLand}
                      className="px-2 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-[10px] font-bold text-white"
                    >
                      LAND
                    </button>
                  </>
                )}

                {/* Turbo Power Boost */}
                <button
                  onPointerDown={() => onGasBoostChange(true)}
                  onPointerUp={() => onGasBoostChange(false)}
                  onPointerLeave={() => onGasBoostChange(false)}
                  onPointerCancel={() => onGasBoostChange(false)}
                  className={`px-2.5 py-1.5 rounded-lg border text-[10px] font-black touch-none select-none inline-flex items-center gap-1 ${
                    hud.gasBoostActive
                      ? 'border-cyan-200 bg-cyan-400 text-slate-950 shadow-lg'
                      : 'border-sky-500/60 bg-sky-950 text-sky-300'
                  }`}
                >
                  <Zap className="w-3 h-3" />
                  TURBO
                </button>
              </div>

              {/* Gear Selector Strip (P / R / N / D) + Manual Gear Stepper */}
              <div className="flex items-center gap-1.5">
                <div className="flex items-center rounded-lg border border-slate-700 bg-[#0b1016] p-0.5">
                  {(['P', 'R', 'N', 'D'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => onSetTransMode(m)}
                      className={`w-7 h-7 rounded text-xs font-black transition-colors ${
                        hud.transMode === m
                          ? m === 'R'
                            ? 'bg-orange-500 text-slate-950'
                            : m === 'P'
                              ? 'bg-red-600 text-white'
                              : 'bg-emerald-500 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>

                {(hud.manualTransmission || isTractor || isBike) && (
                  <div className="flex items-center gap-0.5 rounded-lg border border-slate-700 bg-[#0b1016] p-0.5">
                    <button
                      onClick={() => onGearShift(-1)}
                      className="w-6 h-7 rounded bg-slate-800 active:bg-slate-600 text-xs font-bold text-white"
                    >
                      -
                    </button>
                    <span className="px-1.5 text-[11px] font-mono-tech font-bold text-amber-400">
                      G{hud.gear}
                    </span>
                    <button
                      onClick={() => onGearShift(1)}
                      className="w-6 h-7 rounded bg-slate-800 active:bg-slate-600 text-xs font-bold text-white"
                    >
                      +
                    </button>
                  </div>
                )}
              </div>

              {/* Pedals Row: Altitude (if Flying/Heli) + Handbrake ON/OFF + Brake Pedal + Accelerator Pedal */}
              <div className="flex items-end gap-1.5">
                {(hud.flyingMode || isHeli) && (
                  <div className="flex flex-col gap-1">
                    <button
                      onPointerDown={() => onFlyVerticalChange(1)}
                      onPointerUp={() => onFlyVerticalChange(0)}
                      onPointerLeave={() => onFlyVerticalChange(0)}
                      onPointerCancel={() => onFlyVerticalChange(0)}
                      className="w-11 h-9 rounded-lg border border-sky-400/60 bg-sky-950 active:bg-sky-400 text-sky-200 active:text-slate-950 flex items-center justify-center touch-none"
                      title="Climb Up"
                      aria-label="Climb Up"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      onPointerDown={() => onFlyVerticalChange(-1)}
                      onPointerUp={() => onFlyVerticalChange(0)}
                      onPointerLeave={() => onFlyVerticalChange(0)}
                      onPointerCancel={() => onFlyVerticalChange(0)}
                      className="w-11 h-9 rounded-lg border border-sky-400/60 bg-sky-950 active:bg-sky-400 text-sky-200 active:text-slate-950 flex items-center justify-center touch-none"
                      title="Descend Down"
                      aria-label="Descend Down"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Handbrake ON/OFF Toggle */}
                <button
                  onClick={onToggleHandbrake}
                  className={`h-10 [@media(min-height:520px)]:h-12 px-2.5 rounded-xl border text-[11px] font-black transition-colors ${
                    hud.handbrakeOn
                      ? 'border-red-400 bg-red-600 text-white shadow-lg'
                      : 'border-slate-700 bg-[#0b1016] text-red-300 hover:bg-slate-800'
                  }`}
                  title="Handbrake ON/OFF"
                >
                  (P) {hud.handbrakeOn ? 'ON' : 'OFF'}
                </button>

                {/* Dedicated Brake Pedal with Pressure Bar */}
                <button
                  onPointerDown={() => onBrakePedalChange(1)}
                  onPointerUp={() => onBrakePedalChange(0)}
                  onPointerLeave={() => onBrakePedalChange(0)}
                  onPointerCancel={() => onBrakePedalChange(0)}
                  className="relative w-14 h-12 [@media(min-height:520px)]:w-16 [@media(min-height:520px)]:h-16 rounded-xl border-2 border-red-500/70 bg-[#1a0b0d] active:bg-red-600 text-[11px] [@media(min-height:520px)]:text-xs font-black text-red-200 active:text-white flex flex-col items-center justify-center overflow-hidden shadow-xl touch-none select-none"
                >
                  <div
                    className="absolute bottom-0 left-0 right-0 bg-red-500/35 pointer-events-none"
                    style={{ height: `${Math.round(hud.brakePressure * 100)}%` }}
                  />
                  <span className="relative z-10">BRAKE</span>
                  <span className="relative z-10 text-[8px] [@media(min-height:520px)]:text-[9px] text-red-300">STOP</span>
                </button>

                {/* Large Accelerator Pedal */}
                <button
                  onPointerDown={() => onThrottleChange(1)}
                  onPointerUp={() => onThrottleChange(0)}
                  onPointerLeave={() => onThrottleChange(0)}
                  onPointerCancel={() => onThrottleChange(0)}
                  className="w-16 h-14 [@media(min-height:520px)]:w-18 [@media(min-height:520px)]:h-22 sm:[@media(min-height:520px)]:w-20 sm:[@media(min-height:520px)]:h-24 rounded-xl border-2 border-emerald-400/80 bg-emerald-950 active:bg-emerald-500 text-xs font-black text-emerald-200 active:text-slate-950 flex flex-col items-center justify-center shadow-2xl touch-none select-none"
                >
                  <span className="text-xs [@media(min-height:520px)]:text-sm">ACCEL</span>
                  <span className="text-[9px] [@media(min-height:520px)]:text-[10px]">RACE</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
