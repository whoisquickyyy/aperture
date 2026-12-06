use crate::models::AudioDeviceInfo;

#[cfg(windows)]
mod win_audio {
    use super::AudioDeviceInfo;
    use std::ffi::c_void;
    use windows::core::{GUID, HRESULT, PCWSTR};
    use windows::Win32::Devices::FunctionDiscovery::PKEY_Device_FriendlyName;
    use windows::Win32::Media::Audio::{
        eCommunications, eConsole, eMultimedia, eRender, IMMDeviceEnumerator, MMDeviceEnumerator,
        DEVICE_STATE_ACTIVE, ERole,
    };
    use windows::Win32::System::Com::StructuredStorage::PropVariantToStringAlloc;
    use windows::Win32::System::Com::{
        CoCreateInstance, CoInitializeEx, CoTaskMemFree, CLSCTX_ALL, COINIT_MULTITHREADED,
        STGM_READ,
    };

    const CLSID_POLICY_CONFIG_CLIENT: GUID =
        GUID::from_u128(0x870af99c_171d_4f9e_af0d_e63df40c2bc9);
    const IID_IPOLICY_CONFIG: GUID = GUID::from_u128(0xf8679f50_850a_41cf_9c72_430f290290c8);

    #[repr(C)]
    struct IPolicyConfigRaw {
        vtable: *const *const usize,
    }

    pub fn list_audio_devices() -> Result<Vec<AudioDeviceInfo>, String> {
        unsafe {
            let _ = CoInitializeEx(None, COINIT_MULTITHREADED);

            let enumerator: IMMDeviceEnumerator =
                CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL)
                    .map_err(|e| format!("CoCreateInstance MMDeviceEnumerator failed: {e}"))?;

            let default_id = enumerator
                .GetDefaultAudioEndpoint(eRender, eConsole)
                .ok()
                .and_then(|dev| dev.GetId().ok())
                .map(|pw| {
                    let s = pw.to_string().unwrap_or_default();
                    CoTaskMemFree(Some(pw.as_ptr() as *const c_void));
                    s
                });

            let collection = enumerator
                .EnumAudioEndpoints(eRender, DEVICE_STATE_ACTIVE)
                .map_err(|e| format!("EnumAudioEndpoints failed: {e}"))?;

            let count = collection
                .GetCount()
                .map_err(|e| format!("GetCount failed: {e}"))?;

            let mut result = Vec::new();
            for i in 0..count {
                let Ok(device) = collection.Item(i) else {
                    continue;
                };
                let Ok(id_pw) = device.GetId() else {
                    continue;
                };
                let id = id_pw.to_string().unwrap_or_default();
                CoTaskMemFree(Some(id_pw.as_ptr() as *const c_void));

                let mut name = id.clone();
                if let Ok(props) = device.OpenPropertyStore(STGM_READ) {
                    if let Ok(pv) = props.GetValue(&PKEY_Device_FriendlyName) {
                        if let Ok(name_pw) = PropVariantToStringAlloc(&pv) {
                            if let Ok(s) = name_pw.to_string() {
                                if !s.is_empty() {
                                    name = s;
                                }
                            }
                            CoTaskMemFree(Some(name_pw.as_ptr() as *const c_void));
                        }
                    }
                }

                let is_default = default_id.as_deref() == Some(id.as_str());
                result.push(AudioDeviceInfo {
                    id,
                    name,
                    is_default,
                });
            }

            Ok(result)
        }
    }

    pub fn set_default_audio_device(device_id: &str) -> Result<(), String> {
        let wide: Vec<u16> = device_id.encode_utf16().chain(std::iter::once(0)).collect();
        unsafe {
            let _ = CoInitializeEx(None, COINIT_MULTITHREADED);

            let mut policy_ptr: *mut c_void = std::ptr::null_mut();
            let hr = windows::Win32::System::Com::CoCreateInstance::<_, windows::core::IUnknown>(
                &CLSID_POLICY_CONFIG_CLIENT,
                None,
                CLSCTX_ALL,
            );
            let unk = hr.map_err(|e| format!("CoCreateInstance PolicyConfig failed: {e}"))?;
            let qhr = windows::core::Interface::query(&unk, &IID_IPOLICY_CONFIG, &mut policy_ptr);
            if qhr.is_err() || policy_ptr.is_null() {
                return Err(format!("QueryInterface IPolicyConfig failed: {:?}", qhr));
            }

            let raw = &*(policy_ptr as *const IPolicyConfigRaw);
            // IPolicyConfig::SetDefaultEndpoint is at vtable index 13
            let set_default_fn: unsafe extern "system" fn(
                *mut c_void,
                PCWSTR,
                ERole,
            ) -> HRESULT = std::mem::transmute(*(*raw).vtable.add(13));

            for role in [eConsole, eMultimedia, eCommunications] {
                let res = set_default_fn(policy_ptr, PCWSTR(wide.as_ptr()), role);
                if res.is_err() {
                    // Release before returning
                    let release_fn: unsafe extern "system" fn(*mut c_void) -> u32 =
                        std::mem::transmute(*(*raw).vtable.add(2));
                    release_fn(policy_ptr);
                    return Err(format!("SetDefaultEndpoint failed: {:?}", res));
                }
            }

            let release_fn: unsafe extern "system" fn(*mut c_void) -> u32 =
                std::mem::transmute(*(*raw).vtable.add(2));
            release_fn(policy_ptr);
        }
        Ok(())
    }
}

#[cfg(not(windows))]
mod win_audio {
    use super::AudioDeviceInfo;

    pub fn list_audio_devices() -> Result<Vec<AudioDeviceInfo>, String> {
        Ok(vec![])
    }

    pub fn set_default_audio_device(_device_id: &str) -> Result<(), String> {
        Ok(())
    }
}

pub fn list_audio_devices() -> Result<Vec<AudioDeviceInfo>, String> {
    win_audio::list_audio_devices()
}

pub fn set_default_audio_device(device_id: &str) -> Result<(), String> {
    win_audio::set_default_audio_device(device_id)
}
