import { AUTO, Game, Scale } from 'phaser'
import { Battle } from './scenes/Battle'
import { Boot } from './scenes/Boot'
import { VIEW } from './sim/world'

new Game({
  type: AUTO,
  parent: 'game',
  width: VIEW.w,
  height: VIEW.h,
  pixelArt: true,
  scale: { mode: Scale.FIT, autoCenter: Scale.CENTER_BOTH },
  scene: [Boot, Battle],
})
