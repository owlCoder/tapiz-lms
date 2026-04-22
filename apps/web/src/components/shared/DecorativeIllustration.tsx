export const DecorativeIllustration = () => (
  <svg
    viewBox="0 0 600 480"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-full max-w-xl drop-shadow-xl"
    style={{ filter: "drop-shadow(0 8px 20px rgba(0,0,0,0.15))" }}
  >
    <defs>
      <linearGradient id="qrGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="white" stopOpacity="0.9" />
        <stop offset="100%" stopColor="white" stopOpacity="0.3" />
      </linearGradient>
      <linearGradient id="barGrad" x1="0%" y1="100%" x2="0%" y2="0%">
        <stop offset="0%" stopColor="white" stopOpacity="0.2" />
        <stop offset="100%" stopColor="white" stopOpacity="0.6" />
      </linearGradient>
      <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur in="SourceAlpha" stdDeviation="4.5" />
        <feMerge>
          <feMergeNode in="offsetblur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>

    {/* Background grid (soft tech feel) – scaled */}
    <g opacity="0.08">
      {Array.from({ length: 18 }).map((_, i) => (
        <line key={`v-${i}`} x1={i * 34} y1="0" x2={i * 34} y2="480" stroke="white" strokeWidth="1.5" />
      ))}
      {Array.from({ length: 15 }).map((_, i) => (
        <line key={`h-${i}`} x1="0" y1={i * 34} x2="600" y2={i * 34} stroke="white" strokeWidth="1.5" />
      ))}
    </g>

    {/* QR Code style block (top-left) – scaled */}
    <g transform="translate(24, 24)">
      <rect width="108" height="108" rx="18" fill="white" fillOpacity="0.15" stroke="white" strokeOpacity="0.3" strokeWidth="2" />
      <rect x="12" y="12" width="30" height="30" rx="6" fill="white" fillOpacity="0.8" />
      <rect x="66" y="12" width="30" height="30" rx="6" fill="white" fillOpacity="0.8" />
      <rect x="12" y="66" width="30" height="30" rx="6" fill="white" fillOpacity="0.8" />
      <rect x="54" y="54" width="42" height="42" rx="6" fill="white" fillOpacity="0.5" />
      <rect x="72" y="72" width="12" height="12" rx="3" fill="white" fillOpacity="0.9" />
      <rect x="36" y="42" width="9" height="9" fill="white" fillOpacity="0.7" />
      <rect x="48" y="42" width="9" height="9" fill="white" fillOpacity="0.4" />
      <rect x="42" y="30" width="9" height="9" fill="white" fillOpacity="0.6" />
    </g>

    {/* Points badge (top-right) – scaled */}
    <g transform="translate(426, 30)">
      <rect width="144" height="60" rx="30" fill="white" fillOpacity="0.2" stroke="white" strokeOpacity="0.4" strokeWidth="1.5" />
      <circle cx="42" cy="30" r="18" fill="white" fillOpacity="0.9" />
      <path d="M42 21 L45 27 L51 27 L46 31 L48 37 L42 33 L36 37 L38 31 L33 27 L39 27 Z" fill="currentColor" className="text-primary-600" />
      <text x="69" y="37" fill="white" fontSize="21" fontWeight="700" fontFamily="system-ui, sans-serif">1,280</text>
      <text x="117" y="37" fill="white" fillOpacity="0.6" fontSize="15" fontFamily="system-ui">poena</text>
    </g>

    {/* Bar chart (middle-left) – scaled */}
    <g transform="translate(24, 180)">
      <rect width="210" height="132" rx="18" fill="white" fillOpacity="0.08" stroke="white" strokeOpacity="0.2" strokeWidth="1.5" />
      <text x="18" y="30" fill="white" fillOpacity="0.5" fontSize="12" fontFamily="system-ui">PRISUSTVO (nedelje)</text>
      {[32, 48, 42, 58, 62, 70, 68].map((height, i) => (
        <g key={i}>
          <rect
            x={i * 27 + 18}
            y={108 - height}
            width="15"
            height={height}
            rx="4.5"
            fill="url(#barGrad)"
          />
          <text x={i * 27 + 18} y="120" fill="white" fillOpacity="0.6" fontSize="10.5" fontFamily="system-ui" textAnchor="middle">
            {["P", "U", "S", "Č", "P", "S", "N"][i]}
          </text>
        </g>
      ))}
    </g>

    {/* Donut / Pie chart (middle-right) – scaled */}
    <g transform="translate(360, 162)">
      <circle cx="90" cy="90" r="72" fill="white" fillOpacity="0.08" stroke="white" strokeOpacity="0.2" strokeWidth="2.25" />
      <circle cx="90" cy="90" r="57" fill="none" stroke="white" strokeWidth="24" strokeOpacity="0.15" strokeDasharray="358 358" strokeDashoffset="0" />
      <circle cx="90" cy="90" r="57" fill="none" stroke="white" strokeWidth="24" strokeOpacity="0.6" strokeDasharray="358 358" strokeDashoffset="97" />
      <circle cx="90" cy="90" r="57" fill="none" stroke="white" strokeWidth="24" strokeOpacity="0.4" strokeDasharray="358 358" strokeDashoffset="210" />
      <circle cx="90" cy="90" r="39" fill="white" fillOpacity="0.1" />
      <text x="90" y="84" fill="white" fontSize="24" fontWeight="700" textAnchor="middle" fontFamily="system-ui">72%</text>
      <text x="90" y="102" fill="white" fillOpacity="0.6" fontSize="10.5" textAnchor="middle" fontFamily="system-ui">realizovano</text>
    </g>

    {/* Checkmark list (bottom-left) – scaled */}
    <g transform="translate(30, 354)">
      <rect width="240" height="102" rx="18" fill="white" fillOpacity="0.08" stroke="white" strokeOpacity="0.2" strokeWidth="1.5" />
      <text x="18" y="30" fill="white" fillOpacity="0.5" fontSize="12" fontFamily="system-ui">AKTIVNOSTI</text>
      {["Prisustvo", "Kviz 1", "Projekat", "Laboratorija"].map((label, i) => (
        <g key={i} transform={`translate(18, ${45 + i * 24})`}>
          <rect x="0" y="0" width="21" height="21" rx="4.5" fill="white" fillOpacity="0.2" />
          <path d="M4.5 10.5 L9 15 L16.5 6" stroke="white" strokeWidth="3" fill="none" strokeLinecap="round" />
          <text x="33" y="16.5" fill="white" fillOpacity="0.7" fontSize="13.5" fontFamily="system-ui">{label}</text>
        </g>
      ))}
    </g>

    {/* Calendar / date badge (bottom-right) – scaled */}
    <g transform="translate(426, 372)">
      <rect width="144" height="84" rx="18" fill="white" fillOpacity="0.15" stroke="white" strokeOpacity="0.3" strokeWidth="1.5" />
      <rect x="18" y="12" width="30" height="30" rx="6" fill="white" fillOpacity="0.3" />
      <text x="24" y="33" fill="white" fontSize="15" fontWeight="700" textAnchor="middle" fontFamily="system-ui">15</text>
      <text x="63" y="30" fill="white" fontSize="16.5" fontWeight="600" fontFamily="system-ui">Jan</text>
      <text x="63" y="51" fill="white" fillOpacity="0.5" fontSize="12" fontFamily="system-ui">Rok za prijavu</text>
      <circle cx="120" cy="60" r="12" fill="white" fillOpacity="0.2" />
      <path d="M117 57 L123 63 L129 54" stroke="white" strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>

    {/* Decorative floating plus / star accents – scaled */}
    <g opacity="0.4">
      <path d="M294 42 L294 54 M288 48 L300 48" stroke="white" strokeWidth="3" strokeLinecap="round" />
      <path d="M210 138 L210 150 M204 144 L216 144" stroke="white" strokeWidth="2.25" strokeLinecap="round" />
      <path d="M510 120 L510 132 M504 126 L516 126" stroke="white" strokeWidth="2.25" strokeLinecap="round" />
      <circle cx="540" cy="270" r="6" fill="white" fillOpacity="0.3" />
      <circle cx="72" cy="300" r="4.5" fill="white" fillOpacity="0.3" />
      <circle cx="570" cy="390" r="7.5" fill="white" fillOpacity="0.2" />
    </g>

    {/* Central QR code scanning visual (overlay) – scaled */}
    <g transform="translate(240, 210)" opacity="0.6">
      <rect x="0" y="0" width="120" height="120" rx="18" fill="none" stroke="white" strokeWidth="2.25" strokeDasharray="9 6" />
      <rect x="12" y="12" width="96" height="96" rx="12" fill="white" fillOpacity="0.1" />
      <path d="M30 30 L45 30 M30 30 L30 45 M90 30 L75 30 M90 30 L90 45 M30 90 L45 90 M30 90 L30 75 M90 90 L75 90 M90 90 L90 75" stroke="white" strokeWidth="3" strokeLinecap="round" />
    </g>
  </svg>
);