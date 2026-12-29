import { Scene } from 'phaser'
import { loadArt, missingArt, prepareGroup, releaseArt } from '../../art/load.ts'
import type { ArtState } from '../../shell/battleRenderer.ts'
import { LAYER_ORDER, type LayerName } from '../layers.ts'
import { createArtLoader } from './artLoader.ts'
import { timeOutOnSilence } from './idleTimeout.ts'
import { createNumberLabels, type NumberLabels } from './numberLabels.ts'
import { createPainter, type LayerPainter } from './painter.ts'
import { bakeShapes } from './shapes.ts'

const GLOW_LAYERS: ReadonlySet<LayerName> = new Set(['groundGlow', 'airGlowUnderWarnings', 'airGlow'])

export type ScenePainters = Readonly<Record<LayerName, LayerPainter>>

export class BattleScene extends Scene {
  painters: ScenePainters | null = null
  numbers: NumberLabels | null = null
  private stage: ArtState = 'loading'
  readonly art = createArtLoader(
    (files, done) => this.fetchArt(files, done),
    (group) => prepareGroup(this, group),
    (files) => releaseArt(this, files, Object.values(this.painters ?? {})),
  )
  private retried = false

  constructor(private readonly drawsWithoutLostArt = false) {
    super('battle')
  }

  get artState(): ArtState {
    return this.stage === 'ready' ? this.art.sectState : this.stage
  }

  get zoneArtFailed(): boolean {
    return this.art.currentFailed
  }

  preload(): void {
    timeOutOnSilence(this.load)
    loadArt(this)
  }

  create(): void {
    const missing = missingArt(this)
    if (missing.length === 0 || (this.retried && this.drawsWithoutLostArt)) this.setStage(missing)
    else if (this.retried) this.stage = 'failed'
    else this.retry(missing)
  }

  private retry(files: readonly string[]): void {
    this.retried = true
    this.fetchArt(files, () => this.create())
  }

  private fetchArt(files: readonly string[], done: (missing: readonly string[]) => void): void {
    loadArt(this, files)
    this.load.once('complete', () => done(missingArt(this, files)))
    this.load.start()
  }

  private setStage(lost: readonly string[]): void {
    bakeShapes(this)
    this.painters = Object.fromEntries(
      LAYER_ORDER.map((name, depth) => [name, createPainter(this, depth, { glow: GLOW_LAYERS.has(name) })]),
    ) as Record<LayerName, LayerPainter>
    this.numbers = createNumberLabels(this, LAYER_ORDER.length)
    this.stage = 'ready'
    this.art.commonArrived(lost)
  }
}
