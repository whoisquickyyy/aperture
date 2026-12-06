import { relaunch } from "@tauri-apps/plugin-process";
import { check, type Update } from "@tauri-apps/plugin-updater";
import { isTauriRuntime } from "./tauriBridge";

export interface UpdateState {
  available: boolean;
  version: string | null;
  updateObj: Update | null;
}

export async function checkForAppUpdate(): Promise<UpdateState> {
  if (!isTauriRuntime()) {
    return { available: false, version: null, updateObj: null };
  }
  try {
    const update = await check();
    if (update?.available) {
      return {
        available: true,
        version: update.version,
        updateObj: update,
      };
    }
  } catch {
    // Offline or no published release yet — fail silently
  }
  return { available: false, version: null, updateObj: null };
}

export async function installAppUpdate(
  update: Update,
  onProgress?: (pct: number) => void
): Promise<void> {
  let downloaded = 0;
  let total = 0;

  await update.downloadAndInstall((event) => {
    if (event.event === "Started") {
      total = event.data.contentLength ?? 0;
    } else if (event.event === "Progress") {
      downloaded += event.data.chunkLength;
      if (total > 0 && onProgress) {
        onProgress(Math.min(100, Math.round((downloaded / total) * 100)));
      }
    } else if (event.event === "Finished" && onProgress) {
      onProgress(100);
    }
  });

  await relaunch();
}
