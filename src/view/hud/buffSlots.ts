import type { Scene } from 'phaser'
import { ICON_FRAME, iconKey } from '../../art/icons'
import { BUFF_COOLDOWN, BUFF_DURATION } from '../../data/buffs'
import type { BuffSlot, Side } from '../../rules/buffs'
import { COLORS } from '../colors'
import type { Painter } from '../painter'
import { drawIcon, INK, TEXT, THEME } from '../theme'
import { hudLabel } from './label'

export interface BuffSlotView {
  state: 'empty' | 'ready' | 'active' | 'cooling'
  ratio: number
  seconds: number
}

const ROUNDING_SLACK = 1e-6
const SLOT = { y: 316, w: 62, h: 42 }
const LEFT = [178, 400]
const ICON = 22
const KEYS = ['Q', 'E']
const MOUSE = ['mouseLeft', 'mouseRight']

export function buffSlotView(slot: BuffSlot | null): BuffSlotView {
  if (!slot) return { state: 'empty', ratio: 0, seconds: 0 }
  if (slot.remaining > 0) return timed('active', slot.remaining, BUFF_DURATION)
  if (slot.cooldown > 0) return timed('cooling', slot.cooldown, BUFF_COOLDOWN)
  return { state: 'ready', ratio: 0, seconds: 0 }
}

function timed(state: 'active' | 'cooling', left: number, total: number): BuffSlotView {
  return { state, ratio: left / total, seconds: Math.ceil(left - ROUNDING_SLACK) }
}

function statusText({ state, seconds }: BuffSlotView): string {
  if (state === 'active') return `Bật ${seconds} giây`
  if (state === 'cooling') return `Hồi ${seconds} giây`
  return state === 'ready' ? 'Sẵn sàng' : 'Trống'
}

const STATUS_INKS: Record<BuffSlotView['state'], string> = {
  empty: INK.muted,
  ready: INK.paper,
  active: INK.gold,
  cooling: INK.muted,
}

export function createBuffSlot(scene: Scene, depth: number, side: Side) {
  const x = LEFT[side]
  const { y, w, h } = SLOT
  const icon = drawIcon(scene, 'lock', x + 14, y + 13, ICON).setScrollFactor(0).setDepth(depth + 0.2)
  drawIcon(scene, MOUSE[side], x + 34, y + 12, 18).setScrollFactor(0).setDepth(depth + 0.2)
  hudLabel(scene, depth + 1, x + 50, y + 5, 0.5).setText(KEYS[side])
  const status = hudLabel(scene, depth + 1, x + w / 2, y + 27, 0.5, TEXT.small)
  let shownId = ''
  let shownInk = ''

  return {
    draw(back: Painter, overlay: Painter, slot: BuffSlot | null, backingAlpha: number): void {
      const view = buffSlotView(slot)
      const active = view.state === 'active'
      back.draw('square', x + w / 2, y + h / 2, w, h, active ? THEME.gold : THEME.goldDim, backingAlpha)
      const border = active ? 2 : 1
      back.draw('square', x + w / 2, y + h / 2, w - border * 2, h - border * 2, THEME.panel, backingAlpha * 0.92)
      const shade = view.state === 'cooling' ? ICON * view.ratio : 0
      overlay.draw('square', x + 14, y + 2 + shade / 2, ICON, shade, COLORS.black, 0.7)
      const timeLeft = active ? (w - 4) * view.ratio : 0
      const track = active ? w - 2 : 0
      overlay.draw('square', x + w / 2, y + h - 3, track, 4, COLORS.black)
      overlay.draw('square', x + 2 + timeLeft / 2, y + h - 3, timeLeft, 2, THEME.gold)
      if (slot && slot.id !== shownId) {
        shownId = slot.id
        icon.setTexture(iconKey(slot.id), ICON_FRAME).setDisplaySize(ICON, ICON)
      }
      icon.setVisible(slot !== null)
      status.setText(statusText(view))
      if (shownInk !== STATUS_INKS[view.state]) {
        shownInk = STATUS_INKS[view.state]
        status.setColor(shownInk)
      }
    },
  }
}
