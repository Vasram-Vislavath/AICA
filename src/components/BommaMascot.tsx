import React from 'react';
import { BommaMood } from '../types/aica';

interface BommaMascotProps {
  mood?: BommaMood;
  size?: number;
  reducedMotion?: boolean;
  className?: string;
}

export const BommaMascot: React.FC<BommaMascotProps> = ({
  mood = 'idle',
  size = 84,
  reducedMotion = false,
  className = '',
}) => {
  const isThinking = mood === 'thinking';
  const isCelebrating = mood === 'celebrating';
  const isEncouraging = mood === 'encouraging';
  const isGreeting = mood === 'greeting';
  const isExplaining = mood === 'explaining';

  const eyeColor = isCelebrating
    ? '#22D3EE'
    : isEncouraging
      ? '#A78BFA'
      : '#38BDF8';

  const floatClass = reducedMotion
    ? ''
    : isCelebrating
      ? 'animate-bounce'
      : 'transition-transform duration-300';

  return (
    <div
      className={`inline-flex items-center justify-center select-none ${floatClass} ${className}`}
      style={{ width: size, height: size }}
      aria-label={`Bomma AI companion in ${mood} state`}
      role="img"
    >
      <svg
        viewBox="0 0 120 120"
        className="w-full h-full drop-shadow-md"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id="bommaBodyGrad" cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="55%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#312E81" />
          </radialGradient>
          <linearGradient id="bommaVisorGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#090F1F" />
            <stop offset="100%" stopColor="#1E1B4B" />
          </linearGradient>
          <radialGradient id="bommaAura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#6366F1" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Soft ambient aura */}
        <circle cx="60" cy="64" r="50" fill="url(#bommaAura)" />

        {/* Floating shadow */}
        <ellipse cx="60" cy="108" rx="24" ry="5" fill="#1E293B" fillOpacity="0.28" />

        {/* Antenna */}
        <line x1="60" y1="22" x2="60" y2="11" stroke="#818CF8" strokeWidth="3.5" strokeLinecap="round" />
        <circle
          cx="60"
          cy="10"
          r="5"
          fill={isThinking ? '#F59E0B' : '#22D3EE'}
        />

        {/* Side ear pods */}
        <rect x="16" y="47" width="9" height="22" rx="4.5" fill="#4F46E5" />
        <rect x="95" y="47" width="9" height="22" rx="4.5" fill="#4F46E5" />

        {/* Rounded 3D-shaded head/body */}
        <rect x="23" y="23" width="74" height="66" rx="28" fill="url(#bommaBodyGrad)" />
        {/* Specular highlight */}
        <ellipse cx="44" cy="33" rx="14" ry="6" fill="#FFFFFF" fillOpacity="0.22" />

        {/* Visor */}
        <rect
          x="32"
          y="38"
          width="56"
          height="34"
          rx="14"
          fill="url(#bommaVisorGrad)"
          stroke="#60A5FA"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />

        {/* Expressive Digital Eyes */}
        {isCelebrating ? (
          <>
            <path d="M41 53 Q46 46 51 53" stroke={eyeColor} strokeWidth="3.2" strokeLinecap="round" />
            <path d="M69 53 Q74 46 79 53" stroke={eyeColor} strokeWidth="3.2" strokeLinecap="round" />
          </>
        ) : isThinking ? (
          <>
            <circle cx="46" cy="52" r="4.5" fill={eyeColor} />
            <rect x="68" y="50" width="10" height="3.5" rx="1.75" fill={eyeColor} />
          </>
        ) : (
          <>
            <ellipse cx="46" cy="52" rx="4.5" ry={mood === 'listening' ? 6 : 5} fill={eyeColor} />
            <ellipse cx="74" cy="52" rx="4.5" ry={mood === 'listening' ? 6 : 5} fill={eyeColor} />
            <circle cx="44.5" cy="50" r="1.5" fill="#E0F2FE" />
            <circle cx="72.5" cy="50" r="1.5" fill="#E0F2FE" />
          </>
        )}

        {/* Friendly Smile / Expression */}
        {isThinking ? (
          <circle cx="60" cy="64" r="2.2" fill="#93C5FD" />
        ) : isExplaining ? (
          <ellipse cx="60" cy="63" rx="4.5" ry="3" fill="#38BDF8" />
        ) : (
          <path
            d="M52 62 Q60 68 68 62"
            stroke="#38BDF8"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        )}

        {/* Lower rounded chest pill */}
        <rect x="42" y="84" width="36" height="14" rx="7" fill="#1E1B4B" stroke="#6366F1" strokeWidth="1.5" />
        <rect x="52" y="89" width="16" height="4" rx="2" fill="#38BDF8" />

        {/* Waving hand when greeting or celebrating */}
        {(isGreeting || isCelebrating) && (
          <g>
            <circle cx="104" cy="70" r="6" fill="#60A5FA" stroke="#1E1B4B" strokeWidth="1.5" />
            <path d="M97 73 L103 70" stroke="#93C5FD" strokeWidth="3" strokeLinecap="round" />
          </g>
        )}
      </svg>
    </div>
  );
};
