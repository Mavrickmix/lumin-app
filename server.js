/* ═══════════════════════════════════════════════════════════
   LUMIN v5.0 — Production Server
   Express + Socket.io for real-time crowd engagement
   ═══════════════════════════════════════════════════════════ */

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');

const PORT = process.env.PORT || 3000;
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  pingInterval: 5000,
  pingTimeout: 10000,
  maxHttpBufferSize: 1e6, // 1MB max payload
});

app.use(cors());

/* ─── Serve Static Files ─── */
app.use(express.static(path.join(__dirname)));

/* ─── Routes ─── */
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'admin.html')));
app.get('/mobile', (req, res) => res.sendFile(path.join(__dirname, 'mobile.html')));

/* ─── Room Manager ─── */
const rooms = new Map();

function createRoom(code) {
  if (rooms.has(code)) return rooms.get(code);
  const room = {
    code,
    adminSocketId: null,
    created: Date.now(),
    devices: new Map(),
    currentState: null,
    lastCommand: null,
    stats: { vibrateConsent: 0, torchConsent: 0 },
  };
  rooms.set(code, room);
  return room;
}

function getRoomStats(room) {
  const total = room.devices.size;
  let vibrateOK = 0, torchOK = 0;
  for (const d of room.devices.values()) {
    if (d.vibrateConsent) vibrateOK++;
    if (d.torchConsent) torchOK++;
  }
  return {
    connected: total,
    vibratePercent: total > 0 ? Math.round(vibrateOK / total * 100) : 0,
    torchPercent: total > 0 ? Math.round(torchOK / total * 100) : 0,
  };
}

function generateCode() {
  let code;
  do { code = String(Math.floor(1000 + Math.random() * 9000)); }
  while (rooms.has(code));
  return code;
}

/* ─── Socket.io Event Handling ─── */
io.on('connection', (socket) => {
  let currentRoom = null;
  let deviceInfo = null;

  /* ── Admin: Create Room ── */
  socket.on('room:create', (data, ack) => {
    const code = data?.code || generateCode();
    const room = createRoom(code);
    room.adminSocketId = socket.id;
    socket.join('room_' + code);
    currentRoom = code;

    console.log(`[ADMIN] Room ${code} created by ${socket.id}`);
    if (ack) ack({ success: true, code });
  });

  /* ── Mobile: Join Room ── */
  socket.on('room:join', (data, ack) => {
    const code = data?.code;
    if (!code || !rooms.has(code)) {
      if (ack) ack({ success: false, error: 'Salle introuvable' });
      return;
    }

    const room = rooms.get(code);
    const device = {
      id: socket.id,
      seat: data.seat || 'STANDING',
      vibrateConsent: !!data.vibrateConsent,
      torchConsent: !!data.torchConsent,
      joinedAt: Date.now(),
    };

    room.devices.set(socket.id, device);
    socket.join('room_' + code);
    currentRoom = code;
    deviceInfo = device;

    // Notify admin of new device count
    const stats = getRoomStats(room);
    io.to(room.adminSocketId).emit('room:stats', stats);

    // Send current state to new device if exists
    if (room.lastCommand) {
      socket.emit('cmd:receive', room.lastCommand);
    }

    console.log(`[DEVICE] ${socket.id} joined room ${code} (seat: ${device.seat}) — Total: ${room.devices.size}`);
    if (ack) ack({ success: true, deviceId: socket.id, roomCode: code });
  });

  /* ── Admin: Check Room Exists ── */
  socket.on('room:exists', (data, ack) => {
    if (ack) ack({ exists: rooms.has(data?.code) });
  });

  /* ── Admin → Devices: Broadcast Command ── */
  socket.on('cmd:broadcast', (command) => {
    if (!currentRoom) return;
    const room = rooms.get(currentRoom);
    if (!room || room.adminSocketId !== socket.id) return;

    const cmd = { ...command, timestamp: Date.now() };
    room.lastCommand = cmd;
    socket.to('room_' + currentRoom).emit('cmd:receive', cmd);
  });

  /* ── Admin → Devices: State Sync (frequent) ── */
  socket.on('cmd:state', (state) => {
    if (!currentRoom) return;
    const room = rooms.get(currentRoom);
    if (!room || room.adminSocketId !== socket.id) return;

    room.currentState = state;
    room.lastCommand = state;
    socket.to('room_' + currentRoom).emit('cmd:receive', state);
  });

  /* ── Mobile → Admin: Vote ── */
  socket.on('vote:cast', (data) => {
    if (!currentRoom) return;
    const room = rooms.get(currentRoom);
    if (!room) return;
    io.to(room.adminSocketId).emit('vote:received', {
      option: data.option,
      deviceId: socket.id,
      seat: deviceInfo?.seat,
    });
  });

  /* ── Mobile → Admin: Torch Status ── */
  socket.on('torch:status', (data) => {
    if (!currentRoom || !deviceInfo) return;
    deviceInfo.torchActive = data.active;
  });

  /* ── Ping/Latency Check ── */
  socket.on('ping:check', (data, ack) => {
    if (ack) ack({ serverTime: Date.now() });
  });

  /* ── Disconnect ── */
  socket.on('disconnect', () => {
    if (!currentRoom) return;
    const room = rooms.get(currentRoom);
    if (!room) return;

    if (room.adminSocketId === socket.id) {
      // Admin disconnected — notify all devices
      io.to('room_' + currentRoom).emit('room:closed');
      console.log(`[ADMIN] Room ${currentRoom} closed`);
      rooms.delete(currentRoom);
    } else {
      // Device disconnected
      room.devices.delete(socket.id);
      const stats = getRoomStats(room);
      io.to(room.adminSocketId).emit('room:stats', stats);
      console.log(`[DEVICE] ${socket.id} left room ${currentRoom} — Total: ${room.devices.size}`);
    }
  });
});

/* ─── Admin API: Room Info ─── */
app.get('/api/rooms/:code', (req, res) => {
  const room = rooms.get(req.params.code);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  res.json(getRoomStats(room));
});

/* ─── Health Check ─── */
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    rooms: rooms.size,
    uptime: Math.floor(process.uptime()),
    totalDevices: Array.from(rooms.values()).reduce((s, r) => s + r.devices.size, 0),
  });
});

/* ─── Start Server ─── */
server.listen(PORT, () => {
  console.log('');
  console.log('  ╔═══════════════════════════════════════╗');
  console.log('  ║         LUMIN v5.0 — Server           ║');
  console.log('  ╠═══════════════════════════════════════╣');
  console.log(`  ║  🌐  http://localhost:${PORT}            ║`);
  console.log(`  ║  🎛   http://localhost:${PORT}/admin      ║`);
  console.log(`  ║  📱  http://localhost:${PORT}/mobile      ║`);
  console.log('  ║                                       ║');
  console.log('  ║  Socket.io: ready for connections      ║');
  console.log('  ╚═══════════════════════════════════════╝');
  console.log('');
});
