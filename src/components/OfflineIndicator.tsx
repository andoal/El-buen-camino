import React from 'react';
import { WifiOffIcon as WifiOff } from './Icons';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-18 md:bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-[#121b2b]/95 px-3 py-2 text-xs font-medium text-amber-200 shadow-lg backdrop-blur-md"
    >
      <WifiOff className="h-3.5 w-3.5 text-amber-400 shrink-0" />
      <span>Sin conexión · Datos locales activos</span>
    </div>
  );
};
