import type { EffectFrame } from '../../src/art/effects/frame'
import { SKILL_GLYPHS } from '../../src/art/effects/motifs'
import type { EffectPainter } from '../../src/art/effects/painter'
import { ELEMENT_COLORS } from '../../src/art/palette'
import { elementOfSect } from '../../src/data/sects'
import type { SkillDef } from '../../src/data/types'
import { FORM_RANKS, type Form } from '../../src/rules/form'
import type { Point } from '../../src/sim/arena'

export interface Drawn {
  shape: string
  x: number
  y: number
  width: number
  height: number
  color: number
  alpha: number
  ends?: Point[]
  angle?: number
  originY?: number
  flip?: boolean
}

export function recordDraws(paint: (painter: EffectPainter) => void): Drawn[] {
  const drawn: Drawn[] = []
  paint({
    draw: (shape, x, y, width, height, color, alpha = 1, angle = 0) => drawn.push({ shape, x, y, width, height, color, alpha, angle }),
    line: (from, to, width, color, alpha = 1) =>
      drawn.push({ shape: 'line', x: from.x, y: from.y, width, height: width, color, alpha, ends: [{ ...from }, { ...to }] }),
    sprite: (key, _frame, x, y, options) => {
      const { alpha = 1, angle = 0, originY = 0.5, flip = false } = options ?? {}
      drawn.push({ shape: key, x, y, width: 0, height: 0, color: 0, alpha, angle, originY, flip })
    },
  })
  return drawn
}

const CENTRE = { x: 500, y: 400 }
const GUARD_ORBIT = 22
const EXTRA_BOUNCES = 3

const statsOf = (skill: SkillDef, form: Form) => skill.levels[FORM_RANKS[form - 1] - 1]

export function frameOf(skill: SkillDef, form: Form, overrides: Partial<EffectFrame> = {}): EffectFrame {
  const stats = statsOf(skill, form)
  const radius = skill.behavior === 'guard' ? GUARD_ORBIT : stats.radius
  return {
    ...CENTRE,
    radius,
    form,
    color: ELEMENT_COLORS[elementOfSect(skill.sect)],
    glyph: SKILL_GLYPHS[skill.id],
    trait: skill.level3Effect,
    age: 0.2,
    seed: 11,
    heading: 0.4,
    count: stats.count,
    points: [{ x: CENTRE.x + (skill.behavior === 'chain' ? radius * 0.85 : 0), y: CENTRE.y }],
    view: { x: 180, y: 220, w: 640, h: 360 },
    lean: false,
    particles: 1,
    missed: false,
    lit: [],
    ...overrides,
  }
}

export function castPoints(skill: SkillDef, form: Form): Point[] {
  const count = statsOf(skill, form).count + (skill.behavior === 'chain' && skill.tags.includes('nay') ? EXTRA_BOUNCES : 0)
  return Array.from({ length: count }, (_, index) => {
    const angle = index * 2.399
    return { x: CENTRE.x + Math.cos(angle) * 90, y: CENTRE.y + Math.sin(angle) * 90 }
  })
}

export function reachOf({ x, y, width, height, ends }: Drawn, centre: Point): number {
  if (ends) return Math.max(...ends.map((end) => Math.hypot(end.x - centre.x, end.y - centre.y))) + width / 2
  return Math.hypot(x - centre.x, y - centre.y) + Math.max(width, height) / 2
}
