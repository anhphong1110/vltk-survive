import type { GameObjects, Scene } from 'phaser'
import type { Figure } from '../art/figures/types'
import { STEP, type SimEvent } from '../sim/world'
import { headLift } from './anchors'
import { renderScale } from './display'
import { foeFigure } from './sprites'
import { TEXT, textStyle } from './theme'

export interface DamageNumbers {
  add(event: SimEvent): void
  tick(): void
}

const MAX_NUMBERS = 40
const LIFE = 0.5
const RISE = 30
const HEAD_GAP = 7

export function createDamageNumbers(scene: Scene, depth: number, hero: Figure): DamageNumbers {
  const slots: { text: GameObjects.Text; age: number }[] = Array.from({ length: MAX_NUMBERS }, () => ({
    text: scene.add
      .text(0, 0, '', { ...textStyle(TEXT.body), resolution: renderScale(scene), stroke: '#000000', strokeThickness: 2 })
      .setOrigin(0.5)
      .setDepth(depth)
      .setVisible(false),
    age: LIFE,
  }))

  const show = (x: number, y: number, figure: Figure, label: string, color: string, important: boolean) => {
    let slot = slots.find((candidate) => candidate.age >= LIFE)
    if (!slot && important) slot = slots.reduce((oldest, candidate) => (candidate.age > oldest.age ? candidate : oldest))
    if (!slot) return
    slot.age = 0
    slot.text.setText(label).setColor(color).setPosition(x, y - headLift(figure) - HEAD_GAP).setAlpha(1).setVisible(true)
  }

  return {
    add(event) {
      switch (event.type) {
        case 'enemyHit':
          show(event.x, event.y, foeFigure(event.kind), `${Math.round(event.amount)}`, event.crit ? '#ffe14d' : '#ffffff', false)
          break
        case 'heroHit':
          show(event.x, event.y, hero, `-${Math.round(event.amount)}`, '#ff5a50', true)
          break
        case 'heal':
          show(event.x, event.y, hero, `+${Math.round(event.amount)}`, '#7dff8a', true)
          break
        case 'block':
          show(event.x, event.y, hero, 'Đỡ', '#ffffff', true)
          break
      }
    },
    tick() {
      for (const slot of slots) {
        if (slot.age >= LIFE) continue
        slot.age += STEP
        slot.text.y -= RISE * STEP
        slot.text.setAlpha(Math.min(1, 2 * (1 - slot.age / LIFE)))
        if (slot.age >= LIFE) slot.text.setVisible(false)
      }
    },
  }
}
