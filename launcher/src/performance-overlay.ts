/**
 * AMD Performance Overlay System
 * F1-F12 key bindings for console-like experience
 * Real-time GPU/CPU monitoring with AMD ADL/ROCm integration
 */

import { listen, emit, type UnlistenFn } from '@tauri-apps/api/event'
import { invoke } from '@tauri-apps/api/core'
import { getCurrentWindow } from '@tauri-apps/api/window'

/* ============================================================================
 * Types
 * ============================================================================ */

export interface GPUStat {
  name: string
  vendor: 'AMD' | 'NVIDIA' | 'Intel' | 'Unknown'
  vramTotal: number
  vramUsed: number
  vramFree: number
  gpuUsage: number
  gpuTemp: number
  gpuClock: number
  memClock: number
  fanSpeed: number
  powerDraw: number
  powerLimit: number
  driverVersion: string
  isRdna4: boolean
  rdnaGen: number // 1, 2, 3, 4
}

export interface CPUStat {
  usage: number
  temp: number
  clock: number
  cores: number
}

export interface MemoryStat {
  total: number
  used: number
  free: number
  usage: number
}

export interface PerformanceData {
  fps: number
  frameTime: number
  frameTimeHistory: number[]
  gpu: GPUStat | null
  cpu: CPUStat | null
  memory: MemoryStat | null
  timestamp: number
}

export type OverlayMode = 'compact' | 'detailed' | 'graph' | 'hidden'

export interface OverlayState {
  mode: OverlayMode
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
  visible: boolean
  pinned: boolean
  opacity: number
  showGraph: boolean
  graphHistory: number // seconds
}

/* ============================================================================
 * F-Key Binding Definitions
 * ============================================================================ */

export interface FKeyAction {
  key: string
  label: string
  description: string
  action: () => void | Promise<void>
  category: 'performance' | 'settings' | 'launch' | 'debug' | 'system'
  defaultEnabled: boolean
}

const createFKeyActions = (updateOverlay: (state: Partial<OverlayState>) => void,
                           toggleOverlay: () => void,
                           openAMDSettings: () => void,
                           openLaunchMenu: () => void,
                           toggleConsole: () => void,
                           showShaderStatus: () => void,
                           toggleGPU: () => void,
                           captureScreenshot: () => void,
                           toggleVSync: () => void,
                           showGraphHistory: () => void,
                           openMainSettings: () => void,
                           toggleFullscreen: () => void,
                           emergencyKill: () => void): FKeyAction[] => [
  {
    key: 'F1',
    label: 'Performance Overlay',
    description: 'Toggle real-time FPS, GPU, CPU, VRAM, temps overlay',
    action: toggleOverlay,
    category: 'performance',
    defaultEnabled: true,
  },
  {
    key: 'F2',
    label: 'AMD Settings Panel',
    description: 'FSR 4/3.1, Anti-Lag+, RSR, Radeon Boost, AFMF 2.0, Chill',
    action: openAMDSettings,
    category: 'settings',
    defaultEnabled: true,
  },
  {
    key: 'F3',
    label: 'Launch Profile Selector',
    description: 'Series S/X, Performance, Quality, Balanced, Custom AMD/NVIDIA',
    action: openLaunchMenu,
    category: 'launch',
    defaultEnabled: true,
  },
  {
    key: 'F4',
    label: 'Console / Logs',
    description: 'Toggle developer console with live logs',
    action: toggleConsole,
    category: 'debug',
    defaultEnabled: true,
  },
  {
    key: 'F5',
    label: 'Shader Compilation',
    description: 'Show shader translation progress, cache status, pipelines',
    action: showShaderStatus,
    category: 'debug',
    defaultEnabled: true,
  },
  {
    key: 'F6',
    label: 'GPU Switch',
    description: 'Quick switch between iGPU and discrete AMD GPU',
    action: toggleGPU,
    category: 'system',
    defaultEnabled: true,
  },
  {
    key: 'F7',
    label: 'Screenshot / Capture',
    description: 'Capture frame with performance metadata overlay',
    action: captureScreenshot,
    category: 'debug',
    defaultEnabled: true,
  },
  {
    key: 'F8',
    label: 'VSync / Frame Gen Toggle',
    description: 'Cycle: Off → VSync → FSR FG 2× → AFMF 2.0 → DLSS FG (if NVIDIA)',
    action: toggleVSync,
    category: 'settings',
    defaultEnabled: true,
  },
  {
    key: 'F9',
    label: 'Performance Graph',
    description: 'Show FPS/frame time history graph (last 60s)',
    action: showGraphHistory,
    category: 'performance',
    defaultEnabled: true,
  },
  {
    key: 'F10',
    label: 'Main Settings Menu',
    description: 'Open full launcher settings (Graphics, Upscaling, Keybinds, Game, Advanced)',
    action: openMainSettings,
    category: 'settings',
    defaultEnabled: true,
  },
  {
    key: 'F11',
    label: 'Fullscreen Toggle',
    description: 'Toggle exclusive fullscreen / borderless / windowed',
    action: toggleFullscreen,
    category: 'system',
    defaultEnabled: true,
  },
  {
    key: 'F12',
    label: 'Emergency Kill Switch',
    description: 'Force kill game process + launcher cleanup (hold 2s)',
    action: emergencyKill,
    category: 'system',
    defaultEnabled: true,
  },
]

/* ============================================================================
 * Performance Overlay Class
 * ============================================================================ */

export class PerformanceOverlay {
  private state: OverlayState = {
    mode: 'compact',
    position: 'top-right',
    visible: false,
    pinned: false,
    opacity: 0.95,
    showGraph: false,
    graphHistory: 60,
  }

  private data: PerformanceData = {
    fps: 0,
    frameTime: 0,
    frameTimeHistory: [],
    gpu: null,
    cpu: null,
    memory: null,
    timestamp: 0,
  }

  private updateInterval: number | null = null
  private historyInterval: number | null = null
  private keyListener: UnlistenFn | null = null
  private f12HoldTimer: number | null = null
  private f12Pressed = false
  private element: HTMLElement | null = null
  private graphCanvas: HTMLCanvasElement | null = null
  private graphContext: CanvasRenderingContext2D | null = null
  private callbacks: Map<string, () => void> = new Map()

  private readonly MAX_HISTORY = 300 // 5 seconds at 60fps
  private readonly GRAPH_HISTORY = 600 // 10 seconds for graph

  constructor() {
    this.setupKeyBindings()
    this.createOverlayElement()
    this.startMonitoring()
  }

  private setupKeyBindings(): void {
    const actions = createFKeyActions(
      (s) => this.updateState(s),
      () => this.toggle(),
      () => this.emit('open-amd-settings'),
      () => this.emit('open-launch-menu'),
      () => this.emit('toggle-console'),
      () => this.emit('show-shader-status'),
      () => this.emit('toggle-gpu'),
      () => this.emit('capture-screenshot'),
      () => this.emit('toggle-vsync'),
      () => this.showGraph(),
      () => this.emit('open-settings'),
      () => this.emit('toggle-fullscreen'),
      () => this.emergencyKill()
    )

    // Register callbacks
    for (const action of actions) {
      this.callbacks.set(action.key, action.action)
    }

    // Listen for keyboard events from Tauri
    this.setupGlobalHotkeys()
  }

  private async setupGlobalHotkeys(): Promise<void> {
    try {
      // Register global hotkeys via Tauri
      await invoke('register_global_hotkeys', {
        hotkeys: Array.from(this.callbacks.keys())
      })

      // Listen for hotkey events
      this.keyListener = await listen('global-hotkey', (event) => {
        const key = event.payload as string
        const callback = this.callbacks.get(key)
        if (callback) {
          // Special handling for F12 (hold 2s)
          if (key === 'F12') {
            this.handleF12Hold()
          } else {
            callback()
          }
        }
      })
    } catch (error) {
      console.warn('Global hotkeys not available, falling back to window focus:', error)
      this.setupWindowKeyListener()
    }
  }

  private setupWindowKeyListener(): void {
    window.addEventListener('keydown', (e) => {
      if (e.code.startsWith('F') && e.code.length <= 3) {
        const keyNum = parseInt(e.code.slice(1), 10)
        if (keyNum >= 1 && keyNum <= 12) {
          const key = `F${keyNum}`
          const callback = this.callbacks.get(key)
          if (callback) {
            e.preventDefault()
            if (key === 'F12') {
              this.handleF12Hold()
            } else {
              callback()
            }
          }
        }
      }
    })

    window.addEventListener('keyup', (e) => {
      if (e.code === 'F12') {
        this.handleF12Release()
      }
    })
  }

  private handleF12Hold(): void {
    if (this.f12Pressed) return
    this.f12Pressed = true
    this.f12HoldTimer = window.setTimeout(() => {
      const callback = this.callbacks.get('F12')
      if (callback) callback()
    }, 2000)
  }

  private handleF12Release(): void {
    this.f12Pressed = false
    if (this.f12HoldTimer) {
      window.clearTimeout(this.f12HoldTimer)
      this.f12HoldTimer = null
    }
  }

  private createOverlayElement(): void {
    this.element = document.createElement('div')
    this.element.id = 'amd-performance-overlay'
    this.element.className = 'amd-overlay hidden'
    this.element.innerHTML = this.getOverlayHTML()
    document.body.appendChild(this.element)
    this.bindOverlayEvents()
    this.initGraphCanvas()
  }

  private getOverlayHTML(): string {
    return `
      <div class="overlay-header">
        <div class="overlay-title">
          <span class="amd-badge">AMD</span>
          <span class="overlay-name">Performance Overlay</span>
          <span class="overlay-version" id="overlay-driver-version">—</span>
        </div>
        <div class="overlay-controls">
          <button class="overlay-btn" data-action="cycle-mode" title="Cycle mode (F1)">☐</button>
          <button class="overlay-btn" data-action="cycle-position" title="Cycle position">⤢</button>
          <button class="overlay-btn" data-action="pin" title="Pin/Unpin">📌</button>
          <button class="overlay-btn" data-action="close" title="Close (F1)">×</button>
        </div>
      </div>

      <div class="overlay-content" id="overlay-content">
        <!-- Compact Mode -->
        <div class="overlay-mode compact" data-mode="compact">
          <div class="stat-row">
            <span class="stat-label">FPS</span>
            <span class="stat-value fps" id="stat-fps">—</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">Frame</span>
            <span class="stat-value" id="stat-frametime">— ms</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">GPU</span>
            <span class="stat-value" id="stat-gpu-usage">—%</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">VRAM</span>
            <span class="stat-value" id="stat-vram">— / — GB</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">Temp</span>
            <span class="stat-value" id="stat-gpu-temp">—°C</span>
          </div>
        </div>

        <!-- Detailed Mode -->
        <div class="overlay-mode detailed hidden" data-mode="detailed">
          <div class="detail-section">
            <h3>GPU (AMD)</h3>
            <div class="detail-grid" id="gpu-details">
              <div class="detail-item"><span class="detail-label">Name</span><span class="detail-value" id="gpu-name">—</span></div>
              <div class="detail-item"><span class="detail-label">Architecture</span><span class="detail-value" id="gpu-arch">—</span></div>
              <div class="detail-item"><span class="detail-label">Driver</span><span class="detail-value" id="gpu-driver">—</span></div>
              <div class="detail-item"><span class="detail-label">Usage</span><span class="detail-value" id="gpu-usage-detail">—%</span></div>
              <div class="detail-item"><span class="detail-label">Temperature</span><span class="detail-value" id="gpu-temp-detail">—°C</span></div>
              <div class="detail-item"><span class="detail-label">Core Clock</span><span class="detail-value" id="gpu-clock">— MHz</span></div>
              <div class="detail-item"><span class="detail-label">Mem Clock</span><span class="detail-value" id="gpu-mem-clock">— MHz</span></div>
              <div class="detail-item"><span class="detail-label">VRAM Used</span><span class="detail-value" id="vram-used-detail">— GB</span></div>
              <div class="detail-item"><span class="detail-label">VRAM Total</span><span class="detail-value" id="vram-total-detail">— GB</span></div>
              <div class="detail-item"><span class="detail-label">Fan Speed</span><span class="detail-value" id="gpu-fan">—%</span></div>
              <div class="detail-item"><span class="detail-label">Power Draw</span><span class="detail-value" id="gpu-power">— / — W</span></div>
              <div class="detail-item"><span class="detail-label">FSR Support</span><span class="detail-value" id="fsr-support">—</span></div>
              <div class="detail-item"><span class="detail-label">Anti-Lag+</span><span class="detail-value" id="antilag-support">—</span></div>
            </div>
          </div>
          <div class="detail-section">
            <h3>CPU</h3>
            <div class="detail-grid" id="cpu-details">
              <div class="detail-item"><span class="detail-label">Usage</span><span class="detail-value" id="cpu-usage">—%</span></div>
              <div class="detail-item"><span class="detail-label">Temperature</span><span class="detail-value" id="cpu-temp">—°C</span></div>
              <div class="detail-item"><span class="detail-label">Clock</span><span class="detail-value" id="cpu-clock">— MHz</span></div>
              <div class="detail-item"><span class="detail-label">Cores</span><span class="detail-value" id="cpu-cores">—</span></div>
            </div>
          </div>
          <div class="detail-section">
            <h3>Memory</h3>
            <div class="detail-grid" id="memory-details">
              <div class="detail-item"><span class="detail-label">Usage</span><span class="detail-value" id="mem-usage">—%</span></div>
              <div class="detail-item"><span class="detail-label">Used</span><span class="detail-value" id="mem-used">— GB</span></div>
              <div class="detail-item"><span class="detail-label">Total</span><span class="detail-value" id="mem-total">— GB</span></div>
              <div class="detail-item"><span class="detail-label">Free</span><span class="detail-value" id="mem-free">— GB</span></div>
            </div>
          </div>
        </div>

        <!-- Graph Mode -->
        <div class="overlay-mode graph hidden" data-mode="graph">
          <canvas id="performance-graph" width="400" height="200"></canvas>
          <div class="graph-legend">
            <span class="legend-item"><span class="legend-color fps"></span>FPS</span>
            <span class="legend-item"><span class="legend-color frametime"></span>Frame Time</span>
            <span class="legend-item"><span class="legend-color gpu"></span>GPU %</span>
            <span class="legend-item"><span class="legend-color vram"></span>VRAM %</span>
          </div>
        </div>
      </div>

      <div class="overlay-footer">
        <span class="fkey-hint">F1: Toggle | F2: AMD Settings | F3: Launch Menu | F4: Console | F5: Shaders | F6: GPU Switch | F7: Capture | F8: VSync/FG | F9: Graph | F10: Settings | F11: Fullscreen | Hold F12: Kill</span>
      </div>
    `
  }

  private bindOverlayEvents(): void {
    if (!this.element) return

    this.element.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const action = (e.currentTarget as HTMLElement).dataset.action
        this.handleOverlayAction(action!)
      })
    })

    // Draggable
    let isDragging = false
    let dragStart = { x: 0, y: 0 }
    const header = this.element.querySelector('.overlay-header') as HTMLElement
    if (header) {
      header.addEventListener('mousedown', (e: MouseEvent) => {
        if ((e.target as HTMLElement).classList.contains('overlay-btn')) return
        isDragging = true
        dragStart = { x: e.clientX, y: e.clientY }
        this.element!.classList.add('dragging')
      })
    }

    window.addEventListener('mousemove', (e: MouseEvent) => {
      if (!isDragging || !this.element) return
      const dx = e.clientX - dragStart.x
      const dy = e.clientY - dragStart.y
      const rect = this.element.getBoundingClientRect()
      this.element.style.left = `${rect.left + dx}px`
      this.element.style.top = `${rect.top + dy}px`
      this.element.style.right = 'auto'
      this.element.style.bottom = 'auto'
      dragStart = { x: e.clientX, y: e.clientY }
    })

    window.addEventListener('mouseup', () => {
      if (isDragging && this.element) {
        isDragging = false
        this.element.classList.remove('dragging')
        this.savePosition()
      }
    })
  }

  private initGraphCanvas(): void {
    this.graphCanvas = this.element?.querySelector('#performance-graph') as HTMLCanvasElement
    if (this.graphCanvas) {
      this.graphContext = this.graphCanvas.getContext('2d')
      // Set up high DPI
      const dpr = window.devicePixelRatio || 1
      this.graphCanvas.width = 400 * dpr
      this.graphCanvas.height = 200 * dpr
      this.graphCanvas.style.width = '400px'
      this.graphCanvas.style.height = '200px'
      this.graphContext?.scale(dpr, dpr)
    }
  }

  private handleOverlayAction(action: string): void {
    switch (action) {
      case 'cycle-mode':
        this.cycleMode()
        break
      case 'cycle-position':
        this.cyclePosition()
        break
      case 'pin':
        this.togglePin()
        break
      case 'close':
        this.hide()
        break
    }
  }

  private togglePin(): void {
    this.state.pinned = !this.state.pinned
    this.element?.classList.toggle('pinned', this.state.pinned)
  }

  private updateOverlayMode(): void {
    if (!this.element) return
    this.element.querySelectorAll('.overlay-mode').forEach(el => {
      const mode = (el as HTMLElement).dataset.mode
      el.classList.toggle('hidden', mode !== this.state.mode)
    })
    if (this.state.mode === 'graph') {
      this.drawGraph()
    }
  }

  private applyPosition(): void {
    if (!this.element) return
    const pos = this.state.position
    this.element.style.left = pos.includes('left') ? '16px' : 'auto'
    this.element.style.right = pos.includes('right') ? '16px' : 'auto'
    this.element.style.top = pos.includes('top') ? '16px' : 'auto'
    this.element.style.bottom = pos.includes('bottom') ? '16px' : 'auto'
  }

  private savePosition(): void {
    // Save to localStorage
    const rect = this.element?.getBoundingClientRect()
    if (rect) {
      localStorage.setItem('amd-overlay-position', JSON.stringify({
        left: rect.left,
        top: rect.top,
      }))
    }
  }

  private loadPosition(): void {
    const saved = localStorage.getItem('amd-overlay-position')
    if (saved && this.element) {
      try {
        const pos = JSON.parse(saved)
        this.element.style.left = `${pos.left}px`
        this.element.style.top = `${pos.top}px`
        this.element.style.right = 'auto'
        this.element.style.bottom = 'auto'
      } catch {}
    }
  }

  public show(): void {
    this.state.visible = true
    this.element?.classList.remove('hidden')
    this.loadPosition()
  }

  public hide(): void {
    this.state.visible = false
    this.element?.classList.add('hidden')
  }

  public toggle(): void {
    if (this.state.visible) this.hide()
    else this.show()
  }

  public cycleMode(): void {
    const modes: OverlayMode[] = ['compact', 'detailed', 'graph', 'hidden']
    const currentIndex = modes.indexOf(this.state.mode)
    const nextIndex = (currentIndex + 1) % modes.length
    this.updateState({ mode: modes[nextIndex] })
  }

  public cycleGraphMode(): void {
    // Toggle between graph mode and previous mode
    if (this.state.mode === 'graph') {
      this.updateState({ mode: 'compact' })
    } else {
      this.updateState({ mode: 'graph' })
    }
  }

  public cyclePosition(): void {
    const positions = ['top-right', 'top-left', 'bottom-right', 'bottom-left'] as const
    const currentIndex = positions.indexOf(this.state.position)
    const nextIndex = (currentIndex + 1) % positions.length
    this.updateState({ position: positions[nextIndex] })
  }

  public updateState(partial: Partial<OverlayState>): void {
    this.state = { ...this.state, ...partial }
    this.applyState()
  }

  private applyState(): void {
    if (!this.element) return
    this.element.style.opacity = String(this.state.opacity)
    this.updateOverlayMode()
    this.applyPosition()
  }

  private showGraph(): void {
    this.state.mode = 'graph'
    this.state.showGraph = true
    this.show()
    this.updateOverlayMode()
  }

  public async updateData(newData: Partial<PerformanceData>): Promise<void> {
    this.data = { ...this.data, ...newData, timestamp: Date.now() }
    this.render()
  }

  private render(): void {
    if (!this.element || !this.state.visible) return

    const { fps, frameTime, gpu, cpu, memory } = this.data

    // Compact mode
    const fpsEl = this.element.querySelector('#stat-fps')
    const ftEl = this.element.querySelector('#stat-frametime')
    const gpuEl = this.element.querySelector('#stat-gpu-usage')
    const vramEl = this.element.querySelector('#stat-vram')
    const tempEl = this.element.querySelector('#stat-gpu-temp')

    if (fpsEl) {
      fpsEl.textContent = fps > 0 ? fps.toFixed(1) : '—'
      fpsEl.className = 'stat-value fps ' + (fps >= 60 ? 'good' : fps >= 30 ? 'warn' : 'bad')
    }
    if (ftEl) ftEl.textContent = frameTime > 0 ? `${frameTime.toFixed(1)} ms` : '—'
    if (gpuEl && gpu) gpuEl.textContent = `${gpu.gpuUsage.toFixed(0)}%`
    if (vramEl && gpu) {
      const used = (gpu.vramUsed / 1024 / 1024 / 1024).toFixed(1)
      const total = (gpu.vramTotal / 1024 / 1024 / 1024).toFixed(1)
      vramEl.textContent = `${used} / ${total} GB`
    }
    if (tempEl && gpu) tempEl.textContent = `${gpu.gpuTemp.toFixed(0)}°C`

    // Detailed mode
    if (this.state.mode === 'detailed') this.renderDetailed()
    if (this.state.mode === 'graph') this.drawGraph()
  }

  private renderDetailed(): void {
    const { gpu, cpu, memory } = this.data
    if (!this.element) return

    if (gpu) {
      const nameEl = this.element.querySelector('#gpu-name')
      const archEl = this.element.querySelector('#gpu-arch')
      const driverEl = this.element.querySelector('#gpu-driver')
      const usageEl = this.element.querySelector('#gpu-usage-detail')
      const tempEl = this.element.querySelector('#gpu-temp-detail')
      const clockEl = this.element.querySelector('#gpu-clock')
      const memClockEl = this.element.querySelector('#gpu-mem-clock')
      const vramUsedEl = this.element.querySelector('#vram-used-detail')
      const vramTotalEl = this.element.querySelector('#vram-total-detail')
      const fanEl = this.element.querySelector('#gpu-fan')
      const powerEl = this.element.querySelector('#gpu-power')
      const fsrEl = this.element.querySelector('#fsr-support')
      const alEl = this.element.querySelector('#antilag-support')

      if (nameEl) nameEl.textContent = gpu.name
      if (archEl) archEl.textContent = gpu.isRdna4 ? `RDNA 4 (Gen ${gpu.rdnaGen})` : `RDNA ${gpu.rdnaGen}`
      if (driverEl) driverEl.textContent = gpu.driverVersion
      if (usageEl) usageEl.textContent = `${gpu.gpuUsage.toFixed(1)}%`
      if (tempEl) tempEl.textContent = `${gpu.gpuTemp.toFixed(1)}°C`
      if (clockEl) clockEl.textContent = `${Math.round(gpu.gpuClock)} MHz`
      if (memClockEl) memClockEl.textContent = `${Math.round(gpu.memClock)} MHz`
      if (vramUsedEl) vramUsedEl.textContent = `${(gpu.vramUsed / 1024 / 1024 / 1024).toFixed(2)} GB`
      if (vramTotalEl) vramTotalEl.textContent = `${(gpu.vramTotal / 1024 / 1024 / 1024).toFixed(2)} GB`
      if (fanEl) fanEl.textContent = `${gpu.fanSpeed.toFixed(0)}%`
      if (powerEl) powerEl.textContent = `${gpu.powerDraw.toFixed(1)} / ${gpu.powerLimit.toFixed(1)} W`
      if (fsrEl) fsrEl.textContent = gpu.isRdna4 ? 'FSR 4 (Native) / 3.1 / 2.2' : gpu.rdnaGen >= 3 ? 'FSR 3.1 / 2.2' : 'FSR 2.2'
      if (alEl) alEl.textContent = gpu.rdnaGen >= 3 ? 'Supported (Anti-Lag+)' : gpu.rdnaGen >= 2 ? 'Supported (Anti-Lag)' : 'N/A'
    }

    if (cpu) {
      const usageEl = this.element.querySelector('#cpu-usage')
      const tempEl = this.element.querySelector('#cpu-temp')
      const clockEl = this.element.querySelector('#cpu-clock')
      const coresEl = this.element.querySelector('#cpu-cores')
      if (usageEl) usageEl.textContent = `${cpu.usage.toFixed(1)}%`
      if (tempEl) tempEl.textContent = `${cpu.temp.toFixed(1)}°C`
      if (clockEl) clockEl.textContent = `${Math.round(cpu.clock)} MHz`
      if (coresEl) coresEl.textContent = String(cpu.cores)
    }

    if (memory) {
      const usageEl = this.element.querySelector('#mem-usage')
      const usedEl = this.element.querySelector('#mem-used')
      const totalEl = this.element.querySelector('#mem-total')
      const freeEl = this.element.querySelector('#mem-free')
      if (usageEl) usageEl.textContent = `${memory.usage.toFixed(1)}%`
      if (usedEl) usedEl.textContent = `${(memory.used / 1024 / 1024 / 1024).toFixed(2)} GB`
      if (totalEl) totalEl.textContent = `${(memory.total / 1024 / 1024 / 1024).toFixed(2)} GB`
      if (freeEl) freeEl.textContent = `${(memory.free / 1024 / 1024 / 1024).toFixed(2)} GB`
    }
  }

  private drawGraph(): void {
    if (!this.graphContext || !this.graphCanvas) return

    const ctx = this.graphContext
    const width = 400
    const height = 200
    const history = this.data.frameTimeHistory.slice(-this.GRAPH_HISTORY)

    // Clear
    ctx.clearRect(0, 0, width, height)

    // Background
    ctx.fillStyle = 'rgba(12, 11, 10, 0.9)'
    ctx.fillRect(0, 0, width, height)

    // Grid
    ctx.strokeStyle = 'rgba(168, 159, 150, 0.1)'
    ctx.lineWidth = 1
    for (let i = 0; i <= 4; i++) {
      const y = (height / 4) * i
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
      ctx.stroke()
    }
    for (let i = 0; i <= 10; i++) {
      const x = (width / 10) * i
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, height)
      ctx.stroke()
    }

    if (history.length < 2) return

    // FPS line (green)
    ctx.strokeStyle = '#4ade80'
    ctx.lineWidth = 2
    ctx.beginPath()
    history.forEach((ft, i) => {
      const fps = ft > 0 ? 1000 / ft : 0
      const x = (i / Math.max(1, history.length - 1)) * width
      const y = height - Math.min(fps / 144, 1) * height * 0.8
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.stroke()

    // Frame time line (orange)
    ctx.strokeStyle = '#f97316'
    ctx.beginPath()
    history.forEach((ft, i) => {
      const x = (i / Math.max(1, history.length - 1)) * width
      const y = height - Math.min(ft / 50, 1) * height * 0.8
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.stroke()

    // GPU usage line (red)
    if (this.data.gpu) {
      ctx.strokeStyle = '#f87171'
      ctx.beginPath()
      // We'd need GPU history for this, simplified for now
      ctx.moveTo(0, height)
      ctx.lineTo(width, height)
      ctx.stroke()
    }

    // Labels
    ctx.fillStyle = '#a89f96'
    ctx.font = '10px monospace'
    ctx.fillText('144 FPS', 4, 12)
    ctx.fillText('60 FPS', 4, height * 0.58)
    ctx.fillText('30 FPS', 4, height * 0.79)
    ctx.fillText('0', 4, height - 4)
  }

  private startMonitoring(): void {
    // Update overlay at 60fps when visible
    this.updateInterval = window.setInterval(() => {
      if (this.state.visible) {
        this.requestPerformanceData()
      }
    }, 1000 / 60)

    // History for graphs
    this.historyInterval = window.setInterval(() => {
      if (this.data.frameTime > 0) {
        this.data.frameTimeHistory.push(this.data.frameTime)
        if (this.data.frameTimeHistory.length > this.GRAPH_HISTORY) {
          this.data.frameTimeHistory.shift()
        }
      }
    }, 1000 / 30)

    // Initial load
    this.requestPerformanceData()
  }

  private async requestPerformanceData(): Promise<void> {
    try {
      const data = await invoke<PerformanceData>('get_performance_data')
      await this.updateData(data)
    } catch (error) {
      // Backend not ready yet, use mock data for development
      this.generateMockData()
    }
  }

  private generateMockData(): void {
    // Mock data for development when backend isn't ready
    const mockGpu: GPUStat = {
      name: 'AMD Radeon RX 9070 XT',
      vendor: 'AMD',
      vramTotal: 16 * 1024 * 1024 * 1024,
      vramUsed: (8 + Math.random() * 4) * 1024 * 1024 * 1024,
      vramFree: 0,
      gpuUsage: 40 + Math.random() * 40,
      gpuTemp: 55 + Math.random() * 15,
      gpuClock: 2400 + Math.random() * 200,
      memClock: 2500,
      fanSpeed: 30 + Math.random() * 40,
      powerDraw: 200 + Math.random() * 80,
      powerLimit: 300,
      driverVersion: '24.12.1',
      isRdna4: true,
      rdnaGen: 4,
    }
    mockGpu.vramFree = mockGpu.vramTotal - mockGpu.vramUsed

    const mockCpu: CPUStat = {
      usage: 20 + Math.random() * 30,
      temp: 45 + Math.random() * 20,
      clock: 4200 + Math.random() * 300,
      cores: 16,
    }

    const mockMem: MemoryStat = {
      total: 32 * 1024 * 1024 * 1024,
      used: (12 + Math.random() * 8) * 1024 * 1024 * 1024,
      free: 0,
      usage: 0,
    }
    mockMem.free = mockMem.total - mockMem.used
    mockMem.usage = (mockMem.used / mockMem.total) * 100

    this.updateData({
      fps: 45 + Math.random() * 40,
      frameTime: 1000 / (45 + Math.random() * 40),
      gpu: mockGpu,
      cpu: mockCpu,
      memory: mockMem,
    })
  }

  private emit(event: string, payload?: unknown): void {
    // Emit to Tauri backend
    invoke('frontend_event', { event, payload }).catch(() => {})
  }

  private async emergencyKill(): Promise<void> {
    try {
      await invoke('emergency_kill')
    } catch (error) {
      console.error('Emergency kill failed:', error)
    }
  }

  public destroy(): void {
    if (this.updateInterval) window.clearInterval(this.updateInterval)
    if (this.historyInterval) window.clearInterval(this.historyInterval)
    if (this.f12HoldTimer) window.clearTimeout(this.f12HoldTimer)
    if (this.keyListener) this.keyListener()
    this.element?.remove()
  }

  public getState(): OverlayState {
    return { ...this.state }
  }

  public getData(): PerformanceData {
    return { ...this.data }
  }
}

/* ============================================================================
 * Singleton Instance
 * ============================================================================ */

let overlayInstance: PerformanceOverlay | null = null

export function initPerformanceOverlay(): PerformanceOverlay {
  if (!overlayInstance) {
    overlayInstance = new PerformanceOverlay()
  }
  return overlayInstance
}

export function getPerformanceOverlay(): PerformanceOverlay | null {
  return overlayInstance
}

export function destroyPerformanceOverlay(): void {
  if (overlayInstance) {
    overlayInstance.destroy()
    overlayInstance = null
  }
}