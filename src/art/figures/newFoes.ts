import frames from '../foes/frames.json'
import { foeSheetFiles, type FoeName } from '../foes/sheetFiles.ts'

export interface FoeFrame {
  readonly sheet: string
  readonly mask: string
  readonly frame: number
  readonly originX: number
  readonly originY: number
  readonly artHeight: number
}

export function ownSheetFrames(name: FoeName, first: number, count: number): readonly FoeFrame[] {
  const { cell, centerX, feetY, standingHeight } = frames[name]
  const [sheet, mask] = foeSheetFiles(name)
  return Array.from({ length: count }, (_, index) => ({
    sheet: sheet!,
    mask: mask!,
    frame: first + index,
    originX: centerX / cell,
    originY: feetY / cell,
    artHeight: standingHeight,
  }))
}

export const windupFrames = (name: FoeName): readonly FoeFrame[] =>
  ownSheetFrames(name, frames[name].run, frames[name].windup)
