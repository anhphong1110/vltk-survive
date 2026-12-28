import { ZONE4_SCORE, type Score } from "./musicScores.ts";
import { addDrone, addTone, SAMPLE_RATE, softClip } from "./synth/tone.ts";

function pitch(score: Score, symbol: string): number {
  const degree = Number.parseInt(symbol, 36);
  const octave = Math.floor(degree / score.scale.length);
  const semitones = score.scale[degree % score.scale.length]! + octave * 12;
  return score.rootHz * 2 ** (semitones / 12);
}

function addFlute(target: Float32Array, freq: number, at: number): void {
  addTone(target, {
    wave: "sine",
    freq,
    at,
    vibrato: 0.008,
    length: 1.3,
    gain: 0.16,
    attack: 0.09,
    decay: 1,
  });
}

function addPattern(
  pattern: string,
  step: number,
  play: (symbol: string, at: number) => void,
): void {
  [...pattern].forEach((symbol, index) => {
    if (symbol !== ".") play(symbol, index * step);
  });
}

function renderScore(score: Score): Float32Array {
  const step = 30 / score.bpm;
  const samples = new Float32Array(
    Math.round(score.melody.length * step * SAMPLE_RATE),
  );
  addPattern(score.melody, step, (symbol, at) =>
    addFlute(samples, pitch(score, symbol), at),
  );
  addPattern(score.bass, step, (symbol, at) =>
    addTone(samples, {
      wave: "sine",
      freq: pitch(score, symbol) / 4,
      at,
      length: 0.7,
      gain: 0.22,
      attack: 0.02,
    }),
  );
  addPattern(score.drums, step, (_, at) => {
    addTone(samples, {
      wave: "sine",
      freq: 110,
      endFreq: 45,
      at,
      length: 0.22,
      gain: 0.32,
    });
    addTone(samples, {
      wave: "noise",
      freq: 1,
      at,
      length: 0.06,
      gain: 0.08,
      smooth: 0.6,
    });
  });
  return samples;
}

export function renderMusic(): Float32Array<ArrayBuffer> {
  const { rootHz } = ZONE4_SCORE;
  const base = renderScore(ZONE4_SCORE);
  addDrone(base, rootHz / 4, 0.09, 1);
  addDrone(base, (rootHz / 4) * 1.5, 0.05, 2);
  return softClip(base);
}
