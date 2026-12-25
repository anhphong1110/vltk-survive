import { AUTO, Game, Scale } from 'phaser'
import { audio, browserAudioHost } from './audio/engine'
import { Arts } from './scenes/Arts'
import { Battle } from './scenes/Battle'
import { Boot } from './scenes/Boot'
import { Menu } from './scenes/Menu'
import { Milestones } from './scenes/Milestones'
import { Notices } from './scenes/Notices'
import { Result } from './scenes/Result'
import { RunMenu } from './scenes/RunMenu'
import { Select } from './scenes/Select'
import { Settings } from './scenes/Settings'
import { Shop } from './scenes/Shop'
import { ShopInfo } from './scenes/ShopInfo'
import { VIEW } from './sim/world'

audio.install(browserAudioHost())

new Game({
  type: AUTO,
  audio: { noAudio: true },
  parent: 'game',
  width: VIEW.w,
  height: VIEW.h,
  pixelArt: true,
  scale: { mode: Scale.FIT, autoCenter: Scale.CENTER_BOTH },
  scene: [Boot, Menu, Select, Battle, Arts, Shop, Result, Milestones, Settings, RunMenu, ShopInfo, Notices],
})
