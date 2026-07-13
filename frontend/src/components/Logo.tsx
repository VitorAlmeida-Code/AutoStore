// Emblema da AutoStore: badge grafite metalico com um "A" que sugere estrada/velocidade
// e uma barra vermelha de assinatura. Usado no header e como base do favicon.
export default function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="AutoStore"
    >
      <defs>
        <linearGradient id="as-badge" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#24262f" />
          <stop offset="1" stopColor="#0c0d11" />
        </linearGradient>
        <linearGradient id="as-red" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff3546" />
          <stop offset="1" stopColor="#d40f1f" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="46" height="46" rx="13" fill="url(#as-badge)" />
      <rect
        x="1" y="1" width="46" height="46" rx="13"
        fill="none" stroke="#ffffff" strokeOpacity="0.12" strokeWidth="1"
      />
      {/* brilho superior sutil */}
      <rect x="4" y="3" width="40" height="18" rx="10" fill="#ffffff" fillOpacity="0.05" />
      {/* "A" / estrada convergindo */}
      <path
        d="M13.5 35.5 L24 12.5 L34.5 35.5"
        fill="none" stroke="#f4f5f7" strokeWidth="4.4"
        strokeLinejoin="round" strokeLinecap="round"
      />
      {/* barra vermelha de assinatura */}
      <path
        d="M18.5 28.5 L29.5 28.5"
        stroke="url(#as-red)" strokeWidth="4.4" strokeLinecap="round"
      />
    </svg>
  );
}
