const files = import.meta.glob<string>('../../node_modules/@fontsource/be-vietnam-pro/files/*-{500,700}-normal.woff', {
  query: '?inline',
  import: 'default',
  eager: true,
})

const PHASER_TEST_STRING = '|MÉỘỄẨqgỵ'

export interface Font {
  width(text: string, size: number): number
  lineHeight(size: number): number
}

interface Glyph {
  advance: number
  top: number
  bottom: number
}

export async function loadFontMetrics(weight: 500 | 700): Promise<Font> {
  const subsets = await Promise.all(
    Object.entries(files)
      .filter(([path]) => path.endsWith(`-${weight}-normal.woff`))
      .map(([, url]) => parseWoff(url)),
  )
  const glyph = (char: string) => {
    for (const subset of subsets) {
      const found = subset.glyph(char.codePointAt(0)!)
      if (found) return found
    }
    return { advance: 1, top: 1, bottom: 0 }
  }
  const sample = [...PHASER_TEST_STRING].map(glyph)
  const extent = Math.max(...sample.map(({ top }) => top)) - Math.min(...sample.map(({ bottom }) => bottom))
  return {
    width: (text, size) => [...text].reduce((total, char) => total + glyph(char).advance * size, 0),
    lineHeight: (size) => extent * size,
  }
}

async function parseWoff(url: string): Promise<{ glyph(code: number): Glyph | null }> {
  const woff = bytesOf(url)
  const header = new DataView(woff.buffer)
  const tables = new Map<string, DataView>()
  for (let index = 0; index < header.getUint16(12); index++) {
    const entry = 44 + index * 20
    const tag = String.fromCharCode(...woff.subarray(entry, entry + 4))
    const [offset, packed, size] = [4, 8, 12].map((field) => header.getUint32(entry + field))
    const raw = woff.slice(offset, offset + packed)
    tables.set(tag, new DataView(packed < size ? await inflate(raw) : raw.buffer))
  }
  return readGlyphs(tables)
}

function bytesOf(url: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (char) => char.charCodeAt(0))
}

function inflate(packed: Uint8Array<ArrayBuffer>): Promise<ArrayBuffer> {
  const stream = new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate'))
  return new Response(stream).arrayBuffer()
}

function readGlyphs(tables: Map<string, DataView>) {
  const head = tables.get('head')!
  const unit = head.getUint16(18)
  const longOffsets = head.getInt16(50) === 1
  const metrics = tables.get('hhea')!.getUint16(34)
  const hmtx = tables.get('hmtx')!
  const loca = tables.get('loca')!
  const glyf = tables.get('glyf')!
  const offsetOf = (id: number) => (longOffsets ? loca.getUint32(id * 4) : loca.getUint16(id * 2) * 2)
  const ids = readCmap(tables.get('cmap')!)
  return {
    glyph(code: number): Glyph | null {
      const id = ids.get(code)
      if (id === undefined) return null
      const start = offsetOf(id)
      const empty = offsetOf(id + 1) === start
      return {
        advance: hmtx.getUint16(Math.min(id, metrics - 1) * 4) / unit,
        top: empty ? 0 : glyf.getInt16(start + 8) / unit,
        bottom: empty ? 0 : glyf.getInt16(start + 4) / unit,
      }
    },
  }
}

function readCmap(cmap: DataView): Map<number, number> {
  const ids = new Map<number, number>()
  for (let index = 0; index < cmap.getUint16(2); index++) {
    const table = cmap.getUint32(8 + index * 8)
    if (cmap.getUint16(table) !== 4) continue
    const segments = cmap.getUint16(table + 6) / 2
    const ends = table + 14
    const starts = ends + segments * 2 + 2
    const deltas = starts + segments * 2
    const ranges = deltas + segments * 2
    for (let segment = 0; segment < segments; segment++) {
      const first = cmap.getUint16(starts + segment * 2)
      const last = cmap.getUint16(ends + segment * 2)
      const delta = cmap.getUint16(deltas + segment * 2)
      const range = cmap.getUint16(ranges + segment * 2)
      for (let code = first; code <= last && code !== 0xffff; code++) {
        const id = range === 0 ? code : cmap.getUint16(ranges + segment * 2 + range + (code - first) * 2)
        if (range === 0 || id !== 0) ids.set(code, (id + delta) & 0xffff)
      }
    }
  }
  return ids
}
