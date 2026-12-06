import { disable as disableAutostart, enable as enableAutostart } from "@tauri-apps/plugin-autostart";
import { useEffect, useId, useRef } from "react";
import { getCopy } from "../lib/i18n";
import { isTauriRuntime } from "../lib/tauriBridge";
import type { AppLanguage, AppSettings } from "../types/display";

interface SettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  onClose: () => void;
  onUpdate: (next: AppSettings) => void;
}

export function SettingsModal({
  isOpen,
  settings,
  onClose,
  onUpdate,
}: SettingsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lang: AppLanguage = settings.language === "en" ? "en" : "ru";
  const t = getCopy(lang);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const handleClose = () => {
    if (dialogRef.current) {
      dialogRef.current.returnValue = "";
    }
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onUpdate({ ...settings, customBgDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      className="w-full max-w-md border border-[#262626] bg-[#0E0E0E] text-[#EAEAEA] shadow-2xl"
    >
      <div className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#262626] pb-3">
          <h1 id={titleId} className="text-xs font-bold tracking-[0.18em] uppercase">
            {t.settingsTitle}
          </h1>
          <button
            type="button"
            onClick={handleClose}
            className="brutal-btn border border-[#262626] px-2 py-0.5 text-[10px] text-[#666666] hover:bg-[#EAEAEA] hover:text-[#050505] cursor-pointer"
          >
            [ ESC ]
          </button>
        </div>

        {/* Language Selector */}
        <div className="border border-[#262626] bg-[#050505] p-3 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold tracking-wider uppercase">
              {t.langTitle}
            </div>
            <div className="text-[10px] text-[#666666] uppercase mt-0.5">
              {t.langDesc}
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onUpdate({ ...settings, language: "ru" })}
              className={`brutal-btn border px-2.5 py-1 text-[10px] font-bold uppercase cursor-pointer ${
                lang === "ru"
                  ? "border-[#EAEAEA] bg-[#EAEAEA] text-[#050505]"
                  : "border-[#262626] bg-[#0E0E0E] text-[#666666]"
              }`}
            >
              RU
            </button>
            <button
              type="button"
              onClick={() => onUpdate({ ...settings, language: "en" })}
              className={`brutal-btn border px-2.5 py-1 text-[10px] font-bold uppercase cursor-pointer ${
                lang === "en"
                  ? "border-[#EAEAEA] bg-[#EAEAEA] text-[#050505]"
                  : "border-[#262626] bg-[#0E0E0E] text-[#666666]"
              }`}
            >
              EN
            </button>
          </div>
        </div>

        {/* Process Watcher Toggle */}
        <div className="border border-[#262626] bg-[#050505] p-3 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold tracking-wider uppercase">
              {t.watcherTitle}
            </div>
            <div className="text-[10px] text-[#666666] uppercase mt-0.5">
              {t.watcherDesc}
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdate({
                ...settings,
                processWatcherEnabled: !settings.processWatcherEnabled,
              })
            }
            className={`brutal-btn border px-3 py-1 text-[10px] font-bold uppercase cursor-pointer shrink-0 ${
              settings.processWatcherEnabled
                ? "border-[#EAEAEA] bg-[#EAEAEA] text-[#050505]"
                : "border-[#262626] bg-[#0E0E0E] text-[#666666]"
            }`}
          >
            {settings.processWatcherEnabled ? t.armed : t.offline}
          </button>
        </div>

        {/* Windows Autostart + Start Minimized */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="border border-[#262626] bg-[#050505] p-3 flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-bold tracking-wider uppercase">
                {t.autostartTitle}
              </div>
              <div className="text-[9px] text-[#666666] uppercase mt-0.5">
                {t.autostartDesc}
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                const nextVal = !settings.autostartEnabled;
                if (isTauriRuntime()) {
                  try {
                    if (nextVal) await enableAutostart();
                    else await disableAutostart();
                  } catch {
                    // ignore if unsupported in dev
                  }
                }
                onUpdate({ ...settings, autostartEnabled: nextVal });
              }}
              className={`brutal-btn border px-2.5 py-1 text-[10px] font-bold uppercase cursor-pointer shrink-0 ${
                settings.autostartEnabled
                  ? "border-[#EAEAEA] bg-[#EAEAEA] text-[#050505]"
                  : "border-[#262626] bg-[#0E0E0E] text-[#666666]"
              }`}
            >
              {settings.autostartEnabled ? t.armed : t.offline}
            </button>
          </div>

          <div className="border border-[#262626] bg-[#050505] p-3 flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-bold tracking-wider uppercase">
                {t.startMinTitle}
              </div>
              <div className="text-[9px] text-[#666666] uppercase mt-0.5">
                {t.startMinDesc}
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdate({ ...settings, startMinimized: !settings.startMinimized })
              }
              className={`brutal-btn border px-2.5 py-1 text-[10px] font-bold uppercase cursor-pointer shrink-0 ${
                settings.startMinimized
                  ? "border-[#EAEAEA] bg-[#EAEAEA] text-[#050505]"
                  : "border-[#262626] bg-[#0E0E0E] text-[#666666]"
              }`}
            >
              {settings.startMinimized ? t.armed : t.offline}
            </button>
          </div>
        </div>

        {/* Custom Monochrome / Manga Background Slot */}
        <div className="border border-[#262626] bg-[#050505] p-3 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-bold tracking-wider uppercase">
                {t.bgLayerTitle}
              </div>
              <div className="text-[10px] text-[#666666] uppercase mt-0.5">
                {settings.customBgDataUrl ? t.bgLoaded : t.bgNone}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="brutal-btn border border-[#EAEAEA] bg-[#0E0E0E] px-2.5 py-1 text-[10px] font-bold uppercase hover:bg-[#EAEAEA] hover:text-[#050505] cursor-pointer"
              >
                {t.loadImgBtn}
              </button>
              {settings.customBgDataUrl && (
                <button
                  type="button"
                  onClick={() => onUpdate({ ...settings, customBgDataUrl: null })}
                  className="brutal-btn border border-[#262626] bg-[#0E0E0E] px-2 py-1 text-[10px] text-[#666666] uppercase hover:border-[#991B1B] hover:bg-[#991B1B] hover:text-[#EAEAEA] cursor-pointer"
                >
                  {t.clrBtn}
                </button>
              )}
            </div>
          </div>

          <label className="block space-y-1.5">
            <div className="flex items-center justify-between text-[10px] text-[#666666] uppercase">
              <span>{t.bgOpacity}</span>
              <span className="text-[#EAEAEA] font-bold">{settings.customBgOpacity}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={20}
              step={1}
              value={settings.customBgOpacity}
              onChange={(e) =>
                onUpdate({ ...settings, customBgOpacity: Number(e.target.value) })
              }
              className="w-full cursor-pointer"
            />
          </label>
        </div>

        <div className="flex justify-end border-t border-[#262626] pt-3">
          <button
            type="button"
            autoFocus
            onClick={handleClose}
            className="brutal-btn border border-[#EAEAEA] bg-[#EAEAEA] px-4 py-1.5 text-[10px] font-bold tracking-widest text-[#050505] uppercase hover:bg-[#050505] hover:text-[#EAEAEA] cursor-pointer"
          >
            {t.doneBtn}
          </button>
        </div>
      </div>
    </dialog>
  );
}
