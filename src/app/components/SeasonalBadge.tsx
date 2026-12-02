import React from "react";
import { HollyIcon } from "./HolidayIcons";

interface SeasonalBadgeProps {
  label?: string;
  style?: React.CSSProperties;
}

export default function SeasonalBadge({ label = "Holiday · Winter 2026", style }: SeasonalBadgeProps) {
  return (
    <span className="holiday-seasonal-badge" style={style}>
      <HollyIcon size={13} />
      <span>{label}</span>
    </span>
  );
}
