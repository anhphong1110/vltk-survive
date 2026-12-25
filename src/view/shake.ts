import type { Scene } from 'phaser'
import { formOf } from '../rules/form'
import type { SimEvent } from '../sim/world'

const HIT = { duration: 140, strength: 0.007 }
const THUNDER = { duration: 110, strength: 0.0035 }
const THUNDEROUS = new Set(['lienLoi', 'thienKiep'])

export function shakeFor(scene: Scene, event: SimEvent): void {
  if (event.type === 'heroHit') shake(scene, HIT)
  else if (event.type === 'cast' && THUNDEROUS.has(event.skillId) && formOf(event.level) === 4) shake(scene, THUNDER)
}

function shake(scene: Scene, { duration, strength }: { duration: number; strength: number }): void {
  const camera = scene.cameras.main
  camera.shake(duration, strength / camera.zoom ** 2)
}
