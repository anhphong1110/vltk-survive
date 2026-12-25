import { vi } from 'vitest'
import type { Gallery, Config } from '../../review/truc-lam/gallery/store'
import { store } from '../../review/truc-lam/gallery/store'
import type { Journey } from '../../review/truc-lam/gallery/journey'
import type { Motif } from '../../review/truc-lam/effect-art'
import { MOTIFS } from '../../review/truc-lam/effect-art'

export interface Call {
  name: string
  args: unknown[]
}

export function recorder() {
  const calls: Call[] = []
  const properties: Record<string | symbol, unknown> = { canvas: { width: 640, height: 360 } }
  const ctx = new Proxy(properties, {
    get: (target, name) =>
      name in target
        ? target[name]
        : (...args: unknown[]) => {
            calls.push({ name: String(name), args })
            return { addColorStop() {} }
          },
    set: (target, name, value) => {
      target[name] = value
      return true
    },
  }) as unknown as CanvasRenderingContext2D
  return { ctx, calls }
}

const sheet = (name: string) => ({ name }) as unknown as HTMLImageElement
export const IMAGES = {
  'effects.png': sheet('effects'),
  'pilot/casts.png': sheet('casts'),
  'stage/foes.png': sheet('foes'),
}

const translatedTo = (calls: Call[], index: number) => {
  const [x, y] = calls[index - 2]!.args as number[]
  return { x: x!, y: y! }
}

export function motifsAt(calls: Call[], motif: Motif) {
  const index = MOTIFS.indexOf(motif)
  const [sx, sy] = [(index % 4) * 256, Math.floor(index / 4) * 256]
  return calls.flatMap((call, i) =>
    call.args[0] === IMAGES['effects.png'] && call.args[1] === sx && call.args[2] === sy ? [translatedTo(calls, i)] : [],
  )
}

export const chainBolts = (calls: Call[]) =>
  calls.flatMap((call, i) =>
    call.args[0] === IMAGES['pilot/casts.png'] && call.args[6] === -22
      ? [{ from: translatedTo(calls, i), length: call.args[7] as number }]
      : [],
  )

export class FakeElement {
  children: (FakeElement | string)[] = []
  textContent = ''
  checked = false
  disabled = false
  style: Record<string, string> = {}
  drawing = recorder()
  private listeners: [string, () => void][] = []
  readonly tag: string

  constructor(tag: string) {
    this.tag = tag
  }

  append(...nodes: (FakeElement | string)[]) {
    this.children.push(...nodes)
  }

  replaceChildren(...nodes: (FakeElement | string)[]) {
    this.children = nodes
  }

  addEventListener(type: string, listener: () => void) {
    this.listeners.push([type, listener])
  }

  fire(type: string) {
    for (const [name, listener] of this.listeners) if (name === type) listener()
  }

  setAttribute() {}

  getContext() {
    return this.drawing.ctx
  }

  all(): FakeElement[] {
    return [this, ...this.children.flatMap(child => (typeof child === 'string' ? [] : child.all()))]
  }

  get text(): string {
    return this.textContent + this.children.map(child => (typeof child === 'string' ? child : child.text)).join(' ')
  }

  press(label: string) {
    const found = this.all().find(node => node.tag === 'button' && node.textContent === label)
    if (!found) throw new Error(`Không có nút ${label}`)
    found.fire('click')
  }
}

export function stubDom() {
  const ids = new Map<string, FakeElement>()
  const byId = (id: string) => ids.get(id) ?? ids.set(id, new FakeElement('div')).get(id)!
  vi.stubGlobal('window', { devicePixelRatio: 1 })
  vi.stubGlobal('document', { createElement: (tag: string) => new FakeElement(tag), getElementById: byId })
  const host = () => new FakeElement('div')
  return { byId, host, asElement: (node: FakeElement) => node as unknown as HTMLElement }
}

export const CONFIG: Config = {
  stage: 1,
  skill: 'lienLoi',
  rank: 4,
  variant: undefined,
  count: 60,
  reduceFlash: true,
  relics: true,
}

export const JOURNEY: Journey = {
  worn: {},
  relics: [],
  manuals: [],
  claimed: [],
  learned: [],
  marked: false,
  run: 0,
  coins: 0,
  found: [],
  activated: [],
}

export const galleryWith = (config: Partial<Config> = {}, journey: Partial<Journey> = {}): Gallery => ({
  images: IMAGES,
  config: store({ ...CONFIG, ...config }),
  journey: store({ ...JOURNEY, ...journey }),
})
