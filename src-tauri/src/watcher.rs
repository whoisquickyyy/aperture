use std::collections::HashSet;
use std::thread;
use std::time::Duration;
use tauri::{AppHandle, Emitter, Manager};

use crate::display::{apply_monitor_configs, capture_current_snapshot};
use crate::models::PresetMonitorConfig;
use crate::storage::save_state;
use crate::tray::refresh_tray_menu;
use crate::SharedState;

#[cfg(windows)]
pub fn list_running_exes() -> HashSet<String> {
    use std::mem::size_of;
    use windows::Win32::Foundation::CloseHandle;
    use windows::Win32::System::Diagnostics::ToolHelp::{
        CreateToolhelp32Snapshot, Process32FirstW, Process32NextW, PROCESSENTRY32W,
        TH32CS_SNAPPROCESS,
    };

    let mut exes = HashSet::new();
    unsafe {
        let Ok(snapshot) = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0) else {
            return exes;
        };

        let mut entry = PROCESSENTRY32W {
            dwSize: size_of::<PROCESSENTRY32W>() as u32,
            ..Default::default()
        };

        if Process32FirstW(snapshot, &mut entry).is_ok() {
            loop {
                let len = entry
                    .szExeFile
                    .iter()
                    .position(|&c| c == 0)
                    .unwrap_or(entry.szExeFile.len());
                let name = String::from_utf16_lossy(&entry.szExeFile[..len])
                    .trim()
                    .to_lowercase();
                if !name.is_empty() {
                    exes.insert(name);
                }

                if Process32NextW(snapshot, &mut entry).is_err() {
                    break;
                }
            }
        }

        let _ = CloseHandle(snapshot);
    }
    exes
}

#[cfg(not(windows))]
pub fn list_running_exes() -> HashSet<String> {
    HashSet::new()
}

pub fn list_running_processes_sorted() -> Vec<String> {
    let mut list: Vec<String> = list_running_exes().into_iter().collect();
    list.sort();
    list
}

struct ActiveHook {
    exe_name: String,
    previous_snapshot: Vec<PresetMonitorConfig>,
    previous_preset_id: Option<String>,
}

pub fn spawn_process_watcher(app: AppHandle) {
    thread::spawn(move || {
        let mut active_hook: Option<ActiveHook> = None;

        loop {
            thread::sleep(Duration::from_secs(2));

            let state_arc = app.state::<SharedState>();
            let (watcher_enabled, hooked_presets, current_active_preset) = {
                let guard = match state_arc.0.lock() {
                    Ok(g) => g,
                    Err(_) => continue,
                };
                let enabled = guard.data.settings.process_watcher_enabled;
                let hooks: Vec<(String, String, Vec<PresetMonitorConfig>)> = guard
                    .data
                    .presets
                    .iter()
                    .filter_map(|p| {
                        p.trigger_exe
                            .as_ref()
                            .map(|exe| (p.id.clone(), exe.to_lowercase(), p.monitors.clone()))
                    })
                    .collect();
                (enabled, hooks, guard.data.settings.active_preset_id.clone())
            };

            if !watcher_enabled {
                active_hook = None;
                continue;
            }

            let running = list_running_exes();

            // If a hook is currently active, check if its process exited
            if let Some(ref hook) = active_hook {
                if !running.contains(&hook.exe_name) {
                    let stock_target = {
                        let guard = match state_arc.0.lock() {
                            Ok(g) => g,
                            Err(_) => {
                                active_hook = None;
                                continue;
                            }
                        };
                        guard
                            .data
                            .presets
                            .iter()
                            .find(|p| p.id == "preset-work-native" || (p.name == "WORK_NATIVE" && p.trigger_exe.is_none()))
                            .map(|p| (p.id.clone(), p.monitors.clone()))
                    };

                    let (restore_id, restore_monitors) = match stock_target {
                        Some((id, mons)) => (Some(id), mons),
                        None => (hook.previous_preset_id.clone(), hook.previous_snapshot.clone()),
                    };

                    if apply_monitor_configs(&restore_monitors).is_ok() {
                        // Also restore stock vibrance (50%) and audio device if WORK_NATIVE specifies one
                        let stock_extras = {
                            let guard = state_arc.0.lock().ok();
                            guard.as_ref().and_then(|g| {
                                g.data
                                    .presets
                                    .iter()
                                    .find(|p| p.id == "preset-work-native")
                                    .map(|p| (p.vibrance_percent, p.audio_device_id.clone()))
                            })
                        };
                        if let Some((vib, audio)) = stock_extras {
                            if let Some(v) = vib {
                                let _ = crate::vibrance::set_vibrance_percent(v);
                            }
                            if let Some(aid) = audio {
                                let _ = crate::audio::set_default_audio_device(&aid);
                            }
                        }
                        if let Ok(mut guard) = state_arc.0.lock() {
                            guard.data.settings.active_preset_id = restore_id;
                            guard.data.settings.switch_count += 1;
                            let _ = save_state(&app, &guard.data);
                            refresh_tray_menu(&app, &guard.data);
                            let _ = app.emit("aperture://state-updated", &guard.data);
                        }
                    }
                    active_hook = None;
                }
                continue;
            }

            // Otherwise, check if any hooked .exe just launched
            for (preset_id, exe_name, monitors) in hooked_presets {
                if running.contains(&exe_name) {
                    if let Ok(snapshot) = capture_current_snapshot() {
                        if apply_monitor_configs(&monitors).is_ok() {
                            let extras = {
                                let guard = state_arc.0.lock().ok();
                                guard.as_ref().and_then(|g| {
                                    g.data
                                        .presets
                                        .iter()
                                        .find(|p| p.id == preset_id)
                                        .map(|p| (p.vibrance_percent, p.audio_device_id.clone()))
                                })
                            };
                            if let Some((vib, audio)) = extras {
                                if let Some(v) = vib {
                                    let _ = crate::vibrance::set_vibrance_percent(v);
                                }
                                if let Some(aid) = audio {
                                    let _ = crate::audio::set_default_audio_device(&aid);
                                }
                            }
                            active_hook = Some(ActiveHook {
                                exe_name,
                                previous_snapshot: snapshot,
                                previous_preset_id: current_active_preset.clone(),
                            });
                            if let Ok(mut guard) = state_arc.0.lock() {
                                guard.data.settings.active_preset_id = Some(preset_id);
                                guard.data.settings.switch_count += 1;
                                let _ = save_state(&app, &guard.data);
                                refresh_tray_menu(&app, &guard.data);
                                let _ = app.emit("aperture://state-updated", &guard.data);
                            }
                        }
                    }
                    break;
                }
            }
        }
    });
}
