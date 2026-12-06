import { useEffect, useId, useRef, useState } from "react";
import { getAspectRatioLabel } from "../lib/aspectRatio";
import { getCopy } from "../lib/i18n";
import type { AppLanguage, DisplayPreset, MonitorInfo, PresetMonitorConfig } from "../types/display";

interface CaptureModalProps {
  isOpen: boolean;
  monitors: MonitorInfo[];
  language: AppLanguage;
  onClose: () => void;
  onSave: (preset: DisplayPreset) => void;
}

export function CaptureModal({
  isOpen,
  monitors,
  language,
  onClose,
  onSave,
}: CaptureModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const t = getCopy(language);
  const [name, setName] = useState("NEW_PRESET");
  const [triggerExe, setTriggerExe] = useState("");
  const [configs, setConfigs] = useState<PresetMonitorConfig[]>([]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen) {
      setName("PRESET_" + String(Math.floor(Math.random() * 90 + 10)));
      setTriggerExe("");
      setConfigs(
        monitors.map((m) => ({
          deviceName: m.deviceName,
          friendlyName: m.friendlyName,
          width: m.width,
          height: m.height,
          refreshRate: m.refreshRate,
          positionX: m.positionX,
          positionY: m.positionY,
          orientation: m.orientation,
          isPrimary: m.isPrimary,
          isActive: m.isActive,
        }))
      );
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen, monitors]);

  const handleClose = () => {
    if (dialogRef.current) {
      dialogRef.current.returnValue = "";
    }
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim().toUpperCase().replace(/\s+/g, "_") || "UNTITLED_PRESET";
    const cleanExe = triggerExe.trim() ? triggerExe.trim().toLowerCase() : null;
    onSave({
      id: `preset-${crypto.randomUUID()}`,
      name: cleanName,
      monitors: configs,
      triggerExe: cleanExe,
      createdAt: new Date().toISOString(),
      lastAppliedAt: null,
    });
    handleClose();
  };

  const updateConfig = (idx: number, patch: Partial<PresetMonitorConfig>) => {
    setConfigs((prev) => prev.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      className="w-full max-w-xl border border-[#262626] bg-[#0E0E0E] text-[#EAEAEA] shadow-2xl"
    >
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#262626] pb-3">
          <h1 id={titleId} className="text-xs font-bold tracking-[0.18em] uppercase">
            {t.captureTitle}
          </h1>
          <button
            type="button"
            onClick={handleClose}
            className="brutal-btn border border-[#262626] px-2 py-0.5 text-[10px] text-[#666666] hover:bg-[#EAEAEA] hover:text-[#050505] cursor-pointer"
          >
            [ ESC ]
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-[10px] tracking-widest text-[#666666] uppercase">
              {t.presetIdLabel}
            </span>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value.toUpperCase())}
              placeholder="CS2_STRETCHED"
              className="w-full border border-[#262626] bg-[#050505] px-2.5 py-1.5 text-xs text-[#EAEAEA] uppercase focus:border-[#EAEAEA] focus:outline-none"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[10px] tracking-widest text-[#666666] uppercase">
              {t.processHookLabel}
            </span>
            <input
              type="text"
              value={triggerExe}
              onChange={(e) => setTriggerExe(e.target.value)}
              placeholder="cs2.exe"
              className="w-full border border-[#262626] bg-[#050505] px-2.5 py-1.5 text-xs text-[#EAEAEA] focus:border-[#EAEAEA] focus:outline-none"
            />
          </label>
        </div>

        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          <div className="text-[10px] tracking-widest text-[#666666] uppercase">
            {t.capturedOutputs} ({configs.length})
          </div>
          {configs.map((cfg, idx) => {
            const mon = monitors[idx];
            const modes = mon?.availableModes ?? [];
            return (
              <div
                key={cfg.deviceName}
                className="border border-[#262626] bg-[#050505] p-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase text-[#EAEAEA]">
                    MON_0{idx + 1} // {cfg.friendlyName}
                  </div>
                  <div className="text-[10px] text-[#666666] uppercase">
                    POS: ({cfg.positionX}, {cfg.positionY}) {cfg.isPrimary ? "// PRI" : ""}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {modes.length > 0 && cfg.isActive && (
                    <select
                      aria-label={`Resolution and refresh rate for ${cfg.friendlyName}`}
                      value={`${cfg.width}x${cfg.height}@${cfg.refreshRate}`}
                      onChange={(e) => {
                        const [res, hz] = e.target.value.split("@");
                        const [w, h] = res.split("x").map(Number);
                        updateConfig(idx, {
                          width: w,
                          height: h,
                          refreshRate: Number(hz),
                        });
                      }}
                      className="border border-[#262626] bg-[#0E0E0E] px-2 py-1 text-[10px] text-[#EAEAEA] uppercase focus:border-[#EAEAEA] focus:outline-none"
                    >
                      {modes.map((m) => (
                        <option
                          key={`${m.width}x${m.height}@${m.refreshRate}`}
                          value={`${m.width}x${m.height}@${m.refreshRate}`}
                        >
                          {m.width}x{m.height} [{getAspectRatioLabel(m.width, m.height)}] @ {m.refreshRate}HZ
                        </option>
                      ))}
                    </select>
                  )}

                  <button
                    type="button"
                    onClick={() => updateConfig(idx, { isActive: !cfg.isActive })}
                    className={`brutal-btn border px-2 py-1 text-[10px] font-bold uppercase cursor-pointer ${
                      cfg.isActive
                        ? "border-[#EAEAEA] bg-[#EAEAEA] text-[#050505]"
                        : "border-[#262626] bg-[#0E0E0E] text-[#666666]"
                    }`}
                  >
                    {cfg.isActive ? t.online : t.offline}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#262626] pt-3">
          <button
            type="button"
            onClick={handleClose}
            className="brutal-btn border border-[#262626] bg-[#050505] px-3 py-1.5 text-[10px] font-bold tracking-widest text-[#666666] uppercase hover:text-[#EAEAEA] hover:border-[#EAEAEA] cursor-pointer"
          >
            {t.abortBtn}
          </button>
          <button
            type="submit"
            className="brutal-btn border border-[#EAEAEA] bg-[#EAEAEA] px-4 py-1.5 text-[10px] font-bold tracking-widest text-[#050505] uppercase hover:bg-[#050505] hover:text-[#EAEAEA] cursor-pointer"
          >
            {t.commitBtn}
          </button>
        </div>
      </form>
    </dialog>
  );
}
