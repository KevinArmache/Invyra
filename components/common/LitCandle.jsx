/**
 * Une bougie s'allume à la fenêtre : quelqu'un vient. Décorative, à côté d'un
 * texte qui le dit. On n'en éteint jamais une pour dire « absent ».
 */
export default function LitCandle({ className = "w-14" }) {
  return (
    <svg
      viewBox="0 0 56 76"
      aria-hidden="true"
      className={`block h-auto shrink-0 overflow-hidden rounded-t-full rounded-b-sm bg-[#0a1512] ${className}`}
    >
      <defs>
        <radialGradient id="candle-glow">
          <stop offset="0" stopColor="#ffc46b" stopOpacity="0.55" />
          <stop offset="0.45" stopColor="#ffc46b" stopOpacity="0.16" />
          <stop offset="1" stopColor="#ffc46b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="candle-flame" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffb14a" />
          <stop offset="0.55" stopColor="#ffdfa3" />
          <stop offset="1" stopColor="#fff6dc" />
        </linearGradient>
        <linearGradient id="candle-wax" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe9bd" />
          <stop offset="0.5" stopColor="#d9cdb0" />
          <stop offset="1" stopColor="#8d8468" />
        </linearGradient>
      </defs>
      <path d="M22 46h12v30H22z" fill="url(#candle-wax)" />
      <path d="M28 46v-4" stroke="#3a2a18" strokeWidth="1.4" />
      <g className="animate-light-up" style={{ "--i": 45 }}>
        <circle cx="28" cy="34" r="30" fill="url(#candle-glow)" />
        <path
          d="M28 17c3.4 6.2 6.4 10.6 6.4 16.2 0 5-2.7 8.8-6.4 8.8s-6.4-3.8-6.4-8.8C21.6 27.6 24.6 23.2 28 17Z"
          fill="url(#candle-flame)"
        />
      </g>
    </svg>
  );
}
