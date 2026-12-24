import { Scene } from 'phaser'
import { browserStorage, createSession } from '../save/session'
import { createStore } from '../save/store'

export class Boot extends Scene {
  constructor() {
    super('Boot')
  }

  create(): void {
    this.registry.set('session', createSession(createStore(browserStorage())))
    this.scene.launch('Notices')
    this.scene.start('Menu')
  }
}
