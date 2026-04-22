import { IconProps, base } from "./BaseIcons";

export const Mail = ({ size = 16, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
  </svg>
);

export const LockIcon = ({ size = 16, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <rect x="3" y="11" width="18" height="11" rx="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

export const Eye = ({ size = 16, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

export const EyeOff = ({ size = 16, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-10-8-10-8a18.45 18.45 0 0 1 5.06-5.94" />
    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 10 8 10 8a18.5 18.5 0 0 1-2.16 3.19" />
    <line x1="1" y1="1" x2="23" y2="23" />
  </svg>
);

export const User = ({ size = 16, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

export const UserCheck = ({ size = 14, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <polyline points="16 11 18 13 22 9" />
  </svg>
);

export const Hash = ({ size = 16, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <line x1="4" y1="9" x2="20" y2="9" />
    <line x1="4" y1="15" x2="20" y2="15" />
    <line x1="10" y1="3" x2="8" y2="21" />
    <line x1="16" y1="3" x2="14" y2="21" />
  </svg>
);

export const LogOut = ({ size = 20, className, style }: IconProps) => (
  <svg
    {...base(null, size, style)}
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <line x1="15" y1="12" x2="5" y2="12" />
    <polyline points="9 8 5 12 9 16" />
    <path d="M19 4 h-4 v16 h4 Z" />
  </svg>
);

export const DecorativeIllustration = () => (
  <svg viewBox="0 0 340 280" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full max-w-xs opacity-90">
    {Array.from({ length: 5 }).map((_, row) =>
      Array.from({ length: 7 }).map((_, col) => {
        const x = col * 44 + 10;
        const y = row * 44 + 20;
        const filled = (row + col) % 3 !== 0;
        return (
          <rect
            key={`${row}-${col}`}
            x={x} y={y} width="34" height="34" rx="6"
            fill={filled ? "white" : "transparent"}
            fillOpacity={filled ? (0.15 + (row + col) * 0.02) : 0}
            stroke="white"
            strokeOpacity="0.2"
            strokeWidth="1"
          />
        );
      })
    )}
    {[0, 1, 2, 3, 4, 5, 6].map((col) => (
      <rect key={`hl-${col}`} x={col * 44 + 10} y={108} width="34" height="34" rx="6"
        fill="white" fillOpacity={col < 5 ? "0.35" : "0.1"} stroke="white" strokeOpacity="0.4" strokeWidth="1" />
    ))}
    {[0, 1, 2, 3, 4].map((col) => (
      <polyline key={`chk-${col}`}
        points={`${col * 44 + 20},127 ${col * 44 + 26},133 ${col * 44 + 36},121`}
        stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    ))}
    <rect x="220" y="180" width="110" height="64" rx="12" fill="white" fillOpacity="0.15" />
    <rect x="220" y="180" width="110" height="64" rx="12" stroke="white" strokeOpacity="0.3" strokeWidth="1" />
    <text x="232" y="200" fill="white" fillOpacity="0.6" fontSize="9" fontFamily="system-ui">Prosek prisustva</text>
    <text x="232" y="222" fill="white" fontSize="22" fontWeight="700" fontFamily="system-ui">87%</text>
    {[18, 28, 22, 32, 26, 30].map((h, i) => (
      <rect key={`bar-${i}`} x={i * 8 + 234} y={255 - h} width="5" height={h} rx="2"
        fill="white" fillOpacity={0.2 + i * 0.06} />
    ))}
  </svg>
);
