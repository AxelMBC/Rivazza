import type { TelemetryFrame } from "@rivazza/protocol";

import type { InputSample } from "../../hooks/useInputHistory";

import { CarBalanceGlyph } from "./CarBalanceGlyph";
import { GForceMeter } from "./GForceMeter";
import { SteeringBar } from "./SteeringBar";
import { useWheelSlipLamps } from "./useWheelSlipLamps";

export const DriverInputs = ({
  telemetry,
  historyRef,
  className = "",
}: {
  telemetry: TelemetryFrame | null;
  historyRef: React.RefObject<InputSample[]>;
  className?: string;
}) => {
  const slipLamps = useWheelSlipLamps(telemetry);
  const slip = telemetry?.tyreSlip;
  const wheelLoad = telemetry?.wheelLoad;

  return (
    <div className={`[container-type:size] ${className}`}>
      <section className="flex h-full flex-col justify-center gap-4 rounded-lg border border-edge bg-surface p-4">
        <div className="flex min-h-0 flex-1 flex-col [@container(max-height:160px)]:hidden">
          <GForceMeter historyRef={historyRef}>
            <CarBalanceGlyph
              lamps={slipLamps}
              slip={slip}
              wheelLoad={wheelLoad}
              framing="backdrop"
            />
          </GForceMeter>
        </div>
        <div className="flex min-h-0 items-center gap-3 [@container(max-height:160px)]:flex-1">
          <CarBalanceGlyph
            lamps={slipLamps}
            slip={slip}
            wheelLoad={wheelLoad}
            framing="compact"
            className="hidden shrink-0 [@container(max-height:160px)]:block"
          />
          <div className="min-w-0 flex-1">
            <SteeringBar telemetry={telemetry} />
          </div>
        </div>
      </section>
    </div>
  );
};
