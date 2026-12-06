#[cfg(windows)]
mod win_vibrance {
    use std::ffi::c_void;
    use std::mem::{size_of, transmute};
    use windows::core::w;
    use windows::Win32::System::LibraryLoader::{GetProcAddress, LoadLibraryW};

    type QueryInterfaceFn = unsafe extern "C" fn(u32) -> *const c_void;
    type NvInitFn = unsafe extern "C" fn() -> i32;
    type NvEnumDisplayFn = unsafe extern "C" fn(u32, *mut *mut c_void) -> i32;
    type NvGetDvcExFn = unsafe extern "C" fn(*mut c_void, u32, *mut NvDvcInfoEx) -> i32;
    type NvSetDvcExFn = unsafe extern "C" fn(*mut c_void, u32, *const NvDvcInfoEx) -> i32;

    #[repr(C)]
    struct NvDvcInfoEx {
        version: u32,
        current_level: i32,
        min_level: i32,
        max_level: i32,
        default_level: i32,
    }

    pub fn set_vibrance_percent(percent: u8) -> Result<(), String> {
        let clamped = percent.min(100) as f32;
        unsafe {
            let Ok(module) = LoadLibraryW(w!("nvapi64.dll")) else {
                // Non-NVIDIA GPU — no-op gracefully
                return Ok(());
            };

            let Some(qi_ptr) = GetProcAddress(module, windows::core::s!("nvapi_QueryInterface"))
            else {
                return Ok(());
            };

            let query_interface: QueryInterfaceFn = transmute(qi_ptr);

            let init_ptr = query_interface(0x0150E828);
            let enum_ptr = query_interface(0x9ABDD40D);
            let get_dvc_ptr = query_interface(0x0E45002D);
            let set_dvc_ptr = query_interface(0x172409B4);

            if init_ptr.is_null()
                || enum_ptr.is_null()
                || get_dvc_ptr.is_null()
                || set_dvc_ptr.is_null()
            {
                return Ok(());
            }

            let nv_init: NvInitFn = transmute(init_ptr);
            let nv_enum: NvEnumDisplayFn = transmute(enum_ptr);
            let nv_get_dvc: NvGetDvcExFn = transmute(get_dvc_ptr);
            let nv_set_dvc: NvSetDvcExFn = transmute(set_dvc_ptr);

            if nv_init() != 0 {
                return Ok(());
            }

            let version = (size_of::<NvDvcInfoEx>() as u32) | (1 << 16);
            let mut idx = 0u32;
            loop {
                let mut handle: *mut c_void = std::ptr::null_mut();
                if nv_enum(idx, &mut handle) != 0 || handle.is_null() {
                    break;
                }
                idx += 1;

                let mut info = NvDvcInfoEx {
                    version,
                    current_level: 0,
                    min_level: 0,
                    max_level: 63,
                    default_level: 0,
                };

                if nv_get_dvc(handle, 0, &mut info) == 0 {
                    // Map 0..100% cleanly: 50% -> default_level, 100% -> max_level, 0% -> min_level
                    let target = if clamped >= 50.0 {
                        let t = (clamped - 50.0) / 50.0;
                        info.default_level as f32 + t * (info.max_level - info.default_level) as f32
                    } else {
                        let t = clamped / 50.0;
                        info.min_level as f32 + t * (info.default_level - info.min_level) as f32
                    };
                    info.current_level = target.round() as i32;
                    let _ = nv_set_dvc(handle, 0, &info);
                }
            }
        }
        Ok(())
    }
}

#[cfg(not(windows))]
mod win_vibrance {
    pub fn set_vibrance_percent(_percent: u8) -> Result<(), String> {
        Ok(())
    }
}

pub fn set_vibrance_percent(percent: u8) -> Result<(), String> {
    win_vibrance::set_vibrance_percent(percent)
}
