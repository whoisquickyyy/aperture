import { getAspectRatioLabel } from "../lib/aspectRatio";
import { getCopy } from "../lib/i18n";
import { buildResolutionOptions } from "../lib/proResolutions";
import type { AppLanguage, DisplayPreset, MonitorInfo } from "../types/display";

interface PresetCardProps {
  preset: DisplayPreset;
  monitors: MonitorInfo[];
  language: AppLanguage;
  isActive: boolean;
  isApplying: boolean;
  onInject: (presetId: string) => void;
  onDelete: (presetId: string) => void;
  onUpdatePreset: (updated: DisplayPreset) => void;
}

export function PresetCard({
  preset,
  monitors,
  language,
  isActive,
  isApplying,
  onInject,
  onDelete,
  onUpdatePreset,
}: PresetCardProps) {
  const t = getCopy(language);
  const activeMonitors = preset.monitors.filter((m) => m.isActive);
  const primary = activeMonitors.find((m) => m.isPrimary) ?? activeMonitors[0];
  const primaryAspect = primary ? getAspectRatioLabel(primary.width, primary.height) : "N/A";

  const livePrimaryMon =
    monitors.find((m) => m.deviceName === primary?.deviceName) ?? monitors[0];

  const resolutionOptions = primary
    ? buildResolutionOptions(
        preset.triggerExe,
        primary.width,
        primary.height,
        primary.refreshRate,
        livePrimaryMon?.availableModes ?? [],
        language
      )
    : [];

  const handlePrimaryModeChange = (value: string) => {
    if (!primary) return;
    const [res, hz] = value.split("@");
    const [w, h] = res.split("x").map(Number);
    const updatedMonitors = preset.monitors.map((m) =>
      m.deviceName === primary.deviceName
        ? { ...m, width: w, height: h, refreshRate: Number(hz) }
        : m
    );
    onUpdatePreset({ ...preset, monitors: updatedMonitors });
  };

  return (
    <article
      className={`relative border bg-[#0E0E0E]/95 p-3.5 flex flex-col justify-between gap-3 ${
        isActive ? "border-[#EAEAEA]" : "border-[#262626]"
      }`}
    >
      <span className="absolute -top-2 -left-1.5 text-[11px] text-[#666666] select-none pointer-events-none">+</span>
      <span className="absolute -top-2 -right-1.5 text-[11px] text-[#666666] select-none pointer-events-none">+</span>
      <span className="absolute -bottom-2 -left-1.5 text-[11px] text-[#666666] select-none pointer-events-none">+</span>
      <span className="absolute -bottom-2 -right-1.5 text-[11px] text-[#666666] select-none pointer-events-none">+</span>

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {isActive && (
              <span className="inline-block w-2 h-2 bg-[#991B1B] shrink-0" />
            )}
            <h3 className="text-sm font-bold tracking-[0.12em] text-[#EAEAEA] uppercase truncate">
              {preset.name}
            </h3>
          </div>
          <div className="mt-1 flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] text-[#666666] uppercase tracking-wider">
              {primary
                ? `${primary.width}×${primary.height} @ ${primary.refreshRate}HZ`
                : "NO_ACTIVE_OUTPUT"}
            </span>
            {primary && (
              <span className="border border-[#262626] bg-[#050505] px-1.5 py-0.5 text-[9px] font-bold tracking-widest text-[#EAEAEA] uppercase">
                {primaryAspect}
              </span>
            )}
            {activeMonitors.length > 1 && (
              <span className="text-[10px] text-[#666666] uppercase">
                (+{activeMonitors.length - 1} AUX)
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onDelete(preset.id)}
          aria-label={`Delete preset ${preset.name}`}
          className="brutal-btn border border-[#262626] bg-[#050505] px-1.5 py-0.5 text-[10px] text-[#666666] uppercase hover:border-[#991B1B] hover:bg-[#991B1B] hover:text-[#EAEAEA] cursor-pointer shrink-0"
          title="Delete Preset"
        >
          {t.delBtn}
        </button>
      </div>

      {/* Resolution picker for primary monitor */}
      {primary && resolutionOptions.length > 0 && (
        <label className="block">
          <select
            aria-label={`Select resolution for ${preset.name}`}
            value={`${primary.width}x${primary.height}@${primary.refreshRate}`}
            onChange={(e) => handlePrimaryModeChange(e.target.value)}
            className="w-full border border-[#262626] bg-[#050505] px-2 py-1.5 text-[10px] text-[#EAEAEA] uppercase tracking-wider focus:border-[#EAEAEA] focus:outline-none cursor-pointer"
          >
            {resolutionOptions.map((opt) => (
              <option
                key={`${opt.width}x${opt.height}@${opt.refreshRate}`}
                value={`${opt.width}x${opt.height}@${opt.refreshRate}`}
              >
                {opt.width}×{opt.height} [{opt.aspect}] @ {opt.refreshRate}HZ
                {opt.tag ? ` — ${opt.tag}` : ""}
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="border-t border-b border-[#262626] py-2 space-y-1">
        {preset.monitors.map((m, idx) => (
          <div
            key={m.deviceName}
            className="flex items-center justify-between text-[10px] uppercase tracking-wider"
          >
            <span className={m.isActive ? "text-[#EAEAEA]" : "text-[#666666] line-through"}>
              MON_0{idx + 1}
            </span>
            <span className={m.isActive ? "text-[#EAEAEA]" : "text-[#666666]"}>
              {m.isActive
                ? `${m.width}×${m.height} [${getAspectRatioLabel(m.width, m.height)}] // ${m.refreshRate}HZ`
                : t.disabled}
            </span>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] tracking-widest uppercase min-w-0">
          {preset.triggerExe ? (
            <span className="inline-flex items-center gap-1 border border-[#262626] bg-[#050505] px-1.5 py-0.5 text-[#EAEAEA] truncate">
              <span className="w-1.5 h-1.5 bg-[#991B1B] shrink-0" />
              {preset.triggerExe}
            </span>
          ) : (
            <span className="text-[#666666]">{t.hookManual}</span>
          )}
          {preset.hotkey && (
            <span className="border border-[#262626] bg-[#050505] px-1.5 py-0.5 text-[#666666]">
              {preset.hotkey}
            </span>
          )}
          {typeof preset.vibrancePercent === "number" && preset.vibrancePercent !== 50 && (
            <span className="border border-[#262626] bg-[#050505] px-1.5 py-0.5 text-[#666666]">
              VIB:{preset.vibrancePercent}%
            </span>
          )}
          {preset.audioDeviceName && (
            <span className="border border-[#262626] bg-[#050505] px-1.5 py-0.5 text-[#666666] truncate max-w-[110px]">
              SND:{preset.audioDeviceName}
            </span>
          )}
        </div>

        {isActive ? (
          <span className="border border-[#991B1B] bg-[#991B1B]/20 px-2.5 py-1 text-[10px] font-bold tracking-widest text-[#EAEAEA] uppercase shrink-0">
            {t.lockedActive}
          </span>
        ) : (
          <button
            type="button"
            disabled={isApplying}
            onClick={() => onInject(preset.id)}
            className="brutal-btn border border-[#EAEAEA] bg-[#050505] px-2.5 py-1 text-[10px] font-bold tracking-widest text-[#EAEAEA] uppercase hover:bg-[#EAEAEA] hover:text-[#050505] disabled:opacity-40 cursor-pointer shrink-0"
          >
            {isApplying ? "[ ... ]" : t.injectBtn}
          </button>
        )}
      </div>
    </article>
  );
}
