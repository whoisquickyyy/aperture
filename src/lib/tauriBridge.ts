import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import type {
  AppSettings,
  AppStatePayload,
  AudioDeviceInfo,
  DisplayPreset,
  MonitorInfo,
} from "../types/display";

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

// Mock data for browser preview when outside Tauri runtime
let mockMonitors: MonitorInfo[] = [
  {
    id: "MON_01",
    index: 1,
    deviceName: "\\\\.\\DISPLAY1",
    friendlyName: "ASUS ROG PG259QN",
    width: 1920,
    height: 1080,
    refreshRate: 240,
    positionX: 0,
    positionY: 0,
    orientation: 0,
    scalingPercent: 100,
    isPrimary: true,
    isActive: true,
    availableModes: [
      { width: 1920, height: 1080, refreshRate: 240 },
      { width: 1920, height: 1080, refreshRate: 165 },
      { width: 1920, height: 1080, refreshRate: 144 },
      { width: 1280, height: 960, refreshRate: 240 },
      { width: 1280, height: 1024, refreshRate: 240 },
    ],
  },
  {
    id: "MON_02",
    index: 2,
    deviceName: "\\\\.\\DISPLAY2",
    friendlyName: "LG ULTRAGEAR 27GP850",
    width: 2560,
    height: 1440,
    refreshRate: 165,
    positionX: 1920,
    positionY: -180,
    orientation: 0,
    scalingPercent: 100,
    isPrimary: false,
    isActive: true,
    availableModes: [
      { width: 2560, height: 1440, refreshRate: 165 },
      { width: 2560, height: 1440, refreshRate: 144 },
      { width: 1920, height: 1080, refreshRate: 144 },
    ],
  },
  {
    id: "MON_03",
    index: 3,
    deviceName: "\\\\.\\DISPLAY3",
    friendlyName: "DELL P2419H (AUX)",
    width: 1920,
    height: 1080,
    refreshRate: 60,
    positionX: -1080,
    positionY: -220,
    orientation: 90,
    scalingPercent: 100,
    isPrimary: false,
    isActive: false,
    availableModes: [{ width: 1920, height: 1080, refreshRate: 60 }],
  },
];

let mockState: AppStatePayload = {
  presets: [
    {
      id: "preset-work-native",
      name: "WORK_NATIVE",
      triggerExe: null,
      createdAt: "2026-12-01T10:00:00Z",
      lastAppliedAt: "2026-12-07T00:45:00Z",
      monitors: [
        {
          deviceName: "\\\\.\\DISPLAY1",
          friendlyName: "ASUS ROG PG259QN",
          width: 1920,
          height: 1080,
          refreshRate: 240,
          positionX: 0,
          positionY: 0,
          orientation: 0,
          isPrimary: true,
          isActive: true,
        },
        {
          deviceName: "\\\\.\\DISPLAY2",
          friendlyName: "LG ULTRAGEAR 27GP850",
          width: 2560,
          height: 1440,
          refreshRate: 165,
          positionX: 1920,
          positionY: -180,
          orientation: 0,
          isPrimary: false,
          isActive: true,
        },
        {
          deviceName: "\\\\.\\DISPLAY3",
          friendlyName: "DELL P2419H (AUX)",
          width: 1920,
          height: 1080,
          refreshRate: 60,
          positionX: -1080,
          positionY: -220,
          orientation: 90,
          isPrimary: false,
          isActive: false,
        },
      ],
    },
    {
      id: "preset-cs2-stretched",
      name: "CS2_STRETCHED",
      triggerExe: "cs2.exe",
      createdAt: "2026-12-02T18:20:00Z",
      lastAppliedAt: null,
      monitors: [
        {
          deviceName: "\\\\.\\DISPLAY1",
          friendlyName: "ASUS ROG PG259QN",
          width: 1280,
          height: 960,
          refreshRate: 240,
          positionX: 0,
          positionY: 0,
          orientation: 0,
          isPrimary: true,
          isActive: true,
        },
        {
          deviceName: "\\\\.\\DISPLAY2",
          friendlyName: "LG ULTRAGEAR 27GP850",
          width: 2560,
          height: 1440,
          refreshRate: 165,
          positionX: 1280,
          positionY: -180,
          orientation: 0,
          isPrimary: false,
          isActive: true,
        },
      ],
    },
    {
      id: "preset-valorant-comp",
      name: "VALORANT_COMP",
      triggerExe: "valorant-win64-shipping.exe",
      createdAt: "2026-12-03T12:10:00Z",
      lastAppliedAt: null,
      monitors: [
        {
          deviceName: "\\\\.\\DISPLAY1",
          friendlyName: "ASUS ROG PG259QN",
          width: 1920,
          height: 1080,
          refreshRate: 240,
          positionX: 0,
          positionY: 0,
          orientation: 0,
          isPrimary: true,
          isActive: true,
        },
        {
          deviceName: "\\\\.\\DISPLAY2",
          friendlyName: "LG ULTRAGEAR 27GP850",
          width: 2560,
          height: 1440,
          refreshRate: 165,
          positionX: 1920,
          positionY: -180,
          orientation: 0,
          isPrimary: false,
          isActive: true,
        },
      ],
    },
    {
      id: "preset-fortnite-perf",
      name: "FORTNITE_PERF",
      triggerExe: "fortniteclient-win64-shipping.exe",
      createdAt: "2026-12-03T12:10:00Z",
      lastAppliedAt: null,
      monitors: [
        {
          deviceName: "\\\\.\\DISPLAY1",
          friendlyName: "ASUS ROG PG259QN",
          width: 1600,
          height: 900,
          refreshRate: 240,
          positionX: 0,
          positionY: 0,
          orientation: 0,
          isPrimary: true,
          isActive: true,
        },
        {
          deviceName: "\\\\.\\DISPLAY2",
          friendlyName: "LG ULTRAGEAR 27GP850",
          width: 2560,
          height: 1440,
          refreshRate: 165,
          positionX: 1600,
          positionY: -180,
          orientation: 0,
          isPrimary: false,
          isActive: true,
        },
      ],
    },
    {
      id: "preset-pubg-comp",
      name: "PUBG_COMP",
      triggerExe: "tslgame.exe",
      createdAt: "2026-12-03T12:10:00Z",
      lastAppliedAt: null,
      monitors: [
        {
          deviceName: "\\\\.\\DISPLAY1",
          friendlyName: "ASUS ROG PG259QN",
          width: 1728,
          height: 1080,
          refreshRate: 240,
          positionX: 0,
          positionY: 0,
          orientation: 0,
          isPrimary: true,
          isActive: true,
        },
        {
          deviceName: "\\\\.\\DISPLAY2",
          friendlyName: "LG ULTRAGEAR 27GP850",
          width: 2560,
          height: 1440,
          refreshRate: 165,
          positionX: 1728,
          positionY: -180,
          orientation: 0,
          isPrimary: false,
          isActive: true,
        },
      ],
    },
  ],
  settings: {
    customBgDataUrl: null,
    customBgOpacity: 10,
    processWatcherEnabled: true,
    switchCount: 42,
    activePresetId: "preset-work-native",
  },
};

let previousMockSnapshot: { monitors: MonitorInfo[]; activePresetId: string | null } | null = null;

export async function getMonitors(): Promise<MonitorInfo[]> {
  if (isTauriRuntime()) {
    return invoke<MonitorInfo[]>("get_monitors");
  }
  return structuredClone(mockMonitors);
}

export async function getAppState(): Promise<AppStatePayload> {
  if (isTauriRuntime()) {
    return invoke<AppStatePayload>("get_app_state");
  }
  return structuredClone(mockState);
}

export async function savePreset(preset: DisplayPreset): Promise<AppStatePayload> {
  if (isTauriRuntime()) {
    return invoke<AppStatePayload>("save_preset", { preset });
  }
  const idx = mockState.presets.findIndex((p) => p.id === preset.id);
  if (idx >= 0) {
    mockState.presets[idx] = preset;
  } else {
    mockState.presets.push(preset);
  }
  return structuredClone(mockState);
}

export async function deletePreset(presetId: string): Promise<AppStatePayload> {
  if (isTauriRuntime()) {
    return invoke<AppStatePayload>("delete_preset", { presetId });
  }
  mockState.presets = mockState.presets.filter((p) => p.id !== presetId);
  if (mockState.settings.activePresetId === presetId) {
    mockState.settings.activePresetId = null;
  }
  return structuredClone(mockState);
}

export async function applyPreset(presetId: string): Promise<AppStatePayload> {
  if (isTauriRuntime()) {
    return invoke<AppStatePayload>("apply_preset", { presetId });
  }
  const preset = mockState.presets.find((p) => p.id === presetId);
  if (!preset) throw new Error("Preset not found");
  previousMockSnapshot = {
    monitors: structuredClone(mockMonitors),
    activePresetId: mockState.settings.activePresetId,
  };
  mockMonitors = mockMonitors.map((m) => {
    const cfg = preset.monitors.find((pm) => pm.deviceName === m.deviceName);
    if (!cfg) return m;
    return {
      ...m,
      width: cfg.width,
      height: cfg.height,
      refreshRate: cfg.refreshRate,
      positionX: cfg.positionX,
      positionY: cfg.positionY,
      orientation: cfg.orientation,
      isPrimary: cfg.isPrimary,
      isActive: cfg.isActive,
    };
  });
  mockState.settings.activePresetId = presetId;
  mockState.settings.switchCount += 1;
  preset.lastAppliedAt = new Date().toISOString();
  return structuredClone(mockState);
}

export async function confirmPendingDisplay(): Promise<void> {
  if (isTauriRuntime()) {
    return invoke("confirm_display_change");
  }
  previousMockSnapshot = null;
}

export async function rollbackDisplayChange(): Promise<AppStatePayload> {
  if (isTauriRuntime()) {
    return invoke<AppStatePayload>("rollback_display_change");
  }
  if (previousMockSnapshot) {
    mockMonitors = previousMockSnapshot.monitors;
    mockState.settings.activePresetId = previousMockSnapshot.activePresetId;
    previousMockSnapshot = null;
  }
  return structuredClone(mockState);
}

export async function updateSettings(settings: AppSettings): Promise<AppStatePayload> {
  if (isTauriRuntime()) {
    return invoke<AppStatePayload>("update_settings", { settings });
  }
  mockState.settings = settings;
  return structuredClone(mockState);
}

export async function restoreDefaultPresets(): Promise<AppStatePayload> {
  if (isTauriRuntime()) {
    return invoke<AppStatePayload>("restore_default_presets");
  }
  return structuredClone(mockState);
}

export async function listRunningProcesses(): Promise<string[]> {
  if (isTauriRuntime()) {
    return invoke<string[]>("list_running_processes");
  }
  return ["cs2.exe", "dota2.exe", "valorant-win64-shipping.exe", "tslgame.exe", "discord.exe"];
}

export async function listAudioDevices(): Promise<AudioDeviceInfo[]> {
  if (isTauriRuntime()) {
    return invoke<AudioDeviceInfo[]>("list_audio_devices");
  }
  return [
    { id: "mock-headphones", name: "HyperX Cloud II Wireless", isDefault: true },
    { id: "mock-speakers", name: "Realtek Digital Output", isDefault: false },
  ];
}

export async function subscribeDisplayEvents(
  onStateChanged: (payload: AppStatePayload) => void
): Promise<UnlistenFn> {
  if (isTauriRuntime()) {
    return listen<AppStatePayload>("aperture://state-updated", (event) => {
      onStateChanged(event.payload);
    });
  }
  return () => {};
}
