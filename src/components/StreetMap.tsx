// Faint street map behind the home hero: a main road, small soi lanes and a canal,
// like the neighbourhood around a campus. Decoration only.
export function StreetMap() {
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full opacity-60 md:opacity-100" preserveAspectRatio="xMidYMid slice" viewBox="0 0 1440 640">
      <g fill="none" strokeLinecap="round">
        {/* canal */}
        <path d="M-20 520 C 260 470, 420 560, 700 500 S 1160 420, 1460 470" stroke="#c7d2fe" strokeWidth="26" opacity="0.55" />
        <path d="M-20 520 C 260 470, 420 560, 700 500 S 1160 420, 1460 470" stroke="#eef2ff" strokeWidth="2" strokeDasharray="2 14" opacity="0.9" />
        {/* main road */}
        <path d="M-20 170 L 1460 120" stroke="#ffffff" strokeWidth="18" opacity="0.9" />
        <path d="M-20 170 L 1460 120" stroke="#c7d2fe" strokeWidth="2" strokeDasharray="18 16" opacity="0.8" />
        {/* soi lanes */}
        {[140, 330, 560, 790, 1010, 1250].map((x, i) => (
          <path key={x} d={`M${x} ${165 - i * 8} L ${x + (i % 2 ? 30 : -24)} 660`} stroke="#ffffff" strokeWidth="8" opacity="0.75" />
        ))}
        <path d="M330 330 L 560 315 M 790 300 L 1010 290 M 1010 380 L 1250 372" stroke="#ffffff" strokeWidth="6" opacity="0.7" />
      </g>
      {/* little building blocks */}
      <g fill="#e0e7ff" opacity="0.7">
        {[[190, 210], [250, 380], [420, 230], [640, 250], [870, 220], [1090, 210], [1160, 300], [700, 360], [400, 400]].map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="54" height="38" rx="6" />
        ))}
      </g>
    </svg>
  );
}
