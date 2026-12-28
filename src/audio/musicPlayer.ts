import { rampGain } from "./ducking.ts";
import { renderMusic } from "./musicSynth.ts";
import { toAudioBuffer } from "./sampleBuffer.ts";
import type { MusicTrackId } from "./types.ts";
import { renderV1Loop, type CreateOfflineContext } from "./v1/render.ts";
import type { V1TrackId } from "./v1/score.ts";

export const CROSSFADE_SECONDS = 1.2;

const V1_SONGS: Readonly<
  Record<Exclude<MusicTrackId, "zone4">, V1TrackId>
> = {
  menu: "menu",
  zone1: "trucLam",
  zone2: "coTran",
  zone3: "tuyetSon",
  boss: "boss",
};

interface LoopBuffers {
  readonly base: AudioBuffer;
  readonly climax: AudioBuffer | null;
}

interface Deck {
  readonly gain: GainNode;
  readonly climaxGain: GainNode;
  readonly sources: AudioBufferSourceNode[];
}

export class MusicPlayer {
  private readonly loops = new Map<MusicTrackId, LoopBuffers>();
  private readonly builds = new Map<MusicTrackId, Promise<void>>();
  private deck: Deck | null = null;
  private track: MusicTrackId | null = null;
  private wanted: MusicTrackId | null = null;
  private climax = false;

  constructor(
    private readonly context: AudioContext,
    private readonly output: AudioNode,
    private readonly createOfflineContext: CreateOfflineContext,
  ) {}

  play(track: MusicTrackId, climax: boolean): void {
    if (climax !== this.climax && this.deck) {
      rampGain(
        this.deck.climaxGain.gain,
        climax ? 1 : 0,
        this.context.currentTime,
        CROSSFADE_SECONDS,
      );
    }
    this.climax = climax;
    this.wanted = track;
    if (track === this.track) return;
    const loop = this.loops.get(track);
    if (loop) this.crossfade(track, loop);
    else void this.preload(track);
  }

  stop(): void {
    for (const source of this.deck?.sources ?? []) source.stop();
    this.deck = null;
    this.track = null;
    this.wanted = null;
  }

  preload(track: MusicTrackId): Promise<void> {
    let build = this.builds.get(track);
    if (!build) {
      build = this.render(track).then(
        (loop) => {
          this.loops.set(track, loop);
          if (this.wanted === track) this.crossfade(track, loop);
        },
        (error) => console.warn(`music ${track} failed to render`, error),
      );
      this.builds.set(track, build);
    }
    return build;
  }

  private crossfade(track: MusicTrackId, loop: LoopBuffers): void {
    const now = this.context.currentTime;
    const previous = this.deck;
    if (previous) {
      rampGain(previous.gain.gain, 0, now, CROSSFADE_SECONDS);
      for (const source of previous.sources) {
        source.stop(now + CROSSFADE_SECONDS);
      }
    }
    this.deck = this.startDeck(loop, this.climax);
    this.track = track;
  }

  private startDeck(loop: LoopBuffers, climax: boolean): Deck {
    const gain = this.context.createGain();
    const climaxGain = this.context.createGain();
    const now = this.context.currentTime;
    gain.gain.value = 0;
    climaxGain.gain.value = climax ? 1 : 0;
    gain.connect(this.output);
    climaxGain.connect(gain);
    rampGain(gain.gain, 1, now, CROSSFADE_SECONDS);
    const sources = [this.startLoop(loop.base, gain)];
    if (loop.climax) sources.push(this.startLoop(loop.climax, climaxGain));
    return { gain, climaxGain, sources };
  }

  private startLoop(
    buffer: AudioBuffer,
    output: AudioNode,
  ): AudioBufferSourceNode {
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(output);
    source.start();
    return source;
  }

  private async render(track: MusicTrackId): Promise<LoopBuffers> {
    const { base, climax } =
      track === "zone4"
        ? { base: renderMusic(), climax: null }
        : await renderV1Loop(V1_SONGS[track], this.createOfflineContext);
    return {
      base: toAudioBuffer(this.context, base),
      climax: climax && toAudioBuffer(this.context, climax),
    };
  }
}
