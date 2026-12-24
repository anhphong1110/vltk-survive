import { CLEAR, INK, mirrored, put, stamp, type PixelGrid } from '../pixels'
import { LEGS_FRONT, LEGS_SIDE, SLEEVE_SIDE, line, stampSleeves } from './body'
import { characterSprite, type Hand, type Pose } from './rig'

const BUN = ['..hh..', '.hHhh.', 'yhhhhy', '.yyyy.']

const HEAD_FRONT = [
  '..hhhhhhhh..',
  '.hHHhhhhhhh.',
  'hHHhhhhhhhhh',
  'hhhhsshhhhhh',
  'hhhsssssshhh',
  'hhshhsshhshh',
  'hhkwsswskhhh',
  'hhssssssSshh',
  'hh.sssSSs.hh',
  'hh..skks..hh',
  'hh..SSSS..hh',
]

const HEAD_BACK = [
  '..hhhhhhhh..',
  '.hhhhhhHHhh.',
  'hhhhhhhhHHhh',
  'hhhhhhhhhHhh',
  'hhhhhhhhhHhh',
  'hhhhhhhhhhhh',
  'hhhhhhhhhhhh',
  'hhhhhhhhhhhh',
]

const HEAD_SIDE = [
  '...hhhhhh...',
  '..hHHhhhhh..',
  '.hHHhhhhhhh.',
  '.hhhhhhhhhhh',
  '.ssshhhhhhhh',
  '.kksshhhhhhh',
  '.kwssssShhhh',
  'sssssssShhhh',
  '.sssSsshhhhh',
  '.Skksss.hhhh',
  '..SSSS..hhhh',
]

const ROBE = [
  '.ccaaaacc.',
  'aacaaaacaA',
  'aaacaacaaA',
  'aaaaccaaaA',
  'aaaaacaaaA',
  'aaaaacaaaA',
  'qqqqqqqqqQ',
  'qqqqqqqqqQ',
]

const HEM = [
  '..aaaqaaaA..',
  '.aaaaqqaaaA.',
  '.aaaaaqaaaA.',
  '.aaaaacaaAA.',
  'aaaaaacaaaAA',
  'aaaaaacaaaAA',
  'aaaaaacaaaAA',
  'aaaaacacaaAA',
  'AAAAAA.AAAAA',
]

const HAIR_FALL = [
  ['hhhhhhhh', 'hhhhhhhh', 'hhHhhhhh', 'hhHhhhhh', 'hhHhhhhh', 'hhHhhhhh', 'hhhhhhhh', 'hhhhhhhh', '.hhhhhh.', '.hh.hhh.', '..h..hh.', '......h.'],
  ['hhhhhhhh', 'hhhhhhhh', 'hhHhhhhh', 'hhHhhhhh', 'hhHhhhhh', 'hhHhhhhh', 'hhhhhhhh', 'hhhhhhhh', '.hhhhhhh', '..hhhhhh', '..hh.hh.', '..h...h.'],
]

const HAIR_STREAM = [
  ['hhh......', 'hhhhh....', 'hHhhhhh..', '.hhHhhhh.', '..hhhhhhh', '....hhhhh', '......hhh'],
  ['hhhh.....', 'hhhhhh...', 'hHhhhhhhh', '.hhHhhhhh', '..hhhh.hh', '....h....', '.........'],
]

const RIBBON = [
  ['qqq....', '..qqq..', '....qq.', '...qq..', '..qq...', '.qq....'],
  ['qqqq...', '...qqq.', '.....qq', '....qq.', '...qq..', '..q....'],
]

function edgeOverBody(grid: PixelGrid, fromX: number, fromY: number, toX: number, toY: number): void {
  const before = grid.map((row) => [...row])
  line(grid, fromX, fromY - 1, toX, toY - 2, INK)
  line(grid, fromX, fromY + 2, toX, toY + 1, INK)
  before.forEach((row, y) => row.forEach((pixel, x) => pixel === CLEAR && put(grid, x, y, CLEAR)))
}

function paintSword(grid: PixelGrid, handX: number, handY: number, direction: 1 | -1): void {
  const tipX = handX + 7 * direction
  const tipY = Math.min(handY + 10, 37)
  edgeOverBody(grid, handX + direction, handY, tipX, tipY)
  line(grid, handX + direction, handY + 1, tipX, tipY, 'm')
  line(grid, handX + direction, handY, tipX, tipY - 1, 'M')
  put(grid, tipX, tipY, 'n')
  line(grid, handX - direction, handY + 1, handX + direction, handY - 1, 'y')
  put(grid, handX - direction, handY - 1, 'u')
}

function paintFront(grid: PixelGrid, pose: Pose): void {
  const { bob } = pose
  stamp(grid, LEGS_FRONT[pose.front], 12, 34)
  stamp(grid, RIBBON[pose.flutter % 2], 22, 26 + bob)
  stamp(grid, HEM, 10 + pose.sway, 27)
  stamp(grid, ROBE, 11, 19 + bob)
  stampSleeves(grid, 8, 21, 20 + bob, pose.leftArm, pose.rightArm)
  stamp(grid, ['hh', 'hh', 'hh', 'hh', 'hh', '.h', '.h'], 10 - (pose.flutter % 2), 19 + bob)
  stamp(grid, ['hh', 'hh', 'hh', 'hh', 'hh', 'h.', 'h.'], 20 + (pose.flutter % 2), 19 + bob)
  stamp(grid, HEAD_FRONT, 10, 8 + bob)
  stamp(grid, BUN, 13, 4 + bob)
  paintSword(grid, 8, 26 + bob + pose.leftArm, -1)
}
function paintBack(grid: PixelGrid, pose: Pose): void {
  const { bob } = pose
  stamp(grid, LEGS_FRONT[pose.front], 12, 34)
  stamp(grid, HEM, 10 + pose.sway, 27)
  stamp(grid, ROBE, 11, 19 + bob)
  stampSleeves(grid, 8, 21, 20 + bob, pose.leftArm, pose.rightArm)
  stamp(grid, HAIR_FALL[pose.flutter % 2], 12, 16 + bob)
  stamp(grid, HEAD_BACK, 10, 8 + bob)
  stamp(grid, BUN, 13, 4 + bob)
  stamp(grid, mirrored(RIBBON[pose.flutter % 2]), 3, 26 + bob)
  paintSword(grid, 23, 26 + bob + pose.rightArm, 1)
}

function paintProfile(grid: PixelGrid, pose: Pose, dashing: boolean, nearHand: Hand): void {
  const { bob } = pose
  const lean = dashing ? -3 : 0
  const swordNear = nearHand === 'right'
  if (!swordNear) paintSword(grid, 13 + lean, 24 + bob, -1)
  stamp(grid, LEGS_SIDE[pose.side], 10, 34)
  stamp(grid, HEM.map((row) => row.slice(1, 11)), 11 + Math.min(pose.sway, 0), 27)
  stamp(grid, ROBE.map((row) => row.slice(1, 9)), 12 + lean, 19 + bob)
  stamp(grid, HEAD_SIDE, 9 + lean, 8 + bob)
  stamp(grid, BUN, 13 + lean, 4 + bob)
  stamp(grid, HAIR_STREAM[dashing ? 1 : pose.flutter % 2], 18 + lean, dashing ? 14 : 16 + bob)
  stamp(grid, SLEEVE_SIDE, 13 + lean + pose.leftArm, 21 + bob)
  if (swordNear) paintSword(grid, 15 + lean + pose.leftArm, 26 + bob, 1)
}

export const BACH_SUONG = characterSprite(
  {
    s: '#fbdcc4',
    S: '#cfa08e',
    k: '#232038',
    w: '#ffffff',
    h: '#454e7c',
    H: '#7c8ac0',
    a: '#eef4ff',
    A: '#b4c4e8',
    c: '#8fd0f4',
    C: '#5c9cc8',
    q: '#5a7fd8',
    Q: '#3c58a4',
    y: '#f4dc8c',
    u: '#5a4470',
    m: '#d4f4ff',
    M: '#74b4e0',
    n: '#fefeff',
    d: '#8c9cc4',
    D: '#66759c',
    f: '#4a5276',
    F: '#343a56',
  },
  { front: paintFront, back: paintBack, profile: paintProfile },
)
