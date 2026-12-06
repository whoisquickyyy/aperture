import { useCallback, useEffect, useState } from "react";
import { CaptureModal } from "./components/CaptureModal";
import { FailsafeModal } from "./components/FailsafeModal";
import { FooterBar } from "./components/FooterBar";
import { GuideModal } from "./components/GuideModal";
import { MonitorMap } from "./components/MonitorMap";
import { PresetCard } from "./components/PresetCard";
import { SettingsModal } from "./components/SettingsModal";
import { TitleBar } from "./components/TitleBar";
import { getCopy } from "./lib/i18n";
import { checkForAppUpdate, installAppUpdate, type UpdateState } from "./lib/updater";
import {
  applyPreset,
  confirmPendingDisplay,
  deletePreset,
  getAppState,
  getMonitors,
  restoreDefaultPresets,
  rollbackDisplayChange,
  savePreset,
  subscribeDisplayEvents,
  updateSettings,
} from "./lib/tauriBridge";
import type {
  AppLanguage,
  AppSettings,
  AppStatePayload,
  DisplayPreset,
  MonitorInfo,
} from "./types/display";

export function App() {
  const [monitors, setMonitors] = useState<MonitorInfo[]>([]);
  const [appState, setAppState] = useState<AppStatePayload>({
    presets: [],
    settings: {
      customBgDataUrl: null,
      customBgOpacity: 10,
      processWatcherEnabled: true,
      switchCount: 0,
      activePresetId: null,
      language: "ru",
    },
  });

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [failsafePresetName, setFailsafePresetName] = useState<string | null>(null);
  const [captureOpen, setCaptureOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [updateState, setUpdateState] = useState<UpdateState>({
    available: false,
    version: null,
    updateObj: null,
  });
  const [updateProgress, setUpdateProgress] = useState<number | null>(null);

  const language: AppLanguage = appState.settings.language === "en" ? "en" : "ru";
  const t = getCopy(language);

  const refreshAll = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [mons, state] = await Promise.all([getMonitors(), getAppState()]);
      setMonitors(mons);
      setAppState(state);
    } catch (err) {
      setStatusMessage(`ERR: ${String(err).toUpperCase()}`);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
    void checkForAppUpdate().then(setUpdateState);
    let unlisten: (() => void) | undefined;
    subscribeDisplayEvents((nextState) => {
      setAppState(nextState);
      void getMonitors().then(setMonitors);
    }).then((fn) => {
      unlisten = fn;
    });
    return () => {
      unlisten?.();
    };
  }, [refreshAll]);

  const handleInjectPreset = async (presetId: string) => {
    const preset = appState.presets.find((p) => p.id === presetId);
    if (!preset) return;
    setApplyingId(presetId);
    setStatusMessage(`INJECTING ${preset.name}...`);
    try {
      const next = await applyPreset(presetId);
      setAppState(next);
      const mons = await getMonitors();
      setMonitors(mons);
      setFailsafePresetName(preset.name);
      setStatusMessage(`VERIFY: ${preset.name}`);
    } catch (err) {
      setStatusMessage(`INJECT_FAILED: ${String(err).toUpperCase()}`);
    } finally {
      setApplyingId(null);
    }
  };

  const handleConfirmDisplay = useCallback(async () => {
    await confirmPendingDisplay();
    setStatusMessage(`LOCKED: ${failsafePresetName ?? "PROFILE"}`);
    setFailsafePresetName(null);
  }, [failsafePresetName]);

  const handleRollbackDisplay = useCallback(async () => {
    try {
      const next = await rollbackDisplayChange();
      setAppState(next);
      const mons = await getMonitors();
      setMonitors(mons);
      setStatusMessage("ROLLBACK_OK");
    } catch (err) {
      setStatusMessage(`ROLLBACK_ERR: ${String(err).toUpperCase()}`);
    } finally {
      setFailsafePresetName(null);
    }
  }, []);

  const handleSavePreset = async (preset: DisplayPreset) => {
    const next = await savePreset(preset);
    setAppState(next);
    setStatusMessage(`SAVED: ${preset.name}`);
  };

  const handleDeletePreset = async (presetId: string) => {
    const next = await deletePreset(presetId);
    setAppState(next);
    setStatusMessage("DELETED");
  };

  const handleUpdateSettings = async (nextSettings: AppSettings) => {
    const next = await updateSettings(nextSettings);
    setAppState(next);
  };

  const handleToggleLanguage = async () => {
    const nextLang: AppLanguage = language === "ru" ? "en" : "ru";
    await handleUpdateSettings({ ...appState.settings, language: nextLang });
  };

  const handleRestoreDefaults = async () => {
    const next = await restoreDefaultPresets();
    setAppState(next);
    setStatusMessage("GAME_PRESETS_RESTORED");
  };

  const handleInstallUpdate = async () => {
    if (!updateState.updateObj || updateProgress !== null) return;
    setUpdateProgress(0);
    try {
      await installAppUpdate(updateState.updateObj, setUpdateProgress);
    } catch (err) {
      setUpdateProgress(null);
      setStatusMessage(`UPDATE_ERR: ${String(err).toUpperCase()}`);
    }
  };

  const hookCount = appState.presets.filter((p) => Boolean(p.triggerExe)).length;

  return (
    <div className="relative h-screen w-screen flex flex-col bg-[#050505] text-[#EAEAEA] overflow-hidden border border-[#262626]">
      {appState.settings.customBgDataUrl && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center grayscale contrast-125 pointer-events-none z-0"
          style={{
            backgroundImage: `url(${appState.settings.customBgDataUrl})`,
            opacity: appState.settings.customBgOpacity / 100,
          }}
        />
      )}

      <div aria-hidden="true" className="absolute inset-0 noise-overlay z-10" />

      <TitleBar
        watcherEnabled={appState.settings.processWatcherEnabled}
        language={language}
        onToggleLanguage={handleToggleLanguage}
        onOpenGuide={() => setGuideOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {updateState.available && updateState.version && (
        <div className="relative z-20 border-b border-[#991B1B] bg-[#991B1B]/20 px-4 py-1.5 flex items-center justify-between gap-3 text-[10px] tracking-widest uppercase">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-[#991B1B] animate-pulse" />
            <span>
              {language === "ru"
                ? `ДОСТУПНО_ОБНОВЛЕНИЕ: V${updateState.version}`
                : `UPDATE_AVAILABLE: V${updateState.version}`}
            </span>
          </div>
          <button
            type="button"
            onClick={handleInstallUpdate}
            disabled={updateProgress !== null}
            className="brutal-btn border border-[#EAEAEA] bg-[#EAEAEA] px-2.5 py-0.5 text-[10px] font-bold text-[#050505] hover:bg-[#050505] hover:text-[#EAEAEA] disabled:opacity-60 cursor-pointer"
          >
            {updateProgress !== null
              ? `[ ${updateProgress}% ]`
              : language === "ru"
              ? "[ ОБНОВИТЬ_И_ПЕРЕЗАПУСТИТЬ ]"
              : "[ INSTALL_AND_RELAUNCH ]"}
          </button>
        </div>
      )}

      <main className="relative z-10 flex-1 overflow-y-auto p-4 space-y-5">
        <MonitorMap
          monitors={monitors}
          language={language}
          onRefresh={refreshAll}
          isRefreshing={isRefreshing}
        />

        <div className="flex items-center justify-between gap-2 border-b border-[#262626] pb-2">
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-bold tracking-[0.18em] text-[#EAEAEA] uppercase">
              {t.presetsTitle}
            </h2>
            <span className="text-[10px] text-[#666666] uppercase">
              [{appState.presets.length} {t.stored}]
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRestoreDefaults}
              className="brutal-btn border border-[#262626] bg-[#0E0E0E] px-2.5 py-1.5 text-[10px] font-bold tracking-widest text-[#666666] uppercase hover:border-[#EAEAEA] hover:text-[#EAEAEA] cursor-pointer"
            >
              {t.restoreDefaultsBtn}
            </button>
            <button
              type="button"
              onClick={() => setCaptureOpen(true)}
              className="brutal-btn border border-[#EAEAEA] bg-[#0E0E0E] px-3 py-1.5 text-[10px] font-bold tracking-widest text-[#EAEAEA] uppercase hover:bg-[#EAEAEA] hover:text-[#050505] cursor-pointer"
            >
              {t.captureBtn}
            </button>
          </div>
        </div>

        {appState.presets.length === 0 ? (
          <div className="border border-[#262626] bg-[#0E0E0E]/80 p-8 text-center text-xs text-[#666666] tracking-widest uppercase">
            {t.noPresets}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pb-2">
            {appState.presets.map((preset) => (
              <PresetCard
                key={preset.id}
                preset={preset}
                monitors={monitors}
                language={language}
                isActive={appState.settings.activePresetId === preset.id}
                isApplying={applyingId === preset.id}
                onInject={handleInjectPreset}
                onDelete={handleDeletePreset}
                onUpdatePreset={handleSavePreset}
              />
            ))}
          </div>
        )}
      </main>

      <FooterBar
        switchCount={appState.settings.switchCount}
        watcherEnabled={appState.settings.processWatcherEnabled}
        hookCount={hookCount}
        language={language}
        statusMessage={statusMessage}
      />

      <CaptureModal
        isOpen={captureOpen}
        monitors={monitors}
        language={language}
        onClose={() => setCaptureOpen(false)}
        onSave={handleSavePreset}
      />

      <FailsafeModal
        isOpen={failsafePresetName !== null}
        presetName={failsafePresetName ?? ""}
        language={language}
        onConfirm={handleConfirmDisplay}
        onRollback={handleRollbackDisplay}
      />

      <SettingsModal
        isOpen={settingsOpen}
        settings={appState.settings}
        onClose={() => setSettingsOpen(false)}
        onUpdate={handleUpdateSettings}
      />

      <GuideModal
        isOpen={guideOpen}
        language={language}
        onClose={() => setGuideOpen(false)}
      />
    </div>
  );
}

export default App;
