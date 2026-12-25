import { Scenes, type GameObjects, type Input, type Scene } from 'phaser'
import { audio } from '../audio/engine'
import { menuKey, moveFocus, stepFocus, type Box, type MenuCommand } from './focus'
import { INK, THEME, write } from './theme'

const SELECTED_OUTSET = 2.5
const CARRIED_PRESS_MS = 300
export const SELECTED_REACH = SELECTED_OUTSET + 1

export interface ButtonSpec {
  id: string
  box: Box
  label: string
  detail?: string
  face?(scene: Scene, box: Box): void
  selected?: boolean
  size?: number
  enabled?: boolean
  onPress(): void
  onFocus?(): void
}

export interface Menu {
  show(buttons: ButtonSpec[], focusId?: string): void
}

export function createMenu(scene: Scene, onBack?: () => void, openedFromBattle = false, { guardKeys = false } = {}): Menu {
  const carriedUntil = openedFromBattle ? performance.now() + CARRIED_PRESS_MS : 0
  const isCarried = () => performance.now() < carriedUntil
  let buttons: ButtonSpec[] = []
  let frames: GameObjects.Rectangle[] = []
  let focused = 0

  const focus = (index: number) => {
    paint(frames[focused], buttons[focused], false)
    focused = index
    paint(frames[focused], buttons[focused], true)
    buttons[focused].onFocus?.()
  }

  const activate = () => {
    const button = buttons[focused]
    if (button.enabled === false) return
    button.onPress()
    audio.play('click')
  }

  const run = (command: MenuCommand) => {
    if (command.type === 'move') focus(moveFocus(buttons.map((button) => button.box), focused, command.direction))
    else if (command.type === 'step') focus(stepFocus(buttons.length, focused, command.step))
    else if (command.type === 'back') onBack?.()
    else if (!(guardKeys && isCarried())) activate()
  }

  listenForKeys(scene, run)

  return {
    show(next, focusId = buttons[focused]?.id) {
      const wanted = next.findIndex((button) => button.id === focusId)
      buttons = next
      frames = next.map((button, index) =>
        drawButton(scene, button)
          .on('pointerover', () => focus(index))
          .on('pointerdown', (pointer: Input.Pointer) => {
            if (pointer.button !== 0 || isCarried()) return
            focus(index)
            activate()
          }),
      )
      focused = wanted < 0 ? Math.min(focused, next.length - 1) : wanted
      focus(focused)
    },
  }
}

function listenForKeys(scene: Scene, run: (command: MenuCommand) => void): void {
  const stop = new AbortController()
  window.addEventListener(
    'keydown',
    (event) => {
      if (!scene.sys.isActive() || event.metaKey || event.ctrlKey || event.altKey) return
      const command = menuKey(event.code, event.shiftKey, event.repeat)
      if (command || event.code === 'Space') event.preventDefault()
      if (command) run(command)
    },
    { signal: stop.signal },
  )
  scene.events.once(Scenes.Events.SHUTDOWN, () => stop.abort())
}

function drawButton(scene: Scene, button: ButtonSpec): GameObjects.Rectangle {
  const { box, enabled = true, selected, face = drawLabel(button) } = button
  if (selected) markSelected(scene, box)
  const frame = scene.add.rectangle(box.x, box.y, box.w, box.h).setOrigin(0).setInteractive({ useHandCursor: enabled })
  face(scene, box)
  return frame
}

function markSelected(scene: Scene, { x, y, w, h }: Box): void {
  const outset = SELECTED_OUTSET
  scene.add
    .rectangle(x - outset, y - outset, w + outset * 2, h + outset * 2)
    .setOrigin(0)
    .setStrokeStyle(2, THEME.selected)
}

function drawLabel({ label, detail, size = 12, enabled = true }: ButtonSpec): (scene: Scene, box: Box) => void {
  return (scene, box) => {
    const center = box.x + box.w / 2
    const color = enabled ? INK.paper : INK.muted
    const labelY = box.y + box.h / 2 - (detail ? size * 0.7 : 0)
    write(scene, center, labelY, label, { size, color, originX: 0.5, originY: 0.5 })
    if (detail) {
      write(scene, center, box.y + box.h - 4, detail, { color: INK.muted, originX: 0.5, originY: 1, width: box.w - 8 })
    }
  }
}

function paint(frame: GameObjects.Rectangle | undefined, button: ButtonSpec | undefined, focused: boolean): void {
  if (!frame?.active || !button) return
  const idle = button.enabled === false ? THEME.disabled : THEME.lacquer
  const lit = button.enabled === false ? THEME.disabled : THEME.lacquerLit
  frame.setFillStyle(focused ? lit : idle).setStrokeStyle(focused ? 2 : 1, focused ? THEME.gold : THEME.goldDim)
}
