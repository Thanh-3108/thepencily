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
  { left: '3%', size: 22, duration: '14s', delay: '-2s', opacity: 0.62, color: '#4F7ECB' },
  { left: '9%', size: 16, duration: '17s', delay: '-8s', opacity: 0.5, color: '#15803D' },
  { left: '16%', size: 24, duration: '13.5s', delay: '-4s', opacity: 0.58, color: '#2563EB' },
  { left: '23%', size: 17, duration: '19s', delay: '-11s', opacity: 0.52, color: '#B45309' },
  { left: '31%', size: 20, duration: '15.5s', delay: '-6s', opacity: 0.48, color: '#4F7ECB' },
  { left: '39%', size: 15, duration: '18s', delay: '-14s', opacity: 0.5, color: '#991B1B' },
  { left: '46%', size: 25, duration: '14.5s', delay: '-1s', opacity: 0.55, color: '#3B82F6' },
  { left: '54%', size: 18, duration: '16.5s', delay: '-9s', opacity: 0.52, color: '#14532D' },
  { left: '62%', size: 21, duration: '15s', delay: '-5s', opacity: 0.58, color: '#D97706' },
  { left: '69%', size: 16, duration: '19.5s', delay: '-13s', opacity: 0.48, color: '#4F7ECB' },
  { left: '77%', size: 24, duration: '13.8s', delay: '-3s', opacity: 0.6, color: '#15803D' },
  { left: '84%', size: 17, duration: '17.2s', delay: '-10s', opacity: 0.54, color: '#991B1B' },
  { left: '91%', size: 22, duration: '14.2s', delay: '-7s', opacity: 0.62, color: '#2563EB' },
  { left: '96%', size: 18, duration: '16.8s', delay: '-12s', opacity: 0.55, color: '#B45309' },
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
          className="sat-snowflake absolute -top-8 will-change-transform drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]"
          style={
            {
              left: flake.left,
              animationDuration: flake.duration,
              animationDelay: flake.delay,
              '--flake-opacity': flake.opacity,
            } as React.CSSProperties
          }
        >
          {/* Crisp 6-point crystal snowflake (zero circles) */}
          <path
            d="M12 1.5V22.5M2.9 6.75L21.1 17.25M21.1 6.75L2.9 17.25"
            stroke={flake.color}
            strokeWidth="1.65"
            strokeLinecap="round"
          />
          <path
            d="M9.2 4.5L12 7.2L14.8 4.5M9.2 19.5L12 16.8L14.8 19.5M4.4 9.8L8.2 9.8L6.3 6.5M19.6 14.2L15.8 14.2L17.7 17.5M17.7 6.5L15.8 9.8L19.6 9.8M6.3 17.5L8.2 14.2L4.4 14.2"
            stroke={flake.color}
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </div>
  );
};

export const SatChristmasBackdrop: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Warm Holiday Atelier Radial Glows */}
      <div
        className="absolute -top-24 -left-24 w-[520px] h-[420px] rounded-full opacity-80 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(20, 83, 45, 0.14) 0%, rgba(217, 119, 6, 0.06) 50%, transparent 75%)',
        }}
      />
      <div
        className="absolute -top-24 -right-24 w-[520px] h-[420px] rounded-full opacity-80 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(153, 27, 27, 0.12) 0%, rgba(245, 188, 56, 0.08) 50%, transparent 75%)',
        }}
      />

      {/* Top-Left Organic Pine Bough + Ornament (flush with navbar bottom border) */}
      <svg
        viewBox="0 0 210 150"
        fill="none"
        className="hidden xl:block absolute top-[66px] left-0 w-36 2xl:w-48 h-auto opacity-95"
      >
        {/* Soft Evergreen Sprig Silhouette Layer */}
        <path
          d="M-4 0H188C164 16 132 22 104 20C96 36 82 48 64 56C46 68 24 84 -4 96V0Z"
          fill="#14532D"
          fillOpacity="0.1"
        />
        {/* Graceful Pine Branches sprouting straight from top edge */}
        <path
          d="M-4 2C52 12 114 14 176 2"
          stroke="#14532D"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M-4 18C38 36 66 56 90 80"
          stroke="#166534"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Soft Pine Needle Clusters */}
        <g stroke="#15803D" strokeWidth="1.65" strokeLinecap="round" strokeOpacity="0.88">
          <path d="M12 4L4 22M18 5L14 25M28 6L24 27M40 8L37 29M54 9L52 30M68 10L68 30M84 10L86 28M100 10L104 26M116 9L122 23M132 7L140 19M148 5L156 15" />
          <path d="M10 24L2 44M22 30L14 52M36 38L28 60M50 47L42 68M64 57L58 76M76 67L74 84M20 26L40 24M36 35L56 34M52 46L70 46" />
        </g>
        {/* Flowing Gold Silk Ribbon */}
        <path
          d="M0 10C34 26 68 20 98 11C124 3 148 8 168 3"
          stroke="#D97706"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* Hanging Faceted Cranberry Diamond Ornament */}
        <line x1="60" y1="12" x2="60" y2="54" stroke="#B45309" strokeWidth="1.35" />
        <rect x="56" y="51" width="8" height="5" rx="1.5" fill="#F5BC38" stroke="#142B44" strokeWidth="1.2" />
        <path
          d="M60 56L75 76L60 100L45 76Z"
          fill="#991B1B"
          stroke="#142B44"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M60 56L65 76L60 100M50 76H70"
          stroke="#FCA5A5"
          strokeOpacity="0.65"
          strokeWidth="1"
        />
        {/* Hanging Antique Gold Star Ornament */}
        <line x1="112" y1="9" x2="112" y2="34" stroke="#B45309" strokeWidth="1.25" />
        <path
          d="M112 34L115.8 43L125 46.5L115.8 50L112 59L108.2 50L99 46.5L108.2 43Z"
          fill="#F5BC38"
          stroke="#142B44"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
      </svg>

      {/* Top-Right Organic Pine Bough + Ornament (flush with navbar bottom border) */}
      <svg
        viewBox="0 0 210 150"
        fill="none"
        className="hidden xl:block absolute top-[66px] right-0 w-36 2xl:w-48 h-auto opacity-95"
      >
        <path
          d="M214 0H22C46 16 78 22 106 20C114 36 128 48 146 56C164 68 186 84 214 96V0Z"
          fill="#14532D"
          fillOpacity="0.1"
        />
        <path
          d="M214 2C158 12 96 14 34 2"
          stroke="#14532D"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M214 18C172 36 144 56 120 80"
          stroke="#166534"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <g stroke="#15803D" strokeWidth="1.65" strokeLinecap="round" strokeOpacity="0.88">
          <path d="M198 4L206 22M192 5L196 25M182 6L186 27M170 8L173 29M156 9L158 30M142 10L142 30M126 10L124 28M110 10L106 26M94 9L88 23M78 7L70 19M62 5L54 15" />
          <path d="M200 24L208 44M188 30L196 52M174 38L182 60M160 47L168 68M146 57L152 76M134 67L136 84M190 26L170 24M174 35L154 34M158 46L140 46" />
        </g>
        <path
          d="M210 10C176 26 142 20 112 11C86 3 62 8 42 3"
          stroke="#D97706"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* Hanging Evergreen Teardrop Ornament */}
        <line x1="150" y1="12" x2="150" y2="54" stroke="#B45309" strokeWidth="1.35" />
        <rect x="146" y="51" width="8" height="5" rx="1.5" fill="#F5BC38" stroke="#142B44" strokeWidth="1.2" />
        <path
          d="M150 56L164 77L150 100L136 77Z"
          fill="#15803D"
          stroke="#142B44"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M150 56L145 77L150 100M141 77H159"
          stroke="#BBF7D0"
          strokeOpacity="0.65"
          strokeWidth="1"
        />
        {/* Hanging Cranberry Star Ornament */}
        <line x1="98" y1="9" x2="98" y2="34" stroke="#B45309" strokeWidth="1.25" />
        <path
          d="M98 34L101.8 43L111 46.5L101.8 50L98 59L94.2 50L85 46.5L94.2 43Z"
          fill="#B91C1C"
          stroke="#142B44"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
      </svg>

      {/* Bottom Frosty Pine Trees & Snowbank Horizon Silhouette */}
      <svg
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        fill="none"
        className="absolute bottom-0 inset-x-0 w-full h-20 sm:h-24 opacity-85"
      >
        <defs>
          <linearGradient id="sat-snowdrift-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#EFF6FF" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#E2E8F0" stopOpacity="0.85" />
          </linearGradient>
        </defs>
        {/* Distant snowy hill & pine trees on left */}
        <g fill="#14532D" fillOpacity="0.22">
          <path d="M56 96L74 52L92 96Z" />
          <path d="M62 72L74 38L86 72Z" />
          <path d="M106 100L120 64L134 100Z" />
          <path d="M168 102L180 74L192 102Z" />
        </g>
        {/* Cozy Pine silhouette on right */}
        <g fill="#166534" fillOpacity="0.22">
          <path d="M1260 100L1278 58L1296 100Z" />
          <path d="M1265 76L1278 42L1291 76Z" />
          <path d="M1316 98L1336 46L1356 98Z" />
          <path d="M1322 68L1336 30L1350 68Z" />
        </g>
        {/* Soft snowbank waves */}
        <path
          d="M0 90Q240 62 480 86T960 84T1440 74V120H0Z"
          fill="url(#sat-snowdrift-grad)"
        />
        <path
          d="M0 98Q360 76 720 96T1440 88V120H0Z"
          fill="#FFFFFF"
          fillOpacity="0.72"
        />
      </svg>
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
    className={`pointer-events-none drop-shadow-xs ${className}`}
  >
    <path
      d="M7 20C8.5 10 16 4 25 6C28.5 6.8 30.8 9.5 31 12.5C27 11.2 24.2 11.8 22.8 13.8L23 19.5L7 20Z"
      fill="#B91C1C"
      stroke="#0F2747"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M11 16C13.5 10.5 18.5 7.8 24.5 8.5"
      stroke="#FCA5A5"
      strokeOpacity="0.65"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <path
      d="M31 9L34 12.5L31 16L28 12.5Z"
      fill="#FFFDF7"
      stroke="#0F2747"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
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
    className="pointer-events-none w-full h-[3px] bg-gradient-to-r from-[#14532D] via-[#991B1B] to-[#14532D] relative overflow-hidden"
  >
    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#F5BC38]/75 to-transparent" />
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
    <path
      d="M28 19C20 12 10 12 5 18C12 22 19 25 28 19Z"
      fill="#166534"
      fillOpacity="0.92"
      stroke="#0F2747"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path
      d="M34 19C42 11 52 11 59 17C52 22 44 25 34 19Z"
      fill="#14532D"
      fillOpacity="0.95"
      stroke="#0F2747"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path
      d="M31 19L23 11C21 9 24 6 27 8L31 14L35 8C38 6 41 9 39 11L31 19Z"
      fill="#B91C1C"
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
    <path
      d="M31 15L34.5 19L31 23L27.5 19Z"
      fill="#F5BC38"
      stroke="#0F2747"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <path
      d="M52 5L53.2 8.2L56.5 9.5L53.2 10.8L52 14L50.8 10.8L47.5 9.5L50.8 8.2Z"
      fill="#D97706"
    />
  </svg>
);
