import React from "react";

interface HolidayLogoProps {
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}

export default function HolidayLogo({ size = 48, className, style }: HolidayLogoProps) {
  const charmSize = Math.max(16, Math.round(size * 0.34));

  return (
    <span
      className={className}
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: "var(--radius-subcard)",
        background: "#fffdfb",
        border: "1px solid #ecd9d5",
        boxShadow: "var(--shadow-sm)",
        flexShrink: 0,
        ...style,
      }}
    >
      <img
        src="/nobe_logo_f.svg"
        alt="NOBE Illinois"
        style={{
          width: "82%",
          height: "82%",
          objectFit: "contain",
          display: "block",
        }}
      />
      {/* Neat miniature holiday holly sprig at the top-right corner */}
      <svg
        aria-hidden="true"
        width={charmSize}
        height={charmSize}
        viewBox="0 0 24 24"
        fill="none"
        style={{
          position: "absolute",
          top: `${-Math.round(charmSize * 0.3)}px`,
          right: `${-Math.round(charmSize * 0.3)}px`,
          pointerEvents: "none",
        }}
      >
        <path d="M12 13C8 10 4.5 11 3.5 14.5C6.8 15.6 9.5 14.8 12 13Z" fill="#166534" />
        <path d="M12 13C16 10 19.5 11 20.5 14.5C17.2 15.6 14.5 14.8 12 13Z" fill="#15803d" />
        <path d="M12 13C10 8.5 11 5 14.5 3.8C15.5 7.2 14.4 10 12 13Z" fill="#22c55e" />
        <circle cx="10.6" cy="14.2" r="2.2" fill="#be123c" />
        <circle cx="13.6" cy="14.2" r="2.2" fill="#e11d48" />
        <circle cx="12.1" cy="11.8" r="2.2" fill="#9f1239" />
      </svg>
    </span>
  );
}
