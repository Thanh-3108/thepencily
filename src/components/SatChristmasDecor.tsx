import React from 'react';

interface FlakeSpec {
  left: string;
  size: number;
  duration: string;
  delay: string;
  opacity: number;
  color: string;
}

const CRYSTAL_FLAKES: FlakeSpec[] = [
  { left: '4%', size: 15, duration: '15s', delay: '-2s', opacity: 0.34, color: '#64748B' },
  { left: '12%', size: 11, duration: '18s', delay: '-9s', opacity: 0.26, color: '#4F7ECB' },
  { left: '21%', size: 17, duration: '14s', delay: '-5s', opacity: 0.32, color: '#94A3B8' },
  { left: '29%', size: 12, duration: '20s', delay: '-12s', opacity: 0.28, color: '#166534' },
  { left: '38%', size: 14, duration: '16s', delay: '-3s', opacity: 0.3, color: '#64748B' },
  { left: '47%', size: 18, duration: '19s', delay: '-14s', opacity: 0.26, color: '#4F7ECB' },
  { left: '56%', size: 12, duration: '14.5s', delay: '-7s', opacity: 0.34, color: '#94A3B8' },
  { left: '64%', size: 16, duration: '17s', delay: '-1s', opacity: 0.28, color: '#B45309' },
  { left: '73%', size: 13, duration: '15.5s', delay: '-10s', opacity: 0.32, color: '#64748B' },
  { left: '81%', size: 17, duration: '18.5s', delay: '-6s', opacity: 0.26, color: '#4F7ECB' },
  { left: '89%', size: 12, duration: '13.5s', delay: '-11s', opacity: 0.34, color: '#94A3B8' },
  { left: '95%', size: 15, duration: '16.5s', delay: '-4s', opacity: 0.3, color: '#166534' },
];

export const SatChristmasSnowfall: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden select-none"
    >
      {CRYSTAL_FLAKES.map((flake, idx) => (
        <svg
          key={idx}
          width={flake.size}
          height={flake.size}
          viewBox="0 0 24 24"
          fill="none"
          className="sat-snowflake absolute -top-6 will-change-transform"
          style={
            {
              left: flake.left,
              animationDuration: flake.duration,
              animationDelay: flake.delay,
              '--flake-opacity': flake.opacity,
            } as React.CSSProperties
          }
        >
          {/* Geometric 6-point crystal snowflake (zero dots) */}
          <path
            d="M12 2V22M3.34 7L20.66 17M20.66 7L3.34 17"
            stroke={flake.color}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M9.5 4.5L12 7L14.5 4.5M9.5 19.5L12 17L14.5 19.5M4.8 9.8L8.2 9.8L6.5 6.8M19.2 14.2L15.8 14.2L17.5 17.2M17.5 6.8L15.8 9.8L19.2 9.8M6.5 17.2L8.2 14.2L4.8 14.2"
            stroke={flake.color}
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </div>
  );
};

export const OwlSantaHat: React.FC<{ className?: string }> = ({
  className = 'w-6 h-5',
}) => (
  <svg
    viewBox="0 0 36 28"
    fill="none"
    aria-hidden="true"
    className={`pointer-events-none ${className}`}
  >
    {/* Deep cranberry Santa hat with gold-threaded fold and scalloped trim */}
    <path
      d="M7 20C8.5 10 16 4 25 6C28.5 6.8 30.8 9.5 31 12.5C27 11.2 24.2 11.8 22.8 13.8L23 19.5L7 20Z"
      fill="#991B1B"
      stroke="#0F2747"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M11 16C13.5 10.5 18.5 7.8 24.5 8.5"
      stroke="#FCA5A5"
      strokeOpacity="0.55"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    {/* Crisp diamond pom-pom (zero circles) */}
    <path
      d="M31 9.5L33.5 12.5L31 15.5L28.5 12.5Z"
      fill="#FFFDF7"
      stroke="#0F2747"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    {/* Scalloped fur cuff */}
    <path
      d="M4.5 21.5C4.5 19.2 6.8 17.8 9.5 18.2C11.8 17.2 15.2 17.2 17.5 18.2C20.2 17.8 23.8 18.5 24.5 21.2C24.8 23.2 23 24.5 20.5 24.2H7.5C5.6 24.2 4.5 23.1 4.5 21.5Z"
      fill="#FFFDF7"
      stroke="#0F2747"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);

export const TopNavPineGarland: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none w-full h-3 overflow-hidden border-t border-[#14532D]/12 bg-gradient-to-r from-[#14532D]/6 via-[#991B1B]/6 to-[#14532D]/6"
  >
    <svg
      className="w-full h-full"
      preserveAspectRatio="none"
      viewBox="0 0 1200 12"
      fill="none"
    >
      <defs>
        <pattern
          id="sat-pine-garland-pattern"
          width="80"
          height="12"
          patternUnits="userSpaceOnUse"
        >
          {/* Pine branch swags */}
          <path
            d="M0 3Q20 10 40 3Q60 10 80 3"
            stroke="#166534"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {/* Pine needles */}
          <path
            d="M8 5L5 9M14 6L12 10M20 6L20 11M26 6L28 10M32 5L35 9M48 5L45 9M54 6L52 10M60 6L60 11M66 6L68 10M72 5L75 9"
            stroke="#14532D"
            strokeOpacity="0.65"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
          {/* Gold festive ribbon wave */}
          <path
            d="M0 5Q20 1 40 5Q60 1 80 5"
            stroke="#D97706"
            strokeOpacity="0.7"
            strokeWidth="1"
            strokeDasharray="4 3"
          />
          {/* Tiny 4-point star sparkles (zero circles) */}
          <path
            d="M40 1.5L41.2 4L43.5 5L41.2 6L40 8.5L38.8 6L36.5 5L38.8 4Z"
            fill="#991B1B"
            fillOpacity="0.8"
          />
          <path
            d="M20 2.5L20.8 4.2L22.5 5L20.8 5.8L20 7.5L19.2 5.8L17.5 5L19.2 4.2Z"
            fill="#D97706"
          />
        </pattern>
      </defs>
      <rect width="1200" height="12" fill="url(#sat-pine-garland-pattern)" />
    </svg>
  </div>
);

export const ChristmasSprigAccent: React.FC<{ className?: string }> = ({
  className = 'w-14 h-8',
}) => (
  <svg
    viewBox="0 0 64 36"
    fill="none"
    aria-hidden="true"
    className={`pointer-events-none ${className}`}
  >
    {/* Holly / Pine leaves */}
    <path
      d="M28 19C20 12 10 12 5 18C12 22 19 25 28 19Z"
      fill="#166534"
      fillOpacity="0.88"
      stroke="#0F2747"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path
      d="M34 19C42 11 52 11 59 17C52 22 44 25 34 19Z"
      fill="#14532D"
      fillOpacity="0.92"
      stroke="#0F2747"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    {/* Crisp ribbon bow */}
    <path
      d="M31 19L23 11C21 9 24 6 27 8L31 14L35 8C38 6 41 9 39 11L31 19Z"
      fill="#991B1B"
      stroke="#0F2747"
      strokeWidth="1.35"
      strokeLinejoin="round"
    />
    <path
      d="M30 19L24 30M32 19L38 30"
      stroke="#991B1B"
      strokeWidth="2"
      strokeLinecap="round"
    />
    {/* Diamond star knot (zero circles) */}
    <path
      d="M31 15L34.5 19L31 23L27.5 19Z"
      fill="#F5BC38"
      stroke="#0F2747"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    {/* Star glint */}
    <path
      d="M52 5L53.2 8.2L56.5 9.5L53.2 10.8L52 14L50.8 10.8L47.5 9.5L50.8 8.2Z"
      fill="#D97706"
    />
  </svg>
);
