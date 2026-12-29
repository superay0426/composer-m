import { IconPlayerPauseFilled, IconPlayerPlayFilled } from "@tabler/icons-react";
import { MeterBridge } from "@/audio/deck/meter-bridge";
import { OverviewScrub } from "@/audio/deck/overview-scrub";
import { RateKnob } from "@/audio/deck/rate-knob";
import { StemModule } from "@/audio/deck/stem-module";
import { TimeReadout } from "@/audio/deck/time-readout";
import { VolumeKnob } from "@/audio/deck/volume-knob";
import { noteGuideSignal } from "@/lib/guide-signals";
import { togglePlayback } from "@/lib/sync-count-in";
import { useAudioStore } from "@/stores/audio";
import { useProjectStore } from "@/stores/project";
import { useSettingsStore } from "@/stores/settings";
import { selectIsCountingIn, useSyncCountInStore } from "@/stores/sync-count-in";
import { KEEPS_POPOVERS_OPEN_PROPS } from "@/ui/keeps-popovers-open";
import { Key } from "@/ui/key";
import { cn } from "@/utils/cn";

// -- Constants ----------------------------------------------------------------

const MODULE_STYLES =
  "relative flex items-center gap-2.5 h-full px-3.5 first:pl-0 last:pr-0 [&+&]:before:absolute [&+&]:before:left-0 [&+&]:before:inset-y-[18px] [&+&]:before:w-px [&+&]:before:bg-(--divider)";
const MOBILE_MODULE_STYLES =
  "max-[720px]:h-auto max-[720px]:px-1 max-[720px]:first:pl-0 max-[720px]:last:pr-0 max-[720px]:before:hidden";

// -- Helpers ------------------------------------------------------------------

function pressPlayKey(): void {
  noteGuideSignal(useProjectStore.getState().activeTab === "edit" ? "edit.playButton" : "transport.playButton");
  togglePlayback();
}

// -- Components ---------------------------------------------------------------

const DeckModule: React.FC<{ module: string; className?: string; children: React.ReactNode }> = ({
  module,
  className,
  children,
}) => (
  <div data-transport-module={module} className={cn(MODULE_STYLES, className)}>
    {children}
  </div>
);

const PlayKey: React.FC = () => {
  const isPlaying = useAudioStore((state) => state.isPlaying);
  const countingIn = useSyncCountInStore(selectIsCountingIn);
  const showsPause = isPlaying || countingIn;
  const Glyph = showsPause ? IconPlayerPauseFilled : IconPlayerPlayFilled;
  return (
    <Key
      size="lg"
      data-guide-spot="play"
      onClick={pressPlayKey}
      aria-label={showsPause ? "Pause" : "Play"}
      className="w-[54px] touch-manipulation"
    >
      <Glyph aria-hidden="true" className={cn("size-5", showsPause && "text-composer-accent-text")} />
    </Key>
  );
};

const AudioPlayer: React.FC = () => {
  const hasSource = useAudioStore((state) => state.source !== null);
  const showLevelMeters = useSettingsStore((state) => state.showLevelMeters);
  if (!hasSource) return null;

  return (
    <div
      data-transport-deck
      {...KEEPS_POPOVERS_OPEN_PROPS}
      className="grid grid-cols-[auto_auto_minmax(280px,1fr)_auto_auto_auto] items-center h-20 shrink-0 px-2 select-none max-[720px]:grid-cols-[auto_minmax(0,1fr)_auto_auto_auto] max-[720px]:grid-rows-[auto_56px_auto] max-[720px]:gap-x-1 max-[720px]:gap-y-0.5 max-[720px]:h-auto max-[720px]:px-2 max-[720px]:py-1"
    >
      <DeckModule
        module="play"
        className={cn(MOBILE_MODULE_STYLES, "max-[720px]:[grid-column:1] max-[720px]:[grid-row:1]")}
      >
        <PlayKey />
      </DeckModule>
      <DeckModule
        module="time"
        className={cn(MOBILE_MODULE_STYLES, "max-[720px]:[grid-column:2/-1] max-[720px]:[grid-row:1]")}
      >
        <TimeReadout />
      </DeckModule>
      <DeckModule
        module="overview"
        className={cn(
          "min-w-[280px]",
          MOBILE_MODULE_STYLES,
          "max-[720px]:min-w-0 max-[720px]:[grid-column:1/-1] max-[720px]:[grid-row:2]",
        )}
      >
        <OverviewScrub />
      </DeckModule>
      {showLevelMeters && (
        <DeckModule module="meters" className="max-[1279px]:hidden">
          <MeterBridge />
        </DeckModule>
      )}
      <DeckModule module="controls" className={cn("gap-3", MOBILE_MODULE_STYLES, "max-[720px]:contents")}>
        <div className="contents max-[720px]:[grid-column:1] max-[720px]:[grid-row:3]">
          <RateKnob />
        </div>
        <div className="contents max-[720px]:[grid-column:2] max-[720px]:[grid-row:3]">
          <VolumeKnob />
        </div>
      </DeckModule>
      <DeckModule
        module="stem"
        className={cn("empty:hidden", MOBILE_MODULE_STYLES, "max-[720px]:[grid-column:3/-1] max-[720px]:[grid-row:3]")}
      >
        <StemModule />
      </DeckModule>
    </div>
  );
};

// -- Exports ------------------------------------------------------------------

export { AudioPlayer };
