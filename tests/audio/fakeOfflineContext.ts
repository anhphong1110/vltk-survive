import { FakeGain, FakeNode, FakeParam } from "./fakeAudioContext.ts";

export class FakeFrequency extends FakeParam {
  exponentialRampToValueAtTime(value: number, time: number): void {
    this.events.push(["exponential", value, time]);
  }
}

export class FakeEnvelope extends FakeGain {
  override readonly gain = new FakeFrequency();
}

export class FakeOscillator extends FakeNode {
  type = "sine";
  readonly frequency = new FakeFrequency(440);
  startedAt = 0;
  stoppedAt = 0;

  start(at: number): void {
    this.startedAt = at;
  }

  stop(at: number): void {
    this.stoppedAt = at;
  }
}

export class FakeOfflineContext {
  readonly destination = new FakeNode();
  readonly oscillators: FakeOscillator[] = [];

  constructor(
    readonly length: number,
    readonly sampleRate: number,
  ) {}

  createOscillator(): FakeOscillator {
    const oscillator = new FakeOscillator();
    this.oscillators.push(oscillator);
    return oscillator;
  }

  createGain(): FakeEnvelope {
    return new FakeEnvelope();
  }

  async startRendering() {
    const data = new Float32Array(this.length);
    for (const { startedAt, stoppedAt } of this.oscillators) {
      const from = Math.round(startedAt * this.sampleRate);
      const to = Math.min(
        this.length,
        Math.round(stoppedAt * this.sampleRate),
      );
      for (let index = from; index < to; index += 1) data[index]! += 0.1;
    }
    return { length: this.length, getChannelData: () => data };
  }
}

export function fakeOfflineContexts() {
  const rendered: FakeOfflineContext[] = [];
  return {
    rendered,
    create: (length: number, sampleRate: number) => {
      const context = new FakeOfflineContext(length, sampleRate);
      rendered.push(context);
      return context as unknown as OfflineAudioContext;
    },
  };
}
