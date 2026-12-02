import React, { useEffect } from 'react';
import { CalendarPlus, Share2, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useShareImage } from '../contexts/ShareImageContext';
import type { PanchangamDay } from '../types/calendar';
import { downloadPanchangamIcs } from '../utils/notifications';
import { formatPanchangamShareText } from '../utils/share';
import {
  AlarmRealisticIcon,
  CalendarRealisticIcon,
  ClockRealisticIcon,
} from './RealisticIcons';

interface DailyPanchangamModalProps {
  open: boolean;
  panchangam: PanchangamDay;
  liveTimeLabel: string;
  onClose: () => void;
  onSnooze: () => void;
  onToast?: (msg: string) => void;
}

export const DailyPanchangamModal: React.FC<DailyPanchangamModalProps> = ({
  open,
  panchangam,
  liveTimeLabel,
  onClose,
  onSnooze,
  onToast,
}) => {
  const { lang, isEn, t } = useLanguage();
  const { openShareImage } = useShareImage();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleShare = () => {
    openShareImage({
      kind: 'panchangam',
      title: isEn
        ? `${panchangam.gregorianLabelEn} · Panchangam`
        : `${panchangam.gregorianLabelTa} · பஞ்சாங்கம்`,
      filenameBase: `panchangam-${panchangam.isoDate}`,
      fallbackText: formatPanchangamShareText(panchangam, lang),
      panchangam,
    });
  };

  const handleExportIcs = () => {
    downloadPanchangamIcs(panchangam, lang);
    onToast?.(
      t(
        'சாதன நாட்காட்டி கோப்பு (.ics) பதிவிறக்கம் செய்யப்பட்டது',
        'Calendar file (.ics) downloaded'
      )
    );
  };

  const rows: {
    keyLabel: string;
    highlight?: boolean;
    values: string[];
  }[] = [
    {
      keyLabel: t('நல்ல நேரம்', 'Nalla Neram'),
      highlight: true,
      values: panchangam.nallaNeram.map((s) => (isEn ? s.labelEn : s.labelTa)),
    },
    {
      keyLabel: t('கௌரி நல்ல நேரம்', 'Gowri Nalla Neram'),
      highlight: true,
      values: panchangam.gowriNallaNeram.map((s) => (isEn ? s.labelEn : s.labelTa)),
    },
    {
      keyLabel: t('இராகு காலம்', 'Rahu Kalam'),
      values: [isEn ? panchangam.rahuKalam.labelEn : panchangam.rahuKalam.labelTa],
    },
    {
      keyLabel: t('எமகண்டம்', 'Yamagandam'),
      values: [isEn ? panchangam.yamagandam.labelEn : panchangam.yamagandam.labelTa],
    },
    {
      keyLabel: t('குளிகை', 'Kuligai'),
      values: [isEn ? panchangam.kuligai.labelEn : panchangam.kuligai.labelTa],
    },
    {
      keyLabel: t('சூலம்', 'Soolam'),
      values: [isEn ? panchangam.soolamEn : panchangam.soolamTa],
    },
    {
      keyLabel: t('பரிகாரம்', 'Pariharam'),
      values: [isEn ? panchangam.pariharamEn : panchangam.pariharamTa],
    },
    {
      keyLabel: t('சந்திராஷ்டமம்', 'Chandrashtamam'),
      values: [isEn ? panchangam.chandrashtamamEn : panchangam.chandrashtamamTa],
    },
    {
      keyLabel: t('நாள்', 'Naal'),
      values: [isEn ? panchangam.naalEn : panchangam.naalTa],
    },
    {
      keyLabel: t('லக்னம்', 'Lagnam'),
      values: [isEn ? panchangam.lagnamEn : panchangam.lagnamTa],
    },
    {
      keyLabel: t('திதி & நட்சத்திரம்', 'Thithi & Nakshatram'),
      values: [
        isEn
          ? `${panchangam.pakshamEn} ${panchangam.thithiEn} · ${panchangam.nakshatramEn}`
          : `${panchangam.pakshamTa} ${panchangam.thithiTa} · ${panchangam.nakshatramTa}`,
      ],
    },
    {
      keyLabel: t('யோகம் & கரணம்', 'Yogam & Karanam'),
      values: [
        isEn
          ? `${panchangam.yogamEn} · ${panchangam.karanamEn}`
          : `${panchangam.yogamTa} · ${panchangam.karanamTa}`,
      ],
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-modal-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-[#14110E] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="daily-modal-title"
              className="text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug break-words text-[#F59E0B] dark:text-amber-700"
            >
              {t('இன்றைய தினம்', "Today's Panchangam")}
            </h2>
            <p className="mt-1 text-sm text-[#B8ABA0] dark:text-stone-600">
              {isEn ? panchangam.tamilYearEn : panchangam.tamilYearTa} ·{' '}
              {isEn ? panchangam.tamilMonthEn : panchangam.tamilMonthTa} {panchangam.tamilDay} ·{' '}
              <span className="font-bold text-[#F8F4EE] dark:text-[#14110E]">
                {isEn ? panchangam.weekdayEn : panchangam.weekdayTa}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleShare()}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-[#24201C] text-[#F59E0B] hover:bg-[#312B26] dark:bg-stone-100 dark:text-amber-700 dark:hover:bg-stone-200 shadow-sm transition-colors cursor-pointer"
              aria-label={t('பஞ்சாங்கம் பகிர்', 'Share Panchangam')}
              title={t('பகிர்', 'Share')}
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-[#24201C] text-stone-200 hover:text-white dark:bg-stone-100 dark:text-stone-700 dark:hover:text-black shadow-sm transition-colors cursor-pointer"
              aria-label={t('இன்றைய தினம் சாளரத்தை மூடு', 'Close daily Panchangam modal')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Date & Live Clock strip */}
        <div className="mx-4 sm:mx-5 mb-2 rounded-xl bg-[#211D19] dark:bg-[#F3F1ED] shadow-sm px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#F8F4EE] dark:text-[#14110E] min-w-0">
            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0">
              <CalendarRealisticIcon className="w-5 h-5" />
            </span>
            <span className="whitespace-nowrap truncate">
              {isEn ? panchangam.gregorianLabelEn : panchangam.gregorianLabelTa}
            </span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-semibold font-mono-tabular text-[#F59E0B] dark:text-amber-700 shrink-0 whitespace-nowrap">
            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0">
              <ClockRealisticIcon className="w-5 h-5" />
            </span>
            <span className="whitespace-nowrap">{liveTimeLabel}</span>
          </div>
        </div>

        {/* Scrollable Panchangam Table */}
        <div className="px-4 sm:px-5 py-1 overflow-y-auto panchangam-scroll flex-1">
          <dl className="divide-y divide-white/12 dark:divide-stone-200">
            {rows.map((row) => (
              <div
                key={row.keyLabel}
                className="py-3 grid grid-cols-[minmax(106px,38%)_1fr] sm:grid-cols-[175px_1fr] gap-2 sm:gap-3 items-start"
              >
                <dt
                  className={`text-[12px] min-[390px]:text-[13px] sm:text-sm font-semibold leading-snug break-words ${
                    row.highlight
                      ? 'text-[#F59E0B] dark:text-amber-700'
                      : 'text-[#F8F4EE] dark:text-[#14110E]'
                  }`}
                >
                  {row.keyLabel}
                </dt>
                <dd className="min-w-0 text-[12px] min-[390px]:text-[13px] sm:text-sm leading-relaxed text-[#DCD4CA] dark:text-stone-700 font-mono-tabular space-y-1 break-words">
                  {row.values.map((val) => {
                    const isTimeSlot = /\b(AM|PM)\b/.test(val);
                    return (
                      <div key={val} className={isTimeSlot ? 'whitespace-nowrap' : 'break-words'}>
                        {val}
                      </div>
                    );
                  })}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Bottom Action Bar */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-t border-white/12 bg-[#1A1612] dark:border-stone-200 dark:bg-[#F3F1ED] flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onSnooze}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 sm:px-3.5 py-2 rounded-xl bg-[#24201C] text-[#F59E0B] hover:bg-amber-500/15 dark:bg-white dark:text-amber-800 dark:hover:bg-amber-50 shadow-sm text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="w-7 h-7 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center">
              <AlarmRealisticIcon className="w-4 h-4" />
            </span>
            <span>{t('Snooze (5 நிமி)', 'Snooze (5 min)')}</span>
          </button>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={handleExportIcs}
              title={t('சாதன நாட்காட்டியில் சேர் (.ics)', 'Add to device calendar (.ics)')}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 rounded-xl bg-[#24201C] text-stone-100 hover:bg-[#312B26] dark:bg-white dark:text-[#14110E] dark:hover:bg-stone-50 shadow-sm text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CalendarPlus className="w-4 h-4 text-[#F59E0B] dark:text-amber-700" />
              <span>{t('நாள்காட்டி', 'Calendar')}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center min-h-[44px] px-4 sm:px-5 py-2 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white text-xs sm:text-sm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('வெளியேறு', 'Close')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
