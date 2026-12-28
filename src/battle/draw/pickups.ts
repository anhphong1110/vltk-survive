import type { PickupBuffer } from '../../contracts/snapshot.ts'
import { GEAR_RARITIES, type GearRarity } from '../../contracts/gear.ts'
import { PICKUP_KINDS } from '../../contracts/simEvents.ts'
import { DEPTH_SCALE } from '../../shell/groundProjection.ts'
import type { EffectShape } from '../../art/effects/painter.ts'
import type { BattleLayers, Painter } from '../layers.ts'
import { INK } from './palette.ts'

const HOVER_SU = 14
const BOB_SU = 3
const BOB_RATE = 0.004
const INK_RIM_SU = 4
const QUARTER_TURN = Math.PI / 4
const XP_COLOR = 0x4de3c1
const GOLD_COLOR = 0xffcf3f
const RARITY_COLORS: Readonly<Record<GearRarity, number>> = {
  common: 0xb7c4cc,
  uncommon: 0x73b9ff,
  rare: 0xffd05b,
  legendary: 0xe0a0ff,
}

type Marker = (painter: Painter, x: number, y: number) => void

function gem(painter: Painter, shape: EffectShape, x: number, y: number, size: number, color: number, angle = 0): void {
  painter.draw(shape, x, y, size + INK_RIM_SU, size + INK_RIM_SU, INK, 1, angle)
  painter.draw(shape, x, y, size, size, color, 1, angle)
}

const xpRing: Marker = (painter, x, y) => gem(painter, 'ring', x, y, 14, XP_COLOR)

const goldCoins: Marker = (painter, x, y) => {
  gem(painter, 'diamond', x, y, 18, GOLD_COLOR)
  gem(painter, 'diamond', x, y, 6, GOLD_COLOR)
}

const commonGear: Marker = (painter, x, y) => gem(painter, 'disc', x, y, 13, RARITY_COLORS.common)

const uncommonGear: Marker = (painter, x, y) => {
  gem(painter, 'disc', x - 5, y, 9, RARITY_COLORS.uncommon)
  gem(painter, 'disc', x + 5, y, 9, RARITY_COLORS.uncommon)
}

const rareGear: Marker = (painter, x, y) => {
  gem(painter, 'square', x, y, 13, RARITY_COLORS.rare)
  gem(painter, 'square', x, y, 13, RARITY_COLORS.rare, QUARTER_TURN)
}

const legendaryGear: Marker = (painter, x, y) => {
  gem(painter, 'square', x, y, 17, RARITY_COLORS.legendary)
  painter.draw('square', x, y - 4, 11, 2, INK)
  painter.draw('square', x, y + 4, 11, 2, INK)
  painter.draw('square', x, y, 2, 8, INK)
}

const GEAR_MARKERS: Readonly<Record<GearRarity, Marker>> = {
  common: commonGear,
  uncommon: uncommonGear,
  rare: rareGear,
  legendary: legendaryGear,
}

function markerOf(pickups: Readonly<PickupBuffer>, slot: number): Marker {
  const kind = PICKUP_KINDS[pickups.pickupKindIndex[slot]!]
  if (kind === 'xp') return xpRing
  if (kind === 'gold') return goldCoins
  return GEAR_MARKERS[GEAR_RARITIES[pickups.rarityIndex[slot]!]!]
}

export function drawPickups(layers: BattleLayers, pickups: Readonly<PickupBuffer>, nowMs: number): void {
  for (let slot = 0; slot < pickups.count; slot++) {
    const bob = Math.sin(nowMs * BOB_RATE + pickups.uid[slot]!) * BOB_SU
    const y = pickups.z[slot]! * DEPTH_SCALE - HOVER_SU + bob
    markerOf(pickups, slot)(layers.pickups, pickups.x[slot]!, y)
  }
}
