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
