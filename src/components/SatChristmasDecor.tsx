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

      {/* Top-Left Pine Bough + Diamond Bauble Ornament (desktop corners) */}
      <svg
        viewBox="0 0 220 180"
        fill="none"
        className="hidden xl:block absolute top-20 left-0 w-32 2xl:w-48 h-auto opacity-90"
      >
        {/* Evergreen Pine Boughs */}
        <path
          d="M-8 10C48 16 105 8 162 -4"
          stroke="#14532D"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M6 12L18 44M22 14L38 48M40 13L58 46M58 11L78 40M76 9L98 34M96 6L118 26M116 3L138 18M12 10L-2 36M28 11L16 38M48 10L34 36M68 8L54 32M88 5L76 26"
          stroke="#166534"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M-4 32C35 54 68 72 98 92"
          stroke="#14532D"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M14 42L8 72M28 50L20 82M44 60L38 92M60 68L54 98M74 78L72 104M22 46L44 40M38 56L62 50M54 65L78 60"
          stroke="#15803D"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        {/* Golden Silk Ribbon */}
        <path
          d="M0 18Q42 42 84 18T152 6"
          stroke="#D97706"
          strokeWidth="2.2"
          strokeDasharray="6 3"
          strokeLinecap="round"
        />
        {/* Hanging Faceted Cranberry Diamond Ornament */}
        <line x1="66" y1="14" x2="66" y2="54" stroke="#B45309" strokeWidth="1.6" />
        <rect x="61" y="50" width="10" height="6" rx="1.5" fill="#F5BC38" stroke="#0F2747" strokeWidth="1.4" />
        <path
          d="M66 56L84 78L66 106L48 78Z"
          fill="#991B1B"
          stroke="#0F2747"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M66 56L72 78L66 106M54 78H78"
          stroke="#FCA5A5"
          strokeOpacity="0.6"
          strokeWidth="1.2"
        />
        {/* Hanging Antique Gold Star Ornament */}
        <line x1="120" y1="6" x2="120" y2="34" stroke="#B45309" strokeWidth="1.4" />
        <path
          d="M120 34L124.5 44.5L135 49L124.5 53.5L120 64L115.5 53.5L105 49L115.5 44.5Z"
          fill="#F5BC38"
          stroke="#0F2747"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>

      {/* Top-Right Pine Bough + Emerald & Gold Ornaments */}
      <svg
        viewBox="0 0 220 180"
        fill="none"
        className="hidden xl:block absolute top-20 right-0 w-32 2xl:w-48 h-auto opacity-90"
      >
        <path
          d="M228 10C172 16 115 8 58 -4"
          stroke="#14532D"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M214 12L202 44M198 14L182 48M180 13L162 46M162 11L142 40M144 9L122 34M124 6L102 26M104 3L82 18M208 10L222 36M192 11L204 38M172 10L186 36M152 8L166 32M132 5L144 26"
          stroke="#166534"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M224 32C185 54 152 72 122 92"
          stroke="#14532D"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M206 42L212 72M192 50L200 82M176 60L182 92M160 68L166 98M146 78L148 104M198 46L176 40M182 56L158 50M166 65L142 60"
          stroke="#15803D"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M220 18Q178 42 136 18T68 6"
          stroke="#D97706"
          strokeWidth="2.2"
          strokeDasharray="6 3"
          strokeLinecap="round"
        />
        {/* Hanging Evergreen Teardrop Ornament */}
        <line x1="154" y1="14" x2="154" y2="54" stroke="#B45309" strokeWidth="1.6" />
        <rect x="149" y="50" width="10" height="6" rx="1.5" fill="#F5BC38" stroke="#0F2747" strokeWidth="1.4" />
        <path
          d="M154 56L170 80L154 106L138 80Z"
          fill="#15803D"
          stroke="#0F2747"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M154 56L148 80L154 106M143 80H165"
          stroke="#BBF7D0"
          strokeOpacity="0.65"
          strokeWidth="1.2"
        />
        {/* Hanging Cranberry Star Ornament */}
        <line x1="100" y1="6" x2="100" y2="34" stroke="#B45309" strokeWidth="1.4" />
        <path
          d="M100 34L104.5 44.5L115 49L104.5 53.5L100 64L95.5 53.5L85 49L95.5 44.5Z"
          fill="#DC2626"
          stroke="#0F2747"
          strokeWidth="1.5"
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
    className="pointer-events-none w-full h-5 overflow-hidden border-t border-[#14532D]/15 bg-gradient-to-r from-[#14532D]/8 via-[#991B1B]/8 to-[#14532D]/8"
  >
    <svg
      className="w-full h-full"
      preserveAspectRatio="none"
      viewBox="0 0 1200 20"
      fill="none"
    >
      <defs>
        <pattern
          id="sat-pine-garland-pattern"
          width="100"
          height="20"
          patternUnits="userSpaceOnUse"
        >
          {/* Lush layered pine swag */}
          <path
            d="M0 4Q25 16 50 4Q75 16 100 4"
            stroke="#14532D"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M0 6Q25 18 50 6Q75 18 100 6"
            stroke="#15803D"
            strokeOpacity="0.65"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* Rich pine needles */}
          <path
            d="M8 7L4 14M16 10L13 17M25 11L25 18M34 10L37 17M42 7L46 14M58 7L54 14M66 10L63 17M75 11L75 18M84 10L87 17M92 7L96 14"
            stroke="#14532D"
            strokeOpacity="0.78"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          {/* Gold satin ribbon thread */}
          <path
            d="M0 8Q25 2 50 8Q75 2 100 8"
            stroke="#D97706"
            strokeOpacity="0.85"
            strokeWidth="1.3"
            strokeDasharray="5 3"
          />
          {/* Diamond cranberry ornament & gold star at swag peaks/troughs (zero circles) */}
          <path
            d="M50 2L54 7L50 12L46 7Z"
            fill="#B91C1C"
            stroke="#0F2747"
            strokeWidth="0.9"
          />
          <path
            d="M25 12L26.6 15.4L30 17L26.6 18.6L25 20L23.4 18.6L20 17L23.4 15.4Z"
            fill="#F5BC38"
          />
          <path
            d="M75 12L76.6 15.4L80 17L76.6 18.6L75 20L73.4 18.6L70 17L73.4 15.4Z"
            fill="#DC2626"
          />
        </pattern>
      </defs>
      <rect width="1200" height="20" fill="url(#sat-pine-garland-pattern)" />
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
