import type { DayCard } from "../../lib/dayHistory";
import { prettifyName } from "../../lib/format";

export const drivenOn = ({ track, trackConfig }: DayCard): string => {
  const names = [track, trackConfig].filter(Boolean).map(prettifyName);
  return [...new Set(names)].join(" ");
};
