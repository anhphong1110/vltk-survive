import type { Scene } from 'phaser'
import { formOf } from '../rules/form'
import type { SimEvent } from '../sim/world'

const HIT = { duration: 140, strength: 0.007 }
const THUNDER = { duration: 110, strength: 0.0035 }

export function shakeFor(scene: Scene, event: SimEvent): void {
  if (event.type === 'heroHit') scene.cameras.main.shake(HIT.duration, HIT.strength)
  else if (event.type === 'cast' && event.skillId === 'lienLoi' && formOf(event.level) === 4) {
    scene.cameras.main.shake(THUNDER.duration, THUNDER.strength)
  }
}
