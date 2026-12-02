import React, { useId } from 'react';

interface IconProps {
  className?: string;
}

export const SunRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}-core`} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="40%" stopColor="#FCD34D" />
          <stop offset="80%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </radialGradient>
        <linearGradient id={`${uid}-ray`} x1="24" y1="2" x2="24" y2="11" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <path
          key={deg}
          d="M22.2 3.5C22.2 2.4 25.8 2.4 25.8 3.5L26.3 9.2C26.3 10.1 21.7 10.1 21.7 9.2L22.2 3.5Z"
          fill={`url(#${uid}-ray)`}
          stroke="#92400E"
          strokeWidth="0.9"
          transform={`rotate(${deg} 24 24)`}
        />
      ))}
      <circle cx="24" cy="24" r="11.5" fill={`url(#${uid}-core)`} stroke="#92400E" strokeWidth="1.4" />
      <ellipse cx="19.5" cy="19" rx="4.2" ry="2.4" fill="#FFFFFF" fillOpacity="0.65" transform="rotate(-28 19.5 19)" />
    </svg>
  );
};

export const MoonRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-moon`} x1="9" y1="7" x2="38" y2="41" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="50%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <path
        d="M32.4 33A14.5 14.5 0 0 1 15 15.6c0-2.9.8-5.6 2.2-7.9A16 16 0 1 0 40.3 30.8a14.4 14.4 0 0 1-7.9 2.2Z"
        fill={`url(#${uid}-moon)`}
        stroke="#78350F"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M33 12l1.2 2.8 2.8 1.2-2.8 1.2L33 20l-1.2-2.8L29 16l2.8-1.2L33 12Z" fill="#FEF08A" stroke="#B45309" strokeWidth="0.7" />
      <circle cx="17" cy="27" r="2" fill="#92400E" fillOpacity="0.22" />
      <circle cx="22.5" cy="34.5" r="1.4" fill="#92400E" fillOpacity="0.2" />
    </svg>
  );
};

export const CalendarRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-top`} x1="7" y1="8" x2="41" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#991B1B" />
        </linearGradient>
        <linearGradient id={`${uid}-page`} x1="7" y1="16" x2="41" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="85%" stopColor="#F5F5F4" />
          <stop offset="100%" stopColor="#D6D3D1" />
        </linearGradient>
      </defs>
      <rect x="7" y="9" width="34" height="32" rx="5.5" fill={`url(#${uid}-page)`} stroke="#44403C" strokeWidth="1.5" />
      <path d="M7 14.5C7 11.5 9.5 9 12.5 9h23C38.5 9 41 11.5 41 14.5V19H7v-4.5Z" fill={`url(#${uid}-top)`} stroke="#7F1D1D" strokeWidth="1.2" />
      <rect x="13.5" y="4.5" width="4" height="8" rx="2" fill="#E7E5E4" stroke="#44403C" strokeWidth="1.3" />
      <rect x="30.5" y="4.5" width="4" height="8" rx="2" fill="#E7E5E4" stroke="#44403C" strokeWidth="1.3" />
      <rect x="12.5" y="23" width="6" height="5" rx="1.2" fill="#D97706" />
      <rect x="21" y="23" width="6" height="5" rx="1.2" fill="#78716C" />
      <rect x="29.5" y="23" width="6" height="5" rx="1.2" fill="#78716C" />
      <rect x="12.5" y="30.5" width="6" height="5" rx="1.2" fill="#78716C" />
      <rect x="21" y="30.5" width="6" height="5" rx="1.2" fill="#DC2626" />
      <rect x="29.5" y="30.5" width="6" height="5" rx="1.2" fill="#78716C" />
    </svg>
  );
};

export const ClockRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-rim`} x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
        <radialGradient id={`${uid}-dial`} cx="45%" cy="38%" r="62%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E7E5E4" />
        </radialGradient>
      </defs>
      <circle cx="24" cy="24" r="18.5" fill={`url(#${uid}-rim)`} stroke="#451A03" strokeWidth="1.4" />
      <circle cx="24" cy="24" r="14.5" fill={`url(#${uid}-dial)`} stroke="#78350F" strokeWidth="1.2" />
      <path d="M24 12.2V14.5M24 33.5v2.3M12.2 24H14.5M33.5 24h2.3" stroke="#44403C" strokeWidth="2" strokeLinecap="round" />
      <path d="M24 24V15.5" stroke="#1C1917" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M24 24L30.5 27.8" stroke="#B45309" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="24" cy="24" r="2.4" fill="#DC2626" stroke="#FFFFFF" strokeWidth="0.8" />
    </svg>
  );
};

export const BellRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-bell`} x1="12" y1="7" x2="36" y2="37" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="7.5" r="3" fill="#F59E0B" stroke="#78350F" strokeWidth="1.3" />
      <path
        d="M24 10c-6.8 0-11.5 4.9-11.5 11.8v6.8l-3.2 4.4c-.5.8 0 1.8 1 1.8h27.4c1 0 1.5-1 1-1.8l-3.2-4.4v-6.8C35.5 14.9 30.8 10 24 10Z"
        fill={`url(#${uid}-bell)`}
        stroke="#78350F"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M18.5 16.5c0-2.5 1.8-4.2 3.8-4.6" stroke="#FFFBEB" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M19.5 35.2a4.5 4.5 0 0 0 9 0h-9Z" fill="#78350F" />
    </svg>
  );
};

export const SunriseRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}-sun`} cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="55%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </radialGradient>
        <linearGradient id={`${uid}-hill`} x1="6" y1="29" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22C55E" />
          <stop offset="100%" stopColor="#14532D" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="27" r="11" fill={`url(#${uid}-sun)`} stroke="#B45309" strokeWidth="1.3" />
      <path d="M24 6.5V11M11.5 12.5l3.2 3.2M36.5 12.5l-3.2 3.2M6.5 25H11M37 25h4.5" stroke="#F59E0B" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M4 31.5c7.5-4.2 13.5-4.2 20 0s12.5 4.2 20 0V40a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-8.5Z" fill={`url(#${uid}-hill)`} stroke="#064E3B" strokeWidth="1.3" />
    </svg>
  );
};

export const SunsetRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-set`} x1="24" y1="13" x2="24" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDBA74" />
          <stop offset="50%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#DC2626" />
        </linearGradient>
        <linearGradient id={`${uid}-sea`} x1="6" y1="30" x2="42" y2="43" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1D4ED8" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="27.5" r="11" fill={`url(#${uid}-set)`} stroke="#9A3412" strokeWidth="1.3" />
      <path d="M24 8.5V12.5M13.5 14l2.8 2.8M34.5 14l-2.8 2.8" stroke="#FB923C" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M4 31h40v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-9Z" fill={`url(#${uid}-sea)`} stroke="#172554" strokeWidth="1.3" />
      <path d="M12 35.5h24M16 39.5h16" stroke="#FDE68A" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
};

export const ZodiacRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-wheel`} x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="18.5" fill={`url(#${uid}-wheel)`} stroke="#78350F" strokeWidth="1.4" />
      <circle cx="24" cy="24" r="13.2" fill="#1E1B4B" stroke="#FDE68A" strokeWidth="1.3" />
      <path
        d="M24 12.2l3 8.2 8.8.4-6.9 5.5 2.4 8.5-7.3-4.8-7.3 4.8 2.4-8.5-6.9-5.5 8.8-.4 3-8.2Z"
        fill="#FBBF24"
        stroke="#FFFBEB"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const LampRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-brass`} x1="12" y1="22" x2="36" y2="43" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
        <linearGradient id={`${uid}-flame`} x1="24" y1="5" x2="24" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="45%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
      </defs>
      <path
        d="M24 5.5c3.8 4.8 6.2 8.7 6.2 12.1a6.2 6.2 0 0 1-12.4 0c0-3.4 2.4-7.3 6.2-12.1Z"
        fill={`url(#${uid}-flame)`}
        stroke="#C2410C"
        strokeWidth="1.2"
      />
      <ellipse cx="24" cy="18.2" rx="2.3" ry="3.5" fill="#FFFBEB" />
      <path
        d="M10 25h28c-2.2 5.4-6.4 8.5-14 8.5S12.2 30.4 10 25Z"
        fill={`url(#${uid}-brass)`}
        stroke="#78350F"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M20.5 33.5h7v5.5l4.5 3.2H16l4.5-3.2v-5.5Z"
        fill={`url(#${uid}-brass)`}
        stroke="#78350F"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const PdfRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-doc`} x1="9" y1="5" x2="39" y2="43" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E5E7EB" />
        </linearGradient>
        <linearGradient id={`${uid}-tag`} x1="6" y1="23" x2="34" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#991B1B" />
        </linearGradient>
      </defs>
      <path
        d="M11.5 5.5H29l9 9V40a3 3 0 0 1-3 3H11.5a3 3 0 0 1-3-3V8.5a3 3 0 0 1 3-3Z"
        fill={`url(#${uid}-doc)`}
        stroke="#4B5563"
        strokeWidth="1.5"
      />
      <path d="M29 5.5v7.2a1.8 1.8 0 0 0 1.8 1.8H38" fill="#D1D5DB" stroke="#4B5563" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M14 17.5h13M14 21.5h18" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" />
      <rect x="5" y="25" width="29" height="12.5" rx="3" fill={`url(#${uid}-tag)`} stroke="#7F1D1D" strokeWidth="1.1" />
      <text x="19.5" y="34" textAnchor="middle" fill="#FFFFFF" fontSize="9.2" fontWeight="800" fontFamily="sans-serif">
        PDF
      </text>
    </svg>
  );
};

export const AlarmRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-alarm`} x1="8" y1="10" x2="40" y2="41" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <path d="M9.5 14a5.6 5.6 0 0 1 7.8-7.8l-7.8 7.8ZM38.5 14a5.6 5.6 0 0 0-7.8-7.8l7.8 7.8Z" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.3" />
      <path d="M14.5 38l-3.5 4.8M33.5 38l3.5 4.8" stroke="#451A03" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="24" cy="25.5" r="15" fill={`url(#${uid}-alarm)`} stroke="#78350F" strokeWidth="1.4" />
      <circle cx="24" cy="25.5" r="11.4" fill="#FFFBEB" stroke="#92400E" strokeWidth="1" />
      <path d="M24 25.5v-6.5M24 25.5l5 3" stroke="#1C1917" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="24" cy="25.5" r="1.9" fill="#DC2626" />
    </svg>
  );
};

export const SmartphoneRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-scr`} x1="14" y1="8" x2="34" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      <rect x="12.5" y="4.5" width="23" height="39" rx="4.5" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
      <rect x="15" y="9" width="18" height="28.5" rx="2" fill={`url(#${uid}-scr)`} />
      <rect x="17.5" y="12" width="13" height="7" rx="1.5" fill="#FEF3C7" />
      <circle cx="20" cy="25" r="2" fill="#FDE68A" />
      <circle cx="28" cy="25" r="2" fill="#A7F3D0" />
      <rect x="21.5" y="39.2" width="5" height="1.6" rx="0.8" fill="#94A3B8" />
    </svg>
  );
};

export const TabletRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-tab`} x1="7" y1="9" x2="41" y2="39" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
      </defs>
      <rect x="5" y="8" width="38" height="32" rx="4.5" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
      <rect x="8.5" y="11.2" width="31" height="25.6" rx="2" fill="#0F172A" />
      <rect x="11" y="13.5" width="12.5" height="21" rx="1.5" fill={`url(#${uid}-tab)`} />
      <rect x="25.5" y="13.5" width="11.5" height="9.6" rx="1.5" fill="#E2E8F0" />
      <rect x="25.5" y="24.9" width="11.5" height="9.6" rx="1.5" fill="#FDE68A" />
    </svg>
  );
};

export const LockVaultRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-lock`} x1="10" y1="20" x2="38" y2="43" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
      </defs>
      <path d="M16.5 20.5v-6a7.5 7.5 0 0 1 15 0v6" stroke="#94A3B8" strokeWidth="4.2" strokeLinecap="round" />
      <rect x="10" y="20" width="28" height="21.5" rx="4.2" fill={`url(#${uid}-lock)`} stroke="#78350F" strokeWidth="1.5" />
      <circle cx="24" cy="28.5" r="3" fill="#451A03" />
      <path d="M24 31v4.8" stroke="#451A03" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
};

export const ShieldRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-shd`} x1="9" y1="6" x2="39" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
      </defs>
      <path
        d="M24 5.5L9.5 11.5v11c0 9.5 6.2 17.5 14.5 20.4 8.3-2.9 14.5-10.9 14.5-20.4v-11L24 5.5Z"
        fill={`url(#${uid}-shd)`}
        stroke="#064E3B"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M17.5 24.5l4.5 4.5 9-9" stroke="#ECFDF5" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

export const KeyRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-key`} x1="8" y1="14" x2="40" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
      </defs>
      <circle cx="16" cy="24" r="8" fill={`url(#${uid}-key)`} stroke="#78350F" strokeWidth="1.5" />
      <circle cx="14.5" cy="24" r="3" fill="#451A03" />
      <path d="M23.5 24H41v5h-4.2v-2.8h-3.6V29H30v-5" stroke="#78350F" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M23.5 24H41v5h-4.2v-2.8h-3.6V29H30v-5" stroke={`url(#${uid}-key)`} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

export const GaugeRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-arc`} x1="8" y1="24" x2="40" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#EF4444" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="18" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.8" />
      <path d="M11 29.5a13.5 13.5 0 1 1 26 0" stroke={`url(#${uid}-arc)`} strokeWidth="4" strokeLinecap="round" />
      <path d="M24 25.5l7.5-7.8" stroke="#F8FAFC" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="24" cy="26" r="3.2" fill="#F59E0B" stroke="#78350F" strokeWidth="1" />
    </svg>
  );
};

export const InstallRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-ins`} x1="12" y1="6" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      <rect x="8" y="25.5" width="32" height="14" rx="4" fill="#1E293B" stroke="#64748B" strokeWidth="1.5" />
      <path d="M24 7.5v19.5m0 0l-6.8-6.8M24 27l6.8-6.8" stroke="#78350F" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M24 7.5v19.5m0 0l-6.8-6.8M24 27l6.8-6.8" stroke={`url(#${uid}-ins)`} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="34" cy="32.5" r="2" fill="#34D399" />
    </svg>
  );
};

export const SearchRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
    <circle cx="20.5" cy="20.5" r="12" fill="#BAE6FD" stroke="#334155" strokeWidth="3.2" />
    <path d="M15 17a6 6 0 0 1 6.8-4.2" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M29.5 29.5l10.5 10.5" stroke="#78350F" strokeWidth="5" strokeLinecap="round" />
  </svg>
);

export const AlertRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-alrt`} x1="24" y1="6" x2="24" y2="41" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#DC2626" />
        </linearGradient>
      </defs>
      <path
        d="M21.8 7.5a2.6 2.6 0 0 1 4.4 0l15.8 27.8A2.6 2.6 0 0 1 39.8 39H8.2A2.6 2.6 0 0 1 6 35.3L21.8 7.5Z"
        fill={`url(#${uid}-alrt)`}
        stroke="#7F1D1D"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M24 17.5v9.5" stroke="#FFFFFF" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="24" cy="32.5" r="2.2" fill="#FFFFFF" />
    </svg>
  );
};

export const BriefcaseRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-bag`} x1="6" y1="12" x2="42" y2="39" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
      </defs>
      <path d="M17.5 12V9.5A2.8 2.8 0 0 1 20.3 6.7h7.4a2.8 2.8 0 0 1 2.8 2.8V12" stroke="#451A03" strokeWidth="2.8" />
      <rect x="6" y="12" width="36" height="27" rx="4.2" fill={`url(#${uid}-bag)`} stroke="#451A03" strokeWidth="1.5" />
      <path d="M6 22h36" stroke="#FBBF24" strokeWidth="2" />
      <rect x="20.5" y="19.5" width="7" height="5.2" rx="1.4" fill="#FEF08A" stroke="#78350F" strokeWidth="1" />
    </svg>
  );
};

export const HomeRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
    <path d="M9 22h30v18.5a2.5 2.5 0 0 1-2.5 2.5h-25A2.5 2.5 0 0 1 9 40.5V22Z" fill="#FEF3C7" stroke="#78350F" strokeWidth="1.5" />
    <path d="M4.5 23.5L24 7l19.5 16.5" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.6" strokeLinejoin="round" />
    <rect x="19.5" y="28" width="9" height="15" rx="1.5" fill="#92400E" stroke="#451A03" strokeWidth="1.2" />
    <circle cx="26.2" cy="35.5" r="1.2" fill="#FDE68A" />
  </svg>
);

export const CoinsRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-coin`} x1="10" y1="8" x2="38" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <ellipse cx="20" cy="34.5" rx="12" ry="5.2" fill="#B45309" stroke="#78350F" strokeWidth="1.3" />
      <ellipse cx="20" cy="28" rx="12" ry="5.2" fill="#D97706" stroke="#78350F" strokeWidth="1.3" />
      <ellipse cx="20" cy="21.5" rx="12" ry="5.2" fill={`url(#${uid}-coin)`} stroke="#78350F" strokeWidth="1.3" />
      <circle cx="32" cy="28" r="10" fill={`url(#${uid}-coin)`} stroke="#78350F" strokeWidth="1.4" />
      <text x="32" y="32" textAnchor="middle" fill="#78350F" fontSize="12" fontWeight="800">₹</text>
    </svg>
  );
};

export const HeartRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}-hrt`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FDA4AF" />
          <stop offset="45%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#881337" />
        </radialGradient>
      </defs>
      <path
        d="M24 41.5S8 31.2 8 19.8A9.3 9.3 0 0 1 24 12.8a9.3 9.3 0 0 1 16 7c0 11.4-16 21.7-16 21.7Z"
        fill={`url(#${uid}-hrt)`}
        stroke="#881337"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <ellipse cx="16.5" cy="18" rx="3.2" ry="1.8" fill="#FFE4E6" fillOpacity="0.7" transform="rotate(-30 16.5 18)" />
    </svg>
  );
};

export const CloudRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
    <path
      d="M14 36.5h20.2a8.4 8.4 0 0 0 1.4-16.6A11 11 0 0 0 14.5 17.3 9 9 0 0 0 14 36.5Z"
      fill="#E0F2FE"
      stroke="#0284C7"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <path d="M24 20v11.5m0 0l-4-4m4 4l4-4" stroke="#0369A1" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const StarRealisticIcon: React.FC<{ filled?: boolean; className?: string }> = ({
  filled = true,
  className = 'w-5 h-5',
}) => (
  <svg viewBox="0 0 24 24" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
    <path
      d="M12 2.5l2.8 5.7 6.3.9-4.5 4.4 1.1 6.3L12 16.8 6.3 19.8l1.1-6.3L2.9 9.1l6.3-.9L12 2.5Z"
      fill={filled ? '#F59E0B' : 'none'}
      stroke={filled ? '#B45309' : 'currentColor'}
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

export const RefreshRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-rf1`} x1="8" y1="8" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={`${uid}-rf2`} x1="12" y1="12" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="18" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.5" />
      <path
        d="M35.5 21A12.5 12.5 0 0 0 13.8 16.2"
        stroke={`url(#${uid}-rf1)`}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <path d="M36.5 13.8v7.6h-7.6" stroke={`url(#${uid}-rf1)`} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M12.5 27a12.5 12.5 0 0 0 21.7 4.8"
        stroke={`url(#${uid}-rf2)`}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <path d="M11.5 34.2v-7.6h7.6" stroke={`url(#${uid}-rf2)`} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

export const DeepamRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}-halo`} cx="50%" cy="35%" r="50%">
          <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.85" />
          <stop offset="55%" stopColor="#FB923C" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#EA580C" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-flame`} x1="24" y1="6" x2="24" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="45%" stopColor="#FDE047" />
          <stop offset="82%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#DC2626" />
        </linearGradient>
        <linearGradient id={`${uid}-brass`} x1="10" y1="24" x2="38" y2="41" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="45%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="17" r="14" fill={`url(#${uid}-halo)`} />
      <path
        d="M24 6.5C24 6.5 30.8 14.2 30.8 19.3C30.8 23.1 27.8 25.8 24 25.8C20.2 25.8 17.2 23.1 17.2 19.3C17.2 14.2 24 6.5 24 6.5Z"
        fill={`url(#${uid}-flame)`}
        stroke="#B45309"
        strokeWidth="1.1"
      />
      <path
        d="M24 13.5C24 13.5 27 17.4 27 19.9C27 21.6 25.7 23 24 23C22.3 23 21 21.6 21 19.9C21 17.4 24 13.5 24 13.5Z"
        fill="#FFFBEB"
      />
      <path
        d="M9.5 26.8C9.5 25.7 10.6 25 11.7 25.3C16.2 26.4 31.8 26.4 36.3 25.3C37.4 25 38.5 25.7 38.5 26.8C38.5 32.8 32.5 36.8 24 36.8C15.5 36.8 9.5 32.8 9.5 26.8Z"
        fill={`url(#${uid}-brass)`}
        stroke="#78350F"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <ellipse cx="24" cy="26.5" rx="12.5" ry="2.2" fill="#FEF3C7" fillOpacity="0.65" />
      <path d="M18 36.5h12l2.5 4.2H15.5l2.5-4.2Z" fill={`url(#${uid}-brass)`} stroke="#78350F" strokeWidth="1.3" strokeLinejoin="round" />
      <rect x="13.5" y="40.2" width="21" height="2.6" rx="1.3" fill="#B45309" stroke="#78350F" strokeWidth="1" />
    </svg>
  );
};

export const PoruthamRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-ring`} x1="8" y1="10" x2="40" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={`${uid}-heart`} x1="24" y1="9" x2="24" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDA4AF" />
          <stop offset="45%" stopColor="#F43F5E" />
          <stop offset="100%" stopColor="#9F1239" />
        </linearGradient>
      </defs>
      <circle cx="17.5" cy="28" r="10.5" stroke={`url(#${uid}-ring)`} strokeWidth="3.6" />
      <circle cx="30.5" cy="28" r="10.5" stroke={`url(#${uid}-ring)`} strokeWidth="3.6" />
      <path
        d="M24 27.5C24 27.5 15.5 21.8 15.5 15.8C15.5 12.6 17.9 10.2 20.8 10.2C22.4 10.2 23.5 11.1 24 12.2C24.5 11.1 25.6 10.2 27.2 10.2C30.1 10.2 32.5 12.6 32.5 15.8C32.5 21.8 24 27.5 24 27.5Z"
        fill={`url(#${uid}-heart)`}
        stroke="#881337"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <ellipse cx="19.5" cy="14.5" rx="2" ry="1.1" fill="#FFFFFF" fillOpacity="0.65" transform="rotate(-25 19.5 14.5)" />
    </svg>
  );
};

export const GoldSilverRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-goldTop`} x1="8" y1="20" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={`${uid}-goldFace`} x1="10" y1="26" x2="34" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <radialGradient id={`${uid}-silver`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#94A3B8" />
        </radialGradient>
      </defs>
      {/* Gleaming Silver Coin behind right */}
      <circle cx="33" cy="17.5" r="9.5" fill={`url(#${uid}-silver)`} stroke="#475569" strokeWidth="1.4" />
      <circle cx="33" cy="17.5" r="6.3" stroke="#94A3B8" strokeWidth="1.1" />
      <text x="33" y="20.8" textAnchor="middle" fontSize="9" fontWeight="700" fill="#475569">₹</text>
      {/* Solid 24K Gold Bullion Bar in front */}
      <path
        d="M11 24.5L16.5 17.5H31.5L37 24.5L39.5 36.5C39.7 37.6 38.9 38.5 37.8 38.5H10.2C9.1 38.5 8.3 37.6 8.5 36.5L11 24.5Z"
        fill={`url(#${uid}-goldTop)`}
        stroke="#78350F"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M16.5 19.5H31.5L35 25.5H13L16.5 19.5Z" fill={`url(#${uid}-goldFace)`} />
      <path d="M18.5 22.5H29.5" stroke="#FFFBEB" strokeWidth="1.4" strokeLinecap="round" strokeOpacity="0.85" />
      <path d="M11 35.5H37" stroke="#92400E" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.45" />
    </svg>
  );
};

export const CurrencyRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-globe`} x1="8" y1="8" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="55%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>
        <linearGradient id={`${uid}-coin`} x1="20" y1="20" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      {/* World Globe */}
      <circle cx="21" cy="21" r="14" fill={`url(#${uid}-globe)`} stroke="#0C4A6E" strokeWidth="1.4" />
      <ellipse cx="21" cy="21" rx="6.8" ry="13.5" stroke="#BAE6FD" strokeWidth="1.2" strokeOpacity="0.85" />
      <path d="M8 21H34M10.5 14.5H31.5M10.5 27.5H31.5" stroke="#BAE6FD" strokeWidth="1.2" strokeOpacity="0.85" />
      {/* Gold Currency Coin Badge */}
      <circle cx="32.5" cy="31.5" r="10.5" fill={`url(#${uid}-coin)`} stroke="#78350F" strokeWidth="1.4" />
      <circle cx="32.5" cy="31.5" r="7.4" stroke="#FEF3C7" strokeWidth="1" strokeOpacity="0.8" />
      <text x="32.5" y="35.3" textAnchor="middle" fontSize="11" fontWeight="800" fill="#451A03">$</text>
    </svg>
  );
};

export const JathagamScanRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-scroll`} x1="11" y1="11" x2="37" y2="37" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="55%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id={`${uid}-scanline`} x1="9" y1="24" x2="39" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" stopOpacity="0.2" />
          <stop offset="50%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#34D399" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      <path d="M7 14V9.5C7 8.1 8.1 7 9.5 7H14" stroke="#FDE68A" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M34 7H38.5C39.9 7 41 8.1 41 9.5V14" stroke="#FDE68A" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M7 34V38.5C7 39.9 8.1 41 9.5 41H14" stroke="#FDE68A" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M34 41H38.5C39.9 41 41 39.9 41 38.5V34" stroke="#FDE68A" strokeWidth="2.6" strokeLinecap="round" />
      <rect x="12" y="12" width="24" height="24" rx="3" fill={`url(#${uid}-scroll)`} stroke="#92400E" strokeWidth="1.5" />
      <path d="M18 12V36M30 12V36M12 18H36M12 30H36" stroke="#92400E" strokeWidth="1.15" />
      <path d="M24 12V18M24 30V36M12 24H18M30 24H36" stroke="#92400E" strokeWidth="1.15" />
      <circle cx="24" cy="24" r="2.2" fill="#B91C1C" />
      <rect x="9.5" y="22.8" width="29" height="2.4" rx="1.2" fill={`url(#${uid}-scanline)`} />
    </svg>
  );
};

export const JathagamCreateRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-parch`} x1="8" y1="7" x2="36" y2="41" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="55%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id={`${uid}-pen`} x1="27" y1="24" x2="43" y2="41" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="50%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#7F1D1D" />
        </linearGradient>
      </defs>
      <rect x="7" y="7" width="29" height="33" rx="4" fill={`url(#${uid}-parch)`} stroke="#92400E" strokeWidth="1.5" />
      <rect x="11.5" y="13" width="20" height="20" rx="1.5" fill="#FFFDF7" stroke="#92400E" strokeWidth="1.25" />
      <path d="M16.5 13V33M26.5 13V33M11.5 18H31.5M11.5 28H31.5" stroke="#92400E" strokeWidth="1" />
      <path d="M21.5 13V18M21.5 28V33M11.5 23H16.5M26.5 23H31.5" stroke="#92400E" strokeWidth="1" />
      <path d="M11.5 15.8L14.3 13M11.5 17.5L16 13" stroke="#B91C1C" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M15 10.2H28" stroke="#92400E" strokeWidth="1.4" strokeLinecap="round" />
      <path
        d="M28.5 34.5L39.5 23.5C40.5 22.5 42.1 22.5 43.1 23.5C44.1 24.5 44.1 26.1 43.1 27.1L32.1 38.1L27 39.6L28.5 34.5Z"
        fill={`url(#${uid}-pen)`}
        stroke="#FFFBEB"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path d="M37.4 25.6L41 29.2" stroke="#FDE68A" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
};

export const PanchangamCreateRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-cover`} x1="8" y1="6" x2="38" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#DC2626" />
          <stop offset="55%" stopColor="#991B1B" />
          <stop offset="100%" stopColor="#6B0F1A" />
        </linearGradient>
        <linearGradient id={`${uid}-page`} x1="12" y1="10" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="65%" stopColor="#FEF3C7" />
          <stop offset="100%" stopColor="#FDE68A" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="16" y1="14" x2="34" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <rect x="8" y="6" width="30" height="36" rx="4.5" fill={`url(#${uid}-cover)`} stroke="#450A0A" strokeWidth="1.4" />
      <path d="M36 9.5H39C40.1 9.5 41 10.4 41 11.5V37.5C41 38.6 40.1 39.5 39 39.5H36V9.5Z" fill={`url(#${uid}-page)`} stroke="#92400E" strokeWidth="1.2" />
      <path d="M13 6.5V41.5" stroke="#FDE68A" strokeWidth="1.5" strokeOpacity="0.85" />
      <rect x="16" y="11" width="18.5" height="21" rx="2.5" fill={`url(#${uid}-page)`} stroke="#B45309" strokeWidth="1.15" />
      <circle cx="25.25" cy="18.2" r="4.2" fill={`url(#${uid}-gold)`} stroke="#92400E" strokeWidth="1" />
      <path d="M25.25 12.2V13.4M25.25 23V24.2M19.3 18.2H20.5M30 18.2H31.2" stroke="#D97706" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M19 26.2H31.5M19 29.2H28.5" stroke="#92400E" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="36.5" cy="36.5" r="7.5" fill={`url(#${uid}-gold)`} stroke="#78350F" strokeWidth="1.3" />
      <path d="M36.5 32.8V39.2M36.5 39.2L33.8 36.5M36.5 39.2L39.2 36.5" stroke="#451A03" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

export const BakthiPaadalRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}-disc`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(20 16) rotate(52) scale(28)">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="52%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </radialGradient>
        <linearGradient id={`${uid}-note`} x1="16" y1="11" x2="34" y2="35" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="100%" stopColor="#FDE68A" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="18.5" fill={`url(#${uid}-disc)`} stroke="#78350F" strokeWidth="1.5" />
      <circle cx="24" cy="24" r="14.2" fill="#7C2D12" fillOpacity="0.45" stroke="#FEF3C7" strokeWidth="1" strokeOpacity="0.65" />
      <path
        d="M21 31.2V16.8L33.5 13.8V28.2"
        stroke={`url(#${uid}-note)`}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M21 20.6L33.5 17.6" stroke="#FEF08A" strokeWidth="1.9" strokeLinecap="round" />
      <ellipse cx="17.8" cy="31.5" rx="3.8" ry="2.9" transform="rotate(-14 17.8 31.5)" fill={`url(#${uid}-note)`} stroke="#78350F" strokeWidth="1" />
      <ellipse cx="30.3" cy="28.5" rx="3.8" ry="2.9" transform="rotate(-14 30.3 28.5)" fill={`url(#${uid}-note)`} stroke="#78350F" strokeWidth="1" />
    </svg>
  );
};

export const VoiceJathagamRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-mic`} x1="17" y1="7" x2="31" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={`${uid}-stand`} x1="14" y1="24" x2="34" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      <path d="M11.5 14.5C9.2 17.5 9.2 22.5 11.5 25.5" stroke="#FDE68A" strokeWidth="2.1" strokeLinecap="round" strokeOpacity="0.85" />
      <path d="M36.5 14.5C38.8 17.5 38.8 22.5 36.5 25.5" stroke="#FDE68A" strokeWidth="2.1" strokeLinecap="round" strokeOpacity="0.85" />
      <rect x="17.5" y="7" width="13" height="20.5" rx="6.5" fill={`url(#${uid}-mic)`} stroke="#78350F" strokeWidth="1.5" />
      <path d="M20.8 12.5H27.2M20.8 16H27.2M20.8 19.5H27.2" stroke="#78350F" strokeWidth="1.4" strokeLinecap="round" strokeOpacity="0.7" />
      <path d="M13.5 21.5C13.5 27.5 18.2 32 24 32C29.8 32 34.5 27.5 34.5 21.5" stroke={`url(#${uid}-stand)`} strokeWidth="2.8" strokeLinecap="round" />
      <path d="M24 32V39.5M18 39.5H30" stroke={`url(#${uid}-stand)`} strokeWidth="2.8" strokeLinecap="round" />
      <path d="M38.5 7L39.6 9.9L42.5 11L39.6 12.1L38.5 15L37.4 12.1L34.5 11L37.4 9.9L38.5 7Z" fill="#FEF08A" />
    </svg>
  );
};

export const ManaiyadiRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-roof`} x1="6" y1="8" x2="36" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="55%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#991B1B" />
        </linearGradient>
        <linearGradient id={`${uid}-wall`} x1="10" y1="20" x2="32" y2="39" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="65%" stopColor="#FEF3C7" />
          <stop offset="100%" stopColor="#FDE68A" />
        </linearGradient>
        <linearGradient id={`${uid}-ruler`} x1="25" y1="22" x2="43" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <path
        d="M9.5 21.5H32.5V37.5C32.5 38.6 31.6 39.5 30.5 39.5H11.5C10.4 39.5 9.5 38.6 9.5 37.5V21.5Z"
        fill={`url(#${uid}-wall)`}
        stroke="#78350F"
        strokeWidth="1.4"
      />
      <path
        d="M5.5 22.8L21 9.5L36.5 22.8H5.5Z"
        fill={`url(#${uid}-roof)`}
        stroke="#7F1D1D"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <rect x="17.5" y="27.5" width="7" height="12" rx="1.2" fill="#92400E" stroke="#451A03" strokeWidth="1.1" />
      <circle cx="22.8" cy="33.5" r="0.9" fill="#FEF08A" />
      <path
        d="M36 18.5H41.5V41.5H23.5V36H36V18.5Z"
        fill={`url(#${uid}-ruler)`}
        stroke="#78350F"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path
        d="M38.5 22.5H41.2M38.5 26.5H41.2M38.5 30.5H41.2M38.5 34.5H41.2M27.5 38.5V41.2M31.5 38.5V41.2M35.5 38.5V41.2"
        stroke="#78350F"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
};

export const AlaveeduRealisticIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => {
  const uid = useId();
  return (
    <svg viewBox="0 0 48 48" fill="none" shapeRendering="geometricPrecision" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-cam`} x1="8" y1="10" x2="40" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF3C7" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={`${uid}-tape`} x1="6" y1="29" x2="42" y2="41" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      <path
        d="M8.5 16V10.5C8.5 9.4 9.4 8.5 10.5 8.5H16M32 8.5H37.5C38.6 8.5 39.5 9.4 39.5 10.5V16M8.5 25V27.5C8.5 28.6 9.4 29.5 10.5 29.5H14M34 29.5H37.5C38.6 29.5 39.5 28.6 39.5 27.5V25"
        stroke="#FDE68A"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="19" r="6.2" fill={`url(#${uid}-cam)`} fillOpacity="0.28" stroke="#FDE68A" strokeWidth="1.6" />
      <path d="M24 14.5V23.5M19.5 19H28.5" stroke="#FFFBEB" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="24" cy="19" r="1.6" fill="#F59E0B" />
      <rect
        x="6.5"
        y="31.5"
        width="35"
        height="9.5"
        rx="2.4"
        fill={`url(#${uid}-tape)`}
        stroke="#78350F"
        strokeWidth="1.4"
      />
      <path
        d="M12 31.8V36.4M16 31.8V34.8M20 31.8V36.4M24 31.8V37.4M28 31.8V36.4M32 31.8V34.8M36 31.8V36.4"
        stroke="#78350F"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
};



