import type { Scene } from 'phaser'
import type { VariantId } from '../data/variants'
import { formOf } from '../rules/form'
import type { SimEvent } from '../sim/world'
import { isTrapBlast } from './conLonSpells'

interface Shake {
  duration: number
  strength: number
}

const HIT: Shake = { duration: 140, strength: 0.007 }

const TREMORS: Record<string, readonly number[]> = {
  lienLoi: [0, 0.0008, 0.0016, 0.003],
  loiTrong: [0.0008, 0.0014, 0.0022, 0.0032],
  tranPhu: [0.0016, 0.0024, 0.0034, 0.0046],
  thienKiep: [0.0022, 0.0032, 0.0044, 0.006],
}
const VARIANT_SCALE: Partial<Record<VariantId, number>> = { lienHoan: 1.3, noPhu: 1.35, phongAn: 0.5, hoThe: 0.6, truyKich: 0.7 }
const TREMOR_TIME = [90, 110, 140, 180]

function tremorOf(event: SimEvent): Shake | null {
  const lands =
    (event.type === 'cast' && event.points.length > 0) || (event.type === 'explosion' && !event.hostile && isTrapBlast(event.skillId, event.radius))
  if (!lands || !event.skillId) return null
  const form = formOf(event.level) - 1
  const scale = (event.type === 'cast' && event.variant && VARIANT_SCALE[event.variant]) || 1
  const strength = (TREMORS[event.skillId]?.[form] ?? 0) * scale
  return strength > 0 ? { duration: TREMOR_TIME[form], strength } : null
}

export function shakeFor(scene: Scene, event: SimEvent): void {
  if (event.type === 'heroHit') return shake(scene, HIT, true)
  const tremor = tremorOf(event)
  if (tremor) shake(scene, tremor, false)
}

function shake(scene: Scene, { duration, strength }: Shake, force: boolean): void {
  const camera = scene.cameras.main
  camera.shake(duration, strength / camera.zoom ** 2, force)
}
