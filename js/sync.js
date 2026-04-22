/* ═══════════════════════════════════════════════════════════
   LUMIN v5.0 — Sync Module (Socket.io + BroadcastChannel)
   Dual-mode: Socket.io for production, BroadcastChannel fallback
   API is identical regardless of transport layer.
   ═══════════════════════════════════════════════════════════ */

const LuminSync = (() => {
  let socket = null;
  let channel = null;
  let roomCode = null;
  let role = null; // 'admin' or 'mobile'
  let useSocket = false;
  let onCommandCallback = null;
  let onConnectionCallback = null;
  let onStatsCallback = null;
  let connectedDevices = new Map();
  let pollInterval = null;
  let latency = 0;
  let stats = { connected: 0, vibratePercent: 0, torchPercent: 0 };

  /* ─── Detect Socket.io Availability ─── */
  function socketAvailable() {
    return typeof io !== 'undefined';
  }

  /* ─── Connect Socket.io ─── */
  function connectSocket() {
    if (!socketAvailable()) return false;
    try {
      const serverUrl = window.location.origin;
      socket = io(serverUrl, {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 10,
      });

      socket.on('connect', () => {
        console.log('[Sync] Socket.io connected:', socket.id);
        useSocket = true;
        measureLatency();
      });

      socket.on('disconnect', () => {
        console.log('[Sync] Socket.io disconnected');
      });

      socket.on('reconnect', () => {
        console.log('[Sync] Socket.io reconnected');
        // Re-join room on reconnect
        if (role === 'admin' && roomCode) {
          socket.emit('room:create', { code: roomCode });
        }
      });

      return true;
    } catch (e) {
      console.warn('[Sync] Socket.io connection failed, using fallback');
      return false;
    }
  }

  /* ─── Measure Latency ─── */
  function measureLatency() {
    if (!socket || !socket.connected) return;
    const start = Date.now();
    socket.emit('ping:check', { clientTime: start }, (response) => {
      latency = Date.now() - start;
    });
  }

  /* ─── Generate Room Code ─── */
  function generateRoomCode() {
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  /* ─── Initialize as Admin ─── */
  function initAdmin(code) {
    roomCode = code || generateRoomCode();
    role = 'admin';

    // Try Socket.io first
    if (connectSocket() && socket) {
      socket.emit('room:create', { code: roomCode }, (response) => {
        if (response?.success) {
          roomCode = response.code;
          console.log('[Sync] Room created via Socket.io:', roomCode);
        }
      });

      // Listen for stats updates from server
      socket.on('room:stats', (s) => {
        stats = s;
        if (onConnectionCallback) onConnectionCallback(s.connected);
        if (onStatsCallback) onStatsCallback(s);
      });

      // Listen for votes
      socket.on('vote:received', (data) => {
        if (onCommandCallback) onCommandCallback({ type: 'vote-response', ...data });
      });

      // Latency check every 5s
      setInterval(measureLatency, 5000);
    }

    // Always set up BroadcastChannel as fallback/supplement
    setupBroadcastChannel();

    // Store room in localStorage for cross-tab discovery
    const roomData = {
      code: roomCode,
      created: Date.now(),
      state: {},
      command: null,
      commandId: 0,
      devices: [],
    };
    localStorage.setItem('lumin_room_' + roomCode, JSON.stringify(roomData));
    localStorage.setItem('lumin_active_room', roomCode);

    // Poll for local connections
    pollInterval = setInterval(pollConnections, 2000);

    return roomCode;
  }

  /* ─── Initialize as Mobile ─── */
  function initMobile(code, seatId, vibrateConsent, torchConsent) {
    roomCode = code;
    role = 'mobile';

    // Try Socket.io first
    if (connectSocket() && socket) {
      return new Promise((resolve) => {
        // Wait for connection
        const tryJoin = () => {
          socket.emit('room:join', {
            code: roomCode,
            seat: seatId,
            vibrateConsent: !!vibrateConsent,
            torchConsent: !!torchConsent,
          }, (response) => {
            if (response?.success) {
              console.log('[Sync] Joined room via Socket.io:', roomCode);

              // Listen for commands from admin
              socket.on('cmd:receive', (cmd) => {
                if (onCommandCallback) onCommandCallback(cmd);
              });

              // Listen for room closed
              socket.on('room:closed', () => {
                console.log('[Sync] Room closed by admin');
                if (onCommandCallback) onCommandCallback({ type: 'room-closed' });
              });

              resolve({ success: true, deviceId: socket.id, roomCode });
            } else {
              // Fall back to BroadcastChannel
              resolve(initMobileLocal(code, seatId, vibrateConsent));
            }
          });
        };

        if (socket.connected) {
          tryJoin();
        } else {
          socket.on('connect', tryJoin);
          // Timeout: fall back after 3s
          setTimeout(() => {
            if (!socket.connected) {
              resolve(initMobileLocal(code, seatId, vibrateConsent));
            }
          }, 3000);
        }
      });
    }

    // Fallback: BroadcastChannel + localStorage
    return initMobileLocal(code, seatId, vibrateConsent);
  }

  /* ─── Local Mobile Init (BroadcastChannel fallback) ─── */
  function initMobileLocal(code, seatId, vibrateConsent) {
    const deviceId = 'dev_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
    const roomKey = 'lumin_room_' + code;
    const roomData = JSON.parse(localStorage.getItem(roomKey) || 'null');
    if (!roomData) return { success: false, error: 'Salle introuvable' };

    const device = {
      id: deviceId,
      seat: seatId,
      vibrateConsent,
      joinedAt: Date.now(),
      lastSeen: Date.now(),
    };
    roomData.devices = roomData.devices || [];
    roomData.devices.push(device);
    localStorage.setItem(roomKey, JSON.stringify(roomData));

    setupBroadcastChannel();

    if (channel) {
      try { channel.postMessage({ type: 'device-join', device }); } catch(e) {}
    }

    // Poll for commands
    let lastCommandId = 0;
    pollInterval = setInterval(() => {
      const data = JSON.parse(localStorage.getItem(roomKey) || '{}');
      if (data.commandId && data.commandId > lastCommandId) {
        lastCommandId = data.commandId;
        if (data.command && onCommandCallback) onCommandCallback(data.command);
      }
    }, 100);

    return { success: true, deviceId, roomCode: code };
  }

  /* ─── Setup BroadcastChannel ─── */
  function setupBroadcastChannel() {
    try {
      channel = new BroadcastChannel('lumin_room_' + roomCode);
      channel.onmessage = (event) => {
        const msg = event.data;
        if (role === 'admin') {
          if (msg.type === 'device-join') {
            connectedDevices.set(msg.device.id, msg.device);
            if (onConnectionCallback) onConnectionCallback(getConnectedCount());
          } else if (msg.type === 'device-leave') {
            connectedDevices.delete(msg.deviceId);
            if (onConnectionCallback) onConnectionCallback(getConnectedCount());
          } else if (msg.type === 'vote-response') {
            if (onCommandCallback) onCommandCallback(msg);
          }
        } else {
          if (msg.type === 'command' || msg.type === 'state') {
            if (onCommandCallback) onCommandCallback(msg.command || msg.state);
          }
        }
      };
    } catch(e) {
      console.warn('[Sync] BroadcastChannel not supported');
    }
  }

  /* ─── Send Command (Admin → All Devices) ─── */
  function sendCommand(command) {
    if (role !== 'admin') return;
    const cmd = { ...command, timestamp: Date.now() };

    // Socket.io (primary)
    if (useSocket && socket?.connected) {
      socket.emit('cmd:broadcast', cmd);
    }

    // BroadcastChannel (fallback/supplement for same-browser tabs)
    if (channel) {
      try { channel.postMessage({ type: 'command', command: cmd }); } catch(e) {}
    }

    // localStorage (fallback)
    const roomKey = 'lumin_room_' + roomCode;
    const roomData = JSON.parse(localStorage.getItem(roomKey) || '{}');
    roomData.command = cmd;
    roomData.commandId = (roomData.commandId || 0) + 1;
    localStorage.setItem(roomKey, JSON.stringify(roomData));
  }

  /* ─── Send State Update (continuous sync) ─── */
  function sendState(broadcastState) {
    if (role !== 'admin') return;

    // Socket.io
    if (useSocket && socket?.connected) {
      socket.emit('cmd:state', broadcastState);
    }

    // BroadcastChannel
    if (channel) {
      try { channel.postMessage({ type: 'state', state: broadcastState }); } catch(e) {}
    }

    // localStorage
    const roomKey = 'lumin_room_' + roomCode;
    const roomData = JSON.parse(localStorage.getItem(roomKey) || '{}');
    roomData.state = broadcastState;
    roomData.command = broadcastState;
    roomData.commandId = (roomData.commandId || 0) + 1;
    localStorage.setItem(roomKey, JSON.stringify(roomData));
  }

  /* ─── Poll Connections (local fallback) ─── */
  function pollConnections() {
    if (role !== 'admin') return;
    const roomKey = 'lumin_room_' + roomCode;
    const roomData = JSON.parse(localStorage.getItem(roomKey) || '{}');
    const devices = roomData.devices || [];
    const now = Date.now();
    const active = devices.filter(d => now - d.lastSeen < 30000);
    if (active.length !== devices.length) {
      roomData.devices = active;
      localStorage.setItem(roomKey, JSON.stringify(roomData));
    }
    // Only update if not getting socket stats
    if (!useSocket) {
      if (onConnectionCallback) onConnectionCallback(active.length);
    }
  }

  /* ─── Check if room exists ─── */
  function roomExists(code) {
    // Check localStorage first (instant)
    if (localStorage.getItem('lumin_room_' + code)) return true;

    // Check server (async, but for sync API we return optimistically)
    if (useSocket && socket?.connected) {
      socket.emit('room:exists', { code }, (response) => {
        // This is async; for now, localStorage check is primary
      });
    }
    return false;
  }

  /* ─── Async room check (for mobile) ─── */
  function roomExistsAsync(code) {
    return new Promise((resolve) => {
      // localStorage check
      if (localStorage.getItem('lumin_room_' + code)) {
        resolve(true);
        return;
      }

      // Socket.io server check
      if (socketAvailable()) {
        if (!socket) connectSocket();
        if (socket) {
          const tryCheck = () => {
            socket.emit('room:exists', { code }, (response) => {
              resolve(response?.exists || false);
            });
          };
          if (socket.connected) {
            tryCheck();
          } else {
            socket.on('connect', tryCheck);
            setTimeout(() => resolve(false), 3000);
          }
          return;
        }
      }

      resolve(false);
    });
  }

  /* ─── Send Vote (Mobile → Admin) ─── */
  function sendVote(option) {
    if (useSocket && socket?.connected) {
      socket.emit('vote:cast', { option, timestamp: Date.now() });
    }
    if (channel) {
      try { channel.postMessage({ type: 'vote-response', option, timestamp: Date.now() }); } catch(e) {}
    }
  }

  /* ─── Getters ─── */
  function getConnectedCount() {
    if (useSocket) return stats.connected;
    const roomData = JSON.parse(localStorage.getItem('lumin_room_' + roomCode) || '{}');
    return (roomData.devices || []).length;
  }

  function getRoomCode() { return roomCode; }
  function getRole() { return role; }
  function getLatency() { return latency; }
  function getStats() { return stats; }
  function isSocketConnected() { return useSocket && socket?.connected; }
  function getTransport() { return useSocket ? 'socket.io' : 'broadcast-channel'; }

  /* ─── Event Registration ─── */
  function onCommand(cb) { onCommandCallback = cb; }
  function onConnection(cb) { onConnectionCallback = cb; }
  function onStats(cb) { onStatsCallback = cb; }

  /* ─── Cleanup ─── */
  function destroy() {
    if (pollInterval) clearInterval(pollInterval);
    if (channel) channel.close();
    if (socket) socket.disconnect();
    if (role === 'admin' && roomCode) {
      localStorage.removeItem('lumin_room_' + roomCode);
      localStorage.removeItem('lumin_active_room');
    }
  }

  return {
    generateRoomCode, initAdmin, initMobile,
    sendCommand, sendState,
    onCommand, onConnection, onStats, sendVote,
    roomExists, roomExistsAsync,
    getConnectedCount, getRoomCode, getRole,
    getLatency, getStats, isSocketConnected, getTransport,
    destroy,
  };
})();

if (typeof window !== 'undefined') window.LuminSync = LuminSync;
