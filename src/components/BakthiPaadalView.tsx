import React, { useEffect, useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { triggerHaptic } from '../utils/haptics';
import {
  BakthiAudioPlayer,
  type BakthiDeityFilter,
  type BakthiPlaybackSnapshot,
} from './BakthiAudioPlayer';
import { BakthiPaadalRealisticIcon } from './RealisticIcons';

interface BakthiPaadalViewProps {
  deviceView: 'android-phone' | 'iphone-tablet' | 'desktop';
  onToast: (msg: string) => void;
  onPlaybackChange?: (snapshot: BakthiPlaybackSnapshot) => void;
}

const DEITY_CATEGORIES: readonly { id: BakthiDeityFilter; ta: string; en: string }[] = [
  { id: 'all', ta: 'அனைத்தும்', en: 'All' },
  { id: 'vinayagar', ta: 'விநாயகர்', en: 'Vinayagar' },
  { id: 'murugan', ta: 'முருகன்', en: 'Murugan' },
  { id: 'shiva', ta: 'சிவன்', en: 'Shiva' },
  { id: 'amman', ta: 'அம்மன்', en: 'Amman' },
  { id: 'perumal', ta: 'பெருமாள்', en: 'Perumal' },
  { id: 'hanuman', ta: 'ஆஞ்சநேயர்', en: 'Hanuman' },
  { id: 'kaaval', ta: 'காவல் தெய்வங்கள்', en: 'Kaaval Theivangal' },
  { id: 'nadaswaram', ta: 'நாதஸ்வரம்', en: 'Nadaswaram' },
];

export const BakthiPaadalView: React.FC<BakthiPaadalViewProps> = ({
  deviceView,
  onToast,
  onPlaybackChange,
}) => {
  const { isEn, t } = useLanguage();
  const [paadalFilter, setPaadalFilter] = useState<BakthiDeityFilter>('all');
  const [godImageReady, setGodImageReady] = useState(false);

  const isTablet = deviceView === 'iphone-tablet';
  const cardRadius = isTablet ? 'rounded-3xl' : 'rounded-2xl';

  // Each button (including 'all' / அனைத்தும்) displays its dedicated deity artwork
  const godImageSrc = `/api/bakthi/god-image/${paadalFilter}`;

  useEffect(() => {
    setGodImageReady(false);
  }, [godImageSrc]);

  const activeDeityMeta = DEITY_CATEGORIES.find((c) => c.id === paadalFilter);

  return (
    <section
      className={`relative overflow-hidden ${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-lg p-3.5 sm:p-5`}
    >
      {/* Right-Side Deity Artwork: 25% smaller & clearer with subtle edge feathering */}
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none absolute top-0 right-0 z-0 w-[124px] h-[124px] sm:w-[176px] sm:h-[176px] md:w-[214px] md:h-[220px] lg:w-[266px] lg:h-[280px] xl:w-[308px] xl:h-[315px] transition-opacity duration-300 ${
          godImageReady ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <img
          key={godImageSrc}
          src={godImageSrc}
          alt={activeDeityMeta ? (isEn ? activeDeityMeta.en : activeDeityMeta.ta) : ''}
          loading="eager"
          onLoad={() => setGodImageReady(true)}
          onError={() => setGodImageReady(false)}
          className="w-full h-full object-cover object-top"
        />
        {/* Gentle left-edge overlap so artwork stays clear & vivid while blending smoothly */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#171411] via-[#171411]/30 via-22% to-transparent dark:from-white dark:via-white/30 dark:via-22% dark:to-transparent" />
        {/* Gentle bottom-edge overlap blending smoothly into the box */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#171411] via-[#171411]/25 via-18% to-transparent dark:from-white dark:via-white/25 dark:via-18% dark:to-transparent" />
      </div>

      {/* Foreground Content */}
      <div className="relative z-10 space-y-3">
        {/* Compact Header */}
        <div className="flex items-center gap-3 min-w-0 pr-24 sm:pr-40 lg:pr-64">
          <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] shadow-sm flex items-center justify-center shrink-0">
            <BakthiPaadalRealisticIcon className="w-7 h-7" />
          </span>
          <div className="min-w-0">
            <h2 className="text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug break-words">
              {t('பக்தி பாடல்', 'Bakthi Paadal')}
            </h2>
            <p className="text-[11px] sm:text-xs text-[#B8ABA0] dark:text-stone-500">
              {t(
                'தமிழ் தெய்வீக பக்தி பாடல்கள் தொகுப்பு',
                'Tamil Devotional Songs Collection'
              )}
            </p>
          </div>
        </div>

        {/* Deity Category Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 lg:max-w-[78%]">
          {DEITY_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setPaadalFilter(cat.id);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                paadalFilter === cat.id
                  ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-sm'
                  : 'bg-[#24201C]/90 dark:bg-[#F3F1ED]/95 text-[#DCD4CA] dark:text-stone-700'
              }`}
            >
              {isEn ? cat.en : cat.ta}
            </button>
          ))}
        </div>

        {/* Centered Audio Player & Expanded Song List */}
        <BakthiAudioPlayer
          category={paadalFilter}
          onToast={onToast}
          onPlaybackChange={onPlaybackChange}
        />
      </div>
    </section>
  );
};
