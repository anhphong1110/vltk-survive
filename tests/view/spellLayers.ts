import type { EffectPainter } from '../../src/art/effects/painter'
import type { SpellLayers } from '../../src/view/clips'

export const layersOf = (painter: EffectPainter): SpellLayers =>
  ({ ground: painter, air: painter, groundGlow: painter, airGlow: painter })
