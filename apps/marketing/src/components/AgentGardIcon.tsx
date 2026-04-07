const COLORS = {
  orange: "#F6821F",
  green: "#16A34A",
  red: "#DC2626",
};

export function AgentGardIcon({ color = "orange", size = 32 }: { color?: "orange" | "green" | "red"; size?: number }) {
  const c = COLORS[color];
  const isRed = color === "red";
  const h = Math.round(size * (38 / 32));

  return (
    <svg width={size} height={h} viewBox="0 0 32 38" xmlns="http://www.w3.org/2000/svg">
      <line x1="16" y1="2" x2="16" y2="0" stroke={c} strokeWidth="2" strokeLinecap="round"/>
      <rect x="4" y="2" width="24" height="15" rx="5" fill={c}/>
      <rect x="7" y="6" width="7" height="4.5" rx="2" fill="#ffffff"/>
      <rect x="18" y="6" width="7" height="4.5" rx="2" fill="#ffffff"/>
      <path d="M16 37 C16 37 2 29 2 21 L2 15 L16 11 L30 15 L30 21 C30 29 16 37 16 37 Z" fill={c}/>
      {isRed ? (
        <>
          <path d="M10 17 L22 29" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round"/>
          <path d="M22 17 L10 29" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round"/>
        </>
      ) : (
        <path d="M8 22 L13 27 L24 16" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
      )}
    </svg>
  );
}
