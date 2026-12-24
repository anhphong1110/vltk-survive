import { stamp, type PixelGrid } from '../pixels'
import { LEGS_FRONT, LEGS_SIDE, line } from './body'
import { characterSprite, type Pose } from './rig'

const SPIKES = [
  '.h...hh...h.',
  '.hh..hh..hh.',
  'hhhh.hh.hhhh',
  '.hhhhhhhhhh.',
]

const HEAD_FRONT = [
  '.hhhhhhhhhh.',
  'qqqqqyyqqqqq',
  'QQQQQQQQQQQQ',
  '.hhsssssshh.',
  '.skkssssksk.',
  '.skwssssswk.',
  '.sssssSSsss.',
  '..sssssssS..',
  '...skkkks...',
  '....SSSS....',
]

const HEAD_BACK = [
  '.hhhhhhhhhh.',
  'qqqqqqqqqqqq',
  'QQQQQqqQQQQQ',
  '.hhhhqqhhhh.',
  '.hhhhhhhhhh.',
  '.hhhhhhhhhh.',
  '..hhhhhhhh..',
  '...ssssss...',
  '...SSSSSS...',
]

const HEAD_SIDE = [
  '.hhhhhhhhh..',
  '.qqqqqqqqqq.',
  '.QQQQQQQQQQ.',
  '.ssshhhhhhh.',
  '.kkssshhhhh.',
  '.kwssssShh..',
  'sssssssSs...',
  '.sssSsss....',
  '.Skksss.....',
  '..SSSS......',
]

const CHEST = [
  'ssssssssssss',
  'sssssSSsssss',
  '.ssSSssSSsS.',
  '.sssssSsssS.',
  '..sssSSssS..',
  '..sssssssS..',
  '..qqqqqqqq..',
  '..qqqyyqqQ..',
]

const BACK = [
  'ssssssssssss',
  'sssssSSsssss',
  '.sssSSSSssS.',
  '.ssssSSsssS.',
  '..sssSSssS..',
  '..sssSSssS..',
  '..qqqqqqqq..',
  '..qqqqqqqQ..',
]

const CHEST_SIDE = ['.ssssss.', 'sssssssS', 'ssssssSS', '.sssssSS', '.sssssS.', '.sssssS.', '.qqqqqQ.', '.qqqqqQ.']

const HIPS = [
  '....dddddddd....',
  '...dddddddddD...',
  '...ddddqqdddD...',
  '..ddddDqqDdddD..',
  '.ddddD.qq.DddDD.',
  '.dddd..qQ..ddDD.',
  '.dddd......ddDD.',
]

const HIPS_SIDE = [
  '..dddddd....',
  '..ddqqddD...',
  '.dddqqdddD..',
  '.ddd.qq.ddD.',
  'ddd..qQ..ddD',
  'ddd......ddD',
  'dd........DD',
]

const FIST = ['.oooo.', 'oooooO', 'oOOOOO', 'oooooO', 'oOOOOO', '.OOOO.']

const TAILS = [
  ['qqq...', '..qqq.', 'qq..qq', '.qqq..', '...qq.'],
  ['qq....', '.qqqq.', 'qqq..q', '..qqq.', '....qq'],
]

function paintArm(grid: PixelGrid, shoulderX: number, shoulderY: number, fistX: number, fistY: number): void {
  for (let thick = 0; thick < 3; thick++) {
    line(grid, shoulderX, shoulderY + thick, fistX + 2, fistY + thick, thick === 2 ? 'S' : 's')
  }
  stamp(grid, FIST, fistX, fistY)
}

function paintStance(grid: PixelGrid, pose: Pose): void {
  const legs = LEGS_FRONT[pose.front]
  stamp(grid, legs.map((row) => row.slice(0, 4)), 9, 34)
  stamp(grid, legs.map((row) => row.slice(4)), 19, 34)
}

function paintFront(grid: PixelGrid, pose: Pose): void {
  const { bob } = pose
  paintStance(grid, pose)
  stamp(grid, HIPS, 8, 27)
  stamp(grid, CHEST, 10, 19 + bob)
  paintArm(grid, 10, 20 + bob, 2, 23 + bob + pose.leftArm)
  paintArm(grid, 21, 20 + bob, 24, 23 + bob + pose.rightArm)
  stamp(grid, SPIKES, 10, 4 + bob)
  stamp(grid, HEAD_FRONT, 10, 8 + bob)
  stamp(grid, TAILS[pose.flutter % 2], 21, 10 + bob)
}

function paintBack(grid: PixelGrid, pose: Pose): void {
  const { bob } = pose
  paintStance(grid, pose)
  stamp(grid, HIPS, 8, 27)
  stamp(grid, BACK, 10, 19 + bob)
  paintArm(grid, 10, 20 + bob, 2, 23 + bob + pose.leftArm)
  paintArm(grid, 21, 20 + bob, 24, 23 + bob + pose.rightArm)
  stamp(grid, SPIKES, 10, 4 + bob)
  stamp(grid, HEAD_BACK, 10, 8 + bob)
  stamp(grid, TAILS[pose.flutter % 2], 13, 12 + bob)
}

function paintProfile(grid: PixelGrid, pose: Pose, dashing: boolean): void {
  const { bob } = pose
  const lean = dashing ? -3 : 0
  paintArm(grid, 14 + lean, 20 + bob, Math.max(1, 5 + lean + pose.rightArm), 19 + bob)
  stamp(grid, LEGS_SIDE[pose.side], 10, 34)
  stamp(grid, HIPS_SIDE, 10, 27)
  stamp(grid, CHEST_SIDE, 12 + lean, 19 + bob)
  stamp(grid, SPIKES, 10 + lean, 4 + bob)
  stamp(grid, HEAD_SIDE, 9 + lean, 8 + bob)
  stamp(grid, TAILS[pose.flutter % 2], 20 + lean, 10 + bob)
  paintArm(grid, 16 + lean, 21 + bob, 8 + lean + pose.leftArm * 2, 24 + bob)
}

export const DOAN_LIET = characterSprite(
  {
    s: '#e8a470',
    S: '#b4704a',
    k: '#2a100c',
    w: '#fff4e8',
    h: '#3c1c18',
    q: '#ff6a2c',
    Q: '#b83c1c',
    y: '#ffd060',
    o: '#f8eedc',
    O: '#c8ac84',
    d: '#7c3440',
    D: '#57222c',
    f: '#3a2422',
    F: '#261816',
  },
  { front: paintFront, back: paintBack, profile: paintProfile },
)
