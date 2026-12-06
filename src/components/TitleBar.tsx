import { getCurrentWindow } from "@tauri-apps/api/window";
import { getCopy } from "../lib/i18n";
import { isTauriRuntime } from "../lib/tauriBridge";
import type { AppLanguage } from "../types/display";

interface TitleBarProps {
  watcherEnabled: boolean;
  language: AppLanguage;
  onToggleLanguage: () => void;
  onOpenGuide: () => void;
  onOpenSettings: () => void;
}

export function TitleBar({
  watcherEnabled,
  language,
  onToggleLanguage,
  onOpenGuide,
  onOpenSettings,
}: TitleBarProps) {
  const t = getCopy(language);

  const handleMinimize = async () => {
    if (isTauriRuntime()) {
      await getCurrentWindow().minimize();
    }
  };

  const handleCloseToTray = async () => {
    if (isTauriRuntime()) {
      await getCurrentWindow().hide();
    }
  };

  return (
    <header
      data-tauri-drag-region
      className="h-10 shrink-0 border-b border-[#262626] bg-[#050505]/95 px-3 flex items-center justify-between select-none z-20"
    >
      <div data-tauri-drag-region className="flex items-center gap-3 pointer-events-none">
        <span className="inline-flex items-center justify-center w-4 h-4 border border-[#EAEAEA] text-[10px] font-bold leading-none">
          +
        </span>
        <span className="text-xs font-bold tracking-[0.18em] text-[#EAEAEA] uppercase">
          APERTURE // DISPLAY_CONTROL
        </span>
        <span className="hidden md:inline-flex items-center gap-1.5 border border-[#262626] bg-[#0E0E0E] px-2 py-0.5 text-[10px] tracking-widest text-[#666666] uppercase">
          <span
            className={`w-1.5 h-1.5 ${
              watcherEnabled ? "bg-[#991B1B]" : "bg-[#666666]"
            }`}
          />
          {watcherEnabled ? t.daemonArmed : t.daemonStandby}
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenGuide}
          className="brutal-btn border border-[#262626] bg-[#0E0E0E] px-2 py-1 text-[10px] font-semibold tracking-widest text-[#EAEAEA] uppercase hover:bg-[#EAEAEA] hover:text-[#050505] cursor-pointer"
          title="Tutorial / Guide"
        >
          {t.guideBtn}
        </button>
        <button
          type="button"
          onClick={onToggleLanguage}
          className="brutal-btn border border-[#262626] bg-[#0E0E0E] px-2 py-1 text-[10px] font-semibold tracking-widest text-[#666666] uppercase hover:bg-[#EAEAEA] hover:text-[#050505] cursor-pointer"
          title="Switch Language"
        >
          [ {language.toUpperCase()} ]
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="brutal-btn border border-[#262626] bg-[#0E0E0E] px-2.5 py-1 text-[10px] font-semibold tracking-widest text-[#EAEAEA] uppercase hover:bg-[#EAEAEA] hover:text-[#050505] cursor-pointer"
          title="Settings"
        >
          {t.cfgBtn}
        </button>
        <button
          type="button"
          onClick={handleMinimize}
          aria-label="Minimize window"
          className="brutal-btn border border-[#262626] bg-[#0E0E0E] w-7 h-6 flex items-center justify-center text-xs text-[#EAEAEA] hover:bg-[#EAEAEA] hover:text-[#050505] cursor-pointer"
          title="Minimize"
        >
          _
        </button>
        <button
          type="button"
          onClick={handleCloseToTray}
          aria-label="Hide to system tray"
          className="brutal-btn border border-[#262626] bg-[#0E0E0E] w-7 h-6 flex items-center justify-center text-xs text-[#EAEAEA] hover:bg-[#991B1B] hover:border-[#991B1B] hover:text-[#EAEAEA] cursor-pointer"
          title="Close to Tray"
        >
          ×
        </button>
      </div>
    </header>
  );
}
