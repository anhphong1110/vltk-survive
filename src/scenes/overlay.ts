import type { Scene } from 'phaser'

export function openOverlay(scene: Scene, key: 'RunMenu' | 'ShopInfo' | 'Arts', data: object = {}): void {
  scene.scene.pause()
  scene.scene.launch(key, { from: scene.scene.key, ...data })
}

export function closeOverlay(overlay: Scene, from: string, data?: object): void {
  overlay.scene.stop()
  overlay.scene.resume(from, data)
}
