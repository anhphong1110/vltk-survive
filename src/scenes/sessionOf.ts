import type { Scene } from 'phaser'
import type { Session } from '../save/session'

export function sessionOf(scene: Scene): Session {
  return scene.registry.get('session')
}
