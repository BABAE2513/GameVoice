import { SavedServer, AudioDeviceConfig } from '../types';

const STORAGE_KEYS = {
  USERNAME: 'gamevoice_username',
  SAVED_SERVERS: 'gamevoice_saved_servers',
  AUDIO_CONFIG: 'gamevoice_audio_config',
  LAST_GAME_ID: 'gamevoice_last_game_id',
  LAST_SERVER_ID: 'gamevoice_last_server_id',
};

const DEFAULT_AUDIO_CONFIG: AudioDeviceConfig = {
  selectedDeviceId: 'default',
  selectedOutputDeviceId: 'default',
  noiseSuppression: true,
  echoCancellation: true,
  autoGainControl: true,
  micSensitivity: 25, // 0 to 100
  pushToTalk: false,
  pushToTalkKey: 'Space',
};

export const getSavedUsername = (): string => {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.USERNAME);
    if (saved) return saved;
    const randomId = Math.floor(1000 + Math.random() * 9000);
    const defaultName = `Player_${randomId}`;
    localStorage.setItem(STORAGE_KEYS.USERNAME, defaultName);
    return defaultName;
  } catch {
    return 'Player_1001';
  }
};

export const saveUsername = (name: string): void => {
  try {
    localStorage.setItem(STORAGE_KEYS.USERNAME, name.trim());
  } catch (e) {
    console.error('Failed to save username:', e);
  }
};

export const getSavedServers = (): SavedServer[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SAVED_SERVERS);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
};

export const addSavedServer = (gameId: string, serverId: string, gameTitle?: string): SavedServer[] => {
  try {
    const servers = getSavedServers();
    const existingIndex = servers.findIndex(s => s.gameId === gameId && s.serverId === serverId);

    let updated: SavedServer[];
    if (existingIndex >= 0) {
      const existing = servers[existingIndex];
      const updatedItem: SavedServer = {
        ...existing,
        gameTitle: gameTitle || existing.gameTitle,
        lastJoined: Date.now(),
        joinCount: (existing.joinCount || 1) + 1,
      };
      updated = [updatedItem, ...servers.filter((_, idx) => idx !== existingIndex)];
    } else {
      const newItem: SavedServer = {
        id: `srv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        gameId,
        serverId,
        gameTitle: gameTitle || `Roblox Game #${gameId.slice(-4)}`,
        lastJoined: Date.now(),
        joinCount: 1,
      };
      updated = [newItem, ...servers].slice(0, 10); // Keep last 10
    }

    localStorage.setItem(STORAGE_KEYS.SAVED_SERVERS, JSON.stringify(updated));
    localStorage.setItem(STORAGE_KEYS.LAST_GAME_ID, gameId);
    localStorage.setItem(STORAGE_KEYS.LAST_SERVER_ID, serverId);
    return updated;
  } catch (e) {
    console.error('Failed to update saved servers:', e);
    return [];
  }
};

export const removeSavedServer = (id: string): SavedServer[] => {
  try {
    const servers = getSavedServers().filter(s => s.id !== id);
    localStorage.setItem(STORAGE_KEYS.SAVED_SERVERS, JSON.stringify(servers));
    return servers;
  } catch {
    return [];
  }
};

export const getAudioConfig = (): AudioDeviceConfig => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.AUDIO_CONFIG);
    if (!raw) return DEFAULT_AUDIO_CONFIG;
    return { ...DEFAULT_AUDIO_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_AUDIO_CONFIG;
  }
};

export const saveAudioConfig = (config: Partial<AudioDeviceConfig>): AudioDeviceConfig => {
  try {
    const current = getAudioConfig();
    const updated = { ...current, ...config };
    localStorage.setItem(STORAGE_KEYS.AUDIO_CONFIG, JSON.stringify(updated));
    return updated;
  } catch {
    return DEFAULT_AUDIO_CONFIG;
  }
};
