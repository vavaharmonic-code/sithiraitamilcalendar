import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Compass, Navigation, RotateCw, Search, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import {
  computePanchangamForDate,
  findPersonalizedAuspiciousDates,
  getDailyRasiPredictions,
  getLunarPhaseInfo,
  getRasiForNakshatram,
  RASI_LIST,
  type AuspiciousPurpose,
} from '../data/tamilAstrologyData';
import type { PanchangamDay } from '../types/calendar';
import { triggerHaptic } from '../utils/haptics';
import { LunarPhaseVisual } from './LunarPhaseVisual';

export type SmartToolTab = 'finder' | 'compass' | 'converter';

interface SmartPanchangamToolsModalProps {
  open: boolean;
  initialTab: SmartToolTab;
  panchangam: PanchangamDay;
  userRasiId: string;
  onClose: () => void;
  onJumpToDate: (isoDate: string) => void;
}

const DIRECTION_ANGLES: Record<string, number> = {
  வடக்கு: 0,
  வடகிழக்கு: 45,
  கிழக்கு: 90,
  தென்கிழக்கு: 135,
  தெற்கு: 180,
  தென்மேற்கு: 225,
  மேற்கு: 270,
  வடமேற்கு: 315,
};

const COMPASS_POINTS = [
  { labelTa: 'வ', labelEn: 'N', fullTa: 'வடக்கு', fullEn: 'North', angle: 0 },
  { labelTa: 'கி', labelEn: 'E', fullTa: 'கிழக்கு', fullEn: 'East', angle: 90 },
  { labelTa: 'தெ', labelEn: 'S', fullTa: 'தெற்கு', fullEn: 'South', angle: 180 },
  { labelTa: 'மே', labelEn: 'W', fullTa: 'மேற்கு', fullEn: 'West', angle: 270 },
];

export const SmartPanchangamToolsModal: React.FC<SmartPanchangamToolsModalProps> = ({
  open,
  initialTab,
  panchangam,
  userRasiId,
  onClose,
  onJumpToDate,
}) => {
  const { isEn, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<SmartToolTab>(initialTab);

  // Tab 1: Auspicious Finder state
  const [purpose, setPurpose] = useState<AuspiciousPurpose>('wedding');
  const [scanDays, setScanDays] = useState<30 | 60 | 90>(60);
  const [excludeChandra, setExcludeChandra] = useState(true);

  // Tab 2: Compass state (Animated spin to Soolam + live magnetometer + manual dial)
  const [heading, setHeading] = useState<number>(0);
  const [animatedAngle, setAnimatedAngle] = useState<number>(0);
  const [sensorActive, setSensorActive] = useState(false);
  const [sensorNote, setSensorNote] = useState<string | null>(null);
  const [spinNonce, setSpinNonce] = useState<number>(0);
  const spinFrameRef = useRef<number | null>(null);

  // Tab 3: Tamil Date & Birth Star Analyzer
  const [probeDate, setProbeDate] = useState<string>(panchangam.isoDate);

  const soolamAngle = DIRECTION_ANGLES[panchangam.soolamTa] ?? 90;

  useEffect(() => {
    if (!open) return;
    setActiveTab(initialTab);
    setProbeDate(panchangam.isoDate);
  }, [open, initialTab, panchangam.isoDate]);

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

  // Smoothly spin the compass circle so the Soolam arrow aligns directly under the top pointer
  useEffect(() => {
    if (!open || activeTab !== 'compass' || sensorActive) return;

    if (spinFrameRef.current !== null) {
      window.cancelAnimationFrame(spinFrameRef.current);
      spinFrameRef.current = null;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setAnimatedAngle(soolamAngle);
      setHeading(soolamAngle);
      return;
    }

    const startAngle = 0;
    const targetAngle = 360 + soolamAngle; // Full celebratory spin + exact stop on Soolam
    const durationMs = 1350;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // Smooth quintic ease-out deceleration onto the exact Soolam mark
      const eased = 1 - Math.pow(1 - t, 4);
      const current = startAngle + (targetAngle - startAngle) * eased;
      setAnimatedAngle(current);
      setHeading(Math.round(((current % 360) + 360) % 360));

      if (t < 1) {
        spinFrameRef.current = window.requestAnimationFrame(tick);
      } else {
        spinFrameRef.current = null;
        setAnimatedAngle(soolamAngle);
        setHeading(soolamAngle);
        triggerHaptic('light');
      }
    };

    spinFrameRef.current = window.requestAnimationFrame(tick);

    return () => {
      if (spinFrameRef.current !== null) {
        window.cancelAnimationFrame(spinFrameRef.current);
        spinFrameRef.current = null;
      }
    };
  }, [open, activeTab, soolamAngle, spinNonce, sensorActive]);

  useEffect(() => {
    if (!open || activeTab !== 'compass' || !sensorActive) return;

    const handleOrientation = (ev: DeviceOrientationEvent) => {
      const webkitHeading = (ev as DeviceOrientationEvent & { webkitCompassHeading?: number })
        .webkitCompassHeading;
      if (typeof webkitHeading === 'number' && !Number.isNaN(webkitHeading)) {
        const rounded = Math.round(webkitHeading);
        setHeading(rounded);
        setAnimatedAngle(rounded);
      } else if (typeof ev.alpha === 'number' && !Number.isNaN(ev.alpha)) {
        const rounded = Math.round((360 - ev.alpha) % 360);
        setHeading(rounded);
        setAnimatedAngle(rounded);
      }
    };

    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation, true);
    };
  }, [open, activeTab, sensorActive]);

  const userRasi = useMemo(
    () => RASI_LIST.find((r) => r.id === userRasiId) ?? RASI_LIST[0],
    [userRasiId]
  );

  const auspiciousResults = useMemo(
    () =>
      findPersonalizedAuspiciousDates({
        fromIsoDate: panchangam.isoDate,
        daysToScan: scanDays,
        purpose,
        userRasiId,
        excludeChandrashtamam: excludeChandra,
        limit: 8,
      }),
    [panchangam.isoDate, scanDays, purpose, userRasiId, excludeChandra]
  );

  const userPrediction = useMemo(() => {
    const all = getDailyRasiPredictions(panchangam);
    return all.find((p) => p.rasi.id === userRasiId) ?? all[0];
  }, [panchangam, userRasiId]);

  const probePanchangam = useMemo(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(probeDate)) return panchangam;
    const yr = Number(probeDate.slice(0, 4));
    if (yr < 1900 || yr > 2100) return panchangam;
    return computePanchangamForDate(probeDate);
  }, [probeDate, panchangam]);

  const probeLunar = useMemo(() => getLunarPhaseInfo(probePanchangam), [probePanchangam]);
  const probeBirthRasi = useMemo(
    () => getRasiForNakshatram(probePanchangam.nakshatramTa),
    [probePanchangam.nakshatramTa]
  );

  if (!open) return null;

  const luckyAngle = DIRECTION_ANGLES[userPrediction.luckyDirectionTa] ?? 0;

  const cancelRunningSpin = () => {
    if (spinFrameRef.current !== null) {
      window.cancelAnimationFrame(spinFrameRef.current);
      spinFrameRef.current = null;
    }
  };

  const handleToggleLiveCompass = async () => {
    triggerHaptic('light');
    if (sensorActive) {
      setSensorActive(false);
      setSensorNote(null);
      return;
    }

    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setSensorNote(
        t(
          'இந்த சாதனத்தில் திசைகாட்டி உணரி (Compass Sensor) இல்லை. கீழுள்ள சுழற்சிப் பட்டையைப் பயன்படுத்தவும்.',
          'Compass sensor is not available on this device. Use the rotation slider below.'
        )
      );
      return;
    }

    try {
      const DeviceOrient = DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (typeof DeviceOrient.requestPermission === 'function') {
        const res = await DeviceOrient.requestPermission();
        if (res !== 'granted') {
          setSensorNote(t('திசைகாட்டி அனுமதி மறுக்கப்பட்டது.', 'Compass permission was denied.'));
          return;
        }
      }
      setSensorActive(true);
      setSensorNote(
        t(
          'நேரலை திசைகாட்டி இயக்கப்பட்டது — கைபேசியைச் சுழற்றி திசைகளைக் காண்க.',
          'Live compass enabled — rotate your phone to inspect directions.'
        )
      );
    } catch {
      setSensorNote(
        t(
          'நேரலை உணரி கிடைக்கவில்லை. கீழுள்ள சுழற்சிப் பட்டையைப் பயன்படுத்தவும்.',
          'Live sensor unavailable. Use the rotation slider below.'
        )
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={t('ஸ்மார்ட் பஞ்சாங்கக் கருவிகள்', 'Smart Panchangam Tools')}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl bg-[#14110E] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="bg-[#6B0F1A] text-[#FFF8F0] px-4 sm:px-5 py-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug text-[#FCD34D]">
              {t('ஸ்மார்ட் பஞ்சாங்கக் கருவிகள்', 'Smart Panchangam Tools')}
            </h2>
            <p className="text-xs text-[#FDE8E8]/90 truncate">
              {userRasi.symbol} {isEn ? userRasi.nameEn : userRasi.nameTa} ·{' '}
              {t('தனிப்பயன் கணிப்பு & திசைகாட்டி', 'Personalized Finder & Compass')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('மூடு', 'Close')}
            className="min-h-[42px] min-w-[42px] rounded-full bg-[#4E0B14] text-[#FDE8E8] hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3 Clean Tool Tabs */}
        <div className="px-4 sm:px-5 pt-3.5 pb-2">
          <div
            className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#24201C] dark:bg-[#EFECE7]"
            role="tablist"
            aria-label={t('கருவி தேர்வு', 'Tool selector')}
          >
            {(
              [
                {
                  id: 'finder' as SmartToolTab,
                  label: t('நல்ல நாள் தேடல்', 'Auspicious Finder'),
                  icon: <Search className="w-3.5 h-3.5" />,
                },
                {
                  id: 'compass' as SmartToolTab,
                  label: t('சூல திசை காட்டி', 'Soolam Compass'),
                  icon: <Compass className="w-3.5 h-3.5" />,
                },
                {
                  id: 'converter' as SmartToolTab,
                  label: t('தேதி & நட்சத்திரம்', 'Date & Birth Star'),
                  icon: <Calendar className="w-3.5 h-3.5" />,
                },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    triggerHaptic('light');
                    setActiveTab(tab.id);
                  }}
                  className={`min-h-[42px] px-2 py-1.5 rounded-lg inline-flex items-center justify-center gap-1.5 text-[11px] sm:text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-sm'
                      : 'text-[#DCD4CA] hover:text-white dark:text-stone-700 dark:hover:text-[#14110E]'
                  }`}
                >
                  <span className="shrink-0">{tab.icon}</span>
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Tool Content */}
        <div className="px-4 sm:px-5 py-3 overflow-y-auto panchangam-scroll flex-1 space-y-4">
          {activeTab === 'finder' && (
            <>
              {/* Purpose Selector */}
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    {
                      id: 'wedding' as AuspiciousPurpose,
                      label: t('திருமணம் / சுப நிகழ்வு', 'Wedding / Auspicious'),
                    },
                    {
                      id: 'housewarming' as AuspiciousPurpose,
                      label: t('கிரகப்பிரவேசம் / சொத்து', 'Housewarming / Property'),
                    },
                    {
                      id: 'business' as AuspiciousPurpose,
                      label: t('புதிய தொழில் / வாகனம்', 'New Business / Vehicle'),
                    },
                    {
                      id: 'travel' as AuspiciousPurpose,
                      label: t('பயணம் & வழிபாடு', 'Travel & Worship'),
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setPurpose(opt.id);
                    }}
                    className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold text-left transition-colors cursor-pointer ${
                      purpose === opt.id
                        ? 'bg-[#6B0F1A] text-[#FCD34D] shadow-sm'
                        : 'bg-[#24201C] text-[#DCD4CA] hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:text-stone-700 dark:hover:bg-stone-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Horizon & Chandrashtamam Personalization */}
              <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#DCD4CA] dark:text-stone-700">
                    {t('தேடல் காலம்', 'Scan Window')}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {([30, 60, 90] as const).map((days) => (
                      <button
                        key={days}
                        type="button"
                        onClick={() => setScanDays(days)}
                        className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold font-mono-tabular cursor-pointer ${
                          scanDays === days
                            ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white'
                            : 'bg-[#171411] text-[#B8ABA0] dark:bg-white dark:text-stone-600'
                        }`}
                      >
                        {isEn ? `${days} Days` : `${days} நாட்கள்`}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center justify-between gap-3 pt-2.5 border-t border-white/10 dark:border-stone-200 cursor-pointer">
                  <div className="text-xs">
                    <div className="font-semibold text-[#F8F4EE] dark:text-[#14110E]">
                      {isEn
                        ? `Exclude my Rasi (${userRasi.nameEn}) Chandrashtamam days`
                        : `என் ராசி (${userRasi.nameTa}) சந்திராஷ்டம நாட்கள் தவிர்க்க`}
                    </div>
                    <div className="text-[11px] text-[#B8ABA0] dark:text-stone-600">
                      {t(
                        'அஷ்டமி, நவமி, அமாவாசை நாட்கள் தானாக நீக்கப்படும்',
                        'Ashtami, Navami, and Amavasai dates are automatically excluded'
                      )}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={excludeChandra}
                    onChange={(e) => setExcludeChandra(e.target.checked)}
                    className="w-5 h-5 accent-amber-500 shrink-0"
                  />
                </label>
              </div>

              {/* Ranked Personalized Auspicious Dates */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-[#F59E0B] dark:text-amber-800">
                  {isEn
                    ? `Top Recommended Auspicious Dates (${auspiciousResults.length})`
                    : `பரிந்துரைக்கப்படும் சிறந்த நாட்கள் (${auspiciousResults.length})`}
                </div>

                {auspiciousResults.length === 0 ? (
                  <p className="text-xs text-[#B8ABA0] dark:text-stone-600 py-4 text-center">
                    {t(
                      'தேர்ந்தெடுக்கப்பட்ட கால அளவில் பொருத்தமான நாட்கள் இல்லை. 90 நாட்கள் தேர்வு செய்யவும்.',
                      'No matching dates in this range. Try expanding the scan window to 90 days.'
                    )}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {auspiciousResults.map((item) => (
                      <button
                        key={item.panchangam.isoDate}
                        type="button"
                        onClick={() => {
                          triggerHaptic('medium');
                          onJumpToDate(item.panchangam.isoDate);
                          onClose();
                        }}
                        className="w-full text-left rounded-xl bg-[#24201C] hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:hover:bg-amber-50 p-3.5 shadow-sm transition-colors flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-sm font-bold text-[#F8F4EE] dark:text-[#14110E]">
                            {isEn
                              ? item.panchangam.gregorianLabelEn
                              : item.panchangam.gregorianLabelTa}{' '}
                            ·{' '}
                            <span className="text-[#F59E0B] dark:text-amber-700">
                              {isEn
                                ? item.panchangam.tamilMonthEn
                                : item.panchangam.tamilMonthTa}{' '}
                              {item.panchangam.tamilDay}
                            </span>
                          </div>
                          <div className="text-xs text-[#DCD4CA] dark:text-stone-700">
                            <span className="font-bold text-[#F8F4EE] dark:text-[#14110E]">
                              {isEn ? item.panchangam.weekdayEn : item.panchangam.weekdayTa}
                            </span>{' '}
                            · {isEn ? item.reasonEn : item.reasonTa}
                          </div>
                          <div className="text-[11px] font-mono-tabular text-[#B8ABA0] dark:text-stone-600">
                            {t('நல்ல நேரம்:', 'Nalla Neram:')}{' '}
                            {isEn
                              ? item.panchangam.nallaNeram[0].labelEn
                              : item.panchangam.nallaNeram[0].labelTa}
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="text-sm font-bold font-mono-tabular text-emerald-400 dark:text-emerald-700">
                            {item.score}%
                          </div>
                          <div className="text-[10.5px] font-semibold text-[#F59E0B] dark:text-amber-700 whitespace-nowrap">
                            {t('காண்க →', 'View →')}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'compass' && (
            <div className="space-y-4">
              {/* Precision Interactive Compass Dial */}
              <div className="rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-5 flex flex-col items-center gap-4">
                <div className="relative w-52 h-52 sm:w-56 sm:h-56">
                  <svg viewBox="0 0 220 220" className="w-full h-full">
                    {/* Outer calibrated ring */}
                    <circle
                      cx="110"
                      cy="110"
                      r="98"
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity="0.18"
                      strokeWidth="2"
                    />
                    <circle
                      cx="110"
                      cy="110"
                      r="74"
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity="0.1"
                      strokeDasharray="4 4"
                      strokeWidth="1.5"
                    />

                    {/* Rotating Rose — Spins smoothly to align Soolam arrow directly to top pointer */}
                    <g transform={`rotate(${-animatedAngle} 110 110)`}>
                      {/* Cardinal ticks */}
                      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                        <line
                          key={deg}
                          x1="110"
                          y1="14"
                          x2="110"
                          y2={deg % 90 === 0 ? '22' : '19'}
                          stroke="currentColor"
                          strokeOpacity={deg % 90 === 0 ? '0.55' : '0.25'}
                          strokeWidth={deg % 90 === 0 ? '2' : '1.2'}
                          transform={`rotate(${deg} 110 110)`}
                        />
                      ))}

                      {/* Soolam Caution Wedge + Crisp Arrowhead (Rose) */}
                      <g transform={`rotate(${soolamAngle} 110 110)`}>
                        <path
                          d="M 110 110 L 87 38 A 76 76 0 0 1 133 38 Z"
                          fill="#F43F5E"
                          fillOpacity="0.22"
                        />
                        <line
                          x1="110"
                          y1="110"
                          x2="110"
                          y2="46"
                          stroke="#F43F5E"
                          strokeWidth="3.2"
                          strokeLinecap="round"
                        />
                        <polygon points="110,36 103.5,49 116.5,49" fill="#F43F5E" />
                      </g>

                      {/* Lucky Direction Pointer (Emerald) */}
                      <g transform={`rotate(${luckyAngle} 110 110)`}>
                        <line
                          x1="110"
                          y1="110"
                          x2="110"
                          y2="52"
                          stroke="#10B981"
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                        <circle cx="110" cy="48" r="4.5" fill="#10B981" />
                      </g>

                      {/* Cardinal Labels (Positioned cleanly outside arrow tips) */}
                      {COMPASS_POINTS.map((pt) => {
                        const rad = ((pt.angle - 90) * Math.PI) / 180;
                        const tx = 110 + Math.cos(rad) * 86;
                        const ty = 110 + Math.sin(rad) * 86;
                        const isSoolamPoint = pt.angle === soolamAngle;
                        return (
                          <text
                            key={pt.labelEn}
                            x={tx}
                            y={ty}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fill={
                              isSoolamPoint
                                ? '#F43F5E'
                                : pt.angle === 0
                                ? '#F59E0B'
                                : 'currentColor'
                            }
                            fontSize="13"
                            fontWeight="800"
                            transform={`rotate(${animatedAngle} ${tx} ${ty})`}
                          >
                            {isEn ? pt.labelEn : pt.labelTa}
                          </text>
                        );
                      })}
                    </g>

                    {/* Center pivot */}
                    <circle cx="110" cy="110" r="9" fill="#F59E0B" />
                    <circle cx="110" cy="110" r="4" fill="#14110E" />
                  </svg>

                  {/* Fixed top Soolam alignment indicator */}
                  <div
                    aria-hidden="true"
                    className="absolute top-0 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-r-[6px] border-t-[9px] border-l-transparent border-r-transparent border-t-[#F59E0B]"
                  />
                </div>

                {/* Live Sensor Button + Spin-to-Soolam + Manual Orientation Slider */}
                <div className="w-full space-y-2.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleToggleLiveCompass()}
                      className={`flex-1 min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        sensorActive
                          ? 'bg-emerald-600 text-white'
                          : 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white'
                      }`}
                    >
                      <Navigation className="w-4 h-4 shrink-0" />
                      <span>
                        {sensorActive
                          ? t('நேரலை திசைகாட்டி நிறுத்து', 'Stop Live Compass')
                          : t('நேரலை திசைகாட்டி இயக்கு', 'Enable Live Compass')}
                      </span>
                    </button>

                    {!sensorActive && (
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setSpinNonce((n) => n + 1);
                        }}
                        aria-label={t('சூல திசைக்கு மீண்டும் சுழற்று', 'Spin back to Soolam direction')}
                        title={t('சூல திசைக்குச் சுழற்று', 'Spin to Soolam')}
                        className="min-h-[44px] min-w-[44px] rounded-xl bg-[#171411] hover:bg-[#2E2823] text-[#F59E0B] dark:bg-white dark:hover:bg-stone-100 dark:text-amber-700 shadow-sm flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <RotateCw className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {!sensorActive && (
                    <div className="flex items-center gap-3 px-1">
                      <span className="text-[11px] text-[#B8ABA0] dark:text-stone-600 whitespace-nowrap">
                        {t('திசை சுழற்று', 'Rotate Dial')}
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={359}
                        value={heading}
                        onChange={(e) => {
                          cancelRunningSpin();
                          const next = Number(e.target.value);
                          setHeading(next);
                          setAnimatedAngle(next);
                        }}
                        aria-label={t('திசைகாட்டி கோணம்', 'Compass angle')}
                        className="flex-1 accent-amber-500 cursor-pointer"
                      />
                      <span className="text-xs font-mono-tabular font-bold text-[#F59E0B] dark:text-amber-700 w-10 text-right">
                        {heading}°
                      </span>
                    </div>
                  )}

                  {sensorNote && (
                    <p className="text-[11px] text-center text-[#B8ABA0] dark:text-stone-600">
                      {sensorNote}
                    </p>
                  )}
                </div>
              </div>

              {/* Soolam & Lucky Direction Guidance Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-rose-950/50 text-rose-200 dark:bg-rose-50 dark:text-rose-900 p-3.5 space-y-1">
                  <div className="font-bold text-rose-300 dark:text-rose-700">
                    {isEn
                      ? `Today's Soolam: ${panchangam.soolamEn}`
                      : `இன்றைய சூலம்: ${panchangam.soolamTa}`}
                  </div>
                  <p className="leading-relaxed">
                    {isEn ? (
                      <>
                        Before travelling in this direction, it is customary to have{' '}
                        <span className="font-bold">{panchangam.pariharamEn}</span>.
                      </>
                    ) : (
                      <>
                        இந்தத் திசைப் பயணத்திற்கு முன்{' '}
                        <span className="font-bold">{panchangam.pariharamTa}</span> சாப்பிட்டுச் செல்வது மரபு.
                      </>
                    )}
                  </p>
                </div>

                <div className="rounded-xl bg-emerald-950/50 text-emerald-200 dark:bg-emerald-50 dark:text-emerald-900 p-3.5 space-y-1">
                  <div className="font-bold text-emerald-300 dark:text-emerald-700">
                    {isEn
                      ? `Your Lucky Direction: ${userPrediction.luckyDirectionEn}`
                      : `உங்கள் அதிர்ஷ்ட திசை: ${userPrediction.luckyDirectionTa}`}
                  </div>
                  <p className="leading-relaxed">
                    {isEn
                      ? `For ${userRasi.nameEn} Rasi, initiatives facing ${userPrediction.luckyDirectionEn} are favorable today.`
                      : `${userRasi.nameTa} ராசிக்கு இன்று ${userPrediction.luckyDirectionTa} திசை முயற்சிகள் அனுகூலம் தரும்.`}
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'converter' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-4 space-y-2">
                <label
                  htmlFor="birth-star-date-input"
                  className="block text-xs font-semibold text-[#DCD4CA] dark:text-stone-700"
                >
                  {t(
                    'எந்தத் தேதியையும் தேர்ந்தெடுக்கவும் (1900 – 2100 · பிறந்த நாள் / நிகழ்வு நாள்)',
                    'Select Any Date (1900 – 2100 · Birth Date / Event Date)'
                  )}
                </label>
                <input
                  id="birth-star-date-input"
                  type="date"
                  min="1900-01-01"
                  max="2100-12-31"
                  value={probeDate}
                  onChange={(e) => setProbeDate(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#171411] text-sm font-mono-tabular font-bold text-[#F59E0B] dark:bg-white dark:text-[#14110E] shadow-sm cursor-pointer"
                />
              </div>

              <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-4 space-y-3">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10 dark:border-stone-200">
                  <div className="min-w-0">
                    <div className="text-xs text-[#B8ABA0] dark:text-stone-600">
                      {isEn ? probePanchangam.gregorianLabelEn : probePanchangam.gregorianLabelTa} ·{' '}
                      <span className="font-bold text-[#F8F4EE] dark:text-[#14110E]">
                        {isEn ? probePanchangam.weekdayEn : probePanchangam.weekdayTa}
                      </span>
                    </div>
                    <div className="text-lg font-bold text-[#F59E0B] dark:text-amber-700 mt-0.5">
                      {isEn ? probePanchangam.tamilYearEn : probePanchangam.tamilYearTa} ·{' '}
                      {isEn ? probePanchangam.tamilMonthEn : probePanchangam.tamilMonthTa}{' '}
                      {probePanchangam.tamilDay}
                    </div>
                  </div>
                  <LunarPhaseVisual lunar={probeLunar} className="w-11 h-11 shrink-0" />
                </div>

                <dl className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <dt className="text-[#B8ABA0] dark:text-stone-600">
                      {t('ஜென்ம நட்சத்திரம்', 'Birth Star (Nakshatram)')}
                    </dt>
                    <dd className="font-bold text-sm text-[#F8F4EE] dark:text-[#14110E] mt-0.5">
                      {isEn ? probePanchangam.nakshatramEn : probePanchangam.nakshatramTa}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#B8ABA0] dark:text-stone-600">
                      {t('ராசி (நட்சத்திர அடிப்படை)', 'Rasi (Based on Star)')}
                    </dt>
                    <dd className="font-bold text-sm text-[#F8F4EE] dark:text-[#14110E] mt-0.5">
                      {probeBirthRasi.symbol} {isEn ? probeBirthRasi.nameEn : probeBirthRasi.nameTa}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#B8ABA0] dark:text-stone-600">
                      {t('திதி & பட்சம்', 'Thithi & Paksham')}
                    </dt>
                    <dd className="font-semibold text-[#DCD4CA] dark:text-stone-700 mt-0.5">
                      {isEn
                        ? `${probePanchangam.pakshamEn} ${probePanchangam.thithiEn}`
                        : `${probePanchangam.pakshamTa} ${probePanchangam.thithiTa}`}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#B8ABA0] dark:text-stone-600">
                      {t('சந்திரக் கலை', 'Moon Phase')}
                    </dt>
                    <dd className="font-semibold text-[#DCD4CA] dark:text-stone-700 mt-0.5">
                      {isEn
                        ? `${probeLunar.illuminationPercent}% Lit`
                        : `${probeLunar.illuminationPercent}% ஒளி`}
                    </dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('medium');
                    onJumpToDate(probePanchangam.isoDate);
                    onClose();
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white text-xs sm:text-sm font-bold transition-all cursor-pointer"
                >
                  {t('இந்த நாளின் முழு பஞ்சாங்கம் காண்க', 'View Full Panchangam for This Date')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
