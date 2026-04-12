import type React from "react";
// ─── Centralized icon library ─────────────────────────────────────────────────
// All icons are pure SVG components with consistent sizing props.
// Usage: <Icon.Edit /> or <Icon.Edit size={18} />

interface IconProps { size?: number; className?: string; style?: React.CSSProperties; }

const base = (_d: unknown, size: number, style?: React.CSSProperties) => ({
  width: size, height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  style,
});

// ─── Navigation / Layout ─────────────────────────────────────────────────────

export const Clipboard = ({ size = 18, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <rect x="8" y="2" width="8" height="4" rx="1" />
    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
    <path d="M12 11h4M12 16h4M8 11h.01M8 16h.01" />
  </svg>
);

export const Home = ({ size = 18, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
);

export const Scan = ({ size = 18, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
    <line x1="7" y1="12" x2="17" y2="12" />
  </svg>
);

export const Users = ({ size = 18, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

export const Book = ({ size = 18, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
  </svg>
);

export const Calendar = ({ size = 18, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <path d="M16 2v4M8 2v4M3 10h18" />
  </svg>
);

export const CheckSquare = ({ size = 18, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <polyline points="9 11 12 14 22 4" />
    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
  </svg>
);

export const BarChart = ({ size = 18, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <line x1="18" y1="20" x2="18" y2="10" />
    <line x1="12" y1="20" x2="12" y2="4" />
    <line x1="6" y1="20" x2="6" y2="14" />
    <line x1="2" y1="20" x2="22" y2="20" />
  </svg>
);

export const Table = ({ size = 18, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M3 9h18M9 21V9" />
  </svg>
);

export const Report = ({ size = 18, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
    <polyline points="10 9 9 9 8 9" />
  </svg>
);

export const QrCode = ({ size = 18, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <rect x="3" y="3" width="7" height="7" />
    <rect x="14" y="3" width="7" height="7" />
    <rect x="3" y="14" width="7" height="7" />
    <path d="M14 14h3v3h-3zM17 17h3v3h-3zM14 17h3" />
  </svg>
);

// ─── Actions ──────────────────────────────────────────────────────────────────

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

// ─── Auth & Account ───────────────────────────────────────────────────────────

export const Mail = ({ size = 16, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
  </svg>
);

export const Lock = ({ size = 16, className, style }: IconProps) => (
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

export const Hash = ({ size = 16, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <line x1="4" y1="9" x2="20" y2="9" /><line x1="4" y1="15" x2="20" y2="15" />
    <line x1="10" y1="3" x2="8" y2="21" /><line x1="16" y1="3" x2="14" y2="21" />
  </svg>
);

export const LogOut = ({ size = 16, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" y1="12" x2="9" y2="12" />
  </svg>
);

// ─── UI / Feedback ────────────────────────────────────────────────────────────

export const Alert = ({ size = 15, className, style }: IconProps) => (
  <svg {...base(null, size, style)} strokeWidth={2} className={className}>
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

export const Info = ({ size = 15, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="16" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12.01" y2="8" />
  </svg>
);

export const CheckCircle = ({ size = 18, className, style }: IconProps) => (
  <svg {...base(null, size, style)} strokeWidth={2} className={className}>
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
    <polyline points="22 4 12 14.01 9 11.01" />
  </svg>
);

export const Ban = ({ size = 15, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <circle cx="12" cy="12" r="10" />
    <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
  </svg>
);

export const ArrowRight = ({ size = 16, className, style }: IconProps) => (
  <svg {...base(null, size, style)} strokeWidth={2} className={className}>
    <path d="M5 12h14M12 5l7 7-7 7" />
  </svg>
);

export const ArrowLeft = ({ size = 16, className, style }: IconProps) => (
  <svg {...base(null, size, style)} strokeWidth={2} className={className}>
    <path d="M19 12H5M12 19l-7-7 7-7" />
  </svg>
);

export const ChevronLeft = ({ size = 16, className, style }: IconProps) => (
  <svg {...base(null, size, style)} strokeWidth={2} className={className}>
    <polyline points="15 18 9 12 15 6" />
  </svg>
);

export const ChevronRight = ({ size = 16, className, style }: IconProps) => (
  <svg {...base(null, size, style)} strokeWidth={2} className={className}>
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

export const ChevronDown = ({ size = 15, className, style }: IconProps) => (
  <svg {...base(null, size, style)} strokeWidth={2} className={className}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);

// ─── Settings ────────────────────────────────────────────────────────────────

export const Gear = ({ size = 16, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
);

export const Sun = ({ size = 15, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <circle cx="12" cy="12" r="5" />
    <line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
    <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
  </svg>
);

export const Moon = ({ size = 15, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </svg>
);

export const Brush = ({ size = 15, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <path d="M9.06 11.9l8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08" />
    <path d="M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1 1 2.65 2.02 5 2.02 3.14 0 5-1.86 5-5.02 0-1.66-1.35-3.04-3-3.04z" />
  </svg>
);

export const Clock = ({ size = 13, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);

// ─── Logo ─────────────────────────────────────────────────────────────────────

export const LogoMark = ({ size = 28 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
    <rect width="32" height="32" rx="8" fill="white" fillOpacity="0.15" />
    <rect x="9" y="7" width="14" height="3" rx="1.5" fill="white" />
    <rect x="7" y="7" width="18" height="20" rx="2" stroke="white" strokeWidth="1.5" fill="none" />
    <line x1="11" y1="15" x2="21" y2="15" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="11" y1="19" x2="17" y2="19" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="11" cy="15" r="1" fill="white" />
    <circle cx="11" cy="19" r="1" fill="white" />
  </svg>
);

export const Repeat = ({ size = 14, className, style }: IconProps) => (
  <svg {...base(null, size, style)} strokeWidth={2} className={className}>
    <polyline points="17 1 21 5 17 9" />
    <path d="M3 11V9a4 4 0 0 1 4-4h14" />
    <polyline points="7 23 3 19 7 15" />
    <path d="M21 13v2a4 4 0 0 1-4 4H3" />
  </svg>
);

export const FileText = ({ size = 14, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
    <polyline points="10 9 9 9 8 9" />
  </svg>
);
export const Search = ({ size = 15, className, style }: IconProps) => (
  <svg {...base(null, size, style)} strokeWidth={2} className={className}>
    <circle cx="11" cy="11" r="8" />
    <path d="M21 21l-4.35-4.35" />
  </svg>
);
export const Bell = ({ size = 18, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
);
export const Shield = ({ size = 16, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </svg>
);
export const FormIcon = ({ size = 18, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M8 7h8M8 11h8M8 15h5" />
  </svg>
);
export const Link2 = ({ size = 16, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
  </svg>
);
export const Copy = ({ size = 16, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <rect x="9" y="9" width="13" height="13" rx="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);
export const GripVertical = ({ size = 16, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <circle cx="9" cy="5" r="1" fill="currentColor" stroke="none" />
    <circle cx="9" cy="12" r="1" fill="currentColor" stroke="none" />
    <circle cx="9" cy="19" r="1" fill="currentColor" stroke="none" />
    <circle cx="15" cy="5" r="1" fill="currentColor" stroke="none" />
    <circle cx="15" cy="12" r="1" fill="currentColor" stroke="none" />
    <circle cx="15" cy="19" r="1" fill="currentColor" stroke="none" />
  </svg>
);
export const ChevronUp = ({ size = 15, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <polyline points="18 15 12 9 6 15" />
  </svg>
);

export const UserCheck = ({ size = 14, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <polyline points="16 11 18 13 22 9" />
  </svg>
);

export const CalendarWeek = ({ size = 14, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <path d="M16 2v4M8 2v4M3 10h18" />
    <path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01" />
  </svg>
);

export const CalendarMonth = ({ size = 14, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <path d="M16 2v4M8 2v4M3 10h18" />
    <rect x="7" y="14" width="4" height="4" rx="0.5" />
    <rect x="13" y="14" width="4" height="4" rx="0.5" />
    <rect x="7" y="18" width="4" height="2" rx="0.5" />
    <rect x="13" y="18" width="4" height="2" rx="0.5" />
  </svg>
);

// ─── Column type icons ───────────────────────────────────────────────────────
// ─── Column type icons ───────────────────────────────────────────────────────

export const NumberIcon = ({ size = 14, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <text x="4" y="18" fontSize="18" fontWeight="bold" fill="currentColor" stroke="none">12</text>
  </svg>
);

export const TextIcon = ({ size = 14, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <text x="6" y="18" fontSize="20" fontWeight="bold" fill="currentColor" stroke="none">T</text>
  </svg>
);

export const FormulaIcon = ({ size = 14, className, style }: IconProps) => (
  <svg {...base(null, size, style)} className={className}>
    <text x="3" y="16" fontSize="20" fontWeight="bold" fill="currentColor" stroke="none">ƒ</text>
    <text x="12" y="16" fontSize="16" fill="currentColor" stroke="none">x</text>
  </svg>
);