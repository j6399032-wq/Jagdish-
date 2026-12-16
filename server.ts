import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import JSZip from 'jszip';
import { ALL_UNITY_PROJECT_FILES, UNITY_REQUIRED_FOLDERS } from './src/unity/unityProjectFiles.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface PlayerRoomState {
  id: string;
  name: string;
  roomId: string;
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
  updatedAt: number;
}

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json());

// Server-authoritative room registry
const rooms = new Map<string, Map<string, { ws: WebSocket; state: PlayerRoomState }>>();

function getOrCreateRoom(roomId: string) {
  let room = rooms.get(roomId);
  if (!room) {
    room = new Map();
    rooms.set(roomId, room);
  }
  return room;
}

function broadcastToRoom(roomId: string, payload: unknown, excludeId?: string) {
  const room = rooms.get(roomId);
  if (!room) return;
  const serialized = JSON.stringify(payload);
  for (const [pid, client] of room.entries()) {
    if (pid !== excludeId && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(serialized);
    }
  }
}

app.get('/api/health', (_req, res) => {
  let totalPlayers = 0;
  for (const r of rooms.values()) totalPlayers += r.size;
  res.json({
    ok: true,
    rooms: rooms.size,
    onlinePlayers: totalPlayers,
    unityFilesCount: ALL_UNITY_PROJECT_FILES.length,
  });
});

app.get('/api/rooms', (_req, res) => {
  const list = Array.from(rooms.entries()).map(([roomId, members]) => ({
    roomId,
    playerCount: members.size,
  }));
  res.json({ rooms: list });
});

app.get('/api/unity-project.zip', async (_req, res) => {
  try {
    const zip = new JSZip();
    for (const folder of UNITY_REQUIRED_FOLDERS) {
      zip.folder(folder);
    }
    for (const file of ALL_UNITY_PROJECT_FILES) {
      zip.file(file.path, file.content);
    }

    const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="BharatTractorLife3D_UnityProject.zip"');
    res.send(buffer);
  } catch (err) {
    console.error('Failed to generate Unity project zip:', err);
    res.status(500).json({ error: 'Failed to package Unity project archive' });
  }
});

async function startServer() {
  const server = http.createServer(app);

  // Attach WebSocket multiplayer server on /ws
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    const playerId = `plr_${Math.random().toString(36).slice(2, 9)}`;
    let activeRoomId = '';

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());

        if (msg.type === 'join') {
          const nextRoom = String(msg.roomId || 'bharat-convoy-1').slice(0, 32);
          if (activeRoomId && rooms.has(activeRoomId)) {
            rooms.get(activeRoomId)!.delete(playerId);
            broadcastToRoom(activeRoomId, { type: 'player_left', playerId });
          }

          activeRoomId = nextRoom;
          const room = getOrCreateRoom(activeRoomId);
          const initialState: PlayerRoomState = {
            id: playerId,
            name: String(msg.name || 'KisanDriver').slice(0, 24),
            roomId: activeRoomId,
            vehicleId: String(msg.vehicleId || 'tractor_green'),
            paintColor: String(msg.paintColor || '#1f8a3b'),
            plateNumber: String(msg.plateNumber || 'PB 10 BT 0575'),
            x: Number(msg.x || -110),
            y: Number(msg.y || 0),
            z: Number(msg.z || 105),
            rotY: Number(msg.rotY || 0),
            speed: 0,
            headlights: false,
            horn: false,
            updatedAt: Date.now(),
          };
          room.set(playerId, { ws, state: initialState });

          // Send welcome + snapshot of existing players
          const peers = Array.from(room.values())
            .filter((p) => p.state.id !== playerId)
            .map((p) => p.state);

          ws.send(
            JSON.stringify({
              type: 'welcome',
              playerId,
              roomId: activeRoomId,
              players: peers,
            }),
          );

          broadcastToRoom(
            activeRoomId,
            { type: 'player_joined', player: initialState },
            playerId,
          );
        } else if (msg.type === 'state' && activeRoomId) {
          const room = rooms.get(activeRoomId);
          const entry = room?.get(playerId);
          if (!entry) return;

          entry.state.x = Number(msg.x) || 0;
          entry.state.y = Number(msg.y) || 0;
          entry.state.z = Number(msg.z) || 0;
          entry.state.rotY = Number(msg.rotY) || 0;
          entry.state.speed = Number(msg.speed) || 0;
          entry.state.vehicleId = String(msg.vehicleId || entry.state.vehicleId);
          entry.state.paintColor = String(msg.paintColor || entry.state.paintColor);
          entry.state.plateNumber = String(msg.plateNumber || entry.state.plateNumber);
          entry.state.headlights = Boolean(msg.headlights);
          entry.state.horn = Boolean(msg.horn);
          entry.state.updatedAt = Date.now();

          broadcastToRoom(
            activeRoomId,
            { type: 'player_state', player: entry.state },
            playerId,
          );
        } else if (msg.type === 'chat' && activeRoomId) {
          const room = rooms.get(activeRoomId);
          const entry = room?.get(playerId);
          if (!entry) return;
          const text = String(msg.text || '').trim().slice(0, 140);
          if (!text) return;

          broadcastToRoom(activeRoomId, {
            type: 'chat_message',
            playerId,
            name: entry.state.name,
            text,
            timestamp: Date.now(),
          });
        }
      } catch {
        // Ignore malformed packets
      }
    });

    ws.on('close', () => {
      if (activeRoomId && rooms.has(activeRoomId)) {
        const room = rooms.get(activeRoomId)!;
        room.delete(playerId);
        broadcastToRoom(activeRoomId, { type: 'player_left', playerId });
        if (room.size === 0) {
          rooms.delete(activeRoomId);
        }
      }
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Bharat Tractor Life 3D Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
