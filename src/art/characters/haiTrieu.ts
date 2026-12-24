import { put, stamp, type PixelGrid } from '../pixels'
import { LEGS_FRONT, LEGS_SIDE, SLEEVE_SIDE, line, stampSleeves } from './body'
import { characterSprite, type Hand, type Pose } from './rig'

const HEAD_FRONT = [
  '...qqqqqq...',
  '.qqqqqqqqqq.',
  'qqqwqqqqwqqq',
  'QQQQQQQQQQQQ',
  '.hssssssssh.',
  '.shhsssshhs.',
  '.skwsssswks.',
  '.ssssSSssss.',
  '..ShsssshS..',
  '..hhhkkhhh..',
  '...hhhhhh...',
]

const HEAD_BACK = [
  '...qqqqqq...',
  '.qqqqqqqqqq.',
  'qqqwqqqqwqqq',
  'QQQQQqqQQQQQ',
  '.hhhhhhhhhh.',
  '.hhhhhhhhhh.',
  '.shhhhhhhhs.',
  '..hhhhhhhh..',
  '..ssssssss..',
  '...SSSSSS...',
]

const HEAD_SIDE = [
  '...qqqqqq...',
  '..qqqqqqqq..',
  '.qqwqqqqwqq.',
  '.QQQQQQQQQQ.',
  '.sssshhhhhh.',
  '.hhsssshhhh.',
  '.kwsssSshhh.',
  'ssssssSsshh.',
  '.hhsssssh...',
  '.hkhhhhs....',
  '..hhhhh.....',
]

const VEST = [
  '..aassssaa..',
  '.aaassssaaA.',
  'saaasSSsaaAs',
  'saaassssaaAs',
  '.aaasSSsaaA.',
  '.aaassssaaA.',
  '.uuuuyyuuuU.',
  '.uuuuuuuuuU.',
]

const VEST_BACK = [
  '..aaaaaaaa..',
  '.aaaaaaaaaA.',
  'saaaaAAaaaAs',
  'saaaaAAaaaAs',
  '.aaaaAAaaaA.',
  '.aaaaAAaaaA.',
  '.uuuuuuuuuU.',
  '.uuuuuuuuuU.',
]

const VEST_SIDE = ['..aaas..', '.saaaaa.', '.saaaaaA', '.saaaaaA', '.saaaaaA', '.saaaaaA', '.uuuuuuU', '.uuuuuuU']

const PANTS = [
  '.dddddddddD.',
  '.dddddddddD.',
  '.ddddDDdddD.',
  '.dddd..dddD.',
  '.dddd..dddD.',
  '.cccc..cccC.',
  '..ss....ss..',
]

const PANTS_SIDE = ['.ddddddD..', '.ddddddD..', '.ddddddDD.', '.ddd.dddD.', '.ddd..ddD.', '.ccc..ccC.', '..ss...SS.']

const PRONGS = ['p..p..p', 'p..p..p', 'p..p..p', 'pP.p.Pp', '.ppppp.', '..PPP..']

function paintTrident(grid: PixelGrid, x: number, top: number): void {
  line(grid, x, top + 6, x, 36, 'P')
  stamp(grid, PRONGS, x - 3, top)
}

function paintNet(grid: PixelGrid, left: number, top: number, widths: readonly number[], sag: number): void {
  widths.forEach((width, y) => {
    for (let x = 0; x < width; x++) {
      if ((x + y) % 3 === 0 || (x - y + 30) % 3 === 0) put(grid, left + x + (y > 5 ? sag : 0), top + y, 'n')
    }
    put(grid, left + width + (y > 5 ? sag : 0), top + y, 'N')
  })
}

const NET_WIDTHS = [3, 4, 5, 6, 7, 7, 8, 8, 7, 7, 6, 4]

function paintHand(grid: PixelGrid, x: number, y: number): void {
  stamp(grid, ['sss', 'sSs'], x, y)
}

function paintFront(grid: PixelGrid, pose: Pose): void {
  const { bob } = pose
  stamp(grid, LEGS_FRONT[pose.front], 12, 34)
  stamp(grid, PANTS, 10 + pose.sway, 27)
  stamp(grid, VEST, 10, 19 + bob)
  stampSleeves(grid, 7, 22, 20 + bob, pose.leftArm, pose.rightArm)
  paintNet(grid, 19, 19 + bob, NET_WIDTHS, pose.flutter % 2)
  stamp(grid, HEAD_FRONT, 10, 8 + bob)
  stamp(grid, ['qq.', '.qq', '..q'], 21, 11 + bob + (pose.flutter % 2))
  paintTrident(grid, 6, 4 + bob + pose.leftArm)
  paintHand(grid, 5, 26 + bob + pose.leftArm)
}

function paintBack(grid: PixelGrid, pose: Pose): void {
  const { bob } = pose
  stamp(grid, LEGS_FRONT[pose.front], 12, 34)
  stamp(grid, PANTS, 10 + pose.sway, 27)
  stamp(grid, VEST_BACK, 10, 19 + bob)
  stampSleeves(grid, 7, 22, 20 + bob, pose.leftArm, pose.rightArm)
  paintNet(grid, 6, 20 + bob, NET_WIDTHS, pose.flutter % 2)
  stamp(grid, HEAD_BACK, 10, 8 + bob)
  stamp(grid, ['.qq', 'qq.', 'q..'], 15 + (pose.flutter % 2), 12 + bob)
  paintTrident(grid, 25, 4 + bob + pose.rightArm)
  paintHand(grid, 24, 26 + bob + pose.rightArm)
}

function paintProfile(grid: PixelGrid, pose: Pose, dashing: boolean, nearHand: Hand): void {
  const { bob } = pose
  const lean = dashing ? -3 : 0
  const tridentNear = nearHand === 'right'
  if (!tridentNear) paintTrident(grid, 11 + lean, 4 + bob)
  stamp(grid, LEGS_SIDE[pose.side], 10, 34)
  stamp(grid, PANTS_SIDE, 11 + Math.min(pose.sway, 0), 27)
  stamp(grid, VEST_SIDE, 12 + lean, 19 + bob)
  paintNet(grid, 18 + lean, 19 + bob, NET_WIDTHS, pose.flutter % 2)
  stamp(grid, HEAD_SIDE, 9 + lean, 8 + bob)
  stamp(grid, ['qqq.', '..qq'], 19 + lean, 11 + bob + (pose.flutter % 2))
  stamp(grid, SLEEVE_SIDE, 13 + lean + pose.leftArm, 21 + bob)
  if (tridentNear) {
    paintTrident(grid, 13 + lean + pose.leftArm, 4 + bob)
    paintHand(grid, 12 + lean + pose.leftArm, 26 + bob)
  }
}

export const HAI_TRIEU = characterSprite(
  {
    s: '#d99c6c',
    S: '#a86e48',
    k: '#24150f',
    w: '#eefcff',
    h: '#33302e',
    q: '#2fb4bc',
    Q: '#1d7c88',
    a: '#4a86c8',
    A: '#305c92',
    u: '#c9a05a',
    U: '#8e6e38',
    y: '#f2d27c',
    n: '#e2dcbc',
    N: '#9c956e',
    p: '#f0f8ff',
    P: '#8cb0c4',
    d: '#7688a0',
    D: '#546278',
    c: '#c8d4e0',
    C: '#94a0b0',
    f: '#b47c52',
    F: '#86583a',
  },
  { front: paintFront, back: paintBack, profile: paintProfile },
)
