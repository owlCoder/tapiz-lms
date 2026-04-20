interface LogoMarkProps {
  size?: number;
  className?: string;
  bgClassName?: string;  // Tailwind classes for the background rect (use fill-*)
  bgFill?: string;       // fallback for plain colors
  bgOpacity?: number;
}

export const LogoMark = ({ 
  size = 28, 
  className, 
  bgClassName,
  bgFill = "white", 
  bgOpacity = 0.15 
}: LogoMarkProps) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    className={className}
  >
    <rect 
      width="32" 
      height="32" 
      rx="8" 
      className={bgClassName}
      fill={bgClassName ? undefined : bgFill}
      fillOpacity={bgClassName ? undefined : bgOpacity}
    />
    {/* QR corner markers */}
    <rect x="7" y="7" width="7" height="7" rx="1.5" stroke="white" strokeWidth="1.5" fill="none" />
    <rect x="9.5" y="9.5" width="2" height="2" rx="0.5" fill="white" />
    <rect x="18" y="7" width="7" height="7" rx="1.5" stroke="white" strokeWidth="1.5" fill="none" />
    <rect x="20.5" y="9.5" width="2" height="2" rx="0.5" fill="white" />
    <rect x="7" y="18" width="7" height="7" rx="1.5" stroke="white" strokeWidth="1.5" fill="none" />
    <rect x="9.5" y="20.5" width="2" height="2" rx="0.5" fill="white" />
    {/* Bottom-right: tap/check mark */}
    <polyline points="19,21 21,23 25,18" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </svg>
);