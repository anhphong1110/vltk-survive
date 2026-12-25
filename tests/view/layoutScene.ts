import type { Font } from './fontMetrics'

interface Style {
  fontSize: string
  fontStyle?: string
  strokeThickness?: number
  stroke?: string
  color?: string
  wordWrap?: { width: number }
}

interface Shape {
  kind: 'text' | 'rectangle' | 'image' | 'other'
  texture: string
  alpha: number
  tint: number
  color: string
  outline: number | null
  x: number
  y: number
  w: number
  h: number
  originX: number
  originY: number
  content: string
  style?: Style
  active: boolean
  visible: boolean
}

export interface Bounds {
  label: string
  left: number
  top: number
  right: number
  bottom: number
}

function blankContext(): object {
  return new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) })
}

export function layoutScene(session: object = {}) {
  const shapes: Shape[] = []
  const make = (kind: Shape['kind'], x: number, y: number, extra: Partial<Shape> = {}) => {
    const unstyled = { content: '', texture: '', alpha: 1, tint: 0xffffff, color: '', outline: null }
    const shape: Shape = { kind, x, y, w: 0, h: 0, originX: 0, originY: 0, active: true, visible: true, ...unstyled, ...extra }
    shapes.push(shape)
    const chain: unknown = new Proxy(shape, {
      get: (target, property) => {
        if (property === 'setOrigin') return (ox: number, oy = ox) => (Object.assign(target, { originX: ox, originY: oy }), chain)
        if (property === 'setText') return (content: string) => (Object.assign(target, { content }), chain)
        if (property === 'setVisible') return (visible: boolean) => (Object.assign(target, { visible }), chain)
        if (property === 'setAlpha') return (alpha: number) => (Object.assign(target, { alpha }), chain)
        if (property === 'setPosition') return (x: number, y: number) => (Object.assign(target, { x, y }), chain)
        if (property === 'setDisplaySize') return (w: number, h: number) => (Object.assign(target, { w, h }), chain)
        if (property === 'setTexture') return (texture: string) => (Object.assign(target, { texture }), chain)
        if (property === 'setTint') return (tint: number) => (Object.assign(target, { tint }), chain)
        if (property === 'setColor') return (color: string) => (Object.assign(target, { color }), chain)
        if (property === 'setStrokeStyle') return (_width: number, outline: number) => (Object.assign(target, { outline }), chain)
        if (property === 'destroy') return () => (target.active = false)
        return property in target ? target[property as keyof Shape] : () => chain
      },
    })
    return chain
  }
  const camera = new Proxy({ zoom: 1 }, { get: (target, property) => (property === 'zoom' ? target.zoom : () => camera) })
  const parts = {
    add: {
      rectangle: (x: number, y: number, w: number, h: number) => make('rectangle', x, y, { w, h, originX: 0.5, originY: 0.5 }),
      text: (x: number, y: number, content: string, style: Style) => make('text', x, y, { content, style, color: style.color ?? '#ffffff' }),
      image: (x: number, y: number, texture: string) => make('image', x, y, { texture, originX: 0.5, originY: 0.5 }),
    },
    cameras: { main: camera },
    children: {
      get list() {
        return shapes.filter((shape) => shape.active).map((shape) => ({ destroy: () => (shape.active = false) }))
      },
    },
    events: { once: () => {} },
    input: { on: () => {} },
    registry: { get: () => session },
    scale: { width: 640, on: () => {}, off: () => {} },
    sys: { isActive: () => true },
    textures: {
      exists: () => true,
      get: () => ({ customData: {} }),
      remove: () => {},
      createCanvas: () => ({ context: blankContext(), add: () => {}, refresh: () => {}, customData: {} }),
    },
    scene: { key: 'Scene', pause: () => {}, launch: () => {}, start: () => {}, stop: () => {}, resume: () => {} },
  }

  const bounds = (fonts: Record<string, Font>) => {
    const live = shapes.filter((shape) => shape.active && shape.visible)
    const texts = live.filter((shape) => shape.kind === 'text' && shape.content !== '').map((shape) => textBounds(shape, fonts))
    const boxes = live
      .filter((shape) => shape.kind === 'rectangle' && shape.w > 4 && shape.h > 4)
      .map(({ x, y, w, h, originX, originY }) => ({ left: x - w * originX, top: y - h * originY, w, h }))
      .map(({ left, top, w, h }) => ({ label: 'box', left, top, right: left + w, bottom: top + h }))
    const icons = live
      .filter((shape) => shape.texture.startsWith('icon:'))
      .map(({ texture, x, y, w, h, originX, originY }) => ({ label: texture, left: x - w * originX, top: y - h * originY, w, h }))
      .map(({ label, left, top, w, h }) => ({ label, left, top, right: left + w, bottom: top + h }))
    return { texts, boxes, icons }
  }

  return { parts, bounds, shapes }
}

function textBounds({ x, y, originX, originY, content, style }: Shape, fonts: Record<string, Font>): Bounds & { x: number; y: number } {
  const size = Number.parseFloat(style!.fontSize)
  const font = fonts[style!.fontStyle ?? '500']
  const stroke = style!.strokeThickness ?? 0
  const limit = style!.wordWrap?.width ?? Infinity
  const lines = content.split('\n').flatMap((line) => wrap(line, limit, (part) => font.width(part, size)))
  const width = Math.max(...lines.map((line) => font.width(line, size))) + stroke
  const height = lines.length * (font.lineHeight(size) + stroke)
  const left = x - width * originX
  const top = y - height * originY
  return { label: content, x, y, left, top, right: left + width, bottom: top + height }
}

function wrap(line: string, limit: number, measure: (text: string) => number): string[] {
  const lines: string[] = []
  let current = ''
  for (const word of line.split(' ')) {
    const longer = current ? `${current} ${word}` : word
    if (current && measure(longer) > limit) {
      lines.push(current)
      current = word
    } else {
      current = longer
    }
  }
  return [...lines, current]
}
