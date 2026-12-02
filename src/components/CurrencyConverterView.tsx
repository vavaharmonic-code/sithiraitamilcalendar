import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Copy, RefreshCw, Search, Share2 } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useShareImage } from '../contexts/ShareImageContext';
import { CurrencyRealisticIcon } from './RealisticIcons';
import { triggerHaptic } from '../utils/haptics';

interface CurrencyConverterViewProps {
  deviceView: 'android-phone' | 'iphone-tablet' | 'desktop';
  onToast: (msg: string) => void;
}

interface CurrencyMeta {
  code: string;
  flag: string;
  symbol: string;
  nameTa: string;
  nameEn: string;
}

interface ExchangeRateCache {
  rates: Record<string, number>;
  prevRates: Record<string, number>;
  updatedAt: string;
  source: 'live' | 'cached' | 'indicative';
}

const FX_CACHE_KEY = 'sithirai_world_fx_rates_v2';

const CURRENCIES: CurrencyMeta[] = [
  { code: 'INR', flag: '🇮🇳', symbol: '₹', nameTa: 'இந்திய ரூபாய்', nameEn: 'Indian Rupee' },
  { code: 'USD', flag: '🇺🇸', symbol: '$', nameTa: 'அமெரிக்க டாலர்', nameEn: 'US Dollar' },
  { code: 'SGD', flag: '🇸🇬', symbol: 'S$', nameTa: 'சிங்கப்பூர் டாலர்', nameEn: 'Singapore Dollar' },
  { code: 'AED', flag: '🇦🇪', symbol: 'د.إ', nameTa: 'ஐக்கிய அரபு திர்ஹம்', nameEn: 'UAE Dirham' },
  { code: 'MYR', flag: '🇲🇾', symbol: 'RM', nameTa: 'மலேசிய ரிங்கிட்', nameEn: 'Malaysian Ringgit' },
  { code: 'GBP', flag: '🇬🇧', symbol: '£', nameTa: 'பிரிட்டிஷ் பவுண்ட்', nameEn: 'British Pound' },
  { code: 'EUR', flag: '🇪🇺', symbol: '€', nameTa: 'யூரோ', nameEn: 'Euro' },
  { code: 'SAR', flag: '🇸🇦', symbol: '﷼', nameTa: 'சவுதி ரியால்', nameEn: 'Saudi Riyal' },
  { code: 'QAR', flag: '🇶🇦', symbol: 'QR', nameTa: 'கத்தார் ரியால்', nameEn: 'Qatari Riyal' },
  { code: 'KWD', flag: '🇰🇼', symbol: 'KD', nameTa: 'குவைத் தினார்', nameEn: 'Kuwaiti Dinar' },
  { code: 'OMR', flag: '🇴🇲', symbol: 'OMR', nameTa: 'ஓமன் ரியால்', nameEn: 'Omani Rial' },
  { code: 'BHD', flag: '🇧🇭', symbol: 'BD', nameTa: 'பஹ்ரைன் தினார்', nameEn: 'Bahraini Dinar' },
  { code: 'AUD', flag: '🇦🇺', symbol: 'A$', nameTa: 'ஆஸ்திரேலிய டாலர்', nameEn: 'Australian Dollar' },
  { code: 'CAD', flag: '🇨🇦', symbol: 'C$', nameTa: 'கனடா டாலர்', nameEn: 'Canadian Dollar' },
  { code: 'JPY', flag: '🇯🇵', symbol: '¥', nameTa: 'ஜப்பானிய யென்', nameEn: 'Japanese Yen' },
  { code: 'CHF', flag: '🇨🇭', symbol: 'CHF', nameTa: 'சுவிஸ் பிராங்க்', nameEn: 'Swiss Franc' },
  { code: 'LKR', flag: '🇱🇰', symbol: 'Rs', nameTa: 'இலங்கை ரூபாய்', nameEn: 'Sri Lankan Rupee' },
  { code: 'CNY', flag: '🇨🇳', symbol: '¥', nameTa: 'சீன யுவான்', nameEn: 'Chinese Yuan' },
  { code: 'THB', flag: '🇹🇭', symbol: '฿', nameTa: 'தாய்லாந்து பாட்', nameEn: 'Thai Baht' },
  { code: 'NZD', flag: '🇳🇿', symbol: 'NZ$', nameTa: 'நியூசிலாந்து டாலர்', nameEn: 'New Zealand Dollar' },
  { code: 'HKD', flag: '🇭🇰', symbol: 'HK$', nameTa: 'ஹாங்காங் டாலர்', nameEn: 'Hong Kong Dollar' },
  { code: 'ZAR', flag: '🇿🇦', symbol: 'R', nameTa: 'தென்னாப்பிரிக்க ராண்ட்', nameEn: 'South African Rand' },
  { code: 'KRW', flag: '🇰🇷', symbol: '₩', nameTa: 'தென் கொரிய வோன்', nameEn: 'South Korean Won' },
  { code: 'IDR', flag: '🇮🇩', symbol: 'Rp', nameTa: 'இந்தோனேசிய ரூபியா', nameEn: 'Indonesian Rupiah' },
];

const FALLBACK_USD_RATES: Record<string, number> = {
  USD: 1,
  INR: 92.29,
  SGD: 1.29,
  AED: 3.6725,
  MYR: 4.12,
  GBP: 0.766,
  EUR: 0.914,
  SAR: 3.75,
  QAR: 3.64,
  KWD: 0.312,
  OMR: 0.385,
  BHD: 0.377,
  AUD: 1.52,
  CAD: 1.43,
  JPY: 159.3,
  CHF: 0.831,
  LKR: 295.0,
  CNY: 6.68,
  THB: 34.4,
  NZD: 1.69,
  HKD: 7.84,
  ZAR: 18.1,
  KRW: 1345.0,
  IDR: 18340.0,
};

function loadCachedFx(): ExchangeRateCache {
  try {
    const raw = localStorage.getItem(FX_CACHE_KEY);
    if (!raw) {
      return {
        rates: FALLBACK_USD_RATES,
        prevRates: FALLBACK_USD_RATES,
        updatedAt: new Date().toISOString(),
        source: 'indicative',
      };
    }
    const parsed = JSON.parse(raw) as Partial<ExchangeRateCache>;
    if (parsed.rates && typeof parsed.rates.INR === 'number') {
      const mergedRates = { ...FALLBACK_USD_RATES, ...parsed.rates };
      const mergedPrev = parsed.prevRates
        ? { ...mergedRates, ...parsed.prevRates }
        : mergedRates;
      return {
        rates: mergedRates,
        prevRates: mergedPrev,
        updatedAt: parsed.updatedAt || new Date().toISOString(),
        source: 'cached',
      };
    }
  } catch {
    // Fallback below
  }
  return {
    rates: FALLBACK_USD_RATES,
    prevRates: FALLBACK_USD_RATES,
    updatedAt: new Date().toISOString(),
    source: 'indicative',
  };
}

function formatNumber(val: number, maxDecimals = 2): string {
  if (!Number.isFinite(val)) return '0';
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: val < 1 && val > 0 ? 4 : maxDecimals === 0 ? 0 : 2,
    maximumFractionDigits: val < 1 && val > 0 ? 4 : maxDecimals,
  }).format(val);
}

function computePctDelta(current: number, prev: number): number {
  if (!Number.isFinite(current) || !Number.isFinite(prev) || prev <= 0) return 0;
  return Number((((current - prev) / prev) * 100).toFixed(2));
}

const FxDeltaBadge: React.FC<{
  pct: number;
  onAmber?: boolean;
  compact?: boolean;
}> = ({ pct, onAmber = false, compact = false }) => {
  if (!Number.isFinite(pct) || Math.abs(pct) < 0.01) {
    return (
      <span
        className={`inline-flex items-center font-mono-tabular font-semibold shrink-0 ${
          compact ? 'text-[10px]' : 'text-[10.5px] px-1.5 py-0.5 rounded-md'
        } ${
          onAmber
            ? compact
              ? 'text-white/80'
              : 'bg-black/15 text-white/85'
            : compact
            ? 'text-[#9D9085] dark:text-stone-400'
            : 'bg-white/8 dark:bg-stone-100 text-[#9D9085] dark:text-stone-500'
        }`}
      >
        — 0.00%
      </span>
    );
  }

  const isUp = pct > 0;
  const absPct = Math.abs(pct).toFixed(2);

  if (compact) {
    const colorClass = onAmber
      ? isUp
        ? 'text-emerald-200'
        : 'text-rose-200'
      : isUp
      ? 'text-emerald-400 dark:text-emerald-600'
      : 'text-rose-400 dark:text-rose-600';

    return (
      <span className={`inline-flex items-center gap-0.5 text-[10px] font-mono-tabular font-bold shrink-0 ${colorClass}`}>
        <span className="text-[8px] leading-none" aria-hidden="true">
          {isUp ? '▲' : '▼'}
        </span>
        <span>
          {isUp ? '+' : '-'}
          {absPct}%
        </span>
      </span>
    );
  }

  const badgeColors = onAmber
    ? isUp
      ? 'bg-black/22 text-emerald-200'
      : 'bg-black/22 text-rose-200'
    : isUp
    ? 'bg-emerald-500/12 text-emerald-400 dark:bg-emerald-50 dark:text-emerald-700'
    : 'bg-rose-500/12 text-rose-400 dark:bg-rose-50 dark:text-rose-700';

  return (
    <span className={`inline-flex items-center gap-1 text-[10.5px] font-mono-tabular font-bold px-1.5 py-0.5 rounded-md shrink-0 ${badgeColors}`}>
      <span className="text-[8.5px] leading-none" aria-hidden="true">
        {isUp ? '▲' : '▼'}
      </span>
      <span>
        {isUp ? '+' : '-'}
        {absPct}%
      </span>
    </span>
  );
};

export const CurrencyConverterView: React.FC<CurrencyConverterViewProps> = ({
  deviceView,
  onToast,
}) => {
  const { isEn, t } = useLanguage();
  const { openShareImage } = useShareImage();
  const [fx, setFx] = useState<ExchangeRateCache>(loadCachedFx);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [amountInput, setAmountInput] = useState<string>('100');
  const [fromCode, setFromCode] = useState<string>('USD');
  const [toCode, setToCode] = useState<string>('INR');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const fetchLiveFx = useCallback(
    async (manual = false) => {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/market/fx${manual ? '?refresh=1' : ''}`, {
          cache: 'no-store',
        });
        if (!res.ok) throw new Error('FX fetch failed');
        const data = (await res.json()) as {
          rates?: Record<string, number>;
          prevRates?: Record<string, number>;
          updatedAt?: string;
        };
        if (!data?.rates || typeof data.rates.INR !== 'number') {
          throw new Error('Invalid FX response');
        }
        const mergedRates = { ...FALLBACK_USD_RATES, ...data.rates };
        const mergedPrev = data.prevRates
          ? { ...mergedRates, ...data.prevRates }
          : mergedRates;

        const next: ExchangeRateCache = {
          rates: mergedRates,
          prevRates: mergedPrev,
          updatedAt: data.updatedAt || new Date().toISOString(),
          source: 'live',
        };
        setFx(next);
        try {
          localStorage.setItem(FX_CACHE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        if (manual) {
          onToast(
            t('உலக நாணய மாற்று விகிதங்கள் புதுப்பிக்கப்பட்டன', 'Live world exchange rates refreshed')
          );
        }
      } catch {
        if (manual) {
          onToast(
            t(
              'நேரலை விகிதம் கிடைக்கவில்லை; கடைசியாகப் பதிவான விகிதம் காட்டப்படுகிறது',
              'Unable to reach live FX feed; showing cached rates'
            )
          );
        }
      } finally {
        setIsLoading(false);
      }
    },
    [onToast, t]
  );

  useEffect(() => {
    void fetchLiveFx(false);
  }, [fetchLiveFx]);

  const fromMeta = useMemo(
    () => CURRENCIES.find((c) => c.code === fromCode) ?? CURRENCIES[1],
    [fromCode]
  );
  const toMeta = useMemo(
    () => CURRENCIES.find((c) => c.code === toCode) ?? CURRENCIES[0],
    [toCode]
  );

  const amountNum = Math.max(0, Number(amountInput) || 0);
  const fromPerUsd = fx.rates[fromCode] || 1;
  const toPerUsd = fx.rates[toCode] || 1;
  const prevFromPerUsd = fx.prevRates[fromCode] || fromPerUsd;
  const prevToPerUsd = fx.prevRates[toCode] || toPerUsd;

  const unitRate = toPerUsd / fromPerUsd;
  const prevUnitRate = prevToPerUsd / prevFromPerUsd;
  const unitRateChangePct = computePctDelta(unitRate, prevUnitRate);

  const inverseRate = fromPerUsd / toPerUsd;
  const convertedValue = amountNum * unitRate;

  const updatedTimeLabel = useMemo(() => {
    try {
      return new Date(fx.updatedAt).toLocaleTimeString(isEn ? 'en-IN' : 'ta-IN', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  }, [fx.updatedAt, isEn]);

  const handleSwap = () => {
    triggerHaptic('light');
    setFromCode(toCode);
    setToCode(fromCode);
  };

  const handleCopyOrShare = () => {
    triggerHaptic('light');
    const summary = isEn
      ? `World Currency Converter · Sithirai Tamil Calendar\n${formatNumber(amountNum)} ${fromMeta.code} (${fromMeta.nameEn}) = ${formatNumber(convertedValue)} ${toMeta.code} (${toMeta.nameEn})\nRate: 1 ${fromMeta.code} = ${formatNumber(unitRate, 4)} ${toMeta.code}`
      : `உலக நாணய மாற்றி · சித்திரை தமிழ் நாட்காட்டி\n${formatNumber(amountNum)} ${fromMeta.code} (${fromMeta.nameTa}) = ${formatNumber(convertedValue)} ${toMeta.code} (${toMeta.nameTa})\nவிகிதம்: 1 ${fromMeta.code} = ${formatNumber(unitRate, 4)} ${toMeta.code}`;

    openShareImage({
      kind: 'currency',
      title: t('உலக நாணய மாற்றி', 'World Currency Converter'),
      filenameBase: `currency-${fromMeta.code.toLowerCase()}-to-${toMeta.code.toLowerCase()}`,
      fallbackText: summary,
      fromAmount: formatNumber(amountNum),
      fromCode: fromMeta.code,
      fromName: isEn ? fromMeta.nameEn : fromMeta.nameTa,
      toAmount: formatNumber(convertedValue),
      toCode: toMeta.code,
      toName: isEn ? toMeta.nameEn : toMeta.nameTa,
      unitRateLabel: `1 ${fromMeta.code} = ${formatNumber(unitRate, 4)} ${toMeta.code}`,
      updatedLabel: updatedTimeLabel,
    });
  };

  const filteredBoard = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CURRENCIES.filter((c) => {
      if (c.code === fromCode) return false;
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.nameTa.toLowerCase().includes(q)
      );
    });
  }, [fromCode, searchQuery]);

  const cardRadius = deviceView === 'iphone-tablet' ? 'rounded-3xl' : 'rounded-2xl';

  return (
    <div className="space-y-4">
      {/* Header Card */}
      <section
        className={`${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-lg p-4 sm:p-6`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-12 h-12 rounded-2xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] shadow-md flex items-center justify-center shrink-0">
              <CurrencyRealisticIcon className="w-8 h-8" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug break-words">
                {t('உலக நாணய மாற்றி', 'World Currency Converter')}
              </h2>
              <p className="text-xs sm:text-sm text-[#C8BDB2] dark:text-stone-600">
                {fx.source === 'live'
                  ? t(`நேரலை மாற்று விகிதம் (${updatedTimeLabel})`, `Live exchange rates (${updatedTimeLabel})`)
                  : fx.source === 'cached'
                  ? t(`பதிவான விகிதம் (${updatedTimeLabel})`, `Cached rates (${updatedTimeLabel})`)
                  : t('சந்தை குறிப்பு விகிதம்', 'Indicative exchange rates')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                void fetchLiveFx(true);
              }}
              disabled={isLoading}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white text-xs sm:text-sm font-bold shadow-sm inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              <span>{t('புதுப்பி', 'Refresh')}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCopyOrShare()}
              aria-label={t('பகிர்', 'Share')}
              className="min-h-[42px] min-w-[42px] rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] hover:bg-[#322C26] dark:hover:bg-stone-200 flex items-center justify-center cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-[#F59E0B] dark:text-amber-700" />
            </button>
          </div>
        </div>
      </section>

      {/* Main Converter Card */}
      <section
        className={`${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md p-4 sm:p-6 space-y-5`}
      >
        {/* Amount & Quick Presets */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="fx-amount-input"
              className="text-xs font-bold text-[#B8ABA0] dark:text-stone-600"
            >
              {t('தொகை உள்ளிடவும்', 'Enter Amount')}
            </label>
            <div className="flex items-center gap-1.5">
              {['1', '100', '1000', '10000'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setAmountInput(preset);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono-tabular font-bold cursor-pointer transition-all ${
                    amountInput === preset
                      ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-xs'
                      : 'bg-[#24201C] dark:bg-[#F3F1ED] text-[#DCD4CA] dark:text-stone-700'
                  }`}
                >
                  {Number(preset).toLocaleString('en-IN')}
                </button>
              ))}
            </div>
          </div>

          <input
            id="fx-amount-input"
            type="number"
            min="0"
            step="any"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            className="w-full min-h-[52px] px-4 rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] text-xl sm:text-2xl font-mono-tabular font-extrabold focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
          />
        </div>

        {/* From / Swap / To Controls */}
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-end">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#B8ABA0] dark:text-stone-600 block">
              {t('இருந்து (From)', 'From Currency')}
            </label>
            <select
              value={fromCode}
              onChange={(e) => setFromCode(e.target.value)}
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#F59E0B] cursor-pointer"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.flag} {c.code} — {isEn ? c.nameEn : c.nameTa}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={handleSwap}
              aria-label={t('நாணயங்களை இடமாற்று', 'Swap currencies')}
              title={t('இடமாற்று', 'Swap')}
              className="min-h-[48px] min-w-[48px] rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white shadow-md flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              <ArrowLeftRight className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#B8ABA0] dark:text-stone-600 block">
              {t('மாற்ற வேண்டிய நாணயம் (To)', 'To Currency')}
            </label>
            <select
              value={toCode}
              onChange={(e) => setToCode(e.target.value)}
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#F59E0B] cursor-pointer"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.flag} {c.code} — {isEn ? c.nameEn : c.nameTa}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Converted Result Display with Subtle Professional Fluctuation Arrow */}
        <div className="rounded-2xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white p-4 sm:p-5 shadow-md space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs font-bold opacity-95">
            <span>
              {fromMeta.flag} {formatNumber(amountNum)} {fromMeta.code} (
              {isEn ? fromMeta.nameEn : fromMeta.nameTa}) =
            </span>
            <button
              type="button"
              onClick={() => void handleCopyOrShare()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/20 hover:bg-black/30 text-white text-[11px] font-bold cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{t('நகலெடு', 'Copy')}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-baseline gap-2.5">
            <div className="font-mono-tabular text-2xl sm:text-4xl font-extrabold tracking-tight break-all">
              {toMeta.flag} {toMeta.symbol} {formatNumber(convertedValue)}{' '}
              <span className="text-base sm:text-xl font-bold opacity-95">{toMeta.code}</span>
            </div>
            <FxDeltaBadge pct={unitRateChangePct} onAmber />
          </div>

          <div className="pt-2 border-t border-white/25 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular font-semibold opacity-95">
            <span>
              1 {fromMeta.code} = {formatNumber(unitRate, 4)} {toMeta.code}
            </span>
            <span>
              1 {toMeta.code} = {formatNumber(inverseRate, 4)} {fromMeta.code}
            </span>
          </div>
        </div>
      </section>

      {/* Popular World Currencies Live Grid */}
      <section
        className={`${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md p-4 sm:p-6 space-y-4`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold">
              {t('உலக முக்கிய நாணய மதிப்புகள்', 'Popular World Currency Rates')}
            </h3>
            <p className="text-xs text-[#B8ABA0] dark:text-stone-500">
              {isEn
                ? `Live equivalent for ${formatNumber(amountNum)} ${fromMeta.code} (tap any currency to select)`
                : `${formatNumber(amountNum)} ${fromMeta.code} மதிப்பு (தேர்வு செய்ய தட்டவும்)`}
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#B8ABA0] dark:text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('நாணயம் தேடுக (USD, SGD...)', 'Search currency (USD, SGD...)')}
              className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {filteredBoard.map((c) => {
            const targetRate = (fx.rates[c.code] || 1) / fromPerUsd;
            const prevTargetRate = (fx.prevRates[c.code] || fx.rates[c.code] || 1) / prevFromPerUsd;
            const pctDelta = computePctDelta(targetRate, prevTargetRate);
            const converted = amountNum * targetRate;
            const isSelected = c.code === toCode;
            return (
              <button
                key={c.code}
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setToCode(c.code);
                }}
                className={`rounded-xl p-3 text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-md'
                    : 'bg-[#24201C] hover:bg-[#2F2A25] dark:bg-[#F3F1ED] dark:hover:bg-amber-50/90'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-xl shrink-0">{c.flag}</span>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold truncate">
                      {c.code}{' '}
                      <span
                        className={`font-medium text-[11px] ${
                          isSelected ? 'text-white/90' : 'text-[#B8ABA0] dark:text-stone-500'
                        }`}
                      >
                        · {isEn ? c.nameEn : c.nameTa}
                      </span>
                    </div>
                    <div
                      className={`text-[10.5px] font-mono-tabular ${
                        isSelected ? 'text-white/90' : 'text-[#9D9085] dark:text-stone-500'
                      }`}
                    >
                      1 {fromMeta.code} = {formatNumber(targetRate, 3)} {c.code}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0 flex flex-col items-end gap-0.5">
                  <span className="font-mono-tabular text-xs sm:text-sm font-extrabold">
                    {c.symbol} {formatNumber(converted)}
                  </span>
                  <FxDeltaBadge pct={pctDelta} onAmber={isSelected} compact />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
