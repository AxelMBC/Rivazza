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
    className="shrink-0 rounded border border-accent/40 bg-accent/10 px-1.5 text-xs font-medium text-accent"
    title={title}
  >
    {children}
  </span>
);

export const SessionHeader = ({ session, status }: Props) => (
  <header className="flex flex-col gap-2 border-b border-hairline px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-0 sm:px-6 sm:py-4">
    <div className="min-w-0">
      <p className="text-xs font-semibold tracking-widest text-accent uppercase">
        Assetto Corsa
      </p>
      <h1 className="truncate text-lg font-semibold sm:text-xl">
        {session ? prettifyName(session.track) : "Telemetry"}
        {session?.trackConfig && (
          <span className="ml-2 text-sm font-normal text-ink-secondary sm:text-base">
            {prettifyName(session.trackConfig)}
          </span>
        )}
      </h1>

      {session && (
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
      )}
    </div>

    <div className="flex flex-wrap items-center gap-2">
      {IS_DEMO ? <DemoBadge /> : <ConnectionBadge status={status} />}
      <InteractionModeBadge />
      <GitHubLink />
    </div>
  </header>
);
