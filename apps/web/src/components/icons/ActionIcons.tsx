import { IconProps, base } from "./BaseIcons";

export const Edit = ({ size = 14, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

export const Trash = ({ size = 14, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14H6L5 6M10 11v6M14 11v6M9 6V4h6v2" />
  </svg>
);

export const Plus = ({ size = 16, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

export const Download = ({ size = 16, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

export const Refresh = ({ size = 15, className, spinning, style }: IconProps & { spinning?: boolean }) => (
  <svg {...base(null, size, style)} className={`${spinning ? "animate-spin" : ""} ${className ?? ""}`}>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);

export const UserPlus = ({ size = 14, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <line x1="19" y1="8" x2="19" y2="14" />
    <line x1="22" y1="11" x2="16" y2="11" />
  </svg>
);

export const UserMinus = ({ size = 14, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <line x1="22" y1="11" x2="16" y2="11" />
  </svg>
);

export const Check = ({ size = 16, className, style }: IconProps) => (
  <svg {...base(null, size, style)} strokeWidth={2} className={className}>
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

export const X = ({ size = 14, className, style }: IconProps) => (
  <svg {...base(null, size, style)} strokeWidth={2.5} className={className}>
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

export const Spinner = ({ size = 16, className, style }: IconProps) => (
  <svg {...base(null, size, style)} strokeWidth={2} className={`animate-spin ${className ?? ""}`}>
    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
  </svg>
);

export const Grid = ({ size = 14, className, style }: IconProps) => (
  <svg {...base(null, size, style)} strokeWidth={2} className={className}>
    <rect x="3" y="3" width="7" height="7" />
    <rect x="14" y="3" width="7" height="7" />
    <rect x="3" y="14" width="7" height="7" />
    <rect x="14" y="14" width="7" height="7" />
  </svg>
);

export const GitCompare = ({ size = 14, className, style }: IconProps) => (
  <svg {...base(null, size, style)} strokeWidth={2} className={className}>
    <path d="M18 21l4-4-4-4" />
    <path d="M6 21l-4-4 4-4" />
    <path d="M14 3l4 4-4 4" />
    <path d="M2 21V3a2 2 0 0 1 2-2h6" />
    <path d="M22 21V7a2 2 0 0 0-2-2h-6" />
  </svg>
);
export const History = ({ size = 14, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
    <path d="M12 7v5l4 2" />
  </svg>
);

export const RotateCcw = ({ size = 14, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);
