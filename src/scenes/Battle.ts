import { Scene, Scenes } from 'phaser'
import { audio } from '../audio/engine'
import { trackForWave } from '../audio/music'
import { soundFor } from '../audio/sfx'
import { characterById } from '../data/characters'
import { STAGE } from '../data/stage'
import type { Side } from '../rules/buffs'
import { FINAL_WAVE, createBattle, finishWave, type Run } from '../sim/run'
import { stepBattle } from '../sim/runEvents'
import type { World } from '../sim/world'
import { battleClick, battleKey, type BattleCommand, type BattleState } from '../view/battleKeys'
import { createBattleView, type BattleView } from '../view/battleView'
import { createFrameBudget } from '../view/frameBudget'
import { createInputState } from '../view/input'
import { createLoop } from '../view/loop'
import { openOverlay } from './overlay'
import { sessionOf } from './sessionOf'

const SCROLL_KEYS = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
const BUFF_KEYS: Partial<Record<string, Side>> = { KeyQ: 0, KeyE: 1 }

export class Battle extends Scene {
  private run!: Run
  private world!: World
  private view!: BattleView
  private listeners!: AbortController
  private readonly controls = createInputState()
  private readonly budget = createFrameBudget()
  private readonly loop = createLoop(() => {
    for (const event of stepBattle(this.run, this.world, this.controls.read())) sessionOf(this).record(event)
    this.view.step(this.world)
    for (const event of this.world.events) audio.play(soundFor(event))
  })

  constructor() {
    super('Battle')
  }

  init({ run }: { run: Run }): void {
    this.run = run
  }

  create(): void {
    const character = characterById(this.run.characterId)
    this.view = createBattleView(this, character, {
      comfort: () => sessionOf(this).progress.settings,
      purse: { gold: this.run.gold, exp: this.run.exp },
    })
    this.world = createBattle(this.run)
    audio.playTrack(trackForWave(this.world.wave))
    this.loop.resume()
    this.budget.interrupt(2)
    this.listen()
    if (document.hidden) this.pause()
  }

  update(_time: number, delta: number): void {
    if (!this.loop.paused) this.budget.record(this.game.loop.rawDelta)
    this.trackPointer()
    this.loop.advance(delta)
    this.view.draw(this.world, this.message(), this.budget.lean)
  }

  private trackPointer(): void {
    const pointer = this.input.activePointer
    if (!pointer.moveTime && !pointer.downTime) return this.controls.point(null)
    pointer.updateWorldPoint(this.cameras.main)
    this.controls.point({ x: pointer.worldX, y: pointer.worldY })
  }

  private get state(): BattleState {
    return { over: this.world.status !== 'fighting', paused: this.loop.paused }
  }

  private message(): string | null {
    const { status, wave } = this.world
    if (status === 'dead') return 'Bạn đã gục ngã\nNhấn Enter hoặc bấm chuột để xem kết quả'
    if (status === 'cleared') {
      const last = wave >= FINAL_WAVE || wave === STAGE.lastWave
      return `Qua màn ${wave}!\nNhấn Enter hoặc bấm chuột để ${last ? 'xem kết quả' : 'vào trang Võ Công'}`
    }
    return null
  }

  private pause(): void {
    this.controls.clear()
    if (this.state.over || this.state.paused) return
    this.loop.pause()
    audio.hold(true)
    openOverlay(this, 'RunMenu')
  }

  private resume(): void {
    this.loop.resume()
    this.budget.interrupt()
    audio.hold(false)
  }

  private perform(command: BattleCommand | null): void {
    if (command === 'pause') this.pause()
    else if (command === 'continue') this.leave()
  }

  private keyDown(event: KeyboardEvent): void {
    if (SCROLL_KEYS.includes(event.code)) event.preventDefault()
    const command = battleKey(event.code, event.repeat, this.state)
    if (command === 'control') this.control(event)
    else this.perform(command)
  }

  private control({ code, repeat, metaKey }: KeyboardEvent): void {
    const side = BUFF_KEYS[code]
    if (side === undefined) this.controls.press(code, metaKey)
    else if (!repeat && !metaKey) this.controls.cast(side)
  }

  private leave(): void {
    this.listeners.abort()
    const run = finishWave(this.run, this.world)
    this.scene.start(run.phase === 'rest' ? 'Arts' : 'Result', { run })
  }

  private listen(): void {
    this.listeners = new AbortController()
    const options = { signal: this.listeners.signal }
    window.addEventListener('keydown', (event) => this.keyDown(event), options)
    window.addEventListener('keyup', (event) => this.controls.release(event.code), options)
    window.addEventListener('pointerdown', () => this.perform(battleClick(this.state)), options)
    window.addEventListener('blur', () => this.pause(), options)
    document.addEventListener('visibilitychange', () => this.pause(), options)
    this.events.on(Scenes.Events.RESUME, this.resume, this)
    this.events.once(Scenes.Events.SHUTDOWN, () => {
      this.events.off(Scenes.Events.RESUME, this.resume, this)
      this.listeners.abort()
      this.controls.clear()
      this.loop.pause()
      audio.hold(false)
    })
  }
}
