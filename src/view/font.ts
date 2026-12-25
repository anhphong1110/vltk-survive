import '@fontsource/be-vietnam-pro/500.css'
import '@fontsource/be-vietnam-pro/700.css'

export const FONT_FAMILY = 'Be Vietnam Pro'

const WEIGHTS = [500, 700]
const EVERY_SUBSET_SAMPLE = 'aĂđơưỆỹĀ'
const TIMEOUT_MS = 3000

export function loadFont(): Promise<void> {
  const faces = Promise.all(WEIGHTS.map((weight) => document.fonts.load(`${weight} 16px "${FONT_FAMILY}"`, EVERY_SUBSET_SAMPLE)))
  const timeout = new Promise((resolve) => setTimeout(resolve, TIMEOUT_MS))
  const carryOn = () => {}
  return Promise.race([faces, timeout]).then(carryOn, carryOn)
}
