const DRAWS = ['drawElements', 'drawInstancedArrays'] as const

export type DrawingRenderer = Record<(typeof DRAWS)[number], (...args: number[]) => void>

export function countDrawCalls(renderer: DrawingRenderer): () => number {
  let count = 0
  for (const name of DRAWS) {
    const draw = renderer[name]
    renderer[name] = (...args) => {
      count++
      draw.apply(renderer, args)
    }
  }
  return () => {
    const taken = count
    count = 0
    return taken
  }
}
