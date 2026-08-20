import React from 'react';
import { Download, X } from 'lucide-react';
import { Language } from '../types';
import { translations } from '../lib/i18n';

interface InstallPwaBannerProps {
  onInstall: () => void;
  onDismiss: () => void;
  currentLanguage: Language;
}

export const InstallPwaBanner: React.FC<InstallPwaBannerProps> = ({ onInstall, onDismiss, currentLanguage }) => {
  const t = translations[currentLanguage];

  return (
    <div className="relative rounded-2xl bg-gradient-to-r from-emerald-950/80 via-slate-900 to-slate-950 border border-emerald-500/30 p-4 shadow-xl overflow-hidden mb-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
            <Download className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              {t.pwaTitle}
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold uppercase">
                PWA
              </span>
            </h4>
            <p className="text-xs text-slate-300">
              {t.pwaDesc}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
          <button
            id="pwa-banner-install-btn"
            onClick={onInstall}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold shadow-md shadow-emerald-500/20 transition-colors"
          >
            <Download className="w-3.5 h-3.5" /> {t.installAppBtn}
          </button>
          <button
            id="pwa-banner-dismiss-btn"
            onClick={onDismiss}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            title="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
