import React, { useMemo, useRef, useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import type { PanchangamDay } from '../types/calendar';
import { triggerHaptic } from '../utils/haptics';

interface PanchangamTimelineBarProps {
  panchangam: PanchangamDay;
  liveTime: Date;
  isViewingToday: boolean;
}

interface TimelineSegment {
  id: string;
  type: 'nalla' | 'gowri' | 'rahu' | 'yama' | 'kuligai';
  title: string;
  time: string;
  guidance: string;
  startMin: number;
  endMin: number;
}

const DAY_START_MIN = 6 * 60; // 06:00 AM
const DAY_END_MIN = 21 * 60;  // 09:00 PM
const DAY_SPAN_MIN = DAY_END_MIN - DAY_START_MIN;
const TRACK_INSET_PX = 14;

function toMins(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function formatMinutesLabel(totalMins: number, isEn: boolean): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMins)));
  const h24 = Math.floor(clamped / 60);
  const m = clamped % 60;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  if (isEn) {
    const periodEn = h24 < 12 ? 'AM' : 'PM';
    return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${periodEn}`;
  }
  const periodTa =
    h24 < 12 ? 'கா / AM' : h24 < 16 ? 'பி / PM' : h24 < 19 ? 'மா / PM' : 'இ / PM';
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${periodTa}`;
}

export const PanchangamTimelineBar: React.FC<PanchangamTimelineBarProps> = ({
  panchangam,
  liveTime,
  isViewingToday,
}) => {
  const { isEn, t } = useLanguage();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);
  const lastSegIdRef = useRef<string | null>(null);
  const [scrubMinutes, setScrubMinutes] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const segments = useMemo<TimelineSegment[]>(() => {
    const items: TimelineSegment[] = [
      ...panchangam.nallaNeram.map((s, idx) => ({
        id: `nalla-${idx}`,
        type: 'nalla' as const,
        title: isEn ? 'Nalla Neram' : 'நல்ல நேரம்',
        time: isEn ? s.labelEn : s.labelTa,
        guidance: isEn
          ? 'Best for auspicious events, ceremonies, and starting new ventures'
          : 'சுப காரியங்கள், புதிய முயற்சிகள் தொடங்க மிக உகந்தது',
        startMin: toMins(s.start24),
        endMin: toMins(s.end24),
      })),
      ...panchangam.gowriNallaNeram.map((s, idx) => ({
        id: `gowri-${idx}`,
        type: 'gowri' as const,
        title: isEn ? 'Gowri Nalla Neram' : 'கௌரி நல்ல நேரம்',
        time: isEn ? s.labelEn : s.labelTa,
        guidance: isEn
          ? 'Great for business deals, travel, and key discussions'
          : 'வியாபாரம், பயணம் மற்றும் முக்கிய பேச்சுவார்த்தைக்குச் சிறந்தது',
        startMin: toMins(s.start24),
        endMin: toMins(s.end24),
      })),
      {
        id: 'rahu',
        type: 'rahu' as const,
        title: isEn ? 'Rahu Kalam' : 'இராகு காலம்',
        time: isEn ? panchangam.rahuKalam.labelEn : panchangam.rahuKalam.labelTa,
        guidance: isEn
          ? 'Avoid starting new auspicious tasks during this window'
          : 'புதிய சுப காரியங்கள் தொடங்குவதைத் தவிர்ப்பது நலம்',
        startMin: toMins(panchangam.rahuKalam.start24),
        endMin: toMins(panchangam.rahuKalam.end24),
      },
      {
        id: 'yama',
        type: 'yama' as const,
        title: isEn ? 'Yamagandam' : 'எமகண்டம்',
        time: isEn ? panchangam.yamagandam.labelEn : panchangam.yamagandam.labelTa,
        guidance: isEn
          ? 'Postpone major agreements and commencing journeys'
          : 'முக்கிய ஒப்பந்தங்கள் மற்றும் பயண ஆரம்பம் தவிர்க்கவும்',
        startMin: toMins(panchangam.yamagandam.start24),
        endMin: toMins(panchangam.yamagandam.end24),
      },
      {
        id: 'kuligai',
        type: 'kuligai' as const,
        title: isEn ? 'Kuligai' : 'குளிகை',
        time: isEn ? panchangam.kuligai.labelEn : panchangam.kuligai.labelTa,
        guidance: isEn
          ? 'Favorable for savings, investments, and recurring growth actions'
          : 'சேமிப்பு, முதலீடு போன்ற வளரும் காரியங்களுக்கு உகந்தது',
        startMin: toMins(panchangam.kuligai.start24),
        endMin: toMins(panchangam.kuligai.end24),
      },
    ];
    return items.sort((a, b) => a.startMin - b.startMin);
  }, [panchangam, isEn]);

  const liveMinutes = liveTime.getHours() * 60 + liveTime.getMinutes();
  const clampedLiveMinutes = Math.max(DAY_START_MIN, Math.min(DAY_END_MIN, liveMinutes));

  const effectiveMinutes =
    scrubMinutes !== null
      ? scrubMinutes
      : isViewingToday
      ? clampedLiveMinutes
      : segments[0]?.startMin ?? DAY_START_MIN + 90;

  const progressRatio = Math.max(
    0,
    Math.min(1, (effectiveMinutes - DAY_START_MIN) / DAY_SPAN_MIN)
  );

  const activeSegment = useMemo(() => {
    const exact = segments.find(
      (s) => effectiveMinutes >= s.startMin && effectiveMinutes < s.endMin
    );
    if (exact) return exact;
    return null;
  }, [segments, effectiveMinutes]);

  const nextUpcomingSegment = useMemo(() => {
    return (
      segments.find(
        (s) => s.startMin > effectiveMinutes && (s.type === 'nalla' || s.type === 'gowri')
      ) ??
      segments.find((s) => s.startMin > effectiveMinutes) ??
      null
    );
  }, [segments, effectiveMinutes]);

  const updateScrubFromClientX = (clientX: number) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    if (rect.width <= 0) return;

    const usableWidth = Math.max(1, rect.width - TRACK_INSET_PX * 2);
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left - TRACK_INSET_PX) / usableWidth));
    const nextMin = Math.round(DAY_START_MIN + ratio * DAY_SPAN_MIN);
    setScrubMinutes(nextMin);

    const hit = segments.find((s) => nextMin >= s.startMin && nextMin < s.endMin);
    const hitId = hit?.id ?? null;
    if (hitId !== lastSegIdRef.current) {
      lastSegIdRef.current = hitId;
      if (hitId) triggerHaptic('light');
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    updateScrubFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    updateScrubFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer already released
    }
  };

  // 5 maximally distinct, high-contrast normal 2-stop gradients matching legend boxes & text 1-to-1
  const segmentBarColor = (type: TimelineSegment['type'], isSelected: boolean) => {
    const stateClass = isSelected
      ? 'brightness-105 shadow-md z-10'
      : 'opacity-95 shadow-xs';
    if (type === 'nalla') {
      return `bg-gradient-to-b from-[#10B981] to-[#047857] ${stateClass}`;
    }
    if (type === 'gowri') {
      return `bg-gradient-to-b from-[#F59E0B] to-[#D97706] ${stateClass}`;
    }
    if (type === 'kuligai') {
      return `bg-gradient-to-b from-[#0EA5E9] to-[#0369A1] ${stateClass}`;
    }
    if (type === 'rahu') {
      return `bg-gradient-to-b from-[#F43F5E] to-[#BE123C] ${stateClass}`;
    }
    return `bg-gradient-to-b from-[#8B5CF6] to-[#6D28D9] ${stateClass}`;
  };

  const accentTextColor = (type: TimelineSegment['type']) => {
    if (type === 'nalla') return 'text-[#34D399] dark:text-[#047857]';
    if (type === 'gowri') return 'text-[#F59E0B] dark:text-[#B45309]';
    if (type === 'kuligai') return 'text-[#38BDF8] dark:text-[#0369A1]';
    if (type === 'rahu') return 'text-[#FB7185] dark:text-[#BE123C]';
    return 'text-[#C4B5FD] dark:text-[#6D28D9]';
  };

  const activeSwatchColor = (type: TimelineSegment['type']) => {
    if (type === 'nalla') return 'bg-gradient-to-b from-[#10B981] to-[#047857]';
    if (type === 'gowri') return 'bg-gradient-to-b from-[#F59E0B] to-[#D97706]';
    if (type === 'kuligai') return 'bg-gradient-to-b from-[#0EA5E9] to-[#0369A1]';
    if (type === 'rahu') return 'bg-gradient-to-b from-[#F43F5E] to-[#BE123C]';
    return 'bg-gradient-to-b from-[#8B5CF6] to-[#6D28D9]';
  };

  const legendItems = [
    {
      id: 'nalla',
      label: t('நல்ல', 'Good'),
      color: 'bg-gradient-to-b from-[#10B981] to-[#047857]',
      textColor: 'text-[#34D399] dark:text-[#047857]',
    },
    {
      id: 'gowri',
      label: t('கௌரி', 'Gowri'),
      color: 'bg-gradient-to-b from-[#F59E0B] to-[#D97706]',
      textColor: 'text-[#F59E0B] dark:text-[#B45309]',
    },
    {
      id: 'kuligai',
      label: t('குளிகை', 'Kuligai'),
      color: 'bg-gradient-to-b from-[#0EA5E9] to-[#0369A1]',
      textColor: 'text-[#38BDF8] dark:text-[#0369A1]',
    },
    {
      id: 'rahu',
      label: t('இராகு', 'Rahu'),
      color: 'bg-gradient-to-b from-[#F43F5E] to-[#BE123C]',
      textColor: 'text-[#FB7185] dark:text-[#BE123C]',
    },
    {
      id: 'yama',
      label: t('எமகண்டம்', 'Yama'),
      color: 'bg-gradient-to-b from-[#8B5CF6] to-[#6D28D9]',
      textColor: 'text-[#C4B5FD] dark:text-[#6D28D9]',
    },
  ];

  const ticks = isEn
    ? [
        { label: '6 AM', ratio: 0 },
        { label: '9 AM', ratio: 0.2 },
        { label: '12 PM', ratio: 0.4 },
        { label: '3 PM', ratio: 0.6 },
        { label: '6 PM', ratio: 0.8 },
        { label: '9 PM', ratio: 1 },
      ]
    : [
        { label: '6 கா', ratio: 0 },
        { label: '9 கா', ratio: 0.2 },
        { label: '12 பி', ratio: 0.4 },
        { label: '3 பி', ratio: 0.6 },
        { label: '6 மா', ratio: 0.8 },
        { label: '9 இ', ratio: 1 },
      ];

  // Concentric pixel-safe horizontal positioning strictly within the rounded-xl box
  const thumbLeftCalc = `calc(${TRACK_INSET_PX}px + (100% - ${TRACK_INSET_PX * 2}px) * ${progressRatio})`;

  return (
    <div className="mt-4 pt-4 border-t border-white/10 dark:border-stone-200 space-y-2.5">
      {/* Header + Full 5-Color Aligned Legend */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] sm:text-xs">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 leading-snug">
          <span className="font-semibold text-[#F8F4EE] dark:text-[#14110E]">
            {t('நாளின் நேரக் கோடு', 'Daily Timing Line')}
          </span>
          <span className="text-[10.5px] sm:text-[11px] text-[#B8ABA0] dark:text-stone-500">
            {t('(இடது / வலது நகர்த்தி காண்க)', '(Drag left / right to inspect)')}
          </span>
          {scrubMinutes !== null && isViewingToday && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setScrubMinutes(null);
              }}
              className="text-[11px] font-semibold text-[#F59E0B] dark:text-amber-700 hover:underline cursor-pointer whitespace-nowrap"
            >
              {t('இப்போது', 'Now')}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] sm:text-[11px] leading-none">
          {legendItems.map((item) => (
            <span
              key={item.id}
              className="inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span
                className={`w-2.5 h-2.5 rounded-[3px] shrink-0 shadow-xs ${item.color}`}
                aria-hidden="true"
              />
              <span className={`font-semibold leading-none ${item.textColor}`}>
                {item.label}
              </span>
            </span>
          ))}
        </div>
      </div>

      {/* Interactive Smooth-Scrubbing Track — Compact Slim Scrubber Showing Full Color Box */}
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={t('நாளின் நேரக் கோடு நகர்த்தி', 'Daily timing scrubber')}
        aria-valuemin={DAY_START_MIN}
        aria-valuemax={DAY_END_MIN}
        aria-valuenow={effectiveMinutes}
        aria-valuetext={formatMinutesLabel(effectiveMinutes, isEn)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            setScrubMinutes(Math.max(DAY_START_MIN, effectiveMinutes - 15));
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            setScrubMinutes(Math.min(DAY_END_MIN, effectiveMinutes + 15));
          }
        }}
        className="relative h-9 sm:h-10 rounded-xl bg-[#24201C] dark:bg-[#EAE6DF] shadow-inner overflow-hidden select-none touch-none cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
      >
        {/* Subtle Internal Hour Reference Hairlines (Exact Match with Hour Labels Below) */}
        <div
          className="absolute inset-y-1.5 pointer-events-none"
          style={{ left: `${TRACK_INSET_PX}px`, right: `${TRACK_INSET_PX}px` }}
        >
          {[0.2, 0.4, 0.6, 0.8].map((pos) => (
            <span
              key={pos}
              style={{ left: `${pos * 100}%` }}
              className="absolute top-0 bottom-0 w-px bg-white/10 dark:bg-stone-500/20"
            />
          ))}
        </div>

        {/* Timed Panchangam Color Blocks */}
        <div
          className="absolute inset-y-0 pointer-events-none"
          style={{ left: `${TRACK_INSET_PX}px`, right: `${TRACK_INSET_PX}px` }}
        >
          {segments.map((seg) => {
            const clampedStart = Math.max(DAY_START_MIN, Math.min(DAY_END_MIN, seg.startMin));
            const clampedEnd = Math.max(DAY_START_MIN, Math.min(DAY_END_MIN, seg.endMin));
            if (clampedEnd <= clampedStart) return null;

            const leftPct = ((clampedStart - DAY_START_MIN) / DAY_SPAN_MIN) * 100;
            const widthPct = Math.max(3, ((clampedEnd - clampedStart) / DAY_SPAN_MIN) * 100);
            const isSelected = activeSegment?.id === seg.id;

            return (
              <div
                key={seg.id}
                style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                className={`absolute top-2 bottom-2 rounded-md transition-all duration-150 ${segmentBarColor(
                  seg.type,
                  isSelected
                )}`}
              />
            );
          })}
        </div>

        {/* Compact, Slim Precision Scrubber Button — Leaves Color Blocks Clearly Visible */}
        <div
          style={{ left: thumbLeftCalc }}
          aria-hidden="true"
          className={`absolute inset-y-0 -translate-x-1/2 z-20 pointer-events-none flex items-center justify-center ${
            isDragging ? '' : 'transition-[left] duration-150 ease-out'
          }`}
        >
          {/* Pinpoint vertical hairline inside the rounded box */}
          <span className="absolute top-1 bottom-1 w-[1.5px] rounded-full bg-white/80 dark:bg-[#171411]/70" />
          {/* Compact tactile center thumb knob (14px × 20px) */}
          <div
            className={`relative w-[15px] h-[22px] rounded-[6px] bg-[#FFFDF9] dark:bg-[#171411] text-[#6B0F1A] dark:text-[#FCD34D] shadow-[0_1px_6px_rgba(0,0,0,0.42)] ring-1 flex items-center justify-center transition-transform duration-150 ${
              isDragging
                ? 'scale-110 ring-2 ring-[#F59E0B] shadow-[0_2px_10px_rgba(245,158,11,0.5)]'
                : 'ring-black/20 dark:ring-amber-400/70'
            }`}
          >
            <span className="flex items-center gap-[2px]">
              <span className="w-[1.5px] h-2.5 rounded-full bg-current opacity-85" />
              <span className="w-[1.5px] h-2.5 rounded-full bg-current opacity-85" />
            </span>
          </div>
        </div>
      </div>

      {/* Hour Axis Labels — Aligned Precisely with Track Inset & Hairlines */}
      <div
        className="relative h-4 text-[10px] font-mono-tabular text-[#B8ABA0] dark:text-stone-500"
        style={{ marginLeft: `${TRACK_INSET_PX}px`, marginRight: `${TRACK_INSET_PX}px` }}
      >
        {ticks.map((t, idx) => (
          <span
            key={t.label}
            style={{ left: `${t.ratio * 100}%` }}
            className={`absolute top-0 whitespace-nowrap leading-none ${
              idx === 0
                ? 'translate-x-0'
                : idx === ticks.length - 1
                ? '-translate-x-full'
                : '-translate-x-1/2'
            }`}
          >
            {t.label}
          </span>
        ))}
      </div>

      {/* Live / Scrubbed Window Readout with Aligned Color Swatch */}
      <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] px-3 py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs">
        {activeSegment ? (
          <>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span
                className={`w-2.5 h-2.5 rounded-[3px] shrink-0 ${activeSwatchColor(activeSegment.type)}`}
                aria-hidden="true"
              />
              <span className={`font-bold ${accentTextColor(activeSegment.type)}`}>
                {activeSegment.title}
              </span>
              <span className="font-mono-tabular font-semibold text-[#F8F4EE] dark:text-[#14110E] whitespace-nowrap">
                {activeSegment.time}
              </span>
              {scrubMinutes !== null && (
                <span className="text-[11px] font-mono-tabular text-[#F59E0B] dark:text-amber-700 whitespace-nowrap">
                  ({formatMinutesLabel(effectiveMinutes, isEn)})
                </span>
              )}
            </div>
            <span className="text-[11px] text-[#B8ABA0] dark:text-stone-600 leading-snug">
              {activeSegment.guidance}
            </span>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span
                className="w-2.5 h-2.5 rounded-[3px] shrink-0 bg-stone-400 dark:bg-stone-500"
                aria-hidden="true"
              />
              <span className="font-bold text-[#F59E0B] dark:text-amber-700">
                {t('சாதாரண நேரம்', 'Regular Window')}
              </span>
              <span className="font-mono-tabular font-semibold text-[#F8F4EE] dark:text-[#14110E] whitespace-nowrap">
                {formatMinutesLabel(effectiveMinutes, isEn)}
              </span>
            </div>
            <span className="text-[11px] text-[#B8ABA0] dark:text-stone-600 leading-snug">
              {nextUpcomingSegment
                ? `${t('அடுத்து', 'Next')}: ${nextUpcomingSegment.title} (${nextUpcomingSegment.time})`
                : t(
                    'வழக்கமான அன்றாடப் பணிகளுக்கு ஏற்ற நேரம்',
                    'Suitable for routine everyday activities'
                  )}
            </span>
          </>
        )}
      </div>
    </div>
  );
};
