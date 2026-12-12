import React from 'react';

interface LogoProps {
  className?: string;
  showText?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'light' | 'dark';
}

export const OptimumTalentLogo: React.FC<LogoProps> = ({
  className = '',
  showText = true,
  size = 'md',
  variant = 'light',
}) => {
  // Dimensions for emblem
  const dimMap = {
    sm: { w: 32, h: 32, titleSize: 'text-sm', subSize: 'text-[9px]' },
    md: { w: 42, h: 42, titleSize: 'text-base', subSize: 'text-[10px]' },
    lg: { w: 56, h: 56, titleSize: 'text-xl', subSize: 'text-xs' },
    xl: { w: 84, h: 84, titleSize: 'text-2xl', subSize: 'text-sm' },
  };

  const currentDim = dimMap[size];

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      {/* 3D-styled SVG Emblem matching the 3-piece pie chart in the uploaded logo */}
      <svg
        width={currentDim.w}
        height={currentDim.h}
        viewBox="0 0 200 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-md"
      >
        <defs>
          {/* Teal Gradient (Reclutamiento) */}
          <linearGradient id="tealGrad" x1="20" y1="20" x2="100" y2="100" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#14b8a6" />
            <stop offset="50%" stopColor="#0d9488" />
            <stop offset="100%" stopColor="#0f766e" />
          </linearGradient>

          {/* Golden Yellow Gradient (Capacitación) */}
          <linearGradient id="goldGrad" x1="100" y1="20" x2="180" y2="100" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="60%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>

          {/* Deep Royal Blue Gradient (Desarrollo) */}
          <linearGradient id="blueGrad" x1="30" y1="100" x2="170" y2="190" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2563eb" />
            <stop offset="50%" stopColor="#1d4ed8" />
            <stop offset="100%" stopColor="#1e3a8a" />
          </linearGradient>

          {/* 3D Bevel Filter */}
          <filter id="bevel3d" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="4" stdDeviation="3" floodOpacity="0.35" />
          </filter>
        </defs>

        {/* --- Top-Left Sector: TEAL (Search / Reclutamiento) --- */}
        <g filter="url(#bevel3d)">
          {/* Pie Slice: from center (-90 deg to -210 deg approx) */}
          <path
            d="M 96 95 L 96 16 A 84 84 0 0 0 24 135 L 96 95 Z"
            fill="url(#tealGrad)"
            stroke="#ffffff"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Magnifying Glass Icon (Silver/White) */}
          <circle cx="64" cy="62" r="14" stroke="#ffffff" strokeWidth="4" fill="none" opacity="0.95" />
          <line x1="74" y1="72" x2="88" y2="86" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" opacity="0.95" />
        </g>

        {/* --- Top-Right Sector: GOLDEN YELLOW (Training / Capacitación) --- */}
        <g filter="url(#bevel3d)">
          {/* Pie Slice: from center (-90 deg to 30 deg approx) */}
          <path
            d="M 104 95 L 104 16 A 84 84 0 0 1 176 135 L 104 95 Z"
            fill="url(#goldGrad)"
            stroke="#ffffff"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Training Board & Presenter Icon */}
          <rect x="120" y="46" width="30" height="22" rx="3" stroke="#ffffff" strokeWidth="3" fill="none" opacity="0.95" />
          {/* Little presenter figure */}
          <circle cx="127" cy="74" r="5" fill="#ffffff" opacity="0.95" />
          <path d="M 122 88 C 122 81, 132 81, 132 88 Z" fill="#ffffff" opacity="0.95" />
          <line x1="130" y1="78" x2="142" y2="60" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
        </g>

        {/* --- Bottom Sector: DEEP ROYAL BLUE (Growth / Desarrollo) --- */}
        <g filter="url(#bevel3d)">
          {/* Pie Slice: Bottom Half from 30 deg to 150 deg */}
          <path
            d="M 28 143 A 84 84 0 0 0 172 143 L 100 102 Z"
            fill="url(#blueGrad)"
            stroke="#ffffff"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Ascending Chart Bars & Growth Arrow */}
          <rect x="74" y="148" width="12" height="22" rx="2" fill="#ffffff" opacity="0.9" />
          <rect x="94" y="136" width="12" height="34" rx="2" fill="#ffffff" opacity="0.9" />
          <rect x="114" y="124" width="12" height="46" rx="2" fill="#ffffff" opacity="0.9" />
          {/* Upward Growth Arrow */}
          <path d="M 68 145 L 94 125 L 122 108" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <polygon points="122,98 132,108 120,116" fill="#ffffff" />
          {/* Silver Pearl / Head Sphere */}
          <circle cx="100" cy="118" r="6" fill="#ffffff" />
        </g>
      </svg>

      {/* Typography Lockup */}
      {showText && (
        <div className="flex flex-col text-left">
          <div className="flex items-center gap-1.5">
            <span
              className={`font-black tracking-tight leading-none ${currentDim.titleSize} ${
                variant === 'dark' ? 'text-white' : 'text-slate-900'
              }`}
            >
              OPTIMUM <span className="text-blue-600">TALENT</span>
            </span>
          </div>
          <span
            className={`font-semibold tracking-wider uppercase mt-0.5 ${currentDim.subSize} ${
              variant === 'dark' ? 'text-teal-400' : 'text-slate-500'
            }`}
          >
            Reclutamiento, Capacitación & Desarrollo
          </span>
        </div>
      )}
    </div>
  );
};
