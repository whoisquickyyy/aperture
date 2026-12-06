export interface DisplayMode {
  width: number;
  height: number;
  refreshRate: number;
}

export interface MonitorInfo {
  id: string;
  index: number;
  deviceName: string;
  friendlyName: string;
  width: number;
  height: number;
  refreshRate: number;
  positionX: number;
  positionY: number;
  orientation: number;
  scalingPercent: number;
  hdrEnabled?: boolean;
  isPrimary: boolean;
  isActive: boolean;
  availableModes: DisplayMode[];
}

export interface PresetMonitorConfig {
  deviceName: string;
  friendlyName: string;
  width: number;
  height: number;
  refreshRate: number;
  positionX: number;
  positionY: number;
  orientation: number;
  scalingPercent?: number;
  hdrEnabled?: boolean;
  isPrimary: boolean;
  isActive: boolean;
}

export interface DisplayPreset {
  id: string;
  name: string;
  monitors: PresetMonitorConfig[];
  triggerExe: string | null;
  hotkey?: string | null;
  vibrancePercent?: number | null;
  audioDeviceId?: string | null;
  audioDeviceName?: string | null;
  createdAt: string;
  lastAppliedAt: string | null;
}

export interface AudioDeviceInfo {
  id: string;
  name: string;
  isDefault: boolean;
}

export type AppLanguage = "en" | "ru";

export interface AppSettings {
  customBgDataUrl: string | null;
  customBgOpacity: number;
  processWatcherEnabled: boolean;
  switchCount: number;
  activePresetId: string | null;
  language?: AppLanguage;
  autostartEnabled?: boolean;
  startMinimized?: boolean;
}

export interface AppStatePayload {
  presets: DisplayPreset[];
  settings: AppSettings;
}
