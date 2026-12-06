use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Manager};

use crate::models::AppStatePayload;

const TRAY_ID: &str = "aperture-tray";

pub fn build_tray_menu(
    app: &AppHandle,
    state: &AppStatePayload,
) -> tauri::Result<Menu<tauri::Wry>> {
    let show_item = MenuItem::with_id(app, "show_window", "SHOW_APERTURE", true, None::<&str>)?;
    let sep1 = PredefinedMenuItem::separator(app)?;
    let sep2 = PredefinedMenuItem::separator(app)?;
    let quit_item = MenuItem::with_id(app, "quit_app", "QUIT_APERTURE", true, None::<&str>)?;

    let menu = Menu::new(app)?;
    menu.append(&show_item)?;
    menu.append(&sep1)?;

    if state.presets.is_empty() {
        let empty = MenuItem::with_id(app, "no_presets", "NO_PRESETS_SAVED", false, None::<&str>)?;
        menu.append(&empty)?;
    } else {
        for preset in &state.presets {
            let is_active = state.settings.active_preset_id.as_deref() == Some(&preset.id);
            let label = if is_active {
                format!("● {} [ACTIVE]", preset.name)
            } else {
                format!("○ {}", preset.name)
            };
            let item = MenuItem::with_id(
                app,
                format!("preset:{}", preset.id),
                label,
                true,
                None::<&str>,
            )?;
            menu.append(&item)?;
        }
    }

    menu.append(&sep2)?;
    menu.append(&quit_item)?;
    Ok(menu)
}

pub fn init_tray(app: &AppHandle, initial_state: &AppStatePayload) -> tauri::Result<()> {
    let menu = build_tray_menu(app, initial_state)?;
    let icon = app
        .default_window_icon()
        .cloned()
        .expect("default window icon must exist");

    TrayIconBuilder::with_id(TRAY_ID)
        .icon(icon)
        .tooltip("APERTURE // DISPLAY_CONTROL")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                let app = tray.app_handle();
                if let Some(win) = app.get_webview_window("main") {
                    let _ = win.show();
                    let _ = win.unminimize();
                    let _ = win.set_focus();
                }
            }
        })
        .on_menu_event(|app, event| {
            let id = event.id.as_ref();
            if id == "show_window" {
                if let Some(win) = app.get_webview_window("main") {
                    let _ = win.show();
                    let _ = win.unminimize();
                    let _ = win.set_focus();
                }
            } else if id == "quit_app" {
                app.exit(0);
            } else if let Some(preset_id) = id.strip_prefix("preset:") {
                let preset_id = preset_id.to_string();
                let handle = app.clone();
                tauri::async_runtime::spawn(async move {
                    let _ = crate::apply_preset_internal(&handle, &preset_id, false);
                });
            }
        })
        .build(app)?;

    Ok(())
}

pub fn refresh_tray_menu(app: &AppHandle, state: &AppStatePayload) {
    if let Some(tray) = app.tray_by_id(TRAY_ID) {
        if let Ok(menu) = build_tray_menu(app, state) {
            let _ = tray.set_menu(Some(menu));
        }
    }
}
