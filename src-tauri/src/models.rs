use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DisplayMode {
    pub width: u32,
    pub height: u32,
    pub refresh_rate: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MonitorInfo {
    pub id: String,
    pub index: usize,
    pub device_name: String,
    pub friendly_name: String,
    pub width: u32,
    pub height: u32,
    pub refresh_rate: u32,
    pub position_x: i32,
    pub position_y: i32,
    pub orientation: u32,
    pub scaling_percent: u32,
    pub is_primary: bool,
    pub is_active: bool,
    pub available_modes: Vec<DisplayMode>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PresetMonitorConfig {
    pub device_name: String,
    pub friendly_name: String,
    pub width: u32,
    pub height: u32,
    pub refresh_rate: u32,
    pub position_x: i32,
    pub position_y: i32,
    pub orientation: u32,
    pub is_primary: bool,
    pub is_active: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DisplayPreset {
    pub id: String,
    pub name: String,
    pub monitors: Vec<PresetMonitorConfig>,
    pub trigger_exe: Option<String>,
    pub created_at: String,
    pub last_applied_at: Option<String>,
}

fn default_language() -> String {
    "ru".to_string()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub custom_bg_data_url: Option<String>,
    pub custom_bg_opacity: u8,
    pub process_watcher_enabled: bool,
    pub switch_count: u64,
    pub active_preset_id: Option<String>,
    #[serde(default = "default_language")]
    pub language: String,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            custom_bg_data_url: None,
            custom_bg_opacity: 10,
            process_watcher_enabled: true,
            switch_count: 0,
            active_preset_id: None,
            language: default_language(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct AppStatePayload {
    pub presets: Vec<DisplayPreset>,
    pub settings: AppSettings,
}
