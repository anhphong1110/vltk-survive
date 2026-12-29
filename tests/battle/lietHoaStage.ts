import { VFX_SHEETS, type SheetName } from '../../src/art/effects/vfxSheets.ts'
import { heroArt } from '../../src/art/figures/heroArt.ts'
import type { Clip } from '../../src/battle/effects/clips.ts'
import type { SheetClip } from '../../src/battle/effects/sheetClips.ts'
import type { ActiveSkillId, SkillVariantId } from '../../src/contracts/skills.ts'
import { ALL_SKILL_SPECS } from '../../src/data/skills/catalog.ts'
import { toStage } from '../../src/shell/groundProjection.ts'
import { seconds } from '../unit/legendary.harness.ts'
import {
  activeStage,
  FOES,
  radiusDrawn,
  sheetKey,
  type Foe,
  type Frame,
} from './huyenLoiStage.ts'

const FIRE = ALL_SKILL_SPECS.filter(({ sect }) => sect === 'lietHoa')
export const ACTIVES = FIRE.flatMap((spec) => (spec.kind !== 'buff' ? [spec] : []))
export const BUFFS = FIRE.flatMap((spec) => (spec.kind === 'buff' ? [spec.id] : []))

export const HERO_CHEST = heroArt('lietHoa').hipAboveFeet

export const STAGES: Partial<Record<ActiveSkillId, readonly Foe[]>> = {
  viemBocTram: [{ dx: 50, dz: 0, hp: 1 }, { dx: 110, dz: 40 }],
  chuTuocAn: [{ dx: 70, dz: 0, hp: 150 }, { dx: 130, dz: 0 }, { dx: -90, dz: 30 }],
  cuuDuongLienHoa: [...FOES, { dx: 40, dz: -40, boss: true }],
}

export const SIGNATURE: Partial<Record<ActiveSkillId, SheetName>> = {
  hoaTienLienChau: 'fire/hoaTienLienChau',
  phiDaoHoiToan: 'fire/phiDaoHoiToan',
  viemBocTram: 'fire/viemBocTram',
  hoaVuManThien: 'fire/hoaVuManThien',
  xichViemXung: 'fire/xichViemXung',
  phuongHoangNietBan: 'fire/phuongHoangNietBan',
  hoaLienTram: 'fire/hoaLienTram',
  chuTuocAn: 'fire/chuTuocAn',
  cuuDuongLienHoa: 'fire/cuuDuongLienHoa',
}

export const phaseOf = (frame: Frame, skillId: ActiveSkillId, phase: 'windup' | 'active') =>
  frame.events.flatMap((event) =>
    event.type === 'skillPhaseStarted' && event.phase === phase && event.skillId === skillId ? [event] : [],
  )[0]

export const castOnce = (
  skillId: ActiveSkillId,
  variantId: SkillVariantId | null,
  ticks = seconds(1),
  foes = STAGES[skillId],
) => {
  const scene = activeStage(skillId, variantId, foes)
  const frames = scene.runUntil((frame) => phaseOf(frame, skillId, 'active') !== undefined)
  return { ...scene, frames: [...frames, ...scene.run(ticks)] }
}

export type Scene = ReturnType<typeof activeStage>

export const clipsIn = (frames: readonly Frame[], sheet: SheetName) =>
  frames.flatMap(({ clips }) => clips.filter(({ book }) => book.key === sheetKey(sheet))) as SheetClip[]

// A soft sheet paints two cross-faded frames on one spot; the first carries the clip's alpha.
export const firstPerSpot = <T extends { x: number; y: number; layer?: string }>(sprites: readonly T[]): T[] =>
  sprites.filter((sprite, index) => sprites.findIndex((other) =>
    other.x === sprite.x && other.y === sprite.y && other.layer === sprite.layer) === index)

export const spritesIn = (frame: Pick<Frame, 'sprites'>, sheet: SheetName) => {
  const painted = frame.sprites.filter(({ key }) => key === sheetKey(sheet))
  return VFX_SHEETS[sheet].soft ? firstPerSpot(painted) : painted
}

export const radiusOf = (sheet: SheetName, { width }: Clip) =>
  (width / VFX_SHEETS[sheet].width) * VFX_SHEETS[sheet].radius

export const clipRadii = (frames: readonly Frame[], sheet: SheetName) =>
  clipsIn(frames, sheet).map((clip) => Math.round(radiusOf(sheet, clip)))

export const spriteRadii = (frame: Pick<Frame, 'sprites'>, sheet: SheetName) =>
  spritesIn(frame, sheet).map((sprite) => Math.round(radiusDrawn(sheet, sprite)))

export const projectilesOf = ({ arena }: Scene, skillId: ActiveSkillId) => {
  const { projectiles, effectKinds } = arena.sim.snapshot
  return Array.from({ length: projectiles.count }, (_, slot) => slot)
    .filter((slot) => effectKinds[projectiles.kindIndex[slot]!] === skillId && projectiles.radius[slot]! > 0)
}

export const mostAtOnce = (frames: readonly Frame[], sheet: SheetName) =>
  Math.max(0, ...frames.map((frame) => spritesIn(frame, sheet).length))

export const wound = ({ arena, enemies }: Scene, index: number, ratio: number) => {
  const { slot } = enemies[index]!
  arena.rt.enemies.hp[slot] = arena.rt.enemies.maxHp[slot]! * ratio
  arena.rt.enemies.buffer.hpRatio[slot] = ratio
}

export const woundedCast = (skillId: ActiveSkillId, variantId: SkillVariantId, ratio: number) => {
  const scene = activeStage(skillId, variantId, [{ dx: 60, dz: 0 }])
  wound(scene, 0, ratio)
  const frames = scene.runUntil((frame) => phaseOf(frame, skillId, 'active') !== undefined)
  return { ...scene, frames: [...frames, ...scene.run(seconds(0.5))] }
}

export const feetOf = ({ arena }: Scene) => toStage(arena.sim.snapshot.hero.x, arena.sim.snapshot.hero.z)

export const runsOf = (frames: readonly Frame[], sheet: SheetName): number =>
  frames.filter((frame, index) =>
    spritesIn(frame, sheet).length > 0 && (index === 0 || spritesIn(frames[index - 1]!, sheet).length === 0)).length
