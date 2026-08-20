import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  MessageSquare,
  LogOut,
  Sliders,
  Copy,
  Check,
  Users,
  Send,
  Radio,
  Gamepad2,
  Server,
  Activity,
  AlertTriangle,
} from 'lucide-react';
import { Participant, ChatMessage, ConnectionState, Language } from '../types';
import { translations } from '../lib/i18n';
import { resolveGameInput } from '../lib/games';

interface RoomViewProps {
  gameId: string;
  serverId: string;
  roomId: string;
  currentUserId: string;
  currentUsername: string;
  participants: Participant[];
  chatMessages: ChatMessage[];
  connectionState: ConnectionState;
  isMuted: boolean;
  isDeafened: boolean;
  localAudioLevel: number;
  isLocalSpeaking: boolean;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
  onLeaveRoom: () => void;
  onSendChatMessage: (text: string) => void;
  onOpenSettings: () => void;
  onSetUserVolume: (userId: string, volume: number) => void;
  ping: number;
  micPermissionDenied?: boolean;
  isAutoplayBlocked?: boolean;
  onResumeAudio?: () => void;
  currentLanguage: Language;
}

export const RoomView: React.FC<RoomViewProps> = ({
  gameId,
  serverId,
  roomId,
  currentUserId,
  currentUsername,
  participants,
  chatMessages,
  connectionState,
  isMuted,
  isDeafened,
  localAudioLevel,
  isLocalSpeaking,
  onToggleMute,
  onToggleDeafen,
  onLeaveRoom,
  onSendChatMessage,
  onOpenSettings,
  onSetUserVolume,
  ping,
  micPermissionDenied,
  isAutoplayBlocked,
  onResumeAudio,
  currentLanguage,
}) => {
  const t = translations[currentLanguage];
  const [chatInput, setChatInput] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [mobileTab, setMobileTab] = useState<'voice' | 'chat'>('voice');
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const prevChatCountRef = useRef(chatMessages.length);

  const tacticalMessages = [
    t.tactical1,
    t.tactical2,
    t.tactical3,
    t.tactical4,
    t.tactical5,
    t.tactical6,
  ];

  // Auto-scroll chat to bottom
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    if (mobileTab === 'voice' && chatMessages.length > prevChatCountRef.current) {
      setUnreadChatCount((prev) => prev + (chatMessages.length - prevChatCountRef.current));
    }
    prevChatCountRef.current = chatMessages.length;
  }, [chatMessages, mobileTab]);

  const handleTabChange = (tab: 'voice' | 'chat') => {
    setMobileTab(tab);
    if (tab === 'chat') {
      setUnreadChatCount(0);
    }
  };

  const handleCopyInvite = () => {
    const url = new URL(window.location.origin);
    url.searchParams.set('gameId', gameId);
    url.searchParams.set('serverId', serverId);
    navigator.clipboard.writeText(url.toString()).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    });
  };

  const handleSendMessage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim()) return;
    onSendChatMessage(chatInput.trim());
    setChatInput('');
  };

  const handleSendTactical = (msg: string) => {
    onSendChatMessage(msg);
  };

  const selfParticipant = participants.find((p) => p.id === currentUserId);
  const otherParticipants = participants.filter((p) => p.id !== currentUserId);

  return (
    <div className="flex flex-col h-[calc(100vh-65px)] max-w-7xl mx-auto w-full px-2 sm:px-4 lg:px-6 pb-2 sm:pb-4 overflow-hidden">
      {/* Top Room Metadata Header */}
      <div className="py-2.5 px-4 rounded-2xl bg-slate-900/90 border border-slate-800/90 shadow-md backdrop-blur-md flex flex-wrap items-center justify-between gap-3 shrink-0 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
            <Radio className="w-4 h-4 animate-pulse" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5 truncate">
                <Gamepad2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> {t.game}: {resolveGameInput(gameId).displayTitle || gameId}
              </span>
              <span className="text-slate-600">•</span>
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 truncate">
                <Server className="w-3.5 h-3.5 text-emerald-400" /> {t.server}: {serverId}
              </span>
            </div>
            <div className="text-[11px] font-mono text-slate-400 truncate">
              {t.room}: <span className="text-emerald-400/90">{roomId}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Member count pill */}
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950 border border-slate-800 text-xs font-bold text-slate-200">
            <Users className="w-3.5 h-3.5 text-emerald-400" />
            <span>{participants.length}</span>
            <span className="text-[10px] text-slate-400 font-normal hidden sm:inline">{t.participantsCount}</span>
          </div>

          {/* Copy Invite Link */}
          <button
            id="copy-room-link-btn"
            onClick={handleCopyInvite}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-all ${
              copiedLink
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 hover:text-white border-slate-700'
            }`}
            title={t.copyInviteTooltip}
          >
            {copiedLink ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                <span>{t.copiedInvite}</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span className="hidden sm:inline">{t.shareInvite}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Autoplay blocked banner (speaker recovery) */}
      {isAutoplayBlocked && (
        <div className="mb-3 p-3.5 rounded-xl bg-gradient-to-r from-emerald-950 to-slate-900 border border-emerald-500/40 shadow-lg flex items-center justify-between gap-3 shrink-0 animate-pulse">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-300">
              <Volume2 className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-white">{t.audioBlockedTitle}</h4>
              <p className="text-[11px] text-slate-300">{t.audioBlockedDesc}</p>
            </div>
          </div>
          <button
            id="unblock-audio-banner-btn"
            onClick={onResumeAudio}
            className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-md transition-all shrink-0"
          >
            {t.enableSoundBtn}
          </button>
        </div>
      )}

      {/* Mic Permission Denied Warning */}
      {micPermissionDenied && (
        <div className="mb-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{t.micDeniedAlert}</span>
          </div>
          <button
            onClick={onOpenSettings}
            className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 font-bold shrink-0 transition-colors"
          >
            {t.openSettingsBtn}
          </button>
        </div>
      )}

      {/* Mobile Tab Switcher */}
      <div className="flex lg:hidden bg-slate-900 border border-slate-800 rounded-xl p-1 mb-3 shrink-0">
        <button
          id="mobile-tab-voice-btn"
          onClick={() => handleTabChange('voice')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all ${
            mobileTab === 'voice'
              ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Mic className="w-3.5 h-3.5" /> {t.tabVoice} ({participants.length})
        </button>
        <button
          id="mobile-tab-chat-btn"
          onClick={() => handleTabChange('chat')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-2 relative transition-all ${
            mobileTab === 'chat'
              ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" /> {t.tabChat} ({chatMessages.length})
          {unreadChatCount > 0 && mobileTab !== 'chat' && (
            <span className="w-2 h-2 rounded-full bg-rose-500 absolute top-2 right-4 animate-ping"></span>
          )}
        </button>
      </div>

      {/* Main Content: Split Grid for Desktop, Tabbed on Mobile */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-0 overflow-hidden">
        {/* Left Column: Voice Participants Grid */}
        <div
          className={`lg:col-span-7 flex flex-col min-h-0 bg-slate-900/70 border border-slate-800 rounded-2xl p-4 overflow-hidden ${
            mobileTab === 'chat' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-3 shrink-0">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-400" /> {t.roomParticipantsTitle} ({participants.length})
            </h3>
            {isLocalSpeaking && !isMuted && (
              <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1.5 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                {t.youAreSpeaking}
              </span>
            )}
          </div>

          {/* Participant Cards Grid */}
          <div className="flex-1 overflow-y-auto pr-1 space-y-2.5">
            {/* Self Card */}
            {selfParticipant && (
              <div
                className={`p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                  selfParticipant.isSpeaking && !isMuted
                    ? 'bg-emerald-950/40 border-emerald-500/60 shadow-lg shadow-emerald-500/10 ring-1 ring-emerald-500/40'
                    : 'bg-slate-950 border-slate-800/90'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm text-slate-950 shadow-md transition-transform"
                      style={{ backgroundColor: selfParticipant.avatarColor || '#10b981' }}
                    >
                      {selfParticipant.username.slice(0, 2).toUpperCase()}
                    </div>
                    {/* Speaking pulse ring */}
                    {selfParticipant.isSpeaking && !isMuted && (
                      <span className="absolute -inset-1 rounded-xl border-2 border-emerald-400 animate-ping opacity-60 pointer-events-none"></span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-white truncate">{selfParticipant.username}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-emerald-400 font-semibold">
                        {t.youBadge}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 flex items-center gap-1.5">
                      {isMuted ? (
                        <span className="text-rose-400 flex items-center gap-1">
                          <MicOff className="w-3 h-3" /> {t.micMutedState}
                        </span>
                      ) : selfParticipant.isSpeaking ? (
                        <span className="text-emerald-400 font-medium flex items-center gap-1">
                          <Activity className="w-3 h-3 animate-pulse" /> {t.micSpeakingState}
                        </span>
                      ) : (
                        <span className="text-slate-400">{t.micLiveState}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Local Mic Volume Bar */}
                <div className="flex items-center gap-2 shrink-0">
                  <div className="w-16 h-2 bg-slate-800 rounded-full overflow-hidden hidden sm:block">
                    <div
                      className="h-full bg-emerald-400 rounded-full transition-all duration-75"
                      style={{ width: `${isMuted ? 0 : localAudioLevel}%` }}
                    />
                  </div>
                  <button
                    id="self-card-mute-toggle-btn"
                    onClick={onToggleMute}
                    className={`p-2 rounded-lg transition-colors ${
                      isMuted ? 'bg-rose-500/20 text-rose-300' : 'bg-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-emerald-400" />}
                  </button>
                </div>
              </div>
            )}

            {/* Other Remote Participants */}
            {otherParticipants.length === 0 ? (
              <div className="text-center py-10 px-4 border border-dashed border-slate-800 rounded-xl space-y-2">
                <Users className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-sm font-semibold text-slate-300">{t.waitingOtherPlayers}</p>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  {t.waitingOtherPlayersDesc.replace('{gameId}', gameId).replace('{serverId}', serverId)}
                </p>
                <button
                  id="empty-state-copy-invite-btn"
                  onClick={handleCopyInvite}
                  className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-semibold border border-emerald-500/30 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" /> {t.copyInviteFriends}
                </button>
              </div>
            ) : (
              otherParticipants.map((peer) => (
                <div
                  key={peer.id}
                  className={`p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                    peer.isSpeaking && !peer.isMuted
                      ? 'bg-emerald-950/40 border-emerald-500/60 shadow-lg shadow-emerald-500/10 ring-1 ring-emerald-500/40'
                      : 'bg-slate-950 border-slate-800/80'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm text-slate-950 shadow-md"
                        style={{ backgroundColor: peer.avatarColor || '#3b82f6' }}
                      >
                        {peer.username.slice(0, 2).toUpperCase()}
                      </div>
                      {peer.isSpeaking && !peer.isMuted && (
                        <span className="absolute -inset-1 rounded-xl border-2 border-emerald-400 animate-ping opacity-60 pointer-events-none"></span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-white truncate">{peer.username}</div>
                      <div className="text-xs text-slate-400 flex items-center gap-1.5">
                        {peer.isMuted ? (
                          <span className="text-slate-400 flex items-center gap-1">
                            <MicOff className="w-3 h-3 text-slate-400" /> {t.micMutedState}
                          </span>
                        ) : peer.isSpeaking ? (
                          <span className="text-emerald-400 font-medium flex items-center gap-1">
                            <Activity className="w-3 h-3 animate-pulse" /> {t.micSpeakingState}
                          </span>
                        ) : (
                          <span className="text-slate-400">{t.listeningState}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Volume Slider for Peer */}
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center gap-1.5 bg-slate-900 px-2 py-1 rounded-lg border border-slate-800">
                      <Volume2 className="w-3.5 h-3.5 text-slate-400" />
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={peer.volume ?? 1.0}
                        onChange={(e) => onSetUserVolume(peer.id, parseFloat(e.target.value))}
                        className="w-16 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                        title={`${t.userVolumeTooltip} ${peer.username}: ${Math.round((peer.volume ?? 1.0) * 100)}%`}
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: In-Room Text Chat */}
        <div
          className={`lg:col-span-5 flex flex-col min-h-0 bg-slate-900/70 border border-slate-800 rounded-2xl p-4 overflow-hidden ${
            mobileTab === 'voice' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-2 shrink-0">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-400" /> {t.roomChatTitle}
            </h3>
            <span className="text-[11px] text-slate-400">{chatMessages.length} {t.messagesCount}</span>
          </div>

          {/* Tactical Quick-Chat Buttons */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none shrink-0">
            {tacticalMessages.map((msg, idx) => (
              <button
                key={idx}
                id={`tactical-msg-${idx}-btn`}
                type="button"
                onClick={() => handleSendTactical(msg)}
                className="px-2.5 py-1 rounded-full bg-slate-950 hover:bg-slate-800 text-slate-300 text-[11px] font-medium whitespace-nowrap border border-slate-800 hover:border-slate-700 transition-colors shrink-0"
              >
                {msg}
              </button>
            ))}
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto pr-1 space-y-2.5 py-2">
            {chatMessages.length === 0 ? (
              <div className="text-center py-12 text-xs text-slate-400">
                {t.emptyChatPrompt}
              </div>
            ) : (
              chatMessages.map((msg) => {
                if (msg.isSystem || msg.senderId === 'system') {
                  return (
                    <div key={msg.id} className="text-center my-1.5">
                      <span className="text-[11px] text-slate-400 bg-slate-950/80 px-2.5 py-0.5 rounded-full border border-slate-800/60 inline-block">
                        {msg.text}
                      </span>
                    </div>
                  );
                }

                const isMe = msg.senderId === currentUserId;
                const formattedTime = new Date(msg.timestamp).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                });

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-center gap-1.5 mb-0.5 text-[10px] text-slate-400 px-1">
                      <span className="font-semibold text-slate-300">{msg.senderName}</span>
                      <span>{formattedTime}</span>
                    </div>
                    <div
                      className={`px-3 py-2 rounded-2xl text-xs max-w-[85%] break-words leading-relaxed shadow-sm ${
                        isMe
                          ? 'bg-emerald-600 text-white rounded-tr-none'
                          : 'bg-slate-800 text-slate-200 rounded-tl-none border border-slate-700/60'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={chatBottomRef} />
          </div>

          {/* Chat Input */}
          <form onSubmit={handleSendMessage} className="pt-2 border-t border-slate-800/80 shrink-0 flex items-center gap-2">
            <input
              id="room-chat-input"
              type="text"
              placeholder={t.chatPlaceholder}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              maxLength={300}
              className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors"
            />
            <button
              id="send-chat-msg-btn"
              type="submit"
              disabled={!chatInput.trim()}
              className="p-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-bold transition-colors shrink-0"
              title={t.sendTooltip}
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Bottom Thumb-Friendly Control Bar */}
      <div className="mt-3 py-2.5 px-4 rounded-2xl bg-slate-900/95 border border-slate-800 shadow-2xl backdrop-blur-lg flex items-center justify-between gap-2 shrink-0">
        {/* Left: User Quick Status */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs text-slate-950 shrink-0"
            style={{ backgroundColor: selfParticipant?.avatarColor || '#10b981' }}
          >
            {currentUsername.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0 hidden sm:block">
            <div className="text-xs font-bold text-white truncate">{currentUsername}</div>
            <div className="text-[10px] text-slate-400 flex items-center gap-1">
              <span className={`w-1.5 h-1.5 rounded-full ${isMuted ? 'bg-rose-500' : 'bg-emerald-500'}`}></span>
              {isMuted ? t.micMutedNotice : t.micActiveNotice}
            </div>
          </div>
        </div>

        {/* Center: Primary Audio Action Buttons */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Mute/Unmute Mic */}
          <button
            id="bottom-mic-toggle-btn"
            onClick={onToggleMute}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all shadow-md transform active:scale-95 ${
              isMuted
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 hover:bg-rose-500/30'
                : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400 shadow-emerald-500/20'
            }`}
          >
            {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span className="hidden sm:inline">{isMuted ? t.micUnmuteBtn : t.micMuteBtn}</span>
          </button>

          {/* Deafen (Mute Sound) */}
          <button
            id="bottom-deafen-toggle-btn"
            onClick={onToggleDeafen}
            className={`p-2.5 rounded-xl border transition-colors ${
              isDeafened
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                : 'bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-white border-slate-800'
            }`}
            title={isDeafened ? t.undeafenBtnTooltip : t.deafenBtnTooltip}
          >
            {isDeafened ? <VolumeX className="w-4 h-4 text-amber-400" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {/* Audio Settings */}
          <button
            id="bottom-audio-settings-btn"
            onClick={onOpenSettings}
            className="p-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition-colors"
            title={t.audioSettings}
          >
            <Sliders className="w-4 h-4" />
          </button>
        </div>

        {/* Right: Disconnect / Leave Room */}
        <button
          id="bottom-leave-room-btn"
          onClick={onLeaveRoom}
          className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 hover:text-rose-200 text-xs font-bold border border-rose-500/30 transition-all shrink-0"
          title={t.leaveRoomTooltip}
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">{t.leaveRoomBtn}</span>
        </button>
      </div>
    </div>
  );
};
