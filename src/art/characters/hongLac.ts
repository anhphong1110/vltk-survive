import { put, stamp, type PixelGrid } from '../pixels'
import { LEGS_FRONT, LEGS_SIDE, SLEEVE_SIDE, line, stampSleeves } from './body'
import { characterSprite, type Pose } from './rig'

const BUN = ['.hh.', 'hHhh', 'hhhh', '.qq.']

const HEAD_FRONT = [
  '..hhhhhhhh..',
  '.hHHhhhhhhh.',
  'hHhhhhhhhhhh',
  'hhhsshhsshhh',
  'hhsssssssshh',
  'hsssssssssSh',
  'hskwsssswksh',
  '.srsssssSrs.',
  '..sssSSsss..',
  '...skkkks...',
  '....SSSS....',
]

const HEAD_BACK = [
  '..hhhhhhhh..',
  '.hhhhhhHHhh.',
  'hhhhhqqhhHhh',
  'hhhhhqqhhhhh',
  'hhhhhqqhhhhh',
  'hhhhhhhhhhhh',
  '.hhhhhhhhhh.',
  '..hhhhhhhh..',
  '.shhhhhhhhs.',
  '....ssss....',
]

const HEAD_SIDE = [
  '...hhhhhh...',
  '..hHHhhhhh..',
  '.hHhhhhhhhh.',
  '.sshhhhhhhhh',
  '.ssssshhhhhh',
  '.sssssshhhhh',
  '.kwsssShhhh.',
  'srssssSshh..',
  '.sssSsss....',
  '.Skksss.....',
  '..SSSS......',
]

const TUNIC = [
  '..cccccc..',
  '.aaaccaaa.',
  'aaaaccaaaA',
  'aaaaccaaaA',
  'aaaaccaaaA',
  'aaaaccaaaA',
  'qqqqqqqqqQ',
  'qqqzqqzqqQ',
]

const FLARE = [
  '....aaaccaaa....',
  '...aaaaccaaaA...',
  '..aaaaaccaaaAA..',
  '.aaaaaaccaaaaAA.',
  'cccccccccccccccC',
  '....dd....dd....',
  '....dd....dd....',
]

const FLARE_SIDE = [
  '..aaaaaa....',
  '..aaaaaaA...',
  '.aaaaaaaAA..',
  'aaaaaaaaaAA.',
  'ccccccccccCC',
  '....ddDD....',
  '....dd.DD...',
]

const ROCKET = ['.y.', 'yyy', 'rrR', 'rrR', 'zzz', 'rrR']

type Aim = readonly [x: number, y: number]

function paintRockets(grid: PixelGrid, baseX: number, baseY: number, aims: readonly Aim[], flutter: number): void {
  aims.forEach(([x, y], index) => {
    line(grid, baseX, baseY, x, y + 5, 'u')
    stamp(grid, ROCKET, x - 1, y)
    if ((index + flutter) % 2 === 0) put(grid, x, y - 2, 'y')
  })
}

const fan = (bob: number): Aim[] => [
  [3, 15 + bob],
  [5, 5 + bob],
  [26, 5 + bob],
  [28, 15 + bob],
]

function paintFront(grid: PixelGrid, pose: Pose): void {
  const { bob } = pose
  paintRockets(grid, 16, 25 + bob, fan(bob), pose.flutter)
  stamp(grid, LEGS_FRONT[pose.front], 12, 34)
  stamp(grid, FLARE, 8 + pose.sway, 27)
  stamp(grid, TUNIC, 11, 19 + bob)
  stampSleeves(grid, 8, 21, 20 + bob, pose.leftArm, pose.rightArm)
  stamp(grid, HEAD_FRONT, 10, 8 + bob)
  stamp(grid, BUN, 9, 5 + bob)
  stamp(grid, BUN, 19, 5 + bob)
}

function paintBack(grid: PixelGrid, pose: Pose): void {
  const { bob } = pose
  stamp(grid, LEGS_FRONT[pose.front], 12, 34)
  stamp(grid, FLARE, 8 + pose.sway, 27)
  stamp(grid, TUNIC, 11, 19 + bob)
  stampSleeves(grid, 8, 21, 20 + bob, pose.leftArm, pose.rightArm)
  stamp(grid, HEAD_BACK, 10, 8 + bob)
  stamp(grid, BUN, 9, 5 + bob)
  stamp(grid, BUN, 19, 5 + bob)
  paintRockets(grid, 16, 27 + bob, fan(bob), pose.flutter)
  stamp(grid, ['uuuuuuuu', 'uUUUUUUu', 'uuuyyuuu', 'uUUUUUUu', '.uuuuuu.'], 12, 24 + bob)
}

function paintProfile(grid: PixelGrid, pose: Pose, dashing: boolean): void {
  const { bob } = pose
  const lean = dashing ? -3 : 0
  const aims: Aim[] = [
    [22 + lean, 3 + bob],
    [27 + lean, 8 + bob],
    [29 + lean, 17 + bob],
  ]
  paintRockets(grid, 17 + lean, 26 + bob, aims, pose.flutter)
  stamp(grid, LEGS_SIDE[pose.side], 10, 34)
  stamp(grid, FLARE_SIDE, 10 + Math.min(pose.sway, 0), 27)
  stamp(grid, TUNIC.map((row) => row.slice(1, 9)), 12 + lean, 19 + bob)
  stamp(grid, SLEEVE_SIDE, 13 + lean + pose.leftArm, 21 + bob)
  stamp(grid, HEAD_SIDE, 9 + lean, 8 + bob)
  stamp(grid, BUN, 14 + lean, 5 + bob)
}

export const HONG_LAC = characterSprite(
  {
    s: '#fbd2b0',
    S: '#cc927c',
    k: '#301828',
    w: '#ffffff',
    h: '#6a2c3c',
    H: '#a8505c',
    q: '#48c4a4',
    Q: '#2c8a74',
    a: '#e860a0',
    A: '#a83c70',
    c: '#fff0d8',
    C: '#ccb494',
    r: '#ff5038',
    R: '#bc2c28',
    y: '#ffe454',
    z: '#fff6e0',
    u: '#c89458',
    U: '#8a5c32',
    d: '#5c4668',
    D: '#40304a',
    f: '#4a2838',
    F: '#321a26',
  },
  { front: paintFront, back: paintBack, profile: paintProfile },
)
