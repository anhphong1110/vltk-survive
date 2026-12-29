import { filesOf, groupOf, type ArtGroup } from '../../src/art/artGroups.ts'
import type { ArtLoader } from '../../src/battle/phaser/artLoader.ts'
import type { HostCamera } from '../../src/battle/phaser/host.ts'
import { el } from './dom.ts'

export const NO_SHAKE = { x: 0, y: 0 }

export interface Progress {
  readonly ready: boolean
  readonly notice: string
}

export type Tick = (nowMs: number, dtSeconds: number) => Progress

const LONGEST_TICK_SECONDS = 0.05

export function report(section: HTMLElement, { ready, notice }: Progress): void {
  const state = ready ? 'ready' : 'loading'
  const message = notice || (ready ? '' : 'Đang tải hình…')
  const status = section.querySelector('.status')!
  if (section.dataset['state'] !== state) section.dataset['state'] = state
  if (status.textContent !== message) status.textContent = message
}

const CANNOT_DRAW = 'Máy này không vẽ được mục này (trình duyệt tắt WebGL).'
const STOPPED_DRAWING = 'Mục này bị lỗi khi vẽ nên đã dừng. Hãy tải lại trang.'

function fail(section: HTMLElement, message: string): void {
  section.dataset['state'] = 'failed'
  section.querySelector('.status')!.textContent = message
}

export function whenFirstSeen(target: Element, run: () => void): void {
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some(({ isIntersecting }) => isIntersecting)) return
    observer.disconnect()
    run()
  })
  observer.observe(target)
}

export function drawWhileSeen(
  section: HTMLElement,
  frame: HTMLElement,
  start: (canvas: HTMLCanvasElement) => Tick,
): void {
  const canvas = el('canvas')
  frame.prepend(canvas)
  let tick: Tick | null = null
  let seen = false
  let request = 0
  let previousMs = Number.NaN

  const loop = (nowMs: number) => {
    request = 0
    if (!seen || !tick) return
    const elapsed = (nowMs - previousMs) / 1000
    previousMs = nowMs
    try {
      report(section, tick(nowMs, Math.min(elapsed || 0, LONGEST_TICK_SECONDS)))
    } catch (error) {
      console.error(error)
      fail(section, STOPPED_DRAWING)
      return
    }
    request = requestAnimationFrame(loop)
  }

  new IntersectionObserver((entries) => {
    seen = entries.at(-1)!.isIntersecting
    if (!seen || request || section.dataset['state'] === 'failed') return
    try {
      tick ??= start(canvas)
    } catch (error) {
      console.error(error)
      fail(section, CANNOT_DRAW)
      return
    }
    previousMs = Number.NaN
    request = requestAnimationFrame(loop)
  }).observe(frame)
}

export function framedCamera(width: number, height: number): HostCamera {
  let zoom = 1
  return {
    get zoom() {
      return zoom
    },
    centerX: 0,
    centerZ: 0,
    resize(cssWidth, cssHeight) {
      zoom = Math.min(cssWidth / width, cssHeight / height)
    },
  }
}

export const settled = (art: ArtLoader, group: ArtGroup): boolean =>
  art.has(group) || filesOf(group).some((file) => art.lostFiles.includes(file))

export const arrived = (art: ArtLoader, file: string): boolean =>
  settled(art, groupOf(file)) && !art.lostFiles.includes(file)
