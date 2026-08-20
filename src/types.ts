/**
 * GameVoice Type Definitions
 */

export interface Participant {
  id: string;
  username: string;
  isMuted: boolean;
  isDeafened?: boolean;
  isSpeaking: boolean;
  audioLevel?: number; // 0 to 100
  joinedAt: number;
  avatarColor: string;
  volume?: number; // Local custom volume (0 to 200%)
  signalQuality?: 'good' | 'fair' | 'poor';
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
  avatarColor?: string;
  isSystem?: boolean;
}

export type RoomLanguage = 'ru' | 'en' | 'es' | 'all';

export interface JoinRoomPayload {
  gameId: string;
  serverId: string;
  username: string;
  roomLanguage?: RoomLanguage;
}

export interface JoinRoomResponse {
  success: boolean;
  roomId: string;
  gameId: string;
  serverId: string;
  participantId: string;
  username: string;
  roomLanguage?: RoomLanguage;
  token: string;
  livekitUrl?: string;
  wsUrl?: string;
  serverTimestamp: number;
  error?: string;
}

export interface SavedServer {
  id: string;
  gameId: string;
  serverId: string;
  gameTitle?: string;
  roomLanguage?: RoomLanguage;
  lastJoined: number;
  joinCount: number;
}

export interface ActiveRoomInfo {
  roomId: string;
  gameId: string;
  gameTitle: string;
  category?: string;
  serverId: string;
  isGlobal: boolean;
  roomLanguage: RoomLanguage;
  countryCode: string;
  countryName: string;
  flagEmoji: string;
  participantCount: number;
  speakingCount: number;
  topParticipants: {
    id: string;
    username: string;
    avatarColor: string;
    isSpeaking: boolean;
  }[];
  createdAt: number;
}

export type ConnectionState =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'
  | 'error';

export interface AudioDeviceConfig {
  selectedDeviceId: string;
  selectedOutputDeviceId?: string;
  noiseSuppression: boolean;
  echoCancellation: boolean;
  autoGainControl: boolean;
  micSensitivity: number; // 0 to 100 threshold
  pushToTalk: boolean;
  pushToTalkKey: string;
}

export type { Language } from './lib/i18n';

export interface WebSocketMessage {
  type:
    | 'join'
    | 'joined'
    | 'leave'
    | 'user-joined'
    | 'user-left'
    | 'user-state-change'
    | 'room-state'
    | 'signal'
    | 'chat'
    | 'ping'
    | 'pong'
    | 'error';
  roomId?: string;
  userId?: string;
  username?: string;
  payload?: any;
  timestamp?: number;
}

export interface OAuthRobloxConfig {
  clientId: string;
  authUrl: string;
  tokenUrl: string;
  scopes: string[];
  redirectUri: string;
}
