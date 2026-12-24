import { put, type PixelGrid } from '../pixels'

export const TOPKNOT = ['.hh.', 'hHhh', 'gbbg', '.hh.']

export const HEAD_FRONT = [
  '..hhhhhhhh..',
  '.hHHhhhhhhh.',
  'hHHhhhhhhhhh',
  'hhhhhsshhhhh',
  'hhhsssssshhh',
  'hhshhsshhshh',
  'hsskwsswkssh',
  '.SsssssssSs.',
  '..sssSSsss..',
  '...sskkss...',
  '....SSSS....',
]

export const HEAD_BACK = [
  '..hhhhhhhh..',
  '.hhhhhhHHhh.',
  'hhhhhhhhHHhh',
  'hhhhhhhhhHhh',
  'hhhhhhhhhhhh',
  'hhhhhhhhhhhh',
  'hhhhhhhhhhhh',
  '.hhhhhhhhhh.',
  '.shhhhhhhhs.',
  '..hhhhhhhh..',
  '....ssss....',
]

export const HEAD_SIDE = [
  '...hhhhhh...',
  '..hHHhhhhh..',
  '.hHHhhhhhhh.',
  '.hhhhhhhhhhh',
  '.ssshhhhhhhh',
  '.kksshhhhhhh',
  '.kwssssShhhh',
  'sssssssShhh.',
  '.sssSssshh..',
  '.Skksss.....',
  '..SSSS......',
]

export const TORSO_FRONT = [
  '..iijjjjii..',
  '.riiiiiiiir.',
  'rrtcIiiIcrrr',
  'rrttccccrrRr',
  'rrtrrccrrrRr',
  'rrtrrrcrrrRr',
  'rrtrrrcrrrRr',
  'uuuuuggUuuuU',
  'UuuuucguuuUU',
]

export const TORSO_BACK = [
  '..iiiiiiii..',
  '.riiiiiiiIr.',
  'rrtrIIIIrrrr',
  'rrttrrrrrrRr',
  'rrtrrrrrrrRr',
  'rrtrrrrrrrRr',
  'rrtrrrrrrrRr',
  'uuuuuuuuuuuU',
  'UuuuuuuuuuUU',
]

export const TORSO_SIDE = [
  '.iijjji...',
  '.iiiiiiir.',
  '.cIIIirrRr',
  '.cctrrrrRr',
  '.ctrrrrrRr',
  '.ttrrrrrRr',
  '.trrrrrrRr',
  '.uuuuuuuuU',
  '.UuuuuuuUU',
]

export const ARM_LEFT = ['.tr', 'ttr', 'trr', 'trr', 'trR', 'ccc', '.sS']
export const ARM_RIGHT = ['rR.', 'rrR', 'rrR', 'rrR', 'rRR', 'ccC', 'sS.']
export const ARM_SIDE = ['.rr.', 'trrR', 'ttrR', 'trrR', 'cccC', '.sS.']

export const SKIRT_FRONT = [
  '..rrrrccrrrr..',
  '..trrrccrrrR..',
  '.ttrrrccrrrRR.',
  '.trrrRccRrrrR.',
  'ttrrrRccRrrrRR',
  'cccccccccccccC',
  'CrrrRrCCrRrrrR',
]

export const SKIRT_BACK = [
  '..rrrrrrrrrr..',
  '..trrrrrrrrR..',
  '.ttrrrRrrrrRR.',
  '.trrrrRrrrrrR.',
  'ttrrrrRrrrrrRR',
  'cccccccccccccC',
  'CrrrRrrRrRrrrR',
]

export const SKIRT_SIDE = [
  '.trrrrrrR...',
  '.trrrrrrRR..',
  'ttrrrrrrrR..',
  'trrrrRrrrRR.',
  'trrrrRrrrrR.',
  'cccccccccccC',
  'CrrrRrrRrrrR',
]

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

export const DRUM_SIDE = [
  '.....BB.',
  '....BggB',
  'BBBBbgbB',
  'gbbbbgbB',
  'bBbBbgBB',
  'bbbbbgBg',
  'bbbbbggg',
  'bbbbbgBg',
  'BBBBBgBB',
  'gbbbbgbB',
  'BBBBBgbB',
  '....BggB',
  '.....BB.',
]

export const DRUM_RIM = ['..Bg', '.Bgb', 'Bgbb', 'BgbB', 'Bgbb', 'BgbB', 'Bgbb', 'BgbB', 'Bgbb', '.Bgb', '..Bg']

export const SCARF_HANG = [
  ['ij.', 'ij.', 'iI.', 'iiI', '.iI', '.I.'],
  ['ij.', 'ij.', 'iI.', 'iI.', 'iiI', '..I'],
  ['.ij', '.ij', 'iiI', 'iI.', 'iI.', 'I..'],
  ['ij.', 'iij', '.iI', '.iI', 'iI.', 'I..'],
]

export const SCARF_STREAM = [
  ['ijj.....', 'iiijjj..', '..Iiiijj', '....IIii'],
  ['ij......', 'iijj..jj', '.IiijjiI', '...IIiI.'],
  ['ijj...j.', 'iiijjjij', '.IIiiiI.', '....II..'],
  ['ij....jj', 'iijjjjiI', '..IiiiI.', '....I...'],
]

export const SCARF_LONG = ['ijjjj.....j', 'iiiijjjjjij', '.IIiiiijiiI', '....IIIiiI.']

export function paintDrumFace(grid: PixelGrid, centreX: number, centreY: number, radius: number): void {
  for (let y = -radius; y <= radius; y++) {
    for (let x = -radius; x <= radius; x++) {
      const distance = Math.hypot(x + 0.5, y + 0.5) / (radius + 0.3)
      if (distance > 1) continue
      put(grid, centreX + x, centreY + y, drumPixel(x + 0.5, y + 0.5, distance))
    }
  }
}

function drumPixel(x: number, y: number, distance: number): string {
  if (distance > 0.84) return x + y > -4 ? 'B' : 'g'
  if (distance > 0.62) return 'b'
  if (distance > 0.5) return 'B'
  const onStar = Math.abs(x) < 1 || Math.abs(y) < 1 || Math.abs(Math.abs(x) - Math.abs(y)) < 0.5
  return distance < 0.2 || onStar ? 'g' : 'B'
}
