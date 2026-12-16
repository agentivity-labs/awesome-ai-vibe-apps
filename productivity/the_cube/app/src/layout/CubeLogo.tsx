export function CubeLogo({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <defs>
        <linearGradient id="gTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFD37A" />
          <stop offset="1" stopColor="#FFB020" />
        </linearGradient>
        <linearGradient id="gLeft" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FF3D81" />
          <stop offset="1" stopColor="#C21E5C" />
        </linearGradient>
        <linearGradient id="gRight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FF6FA0" />
          <stop offset="1" stopColor="#FF3D81" />
        </linearGradient>
      </defs>
      <polygon points="50,2 95,25 50,48 5,25" fill="url(#gTop)" />
      <polygon points="5,25 50,48 50,98 5,75" fill="url(#gLeft)" />
      <polygon points="95,25 50,48 50,98 95,75" fill="url(#gRight)" />
    </svg>
  );
}
