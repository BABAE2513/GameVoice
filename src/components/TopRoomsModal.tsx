import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Flame,
  Users,
  Globe,
  Mic,
  RotateCw,
  Search,
  ArrowRight,
  Sparkles,
  Gamepad2,
  Layers,
  Languages,
} from 'lucide-react';
import { ActiveRoomInfo, Language, RoomLanguage } from '../types';
import { translations } from '../lib/i18n';
import { ROBLOX_GAMES } from '../lib/games';

interface TopRoomsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJoinRoom: (gameId: string, serverId: string, gameTitle?: string, roomLanguage?: RoomLanguage) => void;
  currentLanguage: Language;
}

export const TopRoomsModal: React.FC<TopRoomsModalProps> = ({
  isOpen,
  onClose,
  onJoinRoom,
  currentLanguage,
}) => {
  const t = translations[currentLanguage];
  const [activeRooms, setActiveRooms] = useState<ActiveRoomInfo[]>([]);
  const [totalOnline, setTotalOnline] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterMode, setFilterMode] = useState<'all' | 'global'>('all');
  const [selectedLanguageFilter, setSelectedLanguageFilter] = useState<'all' | 'ru' | 'en' | 'es'>('all');

  const fetchTopRooms = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/top-rooms');
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.rooms)) {
          setActiveRooms(data.rooms);
          setTotalOnline(data.totalOnlineUsers || 0);
        }
      }
    } catch (err) {
      console.error('Failed to load top rooms:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    fetchTopRooms();

    // Live polling every 5 seconds while modal is open
    const interval = setInterval(fetchTopRooms, 5000);
    return () => clearInterval(interval);
  }, [isOpen, fetchTopRooms]);

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Filter rooms based on search query, global filter and language filter
  const filteredRooms = activeRooms.filter((r) => {
    const matchesSearch =
      !searchQuery.trim() ||
      r.gameTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.gameId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.serverId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.countryName && r.countryName.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesGlobal = filterMode === 'all' || r.isGlobal;
    const matchesLanguage = selectedLanguageFilter === 'all' || r.roomLanguage === selectedLanguageFilter;

    return matchesSearch && matchesGlobal && matchesLanguage;
  });

  // Recommended popular games for instant Global rooms
  const recommendedGames = ROBLOX_GAMES.slice(0, 6);

  return (
    <div
      id="top-rooms-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        id="top-rooms-modal-content"
        className="relative w-full max-w-2xl max-h-[90vh] flex flex-col bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden text-slate-100"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-amber-500/20 to-rose-500/20 border border-amber-500/30 text-amber-400">
              <Flame className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white tracking-tight">
                  {t.topRoomsModalTitle}
                </h2>
                {totalOnline > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                    {totalOnline} {t.playersOnlineCount}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">{t.topRoomsModalSubtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="refresh-top-rooms-btn"
              onClick={fetchTopRooms}
              disabled={isLoading}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title={t.refreshRoomsBtn}
            >
              <RotateCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-emerald-400' : ''}`} />
            </button>
            <button
              id="close-top-rooms-modal-btn"
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="p-4 border-b border-slate-800/80 bg-slate-900/60 space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                id="top-rooms-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchRoomsPlaceholder}
                className="w-full pl-9 pr-4 py-2 bg-slate-950/80 border border-slate-700/80 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 text-xs cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 p-1 bg-slate-950/80 border border-slate-800 rounded-xl shrink-0">
              <button
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  filterMode === 'all'
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.filterAll} ({activeRooms.length})
              </button>
              <button
                onClick={() => setFilterMode('global')}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  filterMode === 'global'
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Globe className="w-3 h-3" />
                {t.filterGlobalOnly} ({activeRooms.filter((r) => r.isGlobal).length})
              </button>
            </div>
          </div>

          {/* Country / Language filter chips */}
          <div className="flex items-center gap-1.5 flex-wrap pt-0.5 text-xs">
            <span className="text-slate-400 text-[11px] font-medium mr-1 flex items-center gap-1">
              <Languages className="w-3 h-3 text-emerald-400" />
              {t.filterByCountry || 'Страна / Язык:'}
            </span>

            <button
              type="button"
              id="filter-lang-all-btn"
              onClick={() => setSelectedLanguageFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                selectedLanguageFilter === 'all'
                  ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300'
                  : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              🌐 {t.filterAllCountries || 'Все'}
            </button>

            <button
              type="button"
              id="filter-lang-ru-btn"
              onClick={() => setSelectedLanguageFilter('ru')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                selectedLanguageFilter === 'ru'
                  ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300'
                  : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <span>🇷🇺</span>
              <span>Россия / СНГ (RU)</span>
            </button>

            <button
              type="button"
              id="filter-lang-en-btn"
              onClick={() => setSelectedLanguageFilter('en')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                selectedLanguageFilter === 'en'
                  ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300'
                  : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <span>🇺🇸</span>
              <span>English / US (EN)</span>
            </button>

            <button
              type="button"
              id="filter-lang-es-btn"
              onClick={() => setSelectedLanguageFilter('es')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                selectedLanguageFilter === 'es'
                  ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300'
                  : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <span>🇪🇸</span>
              <span>Español / LATAM (ES)</span>
            </button>
          </div>
        </div>

        {/* Room List Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {filteredRooms.length > 0 ? (
            <div className="space-y-3">
              {filteredRooms.map((room, idx) => (
                <div
                  key={room.roomId}
                  id={`top-room-item-${room.roomId}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-950/70 border border-slate-800/80 hover:border-emerald-500/50 hover:bg-slate-950 transition-all group"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800 text-slate-400 font-bold text-xs shrink-0 group-hover:bg-emerald-500/20 group-hover:text-emerald-400 transition-colors">
                      #{idx + 1}
                    </div>

                    <div>
                      <div className="flex items-center flex-wrap gap-2">
                        <span className="font-bold text-base text-white group-hover:text-emerald-300 transition-colors">
                          {room.gameTitle}
                        </span>

                        {/* Country / Language Flag Badge */}
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-800 text-slate-200 border border-slate-700 shadow-sm">
                          <span className="text-xs">{room.flagEmoji || '🇷🇺'}</span>
                          <span>{room.countryCode || 'RU'}</span>
                        </span>

                        {room.isGlobal ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/30">
                            <Globe className="w-3 h-3" /> {t.globalServerBadge}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-800 text-slate-400 border border-slate-700">
                            <Layers className="w-3 h-3" /> {room.serverId}
                          </span>
                        )}

                        {room.category && (
                          <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
                            {room.category}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 mt-2 text-xs text-slate-400 flex-wrap">
                        {/* Country Name description */}
                        {room.countryName && (
                          <span className="text-[11px] text-slate-300 font-medium flex items-center gap-1">
                            <span>{room.flagEmoji}</span>
                            <span>{room.countryName}</span>
                          </span>
                        )}

                        <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                          <Users className="w-3.5 h-3.5" />
                          {room.participantCount} {t.playersOnlineCount}
                        </span>

                        {room.speakingCount > 0 && (
                          <span className="flex items-center gap-1 text-rose-400 font-medium">
                            <Mic className="w-3.5 h-3.5 animate-pulse" />
                            {room.speakingCount} {t.speakingCount}
                          </span>
                        )}

                        {/* Top participant avatar bubbles */}
                        {room.topParticipants && room.topParticipants.length > 0 && (
                          <div className="flex items-center -space-x-1.5 ml-1">
                            {room.topParticipants.slice(0, 4).map((p) => (
                              <div
                                key={p.id}
                                className="w-5 h-5 rounded-full border border-slate-900 flex items-center justify-center text-[9px] font-bold text-white shadow-sm"
                                style={{ backgroundColor: p.avatarColor }}
                                title={p.username}
                              >
                                {p.username.charAt(0).toUpperCase()}
                              </div>
                            ))}
                            {room.participantCount > 4 && (
                              <div className="w-5 h-5 rounded-full bg-slate-800 border border-slate-900 flex items-center justify-center text-[9px] text-slate-300 font-medium">
                                +{room.participantCount - 4}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    id={`join-top-room-btn-${room.roomId}`}
                    onClick={() => {
                      onJoinRoom(room.gameId, room.serverId, room.gameTitle, room.roomLanguage);
                      onClose();
                    }}
                    className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-all shadow-md shadow-emerald-500/10 shrink-0 self-end sm:self-center cursor-pointer"
                  >
                    <span>{t.joinRoomBtn}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6 px-4 bg-slate-950/40 rounded-2xl border border-slate-800/80">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-slate-800/80 text-amber-400 mb-3">
                <Flame className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">{t.noActiveRoomsTitle}</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto mt-1 mb-6">
                {t.noActiveRoomsDesc}
              </p>

              {/* Recommended Popular Global Rooms Section */}
              <div className="text-left border-t border-slate-800 pt-5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400 uppercase tracking-wider mb-3">
                  <Sparkles className="w-3.5 h-3.5" />
                  {t.recommendedGlobalRoomsTitle}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {recommendedGames.map((game) => (
                    <button
                      key={game.gameId}
                      onClick={() => {
                        onJoinRoom(game.gameId, 'Global', game.title, currentLanguage === 'es' ? 'es' : currentLanguage === 'en' ? 'en' : 'ru');
                        onClose();
                      }}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-900 hover:bg-slate-800/90 border border-slate-800 hover:border-emerald-500/40 text-left transition-all group cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-slate-950 transition-colors">
                          <Gamepad2 className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-semibold text-xs text-slate-200 group-hover:text-white">
                            {game.title}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-amber-400">
                            <span className="flex items-center gap-1">
                              <Globe className="w-2.5 h-2.5" /> Global Server
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {currentLanguage === 'es' ? '🇪🇸 ES' : currentLanguage === 'en' ? '🇺🇸 EN' : '🇷🇺 RU'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <span className="text-xs font-bold text-emerald-400 group-hover:translate-x-0.5 transition-transform">
                        →
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-emerald-400" />
            <span>{t.globalServerNotice}</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-medium transition-colors cursor-pointer"
          >
            {t.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
