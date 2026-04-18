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
