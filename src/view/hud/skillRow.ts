import type { Scene } from 'phaser'
import { ICON_FRAME, iconKey } from '../../art/icons'
import { skillById } from '../../data/skills'
import { castInterval } from '../../sim/behaviors/shared'
import type { World } from '../../sim/world'
import { COLORS } from '../colors'
import type { Painter } from '../painter'
import { drawIcon, TEXT, THEME } from '../theme'
import { hudLabel } from './label'

const SLOTS = 4
const SLOT = { y: 316, w: 36, h: 42, pitch: 38 }
const ICON = 22
const CENTER = 320

export function createSkillRow(scene: Scene, depth: number) {
  const slots = Array.from({ length: SLOTS }, () => ({
    icon: drawIcon(scene, 'lock', 0, SLOT.y + 12, ICON).setScrollFactor(0).setDepth(depth + 0.2),
    level: hudLabel(scene, depth + 1, 0, SLOT.y + 26, 0.5, TEXT.small),
    shownId: '',
  }))

  return {
    draw(back: Painter, overlay: Painter, world: World, alpha: number): void {
      const count = Math.min(world.skills.length, SLOTS)
      const left = CENTER - (count * SLOT.pitch - (SLOT.pitch - SLOT.w)) / 2
      slots.forEach((slot, index) => {
        const skill = index < count ? world.skills[index] : null
        slot.icon.setVisible(skill !== null)
        slot.level.setVisible(skill !== null)
        if (!skill) return
        const center = left + index * SLOT.pitch + SLOT.w / 2
        const middle = SLOT.y + SLOT.h / 2
        back.draw('square', center, middle, SLOT.w, SLOT.h, THEME.goldDim, alpha)
        back.draw('square', center, middle, SLOT.w - 2, SLOT.h - 2, THEME.panel, alpha * 0.92)
        const interval = castInterval(world, skillById(skill.skillId).levels[skill.level - 1])
        const shade = ICON * Math.min(Math.max(world.cooldowns[index] / interval, 0), 1)
        overlay.draw('square', center, SLOT.y + 1 + shade / 2, ICON, shade, COLORS.black, alpha * 0.7)
        if (skill.skillId !== slot.shownId) {
          slot.shownId = skill.skillId
          slot.icon.setTexture(iconKey(skill.skillId), ICON_FRAME).setDisplaySize(ICON, ICON)
        }
        slot.icon.setPosition(center, SLOT.y + 12).setAlpha(alpha)
        slot.level.setPosition(center, SLOT.y + 26).setText(`Cấp ${skill.level}`).setAlpha(alpha)
      })
    },
  }
}
