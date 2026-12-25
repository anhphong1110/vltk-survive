import { AUTO, Game, Scale } from 'phaser'
import { audio, browserAudioHost } from './audio/engine'
import { Arts } from './scenes/Arts'
import { Battle } from './scenes/Battle'
import { Boot } from './scenes/Boot'
import { Collection } from './scenes/Collection'
import { GearPreview } from './scenes/GearPreview'
import { Manuals } from './scenes/Manuals'
import { Menu } from './scenes/Menu'
import { Milestones } from './scenes/Milestones'
import { Notices } from './scenes/Notices'
import { Result } from './scenes/Result'
import { RunMenu } from './scenes/RunMenu'
import { Select } from './scenes/Select'
import { Settings } from './scenes/Settings'
import { Shop } from './scenes/Shop'
import { ShopInfo } from './scenes/ShopInfo'
import { TrainingGear } from './scenes/TrainingGear'
import { VIEW } from './sim/world'
import { fitDisplay } from './view/display'

audio.install(browserAudioHost())
document.addEventListener('contextmenu', (event) => event.preventDefault())

new Game({
  type: AUTO,
  audio: { noAudio: true },
  parent: 'game',
  width: VIEW.w,
  height: VIEW.h,
  scale: { mode: Scale.NONE },
  render: { mipmapFilter: 'LINEAR_MIPMAP_LINEAR' },
  callbacks: { postBoot: fitDisplay },
  scene: [Boot, Menu, Select, Battle, Arts, Manuals, Shop, Result, Milestones, Collection, Settings, RunMenu, ShopInfo, GearPreview, TrainingGear, Notices],
})
