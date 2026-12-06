mod display;
mod models;
mod storage;
mod tray;
mod watcher;

use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, State};

use crate::display::{apply_monitor_configs, capture_current_snapshot, enumerate_monitors};
use crate::models::{AppSettings, AppStatePayload, DisplayPreset, MonitorInfo, PresetMonitorConfig};
use crate::storage::{build_default_game_presets, load_state, save_state};
use crate::tray::{init_tray, refresh_tray_menu};
use crate::watcher::spawn_process_watcher;

pub struct RollbackSnapshot {
    pub monitors: Vec<PresetMonitorConfig>,
    pub previous_preset_id: Option<String>,
}

pub struct ControllerState {
    pub data: AppStatePayload,
    pub pending_rollback: Option<RollbackSnapshot>,
}

pub struct SharedState(pub Mutex<ControllerState>);

#[tauri::command]
fn get_monitors() -> Result<Vec<MonitorInfo>, String> {
    enumerate_monitors()
}

#[tauri::command]
fn get_app_state(state: State<'_, SharedState>) -> Result<AppStatePayload, String> {
    let guard = state.0.lock().map_err(|_| "State lock poisoned".to_string())?;
    Ok(guard.data.clone())
}

#[tauri::command]
fn save_preset(
    app: AppHandle,
    state: State<'_, SharedState>,
    preset: DisplayPreset,
) -> Result<AppStatePayload, String> {
    let mut guard = state.0.lock().map_err(|_| "State lock poisoned".to_string())?;
    if let Some(existing) = guard.data.presets.iter_mut().find(|p| p.id == preset.id) {
        *existing = preset;
    } else {
        guard.data.presets.push(preset);
    }
    save_state(&app, &guard.data)?;
    refresh_tray_menu(&app, &guard.data);
    Ok(guard.data.clone())
}

#[tauri::command]
fn delete_preset(
    app: AppHandle,
    state: State<'_, SharedState>,
    preset_id: String,
) -> Result<AppStatePayload, String> {
    let mut guard = state.0.lock().map_err(|_| "State lock poisoned".to_string())?;
    guard.data.presets.retain(|p| p.id != preset_id);
    if guard.data.settings.active_preset_id.as_deref() == Some(&preset_id) {
        guard.data.settings.active_preset_id = None;
    }
    save_state(&app, &guard.data)?;
    refresh_tray_menu(&app, &guard.data);
    Ok(guard.data.clone())
}

pub fn apply_preset_internal(
    app: &AppHandle,
    preset_id: &str,
    store_rollback: bool,
) -> Result<AppStatePayload, String> {
    use tauri::Manager;
    let state = app.state::<SharedState>();

    let (monitors_to_apply, prev_preset_id) = {
        let guard = state.0.lock().map_err(|_| "State lock poisoned".to_string())?;
        let preset = guard
            .data
            .presets
            .iter()
            .find(|p| p.id == preset_id)
            .ok_or_else(|| "Preset not found".to_string())?;
        (
            preset.monitors.clone(),
            guard.data.settings.active_preset_id.clone(),
        )
    };

    let snapshot = if store_rollback {
        Some(capture_current_snapshot()?)
    } else {
        None
    };

    apply_monitor_configs(&monitors_to_apply)?;

    let mut guard = state.0.lock().map_err(|_| "State lock poisoned".to_string())?;
    if let Some(snap) = snapshot {
        guard.pending_rollback = Some(RollbackSnapshot {
            monitors: snap,
            previous_preset_id: prev_preset_id,
        });
    }
    guard.data.settings.active_preset_id = Some(preset_id.to_string());
    guard.data.settings.switch_count += 1;
    save_state(app, &guard.data)?;
    refresh_tray_menu(app, &guard.data);
    let _ = app.emit("aperture://state-updated", &guard.data);
    Ok(guard.data.clone())
}

#[tauri::command]
fn apply_preset(app: AppHandle, preset_id: String) -> Result<AppStatePayload, String> {
    apply_preset_internal(&app, &preset_id, true)
}

#[tauri::command]
fn confirm_display_change(state: State<'_, SharedState>) -> Result<(), String> {
    let mut guard = state.0.lock().map_err(|_| "State lock poisoned".to_string())?;
    guard.pending_rollback = None;
    Ok(())
}

#[tauri::command]
fn rollback_display_change(
    app: AppHandle,
    state: State<'_, SharedState>,
) -> Result<AppStatePayload, String> {
    let rollback = {
        let mut guard = state.0.lock().map_err(|_| "State lock poisoned".to_string())?;
        guard.pending_rollback.take()
    };

    if let Some(rb) = rollback {
        apply_monitor_configs(&rb.monitors)?;
        let mut guard = state.0.lock().map_err(|_| "State lock poisoned".to_string())?;
        guard.data.settings.active_preset_id = rb.previous_preset_id;
        save_state(&app, &guard.data)?;
        refresh_tray_menu(&app, &guard.data);
        return Ok(guard.data.clone());
    }

    let guard = state.0.lock().map_err(|_| "State lock poisoned".to_string())?;
    Ok(guard.data.clone())
}

#[tauri::command]
fn update_settings(
    app: AppHandle,
    state: State<'_, SharedState>,
    settings: AppSettings,
) -> Result<AppStatePayload, String> {
    let mut guard = state.0.lock().map_err(|_| "State lock poisoned".to_string())?;
    guard.data.settings = settings;
    save_state(&app, &guard.data)?;
    refresh_tray_menu(&app, &guard.data);
    Ok(guard.data.clone())
}

#[tauri::command]
fn restore_default_presets(
    app: AppHandle,
    state: State<'_, SharedState>,
) -> Result<AppStatePayload, String> {
    let defaults = build_default_game_presets();
    let mut guard = state.0.lock().map_err(|_| "State lock poisoned".to_string())?;
    for def in defaults {
        if !guard.data.presets.iter().any(|p| p.id == def.id) {
            guard.data.presets.push(def);
        }
    }
    save_state(&app, &guard.data)?;
    refresh_tray_menu(&app, &guard.data);
    Ok(guard.data.clone())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .setup(|app| {
            let mut initial_data = load_state(app.handle());
            if initial_data.presets.is_empty() {
                initial_data.presets = build_default_game_presets();
                if let Some(first) = initial_data.presets.first() {
                    initial_data.settings.active_preset_id = Some(first.id.clone());
                }
                let _ = save_state(app.handle(), &initial_data);
            }
            init_tray(app.handle(), &initial_data)?;

            app.manage(SharedState(Mutex::new(ControllerState {
                data: initial_data,
                pending_rollback: None,
            })));

            spawn_process_watcher(app.handle().clone());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_monitors,
            get_app_state,
            save_preset,
            delete_preset,
            apply_preset,
            confirm_display_change,
            rollback_display_change,
            update_settings,
            restore_default_presets,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
