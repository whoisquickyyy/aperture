import { useEffect, useId, useRef, useState } from "react";
import { getAspectRatioLabel } from "../lib/aspectRatio";
import { getCopy } from "../lib/i18n";
import { listAudioDevices, listRunningProcesses } from "../lib/tauriBridge";
import type {
  AppLanguage,
  AudioDeviceInfo,
  DisplayPreset,
  MonitorInfo,
  PresetMonitorConfig,
} from "../types/display";

interface CaptureModalProps {
  isOpen: boolean;
  monitors: MonitorInfo[];
  language: AppLanguage;
  onClose: () => void;
  onSave: (preset: DisplayPreset) => void;
}

const DPI_OPTIONS = [100, 125, 150, 175, 200];
const HOTKEY_OPTIONS = [
  "",
  "Ctrl+Alt+1",
  "Ctrl+Alt+2",
  "Ctrl+Alt+3",
  "Ctrl+Alt+4",
  "Ctrl+Alt+5",
  "Ctrl+Alt+6",
  "Ctrl+Alt+7",
  "Ctrl+Alt+8",
  "Ctrl+Alt+9",
  "Ctrl+Alt+0",
];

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
  const [hotkey, setHotkey] = useState("");
  const [vibrance, setVibrance] = useState(50);
  const [audioDeviceId, setAudioDeviceId] = useState("");
  const [configs, setConfigs] = useState<PresetMonitorConfig[]>([]);
  const [runningProcs, setRunningProcs] = useState<string[]>([]);
  const [showProcPicker, setShowProcPicker] = useState(false);
  const [audioDevices, setAudioDevices] = useState<AudioDeviceInfo[]>([]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen) {
      setName("PRESET_" + String(Math.floor(Math.random() * 90 + 10)));
      setTriggerExe("");
      setHotkey("");
      setVibrance(50);
      setAudioDeviceId("");
      setShowProcPicker(false);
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
          scalingPercent: m.scalingPercent,
          hdrEnabled: Boolean(m.hdrEnabled),
          isPrimary: m.isPrimary,
          isActive: m.isActive,
        }))
      );
      void listAudioDevices().then(setAudioDevices).catch(() => setAudioDevices([]));
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen, monitors]);

  const handleOpenProcPicker = async () => {
    const procs = await listRunningProcesses();
    setRunningProcs(procs);
    setShowProcPicker((v) => !v);
  };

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
    const selectedAudio = audioDevices.find((d) => d.id === audioDeviceId);
    onSave({
      id: `preset-${crypto.randomUUID()}`,
      name: cleanName,
      monitors: configs,
      triggerExe: cleanExe,
      hotkey: hotkey || null,
      vibrancePercent: vibrance,
      audioDeviceId: selectedAudio ? selectedAudio.id : null,
      audioDeviceName: selectedAudio ? selectedAudio.name : null,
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
      className="w-full max-w-2xl border border-[#262626] bg-[#0E0E0E] text-[#EAEAEA] shadow-2xl"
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

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] tracking-widest text-[#666666] uppercase">
                {t.processHookLabel}
              </span>
              <button
                type="button"
                onClick={handleOpenProcPicker}
                className="text-[9px] text-[#EAEAEA] underline uppercase cursor-pointer"
              >
                {t.pickExeBtn}
              </button>
            </div>
            <input
              type="text"
              value={triggerExe}
              onChange={(e) => setTriggerExe(e.target.value)}
              placeholder="cs2.exe"
              className="w-full border border-[#262626] bg-[#050505] px-2.5 py-1.5 text-xs text-[#EAEAEA] focus:border-[#EAEAEA] focus:outline-none"
            />
            {showProcPicker && (
              <select
                aria-label="Pick running process"
                value=""
                onChange={(e) => {
                  if (e.target.value) setTriggerExe(e.target.value);
                  setShowProcPicker(false);
                }}
                className="w-full border border-[#EAEAEA] bg-[#050505] px-2 py-1 text-[10px] text-[#EAEAEA] focus:outline-none"
              >
                <option value="">-- SELECT RUNNING .EXE --</option>
                {runningProcs.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Hotkey, Vibrance, Audio row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border border-[#262626] bg-[#050505] p-3">
          <label className="block space-y-1">
            <span className="text-[10px] tracking-widest text-[#666666] uppercase">
              {t.hotkeyLabel}
            </span>
            <select
              value={hotkey}
              onChange={(e) => setHotkey(e.target.value)}
              className="w-full border border-[#262626] bg-[#0E0E0E] px-2 py-1 text-[10px] text-[#EAEAEA] uppercase focus:border-[#EAEAEA] focus:outline-none"
            >
              {HOTKEY_OPTIONS.map((hk) => (
                <option key={hk || "none"} value={hk}>
                  {hk || "NONE"}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <div className="flex items-center justify-between text-[10px] tracking-widest text-[#666666] uppercase">
              <span>{t.vibranceLabel}</span>
              <span className="text-[#EAEAEA] font-bold">{vibrance}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={vibrance}
              onChange={(e) => setVibrance(Number(e.target.value))}
              className="w-full cursor-pointer"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[10px] tracking-widest text-[#666666] uppercase">
              {t.audioLabel}
            </span>
            <select
              value={audioDeviceId}
              onChange={(e) => setAudioDeviceId(e.target.value)}
              className="w-full border border-[#262626] bg-[#0E0E0E] px-2 py-1 text-[10px] text-[#EAEAEA] uppercase focus:border-[#EAEAEA] focus:outline-none"
            >
              <option value="">{t.audioKeep}</option>
              {audioDevices.map((dev) => (
                <option key={dev.id} value={dev.id}>
                  {dev.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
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

                <div className="flex flex-wrap items-center gap-1.5">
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

                  {cfg.isActive && (
                    <>
                      <select
                        aria-label={`DPI scaling for ${cfg.friendlyName}`}
                        value={cfg.scalingPercent ?? 100}
                        onChange={(e) =>
                          updateConfig(idx, { scalingPercent: Number(e.target.value) })
                        }
                        className="border border-[#262626] bg-[#0E0E0E] px-1.5 py-1 text-[10px] text-[#EAEAEA] uppercase focus:border-[#EAEAEA] focus:outline-none"
                      >
                        {DPI_OPTIONS.map((dpi) => (
                          <option key={dpi} value={dpi}>
                            {dpi}%
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => updateConfig(idx, { hdrEnabled: !cfg.hdrEnabled })}
                        className={`brutal-btn border px-1.5 py-1 text-[10px] font-bold uppercase cursor-pointer ${
                          cfg.hdrEnabled
                            ? "border-[#EAEAEA] bg-[#EAEAEA] text-[#050505]"
                            : "border-[#262626] bg-[#0E0E0E] text-[#666666]"
                        }`}
                      >
                        HDR
                      </button>
                    </>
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
