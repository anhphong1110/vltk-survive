import type { Images } from './stage'

export async function decodeImages(
  urls: Record<string, string>,
  expected: readonly string[],
): Promise<{ images: Images; missing: string[] }> {
  const images: Images = {}
  const missing: string[] = []
  await Promise.all(
    expected.map(async key => {
      const url = urls[`./assets/${key}`] ?? urls[`../assets/${key}`]
      const image = new Image()
      try {
        if (!url) throw new Error(key)
        image.src = url
        await image.decode()
        images[key] = image
      } catch {
        missing.push(key)
      }
    }),
  )
  return { images, missing: missing.sort() }
}

export function sizeCanvas(canvas: HTMLCanvasElement, w: number, h: number): CanvasRenderingContext2D {
  const ratio = window.devicePixelRatio || 1
  canvas.width = Math.round(w * ratio)
  canvas.height = Math.round(h * ratio)
  canvas.style.width = `${w}px`
  canvas.style.aspectRatio = `${w} / ${h}`
  return canvas.getContext('2d')!
}

export const surface = (id: string, w: number, h: number) =>
  sizeCanvas(document.getElementById(id) as HTMLCanvasElement, w, h)

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props)
  node.append(...children)
  return node
}

export const button = (text: string, press: () => void, props: Partial<HTMLButtonElement> = {}) => {
  const node = el('button', { type: 'button', textContent: text, ...props })
  node.addEventListener('click', press)
  return node
}
