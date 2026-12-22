import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { CalendarPlus, ChevronDown, ChevronLeft, ChevronRight, Home, Share2, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useShareImage } from '../contexts/ShareImageContext';
import {
  computePanchangamForDate,
  formatIsoDate,
  GREGORIAN_MONTHS_EN,
  GREGORIAN_MONTHS_TA,
  TAMIL_FESTIVALS,
  TAMIL_WEEKDAYS,
} from '../data/tamilAstrologyData';
import type { FestivalCategory, PanchangamDay, ScheduledPlan } from '../types/calendar';
import { downloadPanchangamIcs } from '../utils/notifications';
import { formatPanchangamShareText } from '../utils/share';
import {
  AlarmRealisticIcon,
  CalendarRealisticIcon,
  LampRealisticIcon,
  SearchRealisticIcon,
} from './RealisticIcons';

type CalendarHighlightFilter = 'all' | 'muhurtham' | 'vaasthu' | 'pournami' | 'amavasai' | 'pradosham';

interface TamilCalendarViewProps {
  selectedIsoDate: string;
  deviceView?: 'android-phone' | 'iphone-tablet' | 'desktop';
  scheduledPlans?: ScheduledPlan[];
  scrollToInspectorTick?: number;
  onSelectDate: (isoDate: string) => void;
  onOpenScheduleModal?: (isoDate: string, startInForm?: boolean) => void;
  onInspectSelected: () => void;
  onToast?: (msg: string) => void;
}

export const TamilCalendarView: React.FC<TamilCalendarViewProps> = ({
  selectedIsoDate,
  deviceView = 'desktop',
  scheduledPlans = [],
  scrollToInspectorTick = 0,
  onSelectDate,
  onOpenScheduleModal,
  onInspectSelected,
  onToast,
}) => {
  const { lang, isEn, t } = useLanguage();
  const { openShareImage } = useShareImage();
  const todayIso = useMemo(() => formatIsoDate(new Date()), []);
  const gregorianMonths = isEn ? GREGORIAN_MONTHS_EN : GREGORIAN_MONTHS_TA;

  const initialDate = useMemo(() => {
    const [y, m] = selectedIsoDate.split('-').map(Number);
    return { year: y, month: m - 1 };
  }, [selectedIsoDate]);

  const [viewYear, setViewYear] = useState(initialDate.year);
  const [viewMonth, setViewMonth] = useState(initialDate.month);
  const [showYearPicker, setShowYearPicker] = useState(false);
  const [festivalFilter, setFestivalFilter] = useState<'all' | FestivalCategory>('all');
  const [festivalYear, setFestivalYear] = useState<'all' | '2026' | '2027' | '2028' | '2029' | '2030'>('all');
  const [festivalMonth, setFestivalMonth] = useState<string>('all');
  const [isListBoxOpen, setIsListBoxOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [dayHighlightFilter, setDayHighlightFilter] = useState<CalendarHighlightFilter>('all');
  const inspectorRef = useRef<HTMLElement | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  const plansCountByDate = useMemo(() => {
    const counts = new Map<string, number>();
    for (const plan of scheduledPlans) {
      counts.set(plan.isoDate, (counts.get(plan.isoDate) ?? 0) + 1);
    }
    return counts;
  }, [scheduledPlans]);

  const selectedDatePlansCount = plansCountByDate.get(selectedIsoDate) ?? 0;

  useEffect(() => {
    if (!showYearPicker) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowYearPicker(false);
    };
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('keydown', handleEsc);
    };
  }, [showYearPicker]);

  useEffect(() => {
    if (scrollToInspectorTick <= 0) return;
    if (deviceView === 'android-phone' || (typeof window !== 'undefined' && window.innerWidth < 1280)) {
      window.requestAnimationFrame(() => {
        inspectorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }, [scrollToInspectorTick, deviceView]);

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    if (next.getFullYear() > 2100) {
      setViewYear(2100);
      setViewMonth(11);
      return;
    }
    if (next.getFullYear() < 1900) {
      setViewYear(1900);
      setViewMonth(0);
      return;
    }
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const monthCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (ReturnType<typeof computePanchangamForDate> | null)[] = [];

    for (let i = 0; i < startWeekday; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = formatIsoDate(new Date(viewYear, viewMonth, day));
      cells.push(computePanchangamForDate(iso));
    }
    return cells;
  }, [viewYear, viewMonth]);

  const selectedPanchangam = useMemo(
    () => computePanchangamForDate(selectedIsoDate),
    [selectedIsoDate]
  );

  const filteredFestivals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TAMIL_FESTIVALS.filter((f) => {
      if (festivalYear !== 'all' && !f.isoDate.startsWith(festivalYear)) return false;
      if (festivalMonth !== 'all' && f.isoDate.slice(5, 7) !== festivalMonth) return false;
      if (festivalFilter !== 'all' && f.category !== festivalFilter) return false;
      if (!q) return true;
      return (
        f.titleTa.toLowerCase().includes(q) ||
        f.titleEn.toLowerCase().includes(q) ||
        f.descriptionTa.toLowerCase().includes(q) ||
        f.descriptionEn.toLowerCase().includes(q) ||
        f.isoDate.includes(q)
      );
    });
  }, [festivalFilter, festivalYear, festivalMonth, searchQuery]);

  const monthSpanLabel = useMemo(() => {
    const valid = monthCells.filter((c): c is NonNullable<typeof c> => c !== null);
    if (valid.length === 0) return '';
    const first = valid[0];
    const last = valid[valid.length - 1];
    const yr = isEn ? first.tamilYearEn : first.tamilYearTa;
    const m1 = isEn ? first.tamilMonthEn : first.tamilMonthTa;
    const m2 = isEn ? last.tamilMonthEn : last.tamilMonthTa;
    if (m1 === m2) {
      return `${yr} · ${m1}`;
    }
    return `${yr} · ${m1} – ${m2}`;
  }, [monthCells, isEn]);

  const isAndroidPhone = deviceView === 'android-phone';
  const isTablet = deviceView === 'iphone-tablet';
  const cardRadius = isTablet ? 'rounded-3xl' : 'rounded-2xl';
  const topGridClass = isAndroidPhone
    ? 'grid grid-cols-1 gap-5 items-start'
    : 'grid grid-cols-1 xl:grid-cols-12 gap-6 items-start';
  const calColSpan = isAndroidPhone ? '' : 'xl:col-span-8';
  const asideColSpan = isAndroidPhone ? '' : 'xl:col-span-4';

  const matchesHighlightFilter = (cell: PanchangamDay, filter: CalendarHighlightFilter) => {
    if (filter === 'all') return true;
    if (filter === 'muhurtham') return cell.isAuspiciousMuhurtham;
    if (filter === 'vaasthu') return cell.festivals.some((f) => f.category === 'vaasthu');
    if (filter === 'pournami') return cell.thithiTa === 'பௌர்ணமி';
    if (filter === 'amavasai') return cell.thithiTa === 'அமாவாசை';
    if (filter === 'pradosham') return cell.thithiTa === 'திரயோதசி';
    return true;
  };

  const highlightedMonthCount = useMemo(() => {
    if (dayHighlightFilter === 'all') return 0;
    return monthCells.filter(
      (cell): cell is PanchangamDay =>
        cell !== null && matchesHighlightFilter(cell, dayHighlightFilter)
    ).length;
  }, [monthCells, dayHighlightFilter]);

  const handleDateSelect = (isoDate: string, openSchedulePopup = false) => {
    onSelectDate(isoDate);
    if (openSchedulePopup && onOpenScheduleModal) {
      onOpenScheduleModal(isoDate, false);
      return;
    }
    if (isAndroidPhone || (typeof window !== 'undefined' && window.innerWidth < 1280)) {
      window.requestAnimationFrame(() => {
        inspectorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };

  return (
    <>
      <div className="space-y-6">
      <div className={topGridClass}>
        {/* Monthly Tamil Calendar Grid */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className={`${calColSpan} ${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md p-2.5 sm:p-6 transition-all duration-200 hover:shadow-xl`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/12 dark:border-stone-200">
            <div>
              <div className="text-xs font-medium text-[#B8ABA0] dark:text-stone-600">
                {monthSpanLabel}
              </div>
              <h2 className="text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug text-[#F8F4EE] dark:text-[#14110E] mt-0.5 break-words">
                {gregorianMonths[viewMonth]} {viewYear}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full bg-[#24201C] text-stone-200 hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:text-stone-700 dark:hover:bg-stone-200 shadow-sm transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
                aria-label={t('முந்தைய மாதம்', 'Previous month')}
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const today = new Date();
                  setViewYear(today.getFullYear());
                  setViewMonth(today.getMonth());
                  onSelectDate(formatIsoDate(today));
                }}
                className="min-h-[48px] px-4 rounded-full bg-[#24201C] text-stone-100 hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:text-[#14110E] dark:hover:bg-stone-200 shadow-sm text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t('இன்று', 'Today')}
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full bg-[#24201C] text-stone-200 hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:text-stone-700 dark:hover:bg-stone-200 shadow-sm transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
                aria-label={t('அடுத்த மாதம்', 'Next month')}
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setShowYearPicker((prev) => !prev)}
                aria-expanded={showYearPicker}
                aria-label={t('ஆண்டு மற்றும் மாதம் தேர்வு', 'Select year and month')}
                title={t('ஆண்டு மற்றும் மாதம் தேர்வு (1900–2100)', 'Select Year & Month (1900–2100)')}
                className={`min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full shadow-sm transition-all duration-200 hover:-translate-y-0.5 cursor-pointer ${
                  showYearPicker
                    ? 'bg-amber-500/25 dark:bg-amber-100 shadow-md'
                    : 'bg-[#24201C] hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:hover:bg-stone-200'
                }`}
              >
                <CalendarRealisticIcon className="w-6 h-6" />
              </button>
            </div>
          </div>

          {/* Quick Auspicious Day Highlight Filter */}
          <div
            className="flex items-center gap-1.5 overflow-x-auto pt-3 pb-1 panchangam-scroll"
            role="group"
            aria-label={t('சிறப்பு நாட்கள் வடிகட்டி', 'Special days filter')}
          >
            {(
              [
                { id: 'all', label: t('அனைத்தும்', 'All') },
                { id: 'muhurtham', label: t('சுப முகூர்த்தம்', 'Subha Muhurtham') },
                { id: 'vaasthu', label: t('வாஸ்து நாட்கள்', 'Vaasthu Days') },
                { id: 'pournami', label: t('பௌர்ணமி', 'Pournami') },
                { id: 'amavasai', label: t('அமாவாசை', 'Amavasai') },
                { id: 'pradosham', label: t('பிரதோஷம்', 'Pradosham') },
              ] as const
            ).map((opt) => {
              const active = dayHighlightFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDayHighlightFilter(opt.id)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-sm'
                      : 'bg-[#24201C] text-[#DCD4CA] hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:text-stone-700 dark:hover:bg-stone-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5 mt-2.5 text-center">
            {TAMIL_WEEKDAYS.map((wd, idx) => (
              <div
                key={wd.en}
                className={`py-2 text-xs font-bold ${
                  idx === 0
                    ? 'text-[#F59E0B] dark:text-amber-700'
                    : 'text-[#B8ABA0] dark:text-stone-600'
                }`}
              >
                <span className="hidden sm:inline">{isEn ? wd.en : wd.ta}</span>
                <span className="sm:hidden">{isEn ? wd.shortEn : wd.shortTa}</span>
              </div>
            ))}
          </div>

          {/* Calendar Cells (Supports Touch Swipe Left/Right on Mobile) */}
          <div
            className="grid grid-cols-7 gap-1 sm:gap-1.5 mt-1 touch-pan-y"
            onTouchStart={(e) => {
              if (e.touches.length !== 1) return;
              swipeStartRef.current = {
                x: e.touches[0].clientX,
                y: e.touches[0].clientY,
              };
            }}
            onTouchEnd={(e) => {
              const start = swipeStartRef.current;
              swipeStartRef.current = null;
              if (!start || e.changedTouches.length === 0) return;
              const dx = e.changedTouches[0].clientX - start.x;
              const dy = e.changedTouches[0].clientY - start.y;
              if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
                shiftMonth(dx < 0 ? 1 : -1);
              }
            }}
          >
            {monthCells.map((cell, idx) => {
              if (!cell) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className={`${isAndroidPhone ? 'min-h-[48px]' : 'min-h-[48px] sm:min-h-[82px]'} min-w-0`}
                  />
                );
              }

              const dayNum = parseInt(cell.isoDate.split('-')[2], 10);
              const isToday = cell.isoDate === todayIso;
              const isSelected = cell.isoDate === selectedIsoDate;
              const isTamilMonthStart = cell.tamilDay === 1;
              const vaasthuFestival = cell.festivals.find((f) => f.category === 'vaasthu');
              const isVaasthuDay = Boolean(vaasthuFestival);
              const nonVaasthuFestival = cell.festivals.find((f) => f.category !== 'vaasthu');
              const hasFestival = cell.festivals.length > 0;
              const planCount = plansCountByDate.get(cell.isoDate) ?? 0;
              const isSunday = idx % 7 === 0;
              const isFilterActive = dayHighlightFilter !== 'all';
              const isHighlightMatch = isFilterActive && matchesHighlightFilter(cell, dayHighlightFilter);

              const cellTitleParts: string[] = [];
              if (isTamilMonthStart) {
                cellTitleParts.push(
                  isEn
                    ? `${cell.tamilMonthEn} 1 · Tamil Month Start`
                    : `${cell.tamilMonthTa} 1 · தமிழ் மாதப் பிறப்பு`
                );
              }
              if (vaasthuFestival) {
                cellTitleParts.push(isEn ? vaasthuFestival.titleEn : vaasthuFestival.titleTa);
              }

              return (
                <button
                  key={cell.isoDate}
                  type="button"
                  onClick={() => handleDateSelect(cell.isoDate)}
                  aria-current={isToday ? 'date' : undefined}
                  title={cellTitleParts.length > 0 ? cellTitleParts.join(' · ') : undefined}
                  className={`${
                    isAndroidPhone
                      ? 'min-h-[48px] items-center justify-center p-1 relative'
                      : 'min-h-[48px] sm:min-h-[82px] items-center justify-center sm:items-stretch sm:justify-between p-1 sm:p-2 sm:text-left relative'
                  } min-w-0 overflow-hidden rounded-xl flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer ${
                    isToday
                      ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-md'
                      : isSelected
                      ? 'bg-[#F59E0B]/25 dark:bg-amber-100 shadow-md'
                      : isHighlightMatch
                      ? 'bg-emerald-500/20 dark:bg-emerald-100 shadow-md'
                      : 'bg-[#24201C] hover:bg-[#2E2823] dark:bg-[#F3F1ED] dark:hover:bg-amber-50/90 shadow-sm'
                  } ${isFilterActive && !isHighlightMatch && !isSelected && !isToday ? 'opacity-40' : ''}`}
                >
                  {(isTamilMonthStart || isVaasthuDay) && (
                    <span className="absolute top-0.5 left-1 flex items-center gap-0.5 pointer-events-none">
                      {isTamilMonthStart && (
                        <span
                          aria-label={
                            isEn ? `${cell.tamilMonthEn} Day 1` : `${cell.tamilMonthTa} 1-ம் தேதி`
                          }
                          className={`text-[9px] sm:text-[10px] leading-none font-bold ${
                            isToday ? 'text-white' : 'text-[#F59E0B] dark:text-amber-600'
                          }`}
                        >
                          ★
                        </span>
                      )}
                      {isVaasthuDay && (
                        <span
                          aria-label={
                            vaasthuFestival
                              ? isEn
                                ? vaasthuFestival.titleEn
                                : vaasthuFestival.titleTa
                              : t('வாஸ்து நாள்', 'Vaasthu Day')
                          }
                          className={`inline-flex items-center justify-center ${
                            isToday ? 'text-white' : 'text-sky-400 dark:text-sky-600'
                          }`}
                        >
                          <Home className="w-2.5 h-2.5 sm:w-3 sm:h-3" strokeWidth={2.5} />
                        </span>
                      )}
                    </span>
                  )}
                  {planCount > 0 && (
                    <span
                      title={
                        isEn
                          ? `${planCount} plan(s) scheduled`
                          : `${planCount} திட்டம் அமைக்கப்பட்டுள்ளது`
                      }
                      className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-400 dark:bg-emerald-600 shadow-sm"
                    />
                  )}
                  <div
                    className={`flex ${
                      isAndroidPhone
                        ? 'items-center justify-center w-full'
                        : 'items-center justify-center sm:items-start sm:justify-between gap-1 w-full'
                    }`}
                  >
                    <span
                      className={`font-bold font-mono-tabular ${
                        isToday
                          ? 'w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#6B0F1A] text-white flex items-center justify-center text-sm sm:text-base shadow-sm'
                          : isSelected
                          ? 'text-sm sm:text-base text-[#F59E0B] dark:text-amber-700'
                          : isSunday
                          ? 'text-sm sm:text-base text-rose-400 dark:text-rose-700'
                          : 'text-sm sm:text-base text-[#F8F4EE] dark:text-[#14110E]'
                      }`}
                    >
                      {dayNum}
                    </span>

                    {!isAndroidPhone && (
                      <span
                        className={`hidden sm:inline text-[10px] font-semibold font-mono-tabular ${
                          isToday
                            ? 'text-white font-bold'
                            : isTamilMonthStart
                            ? 'text-[#F59E0B] dark:text-amber-700 font-bold'
                            : 'text-[#B8ABA0] dark:text-stone-600'
                        }`}
                      >
                        {isToday
                          ? isEn
                            ? `Today · ${cell.tamilDay}`
                            : `இன்று · ${cell.tamilDay}`
                          : cell.tamilDay}
                      </span>
                    )}
                  </div>

                  {/* Desktop/Tablet detailed cell info — hidden on mobile phone view */}
                  {!isAndroidPhone && (
                    <div className="hidden sm:block w-full space-y-0.5">
                      <div
                        className={`text-[10px] truncate ${
                          isToday
                            ? 'text-white font-semibold'
                            : isTamilMonthStart
                            ? 'text-[#F59E0B] dark:text-amber-700 font-semibold'
                            : 'text-[#B8ABA0] dark:text-stone-600'
                        }`}
                      >
                        {isTamilMonthStart
                          ? `${isEn ? cell.tamilMonthEn : cell.tamilMonthTa} 1`
                          : isEn
                          ? cell.tamilMonthEn
                          : cell.tamilMonthTa}
                      </div>
                      {planCount > 0 ? (
                        <div
                          className={`text-[10px] font-semibold truncate ${
                            isToday ? 'text-white font-bold' : 'text-emerald-400 dark:text-emerald-700'
                          }`}
                        >
                          {isEn ? `● Plan (${planCount})` : `● திட்டம் (${planCount})`}
                        </div>
                      ) : nonVaasthuFestival ? (
                        <div
                          className={`text-[10px] font-semibold truncate ${
                            isToday ? 'text-white font-bold' : 'text-[#F59E0B] dark:text-amber-700'
                          }`}
                        >
                          ★ {isEn ? nonVaasthuFestival.titleEn : nonVaasthuFestival.titleTa}
                        </div>
                      ) : vaasthuFestival ? (
                        <div
                          className={`text-[10px] font-semibold truncate flex items-center gap-1 ${
                            isToday ? 'text-white font-bold' : 'text-sky-400 dark:text-sky-700'
                          }`}
                        >
                          <Home className="w-2.5 h-2.5 shrink-0" strokeWidth={2.5} />
                          <span className="truncate">{t('வாஸ்து நாள்', 'Vaasthu Day')}</span>
                        </div>
                      ) : hasFestival ? (
                        <div
                          className={`text-[10px] font-semibold truncate ${
                            isToday ? 'text-white font-bold' : 'text-[#F59E0B] dark:text-amber-700'
                          }`}
                        >
                          ★ {isEn ? cell.festivals[0].titleEn : cell.festivals[0].titleTa}
                        </div>
                      ) : isTamilMonthStart ? (
                        <div
                          className={`text-[10px] font-semibold truncate ${
                            isToday ? 'text-white font-bold' : 'text-[#F59E0B] dark:text-amber-700'
                          }`}
                        >
                          ★ {t('மாதப் பிறப்பு', 'Month Start')}
                        </div>
                      ) : cell.isAuspiciousMuhurtham ? (
                        <div
                          className={`text-[10px] font-medium truncate ${
                            isToday ? 'text-white font-bold' : 'text-emerald-400 dark:text-emerald-700'
                          }`}
                        >
                          {t('முகூர்த்தம்', 'Muhurtham')}
                        </div>
                      ) : (
                        <div
                          className={`text-[10px] truncate ${
                            isToday ? 'text-white/95 font-medium' : 'text-stone-400 dark:text-stone-500'
                          }`}
                        >
                          {isEn ? cell.thithiEn : cell.thithiTa}
                        </div>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-3 pt-2.5 border-t border-white/10 dark:border-stone-200 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] text-[#B8ABA0] dark:text-stone-600">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="text-[#F59E0B] dark:text-amber-600 font-bold leading-none">★</span>
                <span>{t('தமிழ் மாதப் பிறப்பு (1-ம் தேதி)', 'Tamil Month Start (Day 1)')}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Home className="w-3 h-3 text-sky-400 dark:text-sky-600 shrink-0" strokeWidth={2.5} />
                <span>{t('வாஸ்து நாள்', 'Vaasthu Day')}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 dark:bg-emerald-600 inline-block" />
                <span>{t('திட்டமிட்ட நாள்', 'Scheduled Day')}</span>
              </span>
            </div>
            {dayHighlightFilter !== 'all' && (
              <span className="font-semibold text-emerald-400 dark:text-emerald-700 font-mono-tabular">
                {isEn
                  ? `Matching days: ${highlightedMonthCount}`
                  : `பொருந்தும் நாட்கள்: ${highlightedMonthCount}`}
              </span>
            )}
          </div>
        </motion.section>

        {/* Selected Date Quick Panchangam Inspector */}
        <motion.aside
          ref={inspectorRef}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.06, ease: 'easeOut' }}
          className={`${asideColSpan} ${cardRadius} scroll-mt-20 w-full bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md p-4 sm:p-6 space-y-4 transition-all duration-200 hover:shadow-xl`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 pr-1">
              <div className="text-xs font-medium text-[#B8ABA0] dark:text-stone-600 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>{t('தேர்ந்தெடுக்கப்பட்ட நாள்', 'Selected Date')}</span>
                {selectedPanchangam.isoDate === todayIso && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#6B0F1A] text-[#FCD34D] text-[10px] font-bold whitespace-nowrap shrink-0">
                    {t('இன்று', 'Today')}
                  </span>
                )}
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-[#F59E0B] dark:text-amber-700 mt-0.5 break-words">
                {isEn ? selectedPanchangam.gregorianLabelEn : selectedPanchangam.gregorianLabelTa}
              </h3>
              <p className="text-xs text-[#B8ABA0] dark:text-stone-600 mt-0.5 break-words">
                {isEn ? selectedPanchangam.tamilYearEn : selectedPanchangam.tamilYearTa} ·{' '}
                {isEn ? selectedPanchangam.tamilMonthEn : selectedPanchangam.tamilMonthTa}{' '}
                {selectedPanchangam.tamilDay} ·{' '}
                <span className="font-bold text-[#F8F4EE] dark:text-[#14110E]">
                  {isEn ? selectedPanchangam.weekdayEn : selectedPanchangam.weekdayTa}
                </span>
              </p>
              {selectedPanchangam.tamilDay === 1 && (
                <p className="text-xs font-semibold text-[#F59E0B] dark:text-amber-700 mt-1">
                  {isEn
                    ? `★ ${selectedPanchangam.tamilMonthEn} Month Start (Day 1)`
                    : `★ ${selectedPanchangam.tamilMonthTa} மாதப் பிறப்பு (1-ம் தேதி)`}
                </p>
              )}
              {selectedPanchangam.isAuspiciousMuhurtham && (
                <p className="text-xs font-semibold text-emerald-400 dark:text-emerald-700 mt-1">
                  ★ {t('சுப முகூர்த்த தினம்', 'Subha Muhurtham Day')}
                </p>
              )}
              {selectedPanchangam.festivals.some((f) => f.category === 'vaasthu') && (
                <p className="text-xs font-semibold text-sky-400 dark:text-sky-700 mt-1 inline-flex items-center gap-1">
                  <Home className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
                  <span>{t('வாஸ்து நாள்', 'Vaasthu Day')}</span>
                </p>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  openShareImage({
                    kind: 'panchangam',
                    title: isEn
                      ? `${selectedPanchangam.gregorianLabelEn} · Panchangam`
                      : `${selectedPanchangam.gregorianLabelTa} · பஞ்சாங்கம்`,
                    filenameBase: `panchangam-${selectedPanchangam.isoDate}`,
                    fallbackText: formatPanchangamShareText(selectedPanchangam, lang),
                    panchangam: selectedPanchangam,
                  });
                }}
                aria-label={t('பஞ்சாங்கம் பகிர் (PNG)', 'Share Panchangam as PNG')}
                title={t('PNG படமாகப் பகிர்', 'Share as PNG')}
                className="w-10 h-10 rounded-full bg-[#24201C] text-[#F59E0B] hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:text-amber-700 dark:hover:bg-stone-200 shadow-sm flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadPanchangamIcs(selectedPanchangam, lang);
                  onToast?.(
                    t(
                      'சாதன நாட்காட்டி கோப்பு (.ics) பதிவிறக்கம் செய்யப்பட்டது',
                      'Calendar file (.ics) downloaded'
                    )
                  );
                }}
                aria-label={t('சாதன நாட்காட்டியில் சேர்', 'Add to device calendar')}
                title={t('சாதன நாட்காட்டியில் சேர் (.ics)', 'Add to device calendar (.ics)')}
                className="w-10 h-10 rounded-full bg-[#24201C] text-[#F59E0B] hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:text-amber-700 dark:hover:bg-stone-200 shadow-sm flex items-center justify-center shrink-0 cursor-pointer"
              >
                <CalendarPlus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <dl className="divide-y divide-white/12 dark:divide-stone-200 text-xs sm:text-sm">
            <div className="py-2.5 grid grid-cols-[minmax(106px,38%)_1fr] sm:grid-cols-[145px_1fr] gap-2 sm:gap-3 items-start">
              <dt className="font-semibold text-[#F59E0B] dark:text-amber-700 break-words">
                {t('நல்ல நேரம்', 'Nalla Neram')}
              </dt>
              <dd className="text-right font-mono-tabular text-[#DCD4CA] dark:text-stone-700 text-[12px] min-[390px]:text-[13px] sm:text-sm">
                {selectedPanchangam.nallaNeram.map((s) => (
                  <div key={s.labelEn} className="whitespace-nowrap">
                    {isEn ? s.labelEn : s.labelTa}
                  </div>
                ))}
              </dd>
            </div>
            <div className="py-2.5 grid grid-cols-[minmax(106px,38%)_1fr] sm:grid-cols-[145px_1fr] gap-2 sm:gap-3 items-start">
              <dt className="font-semibold text-[#F8F4EE] dark:text-[#14110E] break-words">
                {t('இராகு காலம்', 'Rahu Kalam')}
              </dt>
              <dd className="text-right font-mono-tabular text-[#DCD4CA] dark:text-stone-700 text-[12px] min-[390px]:text-[13px] sm:text-sm whitespace-nowrap">
                {isEn ? selectedPanchangam.rahuKalam.labelEn : selectedPanchangam.rahuKalam.labelTa}
              </dd>
            </div>
            <div className="py-2.5 grid grid-cols-[minmax(106px,38%)_1fr] sm:grid-cols-[145px_1fr] gap-2 sm:gap-3 items-start">
              <dt className="font-semibold text-[#F8F4EE] dark:text-[#14110E] break-words">
                {t('திதி & நட்சத்திரம்', 'Thithi & Star')}
              </dt>
              <dd className="text-right text-[#DCD4CA] dark:text-stone-700 break-words">
                {isEn
                  ? `${selectedPanchangam.pakshamEn} ${selectedPanchangam.thithiEn} · ${selectedPanchangam.nakshatramEn}`
                  : `${selectedPanchangam.pakshamTa} ${selectedPanchangam.thithiTa} · ${selectedPanchangam.nakshatramTa}`}
              </dd>
            </div>
            <div className="py-2.5 grid grid-cols-[minmax(106px,38%)_1fr] sm:grid-cols-[145px_1fr] gap-2 sm:gap-3 items-start">
              <dt className="font-semibold text-[#F8F4EE] dark:text-[#14110E] break-words">
                {t('சந்திராஷ்டமம்', 'Chandrashtamam')}
              </dt>
              <dd className="text-right text-[#DCD4CA] dark:text-stone-700 break-words">
                {isEn ? selectedPanchangam.chandrashtamamEn : selectedPanchangam.chandrashtamamTa}
              </dd>
            </div>
          </dl>

          {selectedPanchangam.festivals.length > 0 && (
            <div className="rounded-xl bg-amber-950/50 text-amber-200 dark:bg-amber-50 dark:text-amber-900 shadow-sm p-3 space-y-1">
              {selectedPanchangam.festivals.map((f) => (
                <div key={f.id}>
                  <div className="text-xs font-bold text-[#F59E0B] dark:text-amber-800">
                    {isEn ? f.titleEn : f.titleTa}
                  </div>
                  <div className="text-xs text-[#DCD4CA] dark:text-stone-700 mt-0.5 break-words">
                    {isEn ? f.descriptionEn : f.descriptionTa}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5">
            {onOpenScheduleModal && selectedPanchangam.isoDate !== todayIso && (
              <button
                type="button"
                onClick={() =>
                  onOpenScheduleModal(selectedIsoDate, selectedDatePlansCount === 0)
                }
                className="flex-1 min-h-[44px] px-3 rounded-xl bg-[#6B0F1A] hover:bg-[#821625] text-[#FCD34D] shadow-sm text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
              >
                <AlarmRealisticIcon className="w-4 h-4 shrink-0" />
                <span>
                  {selectedDatePlansCount > 0
                    ? isEn
                      ? `Plans (${selectedDatePlansCount})`
                      : `திட்டங்கள் (${selectedDatePlansCount})`
                    : t('திட்டமிடு / அலாரம்', 'Schedule / Alarm')}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={onInspectSelected}
              className="flex-1 min-h-[44px] px-3 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white shadow-sm text-xs sm:text-sm font-bold transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
            >
              {t('முழு பஞ்சாங்கம் காண்க', 'View Full Panchangam')}
            </button>
          </div>
        </motion.aside>
      </div>

      {/* Festivals, Vratham & Muhurtham Directory */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1, ease: 'easeOut' }}
        className={`${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md p-4 sm:p-6 transition-all duration-200 hover:shadow-xl`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <span className="w-11 h-11 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0 mt-0.5">
              <LampRealisticIcon className="w-6 h-6" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug text-[#F8F4EE] dark:text-[#14110E] break-words">
                {t(
                  'பண்டிகைகள், விரத நாட்கள், சுப முகூர்த்தம், வாஸ்து நாட்கள் & அரசு விடுமுறைகள் (2026–2030)',
                  'Festivals, Fasting Days, Subha Muhurtham, Vaasthu Days & Public Holidays (2026–2030)'
                )}
              </h2>
              <p className="text-xs leading-relaxed text-[#B8ABA0] dark:text-stone-600 mt-1 break-words">
                {t(
                  'நாளின் முழு பஞ்சாங்கம் மற்றும் நல்ல நேரத்தை அறிய கீழேயுள்ள பட்டியலில் தட்டவும்',
                  'Tap any observance below to jump to its full Panchangam and auspicious timings'
                )}
              </p>
            </div>
          </div>

          <div className="relative flex items-center w-full lg:w-64 shrink-0">
            <span className="w-8 h-8 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center absolute left-2 pointer-events-none">
              <SearchRealisticIcon className="w-5 h-5" />
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsListBoxOpen(true);
              }}
              placeholder={t('பண்டிகையைத் தேடு...', 'Search festivals...')}
              aria-label={t('பண்டிகையைத் தேடு', 'Search festivals')}
              className="w-full min-h-[46px] pl-12 pr-3.5 rounded-lg bg-[#24201C] text-sm text-[#F8F4EE] placeholder:text-stone-400 dark:bg-[#F3F1ED] dark:text-[#14110E] dark:placeholder:text-stone-500 shadow-sm focus:outline-none focus:shadow-md"
            />
          </div>
        </div>

        {/* Category Menus — Each Menu Opens Its Structured List Box */}
        <div className="mt-4 flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: t('அனைத்தும்', 'All') },
              { id: 'festival', label: t('பண்டிகைகள்', 'Festivals') },
              { id: 'vratham', label: t('விரத நாட்கள்', 'Fasting Days') },
              { id: 'muhurtham', label: t('சுப முகூர்த்தம்', 'Subha Muhurtham') },
              { id: 'vaasthu', label: t('வாஸ்து நாட்கள்', 'Vaasthu Days') },
              { id: 'holiday', label: t('அரசு விடுமுறை', 'Public Holidays') },
            ] as const
          ).map((tab) => {
            const isActive = festivalFilter === tab.id && isListBoxOpen;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  if (festivalFilter === tab.id) {
                    setIsListBoxOpen((prev) => !prev);
                  } else {
                    setFestivalFilter(tab.id);
                    setIsListBoxOpen(true);
                  }
                }}
                aria-expanded={isActive}
                className={`min-h-[42px] px-3.5 py-2 rounded-md text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-[#6B0F1A] text-[#FCD34D] dark:bg-[#6B0F1A] dark:text-white shadow-md'
                    : 'bg-[#24201C] text-stone-200 hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:text-[#14110E] dark:hover:bg-stone-200 shadow-sm'
                }`}
              >
                <span>{tab.label}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    isActive ? 'rotate-180' : ''
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Opened List Box for Selected Menu with Month & Year Selectors */}
        {isListBoxOpen && (
          <div className="mt-4 bg-[#1B1815] dark:bg-white rounded-sm overflow-hidden shadow-lg">
            {/* List Box Toolbar Header */}
            <div className="bg-[#27221D] dark:bg-[#F3EFEA] px-3.5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#F59E0B] dark:text-amber-800">
                  {festivalFilter === 'all'
                    ? t('அனைத்து விசேஷங்கள் பட்டியல்', 'All Observances List')
                    : festivalFilter === 'festival'
                    ? t('பண்டிகைகள் பட்டியல்', 'Festivals List')
                    : festivalFilter === 'vratham'
                    ? t('விரத நாட்கள் பட்டியல்', 'Fasting Days List')
                    : festivalFilter === 'muhurtham'
                    ? t('சுப முகூர்த்த நாட்கள் பட்டியல்', 'Subha Muhurtham Days List')
                    : festivalFilter === 'vaasthu'
                    ? t('வாஸ்து நாட்கள் பட்டியல்', 'Vaasthu Days List')
                    : t('அரசு விடுமுறை நாட்கள் பட்டியல்', 'Public Holidays List')}
                </span>
                <span className="text-xs font-semibold text-[#B8ABA0] dark:text-stone-600 font-mono-tabular">
                  ({filteredFestivals.length} {t('நாட்கள்', 'days')})
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={festivalMonth}
                  onChange={(e) => setFestivalMonth(e.target.value)}
                  aria-label={t('மாதம் தேர்வு', 'Select month')}
                  className="min-h-[40px] px-3 rounded-sm bg-[#171411] text-xs sm:text-sm font-semibold text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-sm focus:outline-none cursor-pointer"
                >
                  <option value="all">{t('அனைத்து மாதங்களும்', 'All Months')}</option>
                  {gregorianMonths.map((mName, idx) => {
                    const monthCode = String(idx + 1).padStart(2, '0');
                    return (
                      <option key={monthCode} value={monthCode}>
                        {mName}
                      </option>
                    );
                  })}
                </select>

                <select
                  value={festivalYear}
                  onChange={(e) =>
                    setFestivalYear(
                      e.target.value as 'all' | '2026' | '2027' | '2028' | '2029' | '2030'
                    )
                  }
                  aria-label={t('ஆண்டு தேர்வு', 'Select year')}
                  className="min-h-[40px] px-3 rounded-sm bg-[#171411] text-xs sm:text-sm font-semibold text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-sm focus:outline-none cursor-pointer"
                >
                  <option value="all">
                    {t('அனைத்து ஆண்டுகள் (2026–2030)', 'All Years (2026–2030)')}
                  </option>
                  <option value="2026">2026</option>
                  <option value="2027">2027</option>
                  <option value="2028">2028</option>
                  <option value="2029">2029</option>
                  <option value="2030">2030</option>
                </select>
              </div>
            </div>

            {/* Scrollable List Box Rows */}
            <div
              role="listbox"
              aria-label={t('விசேஷ நாட்கள் பட்டியல்', 'Observances list')}
              className="max-h-[420px] overflow-y-auto divide-y divide-white/10 dark:divide-stone-200/70 panchangam-scroll"
            >
              {filteredFestivals.length === 0 ? (
                <div className="px-4 py-8 text-center space-y-2">
                  <p className="text-sm text-[#B8ABA0] dark:text-stone-600">
                    {t(
                      'தேர்ந்தெடுக்கப்பட்ட மாதம் மற்றும் ஆண்டில் விவரங்கள் இல்லை.',
                      'No observances found for the selected month and year.'
                    )}
                  </p>
                  {festivalMonth !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setFestivalMonth('all')}
                      className="px-3.5 py-1.5 rounded-sm bg-[#27221D] dark:bg-amber-50 shadow-sm text-xs font-semibold text-[#F59E0B] dark:text-amber-700 hover:shadow-md cursor-pointer"
                    >
                      {t('அனைத்து மாதங்களும் காண்க', 'Show All Months')}
                    </button>
                  )}
                </div>
              ) : (
                filteredFestivals.map((fest) => {
                  const festDay = computePanchangamForDate(fest.isoDate);
                  return (
                    <button
                      key={fest.id}
                      type="button"
                      role="option"
                      aria-selected={selectedIsoDate === fest.isoDate}
                      onClick={() => {
                        const [y, m] = fest.isoDate.split('-').map(Number);
                        setViewYear(y);
                        setViewMonth(m - 1);
                        handleDateSelect(fest.isoDate);
                      }}
                      className={`w-full text-left px-3.5 py-3 sm:px-4 transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-4 ${
                        selectedIsoDate === fest.isoDate
                          ? 'bg-amber-500/15 dark:bg-amber-100/80'
                          : 'hover:bg-[#28231E] dark:hover:bg-amber-50/80'
                      }`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#B8ABA0] dark:text-stone-600 font-mono-tabular">
                          <span className="font-semibold text-[#F8F4EE] dark:text-[#14110E]">
                            {isEn ? festDay.gregorianLabelEn : festDay.gregorianLabelTa}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {isEn ? festDay.tamilMonthEn : festDay.tamilMonthTa} {festDay.tamilDay}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-bold text-[#F8F4EE] dark:text-[#14110E]">
                            {isEn ? festDay.weekdayEn : festDay.weekdayTa}
                          </span>
                        </div>
                        <div className="text-sm font-bold text-[#F59E0B] dark:text-amber-700 flex items-center gap-1.5">
                          {fest.category === 'vaasthu' && (
                            <Home className="w-3.5 h-3.5 text-sky-400 dark:text-sky-600 shrink-0" strokeWidth={2.5} />
                          )}
                          <span>{isEn ? fest.titleEn : fest.titleTa}</span>
                        </div>
                        <p className="text-xs leading-relaxed text-[#DCD4CA] dark:text-stone-700">
                          {isEn ? fest.descriptionEn : fest.descriptionTa}
                        </p>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0 pt-1 sm:pt-0">
                        <span className="text-xs font-semibold text-[#F8F4EE] dark:text-[#14110E] whitespace-nowrap">
                          {isEn ? festDay.nakshatramEn : festDay.nakshatramTa}
                        </span>
                        <span className="text-[11px] font-semibold text-amber-400 dark:text-amber-700 whitespace-nowrap">
                          {t('நாட்காட்டியில் காண்க →', 'View in Calendar →')}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </motion.section>
      </div>

      {/* Centered Viewport Modal for Year & Month Picker */}
      {showYearPicker && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t('ஆண்டு மற்றும் மாதம் தேர்வு', 'Select year and month')}
          onClick={() => setShowYearPicker(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-[#1E1A17] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-white/12 dark:border-stone-200 pb-2.5">
              <div className="flex items-center gap-2">
                <CalendarRealisticIcon className="w-5 h-5" />
                <span className="text-sm font-bold text-[#F59E0B] dark:text-amber-700">
                  {t('ஆண்டு & மாதம் தேர்வு', 'Select Year & Month')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowYearPicker(false)}
                aria-label={t('மூடு', 'Close')}
                className="w-8 h-8 rounded-full flex items-center justify-center text-stone-400 hover:text-white hover:bg-white/10 dark:text-stone-500 dark:hover:text-[#14110E] dark:hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Native System Calendar Quick Jump */}
            <div>
              <label
                htmlFor="system-calendar-picker"
                className="block text-xs font-semibold text-[#B8ABA0] dark:text-stone-600 mb-1.5"
              >
                {t(
                  'சிஸ்டம் நாட்காட்டி (System Calendar · எந்தத் தேதியும்)',
                  'System Calendar (Jump to Any Date)'
                )}
              </label>
              <input
                id="system-calendar-picker"
                type="date"
                min="1900-01-01"
                max="2100-12-31"
                value={selectedIsoDate}
                onChange={(e) => {
                  const val = e.target.value;
                  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return;
                  const [y, m] = val.split('-').map(Number);
                  if (y < 1900 || y > 2100) return;
                  setViewYear(y);
                  setViewMonth(m - 1);
                  onSelectDate(val);
                  setShowYearPicker(false);
                }}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#27221E] text-sm font-mono-tabular font-bold text-[#F59E0B] dark:bg-[#F3F1ED] dark:text-[#14110E] shadow-sm focus:outline-none focus:shadow-md cursor-pointer"
              />
            </div>

            <div>
              <label
                htmlFor="year-select-dropdown"
                className="block text-xs font-semibold text-[#B8ABA0] dark:text-stone-600 mb-2"
              >
                {t('ஆண்டு (Year · 1900–2100)', 'Year (1900–2100)')}
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setViewYear((y) => Math.max(1900, y - 1))}
                  aria-label={t('முந்தைய ஆண்டு', 'Previous year')}
                  className="min-h-[42px] min-w-[42px] rounded-xl bg-[#27221E] text-stone-200 hover:bg-[#332C26] dark:bg-[#F3F1ED] dark:text-[#14110E] dark:hover:bg-stone-200 shadow-sm flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <select
                  id="year-select-dropdown"
                  value={viewYear}
                  onChange={(e) => setViewYear(Number(e.target.value))}
                  className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#6B0F1A] text-[#FCD34D] text-sm font-bold font-mono-tabular shadow-md focus:outline-none cursor-pointer text-center"
                >
                  {Array.from({ length: 201 }, (_, idx) => 1900 + idx).map((yr) => (
                    <option
                      key={yr}
                      value={yr}
                      className="bg-[#1E1A17] text-[#F8F4EE] dark:bg-white dark:text-[#14110E]"
                    >
                      {yr}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setViewYear((y) => Math.min(2100, y + 1))}
                  aria-label={t('அடுத்த ஆண்டு', 'Next year')}
                  className="min-h-[42px] min-w-[42px] rounded-xl bg-[#27221E] text-stone-200 hover:bg-[#332C26] dark:bg-[#F3F1ED] dark:text-[#14110E] dark:hover:bg-stone-200 shadow-sm flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-[#B8ABA0] dark:text-stone-600 mb-2">
                {t('மாதம் (Month)', 'Month')}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {gregorianMonths.map((mName, mIdx) => (
                  <button
                    key={mName}
                    type="button"
                    onClick={() => {
                      setViewMonth(mIdx);
                      setShowYearPicker(false);
                    }}
                    className={`min-h-[38px] px-1.5 rounded-xl text-[11px] font-semibold transition-all cursor-pointer shadow-sm truncate ${
                      viewMonth === mIdx
                        ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-md'
                        : 'bg-[#27221E] text-stone-200 hover:bg-[#332C26] dark:bg-[#F3F1ED] dark:text-[#14110E] dark:hover:bg-stone-200'
                    }`}
                  >
                    {mName}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
