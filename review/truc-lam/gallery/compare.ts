import { variantById, VARIANT_TUNING, type VariantId } from '../../../src/data/variants'
import type { Point } from '../../../src/sim/arena'
import { el, sizeCanvas } from '../dom'
import { drawEffect } from '../effect-art'
import { effectTargets, plan, type Cue, type Part } from '../effects'
import { drawFigure } from '../foes'
import { drawHero, feetOf } from '../hero'
import { HOME, hipOf } from '../player'
import { cameraAround } from '../scene'
import { drawGround } from '../stage'
import { iconCanvas, type Gallery } from './store'

const SIZE = { w: 480, h: 240 }
const PERIOD = 2.2
const TRIGGER_AT = 1.1
const PACK: readonly Point[] = [
  { x: HOME.x + 80, y: HOME.y - 30 },
  { x: HOME.x + 140, y: HOME.y + 30 },
  { x: HOME.x + 340, y: HOME.y - 10 },
]
const CHOICES: readonly (VariantId | undefined)[] = [undefined, 'lienHoan', 'hoiLoi', 'loiAn']
const BADGES: Partial<Record<VariantId, string>> = { lienHoan: 'H', hoiLoi: 'V', loiAn: 'Ấ' }

function detonation(targets: readonly Point[]): Part[] {
  const [first] = targets
  if (!first) return []
  const talisman = { key: 'talisman', from: first, to: first, delay: TRIGGER_AT - 0.3, length: 0.3, size: 0 }
  const blasts = targets.map(to => ({
    key: 'hit',
    from: to,
    to,
    delay: TRIGGER_AT,
    length: 0.35,
    size: VARIANT_TUNING.loiAn.blastRadius,
  }))
  return [talisman, ...blasts]
}

export function createComparisons(gallery: Gallery, host: HTMLElement) {
  const feet = feetOf(HOME)
  const panes = CHOICES.map(variant => {
    const canvas = el('canvas')
    const targets = effectTargets('lienLoi', 4, variant, PACK, feet)
    const cue: Cue = { id: 'lienLoi', rank: 4, variant, targets, lean: true, reduceFlash: true }
    const parts = plan(cue, { feet, tip: hipOf(HOME) })
    if (variant === 'loiAn') parts.push(...detonation(targets))
    const title = variant ? `${variantById(variant).name} · ${targets.length} lần trúng` : `Gốc · ${targets.length} lần trúng`
    const caption = el('figcaption', {}, iconCanvas(gallery.images, 'lienLoi', 32, variant && BADGES[variant]), title)
    host.append(el('figure', {}, canvas, caption))
    return { ctx: sizeCanvas(canvas, SIZE.w, SIZE.h), cue, parts }
  })
  const camera = cameraAround({ x: HOME.x + 170, y: HOME.y - 20 }, SIZE.w, SIZE.h)

  return (time: number) => {
    const since = time % PERIOD
    for (const { ctx, cue, parts } of panes) {
      const scale = ctx.canvas.width / camera.w
      ctx.setTransform(scale, 0, 0, scale, -camera.x * scale, -camera.y * scale)
      drawGround(ctx, gallery.images, 1, time, true)
      drawEffect(ctx, gallery.images, cue, parts, since, 'ground')
      for (const at of PACK) {
        drawFigure(ctx, gallery.images, { at, key: 'thoPhi', frame: 0, scarf: '#4fbf5a' }, HOME)
      }
      const pose = { aim: 0, step: null, motion: since < 0.2 ? 'cast' : 'idle', seconds: since, tier: 2 } as const
      const tip = drawHero(ctx, gallery.images, pose, HOME)
      drawEffect(ctx, gallery.images, cue, parts, since, 'air', { feet, tip })
    }
  }
}
