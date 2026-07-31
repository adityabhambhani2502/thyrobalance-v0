export default function Logo({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="logoBgGlow" cx="50%" cy="40%" r="70%">
          <stop offset="0%" stopColor="#3b1f6e" />
          <stop offset="60%" stopColor="#241344" />
          <stop offset="100%" stopColor="#150a29" />
        </radialGradient>
        <linearGradient id="logoRxGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#c4b5fd" />
          <stop offset="100%" stopColor="#7c3aed" />
        </linearGradient>
        <radialGradient id="logoDotGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#5eead4" />
          <stop offset="100%" stopColor="#2dd4bf" />
        </radialGradient>
        <filter id="logoSoftShadow" x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx="0" dy="0" stdDeviation="6" floodColor="#7c3aed" floodOpacity="0.4" />
        </filter>
      </defs>
      <circle cx="200" cy="200" r="200" fill="url(#logoBgGlow)" />
      <circle cx="200" cy="200" r="150" fill="none" stroke="#c4b5fd" strokeOpacity="0.5" strokeWidth="3" />
      <g filter="url(#logoSoftShadow)" fill="none" stroke="url(#logoRxGradient)" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round">
        <path d="M165 300 L165 110" />
        <path d="M165 110 C 215 110, 238 128, 238 155 C 238 182, 215 198, 165 198" />
        <path d="M165 198 L232 270" />
        <path d="M180 233 L238 213" />
      </g>
      <circle cx="206" cy="223" r="12" fill="url(#logoDotGlow)" />
      <circle cx="206" cy="223" r="19" fill="none" stroke="#2dd4bf" strokeOpacity="0.4" strokeWidth="2" />
    </svg>
  );
}
