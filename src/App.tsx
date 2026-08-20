/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { Lobby } from './components/Lobby';
import { RoomView } from './components/RoomView';
import { AudioSettingsModal } from './components/AudioSettingsModal';
import { OAuthInfoModal } from './components/OAuthInfoModal';
import { TopRoomsModal } from './components/TopRoomsModal';
import { InstallPwaBanner } from './components/InstallPwaBanner';
import { GameVoiceEngine } from './lib/webrtc';
import { getInitialLanguage, saveLanguage, Language } from './lib/i18n';
import {
  getSavedUsername,
  saveUsername,
  getSavedServers,
  addSavedServer,
  removeSavedServer,
  getAudioConfig,
  saveAudioConfig,
} from './lib/storage';
import {
  Participant,
  ChatMessage,
  ConnectionState,
  AudioDeviceConfig,
  SavedServer,
  RoomLanguage,
} from './types';

export default function App() {
  // Language & i18n
  const [currentLanguage, setCurrentLanguage] = useState<Language>(getInitialLanguage);

  const handleSelectLanguage = (lang: Language) => {
    setCurrentLanguage(lang);
    saveLanguage(lang);
  };

  // Navigation & View state
  const [inRoom, setInRoom] = useState(false);
  const [gameId, setGameId] = useState('');
  const [serverId, setServerId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [username, setUsername] = useState(getSavedUsername);
  const [currentUserId, setCurrentUserId] = useState('');
  const [savedServers, setSavedServers] = useState<SavedServer[]>(getSavedServers);

  // Audio & Connection state
  const [connectionState, setConnectionState] = useState<ConnectionState>('idle');
  const [connectionError, setConnectionError] = useState<string | undefined>();
  const [isMuted, setIsMuted] = useState(false);
  const [isDeafened, setIsDeafened] = useState(false);
  const [localAudioLevel, setLocalAudioLevel] = useState(0);
  const [isLocalSpeaking, setIsLocalSpeaking] = useState(false);
  const [ping, setPing] = useState(0);
  const [micPermissionDenied, setMicPermissionDenied] = useState(false);
  const [isAutoplayBlocked, setIsAutoplayBlocked] = useState(false);

  // Room data
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  // Modals & Settings
  const [audioConfig, setAudioConfig] = useState<AudioDeviceConfig>(getAudioConfig);
  const [isAudioSettingsOpen, setIsAudioSettingsOpen] = useState(false);
  const [isOAuthModalOpen, setIsOAuthModalOpen] = useState(false);
  const [isTopRoomsOpen, setIsTopRoomsOpen] = useState(false);

  // PWA Install state
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showPwaBanner, setShowPwaBanner] = useState(false);

  // Engine ref
  const engineRef = useRef<GameVoiceEngine | null>(null);

  // Check URL search parameters on mount (e.g. ?gameId=123&serverId=abc)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlGameId = params.get('gameId');
    const urlServerId = params.get('serverId');
    if (urlGameId) setGameId(urlGameId);
    if (urlServerId) setServerId(urlServerId);
  }, []);

  // Capture PWA beforeinstallprompt
  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowPwaBanner(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  // Global Keyboard shortcuts (M for Mute, D for Deafen)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.tagName === 'SELECT'
      ) {
        return;
      }

      if (e.key === 'm' || e.key === 'M' || e.key === 'ь' || e.key === 'Ь') {
        if (inRoom) {
          handleToggleMute();
        }
      } else if (e.key === 'd' || e.key === 'D' || e.key === 'в' || e.key === 'В') {
        if (inRoom) {
          handleToggleDeafen();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const handleInstallPwa = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowPwaBanner(false);
      setDeferredPrompt(null);
    }
  };

  // Connect to room handler
  const handleConnect = async (
    targetGameId: string,
    targetServerId: string,
    targetUsername: string,
    gameTitle?: string,
    roomLanguage?: RoomLanguage
  ) => {
    setConnectionState('connecting');
    setConnectionError(undefined);
    setMicPermissionDenied(false);
    setIsAutoplayBlocked(false);

    try {
      saveUsername(targetUsername);
      setUsername(targetUsername);

      const effectiveLanguage =
        roomLanguage || (currentLanguage === 'es' ? 'es' : currentLanguage === 'en' ? 'en' : 'ru');

      // Call backend API to join & generate room ID
      const res = await fetch('/api/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameId: targetGameId,
          serverId: targetServerId,
          username: targetUsername,
          roomLanguage: effectiveLanguage,
        }),
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || 'Failed to connect to room');
      }

      setGameId(data.gameId);
      setServerId(data.serverId);
      setRoomId(data.roomId);
      setCurrentUserId(data.participantId);

      // Update saved server history
      const updatedServers = addSavedServer(data.gameId, data.serverId, gameTitle);
      setSavedServers(updatedServers);

      // Initialize Voice Engine
      if (engineRef.current) {
        engineRef.current.disconnect();
      }

      const engine = new GameVoiceEngine(audioConfig, {
        onConnectionChange: (state, errorMsg) => {
          setConnectionState(state);
          if (errorMsg) {
            setConnectionError(errorMsg);
            if (errorMsg.includes('Microphone')) {
              setMicPermissionDenied(true);
            }
          }
        },
        onParticipantsUpdate: (updated) => {
          setParticipants(updated);
        },
        onChatMessage: (message) => {
          setChatMessages((prev) => [...prev, message]);
        },
        onChatHistory: (history) => {
          setChatMessages(history);
        },
        onLocalAudioLevel: (level, isSpeaking) => {
          setLocalAudioLevel(level);
          setIsLocalSpeaking(isSpeaking);
        },
        onPingUpdate: (pingMs) => {
          setPing(pingMs);
        },
        onAudioAutoplayBlocked: (blocked) => {
          setIsAutoplayBlocked(blocked);
        },
      });

      engineRef.current = engine;
      await engine.connect(data.roomId, data.participantId, data.username, isMuted);

      setInRoom(true);
    } catch (err: any) {
      console.error('Failed to connect:', err);
      setConnectionState('error');
      setConnectionError(err.message || 'Connection error. Please check Game ID and Server ID.');
    }
  };

  const handleResumeAudio = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.resumeAllAudio();
      setIsAutoplayBlocked(false);
    }
  }, []);

  const handleLeaveRoom = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.disconnect();
      engineRef.current = null;
    }
    setInRoom(false);
    setParticipants([]);
    setChatMessages([]);
    setConnectionState('idle');
    setConnectionError(undefined);
    setLocalAudioLevel(0);
    setIsLocalSpeaking(false);
    setIsAutoplayBlocked(false);
  }, []);

  const handleToggleMute = useCallback(() => {
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    if (engineRef.current) {
      engineRef.current.setMute(newMuted);
    }
  }, [isMuted]);

  const handleToggleDeafen = useCallback(() => {
    const newDeafened = !isDeafened;
    setIsDeafened(newDeafened);
    if (engineRef.current) {
      engineRef.current.setDeafen(newDeafened);
    }
  }, [isDeafened]);

  const handleSendChatMessage = useCallback((text: string) => {
    if (engineRef.current) {
      engineRef.current.sendChatMessage(text);
    }
  }, []);

  const handleSetUserVolume = useCallback((userId: string, volume: number) => {
    if (engineRef.current) {
      engineRef.current.setUserVolume(userId, volume);
    }
  }, []);

  const handleSaveAudioConfig = (newConfig: AudioDeviceConfig) => {
    const saved = saveAudioConfig(newConfig);
    setAudioConfig(saved);
    if (engineRef.current) {
      engineRef.current.updateAudioConfig(saved);
    }
  };

  const handleDeleteSavedServer = (id: string) => {
    const updated = removeSavedServer(id);
    setSavedServers(updated);
  };

  const handleJoinFromTopRooms = (
    targetGameId: string,
    targetServerId: string,
    targetGameTitle?: string,
    targetRoomLanguage?: RoomLanguage
  ) => {
    setGameId(targetGameId);
    setServerId(targetServerId);
    handleConnect(targetGameId, targetServerId, username, targetGameTitle, targetRoomLanguage);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950">
      {/* Top Navigation */}
      <Navbar
        connectionState={connectionState}
        ping={ping}
        activeRoomId={roomId}
        onOpenSettings={() => setIsAudioSettingsOpen(true)}
        onOpenOAuthInfo={() => setIsOAuthModalOpen(true)}
        onOpenTopRooms={() => setIsTopRoomsOpen(true)}
        canInstallPwa={Boolean(deferredPrompt)}
        onInstallPwa={handleInstallPwa}
        currentLanguage={currentLanguage}
        onSelectLanguage={handleSelectLanguage}
      />

      {/* Main Container */}
      <main className="flex-1 flex flex-col pt-4">
        {/* PWA Install Banner */}
        {showPwaBanner && (
          <div className="max-w-4xl mx-auto w-full px-4">
            <InstallPwaBanner
              onInstall={handleInstallPwa}
              onDismiss={() => setShowPwaBanner(false)}
              currentLanguage={currentLanguage}
            />
          </div>
        )}

        {!inRoom ? (
          <Lobby
            initialGameId={gameId}
            initialServerId={serverId}
            savedUsername={username}
            savedServers={savedServers}
            onConnect={handleConnect}
            onDeleteSavedServer={handleDeleteSavedServer}
            onOpenTopRooms={() => setIsTopRoomsOpen(true)}
            isLoading={connectionState === 'connecting'}
            errorMessage={connectionError}
            currentLanguage={currentLanguage}
          />
        ) : (
          <RoomView
            gameId={gameId}
            serverId={serverId}
            roomId={roomId}
            currentUserId={currentUserId}
            currentUsername={username}
            participants={participants}
            chatMessages={chatMessages}
            connectionState={connectionState}
            isMuted={isMuted}
            isDeafened={isDeafened}
            localAudioLevel={localAudioLevel}
            isLocalSpeaking={isLocalSpeaking}
            onToggleMute={handleToggleMute}
            onToggleDeafen={handleToggleDeafen}
            onLeaveRoom={handleLeaveRoom}
            onSendChatMessage={handleSendChatMessage}
            onOpenSettings={() => setIsAudioSettingsOpen(true)}
            onSetUserVolume={handleSetUserVolume}
            ping={ping}
            micPermissionDenied={micPermissionDenied}
            isAutoplayBlocked={isAutoplayBlocked}
            onResumeAudio={handleResumeAudio}
            currentLanguage={currentLanguage}
          />
        )}
      </main>

      {/* Top Rooms Modal */}
      <TopRoomsModal
        isOpen={isTopRoomsOpen}
        onClose={() => setIsTopRoomsOpen(false)}
        onJoinRoom={handleJoinFromTopRooms}
        currentLanguage={currentLanguage}
      />

      {/* Audio Settings Modal */}
      <AudioSettingsModal
        isOpen={isAudioSettingsOpen}
        onClose={() => setIsAudioSettingsOpen(false)}
        config={audioConfig}
        onSaveConfig={handleSaveAudioConfig}
        currentLanguage={currentLanguage}
      />

      {/* OAuth 2.0 Specs & Privacy Modal */}
      <OAuthInfoModal
        isOpen={isOAuthModalOpen}
        onClose={() => setIsOAuthModalOpen(false)}
        currentLanguage={currentLanguage}
      />
    </div>
  );
}
