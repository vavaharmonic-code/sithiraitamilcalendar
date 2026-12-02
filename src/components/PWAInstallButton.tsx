import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { InstallRealisticIcon } from './RealisticIcons';

interface PWAInstallGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export const PWAInstallGuideModal: React.FC<PWAInstallGuideModalProps> = ({ open, onClose }) => {
  const { isEn, t } = useLanguage();
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-guide-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/sithirai-pwa-192.png"
              alt={t('சித்திரை தமிழ் நாட்காட்டி', 'Sithirai Tamil Calendar')}
              width={48}
              height={48}
              className="w-12 h-12 rounded-full object-cover shrink-0 shadow-md"
            />
            <div>
              <h3 id="pwa-guide-title" className="text-lg font-bold text-[#F59E0B] dark:text-amber-700">
                {t('முகப்புத் திரை செயலி நிறுவல்', 'Install App to Home Screen')}
              </h3>
              <p className="mt-1 text-xs text-[#B8ABA0] dark:text-stone-600">
                {t(
                  'ஆஃப்லைன் வசதியுடன் உங்கள் கைபேசியில் செயலியாக சேர்க்கவும்',
                  'Add as an offline-ready app on your mobile device'
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-[#24201C] text-stone-200 hover:text-white dark:bg-stone-100 dark:text-stone-700 dark:hover:text-black shadow-sm cursor-pointer"
            aria-label={t('நிறுவல் வழிகாட்டியை மூடு', 'Close install guide')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-sm">
          <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] shadow-sm p-4">
            <p className="font-semibold text-white dark:text-[#14110E]">
              {t('ஐபோன் / ஐபேட் (சஃபாரி உலாவி)', 'iPhone / iPad (Safari Browser)')}
            </p>
            {isEn ? (
              <ol className="mt-2 space-y-1.5 text-xs text-stone-300 dark:text-stone-700 list-decimal list-inside">
                <li>Tap the <strong>Share</strong> button at the bottom of Safari.</li>
                <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>Open from your home screen for full offline access and push alerts.</li>
              </ol>
            ) : (
              <ol className="mt-2 space-y-1.5 text-xs text-stone-300 dark:text-stone-700 list-decimal list-inside">
                <li>உலாவியின் கீழ் உள்ள <strong>பகிர்</strong> பொத்தானை அழுத்தவும்.</li>
                <li>கீழே நகர்த்தி <strong>முகப்புத் திரையில் சேர்</strong> என்பதைத் தேர்ந்தெடுக்கவும்.</li>
                <li>முகப்புத் திரையிலிருந்து திறந்தால் ஆஃப்லைன் மற்றும் புஷ் அறிவிப்புகள் இயங்கும்.</li>
              </ol>
            )}
          </div>

          <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] shadow-sm p-4">
            <p className="font-semibold text-white dark:text-[#14110E]">
              {t('ஆண்ட்ராய்டு (குரோம் / எட்ஜ் உலாவி)', 'Android (Chrome / Edge Browser)')}
            </p>
            {isEn ? (
              <ol className="mt-2 space-y-1.5 text-xs text-stone-300 dark:text-stone-700 list-decimal list-inside">
                <li>Open the browser menu (<strong>⋮</strong>) at the top right.</li>
                <li>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
                <li>Pin it to your home screen for instant offline Panchangam access.</li>
              </ol>
            ) : (
              <ol className="mt-2 space-y-1.5 text-xs text-stone-300 dark:text-stone-700 list-decimal list-inside">
                <li>மேல் வலதுபுறத்தில் உள்ள மெனுவை (<strong>⋮</strong>) திறக்கவும்.</li>
                <li><strong>செயலியை நிறுவு</strong> அல்லது <strong>முகப்புத் திரையில் சேர்</strong> என்பதைத் தட்டவும்.</li>
                <li>விரைவான ஆஃப்லைன் பஞ்சாங்கப் பயன்பாட்டிற்கு முகப்புத் திரையில் பொருத்தவும்.</li>
              </ol>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full min-h-[44px] rounded-xl bg-[#F59E0B] hover:bg-[#FB923C] text-[#14110E] dark:bg-amber-600 dark:hover:bg-amber-700 dark:text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          {t('புரிந்தது · மூடு', 'Got It · Close')}
        </button>
      </div>
    </div>
  );
};

interface PWAInstallButtonProps {
  compact?: boolean;
  iconOnly?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  iconOnly = false,
}) => {
  const { t } = useLanguage();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (iconOnly) {
      return (
        <button
          type="button"
          disabled
          title={t('நிறுவப்பட்டது', 'Installed')}
          aria-label={t('நிறுவப்பட்டது', 'Installed')}
          className="w-[38px] h-[38px] min-[400px]:w-[42px] min-[400px]:h-[42px] sm:w-[48px] sm:h-[48px] flex items-center justify-center rounded-full bg-black/25 shadow-sm shrink-0 opacity-40 grayscale cursor-not-allowed"
        >
          <InstallRealisticIcon className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>
      );
    }
    return (
      <span className="inline-flex items-center gap-2.5 text-xs font-medium text-emerald-400 dark:text-emerald-700 whitespace-nowrap shrink-0">
        <img
          src="/sithirai-pwa-192.png"
          alt={t('சித்திரை', 'Sithirai')}
          width={32}
          height={32}
          className="w-8 h-8 rounded-full object-cover shrink-0"
        />
        {t('நிறுவப்பட்டது', 'Installed')}
      </span>
    );
  }

  if (isInstallable) {
    if (iconOnly) {
      return (
        <button
          type="button"
          onClick={install}
          title={t('செயலி நிறுவு', 'Install App')}
          aria-label={t('செயலி நிறுவு', 'Install App')}
          className="min-h-[34px] min-w-[34px] sm:min-h-[38px] sm:min-w-[38px] flex items-center justify-center rounded-xl bg-[#4E0B14] hover:bg-[#821625] shadow-sm transition-all duration-200 active:scale-95 shrink-0 cursor-pointer"
        >
          <InstallRealisticIcon className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center justify-center gap-2.5 min-h-[46px] px-4 py-2 rounded-full bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white shadow-sm text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer"
      >
        <span className="w-8 h-8 rounded-full bg-black/15 flex items-center justify-center shrink-0">
          <InstallRealisticIcon className="w-5 h-5" />
        </span>
        {compact ? t('செயலி நிறுவு', 'Install App') : t('முகப்புத் திரையில் நிறுவு', 'Install to Home Screen')}
      </button>
    );
  }

  return (
    <>
      {iconOnly ? (
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          title={isIOS ? t('ஐபோனில் நிறுவு', 'Install on iPhone') : t('முகப்புத் திரையில் சேர்', 'Add to Home Screen')}
          aria-label={isIOS ? t('ஐபோனில் நிறுவு', 'Install on iPhone') : t('முகப்புத் திரையில் சேர்', 'Add to Home Screen')}
          className="min-h-[34px] min-w-[34px] sm:min-h-[38px] sm:min-w-[38px] flex items-center justify-center rounded-xl bg-[#4E0B14] hover:bg-[#821625] shadow-sm transition-all duration-200 active:scale-95 shrink-0 cursor-pointer"
        >
          <InstallRealisticIcon className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="inline-flex items-center justify-center gap-2.5 min-h-[46px] px-4 py-2 rounded-full bg-[#24201C] text-[#F8F4EE] hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:text-[#14110E] dark:hover:bg-stone-200 shadow-sm text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="w-8 h-8 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0">
            <InstallRealisticIcon className="w-5 h-5" />
          </span>
          {isIOS ? t('ஐபோனில் நிறுவு', 'Install on iPhone') : t('முகப்புத் திரையில் சேர்', 'Add to Home Screen')}
        </button>
      )}

      <PWAInstallGuideModal open={showGuide} onClose={() => setShowGuide(false)} />
    </>
  );
};
