import React from 'react';
import { PlusIcon as Plus } from './Icons';
import { PWAInstallButton } from './PWAInstallButton';

export type AppSection = 'overview' | 'chart' | 'history' | 'profile';

interface TopBarProps {
  hasData: boolean;
  onNavigate: (section: AppSection) => void;
  onOpenQuickLog: () => void;
  onOpenDataModal: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  hasData,
  onNavigate,
  onOpenQuickLog,
  onOpenDataModal,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#0b1120]/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('overview');
          }}
          className="text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400 rounded-sm"
        >
          Reto 90
        </a>

        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400"
        >
          {hasData && (
            <>
              <button
                type="button"
                onClick={() => onNavigate('overview')}
                className="hover:text-slate-100 transition-colors duration-150 whitespace-nowrap shrink-0 py-1 cursor-pointer"
              >
                Resumen
              </button>
              <button
                type="button"
                onClick={() => onNavigate('chart')}
                className="hover:text-slate-100 transition-colors duration-150 whitespace-nowrap shrink-0 py-1 cursor-pointer"
              >
                Gráfica
              </button>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="hover:text-slate-100 transition-colors duration-150 whitespace-nowrap shrink-0 py-1 cursor-pointer"
              >
                Historial
              </button>
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="hover:text-slate-100 transition-colors duration-150 whitespace-nowrap shrink-0 py-1 cursor-pointer"
              >
                Perfil y modelo
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onOpenDataModal}
            className="hover:text-slate-100 transition-colors duration-150 whitespace-nowrap shrink-0 py-1 cursor-pointer"
          >
            Copia JSON
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton variant="topbar" />
          {hasData ? (
            <button
              type="button"
              onClick={onOpenQuickLog}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-slate-950 hover:bg-emerald-300 active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Registrar peso</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenDataModal}
              className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-slate-100 hover:border-emerald-400 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Importar JSON
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
