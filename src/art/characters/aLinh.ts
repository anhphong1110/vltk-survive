import { mirrored, stamp, type PixelGrid } from '../pixels'
import { LEGS_FRONT, LEGS_SIDE, SLEEVE_SIDE, stampSleeves } from './body'
import { characterSprite, type Hand, type Pose } from './rig'

const EAR = ['a.....', 'aa....', 'aqa...', 'aqqa..', 'aqqaa.', 'aaaaaa']

const HOOD_FRONT = [
  '...aaaaaaaa...',
  '.aaaaaaaaaaaa.',
  'aaaaaaAAaaaaaA',
  'aaaccccccccaaA',
  'aacsssssssscaA',
  'aacskwsswkscaA',
  'aacrsssssrsccA',
  'aAcsssSSssscAA',
  '.AAccsssscccA.',
  '..AAccccccAA..',
]

const HOOD_BACK = [
  '...aaaaaaaa...',
  '.aaaaaaaaaaaa.',
  'aaaaaaAAaaaaaA',
  'aaaaaaAAaaaaaA',
  'aaaAaaaaaaAaaA',
  'aaaaaaAAaaaaaA',
  'aaaaaaaaaaaaaA',
  'aAaaaaaaaaaaAA',
  '.AAaaaaaaaaAA.',
  '..cccccccccc..',
]

const HOOD_SIDE = [
  '...aaaaaaa..',
  '..aaaaaaaaa.',
  '.aaaaaaaaaaA',
  '.cccaaaaaaaA',
  'ssscaaaaAAaA',
  'kwscaaaaaaaA',
  'rsscaaaaaaAA',
  'sSscaaaaaAA.',
  '.ccccaaAAA..',
  '..cccccc....',
]

const BODY = [
  '..cccccc..',
  '.uuccccuu.',
  'uuuuccuuuU',
  'uuuuuuuuuU',
  'qqqqqqqqqQ',
  '.uuuuuuuU.',
  'uuuuuuuuuU',
  'uuuuuuuuuU',
  'uuuuuuuuuU',
  'cacacacacA',
  '.dd....dd.',
  '.dd....dd.',
]

const BODY_SIDE = [
  '.ccccc..',
  '.uuuuuu.',
  '.cuuuuuU',
  '.cuuuuuU',
  '.qqqqqqQ',
  '.uuuuuuU',
  'uuuuuuuU',
  'uuuuuuuU',
  'uuuuuuuU',
  'cacacacA',
  '..ddDD..',
  '..dd.DD.',
]

const TAIL = [
  '....ccc.',
  '...ccccc',
  '...aaaaa',
  '....aaaa',
  '...aaaaA',
  '..aaaaA.',
  '.aaaAA..',
  'aaAA....',
  'aA......',
]

const HORN = [
  'ooooooo',
  'OooooOO',
  '.ooooO.',
  '..ooO..',
  '..zzz..',
  '..ooO..',
  '...ooO.',
  '....ooO',
]

function paintEars(grid: PixelGrid, left: number, top: number, twitch: number): void {
  stamp(grid, EAR, left, top + twitch)
  stamp(grid, mirrored(EAR), left + 10, top)
}

function paintFront(grid: PixelGrid, pose: Pose): void {
  const { bob } = pose
  stamp(grid, TAIL, 20 + (pose.flutter % 2), 24 + bob)
  stamp(grid, LEGS_FRONT[pose.front], 12, 34)
  stamp(grid, BODY.slice(0, 5), 11, 22 + bob)
  stamp(grid, BODY.slice(5), 11 + pose.sway, 27)
  stampSleeves(grid, 8, 21, 22 + bob, pose.leftArm, pose.rightArm)
  paintEars(grid, 8, 8 + bob, pose.flutter % 2)
  stamp(grid, HOOD_FRONT, 9, 12 + bob)
  stamp(grid, HORN, 2, 18 + bob + pose.leftArm)
  stamp(grid, ['ss', 'sS'], 7, 25 + bob + pose.leftArm)
}

function paintBack(grid: PixelGrid, pose: Pose): void {
  const { bob } = pose
  stamp(grid, HORN.map((row) => [...row].reverse().join('')), 23, 18 + bob + pose.rightArm)
  stamp(grid, LEGS_FRONT[pose.front], 12, 34)
  stamp(grid, BODY.slice(0, 5), 11, 22 + bob)
  stamp(grid, BODY.slice(5), 11 + pose.sway, 27)
  stampSleeves(grid, 8, 21, 22 + bob, pose.leftArm, pose.rightArm)
  paintEars(grid, 8, 8 + bob, pose.flutter % 2)
  stamp(grid, HOOD_BACK, 9, 12 + bob)
  stamp(grid, TAIL, 13 + (pose.flutter % 2), 24 + bob)
}

function paintProfile(grid: PixelGrid, pose: Pose, dashing: boolean, nearHand: Hand): void {
  const { bob } = pose
  const lean = dashing ? -3 : 0
  const hornNear = nearHand === 'right'
  if (!hornNear) stamp(grid, HORN, 5 + lean, 19 + bob)
  stamp(grid, TAIL, 18 + lean, 23 + bob + (pose.flutter % 2))
  stamp(grid, LEGS_SIDE[pose.side], 10, 34)
  stamp(grid, BODY_SIDE.slice(0, 5), 12 + lean, 22 + bob)
  stamp(grid, BODY_SIDE.slice(5), 12 + Math.min(pose.sway, 0), 27)
  stamp(grid, mirrored(EAR), 16 + lean, 8 + bob)
  stamp(grid, EAR, 11 + lean, 8 + bob + (pose.flutter % 2))
  stamp(grid, HOOD_SIDE, 10 + lean, 12 + bob)
  stamp(grid, SLEEVE_SIDE, 13 + lean + pose.leftArm, 23 + bob)
  if (hornNear) {
    stamp(grid, HORN, 8 + lean + pose.leftArm, 20 + bob)
    stamp(grid, ['ss', 'sS'], 13 + lean + pose.leftArm, 27 + bob)
  }
}

export const A_LINH = characterSprite(
  {
    s: '#f8d0a8',
    S: '#cf9670',
    k: '#3a1c14',
    w: '#ffffff',
    r: '#f08878',
    a: '#f0a848',
    A: '#b8742a',
    q: '#8a3c34',
    Q: '#602824',
    c: '#fff2d6',
    C: '#d0b890',
    u: '#8a5a9e',
    U: '#623c74',
    o: '#f7f0d8',
    O: '#c6b488',
    z: '#d8503c',
    d: '#6a4a38',
    D: '#4a3226',
    f: '#4c3024',
    F: '#332018',
  },
  { front: paintFront, back: paintBack, profile: paintProfile },
)
