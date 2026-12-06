import { getCopy } from "../lib/i18n";
import type { AppLanguage, MonitorInfo } from "../types/display";

interface MonitorMapProps {
  monitors: MonitorInfo[];
  language: AppLanguage;
  onRefresh: () => void;
  isRefreshing: boolean;
}

export function MonitorMap({
  monitors,
  language,
  onRefresh,
  isRefreshing,
}: MonitorMapProps) {
  const t = getCopy(language);

  const bounds = monitors.reduce(
    (acc, m) => {
      const w = m.orientation === 90 || m.orientation === 270 ? m.height : m.width;
      const h = m.orientation === 90 || m.orientation === 270 ? m.width : m.height;
      return {
        minX: Math.min(acc.minX, m.positionX),
        minY: Math.min(acc.minY, m.positionY),
        maxX: Math.max(acc.maxX, m.positionX + w),
        maxY: Math.max(acc.maxY, m.positionY + h),
      };
    },
    { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }
  );

  const totalW = Math.max(1, bounds.maxX - bounds.minX);
  const totalH = Math.max(1, bounds.maxY - bounds.minY);

  return (
    <section className="border border-[#262626] bg-[#0E0E0E]/90 p-3 relative">
      <span className="absolute -top-2 -left-1.5 text-[11px] text-[#666666] select-none pointer-events-none">+</span>
      <span className="absolute -top-2 -right-1.5 text-[11px] text-[#666666] select-none pointer-events-none">+</span>
      <span className="absolute -bottom-2 -left-1.5 text-[11px] text-[#666666] select-none pointer-events-none">+</span>
      <span className="absolute -bottom-2 -right-1.5 text-[11px] text-[#666666] select-none pointer-events-none">+</span>

      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold tracking-[0.16em] text-[#EAEAEA] uppercase">
            {t.topologyTitle}
          </span>
          <span className="text-[10px] text-[#666666] uppercase">
            [{monitors.filter((m) => m.isActive).length}/{monitors.length} {t.online}]
          </span>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="brutal-btn border border-[#262626] bg-[#050505] px-2.5 py-1 text-[10px] font-semibold tracking-widest text-[#EAEAEA] uppercase hover:bg-[#EAEAEA] hover:text-[#050505] disabled:opacity-40 cursor-pointer"
        >
          {isRefreshing ? t.pollingBtn : t.pollBtn}
        </button>
      </div>

      <div className="relative w-full h-44 border border-[#262626] bg-[#050505] overflow-hidden flex items-center justify-center p-4">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(to right, #262626 1px, transparent 1px), linear-gradient(to bottom, #262626 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        {monitors.length === 0 ? (
          <div className="text-xs text-[#666666] tracking-widest uppercase">
            {t.noMonitors}
          </div>
        ) : (
          <div className="relative w-full h-full max-w-[780px]">
            {monitors.map((mon) => {
              const effW =
                mon.orientation === 90 || mon.orientation === 270 ? mon.height : mon.width;
              const effH =
                mon.orientation === 90 || mon.orientation === 270 ? mon.width : mon.height;

              const leftPct = ((mon.positionX - bounds.minX) / totalW) * 100;
              const topPct = ((mon.positionY - bounds.minY) / totalH) * 100;
              const widthPct = (effW / totalW) * 100;
              const heightPct = (effH / totalH) * 100;

              return (
                <div
                  key={mon.deviceName}
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    width: `${widthPct}%`,
                    height: `${heightPct}%`,
                  }}
                  className="absolute p-1 transition-all duration-75"
                >
                  <div
                    className={`w-full h-full border flex flex-col justify-between p-2 relative overflow-hidden ${
                      mon.isActive
                        ? mon.isPrimary
                          ? "border-[#EAEAEA] bg-[#0E0E0E]/95"
                          : "border-[#666666] bg-[#0E0E0E]/90"
                        : "border-[#262626] hatch-inactive opacity-75"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[10px] leading-none">
                      <span className="font-bold tracking-wider text-[#EAEAEA] truncate uppercase">
                        {mon.id}: {mon.isActive ? `${mon.width}x${mon.height} @ ${mon.refreshRate}HZ` : t.offline}
                      </span>
                      {mon.isPrimary && mon.isActive && (
                        <span className="bg-[#EAEAEA] text-[#050505] px-1 py-0.5 text-[9px] font-bold tracking-widest uppercase shrink-0">
                          PRI
                        </span>
                      )}
                    </div>

                    <div className="flex items-end justify-between gap-1 text-[9px] text-[#666666] uppercase leading-tight">
                      <span className="truncate">{mon.friendlyName}</span>
                      <span className="shrink-0">
                        {mon.isActive
                          ? `${mon.scalingPercent}% // ${mon.orientation}°`
                          : t.disabled}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
