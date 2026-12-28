import { describe, expect, test, vi } from "vitest";
import {
  FIXED_DT_SECONDS,
  type SimInput,
} from "../../src/contracts/index.ts";
import { createGameContent, createSimulatedGear } from "../../src/sim/index.ts";
import { createIdleInput } from "../../src/sim/fixture.ts";
import { SandboxRunFactory } from "../../src/debug/sandboxRun.ts";
import {
  FixedStepClock,
  MAX_FRAME_SECONDS,
} from "../../src/shell/fixedStep.ts";
import { WaveSession } from "../../src/shell/waveSession.ts";
import type { AudioPort } from "../../src/audio/types.ts";
import { GameShell, type ArtStatus } from "../../src/shell/gameShell.ts";
import { MemoryStorageAdapter, createSaveStore } from "../../src/save/index.ts";
import type { AppVm } from "../../src/view-models/app/appModel.ts";
import { createAutopilot } from "../balance/autopilot.ts";
import { spendSkillPoints } from "../balance/spendPoints.ts";
import { createHeadlessRenderer } from "./headlessRenderer.ts";

const STEP_MS = FIXED_DT_SECONDS * 1000;

describe("FixedStepClock", () => {
  test("runs one step per 60Hz frame and carries the remainder", () => {
    const clock = new FixedStepClock();
    expect(clock.advance(1000)).toBe(0);
    expect(clock.advance(1000 + STEP_MS)).toBe(1);
    expect(clock.advance(1000 + STEP_MS * 1.5)).toBe(0);
    expect(clock.alpha).toBeCloseTo(0.5);
    expect(clock.advance(1000 + STEP_MS * 2)).toBe(1);
  });

  test("clamps long stalls and does not replay held time", () => {
    const clock = new FixedStepClock();
    clock.advance(0);
    expect(clock.advance(5000)).toBe(
      Math.floor(MAX_FRAME_SECONDS / FIXED_DT_SECONDS + 1e-6),
    );
    clock.hold(60000);
    expect(clock.advance(60000 + STEP_MS)).toBe(1);
  });
});

describe("WaveSession", () => {
  test("chains the thirty Huyen Loi stages to victory and restarts", () => {
    const session = new WaveSession(
      1,
      createSimulatedGear(createGameContent()),
    );
    const total = session.enemiesRemaining;
    expect(total).toBeGreaterThan(0);
    expect(session.waveCount).toBe(30);
    const autopilot = createAutopilot("p50", 1);
    const waves = new Set<number>();
    let intermissions = 0;
    for (let tick = 0; tick < 500_000; tick += 1) {
      if (session.phase === "victory" || session.phase === "defeat") break;
      if (session.phase === "intermission") {
        intermissions += 1;
        session.run.autoResolveJourney();
        spendSkillPoints(session.run);
        session.startNextWave();
      }
      waves.add(session.wave);
      session.step(autopilot(session.sim.snapshot), () => {});
    }
    expect(session.phase).toBe("victory");
    expect([...waves]).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    expect(intermissions).toBe(29);
    expect(session.enemiesRemaining).toBe(0);
    session.restart();
    expect(session.wave).toBe(1);
    expect(session.phase).toBe("fighting");
    expect(session.enemiesRemaining).toBe(total);
  }, 60_000);
});

function createShell(
  store = createSaveStore(new MemoryStorageAdapter()),
  audio?: AudioPort,
) {
  let pending: ((nowMs: number) => void) | null = null;
  let latest: Readonly<AppVm> | null = null;
  const dashes: boolean[] = [];
  let dashQueued = false;
  let active = true;
  const controls = {
    autoAim: true,
    applyAutoAim: () => {},
    sample(input: SimInput) {
      input.dash = dashQueued;
      dashes.push(dashQueued);
    },
    consumeActions: () => {
      dashQueued = false;
    },
    setActive: (next: boolean) => {
      active = next;
    },
    dispose: vi.fn(),
  };
  let updates = 0;
  let art: ArtStatus | undefined;
  const ui = {
    update: (vm: Readonly<AppVm>, status: ArtStatus) => {
      latest = vm;
      art = status;
      updates += 1;
    },
    dispose: vi.fn(),
  };
  const cancel = vi.fn();
  const engine = createHeadlessRenderer();
  const shell = new GameShell({
    engine,
    controls,
    ui,
    store,
    audio,
    touch: false,
    nextSeed: () => 7,
    scheduler: {
      request: (frame) => {
        pending = frame;
        return 1;
      },
      cancel,
    },
  });
  shell.start();
  return {
    shell,
    engine,
    controls,
    ui,
    cancel,
    dashes,
    frame: (nowMs: number) => pending?.(nowMs),
    pressDash: () => (dashQueued = true),
    tick: () => shell.session.sim.snapshot.tick,
    active: () => active,
    vm: () => latest!,
    art: () => art!,
    updates: () => updates,
  };
}

function startStage(shell: GameShell): void {
  shell.dispatch({ type: "newRun" });
  shell.dispatch({ type: "chooseSect", sectId: "huyenLoi" });
}

describe("GameShell", () => {
  test("stays frozen on the title and school screens", () => {
    const { shell, frame, tick, active, vm } = createShell();
    frame(0);
    frame(500);
    expect(vm().screen).toBe("title");
    expect(active()).toBe(false);
    shell.dispatch({ type: "newRun" });
    frame(1000);
    expect(vm().screen).toBe("sectSelect");
    expect(tick()).toBe(0);
  });

  test("publishes static screens only on dispatch", () => {
    const { shell, frame, updates } = createShell();
    const playFrames = (from: number) => {
      for (let index = 0; index < 20; index += 1) frame(from + index * 100);
    };
    let published = updates();
    playFrames(0);
    expect(updates()).toBe(published);
    startStage(shell);
    shell.dispatch({ type: "pause" });
    published = updates();
    playFrames(5000);
    expect(updates()).toBe(published);
    shell.dispatch({ type: "back" });
    published = updates();
    playFrames(10_000);
    expect(updates()).toBeGreaterThan(published);
  });

  test("keeps a queued dash until a frame actually steps the sim", () => {
    const { shell, frame, pressDash, dashes, tick } = createShell();
    startStage(shell);
    frame(0);
    pressDash();
    frame(STEP_MS / 2);
    expect(dashes).toEqual([]);
    frame(STEP_MS * 2);
    expect(dashes).toEqual([true, false]);
    expect(tick()).toBe(2);
  });

  test("freezes the sim while paused and resets on a confirmed restart", () => {
    const { shell, frame, tick, active, vm } = createShell();
    startStage(shell);
    frame(0);
    frame(50);
    const running = tick();
    shell.dispatch({ type: "back" });
    expect(vm().overlay).toBe("pause");
    expect(active()).toBe(false);
    frame(1000);
    expect(tick()).toBe(running);
    shell.dispatch({ type: "openSettings" });
    frame(1500);
    expect(vm().overlay).toBe("settings");
    expect(tick()).toBe(running);
    shell.dispatch({ type: "back" });
    shell.dispatch({ type: "back" });
    expect(active()).toBe(true);
    expect(vm().resuming).toBe(true);
    frame(1600);
    frame(2599);
    expect(tick()).toBe(running);
    frame(2600);
    expect(vm().resuming).toBe(false);
    frame(2600 + STEP_MS);
    expect(tick()).toBe(running + 1);
    shell.dispatch({ type: "restart" });
    expect(vm().confirm).toBe("restart");
    frame(3000);
    expect(tick()).toBe(running + 1);
    shell.dispatch({ type: "confirm" });
    expect(tick()).toBe(0);
    const { maxHp } = shell.session.sim.snapshot.hero;
    expect(vm()).toMatchObject({ overlay: null, confirm: null });
    expect(vm().hud).toMatchObject({ stage: 1, hp: maxHp });
  });

  test("counts down again after cancelling an in-combat restart", () => {
    const { shell, frame, tick, vm, pressDash, dashes } = createShell();
    startStage(shell);
    frame(0);
    frame(50);
    const running = tick();
    shell.dispatch({ type: "restart" });
    expect(vm().confirm).toBe("restart");
    expect(shell.paused).toBe(true);
    pressDash();
    shell.dispatch({ type: "back" });
    expect(vm()).toMatchObject({ confirm: null, resuming: true });
    frame(1000);
    frame(1999);
    expect(tick()).toBe(running);
    frame(2000);
    expect(vm().resuming).toBe(false);
    frame(2000 + STEP_MS);
    expect(tick()).toBe(running + 1);
    expect(dashes.at(-1)).toBe(false);
  });

  test("renders every frame and forwards sim events to the renderer", () => {
    const { shell, engine, frame } = createShell();
    startStage(shell);
    for (let index = 0; index < 600; index += 1) frame(index * STEP_MS);
    expect(engine.frames).toBe(600);
    expect(engine.events.length).toBeGreaterThan(0);
  });

  test("dispose cancels the frame and releases input and UI", () => {
    const { shell, controls, ui, cancel } = createShell();
    shell.dispose();
    expect(cancel).toHaveBeenCalledWith(1);
    expect(controls.dispose).toHaveBeenCalled();
    expect(ui.dispose).toHaveBeenCalled();
  });
});

describe("GameShell before the battle art is ready", () => {
  const playFrames = (frame: (nowMs: number) => void, from: number, to: number) => {
    for (let nowMs = from; nowMs <= to; nowMs += STEP_MS) frame(nowMs);
  };

  test("keeps the low health warning quiet while the battle is held", () => {
    const play = vi.fn<AudioPort["play"]>();
    const { shell, engine, frame } = createShell(undefined, {
      play,
      applySettings: () => {},
      setMusic: () => {},
      dispose: () => {},
    });
    const warnings = () => play.mock.calls.filter(([id]) => id === "lowHp");
    startStage(shell);
    frame(0);
    shell.session.sim.snapshot.hero.hp = 1;

    engine.artState = "loading";
    playFrames(frame, 100, 3000);
    shell.dispatch({ type: "togglePause" });
    shell.dispatch({ type: "back" });
    engine.artState = "ready";
    playFrames(frame, 3000, 3900);
    expect(warnings()).toEqual([]);

    playFrames(frame, 3900, 4200);
    expect(warnings()).not.toEqual([]);
  });

  test("holds the battle, banks no input and starts without catching up", () => {
    const { shell, engine, frame, pressDash, dashes, tick, art, updates } = createShell();
    engine.artState = "loading";
    startStage(shell);
    expect(art()).toEqual({ state: "loading", inBattle: true, zoneArtFailed: false });
    pressDash();
    playFrames(frame, 0, 5000);
    expect(tick()).toBe(0);
    expect(dashes).toEqual([]);

    const published = updates();
    engine.artState = "ready";
    frame(5010);
    expect(art()).toEqual({ state: "ready", inBattle: true, zoneArtFailed: false });
    expect(updates()).toBeGreaterThan(published);
    frame(5010 + STEP_MS);
    expect(tick()).toBeGreaterThan(0);
    expect(tick()).toBeLessThanOrEqual(2);
    expect(dashes).not.toContain(true);
  });

  test("holds again when the art goes back to loading", () => {
    const { shell, engine, frame, tick } = createShell();
    startStage(shell);
    playFrames(frame, 0, 500);
    const running = tick();
    engine.artState = "loading";
    playFrames(frame, 600, 3000);
    expect(tick()).toBe(running);
  });

  test("still pauses and leaves the run", () => {
    const { shell, engine, frame, art, vm } = createShell();
    engine.artState = "loading";
    startStage(shell);
    frame(0);
    shell.dispatch({ type: "togglePause" });
    expect(vm().overlay).toBe("pause");
    expect(art().inBattle).toBe(false);
    shell.dispatch({ type: "toTitle" });
    shell.dispatch({ type: "confirm" });
    expect(vm().screen).toBe("title");
    expect(art()).toEqual({ state: "loading", inBattle: false, zoneArtFailed: false });
  });

  test("keeps the resume countdown until the art is ready", () => {
    const { shell, engine, frame, tick, vm } = createShell();
    startStage(shell);
    frame(0);
    shell.dispatch({ type: "togglePause" });
    engine.artState = "loading";
    shell.dispatch({ type: "back" });
    playFrames(frame, 100, 3000);
    expect(vm().resuming).toBe(true);
    engine.artState = "ready";
    playFrames(frame, 3000, 3900);
    expect(tick()).toBe(0);
    playFrames(frame, 3900, 4200);
    expect(tick()).toBeGreaterThan(0);
  });

  test("hands the pad back to the menu when the art cannot load", () => {
    const { shell, engine, frame, active, tick, art } = createShell();
    engine.artState = "loading";
    startStage(shell);
    frame(0);
    expect(active()).toBe(true);
    engine.artState = "failed";
    frame(100);
    expect(active()).toBe(false);
    expect(art()).toEqual({ state: "failed", inBattle: true, zoneArtFailed: false });
    playFrames(frame, 200, 2000);
    expect(tick()).toBe(0);
  });

  test("hands the pad back when a refresh notices the failure first", () => {
    const { shell, engine, frame, active } = createShell();
    engine.artState = "loading";
    startStage(shell);
    frame(0);
    engine.artState = "failed";
    shell.refresh();
    frame(100);
    expect(active()).toBe(false);
  });
});

describe("GameShell fetching the art of a wave", () => {
  const runAt = (wave: number) =>
    new SandboxRunFactory(createGameContent()).create("huyenLoi", wave);

  test("asks for the saved wave before its first battle frame", () => {
    const store = createSaveStore(new MemoryStorageAdapter());
    store.save("runInProgress", runAt(24).checkpoint());
    const { shell, engine, frame } = createShell(store);
    frame(0);
    frame(STEP_MS);
    expect(engine.prepared).toEqual([]);
    const framesInMenus = engine.frames;

    shell.dispatch({ type: "continue" });

    expect(engine.prepared).toEqual([{ wave: 24, framesBefore: framesInMenus }]);
  });

  test("asks once as each run starts and once at each new wave", () => {
    const { shell, engine, frame } = createShell();
    const waves = () => engine.prepared.map(({ wave }) => wave);
    startStage(shell);
    frame(0);
    frame(STEP_MS);
    shell.dispatch({ type: "togglePause" });
    expect(waves()).toEqual([1]);

    shell.loadRun(runAt(7));
    shell.session.clearWave();
    while (shell.session.phase === "fighting") {
      shell.session.step(createIdleInput(), () => {});
    }
    shell.resume();
    shell.session.run.autoResolveJourney();
    shell.session.startNextWave();
    shell.refresh();

    expect(waves()).toEqual([1, 7, 8]);
  });

  test("asks again for a new run on the same wave", () => {
    const { shell, engine } = createShell();
    startStage(shell);
    shell.loadRun(runAt(1));

    expect(engine.prepared.map(({ wave }) => wave)).toEqual([1, 1]);
  });

  test("tells the UI when the art of a scene cannot load", () => {
    const { shell, engine, frame, tick, art } = createShell();
    startStage(shell);
    frame(0);
    engine.zoneArtFailed = true;
    frame(STEP_MS);

    expect(art()).toEqual({ state: "ready", inBattle: true, zoneArtFailed: true });
    frame(STEP_MS * 2);
    expect(tick()).toBeGreaterThan(0);
  });
});
