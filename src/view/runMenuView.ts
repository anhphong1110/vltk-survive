export type RunContext = 'battle' | 'shop'

export type RunMenuScreen = 'root' | 'settings' | 'confirm'

export type RunMenuAction =
  | { type: 'resume' }
  | { type: 'leave' }
  | { type: 'show'; screen: RunMenuScreen; focus?: string }

export interface RunMenuButton {
  id: string
  label: string
  action: RunMenuAction
}

export interface RunMenuPage {
  title: string
  lines: string[]
  buttons: RunMenuButton[]
  focus: string
}

export function runMenuPage(screen: RunMenuScreen, context: RunContext): RunMenuPage {
  if (screen === 'settings') return settingsPage()
  return screen === 'confirm' ? confirmPage(context) : rootPage(context)
}

export function runMenuBack(screen: RunMenuScreen): RunMenuAction {
  if (screen === 'root') return { type: 'resume' }
  return { type: 'show', screen: 'root', focus: screen === 'settings' ? 'settings' : 'menu' }
}

export function runMenuClick(screen: RunMenuScreen, context: RunContext, insidePanel: boolean): RunMenuAction | null {
  return screen === 'root' && context === 'battle' && !insidePanel ? { type: 'resume' } : null
}

function rootPage(context: RunContext): RunMenuPage {
  const battle = context === 'battle'
  return {
    title: battle ? 'Tạm dừng' : 'Tạm nghỉ',
    lines: [battle ? 'Esc hoặc bấm ra ngoài khung để chơi tiếp' : 'Esc để quay lại tiệm'],
    buttons: [
      { id: 'continue', label: 'Chơi tiếp', action: { type: 'resume' } },
      { id: 'settings', label: 'Tùy chọn', action: { type: 'show', screen: 'settings' } },
      { id: 'menu', label: 'Về menu', action: { type: 'show', screen: 'confirm' } },
    ],
    focus: 'continue',
  }
}

function settingsPage(): RunMenuPage {
  return {
    title: 'Tùy chọn',
    lines: [],
    buttons: [{ id: 'back', label: 'Quay lại', action: runMenuBack('settings') }],
    focus: 'reduceFlash',
  }
}

function confirmPage(context: RunContext): RunMenuPage {
  const unfinished = context === 'battle' ? ['Quái đã hạ trong màn đang dở không được tính.'] : []
  return {
    title: 'Về menu?',
    lines: ['Lượt chơi này sẽ mất.', ...unfinished, 'Nhân vật đã mở vẫn được giữ.'],
    buttons: [
      { id: 'stay', label: 'Ở lại', action: runMenuBack('confirm') },
      { id: 'leave', label: 'Bỏ lượt, về menu', action: { type: 'leave' } },
    ],
    focus: 'stay',
  }
}
