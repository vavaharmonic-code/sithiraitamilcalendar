import React, { useMemo, useState } from 'react';
import {
  Flame,
  RotateCcw,
  Search,
  Share2,
  Volume2,
  VolumeX,
  MapPin,
  Clock,
  BookOpen,
} from 'lucide-react';
import { PanchangamDay } from '../types/calendar';
import { useLanguage } from '../contexts/LanguageContext';
import { useShareImage } from '../contexts/ShareImageContext';
import {
  DAILY_SPIRITUAL_QUOTES,
  SACRED_MANTRAS,
  SACRED_TEMPLES,
  WEEKDAY_WORSHIP_GUIDES,
  SacredMantra,
  SacredTemple,
} from '../data/aanmegaData';
import { DeepamRealisticIcon } from './RealisticIcons';
import { triggerHaptic } from '../utils/haptics';
import { speakTamilText, stopTamilSpeech } from '../utils/tamilSpeech';

interface AanmegaThalamViewProps {
  panchangam: PanchangamDay;
  deviceView: 'android-phone' | 'iphone-tablet' | 'desktop';
  onToast: (msg: string) => void;
}

type AanmegaSection = 'daily' | 'mantras' | 'temples';
type MantraFilter = 'all' | SacredMantra['category'];
type TempleFilter = 'all' | SacredTemple['group'];

export const AanmegaThalamView: React.FC<AanmegaThalamViewProps> = ({
  panchangam,
  deviceView,
  onToast,
}) => {
  const { lang, isEn, t } = useLanguage();
  const { openShareImage } = useShareImage();
  const [section, setSection] = useState<AanmegaSection>('daily');
  const [mantraFilter, setMantraFilter] = useState<MantraFilter>('all');
  const [templeFilter, setTempleFilter] = useState<TempleFilter>('all');
  const [templeQuery, setTempleQuery] = useState('');
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  // Interactive 108 Japa Mala counter state
  const [japaCount, setJapaCount] = useState<number>(0);
  const [japaTarget, setJapaTarget] = useState<number>(108);
  const [completedMalas, setCompletedMalas] = useState<number>(0);
  const [selectedMantraId, setSelectedMantraId] = useState<string>(SACRED_MANTRAS[0].id);

  const daySeed = useMemo(() => {
    const parts = panchangam.isoDate.split('-').map(Number);
    return (parts[0] || 2026) * 372 + (parts[1] || 1) * 31 + (parts[2] || 1);
  }, [panchangam.isoDate]);

  const dailyQuote = DAILY_SPIRITUAL_QUOTES[daySeed % DAILY_SPIRITUAL_QUOTES.length];
  const weekdayGuide =
    WEEKDAY_WORSHIP_GUIDES[panchangam.weekdayEn] ?? WEEKDAY_WORSHIP_GUIDES.Sunday;

  const filteredMantras = useMemo(() => {
    if (mantraFilter === 'all') return SACRED_MANTRAS;
    return SACRED_MANTRAS.filter((m) => m.category === mantraFilter);
  }, [mantraFilter]);

  const activeMantra = useMemo(
    () => SACRED_MANTRAS.find((m) => m.id === selectedMantraId) ?? SACRED_MANTRAS[0],
    [selectedMantraId]
  );

  const filteredTemples = useMemo(() => {
    const q = templeQuery.trim().toLowerCase();
    return SACRED_TEMPLES.filter((item) => {
      if (templeFilter !== 'all' && item.group !== templeFilter) return false;
      if (!q) return true;
      return (
        item.nameTa.toLowerCase().includes(q) ||
        item.nameEn.toLowerCase().includes(q) ||
        item.deityTa.toLowerCase().includes(q) ||
        item.deityEn.toLowerCase().includes(q) ||
        item.locationTa.toLowerCase().includes(q) ||
        item.locationEn.toLowerCase().includes(q)
      );
    });
  }, [templeFilter, templeQuery]);

  const handleSpeak = (id: string, text: string) => {
    triggerHaptic('light');
    if (speakingId === id) {
      stopTamilSpeech();
      setSpeakingId(null);
      return;
    }
    const ok = speakTamilText(
      text,
      {
        onEnd: () => setSpeakingId(null),
        onError: () => {
          setSpeakingId(null);
          onToast(
            t(
              'இந்த உலாவியில் குரல் வாசிப்பு கிடைக்கவில்லை',
              'Voice readout is not supported on this browser'
            )
          );
        },
      },
      lang
    );
    if (ok) {
      setSpeakingId(id);
    }
  };

  const handleShareQuote = () => {
    triggerHaptic('light');
    const text = isEn
      ? `Sithirai Tamil Calendar · Spiritual Thought (${panchangam.gregorianLabelEn})\n\n${dailyQuote.sourceEn}\n"${dailyQuote.verseTa}"\n\nMeaning: ${dailyQuote.meaningEn}`
      : `சித்திரை தமிழ் நாட்காட்டி · இன்றைய ஆன்மீக சிந்தனை (${panchangam.gregorianLabelTa})\n\n${dailyQuote.sourceTa}\n"${dailyQuote.verseTa}"\n\nவிளக்கம்: ${dailyQuote.meaningTa}`;

    openShareImage({
      kind: 'aanmegam',
      title: t('இன்றைய ஆன்மீக சிந்தனை', "Today's Spiritual Thought"),
      filenameBase: `aanmegam-${panchangam.isoDate}`,
      fallbackText: text,
      dateLabel: isEn ? panchangam.gregorianLabelEn : panchangam.gregorianLabelTa,
      source: isEn ? dailyQuote.sourceEn : dailyQuote.sourceTa,
      verse: dailyQuote.verseTa,
      meaning: isEn ? dailyQuote.meaningEn : dailyQuote.meaningTa,
    });
  };

  const handleJapaTap = () => {
    triggerHaptic('light');
    setJapaCount((prev) => {
      const next = prev + 1;
      if (next >= japaTarget) {
        triggerHaptic('medium');
        setCompletedMalas((m) => m + 1);
        onToast(
          isEn
            ? `Completed ${japaTarget} chants! Blessed peace.`
            : `${japaTarget} ஜெபம் நிறைவடைந்தது! இறையருள் நிலைக்கட்டும்.`
        );
        return 0;
      }
      return next;
    });
  };

  const handleJapaReset = () => {
    triggerHaptic('light');
    setJapaCount(0);
    setCompletedMalas(0);
  };

  const japaPercent = Math.min(100, Math.round((japaCount / japaTarget) * 100));
  const isTablet = deviceView === 'iphone-tablet';
  const cardRadius = isTablet ? 'rounded-3xl' : 'rounded-2xl';

  return (
    <div className="space-y-4">
      {/* Top Spiritual Hero Card */}
      <section
        className={`${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-lg p-4 sm:p-6 space-y-4`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-12 h-12 rounded-2xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] shadow-md flex items-center justify-center shrink-0">
              <DeepamRealisticIcon className="w-8 h-8" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug break-words">
                {t('ஆன்மீகம்', 'Aanmegam')}
              </h2>
              <p className="text-xs sm:text-sm text-[#C8BDB2] dark:text-stone-600">
                <span className="font-bold text-[#F8F4EE] dark:text-[#14110E]">
                  {isEn ? panchangam.weekdayEn : panchangam.weekdayTa}
                </span>
                {' · '}
                {isEn
                  ? `${panchangam.tamilMonthEn} ${panchangam.tamilDay} · ${panchangam.pakshamEn} ${panchangam.thithiEn}`
                  : `${panchangam.tamilMonthTa} ${panchangam.tamilDay} · ${panchangam.pakshamTa} ${panchangam.thithiTa}`}
              </p>
            </div>
          </div>

          {/* Section Switcher Tabs */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] overflow-x-auto no-scrollbar shrink-0">
            {(
              [
                { id: 'daily', labelTa: 'இன்றைய வழிபாடு', labelEn: "Today's Pooja" },
                { id: 'mantras', labelTa: 'மந்திரம் & ஜெபம்', labelEn: 'Mantras & Japa' },
                { id: 'temples', labelTa: 'திருத்தலங்கள்', labelEn: 'Temples' },
              ] as const
            ).map((tab) => {
              const active = section === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setSection(tab.id);
                  }}
                  className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-sm'
                      : 'text-[#DCD4CA] dark:text-stone-700 hover:text-white dark:hover:text-stone-950'
                  }`}
                >
                  {isEn ? tab.labelEn : tab.labelTa}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 1: TODAY'S POOJA & DAILY SPIRITUAL THOUGHT */}
      {section === 'daily' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Today's Worship Guide */}
          <section
            className={`lg:col-span-7 ${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md p-4 sm:p-6 space-y-4`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Flame className="w-5 h-5 text-[#FF8C1A]" />
                <h3 className="text-base sm:text-lg font-bold">
                  {t('இன்றைய விரத & பூஜை வழிகாட்டி', "Today's Worship & Deepam Guide")}
                </h3>
              </div>
              <span className="text-xs font-bold text-[#F8F4EE] dark:text-[#14110E]">
                {isEn ? panchangam.weekdayEn : panchangam.weekdayTa}
              </span>
            </div>

            <div className="rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-4 space-y-3">
              <div>
                <p className="text-[11px] font-semibold text-[#B8ABA0] dark:text-stone-500">
                  {t('இன்றைய முக்கிய வழிபாட்டுத் தெய்வம்', 'Presiding Deity for Today')}
                </p>
                <p className="text-base sm:text-lg font-bold text-[#FCD34D] dark:text-[#9A3412] mt-0.5">
                  {isEn ? weekdayGuide.deityEn : weekdayGuide.deityTa}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/10 dark:border-stone-200/80">
                <div>
                  <p className="text-[11px] font-semibold text-[#B8ABA0] dark:text-stone-500">
                    {t('உகந்த மலர் / அர்ச்சனை', 'Auspicious Flowers')}
                  </p>
                  <p className="text-sm font-semibold mt-0.5">
                    {isEn ? weekdayGuide.flowerEn : weekdayGuide.flowerTa}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-[#B8ABA0] dark:text-stone-500">
                    {t('நைவேத்தியம்', 'Sacred Offering (Naivedyam)')}
                  </p>
                  <p className="text-sm font-semibold mt-0.5">
                    {isEn ? weekdayGuide.naivedyamEn : weekdayGuide.naivedyamTa}
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-white/10 dark:border-stone-200/80 space-y-1.5">
                <p className="text-[11px] font-semibold text-[#B8ABA0] dark:text-stone-500 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#FF8C1A]" />
                  <span>
                    {t(
                      `தீபம் ஏற்ற உகந்த நேரம்: காலை ${panchangam.sunrise} · மாலை ${panchangam.sunset}`,
                      `Best Deepam Time: Morning ${panchangam.sunrise} · Evening ${panchangam.sunset}`
                    )}
                  </span>
                </p>
                <p className="text-sm leading-relaxed text-[#E5DDD5] dark:text-stone-700">
                  {isEn ? weekdayGuide.lampTipEn : weekdayGuide.lampTipTa}
                </p>
                <p className="text-xs font-medium text-emerald-300 dark:text-emerald-700">
                  {t('பலன்: ', 'Blessing: ')}
                  {isEn ? weekdayGuide.benefitEn : weekdayGuide.benefitTa}
                </p>
              </div>
            </div>

            {/* Active Festival / Viratham from Today's Panchangam */}
            <div className="rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#FCD34D] dark:text-amber-800">
                  {t('இன்றைய விசேஷம் & திதி வழிபாடு', "Today's Viratham & Thithi Note")}
                </span>
                <span className="text-xs text-[#B8ABA0] dark:text-stone-500">
                  {isEn
                    ? `${panchangam.nakshatramEn} Star`
                    : `${panchangam.nakshatramTa} நட்சத்திரம்`}
                </span>
              </div>
              {panchangam.festivals.length > 0 ? (
                <ul className="space-y-2">
                  {panchangam.festivals.map((fest) => (
                    <li key={fest.id} className="space-y-0.5">
                      <p className="text-sm font-bold text-[#FFF4E8] dark:text-[#6B0F1A]">
                        {isEn ? fest.titleEn : fest.titleTa}
                      </p>
                      <p className="text-xs leading-relaxed text-[#C8BDB2] dark:text-stone-600">
                        {isEn ? fest.descriptionEn : fest.descriptionTa}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs sm:text-sm leading-relaxed text-[#D8CFC6] dark:text-stone-700">
                  {isEn
                    ? `No major fasting observance today. Regular morning and evening lamp lighting during ${panchangam.pakshamEn} ${panchangam.thithiEn} brings steady grace.`
                    : `இன்று சிறப்பு விரதம் இல்லை. ${panchangam.pakshamTa} ${panchangam.thithiTa} தினத்தில் காலை, மாலை நெய் தீபம் ஏற்றி இஷ்ட தெய்வத்தை வழிபடுவது மிக நன்று.`}
                </p>
              )}
            </div>
          </section>

          {/* Daily Spiritual Thought & Thirukkural */}
          <section
            className={`lg:col-span-5 ${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md p-4 sm:p-6 space-y-4`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#FF8C1A]" />
                <h3 className="text-base sm:text-lg font-bold">
                  {t('இன்றைய ஆன்மீக சிந்தனை', "Today's Spiritual Wisdom")}
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    handleSpeak(
                      'daily-quote',
                      isEn
                        ? `${dailyQuote.sourceEn}. ${dailyQuote.meaningEn}`
                        : `${dailyQuote.sourceTa}. ${dailyQuote.verseTa}. விளக்கம்: ${dailyQuote.meaningTa}`
                    )
                  }
                  aria-label={t('குரல் வாசிப்பு', 'Listen to quote')}
                  className="min-h-[38px] min-w-[38px] rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] hover:bg-[#322C26] dark:hover:bg-stone-200 flex items-center justify-center transition-colors cursor-pointer"
                >
                  {speakingId === 'daily-quote' ? (
                    <VolumeX className="w-4 h-4 text-[#FF8C1A]" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-[#FCD34D] dark:text-amber-700" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void handleShareQuote()}
                  aria-label={t('பகிர்', 'Share')}
                  className="min-h-[38px] min-w-[38px] rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] hover:bg-[#322C26] dark:hover:bg-stone-200 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4 text-[#FCD34D] dark:text-amber-700" />
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-[#2B1B12] via-[#241A15] to-[#1D1613] dark:from-amber-50 dark:via-orange-50/70 dark:to-stone-100 p-4 sm:p-5 space-y-3">
              <p className="text-xs font-bold text-[#F59E0B] dark:text-amber-800">
                {isEn ? dailyQuote.sourceEn : dailyQuote.sourceTa}
              </p>
              <p className="text-base sm:text-lg font-bold leading-relaxed whitespace-pre-line text-[#FFF8F0] dark:text-[#5B0F1A]">
                {dailyQuote.verseTa}
              </p>
              <p className="text-xs sm:text-sm leading-relaxed text-[#DCD4CA] dark:text-stone-700 pt-2 border-t border-white/10 dark:border-amber-200/70">
                {isEn ? dailyQuote.meaningEn : dailyQuote.meaningTa}
              </p>
            </div>

            {/* Quick CTA to open Mantras & Japa Counter */}
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setSection('mantras');
              }}
              className="w-full min-h-[46px] px-4 py-3 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white font-bold text-sm shadow-md transition-all active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2"
            >
              <span>
                {t('108 ஜெப மாலை & மந்திரங்கள் திறக்க', 'Open 108 Japa Mala & Sacred Mantras')}
              </span>
            </button>
          </section>
        </div>
      )}

      {/* SECTION 2: SACRED MANTRAS & INTERACTIVE 108 JAPA MALA COUNTER */}
      {section === 'mantras' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Interactive Japa Mala Counter */}
          <section
            className={`lg:col-span-5 ${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md p-4 sm:p-6 space-y-4`}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base sm:text-lg font-bold">
                  {t('ஜெப மாலை எண்ணிக்கை', 'Digital Japa Mala Counter')}
                </h3>
                <p className="text-xs text-[#B8ABA0] dark:text-stone-500">
                  {isEn ? activeMantra.titleEn : activeMantra.titleTa}
                </p>
              </div>
              <button
                type="button"
                onClick={handleJapaReset}
                aria-label={t('மீட்டமை', 'Reset counter')}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] text-xs font-semibold text-[#DCD4CA] dark:text-stone-700 hover:text-white dark:hover:text-stone-950 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t('மீட்டமை', 'Reset')}</span>
              </button>
            </div>

            {/* Target selector */}
            <div className="flex items-center justify-between gap-2 rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-1.5">
              {[9, 21, 54, 108].map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setJapaTarget(count);
                    setJapaCount(0);
                  }}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-mono-tabular font-bold transition-all cursor-pointer ${
                    japaTarget === count
                      ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-sm'
                      : 'text-[#C8BDB2] dark:text-stone-600 hover:text-white dark:hover:text-stone-950'
                  }`}
                >
                  {count}
                </button>
              ))}
            </div>

            {/* Tap Bead Button */}
            <div className="flex flex-col items-center py-2 space-y-3">
              <button
                type="button"
                onClick={handleJapaTap}
                className="relative w-40 h-40 sm:w-44 sm:h-44 rounded-full bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-lg active:scale-95 transition-transform flex flex-col items-center justify-center cursor-pointer select-none"
              >
                <span className="font-mono-tabular text-4xl sm:text-5xl font-extrabold leading-none">
                  {japaCount}
                </span>
                <span className="font-mono-tabular text-xs font-bold opacity-80 mt-1">
                  / {japaTarget}
                </span>
                <span className="text-xs font-bold mt-2">
                  {t('தட்டி ஜெபிக்கவும்', 'Tap to Chant')}
                </span>
              </button>

              {/* Progress bar */}
              <div className="w-full space-y-1.5">
                <div className="h-2.5 w-full rounded-full bg-[#24201C] dark:bg-stone-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-b from-[#F59E0B] to-[#D97706] transition-all duration-200"
                    style={{ width: `${japaPercent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-[#C8BDB2] dark:text-stone-600 font-medium">
                  <span>
                    {t('நிறைவான மாலைகள்:', 'Completed Malas:')}{' '}
                    <strong className="font-mono-tabular text-[#FCD34D] dark:text-amber-700">
                      {completedMalas}
                    </strong>
                  </span>
                  <span className="font-mono-tabular">{japaPercent}%</span>
                </div>
              </div>
            </div>
          </section>

          {/* Sacred Mantras List */}
          <section
            className={`lg:col-span-7 ${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md p-4 sm:p-6 space-y-4`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h3 className="text-base sm:text-lg font-bold">
                {t('புனித மந்திரங்கள் & ஸ்லோகங்கள்', 'Sacred Mantras & Slokas')}
              </h3>
              <span className="text-xs text-[#B8ABA0] dark:text-stone-500">
                {t('ஜெபத்திற்கு ஒன்றைத் தேர்ந்தெடுக்கவும்', 'Select one for Japa chanting')}
              </span>
            </div>

            {/* Category Filter */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {(
                [
                  { id: 'all', ta: 'அனைத்தும்', en: 'All' },
                  { id: 'vinayagar', ta: 'விநாயகர்', en: 'Vinayagar' },
                  { id: 'shiva', ta: 'சிவன்', en: 'Shiva' },
                  { id: 'murugan', ta: 'முருகன்', en: 'Murugan' },
                  { id: 'amman', ta: 'அம்மன்', en: 'Amman' },
                  { id: 'perumal', ta: 'பெருமாள்', en: 'Perumal' },
                  { id: 'navagraha', ta: 'நவக்கிரகம்', en: 'Navagraha' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setMantraFilter(cat.id);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    mantraFilter === cat.id
                      ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-sm'
                      : 'bg-[#24201C] dark:bg-[#F3F1ED] text-[#DCD4CA] dark:text-stone-700'
                  }`}
                >
                  {isEn ? cat.en : cat.ta}
                </button>
              ))}
            </div>

            {/* Mantra Cards */}
            <div className="space-y-3">
              {filteredMantras.map((mantra) => {
                const isSelected = selectedMantraId === mantra.id;
                return (
                  <article
                    key={mantra.id}
                    className={`rounded-2xl p-4 space-y-2.5 transition-all ${
                      isSelected
                        ? 'bg-[#2B2219] dark:bg-amber-50/90 shadow-md'
                        : 'bg-[#24201C] dark:bg-[#F3F1ED]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-[#F59E0B] dark:text-amber-800">
                          {isEn ? mantra.categoryLabelEn : mantra.categoryLabelTa} ·{' '}
                          {isEn ? mantra.bestTimeEn : mantra.bestTimeTa}
                        </p>
                        <h4 className="text-sm sm:text-base font-bold mt-0.5">
                          {isEn ? mantra.titleEn : mantra.titleTa}
                        </h4>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            handleSpeak(
                              mantra.id,
                              isEn
                                ? `${mantra.titleEn}. ${mantra.chantEn}. ${mantra.meaningEn}`
                                : `${mantra.titleTa}. ${mantra.chantTa}`
                            )
                          }
                          aria-label={t('மந்திரம் கேள்', 'Listen to mantra')}
                          className="min-h-[36px] min-w-[36px] rounded-lg bg-black/25 dark:bg-white flex items-center justify-center cursor-pointer"
                        >
                          {speakingId === mantra.id ? (
                            <VolumeX className="w-4 h-4 text-[#FF8C1A]" />
                          ) : (
                            <Volume2 className="w-4 h-4 text-[#FCD34D] dark:text-amber-700" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic('light');
                            setSelectedMantraId(mantra.id);
                            setJapaTarget(mantra.recommendedCount);
                            setJapaCount(0);
                          }}
                          className={`min-h-[36px] px-2.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                            isSelected
                              ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white'
                              : 'bg-black/25 dark:bg-white text-[#FCD34D] dark:text-amber-800'
                          }`}
                        >
                          {isSelected
                            ? t('தேர்வில்', 'Active')
                            : t(`ஜெபி (${mantra.recommendedCount})`, `Chant (${mantra.recommendedCount})`)}
                        </button>
                      </div>
                    </div>

                    <p className="text-sm font-semibold leading-relaxed whitespace-pre-line text-[#FFF4E8] dark:text-[#6B0F1A]">
                      {isEn ? mantra.chantEn : mantra.chantTa}
                    </p>
                    <p className="text-xs leading-relaxed text-[#C8BDB2] dark:text-stone-600">
                      {isEn ? mantra.meaningEn : mantra.meaningTa}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* SECTION 3: SACRED TAMIL TEMPLES DIRECTORY */}
      {section === 'temples' && (
        <section
          className={`${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md p-4 sm:p-6 space-y-4`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-base sm:text-lg font-bold">
                {t('தமிழக புனிதத் திருத்தலங்கள்', 'Sacred Temples of Tamil Nadu')}
              </h3>
              <p className="text-xs text-[#B8ABA0] dark:text-stone-500">
                {t(
                  'அறுபடை வீடு, பஞ்ச பூத தலங்கள், நவக்கிரக மற்றும் திவ்ய தேச ஆலயங்கள்',
                  'Arupadaiveedu, Pancha Bhoota, Navagraha, and Divya Desam shrines'
                )}
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#B8ABA0] dark:text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={templeQuery}
                onChange={(e) => setTempleQuery(e.target.value)}
                placeholder={t('கோயில் அல்லது ஊர் தேடுக...', 'Search temple or city...')}
                className="w-full min-h-[42px] pl-9 pr-3 rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] text-sm text-[#F8F4EE] dark:text-[#14110E] placeholder:text-[#9D9085] dark:placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#FF8C1A]"
              />
            </div>
          </div>

          {/* Group Filters */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {(
              [
                { id: 'all', ta: 'அனைத்து தலங்கள்', en: 'All Shrines' },
                { id: 'arupadaiveedu', ta: 'அறுபடை வீடு', en: 'Arupadaiveedu' },
                { id: 'panchabhoota', ta: 'பஞ்ச பூத தலம்', en: 'Pancha Bhoota' },
                { id: 'navagraha', ta: 'நவக்கிரக தலம்', en: 'Navagraha' },
                { id: 'shakti_vishnu', ta: 'சக்தி & விஷ்ணு', en: 'Shakti & Vishnu' },
              ] as const
            ).map((grp) => (
              <button
                key={grp.id}
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setTempleFilter(grp.id);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  templeFilter === grp.id
                    ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-sm'
                    : 'bg-[#24201C] dark:bg-[#F3F1ED] text-[#DCD4CA] dark:text-stone-700'
                }`}
              >
                {isEn ? grp.en : grp.ta}
              </button>
            ))}
          </div>

          {/* Temples Grid */}
          {filteredTemples.length === 0 ? (
            <div className="rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-6 text-center text-sm text-[#B8ABA0] dark:text-stone-600">
              {t('பொருந்தும் திருத்தலம் கிடைக்கவில்லை.', 'No matching sacred temple found.')}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredTemples.map((temple) => (
                <article
                  key={temple.id}
                  className="rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-4 space-y-2 transition-shadow hover:shadow-md"
                >
                  <p className="text-[11px] font-bold text-[#F59E0B] dark:text-amber-800">
                    {isEn ? temple.groupLabelEn : temple.groupLabelTa}
                  </p>
                  <h4 className="text-sm sm:text-base font-bold leading-snug">
                    {isEn ? temple.nameEn : temple.nameTa}
                  </h4>
                  <p className="text-xs font-semibold text-[#E5DDD5] dark:text-stone-700">
                    {t('மூலவர்: ', 'Deity: ')}
                    {isEn ? temple.deityEn : temple.deityTa}
                  </p>
                  <p className="text-xs leading-relaxed text-[#C8BDB2] dark:text-stone-600">
                    {isEn ? temple.specialtyEn : temple.specialtyTa}
                  </p>
                  <div className="pt-2 border-t border-white/10 dark:border-stone-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#B8ABA0] dark:text-stone-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#FF8C1A] shrink-0" />
                      <span>{isEn ? temple.locationEn : temple.locationTa}</span>
                    </span>
                    <span className="font-semibold text-[#FCD34D] dark:text-amber-800">
                      {isEn ? temple.bestDayEn : temple.bestDayTa}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
