import { AUTO, Game, Scale, Scene } from 'phaser'

new Game({
  type: AUTO,
  parent: 'game',
  width: 1280,
  height: 720,
  scale: { mode: Scale.FIT, autoCenter: Scale.CENTER_BOTH },
  scene: class extends Scene {},
})
