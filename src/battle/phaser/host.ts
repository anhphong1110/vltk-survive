import { Game, Scale, WEBGL, type Cameras, type Renderer } from 'phaser'
import type { ArtState } from '../../shell/battleRenderer.ts'
import { DEPTH_SCALE } from '../../shell/groundProjection.ts'
import type { ShakeOffset } from '../geometry/shake.ts'
import type { StageCamera } from '../geometry/stageCamera.ts'
import type { BattleLayers } from '../layers.ts'
import { BattleScene } from './battleScene.ts'
import type { ArtLoader } from './artLoader.ts'
import { countDrawCalls, type DrawingContext } from './drawCalls.ts'
import { ART_SILENCE_MS } from './idleTimeout.ts'
import type { NumberLabels } from './numberLabels.ts'

const DESKTOP_DENSITY_CAP = 2
const TOUCH_DENSITY_CAP = 1.5
const FIRST_STEP_MS = 1000 / 60
const LONGEST_STEP_MS = 100
// A request waiting for a connection gets no data either, so never send more than the browser opens.
const ART_REQUESTS_AT_ONCE = 6

export interface PhaserHost {
  readonly layers: BattleLayers | null
  readonly artState: ArtState
  readonly art: ArtLoader
  readonly zoneArtFailed: boolean
  readonly loopRunning: boolean
  readonly visibleImages: number
  readonly drawCalls: number
  readonly numbers: NumberLabels | null
  step(nowMs: number, shake: Readonly<ShakeOffset>): void
  dispose(): void
}

interface Size {
  width: number
  height: number
}

export type HostCamera = Pick<StageCamera, 'zoom' | 'centerX' | 'centerZ' | 'resize'>

export interface HostOptions {
  readonly drawsWithoutLostArt?: boolean
}

export function createPhaserHost(
  canvas: HTMLCanvasElement,
  camera: HostCamera,
  { drawsWithoutLostArt }: HostOptions = {},
): PhaserHost {
  const scene = new BattleScene(drawsWithoutLostArt)
  const game = new Game({
    type: WEBGL,
    canvas,
    scene,
    banner: false,
    input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    autoFocus: false,
    audio: { noAudio: true },
    scale: { mode: Scale.NONE },
    loader: { maxRetries: 0, timeout: ART_SILENCE_MS, maxParallelDownloads: ART_REQUESTS_AT_ONCE },
    render: { mipmapFilter: 'LINEAR_MIPMAP_LINEAR' },
  })
  const css: Size = { width: 0, height: 0 }
  const stopWatching = watchSize(canvas.parentElement ?? canvas, (width, height) => {
    css.width = width
    css.height = height
    camera.resize(width, height)
    fitCanvas(game, canvas, css)
  })
  let previousMs = Number.NaN
  let visibleImages = 0
  let takeDrawCalls: (() => number) | null = null
  let drawCalls = 0

  return {
    get layers() {
      return scene.painters
    },
    get numbers() {
      return scene.numbers
    },
    get artState() {
      return scene.artState
    },
    art: scene.art,
    get zoneArtFailed() {
      return scene.zoneArtFailed
    },
    get loopRunning() {
      return game.loop.running
    },
    get visibleImages() {
      return visibleImages
    },
    get drawCalls() {
      return drawCalls
    },
    step(nowMs, shake) {
      if (!game.isRunning) return
      if (game.loop.running) game.loop.stop()
      const layers = scene.painters
      const painters = layers && Object.values(layers)
      if (layers && painters) {
        takeDrawCalls ??= countDrawCalls((game.renderer as Renderer.WebGL.WebGLRenderer).gl as unknown as DrawingContext)
        visibleImages = painters.reduce((total, painter) => total + painter.end(), 0)
        aim(scene.cameras.main, camera, canvas, css, shake)
        layers.weather.nudge(shake.x, shake.y)
        layers.status.nudge(shake.x, shake.y)
      }
      game.step(nowMs, Math.min(nowMs - previousMs || FIRST_STEP_MS, LONGEST_STEP_MS))
      drawCalls = takeDrawCalls?.() ?? 0
      previousMs = nowMs
      painters?.forEach((painter) => painter.begin())
    },
    dispose() {
      stopWatching()
      game.destroy(false)
      if (!game.isRunning) return
      game.loop.stop()
      game.step(performance.now(), 0)
    },
  }
}

function fitCanvas(game: Game, canvas: HTMLCanvasElement, css: Size): void {
  const cap = window.matchMedia('(pointer: coarse)').matches ? TOUCH_DENSITY_CAP : DESKTOP_DENSITY_CAP
  const density = Math.min(window.devicePixelRatio, cap)
  game.scale.resize(Math.round(css.width * density), Math.round(css.height * density))
  canvas.style.width = `${css.width}px`
  canvas.style.height = `${css.height}px`
}

function watchSize(surface: Element, onSize: (width: number, height: number) => void): () => void {
  const report = () => {
    const { clientWidth, clientHeight } = surface
    if (clientWidth > 0 && clientHeight > 0) onSize(clientWidth, clientHeight)
  }
  const observer = new ResizeObserver(report)
  let density: MediaQueryList | null = null
  const watchDensity = () => {
    density = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`)
    density.addEventListener('change', onDensityChange, { once: true })
  }
  const onDensityChange = () => {
    report()
    watchDensity()
  }
  observer.observe(surface)
  watchDensity()
  report()
  return () => {
    observer.disconnect()
    density?.removeEventListener('change', onDensityChange)
  }
}

function aim(
  view: Cameras.Scene2D.Camera,
  camera: HostCamera,
  canvas: HTMLCanvasElement,
  css: Size,
  shake: Readonly<ShakeOffset>,
): void {
  view.setSize(canvas.width, canvas.height)
  view.setZoom((camera.zoom * canvas.width) / css.width, (camera.zoom * canvas.height) / css.height)
  view.setScroll(
    camera.centerX + shake.x - canvas.width / 2,
    camera.centerZ * DEPTH_SCALE + shake.y - canvas.height / 2,
  )
}
