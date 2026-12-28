import type { GameObjects, Scene } from 'phaser'
import { MAX_NUMBERS, type FloatingNumber } from '../draw/damageNumbers.ts'

const STYLE = {
  fontFamily: '"Be Vietnam Pro", system-ui, sans-serif',
  fontSize: '18px',
  fontStyle: '500',
  color: '#ffffff',
  stroke: '#000000',
  strokeThickness: 4,
  resolution: 2,
  testString: '|MÉỘỄẨqgỵ',
}

export interface NumberLabels {
  show(numbers: readonly FloatingNumber[]): void
}

const FONT = `${STYLE.fontStyle} ${STYLE.fontSize} ${STYLE.fontFamily}`
const GLYPHS = 'Đỡ+-0123456789'

function remeasureOnceFontLoads(labels: readonly GameObjects.Text[]): void {
  globalThis.document?.fonts?.load(FONT, GLYPHS).then(
    () => {
      for (const label of labels) if (label.scene) label.style.update(true)
    },
    () => {},
  )
}

export function createNumberLabels(scene: Scene, depth: number): NumberLabels {
  const free: GameObjects.Text[] = Array.from({ length: MAX_NUMBERS }, () =>
    scene.add.text(0, 0, '', STYLE).setOrigin(0.5).setDepth(depth).setVisible(false),
  )
  remeasureOnceFontLoads([...free])
  const held = new Map<FloatingNumber, GameObjects.Text>()
  const live = new Set<FloatingNumber>()

  const release = (numbers: readonly FloatingNumber[]): void => {
    live.clear()
    for (const number of numbers) live.add(number)
    for (const [number, label] of held) {
      if (live.has(number)) continue
      free.push(label.setVisible(false))
      held.delete(number)
    }
  }

  const claim = (number: FloatingNumber): GameObjects.Text => {
    const label = free.pop()!.setVisible(true)
    held.set(number, label)
    return label
  }

  return {
    show(numbers) {
      release(numbers)
      for (const number of numbers) {
        const label = held.get(number) ?? claim(number)
        if (label.text !== number.text) label.setText(number.text)
        if (label.style.color !== number.color) label.setColor(number.color)
        label.setPosition(number.x, number.y).setAlpha(number.alpha).setScale(number.scale)
      }
    },
  }
}
