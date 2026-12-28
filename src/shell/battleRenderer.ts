import type { HeroState } from '../contracts/hero.ts'
import type { SimEvent } from '../contracts/simEvents.ts'
import type { RenderSnapshot, WorldSnapshot } from '../contracts/snapshot.ts'
import type { SettingsSave } from '../contracts/storage.ts'
import type { PerfMonitor } from './perfMonitor.ts'

export type HeroBuild = Pick<HeroState, 'activeSkills' | 'buffSkills'>

export type MotionSettings = Pick<SettingsSave, 'graphicsQuality' | 'reducedMotion' | 'reduceFlash' | 'screenShake'>

export type ArtState = 'loading' | 'ready' | 'failed'

export interface BattleRenderer {
  readonly perf: PerfMonitor
  readonly artState: ArtState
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
