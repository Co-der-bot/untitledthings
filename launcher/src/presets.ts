import type { Values, LaunchOptions } from './types'

/** Graphics quality presets — each key is a settings.ini value or launch option. */
export interface GraphicsPreset {
  id: string
  label: string
  description: string
  settings: Values
  launch?: Partial<LaunchOptions>
  /** Rough VRAM target for this preset (GB). Used for auto-recommendation. */
  vramTargetGb: number
  /** Recommended upscaler for this preset. */
  recommendedUpscaler: 'dlss' | 'fsr' | 'xess' | 'off'
  /** Recommended frame generation for this preset. */
  recommendedFrameGen: '2x' | '3x' | '4x' | 'off'
}

/** Ordered from lowest to highest quality. */
export const GRAPHICS_PRESETS: GraphicsPreset[] = [
  {
    id: 'very-low',
    label: 'Very Low',
    description: 'Maximum FPS for older GPUs (6–8 GB VRAM). Lowest texture detail, minimal post-processing.',
    vramTargetGb: 6,
    recommendedUpscaler: 'fsr',
    recommendedFrameGen: '2x',
    settings: {
      texture_detail: '2 levels down',
      draw_scale: '75',
      crowd_density: '50',
      traffic_density: '50',
      motion_blur: 'off',
      depth_of_field: 'off',
      vignette: 'off',
      aim_vignette: 'off',
      dark_edges: 'off',
      heat_haze: 'off',
      taa: '0',
      upscaler: 'fsr',
      upscaler_mode: 'ultra performance',
      frame_generation: '2x',
      frame_generator: 'fsr',
      reflex: 'on',
      upscaler_sharpening: '0.5',
      upscaler_sharpener: 'rcas',
    },
    launch: {
      streamBudget: 1024,
      cardBudget: 4096,
      keptMipsMb: 128,
      asyncCompute: true,
    },
  },
  {
    id: 'low',
    label: 'Low',
    description: 'High FPS for entry-level GPUs (8–10 GB VRAM). Reduced textures, FSR Quality upscaling.',
    vramTargetGb: 8,
    recommendedUpscaler: 'fsr',
    recommendedFrameGen: '2x',
    settings: {
      texture_detail: '1 level down',
      draw_scale: '85',
      crowd_density: '75',
      traffic_density: '75',
      motion_blur: 'off',
      depth_of_field: 'off',
      vignette: 'off',
      aim_vignette: 'off',
      dark_edges: 'off',
      heat_haze: 'off',
      taa: '1',
      upscaler: 'fsr',
      upscaler_mode: 'performance',
      frame_generation: '2x',
      frame_generator: 'fsr',
      reflex: 'on',
      upscaler_sharpening: '0.3',
      upscaler_sharpener: 'rcas',
    },
    launch: {
      streamBudget: 1536,
      cardBudget: 6144,
      keptMipsMb: 256,
      asyncCompute: true,
    },
  },
  {
    id: 'medium',
    label: 'Medium',
    description: 'Balanced quality and performance for mid-range GPUs (10–12 GB VRAM). Good image quality with DLSS/FSR Balanced.',
    vramTargetGb: 10,
    recommendedUpscaler: 'fsr',
    recommendedFrameGen: '2x',
    settings: {
      texture_detail: 'default',
      draw_scale: '90',
      crowd_density: '85',
      traffic_density: '85',
      motion_blur: 'on',
      depth_of_field: 'off',
      vignette: 'on',
      aim_vignette: 'off',
      dark_edges: 'on',
      heat_haze: 'on',
      taa: '2',
      upscaler: 'fsr',
      upscaler_mode: 'balanced',
      frame_generation: '2x',
      frame_generator: 'fsr',
      reflex: 'on',
      upscaler_sharpening: '0.2',
      upscaler_sharpener: 'rcas',
    },
    launch: {
      streamBudget: 2048,
      cardBudget: 8192,
      keptMipsMb: 384,
      asyncCompute: true,
    },
  },
  {
    id: 'high',
    label: 'High',
    description: 'High quality for high-end GPUs (12–16 GB VRAM). DLSS Quality, higher textures, more post-processing.',
    vramTargetGb: 14,
    recommendedUpscaler: 'dlss',
    recommendedFrameGen: '2x',
    settings: {
      texture_detail: 'default',
      draw_scale: '100',
      crowd_density: '100',
      traffic_density: '100',
      motion_blur: 'on',
      depth_of_field: 'on',
      vignette: 'on',
      aim_vignette: 'on',
      dark_edges: 'on',
      heat_haze: 'on',
      taa: 'default',
      upscaler: 'dlss',
      upscaler_mode: 'quality',
      frame_generation: '2x',
      frame_generator: 'dlss',
      reflex: 'on',
      upscaler_sharpening: '0.15',
      upscaler_sharpener: 'rcas',
    },
    launch: {
      streamBudget: 3072,
      cardBudget: 12288,
      keptMipsMb: 512,
      asyncCompute: true,
    },
  },
  {
    id: 'ultra',
    label: 'Ultra',
    description: 'Maximum quality for flagship GPUs (16+ GB VRAM). Native/DLAA rendering, all effects enabled.',
    vramTargetGb: 18,
    recommendedUpscaler: 'dlss',
    recommendedFrameGen: '3x',
    settings: {
      texture_detail: 'default',
      draw_scale: '110',
      crowd_density: '100',
      traffic_density: '100',
      motion_blur: 'on',
      depth_of_field: 'on',
      vignette: 'on',
      aim_vignette: 'on',
      dark_edges: 'on',
      heat_haze: 'on',
      taa: 'default',
      upscaler: 'dlss',
      upscaler_mode: 'native',
      frame_generation: '3x',
      frame_generator: 'dlss',
      reflex: 'boost',
      upscaler_sharpening: '0.1',
      upscaler_sharpener: 'rcas',
    },
    launch: {
      streamBudget: 4096,
      cardBudget: 16384,
      keptMipsMb: 1024,
      asyncCompute: true,
    },
  },
]

/** Get a preset by ID. */
export function getGraphicsPreset(id: string): GraphicsPreset | undefined {
  return GRAPHICS_PRESETS.find(p => p.id === id)
}

/** Get recommended preset based on VRAM. */
export function getRecommendedPreset(vramBytes: number | null): GraphicsPreset | null {
  if (!vramBytes) return null
  const vramGb = vramBytes / (1024 ** 3)
  // Pick the highest preset that fits in VRAM (with some headroom)
  for (let i = GRAPHICS_PRESETS.length - 1; i >= 0; i--) {
    const preset = GRAPHICS_PRESETS[i]
    if (vramGb >= preset.vramTargetGb * 0.9) return preset
  }
  return GRAPHICS_PRESETS[0]
}

/** Apply a preset to settings values and launch options. */
export function applyPreset(
  preset: GraphicsPreset,
  values: Values,
  launch: LaunchOptions,
  isNvidiaGpu: boolean,
  isIntelGpu: boolean,
  isAmdGpu: boolean,
): { values: Values; launch: LaunchOptions } {
  const newValues = { ...values }
  const newLaunch = { ...launch }

  // Apply settings
  for (const [key, value] of Object.entries(preset.settings)) {
    newValues[key] = value
  }

  // Apply launch options
  if (preset.launch) {
    for (const [key, value] of Object.entries(preset.launch)) {
      (newLaunch as Record<string, unknown>)[key] = value
    }
  }

  // Adjust for GPU vendor if using "auto" upscaler recommendations
  if (!isNvidiaGpu && preset.recommendedUpscaler === 'dlss') {
    newValues.upscaler = isIntelGpu ? 'xess' : 'fsr'
    newValues.frame_generator = isIntelGpu ? 'xess' : 'fsr'
  }
  if (!isNvidiaGpu && preset.recommendedFrameGen !== 'off') {
    // FSR FG only supports 2x
    if (newValues.frame_generator === 'fsr') {
      newValues.frame_generation = '2x'
    }
  }
  // Intel XeSS FG only 2x on non-Intel
  if (!isIntelGpu && newValues.frame_generator === 'xess') {
    newValues.frame_generation = '2x'
  }
  // AMD RDNA 4: could use FSR 4 (quality/balanced/performance/ultra-performance)
  // Note: FSR 4 requires RDNA 4 (RX 9070 series). The FidelityFX loader auto-selects
  // FSR 4 if available, else falls back to FSR 3.1. No extra config needed here.

  return { values: newValues, launch: newLaunch }
}