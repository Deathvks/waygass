import React, { useId } from 'react';

/**
 * WayGass brand mark — obsidian squircle with a geometric 'W' route-ribbon
 * and a precision Dusk Violet -> Emerald fuel drop hovering above.
 */
export default function WayGassLogo({ className = 'w-8 h-8', bare = false, title = 'WayGass' }) {
  const uid = useId().replace(/:/g, '');
  const bgId = `wg-bg-${uid}`;
  const glowId = `wg-glow-${uid}`;
  const dropId = `wg-drop-${uid}`;
  const rimId = `wg-rim-${uid}`;
  const wId = `wg-w-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      fill="none"
      className={className}
      role="img"
      aria-label={title}
    >
      <defs>
        <linearGradient id={bgId} x1="14" y1="6" x2="86" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#222532" />
          <stop offset="48%" stopColor="#111218" />
          <stop offset="100%" stopColor="#08090c" />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="28%" r="58%">
          <stop offset="0%" stopColor="#6b62f2" stopOpacity="0.38" />
          <stop offset="55%" stopColor="#34d399" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#08090c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={dropId} x1="50" y1="16" x2="50" y2="41" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8e87ff" />
          <stop offset="58%" stopColor="#5e6ad2" />
          <stop offset="100%" stopColor="#34d399" />
        </linearGradient>
        <linearGradient id={rimId} x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id={wId} x1="22" y1="42" x2="78" y2="74" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#d4d4d8" />
        </linearGradient>
      </defs>

      {!bare && (
        <>
          <rect x="4" y="4" width="92" height="92" rx="26" fill={`url(#${bgId})`} />
          <rect x="4" y="4" width="92" height="92" rx="26" fill={`url(#${glowId})`} />
          <rect x="4.75" y="4.75" width="90.5" height="90.5" rx="25.25" stroke={`url(#${rimId})`} strokeWidth="1.5" />
        </>
      )}

      <path
        d="M 50 16.5 C 55.2 22.8 58.2 27.6 58.2 31.6 A 8.2 8.2 0 1 1 41.8 31.6 C 41.8 27.6 44.8 22.8 50 16.5 Z"
        fill={`url(#${dropId})`}
      />
      <circle cx="47.2" cy="30.8" r="2.1" fill="#ffffff" fillOpacity="0.45" />
      <path
        d="M 22.5 44.5 L 35.8 73 L 50 53.5 L 64.2 73 L 77.5 44.5"
        stroke={`url(#${wId})`}
        strokeWidth="9.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
