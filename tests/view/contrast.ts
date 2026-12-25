export function rgb(color: number | string): number[] {
  const value = typeof color === 'number' ? color : Number.parseInt(color.slice(1), 16)
  return [value >> 16, (value >> 8) & 255, value & 255]
}

export function blend(top: number[], under: number[], alpha: number): number[] {
  return top.map((channel, index) => channel * alpha + under[index] * (1 - alpha))
}

export function contrast(first: number[], second: number[]): number {
  const luminance = (color: number[]) => {
    const [r, g, b] = color.map((channel) => {
      const value = channel / 255
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a)
  return (light + 0.05) / (dark + 0.05)
}
