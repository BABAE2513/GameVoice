import React, { useEffect, useState } from 'react';
import { X, Shield, Key, Cpu, Lock } from 'lucide-react';
import { Language } from '../types';
import { translations } from '../lib/i18n';

interface OAuthInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLanguage: Language;
}

export const OAuthInfoModal: React.FC<OAuthInfoModalProps> = ({ isOpen, onClose, currentLanguage }) => {
  const t = translations[currentLanguage];
  const [oauthInfo, setOauthInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      fetch('/api/auth/oauth-info')
        .then((res) => res.json())
        .then((data) => {
          setOauthInfo(data);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">{t.oauthModalTitle}</h2>
              <p className="text-xs text-slate-400">{t.oauthModalSubtitle}</p>
            </div>
          </div>
          <button
            id="close-oauth-modal-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 overflow-y-auto text-sm text-slate-300 leading-relaxed">
          {/* Security & Privacy Banner */}
          <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-800/40 space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs uppercase tracking-wider">
              <Lock className="w-4 h-4" /> {t.privacyCardTitle}
            </div>
            <p className="text-xs text-slate-300">
              {t.privacyCardDesc}
            </p>
          </div>

          {/* Backend API Endpoints */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <Key className="w-4 h-4 text-emerald-400" /> {t.apiEndpointsTitle}
            </h3>
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-2 font-mono text-xs text-slate-300">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
                <span className="text-emerald-400">POST /api/join</span>
                <span className="text-slate-400 text-[11px]">Room & WebRTC token</span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
                <span className="text-emerald-400">GET /api/auth/oauth-info</span>
                <span className="text-slate-400 text-[11px]">OAuth metadata</span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
                <span className="text-emerald-400">GET /api/auth/roblox/login</span>
                <span className="text-slate-400 text-[11px]">OpenID Connect login</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-emerald-400">WS /ws</span>
                <span className="text-slate-400 text-[11px]">WebRTC voice & chat bridge</span>
              </div>
            </div>
          </div>

          {/* Phase 2 Evolution */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-emerald-400" /> {t.phase2Title}
            </h3>
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs text-slate-400">
              <div className="flex items-start gap-2">
                <span className="font-bold text-emerald-400">1.</span>
                <span>{t.phase2Step1}</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="font-bold text-emerald-400">2.</span>
                <span>{t.phase2Step2}</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="font-bold text-emerald-400">3.</span>
                <span>{t.phase2Step3}</span>
              </div>
            </div>
          </div>

          {/* Legal statement */}
          <p className="text-[11px] text-slate-400 border-t border-slate-800 pt-3">
            {t.legalNotice}
          </p>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-3.5 border-t border-slate-800 bg-slate-950/60">
          <button
            id="close-oauth-modal-bottom-btn"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-colors"
          >
            {t.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
