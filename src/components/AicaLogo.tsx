import React, { useId } from 'react';

export interface AicaLogoProps {
  /** 'full' renders symbol + AICA wordmark (+ optional tagline); 'icon' renders compact square emblem */
  layout?: 'full' | 'icon';
  /** 'auto' adapts wordmark color to current light/warm/dark theme; 'light' forces dark ink; 'dark' forces light ink */
  variant?: 'auto' | 'light' | 'dark';
  showTagline?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const ICON_PX: Record<'sm' | 'md' | 'lg', number> = {
  sm: 28,
  md: 36,
  lg: 46,
};

export const AicaLogo: React.FC<AicaLogoProps> = ({
  layout = 'full',
  variant = 'auto',
  showTagline = false,
  size = 'md',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const gradMain = `aicaMain_${uid}`;
  const gradAccent = `aicaAcc_${uid}`;
  const px = ICON_PX[size];

  const wordmarkColor =
    variant === 'dark'
      ? 'text-white'
      : variant === 'light'
        ? 'text-slate-950'
        : 'text-slate-950 dark:text-white';

  const taglineColor =
    variant === 'dark'
      ? 'text-slate-300'
      : variant === 'light'
        ? 'text-slate-600'
        : 'text-slate-600 dark:text-slate-400';

  const wordmarkSize =
    size === 'lg'
      ? 'text-2xl'
      : size === 'sm'
        ? 'text-base'
        : 'text-xl';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={px}
        height={px}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="AICA — Artificial Intelligence Concept Academy logo"
        className="shrink-0"
      >
        <title>AICA — Artificial Intelligence Concept Academy</title>
        <defs>
          <linearGradient id={gradMain} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="52%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#0D9488" />
          </linearGradient>
          <linearGradient id={gradAccent} x1="16" y1="14" x2="50" y2="50" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#14B8A6" />
          </linearGradient>
        </defs>

        {/* Subtle geometric hex/book cradle */}
        <path
          d="M12 45.5C12 42 15 39.5 19.5 39.5H28C30.2 39.5 32 41.1 32 43.4C32 41.1 33.8 39.5 36 39.5H44.5C49 39.5 52 42 52 45.5V48.5C52 49.6 51.1 50.5 50 50.5H35.4C33.6 50.5 32.4 51.5 32 53C31.6 51.5 30.4 50.5 28.6 50.5H14C12.9 50.5 12 49.6 12 48.5V45.5Z"
          stroke={`url(#${gradAccent})`}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />

        {/* Neural circuit wings radiating from book */}
        <path
          d="M12 31L18 27M52 31L46 27"
          stroke={`url(#${gradAccent})`}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeOpacity="0.7"
        />
        <circle cx="11" cy="31.5" r="2.2" fill="#2563EB" />
        <circle cx="53" cy="31.5" r="2.2" fill="#0D9488" />

        {/* Abstract letter 'A' neural peak */}
        <path
          d="M19.5 39.5L32 12.5L44.5 39.5"
          stroke={`url(#${gradMain})`}
          strokeWidth="4.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Crossbar synapse */}
        <path
          d="M25 30.5H39"
          stroke={`url(#${gradAccent})`}
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Glowing neural nodes */}
        <circle cx="32" cy="12" r="3.8" fill="#2563EB" />
        <circle cx="32" cy="12" r="1.6" fill="#E0F2FE" />
        <circle cx="24.8" cy="30.5" r="2.6" fill="#7C3AED" />
        <circle cx="39.2" cy="30.5" r="2.6" fill="#0D9488" />
        <circle cx="32" cy="43.5" r="2.2" fill="#3B82F6" />
      </svg>

      {layout === 'full' && (
        <span className="flex flex-col leading-none">
          <span className={`font-display font-bold tracking-tight ${wordmarkSize} ${wordmarkColor}`}>
            AICA
          </span>
          {showTagline && (
            <span className={`text-[11px] font-medium tracking-normal mt-0.5 ${taglineColor}`}>
              Understand Everything. Memorize Less.
            </span>
          )}
        </span>
      )}
    </span>
  );
};
