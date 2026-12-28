const DRAWS = ['drawElements', 'drawArraysInstanced'] as const

export type DrawingContext = Record<(typeof DRAWS)[number], (...args: number[]) => void>

export function countDrawCalls(gl: DrawingContext): () => number {
  let count = 0
  for (const name of DRAWS) {
    const draw = gl[name]
    gl[name] = (...args) => {
      count++
      draw.apply(gl, args)
    }
  }
  return () => {
    const taken = count
    count = 0
    return taken
  }
}
