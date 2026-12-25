import { Scene, Scenes } from 'phaser'
import { audio } from '../audio/engine'
import { trackForWave } from '../audio/music'
import { soundFor } from '../audio/sfx'
import { characterById } from '../data/characters'
import type { Side } from '../rules/buffs'
import { createBattle, finishWave, type Run } from '../sim/run'
import { stepBattle } from '../sim/runEvents'
import { syncLoadout } from '../sim/training'
import type { Purse } from '../view/hud'
import type { World } from '../sim/world'
import { battleBuff, battleClick, battleKey, type BattleCommand, type BattleState } from '../view/battleKeys'
import { battleMessage } from '../view/battleMessage'
import { createBattleView, type BattleView } from '../view/battleView'
import { applyDisplay } from '../view/display'
import { createFrameBudget } from '../view/frameBudget'
import { createInputState } from '../view/input'
import { createLoop } from '../view/loop'
import { createPointer, CROSSHAIR_CURSOR } from '../view/pointer'
import { openOverlay } from './overlay'
import { sessionOf } from './sessionOf'

const SCROLL_KEYS = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
const BUFF_KEYS: Partial<Record<string, Side>> = { KeyQ: 0, KeyE: 1 }

export class Battle extends Scene {
  private run!: Run
  private world!: World
  private view!: BattleView
  private listeners!: AbortController
  private purse!: Purse
  private sinceOver = 0
  private readonly pointer = createPointer()
  private readonly controls = createInputState()
  private readonly budget = createFrameBudget()
  private readonly loop = createLoop(() => {
    this.controls.point(this.pointer.aimFrom(this.world.hero))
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
    this.purse = { gold: this.run.gold, exp: this.run.exp }
    this.view = createBattleView(this, character, {
      comfort: () => sessionOf(this).progress.settings,
      purse: this.purse,
      worn: this.run.worn,
    })
    this.world = createBattle(this.run)
    this.sinceOver = 0
    applyDisplay(this)
    audio.playTrack(trackForWave(this.world.wave))
    this.loop.resume()
    this.budget.interrupt(2)
    this.showCrosshair(true)
    this.listen()
    if (document.hidden) this.pause()
  }

  update(_time: number, delta: number): void {
    if (!this.loop.paused) this.budget.record(this.game.loop.rawDelta)
    if (this.state.over) this.sinceOver += delta / 1000
    this.loop.advance(delta)
    this.view.draw(this.world, battleMessage(this.world), this.budget.lean)
  }

  private get state(): BattleState {
    return { over: this.world.status !== 'fighting', paused: this.loop.paused, training: this.run.training }
  }

  private pause(): void {
    this.suspend('RunMenu', this.run.training ? { training: this.run } : {})
  }

  private suspend(overlay: 'RunMenu' | 'Arts' | 'TrainingGear', data: object): void {
    this.controls.clear()
    if (this.state.over || this.state.paused) return
    this.loop.pause()
    this.showCrosshair(false)
    audio.hold(true)
    openOverlay(this, overlay, data)
  }

  private resume(_systems: unknown, data?: { run?: Run }): void {
    if (data?.run) this.adopt(data.run)
    this.showCrosshair(true)
    this.loop.resume()
    this.budget.interrupt()
    audio.hold(false)
  }

  private perform(command: BattleCommand | null): void {
    if (command === 'pause') this.pause()
    else if (command === 'arts') this.suspend('Arts', { run: this.run })
    else if (command === 'gear') this.suspend('TrainingGear', { run: this.run })
    else if (command === 'continue') this.leave()
  }

  private adopt(run: Run): void {
    this.run = run
    this.purse.exp = run.exp
    syncLoadout(this.world, run)
    this.view.dress(run.worn)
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

  private mouseDown(event: MouseEvent): void {
    this.trackMouse(event)
    const command = battleClick({ ...this.state, sinceOver: this.sinceOver })
    if (command) return this.perform(command)
    const side = battleBuff(event, this.state)
    if (side !== null) this.controls.cast(side)
  }

  private trackMouse({ clientX, clientY }: MouseEvent): void {
    const { x, y, width, height } = this.game.canvas.getBoundingClientRect()
    this.pointer.move(clientX, clientY, { x, y, w: width, h: height })
  }

  private showCrosshair(shown: boolean): void {
    this.input.setDefaultCursor(shown ? CROSSHAIR_CURSOR : '')
  }

  private leave(): void {
    this.listeners.abort()
    const run = finishWave(this.run, this.world)
    const next = run.phase !== 'rest' ? 'Result' : run.manualOffer.length > 0 ? 'Manuals' : 'Arts'
    this.scene.start(next, { run, fromBattle: true })
  }

  private listenForMouse(options: { signal: AbortSignal }): void {
    const { canvas } = this.game
    this.pointer.leave()
    const last = this.input.activePointer.event
    if (last instanceof MouseEvent) this.trackMouse(last)
    canvas.addEventListener('pointermove', (event) => this.trackMouse(event), options)
    canvas.addEventListener('pointerleave', () => this.pointer.leave(), options)
    window.addEventListener('mousedown', (event) => this.mouseDown(event), { ...options, capture: true })
  }

  private listen(): void {
    this.listeners = new AbortController()
    const options = { signal: this.listeners.signal }
    window.addEventListener('keydown', (event) => this.keyDown(event), options)
    window.addEventListener('keyup', (event) => this.controls.release(event.code), options)
    this.listenForMouse(options)
    window.addEventListener('blur', () => this.pause(), options)
    document.addEventListener('visibilitychange', () => this.pause(), options)
    this.events.on(Scenes.Events.RESUME, this.resume, this)
    this.events.once(Scenes.Events.SHUTDOWN, () => {
      this.events.off(Scenes.Events.RESUME, this.resume, this)
      this.listeners.abort()
      this.controls.clear()
      this.loop.pause()
      this.showCrosshair(false)
      audio.hold(false)
    })
  }
}
