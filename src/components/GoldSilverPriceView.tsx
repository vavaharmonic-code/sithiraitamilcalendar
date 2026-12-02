import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Calculator, RefreshCw, Share2, TrendingUp } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useShareImage } from '../contexts/ShareImageContext';
import { GoldSilverRealisticIcon } from './RealisticIcons';
import { triggerHaptic } from '../utils/haptics';

interface GoldSilverPriceViewProps {
  deviceView: 'android-phone' | 'iphone-tablet' | 'desktop';
  onToast: (msg: string) => void;
}

interface MetalRateSnapshot {
  gold24PerGramInr: number;
  gold22PerGramInr: number;
  gold18PerGramInr: number;
  silverPerGramInr: number;
  gold24Change: number;
  gold24ChangePct: number;
  gold22Change: number;
  gold22ChangePct: number;
  gold18Change: number;
  gold18ChangePct: number;
  silverChange: number;
  silverChangePct: number;
  rateDate: string;
  updatedAt: string;
  source: 'live' | 'spot-derived' | 'cached' | 'indicative';
  provider: string;
}

interface CityOption {
  id: string;
  nameTa: string;
  nameEn: string;
  goldDeltaPerGram: number; // Minor Indian city bullion spread in INR
  silverDeltaPerGram: number;
}

const METAL_CACHE_KEY = 'sithirai_gold_silver_rates_v2';

const FALLBACK_RATES: MetalRateSnapshot = {
  gold24PerGramInr: 12589,
  gold22PerGramInr: 11540,
  gold18PerGramInr: 9442,
  silverPerGramInr: 165,
  gold24Change: 0,
  gold24ChangePct: 0,
  gold22Change: 0,
  gold22ChangePct: 0,
  gold18Change: 0,
  gold18ChangePct: 0,
  silverChange: 0,
  silverChangePct: 0,
  rateDate: '',
  updatedAt: new Date().toISOString(),
  source: 'indicative',
  provider: 'Chennai Bullion',
};

const CITIES: CityOption[] = [
  { id: 'chennai', nameTa: 'சென்னை', nameEn: 'Chennai', goldDeltaPerGram: 0, silverDeltaPerGram: 0 },
  { id: 'coimbatore', nameTa: 'கோயம்புத்தூர்', nameEn: 'Coimbatore', goldDeltaPerGram: 0, silverDeltaPerGram: 0 },
  { id: 'madurai', nameTa: 'மதுரை', nameEn: 'Madurai', goldDeltaPerGram: 0, silverDeltaPerGram: 0 },
  { id: 'trichy', nameTa: 'திருச்சி', nameEn: 'Trichy', goldDeltaPerGram: 0, silverDeltaPerGram: 0 },
  { id: 'salem', nameTa: 'சேலம்', nameEn: 'Salem', goldDeltaPerGram: 0, silverDeltaPerGram: 0 },
  { id: 'karaikal', nameTa: 'காரைக்கால்', nameEn: 'Karaikal', goldDeltaPerGram: -5, silverDeltaPerGram: -0.5 },
  { id: 'bengaluru', nameTa: 'பெங்களூரு', nameEn: 'Bengaluru', goldDeltaPerGram: -15, silverDeltaPerGram: -2.0 },
  { id: 'mumbai', nameTa: 'மும்பை', nameEn: 'Mumbai', goldDeltaPerGram: -20, silverDeltaPerGram: -2.5 },
];

function readCachedRates(): MetalRateSnapshot {
  try {
    const raw = localStorage.getItem(METAL_CACHE_KEY);
    if (!raw) return FALLBACK_RATES;
    const parsed = JSON.parse(raw) as Partial<MetalRateSnapshot>;
    if (
      typeof parsed.gold24PerGramInr === 'number' &&
      parsed.gold24PerGramInr > 3000 &&
      typeof parsed.gold22PerGramInr === 'number' &&
      parsed.gold22PerGramInr > 2500 &&
      typeof parsed.silverPerGramInr === 'number' &&
      parsed.silverPerGramInr > 20
    ) {
      return {
        ...FALLBACK_RATES,
        ...parsed,
        source: 'cached',
      };
    }
    return FALLBACK_RATES;
  } catch {
    return FALLBACK_RATES;
  }
}

function formatInr(amount: number, decimals = 0): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

const RateDeltaBadge: React.FC<{
  change: number;
  changePct: number;
  decimals?: number;
  onAmber?: boolean;
}> = ({ change, changePct, decimals = 0, onAmber = false }) => {
  if (!Number.isFinite(change) || Math.abs(change) < 0.005) {
    return (
      <span
        className={`inline-flex items-center gap-0.5 text-[10.5px] font-mono-tabular font-semibold px-1.5 py-0.5 rounded-md shrink-0 ${
          onAmber
            ? 'bg-black/15 text-white/90'
            : 'bg-white/8 dark:bg-stone-100 text-[#B8ABA0] dark:text-stone-500'
        }`}
      >
        <span>— 0.00%</span>
      </span>
    );
  }

  const isUp = change > 0;
  const absChange =
    decimals > 0 ? Math.abs(change).toFixed(decimals) : Math.round(Math.abs(change)).toLocaleString('en-IN');
  const absPct = Math.abs(changePct).toFixed(2);

  const colorClasses = onAmber
    ? isUp
      ? 'bg-black/22 text-emerald-200'
      : 'bg-black/22 text-rose-200'
    : isUp
    ? 'bg-emerald-500/12 text-emerald-400 dark:bg-emerald-50 dark:text-emerald-700'
    : 'bg-rose-500/12 text-rose-400 dark:bg-rose-50 dark:text-rose-700';

  return (
    <span
      className={`inline-flex items-center gap-1 text-[10.5px] font-mono-tabular font-bold px-1.5 py-0.5 rounded-md shrink-0 ${colorClasses}`}
    >
      <span className="text-[9px] leading-none" aria-hidden="true">
        {isUp ? '▲' : '▼'}
      </span>
      <span>
        {isUp ? '+' : '-'}₹{absChange} ({absPct}%)
      </span>
    </span>
  );
};

export const GoldSilverPriceView: React.FC<GoldSilverPriceViewProps> = ({
  deviceView,
  onToast,
}) => {
  const { isEn, t } = useLanguage();
  const { openShareImage } = useShareImage();
  const [rates, setRates] = useState<MetalRateSnapshot>(readCachedRates);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [selectedCityId, setSelectedCityId] = useState<string>('chennai');

  // Jewellery Price Calculator State
  const [calcPurity, setCalcPurity] = useState<'22k' | '24k' | '18k' | 'silver'>('22k');
  const [calcUnit, setCalcUnit] = useState<'gram' | 'sovereign'>('gram');
  const [calcWeight, setCalcWeight] = useState<string>('8');
  const [makingPercent, setMakingPercent] = useState<number>(8);
  const [includeGst, setIncludeGst] = useState<boolean>(true);

  const fetchLiveRates = useCallback(
    async (manual = false) => {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/market/metals${manual ? '?refresh=1' : ''}`, {
          cache: 'no-store',
        });
        if (!res.ok) {
          throw new Error('Live bullion fetch failed');
        }

        const data = (await res.json()) as Partial<MetalRateSnapshot>;
        if (
          typeof data.gold24PerGramInr !== 'number' ||
          typeof data.gold22PerGramInr !== 'number' ||
          typeof data.silverPerGramInr !== 'number'
        ) {
          throw new Error('Invalid bullion payload');
        }

        const next: MetalRateSnapshot = {
          gold24PerGramInr: data.gold24PerGramInr,
          gold22PerGramInr: data.gold22PerGramInr,
          gold18PerGramInr:
            typeof data.gold18PerGramInr === 'number'
              ? data.gold18PerGramInr
              : Math.round(data.gold24PerGramInr * 0.75),
          silverPerGramInr: data.silverPerGramInr,
          gold24Change: Number(data.gold24Change || 0),
          gold24ChangePct: Number(data.gold24ChangePct || 0),
          gold22Change: Number(data.gold22Change || 0),
          gold22ChangePct: Number(data.gold22ChangePct || 0),
          gold18Change: Number(data.gold18Change || 0),
          gold18ChangePct: Number(data.gold18ChangePct || 0),
          silverChange: Number(data.silverChange || 0),
          silverChangePct: Number(data.silverChangePct || 0),
          rateDate: data.rateDate || '',
          updatedAt: data.updatedAt || new Date().toISOString(),
          source: data.source === 'spot-derived' ? 'spot-derived' : 'live',
          provider: data.provider || 'Chennai Bullion Live',
        };

        setRates(next);
        try {
          localStorage.setItem(METAL_CACHE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        if (manual) {
          onToast(
            t('தங்கம் & வெள்ளி நேரலை விலை புதுப்பிக்கப்பட்டது', 'Live gold & silver prices refreshed')
          );
        }
      } catch {
        if (manual) {
          onToast(
            t(
              'நேரலை இணைப்பு கிடைக்கவில்லை; கடைசியாகப் பதிவான விலை காட்டப்படுகிறது',
              'Unable to reach live feed; showing cached rates'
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
    void fetchLiveRates(false);
  }, [fetchLiveRates]);

  const city = useMemo(
    () => CITIES.find((c) => c.id === selectedCityId) ?? CITIES[0],
    [selectedCityId]
  );

  const gold24PerGram = Math.max(1000, Math.round(rates.gold24PerGramInr + city.goldDeltaPerGram));
  const gold22PerGram = Math.max(1000, Math.round(rates.gold22PerGramInr + city.goldDeltaPerGram));
  const gold18PerGram = Math.max(1000, Math.round(rates.gold18PerGramInr + Math.round(city.goldDeltaPerGram * 0.75)));
  const silverPerGram = Number(Math.max(10, rates.silverPerGramInr + city.silverDeltaPerGram).toFixed(2));

  const parsedWeight = Math.max(0, Number(calcWeight) || 0);
  const totalGrams = calcUnit === 'sovereign' ? parsedWeight * 8 : parsedWeight;
  const activeUnitRate =
    calcPurity === '22k'
      ? gold22PerGram
      : calcPurity === '24k'
      ? gold24PerGram
      : calcPurity === '18k'
      ? gold18PerGram
      : silverPerGram;

  const metalValue = totalGrams * activeUnitRate;
  const makingCharge = metalValue * (makingPercent / 100);
  const subTotal = metalValue + makingCharge;
  const gstAmount = includeGst ? subTotal * 0.03 : 0;
  const grandTotal = subTotal + gstAmount;

  const updatedTimeLabel = useMemo(() => {
    try {
      const d = new Date(rates.updatedAt);
      return d.toLocaleTimeString(isEn ? 'en-IN' : 'ta-IN', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  }, [rates.updatedAt, isEn]);

  const handleShareRates = () => {
    triggerHaptic('light');
    const text = isEn
      ? `Sithirai Tamil Calendar · Today's Gold & Silver Price (${city.nameEn})\n\n` +
        `22K Gold (916): ${formatInr(gold22PerGram)} / 1g · ${formatInr(gold22PerGram * 8)} / 1 Sovereign (8g)\n` +
        `24K Gold (999): ${formatInr(gold24PerGram)} / 1g · ${formatInr(gold24PerGram * 10)} / 10g\n` +
        `18K Gold: ${formatInr(gold18PerGram)} / 1g\n` +
        `Silver: ${formatInr(silverPerGram, 2)} / 1g · ${formatInr(Math.round(silverPerGram * 1000))} / 1 kg`
      : `சித்திரை தமிழ் நாட்காட்டி · இன்றைய தங்கம் & வெள்ளி விலை (${city.nameTa})\n\n` +
        `22K ஆபரணத் தங்கம் (916): ${formatInr(gold22PerGram)} / 1 கிராம் · ${formatInr(gold22PerGram * 8)} / 1 சவரன் (8g)\n` +
        `24K சுத்தத் தங்கம் (999): ${formatInr(gold24PerGram)} / 1 கிராம் · ${formatInr(gold24PerGram * 10)} / 10 கிராம்\n` +
        `18K தங்கம்: ${formatInr(gold18PerGram)} / 1 கிராம்\n` +
        `வெள்ளி: ${formatInr(silverPerGram, 2)} / 1 கிராம் · ${formatInr(Math.round(silverPerGram * 1000))} / 1 கிலோ`;

    const dateLabel =
      rates.rateDate ||
      new Date().toLocaleDateString(isEn ? 'en-IN' : 'ta-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

    openShareImage({
      kind: 'gold',
      title: t('இன்றைய தங்கம் & வெள்ளி விலை', "Today's Gold & Silver Price"),
      filenameBase: `gold-silver-price-${city.id}`,
      fallbackText: text,
      cityName: isEn ? city.nameEn : city.nameTa,
      dateLabel,
      updatedLabel: updatedTimeLabel,
      gold24_1g: formatInr(gold24PerGram),
      gold24_10g: formatInr(gold24PerGram * 10),
      gold22_1g: formatInr(gold22PerGram),
      gold22_8g: formatInr(gold22PerGram * 8),
      gold18_1g: formatInr(gold18PerGram),
      silver_1g: formatInr(silverPerGram, 2),
      silver_1kg: formatInr(Math.round(silverPerGram * 1000)),
    });
  };

  const cardRadius = deviceView === 'iphone-tablet' ? 'rounded-3xl' : 'rounded-2xl';

  return (
    <div className="space-y-4">
      {/* Header & City Selector Card */}
      <section
        className={`${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-lg p-4 sm:p-6 space-y-4`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-12 h-12 rounded-2xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] shadow-md flex items-center justify-center shrink-0">
              <GoldSilverRealisticIcon className="w-8 h-8" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug break-words">
                {t('இன்றைய தங்கம் & வெள்ளி விலை', "Today's Gold & Silver Price")}
              </h2>
              <p className="text-xs sm:text-sm text-[#C8BDB2] dark:text-stone-600">
                {isEn ? city.nameEn : city.nameTa}
                {rates.rateDate ? ` · ${rates.rateDate}` : ''} ·{' '}
                {rates.source === 'live'
                  ? t(`நேரலை சந்தை விலை (${updatedTimeLabel})`, `Live bullion rate (${updatedTimeLabel})`)
                  : rates.source === 'spot-derived'
                  ? t(`சர்வதேச நேரலை விலை (${updatedTimeLabel})`, `Live spot-derived (${updatedTimeLabel})`)
                  : rates.source === 'cached'
                  ? t(`பதிவான விலை (${updatedTimeLabel})`, `Cached rate (${updatedTimeLabel})`)
                  : t('சந்தை குறிப்பு விலை', 'Indicative market rate')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                void fetchLiveRates(true);
              }}
              disabled={isLoading}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white text-xs sm:text-sm font-bold shadow-sm inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              <span>{t('புதுப்பி', 'Refresh')}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleShareRates()}
              aria-label={t('விலை பகிர்', 'Share rates')}
              className="min-h-[42px] min-w-[42px] rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] hover:bg-[#322C26] dark:hover:bg-stone-200 flex items-center justify-center cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-[#F59E0B] dark:text-amber-700" />
            </button>
          </div>
        </div>

        {/* City Filter Row */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {CITIES.map((c) => {
            const active = c.id === selectedCityId;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setSelectedCityId(c.id);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-sm'
                    : 'bg-[#24201C] dark:bg-[#F3F1ED] text-[#DCD4CA] dark:text-stone-700 hover:text-white dark:hover:text-stone-950'
                }`}
              >
                {isEn ? c.nameEn : c.nameTa}
              </button>
            );
          })}
        </div>
      </section>

      {/* Primary Live Rate Cards (4-column KPI strip with compact professional fluctuation indicators) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* 22K Gold (916) */}
        <div
          className={`${cardRadius} bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-md p-4 sm:p-5 space-y-2`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold opacity-95 truncate">
              {t('22K ஆபரணத் தங்கம் (916)', '22K Gold (916)')}
            </p>
            <RateDeltaBadge
              change={rates.gold22Change}
              changePct={rates.gold22ChangePct}
              onAmber
            />
          </div>
          <div className="font-mono-tabular text-2xl sm:text-3xl font-extrabold tracking-tight">
            {formatInr(gold22PerGram)}
            <span className="text-xs font-semibold opacity-90 ml-1">
              {t('/ கிராம்', '/ gram')}
            </span>
          </div>
          <p className="text-xs font-bold font-mono-tabular pt-1.5 border-t border-white/25">
            {t('1 சவரன் (8g):', '1 Sovereign (8g):')} {formatInr(gold22PerGram * 8)}
          </p>
        </div>

        {/* 24K Gold (999) */}
        <div
          className={`${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md p-4 sm:p-5 space-y-2`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#F59E0B] dark:text-amber-700 truncate">
              {t('24K சுத்தத் தங்கம் (999)', '24K Pure Gold (999)')}
            </p>
            <RateDeltaBadge
              change={rates.gold24Change}
              changePct={rates.gold24ChangePct}
            />
          </div>
          <div className="font-mono-tabular text-2xl sm:text-3xl font-extrabold tracking-tight">
            {formatInr(gold24PerGram)}
            <span className="text-xs font-semibold text-[#B8ABA0] dark:text-stone-500 ml-1">
              {t('/ கிராம்', '/ gram')}
            </span>
          </div>
          <p className="text-xs font-semibold font-mono-tabular text-[#DCD4CA] dark:text-stone-600 pt-1.5 border-t border-white/10 dark:border-stone-200">
            {t('10 கிராம்:', '10 Grams:')} {formatInr(gold24PerGram * 10)}
          </p>
        </div>

        {/* 18K Gold */}
        <div
          className={`${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md p-4 sm:p-5 space-y-2`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#F59E0B] dark:text-amber-700 truncate">
              {t('18K தங்கம் (750)', '18K Gold (750)')}
            </p>
            <RateDeltaBadge
              change={rates.gold18Change}
              changePct={rates.gold18ChangePct}
            />
          </div>
          <div className="font-mono-tabular text-2xl sm:text-3xl font-extrabold tracking-tight">
            {formatInr(gold18PerGram)}
            <span className="text-xs font-semibold text-[#B8ABA0] dark:text-stone-500 ml-1">
              {t('/ கிராம்', '/ gram')}
            </span>
          </div>
          <p className="text-xs font-semibold font-mono-tabular text-[#DCD4CA] dark:text-stone-600 pt-1.5 border-t border-white/10 dark:border-stone-200">
            {t('1 சவரன் (8g):', '1 Sovereign (8g):')} {formatInr(gold18PerGram * 8)}
          </p>
        </div>

        {/* Silver */}
        <div
          className={`${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md p-4 sm:p-5 space-y-2`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-300 dark:text-slate-600 truncate">
              {t('வெள்ளி விலை (999)', 'Silver Price (999)')}
            </p>
            <RateDeltaBadge
              change={rates.silverChange}
              changePct={rates.silverChangePct}
              decimals={2}
            />
          </div>
          <div className="font-mono-tabular text-2xl sm:text-3xl font-extrabold tracking-tight">
            {formatInr(silverPerGram, 2)}
            <span className="text-xs font-semibold text-[#B8ABA0] dark:text-stone-500 ml-1">
              {t('/ கிராம்', '/ gram')}
            </span>
          </div>
          <p className="text-xs font-semibold font-mono-tabular text-[#DCD4CA] dark:text-stone-600 pt-1.5 border-t border-white/10 dark:border-stone-200">
            {t('1 கிலோ:', '1 Kilogram:')} {formatInr(Math.round(silverPerGram * 1000))}
          </p>
        </div>
      </div>

      {/* Main 2-Column Section: Weight Table + Interactive Jewellery Cost Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Weight Comparison Table */}
        <section
          className={`lg:col-span-6 ${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md p-4 sm:p-6 space-y-4`}
        >
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#F59E0B] dark:text-amber-700" />
            <h3 className="text-base sm:text-lg font-bold">
              {t('எடை வாரியான தங்கம் & வெள்ளி அட்டவணை', 'Weight-wise Gold & Silver Rate Table')}
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-white/12 dark:border-stone-200 text-[#B8ABA0] dark:text-stone-500">
                  <th className="py-2.5 pr-2 font-semibold">{t('எடை', 'Weight')}</th>
                  <th className="py-2.5 px-2 font-semibold text-right">22K</th>
                  <th className="py-2.5 px-2 font-semibold text-right">24K</th>
                  <th className="py-2.5 pl-2 font-semibold text-right">{t('வெள்ளி', 'Silver')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8 dark:divide-stone-200/80 font-mono-tabular">
                {[
                  { g: 1, labelTa: '1 கிராம்', labelEn: '1 Gram' },
                  { g: 4, labelTa: '4 கிராம் (½ சவரன்)', labelEn: '4g (½ Sov)' },
                  { g: 8, labelTa: '8 கிராம் (1 சவரன்)', labelEn: '8g (1 Sov)' },
                  { g: 10, labelTa: '10 கிராம்', labelEn: '10 Grams' },
                  { g: 100, labelTa: '100 கிராம்', labelEn: '100 Grams' },
                ].map((row) => (
                  <tr
                    key={row.g}
                    className={
                      row.g === 8
                        ? 'bg-[#24201C] dark:bg-amber-50/80 font-bold'
                        : ''
                    }
                  >
                    <td className="py-2.5 pr-2 font-sans font-semibold">
                      {isEn ? row.labelEn : row.labelTa}
                    </td>
                    <td className="py-2.5 px-2 text-right text-[#FCD34D] dark:text-amber-800 font-bold">
                      {formatInr(gold22PerGram * row.g)}
                    </td>
                    <td className="py-2.5 px-2 text-right">{formatInr(gold24PerGram * row.g)}</td>
                    <td className="py-2.5 pl-2 text-right text-slate-300 dark:text-slate-600">
                      {formatInr(Math.round(silverPerGram * row.g))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-[11px] leading-relaxed text-[#B8ABA0] dark:text-stone-500">
            {t(
              'குறிப்பு: மேலே உள்ள விலைகள் சென்னை நேரலை சந்தை நிலவரத்தின் அடிப்படையில் காட்டப்படுகின்றன. நகைக் கடைகளுக்கு ஏற்ப செய்கூலி மற்றும் 3% ஜிஎஸ்டி மாறுபடலாம்.',
              'Note: Rates reflect live Chennai retail bullion prices. Jewellery store making charges and 3% GST apply separately.'
            )}
          </p>
        </section>

        {/* Interactive Gold & Silver Jewellery Calculator */}
        <section
          className={`lg:col-span-6 ${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md p-4 sm:p-6 space-y-4`}
        >
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-[#F59E0B] dark:text-amber-700" />
            <h3 className="text-base sm:text-lg font-bold">
              {t('தங்க நகை விலை கணக்கீட்டாளர்', 'Jewellery Cost Calculator')}
            </h3>
          </div>

          {/* Purity selector */}
          <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#24201C] dark:bg-[#F3F1ED]">
            {(
              [
                { id: '22k', label: '22K' },
                { id: '24k', label: '24K' },
                { id: '18k', label: '18K' },
                { id: 'silver', label: t('வெள்ளி', 'Silver') },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setCalcPurity(opt.id);
                }}
                className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  calcPurity === opt.id
                    ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-sm'
                    : 'text-[#DCD4CA] dark:text-stone-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Weight & Unit Input */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#B8ABA0] dark:text-stone-600 block">
                {t('எடை உள்ளிடவும்', 'Enter Weight')}
              </label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={calcWeight}
                onChange={(e) => setCalcWeight(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] text-base font-mono-tabular font-bold focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#B8ABA0] dark:text-stone-600 block">
                {t('அலகு', 'Unit')}
              </label>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] min-h-[44px]">
                <button
                  type="button"
                  onClick={() => setCalcUnit('gram')}
                  className={`rounded-lg text-xs font-bold cursor-pointer ${
                    calcUnit === 'gram'
                      ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white'
                      : 'text-[#DCD4CA] dark:text-stone-700'
                  }`}
                >
                  {t('கிராம்', 'Grams')}
                </button>
                <button
                  type="button"
                  onClick={() => setCalcUnit('sovereign')}
                  className={`rounded-lg text-xs font-bold cursor-pointer ${
                    calcUnit === 'sovereign'
                      ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white'
                      : 'text-[#DCD4CA] dark:text-stone-700'
                  }`}
                >
                  {t('சவரன் (8g)', 'Sovereign')}
                </button>
              </div>
            </div>
          </div>

          {/* Making Charge Slider & GST Toggle */}
          <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-3.5 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>{t('செய்கூலி / சேதாரம் (Making %)', 'Making / Wastage Charges')}</span>
              <span className="font-mono-tabular font-bold text-[#F59E0B] dark:text-amber-700">
                {makingPercent}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={25}
              step={1}
              value={makingPercent}
              onChange={(e) => setMakingPercent(Number(e.target.value))}
              className="w-full accent-[#F59E0B] cursor-pointer"
            />
            <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
              <span>{t('3% GST வரி சேர்க்கவும்', 'Include 3% GST')}</span>
              <input
                type="checkbox"
                checked={includeGst}
                onChange={(e) => setIncludeGst(e.target.checked)}
                className="w-4 h-4 accent-[#F59E0B] rounded cursor-pointer"
              />
            </label>
          </div>

          {/* Breakdown Result */}
          <div className="rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-4 space-y-2 text-xs sm:text-sm">
            <div className="flex items-center justify-between">
              <span className="text-[#C8BDB2] dark:text-stone-600">
                {t(`உலோக மதிப்பு (${totalGrams.toFixed(1)}g)`, `Metal Value (${totalGrams.toFixed(1)}g)`)}
              </span>
              <span className="font-mono-tabular font-semibold">{formatInr(Math.round(metalValue))}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#C8BDB2] dark:text-stone-600">
                {t(`செய்கூலி (${makingPercent}%)`, `Making Charges (${makingPercent}%)`)}
              </span>
              <span className="font-mono-tabular font-semibold">{formatInr(Math.round(makingCharge))}</span>
            </div>
            {includeGst && (
              <div className="flex items-center justify-between">
                <span className="text-[#C8BDB2] dark:text-stone-600">{t('ஜிஎஸ்டி (3%)', 'GST (3%)')}</span>
                <span className="font-mono-tabular font-semibold">{formatInr(Math.round(gstAmount))}</span>
              </div>
            )}
            <div className="pt-2.5 mt-1 border-t border-white/12 dark:border-stone-300 flex items-center justify-between">
              <span className="font-bold text-sm sm:text-base">
                {t('மொத்த மதிப்பீடு', 'Estimated Total')}
              </span>
              <span className="font-mono-tabular text-lg sm:text-xl font-extrabold text-[#F59E0B] dark:text-amber-700">
                {formatInr(Math.round(grandTotal))}
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
