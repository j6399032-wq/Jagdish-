import { useState } from 'react';
import { Expand, Minus, Plus, Navigation } from 'lucide-react';
import { MAP_POIS, MAP_ZONES } from '../game/catalog';

export interface GpsTarget {
  name: string;
  x: number;
  z: number;
}

interface MiniMapWidgetProps {
  playerX: number;
  playerZ: number;
  playerRotY: number;
  gpsTarget: GpsTarget | null;
  onOpenFullMap: () => void;
}

export function MiniMapWidget({
  playerX,
  playerZ,
  playerRotY,
  gpsTarget,
  onOpenFullMap,
}: MiniMapWidgetProps) {
  const [zoom, setZoom] = useState(1.0);

  // World half-span visible at zoom=1 is 140m (280m across)
  const viewHalfSpan = 140 / zoom;
  const viewSize = 200; // SVG viewBox 200x140
  const viewH = 140;
  const cx = viewSize / 2;
  const cy = viewH / 2;
  const scale = viewSize / (viewHalfSpan * 2);

  const toSvg = (wx: number, wz: number) => ({
    x: cx + (wx - playerX) * scale,
    y: cy + (wz - playerZ) * scale,
  });

  // Note: Three.js rotY = 0 faces +Z (downward in top-down North-up Z map),
  // rotY = +PI/2 faces +X (right). SVG rotation angle for upward-pointing arrow:
  // Upward vector in SVG is (0, -1), forward in Three.js is (sin(rotY), cos(rotY)).
  // Angle clockwise from (0, -1) to (sin, cos) is atan2(sin, -cos).
  const headingDeg = (Math.atan2(Math.sin(playerRotY), -Math.cos(playerRotY)) * 180) / Math.PI;

  const gpsSvg = gpsTarget ? toSvg(gpsTarget.x, gpsTarget.z) : null;
  const gpsDistM = gpsTarget
    ? Math.round(Math.hypot(gpsTarget.x - playerX, gpsTarget.z - playerZ))
    : null;

  // Clamp GPS edge beacon inside viewport border when target is off-radar
  const gpsEdgeBeacon = (() => {
    if (!gpsSvg) return null;
    const dx = gpsSvg.x - cx;
    const dy = gpsSvg.y - cy;
    const maxX = cx - 10;
    const maxY = cy - 10;
    if (Math.abs(dx) <= maxX && Math.abs(dy) <= maxY) return null;
    const factor = Math.max(Math.abs(dx) / maxX, Math.abs(dy) / maxY);
    return { x: cx + dx / factor, y: cy + dy / factor };
  })();

  const nhHoriz = toSvg(0, 0);
  const riverPos = toSvg(-72, 0);

  return (
    <div className="pointer-events-auto rounded-xl border border-slate-700/90 bg-[#0b1016] p-1.5 shadow-xl flex flex-col gap-1 w-36 [@media(min-height:520px)]:w-40 sm:[@media(min-height:520px)]:w-48">
      <div className="relative w-full h-16 [@media(min-height:520px)]:h-24 sm:[@media(min-height:520px)]:h-28 rounded-lg overflow-hidden border border-slate-800 bg-[#0f1c16]">
        <svg viewBox={`0 0 ${viewSize} ${viewH}`} className="w-full h-full block">
          {/* Farmland & city tint quadrants */}
          <rect x={0} y={0} width={viewSize} height={viewH} fill="#101f17" />

          {/* River */}
          <rect
            x={riverPos.x - 8 * scale}
            y={0}
            width={Math.max(4, 16 * scale)}
            height={viewH}
            fill="#0284c7"
            opacity={0.55}
          />

          {/* NH-48 Horizontal & Vertical Highways */}
          <line
            x1={0}
            y1={nhHoriz.y}
            x2={viewSize}
            y2={nhHoriz.y}
            stroke="#475569"
            strokeWidth={Math.max(3, 14 * scale)}
          />
          <line
            x1={0}
            y1={nhHoriz.y}
            x2={viewSize}
            y2={nhHoriz.y}
            stroke="#f59e0b"
            strokeWidth={0.8}
            strokeDasharray="4 4"
          />
          <line
            x1={nhHoriz.x}
            y1={0}
            x2={nhHoriz.x}
            y2={viewH}
            stroke="#475569"
            strokeWidth={Math.max(3, 12 * scale)}
          />

          {/* District Markers */}
          {MAP_ZONES.map((z) => {
            const p = toSvg(z.coords[0], z.coords[2]);
            return (
              <g key={z.id} transform={`translate(${p.x}, ${p.y})`}>
                <circle r={3.5} fill="#f97316" stroke="#0b1016" strokeWidth={1} />
                <text
                  y={-6}
                  textAnchor="middle"
                  fill="#cbd5e1"
                  fontSize={6.5}
                  fontWeight={700}
                >
                  {z.id.toUpperCase()}
                </text>
              </g>
            );
          })}

          {/* Petrol Pumps */}
          {MAP_POIS.petrolPumps.map((pump) => {
            const p = toSvg(pump.x, pump.z);
            return (
              <g key={pump.name} transform={`translate(${p.x}, ${p.y})`}>
                <rect x={-3} y={-3} width={6} height={6} rx={1.5} fill="#ef4444" stroke="#fff" strokeWidth={0.7} />
              </g>
            );
          })}

          {/* Tractor Showrooms */}
          {MAP_POIS.showrooms.map((sr) => {
            const p = toSvg(sr.x, sr.z);
            return (
              <g key={sr.name} transform={`translate(${p.x}, ${p.y})`}>
                <rect x={-3} y={-3} width={6} height={6} rx={1.5} fill="#22c55e" stroke="#fff" strokeWidth={0.7} />
              </g>
            );
          })}

          {/* GPS Navigation Route Line + Destination Pin */}
          {gpsSvg && (
            <>
              <line
                x1={cx}
                y1={cy}
                x2={gpsSvg.x}
                y2={gpsSvg.y}
                stroke="#38bdf8"
                strokeWidth={2}
                strokeDasharray="4 3"
              />
              <circle cx={gpsSvg.x} cy={gpsSvg.y} r={4.5} fill="#38bdf8" stroke="#fff" strokeWidth={1.2} />
            </>
          )}

          {/* Edge-clamped GPS beacon if destination is beyond zoom window */}
          {gpsEdgeBeacon && (
            <circle cx={gpsEdgeBeacon.x} cy={gpsEdgeBeacon.y} r={4} fill="#38bdf8" stroke="#0b1016" strokeWidth={1.2} />
          )}

          {/* Player Vehicle Direction Arrow */}
          <g transform={`translate(${cx}, ${cy}) rotate(${headingDeg})`}>
            <polygon
              points="0,-7.5 5.5,6 0,3 -5.5,6"
              fill="#facc15"
              stroke="#0b1016"
              strokeWidth={1.2}
            />
          </g>
        </svg>

        {/* Compass N tag */}
        <span className="absolute top-1 left-1.5 text-[9px] font-mono-tech font-bold text-slate-300 bg-[#0b1016]/85 px-1 rounded">
          N
        </span>

        {/* Zoom & Fullscreen Controls */}
        <div className="absolute bottom-1 right-1 flex items-center gap-0.5">
          <button
            onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.25).toFixed(2)))}
            className="w-5 h-5 rounded bg-[#0b1016]/90 border border-slate-700 text-slate-200 hover:bg-slate-800 flex items-center justify-center"
            title="Zoom Out"
            aria-label="Zoom Out Mini-Map"
          >
            <Minus className="w-3 h-3" />
          </button>
          <button
            onClick={() => setZoom((z) => Math.min(2.2, +(z + 0.25).toFixed(2)))}
            className="w-5 h-5 rounded bg-[#0b1016]/90 border border-slate-700 text-slate-200 hover:bg-slate-800 flex items-center justify-center"
            title="Zoom In"
            aria-label="Zoom In Mini-Map"
          >
            <Plus className="w-3 h-3" />
          </button>
          <button
            onClick={onOpenFullMap}
            className="w-5 h-5 rounded bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center"
            title="Open Full World Map"
            aria-label="Open Full World Map"
          >
            <Expand className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Bottom Mini-Map GPS Footer */}
      <button
        onClick={onOpenFullMap}
        className="flex items-center justify-between px-1.5 py-0.5 rounded bg-slate-900/90 hover:bg-slate-800 text-[10px] text-slate-200 transition-colors"
      >
        <span className="flex items-center gap-1 truncate">
          <Navigation className="w-2.5 h-2.5 text-sky-400 shrink-0" />
          <span className="truncate">{gpsTarget ? gpsTarget.name : 'Tap for GPS Map'}</span>
        </span>
        {gpsDistM !== null && (
          <span className="font-mono-tech text-sky-400 font-bold ml-1 shrink-0">{gpsDistM}m</span>
        )}
      </button>
    </div>
  );
}
