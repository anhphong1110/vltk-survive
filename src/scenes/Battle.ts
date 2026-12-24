import { Scene, Scenes } from 'phaser'
import { CHARACTERS } from '../data/characters'
import { computeBuild, type OwnedSkill } from '../rules/build'
import { createWorld, stepWorld, type World } from '../sim/world'
import { createBattleView, type BattleView } from '../view/battleView'
import { createInputState } from '../view/input'
import { createLoop } from '../view/loop'

const CHARACTER = CHARACTERS.find((character) => character.id === 'truongCo')!
const SCROLL_KEYS = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']

function newBattle(): World {
  const skills: OwnedSkill[] = [{ skillId: CHARACTER.starter, level: 1 }]
  const build = computeBuild(CHARACTER, 'dungHop', skills, [])
  return createWorld({ character: CHARACTER, build, skills, wave: 1, seed: 1 })
}

export class Battle extends Scene {
  private world!: World
  private view!: BattleView
  private readonly controls = createInputState()
  private readonly loop = createLoop(() => {
    stepWorld(this.world, this.controls.read())
    this.view.step(this.world)
  })

  constructor() {
    super('Battle')
  }

  create(): void {
    this.view = createBattleView(this, CHARACTER, { reduceFlash: false, screenShake: true })
    this.restart()
    this.listen()
    if (document.hidden) this.pause()
  }

  update(_time: number, delta: number): void {
    this.loop.advance(delta)
    this.view.draw(this.world, this.message())
  }

  private restart(): void {
    this.world = newBattle()
    this.view.reset()
    this.loop.resume()
  }

  private message(): string | null {
    if (this.world.status === 'cleared') return `Qua màn ${this.world.wave}!\nNhấn Enter để chơi lại`
    if (this.world.status === 'dead') return 'Bạn đã gục ngã\nNhấn Enter để chơi lại'
    return this.loop.paused ? 'Tạm dừng\nNhấn Esc hoặc bấm chuột để chơi tiếp' : null
  }

  private pause(): void {
    this.loop.pause()
    this.controls.clear()
  }

  private keyDown(event: KeyboardEvent): void {
    if (SCROLL_KEYS.includes(event.code)) event.preventDefault()
    if (event.code === 'Escape') {
      if (event.repeat) return
      if (this.loop.paused) this.loop.resume()
      else this.pause()
    } else if (event.code === 'Enter' || event.code === 'NumpadEnter') {
      if (!event.repeat && this.world.status !== 'fighting') this.restart()
    } else if (!this.loop.paused) {
      this.controls.press(event.code, event.metaKey)
    }
  }

  private listen(): void {
    const stop = new AbortController()
    const options = { signal: stop.signal }
    window.addEventListener('keydown', (event) => this.keyDown(event), options)
    window.addEventListener('keyup', (event) => this.controls.release(event.code), options)
    window.addEventListener('blur', () => this.pause(), options)
    document.addEventListener('visibilitychange', () => this.pause(), options)
    this.input.on('pointerdown', () => this.loop.resume())
    this.events.once(Scenes.Events.SHUTDOWN, () => stop.abort())
  }
}
