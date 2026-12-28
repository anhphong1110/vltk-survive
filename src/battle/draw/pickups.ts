import { iconFile } from '../../art/iconIndex.ts'
import type { PickupBuffer } from '../../contracts/snapshot.ts'
import { GEAR_RARITIES, type GearRarity } from '../../contracts/gear.ts'
import { PICKUP_KINDS, type PickupKind } from '../../contracts/simEvents.ts'
import { DEPTH_SCALE } from '../../shell/groundProjection.ts'
import type { EffectShape } from '../../art/effects/painter.ts'
import { WHOLE_IMAGE, type BattleLayers, type Painter } from '../layers.ts'
import { INK } from './palette.ts'

const HOVER_SU = 14
const BOB_SU = 3
const BOB_RATE = 0.004
const INK_RIM_SU = 2
const BADGE_OFFSET_SU = 6
const QUARTER_TURN = Math.PI / 4
const RARITY_COLORS: Readonly<Record<GearRarity, number>> = {
  common: 0xb7c4cc,
  uncommon: 0x73b9ff,
  rare: 0xffd05b,
  legendary: 0xe0a0ff,
}

const icon = (kind: PickupKind, size: number) =>
  ({ key: iconFile({ group: 'pickup', id: kind }), options: { width: size, height: size } })

const ICONS: Readonly<Record<PickupKind, ReturnType<typeof icon>>> = {
  xp: icon('xp', 18),
  gold: icon('gold', 20),
  gear: icon('gear', 22),
}

type Badge = (painter: Painter, x: number, y: number) => void

function gem(painter: Painter, shape: EffectShape, x: number, y: number, size: number, color: number, angle = 0): void {
  painter.draw(shape, x, y, size + INK_RIM_SU, size + INK_RIM_SU, INK, 1, angle)
  painter.draw(shape, x, y, size, size, color, 1, angle)
}

const commonBadge: Badge = (painter, x, y) => gem(painter, 'disc', x, y, 7, RARITY_COLORS.common)

const uncommonBadge: Badge = (painter, x, y) => {
  gem(painter, 'disc', x - 3, y, 5, RARITY_COLORS.uncommon)
  gem(painter, 'disc', x + 3, y, 5, RARITY_COLORS.uncommon)
}

const rareBadge: Badge = (painter, x, y) => {
  gem(painter, 'square', x, y, 7, RARITY_COLORS.rare)
  gem(painter, 'square', x, y, 7, RARITY_COLORS.rare, QUARTER_TURN)
}

const legendaryBadge: Badge = (painter, x, y) => {
  gem(painter, 'square', x, y, 9, RARITY_COLORS.legendary)
  painter.draw('square', x, y - 2, 6, 1, INK)
  painter.draw('square', x, y + 2, 6, 1, INK)
  painter.draw('square', x, y, 1, 4, INK)
}

const GEAR_BADGES: Readonly<Record<GearRarity, Badge>> = {
  common: commonBadge,
  uncommon: uncommonBadge,
  rare: rareBadge,
  legendary: legendaryBadge,
}

export function drawPickups(layers: BattleLayers, pickups: Readonly<PickupBuffer>, nowMs: number): void {
  for (let slot = 0; slot < pickups.count; slot++) {
    const bob = Math.sin(nowMs * BOB_RATE + pickups.uid[slot]!) * BOB_SU
    const x = pickups.x[slot]!
    const y = pickups.z[slot]! * DEPTH_SCALE - HOVER_SU + bob
    const kind = PICKUP_KINDS[pickups.pickupKindIndex[slot]!]!
    const { key, options } = ICONS[kind]
    layers.pickups.sprite(key, WHOLE_IMAGE, x, y, options)
    if (kind === 'gear') {
      GEAR_BADGES[GEAR_RARITIES[pickups.rarityIndex[slot]!]!](layers.pickups, x + BADGE_OFFSET_SU, y + BADGE_OFFSET_SU)
    }
  }
}
