import { useRef } from "react";
import { useFrameLoop } from "@/hooks/use-frame-loop";
import { livePlaybackTime } from "@/stores/audio";
import { formatTimeMs } from "@/utils/sync-helpers";

// -- Interfaces ---------------------------------------------------------------

interface TimingDisplayProps {
  lastSyncedTime?: number;
}

// -- Components ---------------------------------------------------------------

const TimingDisplay: React.FC<TimingDisplayProps> = ({ lastSyncedTime }) => {
  const currentTimeRef = useRef<HTMLSpanElement>(null);

  useFrameLoop(() => {
    const el = currentTimeRef.current;
    if (el) {
      const time = livePlaybackTime();
      el.textContent = formatTimeMs(time);
    }
  }, "timing-display");

  return (
    <div className="flex gap-8 select-text max-[720px]:gap-2">
      <div className="flex flex-col gap-0.5">
        <span className="text-xs text-(--muted) select-none">Current</span>
        <span
          ref={currentTimeRef}
          className="font-mono text-xl leading-[26px] tabular-nums text-composer-text max-[720px]:text-base max-[720px]:leading-5"
        >
          0:00.000
        </span>
      </div>
      {lastSyncedTime !== undefined && (
        <div className="flex flex-col gap-0.5">
          <span className="text-xs text-(--muted) select-none">Last synced</span>
          <span className="font-mono text-xl leading-[26px] tabular-nums text-composer-accent-text max-[720px]:text-base max-[720px]:leading-5">
            {formatTimeMs(lastSyncedTime)}
          </span>
        </div>
      )}
    </div>
  );
};

// -- Exports ------------------------------------------------------------------

export { TimingDisplay };
