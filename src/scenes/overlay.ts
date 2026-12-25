import type { Scene } from 'phaser'

export type OverlayKey = 'RunMenu' | 'ShopInfo' | 'Arts' | 'GearPreview' | 'TrainingGear'

export function openOverlay(scene: Scene, key: OverlayKey, data: object = {}): void {
  scene.scene.pause()
  scene.scene.launch(key, { from: scene.scene.key, ...data })
}

export function closeOverlay(overlay: Scene, from: string, data?: object): void {
  overlay.scene.stop()
  overlay.scene.resume(from, data)
}
