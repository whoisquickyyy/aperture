use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

use crate::display::enumerate_monitors;
use crate::models::{AppStatePayload, DisplayPreset, MonitorInfo, PresetMonitorConfig};

const STATE_FILE_NAME: &str = "aperture_state.json";

pub fn state_file_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve AppData dir: {e}"))?;
    fs::create_dir_all(&dir).map_err(|e| format!("Failed to create AppData dir: {e}"))?;
    Ok(dir.join(STATE_FILE_NAME))
}

pub fn load_state(app: &AppHandle) -> AppStatePayload {
    let Ok(path) = state_file_path(app) else {
        return AppStatePayload::default();
    };
    if !path.exists() {
        return AppStatePayload::default();
    }
    match fs::read_to_string(&path) {
        Ok(raw) => serde_json::from_str(&raw).unwrap_or_default(),
        Err(_) => AppStatePayload::default(),
    }
}

pub fn save_state(app: &AppHandle, state: &AppStatePayload) -> Result<(), String> {
    let path = state_file_path(app)?;
    let tmp_path = path.with_extension("json.tmp");
    let json = serde_json::to_string_pretty(state)
        .map_err(|e| format!("Failed to serialize state: {e}"))?;
    fs::write(&tmp_path, json).map_err(|e| format!("Failed to write temp state: {e}"))?;
    fs::rename(&tmp_path, &path).map_err(|e| format!("Failed to commit state file: {e}"))?;
    Ok(())
}

fn pick_mode(mon: &MonitorInfo, target_w: u32, target_h: u32) -> (u32, u32, u32) {
    if let Some(m) = mon
        .available_modes
        .iter()
        .find(|m| m.width == target_w && m.height == target_h)
    {
        return (m.width, m.height, m.refresh_rate);
    }
    // Fallback to highest refresh rate at native/current resolution
    if let Some(m) = mon
        .available_modes
        .iter()
        .find(|m| m.width == mon.width && m.height == mon.height)
    {
        return (m.width, m.height, m.refresh_rate);
    }
    (mon.width, mon.height, mon.refresh_rate)
}

fn make_preset(
    id: &str,
    name: &str,
    trigger_exe: Option<&str>,
    hotkey: Option<&str>,
    vibrance_percent: Option<u8>,
    monitors: &[MonitorInfo],
    target_res: Option<(u32, u32)>,
    disable_secondary: bool,
) -> DisplayPreset {
    let configs = monitors
        .iter()
        .map(|m| {
            let is_primary = m.is_primary || monitors.len() == 1;
            let is_active = if disable_secondary && !is_primary {
                false
            } else {
                m.is_active
            };
            let (w, h, hz) = if is_primary {
                if let Some((tw, th)) = target_res {
                    pick_mode(m, tw, th)
                } else {
                    (m.width, m.height, m.refresh_rate)
                }
            } else {
                (m.width, m.height, m.refresh_rate)
            };

            PresetMonitorConfig {
                device_name: m.device_name.clone(),
                friendly_name: m.friendly_name.clone(),
                width: w,
                height: h,
                refresh_rate: hz,
                position_x: m.position_x,
                position_y: m.position_y,
                orientation: m.orientation,
                scaling_percent: Some(m.scaling_percent),
                hdr_enabled: Some(m.hdr_enabled),
                is_primary: m.is_primary,
                is_active,
            }
        })
        .collect();

    DisplayPreset {
        id: id.to_string(),
        name: name.to_string(),
        monitors: configs,
        trigger_exe: trigger_exe.map(|s| s.to_string()),
        hotkey: hotkey.map(|s| s.to_string()),
        vibrance_percent,
        audio_device_id: None,
        audio_device_name: None,
        created_at: "2026-12-07T00:00:00Z".to_string(),
        last_applied_at: None,
    }
}

pub fn build_default_game_presets() -> Vec<DisplayPreset> {
    let monitors = enumerate_monitors().unwrap_or_default();
    if monitors.is_empty() {
        return Vec::new();
    }

    vec![
        make_preset(
            "preset-work-native",
            "WORK_NATIVE",
            None,
            Some("Ctrl+Alt+0"),
            Some(50),
            &monitors,
            None,
            false,
        ),
        make_preset(
            "preset-cs2-stretched",
            "CS2_STRETCHED",
            Some("cs2.exe"),
            Some("Ctrl+Alt+1"),
            Some(85),
            &monitors,
            Some((1280, 960)),
            false,
        ),
        make_preset(
            "preset-valorant-comp",
            "VALORANT_COMP",
            Some("valorant-win64-shipping.exe"),
            Some("Ctrl+Alt+2"),
            Some(80),
            &monitors,
            Some((1920, 1080)),
            false,
        ),
        make_preset(
            "preset-fortnite-perf",
            "FORTNITE_PERF",
            Some("fortniteclient-win64-shipping.exe"),
            Some("Ctrl+Alt+3"),
            Some(75),
            &monitors,
            Some((1920, 1080)),
            false,
        ),
        make_preset(
            "preset-pubg-comp",
            "PUBG_COMP",
            Some("tslgame.exe"),
            Some("Ctrl+Alt+4"),
            Some(80),
            &monitors,
            Some((1728, 1080)),
            false,
        ),
    ]
}
