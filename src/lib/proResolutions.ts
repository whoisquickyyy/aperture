import type { AppLanguage, DisplayMode } from "../types/display";
import { getAspectRatioLabel } from "./aspectRatio";

export interface ResolutionOption {
  width: number;
  height: number;
  refreshRate: number;
  aspect: string;
  tag?: string;
}

interface ProSpec {
  width: number;
  height: number;
  tagEn: string;
  tagRu: string;
}

const PRO_SPECS_BY_EXE: Record<string, ProSpec[]> = {
  "cs2.exe": [
    { width: 1280, height: 960, tagEn: "PRO #1 STRETCHED", tagRu: "ТОП-1 РАСТЯГ" },
    { width: 1440, height: 1080, tagEn: "HD STRETCHED", tagRu: "HD РАСТЯГ" },
    { width: 1024, height: 768, tagEn: "CLASSIC 4:3", tagRu: "КЛАССИКА 4:3" },
    { width: 1920, height: 1080, tagEn: "NATIVE", tagRu: "НАТИВ" },
  ],
  "valorant-win64-shipping.exe": [
    { width: 1920, height: 1080, tagEn: "PRO STANDARD", tagRu: "ПРО СТАНДАРТ" },
    { width: 1680, height: 1050, tagEn: "16:10 STRETCH", tagRu: "16:10 РАСТЯГ" },
    { width: 1280, height: 960, tagEn: "4:3 STRETCH", tagRu: "4:3 РАСТЯГ" },
    { width: 2560, height: 1440, tagEn: "QHD", tagRu: "QHD" },
  ],
  "fortniteclient-win64-shipping.exe": [
    { width: 1920, height: 1080, tagEn: "PRO STANDARD", tagRu: "ПРО СТАНДАРТ" },
    { width: 1720, height: 1080, tagEn: "16:10 STRETCH", tagRu: "16:10 РАСТЯГ" },
    { width: 1440, height: 1080, tagEn: "4:3 STRETCH", tagRu: "4:3 РАСТЯГ" },
    { width: 1600, height: 900, tagEn: "MAX FPS", tagRu: "МАКС FPS" },
  ],
  "tslgame.exe": [
    { width: 1728, height: 1080, tagEn: "PRO STRETCHED", tagRu: "ПРО РАСТЯГ" },
    { width: 1440, height: 1080, tagEn: "PRO 4:3", tagRu: "ПРО 4:3" },
    { width: 1920, height: 1080, tagEn: "NATIVE", tagRu: "НАТИВ" },
    { width: 1280, height: 960, tagEn: "HIGH FPS", tagRu: "ВЫСОКИЙ FPS" },
  ],
};

export function buildResolutionOptions(
  triggerExe: string | null,
  currentWidth: number,
  currentHeight: number,
  currentHz: number,
  availableModes: DisplayMode[],
  language: AppLanguage
): ResolutionOption[] {
  const seen = new Set<string>();
  const options: ResolutionOption[] = [];

  const maxHz =
    availableModes.length > 0
      ? Math.max(...availableModes.map((m) => m.refreshRate))
      : currentHz;

  const pushOption = (w: number, h: number, hz: number, tag?: string) => {
    const key = `${w}x${h}@${hz}`;
    if (seen.has(key)) return;
    seen.add(key);
    options.push({
      width: w,
      height: h,
      refreshRate: hz,
      aspect: getAspectRatioLabel(w, h),
      tag,
    });
  };

  // 1. Curated pro resolutions for this game (if applicable)
  const exeKey = triggerExe?.toLowerCase() ?? "";
  const specs = PRO_SPECS_BY_EXE[exeKey] ?? [];
  for (const spec of specs) {
    const matchingMode = availableModes.find(
      (m) => m.width === spec.width && m.height === spec.height
    );
    const hz = matchingMode ? matchingMode.refreshRate : maxHz;
    pushOption(spec.width, spec.height, hz, language === "ru" ? spec.tagRu : spec.tagEn);
  }

  // 2. Current configured mode (in case it's custom)
  pushOption(currentWidth, currentHeight, currentHz);

  // 3. Hardware modes reported by Windows
  for (const m of availableModes) {
    pushOption(m.width, m.height, m.refreshRate);
  }

  return options;
}
