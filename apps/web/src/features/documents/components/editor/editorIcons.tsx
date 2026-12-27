import type { ReactNode } from "react";

type IconProps = { size?: number };

function svg(size: number, children: ReactNode) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

export const ScissorsIcon = ({ size = 15 }: IconProps) => svg(size, <><circle cx="6" cy="6" r="2.4" /><circle cx="6" cy="18" r="2.4" /><path d="M20 4 8.1 16M14.5 14.5 20 20M8 7.7l6 6.3" /></>);
export const ListBulletIcon = ({ size = 15 }: IconProps) => svg(size, <><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1" fill="currentColor" stroke="none" /><circle cx="4.5" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="4.5" cy="18" r="1" fill="currentColor" stroke="none" /></>);
export const ListOrderedIcon = ({ size = 15 }: IconProps) => svg(size, <><path d="M10 6h10M10 12h10M10 18h10M4 4.5 5 4v3.5M3.5 7.5h1.8" /><path d="M3.5 14.5c0-.8.6-1.2 1.2-1.2s1.1.4 1.1 1.1c0 1.1-2.3 1.4-2.3 2.9h2.4" strokeWidth="1.4" /></>);
export const AlignLeftIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M4 6h16M4 10h10M4 14h16M4 18h10" />);
export const AlignCenterIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M4 6h16M7 10h10M4 14h16M7 18h10" />);
export const AlignRightIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M4 6h16M10 10h10M4 14h16M10 18h10" />);
export const AlignJustifyIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M4 6h16M4 10h16M4 14h16M4 18h16" />);
export const IndentIncIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M11 6h9M11 12h9M11 18h9M4 9l3 3-3 3" />);
export const IndentDecIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M11 6h9M11 12h9M11 18h9M7 9l-3 3 3 3" />);
export const TableIcon = ({ size = 15 }: IconProps) => svg(size, <><rect x="4" y="5" width="16" height="14" rx="1" /><path d="M4 10h16M4 14.5h16M10 5v14M15 5v14" /></>);
export const LinkIcon = ({ size = 15 }: IconProps) => svg(size, <><path d="M10.5 13.5a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-1.5 1.5" /><path d="M13.5 10.5a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l1.5-1.5" /></>);
export const PageBreakIcon = ({ size = 15 }: IconProps) => svg(size, <path d="M4 12h16M4 7h6M4 17h6M14 7h6M14 17h6" strokeDasharray="2 2" />);
