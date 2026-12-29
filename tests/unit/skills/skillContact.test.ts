import { createHash } from "node:crypto";
import { describe, expect, test, vi } from "vitest";
import type { SimEvent } from "../../../src/contracts/index.ts";
import {
  BOSS,
  createGearArena,
  DUMMY,
  METAL,
  seconds,
  type GearLoadout,
  type TickEvent,
} from "../legendary.harness.ts";

const PATHS = [null, "cuuDuongLienHoa-a", "cuuDuongLienHoa-b"] as const;

type Path = (typeof PATHS)[number];
type Contact = Extract<SimEvent, { type: "skillContact" }>;
type Foe = readonly [number, number, typeof DUMMY | typeof METAL | typeof BOSS];

const ORBITS = { base: 105, "cuuDuongLienHoa-a": 80, "cuuDuongLienHoa-b": 65 };

function bloom(path: Path, loadout: GearLoadout = {}, foes?: readonly Foe[]) {
  const arena = createGearArena({
    school: "lietHoa",
    actives: [
      path === null
        ? "cuuDuongLienHoa"
        : { skillId: "cuuDuongLienHoa", level: 4, variantId: path },
    ],
    ...loadout,
  });
  const orbit = ORBITS[path ?? "base"];
  const { x, z } = arena.sim.snapshot.hero;
  const spawned = (
    foes ?? [
      [orbit, 0, BOSS],
      [-orbit, 20, DUMMY],
      [0, orbit + 30, METAL],
    ]
  ).map(([dx, dz, kind]) => arena.spawn(x + dx, z + dz, kind));
  return { ...arena, foes: spawned };
}

const contactsIn = (events: readonly TickEvent[]) =>
  events.flatMap(({ tick, event }) =>
    event.type === "skillContact" ? [{ ...event, tick }] : [],
  );

function contactBlasts(arena: ReturnType<typeof bloom>) {
  const blasts: Pick<Contact, "x" | "z" | "radius">[] = [];
  const strike = arena.rt.strikeCircle.bind(arena.rt);
  vi.spyOn(arena.rt, "strikeCircle").mockImplementation(
    (x, z, radius, source) => {
      if (source.once) blasts.push({ x, z, radius });
      return strike(x, z, radius, source);
    },
  );
  return blasts;
}

describe("skillContact", () => {
  test.each(PATHS)(
    "reports every contact blast at the foe with the blast radius (%s)",
    (path) => {
      const arena = bloom(path);
      const blasts = contactBlasts(arena);
      const contacts = contactsIn(arena.run(seconds(8)));

      expect(contacts.length).toBeGreaterThan(5);
      expect(contacts.map(({ x, z, radius }) => ({ x, z, radius }))).toEqual(
        blasts,
      );
      for (const contact of contacts) {
        expect(contact.skillId).toBe("cuuDuongLienHoa");
        expect(contact.radius).toBe(45);
      }
    },
  );

  test("carries the radius bonus", () => {
    const arena = bloom(null, { resolved: { radiusPct: 0.35 } });
    const contacts = contactsIn(arena.run(seconds(3)));

    expect(contacts.length).toBeGreaterThan(0);
    for (const { radius } of contacts) expect(radius).toBeCloseTo(60.75);
  });

  test("marks only the foe that raised the guard in each slash", () => {
    const arena = bloom("cuuDuongLienHoa-b", {}, [
      [65, 0, BOSS],
      [65, 4, BOSS],
      [-65, 0, DUMMY],
    ]);
    const contacts = contactsIn(arena.run(seconds(10)));
    const elite = contacts.filter(({ x }) => x > arena.sim.snapshot.hero.x);
    const slashes = new Set(elite.map(({ tick }) => tick));
    const guarded = contacts.filter((contact) => contact.guarded);

    expect(slashes.size).toBeGreaterThan(5);
    expect(guarded.map(({ tick }) => tick)).toEqual([...slashes]);
    expect(guarded.every(({ x }) => x > arena.sim.snapshot.hero.x)).toBe(true);
  });

  test.each([null, "cuuDuongLienHoa-a"] as const)(
    "never guards without an elite shield (%s)",
    (path) => {
      const contacts = contactsIn(bloom(path).run(seconds(5)));

      expect(contacts.length).toBeGreaterThan(0);
      expect(contacts.some(({ guarded }) => guarded)).toBe(false);
    },
  );

  test("stays silent for patch and spark hits once the blooms fade", () => {
    const arena = bloom("cuuDuongLienHoa-a");
    const events = arena.run(seconds(5.8));
    const after = events.filter(({ tick }) => tick > seconds(5));

    expect(after.some(({ event }) => event.type === "enemyDamaged")).toBe(true);
    expect(contactsIn(after)).toEqual([]);
    expect(contactsIn(events).length).toBeGreaterThan(0);
  });

  // Digests recorded before skillContact existed.
  test.each([
    [null, "740d451dbde0d9a82b36893b8e2e434299b50b7b197a28e3c5468cb0dfadb4b4"],
    [
      "cuuDuongLienHoa-a",
      "5243a0d06e655643d2d69fb258aec1d3b874dbbe502908b2212a71bf9b453d6c",
    ],
    [
      "cuuDuongLienHoa-b",
      "6b6de3f663a7c71ee93a57eb293e78ca7a366c43893773e60fa9c6759c43f93f",
    ],
  ] as const)(
    "leaves a seeded fight and its other events as they were (%s)",
    (path, digest) => {
      const arena = bloom(path, { critChance: 0.3 });
      const events = arena
        .run(seconds(14))
        .filter(({ event }) => event.type !== "skillContact");
      const state = {
        events,
        world: arena.sim.snapshot,
        rng: arena.sim.combatRng(),
      };

      expect(events.length).toBeGreaterThan(100);
      expect(
        createHash("sha256").update(JSON.stringify(state)).digest("hex"),
      ).toBe(digest);
    },
  );
});
