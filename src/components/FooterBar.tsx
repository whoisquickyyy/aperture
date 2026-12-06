import { getCopy } from "../lib/i18n";
import type { AppLanguage } from "../types/display";

interface FooterBarProps {
  switchCount: number;
  watcherEnabled: boolean;
  hookCount: number;
  language: AppLanguage;
  statusMessage: string | null;
}

export function FooterBar({
  switchCount,
  watcherEnabled,
  hookCount,
  language,
  statusMessage,
}: FooterBarProps) {
  const t = getCopy(language);
  const paddedCount = String(switchCount).padStart(4, "0");

  return (
    <footer className="h-8 shrink-0 border-t border-[#262626] bg-[#050505]/95 px-3 flex items-center justify-between text-[10px] tracking-[0.14em] text-[#666666] uppercase select-none z-20">
      <div className="flex items-center gap-4 truncate">
        <span className="text-[#EAEAEA]">
          {t.switchCount}: <span className="font-bold">{paddedCount}</span>
        </span>
        <span className="hidden sm:inline">
          {watcherEnabled ? `${hookCount} ${t.hooksArmed}` : t.hooksPaused}
        </span>
        {statusMessage && (
          <span className="text-[#EAEAEA] truncate">// {statusMessage}</span>
        )}
      </div>

      <div className="shrink-0">
        <span>APERTURE_V0.1 // TAURI_2</span>
      </div>
    </footer>
  );
}
