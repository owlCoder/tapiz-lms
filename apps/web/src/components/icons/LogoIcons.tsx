interface LogoMarkProps {
  size?: number;
  className?: string;
  bgClassName?: string;  // Tailwind classes for the background rect (use fill-*)
  bgFill?: string;       // fallback for plain colors
  bgOpacity?: number;
}

export const LogoMark = ({
  size = 28,
  className
}: LogoMarkProps) => (
  <svg width={size} height={size} className={className} viewBox="0 0 32 32" fill="none">
    <rect width="32" height="32" rx="8" fill="#185FA5" />
    <rect x="7" y="7" width="8" height="8" rx="2" fill="white" opacity="0.9" />
    <rect x="17" y="7" width="8" height="8" rx="2" fill="white" opacity="0.5" />
    <rect x="7" y="17" width="8" height="8" rx="2" fill="white" opacity="0.5" />
    <rect x="17" y="17" width="8" height="8" rx="2" fill="#85B7EB" />
  </svg>
);