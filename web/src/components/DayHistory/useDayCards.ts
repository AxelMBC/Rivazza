import { useEffect, useState } from "react";

import { withoutExpired, type DayCard } from "../../lib/dayHistory";
import { listCards, reportStorageFailure } from "../../lib/lapStore";

const CLOCK_TICK_MS = 60_000;

type DayCards =
  | { status: "loading" }
  | { status: "ready"; cards: DayCard[] }
  | { status: "unavailable" };

export const useDayCards = (): { history: DayCards; now: number } => {
  const [history, setHistory] = useState<DayCards>({ status: "loading" });
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    let isStale = false;
    listCards(Date.now()).then(
      (cards) => {
        if (!isStale) setHistory({ status: "ready", cards });
      },
      (error: unknown) => {
        reportStorageFailure(error);
        if (!isStale) setHistory({ status: "unavailable" });
      },
    );
    return () => {
      isStale = true;
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      const tickedAt = Date.now();
      setNow(tickedAt);
      setHistory((shown) =>
        shown.status === "ready"
          ? { ...shown, cards: withoutExpired(shown.cards, tickedAt) }
          : shown,
      );
    }, CLOCK_TICK_MS);
    return () => clearInterval(timer);
  }, []);

  return { history, now };
};
