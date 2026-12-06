use std::collections::{BTreeSet, HashMap};
use std::mem::size_of;

use crate::models::{DisplayMode, MonitorInfo, PresetMonitorConfig};

#[cfg(windows)]
mod win_impl {
    use super::*;
    use windows::core::PCWSTR;
    use windows::Win32::Devices::Display::{
        DisplayConfigGetDeviceInfo, GetDisplayConfigBufferSizes, QueryDisplayConfig,
        DISPLAYCONFIG_DEVICE_INFO_GET_SOURCE_NAME, DISPLAYCONFIG_DEVICE_INFO_GET_TARGET_NAME,
        DISPLAYCONFIG_MODE_INFO, DISPLAYCONFIG_PATH_INFO, DISPLAYCONFIG_SOURCE_DEVICE_NAME,
        DISPLAYCONFIG_TARGET_DEVICE_NAME, QDC_ALL_PATHS,
    };
    use windows::Win32::Foundation::{ERROR_SUCCESS, HWND, POINTL};
    use windows::Win32::Graphics::Gdi::{
        ChangeDisplaySettingsExW, EnumDisplayDevicesW, EnumDisplaySettingsW, CDS_NORESET,
        CDS_SET_PRIMARY, CDS_TYPE, CDS_UPDATEREGISTRY, DEVMODEW, DEVMODE_DISPLAY_ORIENTATION,
        DISP_CHANGE_SUCCESSFUL, DISPLAY_DEVICEW, DMDO_180, DMDO_270, DMDO_90, DMDO_DEFAULT,
        DM_DISPLAYFREQUENCY, DM_DISPLAYORIENTATION, DM_PELSHEIGHT, DM_PELSWIDTH, DM_POSITION,
        ENUM_CURRENT_SETTINGS, ENUM_DISPLAY_SETTINGS_MODE, ENUM_REGISTRY_SETTINGS,
    };

    const DISPLAY_DEVICE_ATTACHED_TO_DESKTOP: u32 = 0x00000001;
    const DISPLAY_DEVICE_PRIMARY_DEVICE: u32 = 0x00000004;
    const DISPLAY_DEVICE_MIRRORING_DRIVER: u32 = 0x00000008;

    fn utf16_to_string(buf: &[u16]) -> String {
        let len = buf.iter().position(|&c| c == 0).unwrap_or(buf.len());
        String::from_utf16_lossy(&buf[..len]).trim().to_string()
    }

    fn to_wide(s: &str) -> Vec<u16> {
        s.encode_utf16().chain(std::iter::once(0)).collect()
    }

    fn orientation_to_deg(o: DEVMODE_DISPLAY_ORIENTATION) -> u32 {
        if o == DMDO_90 {
            90
        } else if o == DMDO_180 {
            180
        } else if o == DMDO_270 {
            270
        } else {
            0
        }
    }

    fn deg_to_orientation(deg: u32) -> DEVMODE_DISPLAY_ORIENTATION {
        match deg {
            90 => DMDO_90,
            180 => DMDO_180,
            270 => DMDO_270,
            _ => DMDO_DEFAULT,
        }
    }

    /// Queries Windows DisplayConfig (`QDC_ALL_PATHS`) to map GDI device names
    /// (e.g. `\\.\DISPLAY1`) to EDID monitor friendly names, including physically
    /// connected monitors that are currently disabled from the desktop.
    fn query_connected_friendly_names() -> HashMap<String, String> {
        let mut map = HashMap::new();
        unsafe {
            let mut path_count = 0u32;
            let mut mode_count = 0u32;
            if GetDisplayConfigBufferSizes(QDC_ALL_PATHS, &mut path_count, &mut mode_count)
                != ERROR_SUCCESS
            {
                return map;
            }

            let mut paths = vec![DISPLAYCONFIG_PATH_INFO::default(); path_count as usize];
            let mut modes = vec![DISPLAYCONFIG_MODE_INFO::default(); mode_count as usize];
            if QueryDisplayConfig(
                QDC_ALL_PATHS,
                &mut path_count,
                paths.as_mut_ptr(),
                &mut mode_count,
                modes.as_mut_ptr(),
                None,
            ) != ERROR_SUCCESS
            {
                return map;
            }

            for path in paths.iter().take(path_count as usize) {
                if !path.targetInfo.targetAvailable.as_bool() {
                    continue;
                }

                let mut src_name = DISPLAYCONFIG_SOURCE_DEVICE_NAME::default();
                src_name.header.r#type = DISPLAYCONFIG_DEVICE_INFO_GET_SOURCE_NAME;
                src_name.header.size = size_of::<DISPLAYCONFIG_SOURCE_DEVICE_NAME>() as u32;
                src_name.header.adapterId = path.sourceInfo.adapterId;
                src_name.header.id = path.sourceInfo.id;

                let mut tgt_name = DISPLAYCONFIG_TARGET_DEVICE_NAME::default();
                tgt_name.header.r#type = DISPLAYCONFIG_DEVICE_INFO_GET_TARGET_NAME;
                tgt_name.header.size = size_of::<DISPLAYCONFIG_TARGET_DEVICE_NAME>() as u32;
                tgt_name.header.adapterId = path.targetInfo.adapterId;
                tgt_name.header.id = path.targetInfo.id;

                if DisplayConfigGetDeviceInfo(&mut src_name.header) == 0
                    && DisplayConfigGetDeviceInfo(&mut tgt_name.header) == 0
                {
                    let gdi_name = utf16_to_string(&src_name.viewGdiDeviceName);
                    let friendly = utf16_to_string(&tgt_name.monitorFriendlyDeviceName);
                    if !gdi_name.is_empty() && !friendly.is_empty() {
                        map.entry(gdi_name).or_insert(friendly);
                    }
                }
            }
        }
        map
    }

    pub fn enumerate_monitors() -> Result<Vec<MonitorInfo>, String> {
        let friendly_map = query_connected_friendly_names();
        let mut monitors = Vec::new();
        let mut adapter_idx = 0u32;

        loop {
            let mut dd = DISPLAY_DEVICEW {
                cb: size_of::<DISPLAY_DEVICEW>() as u32,
                ..Default::default()
            };

            let ok = unsafe { EnumDisplayDevicesW(PCWSTR::null(), adapter_idx, &mut dd, 0) };
            if !ok.as_bool() {
                break;
            }
            adapter_idx += 1;

            if (dd.StateFlags & DISPLAY_DEVICE_MIRRORING_DRIVER) != 0 {
                continue;
            }

            let device_name = utf16_to_string(&dd.DeviceName);
            let adapter_desc = utf16_to_string(&dd.DeviceString);
            let is_active = (dd.StateFlags & DISPLAY_DEVICE_ATTACHED_TO_DESKTOP) != 0;
            let is_primary = (dd.StateFlags & DISPLAY_DEVICE_PRIMARY_DEVICE) != 0;

            let wide_dev = to_wide(&device_name);

            // Query attached monitor device string as fallback friendly name
            let mut mon_dd = DISPLAY_DEVICEW {
                cb: size_of::<DISPLAY_DEVICEW>() as u32,
                ..Default::default()
            };
            let has_monitor = unsafe {
                EnumDisplayDevicesW(PCWSTR(wide_dev.as_ptr()), 0, &mut mon_dd, 0).as_bool()
            };

            let has_friendly = friendly_map.contains_key(&device_name);

            // Skip virtual display adapters with no physical monitor attached and not active
            if !has_monitor && !has_friendly && !is_active {
                continue;
            }

            let friendly_name = friendly_map
                .get(&device_name)
                .cloned()
                .filter(|s| !s.is_empty())
                .or_else(|| {
                    if has_monitor {
                        let s = utf16_to_string(&mon_dd.DeviceString);
                        if !s.is_empty() && s != "Generic PnP Monitor" {
                            return Some(s);
                        }
                    }
                    None
                })
                .unwrap_or_else(|| {
                    if adapter_desc.is_empty() {
                        device_name.clone()
                    } else {
                        adapter_desc
                    }
                });

            let mut current_dm = DEVMODEW {
                dmSize: size_of::<DEVMODEW>() as u16,
                ..Default::default()
            };
            let mode_flag = if is_active {
                ENUM_CURRENT_SETTINGS
            } else {
                ENUM_REGISTRY_SETTINGS
            };

            let has_dm = unsafe {
                EnumDisplaySettingsW(PCWSTR(wide_dev.as_ptr()), mode_flag, &mut current_dm)
                    .as_bool()
            };

            let (width, height, refresh_rate, position_x, position_y, orientation) = if has_dm {
                unsafe {
                    (
                        current_dm.dmPelsWidth,
                        current_dm.dmPelsHeight,
                        current_dm.dmDisplayFrequency,
                        current_dm.Anonymous1.Anonymous2.dmPosition.x,
                        current_dm.Anonymous1.Anonymous2.dmPosition.y,
                        orientation_to_deg(current_dm.Anonymous1.Anonymous2.dmDisplayOrientation),
                    )
                }
            } else {
                (1920, 1080, 60, 0, 0, 0)
            };

            // Collect unique available display modes
            let mut mode_set = BTreeSet::new();
            let mut m_idx = 0u32;
            loop {
                let mut dm = DEVMODEW {
                    dmSize: size_of::<DEVMODEW>() as u16,
                    ..Default::default()
                };
                let got = unsafe {
                    EnumDisplaySettingsW(
                        PCWSTR(wide_dev.as_ptr()),
                        ENUM_DISPLAY_SETTINGS_MODE(m_idx),
                        &mut dm,
                    )
                    .as_bool()
                };
                if !got {
                    break;
                }
                m_idx += 1;
                if dm.dmPelsWidth >= 640 && dm.dmPelsHeight >= 480 && dm.dmDisplayFrequency >= 30 {
                    mode_set.insert((dm.dmPelsWidth, dm.dmPelsHeight, dm.dmDisplayFrequency));
                }
            }

            let mut available_modes: Vec<DisplayMode> = mode_set
                .into_iter()
                .map(|(w, h, hz)| DisplayMode {
                    width: w,
                    height: h,
                    refresh_rate: hz,
                })
                .collect();
            available_modes.sort_by(|a, b| {
                (b.width * b.height)
                    .cmp(&(a.width * a.height))
                    .then_with(|| b.refresh_rate.cmp(&a.refresh_rate))
            });

            let index = monitors.len() + 1;
            monitors.push(MonitorInfo {
                id: format!("MON_{index:02}"),
                index,
                device_name,
                friendly_name: friendly_name.to_uppercase(),
                width,
                height,
                refresh_rate,
                position_x,
                position_y,
                orientation,
                scaling_percent: 100,
                is_primary,
                is_active,
                available_modes,
            });
        }

        Ok(monitors)
    }

    pub fn apply_monitor_configs(configs: &[PresetMonitorConfig]) -> Result<(), String> {
        if configs.is_empty() {
            return Err("No monitor configurations in preset".into());
        }

        for cfg in configs {
            let wide_name = to_wide(&cfg.device_name);
            let mut dm = DEVMODEW {
                dmSize: size_of::<DEVMODEW>() as u16,
                ..Default::default()
            };

            if cfg.is_active {
                dm.dmFields = DM_PELSWIDTH
                    | DM_PELSHEIGHT
                    | DM_DISPLAYFREQUENCY
                    | DM_POSITION
                    | DM_DISPLAYORIENTATION;
                dm.dmPelsWidth = cfg.width;
                dm.dmPelsHeight = cfg.height;
                dm.dmDisplayFrequency = cfg.refresh_rate;
                dm.Anonymous1.Anonymous2.dmPosition = POINTL {
                    x: cfg.position_x,
                    y: cfg.position_y,
                };
                dm.Anonymous1.Anonymous2.dmDisplayOrientation =
                    deg_to_orientation(cfg.orientation);
            } else {
                dm.dmFields = DM_PELSWIDTH | DM_PELSHEIGHT | DM_POSITION;
                dm.dmPelsWidth = 0;
                dm.dmPelsHeight = 0;
                dm.Anonymous1.Anonymous2.dmPosition = POINTL {
                    x: cfg.position_x,
                    y: cfg.position_y,
                };
            }

            let mut flags = CDS_UPDATEREGISTRY | CDS_NORESET;
            if cfg.is_primary && cfg.is_active {
                flags |= CDS_SET_PRIMARY;
            }

            let res = unsafe {
                ChangeDisplaySettingsExW(
                    PCWSTR(wide_name.as_ptr()),
                    Some(&dm as *const DEVMODEW),
                    HWND::default(),
                    flags,
                    None,
                )
            };

            if res != DISP_CHANGE_SUCCESSFUL {
                return Err(format!(
                    "ChangeDisplaySettingsExW failed for {} with code {}",
                    cfg.device_name, res.0
                ));
            }
        }

        // Commit all staged display changes atomically
        let commit = unsafe {
            ChangeDisplaySettingsExW(PCWSTR::null(), None, HWND::default(), CDS_TYPE(0), None)
        };
        if commit != DISP_CHANGE_SUCCESSFUL {
            return Err(format!(
                "Display commit failed with code {}",
                commit.0
            ));
        }

        Ok(())
    }
}

#[cfg(not(windows))]
mod win_impl {
    use super::*;

    pub fn enumerate_monitors() -> Result<Vec<MonitorInfo>, String> {
        Ok(vec![])
    }

    pub fn apply_monitor_configs(_configs: &[PresetMonitorConfig]) -> Result<(), String> {
        Ok(())
    }
}

pub fn enumerate_monitors() -> Result<Vec<MonitorInfo>, String> {
    win_impl::enumerate_monitors()
}

pub fn capture_current_snapshot() -> Result<Vec<PresetMonitorConfig>, String> {
    let mons = enumerate_monitors()?;
    Ok(mons
        .into_iter()
        .map(|m| PresetMonitorConfig {
            device_name: m.device_name,
            friendly_name: m.friendly_name,
            width: m.width,
            height: m.height,
            refresh_rate: m.refresh_rate,
            position_x: m.position_x,
            position_y: m.position_y,
            orientation: m.orientation,
            is_primary: m.is_primary,
            is_active: m.is_active,
        })
        .collect())
}

pub fn apply_monitor_configs(configs: &[PresetMonitorConfig]) -> Result<(), String> {
    win_impl::apply_monitor_configs(configs)
}
