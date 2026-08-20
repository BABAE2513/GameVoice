import React, { useState } from 'react';
import { Radio, Volume2, Shield, Download, Wifi, Activity, RotateCw, Flame } from 'lucide-react';
import { ConnectionState, Language } from '../types';
import { LanguageSelector } from './LanguageSelector';
import { translations } from '../lib/i18n';

interface NavbarProps {
  connectionState: ConnectionState;
  ping: number;
  activeRoomId?: string;
  onOpenSettings: () => void;
  onOpenOAuthInfo: () => void;
  onOpenTopRooms: () => void;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  currentLanguage: Language;
  onSelectLanguage: (lang: Language) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  connectionState,
  ping,
  activeRoomId,
  onOpenSettings,
  onOpenOAuthInfo,
  onOpenTopRooms,
  canInstallPwa,
  onInstallPwa,
  currentLanguage,
  onSelectLanguage,
}) => {
  const t = translations[currentLanguage];
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleHardRefresh = async () => {
    setIsRefreshing(true);
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        for (const reg of regs) {
          await reg.unregister();
        }
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        for (const key of keys) {
          await caches.delete(key);
        }
      }
    } catch (e) {
      console.error(e);
    }
    // Hard reload by cache-busting url parameter
    window.location.href = window.location.pathname + '?refresh=' + Date.now();
  };

  return (
    <header className="sticky top-0 z-30 w-full border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md px-4 py-3 sm:px-6">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        {/* Logo and Brand */}
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-slate-950 shadow-lg shadow-emerald-500/20">
            <Radio className="w-5 h-5" />
            {connectionState === 'connected' && (
              <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 border-2 border-slate-950"></span>
              </span>
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-black text-lg sm:text-xl tracking-tight text-white flex items-center gap-1.5">
                GameVoice <span className="text-xs px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-semibold border border-emerald-500/20">{t.mvpBadge}</span>
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">{t.appTagline}</p>
          </div>
        </div>

        {/* Status indicator & Action buttons */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Connection Status Pill */}
          {connectionState === 'connected' && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/60 border border-emerald-800/60 text-emerald-400 text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="hidden md:inline">{t.statusConnected}</span>
              {ping > 0 && (
                <span className="text-[11px] text-emerald-400/80 flex items-center gap-0.5 pl-1 border-l border-emerald-800/80">
                  <Activity className="w-3 h-3" /> {ping}{t.pingMs}
                </span>
              )}
            </div>
          )}

          {connectionState === 'connecting' && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-950/60 border border-amber-800/60 text-amber-400 text-xs font-medium">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
              <span>{t.statusConnecting}</span>
            </div>
          )}

          {connectionState === 'reconnecting' && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-950/60 border border-orange-800/60 text-orange-400 text-xs font-medium">
              <Wifi className="w-3.5 h-3.5 animate-pulse" />
              <span>{t.statusReconnecting}</span>
            </div>
          )}

          {/* Language Selector Dropdown */}
          <LanguageSelector
            currentLanguage={currentLanguage}
            onSelectLanguage={onSelectLanguage}
          />

          {/* Top Voice Rooms Button */}
          <button
            id="open-top-rooms-navbar-btn"
            onClick={onOpenTopRooms}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 hover:text-amber-200 border border-amber-500/30 transition-colors text-xs font-bold shadow-sm cursor-pointer"
            title={t.topRoomsNavTooltip}
          >
            <Flame className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            <span className="hidden sm:inline">{t.topRoomsNavBtn}</span>
          </button>

          {/* Hard Refresh / Update Button for Mobile PWA & WebAPK */}
          <button
            id="refresh-app-btn"
            onClick={handleHardRefresh}
            disabled={isRefreshing}
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-emerald-400 border border-slate-800 transition-colors"
            title={t.refreshAppTooltip}
          >
            <RotateCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-emerald-400' : ''}`} />
          </button>

          {/* PWA Install Button */}
          {canInstallPwa && (
            <button
              id="install-pwa-btn"
              onClick={onInstallPwa}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-xs font-medium border border-emerald-500/30 transition-colors"
              title={t.installPwa}
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.installPwa}</span>
            </button>
          )}

          {/* Audio Settings */}
          <button
            id="open-audio-settings-btn"
            onClick={onOpenSettings}
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition-colors"
            title={t.audioSettings}
          >
            <Volume2 className="w-4 h-4" />
          </button>

          {/* OAuth 2.0 Info Button */}
          <button
            id="open-oauth-modal-btn"
            onClick={onOpenOAuthInfo}
            className="flex items-center gap-1 p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition-colors text-xs font-medium"
            title={t.oauthSpecs}
          >
            <Shield className="w-4 h-4 text-emerald-400" />
            <span className="hidden md:inline">{t.oauthSpecs}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
