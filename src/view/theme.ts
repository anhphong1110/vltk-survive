import type { GameObjects, Scene } from 'phaser'
import { ICON_FRAME, iconKey } from '../art/icons'
import { ELEMENT_COLORS } from '../art/palette'
import { elementOfSect } from '../data/sects'
import type { SectId } from '../data/types'
import { renderScale } from './display'
import type { Box } from './focus'
import { FONT_FAMILY } from './font'

export const THEME = {
  night: 0x140f11,
  panel: 0x211719,
  lacquer: 0x4a1714,
  lacquerLit: 0x7a281d,
  disabled: 0x2a2224,
  gold: 0xe6c065,
  goldDim: 0x6f5a30,
  selected: 0xf3e6c4,
  locked: 0xc2b4a0,
} as const

export const INK = {
  gold: '#f0cf78',
  paper: '#f3e6c4',
  muted: '#c2b4a0',
} as const

export const TEXT = { small: 8, body: 9, heading: 14, title: 20 } as const

export function textStyle(size: number) {
  return {
    fontFamily: `"${FONT_FAMILY}", sans-serif`,
    fontSize: `${size}px`,
    fontStyle: size >= TEXT.heading ? '700' : '500',
    testString: '|MÉỘỄẨqgỵ',
  }
}

export interface TextOptions {
  size?: number
  color?: string
  originX?: number
  originY?: number
  width?: number
}

export function write(scene: Scene, x: number, y: number, content: string, options: TextOptions = {}): GameObjects.Text {
  const { size = TEXT.body, color = INK.paper, originX = 0, originY = 0, width } = options
  return scene.add
    .text(x, y, content, {
      ...textStyle(size),
      resolution: renderScale(scene),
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

export function drawIcon(scene: Scene, id: string, x: number, y: number, size: number): GameObjects.Image {
  return scene.add.image(x, y, iconKey(id), ICON_FRAME).setDisplaySize(size, size)
}
