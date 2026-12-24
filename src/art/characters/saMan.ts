import { mirrored, stamp, type PixelGrid } from '../pixels'
import { LEGS_FRONT, LEGS_SIDE, line, stampSleeves } from './body'
import { characterSprite, type Hand, type Pose } from './rig'

const HOOD_FRONT = [
  '.....aa.....',
  '....aaaa....',
  '...aaaaaA...',
  '..aaaaaaAA..',
  '.aaaccccaAA.',
  'aaaccccccaAA',
  'aacssssssCAA',
  'aacskwwkscAA',
  'aacqqqqqqCAA',
  'aaqqqqqqqqAA',
  '.aqqqQQqqqA.',
  '..qqqqqqqQ..',
]

const HOOD_BACK = [
  '.....aa.....',
  '....aaaa....',
  '...aaAAaa...',
  '..aaaAAaaa..',
  '.aaaaAAaaaA.',
  'aaaaaAAaaaAA',
  'aaaaaAAaaaAA',
  'aaaaaAAaaaAA',
  'aaaaaAAaaaAA',
  'aaaaaAAaaaAA',
  '.aaaaAAaaaA.',
  '..cccccccc..',
]

const HOOD_SIDE = [
  '.......aa...',
  '.....aaaaa..',
  '...aaaaaaa..',
  '..aaaaaaaaa.',
  '.ccaaaaaaaaA',
  '.cccaaaaaaaA',
  'sssCaaaaaaAA',
  'kwsCaaaaaAAA',
  'qqqqaaaaaAA.',
  'qqqqqaaaAA..',
  '.qqqqqaAA...',
  '..qQQqq.....',
]

const CLOAK_WIDTHS = [12, 12, 14, 14, 14, 16, 16, 16, 18, 18, 18, 20, 20, 20, 22, 22]

const STAFF_TOP = ['...bbb.', '..b...b', '.b.....', 'GGG....', 'ggg....', 'gwg....', 'ggg....', 'GGG....']

function paintCloak(grid: PixelGrid, pose: Pose, front: boolean): void {
  CLOAK_WIDTHS.forEach((width, index) => {
    const low = index > 7
    const left = 16 - width / 2 + (low ? pose.sway : 0)
    const fold = index === CLOAK_WIDTHS.length - 1 ? 'c' : 'a'
    const row = fold.repeat(width - 3) + (fold === 'c' ? 'CCC' : 'AAA')
    stamp(grid, [row], left, 19 + index + (index < 8 ? pose.bob : 0))
    if (front && index > 1) stamp(grid, [index === 7 ? 'uuyyuu' : 'dddd'], index === 7 ? 13 : 14, 19 + index + (low ? 0 : pose.bob))
  })
}

function paintStaff(grid: PixelGrid, x: number, top: number, forward: 'inward' | 'outward'): void {
  line(grid, x, top + 3, x, 36, 'b')
  if (forward === 'inward') stamp(grid, STAFF_TOP, x - 6, top)
  else stamp(grid, mirrored(STAFF_TOP), x, top)
}

function paintFront(grid: PixelGrid, pose: Pose): void {
  const { bob } = pose
  stamp(grid, LEGS_FRONT[pose.front], 12, 34)
  paintCloak(grid, pose, true)
  stampSleeves(grid, 7, 22, 20 + bob, pose.leftArm, pose.rightArm)
  stamp(grid, HOOD_FRONT, 10, 7 + bob)
  stamp(grid, ['qq', 'qq', '.q'], 9 - (pose.flutter % 2), 17 + bob)
  paintStaff(grid, 28, 4 + bob + pose.rightArm, 'inward')
  stamp(grid, ['ss.', 'sSs'], 26, 26 + bob + pose.rightArm)
}

function paintBack(grid: PixelGrid, pose: Pose): void {
  const { bob } = pose
  stamp(grid, LEGS_FRONT[pose.front], 12, 34)
  paintCloak(grid, pose, false)
  stampSleeves(grid, 7, 22, 20 + bob, pose.leftArm, pose.rightArm)
  stamp(grid, HOOD_BACK, 10, 7 + bob)
  stamp(grid, ['qq', 'qq', 'q.'], 21 + (pose.flutter % 2), 17 + bob)
  paintStaff(grid, 3, 4 + bob + pose.leftArm, 'outward')
  stamp(grid, ['.ss', 'sSs'], 3, 26 + bob + pose.leftArm)
}

function paintProfile(grid: PixelGrid, pose: Pose, dashing: boolean, nearHand: Hand): void {
  const { bob } = pose
  const lean = dashing ? -3 : 0
  const staffNear = nearHand === 'left'
  if (!staffNear) paintStaff(grid, 11 + lean, 4 + bob, 'inward')
  stamp(grid, LEGS_SIDE[pose.side], 10, 34)
  CLOAK_WIDTHS.forEach((width, index) => {
    const half = Math.floor(width / 2)
    const upper = index < 8
    const row = index === CLOAK_WIDTHS.length - 1 ? 'c'.repeat(half + 3) : 'a'.repeat(half) + 'AAA'
    stamp(grid, [row], 12 + (upper ? lean : 0) - Math.floor(index / 8), 19 + index + (upper ? bob : 0))
  })
  stamp(grid, ['aaaa', '.aaaa', '..AAA'], 19, 29 - (dashing ? 6 : pose.flutter % 2))
  stamp(grid, HOOD_SIDE, 9 + lean, 7 + bob)
  if (staffNear) {
    stamp(grid, ['.aaa', 'aaaA', 'cccC'], 13 + lean + pose.leftArm, 23 + bob)
    paintStaff(grid, 13 + lean + pose.leftArm, 4 + bob, 'inward')
    stamp(grid, ['ss', 'sS'], 12 + lean + pose.leftArm, 26 + bob)
  }
}

export const SA_MAN = characterSprite(
  {
    s: '#d49462',
    S: '#a46640',
    k: '#2c160e',
    w: '#fffbe8',
    a: '#e8bc74',
    A: '#b4864a',
    c: '#f8e4b4',
    C: '#c4a878',
    q: '#3cb0a0',
    Q: '#27786e',
    u: '#86502e',
    y: '#f4d05c',
    b: '#a06838',
    g: '#fff0a0',
    G: '#f09c30',
    d: '#8c5c48',
    D: '#644032',
    f: '#4e3224',
    F: '#352218',
  },
  { front: paintFront, back: paintBack, profile: paintProfile },
)
