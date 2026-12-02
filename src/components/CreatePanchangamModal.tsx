import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileImage,
  FileText,
  History,
  Loader2,
  MapPin,
  Table2,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import type { CreatedMonthlyPanchangamData } from '../types/panchangamCreate';
import {
  generateCreatedPanchangamPdf,
  generateCreatedPanchangamPng,
  triggerPanchangamDownload,
} from '../utils/createPanchangamExport';
import { triggerHaptic } from '../utils/haptics';
import { PanchangamCreateRealisticIcon } from './RealisticIcons';
import { LocationDropdownSelector } from './LocationDropdownSelector';

interface CreatePanchangamModalProps {
  open: boolean;
  inline?: boolean;
  defaultYear: number;
  defaultMonth: number; // 1..12
  deviceView?: 'android-phone' | 'iphone-tablet' | 'desktop';
  onClose?: () => void;
  onToast: (msg: string) => void;
}

const HISTORY_STORAGE_KEY = 'sithirai_created_panchangam_history_v1';

const MONTHS_META = [
  { num: 1, ta: 'ஜனவரி', shortTa: 'ஜன', en: 'January', shortEn: 'Jan' },
  { num: 2, ta: 'பிப்ரவரி', shortTa: 'பிப்', en: 'February', shortEn: 'Feb' },
  { num: 3, ta: 'மார்ச்', shortTa: 'மார்', en: 'March', shortEn: 'Mar' },
  { num: 4, ta: 'ஏப்ரல்', shortTa: 'ஏப்', en: 'April', shortEn: 'Apr' },
  { num: 5, ta: 'மே', shortTa: 'மே', en: 'May', shortEn: 'May' },
  { num: 6, ta: 'ஜூன்', shortTa: 'ஜூன்', en: 'June', shortEn: 'Jun' },
  { num: 7, ta: 'ஜூலை', shortTa: 'ஜூலை', en: 'July', shortEn: 'Jul' },
  { num: 8, ta: 'ஆகஸ்ட்', shortTa: 'ஆக', en: 'August', shortEn: 'Aug' },
  { num: 9, ta: 'செப்டம்பர்', shortTa: 'செப்', en: 'September', shortEn: 'Sep' },
  { num: 10, ta: 'அக்டோபர்', shortTa: 'அக்', en: 'October', shortEn: 'Oct' },
  { num: 11, ta: 'நவம்பர்', shortTa: 'நவ', en: 'November', shortEn: 'Nov' },
  { num: 12, ta: 'டிசம்பர்', shortTa: 'டிச', en: 'December', shortEn: 'Dec' },
];

const YEARS_LIST = Array.from({ length: 16 }, (_, i) => 2020 + i); // 2020..2035

function loadHistory(): CreatedMonthlyPanchangamData[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CreatedMonthlyPanchangamData[]).slice(0, 6) : [];
  } catch {
    return [];
  }
}

export const CreatePanchangamModal: React.FC<CreatePanchangamModalProps> = ({
  open,
  inline = false,
  defaultYear,
  defaultMonth,
  deviceView = 'desktop',
  onClose,
  onToast,
}) => {
  const { lang, isEn, t } = useLanguage();

  const [selectedYear, setSelectedYear] = useState<number>(() =>
    defaultYear >= 2020 && defaultYear <= 2035 ? defaultYear : new Date().getFullYear()
  );
  const [selectedMonth, setSelectedMonth] = useState<number>(() =>
    defaultMonth >= 1 && defaultMonth <= 12 ? defaultMonth : new Date().getMonth() + 1
  );
  const [location, setLocation] = useState<string>('');
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>('');
  const [selectedCityEn, setSelectedCityEn] = useState<string>('');

  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<CreatedMonthlyPanchangamData | null>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [isRenderingPreview, setIsRenderingPreview] = useState(false);
  const [isDownloadingPng, setIsDownloadingPng] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [viewMode, setViewMode] = useState<'sheet' | 'table'>('sheet');
  const [history, setHistory] = useState<CreatedMonthlyPanchangamData[]>(loadHistory);

  const abortControllerRef = useRef<AbortController | null>(null);
  const resultSectionRef = useRef<HTMLDivElement | null>(null);

  // Sync defaults when opening if nothing is actively generated
  useEffect(() => {
    if (!open) return;
    if (!result && !isGenerating) {
      if (defaultYear >= 2020 && defaultYear <= 2035) setSelectedYear(defaultYear);
      if (defaultMonth >= 1 && defaultMonth <= 12) setSelectedMonth(defaultMonth);
    }
  }, [open, defaultYear, defaultMonth, result, isGenerating]);

  // Close on Escape (popup mode only)
  useEffect(() => {
    if (!open || inline) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isGenerating && abortControllerRef.current) {
          abortControllerRef.current.abort();
        }
        onClose?.();
      }
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [open, inline, isGenerating, onClose]);

  // Lock background scroll while popup modal is open
  useEffect(() => {
    if (!open || inline) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open, inline]);

  // Persist recent history
  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, 6)));
    } catch {
      // Ignore storage errors
    }
  }, [history]);

  // Abort pending request on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  // Re-render PNG preview whenever result or language changes
  useEffect(() => {
    if (!result) {
      setPreviewDataUrl(null);
      return;
    }
    let cancelled = false;
    setIsRenderingPreview(true);
    void generateCreatedPanchangamPng(result, lang)
      .then((res) => {
        if (!cancelled) {
          setPreviewDataUrl(res.dataUrl);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPreviewDataUrl(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsRenderingPreview(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [result, lang]);

  const selectedMonthMeta = useMemo(
    () => MONTHS_META.find((m) => m.num === selectedMonth) ?? MONTHS_META[0],
    [selectedMonth]
  );

  const handleCancelGeneration = () => {
    triggerHaptic('light');
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsGenerating(false);
    setErrorMsg(null);
    onToast(t('பஞ்சாங்கம் உருவாக்கம் ரத்து செய்யப்பட்டது', 'Panchangam creation cancelled'));
  };

  const handleCreatePanchangam = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isGenerating) return;

    triggerHaptic('medium');
    setErrorMsg(null);
    setIsGenerating(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort('timeout'), 120000);

    try {
      const response = await fetch('/api/panchangam/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          year: selectedYear,
          month: selectedMonth,
          location: location.trim() || 'சென்னை, தமிழ்நாடு',
        }),
        signal: controller.signal,
      });

      const payload = (await response.json().catch(() => ({}))) as {
        result?: CreatedMonthlyPanchangamData;
        error?: string;
      };

      if (!response.ok || !payload.result) {
        throw new Error(
          payload.error ||
            t(
              'பஞ்சாங்கத்தை உருவாக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
              'Could not create the monthly Panchangam. Please try again.'
            )
        );
      }

      const created = payload.result;
      setResult(created);
      setViewMode('sheet');
      setHistory((prev) => {
        const filtered = prev.filter(
          (item) =>
            !(
              item.year === created.year &&
              item.month === created.month &&
              item.location === created.location
            )
        );
        return [created, ...filtered].slice(0, 6);
      });

      onToast(
        t(
          `${created.monthNameTa} ${created.year} பஞ்சாங்கம் தயாரானது! PNG / PDF பதிவிறக்கலாம்.`,
          `${created.monthNameEn} ${created.year} Panchangam is ready for PNG & PDF download!`
        )
      );

      window.requestAnimationFrame(() => {
        resultSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    } catch (err) {
      if (controller.signal.aborted) {
        if (controller.signal.reason === 'timeout') {
          setErrorMsg(
            t(
              'பஞ்சாங்கக் கணக்கீடு அதிக நேரம் எடுத்துக்கொண்டது. மீண்டும் முயற்சிக்கவும்.',
              'Panchangam calculation took too long. Please try again.'
            )
          );
        }
        return;
      }
      const msg =
        err instanceof Error
          ? err.message
          : t(
              'பஞ்சாங்கத்தை உருவாக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
              'Could not create the monthly Panchangam. Please try again.'
            );
      setErrorMsg(msg);
    } finally {
      window.clearTimeout(timeoutId);
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsGenerating(false);
    }
  };

  const handleDownloadPng = async () => {
    if (!result || isDownloadingPng) return;
    triggerHaptic('light');
    setIsDownloadingPng(true);
    try {
      const { blob, filename } = await generateCreatedPanchangamPng(result, lang);
      triggerPanchangamDownload(blob, filename);
      onToast(t('பஞ்சாங்கம் PNG பதிவிறக்கப்பட்டது', 'Panchangam PNG downloaded'));
    } catch {
      onToast(t('PNG பதிவிறக்க முடியவில்லை', 'Could not download PNG'));
    } finally {
      setIsDownloadingPng(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!result || isDownloadingPdf) return;
    triggerHaptic('light');
    setIsDownloadingPdf(true);
    try {
      const { blob, filename } = await generateCreatedPanchangamPdf(result, lang);
      triggerPanchangamDownload(blob, filename);
      onToast(t('பஞ்சாங்கம் PDF பதிவிறக்கப்பட்டது', 'Panchangam PDF downloaded'));
    } catch {
      onToast(t('PDF பதிவிறக்க முடியவில்லை', 'Could not download PDF'));
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleCloseModal = () => {
    if (isGenerating && abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsGenerating(false);
    }
    onClose?.();
  };

  if (!open && !inline) return null;

  const isPhone = deviceView === 'android-phone';
  const cardRadius = deviceView === 'iphone-tablet' ? 'rounded-3xl' : 'rounded-2xl';

  const formCardBody = (
    <>
      {/* Year, Month & Location Selection Form */}
      <form onSubmit={handleCreatePanchangam} className="space-y-3.5">
        <div className="rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-3.5 sm:p-4 space-y-4">
          {/* Year Selector Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-[#F59E0B] dark:text-amber-700 shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-[#F8F4EE] dark:text-[#14110E]">
                {t('ஆண்டு & மாதம் தேர்வு செய்க', 'Select Year & Month')}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isGenerating || selectedYear <= YEARS_LIST[0]}
                onClick={() => {
                  triggerHaptic('light');
                  setSelectedYear((y) => Math.max(YEARS_LIST[0], y - 1));
                }}
                aria-label={t('முந்தைய ஆண்டு', 'Previous year')}
                className="w-9 h-9 rounded-xl bg-[#171411] hover:bg-[#312B26] dark:bg-white dark:hover:bg-amber-50 text-[#DCD4CA] dark:text-stone-700 disabled:opacity-40 flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <select
                aria-label={t('ஆண்டு', 'Year')}
                value={selectedYear}
                disabled={isGenerating}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="h-9 px-3.5 rounded-xl bg-[#171411] dark:bg-white font-mono-tabular font-extrabold text-sm text-[#F59E0B] dark:text-[#14110E] focus:outline-none focus:ring-2 focus:ring-[#F59E0B] cursor-pointer"
              >
                {YEARS_LIST.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={isGenerating || selectedYear >= YEARS_LIST[YEARS_LIST.length - 1]}
                onClick={() => {
                  triggerHaptic('light');
                  setSelectedYear((y) => Math.min(YEARS_LIST[YEARS_LIST.length - 1], y + 1));
                }}
                aria-label={t('அடுத்த ஆண்டு', 'Next year')}
                className="w-9 h-9 rounded-xl bg-[#171411] hover:bg-[#312B26] dark:bg-white dark:hover:bg-amber-50 text-[#DCD4CA] dark:text-stone-700 disabled:opacity-40 flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 12-Month Crisp Tile Grid */}
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {MONTHS_META.map((m) => {
              const isSelected = selectedMonth === m.num;
              return (
                <button
                  key={m.num}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => {
                    triggerHaptic('light');
                    setSelectedMonth(m.num);
                  }}
                  className={`rounded-xl px-2.5 py-2.5 text-center transition-all duration-150 cursor-pointer disabled:opacity-60 ${
                    isSelected
                      ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-sm scale-[1.01]'
                      : 'bg-[#171411] hover:bg-[#312B26] dark:bg-white dark:hover:bg-amber-50 text-[#F8F4EE] dark:text-[#14110E]'
                  }`}
                >
                  <div className="text-xs sm:text-[13px] font-bold leading-tight truncate">
                    {isEn ? m.en : m.ta}
                  </div>
                  <div
                    className={`text-[10px] font-mono-tabular mt-0.5 ${
                      isSelected
                        ? 'text-amber-50/90'
                        : 'text-[#B8ABA0] dark:text-stone-500'
                    }`}
                  >
                    {isEn ? m.shortTa : m.shortEn} · {String(m.num).padStart(2, '0')}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Location Field + Hover-Pausing Marquee Cities Strip */}
          <div className="space-y-2 pt-1">
            <label
              htmlFor="panchangam-location-input"
              className="flex items-center gap-1.5 text-xs font-bold text-[#DCD4CA] dark:text-stone-700"
            >
              <MapPin className="w-3.5 h-3.5 text-[#F59E0B] dark:text-amber-700" />
              {t('இடம் (விரும்பினால் மாற்றலாம்)', 'Location (optional)')}
            </label>
            <input
              id="panchangam-location-input"
              type="text"
              value={location}
              disabled={isGenerating}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={t('மாவட்டம் அல்லது ஊரைத் தேர்வு செய்க', 'Select district or enter city')}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#171411] dark:bg-white text-xs sm:text-sm font-medium text-[#F8F4EE] dark:text-[#14110E] placeholder:text-stone-500 dark:placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
            />

            <div className="pt-1">
              <LocationDropdownSelector
                selectedDistrictId={selectedDistrictId}
                selectedCityEn={selectedCityEn}
                disabled={isGenerating}
                districtSelectId="panchangam-district-select"
                citySelectId="panchangam-city-select"
                onSelectDistrict={(dist) => {
                  triggerHaptic('light');
                  if (!dist) {
                    setSelectedDistrictId('');
                    setSelectedCityEn('');
                    return;
                  }
                  setSelectedDistrictId(dist.id);
                  setSelectedCityEn('');
                  setLocation(isEn ? dist.en : dist.ta);
                }}
                onSelectCity={(city, dist) => {
                  triggerHaptic('light');
                  setSelectedCityEn(city.en);
                  const cityLabel = isEn ? city.en : city.ta;
                  const distLabel = isEn ? dist.en : dist.ta;
                  const fullValue =
                    cityLabel.toLowerCase() === distLabel.toLowerCase()
                      ? cityLabel
                      : `${cityLabel}, ${distLabel}`;
                  setLocation(fullValue);
                }}
              />
            </div>
          </div>
        </div>

        {/* Clean Loading Status Box */}
        {isGenerating && (
          <div className="rounded-xl bg-[#24201C] dark:bg-amber-50 px-4 py-3 text-xs text-[#FDE68A] dark:text-amber-950 space-y-1">
            <p className="font-bold">
              {t(
                'திருக்கணித பஞ்சாங்கக் கணக்கீடு நடைபெறுகிறது...',
                'Calculating full monthly Thirukanitha Panchangam...'
              )}
            </p>
            <p className="text-[11px] opacity-85">
              {t(
                'தமிழ் தேதி, திதி, நட்சத்திரம், யோகம், நல்ல நேரம், ராகு காலம், எமகண்டம், சந்திராஷ்டமம் மற்றும் சுப முகூர்த்த தினங்கள் அனைத்தும் துல்லியமாகத் தொகுக்கப்படுகின்றன.',
                'Compiling exact Tamil dates, Thithi, Nakshatram, Yogam, Nalla Neram, Rahu Kalam, Yamagandam, Chandrashtamam, festivals, and Subha Muhurtham dates.'
              )}
            </p>
          </div>
        )}

        {/* Error Alert */}
        {errorMsg && !isGenerating && (
          <div
            role="alert"
            className="rounded-xl bg-rose-950/60 dark:bg-rose-50 px-4 py-3 flex items-start gap-2.5 text-xs text-rose-200 dark:text-rose-800"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="font-medium leading-relaxed">{errorMsg}</span>
          </div>
        )}

        {/* Primary Create Action + Cancel While Generating */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <button
            type="submit"
            disabled={isGenerating}
            className="flex-1 min-h-[46px] px-5 py-2.5 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 disabled:opacity-60 text-white font-extrabold text-sm shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>
                  {t(
                    `${selectedMonthMeta.ta} ${selectedYear} பஞ்சாங்கம் கணக்கிடப்படுகிறது...`,
                    `Preparing ${selectedMonthMeta.en} ${selectedYear} Panchangam...`
                  )}
                </span>
              </>
            ) : (
              <span>
                {t(
                  `${selectedMonthMeta.ta} ${selectedYear} பஞ்சாங்கம் உருவாக்கு`,
                  `Create ${selectedMonthMeta.en} ${selectedYear} Panchangam`
                )}
              </span>
            )}
          </button>

          {isGenerating && (
            <button
              type="button"
              onClick={handleCancelGeneration}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
            >
              <XCircle className="w-4 h-4" />
              <span>{t('ரத்து செய்', 'Cancel')}</span>
            </button>
          )}
        </div>
      </form>
    </>
  );

  const secondarySections = (
    <>
      {/* Recently Created History Strip */}
      {history.length > 0 && !isGenerating && (
        <section
          className={`${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-lg p-4 sm:p-5 space-y-2.5`}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#DCD4CA] dark:text-stone-700">
              <History className="w-3.5 h-3.5 text-[#F59E0B] dark:text-amber-700" />
              {t('முன்பு உருவாக்கிய பஞ்சாங்கங்கள்', 'Recently Created Panchangams')}
            </span>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setHistory([]);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B8ABA0] dark:text-stone-500 hover:text-rose-400 dark:hover:text-red-600 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              {t('அழி', 'Clear')}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {history.map((item) => {
              const isCurrent = result?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setResult(item);
                    setSelectedYear(item.year);
                    setSelectedMonth(item.month);
                    setLocation(item.location);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isCurrent
                      ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-sm'
                      : 'bg-[#24201C] dark:bg-[#F3F1ED] text-[#F8F4EE] dark:text-[#14110E] hover:brightness-110 dark:hover:bg-amber-50'
                  }`}
                >
                  {isEn
                    ? `${item.monthNameEn} ${item.year}`
                    : `${item.monthNameTa} ${item.year}`}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Generated Result: Download Actions + High-Res Sheet Preview / Interactive Table */}
      {result && (
        <section
          ref={resultSectionRef}
          className={`${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-lg overflow-hidden`}
        >
          {/* Result Top Bar + Instant PNG & PDF Download Buttons */}
          <div className="bg-[#24201C] dark:bg-[#F3F1ED] px-4 py-3.5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-1.5 text-emerald-400 dark:text-emerald-700 text-xs font-bold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {t('அச்சிடத் தயார் பஞ்சாங்கம்', 'Print-Ready Monthly Panchangam')}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#F59E0B] dark:text-[#6B0F1A] truncate">
                {isEn
                  ? `${result.monthNameEn} ${result.year} · ${result.tamilYearEn}`
                  : `${result.monthNameTa} ${result.year} · ${result.tamilYearTa}`}
              </h3>
              <p className="text-[11px] font-medium text-[#B8ABA0] dark:text-stone-600 truncate">
                {isEn
                  ? `${result.tamilMonthsEn} · ${result.ayanamEn} · ${result.location}`
                  : `${result.tamilMonthsTa} · ${result.ayanamTa} · ${result.location}`}
              </p>
            </div>

            {/* Download PNG + Download PDF Buttons */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isDownloadingPng}
                onClick={() => void handleDownloadPng()}
                className="flex-1 sm:flex-none min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 disabled:opacity-60 text-white font-bold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
              >
                {isDownloadingPng ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileImage className="w-4 h-4" />
                )}
                <span>{t('PNG பதிவிறக்கு', 'Download PNG')}</span>
              </button>

              <button
                type="button"
                disabled={isDownloadingPdf}
                onClick={() => void handleDownloadPdf()}
                className="flex-1 sm:flex-none min-h-[42px] px-4 py-2 rounded-xl bg-[#6B0F1A] hover:bg-[#821523] disabled:opacity-60 text-[#FFF8F0] font-bold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
              >
                {isDownloadingPdf ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileText className="w-4 h-4" />
                )}
                <span>{t('PDF பதிவிறக்கு', 'Download PDF')}</span>
              </button>
            </div>
          </div>

          {/* View Mode Switcher (Print Sheet Preview vs Interactive Table) */}
          <div className="px-4 pt-3.5 pb-2 sm:px-6 flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-1">
              <button
                type="button"
                onClick={() => setViewMode('sheet')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'sheet'
                    ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-xs'
                    : 'text-[#DCD4CA] dark:text-stone-700 hover:text-white dark:hover:text-[#14110E]'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                {t('அச்சுத் தாள் முன்னோட்டம்', 'Print Sheet Preview')}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-xs'
                    : 'text-[#DCD4CA] dark:text-stone-700 hover:text-white dark:hover:text-[#14110E]'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                {t('தினசரி அட்டவணை', 'Daily Table')}
              </button>
            </div>
            <span className="text-[11px] font-semibold text-[#B8ABA0] dark:text-stone-500">
              {t(
                `மொத்தம் ${result.days.length} நாட்கள் · A4 அளவு`,
                `${result.days.length} Days · A4 Print Ready`
              )}
            </span>
          </div>

          {/* Preview Body */}
          <div className="p-3.5 sm:p-6 pt-2">
            {viewMode === 'sheet' ? (
              <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-2 sm:p-3 overflow-hidden">
                {isRenderingPreview || !previewDataUrl ? (
                  <div className="py-16 flex flex-col items-center justify-center gap-2 text-xs text-[#B8ABA0] dark:text-stone-500">
                    <Loader2 className="w-6 h-6 animate-spin text-[#F59E0B]" />
                    <span>
                      {t('பஞ்சாங்கத் தாள் தயாராகிறது...', 'Rendering Panchangam sheet...')}
                    </span>
                  </div>
                ) : (
                  <img
                    src={previewDataUrl}
                    alt={
                      isEn
                        ? `${result.monthNameEn} ${result.year} Tamil Panchangam`
                        : `${result.monthNameTa} ${result.year} தமிழ் பஞ்சாங்கம்`
                    }
                    className="w-full h-auto rounded-lg shadow-md"
                  />
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {/* 4 Highlight Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-[#24201C] dark:bg-amber-50 p-3">
                    <p className="text-[11px] font-extrabold text-[#F59E0B] dark:text-amber-800">
                      {t('சுப முகூர்த்த தினங்கள்', 'Subha Muhurtham Dates')}
                    </p>
                    <p className="text-xs font-medium text-[#F8F4EE] dark:text-stone-800 mt-1 leading-relaxed">
                      {isEn ? result.muhurthamDatesEn : result.muhurthamDatesTa}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#24201C] dark:bg-rose-50 p-3">
                    <p className="text-[11px] font-extrabold text-rose-300 dark:text-[#6B0F1A]">
                      {t('பௌர்ணமி & அமாவாசை', 'Pournami & Amavasai')}
                    </p>
                    <p className="text-xs font-medium text-[#F8F4EE] dark:text-stone-800 mt-1 leading-relaxed">
                      {isEn ? result.pournamiAmavasaiEn : result.pournamiAmavasaiTa}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#24201C] dark:bg-emerald-50 p-3">
                    <p className="text-[11px] font-extrabold text-emerald-300 dark:text-emerald-800">
                      {t('ஏகாதசி, பிரதோஷம் & விரதம்', 'Ekadashi, Pradosham & Vratham')}
                    </p>
                    <p className="text-xs font-medium text-[#F8F4EE] dark:text-stone-800 mt-1 leading-relaxed">
                      {isEn ? result.ekadashiPradoshamEn : result.ekadashiPradoshamTa}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#24201C] dark:bg-orange-50 p-3">
                    <p className="text-[11px] font-extrabold text-orange-300 dark:text-orange-800">
                      {t('முக்கிய பண்டிகைகள்', 'Major Festivals')}
                    </p>
                    <p className="text-xs font-medium text-[#F8F4EE] dark:text-stone-800 mt-1 leading-relaxed">
                      {isEn ? result.majorFestivalsEn : result.majorFestivalsTa}
                    </p>
                  </div>
                </div>

                {/* Responsive Scrollable Daily Panchangam Table */}
                <div className="overflow-x-auto rounded-xl">
                  <table className="w-full min-w-[780px] text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#6B0F1A] text-amber-100">
                        <th className="px-2.5 py-2.5 font-bold">{t('தேதி', 'Date')}</th>
                        <th className="px-2.5 py-2.5 font-bold">{t('தமிழ் தேதி', 'Tamil Date')}</th>
                        <th className="px-2.5 py-2.5 font-bold">{t('பக்ஷம் · திதி', 'Paksham · Thithi')}</th>
                        <th className="px-2.5 py-2.5 font-bold">{t('நட்சத்திரம்', 'Nakshatram')}</th>
                        <th className="px-2.5 py-2.5 font-bold">{t('யோகம்', 'Yogam')}</th>
                        <th className="px-2.5 py-2.5 font-bold">{t('நல்ல நேரம்', 'Nalla Neram')}</th>
                        <th className="px-2.5 py-2.5 font-bold">{t('ராகு / எமகண்டம்', 'Rahu / Yama')}</th>
                        <th className="px-2.5 py-2.5 font-bold">{t('சந்திராஷ்டமம்', 'Chandra.')}</th>
                        <th className="px-2.5 py-2.5 font-bold">{t('விசேஷம்', 'Special')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10 dark:divide-stone-200">
                      {result.days.map((row) => (
                        <tr
                          key={row.isoDate}
                          className={
                            row.isSunday
                              ? 'bg-red-950/30 dark:bg-red-50/90'
                              : row.isMuhurtham
                              ? 'bg-amber-950/30 dark:bg-amber-50/90'
                              : 'bg-[#171411] even:bg-[#1E1A16] dark:bg-white dark:even:bg-stone-50/70'
                          }
                        >
                          <td
                            className={`px-2.5 py-2 font-mono-tabular font-extrabold whitespace-nowrap ${
                              row.isSunday
                                ? 'text-rose-400 dark:text-red-700'
                                : 'text-[#F8F4EE] dark:text-stone-900'
                            }`}
                          >
                            {String(row.day).padStart(2, '0')}{' '}
                            {isEn ? row.weekdayEn : row.weekdayShortTa}
                          </td>
                          <td className="px-2.5 py-2 font-semibold whitespace-nowrap">
                            {isEn ? row.tamilDateEn : row.tamilDateTa}
                          </td>
                          <td className="px-2.5 py-2">
                            <div className="text-[10px] text-[#B8ABA0] dark:text-stone-500">
                              {isEn ? row.pakshamEn : row.pakshamTa}
                            </div>
                            <div className="font-semibold">
                              {isEn ? row.thithiEn : row.thithiTa}
                            </div>
                          </td>
                          <td className="px-2.5 py-2 font-semibold whitespace-nowrap">
                            {isEn ? row.nakshatramEn : row.nakshatramTa}
                          </td>
                          <td className="px-2.5 py-2 whitespace-nowrap">
                            {isEn ? row.yogamEn : row.yogamTa}
                          </td>
                          <td className="px-2.5 py-2 font-mono-tabular text-[11px] font-semibold text-emerald-400 dark:text-emerald-700 whitespace-nowrap">
                            {row.nallaNeram}
                          </td>
                          <td className="px-2.5 py-2 font-mono-tabular text-[10.5px] whitespace-nowrap">
                            <div className="text-rose-400 dark:text-red-700">
                              {t('ரா:', 'R:')} {row.rahuKalam}
                            </div>
                            <div className="text-[#B8ABA0] dark:text-stone-500">
                              {t('எ:', 'Y:')} {row.yamagandam}
                            </div>
                          </td>
                          <td className="px-2.5 py-2 whitespace-nowrap">
                            {isEn ? row.chandrashtamamEn : row.chandrashtamamTa}
                          </td>
                          <td className="px-2.5 py-2 font-semibold text-[#F59E0B] dark:text-[#6B0F1A]">
                            {row.isMuhurtham ? '★ ' : ''}
                            {isEn ? row.specialEn : row.specialTa}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </>
  );

  if (inline) {
    return (
      <div className="space-y-4">
        <section
          className={`${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-lg p-4 sm:p-6 space-y-4`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-11 h-11 rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] flex items-center justify-center shrink-0">
              <PanchangamCreateRealisticIcon className="w-7 h-7" />
            </span>
            <div className="min-w-0">
              <h2
                id="create-panchangam-modal-title"
                className="text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug break-words"
              >
                {t('பஞ்சாங்கம் உருவாக்கு', 'Create Panchangam')}
              </h2>
              <p className="text-xs sm:text-sm text-[#B8ABA0] dark:text-stone-600 leading-snug">
                {t(
                  'மாதாந்திர திருக்கணித பஞ்சாங்கம் · PDF & PNG பதிவிறக்கம்',
                  'Monthly Thirukanitha Tamil Panchangam · PDF & PNG Download'
                )}
              </p>
            </div>
          </div>

          {formCardBody}
        </section>

        {secondarySections}
      </div>
    );
  }

  const innerContent = (
    <div
      className={`relative w-full ${
        isPhone ? 'max-w-lg' : 'max-w-4xl'
      } max-h-[92vh] flex flex-col rounded-2xl bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-2xl overflow-hidden`}
    >
      {/* Royal Maroon Header (Popup mode only) */}
      <div className="shrink-0 bg-gradient-to-r from-[#580B14] via-[#6B0F1A] to-[#580B14] text-[#FFF8F0] px-4 py-3.5 sm:px-6 sm:py-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-black/20 flex items-center justify-center shrink-0">
            <PanchangamCreateRealisticIcon className="w-7 h-7" />
          </span>
          <div className="min-w-0">
            <h2
              id="create-panchangam-modal-title"
              className="text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug text-white truncate"
            >
              {t('பஞ்சாங்கம் உருவாக்கு', 'Create Panchangam')}
            </h2>
            <p className="text-[11px] sm:text-xs text-[#FDE8E8]/85 truncate">
              {t(
                'மாதாந்திர திருக்கணித பஞ்சாங்கம் · PDF & PNG பதிவிறக்கம்',
                'Monthly Thirukanitha Tamil Panchangam · PDF & PNG Download'
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleCloseModal}
          aria-label={t('மூடு', 'Close')}
          className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-3.5 py-4 sm:px-6 sm:py-5 space-y-5">
        {formCardBody}
        {secondarySections}
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-panchangam-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isGenerating) {
          handleCloseModal();
        }
      }}
    >
      {innerContent}
    </div>
  );
};
