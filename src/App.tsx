/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MISSIONS_LIST,
  PROPERTIES_CATALOG,
  TRACTOR_ATTACHMENTS,
  VEHICLE_CATALOG,
  type CropType,
  type FestivalMode,
  type GameModeId,
  type GraphicsQuality,
  type MapZoneId,
  type SeasonType,
  type TractorAttachmentType,
  type WeatherCondition,
} from './game/catalog';
import { BharatGameEngine, type HudSnapshot, type RemotePeerState } from './game/GameEngine';
import { loadSaveState, persistSaveState, type ControlSettings, type PlayerSaveState } from './game/saveManager';
import { MainMenuModal, type MenuTab } from './components/MainMenuModal';
import type { GpsTarget } from './components/MiniMapWidget';
import { MobileControlsHUD } from './components/MobileControlsHUD';
import { WorldMiniMapOverlay } from './components/WorldMiniMapOverlay';

const INITIAL_HUD: HudSnapshot = {
  speedKmh: 0,
  gear: 1,
  transMode: 'D',
  manualTransmission: true,
  rpmNormalized: 0.12,
  fuel: 100,
  gasLevel: 100,
  gasBoostActive: false,
  health: 100,
  engineOn: true,
  engineTempC: 78,
  batteryVolts: 14.1,
  handbrakeOn: false,
  brakePressure: 0,
  clutchPressed: false,
  isDriving: true,
  onFootPrompt: null,
  activeZoneName: 'Gramin Village & Farms',
  timeOfDayLabel: '10:30',
  isNight: false,
  headlightsOn: false,
  headlightMode: 'off',
  workLightsOn: false,
  leftIndicator: false,
  rightIndicator: false,
  hazardLights: false,
  reverseLightsOn: false,
  brakeLightsOn: false,
  interiorLightOn: false,
  doorsOpen: false,
  windowsDown: false,
  ptoActive: false,
  rotavatorOn: false,
  leftBrake: false,
  rightBrake: false,
  rotorActive: false,
  rotorRpm: 0,
  cameraMode: 'third_person',
  nearestPlot: null,
  nearFuelStation: false,
  nearMandi: false,
  trolleyCargoCrop: 'none',
  trolleyCargoKg: 0,
  implementLowered: false,
  trolleyTipped: false,
  flyingMode: false,
  altitudeM: 0,
  torsionMode: false,
  diffLock: true,
  suspensionLift: 'normal',
  activeAttachment: 'none',
  frontTireStyle: 'standard',
  rearTireStyle: 'standard',
  bumperStyle: 'heavy_tochan',
  roofStyle: 'canopy',
  powerLevel: 1,
  steerAngleNormalized: 0,
  playerX: -110,
  playerZ: 105,
  playerRotY: 0,
  inMud: false,
  missionDistanceM: null,
  fps: 60,
  tochanActive: false,
  tochanProgress: 0,
  tochanOpponentName: '',
  tochanOutcome: 'ongoing',
  kaflaActive: false,
  kaflaCount: 0,
  policeChaseActive: false,
  wantedLevel: 0,
  djActive: false,
  festivalMode: 'normal',
};

const AUTOSTART_ENABLED =
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('autostart') === '1';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BharatGameEngine | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  const [saveState, setSaveState] = useState<PlayerSaveState>(() => loadSaveState());
  const [menuOpen, setMenuOpen] = useState(!AUTOSTART_ENABLED);
  const [hasLaunchedWorld, setHasLaunchedWorld] = useState(AUTOSTART_ENABLED);
  const [menuTab, setMenuTab] = useState<MenuTab>('home');
  const [selectedMode, setSelectedMode] = useState<GameModeId>('free_drive');
  const [selectedZone, setSelectedZone] = useState<MapZoneId>('village');
  const [activeMissionId, setActiveMissionId] = useState<string | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [gpsTarget, setGpsTarget] = useState<GpsTarget | null>(null);
  const [dismissPortraitHint, setDismissPortraitHint] = useState(false);

  const [weather, setWeather] = useState<WeatherCondition>('clear');
  const [season, setSeason] = useState<SeasonType>('harvest_winter');
  const [festivalMode, setFestivalMode] = useState<FestivalMode>('normal');
  const [timeOfDay, setTimeOfDay] = useState(10.5);

  // WebSocket Multiplayer State
  const [mpConnected, setMpConnected] = useState(false);
  const [mpRoomId, setMpRoomId] = useState('bharat-convoy-1');
  const [mpPeers, setMpPeers] = useState<Record<string, RemotePeerState>>({});
  const [mpChatLog, setMpChatLog] = useState<{ name: string; text: string }[]>([]);
  const peersRef = useRef<Record<string, RemotePeerState>>({});

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 4200);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const updateSave = useCallback((updater: (prev: PlayerSaveState) => PlayerSaveState) => {
    setSaveState((prev) => {
      const next = updater(prev);
      persistSaveState(next);
      return next;
    });
  }, []);

  // Passive property income ticker (every 30s)
  useEffect(() => {
    if (saveState.ownedPropertyIds.length === 0) return;
    const id = setInterval(() => {
      const totalPerMin = saveState.ownedPropertyIds.reduce((sum, pid) => {
        const prop = PROPERTIES_CATALOG.find((p) => p.id === pid);
        return sum + (prop?.passiveIncomePerMin ?? 0);
      }, 0);
      if (totalPerMin > 0) {
        const payout = Math.round(totalPerMin / 2);
        updateSave((prev) => ({ ...prev, walletINR: prev.walletINR + payout }));
      }
    }, 30000);
    return () => clearInterval(id);
  }, [saveState.ownedPropertyIds, updateSave]);

  // Mount Three.js Engine once when user enters 3D world
  useEffect(() => {
    if (!hasLaunchedWorld || !canvasMountRef.current || engineRef.current) return;

    const engine = new BharatGameEngine({
      container: canvasMountRef.current,
      saveState,
      startZone: selectedZone,
      startMode: selectedMode,
      onHudUpdate: (nextHud) => setHud(nextHud),
      onEventToast: (msg) => showToast(msg),
      onSaveMutated: (mutated) => {
        setSaveState(structuredClone(mutated));
        persistSaveState(mutated);
      },
      onNetworkEmit: (netState) => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'state', ...netState }));
        }
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Intentionally mount engine on first launch; live updates flow via methods
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasLaunchedWorld]);

  // Keep engine paused while menu or map is open
  useEffect(() => {
    engineRef.current?.setPaused(menuOpen || mapOpen);
  }, [menuOpen, mapOpen]);

  // Sync active vehicle/paint/plate/volume changes from Garage back into live 3D engine
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.setVolume(saveState.masterVolume);
  }, [saveState.masterVolume]);

  // Mission completion check
  useEffect(() => {
    if (!activeMissionId || hud.missionDistanceM === null) return;
    if (hud.missionDistanceM <= 14) {
      const m = MISSIONS_LIST.find((item) => item.id === activeMissionId);
      if (m) {
        updateSave((prev) => ({
          ...prev,
          walletINR: prev.walletINR + m.rewardINR,
          completedMissionIds: prev.completedMissionIds.includes(m.id)
            ? prev.completedMissionIds
            : [...prev.completedMissionIds, m.id],
        }));
        showToast(`Mission Complete: ${m.title}! +₹${m.rewardINR.toLocaleString('en-IN')}`);
      }
      setActiveMissionId(null);
      engineRef.current?.setMissionWaypoint(null);
    }
  }, [activeMissionId, hud.missionDistanceM, showToast, updateSave]);

  const handlePlay = useCallback(
    (mode: GameModeId, zone: MapZoneId) => {
      setSelectedMode(mode);
      setSelectedZone(zone);
      if (!hasLaunchedWorld) {
        setHasLaunchedWorld(true);
      } else if (engineRef.current) {
        engineRef.current.switchActiveVehicle(saveState.activeVehicleId, saveState);
        if (zone !== selectedZone) engineRef.current.teleportToZone(zone);
        if (mode === 'tochan') {
          engineRef.current.startTochanDuel();
        }
      }
      setMenuOpen(false);
    },
    [hasLaunchedWorld, saveState, selectedZone],
  );

  // Sync document.body.dataset.state for testability & lifecycle hygiene
  useEffect(() => {
    document.body.dataset.state = menuOpen ? (hasLaunchedWorld ? 'paused' : 'title') : 'playing';
  }, [menuOpen, hasLaunchedWorld]);

  // Title Enter/Space launch + Escape pause/resume shortcuts
  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const isEditable = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (isEditable) return;

      if (e.key === 'Escape') {
        if (mapOpen) {
          setMapOpen(false);
        } else if (hasLaunchedWorld) {
          setMenuOpen((prev) => !prev);
        }
      } else if ((e.key === 'Enter' || e.key === ' ') && menuOpen && !hasLaunchedWorld && menuTab === 'home') {
        e.preventDefault();
        handlePlay(selectedMode, selectedZone);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [mapOpen, hasLaunchedWorld, menuOpen, menuTab, handlePlay, selectedMode, selectedZone]);

  const handleConnectMultiplayer = (roomId: string, playerName: string) => {
    updateSave((p) => ({ ...p, playerName }));
    setMpRoomId(roomId);
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      setMpConnected(true);
      const custom = saveState.customizations[saveState.activeVehicleId];
      ws.send(
        JSON.stringify({
          type: 'join',
          roomId,
          name: playerName,
          vehicleId: saveState.activeVehicleId,
          paintColor: custom.paintColor,
          plateNumber: custom.plateNumber,
          x: hud.playerX,
          y: 0,
          z: hud.playerZ,
          rotY: hud.playerRotY,
        }),
      );
      showToast(`Connected to Multiplayer Room: ${roomId}`);
    };

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'welcome') {
          const nextMap: Record<string, RemotePeerState> = {};
          for (const p of msg.players as RemotePeerState[]) nextMap[p.id] = p;
          peersRef.current = nextMap;
          setMpPeers(nextMap);
          engineRef.current?.syncRemotePlayers(Object.values(nextMap));
        } else if (msg.type === 'player_joined' || msg.type === 'player_state') {
          const p = msg.player as RemotePeerState;
          peersRef.current = { ...peersRef.current, [p.id]: p };
          setMpPeers(peersRef.current);
          engineRef.current?.syncRemotePlayers(Object.values(peersRef.current));
        } else if (msg.type === 'player_left') {
          const copy = { ...peersRef.current };
          delete copy[msg.playerId];
          peersRef.current = copy;
          setMpPeers(copy);
          engineRef.current?.syncRemotePlayers(Object.values(copy));
        } else if (msg.type === 'chat_message') {
          setMpChatLog((prev) => [...prev.slice(-30), { name: msg.name, text: msg.text }]);
        }
      } catch {
        // Ignore malformed messages
      }
    };

    ws.onclose = () => {
      setMpConnected(false);
    };
  };

  const handleSendChat = (text: string) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'chat', text }));
      setMpChatLog((prev) => [...prev.slice(-30), { name: saveState.playerName, text }]);
    }
  };

  const handleBuyVehicle = (vehicleId: string) => {
    const v = VEHICLE_CATALOG.find((item) => item.id === vehicleId);
    if (!v || saveState.ownedVehicleIds.includes(v.id)) return;
    if (saveState.walletINR < v.priceINR) return;
    updateSave((prev) => ({
      ...prev,
      walletINR: prev.walletINR - v.priceINR,
      ownedVehicleIds: [...prev.ownedVehicleIds, v.id],
      activeVehicleId: v.id,
    }));
    showToast(`Purchased ${v.name}!`);
  };

  const handleBuyProperty = (propId: string) => {
    const p = PROPERTIES_CATALOG.find((item) => item.id === propId);
    if (!p || saveState.ownedPropertyIds.includes(p.id)) return;
    if (saveState.walletINR < p.priceINR) return;
    updateSave((prev) => ({
      ...prev,
      walletINR: prev.walletINR - p.priceINR,
      ownedPropertyIds: [...prev.ownedPropertyIds, p.id],
    }));
    showToast(`Purchased ${p.name}! Earning ₹${p.passiveIncomePerMin.toLocaleString()}/min.`);
  };

  const handleBuyAttachment = (attId: TractorAttachmentType) => {
    const a = TRACTOR_ATTACHMENTS.find((item) => item.id === attId);
    if (!a || saveState.ownedAttachments.includes(a.id)) return;
    if (saveState.walletINR < a.priceINR) return;
    updateSave((prev) => {
      const next = structuredClone(prev);
      next.walletINR -= a.priceINR;
      next.ownedAttachments.push(a.id);
      if (VEHICLE_CATALOG.find((v) => v.id === next.activeVehicleId)?.supportsAttachments) {
        next.customizations[next.activeVehicleId].attachment = a.id;
      }
      return next;
    });
    showToast(`Purchased ${a.name}!`);
  };

  const handleClaimDailyReward = () => {
    const todayKey = new Date().toISOString().slice(0, 10);
    if (saveState.lastDailyClaimDate === todayKey) return;
    const reward = 5000 + saveState.dailyStreak * 2500;
    updateSave((prev) => ({
      ...prev,
      walletINR: prev.walletINR + reward,
      dailyStreak: prev.dailyStreak + 1,
      lastDailyClaimDate: todayKey,
    }));
    showToast(`Daily Reward Claimed: +₹${reward.toLocaleString('en-IN')}!`);
  };

  const handleControlSettingsChange = useCallback(
    (patch: Partial<ControlSettings>) => {
      updateSave((prev) => {
        const merged: ControlSettings = { ...prev.controlSettings, ...patch };
        engineRef.current?.applyControlSettings(merged);
        return {
          ...prev,
          useSteeringWheel: merged.steerMode === 'wheel',
          controlSettings: merged,
        };
      });
    },
    [updateSave],
  );

  const handleStartMission = (missionId: string) => {
    const m = MISSIONS_LIST.find((item) => item.id === missionId);
    if (!m) return;
    setActiveMissionId(m.id);
    setGpsTarget({ name: m.title, x: m.targetCoords[0], z: m.targetCoords[2] });
    handlePlay(m.mode, m.targetZone);
    setTimeout(() => {
      engineRef.current?.setMissionWaypoint(m.targetCoords);
      showToast(`Mission Started: ${m.title}`);
    }, 150);
  };

  const activeMission = MISSIONS_LIST.find((m) => m.id === activeMissionId) ?? null;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#080c10]">
      {/* Dedicated Isolated WebGL Canvas Container */}
      <div ref={canvasMountRef} data-testid="webgl-canvas-container" className="absolute inset-0 w-full h-full" />

      {/* In-Game HUD & Touch Controls */}
      {hasLaunchedWorld && !menuOpen && (
        <MobileControlsHUD
          hud={hud}
          saveState={saveState}
          toastMessage={toastMessage}
          activeMissionTitle={activeMission?.title ?? null}
          gpsTarget={gpsTarget}
          onThrottleChange={(v) => {
            if (engineRef.current) engineRef.current.touchInputs.throttle = v;
          }}
          onBrakePedalChange={(v) => {
            if (engineRef.current) engineRef.current.touchInputs.brakePedal = v;
          }}
          onSteerChange={(v) => {
            if (engineRef.current) engineRef.current.touchInputs.steer = v;
          }}
          onToggleHandbrake={() => engineRef.current?.toggleHandbrake()}
          onSetTransMode={(mode) => engineRef.current?.setTransmissionMode(mode)}
          onToggleManualTrans={() => engineRef.current?.toggleManualTransmission()}
          onGearShift={(d) => engineRef.current?.shiftGear(d)}
          onClutchChange={(active) => {
            if (engineRef.current) engineRef.current.touchInputs.clutch = active;
          }}
          onLeftBrakeChange={(active) => {
            if (engineRef.current) engineRef.current.touchInputs.leftBrake = active;
          }}
          onRightBrakeChange={(active) => {
            if (engineRef.current) engineRef.current.touchInputs.rightBrake = active;
          }}
          onFrontBrakeChange={(active) => {
            if (engineRef.current) engineRef.current.touchInputs.frontBrake = active;
          }}
          onRearBrakeChange={(active) => {
            if (engineRef.current) engineRef.current.touchInputs.rearBrake = active;
          }}
          onGasBoostChange={(active) => {
            if (engineRef.current) engineRef.current.touchInputs.gasBoost = active;
          }}
          onHornChange={(active) => {
            if (engineRef.current) engineRef.current.touchInputs.horn = active;
          }}
          onFlyVerticalChange={(v) => {
            if (engineRef.current) engineRef.current.touchInputs.flyVertical = v;
          }}
          onCameraSwitch={(target) => engineRef.current?.switchCamera(target)}
          onCameraOrbit={(dyaw, dpitch, dzoom) => engineRef.current?.adjustCameraOrbit(dyaw, dpitch, dzoom)}
          onToggleEngine={() => engineRef.current?.toggleEngine()}
          onToggleHeadlights={() => engineRef.current?.toggleHeadlights()}
          onSetHeadlightMode={(mode) => engineRef.current?.setHeadlightMode(mode)}
          onToggleWorkLights={() => engineRef.current?.toggleWorkLights()}
          onToggleLeftIndicator={() => engineRef.current?.toggleLeftIndicator()}
          onToggleRightIndicator={() => engineRef.current?.toggleRightIndicator()}
          onToggleHazard={() => engineRef.current?.toggleHazardLights()}
          onToggleInteriorLight={() => engineRef.current?.toggleInteriorLight()}
          onToggleDoors={() => engineRef.current?.toggleDoors()}
          onToggleWindows={() => engineRef.current?.toggleWindows()}
          onTogglePto={() => engineRef.current?.togglePto()}
          onToggleRotavator={() => engineRef.current?.toggleRotavator()}
          onToggleRotor={() => engineRef.current?.toggleRotor()}
          onHeliTakeOff={() => engineRef.current?.heliTakeOff()}
          onHeliLand={() => engineRef.current?.heliLand()}
          onResetVehicle={() => engineRef.current?.resetVehicle()}
          onToggleEnterExit={() => engineRef.current?.toggleEnterExit()}
          onToggleImplement={() => engineRef.current?.toggleImplement()}
          onToggleTrolleyTip={() => engineRef.current?.toggleTrolleyTip()}
          onToggleFlyingMode={() => engineRef.current?.toggleFlyingMode()}
          onToggleTorsionMode={() => engineRef.current?.toggleTorsionMode()}
          onToggleDiffLock={() => engineRef.current?.toggleDiffLock()}
          onCycleSuspension={() => engineRef.current?.cycleSuspensionLift()}
          onEquipAttachment={(att) => engineRef.current?.equipAttachment(att)}
          onUpdateMods={(patch) => engineRef.current?.updateVehicleMods(patch)}
          onControlSettingsChange={handleControlSettingsChange}
          onFarmingAction={(crop: CropType) => engineRef.current?.performFarmingAction(crop)}
          onRefuelRepair={() => engineRef.current?.refuelAndRepairAtStation()}
          onToggleTochanDuel={() => engineRef.current?.toggleTochanDuel()}
          onToggleKafla={() => engineRef.current?.toggleKaflaMode()}
          onTogglePoliceChase={() => engineRef.current?.togglePoliceChase()}
          onToggleDjBeat={() => engineRef.current?.toggleDjBeat()}
          onFestivalChange={(f) => {
            setFestivalMode(f);
            engineRef.current?.setFestivalMode(f);
          }}
          onQuickSwitchVehicle={(vehicleId: string) => {
            updateSave((prev) => {
              const next = { ...prev, activeVehicleId: vehicleId };
              engineRef.current?.switchActiveVehicle(vehicleId, next);
              return next;
            });
          }}
          onOpenMap={() => setMapOpen(true)}
          onOpenControlSettings={() => {
            setMenuTab('settings');
            setMenuOpen(true);
          }}
          onPause={() => {
            setMenuTab('home');
            setMenuOpen(true);
          }}
        />
      )}

      {/* Interactive World Mini-Map */}
      {mapOpen && (
        <WorldMiniMapOverlay
          playerX={hud.playerX}
          playerZ={hud.playerZ}
          playerRotY={hud.playerRotY}
          gpsTarget={gpsTarget}
          onSetGpsTarget={(target) => {
            setGpsTarget(target);
            engineRef.current?.setMissionWaypoint(target ? [target.x, 0, target.z] : null);
          }}
          onTeleportZone={(z) => engineRef.current?.teleportToZone(z)}
          onClose={() => setMapOpen(false)}
        />
      )}

      {/* Main Menu & Sub-Screens */}
      {menuOpen && (
        <MainMenuModal
          saveState={saveState}
          activeTab={menuTab}
          selectedMode={selectedMode}
          selectedZone={selectedZone}
          weather={weather}
          season={season}
          festivalMode={festivalMode}
          timeOfDay={timeOfDay}
          mpConnected={mpConnected}
          mpRoomId={mpRoomId}
          mpPeersCount={Object.keys(mpPeers).length}
          mpChatLog={mpChatLog}
          isInGamePause={hasLaunchedWorld}
          onSelectTab={setMenuTab}
          onPlay={handlePlay}
          onUpdateSave={updateSave}
          onBuyVehicle={handleBuyVehicle}
          onBuyProperty={handleBuyProperty}
          onBuyAttachment={handleBuyAttachment}
          onClaimDailyReward={handleClaimDailyReward}
          onStartMission={handleStartMission}
          onConnectMultiplayer={handleConnectMultiplayer}
          onSendChat={handleSendChat}
          onWeatherChange={(w) => {
            setWeather(w);
            engineRef.current?.setWeather(w);
          }}
          onSeasonChange={(s) => {
            setSeason(s);
            engineRef.current?.setSeason(s);
          }}
          onFestivalChange={(f) => {
            setFestivalMode(f);
            engineRef.current?.setFestivalMode(f);
          }}
          onTimeChange={(h) => {
            setTimeOfDay(h);
            engineRef.current?.setTimeOfDay(h);
          }}
          onGraphicsChange={(q: GraphicsQuality, fps: 30 | 60 | 120) => {
            updateSave((p) => ({ ...p, graphicsQuality: q, targetFPS: fps }));
            engineRef.current?.applyGraphicsSettings(q, fps);
          }}
          onControlSettingsChange={handleControlSettingsChange}
          onExitToTitle={() => {
            setHasLaunchedWorld(false);
            setMenuTab('home');
          }}
        />
      )}

      {/* Mobile Portrait-to-Horizontal Landscape Hint */}
      {!dismissPortraitHint && (
        <div className="fixed inset-0 z-50 hidden max-md:portrait:flex flex-col items-center justify-center bg-[#080c10]/95 p-6 text-center gap-4">
          <div className="w-14 h-9 rounded-lg border-2 border-orange-400 flex items-center justify-center text-xs font-bold text-orange-300">
            16:9
          </div>
          <h2 className="font-display text-xl font-bold text-white">
            Rotate Phone Horizontally (Landscape)
          </h2>
          <p className="text-sm text-slate-300 max-w-xs">
            Bharat Tractor Life 3D is built for horizontal widescreen gameplay with steering and pedal controls on both sides.
          </p>
          <button
            onClick={() => setDismissPortraitHint(true)}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
          >
            Continue Anyway
          </button>
        </div>
      )}
    </div>
  );
}
