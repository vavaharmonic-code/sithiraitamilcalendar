import React from 'react';
import { WifiOff } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { t } = useLanguage();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-5 left-4 z-40 flex items-center gap-2.5 rounded-full bg-[#171411] text-amber-300 dark:bg-white dark:text-[#14110E] px-4 py-2 text-xs font-medium shadow-2xl"
    >
      <span className="w-8 h-8 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0">
        <WifiOff className="w-4 h-4 text-amber-400 dark:text-amber-700" />
      </span>
      <span>{t('ஆஃப்லைன் பயன்முறை', 'Offline Mode')}</span>
    </div>
  );
};
