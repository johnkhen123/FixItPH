import { useId } from 'react';

const NAVY = '#0f2a5c';

/**
 * FixItPH emblem: royal-to-sky blue shield, golden Philippine sun peeking from
 * the upper left, a diagonal wrench, and a checked map pin in the center.
 */
export function FixItMark({ className = 'w-10 h-10', title = 'FixItPH emblem' }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const shieldId = `shield-${uid}`;
  const pinId = `pin-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label={title}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={shieldId} x1="10" y1="6" x2="54" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#e0f2fe" />
          <stop offset="0.55" stopColor="#bae6fd" />
          <stop offset="1" stopColor="#7dd3fc" />
        </linearGradient>
        <linearGradient id={pinId} x1="22" y1="24" x2="42" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#60a5fa" />
          <stop offset="1" stopColor="#1d4ed8" />
        </linearGradient>
      </defs>

      {/* Shield */}
      <path
        d="M32 4 L56 12 V30 C56 42.5 46 51.5 32 58 C18 51.5 8 42.5 8 30 V12 Z"
        fill={`url(#${shieldId})`}
        stroke="#2563eb"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Philippine sun with rays */}
      <g stroke="#f59e0b" strokeWidth="2.4" strokeLinecap="round">
        <line x1="31.6" y1="23" x2="34.6" y2="23" />
        <line x1="29.1" y1="16.9" x2="31.2" y2="14.8" />
        <line x1="23" y1="14.4" x2="23" y2="11.4" />
        <line x1="16.9" y1="16.9" x2="14.8" y2="14.8" />
        <line x1="14.4" y1="23" x2="11.4" y2="23" />
        <line x1="16.9" y1="29.1" x2="14.8" y2="31.2" />
        <line x1="23" y1="31.6" x2="23" y2="34.6" />
        <line x1="29.1" y1="29.1" x2="31.2" y2="31.2" />
      </g>
      <circle cx="23" cy="23" r="7" fill="#fbbf24" />

      {/* Wrench */}
      <g transform="rotate(-45 32 32)">
        <path
          d="M39 25 H46 A7 7 0 0 1 46 39 H39 V34 H43.5 A2.5 2.5 0 0 0 43.5 29 H39 Z"
          fill="#3b82f6"
          stroke="#1e40af"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <rect x="6" y="28.5" width="34" height="7" rx="3.5" fill="#3b82f6" stroke="#1e40af" strokeWidth="1.2" />
        <circle cx="11" cy="32" r="2.4" fill="#e0f2fe" />
      </g>

      {/* Checked map pin */}
      <path
        d="M32 24 C27 24 23 28 23 33 C23 40 32 48.2 32 48.2 C32 48.2 41 40 41 33 C41 28 37 24 32 24 Z"
        fill={`url(#${pinId})`}
        stroke="#ffffff"
        strokeWidth="2"
      />
      <path
        d="M27.8 33 L30.8 36.2 L37 29.8"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FixItWordmark({ className = 'text-lg' }) {
  return (
    <span className={`inline-flex items-baseline font-extrabold leading-none tracking-tight ${className}`}>
      <span style={{ color: NAVY }}>Fix</span>
      <span className="text-blue-600">It</span>
      <span style={{ color: NAVY }}>PH</span>
      <span aria-hidden="true" className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-amber-400 align-super" />
    </span>
  );
}

/**
 * Full lockup: emblem + wordmark + optional subtitle.
 * direction="column" gives the centered version used on the login screen.
 */
export default function FixItLogo({
  className = '',
  markClassName = 'w-10 h-10',
  wordmarkClassName = 'text-lg',
  tagline = 'Facilities made better',
  taglineClassName = 'text-xs text-slate-400 mt-1',
  direction = 'row',
}) {
  const vertical = direction === 'column';
  return (
    <div className={`flex min-w-0 ${vertical ? 'flex-col items-center gap-2 text-center' : 'items-center gap-2.5'} ${className}`}>
      <FixItMark className={`${markClassName} shrink-0`} />
      <div className={vertical ? '' : 'min-w-0'}>
        <FixItWordmark className={wordmarkClassName} />
        {tagline && <p className={`${taglineClassName}${vertical ? '' : ' truncate'}`}>{tagline}</p>}
      </div>
    </div>
  );
}
