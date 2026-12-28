import {
  COMBAT_DUCK_GAIN,
  INTERMISSION_GAIN,
  MUSIC_DUCK_GAIN,
  rampGain,
  scheduleDuck,
} from "./ducking.ts";
import { MAX_VOICES } from "./mixer.ts";
import { MusicPlayer } from "./musicPlayer.ts";
import { toAudioBuffer } from "./sampleBuffer.ts";
import { SFX_SPECS } from "./sfxSpecs.ts";
import { renderSfx } from "./sfxSynth.ts";
import { SFX_IDS, type AudioSettings, type SfxId } from "./types.ts";
import type { CreateOfflineContext } from "./v1/render.ts";
import { loadSamples, SAMPLES } from "./v1/samples.ts";

export interface AudioSources {
  readonly load: (url: string) => Promise<ArrayBuffer>;
  readonly createOfflineContext: CreateOfflineContext;
}

const SCENE_FADE_SECONDS = 0.4;
const LIMITER = {
  threshold: -3,
  knee: 0,
  ratio: 20,
  attack: 0.003,
  release: 0.25,
} as const;

export class AudioGraph {
  readonly music: MusicPlayer;
  private readonly mute: GainNode;
  private readonly master: GainNode;
  private readonly musicBus: GainNode;
  private readonly musicScene: GainNode;
  private readonly musicDuck: GainNode;
  private readonly sfxBus: GainNode;
  private readonly combatDuck: GainNode;
  private readonly buffers = new Map<SfxId, AudioBuffer>();
  private readonly samples = new Map<string, AudioBuffer>();
  private readonly voices = new Array<AudioBufferSourceNode | null>(
    MAX_VOICES,
  ).fill(null);
  private intermission = false;

  constructor(
    readonly context: AudioContext,
    sources: AudioSources,
  ) {
    this.mute = this.bus(this.limitedOutput());
    this.master = this.bus(this.mute);
    this.musicBus = this.bus(this.master);
    this.musicScene = this.bus(this.musicBus);
    this.musicDuck = this.bus(this.musicScene);
    this.sfxBus = this.bus(this.master);
    this.combatDuck = this.bus(this.sfxBus);
    this.music = new MusicPlayer(
      context,
      this.musicDuck,
      sources.createOfflineContext,
    );
    for (const id of SFX_IDS) {
      this.buffers.set(id, toAudioBuffer(context, renderSfx(id)));
    }
    void loadSamples(context, sources.load, this.samples);
  }

  applySettings(settings: AudioSettings): void {
    this.master.gain.value = settings.masterVolume;
    this.musicBus.gain.value = settings.musicVolume;
    this.sfxBus.gain.value = settings.sfxVolume;
    this.mute.gain.value = settings.muted ? 0 : 1;
  }

  setIntermission(active: boolean): void {
    if (active === this.intermission) return;
    this.intermission = active;
    rampGain(
      this.musicScene.gain,
      active ? INTERMISSION_GAIN : 1,
      this.context.currentTime,
      SCENE_FADE_SECONDS,
    );
  }

  durationMs(id: SfxId): number {
    const sample = this.sample(id);
    return sample
      ? sample.buffer.duration * 1000
      : SFX_SPECS[id].durationMs;
  }

  startVoice(slot: number, id: SfxId, rate: number): void {
    const { tier, ducks } = SFX_SPECS[id];
    const sample = this.sample(id);
    this.voices[slot]?.stop();
    const source = this.context.createBufferSource();
    source.buffer = sample ? sample.buffer : this.buffers.get(id)!;
    source.playbackRate.value = rate;
    const bus = tier === 3 ? this.combatDuck : this.sfxBus;
    if (sample) {
      const level = this.bus(bus);
      level.gain.value = sample.level;
      source.connect(level);
    } else {
      source.connect(bus);
    }
    source.start();
    this.voices[slot] = source;
    if (ducks) this.duck();
  }

  stop(): void {
    this.music.stop();
    for (const voice of this.voices) voice?.stop();
    this.voices.fill(null);
  }

  private sample(id: SfxId) {
    const sample = SAMPLES[id];
    const buffer = sample && this.samples.get(sample.file);
    return buffer ? { buffer, level: sample.level } : null;
  }

  private duck(): void {
    const now = this.context.currentTime;
    scheduleDuck(this.musicDuck.gain, MUSIC_DUCK_GAIN, now);
    scheduleDuck(this.combatDuck.gain, COMBAT_DUCK_GAIN, now);
  }

  private limitedOutput(): AudioNode {
    const { context } = this;
    if (typeof context.createDynamicsCompressor !== "function") {
      return context.destination;
    }
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = LIMITER.threshold;
    limiter.knee.value = LIMITER.knee;
    limiter.ratio.value = LIMITER.ratio;
    limiter.attack.value = LIMITER.attack;
    limiter.release.value = LIMITER.release;
    limiter.connect(context.destination);
    return limiter;
  }

  private bus(output: AudioNode): GainNode {
    const gain = this.context.createGain();
    gain.connect(output);
    return gain;
  }
}
