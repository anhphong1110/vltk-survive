import type { ElementId } from '../contracts/elements.ts'
import type { LegendaryEffectId, ManualId } from '../contracts/gear.ts'
import type { HeroState } from '../contracts/hero.ts'
import type { SimEvent } from '../contracts/simEvents.ts'
import type { SectId } from '../contracts/skills.ts'
import type { RenderSnapshot, WorldSnapshot } from '../contracts/snapshot.ts'
import type { SettingsSave } from '../contracts/storage.ts'
import type { PerfMonitor } from './perfMonitor.ts'

export type HeroBuild = Pick<HeroState, 'activeSkills' | 'buffSkills'> & {
  readonly gear: {
    readonly legendaryEffectIds: readonly LegendaryEffectId[]
    readonly weaponElement: ElementId | null
  }
  readonly manualIds: readonly ManualId[]
}

export type MotionSettings = Pick<SettingsSave, 'graphicsQuality' | 'reducedMotion' | 'reduceFlash' | 'screenShake'>

export type ArtState = 'loading' | 'ready' | 'failed'

export interface BattleRenderer {
  readonly perf: PerfMonitor
  readonly artState: ArtState
  readonly zoneArtFailed: boolean
  prepareWave(wave: number, sect: SectId): void
  prepareSect(sect: SectId): void
  prepareAhead(wave: number): void
  applyMotionSettings(settings: MotionSettings): void
  showEvent(
    event: SimEvent,
    world: Readonly<WorldSnapshot>,
    build: HeroBuild,
    nowMs: number,
    quality: SettingsSave['graphicsQuality'],
  ): void
  render(snapshot: RenderSnapshot, nowMs: number): void
  dispose(): void
}
