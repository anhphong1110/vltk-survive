import type { EffectShape } from '../../art/effects/painter.ts'
import { affixBit, type AffixId } from '../../contracts/enemies.ts'
import { ENTITY_FLAGS, type EntityFlag, type WorldSnapshot } from '../../contracts/snapshot.ts'
import { DEPTH_SCALE } from '../../shell/groundProjection.ts'
import type { BattleLayers, Painter } from '../layers.ts'
import { foeHeightSu } from './foes.ts'
import { interpolate } from './interpolate.ts'
import type { LienKetPairs } from './lienKetPairs.ts'
import { HOSTILE_COLOR, INK } from './palette.ts'

export type StatusMark =
  | 'stunned'
  | 'shielded'
  | 'tanKhi'
  | 'armored'
  | 'lienKet'
  | 'phanChan'
  | 'hoaHoan'
  | 'hanSuong'
  | 'phanTach'
  | 'tocHanh'
  | 'burning'
  | 'bleeding'
  | 'slowed'

const MAX_MARKS = 2
const MARK_SPACING_SU = 22
const BADGE_SU = 20
const GLYPH_SU = 15
const HEAD_GAP_SU = 12
const TETHER_HEIGHT_SU = 30
const TETHER_WIDTH_SU = 3

const flag = (name: EntityFlag) => (flags: number) => (flags & ENTITY_FLAGS[name]) !== 0
const affix = (id: AffixId) => (_flags: number, affixMask: number) => (affixMask & affixBit(id)) !== 0
const hasArmour = affix('hoGiap')
const isShielded = flag('shielded')

const PRIORITY: readonly (readonly [StatusMark, (flags: number, affixMask: number) => boolean])[] = [
  ['stunned', flag('stunned')],
  ['shielded', isShielded],
  ['tanKhi', affix('tanKhi')],
  ['armored', (flags, affixMask) => hasArmour(flags, affixMask) && !isShielded(flags)],
  ['lienKet', affix('lienKet')],
  ['phanChan', affix('phanChan')],
  ['hoaHoan', affix('hoaHoan')],
  ['hanSuong', affix('hanSuong')],
  ['phanTach', affix('phanTach')],
  ['tocHanh', affix('tocHanh')],
  ['burning', flag('burning')],
  ['bleeding', flag('bleeding')],
  ['slowed', flag('slowed')],
]

const BADGES: Readonly<Record<StatusMark, readonly [EffectShape, number]>> = {
  stunned: ['swirl', 0xffe66d],
  shielded: ['shield', 0x8fd8ff],
  tanKhi: ['bubble', 0xd8e2e8],
  armored: ['crest', 0xd0a060],
  lienKet: ['root', 0xff5a6e],
  phanChan: ['spike', 0xff9a3c],
  hoaHoan: ['ember', 0xffb020],
  hanSuong: ['snowflake', 0xbfe9ff],
  phanTach: ['pod', 0x9dff6a],
  tocHanh: ['chevron', 0xffffff],
  burning: ['flame', 0xff7a2a],
  bleeding: ['drop', 0xff3b3b],
  slowed: ['boot', 0x6aa8ff],
}

const known = new Map<number, readonly StatusMark[]>()

export function statusMarks(flags: number, affixMask: number): readonly StatusMark[] {
  const key = (flags << 8) | affixMask
  let marks = known.get(key)
  if (!marks) {
    marks = PRIORITY.filter(([, applies]) => applies(flags, affixMask))
      .slice(0, MAX_MARKS)
      .map(([mark]) => mark)
    known.set(key, marks)
  }
  return marks
}

export function drawStatusMarks(
  layers: BattleLayers,
  world: Readonly<WorldSnapshot>,
  alpha: number,
  pairs: LienKetPairs,
): void {
  drawTethers(layers.status, world, alpha, pairs)
  const { enemies } = world
  for (let slot = 0; slot < enemies.count; slot++) {
    const marks = statusMarks(enemies.flags[slot]!, enemies.affixMask[slot]!)
    if (marks.length === 0) continue
    const x = interpolate(enemies.previousX[slot]!, enemies.x[slot]!, alpha)
    const feetY = interpolate(enemies.previousZ[slot]!, enemies.z[slot]!, alpha) * DEPTH_SCALE
    const y = feetY - foeHeightSu(world, slot) - HEAD_GAP_SU
    for (let index = 0; index < marks.length; index++) {
      drawBadge(layers.status, marks[index]!, x + (index - (marks.length - 1) / 2) * MARK_SPACING_SU, y)
    }
  }
}

function drawBadge(painter: Painter, mark: StatusMark, x: number, y: number): void {
  const [shape, color] = BADGES[mark]
  painter.draw('disc', x, y, BADGE_SU, BADGE_SU, INK, 0.85)
  painter.draw(shape, x, y, GLYPH_SU, GLYPH_SU, color)
}

function drawTethers(painter: Painter, { enemies }: Readonly<WorldSnapshot>, alpha: number, pairs: LienKetPairs): void {
  pairs.update(enemies)
  const chest = (slot: number) => ({
    x: interpolate(enemies.previousX[slot]!, enemies.x[slot]!, alpha),
    y: interpolate(enemies.previousZ[slot]!, enemies.z[slot]!, alpha) * DEPTH_SCALE - TETHER_HEIGHT_SU,
  })
  for (let index = 0; index < pairs.count; index++) {
    painter.line(chest(pairs.ownerSlot[index]!), chest(pairs.partnerSlot[index]!), TETHER_WIDTH_SU, HOSTILE_COLOR, 0.85)
  }
}
