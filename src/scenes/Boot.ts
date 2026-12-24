import { Scene } from 'phaser'
import { audio } from '../audio/engine'
import { browserStorage, createSession } from '../save/session'
import { createStore } from '../save/store'

export class Boot extends Scene {
  constructor() {
    super('Boot')
  }

  create(): void {
    const session = createSession(createStore(browserStorage()))
    this.registry.set('session', session)
    audio.setVolume(session.progress.settings)
    this.scene.launch('Notices')
    this.scene.start('Menu')
  }
}
