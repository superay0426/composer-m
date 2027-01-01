import { AudioEngine } from "@/audio/audio-engine";
import { useUnisonFeatures } from "@/hooks/unison/useUnisonFeatures";
import { useAutoSeparate } from "@/hooks/useAutoSeparate";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useGlobalShortcuts } from "@/hooks/useGlobalShortcuts";
import { useImportFromHash } from "@/hooks/useImportFromHash";
import { useImportFromLinkedFiles } from "@/hooks/useImportFromLinkedFiles";
import { useImportFromQuery } from "@/hooks/useImportFromQuery";
import { useImportFromUnisonLyric } from "@/hooks/useImportFromUnisonLyric";
import { useImportFromYouTube } from "@/hooks/useImportFromYouTube";
import { useLanguageAutoRefresh } from "@/hooks/useLanguageAutoRefresh";
import { useLaunchQueue } from "@/hooks/useLaunchQueue";
import { useMcpBridge } from "@/hooks/useMcpBridge";
import { useMusicBrainzMatch } from "@/hooks/useMusicBrainzMatch";
import { usePanicRecovery } from "@/hooks/usePanicRecovery";
import { usePersistence } from "@/hooks/usePersistence";
import { usePitchTrack } from "@/hooks/usePitchTrack";
import { usePlacementBlockedNotice } from "@/hooks/usePlacementBlockedNotice";
import { useProjectChannel } from "@/hooks/useProjectChannel";
import { useProjectShortcuts } from "@/hooks/useProjectShortcuts";
import { useResolveYouTubeTunnel } from "@/hooks/useResolveYouTubeTunnel";
import { useSaveShortcut } from "@/hooks/useSaveShortcut";
import { useShortcutPresetIntro } from "@/hooks/useShortcutPresetIntro";
import { useSpaceHabitHint } from "@/hooks/useSpaceHabitHint";
import { useSplitInAllInstancesNotice } from "@/hooks/useSplitInAllInstancesNotice";
import { useStorageMaintenance } from "@/hooks/useStorageMaintenance";
import { useVocalOnsetSnapPoints } from "@/hooks/useVocalOnsetSnapPoints";
import { appQueryClient } from "@/lib/app-query-client";
import { wireFrameLoop } from "@/lib/frame-loop-wiring";
import { commitAllPendingDeletions } from "@/lib/pending-deletions";
import { useAudioStore } from "@/stores/audio";
import { useProjectStore } from "@/stores/project";
import { useUIStore } from "@/stores/ui";
import { GuideCard } from "@/tour/guide-card";
import { useTour } from "@/tour/use-tour";
import { useRangePlayback } from "@/views/timeline/use-range-playback";
import "@/tour/tour-theme.css";
import { QueryClientProvider } from "@tanstack/react-query";
import { domAnimation, LazyMotion } from "motion/react";
import { Activity, lazy, Suspense, useCallback, useEffect, useEffectEvent, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/app-header";
import { OverlayHosts } from "@/ui/overlay-hosts";
import { APP_SETTING_LINK_HOST, SettingLinkContext } from "@/ui/setting-link-context";
import { EDITOR_PATH, LIBRARY_PATH, screenForPath } from "@/utils/app-routes";
import { LyricsImportModalHost } from "@/views/lyrics-import-modal/lyrics-import-modal-host";

const HelpModal = lazy(() => import("@/ui/help-modal").then(({ HelpModal }) => ({ default: HelpModal })));
const SettingsModal = lazy(() =>
  import("@/ui/settings-modal").then(({ SettingsModal }) => ({ default: SettingsModal })),
);
const EditorScreen = lazy(() =>
  import("@/views/editor-screen").then(({ EditorScreen }) => ({ default: EditorScreen })),
);
const LibraryScreen = lazy(() =>
  import("@/views/library/library-screen").then(({ LibraryScreen }) => ({ default: LibraryScreen })),
);
const UnisonScreen = lazy(() =>
  import("@/views/unison/unison-screen").then(({ UnisonScreen }) => ({ default: UnisonScreen })),
);

// -- Constants ----------------------------------------------------------------

const TOUR_START_DELAY_MS = 500;

// -- Shell --------------------------------------------------------------------

const MusicBrainzWarmup: React.FC = () => {
  useMusicBrainzMatch(null, false);
  return null;
};

const ScreenFallback: React.FC = () => (
  <div className="flex flex-1 items-center justify-center min-h-0 text-(--muted) text-sm">Loading Composer</div>
);

const AppShell: React.FC = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const screen = screenForPath(pathname);
  const isEditor = screen === "editor";
  const unisonEnabled = useUnisonFeatures().enabled;
  const [libraryVisited, setLibraryVisited] = useState(screen === "library");
  if (screen === "library" && !libraryVisited) setLibraryVisited(true);
  const [editorVisited, setEditorVisited] = useState(isEditor);
  if (isEditor && !editorVisited) setEditorVisited(true);
  const [unisonVisited, setUnisonVisited] = useState(screen === "unison");
  if (screen === "unison" && !unisonVisited) setUnisonVisited(true);
  const setActiveTab = useProjectStore((s) => s.setActiveTab);
  const source = useAudioStore((s) => s.source);
  const helpOpen = useUIStore((s) => s.helpOpen);
  const helpLocation = useUIStore((s) => s.helpLocation);
  const helpSession = useUIStore((s) => s.helpSession);
  const settingsSession = useUIStore((s) => s.settingsSession);
  const openHelp = useUIStore((s) => s.openHelp);
  const closeHelp = useUIStore((s) => s.closeHelp);
  const [tourRequested, setTourRequested] = useState(false);
  const settingsOpen = useUIStore((s) => s.settingsOpen);
  const [settingsVisited, setSettingsVisited] = useState(settingsOpen);
  if (settingsOpen && !settingsVisited) setSettingsVisited(true);
  const openSettings = useUIStore((s) => s.openSettings);
  const closeSettings = useUIStore((s) => s.closeSettings);
  const [helpVisited, setHelpVisited] = useState(helpOpen);
  if (helpOpen && !helpVisited) setHelpVisited(true);
  const openBestPractices = useCallback(() => openHelp("best-practices"), [openHelp]);
  const { resumeOrStartTour, guideCard, skipGuideCard } = useTour({
    onOpenBestPractices: openBestPractices,
  });
  const resumeTourLater = useEffectEvent(() => resumeOrStartTour());
  if (!isEditor && tourRequested) setTourRequested(false);

  useEffect(() => {
    if (!isEditor || !tourRequested) return;
    const timer = setTimeout(() => {
      setTourRequested(false);
      resumeTourLater();
    }, TOUR_START_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isEditor, tourRequested]);

  useEffect(() => wireFrameLoop(), []);

  useEffect(() => {
    if (isEditor) return;
    useAudioStore.getState().setIsPlaying(false);
    useUIStore.getState().setProjectSwitcherOpen(false);
  }, [isEditor]);

  useEffect(
    () => () => {
      void commitAllPendingDeletions();
    },
    [],
  );

  usePersistence();
  useStorageMaintenance();
  useLanguageAutoRefresh();
  useSplitInAllInstancesNotice();
  usePlacementBlockedNotice();
  useMcpBridge(isEditor);
  useRangePlayback();
  useProjectChannel();
  useProjectShortcuts(isEditor);
  useSaveShortcut(isEditor);
  useImportFromHash();
  useImportFromLinkedFiles();
  useResolveYouTubeTunnel();
  useImportFromQuery();
  useImportFromYouTube();
  useImportFromUnisonLyric();
  useLaunchQueue();
  usePanicRecovery();
  useAutoSeparate();
  useDocumentTitle(screen);
  useVocalOnsetSnapPoints();
  usePitchTrack();
  useSpaceHabitHint(isEditor);
  useShortcutPresetIntro(isEditor);

  const setHelpOpenCb = useCallback((open: boolean) => (open ? openHelp() : closeHelp()), [openHelp, closeHelp]);
  const setSettingsOpenCb = useCallback(
    (open: boolean) => (open ? openSettings() : closeSettings()),
    [openSettings, closeSettings],
  );

  useGlobalShortcuts({
    setActiveTab,
    setHelpOpen: setHelpOpenCb,
    setSettingsOpen: setSettingsOpenCb,
    editorActive: isEditor,
  });

  const startTourFromHeader = useCallback(() => {
    if (isEditor) {
      resumeOrStartTour();
      return;
    }
    setTourRequested(true);
    navigate(EDITOR_PATH);
  }, [isEditor, resumeOrStartTour, navigate]);

  return (
    <div
      data-screen={screen}
      className="flex flex-col h-dvh overflow-hidden pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] bg-composer-bg-dark text-composer-text"
    >
      <MusicBrainzWarmup />
      <AppHeader
        screen={screen}
        onSettingsOpen={() => openSettings()}
        onHelpOpen={() => openHelp()}
        onTourStart={startTourFromHeader}
      />
      {helpVisited && (
        <Suspense fallback={null}>
          <HelpModal
            key={`help-${helpSession}`}
            isOpen={helpOpen}
            initialSection={helpLocation.section}
            initialScrollTop={helpLocation.scrollTop}
            initialQuery={helpLocation.query}
            onClose={closeHelp}
          />
        </Suspense>
      )}
      {settingsVisited && (
        <Suspense fallback={null}>
          <SettingsModal key={`settings-${settingsSession}`} isOpen={settingsOpen} onClose={closeSettings} />
        </Suspense>
      )}
      <Activity mode={screen === "library" ? "visible" : "hidden"}>
        {libraryVisited && (
          <Suspense fallback={<ScreenFallback />}>
            <LibraryScreen />
          </Suspense>
        )}
      </Activity>
      {unisonVisited && unisonEnabled && (
        <Activity mode={screen === "unison" ? "visible" : "hidden"}>
          <Suspense fallback={<ScreenFallback />}>
            <UnisonScreen />
          </Suspense>
        </Activity>
      )}
      {screen === "unison" && !unisonEnabled && <Navigate to={LIBRARY_PATH} replace />}
      <Activity mode={isEditor ? "visible" : "hidden"}>
        {editorVisited && (
          <Suspense fallback={<ScreenFallback />}>
            <EditorScreen />
          </Suspense>
        )}
      </Activity>
      {source && <AudioEngine />}
      <GuideCard state={guideCard} onSkip={skipGuideCard} />
    </div>
  );
};

// -- App ------------------------------------------------------------------------

const App: React.FC = () => {
  return (
    <QueryClientProvider client={appQueryClient}>
      <LazyMotion features={domAnimation} strict>
        <SettingLinkContext value={APP_SETTING_LINK_HOST}>
          <AppShell />
          <LyricsImportModalHost />
          <OverlayHosts />
        </SettingLinkContext>
      </LazyMotion>
    </QueryClientProvider>
  );
};

// -- Exports ------------------------------------------------------------------

export { App };
