import React from "react";

/* ─── Geometric N mark ───────────────────────────────────────────────────────
   40×40 viewBox. Three white polygons form a precise N inside a violet→cyan
   gradient rounded square with a subtle top-gloss overlay.
   `id` must be unique per page when multiple SVG instances share the DOM.
*/
export function LogoMark({ size = 34, id = "a" }: { size?: number; id?: string }) {
  const g = `novo-g-${id}`;
  const s = `novo-s-${id}`;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%"   stopColor="#6C47FF"/>
          <stop offset="100%" stopColor="#22D3EE"/>
        </linearGradient>
        <linearGradient id={s} x1="0" y1="0" x2="0" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%"   stopColor="white" stopOpacity="0.18"/>
          <stop offset="55%"  stopColor="white" stopOpacity="0"/>
        </linearGradient>
      </defs>
      {/* Background */}
      <rect width="40" height="40" rx="10" fill={`url(#${g})`}/>
      {/* Gloss overlay */}
      <rect width="40" height="40" rx="10" fill={`url(#${s})`}/>
      {/* Geometric N — left bar, right bar, diagonal */}
      <polygon points="8,8 14,8 14,32 8,32"    fill="white"/>
      <polygon points="26,8 32,8 32,32 26,32"  fill="white"/>
      <polygon points="14,8 20,8 32,32 26,32"  fill="white"/>
    </svg>
  );
}

/* ─── Dot with gradient fill ─────────────────────────────────────────────── */
const dotStyle: React.CSSProperties = {
  background:              "linear-gradient(135deg,#a78fff,#22D3EE)",
  WebkitBackgroundClip:    "text",
  WebkitTextFillColor:     "transparent",
  backgroundClip:          "text",
  display:                 "inline",
};

/* ─── Full wordmark ──────────────────────────────────────────────────────── */
export function Logo({
  size          = 34,
  wordmarkSize  = 18,
  gap           = 9,
  id            = "a",
}: {
  size?:         number;
  wordmarkSize?: number;
  gap?:          number;
  id?:           string;
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap }}>
      <LogoMark size={size} id={id}/>
      <span style={{ fontSize: wordmarkSize, fontWeight: 800, letterSpacing: "-0.5px", color: "#fff", lineHeight: 1 }}>
        Novo<span style={dotStyle}>.</span>
      </span>
    </div>
  );
}
