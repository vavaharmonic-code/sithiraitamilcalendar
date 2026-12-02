import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import type { LunarPhaseInfo } from '../data/tamilAstrologyData';

interface LunarPhaseVisualProps {
  lunar: LunarPhaseInfo;
  className?: string;
}

export const LunarPhaseVisual: React.FC<LunarPhaseVisualProps> = ({
  lunar,
  className = 'w-10 h-10',
}) => {
  const { isEn } = useLanguage();
  const r = 16;
  const cx = 20;
  const cy = 20;
  const illum = lunar.illuminationPercent / 100;

  // Build exact SVG terminator path for lit portion of the lunar disc
  const buildLitPath = (): string => {
    if (illum <= 0.02) return '';
    if (illum >= 0.98) {
      return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r} Z`;
    }

    // Terminator horizontal semi-axis rx varies from r -> 0 (quarter) -> r (full)
    const rx = Math.abs(1 - 2 * illum) * r;
    const isGibbous = illum > 0.5;

    if (lunar.isWaxing) {
      // Right side lit
      const sweepInner = isGibbous ? 1 : 0;
      return `M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r} A ${rx.toFixed(2)} ${r} 0 0 ${sweepInner} ${cx} ${cy - r} Z`;
    } else {
      // Left side lit
      const sweepInner = isGibbous ? 0 : 1;
      return `M ${cx} ${cy - r} A ${r} ${r} 0 0 0 ${cx} ${cy + r} A ${rx.toFixed(2)} ${r} 0 0 ${sweepInner} ${cx} ${cy - r} Z`;
    }
  };

  const litPath = buildLitPath();

  return (
    <svg
      viewBox="0 0 40 40"
      className={className}
      role="img"
      aria-label={
        isEn
          ? `${lunar.phaseNameEn} · ${lunar.illuminationPercent}% illuminated`
          : `${lunar.phaseNameTa} · ${lunar.illuminationPercent}% ஒளி`
      }
    >
      <defs>
        <radialGradient id="lunar-glow-bg" cx="50%" cy="50%" r="50%">
          <stop offset="60%" stopColor="#F59E0B" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="lunar-lit-fill" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF3C7" />
          <stop offset="55%" stopColor="#FCD34D" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      {/* Soft orbital halo */}
      <circle cx={cx} cy={cy} r={19.5} fill="url(#lunar-glow-bg)" />

      {/* Dark lunar body */}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="#1F1B18"
        stroke="#78716C"
        strokeOpacity="0.35"
        strokeWidth="0.9"
      />

      {/* Illuminated lunar surface */}
      {litPath && <path d={litPath} fill="url(#lunar-lit-fill)" />}

      {/* Subtle crater accents on lit face */}
      {illum > 0.25 && (
        <g opacity="0.16" fill="#92400E">
          <circle cx={lunar.isWaxing ? 25 : 14} cy="15" r="2.2" />
          <circle cx={lunar.isWaxing ? 27 : 13} cy="23" r="1.5" />
          <circle cx={lunar.isWaxing ? 22 : 17} cy="26" r="1.8" />
        </g>
      )}
    </svg>
  );
};
