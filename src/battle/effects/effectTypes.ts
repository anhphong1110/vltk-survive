import type { ElementId } from '../../contracts/elements.ts'
import type { WorldSnapshot } from '../../contracts/snapshot.ts'
import type { SettingsSave } from '../../contracts/storage.ts'
import type { HeroBuild } from '../../shell/battleRenderer.ts'
import type { Clip } from './clips.ts'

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

export interface ChainTrail {
  tick: number
  x: number
  z: number
}

export interface EffectContext {
  world: Readonly<WorldSnapshot>
  build: HeroBuild
  quality: SettingsSave['graphicsQuality']
  reducedMotion: boolean
  chain: ChainTrail
}

export const isCalm = ({ quality, reducedMotion }: Pick<EffectContext, 'quality' | 'reducedMotion'>) =>
  reducedMotion || quality === 'low'
