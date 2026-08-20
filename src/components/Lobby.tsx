import React, { useState, useEffect, useRef } from 'react';
import {
  Radio,
  Gamepad2,
  Server,
  User,
  ArrowRight,
  History,
  Trash2,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Search,
  Hash,
  Globe,
  Flame,
  Languages,
} from 'lucide-react';
import { SavedServer, Language, RoomLanguage } from '../types';
import { translations } from '../lib/i18n';
import { ROBLOX_GAMES, resolveGameInput, getGameSuggestions, RobloxGameInfo } from '../lib/games';

interface LobbyProps {
  initialGameId?: string;
  initialServerId?: string;
  savedUsername: string;
  savedServers: SavedServer[];
  onConnect: (gameId: string, serverId: string, username: string, gameTitle?: string, roomLanguage?: RoomLanguage) => void;
  onDeleteSavedServer: (id: string) => void;
  onOpenTopRooms?: () => void;
  isLoading: boolean;
  errorMessage?: string;
  currentLanguage: Language;
}

export const Lobby: React.FC<LobbyProps> = ({
  initialGameId = '',
  initialServerId = '',
  savedUsername,
  savedServers,
  onConnect,
  onDeleteSavedServer,
  onOpenTopRooms,
  isLoading,
  errorMessage,
  currentLanguage,
}) => {
  const t = translations[currentLanguage];
  const [gameInput, setGameInput] = useState(initialGameId);
  const [serverId, setServerId] = useState(initialServerId);
  const [username, setUsername] = useState(savedUsername);
  const [roomLanguage, setRoomLanguage] = useState<RoomLanguage>(
    currentLanguage === 'es' ? 'es' : currentLanguage === 'en' ? 'en' : 'ru'
  );
  const [validationError, setValidationError] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const suggestionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialGameId) setGameInput(initialGameId);
    if (initialServerId) setServerId(initialServerId);
  }, [initialGameId, initialServerId]);

  // Click outside to close autocomplete dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Live game resolution
  const resolvedGame = resolveGameInput(gameInput);
  const suggestions = getGameSuggestions(gameInput, 6);

  const handleGameInputChange = (val: string) => {
    setGameInput(val);
    setValidationError('');
    setShowSuggestions(true);
  };

  const handleSelectGame = (game: RobloxGameInfo) => {
    setGameInput(game.title);
    setShowSuggestions(false);
    setValidationError('');
    if (!serverId) {
      setServerId('Global');
    }
  };

  const handleServerIdChange = (val: string) => {
    setServerId(val);
    setValidationError('');
  };

  const handleSetGlobalServer = () => {
    setServerId('Global');
    setValidationError('');
  };

  const handleGenerateSampleServer = () => {
    const randomHex = Math.random().toString(36).substring(2, 8) + Math.random().toString(36).substring(2, 8);
    setServerId(`srv-${randomHex.slice(0, 10)}`);
    setValidationError('');
  };

  const isGlobalServer =
    serverId.trim().toLowerCase() === 'global' ||
    serverId.trim().toLowerCase() === 'глобал' ||
    serverId.trim().toLowerCase() === 'all';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!gameInput.trim()) {
      setValidationError(t.errorGameIdReq);
      return;
    }
    if (!serverId.trim()) {
      setValidationError(t.errorServerIdReq);
      return;
    }
    if (!username.trim()) {
      setValidationError(t.errorUsernameReq);
      return;
    }

    const resolved = resolveGameInput(gameInput);
    if (!resolved.gameId) {
      setValidationError(t.errorGameIdReq);
      return;
    }

    const finalServerId = isGlobalServer ? 'Global' : serverId.trim();

    setValidationError('');
    onConnect(resolved.gameId, finalServerId, username.trim(), resolved.displayTitle, roomLanguage);
  };

  // Preview room ID string
  const previewRoomId = resolvedGame.gameId && serverId.trim()
    ? `game_${resolvedGame.gameId}_server_${isGlobalServer ? 'Global' : serverId.trim().replace(/[\s\/\\]+/g, '_')}`
    : '';

  return (
    <div className="w-full max-w-4xl mx-auto py-6 px-4 sm:px-6 space-y-8">
      {/* Title & Introduction */}
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
            <Radio className="w-3.5 h-3.5 animate-pulse" /> {t.appSubtitle}
          </div>

          {onOpenTopRooms && (
            <button
              id="open-top-rooms-hero-btn"
              type="button"
              onClick={onOpenTopRooms}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-bold transition-all shadow-sm cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
              <span>{t.topRoomsNavBtn}</span>
            </button>
          )}
        </div>

        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
          {t.lobbyHeroTitle}
        </h1>
        <p className="text-sm text-slate-400 leading-relaxed">
          {t.lobbyHeroDesc}
        </p>
      </div>

      {/* Main Form Container */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Connection Form */}
        <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl backdrop-blur-sm space-y-5">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-400" /> {t.roomConnectionCardTitle}
            </h2>
            <p className="text-xs text-slate-400">
              {t.roomConnectionCardSubtitle}
            </p>
          </div>

          {(validationError || errorMessage) && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
              <span>{validationError || errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Game ID or Game Name */}
            <div className="space-y-1.5 relative" ref={suggestionsRef}>
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <Gamepad2 className="w-3.5 h-3.5 text-emerald-400" /> {t.gameIdLabel}
                </label>
                <span className="text-[11px] text-slate-400">{t.gameIdHint}</span>
              </div>

              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Search className="w-4 h-4" />
                </div>
                <input
                  id="game-id-input"
                  type="text"
                  placeholder={t.gameIdPlaceholder}
                  value={gameInput}
                  onChange={(e) => handleGameInputChange(e.target.value)}
                  onFocus={() => setShowSuggestions(true)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors font-medium"
                  required
                />
              </div>

              {/* Detected Game Badge Indicator */}
              {gameInput.trim().length > 0 && resolvedGame.gameId && (
                <div className="mt-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between text-xs animate-fadeIn">
                  <div className="flex items-center gap-2 truncate">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="text-slate-400 text-[11px]">
                      {resolvedGame.isKnown ? (t.gameDetected || 'Игра определена:') : (t.customGameDetected || 'Пользовательская игра:')}
                    </span>
                    <span className="font-bold text-emerald-300 truncate">
                      {resolvedGame.displayTitle}
                    </span>
                  </div>
                  {resolvedGame.category && (
                    <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 shrink-0 ml-2">
                      {resolvedGame.category}
                    </span>
                  )}
                </div>
              )}

              {/* Autocomplete Suggestions Dropdown */}
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl overflow-hidden max-h-56 overflow-y-auto divide-y divide-slate-800">
                  {suggestions.map((item) => (
                    <button
                      key={item.gameId}
                      type="button"
                      onClick={() => handleSelectGame(item)}
                      className="w-full px-3.5 py-2 text-left hover:bg-slate-800 flex items-center justify-between gap-2 transition-colors group cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-200 group-hover:text-emerald-400 truncate">
                          {item.title}
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
                          <span className="font-mono">ID: {item.gameId}</span>
                          <span>•</span>
                          <span>{item.category}</span>
                        </div>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 group-hover:bg-emerald-500/20 text-slate-400 group-hover:text-emerald-300 font-semibold shrink-0">
                        Выбрать
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Server ID */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <Server className="w-3.5 h-3.5 text-emerald-400" /> {t.serverIdLabel}
                </label>

                <div className="flex items-center gap-2">
                  <button
                    id="set-global-server-btn"
                    type="button"
                    onClick={handleSetGlobalServer}
                    className={`text-[11px] px-2 py-0.5 rounded-md font-semibold border transition-all flex items-center gap-1 cursor-pointer ${
                      isGlobalServer
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-slate-800 text-slate-300 hover:text-amber-300 hover:border-amber-500/30 border-slate-700'
                    }`}
                    title={t.quickGlobalTooltip}
                  >
                    <Globe className="w-3 h-3" />
                    <span>Global</span>
                  </button>

                  <button
                    id="generate-sample-server-btn"
                    type="button"
                    onClick={handleGenerateSampleServer}
                    className="text-[11px] text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer"
                  >
                    {t.randomServerBtn}
                  </button>
                </div>
              </div>

              <div className="relative">
                <input
                  id="server-id-input"
                  type="text"
                  placeholder={t.serverIdPlaceholder}
                  value={serverId}
                  onChange={(e) => handleServerIdChange(e.target.value)}
                  className={`w-full bg-slate-950 border rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none transition-colors font-mono ${
                    isGlobalServer
                      ? 'border-amber-500/60 focus:border-amber-400 focus:ring-1 focus:ring-amber-400'
                      : 'border-slate-700 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500'
                  }`}
                  required
                />
              </div>

              {/* Global Server Mode Notice */}
              {isGlobalServer && (
                <div className="px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300 flex items-center gap-2 animate-fadeIn">
                  <Globe className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>{t.globalServerNotice}</span>
                </div>
              )}
            </div>

            {/* Username */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-emerald-400" /> {t.usernameLabel}
              </label>
              <input
                id="username-input"
                type="text"
                maxLength={24}
                placeholder={t.usernamePlaceholder}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors font-medium"
                required
              />
            </div>

            {/* Room Spoken Language Selection */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <Languages className="w-3.5 h-3.5 text-emerald-400" /> {t.roomLanguageLabel}
                </label>
                <span className="text-[11px] text-slate-400">{t.roomLanguageHint}</span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  id="select-lang-ru-btn"
                  onClick={() => setRoomLanguage('ru')}
                  className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-0.5 ${
                    roomLanguage === 'ru'
                      ? 'bg-emerald-500/20 border-emerald-500 text-white font-bold shadow-md shadow-emerald-500/10 ring-1 ring-emerald-500'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700 font-medium'
                  }`}
                >
                  <span className="text-xl leading-none">🇷🇺</span>
                  <span className="text-xs mt-0.5">Русский</span>
                  <span className="text-[9px] text-slate-400">Россия / СНГ</span>
                </button>

                <button
                  type="button"
                  id="select-lang-en-btn"
                  onClick={() => setRoomLanguage('en')}
                  className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-0.5 ${
                    roomLanguage === 'en'
                      ? 'bg-emerald-500/20 border-emerald-500 text-white font-bold shadow-md shadow-emerald-500/10 ring-1 ring-emerald-500'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700 font-medium'
                  }`}
                >
                  <span className="text-xl leading-none">🇺🇸</span>
                  <span className="text-xs mt-0.5">English</span>
                  <span className="text-[9px] text-slate-400">USA / UK</span>
                </button>

                <button
                  type="button"
                  id="select-lang-es-btn"
                  onClick={() => setRoomLanguage('es')}
                  className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-0.5 ${
                    roomLanguage === 'es'
                      ? 'bg-emerald-500/20 border-emerald-500 text-white font-bold shadow-md shadow-emerald-500/10 ring-1 ring-emerald-500'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700 font-medium'
                  }`}
                >
                  <span className="text-xl leading-none">🇪🇸</span>
                  <span className="text-xs mt-0.5">Español</span>
                  <span className="text-[9px] text-slate-400">España / LATAM</span>
                </button>
              </div>
            </div>

            {/* Calculated Room ID Preview */}
            {previewRoomId && (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
                <div className="flex items-center justify-between text-slate-400 text-[11px]">
                  <span>{t.calculatedRoomId}</span>
                  <span className="text-emerald-400 flex items-center gap-1">
                    <Hash className="w-3 h-3" /> Roblox Voice Room
                  </span>
                </div>
                <p className="font-mono text-emerald-400 font-medium break-all">
                  {previewRoomId}
                </p>
              </div>
            )}

            {/* Submit Button */}
            <button
              id="connect-room-btn"
              type="submit"
              disabled={isLoading}
              className="w-full mt-3 py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-black text-sm uppercase tracking-wider shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 transition-all transform active:scale-[0.99] disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
                  <span>{t.connectingBtn}</span>
                </>
              ) : (
                <>
                  <span>{t.connectBtn}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right: Quick Picks & Recent Servers */}
        <div className="lg:col-span-5 space-y-6">
          {/* Quick Popular Games */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <Gamepad2 className="w-4 h-4 text-emerald-400" /> {t.popularGamesTitle}
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {ROBLOX_GAMES.slice(0, 8).map((game) => {
                const isSelected = resolvedGame.gameId === game.gameId || gameInput.toLowerCase().includes(game.title.toLowerCase());
                return (
                  <button
                    key={game.gameId}
                    id={`popular-game-${game.gameId}-btn`}
                    type="button"
                    onClick={() => handleSelectGame(game)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-300'
                    }`}
                  >
                    <div className="font-bold text-xs truncate">{game.title}</div>
                    <div className="text-[10px] text-slate-400 font-mono">{game.category}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recent Servers History */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <History className="w-4 h-4 text-emerald-400" /> {t.recentServersTitle}
              </h3>
              <span className="text-[11px] text-slate-400">{savedServers.length} {t.savedCount}</span>
            </div>

            {savedServers.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-400 border border-dashed border-slate-800 rounded-xl">
                {t.emptyRecentServers}
              </div>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {savedServers.map((server) => (
                  <div
                    key={server.id}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 hover:border-slate-700 transition-colors flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setGameInput(server.gameTitle || server.gameId);
                        setServerId(server.serverId);
                      }}
                      className="text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="text-xs font-bold text-slate-200 truncate">
                        {server.gameTitle || `Game ${server.gameId}`}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 truncate">
                        ID: {server.gameId} • Srv: {server.serverId}
                      </div>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        id={`join-recent-${server.id}-btn`}
                        type="button"
                        onClick={() => {
                          onConnect(server.gameId, server.serverId, username, server.gameTitle);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-[11px] font-semibold border border-emerald-500/30 transition-colors cursor-pointer"
                      >
                        {t.joinRecentBtn}
                      </button>
                      <button
                        id={`delete-recent-${server.id}-btn`}
                        type="button"
                        onClick={() => onDeleteSavedServer(server.id)}
                        className="p-1 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                        title={t.deleteFromHistory}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer / Legal note */}
      <div className="text-center pt-4 border-t border-slate-900 text-xs text-slate-400 space-y-1">
        <p>{t.footerLegal1}</p>
        <p className="text-[11px] text-slate-400">{t.footerLegal2}</p>
      </div>
    </div>
  );
};
