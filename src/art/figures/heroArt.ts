import type { SectId } from '../../contracts/skills.ts'
import type { Point } from '../point.ts'
import type { HeroCell, HeroFrames, Pose } from './hero.ts'
import { TO_YEN } from './toYen.ts'
import { TRUONG_CO } from './truongCo.ts'

export interface HeroPart { key: string; sheet: string; originX: number; originY: number; scale: number }

export interface HeroArt {
  readonly sect: SectId
  readonly strideSuPerCycle: number
  readonly hipAboveFeet: number
  parts(pose: Pose): readonly HeroPart[]
  tip(pose: Pose, feet: Point): Point
}

export interface PosedHero { readonly art: HeroArt; readonly pose: Pose }

export interface HeroRig {
  readonly sect: SectId
  readonly strideSuPerCycle: number
  readonly hipAboveFeet: number
  readonly scale: number
  keys(pose: Pose): readonly string[]
}

const loaded: Record<SectId, HeroFrames> = { huyenLoi: {}, lietHoa: {} }

export function useHeroFrames(sect: SectId, frames: HeroFrames): HeroFrames {
  const steps = Object.entries(frames).flatMap(([key, cell]) =>
    (cell.steps ?? []).map((rect, step): [string, HeroCell] => [`${key}@${step}`, { ...cell, ...rect }]))
  return (loaded[sect] = { ...frames, ...Object.fromEntries(steps) })
}

function artOf({ sect, strideSuPerCycle, hipAboveFeet, scale, keys }: HeroRig): HeroArt {
  const cellsOf = (pose: Pose) =>
    keys(pose)
      .flatMap((key) => {
        const cell = loaded[sect][key]
        return cell ? [{ key, cell }] : []
      })
      .sort((a, b) => (a.cell.order ?? 0) - (b.cell.order ?? 0))

  return {
    sect,
    strideSuPerCycle,
    hipAboveFeet,
    parts: (pose) =>
      cellsOf(pose).map(({ key, cell: { sheet, w, h, hip } }) =>
        ({ key, sheet, originX: hip.x / w, originY: hip.y / h, scale })),
    tip(pose, feet) {
      const hip = { x: feet.x, y: feet.y - hipAboveFeet }
      const cell = cellsOf(pose).find(({ cell }) => cell.tip)?.cell
      if (!cell?.tip) return hip
      return { x: hip.x + (cell.tip.x - cell.hip.x) * scale, y: hip.y + (cell.tip.y - cell.hip.y) * scale }
    },
  }
}

const ARTS: Readonly<Record<SectId, HeroArt>> = { huyenLoi: artOf(TRUONG_CO), lietHoa: artOf(TO_YEN) }

export const heroArt = (sect: SectId): HeroArt => ARTS[sect]
