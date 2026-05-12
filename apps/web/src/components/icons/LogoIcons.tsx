interface LogoMarkProps {
  size?: number;
  className?: string;
  bgClassName?: string;
  bgFill?: string;
  bgOpacity?: number;
}

// Brutalist square logo: cyan block + dark T + lime hard-shadow offset
export const LogoMark = ({ size = 28, className }: LogoMarkProps) => {
  const s = size;
  const offset = Math.round(s * 0.12); // lime offset ~12% of size
  const innerSize = s - offset;
  return (
    <svg
      width={s}
      height={s}
      className={className}
      viewBox={`0 0 ${s} ${s}`}
      fill="none"
    >
      {/* Lime hard-shadow */}
      <rect x={offset} y={offset} width={innerSize} height={innerSize} fill="#d4ff3a" />
      {/* Cyan main block */}
      <rect x={0} y={0} width={innerSize} height={innerSize} fill="#5ee7ff" />
      {/* T — horizontal bar */}
      <rect
        x={Math.round(innerSize * 0.18)}
        y={Math.round(innerSize * 0.24)}
        width={Math.round(innerSize * 0.64)}
        height={Math.round(innerSize * 0.14)}
        fill="#06080c"
      />
      {/* T — vertical bar */}
      <rect
        x={Math.round(innerSize * 0.43)}
        y={Math.round(innerSize * 0.24)}
        width={Math.round(innerSize * 0.14)}
        height={Math.round(innerSize * 0.54)}
        fill="#06080c"
      />
    </svg>
  );
};
