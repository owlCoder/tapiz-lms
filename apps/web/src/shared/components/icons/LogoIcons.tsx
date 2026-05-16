interface LogoMarkProps {
  size?: number;
  className?: string;
  bgClassName?: string;
  bgFill?: string;
  bgOpacity?: number;
}

// Brutalist square logo: bold squares with strong contrast
export const LogoMark = ({
  size = 28,
  className,
}: LogoMarkProps) => (
  <svg
    width={size}
    height={size}
    className={`${className} w-[${size}px] h-[${size}px]`}
    viewBox="0 0 32 32"
    fill="none"
  >
    <rect width="32" height="32" rx="8" fill="none" />
    <rect x="7" y="7" width="8" height="8" rx="2" fill="currentColor" className="fill-current opacity-80" />
    <rect x="17" y="7" width="8" height="8" rx="2" fill="currentColor" className="fill-current opacity-80" />
    <rect x="7" y="17" width="8" height="8" rx="2" fill="currentColor" className="fill-current opacity-80" />
    <rect x="17" y="17" width="8" height="8" rx="2" fill="currentColor" className="fill-current opacity-50" />
  </svg>
);