import { Activity, lazy, memo, Suspense, useEffect, useState } from "react";
import { AudioPlayer } from "@/audio/audio-player";
import type { ProjectTab } from "@/domain/project/tab";
import { GuideHost } from "@/guide/guide-host";
import { useTransportDeckShown } from "@/hooks/use-transport-deck-shown";
import { useHistoryShortcuts } from "@/hooks/useHistoryShortcuts";
import { useMissingAudioNotice } from "@/hooks/useMissingAudioNotice";
import { useProjectStore } from "@/stores/project";
import { useSettingsStore } from "@/stores/settings";
import { cn } from "@/utils/cn";
import { followLyricLines } from "@/views/timeline/follow-lyric-lines";
import { useReleaseTimelineCachesWithEditor } from "@/views/timeline/release-timeline-caches";

// -- Interfaces ---------------------------------------------------------------

interface TabPanelProps {
  tab: ProjectTab;
  Panel: React.ComponentType;
  isActive: boolean;
}

interface PanelContentProps {
  Panel: React.ComponentType;
  isActive: boolean;
}

// -- Constants ----------------------------------------------------------------

const PANELS: readonly { tab: ProjectTab; Panel: React.ComponentType }[] = [
  {
    tab: "import",
    Panel: lazy(() => import("@/views/import").then(({ ImportPanel }) => ({ default: ImportPanel }))),
  },
  { tab: "edit", Panel: lazy(() => import("@/views/edit").then(({ EditPanel }) => ({ default: EditPanel }))) },
  {
    tab: "languages",
    Panel: lazy(() => import("@/views/languages").then(({ LanguagesPanel }) => ({ default: LanguagesPanel }))),
  },
  {
    tab: "sync",
    Panel: lazy(() => import("@/views/sync/sync-panel").then(({ SyncPanel }) => ({ default: SyncPanel }))),
  },
  {
    tab: "timeline",
    Panel: lazy(() =>
      import("@/views/timeline/timeline-panel").then(({ TimelinePanel }) => ({ default: TimelinePanel })),
    ),
  },
  {
    tab: "preview",
    Panel: lazy(() => import("@/views/preview").then(({ PreviewPanel }) => ({ default: PreviewPanel }))),
  },
  {
    tab: "export",
    Panel: lazy(() => import("@/views/export").then(({ ExportPanel }) => ({ default: ExportPanel }))),
  },
];

const TABS_WITH_OWN_HISTORY_KEYS: ReadonlySet<ProjectTab> = new Set(["edit", "sync", "timeline"]);

// -- Components ---------------------------------------------------------------

const rendersOnlyOnReveal = (previous: PanelContentProps, next: PanelContentProps): boolean =>
  previous.Panel === next.Panel && (previous.isActive || !next.isActive);

// Panels read their own stores; the shell renders one only as it is revealed, so it shows current state.
const PanelContent = memo<PanelContentProps>(
  ({ Panel }) => (
    <Suspense
      fallback={<div className="flex h-full items-center justify-center text-(--muted) text-sm">Loading...</div>}
    >
      <Panel />
    </Suspense>
  ),
  rendersOnlyOnReveal,
);

const TabPanel = memo<TabPanelProps>(({ tab, Panel, isActive }) => (
  <Activity mode={isActive ? "visible" : "hidden"}>
    <div data-tab-panel={tab} className="absolute inset-0 flex flex-col">
      <PanelContent Panel={Panel} isActive={isActive} />
    </div>
  </Activity>
));

const EditorScreen: React.FC = () => {
  useMissingAudioNotice();
  useReleaseTimelineCachesWithEditor();
  useEffect(followLyricLines, []);
  const activeTab = useProjectStore((state) => state.activeTab);
  const showPlayer = useTransportDeckShown();
  const showGuide = useSettingsStore((state) => state.showGuide);
  useHistoryShortcuts(!TABS_WITH_OWN_HISTORY_KEYS.has(activeTab));
  // A panel mounts on its tab's first visit, then Activity keeps its state across switches.
  const [visitedTabs, setVisitedTabs] = useState<ReadonlySet<ProjectTab>>(() => new Set([activeTab]));
  if (!visitedTabs.has(activeTab)) setVisitedTabs(new Set([...visitedTabs, activeTab]));

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <main className={cn("flex-1 min-h-0 workspace-card", !showPlayer && "mb-2")}>
        {PANELS.filter(({ tab }) => visitedTabs.has(tab)).map(({ tab, Panel }) => (
          <TabPanel key={tab} tab={tab} Panel={Panel} isActive={activeTab === tab} />
        ))}
        {showGuide && <GuideHost />}
      </main>
      {showPlayer && <AudioPlayer />}
    </div>
  );
};

// -- Exports ------------------------------------------------------------------

export { EditorScreen };
