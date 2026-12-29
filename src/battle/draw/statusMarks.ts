import type { EffectShape } from '../../art/effects/painter.ts'
import { iconFile } from '../../art/iconIndex.ts'
import { affixBit, type AffixId } from '../../contracts/enemies.ts'
import { ENTITY_FLAGS, type EntityFlag, type WorldSnapshot } from '../../contracts/snapshot.ts'
import { DEPTH_SCALE } from '../../shell/groundProjection.ts'
import { WHOLE_IMAGE, type BattleLayers, type Painter } from '../layers.ts'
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
const MARK_GAP_SU = 2
const BADGE_SU = 20
const GLYPH_SU = 15
const ICON_SU = 26
const ICON_SIZE = { width: ICON_SU, height: ICON_SU }
const HEAD_GAP_SU = 15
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

type Badge = { icon: string } | { shape: EffectShape; color: number }

const affixIcon = (id: AffixId): Badge => ({ icon: iconFile({ group: 'affix', id }) })
const glyph = (shape: EffectShape, color: number): Badge => ({ shape, color })

const BADGES: Readonly<Record<StatusMark, Badge>> = {
  stunned: glyph('swirl', 0xffe66d),
  shielded: glyph('shield', 0x8fd8ff),
  tanKhi: affixIcon('tanKhi'),
  armored: affixIcon('hoGiap'),
  lienKet: affixIcon('lienKet'),
  phanChan: affixIcon('phanChan'),
  hoaHoan: affixIcon('hoaHoan'),
  hanSuong: affixIcon('hanSuong'),
  phanTach: affixIcon('phanTach'),
  tocHanh: affixIcon('tocHanh'),
  burning: glyph('flame', 0xff7a2a),
  bleeding: glyph('drop', 0xff3b3b),
  slowed: glyph('boot', 0x6aa8ff),
}

const widthOf = (mark: StatusMark) => ('icon' in BADGES[mark] ? ICON_SU : BADGE_SU)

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
    const first = marks[0]!
    const second = marks[1]
    if (!second) {
      drawBadge(layers.status, first, x, y)
      continue
    }
    const halfSpacing = ((widthOf(first) + widthOf(second)) / 2 + MARK_GAP_SU) / 2
    drawBadge(layers.status, first, x - halfSpacing, y)
    drawBadge(layers.status, second, x + halfSpacing, y)
  }
}

function drawBadge(painter: Painter, mark: StatusMark, x: number, y: number): void {
  const badge = BADGES[mark]
  if ('icon' in badge) {
    painter.sprite(badge.icon, WHOLE_IMAGE, x, y, ICON_SIZE)
    return
  }
  painter.draw('disc', x, y, BADGE_SU, BADGE_SU, INK, 0.85)
  painter.draw(badge.shape, x, y, GLYPH_SU, GLYPH_SU, badge.color)
}

function drawTethers(painter: Painter, world: Readonly<WorldSnapshot>, alpha: number, pairs: LienKetPairs): void {
  const { enemies } = world
  pairs.update(world)
  const chest = (slot: number) => ({
    x: interpolate(enemies.previousX[slot]!, enemies.x[slot]!, alpha),
    y: interpolate(enemies.previousZ[slot]!, enemies.z[slot]!, alpha) * DEPTH_SCALE - TETHER_HEIGHT_SU,
  })
  for (let index = 0; index < pairs.count; index++) {
    painter.line(chest(pairs.ownerSlot[index]!), chest(pairs.partnerSlot[index]!), TETHER_WIDTH_SU, HOSTILE_COLOR, 0.85)
  }
}
