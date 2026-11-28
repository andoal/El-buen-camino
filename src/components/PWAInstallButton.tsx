import React, { useState } from 'react';
import { DownloadIcon as Download, SmartphoneIcon as Smartphone, XIcon as X } from './Icons';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'topbar' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'topbar' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (variant === 'card') {
    if (!isInstallable && !isIOS) {
      return null;
    }
    return (
      <>
        <button
          type="button"
          onClick={isInstallable ? install : () => setShowIOSGuide(true)}
          className="w-full flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-950/20 px-4 py-3 min-h-[48px] text-left hover:border-emerald-400 transition-colors cursor-pointer"
        >
          <div>
            <div className="text-sm font-semibold text-emerald-200">
              {isIOS ? 'Instalar app en iPhone / iPad' : 'Instalar Reto 90 como app'}
            </div>
            <div className="text-xs text-emerald-300/75">
              Acceso directo en tu pantalla de inicio y uso sin conexión
            </div>
          </div>
          <Smartphone className="h-4 w-4 text-emerald-400 shrink-0" />
        </button>

        {showIOSGuide && <IOSInstallModal onClose={() => setShowIOSGuide(false)} />}
      </>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-400/10 px-3 py-2 min-h-[40px] text-xs font-semibold text-emerald-300 hover:bg-emerald-400/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Instalar app</span>
        <span className="sm:hidden">Instalar</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 min-h-[40px] text-xs font-medium text-slate-200 hover:border-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Smartphone className="h-3.5 w-3.5 text-emerald-400" />
          <span>Instalar</span>
        </button>

        {showIOSGuide && <IOSInstallModal onClose={() => setShowIOSGuide(false)} />}
      </>
    );
  }

  return null;
};

const IOSInstallModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div
    className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
    role="dialog"
    aria-modal="true"
    aria-labelledby="ios-install-title"
    onClick={(e) => {
      if (e.target === e.currentTarget) onClose();
    }}
  >
    <div className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl border border-slate-800 bg-[#121b2b] p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h3 id="ios-install-title" className="text-base font-semibold text-slate-100">
          Instalar en iPhone / iPad
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar instrucciones"
          className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl border border-slate-700 bg-[#0b1120] text-slate-300 hover:border-slate-500 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <ol className="space-y-2.5 text-sm text-slate-300 list-decimal list-inside">
        <li>
          Toca el botón <strong className="text-slate-100">Compartir</strong> en la barra de Safari.
        </li>
        <li>
          Desliza hacia abajo y pulsa{' '}
          <strong className="text-slate-100">Añadir a pantalla de inicio</strong>.
        </li>
        <li>
          Confirma pulsando <strong className="text-slate-100">Añadir</strong> arriba a la derecha.
        </li>
      </ol>
      <button
        type="button"
        onClick={onClose}
        className="w-full min-h-[42px] rounded-xl bg-emerald-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-300 transition-colors cursor-pointer"
      >
        Entendido
      </button>
    </div>
  </div>
);
