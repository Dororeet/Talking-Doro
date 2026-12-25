import React from 'react';

export function TalkingDoroLogo({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 320 128"
      className={className}
      role="img"
      aria-label="Talking Doro"
      fill="none"
    >
      {/* Top row: Talking */}
      <text
        x="8"
        y="46"
        fontFamily="'Fredoka', 'Nunito', sans-serif"
        fontWeight="700"
        fontSize="36"
        letterSpacing="1.5"
        fill="#7d73c9"
        stroke="#2b1b2e"
        strokeWidth="8"
        paintOrder="stroke fill"
      >
        Talking
      </text>

      {/* Main bold emblem word: Doro */}
      <text
        x="6"
        y="108"
        fontFamily="'Fredoka', 'Nunito', sans-serif"
        fontWeight="700"
        fontSize="82"
        letterSpacing="1"
        fill="#f29cc9"
        stroke="#2b1b2e"
        strokeWidth="12"
        paintOrder="stroke fill"
      >
        Doro
      </text>

      {/* Cute tilted lavender bow perched right above the "o" */}
      <g transform="translate(186 42) rotate(18)">
        <ellipse cx="-16" cy="0" rx="15" ry="10.5" fill="#8d86d1" stroke="#2b1b2e" strokeWidth="4" />
        <ellipse cx="16" cy="0" rx="15" ry="10.5" fill="#8d86d1" stroke="#2b1b2e" strokeWidth="4" />
        <circle cx="0" cy="0" r="6.5" fill="#b4adeb" stroke="#2b1b2e" strokeWidth="3.8" />
      </g>

      {/* Cute :3 accent right next to Doro */}
      <g transform="translate(226 84)">
        <path
          d="M0 6 C 7 -4, 15 -4, 19 6 C 23 -4, 31 -4, 38 6"
          stroke="#2b1b2e"
          strokeWidth="5.5"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="8" cy="-12" r="4.8" fill="#8d86d1" stroke="#2b1b2e" strokeWidth="3.2" />
        <circle cx="30" cy="-12" r="4.8" fill="#8d86d1" stroke="#2b1b2e" strokeWidth="3.2" />
      </g>
    </svg>
  );
}

export function CoinIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="#ffd257" stroke="#2b1b2e" strokeWidth="2.2" />
      <circle cx="12" cy="12" r="6" fill="none" stroke="#c98e1e" strokeWidth="1.6" />
      <path d="M12 8.2v7.6M9.6 10.6h4.8" stroke="#2b1b2e" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function HungerIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="13.5" r="7.5" fill="#ff9638" stroke="#2b1b2e" strokeWidth="2" />
      <path d="M12 6c0-2 1.8-3.4 4-3.2-.2 2-1.8 3.4-4 3.2Z" fill="#59b366" stroke="#2b1b2e" strokeWidth="1.6" strokeLinejoin="round" />
      <ellipse cx="9.2" cy="11.4" rx="1.6" ry="1.1" fill="#ffd0a1" transform="rotate(-25 9.2 11.4)" />
    </svg>
  );
}

export function HappyIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 20.5S4.2 15.2 4.2 9.4A4.4 4.4 0 0 1 12 6.8a4.4 4.4 0 0 1 7.8 2.6c0 5.8-7.8 11.1-7.8 11.1Z"
        fill="#f274a4"
        stroke="#2b1b2e"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <ellipse cx="8.6" cy="9.2" rx="1.4" ry="1" fill="#ffd3e4" transform="rotate(-25 8.6 9.2)" />
    </svg>
  );
}

export function CleanIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="10.2" cy="13.5" r="6.4" fill="#a8e2ff" stroke="#2b1b2e" strokeWidth="2" />
      <circle cx="17.5" cy="7.2" r="3.4" fill="#d9f4ff" stroke="#2b1b2e" strokeWidth="1.8" />
      <circle cx="8" cy="11" r="1.4" fill="#ffffff" />
    </svg>
  );
}

export function EnergyIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M13.5 2.5 5.5 13h6l-1 8.5 8-10.5h-6l1-8.5Z"
        fill="#ffe066"
        stroke="#2b1b2e"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MicIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="8.5" y="3" width="7" height="11" rx="3.5" fill="currentColor" stroke="#2b1b2e" strokeWidth="1.9" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7" stroke="#2b1b2e" strokeWidth="2" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function BallIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="#fff5fa" stroke="#2b1b2e" strokeWidth="2" />
      <path d="M4.2 8.8c4.6 1 11 1 15.6 0M4.2 15.2c4.6-1 11-1 15.6 0" stroke="#9588d6" strokeWidth="2.2" fill="none" />
      <circle cx="12" cy="12" r="2.6" fill="#ff96c2" stroke="#2b1b2e" strokeWidth="1.6" />
    </svg>
  );
}

export function MusicIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M9 17.5V6.5l10-2.2v10.8" stroke="#2b1b2e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="6.8" cy="17.8" r="2.8" fill="#a89ef0" stroke="#2b1b2e" strokeWidth="2" />
      <circle cx="16.8" cy="15.6" r="2.8" fill="#f7a8ce" stroke="#2b1b2e" strokeWidth="2" />
    </svg>
  );
}

export function MoonIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M19 14.8A7.8 7.8 0 0 1 9.2 5a7.8 7.8 0 1 0 9.8 9.8Z"
        fill="#d7d0ff"
        stroke="#2b1b2e"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StyleBowIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <ellipse cx="6.8" cy="10.8" rx="4.6" ry="3.4" fill="#9b8ee0" stroke="#2b1b2e" strokeWidth="2" transform="rotate(-12 6.8 10.8)" />
      <ellipse cx="17.2" cy="10.8" rx="4.6" ry="3.4" fill="#9b8ee0" stroke="#2b1b2e" strokeWidth="2" transform="rotate(12 17.2 10.8)" />
      <path d="M10.2 13.5 7.5 19.5M13.8 13.5l2.7 6" stroke="#2b1b2e" strokeWidth="2.1" strokeLinecap="round" />
      <circle cx="12" cy="11.2" r="2.6" fill="#f7b3d6" stroke="#2b1b2e" strokeWidth="1.9" />
    </svg>
  );
}

export function ChillIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="8.8" fill="#fbd2e7" stroke="#2b1b2e" strokeWidth="2" />
      <path d="M8.2 10.4c.5-.8 1.7-.8 2.2 0M13.6 10.4c.5-.8 1.7-.8 2.2 0" stroke="#2b1b2e" strokeWidth="2" strokeLinecap="round" fill="none" />
      <path d="M8.8 14.4c1 1.2 2.2 1.2 3.2 0 1 1.2 2.2 1.2 3.2 0" stroke="#2b1b2e" strokeWidth="1.9" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function SwarmIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="6.8" cy="11.2" r="4.2" fill="#f7a8ce" stroke="#2b1b2e" strokeWidth="1.8" />
      <circle cx="17.2" cy="11.2" r="4.2" fill="#f7a8ce" stroke="#2b1b2e" strokeWidth="1.8" />
      <circle cx="12" cy="14" r="5" fill="#fffafd" stroke="#2b1b2e" strokeWidth="1.9" />
      <path d="M7.5 11.2c1.2-2.6 7.8-2.6 9 0" fill="#f294c4" stroke="#2b1b2e" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="10.2" cy="14.2" r="0.9" fill="#6f63c2" />
      <circle cx="13.8" cy="14.2" r="0.9" fill="#6f63c2" />
      <path d="M10.7 16.2c.4.5.9.5 1.3 0 .4.5.9.5 1.3 0" stroke="#2b1b2e" strokeWidth="1.3" strokeLinecap="round" fill="none" />
      <ellipse cx="15.2" cy="6.6" rx="2.4" ry="1.6" fill="#8d86d1" stroke="#2b1b2e" strokeWidth="1.4" transform="rotate(-15 15.2 6.6)" />
    </svg>
  );
}

export function GamesIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="2.5" y="6.5" width="19" height="12" rx="6" fill="#ffd966" stroke="#2b1b2e" strokeWidth="2" />
      <path d="M8 10v5M5.5 12.5h5" stroke="#2b1b2e" strokeWidth="2" strokeLinecap="round" />
      <circle cx="15.5" cy="11.2" r="1.4" fill="#f274a4" stroke="#2b1b2e" strokeWidth="1" />
      <circle cx="17.8" cy="13.8" r="1.4" fill="#7c73d6" stroke="#2b1b2e" strokeWidth="1" />
    </svg>
  );
}


