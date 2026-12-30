import { localDay } from "../../lib/dayHistory";

export const dayLabel = (day: string, now: number): string | null => {
  if (day === localDay(now)) return null;

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (day === localDay(yesterday.getTime())) return "Yesterday";

  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: year === new Date(now).getFullYear() ? undefined : "numeric",
  });
};
