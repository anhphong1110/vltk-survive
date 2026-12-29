import type { ElementId } from '../../contracts/elements.ts'
import type { WorldSnapshot } from '../../contracts/snapshot.ts'
import type { SettingsSave } from '../../contracts/storage.ts'
import type { HeroBuild } from '../../shell/battleRenderer.ts'
import { isCalm } from './calm.ts'
import type { Clip } from './clips.ts'
import type { SkillMemory } from './skillMemory.ts'

export const CALM_LIFE_MS = 250

export interface GroundArea {
  x: number
  z: number
  radius: number
  facing?: number
  halfAngle?: number
}

export type CueLook = 'hit' | 'crit' | 'kill' | 'heroHit' | 'dash' | 'shatter' | 'pulse' | 'swap' | 'area'

export type BattleEffect =
  | { kind: 'cue'; look: CueLook; area: GroundArea; element: ElementId; lifeMs: number; followUid?: number }
  | { kind: 'clip'; clip: Clip }

export interface EffectContext {
  world: Readonly<WorldSnapshot>
  build: HeroBuild
  quality: SettingsSave['graphicsQuality']
  reducedMotion: boolean
  memory: SkillMemory
}

export const isCalmContext = ({ quality, reducedMotion }: EffectContext): boolean =>
  isCalm({ reducedMotion, graphicsQuality: quality })

export const asEffects = (clips: readonly Clip[]): BattleEffect[] => clips.map((clip) => ({ kind: 'clip', clip }))
