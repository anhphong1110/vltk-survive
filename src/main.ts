import { AUTO, Game, Scale } from 'phaser'
import { Battle } from './scenes/Battle'
import { Boot } from './scenes/Boot'
import { Menu } from './scenes/Menu'
import { Milestones } from './scenes/Milestones'
import { Notices } from './scenes/Notices'
import { Result } from './scenes/Result'
import { Select } from './scenes/Select'
import { Settings } from './scenes/Settings'
import { Shop } from './scenes/Shop'
import { VIEW } from './sim/world'

new Game({
  type: AUTO,
  parent: 'game',
  width: VIEW.w,
  height: VIEW.h,
  pixelArt: true,
  scale: { mode: Scale.FIT, autoCenter: Scale.CENTER_BOTH },
  scene: [Boot, Menu, Select, Battle, Shop, Result, Milestones, Settings, Notices],
})
