import { Scene } from 'phaser'
import { audio } from '../audio/engine'
import { browserStorage, createSession } from '../save/session'
import { createStore } from '../save/store'
import { loadFont } from '../view/font'

export class Boot extends Scene {
  constructor() {
    super('Boot')
  }

  create(): void {
    const session = createSession(createStore(browserStorage()))
    this.registry.set('session', session)
    audio.setVolume(session.progress.settings)
    void loadFont().then(() => {
      this.scene.launch('Notices')
      this.scene.start('Menu')
    })
  }
}
