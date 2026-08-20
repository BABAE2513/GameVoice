import express, { Request, Response } from 'express';
import http from 'http';
import path from 'path';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { AccessToken } from 'livekit-server-sdk';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;
const httpServer = http.createServer(app);

app.use(express.json({ limit: '1mb' }));

// Curated top Roblox games with actual Place IDs to help users test instantly
const POPULAR_ROBLOX_GAMES = [
  { gameId: '2753915549', title: 'Blox Fruits', category: 'Action / RPG', playersOnline: '450k+' },
  { gameId: '4924922222', title: 'Brookhaven 🏡RP', category: 'Roleplay', playersOnline: '320k+' },
  { gameId: '17625359962', title: 'RIVALS (FPS)', category: 'Shooter', playersOnline: '180k+' },
  { gameId: '920587237', title: 'Adopt Me!', category: 'Simulation', playersOnline: '140k+' },
  { gameId: '6516141723', title: 'DOORS 👁️', category: 'Horror', playersOnline: '85k+' },
  { gameId: '3260590327', title: 'Tower Defense Simulator', category: 'Strategy', playersOnline: '60k+' },
  { gameId: '286090443', title: 'Arsenal', category: 'Action', playersOnline: '40k+' },
  { gameId: '15561560435', title: 'Dress To Impress', category: 'Fashion', playersOnline: '110k+' }
];

// Room storage for active WebRTC signaling and presence
interface ClientSession {
  ws: WebSocket;
  userId: string;
  username: string;
  roomId: string;
  isMuted: boolean;
  isDeafened: boolean;
  isSpeaking: boolean;
  avatarColor: string;
  joinedAt: number;
}

interface StoredMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
  avatarColor?: string;
}

// In-memory room manager (Game ID + Server ID)
const rooms = new Map<string, Map<string, ClientSession>>();
const roomChatHistory = new Map<string, StoredMessage[]>();
const roomMetadata = new Map<string, {
  roomLanguage: 'ru' | 'en' | 'es' | 'all';
  countryCode: string;
  countryName: string;
  flagEmoji: string;
  createdAt: number;
}>();

// Helper to determine country and flag from room language
function getLanguageCountryInfo(lang?: string): {
  roomLanguage: 'ru' | 'en' | 'es' | 'all';
  countryCode: string;
  countryName: string;
  flagEmoji: string;
  createdAt: number;
} {
  const normalized = (lang || 'ru').toLowerCase();
  switch (normalized) {
    case 'ru':
    case 'russian':
    case 'русский':
      return { roomLanguage: 'ru', countryCode: 'RU', countryName: 'Россия / СНГ (Русский)', flagEmoji: '🇷🇺', createdAt: Date.now() };
    case 'es':
    case 'spanish':
    case 'español':
      return { roomLanguage: 'es', countryCode: 'ES', countryName: 'España / LATAM (Español)', flagEmoji: '🇪🇸', createdAt: Date.now() };
    case 'en':
    case 'english':
    case 'английский':
      return { roomLanguage: 'en', countryCode: 'US', countryName: 'USA / UK (English)', flagEmoji: '🇺🇸', createdAt: Date.now() };
    default:
      return { roomLanguage: 'ru', countryCode: 'RU', countryName: 'Россия / СНГ (Русский)', flagEmoji: '🇷🇺', createdAt: Date.now() };
  }
}

// Color palette for user avatars
const AVATAR_COLORS = [
  '#10b981', '#06b6d4', '#3b82f6', '#6366f1',
  '#8b5cf6', '#ec4899', '#f43f5e', '#f59e0b'
];

function sanitizeIdentifier(str: string, maxLen = 64): string {
  if (!str || typeof str !== 'string') return '';
  return str
    .trim()
    .replace(/[\s\/\\]+/g, '_')
    .replace(/[^\p{L}\p{N}_\-\.]/gu, '')
    .substring(0, maxLen);
}

function sanitizeText(text: string, maxLen = 500): string {
  if (!text || typeof text !== 'string') return '';
  return text.trim().slice(0, maxLen);
}

function getRandomColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % AVATAR_COLORS.length;
  return AVATAR_COLORS[index];
}

// Generate LiveKit token or fallback token
async function generateLiveKitToken(roomId: string, participantName: string, participantIdentity: string): Promise<string> {
  const apiKey = process.env.LIVEKIT_API_KEY || 'devkey';
  const apiSecret = process.env.LIVEKIT_API_SECRET || 'secret';

  try {
    const at = new AccessToken(apiKey, apiSecret, {
      identity: participantIdentity,
      name: participantName,
      ttl: '12h'
    });
    at.addGrant({
      roomJoin: true,
      room: roomId,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true
    });
    return await at.toJwt();
  } catch (err) {
    console.error('LiveKit token generation note:', err);
    // Fallback simple base64 token if LiveKit SDK fails
    return Buffer.from(JSON.stringify({ roomId, identity: participantIdentity, name: participantName, exp: Date.now() + 43200000 })).toString('base64');
  }
}

// -------------------------------------------------------------
// REST API ENDPOINTS
// -------------------------------------------------------------

// Health check
app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    activeRooms: rooms.size,
    totalUsers: Array.from(rooms.values()).reduce((acc, r) => acc + r.size, 0),
    timestamp: Date.now()
  });
});

// Curated Roblox games
app.get('/api/popular-games', (req: Request, res: Response) => {
  res.json({ games: POPULAR_ROBLOX_GAMES });
});

// Join room request (Step 9 of MVP spec)
app.post('/api/join', async (req: Request, res: Response) => {
  try {
    const rawGameId = req.body.gameId;
    const rawServerId = req.body.serverId;
    const rawUsername = req.body.username;
    const rawRoomLanguage = req.body.roomLanguage;

    const gameId = sanitizeIdentifier(String(rawGameId || ''));
    let serverId = sanitizeIdentifier(String(rawServerId || ''));

    // Support "Global" / "global" / "глобал" for cross-server common voice room
    if (['global', 'глобал', 'все', 'all', 'global-server'].includes(serverId.toLowerCase())) {
      serverId = 'Global';
    }

    let username = sanitizeText(String(rawUsername || ''), 32);

    if (!gameId) {
      return res.status(400).json({ success: false, error: 'Game ID is required (e.g. 123456789 or Blox Fruits)' });
    }
    if (!serverId) {
      return res.status(400).json({ success: false, error: 'Server ID is required (e.g. abcdef123456 or Global)' });
    }
    if (!username) {
      username = `Player_${Math.floor(1000 + Math.random() * 9000)}`;
    }

    // Fundamental principle: Room ID = Game ID + Server ID
    const roomId = `game_${gameId}_server_${serverId}`;
    const participantId = `p_${Math.random().toString(36).substring(2, 10)}`;

    const langInfo = getLanguageCountryInfo(rawRoomLanguage);
    if (!roomMetadata.has(roomId)) {
      roomMetadata.set(roomId, {
        ...langInfo,
        createdAt: Date.now()
      });
    } else if (rawRoomLanguage && ['ru', 'en', 'es'].includes(rawRoomLanguage)) {
      // Update room language if specified
      const currentMeta = roomMetadata.get(roomId)!;
      roomMetadata.set(roomId, {
        ...currentMeta,
        ...langInfo
      });
    }

    const meta = roomMetadata.get(roomId)!;
    const token = await generateLiveKitToken(roomId, username, participantId);
    const livekitUrl = process.env.LIVEKIT_URL || '';

    return res.json({
      success: true,
      roomId,
      gameId,
      serverId,
      participantId,
      username,
      roomLanguage: meta.roomLanguage,
      countryCode: meta.countryCode,
      countryName: meta.countryName,
      flagEmoji: meta.flagEmoji,
      token,
      livekitUrl,
      wsUrl: '/ws',
      serverTimestamp: Date.now()
    });
  } catch (err: any) {
    console.error('Error in /api/join:', err);
    return res.status(500).json({ success: false, error: 'Failed to create room session' });
  }
});

// Top active voice rooms sorted by online participants
app.get('/api/top-rooms', (req: Request, res: Response) => {
  const activeRoomsList: any[] = [];

  for (const [roomId, clientMap] of rooms.entries()) {
    if (clientMap.size === 0) continue;

    // Parse roomId: game_<gameId>_server_<serverId>
    const match = roomId.match(/^game_(.+)_server_(.+)$/);
    let gameId = match ? match[1] : '';
    let serverId = match ? match[2] : '';

    const popularGame = POPULAR_ROBLOX_GAMES.find(g => g.gameId === gameId);
    const gameTitle = popularGame ? popularGame.title : (gameId ? `Game ${gameId}` : 'Roblox Room');
    const category = popularGame ? popularGame.category : 'Roblox';

    const participants = Array.from(clientMap.values());
    const speakingCount = participants.filter(p => p.isSpeaking).length;

    const topParticipants = participants.slice(0, 6).map(p => ({
      id: p.userId,
      username: p.username,
      avatarColor: p.avatarColor,
      isSpeaking: p.isSpeaking
    }));

    const isGlobal = serverId.toLowerCase() === 'global';
    const meta = roomMetadata.get(roomId) || getLanguageCountryInfo('ru');

    activeRoomsList.push({
      roomId,
      gameId,
      gameTitle,
      category,
      serverId,
      isGlobal,
      roomLanguage: meta.roomLanguage,
      countryCode: meta.countryCode,
      countryName: meta.countryName,
      flagEmoji: meta.flagEmoji,
      participantCount: clientMap.size,
      speakingCount,
      topParticipants,
      createdAt: meta.createdAt || participants[0]?.joinedAt || Date.now()
    });
  }

  // Sort by highest online first
  activeRoomsList.sort((a, b) => b.participantCount - a.participantCount);

  return res.json({
    success: true,
    totalActiveRooms: activeRoomsList.length,
    totalOnlineUsers: activeRoomsList.reduce((acc, r) => acc + r.participantCount, 0),
    rooms: activeRoomsList
  });
});

// Room metadata & participant count
app.get('/api/rooms/:roomId', (req: Request, res: Response) => {
  const roomId = req.params.roomId;
  const room = rooms.get(roomId);
  const meta = roomMetadata.get(roomId) || getLanguageCountryInfo('ru');
  if (!room) {
    return res.json({
      exists: false,
      count: 0,
      participants: [],
      roomLanguage: meta.roomLanguage,
      countryCode: meta.countryCode,
      countryName: meta.countryName,
      flagEmoji: meta.flagEmoji
    });
  }
  return res.json({
    exists: true,
    count: room.size,
    roomLanguage: meta.roomLanguage,
    countryCode: meta.countryCode,
    countryName: meta.countryName,
    flagEmoji: meta.flagEmoji,
    participants: Array.from(room.values()).map(p => ({
      userId: p.userId,
      username: p.username,
      isMuted: p.isMuted,
      isDeafened: p.isDeafened,
      isSpeaking: p.isSpeaking,
      avatarColor: p.avatarColor,
      joinedAt: p.joinedAt
    }))
  });
});

// -------------------------------------------------------------
// OAuth 2.0 API Endpoints (Phase 2 & Specification Support)
// -------------------------------------------------------------
app.get('/api/auth/oauth-info', (req: Request, res: Response) => {
  const clientId = process.env.ROBLOX_CLIENT_ID || '';
  const redirectUri = process.env.ROBLOX_REDIRECT_URI || `${req.protocol}://${req.get('host')}/api/auth/roblox/callback`;
  res.json({
    provider: 'Roblox OAuth 2.0 (OpenID Connect)',
    configured: Boolean(clientId),
    clientId: clientId ? `${clientId.slice(0, 4)}...` : 'Not Configured (MVP Manual Mode Active)',
    authUrl: 'https://apis.roblox.com/oauth/v1/authorize',
    tokenUrl: 'https://apis.roblox.com/oauth/v1/token',
    userinfoUrl: 'https://apis.roblox.com/oauth/v1/userinfo',
    scopes: ['openid', 'profile'],
    redirectUri,
    statusNotice: 'MVP functions seamlessly in direct Game ID + Server ID mode without requiring Roblox account credentials.'
  });
});

app.get('/api/auth/roblox/login', (req: Request, res: Response) => {
  const clientId = process.env.ROBLOX_CLIENT_ID;
  if (!clientId) {
    return res.redirect('/?oauth_notice=manual_mode_active');
  }
  const redirectUri = process.env.ROBLOX_REDIRECT_URI || `${req.protocol}://${req.get('host')}/api/auth/roblox/callback`;
  const state = Math.random().toString(36).substring(2, 15);
  const robloxAuthUrl = `https://apis.roblox.com/oauth/v1/authorize?client_id=${encodeURIComponent(clientId)}&response_type=code&redirect_uri=${encodeURIComponent(redirectUri)}&scope=openid+profile&state=${state}`;
  res.redirect(robloxAuthUrl);
});

app.get('/api/auth/roblox/callback', (req: Request, res: Response) => {
  const code = req.query.code;
  if (!code) {
    return res.redirect('/?oauth_error=no_code');
  }
  // Redirect back to client with auth signal
  res.redirect(`/?oauth_success=1&code=${encodeURIComponent(String(code))}`);
});

// -------------------------------------------------------------
// WEBSOCKET SERVER (WebRTC Voice Signaling + Text Chat)
// -------------------------------------------------------------
const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

wss.on('connection', (ws: WebSocket) => {
  let session: ClientSession | null = null;

  const broadcastToRoom = (roomId: string, message: any, excludeUserId?: string) => {
    const room = rooms.get(roomId);
    if (!room) return;
    const msgStr = JSON.stringify(message);
    for (const [userId, client] of room.entries()) {
      if (excludeUserId && userId === excludeUserId) continue;
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(msgStr);
      }
    }
  };

  const getRoomParticipants = (roomId: string) => {
    const room = rooms.get(roomId);
    if (!room) return [];
    return Array.from(room.values()).map(p => ({
      id: p.userId,
      username: p.username,
      isMuted: p.isMuted,
      isDeafened: p.isDeafened,
      isSpeaking: p.isSpeaking,
      avatarColor: p.avatarColor,
      joinedAt: p.joinedAt
    }));
  };

  ws.on('message', (data: string) => {
    try {
      const msg = JSON.parse(data.toString());

      switch (msg.type) {
        case 'join': {
          const { roomId, userId, username, isMuted } = msg;
          if (!roomId || !userId) return;

          if (!rooms.has(roomId)) {
            rooms.set(roomId, new Map());
          }
          if (!roomChatHistory.has(roomId)) {
            roomChatHistory.set(roomId, []);
          }

          const room = rooms.get(roomId)!;
          const avatarColor = getRandomColor(username || userId);

          session = {
            ws,
            userId,
            username: username || `Player_${userId.slice(-4)}`,
            roomId,
            isMuted: Boolean(isMuted),
            isDeafened: false,
            isSpeaking: false,
            avatarColor,
            joinedAt: Date.now()
          };

          room.set(userId, session);

          // Send confirmation & full state to newly joined user
          ws.send(JSON.stringify({
            type: 'joined',
            roomId,
            userId,
            participants: getRoomParticipants(roomId),
            chatHistory: roomChatHistory.get(roomId) || []
          }));

          // Notify others in room that new user joined
          broadcastToRoom(roomId, {
            type: 'user-joined',
            user: {
              id: session.userId,
              username: session.username,
              isMuted: session.isMuted,
              isDeafened: session.isDeafened,
              isSpeaking: false,
              avatarColor: session.avatarColor,
              joinedAt: session.joinedAt
            }
          }, userId);

          // Add system message to chat
          const sysMsg: StoredMessage = {
            id: `sys_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            senderId: 'system',
            senderName: 'GameVoice',
            text: `${session.username} joined the voice room.`,
            timestamp: Date.now()
          };
          const history = roomChatHistory.get(roomId) || [];
          history.push(sysMsg);
          if (history.length > 100) history.shift();
          roomChatHistory.set(roomId, history);

          broadcastToRoom(roomId, {
            type: 'chat',
            message: sysMsg
          });
          break;
        }

        case 'audio-stream': {
          if (!session || session.isMuted) return;
          broadcastToRoom(session.roomId, {
            type: 'audio-stream',
            fromUserId: session.userId,
            audioData: msg.audioData,
            sampleRate: msg.sampleRate || 24000
          }, session.userId);
          break;
        }

        case 'signal': {
          // WebRTC peer signaling (offer, answer, ICE candidate)
          const { targetUserId, signalData } = msg;
          if (!session || !targetUserId || !signalData) return;

          const room = rooms.get(session.roomId);
          if (!room) return;

          const target = room.get(targetUserId);
          if (target && target.ws.readyState === WebSocket.OPEN) {
            target.ws.send(JSON.stringify({
              type: 'signal',
              fromUserId: session.userId,
              fromUsername: session.username,
              signalData
            }));
          }
          break;
        }

        case 'user-state-change': {
          if (!session) return;
          if (typeof msg.isMuted === 'boolean') session.isMuted = msg.isMuted;
          if (typeof msg.isDeafened === 'boolean') session.isDeafened = msg.isDeafened;
          if (typeof msg.isSpeaking === 'boolean') session.isSpeaking = msg.isSpeaking;

          broadcastToRoom(session.roomId, {
            type: 'user-state-change',
            userId: session.userId,
            isMuted: session.isMuted,
            isDeafened: session.isDeafened,
            isSpeaking: session.isSpeaking,
            audioLevel: msg.audioLevel
          });
          break;
        }

        case 'chat': {
          if (!session || !msg.text) return;
          const cleanText = sanitizeText(String(msg.text), 500);
          if (!cleanText) return;

          const newMsg: StoredMessage = {
            id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            senderId: session.userId,
            senderName: session.username,
            text: cleanText,
            timestamp: Date.now(),
            avatarColor: session.avatarColor
          };

          const history = roomChatHistory.get(session.roomId) || [];
          history.push(newMsg);
          if (history.length > 100) history.shift();
          roomChatHistory.set(session.roomId, history);

          broadcastToRoom(session.roomId, {
            type: 'chat',
            message: newMsg
          });
          break;
        }

        case 'leave': {
          cleanupSession();
          break;
        }

        case 'ping': {
          ws.send(JSON.stringify({ type: 'pong', timestamp: Date.now() }));
          break;
        }
      }
    } catch (err) {
      console.error('Error parsing WS message:', err);
    }
  });

  const cleanupSession = () => {
    if (!session) return;
    const { roomId, userId, username } = session;
    session = null;

    const room = rooms.get(roomId);
    if (room) {
      room.delete(userId);

      // Broadcast user-left to remaining peers
      broadcastToRoom(roomId, {
        type: 'user-left',
        userId
      });

      // Add system message
      const sysMsg: StoredMessage = {
        id: `sys_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        senderId: 'system',
        senderName: 'GameVoice',
        text: `${username} left the room.`,
        timestamp: Date.now()
      };
      const history = roomChatHistory.get(roomId);
      if (history) {
        history.push(sysMsg);
        if (history.length > 100) history.shift();
      }

      broadcastToRoom(roomId, {
        type: 'chat',
        message: sysMsg
      });

      if (room.size === 0) {
        rooms.delete(roomId);
        // Clean up chat history after 30 min of idle
        setTimeout(() => {
          if (!rooms.has(roomId)) {
            roomChatHistory.delete(roomId);
          }
        }, 1800000);
      }
    }
  };

  ws.on('close', cleanupSession);
  ws.on('error', cleanupSession);
});

// -------------------------------------------------------------
// Vite Middleware & Static Serving
// -------------------------------------------------------------
async function start() {
  // Never cache Service Worker or HTML in PWA
  app.use((req, res, next) => {
    if (req.path === '/sw.js' || req.path === '/index.html' || req.path === '/') {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
    next();
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`🎮 GameVoice Server running on http://0.0.0.0:${PORT}`);
  });
}

start();
