import { afterEach, describe, expect, test, vi } from 'vitest'
import { createAudio, type AudioHost } from '../../src/audio/engine'

class FakeParam {
  value = 1
  setValueAtTime = (value: number) => (this.value = value)
  linearRampToValueAtTime = () => {}
  exponentialRampToValueAtTime = () => {}
}

class FakeNode {
  gain = new FakeParam()
  frequency = new FakeParam()
  threshold = new FakeParam()
  knee = new FakeParam()
  ratio = new FakeParam()
  attack = new FakeParam()
  release = new FakeParam()
  buffer: unknown = null
  type = ''
  onended = null
  outputs: unknown[] = []
  connect = <T>(next: T) => {
    this.outputs.push(next)
    return next
  }
  disconnect = () => {}
  start = vi.fn()
  stop = () => {}
}

class FakeContext {
  state = 'suspended'
  currentTime = 0
  sampleRate = 44100
  destination = new FakeNode()
  gains: FakeNode[] = []
  sources: FakeNode[] = []
  oscillators: FakeNode[] = []
  compressors: FakeNode[] = []
  resume = async () => void (this.state = 'running')
  suspend = async () => void (this.state = 'suspended')
  createGain = () => this.keep(this.gains)
  createBufferSource = () => this.keep(this.sources)
  createOscillator = () => this.keep(this.oscillators)
  createDynamicsCompressor = () => this.keep(this.compressors)
  createBiquadFilter = () => new FakeNode()
  decodeAudioData = async () => ({ duration: 0.2 })
  createBuffer = (_channels: number, length: number, sampleRate: number) => {
    const data = new Float32Array(length)
    return { duration: length / sampleRate, data, copyToChannel: (from: Float32Array) => data.set(from) }
  }

  private keep(list: FakeNode[]) {
    const node = new FakeNode()
    list.push(node)
    return node
  }
}

function hosted(overrides: Partial<AudioHost> = {}) {
  const context = new FakeContext()
  const page = Object.assign(new EventTarget(), { hidden: false })
  const window = new EventTarget()
  const audio = createAudio()
  const load = vi.fn(async (_url: string) => new ArrayBuffer(1))
  audio.install({ window, document: page, createContext: () => context as unknown as AudioContext, load, ...overrides })
  const press = async () => {
    window.dispatchEvent(new Event('pointerdown'))
    await vi.advanceTimersByTimeAsync(100)
  }
  const setHidden = (hidden: boolean) => {
    page.hidden = hidden
    page.dispatchEvent(new Event('visibilitychange'))
  }
  return { audio, context, load, press, setHidden }
}

describe('âm thanh', () => {
  afterEach(() => vi.useRealTimers())

  test('chưa bấm lần nào thì không tạo AudioContext, bấm rồi mới phát', async () => {
    vi.useFakeTimers()
    const createContext = vi.fn()
    const silent = hosted({ createContext })
    silent.audio.playTrack('menu')
    expect(createContext).not.toHaveBeenCalled()

    const { audio, context, press, load } = hosted()
    audio.playTrack('menu')
    await press()
    audio.play('hit')

    expect(context.oscillators.length).toBeGreaterThan(0)
    expect(context.sources).toHaveLength(1)
    expect(load).toHaveBeenCalledWith(`${import.meta.env.BASE_URL}assets/sfx/hit.mp3`)
  })

  test('tạm dừng hoặc ẩn tab thì im, không dồn tiếng để phát bù', async () => {
    vi.useFakeTimers()
    const { audio, context, press, setHidden } = hosted()
    await press()

    audio.hold(true)
    audio.play('hit')
    await press()
    expect(context.state).toBe('suspended')

    audio.hold(false)
    setHidden(true)
    audio.play('crit')
    expect(context.state).toBe('suspended')

    setHidden(false)
    expect(context.state).toBe('running')
    expect(context.sources).toHaveLength(0)
  })

  test('cùng một bài thì không phát lại từ đầu', async () => {
    vi.useFakeTimers()
    const { audio, context, press } = hosted()
    audio.playTrack('menu')
    await press()
    const before = context.gains.length + context.oscillators.length

    audio.playTrack('menu')

    expect(context.gains.length + context.oscillators.length).toBe(before)
  })

  test('âm lượng đổi ngay, 0 là im', async () => {
    vi.useFakeTimers()
    const { audio, context, press } = hosted()
    await press()

    audio.setVolume({ music: 0, sfx: 0.5 })

    const [music, sfx] = context.gains
    expect(music.gain.value).toBe(0)
    expect(sfx.gain.value).toBe(0.5)
  })

  test.each<[string, Partial<AudioHost>]>([
    ['không có Web Audio', { createContext: () => null }],
    ['Web Audio bị chặn', { createContext: () => { throw new Error('blocked') } }],
    ['không tải được file', { load: async () => { throw new Error('404') } }],
  ])('%s thì vẫn chơi, không báo lỗi', async (_name, overrides) => {
    vi.useFakeTimers()
    const { audio, press } = hosted(overrides)

    audio.playTrack('boss')
    await press()

    expect(() => {
      audio.play('hit')
      audio.hold(true)
      audio.setVolume({ music: 1, sfx: 1 })
    }).not.toThrow()
  })

  test('nhạc và tiếng động cùng đi qua bộ nén để trận đông không bị vỡ tiếng', async () => {
    vi.useFakeTimers()
    const { context, press } = hosted()
    await press()

    const [compressor] = context.compressors
    const [music, sfx] = context.gains
    expect(music.outputs).toEqual([compressor])
    expect(sfx.outputs).toEqual([compressor])
    expect(compressor.outputs).toEqual([context.destination])
    expect(compressor.threshold.value).toBe(-8)
    expect(compressor.ratio.value).toBe(20)
  })

  test('tiếng quái sinh con được tạo bằng mã, không cần tải file', async () => {
    vi.useFakeTimers()
    const { audio, context, press } = hosted({ load: async () => { throw new Error('404') } })
    await press()

    audio.play('birth')

    const { data } = context.sources[0].buffer as { data: Float32Array }
    const peak = Math.max(...data.map(Math.abs))
    expect(peak).toBeGreaterThan(0.3)
    expect(peak).toBeLessThanOrEqual(1)
    expect(data.length / context.sampleRate).toBeLessThan(0.4)
  })

  test('chưa gắn vào trình duyệt thì mọi lệnh không làm gì', () => {
    const audio = createAudio()

    expect(() => {
      audio.playTrack('menu')
      audio.play('click')
      audio.hold(false)
    }).not.toThrow()
  })
})
