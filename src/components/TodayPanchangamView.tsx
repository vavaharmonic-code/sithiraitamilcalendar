import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bell,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Compass,
  Plus,
  Search,
  Share2,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useShareImage } from '../contexts/ShareImageContext';
import {
  formatIsoDate,
  getActiveTimingStatus,
  getDailyRasiPredictions,
  getLunarPhaseInfo,
  RASI_LIST,
} from '../data/tamilAstrologyData';
import type { PanchangamDay, ScheduledPlan } from '../types/calendar';
import { triggerHaptic } from '../utils/haptics';
import { downloadPanchangamPdf } from '../utils/pdfExport';
import { formatPanchangamShareText } from '../utils/share';
import {
  buildPanchangamVoiceBriefing,
  isTamilSpeechSupported,
  speakTamilText,
  stopTamilSpeech,
} from '../utils/tamilSpeech';
import { LunarPhaseVisual } from './LunarPhaseVisual';
import { PanchangamTimelineBar } from './PanchangamTimelineBar';
import type { SmartToolTab } from './SmartPanchangamToolsModal';
import {
  AlarmRealisticIcon,
  AlertRealisticIcon,
  BellRealisticIcon,
  CalendarRealisticIcon,
  ClockRealisticIcon,
  LampRealisticIcon,
  PdfRealisticIcon,
  SunriseRealisticIcon,
  SunsetRealisticIcon,
} from './RealisticIcons';

interface TodayPanchangamViewProps {
  panchangam: PanchangamDay;
  liveTime: Date;
  liveTimeLabel: string;
  userRasiId: string;
  deviceView?: 'android-phone' | 'iphone-tablet' | 'desktop';
  todaysSchedules?: ScheduledPlan[];
  selectedDateSchedules?: ScheduledPlan[];
  activeAlarmPlan?: ScheduledPlan | null;
  onDismissAlarm?: () => void;
  onOpenScheduleModal?: (isoDate: string, startInForm?: boolean) => void;
  onDeletePlan?: (planId: string) => void;
  onToggleAlarm?: (planId: string) => void;
  onShiftDate: (deltaDays: number) => void;
  onJumpToday: () => void;
  onOpenModal: () => void;
  onSnooze: () => void;
  onOpenRasiTab: () => void;
  onOpenProfileTab: () => void;
  onOpenSmartTool?: (tab: SmartToolTab) => void;
  onToast?: (msg: string) => void;
}

export const TodayPanchangamView: React.FC<TodayPanchangamViewProps> = ({
  panchangam,
  liveTime,
  liveTimeLabel,
  userRasiId,
  deviceView = 'desktop',
  todaysSchedules = [],
  selectedDateSchedules = [],
  activeAlarmPlan = null,
  onDismissAlarm,
  onOpenScheduleModal,
  onDeletePlan,
  onToggleAlarm,
  onShiftDate,
  onJumpToday,
  onOpenModal,
  onSnooze,
  onOpenRasiTab,
  onOpenProfileTab,
  onOpenSmartTool,
  onToast,
}) => {
  const { lang, isEn, t } = useLanguage();
  const { openShareImage } = useShareImage();
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    stopTamilSpeech();
    setIsSpeaking(false);
    return () => {
      stopTamilSpeech();
    };
  }, [panchangam.isoDate, lang]);

  const handleToggleVoice = () => {
    triggerHaptic('light');
    if (isSpeaking) {
      stopTamilSpeech();
      setIsSpeaking(false);
      return;
    }
    if (!isTamilSpeechSupported()) {
      onToast?.(
        t(
          'இந்த உலாவியில் குரல் வாசிப்பு ஆதரவு இல்லை',
          'Voice briefing is not supported in this browser'
        )
      );
      return;
    }
    const ok = speakTamilText(
      buildPanchangamVoiceBriefing(panchangam, lang),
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
        t(
          'இன்றைய பஞ்சாங்கம் குரல் வாசிப்பு தொடங்கியது',
          "Started today's Panchangam voice briefing"
        )
      );
    }
  };

  const todayIso = formatIsoDate(liveTime);
  const isViewingToday = panchangam.isoDate === todayIso;
  const activeTiming = getActiveTimingStatus(panchangam, liveTime);
  const lunarPhase = useMemo(() => getLunarPhaseInfo(panchangam), [panchangam]);
  const predictions = getDailyRasiPredictions(panchangam);
  const userRasi = RASI_LIST.find((r) => r.id === userRasiId) ?? RASI_LIST[0];
  const userPrediction = predictions.find((p) => p.rasi.id === userRasi.id) ?? predictions[0];

  const rows: {
    keyLabel: string;
    highlight?: boolean;
    values: string[];
  }[] = isEn
    ? [
        {
          keyLabel: 'Nalla Neram',
          highlight: true,
          values: panchangam.nallaNeram.map((s) => s.labelEn),
        },
        {
          keyLabel: 'Gowri Nalla Neram',
          highlight: true,
          values: panchangam.gowriNallaNeram.map((s) => s.labelEn),
        },
        {
          keyLabel: 'Rahu Kalam',
          values: [panchangam.rahuKalam.labelEn],
        },
        {
          keyLabel: 'Yamagandam',
          values: [panchangam.yamagandam.labelEn],
        },
        {
          keyLabel: 'Kuligai',
          values: [panchangam.kuligai.labelEn],
        },
        {
          keyLabel: 'Soolam',
          values: [panchangam.soolamEn],
        },
        {
          keyLabel: 'Pariharam',
          values: [panchangam.pariharamEn],
        },
        {
          keyLabel: 'Chandrashtamam',
          values: [panchangam.chandrashtamamEn],
        },
        {
          keyLabel: 'Day Type (Naal)',
          values: [panchangam.naalEn],
        },
        {
          keyLabel: 'Lagnam',
          values: [panchangam.lagnamEn],
        },
        {
          keyLabel: 'Thithi',
          values: [`${panchangam.pakshamEn} ${panchangam.thithiEn}`],
        },
        {
          keyLabel: 'Nakshatram',
          values: [panchangam.nakshatramEn],
        },
        {
          keyLabel: 'Yogam & Karanam',
          values: [`${panchangam.yogamEn} · ${panchangam.karanamEn}`],
        },
      ]
    : [
        {
          keyLabel: 'நல்ல நேரம்',
          highlight: true,
          values: panchangam.nallaNeram.map((s) => s.labelTa),
        },
        {
          keyLabel: 'கௌரி நல்ல நேரம்',
          highlight: true,
          values: panchangam.gowriNallaNeram.map((s) => s.labelTa),
        },
        {
          keyLabel: 'இராகு காலம்',
          values: [panchangam.rahuKalam.labelTa],
        },
        {
          keyLabel: 'எமகண்டம்',
          values: [panchangam.yamagandam.labelTa],
        },
        {
          keyLabel: 'குளிகை',
          values: [panchangam.kuligai.labelTa],
        },
        {
          keyLabel: 'சூலம்',
          values: [panchangam.soolamTa],
        },
        {
          keyLabel: 'பரிகாரம்',
          values: [panchangam.pariharamTa],
        },
        {
          keyLabel: 'சந்திராஷ்டமம்',
          values: [panchangam.chandrashtamamTa],
        },
        {
          keyLabel: 'நாள்',
          values: [panchangam.naalTa],
        },
        {
          keyLabel: 'லக்னம்',
          values: [panchangam.lagnamTa],
        },
        {
          keyLabel: 'திதி',
          values: [`${panchangam.pakshamTa} ${panchangam.thithiTa}`],
        },
        {
          keyLabel: 'நட்சத்திரம்',
          values: [panchangam.nakshatramTa],
        },
        {
          keyLabel: 'யோகம் & கரணம்',
          values: [`${panchangam.yogamTa} · ${panchangam.karanamTa}`],
        },
      ];

  const statusTone =
    activeTiming.statusType === 'nalla' || activeTiming.statusType === 'gowri'
      ? {
          box: 'bg-emerald-950/60 text-emerald-200 dark:bg-emerald-50 dark:text-emerald-900',
          iconWrap: 'bg-emerald-500/20 text-emerald-300 dark:bg-emerald-100 dark:text-emerald-700',
        }
      : activeTiming.statusType === 'rahu' || activeTiming.statusType === 'yama'
      ? {
          box: 'bg-rose-950/60 text-rose-200 dark:bg-rose-50 dark:text-rose-900',
          iconWrap: 'bg-rose-500/20 text-rose-300 dark:bg-rose-100 dark:text-rose-700',
        }
      : {
          box: 'bg-amber-950/50 text-amber-200 dark:bg-amber-50 dark:text-amber-900',
          iconWrap: 'bg-amber-500/20 text-[#F59E0B] dark:bg-amber-100 dark:text-amber-700',
        };

  const isAndroidPhone = deviceView === 'android-phone';
  const isTablet = deviceView === 'iphone-tablet';
  const cardRadius = isTablet ? 'rounded-3xl' : 'rounded-2xl';
  const mainGridClass = isAndroidPhone
    ? 'grid grid-cols-1 gap-5 items-start'
    : 'grid grid-cols-1 xl:grid-cols-12 gap-6 items-start';
  const leftColSpan = isAndroidPhone ? '' : 'xl:col-span-7';
  const rightColSpan = isAndroidPhone ? '' : 'xl:col-span-5';
  const stripGridClass = isAndroidPhone
    ? 'grid grid-cols-1 gap-3'
    : 'grid grid-cols-1 lg:grid-cols-3 gap-4';

  return (
    <div className="space-y-6">
      {/* Live Alarm Ringing Banner */}
      {activeAlarmPlan && (
        <motion.section
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`${cardRadius} bg-gradient-to-r from-[#6B0F1A] to-[#8C1D2B] text-white shadow-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3`}
        >
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-11 h-11 rounded-full bg-amber-400/25 flex items-center justify-center shrink-0 animate-bounce">
              <AlarmRealisticIcon className="w-6 h-6" />
            </span>
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wide text-[#FCD34D]">
                {t('அலாரம் நினைவூட்டல்', 'Alarm Reminder')} · {activeAlarmPlan.alarmTime}
              </div>
              <h2 className="text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug text-white break-words">
                {activeAlarmPlan.title}
              </h2>
              {activeAlarmPlan.notes && (
                <p className="text-xs text-rose-100 mt-0.5 break-words">{activeAlarmPlan.notes}</p>
              )}
            </div>
          </div>

          {onDismissAlarm && (
            <button
              type="button"
              onClick={onDismissAlarm}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white text-xs sm:text-sm font-bold shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('அலாரம் நிறுத்து', 'Stop Alarm')}
            </button>
          )}
        </motion.section>
      )}

      {/* Hero Summary Band */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className={`${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md transition-all duration-200 hover:shadow-xl ${isAndroidPhone ? 'p-3.5' : 'p-4 sm:p-7'}`}
      >
        <div className={`flex flex-col ${isAndroidPhone ? 'gap-4' : 'lg:flex-row lg:items-center lg:justify-between gap-6'}`}>
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#B8ABA0] dark:text-stone-600">
              <span>{isEn ? panchangam.tamilYearEn : panchangam.tamilYearTa}</span>
              <span aria-hidden="true">·</span>
              <span>
                {isEn ? panchangam.tamilMonthEn : panchangam.tamilMonthTa} {panchangam.tamilDay}
              </span>
              {!isAndroidPhone && (
                <>
                  <span aria-hidden="true" className="hidden sm:inline">
                    ·
                  </span>
                  <span className="hidden sm:inline font-bold text-[#F8F4EE] dark:text-[#14110E]">
                    {isEn ? panchangam.weekdayEn : panchangam.weekdayTa}
                  </span>
                </>
              )}
              {panchangam.tamilDay === 1 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#F59E0B] dark:text-amber-700">
                    {t('★ தமிழ் மாதப் பிறப்பு', '★ Tamil Month Begins')}
                  </span>
                </>
              )}
              {panchangam.isAuspiciousMuhurtham && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#F59E0B] dark:text-amber-700">
                    {t('சுப முகூர்த்த தினம்', 'Subha Muhurtham Day')}
                  </span>
                </>
              )}
            </div>

            <h1 className="text-lg min-[380px]:text-xl sm:text-4xl font-bold tracking-tight text-[#F8F4EE] dark:text-[#14110E]">
              <span className="whitespace-nowrap">
                {isEn ? panchangam.gregorianLabelEn : panchangam.gregorianLabelTa}
              </span>
              <span className="block sm:inline sm:ml-3 text-base sm:text-2xl font-semibold text-[#F59E0B] dark:text-amber-700 whitespace-nowrap">
                {isEn ? panchangam.tamilMonthEn : panchangam.tamilMonthTa} {panchangam.tamilDay}
              </span>
            </h1>

            {/* Mobile devices: bold weekday directly underneath the month */}
            <div
              className={`${
                isAndroidPhone ? 'block' : 'block sm:hidden'
              } text-sm font-bold text-[#F8F4EE] dark:text-[#14110E]`}
            >
              {isEn ? panchangam.weekdayEn : panchangam.weekdayTa}
            </div>

            {/* Important Visesangal (Festivals / Vrathams) always shown underneath the dates in இன்று */}
            {panchangam.festivals.length > 0 && (
              <div className="pt-1">
                <div className="rounded-xl bg-amber-950/50 text-amber-200 dark:bg-amber-50 dark:text-amber-900 shadow-sm p-3 space-y-1.5">
                  {panchangam.festivals.map((fest) => (
                    <div key={fest.id}>
                      <div className="text-xs sm:text-sm font-bold text-[#F59E0B] dark:text-amber-800">
                        {isEn ? fest.titleEn : fest.titleTa}
                      </div>
                      <div className="text-xs leading-relaxed text-[#DCD4CA] dark:text-stone-700 mt-0.5 break-words">
                        {isEn ? fest.descriptionEn : fest.descriptionTa}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Date Controls & Live Clock */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div className="flex items-center rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] shadow-sm px-3 py-1.5 sm:py-2 gap-2 font-mono-tabular text-xs sm:text-sm font-semibold text-[#F59E0B] dark:text-amber-700 whitespace-nowrap shrink-0">
              <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0">
                <ClockRealisticIcon className="w-5 h-5 sm:w-6 sm:h-6" />
              </span>
              <span className="whitespace-nowrap">{liveTimeLabel}</span>
            </div>

            {onOpenScheduleModal && !isViewingToday && (
              <button
                type="button"
                onClick={() =>
                  onOpenScheduleModal(panchangam.isoDate, selectedDateSchedules.length === 0)
                }
                className="min-h-[44px] sm:min-h-[48px] px-3 sm:px-4 rounded-xl bg-[#6B0F1A] hover:bg-[#821625] text-[#FCD34D] shadow-sm inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <AlarmRealisticIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                <span>{t('திட்டமிடு', 'Schedule')}</span>
              </button>
            )}

            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => onShiftDate(-1)}
                className="min-h-[44px] min-w-[44px] sm:min-h-[48px] sm:min-w-[48px] flex items-center justify-center rounded-full bg-[#24201C] text-stone-200 hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:text-stone-700 dark:hover:bg-stone-200 shadow-sm transition-all cursor-pointer"
                aria-label={t('முந்தைய நாள்', 'Previous day')}
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={onJumpToday}
                className="min-h-[44px] sm:min-h-[48px] px-3.5 sm:px-4 rounded-full bg-[#24201C] text-stone-100 hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:text-[#14110E] dark:hover:bg-stone-200 shadow-sm text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t('இன்று', 'Today')}
              </button>
              <button
                type="button"
                onClick={() => onShiftDate(1)}
                className="min-h-[44px] min-w-[44px] sm:min-h-[48px] sm:min-w-[48px] flex items-center justify-center rounded-full bg-[#24201C] text-stone-200 hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:text-stone-700 dark:hover:bg-stone-200 shadow-sm transition-all cursor-pointer"
                aria-label={t('அடுத்த நாள்', 'Next day')}
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Active Window + Sunrise/Sunset Strip */}
        <div className={`mt-5 pt-4 sm:mt-6 sm:pt-5 border-t border-white/12 dark:border-stone-200 ${stripGridClass}`}>
          <div className={`rounded-xl shadow-sm px-3.5 py-3 flex items-center justify-between gap-2.5 min-w-0 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${statusTone.box}`}>
            <div className="min-w-0">
              <div className="text-[12.5px] sm:text-xs font-medium opacity-90 break-words">
                {isEn ? activeTiming.labelEn : activeTiming.labelTa}
              </div>
              <div className="text-[12.5px] min-[380px]:text-[13.5px] sm:text-sm font-bold font-mono-tabular mt-0.5 whitespace-nowrap">
                {isEn ? activeTiming.windowLabelEn : activeTiming.windowLabel}
              </div>
              {isViewingToday && (isEn ? activeTiming.countdownEn : activeTiming.countdownTa) && (
                <div className="text-[11px] font-medium opacity-85 mt-0.5">
                  {isEn ? activeTiming.countdownEn : activeTiming.countdownTa}
                </div>
              )}
            </div>
            <span className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center shrink-0 ${statusTone.iconWrap}`}>
              <BellRealisticIcon className="w-5 h-5 sm:w-6 sm:h-6" />
            </span>
          </div>

          <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] shadow-sm px-3 sm:px-3.5 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 min-w-0 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-8 h-8 sm:w-11 sm:h-11 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0">
                <SunriseRealisticIcon className="w-4 h-4 sm:w-6 sm:h-6" />
              </span>
              <div className="min-w-0">
                <div className="text-[12px] min-[390px]:text-[13px] sm:text-xs text-[#B8ABA0] dark:text-stone-600 whitespace-nowrap">
                  {t('சூரிய உதயம்', 'Sunrise')}
                </div>
                <div className="text-[12px] min-[390px]:text-[13px] sm:text-sm font-semibold font-mono-tabular text-[#F8F4EE] dark:text-[#14110E] whitespace-nowrap">
                  {panchangam.sunrise}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-8 h-8 sm:w-11 sm:h-11 rounded-full bg-orange-500/20 dark:bg-orange-100 flex items-center justify-center shrink-0">
                <SunsetRealisticIcon className="w-4 h-4 sm:w-6 sm:h-6" />
              </span>
              <div className="min-w-0">
                <div className="text-[12px] min-[390px]:text-[13px] sm:text-xs text-[#B8ABA0] dark:text-stone-600 whitespace-nowrap">
                  {t('அஸ்தமனம்', 'Sunset')}
                </div>
                <div className="text-[12px] min-[390px]:text-[13px] sm:text-sm font-semibold font-mono-tabular text-[#F8F4EE] dark:text-[#14110E] whitespace-nowrap">
                  {panchangam.sunset}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] shadow-sm px-3.5 py-3 flex items-center justify-between gap-2.5 min-w-0 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
            <div className="min-w-0">
              <div className="text-[12.5px] sm:text-xs text-[#B8ABA0] dark:text-stone-600 break-words">
                {t('திதி & நட்சத்திரம்', 'Thithi & Star')} ·{' '}
                <span className="font-mono-tabular text-[#F59E0B] dark:text-amber-700 font-semibold">
                  {lunarPhase.illuminationPercent}% {t('ஒளி', 'Lit')}
                </span>
              </div>
              <div className="text-[13px] sm:text-sm font-semibold text-[#F8F4EE] dark:text-[#14110E] mt-0.5 break-words">
                {isEn
                  ? `${panchangam.thithiEn} · ${panchangam.nakshatramEn}`
                  : `${panchangam.thithiTa} · ${panchangam.nakshatramTa}`}
              </div>
            </div>
            <LunarPhaseVisual lunar={lunarPhase} className="w-10 h-10 sm:w-11 sm:h-11 shrink-0" />
          </div>
        </div>

        {/* Interactive Day-Arc Panchangam Timeline */}
        <PanchangamTimelineBar
          panchangam={panchangam}
          liveTime={liveTime}
          isViewingToday={isViewingToday}
        />
      </motion.section>

      {/* Auto-Displayed Scheduled Plans on Home Screen (Today & Selected Date) */}
      {(todaysSchedules.length > 0 || (!isViewingToday && selectedDateSchedules.length > 0)) && (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.04, ease: 'easeOut' }}
          className={`${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md p-4 sm:p-6 space-y-4 transition-all duration-200 hover:shadow-xl`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0">
                <CalendarRealisticIcon className="w-6 h-6" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug break-words text-[#F59E0B] dark:text-amber-700">
                  {todaysSchedules.length > 0
                    ? t('இன்றைய திட்டமிட்ட நிகழ்வுகள் (Home Screen)', "Today's Scheduled Events")
                    : `${isEn ? panchangam.gregorianLabelEn : panchangam.gregorianLabelTa} · ${t('திட்டமிட்ட நிகழ்வுகள்', 'Scheduled Events')}`}
                </h2>
                <p className="text-xs text-[#B8ABA0] dark:text-stone-600">
                  {t(
                    'குறிப்பிட்ட தேதி வந்தவுடன் முகப்புத் திரையில் தானாகக் காண்பிக்கப்படும்',
                    'Automatically displayed on your home screen on the scheduled date'
                  )}
                </p>
              </div>
            </div>

            {onOpenScheduleModal && (
              <button
                type="button"
                onClick={() => onOpenScheduleModal(panchangam.isoDate, true)}
                className="min-h-[40px] px-3.5 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white shadow-sm text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{t('புதிய திட்டம்', 'New Plan')}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(todaysSchedules.length > 0 ? todaysSchedules : selectedDateSchedules).map((plan) => (
              <div
                key={plan.id}
                className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] shadow-sm p-3.5 sm:p-4 flex items-start justify-between gap-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="text-sm sm:text-base font-bold text-[#F8F4EE] dark:text-[#14110E] break-words">
                    {plan.title}
                  </div>
                  {plan.notes && (
                    <p className="text-xs leading-relaxed text-[#DCD4CA] dark:text-stone-700 break-words">
                      {plan.notes}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    {onToggleAlarm && (
                      <button
                        type="button"
                        onClick={() => onToggleAlarm(plan.id)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold font-mono-tabular shadow-sm cursor-pointer ${
                          plan.alarmEnabled
                            ? 'bg-[#6B0F1A] text-[#FCD34D]'
                            : 'bg-[#171411] text-stone-400 dark:bg-white dark:text-stone-500'
                        }`}
                      >
                        <Bell className="w-3.5 h-3.5" />
                        <span>
                          {plan.alarmEnabled
                            ? `${t('அலாரம்', 'Alarm')}: ${plan.alarmTime}`
                            : t('அலாரம் அணைப்பு', 'Alarm Off')}
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                {onDeletePlan && (
                  <button
                    type="button"
                    onClick={() => onDeletePlan(plan.id)}
                    aria-label={t('திட்டத்தை நீக்கு', 'Delete plan')}
                    className="w-9 h-9 rounded-full bg-[#171411] dark:bg-white text-stone-300 hover:text-rose-400 dark:text-stone-600 dark:hover:text-rose-600 shadow-sm flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </motion.section>
      )}

      {/* Main 2-Column Balanced Grid */}
      <div className={mainGridClass}>
        {/* Daily Panchangam Table */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.06, ease: 'easeOut' }}
          className={`${leftColSpan} ${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md overflow-hidden transition-all duration-200 hover:shadow-xl`}
        >
          <div className="px-5 py-4 border-b border-white/12 dark:border-stone-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug break-words text-[#F59E0B] dark:text-amber-700">
                {t('இன்றைய தினம் · பஞ்சாங்க விவரங்கள்', "Today's Panchangam Details")}
              </h2>
              <p className="text-xs text-[#B8ABA0] dark:text-stone-600 mt-0.5">
                {t(
                  'நல்ல நேரம், இராகு காலம் மற்றும் சந்திராஷ்டமம்',
                  'Nalla Neram, Rahu Kalam & Chandrashtamam'
                )}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleToggleVoice}
                aria-label={
                  isSpeaking
                    ? t('குரல் வாசிப்பை நிறுத்து', 'Stop voice briefing')
                    : t('பஞ்சாங்கம் குரல் வாசிப்பு', 'Play Panchangam voice briefing')
                }
                title={isSpeaking ? t('நிறுத்து', 'Stop') : t('குரல் வாசிப்பு', 'Voice Briefing')}
                className={`min-h-[44px] min-w-[44px] rounded-full shadow-sm flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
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
                    kind: 'panchangam',
                    title: isEn
                      ? `${panchangam.gregorianLabelEn} · Panchangam`
                      : `${panchangam.gregorianLabelTa} · பஞ்சாங்கம்`,
                    filenameBase: `panchangam-${panchangam.isoDate}`,
                    fallbackText: formatPanchangamShareText(panchangam, lang),
                    panchangam,
                  });
                }}
                aria-label={t('பஞ்சாங்கம் பகிர் (PNG)', 'Share Panchangam as PNG')}
                title={t('PNG படமாகப் பகிர்', 'Share as PNG')}
                className="min-h-[44px] min-w-[44px] rounded-full bg-[#24201C] text-[#F59E0B] hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:text-amber-700 dark:hover:bg-stone-200 shadow-sm flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenModal}
                className="min-h-[44px] sm:min-h-[48px] px-4 py-2 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t('முழு விவரம்', 'Full Details')}
              </button>
            </div>
          </div>

          <div className="px-4 sm:px-5 py-2">
            <dl className="divide-y divide-white/12 dark:divide-stone-200">
              {rows.map((row) => (
                <div
                  key={row.keyLabel}
                  className={`py-3 grid ${
                    isAndroidPhone
                      ? 'grid-cols-[minmax(108px,37%)_1fr]'
                      : 'grid-cols-[minmax(108px,37%)_1fr] sm:grid-cols-[190px_1fr]'
                  } gap-2 sm:gap-3 items-start`}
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

          <div className="px-4 sm:px-5 py-4 border-t border-white/12 bg-[#1A1612] dark:border-stone-200 dark:bg-[#F3F1ED] flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onSnooze}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[48px] px-3 sm:px-4 py-2 rounded-xl bg-[#24201C] text-[#F59E0B] hover:bg-amber-500/15 dark:bg-white dark:text-amber-800 dark:hover:bg-amber-50 shadow-sm text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0">
                <AlarmRealisticIcon className="w-5 h-5" />
              </span>
              <span>{t('Snooze (5 நிமி)', 'Snooze (5 min)')}</span>
            </button>

            <button
              type="button"
              onClick={() => void downloadPanchangamPdf(panchangam, userPrediction, lang)}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[48px] px-3 sm:px-4 py-2 rounded-xl bg-[#24201C] text-stone-100 hover:bg-[#312B26] dark:bg-white dark:text-[#14110E] dark:hover:bg-stone-50 shadow-sm text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-rose-500/20 dark:bg-rose-100 flex items-center justify-center shrink-0">
                <PdfRealisticIcon className="w-5 h-5" />
              </span>
              <span>{t('பஞ்சாங்கம் PDF பதிவிறக்கு', 'Download Panchangam PDF')}</span>
            </button>
          </div>
        </motion.section>

        {/* Right Column: Personalized Rasi Spotlight & Today's Festivals */}
        <div className={`${rightColSpan} space-y-6`}>
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.12, ease: 'easeOut' }}
            className={`${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-[#B8ABA0] dark:text-stone-600">
                  {t('உங்கள் தினசரி ராசி பலன்', 'Your Daily Horoscope')}
                </div>
                <h2 className="mt-1.5 text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug text-[#F8F4EE] dark:text-[#14110E] flex items-center gap-3">
                  <span className="w-11 h-11 rounded-full bg-amber-500/20 text-[#F59E0B] dark:bg-amber-100 dark:text-amber-700 flex items-center justify-center text-2xl">
                    {userRasi.symbol}
                  </span>
                  <span>{isEn ? userRasi.nameEn : userRasi.nameTa}</span>
                </h2>
              </div>
              <button
                type="button"
                onClick={onOpenProfileTab}
                className="min-h-[44px] px-3 text-xs font-semibold text-[#F59E0B] dark:text-amber-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t('மாற்று', 'Change')}
              </button>
            </div>

            {userPrediction.isChandrashtamam && (
              <div className="mt-4 rounded-xl bg-rose-950/60 text-rose-200 dark:bg-rose-50 dark:text-rose-900 shadow-sm p-3.5 flex items-start gap-2.5 text-xs">
                <span className="w-9 h-9 rounded-full bg-rose-500/20 dark:bg-rose-100 flex items-center justify-center shrink-0">
                  <AlertRealisticIcon className="w-5 h-5" />
                </span>
                <div>
                  <span className="font-bold">
                    {t('சந்திராஷ்டம எச்சரிக்கை:', 'Chandrashtamam Alert:')}
                  </span>{' '}
                  {t(
                    'இன்று உங்கள் ராசிக்கு சந்திராஷ்டமம். முக்கிய பணிகளில் நிதானம் அவசியம்.',
                    'Today is Chandrashtamam for your Rasi. Stay calm and avoid major risks.'
                  )}
                </div>
              </div>
            )}

            <p className="mt-4 text-sm leading-relaxed text-[#DCD4CA] dark:text-stone-700">
              {isEn ? userPrediction.overallEn : userPrediction.overallTa}
            </p>

            <div className="mt-4 pt-4 border-t border-white/12 dark:border-stone-200 grid grid-cols-3 gap-3 text-xs">
              <div>
                <div className="text-[#B8ABA0] dark:text-stone-600">
                  {t('அதிர்ஷ்ட நிறம்', 'Lucky Color')}
                </div>
                <div className="font-semibold text-[#F8F4EE] dark:text-[#14110E] mt-0.5">
                  {isEn ? userPrediction.luckyColorEn : userPrediction.luckyColorTa}
                </div>
              </div>
              <div>
                <div className="text-[#B8ABA0] dark:text-stone-600">
                  {t('அதிர்ஷ்ட எண்', 'Lucky Number')}
                </div>
                <div className="font-semibold font-mono-tabular text-[#F59E0B] dark:text-amber-700 mt-0.5">
                  {userPrediction.luckyNumber}
                </div>
              </div>
              <div>
                <div className="text-[#B8ABA0] dark:text-stone-600">
                  {t('அதிர்ஷ்ட திசை', 'Lucky Direction')}
                </div>
                <div className="font-semibold text-[#F8F4EE] dark:text-[#14110E] mt-0.5">
                  {isEn ? userPrediction.luckyDirectionEn : userPrediction.luckyDirectionTa}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenRasiTab}
              className="mt-4 w-full min-h-[44px] rounded-xl bg-[#24201C] text-[#F8F4EE] hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:text-[#14110E] dark:hover:bg-stone-200 shadow-sm text-sm font-semibold transition-all cursor-pointer"
            >
              {t('12 ராசி பலன்கள் காண்க', 'View All 12 Horoscopes')}
            </button>
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.16, ease: 'easeOut' }}
            className={`${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl`}
          >
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0">
                <LampRealisticIcon className="w-6 h-6" />
              </span>
              <h3 className="text-base font-bold text-[#F8F4EE] dark:text-[#14110E]">
                {t('இன்றைய விசேஷங்கள்', "Today's Special Observances")}
              </h3>
            </div>

            {panchangam.festivals.length > 0 ? (
              <ul className="mt-4 divide-y divide-white/12 dark:divide-stone-200">
                {panchangam.festivals.map((fest) => (
                  <li key={fest.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="text-sm font-bold text-[#F59E0B] dark:text-amber-700">
                      {isEn ? fest.titleEn : fest.titleTa}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#DCD4CA] dark:text-stone-700">
                      {isEn ? fest.descriptionEn : fest.descriptionTa}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-[#B8ABA0] dark:text-stone-600">
                {isEn
                  ? `No special festival or fasting observance today. Regular ${panchangam.pakshamEn} ${panchangam.thithiEn} prayers are auspicious.`
                  : `இன்று சிறப்பு விரத தினம் இல்லை. வழக்கமான ${panchangam.pakshamTa} ${panchangam.thithiTa} வழிபாடு உகந்தது.`}
              </p>
            )}
          </motion.section>

          {/* Compact Smart Panchangam Tech Hub */}
          {onOpenSmartTool && (
            <motion.section
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.2, ease: 'easeOut' }}
              className={`${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md p-5 space-y-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl`}
            >
              <div>
                <h3 className="text-base font-bold text-[#F59E0B] dark:text-amber-700">
                  {t('ஸ்மார்ட் பஞ்சாங்கக் கருவிகள்', 'Smart Panchangam Tools')}
                </h3>
                <p className="text-xs text-[#B8ABA0] dark:text-stone-600 mt-0.5">
                  {t(
                    'தனிப்பயன் சுப நாள் தேடல், நேரலை திசைகாட்டி & நட்சத்திரக் கணிப்பு',
                    'Auspicious date finder, live Soolam compass & birth star converter'
                  )}
                </p>
              </div>

              <div className="space-y-2">
                {(
                  [
                    {
                      id: 'finder' as SmartToolTab,
                      title: t('நல்ல நாள் தேடல்', 'Auspicious Day Finder'),
                      sub: isEn
                        ? `Best Subha days excluding ${userRasi.nameEn} Chandrashtamam`
                        : `${userRasi.nameTa} சந்திராஷ்டமம் தவிர்த்து சிறந்த சுப நாட்கள்`,
                      icon: <Search className="w-4 h-4 text-[#F59E0B] dark:text-amber-700" />,
                    },
                    {
                      id: 'compass' as SmartToolTab,
                      title: t('நேரலை சூல திசை காட்டி', 'Live Soolam Compass'),
                      sub: isEn
                        ? `Today's Soolam: ${panchangam.soolamEn} · Remedy: ${panchangam.pariharamEn}`
                        : `இன்றைய சூலம்: ${panchangam.soolamTa} · பரிகாரம்: ${panchangam.pariharamTa}`,
                      icon: <Compass className="w-4 h-4 text-[#F59E0B] dark:text-amber-700" />,
                    },
                    {
                      id: 'converter' as SmartToolTab,
                      title: t('தமிழ் தேதி & ஜென்ம நட்சத்திரம்', 'Tamil Date & Birth Star'),
                      sub: t(
                        '1900–2100 எந்தப் பிறந்த நாளின் ராசி, நட்சத்திரம் அறிய',
                        'Find Tamil date, Rasi & Nakshatram for any date (1900–2100)'
                      ),
                      icon: <Calendar className="w-4 h-4 text-[#F59E0B] dark:text-amber-700" />,
                    },
                  ] as const
                ).map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      onOpenSmartTool(tool.id);
                    }}
                    className="w-full min-h-[54px] rounded-xl bg-[#24201C] hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:hover:bg-amber-50 shadow-sm px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0">
                        {tool.icon}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-[#F8F4EE] dark:text-[#14110E] truncate">
                          {tool.title}
                        </div>
                        <div className="text-[11px] text-[#B8ABA0] dark:text-stone-600 truncate">
                          {tool.sub}
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#B8ABA0] dark:text-stone-500 shrink-0" />
                  </button>
                ))}
              </div>
            </motion.section>
          )}
        </div>
      </div>
    </div>
  );
};
