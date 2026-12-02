import React from "react";

const SNOWFLAKES = [
  { kind: "flake", left: "5%", size: 18, duration: "24s", delay: "0s", color: "#93c5fd" },
  { kind: "dot", left: "11%", size: 8, duration: "19s", delay: "3s", color: "#fda4af" },
  { kind: "flake", left: "19%", size: 15, duration: "27s", delay: "6s", color: "#7dd3fc" },
  { kind: "dot", left: "28%", size: 7, duration: "20s", delay: "1s", color: "#cbd5e1" },
  { kind: "holly", left: "37%", size: 17, duration: "28s", delay: "8s", color: "#166534" },
  { kind: "flake", left: "48%", size: 20, duration: "25s", delay: "4s", color: "#93c5fd" },
  { kind: "dot", left: "58%", size: 8, duration: "21s", delay: "9s", color: "#bae6fd" },
  { kind: "flake", left: "68%", size: 16, duration: "26s", delay: "2s", color: "#7dd3fc" },
  { kind: "dot", left: "77%", size: 7, duration: "18s", delay: "7s", color: "#fda4af" },
  { kind: "flake", left: "86%", size: 19, duration: "25s", delay: "5s", color: "#93c5fd" },
  { kind: "dot", left: "94%", size: 8, duration: "22s", delay: "11s", color: "#bae6fd" },
] as const;

const STRING_BULBS = [
  { cx: 45, cy: 13, color: "#be123c", glow: "rgba(190, 18, 60, 0.45)", delay: "0s" },
  { cx: 115, cy: 20, color: "#eab308", glow: "rgba(234, 179, 8, 0.5)", delay: "0.7s" },
  { cx: 185, cy: 19, color: "#16a34a", glow: "rgba(22, 163, 74, 0.42)", delay: "1.4s" },
  { cx: 255, cy: 12, color: "#fb7185", glow: "rgba(251, 113, 133, 0.45)", delay: "0.4s" },
  { cx: 335, cy: 15, color: "#38bdf8", glow: "rgba(56, 189, 248, 0.45)", delay: "1.1s" },
  { cx: 410, cy: 20, color: "#eab308", glow: "rgba(234, 179, 8, 0.5)", delay: "1.8s" },
  { cx: 485, cy: 18, color: "#be123c", glow: "rgba(190, 18, 60, 0.45)", delay: "0.3s" },
  { cx: 555, cy: 11, color: "#16a34a", glow: "rgba(22, 163, 74, 0.42)", delay: "1.0s" },
  { cx: 635, cy: 16, color: "#fb7185", glow: "rgba(251, 113, 133, 0.45)", delay: "1.6s" },
  { cx: 710, cy: 20, color: "#eab308", glow: "rgba(234, 179, 8, 0.5)", delay: "0.6s" },
  { cx: 785, cy: 17, color: "#38bdf8", glow: "rgba(56, 189, 248, 0.45)", delay: "1.3s" },
  { cx: 855, cy: 11, color: "#be123c", glow: "rgba(190, 18, 60, 0.45)", delay: "0.2s" },
  { cx: 935, cy: 16, color: "#16a34a", glow: "rgba(22, 163, 74, 0.42)", delay: "0.9s" },
  { cx: 1010, cy: 20, color: "#eab308", glow: "rgba(234, 179, 8, 0.5)", delay: "1.5s" },
  { cx: 1085, cy: 17, color: "#fb7185", glow: "rgba(251, 113, 133, 0.45)", delay: "0.5s" },
  { cx: 1155, cy: 11, color: "#38bdf8", glow: "rgba(56, 189, 248, 0.45)", delay: "1.2s" },
  { cx: 1235, cy: 16, color: "#be123c", glow: "rgba(190, 18, 60, 0.45)", delay: "0.8s" },
  { cx: 1310, cy: 20, color: "#eab308", glow: "rgba(234, 179, 8, 0.5)", delay: "1.7s" },
  { cx: 1385, cy: 14, color: "#16a34a", glow: "rgba(22, 163, 74, 0.42)", delay: "0.35s" },
] as const;

export default function WinterWonderland() {
  return (
    <>
      {/* Scalloped holiday string lights pinned to the top of the page (scrolls away when scrolling down) */}
      <div
        aria-hidden="true"
        className="holiday-string-lights absolute top-0 left-0 right-0 pointer-events-none z-20 select-none overflow-hidden"
      >
        <svg
          width="100%"
          height="38"
          viewBox="0 0 1440 38"
          preserveAspectRatio="none"
          fill="none"
          style={{ display: "block" }}
        >
          {/* Gentle scalloped wire */}
          <path
            d="M0 4 Q 140 28 288 6 Q 432 28 576 6 Q 720 28 864 6 Q 1008 28 1152 6 Q 1296 28 1440 4"
            stroke="#3f4f44"
            strokeWidth="1.6"
            strokeLinecap="round"
            fill="none"
          />
          {STRING_BULBS.map((bulb, idx) => (
            <g
              key={idx}
              className="holiday-bulb-group"
              style={{ animationDelay: bulb.delay }}
            >
              {/* Soft outer warm glow */}
              <circle cx={bulb.cx} cy={bulb.cy + 8} r="9" fill={bulb.glow} />
              {/* Socket cap */}
              <rect
                x={bulb.cx - 2.2}
                y={bulb.cy - 2}
                width="4.4"
                height="4"
                rx="1"
                fill="#3f2e2b"
              />
              {/* Teardrop glass bulb */}
              <ellipse
                cx={bulb.cx}
                cy={bulb.cy + 7}
                rx="4.2"
                ry="5.8"
                fill={bulb.color}
              />
              {/* Tiny inner specular highlight */}
              <ellipse
                cx={bulb.cx - 1.2}
                cy={bulb.cy + 5.2}
                rx="1.1"
                ry="1.8"
                fill="#ffffff"
                opacity="0.7"
              />
            </g>
          ))}
        </svg>
      </div>

      {/* Gentle snowfall & subtle bottom winter vignette */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none"
      >
        {SNOWFLAKES.map((item, idx) => (
          <span
            key={idx}
            className="winter-flake"
            style={{
              left: item.left,
              animationDuration: item.duration,
              animationDelay: item.delay,
            }}
          >
            {item.kind === "dot" ? (
              <svg width={item.size} height={item.size} viewBox="0 0 12 12">
                <circle cx="6" cy="6" r="5" fill={item.color} />
              </svg>
            ) : item.kind === "holly" ? (
              <svg width={item.size} height={item.size} viewBox="0 0 24 24" fill="none">
                <path d="M12 13C8.5 10.5 5 11.2 4 14.5C7 15.5 9.5 14.8 12 13Z" fill="#15803d" />
                <path d="M12 13C15.5 10.5 19 11.2 20 14.5C17 15.5 14.5 14.8 12 13Z" fill="#166534" />
                <circle cx="10.8" cy="14" r="1.9" fill="#be123c" />
                <circle cx="13.4" cy="14" r="1.9" fill="#e11d48" />
              </svg>
            ) : (
              <svg
                width={item.size}
                height={item.size}
                viewBox="0 0 24 24"
                fill="none"
                stroke={item.color}
                strokeWidth="1.75"
                strokeLinecap="round"
              >
                <line x1="12" y1="2" x2="12" y2="22" />
                <line x1="3.34" y1="7" x2="20.66" y2="17" />
                <line x1="20.66" y1="7" x2="3.34" y2="17" />
                <path d="M9.5 4.5L12 7L14.5 4.5" />
                <path d="M9.5 19.5L12 17L14.5 19.5" />
                <path d="M4.5 10L7.5 9.4L6.8 6.4" />
                <path d="M19.5 14L16.5 14.6L17.2 17.6" />
              </svg>
            )}
          </span>
        ))}

        {/* Subtle flat vector winter horizon & cute pine/snowman vignette on wide screens */}
        <div className="hidden xl:block fixed bottom-0 left-0 right-0 pointer-events-none select-none opacity-85">
          <svg
            width="100%"
            height="104"
            viewBox="0 0 1440 104"
            preserveAspectRatio="none"
            fill="none"
          >
            <path
              d="M0 78C210 38 420 52 680 76C940 100 1210 42 1440 68V104H0V78Z"
              fill="#eef4fa"
            />
            <path
              d="M0 92C280 68 540 88 860 80C1140 73 1300 84 1440 78V104H0V92Z"
              fill="#ffffff"
            />
          </svg>

          {/* Left cozy mini snowman + pine */}
          <svg
            width="124"
            height="96"
            viewBox="0 0 124 96"
            fill="none"
            style={{ position: "fixed", bottom: "4px", left: "20px" }}
          >
            <path d="M24 22L40 48H8L24 22Z" fill="#bbf7d0" />
            <path d="M24 36L43 66H5L24 36Z" fill="#86efac" />
            <rect x="21.5" y="66" width="5" height="10" rx="2" fill="#9a6b52" />
            <circle cx="72" cy="64" r="18" fill="#fffdfb" stroke="#dce5ee" strokeWidth="1.5" />
            <circle cx="72" cy="39" r="13" fill="#fffdfb" stroke="#dce5ee" strokeWidth="1.5" />
            <path d="M60 31C62 20 82 20 84 31H60Z" fill="#be123c" />
            <circle cx="72" cy="19" r="3" fill="#fff1f2" />
            <rect x="59" y="29.5" width="26" height="4.5" rx="2.25" fill="#fff1f2" stroke="#fecdd3" strokeWidth="1" />
            <circle cx="67.5" cy="38.5" r="1.4" fill="#291d1b" />
            <circle cx="76.5" cy="38.5" r="1.4" fill="#291d1b" />
            <circle cx="64.5" cy="41.5" r="2" fill="#fda4af" opacity="0.65" />
            <circle cx="79.5" cy="41.5" r="2" fill="#fda4af" opacity="0.65" />
            <path d="M72 40L77.5 41.5L72 43Z" fill="#ea580c" />
            <rect x="61" y="48.5" width="22" height="5" rx="2.5" fill="#be123c" />
            <rect x="75" y="51" width="5" height="11" rx="2.5" fill="#9f1239" />
            <circle cx="72" cy="61" r="1.6" fill="#166534" />
            <circle cx="72" cy="68" r="1.6" fill="#be123c" />
          </svg>

          {/* Right cozy decorated tree + gift */}
          <svg
            width="116"
            height="96"
            viewBox="0 0 116 96"
            fill="none"
            style={{ position: "fixed", bottom: "4px", right: "20px" }}
          >
            <rect x="52" y="72" width="8" height="14" rx="2" fill="#9a6b52" />
            <path d="M56 18L76 46H36L56 18Z" fill="#22c55e" opacity="0.85" />
            <path d="M56 32L81 62H31L56 32Z" fill="#16a34a" opacity="0.85" />
            <path d="M56 46L86 76H26L56 46Z" fill="#15803d" opacity="0.85" />
            <circle cx="56" cy="14" r="3.5" fill="#f59e0b" />
            <circle cx="50" cy="41" r="2.5" fill="#fff1f2" />
            <circle cx="62" cy="48" r="2.5" fill="#fde68a" />
            <circle cx="46" cy="58" r="2.5" fill="#fecdd3" />
            <circle cx="66" cy="64" r="2.5" fill="#bae6fd" />
            <circle cx="55" cy="68" r="2.5" fill="#fde68a" />
            <rect x="78" y="68" width="20" height="17" rx="3.5" fill="#fff1f2" stroke="#be123c" strokeWidth="1.4" />
            <rect x="86" y="68" width="4" height="17" fill="#be123c" />
            <rect x="78" y="74.5" width="20" height="4" fill="#be123c" />
          </svg>
        </div>
      </div>
    </>
  );
}
