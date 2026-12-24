import type { GameObjects, Scene } from 'phaser'
import { ELEMENT_COLORS } from '../art/palette'
import { elementOfSect } from '../data/sects'
import type { SectId } from '../data/types'
import type { Box } from './focus'

export const THEME = {
  night: 0x140f11,
  panel: 0x211719,
  lacquer: 0x4a1714,
  lacquerLit: 0x7a281d,
  disabled: 0x2a2224,
  gold: 0xe6c065,
  goldDim: 0x6f5a30,
} as const

export const INK = {
  gold: '#f0cf78',
  paper: '#f3e6c4',
  muted: '#a39482',
} as const

export const TEXT_STYLE = { fontFamily: 'sans-serif', testString: '|MÉỘỄẨqgỵ' } as const

export interface TextOptions {
  size?: number
  color?: string
  originX?: number
  originY?: number
  width?: number
}

export function write(scene: Scene, x: number, y: number, content: string, options: TextOptions = {}): GameObjects.Text {
  const { size = 11, color = INK.paper, originX = 0, originY = 0, width } = options
  return scene.add
    .text(x, y, content, {
      ...TEXT_STYLE,
      fontSize: `${size}px`,
      color,
      align: originX === 0.5 ? 'center' : 'left',
      wordWrap: width ? { width } : undefined,
    })
    .setOrigin(originX, originY)
}

export function elementTextColor(sect: SectId): string {
  return `#${ELEMENT_COLORS[elementOfSect(sect)].toString(16).padStart(6, '0')}`
}

export function panel(scene: Scene, { x, y, w, h }: Box, border: number = THEME.goldDim): GameObjects.Rectangle {
  return scene.add.rectangle(x, y, w, h, THEME.panel).setOrigin(0).setStrokeStyle(1, border)
}
