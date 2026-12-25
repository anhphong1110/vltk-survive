import { BUFFS } from '../../../src/data/buffs'
import { GEAR } from '../../../src/data/gear'
import { PERKS } from '../../../src/data/perks'
import { RELICS } from '../../../src/data/relics'
import { THO_SKILLS } from '../../../src/data/skills/tho'
import type { VariantId } from '../../../src/data/variants'
import { ICON_COLUMNS, iconCell } from '../catalog'
import type { EffectId, Rank } from '../effects'
import { sizeCanvas } from '../dom'
import type { Images, Stage } from '../stage'
import type { Journey } from './journey'

export interface Config {
  stage: Stage
  skill: EffectId
  rank: Rank
  variant: VariantId | undefined
  count: number
  reduceFlash: boolean
  relics: boolean
}

export interface Store<T> {
  get(): T
  set(patch: Partial<T>): void
  watch(listener: (value: T) => void): void
}

export function store<T extends object>(initial: T): Store<T> {
  let value = initial
  const listeners: ((value: T) => void)[] = []
  return {
    get: () => value,
    set(patch) {
      value = { ...value, ...patch }
      for (const listener of listeners) listener(value)
    },
    watch(listener) {
      listeners.push(listener)
      listener(value)
    },
  }
}

export interface Gallery {
  images: Images
  config: Store<Config>
  journey: Store<Journey>
}

const NAMED: readonly { id: string; name: string }[] = [...THO_SKILLS, ...BUFFS, ...PERKS, ...GEAR, ...RELICS]

export const nameOf = (id: string) => NAMED.find(entry => entry.id === id)?.name ?? id

const CELL = 256

export function iconCanvas(images: Images, id: string, size: number, badge?: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.className = 'icon'
  canvas.title = `${nameOf(id)} · ${size}px`
  const ctx = sizeCanvas(canvas, size, size)
  ctx.imageSmoothingQuality = 'high'
  const sheet = images['icons.png']
  const cell = iconCell(id)
  const [sx, sy] = [(cell % ICON_COLUMNS) * CELL, Math.floor(cell / ICON_COLUMNS) * CELL]
  if (sheet) ctx.drawImage(sheet, sx, sy, CELL, CELL, 0, 0, canvas.width, canvas.height)
  if (badge) {
    const side = canvas.width * 0.44
    ctx.fillStyle = '#e8b84a'
    ctx.fillRect(canvas.width - side, canvas.height - side, side, side)
    ctx.fillStyle = '#1b1206'
    ctx.font = `700 ${side * 0.72}px system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(badge, canvas.width - side / 2, canvas.height - side / 2)
  }
  return canvas
}
