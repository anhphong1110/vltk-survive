export const HERO_FALL_MS = 700

export class ResultHold {
  private endsAtMs: number | null = null

  get active(): boolean {
    return this.endsAtMs !== null
  }

  start(nowMs: number): void {
    this.endsAtMs = nowMs + HERO_FALL_MS
  }

  cancel(): void {
    this.endsAtMs = null
  }

  finishes(nowMs: number): boolean {
    if (this.endsAtMs === null || nowMs < this.endsAtMs) return false
    this.cancel()
    return true
  }
}
