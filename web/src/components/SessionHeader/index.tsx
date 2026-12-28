import type { InputDevice, SessionInfo } from "@rivazza/protocol";
import type { ReactNode } from "react";

import type { ConnectionStatus } from "../../hooks/useTelemetry";
import { IS_DEMO } from "../../lib/demo";
import { prettifyName } from "../../lib/format";

import { aidLines, assistLevel } from "./assistLevel";
import { ConnectionBadge } from "./ConnectionBadge";
import { DemoBadge } from "./DemoBadge";
import { GitHubLink } from "./GitHubLink";
import { InteractionModeBadge } from "./InteractionModeBadge";

const INPUT_LABELS: Record<InputDevice, string> = {
  wheel: "Wheel",
  gamepad: "Gamepad",
  keyboard: "Keyboard",
  mouse: "Mouse",
};

type Props = {
  session: SessionInfo | null;
  status: ConnectionStatus;
};

const SessionTag = ({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) => (
  <span
    className="shrink-0 rounded border border-brand/60 bg-brand/15 px-1.5 text-xs font-medium text-ink"
    title={title}
  >
    {children}
  </span>
);

export const SessionHeader = ({ session, status }: Props) => (
  <header className="grid grid-cols-1 gap-2 border-b border-hairline px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-x-4 sm:px-6 sm:py-4 xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
    <h1 className="text-center font-display font-black italic uppercase sm:col-span-2 xl:col-span-1 xl:col-start-2 xl:row-start-1">
      <span className="flex items-center justify-center gap-3 text-xs tracking-widest text-ink-secondary">
        <span className="h-0.5 w-8 bg-linear-to-l from-brand to-transparent" />
        Telemetry for
        <span className="h-0.5 w-8 bg-linear-to-r from-brand to-transparent" />
      </span>{" "}
      <span className="block text-3xl leading-none sm:text-4xl xl:text-5xl">
        Assetto <span className="text-brand">Corsa</span>
      </span>
    </h1>

    {session && (
      <div className="min-w-0 xl:col-start-1 xl:row-start-1">
        <h2 className="truncate text-lg font-semibold sm:text-xl">
          {prettifyName(session.track)}
          {session.trackConfig && (
            <span className="ml-2 text-sm font-normal text-ink-secondary sm:text-base">
              {prettifyName(session.trackConfig)}
            </span>
          )}
        </h2>

        <p className="mt-0.5 flex items-center gap-2 text-sm text-ink-muted">
          <span className="min-w-0 truncate">
            {prettifyName(session.car)}
            {session.driver && <> · {session.driver}</>}
          </span>
          {session.input && (
            <SessionTag>{INPUT_LABELS[session.input]}</SessionTag>
          )}
          {session.aids && (
            <SessionTag title={aidLines(session.aids).join("\n")}>
              {assistLevel(session.aids)}
            </SessionTag>
          )}
        </p>
      </div>
    )}

    <div className="flex flex-wrap items-center gap-2 sm:col-start-2 sm:justify-end xl:col-start-3 xl:row-start-1">
      {IS_DEMO ? <DemoBadge /> : <ConnectionBadge status={status} />}
      <InteractionModeBadge hasSession={session !== null} />
      <GitHubLink />
    </div>
  </header>
);
