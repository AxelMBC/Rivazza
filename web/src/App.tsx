import { useMemo, useRef } from "react";

import { DayHistory } from "./components/DayHistory";
import { useDayCards } from "./components/DayHistory/useDayCards";
import { DriverInputs } from "./components/DriverInputs";
import { InstrumentCluster } from "./components/InstrumentCluster";
import { LapAnalysis } from "./components/LapAnalysis";
import { LapTimes } from "./components/LapTimes";
import { LastCorner } from "./components/LastCorner";
import { SessionHeader } from "./components/SessionHeader";
import { TrackMap } from "./components/TrackMap";
import { useDayHistoryRecorder } from "./hooks/useDayHistoryRecorder";
import { useInputHistory } from "./hooks/useInputHistory";
import { useLapHistory } from "./hooks/useLapHistory";
import { useLapRecordings } from "./hooks/useLapRecordings";
import { useTelemetry, type ConnectionStatus } from "./hooks/useTelemetry";
import { IS_DEMO } from "./lib/demo";
import { sessionBestLap, type ScrubPoint } from "./lib/lapAnalysis";
import { sessionDivision } from "./lib/sectorDivision";

const DemoLoadingScreen = () => (
  <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
    <span className="size-8 animate-spin rounded-full border-2 border-edge border-t-accent" />
    <p className="text-sm text-ink-muted">Loading the recorded session…</p>
  </div>
);

const DemoUnavailableScreen = ({ isMismatch }: { isMismatch: boolean }) => (
  <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
    <p className="text-2xl font-semibold text-ink-secondary">
      Recorded session unavailable
    </p>
    <p className="max-w-md text-sm text-ink-muted">
      {isMismatch
        ? "The demo recording was captured by a different version of this dashboard."
        : "The demo recording could not be loaded. Reload the page to try again."}
    </p>
  </div>
);

const MismatchScreen = () => (
  <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
    <p className="text-2xl font-semibold text-critical">
      Bridge and dashboard versions differ
    </p>
    <p className="max-w-md text-sm text-ink-muted">
      Stop both and restart them from the same checkout with npm run dev.
    </p>
  </div>
);

const WaitingScreen = ({ status }: { status: ConnectionStatus }) => {
  const { history, now } = useDayCards();
  const isConnecting = status === "connecting";
  const title = isConnecting
    ? "Connecting to telemetry bridge…"
    : "Waiting for Assetto Corsa";
  const instruction = isConnecting
    ? "Make sure the bridge is running (npm run dev starts it alongside this app)."
    : "Start Assetto Corsa and enter a session — the dashboard will light up automatically.";

  if (history.status === "loading") return null;

  if (history.status === "ready" && history.cards.length > 0)
    return (
      <main className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain p-3 lg:overflow-hidden lg:p-4">
        <p className="shrink-0 text-sm text-ink-muted">
          <span
            className={`mr-2 inline-block size-2 rounded-full ${isConnecting ? "bg-ink-muted" : "bg-warning"}`}
          />
          <span className="font-semibold text-ink-secondary">{title}</span>
          {" · "}
          {instruction}
        </p>
        <DayHistory cards={history.cards} now={now} />
      </main>
    );

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
      <p className="text-2xl font-semibold text-ink-secondary">{title}</p>
      <p className="max-w-md text-sm text-ink-muted">{instruction}</p>
      {history.status === "ready" && (
        <p className="max-w-md text-sm text-ink-muted">
          Your finished laps will appear here for 24 hours. The three fastest
          with each car and track stay.
        </p>
      )}
    </div>
  );
};

const App = () => {
  const hoveredLapRef = useRef<number | null>(null);
  const scrubRef = useRef<ScrubPoint | null>(null);
  const analysisLapRef = useRef<number | null>(null);

  const {
    status,
    session,
    telemetry,
    telemetryRef,
    cutsRef,
    cutSeq,
    subscribeFrame,
  } = useTelemetry();

  const division = useMemo(() => sessionDivision(session?.sections), [session]);

  const historyRef = useInputHistory(telemetry);

  const {
    lapsRef: lapHistoryRef,
    currentLapInvalidRef,
    currentLapPittedRef,
    settledRef,
  } = useLapHistory(telemetry, cutsRef, cutSeq);
  const recordings = useLapRecordings(subscribeFrame, session, lapHistoryRef);
  const { recordingsRef, currentRef, version: recVersion } = recordings;
  useDayHistoryRecorder(session, telemetry, lapHistoryRef, recordings);

  const reference = sessionBestLap(
    recordingsRef.current,
    lapHistoryRef.current,
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <SessionHeader session={session} status={status} />

      {session ? (
        <main className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain p-3 lg:grid lg:grid-cols-[24rem_1fr] lg:grid-rows-[auto_auto_auto_minmax(0,1fr)_auto] lg:gap-x-4 lg:gap-y-3 lg:overflow-hidden lg:p-4">
          <div className="grid h-full min-h-96 shrink-0 grid-rows-[minmax(0,1fr)_minmax(0,2fr)] gap-3 lg:contents">
            <InstrumentCluster
              telemetry={telemetry}
              session={session}
              subscribeFrame={subscribeFrame}
              reference={reference}
              className="lg:col-start-1 lg:row-start-1"
            />

            <TrackMap
              session={session}
              division={division}
              telemetryRef={telemetryRef}
              subscribeFrame={subscribeFrame}
              lapsRef={lapHistoryRef}
              cutsRef={cutsRef}
              hoveredLapRef={hoveredLapRef}
              scrubRef={scrubRef}
              analysisLapRef={analysisLapRef}
              recordingsRef={recordingsRef}
              recordingsVersion={recVersion}
              reference={reference}
              currentLapRef={currentRef}
              currentLapPittedRef={currentLapPittedRef}
              className="lg:col-start-2 lg:row-span-4 lg:row-start-1"
            />
          </div>

          <LapTimes
            telemetry={telemetry}
            lapsRef={lapHistoryRef}
            reference={reference}
            division={division}
            currentRef={currentRef}
            recordingsRef={recordingsRef}
            currentLapInvalidRef={currentLapInvalidRef}
            settledRef={settledRef}
            hoveredLapRef={hoveredLapRef}
            className="lg:col-start-1 lg:row-start-2"
          />

          <LastCorner
            subscribeFrame={subscribeFrame}
            session={session}
            reference={reference}
            currentRef={currentRef}
            division={division}
            className="lg:col-start-1 lg:row-start-3"
          />

          <DriverInputs
            telemetry={telemetry}
            historyRef={historyRef}
            className="h-96 shrink-0 lg:col-start-1 lg:row-span-2 lg:row-start-4 lg:h-auto lg:min-h-0"
          />

          <LapAnalysis
            recordingsRef={recordingsRef}
            reference={reference}
            lapsRef={lapHistoryRef}
            division={division}
            scrubRef={scrubRef}
            analysisLapRef={analysisLapRef}
            className="lg:col-start-2 lg:row-start-5 lg:mt-1"
          />
        </main>
      ) : IS_DEMO ? (
        status === "waiting" || status === "mismatch" ? (
          <DemoUnavailableScreen isMismatch={status === "mismatch"} />
        ) : (
          <DemoLoadingScreen />
        )
      ) : status === "mismatch" ? (
        <MismatchScreen />
      ) : (
        <WaitingScreen status={status} />
      )}
    </div>
  );
};

export default App;
