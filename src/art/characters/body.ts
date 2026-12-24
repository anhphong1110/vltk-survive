import { put, stamp, type PixelGrid } from '../pixels'

export const LEGS_FRONT = {
  stand: ['dd....dd', 'dd....dd', 'ff....ff', 'fff..fff'],
  stepLeft: ['dd....DD', 'dd....FF', 'ff....FF', 'fff.....'],
  passing: ['.dd..dd.', '.dd..dd.', '.ff..ff.', '.ff..ff.'],
  stepRight: ['DD....dd', 'FF....dd', 'FF....ff', '.....fff'],
}

export const LEGS_SIDE = {
  stand: ['....ddDD....', '....dd.DD...', '....ff.FF...', '...fff.FF...'],
  stepNear: ['...dd..DD...', '..dd....DD..', '.ff......FF.', 'fff......FF.'],
  passNear: ['.....ddDD...', '.....ddDDFF.', '.....ff.....', '....fff.....'],
  stepFar: ['...DD..dd...', '..DD....dd..', '.FF......ff.', 'FFF......ff.'],
  passFar: ['.....DDdd...', '...FFDDdd...', '.......ff...', '......fff...'],
  leap: ['...dd...DD..', '.dd......DD.', 'ff........DF', 'f..........F'],
}

export const SLEEVE_VIEW_LEFT = ['.aa', 'aaa', 'aaa', 'aaa', 'aaA', 'ccc', '.sS']
export const SLEEVE_VIEW_RIGHT = ['aA.', 'aaA', 'aaA', 'aaA', 'aAA', 'ccC', 'sS.']
export const SLEEVE_SIDE = ['.aa.', 'aaaA', 'aaaA', 'aaaA', 'cccC', '.sS.']

export function line(grid: PixelGrid, fromX: number, fromY: number, toX: number, toY: number, pixel: string): void {
  const steps = Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY), 1)
  for (let step = 0; step <= steps; step++) {
    put(grid, Math.round(fromX + ((toX - fromX) * step) / steps), Math.round(fromY + ((toY - fromY) * step) / steps), pixel)
  }
}

export function stampSleeves(grid: PixelGrid, left: number, right: number, top: number, leftLift: number, rightLift: number): void {
  stamp(grid, SLEEVE_VIEW_LEFT, left, top + leftLift)
  stamp(grid, SLEEVE_VIEW_RIGHT, right, top + rightLift)
}
