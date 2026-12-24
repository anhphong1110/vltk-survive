import { stamp, type PixelGrid } from '../pixels'
import { LEGS_FRONT, LEGS_SIDE, SLEEVE_SIDE, stampSleeves } from './body'
import { characterSprite, type Hand, type Pose } from './rig'

const HEAD_FRONT = [
  '...ssssss...',
  '..ssssssSs..',
  '.sssssssssS.',
  'qqqqqqqqqqqq',
  '.ssssssssss.',
  'sshhsssshhss',
  'sskwsssswkss',
  '.hsssSSsssh.',
  '.hhhhhhhhhh.',
  '.hhhsSSshhh.',
  '..hhhhhhhh..',
  '...hhhhhh...',
]

const HEAD_BACK = [
  '...ssssss...',
  '..ssssssSs..',
  '.sssssssssS.',
  'qqqqqqqqqqqq',
  '.hsssqqsssh.',
  'shhhhhhhhhhs',
  'shhhhhhhhhhs',
  '.hhhhhhhhhh.',
  '..ssssssss..',
  '...SSSSSS...',
]

const HEAD_SIDE = [
  '....ssssss..',
  '..ssssssssS.',
  '.ssssssssssS',
  '.qqqqqqqqqqq',
  '.sssssssssh.',
  'shhssssshhh.',
  '.kwssssSshh.',
  'sssssssSshh.',
  '.hhhhsssss..',
  '.hhhhhhsss..',
  '..hhhhhh....',
  '...hhhh.....',
]

const TORSO_FRONT = [
  '...aaaaaaaaaa...',
  '.aaaauaaaauaaaA.',
  'aaaaauaaaauaaaAA',
  'aaaauuuuuuuuaaAA',
  'aaaauuuuuuuuaaAA',
  'aaaauuuUUuuuaaAA',
  '.aauuuuuuuuuuAA.',
  '.cccccyyyyccCCC.',
]

const TORSO_BACK = [
  '...aaaaaaaaaa...',
  '.aaaaUaaaaUaaaA.',
  'aaaaaaUaaUaaaaAA',
  'aaaaaaaUUaaaaaAA',
  'aaaaaaUaaUaaaaAA',
  'aaaaaUaaaaUaaaAA',
  '.aaaaaaaaaaaaAA.',
  '.ccccccccccccCC.',
]

const TORSO_SIDE = [
  '..aaaaaaa...',
  '.uaaaaaaaaA.',
  'uuaaaaaaaaAA',
  'uuuaaaaaaaAA',
  'uuuaaaaaaaAA',
  'uuuuaaaaaaAA',
  'uuuuaaaaaaAA',
  'ycccccccccCC',
]

const APRON = [
  'uuuuuuuuuuuu',
  'uuuuuuuuuuuU',
  'uuuUuuuuUuuU',
  'uuuUuuuuUuuU',
  'uuuUuuuuUuuU',
  'uuuuuuuuuuUU',
  'UUUUUUUUUUUU',
]

const APRON_BACK = [
  'ddddddddddDD',
  'udddddddddDu',
  'udddddddddDu',
  'udddddddddDu',
  'uddddDDddDDu',
  'udddD..DddDu',
  'uddd....ddDu',
]

const APRON_SIDE = [
  'uuuudddddD',
  'uuuudddddD',
  'uuuuddddDD',
  'uuuUddddDD',
  'uuuUddddDD',
  'uuuUdddDDD',
  'UUUUddDDD.',
]

const BELL = [
  '....mmm....',
  '...m...m...',
  '...mmmmm...',
  '..nnmmmMM..',
  '.nnmmmmmMM.',
  '.nmmmmmmmM.',
  '.nmmmmmmmM.',
  '.MMMMMMMMM.',
  '.nmmzmzmmM.',
  '.nmmmzmmmM.',
  'nnmmzmzmmMM',
  'nmmmmmmmmmM',
  'MzMzMzMzMzM',
  'mmmmmmmmmmM',
  '.MM.....MM.',
]

function paintFront(grid: PixelGrid, pose: Pose, dashing: boolean): void {
  const { bob } = pose
  stamp(grid, LEGS_FRONT[pose.front], 12, 34)
  stamp(grid, APRON, 10 + pose.sway, 27)
  stamp(grid, TORSO_FRONT, 8, 19 + bob)
  stampSleeves(grid, 5, 24, 20 + bob, pose.leftArm, pose.rightArm)
  stamp(grid, HEAD_FRONT, 10, 8 + bob)
  stamp(grid, ['q.', 'qq', '.q'], 8, 12 + bob + (pose.flutter % 2))
  stamp(grid, BELL, dashing ? 18 : 20, 19 + bob + Math.min(pose.rightArm, 0))
}

function paintBack(grid: PixelGrid, pose: Pose): void {
  const { bob } = pose
  stamp(grid, BELL, 1, 19 + bob + Math.min(pose.leftArm, 0))
  stamp(grid, LEGS_FRONT[pose.front], 12, 34)
  stamp(grid, APRON_BACK, 10 + pose.sway, 27)
  stamp(grid, TORSO_BACK, 8, 19 + bob)
  stampSleeves(grid, 5, 24, 20 + bob, pose.leftArm, pose.rightArm)
  stamp(grid, HEAD_BACK, 10, 8 + bob)
  stamp(grid, ['.qq', 'qq.', 'q..'], 15 + (pose.flutter % 2), 17 + bob)
}

function paintProfile(grid: PixelGrid, pose: Pose, dashing: boolean, nearHand: Hand): void {
  const { bob } = pose
  const lean = dashing ? -3 : 0
  const bellNear = nearHand === 'left'
  if (!bellNear) stamp(grid, BELL, 4 + lean, 18 + bob)
  stamp(grid, LEGS_SIDE[pose.side], 10, 34)
  stamp(grid, APRON_SIDE, 11 + Math.min(pose.sway, 0), 27)
  stamp(grid, TORSO_SIDE, 10 + lean, 19 + bob)
  stamp(grid, HEAD_SIDE, 9 + lean, 8 + bob)
  stamp(grid, ['qqq.', '..qq'], 20 + lean, 11 + bob + (pose.flutter % 2))
  stamp(grid, SLEEVE_SIDE, 14 + lean + pose.leftArm, 21 + bob)
  if (bellNear) stamp(grid, BELL, 7 + lean + pose.leftArm, 19 + bob)
}

export const LUC_TRAN_NHAC = characterSprite(
  {
    s: '#e2a878',
    S: '#b07650',
    k: '#22140f',
    w: '#fdfaf2',
    h: '#4a3a34',
    q: '#d9442e',
    a: '#d8c49a',
    A: '#a68e66',
    u: '#9a5f38',
    U: '#683c24',
    c: '#e8d6a8',
    C: '#b59c70',
    y: '#f0b648',
    d: '#5c5a66',
    D: '#43414c',
    f: '#3a2c26',
    F: '#281d19',
    m: '#7fa893',
    n: '#c9ecd2',
    M: '#4c6e5f',
    z: '#e6c15c',
  },
  { front: paintFront, back: paintBack, profile: paintProfile },
)
