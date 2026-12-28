import { describe, expect, test } from "vitest";
import { createWorldSnapshot, PICKUP_KINDS } from "../../src/contracts/index.ts";
import { PickupPool } from "../../src/sim/pools/pickupPool.ts";
import { createGearArena } from "./legendary.harness.ts";

const GEAR = PICKUP_KINDS.indexOf("gear");

function createPool() {
  const { pickups } = createWorldSnapshot();
  return { pool: new PickupPool(pickups), buffer: pickups };
}

describe("PickupBuffer.rarityIndex", () => {
  test("defaults xp and gold to 0 and stores the gear rarity", () => {
    const { pool, buffer } = createPool();
    pool.drop(PICKUP_KINDS.indexOf("xp"), 0, 0, 5);
    pool.drop(PICKUP_KINDS.indexOf("gold"), 0, 0, 5);
    pool.drop(GEAR, 0, 0, 1, 2);

    expect(Array.from(buffer.rarityIndex.slice(0, 3))).toEqual([0, 0, 2]);
  });

  test("moves the rarity with its row and resets it on reuse", () => {
    const { pool, buffer } = createPool();
    pool.drop(GEAR, 0, 0, 1, 1);
    pool.drop(GEAR, 0, 0, 1, 3);
    pool.removeAt(0);

    expect(buffer.rarityIndex[0]).toBe(3);
    pool.drop(PICKUP_KINDS.indexOf("xp"), 0, 0, 5);
    expect(buffer.rarityIndex[1]).toBe(0);
  });

  test("merges overflow only into the same kind and rarity", () => {
    const { pool, buffer } = createPool();
    pool.drop(GEAR, 0, 0, 1, 1);
    pool.drop(GEAR, 0, 0, 1, 2);
    while (buffer.count < buffer.capacity) pool.drop(0, 0, 0, 1);

    pool.drop(GEAR, 0, 0, 1, 2);
    pool.drop(GEAR, 0, 0, 1, 3);

    expect(buffer.count).toBe(buffer.capacity);
    expect([pool.amount[0], pool.amount[1]]).toEqual([1, 2]);
  });

  test("reports the rarity when the hero collects a pickup", () => {
    const arena = createGearArena();
    const { x, z } = arena.sim.snapshot.hero;
    arena.rt.pickups.drop(GEAR, x, z, 1, 3);
    arena.rt.pickups.drop(PICKUP_KINDS.indexOf("gold"), x, z, 4);

    const collected = arena
      .run(1)
      .flatMap(({ event }) =>
        event.type === "pickupCollected"
          ? [[event.kind, event.rarityIndex]]
          : [],
      );

    expect(collected).toHaveLength(2);
    expect(collected).toContainEqual(["gear", 3]);
    expect(collected).toContainEqual(["gold", 0]);
  });
});
