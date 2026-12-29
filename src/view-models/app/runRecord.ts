import type {
  CodexSave,
  RunHistoryEntry,
  SetMarks,
} from "../../contracts/storage.ts";
import { GEAR_SET_SPECS } from "../../data/gear/sets.ts";
import { learnedSkills } from "../../rules/skillTree.ts";
import type { Run } from "../../sim/run.ts";

function merged<T>(known: readonly T[], found: readonly T[]): T[] {
  return [...new Set([...known, ...found])];
}

export const NO_SET_MARKS: SetMarks = { foundPieces: [], firstWornBy: {} };

export function markSets(marks: SetMarks = NO_SET_MARKS, run: Run): SetMarks {
  const { gear, equipped } = run.inventory;
  const worn = new Set<number | null>(Object.values(equipped));
  const owned = new Set(gear.map((item) => item.defId));
  const wearing = new Set(
    gear.filter((item) => worn.has(item.instanceId)).map((item) => item.defId),
  );
  const firstWornBy = { ...marks.firstWornBy };
  for (const { id, pieces } of GEAR_SET_SPECS) {
    if (pieces.every((piece) => wearing.has(piece))) {
      firstWornBy[id] ??= run.hero.sectId;
    }
  }
  const setPieces = GEAR_SET_SPECS.flatMap((set) => set.pieces);
  return {
    foundPieces: merged(
      marks.foundPieces,
      setPieces.filter((piece) => owned.has(piece)),
    ),
    firstWornBy,
  };
}

export function mergeCodex(codex: CodexSave, run: Run): CodexSave {
  const { encounteredHostiles = [] } = run.state();
  const killer = run.defeatedBy === null ? [] : [run.defeatedBy];
  const learned = learnedSkills(run.hero).map((skill) => skill.skillId);
  return {
    ...codex,
    hostiles: merged(codex.hostiles, [...encounteredHostiles, ...killer]),
    gear: merged(
      codex.gear,
      run.inventory.gear.map((item) => item.defId),
    ),
    skills: merged(codex.skills, learned),
    events: merged(codex.events, run.journey.seenEvents),
  };
}

export function historyEntry(run: Run, finishedAtMs: number): RunHistoryEntry {
  const { gear, equipped, slotEnhance } = run.inventory;
  const { activeSkills, buffSkills } = run.hero;
  return {
    finishedAtMs,
    seed: run.seed,
    sectId: run.hero.sectId,
    victory: run.phase === "victory",
    waveReached: run.wave,
    equipped,
    gear,
    slotEnhance,
    waveResults: [...run.waveResults],
    skills: [
      ...activeSkills.map(({ skillId, level, variantId }) => ({
        skillId,
        level,
        variantId,
      })),
      ...buffSkills.map(({ skillId, level }) => ({ skillId, level })),
    ],
  };
}
