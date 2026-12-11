# AMD RDNA 4 / RX 9070 Support Implementation Plan

## Phase 1: Investigation Complete ✅

### Key Findings:
- Project is a D3D12.X emulation layer for console titles on Windows
- Multi-vendor upscaling already implemented: DLSS (NVIDIA), FSR (AMD), XeSS (Intel)
- Frame generation: DLSS FG (Streamline), FSR FG (FidelityFX), XeSS FG
- AMD FSR/FSR FG via FidelityFX loader (`amd_fidelityfx_loader_dx12.dll`)
- FSR 4 detection exists (runtime version >= 4,000,000)
- Device targets feature level 12_2 (RDNA 2 baseline)
- Launcher GPU detection is vendor-agnostic (DXGI EnumAdapters1)

## Phase 2: Implementation Tasks

### 1. Update Device Feature Options for RDNA 4 (`crates/larp-gpu/src/device.rs`)
- [ ] Review hardcoded `OPTIONS` array (currently RDNA 2 values)
- [ ] Add RDNA 4 specific feature support detection
- [ ] Ensure feature level 12_2 is still correct for RDNA 4 (it is)

### 2. Verify/Update FSR 4 Frame Generation Support (`crates/larp-gpu/src/fsrfg.rs`, `crates/larp-gpu/src/ffx.rs`)
- [ ] Check if current FidelityFX loader supports FSR 4 FG
- [ ] Update version detection for FSR 4 frame generation
- [ ] Ensure proper dispatch sequence for FSR 4 FG

### 3. Add AMD-Specific Diagnostic Logging
- [ ] Enhanced logging in `fsr.rs` for FSR 4 initialization
- [ ] Enhanced logging in `fsrfg.rs` for FSR 4 FG initialization
- [ ] Enhanced logging in `ffx.rs` for FidelityFX loader version detection

### 4. Verify Shader Compilation for RDNA 4 (`crates/larp-shader/`)
- [ ] Check if any RDNA 4-specific ISA features need handling
- [ ] Ensure GFX11 (RDNA 3/4) code paths work correctly

### 5. Update Launcher Settings Validation (if needed)
- [ ] Verify `config.rs` DLSS preset validation doesn't block AMD users
- [ ] Ensure upscaler/frame generator choices work for AMD

### 6. Build and Test
- [ ] `cargo build --release` to verify compilation
- [ ] Check for any missing dependencies or API changes

## Phase 3: Testing & Validation
- [ ] Verify AMD backend initialization logs
- [ ] Check shader compilation works
- [ ] Verify GPU resource handling
- [ ] Add diagnostic logging for AMD-specific failures

---

## Files to Modify:

1. `crates/larp-gpu/src/device.rs` - Device feature options
2. `crates/larp-gpu/src/ffx.rs` - FidelityFX loader version detection
3. `crates/larp-gpu/src/fsr.rs` - FSR 4 upscaling logging
4. `crates/larp-gpu/src/fsrfg.rs` - FSR 4 frame generation support
5. `crates/larp-gpu/src/lib.rs` - Module exports (verify all AMD modules included)
6. `launcher/src-tauri/src/config.rs` - Settings validation (verify AMD compatibility)

---

## Key Constraints:
- Do NOT remove NVIDIA support
- Do NOT fake AMD compatibility - use real FidelityFX APIs
- Do NOT change GPU detection to "allow AMD" - it already works
- Preserve all existing functionality
- Make minimal, focused changes