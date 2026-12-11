import React, { useState } from 'react';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { Language } from '../types';

interface PWAInstallButtonProps {
  language: Language;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ language }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const labelInstall = language === 'es' ? 'Instalar App' : 'Install Mobile App';
  const guideTitle =
    language === 'es'
      ? 'Instalar KikeFit en iOS y Android'
      : 'Install KikeFit on iOS & Android';

  return (
    <>
      {isInstallable ? (
        <button
          type="button"
          onClick={install}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>{labelInstall}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-800 hover:bg-slate-50 flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <Smartphone className="w-4 h-4 text-blue-600" />
          <span>{isIOS ? (language === 'es' ? 'Instalar en iOS' : 'Install on iOS') : labelInstall}</span>
        </button>
      )}

      {showGuide && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{guideTitle}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {language === 'es'
                    ? 'Úsala como app nativa con pantalla completa y soporte sin conexión.'
                    : 'Use KikeFit full-screen from your home screen with offline support.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close"
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-700">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <p className="font-bold text-slate-900 flex items-center gap-2">
                  <Share className="w-4 h-4 text-blue-600" />
                  <span>{language === 'es' ? 'iPhone / iPad (Safari)' : 'iPhone / iPad (Safari)'}</span>
                </p>
                <p className="text-xs leading-relaxed text-slate-600">
                  {language === 'es'
                    ? '1. Toca el botón Compartir en la barra inferior de Safari. 2. Desplázate y elige "Agregar a pantalla de inicio".'
                    : '1. Tap the Share button in Safari. 2. Scroll down and tap "Add to Home Screen".'}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <p className="font-bold text-slate-900 flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-emerald-600" />
                  <span>{language === 'es' ? 'Android (Chrome)' : 'Android (Chrome)'}</span>
                </p>
                <p className="text-xs leading-relaxed text-slate-600">
                  {language === 'es'
                    ? '1. Abre el menú (⋮) de Chrome. 2. Toca "Instalar aplicación" o "Agregar a pantalla principal".'
                    : '1. Open the Chrome menu (⋮). 2. Tap "Install app" or "Add to Home screen".'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[44px] rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
            >
              {language === 'es' ? 'Entendido' : 'Got It'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC<{ language: Language }> = ({ language }) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 md:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>
        {language === 'es'
          ? 'Modo Sin Conexión — Usando datos guardados'
          : 'Offline Mode — Cached workouts active'}
      </span>
    </div>
  );
};
