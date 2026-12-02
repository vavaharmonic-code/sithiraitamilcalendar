import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  HeartHandshake,
  ListChecks,
  MinusCircle,
  Share2,
  X,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useShareImage } from '../contexts/ShareImageContext';
import { RASI_LIST } from '../data/tamilAstrologyData';
import {
  evaluateThirumanaPorutham,
  getAllMatchesForPerson,
  getStarsForRasi,
  type AllMatchItem,
  type PoruthamStatus,
} from '../data/thirumanaPorutham';
import { triggerHaptic } from '../utils/haptics';
import { PoruthamRealisticIcon } from './RealisticIcons';

interface ThirumanaPoruthamModalProps {
  open: boolean;
  inline?: boolean;
  deviceView?: 'android-phone' | 'iphone-tablet' | 'desktop';
  onClose?: () => void;
  onToast: (msg: string) => void;
}

type ModalTab = 'couple' | 'all-stars';
type MatchFilter = 'all' | 'best' | 'good';

export const ThirumanaPoruthamModal: React.FC<ThirumanaPoruthamModalProps> = ({
  open,
  inline = false,
  deviceView = 'desktop',
  onClose,
}) => {
  const { isEn, t } = useLanguage();
  const { openShareImage } = useShareImage();
  const [activeTab, setActiveTab] = useState<ModalTab>('couple');

  // Bride (மணமகள்) state
  const [brideName, setBrideName] = useState<string>('');
  const [brideRasiId, setBrideRasiId] = useState<string>('rishabam');
  const [brideStarIndex, setBrideStarIndex] = useState<number>(3); // ரோகிணி

  // Groom (மணமகன்) state
  const [groomName, setGroomName] = useState<string>('');
  const [groomRasiId, setGroomRasiId] = useState<string>('makaram');
  const [groomStarIndex, setGroomStarIndex] = useState<number>(21); // திருவோணம்

  // All-Stars Explorer state
  const [explorerRole, setExplorerRole] = useState<'bride' | 'groom'>('bride');
  const [matchFilter, setMatchFilter] = useState<MatchFilter>('all');
  const [filterRasiId, setFilterRasiId] = useState<string>('all');

  const reportRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open || inline) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [open, inline, onClose]);

  // Lock background page scroll while popup modal is open
  useEffect(() => {
    if (!open || inline) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open, inline]);

  const brideStars = useMemo(() => getStarsForRasi(brideRasiId), [brideRasiId]);
  const groomStars = useMemo(() => getStarsForRasi(groomRasiId), [groomRasiId]);

  const handleBrideRasiChange = (nextRasiId: string) => {
    setBrideRasiId(nextRasiId);
    const stars = getStarsForRasi(nextRasiId);
    if (stars.length > 0 && !stars.some((s) => s.index === brideStarIndex)) {
      setBrideStarIndex(stars[0].index);
    }
  };

  const handleGroomRasiChange = (nextRasiId: string) => {
    setGroomRasiId(nextRasiId);
    const stars = getStarsForRasi(nextRasiId);
    if (stars.length > 0 && !stars.some((s) => s.index === groomStarIndex)) {
      setGroomStarIndex(stars[0].index);
    }
  };

  const handleSwapDetails = () => {
    triggerHaptic('light');
    const prevBrideName = brideName;
    const prevBrideRasi = brideRasiId;
    const prevBrideStar = brideStarIndex;
    setBrideName(groomName);
    setBrideRasiId(groomRasiId);
    setBrideStarIndex(groomStarIndex);
    setGroomName(prevBrideName);
    setGroomRasiId(prevBrideRasi);
    setGroomStarIndex(prevBrideStar);
  };

  const report = useMemo(
    () =>
      evaluateThirumanaPorutham({
        brideName,
        brideRasiId,
        brideStarIndex,
        groomName,
        groomRasiId,
        groomStarIndex,
      }),
    [brideName, brideRasiId, brideStarIndex, groomName, groomRasiId, groomStarIndex]
  );

  const allMatches = useMemo(() => {
    const base = getAllMatchesForPerson({
      role: explorerRole,
      rasiId: explorerRole === 'bride' ? brideRasiId : groomRasiId,
      starIndex: explorerRole === 'bride' ? brideStarIndex : groomStarIndex,
    });
    return base.filter((item) => {
      if (filterRasiId !== 'all' && item.rasiId !== filterRasiId) return false;
      if (matchFilter === 'best') return item.verdictLevel === 'best';
      if (matchFilter === 'good') {
        return item.verdictLevel === 'best' || item.verdictLevel === 'good';
      }
      return true;
    });
  }, [
    explorerRole,
    brideRasiId,
    brideStarIndex,
    groomRasiId,
    groomStarIndex,
    filterRasiId,
    matchFilter,
  ]);

  const handleSelectMatchItem = (item: AllMatchItem) => {
    triggerHaptic('light');
    if (explorerRole === 'bride') {
      setGroomRasiId(item.rasiId);
      setGroomStarIndex(item.starIndex);
    } else {
      setBrideRasiId(item.rasiId);
      setBrideStarIndex(item.starIndex);
    }
    setActiveTab('couple');
    window.requestAnimationFrame(() => {
      reportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleShareReport = () => {
    triggerHaptic('light');
    const lines = isEn
      ? [
          'Marriage Matching Report · Sithirai Tamil Calendar',
          `Bride: ${report.brideNameEn} (${report.brideRasiNameEn} · ${report.brideStar.nameEn})`,
          `Groom: ${report.groomNameEn} (${report.groomRasiNameEn} · ${report.groomStar.nameEn})`,
          `Total Porutham: ${report.matchedCount} / 10 (${report.verdictEn})`,
          '',
          ...report.criteria.map((c) => `${c.nameEn}: ${c.statusEn}`),
        ]
      : [
          'திருமணப் பொருத்த அறிக்கை · சித்திரை தமிழ் நாட்காட்டி',
          `மணமகள்: ${report.brideName} (${report.brideRasiNameTa} · ${report.brideStar.nameTa})`,
          `மணமகன்: ${report.groomName} (${report.groomRasiNameTa} · ${report.groomStar.nameTa})`,
          `மொத்தப் பொருத்தம்: ${report.matchedCount} / 10 (${report.verdictTa})`,
          '',
          ...report.criteria.map((c) => `${c.nameTa}: ${c.statusTa}`),
        ];

    openShareImage({
      kind: 'porutham',
      title: t('திருமணப் பொருத்த அறிக்கை', 'Marriage Matching Report'),
      filenameBase: `thirumana-porutham-${brideRasiId}-${groomRasiId}`,
      fallbackText: lines.join('\n'),
      report,
    });
  };

  if (!open && !inline) return null;

  const isCompactPhone = deviceView === 'android-phone';
  const cardRadius = deviceView === 'iphone-tablet' ? 'rounded-3xl' : 'rounded-2xl';
  const modalWidthClass = isCompactPhone
    ? 'max-w-[calc(100vw-16px)] sm:max-w-[500px]'
    : deviceView === 'iphone-tablet'
    ? 'max-w-[calc(100vw-24px)] md:max-w-2xl'
    : 'max-w-[calc(100vw-16px)] sm:max-w-2xl lg:max-w-3xl';

  const twoColGridClass = isCompactPhone ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2';
  const coupleInputGridClass = isCompactPhone ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2';

  const statusVisual = (status: PoruthamStatus) => {
    if (status === 'uttamam') {
      return {
        icon: <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />,
        textClass: 'text-emerald-400 dark:text-emerald-700',
      };
    }
    if (status === 'mathimam') {
      return {
        icon: <MinusCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#F59E0B] dark:text-amber-600 shrink-0" />,
        textClass: 'text-[#F59E0B] dark:text-amber-700',
      };
    }
    return {
      icon: <XCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-400 dark:text-rose-600 shrink-0" />,
      textClass: 'text-rose-400 dark:text-rose-700',
    };
  };

  const verdictColorClass =
    report.verdictLevel === 'best'
      ? 'text-emerald-400 dark:text-emerald-700'
      : report.verdictLevel === 'good'
      ? 'text-[#F59E0B] dark:text-amber-700'
      : report.verdictLevel === 'moderate'
      ? 'text-sky-400 dark:text-sky-700'
      : 'text-rose-400 dark:text-rose-700';

  const activeExplorerRasi =
    RASI_LIST.find((r) => r.id === (explorerRole === 'bride' ? brideRasiId : groomRasiId)) ??
    RASI_LIST[0];
  const activeExplorerStar = explorerRole === 'bride' ? report.brideStar : report.groomStar;
  const activeExplorerStars = explorerRole === 'bride' ? brideStars : groomStars;

  const innerContent = (
    <div
      className={
        inline
          ? `w-full ${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-lg overflow-hidden`
          : `w-full ${modalWidthClass} max-h-[90dvh] rounded-2xl bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-2xl overflow-hidden flex flex-col`
      }
    >
      {inline ? (
        <div className="px-4 pt-4 sm:px-6 sm:pt-6 flex items-center gap-3 min-w-0 shrink-0">
          <span className="w-11 h-11 rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] flex items-center justify-center shrink-0">
            <PoruthamRealisticIcon className="w-7 h-7" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug break-words">
              {t('திருமணப் பொருத்தம்', 'Marriage Matching (Porutham)')}
            </h2>
            <p className="text-xs sm:text-sm text-[#B8ABA0] dark:text-stone-600 leading-snug">
              {t(
                'மணமகன் · மணமகள் ராசி & நட்சத்திரப் பொருத்தம்',
                'Bride & Groom Rasi & Nakshatram Compatibility'
              )}
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-[#6B0F1A] text-[#FFF8F0] px-3 py-2.5 sm:px-5 sm:py-3.5 flex items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#4E0B14] flex items-center justify-center shrink-0">
              <HeartHandshake className="w-4 h-4 sm:w-5 sm:h-5 text-[#FCD34D]" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug truncate">
                {t('திருமணப் பொருத்தம்', 'Marriage Matching (Porutham)')}
              </h2>
              <p className="text-[clamp(10px,2.5vw,12px)] text-[#FDE8E8]/85 leading-snug truncate">
                {t(
                  'மணமகன் · மணமகள் ராசி & நட்சத்திரப் பொருத்தம்',
                  'Bride & Groom Rasi & Nakshatram Compatibility'
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onClose?.()}
            aria-label={t('மூடு', 'Close')}
            className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#4E0B14] hover:bg-[#821625] text-[#FFF8F0] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      )}

        {/* Segmented Tab Switcher — Zero Overflow on 320px–1440px */}
        <div className={inline ? 'px-4 pt-3.5 sm:px-6 sm:pt-4 shrink-0' : 'px-3 pt-2.5 sm:px-5 sm:pt-3 shrink-0'}>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#24201C] dark:bg-[#F3F1ED]">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setActiveTab('couple');
              }}
              className={`min-w-0 min-h-[38px] sm:min-h-[42px] px-2 sm:px-3 py-1.5 rounded-lg text-[clamp(10.5px,2.8vw,13.5px)] font-semibold flex items-center justify-center gap-1 sm:gap-1.5 leading-tight transition-all cursor-pointer ${
                activeTab === 'couple'
                  ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-sm'
                  : 'text-[#DCD4CA] dark:text-stone-700 hover:text-white dark:hover:text-[#14110E]'
              }`}
            >
              <HeartHandshake className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="truncate">{t('ஜோடி பொருத்தம்', 'Couple Match')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setActiveTab('all-stars');
              }}
              className={`min-w-0 min-h-[38px] sm:min-h-[42px] px-2 sm:px-3 py-1.5 rounded-lg text-[clamp(10.5px,2.8vw,13.5px)] font-semibold flex items-center justify-center gap-1 sm:gap-1.5 leading-tight transition-all cursor-pointer ${
                activeTab === 'all-stars'
                  ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-sm'
                  : 'text-[#DCD4CA] dark:text-stone-700 hover:text-white dark:hover:text-[#14110E]'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="truncate min-[440px]:hidden">
                {t('அனைத்து நட்சத்திரம்', 'All Stars')}
              </span>
              <span className="hidden min-[440px]:inline truncate">
                {t('அனைத்து ராசி & நட்சத்திரம்', 'All Rasi & Stars')}
              </span>
            </button>
          </div>
        </div>

      {/* Body */}
      <div
        className={
          inline
            ? 'px-4 py-4 sm:px-6 sm:py-5 space-y-3.5 sm:space-y-4'
            : 'flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-3 py-3 sm:px-5 sm:py-4 space-y-3.5 sm:space-y-4'
        }
      >
          {activeTab === 'couple' ? (
            <>
              {/* Bride & Groom Input Cards */}
              <div className={`grid ${coupleInputGridClass} gap-3`}>
                {/* மணமகள் (Bride) */}
                <div className="min-w-0 rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-3 sm:p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                    <h3 className="text-[clamp(12px,3.2vw,14px)] font-bold text-[#F59E0B] dark:text-[#6B0F1A]">
                      {t('மணமகள் விவரம்', 'Bride Details')}
                    </h3>
                    <span className="text-[clamp(10px,2.4vw,11.5px)] text-[#B8ABA0] dark:text-stone-500 truncate">
                      {isEn
                        ? `${report.brideStar.ganaEn} · ${report.brideStar.yoniEn}`
                        : `${report.brideStar.ganaTa} · ${report.brideStar.yoni}`}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="porutham-bride-name"
                      className="block text-[clamp(10.5px,2.6vw,12px)] font-medium text-[#DCD4CA] dark:text-stone-700"
                    >
                      {t('மணமகள் பெயர்', 'Bride Name')}
                    </label>
                    <input
                      id="porutham-bride-name"
                      type="text"
                      value={brideName}
                      onChange={(e) => setBrideName(e.target.value)}
                      placeholder={t('மணமகள் பெயர்', 'Bride name')}
                      className="w-full min-w-0 min-h-[38px] sm:min-h-[42px] rounded-xl bg-[#171411] dark:bg-white text-[#F8F4EE] dark:text-[#14110E] placeholder:text-stone-500 dark:placeholder:text-stone-400 px-3 py-1.5 text-[clamp(12px,3vw,14px)] shadow-sm focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
                    />
                  </div>

                  <div className="grid grid-cols-1 min-[350px]:grid-cols-2 gap-2">
                    <div className="min-w-0 space-y-1">
                      <label
                        htmlFor="porutham-bride-rasi"
                        className="block text-[clamp(10.5px,2.6vw,12px)] font-medium text-[#DCD4CA] dark:text-stone-700"
                      >
                        {t('ராசி', 'Rasi')}
                      </label>
                      <select
                        id="porutham-bride-rasi"
                        value={brideRasiId}
                        onChange={(e) => handleBrideRasiChange(e.target.value)}
                        className="w-full min-w-0 min-h-[38px] sm:min-h-[42px] rounded-xl bg-[#171411] dark:bg-white text-[#F8F4EE] dark:text-[#14110E] px-2 py-1.5 text-[clamp(11.5px,2.9vw,13.5px)] font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
                      >
                        {RASI_LIST.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.symbol} {isEn ? r.nameEn : r.nameTa}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="min-w-0 space-y-1">
                      <label
                        htmlFor="porutham-bride-star"
                        className="block text-[clamp(10.5px,2.6vw,12px)] font-medium text-[#DCD4CA] dark:text-stone-700"
                      >
                        {t('நட்சத்திரம்', 'Nakshatram')}
                      </label>
                      <select
                        id="porutham-bride-star"
                        value={brideStarIndex}
                        onChange={(e) => setBrideStarIndex(Number(e.target.value))}
                        className="w-full min-w-0 min-h-[38px] sm:min-h-[42px] rounded-xl bg-[#171411] dark:bg-white text-[#F8F4EE] dark:text-[#14110E] px-2 py-1.5 text-[clamp(11.5px,2.9vw,13.5px)] font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
                      >
                        {brideStars.map((s) => (
                          <option key={s.index} value={s.index}>
                            {isEn ? s.nameEn : s.nameTa}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* மணமகன் (Groom) */}
                <div className="min-w-0 rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-3 sm:p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                    <h3 className="text-[clamp(12px,3.2vw,14px)] font-bold text-[#F59E0B] dark:text-[#6B0F1A]">
                      {t('மணமகன் விவரம்', 'Groom Details')}
                    </h3>
                    <span className="text-[clamp(10px,2.4vw,11.5px)] text-[#B8ABA0] dark:text-stone-500 truncate">
                      {isEn
                        ? `${report.groomStar.ganaEn} · ${report.groomStar.yoniEn}`
                        : `${report.groomStar.ganaTa} · ${report.groomStar.yoni}`}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="porutham-groom-name"
                      className="block text-[clamp(10.5px,2.6vw,12px)] font-medium text-[#DCD4CA] dark:text-stone-700"
                    >
                      {t('மணமகன் பெயர்', 'Groom Name')}
                    </label>
                    <input
                      id="porutham-groom-name"
                      type="text"
                      value={groomName}
                      onChange={(e) => setGroomName(e.target.value)}
                      placeholder={t('மணமகன் பெயர்', 'Groom name')}
                      className="w-full min-w-0 min-h-[38px] sm:min-h-[42px] rounded-xl bg-[#171411] dark:bg-white text-[#F8F4EE] dark:text-[#14110E] placeholder:text-stone-500 dark:placeholder:text-stone-400 px-3 py-1.5 text-[clamp(12px,3vw,14px)] shadow-sm focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
                    />
                  </div>

                  <div className="grid grid-cols-1 min-[350px]:grid-cols-2 gap-2">
                    <div className="min-w-0 space-y-1">
                      <label
                        htmlFor="porutham-groom-rasi"
                        className="block text-[clamp(10.5px,2.6vw,12px)] font-medium text-[#DCD4CA] dark:text-stone-700"
                      >
                        {t('ராசி', 'Rasi')}
                      </label>
                      <select
                        id="porutham-groom-rasi"
                        value={groomRasiId}
                        onChange={(e) => handleGroomRasiChange(e.target.value)}
                        className="w-full min-w-0 min-h-[38px] sm:min-h-[42px] rounded-xl bg-[#171411] dark:bg-white text-[#F8F4EE] dark:text-[#14110E] px-2 py-1.5 text-[clamp(11.5px,2.9vw,13.5px)] font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
                      >
                        {RASI_LIST.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.symbol} {isEn ? r.nameEn : r.nameTa}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="min-w-0 space-y-1">
                      <label
                        htmlFor="porutham-groom-star"
                        className="block text-[clamp(10.5px,2.6vw,12px)] font-medium text-[#DCD4CA] dark:text-stone-700"
                      >
                        {t('நட்சத்திரம்', 'Nakshatram')}
                      </label>
                      <select
                        id="porutham-groom-star"
                        value={groomStarIndex}
                        onChange={(e) => setGroomStarIndex(Number(e.target.value))}
                        className="w-full min-w-0 min-h-[38px] sm:min-h-[42px] rounded-xl bg-[#171411] dark:bg-white text-[#F8F4EE] dark:text-[#14110E] px-2 py-1.5 text-[clamp(11.5px,2.9vw,13.5px)] font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
                      >
                        {groomStars.map((s) => (
                          <option key={s.index} value={s.index}>
                            {isEn ? s.nameEn : s.nameTa}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleSwapDetails}
                  className="min-h-[38px] px-2.5 sm:px-3.5 py-1.5 rounded-xl bg-[#24201C] hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:hover:bg-[#E7E3DC] text-[clamp(10.5px,2.7vw,12.5px)] font-semibold text-[#DCD4CA] dark:text-stone-700 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('இடமாற்று', 'Swap')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleShareReport}
                  className="min-h-[38px] px-3 sm:px-3.5 py-1.5 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white text-[clamp(10.5px,2.7vw,12.5px)] font-semibold inline-flex items-center gap-1.5 shadow-sm transition-all whitespace-nowrap cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('அறிக்கையைப் பகிர் (PNG)', 'Share Report (PNG)')}</span>
                </button>
              </div>

              {/* Overall Verdict Summary */}
              <div
                ref={reportRef}
                className="min-w-0 rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-3.5 sm:p-4 space-y-2.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-white/10 dark:border-stone-300/70">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="text-[clamp(10.5px,2.7vw,12.5px)] text-[#B8ABA0] dark:text-stone-600 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-snug break-words">
                      <span className="font-semibold text-[#F8F4EE] dark:text-[#14110E]">
                        {isEn ? report.brideNameEn : report.brideName}
                      </span>
                      <span>
                        ({isEn ? report.brideRasiNameEn : report.brideRasiNameTa} ·{' '}
                        {isEn ? report.brideStar.nameEn : report.brideStar.nameTa})
                      </span>
                      <span aria-hidden="true">×</span>
                      <span className="font-semibold text-[#F8F4EE] dark:text-[#14110E]">
                        {isEn ? report.groomNameEn : report.groomName}
                      </span>
                      <span>
                        ({isEn ? report.groomRasiNameEn : report.groomRasiNameTa} ·{' '}
                        {isEn ? report.groomStar.nameEn : report.groomStar.nameTa})
                      </span>
                    </div>
                    <h3
                      className={`text-[clamp(14px,3.6vw,18px)] font-bold leading-snug ${verdictColorClass}`}
                    >
                      {isEn ? report.verdictEn : report.verdictTa}
                    </h3>
                  </div>

                  <div className="flex items-baseline gap-1 sm:text-right shrink-0">
                    <span className="text-[clamp(22px,5.5vw,30px)] font-extrabold font-mono-tabular text-[#F59E0B] dark:text-[#6B0F1A]">
                      {report.matchedCount}
                    </span>
                    <span className="text-[clamp(11px,2.7vw,13px)] font-mono-tabular text-[#B8ABA0] dark:text-stone-600">
                      {t('/ 10 பொருத்தங்கள்', '/ 10 Poruthams')}
                    </span>
                  </div>
                </div>

                <p className="text-[clamp(11px,2.8vw,13px)] leading-relaxed text-[#DCD4CA] dark:text-stone-700 break-words">
                  {isEn ? report.summaryEn : report.summaryTa}
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[clamp(10.5px,2.6vw,12px)] text-[#B8ABA0] dark:text-stone-600 pt-0.5 leading-snug">
                  <span>
                    {t('ரஜ்ஜு:', 'Rajju:')}{' '}
                    <strong
                      className={
                        report.rajjuMatched
                          ? 'text-emerald-400 dark:text-emerald-700'
                          : 'text-rose-400 dark:text-rose-700'
                      }
                    >
                      {report.rajjuMatched
                        ? t('பொருந்தும்', 'Matched')
                        : t('ஏக ரஜ்ஜு', 'Same Rajju')}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {t('நாடி:', 'Nadi:')}{' '}
                    <strong className="text-[#F8F4EE] dark:text-[#14110E]">
                      {isEn ? report.brideStar.nadiEn : report.brideStar.nadiTa} /{' '}
                      {isEn ? report.groomStar.nadiEn : report.groomStar.nadiTa} (
                      {report.nadiMatched
                        ? t('உத்தமம்', 'Good')
                        : t('ஏக நாடி', 'Same Nadi')}
                      )
                    </strong>
                  </span>
                </div>
              </div>

              {/* 10 Porutham Detailed Breakdown */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-[clamp(11.5px,3vw,14px)] font-bold text-[#F8F4EE] dark:text-[#14110E]">
                    {t('பத்துப் பொருத்த விவரங்கள்', '10 Porutham Breakdown')}
                  </h4>
                  <span className="text-[clamp(10.5px,2.5vw,12px)] font-mono-tabular text-[#B8ABA0] dark:text-stone-500 shrink-0">
                    {t('உத்தமம்:', 'Excellent:')} {report.uttamamCount}
                  </span>
                </div>

                <div className={`grid ${twoColGridClass} gap-2`}>
                  {report.criteria.map((c) => {
                    const vis = statusVisual(c.status);
                    return (
                      <div
                        key={c.id}
                        className="min-w-0 rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-3 space-y-1"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[clamp(11.5px,2.9vw,13px)] font-bold text-[#F8F4EE] dark:text-[#14110E] leading-snug min-w-0 break-words">
                            {isEn ? c.nameEn : c.nameTa}
                            {c.isEssential && (
                              <span className="ml-1 text-[10px] font-medium text-[#F59E0B] dark:text-[#6B0F1A]">
                                ★
                              </span>
                            )}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 text-[clamp(10.5px,2.6vw,12px)] font-bold whitespace-nowrap shrink-0 ${vis.textClass}`}
                          >
                            {vis.icon}
                            <span>{isEn ? c.statusEn : c.statusTa}</span>
                          </span>
                        </div>
                        <p className="text-[clamp(10.5px,2.6vw,12px)] leading-relaxed text-[#B8ABA0] dark:text-stone-600 break-words">
                          {isEn ? c.detailEn : c.detailTa}
                        </p>
                      </div>
                    );
                  })}
                </div>
                <p className="text-[clamp(10px,2.5vw,11.5px)] leading-snug text-[#B8ABA0] dark:text-stone-500 pt-0.5">
                  {t(
                    '★ தினம், கணம், யோனி, ராசி மற்றும் ரஜ்ஜு ஆகிய ஐந்தும் மிக முக்கியப் பொருத்தங்கள்.',
                    '★ Dinam, Ganam, Yoni, Rasi, and Rajju are the five primary essential Poruthams.'
                  )}
                </p>
              </div>
            </>
          ) : (
            /* Tab 2: All Rasi & Nakshatram Compatibility Explorer */
            <div className="space-y-3.5">
              {/* Role & Base Person Selector */}
              <div className="min-w-0 rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-3 sm:p-4 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="grid grid-cols-2 w-full sm:w-auto sm:inline-grid rounded-xl bg-[#171411] dark:bg-white p-1 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setExplorerRole('bride');
                      }}
                      className={`min-w-0 min-h-[34px] px-2 sm:px-3 py-1 rounded-lg text-[clamp(10.5px,2.7vw,12px)] font-semibold leading-tight text-center transition-all cursor-pointer ${
                        explorerRole === 'bride'
                          ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-sm'
                          : 'text-[#DCD4CA] dark:text-stone-700'
                      }`}
                    >
                      {t('மணமகளுக்கு வரன்', 'Groom for Bride')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setExplorerRole('groom');
                      }}
                      className={`min-w-0 min-h-[34px] px-2 sm:px-3 py-1 rounded-lg text-[clamp(10.5px,2.7vw,12px)] font-semibold leading-tight text-center transition-all cursor-pointer ${
                        explorerRole === 'groom'
                          ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-sm'
                          : 'text-[#DCD4CA] dark:text-stone-700'
                      }`}
                    >
                      {t('மணமகனுக்கு பெண்', 'Bride for Groom')}
                    </button>
                  </div>

                  <span className="text-[clamp(10.5px,2.6vw,12px)] text-[#B8ABA0] dark:text-stone-600 leading-snug break-words">
                    {t('தேர்ந்தெடுக்கப்பட்டது:', 'Selected:')}{' '}
                    <strong className="text-[#F8F4EE] dark:text-[#14110E]">
                      {isEn ? activeExplorerRasi.nameEn : activeExplorerRasi.nameTa} ·{' '}
                      {isEn ? activeExplorerStar.nameEn : activeExplorerStar.nameTa}
                    </strong>
                  </span>
                </div>

                {/* Dropdown Filters — Clean 2+1 Phone Grid / 3-Col Tablet & Desktop */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <div className="min-w-0 space-y-1">
                    <label
                      htmlFor="explorer-rasi"
                      className="block text-[clamp(10px,2.5vw,11.5px)] font-medium text-[#DCD4CA] dark:text-stone-700 truncate"
                    >
                      {explorerRole === 'bride'
                        ? t('மணமகள் ராசி', 'Bride Rasi')
                        : t('மணமகன் ராசி', 'Groom Rasi')}
                    </label>
                    <select
                      id="explorer-rasi"
                      value={explorerRole === 'bride' ? brideRasiId : groomRasiId}
                      onChange={(e) =>
                        explorerRole === 'bride'
                          ? handleBrideRasiChange(e.target.value)
                          : handleGroomRasiChange(e.target.value)
                      }
                      className="w-full min-w-0 min-h-[38px] rounded-xl bg-[#171411] dark:bg-white text-[#F8F4EE] dark:text-[#14110E] px-2 py-1.5 text-[clamp(11px,2.8vw,13px)] font-medium focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
                    >
                      {RASI_LIST.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.symbol} {isEn ? r.nameEn : r.nameTa}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="min-w-0 space-y-1">
                    <label
                      htmlFor="explorer-star"
                      className="block text-[clamp(10px,2.5vw,11.5px)] font-medium text-[#DCD4CA] dark:text-stone-700 truncate"
                    >
                      {explorerRole === 'bride'
                        ? t('மணமகள் நட்சத்திரம்', 'Bride Star')
                        : t('மணமகன் நட்சத்திரம்', 'Groom Star')}
                    </label>
                    <select
                      id="explorer-star"
                      value={explorerRole === 'bride' ? brideStarIndex : groomStarIndex}
                      onChange={(e) =>
                        explorerRole === 'bride'
                          ? setBrideStarIndex(Number(e.target.value))
                          : setGroomStarIndex(Number(e.target.value))
                      }
                      className="w-full min-w-0 min-h-[38px] rounded-xl bg-[#171411] dark:bg-white text-[#F8F4EE] dark:text-[#14110E] px-2 py-1.5 text-[clamp(11px,2.8vw,13px)] font-medium focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
                    >
                      {activeExplorerStars.map((s) => (
                        <option key={s.index} value={s.index}>
                          {isEn ? s.nameEn : s.nameTa}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="min-w-0 col-span-2 sm:col-span-1 space-y-1">
                    <label
                      htmlFor="explorer-filter-rasi"
                      className="block text-[clamp(10px,2.5vw,11.5px)] font-medium text-[#DCD4CA] dark:text-stone-700 truncate"
                    >
                      {explorerRole === 'bride'
                        ? t('வரன் ராசி வடிகட்டி', 'Filter Groom Rasi')
                        : t('பெண் ராசி வடிகட்டி', 'Filter Bride Rasi')}
                    </label>
                    <select
                      id="explorer-filter-rasi"
                      value={filterRasiId}
                      onChange={(e) => setFilterRasiId(e.target.value)}
                      className="w-full min-w-0 min-h-[38px] rounded-xl bg-[#171411] dark:bg-white text-[#F8F4EE] dark:text-[#14110E] px-2 py-1.5 text-[clamp(11px,2.8vw,13px)] font-medium focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
                    >
                      <option value="all">{t('அனைத்து 12 ராசிகள்', 'All 12 Rasis')}</option>
                      {RASI_LIST.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.symbol} {isEn ? r.nameEn : r.nameTa}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Quality Filter Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: t('அனைத்தும்', 'All') },
                        { id: 'best', label: t('மிக உத்தமம்', 'Best Match') },
                        { id: 'good', label: t('உத்தமம் (6+)', 'Good (6+)') },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setMatchFilter(f.id);
                        }}
                        className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[clamp(10px,2.6vw,12px)] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          matchFilter === f.id
                            ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white'
                            : 'bg-[#171411] dark:bg-white text-[#DCD4CA] dark:text-stone-700'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <span className="text-[clamp(10px,2.5vw,11.5px)] font-mono-tabular text-[#B8ABA0] dark:text-stone-500 whitespace-nowrap">
                    {isEn ? `${allMatches.length} matches` : `${allMatches.length} இணைப்புகள்`}
                  </span>
                </div>
              </div>

              {/* All Rasi & Nakshatram Cards */}
              {allMatches.length === 0 ? (
                <div className="rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-5 text-center text-[clamp(11px,2.8vw,13px)] text-[#B8ABA0] dark:text-stone-600">
                  {t(
                    'இந்த வடிகட்டியில் பொருத்தங்கள் இல்லை. ‘அனைத்தும்’ என்பதைத் தேர்ந்தெடுத்துப் பார்க்கவும்.',
                    'No matches under this filter. Select “All” to view all combinations.'
                  )}
                </div>
              ) : (
                <div className={`grid ${twoColGridClass} gap-2`}>
                  {allMatches.map((item) => {
                    const levelColor =
                      item.verdictLevel === 'best'
                        ? 'text-emerald-400 dark:text-emerald-700'
                        : item.verdictLevel === 'good'
                        ? 'text-[#F59E0B] dark:text-amber-700'
                        : item.verdictLevel === 'moderate'
                        ? 'text-sky-400 dark:text-sky-700'
                        : 'text-rose-400 dark:text-rose-700';

                    return (
                      <button
                        key={`${item.rasiId}-${item.starIndex}`}
                        type="button"
                        onClick={() => handleSelectMatchItem(item)}
                        className="w-full min-w-0 text-left rounded-xl bg-[#24201C] hover:bg-[#2F2A25] dark:bg-[#F3F1ED] dark:hover:bg-[#E8E4DC] p-3 transition-colors flex items-center justify-between gap-2.5 cursor-pointer"
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="text-[clamp(12px,3.1vw,14px)] font-bold text-[#F8F4EE] dark:text-[#14110E] leading-snug break-words">
                            {isEn ? item.rasiNameEn : item.rasiNameTa} ·{' '}
                            {isEn ? item.starNameEn : item.starNameTa}
                          </div>
                          <div className="text-[clamp(10px,2.6vw,11.5px)] text-[#B8ABA0] dark:text-stone-600 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-snug">
                            <span className={`font-semibold ${levelColor}`}>
                              {isEn ? item.verdictEn : item.verdictTa}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {item.rajjuMatched
                                ? t('ரஜ்ஜு உண்டு', 'Rajju Match')
                                : t('ஏக ரஜ்ஜு', 'Same Rajju')}
                            </span>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="text-[clamp(12.5px,3.2vw,14.5px)] font-extrabold font-mono-tabular text-[#F59E0B] dark:text-[#6B0F1A]">
                            {item.matchedCount}/10
                          </div>
                          <div className="text-[clamp(9.5px,2.4vw,11px)] font-medium text-[#DCD4CA] dark:text-stone-600 whitespace-nowrap">
                            {t('விவரம் →', 'Details →')}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
      </div>
    </div>
  );

  if (inline) {
    return innerContent;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-sm overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={t('திருமணப் பொருத்தம்', 'Marriage Match')}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      {innerContent}
    </div>
  );
};
