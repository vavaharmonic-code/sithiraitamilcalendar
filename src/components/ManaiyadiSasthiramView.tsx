import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Ruler,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import {
  evaluateManaiyadiFeet,
  MANAIYADI_TABLE,
  ROOM_RECOMMENDATIONS,
  type ManaiyadiEvaluation,
} from '../data/manaiyadiSasthiram';
import { triggerHaptic } from '../utils/haptics';
import { ManaiyadiRealisticIcon } from './RealisticIcons';

interface ManaiyadiSasthiramViewProps {
  deviceView?: 'android-phone' | 'iphone-tablet' | 'desktop';
  onToast?: (msg: string) => void;
}

type TableFilter = 'all' | 'good' | 'avoid';

export const ManaiyadiSasthiramView: React.FC<ManaiyadiSasthiramViewProps> = ({
  deviceView = 'desktop',
  onToast,
}) => {
  const { isEn, t } = useLanguage();

  const [lengthInput, setLengthInput] = useState<string>('16');
  const [widthInput, setWidthInput] = useState<string>('10');
  const [evaluatedLength, setEvaluatedLength] = useState<number | null>(16);
  const [evaluatedWidth, setEvaluatedWidth] = useState<number | null>(10);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [showFullTable, setShowFullTable] = useState<boolean>(false);
  const [tableFilter, setTableFilter] = useState<TableFilter>('good');

  const resultRef = useRef<HTMLDivElement | null>(null);

  const lengthResult = useMemo(
    () => (evaluatedLength !== null ? evaluateManaiyadiFeet(evaluatedLength) : null),
    [evaluatedLength]
  );

  const widthResult = useMemo(
    () => (evaluatedWidth !== null ? evaluateManaiyadiFeet(evaluatedWidth) : null),
    [evaluatedWidth]
  );

  const filteredTable = useMemo(() => {
    if (tableFilter === 'all') return MANAIYADI_TABLE;
    return MANAIYADI_TABLE.filter((row) => row.status === tableFilter);
  }, [tableFilter]);

  const handleCalculate = (e: React.FormEvent) => {
    e.preventDefault();
    triggerHaptic('light');

    const rawL = lengthInput.trim();
    const rawW = widthInput.trim();

    if (!rawL && !rawW) {
      setValidationError(
        t(
          'நீளம் அல்லது அகலத்தை (1 – 100 அடி) உள்ளிடவும்.',
          'Please enter Length or Width in feet (1 – 100 ft).'
        )
      );
      setEvaluatedLength(null);
      setEvaluatedWidth(null);
      return;
    }

    const parsedL = rawL ? Number(rawL) : null;
    const parsedW = rawW ? Number(rawW) : null;

    if (
      (parsedL !== null && (!Number.isFinite(parsedL) || parsedL < 1 || parsedL > 1000)) ||
      (parsedW !== null && (!Number.isFinite(parsedW) || parsedW < 1 || parsedW > 1000))
    ) {
      setValidationError(
        t(
          'சரியான அளவை (1 முதல் 100 அடிக்குள்) உள்ளிடவும்.',
          'Please enter a valid positive number of feet (1 – 100 ft).'
        )
      );
      return;
    }

    setValidationError(null);
    setEvaluatedLength(parsedL !== null ? Math.round(parsedL) : null);
    setEvaluatedWidth(parsedW !== null ? Math.round(parsedW) : null);
  };

  const applySampleSize = (len: number, wid: number, roomLabel: string) => {
    triggerHaptic('light');
    setLengthInput(String(len));
    setWidthInput(String(wid));
    setEvaluatedLength(len);
    setEvaluatedWidth(wid);
    setValidationError(null);
    onToast?.(
      isEn
        ? `Loaded ${roomLabel} (${len} × ${wid} ft)`
        : `${roomLabel} (${len} × ${wid} அடி) கணக்கிடப்பட்டது`
    );
    window.requestAnimationFrame(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  const applySuggestedFoot = (axis: 'length' | 'width', feet: number) => {
    triggerHaptic('light');
    setValidationError(null);
    if (axis === 'length') {
      setLengthInput(String(feet));
      setEvaluatedLength(feet);
    } else {
      setWidthInput(String(feet));
      setEvaluatedWidth(feet);
    }
  };

  const isCompactPhone = deviceView === 'android-phone';
  const cardRadius = deviceView === 'iphone-tablet' ? 'rounded-3xl' : 'rounded-2xl';
  const resultGridClass = isCompactPhone ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2';
  const tableGridClass = isCompactPhone
    ? 'grid-cols-1'
    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  const renderEvaluationCard = (
    axis: 'length' | 'width',
    labelTa: string,
    labelEn: string,
    evalData: ManaiyadiEvaluation
  ) => {
    const isGood = evalData.entry.status === 'good';
    return (
      <div
        className={`min-w-0 max-w-full overflow-hidden rounded-2xl p-3.5 sm:p-4 space-y-2.5 shadow-sm transition-colors ${
          isGood
            ? 'bg-emerald-950/45 dark:bg-emerald-50'
            : 'bg-rose-950/40 dark:bg-rose-50'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span className="text-xs font-semibold text-[#DCD4CA] dark:text-stone-600">
              {t(labelTa, labelEn)}
            </span>
            <span className="text-lg sm:text-xl font-extrabold font-mono-tabular text-[#F8F4EE] dark:text-[#14110E]">
              {evalData.inputFeet} {t('அடி', 'ft')}
            </span>
          </div>

          <span
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[clamp(10px,2.6vw,12px)] font-bold whitespace-nowrap shrink-0 ${
              isGood
                ? 'bg-emerald-600 text-white dark:bg-emerald-600 dark:text-white'
                : 'bg-rose-600 text-white dark:bg-rose-600 dark:text-white'
            }`}
          >
            {isGood ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>
              {isGood
                ? t('நன்மை', 'Auspicious')
                : t('தீமை · தவிர்க்கவும்', 'Avoid')}
            </span>
          </span>
        </div>

        {evalData.usedCycle && (
          <p className="text-[11px] font-medium text-[#B8ABA0] dark:text-stone-600">
            {isEn
              ? `100-ft cycle equivalent: ${evalData.effectiveFeet} ft`
              : `100 அடி சுழற்சி முறைப்படி: ${evalData.effectiveFeet} அடி பலன்`}
          </p>
        )}

        <div className="space-y-1">
          <p
            className={`text-sm sm:text-base font-extrabold leading-snug break-words ${
              isGood
                ? 'text-emerald-300 dark:text-emerald-800'
                : 'text-amber-300 dark:text-rose-800'
            }`}
          >
            {isEn ? evalData.entry.titleEn : evalData.entry.titleTa}
          </p>
          <p className="text-xs sm:text-[13px] leading-relaxed text-[#DCD4CA] dark:text-stone-700 break-words">
            {isEn ? evalData.entry.detailEn : evalData.entry.detailTa}
          </p>
        </div>

        {!isGood && evalData.nearestGoodFeet.length > 0 && (
          <div className="pt-2 border-t border-white/10 dark:border-rose-200/80 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[#B8ABA0] dark:text-stone-600 font-medium">
              {t('அருகிலுள்ள உகந்த அடி:', 'Nearest auspicious:')}
            </span>
            {evalData.nearestGoodFeet.map((goodFt) => (
              <button
                key={goodFt}
                type="button"
                onClick={() => applySuggestedFoot(axis, goodFt)}
                className="min-h-[28px] px-2.5 py-0.5 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 dark:bg-emerald-100 dark:hover:bg-emerald-200 text-emerald-200 dark:text-emerald-800 font-mono-tabular font-bold whitespace-nowrap transition-colors cursor-pointer"
              >
                {goodFt} {t('அடி', 'ft')}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  const totalSqFt =
    lengthResult && widthResult
      ? lengthResult.inputFeet * widthResult.inputFeet
      : null;

  const bothGood =
    lengthResult?.entry.status === 'good' && widthResult?.entry.status === 'good';
  const bothAvoid =
    lengthResult?.entry.status === 'avoid' && widthResult?.entry.status === 'avoid';

  return (
    <div
      className={`w-full max-w-full ${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-lg overflow-hidden`}
    >
      {/* Header */}
      <div className="px-4 pt-4 sm:px-6 sm:pt-6 flex items-center gap-3 min-w-0">
        <span className="w-11 h-11 rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] flex items-center justify-center shrink-0">
          <ManaiyadiRealisticIcon className="w-7 h-7" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug break-words">
            {t('மனையடி சாஸ்திரம்', 'Manaiyadi Sasthiram')}
          </h2>
          <p className="text-xs sm:text-sm text-[#B8ABA0] dark:text-stone-600 leading-snug break-words">
            {t(
              'வீடு & அறை நீளம், அகல அளவுப் பலன்',
              'Traditional House & Room Measurement Guide'
            )}
          </p>
        </div>
      </div>

      {/* Main Body */}
      <div className="px-4 py-4 sm:px-6 sm:py-5 space-y-4 sm:space-y-5">
        {/* 1. Simple Interactive Calculator */}
        <form
          onSubmit={handleCalculate}
          className="rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-3.5 sm:p-5 space-y-3.5"
        >
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
            {/* Length Input */}
            <div className="min-w-0 space-y-1.5">
              <label
                htmlFor="manaiyadi-length"
                className="block text-xs sm:text-sm font-bold text-[#F8F4EE] dark:text-[#14110E]"
              >
                {t('நீளம் (அடி)', 'Length (ft)')}
              </label>
              <div className="relative">
                <input
                  id="manaiyadi-length"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={1000}
                  step={1}
                  value={lengthInput}
                  onChange={(e) => {
                    setLengthInput(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  placeholder="16"
                  className="w-full min-w-0 min-h-[46px] rounded-xl bg-[#171411] dark:bg-white text-[#F8F4EE] dark:text-[#14110E] placeholder:text-stone-500 dark:placeholder:text-stone-400 pl-3.5 pr-11 py-2.5 text-base font-bold font-mono-tabular shadow-sm focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#B8ABA0] dark:text-stone-500">
                  {t('அடி', 'ft')}
                </span>
              </div>
            </div>

            {/* Width Input */}
            <div className="min-w-0 space-y-1.5">
              <label
                htmlFor="manaiyadi-width"
                className="block text-xs sm:text-sm font-bold text-[#F8F4EE] dark:text-[#14110E]"
              >
                {t('அகலம் (அடி)', 'Width (ft)')}
              </label>
              <div className="relative">
                <input
                  id="manaiyadi-width"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={1000}
                  step={1}
                  value={widthInput}
                  onChange={(e) => {
                    setWidthInput(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  placeholder="10"
                  className="w-full min-w-0 min-h-[46px] rounded-xl bg-[#171411] dark:bg-white text-[#F8F4EE] dark:text-[#14110E] placeholder:text-stone-500 dark:placeholder:text-stone-400 pl-3.5 pr-11 py-2.5 text-base font-bold font-mono-tabular shadow-sm focus:outline-none focus:ring-2 focus:ring-[#F59E0B]"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#B8ABA0] dark:text-stone-500">
                  {t('அடி', 'ft')}
                </span>
              </div>
            </div>
          </div>

          {validationError && (
            <p className="text-xs font-semibold text-rose-400 dark:text-rose-700">
              {validationError}
            </p>
          )}

          <button
            type="submit"
            className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white text-sm sm:text-base font-extrabold shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
          >
            <Calculator className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <span>{t('பலன் காண்க', 'Check Result')}</span>
          </button>
        </form>

        {/* 2. Independent Length & Width Results */}
        {(lengthResult || widthResult) && (
          <div ref={resultRef} className="space-y-3">
            <div className={`grid ${resultGridClass} gap-3`}>
              {lengthResult &&
                renderEvaluationCard('length', 'நீளம்', 'Length', lengthResult)}
              {widthResult &&
                renderEvaluationCard('width', 'அகலம்', 'Width', widthResult)}
            </div>

            {/* Overall Summary Strip */}
            {totalSqFt !== null && (
              <div className="rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] px-3.5 py-3 sm:px-4 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                <div className="flex items-center gap-1.5 text-[#DCD4CA] dark:text-stone-700">
                  <span className="font-semibold">{t('மொத்த பரப்பளவு:', 'Total Area:')}</span>
                  <span className="font-mono-tabular font-extrabold text-[#F8F4EE] dark:text-[#14110E]">
                    {totalSqFt.toLocaleString('en-IN')} {t('சதுர அடி', 'sq.ft')}
                  </span>
                </div>

                <span
                  className={`font-bold ${
                    bothGood
                      ? 'text-emerald-400 dark:text-emerald-700'
                      : bothAvoid
                      ? 'text-rose-400 dark:text-rose-700'
                      : 'text-[#F59E0B] dark:text-amber-700'
                  }`}
                >
                  {bothGood
                    ? t('இரு அளவுகளும் மிக உகந்தது', 'Both dimensions are auspicious')
                    : bothAvoid
                    ? t('இரு அளவுகளையும் மாற்றுவது நல்லது', 'Consider adjusting both sizes')
                    : t('தீமை அளவை அருகிலுள்ள உகந்த அடிக்கு மாற்றவும்', 'Adjust the avoid dimension')}
                </span>
              </div>
            )}
          </div>
        )}

        {/* 3. Room-wise Recommended Sizes Reference Card */}
        <section className="rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-3.5 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Ruler className="w-4 h-4 sm:w-5 sm:h-5 text-[#F59E0B] dark:text-[#6B0F1A] shrink-0" />
            <h3 className="text-sm sm:text-base font-extrabold text-[#F59E0B] dark:text-[#6B0F1A]">
              {t('அறைகளுக்கான உகந்த அளவுகள்', 'Recommended Room Sizes')}
            </h3>
          </div>

          <div className="divide-y divide-white/10 dark:divide-stone-300/70">
            {ROOM_RECOMMENDATIONS.map((item) => {
              const isDoor = item.id === 'main-door';
              return (
                <div
                  key={item.id}
                  className="py-3 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-4"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-bold text-[#F8F4EE] dark:text-[#14110E] leading-snug">
                      {isEn ? item.roomEn : item.roomTa}
                    </p>
                    <p className="text-xs sm:text-[13px] font-semibold font-mono-tabular text-emerald-300 dark:text-emerald-800 leading-snug break-words">
                      {isEn ? item.auspiciousFeetEn : item.auspiciousFeetTa}
                    </p>
                    {item.noteTa && (
                      <p className="text-[11px] text-[#B8ABA0] dark:text-stone-600 leading-snug">
                        {isEn ? item.noteEn : item.noteTa}
                      </p>
                    )}
                  </div>

                  {!isDoor && (
                    <button
                      type="button"
                      onClick={() =>
                        applySampleSize(
                          item.sampleLength,
                          item.sampleWidth,
                          isEn ? item.roomEn : item.roomTa
                        )
                      }
                      className="self-start sm:self-center min-h-[36px] px-3 py-1.5 rounded-xl bg-[#171411] hover:bg-[#322C26] dark:bg-white dark:hover:bg-amber-50 text-[#FCD34D] dark:text-[#6B0F1A] text-[clamp(11px,2.9vw,12.5px)] font-bold font-mono-tabular whitespace-nowrap shadow-sm transition-colors shrink-0 cursor-pointer"
                    >
                      {isEn ? item.sampleLabelEn : item.sampleLabelTa}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. Optional Collapsible 1–100 Feet Full Lookup Table */}
        <div className="rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] overflow-hidden">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setShowFullTable((prev) => !prev);
            }}
            aria-expanded={showFullTable}
            className="w-full min-h-[48px] px-3.5 sm:px-4 py-3 flex items-center justify-between gap-2 text-left text-[clamp(11.5px,3vw,14px)] font-bold text-[#F8F4EE] dark:text-[#14110E] hover:bg-white/5 dark:hover:bg-black/5 transition-colors cursor-pointer"
          >
            <span className="min-w-0 leading-snug">
              {t(
                '1 – 100 அடி முழுப் பலன் அட்டவணை',
                'Full 1 – 100 Feet Reference Table'
              )}
            </span>
            {showFullTable ? (
              <ChevronUp className="w-4 h-4 text-[#F59E0B] dark:text-[#6B0F1A] shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#F59E0B] dark:text-[#6B0F1A] shrink-0" />
            )}
          </button>

          {showFullTable && (
            <div className="px-3 pb-4 sm:px-4 space-y-3 border-t border-white/10 dark:border-stone-300/70 pt-3">
              {/* Simple Filter Switcher — Single-Line on All Mobile Widths */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#171411] dark:bg-white">
                {(
                  [
                    { id: 'good', labelTa: 'நன்மை', labelEn: 'Good' },
                    { id: 'avoid', labelTa: 'தீமை', labelEn: 'Avoid' },
                    { id: 'all', labelTa: 'அனைத்தும்', labelEn: 'All' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setTableFilter(tab.id);
                    }}
                    className={`min-w-0 min-h-[38px] px-1 sm:px-2.5 py-1.5 rounded-lg text-[clamp(10px,2.7vw,12.5px)] font-bold whitespace-nowrap truncate transition-colors cursor-pointer ${
                      tableFilter === tab.id
                        ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-xs'
                        : 'text-[#DCD4CA] dark:text-stone-700 hover:text-white dark:hover:text-[#14110E]'
                    }`}
                  >
                    {t(tab.labelTa, tab.labelEn)}
                  </button>
                ))}
              </div>

              <div className={`grid ${tableGridClass} gap-2 max-h-[360px] overflow-y-auto pr-0.5`}>
                {filteredTable.map((row) => {
                  const isGood = row.status === 'good';
                  return (
                    <button
                      key={row.feet}
                      type="button"
                      onClick={() => {
                        applySuggestedFoot('length', row.feet);
                        resultRef.current?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'nearest',
                        });
                      }}
                      className="min-w-0 rounded-xl bg-[#171411] dark:bg-white px-2.5 sm:px-3 py-2.5 text-left flex items-center justify-between gap-2 hover:brightness-110 dark:hover:bg-amber-50/70 transition-all cursor-pointer"
                    >
                      <div className="min-w-0 flex items-baseline gap-1.5 sm:gap-2">
                        <span className="font-mono-tabular text-[clamp(11px,2.8vw,13px)] font-extrabold text-[#F59E0B] dark:text-[#6B0F1A] whitespace-nowrap shrink-0">
                          {row.feet} {t('அடி', 'ft')}
                        </span>
                        <span className="text-[clamp(11px,2.8vw,13px)] font-semibold text-[#F8F4EE] dark:text-[#14110E] truncate">
                          {isEn ? row.titleEn : row.titleTa}
                        </span>
                      </div>
                      <span
                        className={`text-[10.5px] font-bold whitespace-nowrap shrink-0 ${
                          isGood
                            ? 'text-emerald-400 dark:text-emerald-700'
                            : 'text-rose-400 dark:text-rose-700'
                        }`}
                      >
                        {isGood ? t('நன்மை', 'Good') : t('தீமை', 'Avoid')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
