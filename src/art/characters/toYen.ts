import { mirrored, stamp, type PixelGrid } from '../pixels'
import { LEGS_FRONT, LEGS_SIDE, SLEEVE_SIDE, line, stampSleeves } from './body'
import { characterSprite, type Pose } from './rig'

const HAT = [
  '.........OO.........',
  '.......OOOOoo.......',
  '.....OOOOOOoooo.....',
  '...OOOOOOOoooooooo..',
  '.OOOOOOOOooooooooob.',
  'bbbbbbbbbbbbbbbbbbbb',
]

const FACE = ['hhsssssshh', 'hskwsswksh', 'h.ssssss.h', 'h..sSSs..h', 'h...SS...h']
const NAPE = ['hhhhhhhhhh', 'hhHHhhhhhh', '.hhhhhhhh.', '..hhhhhh..', '...hhhh...']
const FACE_SIDE = ['.sssshhhhh', '.kwssshhhh', 'sssssShhh.', '.sSSsshh..', '..SSS.hh..']

const TORSO_FRONT = [
  '..cc..cc..',
  '.aaccccaa.',
  'aaaaccaaaA',
  'aaaaccaaaA',
  'aaaaccaaaA',
  'aaaaccaaaA',
  '.aaaccaaA.',
  '.qqqqqqqQ.',
]

const TORSO_BACK = [
  '..cccccc..',
  '.aaaaaaaa.',
  'aaaaaaaaaA',
  'aaaaaaaaaA',
  'aaaaaaaaaA',
  'aaaaaaaaaA',
  '.aaaaaaaA.',
  '.qqqqqqqQ.',
]

const TORSO_SIDE = ['..ccc...', '.caaaaa.', '.caaaaaA', '.caaaaaA', '.aaaaaaA', '.aaaaaaA', '.aaaaaaA', '.qqqqqqQ']

const SKIRT = [
  '..aaaaaaaa..',
  '.aaaaccaaaA.',
  '.aaaaccaaaA.',
  '.aaac..caaA.',
  '.cccc..cccC.',
  '..dd....dd..',
  '..dd....dd..',
]

const SKIRT_SIDE = [
  '..aaaaaa....',
  '..aaaaaaA...',
  '.aaaaaaaA...',
  '.aaaaaaaAA..',
  '.ccccccccC..',
  '....ddDD....',
  '....dd.DD...',
]

const SATCHEL = ['.uuuu.', 'uuuuuu', 'UUUUUU', 'uuyyuu', 'uuuuuu', '.UUUU.']

const PENNANTS = [
  ['gggg.....', 'ggggggg..', 'gggwwgggg', 'GGGGGGG..', 'GGGG.....'],
  ['ggg......', 'gggggg...', 'gggwwgggg', 'GGGGGGGG.', 'GGGGG....'],
  ['gggg.....', 'gggggggg.', 'gggwwgg..', 'GGGGGGG..', 'GGGG.....'],
  ['ggggg....', 'gggggg...', 'gggwwggg.', 'GGGGGGGGG', 'GGG......'],
]

function paintFlag(grid: PixelGrid, poleX: number, top: number, flutter: number, direction: 1 | -1): void {
  line(grid, poleX, top, poleX, top + 18, 'p')
  const pennant = PENNANTS[flutter]
  if (direction === 1) stamp(grid, pennant, poleX + 1, top + 1)
  else stamp(grid, mirrored(pennant), poleX - pennant[0].length, top + 1)
}

function paintFront(grid: PixelGrid, pose: Pose): void {
  const { bob } = pose
  paintFlag(grid, 21, 2 + bob, pose.flutter, 1)
  stamp(grid, LEGS_FRONT[pose.front], 12, 34)
  stamp(grid, SKIRT, 10 + pose.sway, 27)
  stamp(grid, TORSO_FRONT, 11, 19 + bob)
  stampSleeves(grid, 8, 21, 20 + bob, pose.leftArm, pose.rightArm)
  line(grid, 20, 19 + bob, 12, 27 + bob, 'u')
  stamp(grid, SATCHEL, 8, 26 + bob)
  stamp(grid, FACE, 11, 14 + bob)
  stamp(grid, HAT, 6, 8 + bob)
}

function paintBack(grid: PixelGrid, pose: Pose): void {
  const { bob } = pose
  stamp(grid, LEGS_FRONT[pose.front], 12, 34)
  stamp(grid, SKIRT, 10 + pose.sway, 27)
  stamp(grid, TORSO_BACK, 11, 19 + bob)
  stampSleeves(grid, 8, 21, 20 + bob, pose.leftArm, pose.rightArm)
  line(grid, 11, 19 + bob, 19, 27 + bob, 'u')
  stamp(grid, SATCHEL, 18, 26 + bob)
  stamp(grid, NAPE, 11, 14 + bob)
  stamp(grid, HAT, 6, 8 + bob)
  paintFlag(grid, 10, 2 + bob, pose.flutter, -1)
}

function paintProfile(grid: PixelGrid, pose: Pose, dashing: boolean): void {
  const { bob } = pose
  const lean = dashing ? -3 : 0
  paintFlag(grid, 20 + lean, 2 + bob, pose.flutter, 1)
  stamp(grid, LEGS_SIDE[pose.side], 10, 34)
  stamp(grid, SKIRT_SIDE, 11 + Math.min(pose.sway, 0), 27)
  stamp(grid, TORSO_SIDE, 12 + lean, 19 + bob)
  stamp(grid, SATCHEL, 16 + lean, 25 + bob)
  stamp(grid, SLEEVE_SIDE, 13 + lean + pose.leftArm, 21 + bob)
  stamp(grid, FACE_SIDE, 10 + lean, 14 + bob)
  stamp(grid, HAT, 5 + lean, 8 + bob)
}

export const TO_YEN = characterSprite(
  {
    s: '#f5cba0',
    S: '#c99068',
    k: '#2a1a1e',
    w: '#fffdf4',
    h: '#3a2620',
    H: '#654438',
    O: '#f2dc92',
    o: '#cfae62',
    b: '#96763a',
    a: '#4fa896',
    A: '#327466',
    c: '#f4ead0',
    C: '#c2b592',
    q: '#e8a23c',
    Q: '#a86c24',
    u: '#8a5634',
    U: '#603a22',
    y: '#f0c858',
    g: '#e8483a',
    G: '#a82c2a',
    p: '#dcc08a',
    d: '#4b5874',
    D: '#353f56',
    f: '#3c2a22',
    F: '#291c17',
  },
  { front: paintFront, back: paintBack, profile: paintProfile },
)
