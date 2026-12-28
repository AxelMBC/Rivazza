import { CLICK_MODE } from "../../lib/interaction";

type Props = { hasSession: boolean };

const explanation = (hasSession: boolean): string => {
  if (CLICK_MODE) return "Demo replay — buttons and panels respond to clicks";
  return hasSession
    ? "Interactions are hover-only so clicking never steals input focus from Assetto Corsa"
    : "No session is running — saved laps respond to clicks";
};

export const InteractionModeBadge = ({ hasSession }: Props) => {
  const isClickMode = CLICK_MODE || !hasSession;
  return (
    <span
      className="flex items-center gap-2 rounded-full border border-edge bg-surface px-3 py-1.5 text-sm"
      title={explanation(hasSession)}
    >
      <span
        className={`size-2 rounded-full ${isClickMode ? "bg-brand" : "bg-ink-muted"}`}
      />
      <span className="text-ink-secondary">
        {isClickMode ? "Click mode" : "Hover mode"}
      </span>
    </span>
  );
};
