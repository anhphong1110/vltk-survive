import type { Scene } from 'phaser'
import { GEAR_ICONS } from './gear'
import type { Draw } from './marks'
import { RELIC_ICONS } from './relics'
import { paintFromSheet } from './sheets'
import { SKILL_ICONS } from './skills'
import { UI_ICONS } from './ui'

export { loadIconSheets } from './sheets'

export const ICON_SIZE = 24
export const ICON_FRAME = 'icon'
const BAKE_SCALE = 5
const PADDING = 4

export const ICONS: Record<string, Draw> = { ...SKILL_ICONS, ...GEAR_ICONS, ...RELIC_ICONS, ...UI_ICONS }

export function iconKey(id: string): string {
  return `icon:${id}`
}

export function bakeIcons(scene: Scene): void {
  const size = ICON_SIZE * BAKE_SCALE
  for (const [id, draw] of Object.entries(ICONS)) {
    if (scene.textures.exists(iconKey(id))) continue
    const texture = scene.textures.createCanvas(iconKey(id), size + PADDING * 2, size + PADDING * 2)!
    const { context } = texture
    context.translate(PADDING, PADDING)
    context.scale(BAKE_SCALE, BAKE_SCALE)
    if (!paintFromSheet(scene, context, id, ICON_SIZE)) draw(context)
    texture.add(ICON_FRAME, 0, PADDING, PADDING, size, size)
    texture.refresh()
  }
}
