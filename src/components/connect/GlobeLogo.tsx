export function GlobeLogo({ size = 56 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="shrink-0 drop-shadow-[0_6px_14px_rgba(12,188,180,0.35)]"
    >
      <defs>
        <radialGradient id="c24-globe-bg" cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#6EF3FF" />
          <stop offset="48%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#06399C" />
        </radialGradient>
        <linearGradient id="c24-land" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="100%" stopColor="#16A34A" />
        </linearGradient>
        <clipPath id="c24-clip">
          <circle cx="32" cy="32" r="28" />
        </clipPath>
      </defs>
      <circle cx="32" cy="32" r="28" fill="url(#c24-globe-bg)" />
      <g clipPath="url(#c24-clip)" opacity="0.88">
        <path
          d="M12 18C18 14 27 12 31 18C34 22 25 27 21 31C16 36 18 44 10 47L4 38L12 18Z"
          fill="url(#c24-land)"
        />
        <path
          d="M39 10C48 11 58 17 58 26C52 28 45 25 43 32C41 37 52 38 50 48C44 54 35 56 31 50C28 45 36 39 36 31C36 23 32 16 39 10Z"
          fill="url(#c24-land)"
        />
        <ellipse cx="22" cy="18" rx="14" ry="7" fill="#FFFFFF" opacity="0.22" />
      </g>
      <circle cx="32" cy="32" r="28" stroke="#99F6E4" strokeOpacity="0.45" strokeWidth="1.5" />
      <text
        x="32"
        y="40.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="24"
        fontWeight="800"
        fontFamily="Plus Jakarta Sans, sans-serif"
        letterSpacing="-1"
        style={{ filter: 'drop-shadow(0 2px 4px rgba(3, 24, 72, 0.55))' }}
      >
        24
      </text>
    </svg>
  );
}
