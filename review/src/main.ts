import { reviewItems } from './catalog.ts'
import { mountEffects } from './effects.ts'
import { createFeedback, type Feedback } from './feedback.ts'
import { mountFoes } from './foes.ts'
import { mountHeroes } from './heroes.ts'
import { mountIcons } from './icons.ts'
import { mountZones } from './zones.ts'
import './review.css'

function browserStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function mountCopyButton(feedback: Feedback): void {
  const button = document.querySelector<HTMLButtonElement>('#copy')!
  const result = document.querySelector('#copied')!
  const box = document.querySelector<HTMLTextAreaElement>('#by-hand')!

  const showByHand = (text: string) => {
    result.textContent = 'Trình duyệt không cho chép. Chữ đã được bôi sẵn bên dưới, hãy tự chép.'
    box.hidden = false
    box.value = text
    box.select()
  }

  button.addEventListener('click', () => {
    const text = feedback.text()
    box.hidden = true
    if (!text) {
      result.textContent = 'Chưa đánh dấu mục nào.'
      return
    }
    const copied = navigator.clipboard?.writeText(text) ?? Promise.reject()
    copied.then(
      () => {
        result.textContent = `Đã chép ${text.split('\n').length} mục. Gửi cho người sửa hình.`
      },
      () => showByHand(text),
    )
  })
}

const feedback = createFeedback(browserStorage(), reviewItems())
mountCopyButton(feedback)

const MOUNTS = {
  heroes: mountHeroes,
  foes: mountFoes,
  effects: mountEffects,
  zones: mountZones,
  icons: mountIcons,
}

for (const [id, mount] of Object.entries(MOUNTS)) mount(document.getElementById(id)!, feedback)
