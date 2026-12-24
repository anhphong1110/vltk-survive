import { mirrored, put, stamp, type PixelGrid } from '../pixels'
import { LEGS_FRONT, LEGS_SIDE, SLEEVE_SIDE, stampSleeves } from './body'
import { characterSprite, type Pose } from './rig'

const HEAD_FRONT = [
  '..qqqqqqqq..',
  '..qqqqqqqQ..',
  '..qqqyyqqQ..',
  '.QQQQQQQQQQ.',
  '.hsssssssSh.',
  'hhhhsssshhhh',
  'hskwsssswksh',
  'h.sssSSsss.h',
  '..shhhhhhs..',
  '...hhsshh...',
  '...hhhhhh...',
  '....hhhh....',
  '....hhhh....',
  '.....hh.....',
  '.....hh.....',
]

const HEAD_BACK = [
  '..qqqqqqqq..',
  '..qqqqqqqQ..',
  '..qqqqqqqQ..',
  '.QQQQQQQQQQ.',
  '.hhhhhhhhhh.',
  'hhhhhhhhhhhh',
  'hhhhhhHHhhhh',
  '.hhhhhhhhhh.',
  '..hhhhhhhh..',
  '....ssss....',
]

const HEAD_SIDE = [
  '...qqqqqqq..',
  '...qqqqqqQ..',
  '...qyqqqqQ..',
  '..QQQQQQQQQ.',
  '..ssshhhhhh.',
  '.hhsshhhhhhh',
  '.kwsssSshhh.',
  'sssssssShh..',
  '.hhhhsss....',
  '.hhhhSS.....',
  '.hhhh.......',
  '..hh........',
  '..hh........',
]

const ROBE = [
  '..aaaaaaaa..',
  '.aacaaaacaA.',
  'aaaacaacaaaA',
  'aaaaaccaaaaA',
  'aaaaaccaaaaA',
  'aaaaaccaaaaA',
  '.aaaaccaaaA.',
  '.qqqqqqqqqQ.',
  '.aaaaccaaaA.',
  '.aaaaccaaaA.',
  'aaaaaccaaaaA',
  'aaaaaccaaaaA',
  'aaaaaccaaaaA',
  'aaaaaccaaaaA',
  'aaaaaccaaaaA',
  'aaaaaccaaaaA',
  'cccccccccccC',
]

const ROBE_SIDE = [
  '..aaaaa...',
  '.caaaaaA..',
  '.caaaaaaA.',
  '.caaaaaaA.',
  '.caaaaaaA.',
  '.caaaaaaA.',
  '.caaaaaaA.',
  '.qqqqqqqQ.',
  '.caaaaaaA.',
  '.caaaaaaA.',
  '.caaaaaaA.',
  'caaaaaaaaA',
  'caaaaaaaaA',
  'caaaaaaaaA',
  'caaaaaaaaA',
  'caaaaaaaaA',
  'cccccccccC',
]

const LEAVES = [
  '..l.....',
  '.lll....',
  '.llL..l.',
  'lLLl.lll',
  '.lLLllLl',
  'll.lLLl.',
  'lLlLLl..',
  '..lLL...',
]

const GOURD = ['.u.', 'yyy', 'yyY', '.u.', 'yyy', 'yyY', '.Y.']

function paintBasket(grid: PixelGrid, left: number, top: number, width: number, height: number): void {
  for (let y = 0; y < height; y++) {
    const inset = y >= height - 2 ? y - height + 3 : 0
    for (let x = inset; x < width - inset; x++) {
      const rim = y < 2
      put(grid, left + x, top + y, rim ? (y === 0 ? 'b' : 'B') : (x + y) % 2 ? 'B' : 'b')
    }
  }
}

function paintSprigs(grid: PixelGrid, left: number, right: number, top: number, flutter: number): void {
  stamp(grid, LEAVES, left, top + (flutter % 2))
  stamp(grid, mirrored(LEAVES), right, top + 1 - (flutter % 2))
}

function paintFront(grid: PixelGrid, pose: Pose): void {
  const { bob } = pose
  paintSprigs(grid, 2, 22, 8 + bob, pose.flutter)
  paintBasket(grid, 5, 16 + bob, 22, 13)
  stamp(grid, LEGS_FRONT[pose.front], 12, 34)
  stamp(grid, ROBE.slice(0, 8), 10, 19 + bob)
  stamp(grid, ROBE.slice(8), 10 + pose.sway, 27)
  stampSleeves(grid, 7, 22, 20 + bob, pose.leftArm, pose.rightArm)
  stamp(grid, HEAD_FRONT, 10, 7 + bob)
  stamp(grid, GOURD, 19 + pose.sway, 27)
}

function paintBack(grid: PixelGrid, pose: Pose): void {
  const { bob } = pose
  paintSprigs(grid, 3, 21, 11 + bob, pose.flutter)
  stamp(grid, LEGS_FRONT[pose.front], 12, 34)
  stamp(grid, ROBE.slice(0, 8), 10, 19 + bob)
  stamp(grid, ROBE.slice(8), 10 + pose.sway, 27)
  stampSleeves(grid, 7, 22, 20 + bob, pose.leftArm, pose.rightArm)
  stamp(grid, HEAD_BACK, 10, 7 + bob)
  paintBasket(grid, 8, 19 + bob, 16, 13)
  stamp(grid, LEAVES, 12, 13 + bob + (pose.flutter % 2))
  stamp(grid, GOURD, 8 + pose.sway, 29)
}

function paintProfile(grid: PixelGrid, pose: Pose, dashing: boolean): void {
  const { bob } = pose
  const lean = dashing ? -3 : 0
  stamp(grid, mirrored(LEAVES), 20 + lean, 9 + bob + (pose.flutter % 2))
  stamp(grid, LEAVES, 18 + lean, 11 + bob)
  paintBasket(grid, 18 + lean, 18 + bob, 10, 13)
  stamp(grid, LEGS_SIDE[pose.side], 10, 34)
  stamp(grid, ROBE_SIDE.slice(0, 8), 11 + lean, 19 + bob)
  stamp(grid, ROBE_SIDE.slice(8), 11 + Math.min(pose.sway, 0), 27)
  stamp(grid, SLEEVE_SIDE, 13 + lean + pose.leftArm, 21 + bob)
  stamp(grid, HEAD_SIDE, 9 + lean, 7 + bob)
  stamp(grid, GOURD, 16 + lean, 27)
}

export const MAC_THANH_DANG = characterSprite(
  {
    s: '#eec096',
    S: '#bb8662',
    k: '#26201c',
    w: '#fbfff6',
    h: '#e4e8de',
    H: '#ffffff',
    q: '#3f7a52',
    Q: '#2b5639',
    a: '#b4d49a',
    A: '#7fa56c',
    c: '#f6f0d4',
    C: '#c6bd98',
    b: '#c99a55',
    B: '#8d6532',
    l: '#62d05a',
    L: '#2f9444',
    y: '#eaa044',
    Y: '#aa6a26',
    u: '#7a3a2a',
    d: '#566052',
    D: '#3d453b',
    f: '#443026',
    F: '#2e201a',
  },
  { front: paintFront, back: paintBack, profile: paintProfile },
)
