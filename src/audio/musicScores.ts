export interface Score {
  readonly bpm: number;
  readonly rootHz: number;
  readonly scale: readonly number[];
  readonly melody: string;
  readonly bass: string;
  readonly drums: string;
}

const MINOR_PENTATONIC = [0, 3, 5, 7, 10] as const;

// Each character is one eighth note: a scale degree, "." rest, "x" drum.
export const ZONE4_SCORE: Score = {
  bpm: 94,
  rootHz: 261.63,
  scale: MINOR_PENTATONIC,
  melody: "0...2.3.5...4.3.2...3.2.1...0...",
  bass: "0.0.....0.0.....3.3.....2.2.....",
  drums: "x..x....x.......x..x....x...x.x.",
};
