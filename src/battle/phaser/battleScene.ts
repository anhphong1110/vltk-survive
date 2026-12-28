import { Scene } from 'phaser'
import { loadArt, missingArt, prepareArt } from '../../art/load.ts'
import { LAYER_ORDER, type LayerName } from '../layers.ts'
import { createPainter, type LayerPainter } from './painter.ts'
import { bakeShapes } from './shapes.ts'

const GLOW_LAYERS: ReadonlySet<LayerName> = new Set(['groundGlow', 'airGlowUnderWarnings', 'airGlow'])

export type ScenePainters = Readonly<Record<LayerName, LayerPainter>>

export class BattleScene extends Scene {
  painters: ScenePainters | null = null
  private readonly onArtError: () => void

  constructor(onArtError: () => void) {
    super('battle')
    this.onArtError = onArtError
  }

  preload(): void {
    loadArt(this)
  }

  create(): void {
    if (missingArt(this).length > 0) {
      this.onArtError()
      return
    }
    bakeShapes(this)
    prepareArt(this)
    this.painters = Object.fromEntries(
      LAYER_ORDER.map((name, depth) => [name, createPainter(this, depth, { glow: GLOW_LAYERS.has(name) })]),
    ) as Record<LayerName, LayerPainter>
  }
}
