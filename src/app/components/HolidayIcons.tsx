import React from "react";

type IconProps = {
  size?: number;
  color?: string;
};

export function SnowflakeIcon({ size = 14, color = "currentColor" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0 }}
    >
      <line x1="12" y1="2" x2="12" y2="22" />
      <line x1="3.34" y1="7" x2="20.66" y2="17" />
      <line x1="20.66" y1="7" x2="3.34" y2="17" />
      <path d="M9.5 4.5L12 7L14.5 4.5" />
      <path d="M9.5 19.5L12 17L14.5 19.5" />
    </svg>
  );
}

export function HollyIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      style={{ flexShrink: 0 }}
    >
      <path
        d="M12 13C8.5 10.5 5 11.2 4 14.5C7 15.5 9.5 14.8 12 13Z"
        fill="#166534"
      />
      <path
        d="M12 13C15.5 10.5 19 11.2 20 14.5C17 15.5 14.5 14.8 12 13Z"
        fill="#15803d"
      />
      <path
        d="M12 13C10.2 9 11 5.5 14 4.2C15 7.5 14.2 10 12 13Z"
        fill="#22c55e"
      />
      <circle cx="10.8" cy="14.2" r="2" fill="#be123c" />
      <circle cx="13.4" cy="14.2" r="2" fill="#e11d48" />
      <circle cx="12.1" cy="12" r="2" fill="#9f1239" />
    </svg>
  );
}

export function GiftIcon({ size = 14, color = "#be123c" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0 }}
    >
      <rect x="3" y="8" width="18" height="4" rx="1" />
      <path d="M12 8v13" />
      <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
      <path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
    </svg>
  );
}

export function BellIcon({ size = 14, color = "#b91c1c" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0 }}
    >
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}

export function BriefcaseIcon({ size = 14, color = "#0369a1" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0 }}
    >
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
      <path d="M2 13h20" />
    </svg>
  );
}

export function OrnamentIcon({ size = 14, color = "#b45309" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0 }}
    >
      <path d="M10 3h4v3h-4z" />
      <circle cx="12" cy="14" r="7" />
      <path d="M6.2 12.5c2 1.5 4 1.5 5.8 0s3.8-1.5 5.8 0" />
    </svg>
  );
}

export function CalendarMiniIcon({ size = 14, color = "#0284c7" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0 }}
    >
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

export function EventCategoryIcon({
  eventType,
  isMandatory,
  size = 13,
}: {
  eventType?: string | null;
  isMandatory?: boolean | null;
  size?: number;
}) {
  if (isMandatory) return <BellIcon size={size} color="#b91c1c" />;
  const norm = (eventType || "").toUpperCase().trim();
  if (norm === "MANDATORY" || norm === "OTHER_MANDATORY") {
    return <BellIcon size={size} color="#b91c1c" />;
  }
  if (norm === "SOCIAL") {
    return <GiftIcon size={size} color="#be123c" />;
  }
  if (norm === "SERVICE" || norm === "SERVICE / PHILANTHROPY" || norm === "SERVICE/PHILANTHROPY") {
    return <HollyIcon size={size} />;
  }
  if (norm === "PROFESSIONAL") {
    return <BriefcaseIcon size={size} color="#0369a1" />;
  }
  if (norm === "GOOGLE_CALENDAR") {
    return <CalendarMiniIcon size={size} color="#0284c7" />;
  }
  return <OrnamentIcon size={size} color="#b45309" />;
}
