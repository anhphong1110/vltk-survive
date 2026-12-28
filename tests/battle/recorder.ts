import type { EffectShape, SpriteOptions } from '../../src/art/effects/painter.ts'
import type { Point } from '../../src/art/point.ts'
import { LAYER_ORDER, type BattleLayers, type LayerName, type Painter } from '../../src/battle/layers.ts'

export type Drawn =
  | { kind: 'shape'; shape: EffectShape; x: number; y: number; width: number; height: number; color: number; alpha: number; angle: number }
  | { kind: 'line'; from: Point; to: Point; width: number; color: number; alpha: number }
  | { kind: 'sprite'; key: string; frame: string | number; x: number; y: number; options: SpriteOptions }
  | { kind: 'polygon'; points: readonly Point[]; color: number; alpha: number }
  | { kind: 'outline'; points: readonly Point[]; width: number; color: number; alpha: number }

function recordingPainter(drawn: Drawn[]): Painter {
  return {
    draw: (shape, x, y, width, height, color, alpha = 1, angle = 0) =>
      drawn.push({ kind: 'shape', shape, x, y, width, height, color, alpha, angle }),
    line: (from, to, width, color, alpha = 1) => drawn.push({ kind: 'line', from, to, width, color, alpha }),
    sprite: (key, frame, x, y, options = {}) => drawn.push({ kind: 'sprite', key, frame, x, y, options: { ...options } }),
    polygon: (points, color, alpha) => drawn.push({ kind: 'polygon', points, color, alpha }),
    outline: (points, width, color, alpha) => drawn.push({ kind: 'outline', points, width, color, alpha }),
  }
}

export function recordLayers(): { layers: BattleLayers; drawn: (layer: LayerName) => Drawn[] } {
  const records = Object.fromEntries(LAYER_ORDER.map((name) => [name, [] as Drawn[]])) as Record<LayerName, Drawn[]>
  const layers = Object.fromEntries(LAYER_ORDER.map((name) => [name, recordingPainter(records[name])]))
  return { layers: layers as Record<LayerName, Painter>, drawn: (layer) => records[layer] }
}
