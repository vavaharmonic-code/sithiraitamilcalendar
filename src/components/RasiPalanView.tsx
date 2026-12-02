import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Share2, Square, Volume2 } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useShareImage } from '../contexts/ShareImageContext';
import {
  getDailyRasiPredictions,
  getYearlyRasiPredictions,
} from '../data/tamilAstrologyData';
import type { PanchangamDay } from '../types/calendar';
import { triggerHaptic } from '../utils/haptics';
import { formatRasiShareText } from '../utils/share';
import {
  buildRasiVoiceBriefing,
  isTamilSpeechSupported,
  speakTamilText,
  stopTamilSpeech,
} from '../utils/tamilSpeech';
import {
  AlertRealisticIcon,
  BriefcaseRealisticIcon,
  CalendarRealisticIcon,
  CoinsRealisticIcon,
  HeartRealisticIcon,
  HomeRealisticIcon,
  LampRealisticIcon,
  StarRealisticIcon,
  SunRealisticIcon,
} from './RealisticIcons';

interface RasiPalanViewProps {
  panchangam: PanchangamDay;
  userRasiId: string;
  deviceView?: 'android-phone' | 'iphone-tablet' | 'desktop';
  onSetUserRasi: (rasiId: string) => void;
  onToast?: (msg: string) => void;
}

export const RasiPalanView: React.FC<RasiPalanViewProps> = ({
  panchangam,
  userRasiId,
  deviceView = 'desktop',
  onSetUserRasi,
  onToast,
}) => {
  const { lang, isEn, t } = useLanguage();
  const { openShareImage } = useShareImage();
  const [activeRasiId, setActiveRasiId] = useState(userRasiId);
  const [palanMode, setPalanMode] = useState<'daily' | 'yearly'>('daily');
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    stopTamilSpeech();
    setIsSpeaking(false);
    return () => {
      stopTamilSpeech();
    };
  }, [activeRasiId, palanMode, panchangam.isoDate, lang]);

  const predictions = getDailyRasiPredictions(panchangam);
  const selected = predictions.find((p) => p.rasi.id === activeRasiId) ?? predictions[0];

  const yearlyPredictions = getYearlyRasiPredictions();
  const selectedYearly =
    yearlyPredictions.find((p) => p.rasi.id === activeRasiId) ?? yearlyPredictions[0];

  const handleToggleVoice = () => {
    triggerHaptic('light');
    if (isSpeaking) {
      stopTamilSpeech();
      setIsSpeaking(false);
      return;
    }
    if (!isTamilSpeechSupported()) {
      onToast?.(
        t('இந்த உலாவியில் குரல் வாசிப்பு ஆதரவு இல்லை', 'Voice narration is not supported in this browser')
      );
      return;
    }
    const ok = speakTamilText(
      buildRasiVoiceBriefing(panchangam, palanMode, selected, selectedYearly, lang),
      {
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      },
      lang
    );
    if (ok) {
      setIsSpeaking(true);
      onToast?.(
        isEn
          ? `Voice reading started for ${selected.rasi.nameEn}`
          : `${selected.rasi.nameTa} ராசி பலன் குரல் வாசிப்பு தொடங்கியது`
      );
    }
  };

  const isAndroidPhone = deviceView === 'android-phone';
  const isTablet = deviceView === 'iphone-tablet';
  const cardRadius = isTablet ? 'rounded-3xl' : 'rounded-2xl';
  const rasiGridClass = isAndroidPhone
    ? 'grid-cols-3'
    : isTablet
    ? 'grid-cols-4'
    : 'grid-cols-3 sm:grid-cols-4 md:grid-cols-6';
  const detailGridClass = isAndroidPhone
    ? 'grid-cols-1'
    : isTablet
    ? 'grid-cols-2'
    : 'grid-cols-1 md:grid-cols-2';
  const luckyGridClass = isAndroidPhone ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-4';

  return (
    <div className="space-y-6">
      {/* Header & 12 Rasi Selector */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className={`${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md p-4 sm:p-6 transition-all duration-200 hover:shadow-xl`}
      >
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#B8ABA0] dark:text-stone-600 break-words">
              {palanMode === 'daily'
                ? isEn
                  ? `${panchangam.gregorianLabelEn} · ${panchangam.tamilMonthEn} ${panchangam.tamilDay} · ${panchangam.nakshatramEn}`
                  : `${panchangam.gregorianLabelTa} · ${panchangam.tamilMonthTa} ${panchangam.tamilDay} · ${panchangam.nakshatramTa}`
                : isEn
                ? selectedYearly.yearLabelEn
                : selectedYearly.yearLabelTa}
            </div>
            <h2 className="mt-1 text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug break-words text-[#F8F4EE] dark:text-[#14110E]">
              {palanMode === 'daily'
                ? t('இன்றைய ராசி பலன்கள்', "Today's Rasi Palan")
                : t('வருடாந்திர ராசி பலன்கள்', 'Yearly Rasi Palan')}
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 min-w-0">
            {/* Daily vs Yearly Rasi Palan Toggle */}
            <div
              className="grid grid-cols-2 sm:inline-flex p-1 rounded-xl bg-[#100E0C] dark:bg-stone-200/80 shadow-sm w-full sm:w-auto max-w-full"
              role="tablist"
              aria-label={t('ராசி பலன் வகை', 'Horoscope mode')}
            >
              <button
                type="button"
                role="tab"
                aria-selected={palanMode === 'daily'}
                onClick={() => setPalanMode('daily')}
                className={`min-h-[42px] px-2 sm:px-3.5 py-1.5 rounded-lg inline-flex items-center justify-center gap-1.5 text-[10px] min-[380px]:text-[11px] sm:text-xs font-bold leading-tight text-center min-w-0 transition-colors cursor-pointer ${
                  palanMode === 'daily'
                    ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-sm'
                    : 'text-stone-400 hover:text-white dark:text-stone-700 dark:hover:text-[#14110E]'
                }`}
              >
                <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-black/15 dark:bg-white/25 flex items-center justify-center shrink-0">
                  <SunRealisticIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </span>
                <span className="truncate">{t('தினசரி பலன்', 'Daily Palan')}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={palanMode === 'yearly'}
                onClick={() => setPalanMode('yearly')}
                className={`min-h-[42px] px-2 sm:px-3.5 py-1.5 rounded-lg inline-flex items-center justify-center gap-1.5 text-[10px] min-[380px]:text-[11px] sm:text-xs font-bold leading-tight text-center min-w-0 transition-colors cursor-pointer ${
                  palanMode === 'yearly'
                    ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-sm'
                    : 'text-stone-400 hover:text-white dark:text-stone-700 dark:hover:text-[#14110E]'
                }`}
              >
                <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-black/15 dark:bg-white/25 flex items-center justify-center shrink-0">
                  <CalendarRealisticIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </span>
                <span className="truncate">{t('வருடாந்திர ராசி பலன்', 'Yearly Rasi Palan')}</span>
              </button>
            </div>

            {palanMode === 'daily' && (
              <div className="text-xs text-[#B8ABA0] dark:text-stone-600 min-w-0 break-words leading-relaxed">
                {t('இன்றைய சந்திராஷ்டமம்:', "Today's Chandrashtamam:")}{' '}
                <span className="font-bold text-rose-400 dark:text-rose-700">
                  {isEn ? panchangam.chandrashtamamEn : panchangam.chandrashtamamTa}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 12 Rasi Selector Grid */}
        <div className={`mt-5 grid ${rasiGridClass} gap-2.5`}>
          {predictions.map((item) => {
            const isActive = item.rasi.id === selected.rasi.id;
            const isUserDefault = item.rasi.id === userRasiId;

            return (
              <button
                key={item.rasi.id}
                type="button"
                onClick={() => setActiveRasiId(item.rasi.id)}
                className={`min-h-[82px] rounded-xl p-2.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer flex flex-col justify-between gap-2 ${
                  isActive
                    ? 'bg-[#F59E0B]/20 dark:bg-amber-100 shadow-md'
                    : 'bg-[#24201C] hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:hover:bg-amber-50/80 shadow-sm'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="w-10 h-10 rounded-full bg-amber-500/20 text-[#F59E0B] dark:bg-amber-100 dark:text-amber-700 flex items-center justify-center text-xl">
                    {item.rasi.symbol}
                  </span>
                  {palanMode === 'daily' && item.isChandrashtamam && (
                    <span
                      className="w-7 h-7 rounded-full bg-rose-500/20 dark:bg-rose-100 flex items-center justify-center"
                      aria-label={t('சந்திராஷ்டம எச்சரிக்கை', 'Chandrashtamam caution')}
                    >
                      <AlertRealisticIcon className="w-5 h-5" />
                    </span>
                  )}
                </div>
                <div>
                  <div className="text-xs font-bold text-[#F8F4EE] dark:text-[#14110E] truncate">
                    {isEn ? item.rasi.nameEn : item.rasi.nameTa}
                  </div>
                  <div className="text-[10px] text-[#B8ABA0] dark:text-stone-600 truncate">
                    {isUserDefault
                      ? t('★ உங்கள் ராசி', '★ Your Rasi')
                      : isEn
                      ? item.rasi.lordEn
                      : item.rasi.lordTa}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </motion.section>

      {/* Detailed Horoscope Prediction (Daily OR Yearly) */}
      <motion.section
        key={`${palanMode}-${activeRasiId}`}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className={`${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md p-4 sm:p-6 space-y-6 transition-all duration-200 hover:shadow-xl`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-white/12 dark:border-stone-200">
          <div className="flex items-center gap-3">
            <span className="w-12 h-12 rounded-full bg-amber-500/20 text-[#F59E0B] dark:bg-amber-100 dark:text-amber-700 flex items-center justify-center text-2xl shrink-0">
              {selected.rasi.symbol}
            </span>
            <div>
              <h3 className="text-xl sm:text-2xl font-bold text-[#F8F4EE] dark:text-[#14110E]">
                {isEn ? selected.rasi.nameEn : selected.rasi.nameTa}{' '}
                <span className="text-sm sm:text-base font-semibold text-[#F59E0B] dark:text-amber-700">
                  {palanMode === 'daily'
                    ? t('· தினசரி பலன்', '· Daily Prediction')
                    : t('· ஆண்டுப் பலன்', '· Yearly Prediction')}
                </span>
              </h3>
              <div className="text-xs text-[#B8ABA0] dark:text-stone-600 mt-0.5">
                {t('அதிபதி:', 'Lord:')}{' '}
                {isEn ? selected.rasi.lordEn : selected.rasi.lordTa} ·{' '}
                {t('நட்சத்திரங்கள்:', 'Stars:')}{' '}
                {(isEn ? selected.rasi.nakshatramsEn : selected.rasi.nakshatramsTa).join(', ')}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <div className="flex items-center gap-1.5 text-[#F59E0B] dark:text-amber-700">
              {Array.from({ length: 5 }).map((_, i) => (
                <span
                  key={i}
                  className="w-7 h-7 rounded-full bg-amber-500/15 dark:bg-amber-100 flex items-center justify-center"
                >
                  <StarRealisticIcon
                    filled={
                      i < (palanMode === 'daily' ? selected.rating : selectedYearly.rating)
                    }
                    className="w-4 h-4"
                  />
                </span>
              ))}
              {palanMode === 'yearly' && (
                <span className="ml-1 text-xs font-mono-tabular font-bold text-[#F59E0B] dark:text-amber-700 whitespace-nowrap">
                  {selectedYearly.scorePercent}%
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleToggleVoice}
              aria-label={
                isSpeaking
                  ? t('குரல் வாசிப்பை நிறுத்து', 'Stop voice reading')
                  : t('ராசி பலன் குரல் வாசிப்பு', 'Read horoscope aloud')
              }
              title={isSpeaking ? t('நிறுத்து', 'Stop') : t('குரல் வாசிப்பு', 'Voice Reading')}
              className={`min-h-[42px] min-w-[42px] rounded-full shadow-sm flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                isSpeaking
                  ? 'bg-[#6B0F1A] text-[#FCD34D] animate-pulse'
                  : 'bg-[#24201C] text-[#F59E0B] hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:text-amber-700 dark:hover:bg-stone-200'
              }`}
            >
              {isSpeaking ? <Square className="w-4 h-4 fill-current" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                openShareImage({
                  kind: 'rasi',
                  title: isEn
                    ? `${selected.rasi.nameEn} · Rasi Palan`
                    : `${selected.rasi.nameTa} · ராசி பலன்`,
                  filenameBase: `rasi-palan-${selected.rasi.id}-${palanMode}`,
                  fallbackText: formatRasiShareText(
                    panchangam,
                    palanMode,
                    selected,
                    selectedYearly,
                    lang
                  ),
                  panchangam,
                  mode: palanMode,
                  daily: selected,
                  yearly: selectedYearly,
                });
              }}
              aria-label={t('ராசி பலன் பகிர் (PNG)', 'Share horoscope as PNG')}
              title={t('PNG படமாகப் பகிர்', 'Share as PNG')}
              className="min-h-[42px] min-w-[42px] rounded-full bg-[#24201C] text-[#F59E0B] hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:text-amber-700 dark:hover:bg-stone-200 shadow-sm flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
            </button>
            {selected.rasi.id !== userRasiId && (
              <button
                type="button"
                onClick={() => onSetUserRasi(selected.rasi.id)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t('என் ராசியாக சேமி', 'Save as My Rasi')}
              </button>
            )}
          </div>
        </div>

        {palanMode === 'daily' ? (
          <>
            {selected.isChandrashtamam && (
              <div className="rounded-xl bg-rose-950/60 text-rose-200 dark:bg-rose-50 dark:text-rose-900 shadow-sm p-4 flex items-start gap-3 text-sm">
                <span className="w-10 h-10 rounded-full bg-rose-500/20 dark:bg-rose-100 flex items-center justify-center shrink-0">
                  <AlertRealisticIcon className="w-6 h-6" />
                </span>
                <div>
                  <div className="font-bold">
                    {t('இன்று சந்திராஷ்டம தினம்', 'Chandrashtamam Day Today')}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed">
                    {isEn ? selected.overallEn : selected.overallTa}
                  </p>
                </div>
              </div>
            )}

            <p className="text-base leading-relaxed text-[#DCD4CA] dark:text-stone-700">
              {isEn ? selected.overallEn : selected.overallTa}
            </p>

            <div className={`grid ${detailGridClass} gap-4`}>
              <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] shadow-sm p-4 space-y-2 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-center gap-3 text-sm font-bold text-[#F59E0B] dark:text-amber-700">
                  <span className="w-10 h-10 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0">
                    <BriefcaseRealisticIcon className="w-6 h-6" />
                  </span>
                  <span>{t('தொழில் & உத்தியோகம்', 'Career & Work')}</span>
                </div>
                <p className="text-sm text-[#DCD4CA] dark:text-stone-700">
                  {isEn ? selected.careerEn : selected.careerTa}
                </p>
              </div>

              <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] shadow-sm p-4 space-y-2 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-center gap-3 text-sm font-bold text-[#F59E0B] dark:text-amber-700">
                  <span className="w-10 h-10 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0">
                    <HomeRealisticIcon className="w-6 h-6" />
                  </span>
                  <span>{t('குடும்பம் & உறவு', 'Family & Relationships')}</span>
                </div>
                <p className="text-sm text-[#DCD4CA] dark:text-stone-700">
                  {isEn ? selected.familyEn : selected.familyTa}
                </p>
              </div>

              <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] shadow-sm p-4 space-y-2 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-center gap-3 text-sm font-bold text-[#F59E0B] dark:text-amber-700">
                  <span className="w-10 h-10 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0">
                    <CoinsRealisticIcon className="w-6 h-6" />
                  </span>
                  <span>{t('பொருளாதாரம்', 'Finance')}</span>
                </div>
                <p className="text-sm text-[#DCD4CA] dark:text-stone-700">
                  {isEn ? selected.financeEn : selected.financeTa}
                </p>
              </div>

              <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] shadow-sm p-4 space-y-2 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-center gap-3 text-sm font-bold text-[#F59E0B] dark:text-amber-700">
                  <span className="w-10 h-10 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0">
                    <HeartRealisticIcon className="w-6 h-6" />
                  </span>
                  <span>{t('ஆரோக்கியம்', 'Health')}</span>
                </div>
                <p className="text-sm text-[#DCD4CA] dark:text-stone-700">
                  {isEn ? selected.healthEn : selected.healthTa}
                </p>
              </div>
            </div>

            {/* Lucky Elements & Pariharam */}
            <div className={`pt-4 border-t border-white/12 dark:border-stone-200 grid ${luckyGridClass} gap-4 text-sm`}>
              <div>
                <div className="text-xs text-[#B8ABA0] dark:text-stone-600">
                  {t('அதிர்ஷ்ட நிறம்', 'Lucky Color')}
                </div>
                <div className="font-semibold text-[#F8F4EE] dark:text-[#14110E] mt-0.5">
                  {isEn ? selected.luckyColorEn : selected.luckyColorTa}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#B8ABA0] dark:text-stone-600">
                  {t('அதிர்ஷ்ட எண்', 'Lucky Number')}
                </div>
                <div className="font-semibold font-mono-tabular text-[#F59E0B] dark:text-amber-700 mt-0.5">
                  {selected.luckyNumber}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#B8ABA0] dark:text-stone-600">
                  {t('அதிர்ஷ்ட திசை', 'Lucky Direction')}
                </div>
                <div className="font-semibold text-[#F8F4EE] dark:text-[#14110E] mt-0.5">
                  {isEn ? selected.luckyDirectionEn : selected.luckyDirectionTa}
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-9 h-9 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0 mt-0.5">
                  <LampRealisticIcon className="w-5 h-5" />
                </span>
                <div>
                  <div className="text-xs text-[#B8ABA0] dark:text-stone-600">
                    {t('இன்றைய பரிகாரம்', "Today's Remedy")}
                  </div>
                  <div className="text-xs font-medium text-[#DCD4CA] dark:text-stone-700 mt-0.5">
                    {isEn ? selected.remedyEn : selected.remedyTa}
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Planetary Transit Banner */}
            <div className="rounded-xl bg-amber-950/40 text-amber-200 dark:bg-amber-50 dark:text-amber-900 shadow-sm p-4 flex items-start gap-3">
              <span className="w-10 h-10 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0">
                <CalendarRealisticIcon className="w-6 h-6" />
              </span>
              <div>
                <div className="text-xs font-bold text-[#F59E0B] dark:text-amber-800">
                  {isEn
                    ? `${selectedYearly.yearLabelEn} · Planetary Transit`
                    : `${selectedYearly.yearLabelTa} · கிரக நிலை`}
                </div>
                <p className="mt-1 text-xs sm:text-sm font-semibold">
                  {isEn ? selectedYearly.transitNoteEn : selectedYearly.transitNoteTa}
                </p>
              </div>
            </div>

            <p className="text-base leading-relaxed text-[#DCD4CA] dark:text-stone-700">
              {isEn ? selectedYearly.overallEn : selectedYearly.overallTa}
            </p>

            <div className={`grid ${detailGridClass} gap-4`}>
              <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] shadow-sm p-4 space-y-2 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-center gap-3 text-sm font-bold text-[#F59E0B] dark:text-amber-700">
                  <span className="w-10 h-10 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0">
                    <BriefcaseRealisticIcon className="w-6 h-6" />
                  </span>
                  <span>{t('தொழில் & வியாபாரம்', 'Career & Business')}</span>
                </div>
                <p className="text-sm text-[#DCD4CA] dark:text-stone-700">
                  {isEn ? selectedYearly.careerEn : selectedYearly.careerTa}
                </p>
              </div>

              <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] shadow-sm p-4 space-y-2 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-center gap-3 text-sm font-bold text-[#F59E0B] dark:text-amber-700">
                  <span className="w-10 h-10 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0">
                    <HomeRealisticIcon className="w-6 h-6" />
                  </span>
                  <span>{t('குடும்பம் & திருமணம்', 'Family & Marriage')}</span>
                </div>
                <p className="text-sm text-[#DCD4CA] dark:text-stone-700">
                  {isEn ? selectedYearly.familyEn : selectedYearly.familyTa}
                </p>
              </div>

              <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] shadow-sm p-4 space-y-2 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-center gap-3 text-sm font-bold text-[#F59E0B] dark:text-amber-700">
                  <span className="w-10 h-10 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0">
                    <CoinsRealisticIcon className="w-6 h-6" />
                  </span>
                  <span>{t('பொருளாதாரம் & சொத்து', 'Finance & Assets')}</span>
                </div>
                <p className="text-sm text-[#DCD4CA] dark:text-stone-700">
                  {isEn ? selectedYearly.financeEn : selectedYearly.financeTa}
                </p>
              </div>

              <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] shadow-sm p-4 space-y-2 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-center gap-3 text-sm font-bold text-[#F59E0B] dark:text-amber-700">
                  <span className="w-10 h-10 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0">
                    <HeartRealisticIcon className="w-6 h-6" />
                  </span>
                  <span>{t('ஆரோக்கியம் & நலம்', 'Health & Wellness')}</span>
                </div>
                <p className="text-sm text-[#DCD4CA] dark:text-stone-700">
                  {isEn ? selectedYearly.healthEn : selectedYearly.healthTa}
                </p>
              </div>
            </div>

            {/* Yearly Auspicious Months & Pariharam */}
            <div className="pt-4 border-t border-white/12 dark:border-stone-200 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <div className="text-xs text-[#B8ABA0] dark:text-stone-600">
                  {t('சிறந்த மாதங்கள்', 'Best Months')}
                </div>
                <div className="font-semibold text-emerald-400 dark:text-emerald-700 mt-0.5">
                  {isEn ? selectedYearly.bestMonthsEn : selectedYearly.bestMonthsTa}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#B8ABA0] dark:text-stone-600">
                  {t('கவனமான மாதங்கள்', 'Caution Months')}
                </div>
                <div className="font-semibold text-rose-400 dark:text-rose-700 mt-0.5">
                  {isEn ? selectedYearly.cautionMonthsEn : selectedYearly.cautionMonthsTa}
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-9 h-9 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0 mt-0.5">
                  <LampRealisticIcon className="w-5 h-5" />
                </span>
                <div>
                  <div className="text-xs text-[#B8ABA0] dark:text-stone-600">
                    {t('ஆண்டு பரிகாரம்', 'Yearly Remedy')}
                  </div>
                  <div className="text-xs font-medium text-[#DCD4CA] dark:text-stone-700 mt-0.5">
                    {isEn ? selectedYearly.remedyEn : selectedYearly.remedyTa}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </motion.section>
    </div>
  );
};
