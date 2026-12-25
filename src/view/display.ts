import type { Game, GameObjects, Scene } from 'phaser'
import { VIEW } from '../sim/arena'

const MIN_SCALE = 1
const MAX_SCALE = 4

export function displayScale(width: number, height: number, dpr: number): number {
  const fit = Math.min(width / VIEW.w, height / VIEW.h)
  return Math.min(Math.max(fit * dpr, MIN_SCALE), MAX_SCALE)
}

export function renderScale(scene: Scene): number {
  return scene.scale.width / VIEW.w
}

export function fitDisplay(game: Game): void {
  const resize = () => {
    const { innerWidth, innerHeight, devicePixelRatio } = window
    const scale = displayScale(innerWidth, innerHeight, devicePixelRatio)
    const fit = Math.min(innerWidth / VIEW.w, innerHeight / VIEW.h)
    game.scale.resize(Math.round(VIEW.w * scale), Math.round(VIEW.h * scale))
    game.canvas.style.width = `${VIEW.w * fit}px`
    game.canvas.style.height = `${VIEW.h * fit}px`
    game.scale.refresh()
  }
  const watchDensity = () => {
    const density = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`)
    density.addEventListener(
      'change',
      () => {
        resize()
        watchDensity()
      },
      { once: true },
    )
  }
  window.addEventListener('resize', resize)
  watchDensity()
  resize()
}

export function applyDisplay(scene: Scene): void {
  let applied = 0
  const apply = () => {
    const scale = renderScale(scene)
    if (scale === applied) return
    applied = scale
    scene.cameras.main.setOrigin(0, 0).setZoom(scale)
    for (const child of scene.children.list) {
      if ('setResolution' in child) (child as GameObjects.Text).setResolution(scale)
    }
  }
  apply()
  scene.scale.on('resize', apply)
  scene.events.once('shutdown', () => scene.scale.off('resize', apply))
}
