import { useState } from 'react';
import { Fuel, MapPin, Navigation, Store, X } from 'lucide-react';
import { MAP_POIS, MAP_ZONES, type MapZoneId } from '../game/catalog';
import type { GpsTarget } from './MiniMapWidget';

interface WorldMiniMapOverlayProps {
  playerX: number;
  playerZ: number;
  playerRotY: number;
  gpsTarget: GpsTarget | null;
  onSetGpsTarget: (target: GpsTarget | null) => void;
  onTeleportZone: (zone: MapZoneId) => void;
  onClose: () => void;
}

export function WorldMiniMapOverlay({
  playerX,
  playerZ,
  playerRotY,
  gpsTarget,
  onSetGpsTarget,
  onTeleportZone,
  onClose,
}: WorldMiniMapOverlayProps) {
  const [clickAction, setClickAction] = useState<'gps' | 'teleport'>('gps');
  const mapPercent = (val: number) => Math.max(4, Math.min(96, ((val + 300) / 600) * 100));
  const headingDeg = (Math.atan2(Math.sin(playerRotY), -Math.cos(playerRotY)) * 180) / Math.PI;

  const handleZoneClick = (z: (typeof MAP_ZONES)[number]) => {
    if (clickAction === 'teleport') {
      onTeleportZone(z.id);
      onClose();
    } else {
      onSetGpsTarget({ name: z.name, x: z.coords[0], z: z.coords[2] });
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3 sm:p-5">
      <div className="w-full max-w-4xl rounded-2xl border border-slate-700 bg-[#0b1016] p-4 sm:p-5 shadow-2xl flex flex-col gap-3.5 max-h-[94vh] overflow-y-auto">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-bold text-white">Bharat Open-World GPS & Map</h3>
            <p className="text-xs text-slate-400">
              Set a GPS route to districts, petrol pumps, and tractor showrooms, or fast-travel directly.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-lg border border-slate-700 bg-slate-900 p-0.5">
              <button
                onClick={() => setClickAction('gps')}
                className={`px-2.5 py-1 rounded text-xs font-bold transition-colors ${
                  clickAction === 'gps' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Set GPS Route
              </button>
              <button
                onClick={() => setClickAction('teleport')}
                className={`px-2.5 py-1 rounded text-xs font-bold transition-colors ${
                  clickAction === 'teleport' ? 'bg-orange-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Fast Travel
              </button>
            </div>
            {gpsTarget && (
              <button
                onClick={() => onSetGpsTarget(null)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-sky-300"
              >
                Clear GPS
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
              aria-label="Close Map"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Interactive Stylized Map Grid */}
        <div className="relative w-full aspect-[16/9] rounded-xl border border-slate-700 bg-[#0d1c15] overflow-hidden">
          {/* NH-48 Expressway Crosshairs */}
          <div className="absolute left-0 right-0 top-1/2 h-2.5 bg-slate-700/90 -translate-y-1/2" />
          <div className="absolute top-0 bottom-0 left-1/2 w-2.5 bg-slate-700/90 -translate-x-1/2" />

          {/* River */}
          <div
            className="absolute top-0 bottom-0 w-4 bg-sky-500/45"
            style={{ left: `${mapPercent(-72)}%` }}
          />

          {/* GPS Dashed Route Line Overlay */}
          {gpsTarget && (
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none">
              <line
                x1={mapPercent(playerX)}
                y1={mapPercent(playerZ)}
                x2={mapPercent(gpsTarget.x)}
                y2={mapPercent(gpsTarget.z)}
                stroke="#38bdf8"
                strokeWidth="0.7"
                strokeDasharray="2 1.5"
              />
            </svg>
          )}

          {/* Zone Pins */}
          {MAP_ZONES.map((z) => {
            const isTarget = gpsTarget?.name === z.name;
            return (
              <button
                key={z.id}
                onClick={() => handleZoneClick(z)}
                style={{
                  left: `${mapPercent(z.coords[0])}%`,
                  top: `${mapPercent(z.coords[2])}%`,
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors whitespace-nowrap shadow flex items-center gap-1 ${
                  isTarget
                    ? 'border-sky-300 bg-sky-500 text-slate-950 font-bold'
                    : 'border-orange-400/70 bg-[#0b1016]/95 hover:bg-orange-500 hover:text-slate-950 text-white'
                }`}
              >
                <MapPin className="w-3 h-3 shrink-0" />
                {z.name.split(' ')[0]}
              </button>
            );
          })}

          {/* Petrol Pumps */}
          {MAP_POIS.petrolPumps.map((pump) => (
            <button
              key={pump.name}
              onClick={() => onSetGpsTarget({ name: pump.name, x: pump.x, z: pump.z })}
              style={{
                left: `${mapPercent(pump.x)}%`,
                top: `${mapPercent(pump.z)}%`,
              }}
              title={`${pump.name} — Set GPS`}
              className="absolute -translate-x-1/2 -translate-y-1/2 px-1.5 py-1 rounded-md border border-red-400/70 bg-red-950/95 hover:bg-red-600 text-[10px] font-bold text-red-100 flex items-center gap-1 shadow"
            >
              <Fuel className="w-3 h-3 text-red-300" />
              <span className="hidden sm:inline">Fuel</span>
            </button>
          ))}

          {/* Tractor Showrooms */}
          {MAP_POIS.showrooms.map((sr) => (
            <button
              key={sr.name}
              onClick={() => onSetGpsTarget({ name: sr.name, x: sr.x, z: sr.z })}
              style={{
                left: `${mapPercent(sr.x)}%`,
                top: `${mapPercent(sr.z)}%`,
              }}
              title={`${sr.name} — Set GPS`}
              className="absolute -translate-x-1/2 -translate-y-1/2 px-1.5 py-1 rounded-md border border-emerald-400/70 bg-emerald-950/95 hover:bg-emerald-600 text-[10px] font-bold text-emerald-100 flex items-center gap-1 shadow"
            >
              <Store className="w-3 h-3 text-emerald-300" />
              <span className="hidden sm:inline">Showroom</span>
            </button>
          ))}

          {/* Player Live Position + Direction Arrow */}
          <div
            style={{
              left: `${mapPercent(playerX)}%`,
              top: `${mapPercent(playerZ)}%`,
            }}
            className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
          >
            <div
              className="w-6 h-6 rounded-full bg-amber-400 border-2 border-white flex items-center justify-center shadow-lg"
              style={{ transform: `rotate(${headingDeg}deg)` }}
            >
              <Navigation className="w-3.5 h-3.5 text-slate-950 fill-current" />
            </div>
            <span className="mt-0.5 px-1.5 py-0.5 rounded bg-emerald-600 text-[9px] font-bold text-white">
              YOU
            </span>
          </div>
        </div>

        {/* Legend & Active GPS Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-400 inline-block" /> District
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded bg-red-500 inline-block" /> Petrol Pump
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded bg-emerald-500 inline-block" /> Tractor Showroom
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block" /> GPS Destination
            </span>
          </div>
          <div className="font-mono-tech text-sky-300">
            {gpsTarget
              ? `GPS Active: ${gpsTarget.name} (${Math.round(Math.hypot(gpsTarget.x - playerX, gpsTarget.z - playerZ))}m)`
              : 'No GPS Destination Selected'}
          </div>
        </div>
      </div>
    </div>
  );
}
